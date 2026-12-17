import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'

const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const DRIVE_ABOUT_URL = 'https://www.googleapis.com/drive/v3/about'
const OAUTH_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const OAUTH_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo'

let runtimeDriveConfig = null

export function setDriveRuntimeConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') {
    runtimeDriveConfig = null
    return
  }
  runtimeDriveConfig = {
    clientId: String(cfg.clientId || '').trim(),
    clientSecret: String(cfg.clientSecret || '').trim(),
    refreshToken: String(cfg.refreshToken || '').trim(),
    folderId: String(cfg.folderId || '').trim(),
    rootName: String(cfg.rootName || '').trim() || 'AssetsWeber',
    connectedEmail: String(cfg.connectedEmail || '').trim(),
    updatedAt: cfg.updatedAt || null,
  }
}

export function getDriveConfig() {
  const clientId = runtimeDriveConfig?.clientId || process.env.GOOGLE_DRIVE_CLIENT_ID || ''
  const clientSecret = runtimeDriveConfig?.clientSecret || process.env.GOOGLE_DRIVE_CLIENT_SECRET || ''
  const refreshToken = runtimeDriveConfig?.refreshToken || process.env.GOOGLE_DRIVE_REFRESH_TOKEN || ''
  const folderId = runtimeDriveConfig?.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || ''
  const rootName = runtimeDriveConfig?.rootName || process.env.GOOGLE_DRIVE_ROOT_NAME || 'AssetsWeber'
  const connectedEmail = runtimeDriveConfig?.connectedEmail || ''

  const fromEnv = Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID &&
    process.env.GOOGLE_DRIVE_CLIENT_SECRET &&
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  )
  const fromDb = Boolean(
    runtimeDriveConfig?.clientId &&
    runtimeDriveConfig?.clientSecret &&
    runtimeDriveConfig?.refreshToken
  )

  return {
    clientId: String(clientId).trim(),
    clientSecret: String(clientSecret).trim(),
    refreshToken: String(refreshToken).trim(),
    folderId: String(folderId).trim(),
    rootName: String(rootName).trim() || 'AssetsWeber',
    connectedEmail: String(connectedEmail).trim(),
    source: fromDb ? 'admin' : (fromEnv ? 'env' : 'none'),
  }
}

export function getDrivePublicStatus() {
  const cfg = getDriveConfig()
  return {
    gdriveConfigured: Boolean(cfg.clientId && cfg.clientSecret && cfg.refreshToken),
    oauthReady: Boolean(cfg.clientId && cfg.clientSecret),
    hasClientId: Boolean(cfg.clientId),
    clientIdPreview: cfg.clientId ? `${cfg.clientId.slice(0, 12)}...${cfg.clientId.slice(-16)}` : '',
    hasClientSecret: Boolean(cfg.clientSecret),
    hasRefreshToken: Boolean(cfg.refreshToken),
    folderId: cfg.folderId || '',
    rootName: cfg.rootName || 'AssetsWeber',
    connectedEmail: cfg.connectedEmail || '',
    source: cfg.source,
  }
}

/**
 * Extract a Google Drive folder ID from a Drive folder URL or raw ID.
 */
export function extractGoogleDriveFolderId(input = '') {
  const val = String(input || '').trim()
  if (!val) return ''
  const fMatch = val.match(/\/folders\/([a-zA-Z0-9_-]{10,})/)
  if (fMatch?.[1]) return fMatch[1]
  if (/^[a-zA-Z0-9_-]{15,80}$/.test(val)) return val
  return ''
}

/**
 * Extract a Google Drive file ID from common Drive file URLs or return null.
 * Supports /file/d/<id>/..., /d/<id>/..., ?id=<id>. Ignores folder URLs.
 */
export function extractGoogleDriveId(input = '') {
  const val = String(input || '').trim()
  if (!val) return null
  if (/\/drive\/.*\/folders\//i.test(val) || /\/folders\/[a-zA-Z0-9_-]+/i.test(val)) {
    return null
  }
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
  const cfg = getDriveConfig()
  return Boolean(cfg.clientId && cfg.clientSecret && cfg.refreshToken)
}

