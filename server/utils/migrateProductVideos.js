import fs from 'node:fs'
import path from 'node:path'
import {
  extractGoogleDriveLinkInfo,
  getDriveVideoMetadata,
  isGoogleDriveConfigured,
  isGoogleDriveUrl,
  PRODUCT_DEMO_VIDEOS_FOLDER,
  uploadToGoogleDrive,
} from '../googleDrive.js'

const VIDEO_MIME_MAP = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
}

function resolveLegacyUploadFile(uploadsDir, videoUrl) {
  const cleanRel = decodeURIComponent(String(videoUrl || '').replace(/^\/?uploads\/+/, ''))
  if (!cleanRel) return null
  const absRoot = path.resolve(uploadsDir)
  const resolved = path.resolve(absRoot, cleanRel)
  if (!resolved.startsWith(absRoot + path.sep) && resolved !== absRoot) {
    return null
  }
  return resolved
}

export async function auditProductVideos(repository, uploadsDir) {
  const products = await repository.products({ publishedOnly: false })
  const items = []

  for (const p of products) {
    const rawUrl = String(p.videoUrl || '').trim()
    const legacyUrl = String(p.videoLegacyUrl || '').trim()

    if (p.videoStatus === 'missing_legacy' || (!p.driveFileId && legacyUrl.startsWith('/uploads/'))) {
      items.push({
        id: p.id,
        slug: p.slug,
        name: p.name,
        status: 'missing_legacy',
        provider: p.videoStorageProvider || 'legacy_local',
        legacyUrl: legacyUrl || rawUrl,
        driveFileId: '',
        error: p.videoError || 'Legacy local video file no longer exists on server; re-upload to Google Drive required.',
      })
      continue
    }

    if (rawUrl.startsWith('/uploads/') || (rawUrl.includes('/uploads/products/videos/') && !p.driveFileId)) {
      const localPath = resolveLegacyUploadFile(uploadsDir, rawUrl)
      const exists = Boolean(localPath && fs.existsSync(localPath))
      items.push({
        id: p.id,
        slug: p.slug,
        name: p.name,
        status: exists ? 'legacy_on_disk' : 'missing_legacy',
        provider: 'legacy_local',
        legacyUrl: rawUrl,
        driveFileId: p.driveFileId || '',
        error: exists ? '' : 'Legacy local video file does not exist on disk.',
      })
      continue
    }

    if (p.driveFileId || p.videoStorageProvider === 'gdrive' || isGoogleDriveUrl(rawUrl)) {
      const parsed = extractGoogleDriveLinkInfo(rawUrl)
      items.push({
        id: p.id,
        slug: p.slug,
        name: p.name,
        status: p.videoStatus || 'ready',
        provider: 'gdrive',
        driveFileId: p.driveFileId || parsed.fileId || p.mediaPublicId || '',
        driveFileName: p.driveFileName || '',
        driveMimeType: p.driveMimeType || '',
        driveFileSize: p.driveFileSize || 0,
      })
    } else if (rawUrl) {
      items.push({
        id: p.id,
        slug: p.slug,
        name: p.name,
        status: p.videoStatus || 'external',
        provider: p.videoStorageProvider || 'external',
        driveFileId: '',
      })
    }
  }

  return {
    totalProducts: products.length,
    withVideo: items.length,
    gdriveReady: items.filter((i) => i.provider === 'gdrive' && i.status === 'ready').length,
    legacyOnDisk: items.filter((i) => i.status === 'legacy_on_disk').length,
    missingLegacy: items.filter((i) => i.status === 'missing_legacy').length,
    items,
  }
}

