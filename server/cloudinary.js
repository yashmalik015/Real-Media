import { v2 as cloudinary } from 'cloudinary'
import streamifier from 'streamifier'

function getCloudinaryCreds() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  }
}

function initCloudinary() {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({
      cloudinary_url: process.env.CLOUDINARY_URL,
    })
  } else {
    const { cloudName, apiKey, apiSecret } = getCloudinaryCreds()
    if (!cloudName || !apiKey || !apiSecret) return
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    })
  }
}

initCloudinary()

/**
 * Upload a buffer directly to Cloudinary using upload_stream.
 * @param {Buffer} buffer - File buffer from Multer memoryStorage
 * @param {Object} options - Upload options
 * @param {string} options.folder - Destination folder (e.g. 'assetsweber/portfolio/video-editing')
 * @param {string} [options.resourceType='auto'] - 'auto', 'image', 'video', or 'raw'
 * @returns {Promise<{ url: string, publicId: string, resourceType: string }>}
 */
export function uploadToCloudinaryStream(buffer, { folder = 'assetsweber/uploads', resourceType = 'auto' } = {}) {
  initCloudinary()
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary Upload Error]:', error)
          return reject(error)
        }
        resolve({
          url: result.secure_url || result.url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        })
      },
    )

    streamifier.createReadStream(buffer).pipe(uploadStream)
  })
}

/**
 * Upload a large file (especially video) directly from disk using Cloudinary upload_large (chunked).
 * @param {string} filePath - Absolute path to temporary file on disk
 * @param {Object} options - Upload options
 * @returns {Promise<{ url: string, publicId: string, resourceType: string }>}
 */
export async function uploadToCloudinaryLarge(filePath, { folder = 'assetsweber/uploads', resourceType = 'video' } = {}) {
  initCloudinary()
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader.upload_large(
      filePath,
      {
        folder,
        resource_type: resourceType,
        chunk_size: 6000000, // 6MB chunks
        unique_filename: true,
        overwrite: false,
        eager: [
          { width: 1280, crop: 'limit' },
          { width: 854, crop: 'limit' }
        ],
        eager_async: true,
      },
      (err, res) => {
        if (err) reject(err)
        else resolve(res)
      }
    )
  })

  return {
    url: result.secure_url || result.url,
    publicId: result.public_id,
    resourceType: result.resource_type,
  }
}

/**
 * Upload an image or standard file directly from disk to Cloudinary using standard uploader.upload.
 * @param {string} filePath - Absolute path to temporary file on disk
 * @param {Object} options - Upload options
 * @returns {Promise<{ url: string, publicId: string, resourceType: string }>}
 */
export async function uploadToCloudinaryFile(filePath, { folder = 'assetsweber/uploads', resourceType = 'auto' } = {}) {
  initCloudinary()
  const result = await cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: resourceType,
    unique_filename: true,
    overwrite: false,
  })

  let url = result.secure_url || result.url
  if (url.includes('/upload/')) {
    url = url.replace('/upload/', '/upload/f_auto,q_auto,w_1920,c_limit/')
  }
  return {
    url,
    publicId: result.public_id,
    resourceType: result.resource_type || 'image',
  }
}

/**
 * Generate a signature for client-side direct upload to Cloudinary.
 * Bypasses reverse proxy size limits (such as Nginx/Hostinger 413) entirely.
 */
export function generateCloudinarySignature(params = {}) {
  initCloudinary()
  const timestamp = Math.round(new Date().getTime() / 1000)
  const cleanFolder = (params.folder || 'assetsweber/uploads').replace(/^\/+|\/+$/g, '')
  const paramsToSign = {
    folder: cleanFolder,
    timestamp,
  }
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!apiSecret || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_CLOUD_NAME) {
    return null
  }
  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret)
  return {
    signature,
    timestamp,
    folder: cleanFolder,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  }
}

/**
 * Delete an asset from Cloudinary using publicId.
 * @param {string} publicId - The public_id of the Cloudinary asset
 * @param {string} [resourceType='image'] - 'image' or 'video' or 'raw'
 * @returns {Promise<Object>}
 */
export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId) return { result: 'not_found' }
  initCloudinary()
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType || 'image',
      invalidate: true,
    })
    console.log(`[Cloudinary Delete] ${publicId} (${resourceType}):`, result)
    return result
  } catch (err) {
    console.error(`[Cloudinary Delete Error] ${publicId}:`, err.message)
    // If deleting with image fails, try video as fallback
    if (resourceType !== 'video') {
      try {
        return await cloudinary.uploader.destroy(publicId, {
          resource_type: 'video',
          invalidate: true,
        })
      } catch {
        // silent
      }
    }
    return { result: 'error', error: err.message }
  }
}

export default cloudinary