export function buildGoogleDriveOAuthUrl({ redirectUri, state }) {
  const cfg = getDriveConfig()
  if (!cfg.clientId || !cfg.clientSecret) {
    throw new Error('Save Google OAuth Client ID and Client Secret first before connecting your Drive account.')
  }
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  })
  return `${OAUTH_AUTH_URL}?${params.toString()}`
}

export async function exchangeGoogleDriveAuthCode({ code, redirectUri }) {
  const cfg = getDriveConfig()
  if (!cfg.clientId || !cfg.clientSecret) {
    throw new Error('Google OAuth Client ID or Client Secret missing.')
  }
  const body = new URLSearchParams({
    code,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  })

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `OAuth code exchange failed (${res.status})`)
  }

  let connectedEmail = cfg.connectedEmail || ''
  try {
    const uRes = await fetch(OAUTH_USERINFO_URL, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    })
    if (uRes.ok) {
      const uData = await uRes.json()
      if (uData.email) connectedEmail = uData.email
    }
  } catch {
    // non-fatal
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || cfg.refreshToken || '',
    connectedEmail,
  }
}

async function getAccessToken() {
  const cfg = getDriveConfig()
  if (!cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
    throw new Error('Google Drive OAuth2 credentials are not configured yet.')
  }

  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    refresh_token: cfg.refreshToken,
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
  const cfg = getDriveConfig()
  let parentId = cfg.folderId || null
  const segments = String(folderPath || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)

  if (!parentId) {
    parentId = await findOrCreateFolder(accessToken, cfg.rootName || 'AssetsWeber', null)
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

export async function verifyGoogleDriveConnection() {
  const accessToken = await getAccessToken()
  const aboutRes = await fetch(`${DRIVE_ABOUT_URL}?fields=user(emailAddress,displayName)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const about = await aboutRes.json().catch(() => ({}))
  if (!aboutRes.ok) {
    throw new Error(about.error?.message || `Google Drive verification failed (${aboutRes.status})`)
  }
  const folderId = await ensureFolderHierarchy(accessToken, 'products/videos')
  return {
    ok: true,
    email: about.user?.emailAddress || getDriveConfig().connectedEmail || '',
    displayName: about.user?.displayName || '',
    folderId,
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

export async function streamGoogleDriveFile(fileId, rangeHeader = '') {
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(String(fileId || ''))) {
    const err = new Error('Invalid Google Drive file ID.')
    err.status = 400
    throw err
  }

  let upstream = null
  const cfg = getDriveConfig()

  if (cfg.clientId && cfg.clientSecret && cfg.refreshToken) {
    const accessToken = await getAccessToken()
    const headers = { Authorization: `Bearer ${accessToken}` }
    if (rangeHeader) headers.Range = rangeHeader
    upstream = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, {
      headers,
    })
  } else {
    const headers = {}
    if (rangeHeader) headers.Range = rangeHeader
    upstream = await fetch(`https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`, {
      headers,
    })
  }

  if (!upstream || (!upstream.ok && upstream.status !== 206)) {
    const status = upstream?.status || 502
    const err = new Error(`Google Drive stream returned HTTP ${status}`)
    err.status = status
    throw err
  }

  const contentType = upstream.headers.get('content-type') || 'video/mp4'
  return {
    status: upstream.status,
    headers: {
      'Content-Type': contentType === 'application/octet-stream' ? 'video/mp4' : contentType,
      ...(upstream.headers.get('content-length') ? { 'Content-Length': upstream.headers.get('content-length') } : {}),
      ...(upstream.headers.get('content-range') ? { 'Content-Range': upstream.headers.get('content-range') } : {}),
      'Accept-Ranges': upstream.headers.get('accept-ranges') || 'bytes',
      'Cache-Control': 'public, max-age=3600',
    },
    stream: upstream.body ? Readable.fromWeb(upstream.body) : null,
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
