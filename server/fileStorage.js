import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { uploadToCloudinaryStream, uploadToCloudinaryLarge, uploadToCloudinaryFile } from './cloudinary.js'
import { isGoogleDriveConfiguredAsync, normalizeDriveFolderPath, PRODUCT_DEMO_VIDEOS_FOLDER, uploadToGoogleDrive } from './googleDrive.js'
import { safeStorageName, uploadToFirebaseStorage } from './firebaseStorage.js'
import { compressVideo, compressImage } from './videoCompressor.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

function uploadsRoot() {
  const dir = path.resolve(rootDir, process.env.UPLOADS_DIR || 'uploads')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function cryptoRandom() {
  return Math.random().toString(36).slice(2, 12)
}

function buildRelativePath(folder, originalName) {
  const filename = `${Date.now()}-${cryptoRandom()}-${safeStorageName(originalName)}`
  return `${folder}/${filename}`
}

async function uploadToLocalStorage(file, folder) {
  const relativePath = buildRelativePath(folder, file.originalname)
  const fullPath = path.join(uploadsRoot(), relativePath)
  fs.mkdirSync(path.dirname(fullPath), { recursive: true })

  if (file.path) {
    try {
      await fs.promises.rename(file.path, fullPath)
    } catch (_crossDeviceErr) {
      // Fallback if renaming across different filesystem mounts
      await fs.promises.copyFile(file.path, fullPath)
      await fs.promises.unlink(file.path).catch(() => {})
    }
  } else if (file.buffer) {
    await fs.promises.writeFile(fullPath, file.buffer)
  }
  return { filename: relativePath, url: `/uploads/${relativePath}`, publicId: null }
}

export function isCloudinaryConfigured() {
  if (process.env.USE_CLOUDINARY !== 'true') return false
  if (process.env.CLOUDINARY_URL) return true
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  )
}

export async function uploadFile(file, folder, options = {}) {
  const { requireDrive = false } = options
  const targetFolder = normalizeDriveFolderPath(folder)
  const isVideo = file.mimetype?.startsWith('video/')
  const defaultResourceType = isVideo ? 'video' : 'image'

  // If this is a video with a temporary file on disk, compress using FFmpeg (YouTube-grade perceptual compression)
  if (isVideo && file.path && fs.existsSync(file.path)) {
    try {
      const compressedTempPath = `${file.path}_optimized.mp4`
      const didCompress = await compressVideo(file.path, compressedTempPath)
      if (didCompress && fs.existsSync(compressedTempPath)) {
        await fs.promises.unlink(file.path).catch(() => {})
        file.path = compressedTempPath
        const stat = fs.statSync(compressedTempPath)
        file.size = stat.size
      }
    } catch (compErr) {
      console.warn('[Video Compression Warning] Continuing with original file:', compErr.message)
    }
  }

  // If this is an image with a temporary file on disk (>1MB), compress using FFmpeg
  const isImage = file.mimetype?.startsWith('image/')
  if (isImage && file.path && fs.existsSync(file.path) && file.size && file.size > 1024 * 1024) {
    try {
      const ext = path.extname(file.originalname) || '.jpg'
      const compressedTempPath = `${file.path}_opt${ext}`
      const didCompress = await compressImage(file.path, compressedTempPath)
      if (didCompress && fs.existsSync(compressedTempPath)) {
        await fs.promises.unlink(file.path).catch(() => {})
        file.path = compressedTempPath
        const stat = fs.statSync(compressedTempPath)
        file.size = stat.size
      }
    } catch (imgErr) {
      console.warn('[Image Compression Warning]:', imgErr.message)
    }
  }

  if (await isGoogleDriveConfiguredAsync()) {
    try {
      const result = await uploadToGoogleDrive(file, targetFolder)
      if (file.path && fs.existsSync(file.path)) {
        await fs.promises.unlink(file.path).catch(() => {})
      }
      return {
        filename: result.filename,
        fileId: result.fileId,
        mimeType: result.mimeType,
        size: result.size,
        resourceKey: result.resourceKey || '',
        viewUrl: result.viewUrl,
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        publicId: result.publicId,
        mediaType: result.mediaType || (isVideo ? 'video' : 'image'),
        storageProvider: 'gdrive',
      }
    } catch (driveErr) {
      console.warn('[Google Drive Upload Error]:', driveErr.message || driveErr)
      if (requireDrive) {
        if (file.path && fs.existsSync(file.path)) {
          await fs.promises.unlink(file.path).catch(() => {})
        }
        throw new Error(`Google Drive upload failed: ${driveErr.message || 'Check Drive credentials'}`)
      }
    }
  } else if (requireDrive) {
    if (file.path && fs.existsSync(file.path)) {
      await fs.promises.unlink(file.path).catch(() => {})
    }
    throw new Error('Google Drive is not connected yet. Connect your Google Drive account in Admin first — product demo videos can only be stored on Google Drive.')
  }

  if (isCloudinaryConfigured()) {
    try {
      const cleanFolder = folder.toLowerCase().replace(/[^a-z0-9/_\\-]+/g, '-')
      const cloudinaryFolder = `assetsweber/${cleanFolder}`
      
      let result
      if (file.path) {
        if (isVideo) {
          result = await uploadToCloudinaryLarge(file.path, {
            folder: cloudinaryFolder,
            resourceType: 'video',
          })
        } else {
          result = await uploadToCloudinaryFile(file.path, {
            folder: cloudinaryFolder,
            resourceType: 'image',
          })
        }
        // Clean up temporary disk file
        await fs.promises.unlink(file.path).catch(() => {})
      } else {
        result = await uploadToCloudinaryStream(file.buffer, {
          folder: cloudinaryFolder,
          resourceType: defaultResourceType,
        })
      }

      const videoPoster = isVideo && result.url
        ? result.url.replace('/video/upload/', '/video/upload/so_0,w_720,c_limit/').replace(/\.(mp4|webm|mov|mkv)$/i, '.jpg')
        : ''

      return {
        filename: result.publicId,
        url: result.url,
        thumbnailUrl: videoPoster,
        publicId: result.publicId,
        mediaType: result.resourceType || (isVideo ? 'video' : 'image'),
      }
    } catch (err) {
      console.warn('[Cloudinary Fallback] Upload to Cloudinary failed, falling back to local storage:', err.message || err)
    }
  }
  
  // Fallback to local disk storage if Cloudinary is not configured or fails
  const localRes = await uploadToLocalStorage(file, folder)
  return {
    ...localRes,
    mediaType: isVideo ? 'video' : 'image',
    storageProvider: 'local',
  }
}


export function uploadsDirectory() {
  return uploadsRoot()
}
