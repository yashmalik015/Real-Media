import fs from 'node:fs'
import path from 'node:path'

const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token'

/**
 * Extract a Google Drive file ID from common Drive URLs or return null.
 * Supports /file/d/<id>/..., /d/<id>/..., ?id=<id>, and raw 25-60 char IDs.
 */
export function extractGoogleDriveId(input = '') {
  const val = String(input || '').trim()
  if (!val) return null
  const dMatch = val.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{15,})/)
  if (dMatch?.[1]) return dMatch[1]
  const idMatch = val.match(/[?&]id=([a-zA-Z0-9_-]{15,})/)
  if (idMatch?.[1]) return idMatch[1]
  return null
}

export function isGoogleDriveUrl(url = '') {
  const val = String(url || '').toLowerCase()
  return val.includes('drive.google.com') || val.includes('docs.google.com')
}

export function buildGoogleDriveUrls(fileId) {
  if (!fileId) return { viewUrl: '', previewUrl: '', thumbnailUrl: '', downloadUrl: '' }
  return {
    viewUrl: `https://drive.google.com/file/d/${fileId}/view?usp=sharing`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1280`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  }
}

export function isGoogleDriveConfigured() {
  return Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID &&
    process.env.GOOGLE_DRIVE_CLIENT_SECRET &&
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  )
}

async function getAccessToken() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google Drive OAuth2 credentials are not configured in environment.')
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  })

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Failed to refresh Google Drive access token (${res.status})`)
  }
  return data.access_token
}

async function findOrCreateFolder(accessToken, folderName, parentId) {
  const safeName = folderName.replace(/'/g, "\\'")
  let q = `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and trashed=false`
  if (parentId) {
    q += ` and '${parentId}' in parents`
  }

  const searchRes = await fetch(
    `${DRIVE_FILES_URL}?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (searchRes.ok) {
    const searchData = await searchRes.json()
    if (searchData.files?.[0]?.id) {
      return searchData.files[0].id
    }
  }

  const createMeta = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    ...(parentId ? { parents: [parentId] } : {}),
  }
  const createRes = await fetch(`${DRIVE_FILES_URL}?fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(createMeta),
  })
  const created = await createRes.json()
  if (!createRes.ok || !created.id) {
    throw new Error(created.error?.message || `Failed to create Drive folder '${folderName}'`)
  }
  return created.id
}

async function ensureFolderHierarchy(accessToken, folderPath) {
  let parentId = process.env.GOOGLE_DRIVE_FOLDER_ID || null
  const segments = String(folderPath || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)

  const rootFolder = process.env.GOOGLE_DRIVE_ROOT_NAME || 'AssetsWeber'
  if (!parentId) {
    parentId = await findOrCreateFolder(accessToken, rootFolder, null)
  }

  for (const seg of segments) {
    parentId = await findOrCreateFolder(accessToken, seg, parentId)
  }
  return parentId
}

async function makeFilePublicReadable(accessToken, fileId) {
  const res = await fetch(`${DRIVE_FILES_URL}/${fileId}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role: 'reader', type: 'anyone' }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    console.warn(`[GoogleDrive] Could not set anyone-reader permission on ${fileId}:`, err.error?.message || res.status)
  }
}

/**
 * Upload a local file or Buffer to Google Drive using resumable upload (supports large videos up to 3GB).
 * Automatically sets public link read permission and returns canonical Drive URLs.
 */
export async function uploadToGoogleDrive(file, folder = 'uploads') {
  const accessToken = await getAccessToken()
  const parentId = await ensureFolderHierarchy(accessToken, folder)

  const originalName = file.originalname || (file.path ? path.basename(file.path) : `upload-${Date.now()}`)
  const mimeType = file.mimetype || 'application/octet-stream'
  const isVideo = mimeType.startsWith('video/')

  let totalSize = file.size
  if (!totalSize && file.path && fs.existsSync(file.path)) {
    totalSize = fs.statSync(file.path).size
  } else if (!totalSize && file.buffer) {
    totalSize = file.buffer.length
  }

  const metadata = {
    name: originalName,
    ...(parentId ? { parents: [parentId] } : {}),
  }

  // 1. Initiate resumable upload session
  const initRes = await fetch(`${DRIVE_UPLOAD_URL}?uploadType=resumable&fields=id,name,mimeType,size`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': mimeType,
      ...(totalSize ? { 'X-Upload-Content-Length': String(totalSize) } : {}),
    },
    body: JSON.stringify(metadata),
  })

  if (!initRes.ok) {
    const errText = await initRes.text()
    throw new Error(`Google Drive upload init failed (${initRes.status}): ${errText}`)
  }

  const uploadSessionUri = initRes.headers.get('location')
  if (!uploadSessionUri) {
    throw new Error('Google Drive did not return a resumable upload location header.')
  }

  // 2. Stream file content in 8MB chunks (safe for up to 3GB videos without high RAM usage)
  const chunkSize = 8 * 1024 * 1024 // multiple of 256 KiB required by Drive resumable API
  let uploadedFile = null

  if (file.buffer) {
    const putRes = await fetch(uploadSessionUri, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(file.buffer.length),
      },
      body: file.buffer,
    })
    if (!putRes.ok) {
      throw new Error(`Google Drive buffer upload failed (${putRes.status}): ${await putRes.text()}`)
    }
    uploadedFile = await putRes.json()
  } else if (file.path && fs.existsSync(file.path)) {
    const stat = fs.statSync(file.path)
    const size = stat.size
    const fd = await fs.promises.open(file.path, 'r')
    try {
      let offset = 0
      while (offset < size) {
        const end = Math.min(offset + chunkSize, size)
        const length = end - offset
        const buf = Buffer.allocUnsafe(length)
        await fd.read(buf, 0, length, offset)

        const chunkRes = await fetch(uploadSessionUri, {
          method: 'PUT',
          headers: {
            'Content-Type': mimeType,
            'Content-Length': String(length),
            'Content-Range': `bytes ${offset}-${end - 1}/${size}`,
          },
          body: buf,
        })

        if (chunkRes.status === 308) {
          offset = end
          continue
        }
        if (chunkRes.ok) {
          uploadedFile = await chunkRes.json()
          break
        }
        throw new Error(`Google Drive chunk upload failed (${chunkRes.status}): ${await chunkRes.text()}`)
      }
    } finally {
      await fd.close()
    }
  } else {
    throw new Error('No file buffer or valid file path provided for Google Drive upload.')
  }

  if (!uploadedFile?.id) {
    throw new Error('Google Drive upload completed but no file ID was returned.')
  }

  await makeFilePublicReadable(accessToken, uploadedFile.id)
  const urls = buildGoogleDriveUrls(uploadedFile.id)

  return {
    fileId: uploadedFile.id,
    publicId: uploadedFile.id,
    filename: uploadedFile.name || originalName,
    url: urls.previewUrl,
    viewUrl: urls.viewUrl,
    thumbnailUrl: urls.thumbnailUrl,
    mediaType: isVideo ? 'video' : 'image',
  }
}

export async function deleteFromGoogleDrive(fileId) {
  if (!fileId || !isGoogleDriveConfigured()) return { result: 'skipped' }
  try {
    const accessToken = await getAccessToken()
    const res = await fetch(`${DRIVE_FILES_URL}/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (res.status === 204 || res.ok) {
      return { result: 'ok' }
    }
    return { result: 'error', status: res.status }
  } catch (err) {
    console.warn(`[GoogleDrive Delete Warning] ${fileId}:`, err.message)
    return { result: 'error', error: err.message }
  }
}