export async function migrateLegacyProductVideos(repository, uploadsDir) {
  const products = await repository.products({ publishedOnly: false })
  const driveReady = isGoogleDriveConfigured()
  const report = {
    scanned: products.length,
    migrated: [],
    normalizedDrive: [],
    markedMissing: [],
    skippedPendingDrive: [],
    errors: [],
  }

  for (const prod of products) {
    const rawUrl = String(prod.videoUrl || '').trim()

    // Case 1: Legacy local /uploads/... path
    if (rawUrl.startsWith('/uploads/') || (rawUrl.includes('/uploads/') && !prod.driveFileId)) {
      const localPath = resolveLegacyUploadFile(uploadsDir, rawUrl)
      if (localPath && fs.existsSync(localPath)) {
        if (!driveReady) {
          report.skippedPendingDrive.push({ id: prod.id, name: prod.name, legacyUrl: rawUrl })
          continue
        }
        try {
          const stat = fs.statSync(localPath)
          const ext = path.extname(localPath).toLowerCase()
          const uploaded = await uploadToGoogleDrive(
            {
              path: localPath,
              originalname: path.basename(localPath),
              mimetype: VIDEO_MIME_MAP[ext] || 'video/mp4',
              size: stat.size,
            },
            PRODUCT_DEMO_VIDEOS_FOLDER
          )
          const verified = await getDriveVideoMetadata(uploaded.fileId, uploaded.resourceKey)
          const streamUrl = `/api/products/${encodeURIComponent(prod.id)}/demo-video/stream`

          await repository.updateProduct(prod.id, {
            videoUrl: streamUrl,
            mediaPublicId: verified.fileId,
            thumbnail: prod.thumbnail || verified.thumbnailUrl || '',
            videoStorageProvider: 'gdrive',
            driveFileId: verified.fileId,
            driveFileName: verified.fileName,
            driveMimeType: verified.mimeType,
            driveFileSize: verified.size,
            driveResourceKey: verified.resourceKey,
            driveWebViewLink: verified.webViewLink,
            videoStatus: 'ready',
            videoError: '',
            videoLegacyUrl: rawUrl,
          })

          // Only remove old local file after Drive upload, metadata verification, and DB update succeed
          await fs.promises.unlink(localPath).catch(() => {})
          report.migrated.push({ id: prod.id, name: prod.name, driveFileId: verified.fileId })
        } catch (err) {
          report.errors.push({ id: prod.id, name: prod.name, message: err.message })
        }
      } else {
        try {
          await repository.updateProduct(prod.id, {
            videoUrl: '',
            videoStorageProvider: 'legacy_local',
            videoStatus: 'missing_legacy',
            videoError: 'Legacy local video file no longer exists on server; re-upload to Google Drive required.',
            videoLegacyUrl: prod.videoLegacyUrl || rawUrl,
          })
          report.markedMissing.push({ id: prod.id, name: prod.name, legacyUrl: rawUrl })
        } catch (err) {
          report.errors.push({ id: prod.id, name: prod.name, message: err.message })
        }
      }
      continue
    }

    // Case 2: Existing Drive URL without canonical stream metadata
    if (isGoogleDriveUrl(rawUrl) && (!prod.driveFileId || prod.videoStorageProvider !== 'gdrive')) {
      const parsed = extractGoogleDriveLinkInfo(rawUrl)
      if (!parsed.fileId) continue
      let meta = null
      if (driveReady) {
        try {
          meta = await getDriveVideoMetadata(parsed.fileId, parsed.resourceKey)
        } catch {
          meta = null
        }
      }
      const streamUrl = `/api/products/${encodeURIComponent(prod.id)}/demo-video/stream`
      await repository.updateProduct(prod.id, {
        videoUrl: streamUrl,
        mediaPublicId: parsed.fileId,
        videoStorageProvider: 'gdrive',
        driveFileId: parsed.fileId,
        driveFileName: meta?.fileName || prod.driveFileName || '',
        driveMimeType: meta?.mimeType || prod.driveMimeType || 'video/mp4',
        driveFileSize: meta?.size || prod.driveFileSize || 0,
        driveResourceKey: meta?.resourceKey || parsed.resourceKey || '',
        driveWebViewLink: meta?.webViewLink || rawUrl,
        videoStatus: 'ready',
        videoError: '',
      })
      report.normalizedDrive.push({ id: prod.id, name: prod.name, driveFileId: parsed.fileId })
    }
  }

  return report
}
