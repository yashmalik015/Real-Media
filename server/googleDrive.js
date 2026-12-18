import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'

const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const DRIVE_ABOUT_URL = 'https://www.googleapis.com/drive/v3/about'
const OAUTH_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const OAUTH_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo'

export const PRODUCT_DEMO_VIDEOS_FOLDER = 'Products/Demo Videos'
export const DRIVE_CALLBACK_PATH = '/api/storage/drive/callback'
export const PRODUCTION_DRIVE_REDIRECT_URI = 'https://assetsweber.com/api/storage/drive/callback'

let runtimeDriveConfig = null
let driveConfigLoader = null
let lastConfigSyncMs = 0
let pendingConfigLoad = null

// In-memory OAuth access_token cache (invalidated when config changes or on 401)
let tokenCache = { token: '', expiresAt: 0, configSig: '' }
let pendingTokenRefresh = null

// Lightweight LRU caches for Drive file metadata, thumbnails, and hot video byte ranges
const DEFAULT_STREAM_WINDOW_BYTES = 2 * 1024 * 1024 // 2 MiB progressive window for rapid startup
const MAX_CACHED_CHUNK_BYTES = 2.5 * 1024 * 1024
const CHUNK_CACHE_BUDGET_BYTES = 48 * 1024 * 1024
const CONFIG_RESYNC_TTL_MS = 30 * 1000
const META_CACHE_TTL_MS = 10 * 60 * 1000
const THUMB_CACHE_TTL_MS = 60 * 60 * 1000

const metaCache = new Map()
const chunkCache = new Map()
let chunkCacheBytes = 0
const inFlightChunkFetches = new Map()
const thumbCache = new Map()

export function registerDriveConfigLoader(loaderFn) {
  driveConfigLoader = typeof loaderFn === 'function' ? loaderFn : null
}

function getConfigSig(cfg) {
  return `${cfg?.clientId || ''}:${(cfg?.refreshToken || '').slice(-12)}`
}

export async function ensureDriveConfigLoaded(forceRefresh = false) {
  const hasToken = Boolean(runtimeDriveConfig?.clientId && runtimeDriveConfig?.clientSecret && runtimeDriveConfig?.refreshToken)
  const isStale = Date.now() - lastConfigSyncMs > CONFIG_RESYNC_TTL_MS
  if (!driveConfigLoader) return getDriveConfig()
  if (!forceRefresh && hasToken && !isStale) return getDriveConfig()

  if (!pendingConfigLoad) {
    pendingConfigLoad = Promise.resolve()
      .then(() => driveConfigLoader())
      .then((dbCfg) => {
        if (dbCfg && (dbCfg.clientId || dbCfg.refreshToken)) {
          setDriveRuntimeConfig(dbCfg)
        }
        lastConfigSyncMs = Date.now()
      })
      .catch((err) => {
        console.warn('[GoogleDrive] Could not sync Drive config from DB:', err.message)
      })
      .finally(() => {
        pendingConfigLoad = null
      })
  }
  await pendingConfigLoad
  return getDriveConfig()
}

export async function isGoogleDriveConfiguredAsync() {
  await ensureDriveConfigLoaded()
  return isGoogleDriveConfigured()
}

function lruGet(map, key) {
  const entry = map.get(key)
  if (!entry) return null
  map.delete(key)
  map.set(key, entry)
  return entry
}

function setCachedChunk(key, value) {
  const byteLen = value?.buffer?.length || 0
  if (!byteLen || byteLen > MAX_CACHED_CHUNK_BYTES) return
  if (chunkCache.has(key)) {
    const prev = chunkCache.get(key)
    chunkCacheBytes -= prev?.buffer?.length || 0
    chunkCache.delete(key)
  }
  while (chunkCacheBytes + byteLen > CHUNK_CACHE_BUDGET_BYTES && chunkCache.size > 0) {
    const oldestKey = chunkCache.keys().next().value
    const oldestVal = chunkCache.get(oldestKey)
    chunkCacheBytes -= oldestVal?.buffer?.length || 0
    chunkCache.delete(oldestKey)
  }
  chunkCache.set(key, value)
  chunkCacheBytes += byteLen
}

function normalizeRootName(name) {
  const clean = String(name || '').trim()
  if (!clean || clean === 'AssetsWeber') return 'Assets Weber'
  return clean
}

export function normalizeDriveFolderPath(folder = 'uploads') {
  const raw = String(folder || '').trim()
  if (!raw || raw === 'products/videos' || raw.toLowerCase() === 'products/demo videos') {
    return raw.toLowerCase().startsWith('products') ? PRODUCT_DEMO_VIDEOS_FOLDER : (raw || 'uploads')
  }
  return raw
}

export function setDriveRuntimeConfig(cfg) {
  const prevSig = getConfigSig(runtimeDriveConfig)
  if (!cfg || typeof cfg !== 'object') {
    runtimeDriveConfig = null
    tokenCache = { token: '', expiresAt: 0, configSig: '' }
    return
  }
  runtimeDriveConfig = {
    clientId: String(cfg.clientId || '').trim(),
    clientSecret: String(cfg.clientSecret || '').trim(),
    refreshToken: String(cfg.refreshToken || '').trim(),
    folderId: String(cfg.folderId || '').trim(),
    rootName: normalizeRootName(cfg.rootName),
    connectedEmail: String(cfg.connectedEmail || '').trim(),
    lastVerifiedAt: cfg.lastVerifiedAt || null,
    lastError: String(cfg.lastError || '').trim(),
    updatedAt: cfg.updatedAt || null,
  }
  lastConfigSyncMs = Date.now()
  if (getConfigSig(runtimeDriveConfig) !== prevSig) {
    tokenCache = { token: '', expiresAt: 0, configSig: getConfigSig(runtimeDriveConfig) }
  }
}

export function getDriveConfig() {
  const clientId = runtimeDriveConfig?.clientId || process.env.GOOGLE_DRIVE_CLIENT_ID || ''
  const clientSecret = runtimeDriveConfig?.clientSecret || process.env.GOOGLE_DRIVE_CLIENT_SECRET || ''
  const refreshToken = runtimeDriveConfig?.refreshToken || process.env.GOOGLE_DRIVE_REFRESH_TOKEN || ''
  const folderId = runtimeDriveConfig?.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || ''
  const rootName = normalizeRootName(runtimeDriveConfig?.rootName || process.env.GOOGLE_DRIVE_ROOT_NAME || 'Assets Weber')
  const connectedEmail = runtimeDriveConfig?.connectedEmail || ''
  const lastVerifiedAt = runtimeDriveConfig?.lastVerifiedAt || null
  const lastError = runtimeDriveConfig?.lastError || ''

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
    rootName,
    connectedEmail: String(connectedEmail).trim(),
    lastVerifiedAt,
    lastError: String(lastError).trim(),
    source: fromDb ? 'admin' : (fromEnv ? 'env' : 'none'),
  }
}

export function getDriveOAuthRedirectUri(req = null) {
  const explicit = String(process.env.GOOGLE_DRIVE_REDIRECT_URI || '').trim()
  if (explicit) return explicit

  const hostHeader = req
    ? String(req.headers['x-forwarded-host'] || req.get?.('host') || '').split(',')[0].trim()
    : ''
  const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(hostHeader)

  if (process.env.NODE_ENV !== 'production' && isLocalHost) {
    const proto = String(req?.headers?.['x-forwarded-proto'] || req?.protocol || 'http').split(',')[0].trim()
    return `${proto}://${hostHeader}${DRIVE_CALLBACK_PATH}`
  }

  const publicBase = String(process.env.PUBLIC_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/^https?:\/\/www\./i, 'https://')
  if (publicBase) {
    return `${publicBase}${DRIVE_CALLBACK_PATH}`
  }

  return PRODUCTION_DRIVE_REDIRECT_URI
}

export function getDrivePublicStatus(req = null) {
  const cfg = getDriveConfig()
  const hasCredentials = Boolean(cfg.clientId && cfg.clientSecret && cfg.refreshToken)
  const isHealthy = hasCredentials && !cfg.lastError
  const effectiveRedirectUri = getDriveOAuthRedirectUri(req)
  const isValidClientIdFormat = Boolean(cfg.clientId && /\.apps\.googleusercontent\.com$/i.test(cfg.clientId))
  return {
    gdriveConfigured: hasCredentials,
    connectionState: !hasCredentials ? 'disconnected' : (cfg.lastError ? 'error' : 'connected'),
    verified: isHealthy && Boolean(cfg.lastVerifiedAt),
    oauthReady: Boolean(cfg.clientId && cfg.clientSecret),
    isValidClientIdFormat,
    hasClientId: Boolean(cfg.clientId),
    clientIdPreview: cfg.clientId ? `${cfg.clientId.slice(0, 12)}...${cfg.clientId.slice(-26)}` : '',
    hasClientSecret: Boolean(cfg.clientSecret),
    hasRefreshToken: Boolean(cfg.refreshToken),
    effectiveRedirectUri,
    canonicalProductionRedirectUri: PRODUCTION_DRIVE_REDIRECT_URI,
    callbackPath: DRIVE_CALLBACK_PATH,
    folderId: cfg.folderId || '',
    rootName: cfg.rootName || 'Assets Weber',
    productVideosFolderPath: `${cfg.rootName || 'Assets Weber'} / Products / Demo Videos`,
    connectedEmail: cfg.connectedEmail || '',
    lastVerifiedAt: cfg.lastVerifiedAt || null,
    lastError: cfg.lastError || '',
    source: cfg.source,
  }
}

export function extractGoogleDriveFolderId(input = '') {
  const val = String(input || '').trim()
  if (!val) return ''
  const fMatch = val.match(/\/folders\/([a-zA-Z0-9_-]{10,})/)
  if (fMatch?.[1]) return fMatch[1]
  if (/^[a-zA-Z0-9_-]{15,80}$/.test(val)) return val
  return ''
}

/**
 * Extract Google Drive file ID and optional resourceKey from sharing URLs:
 * - drive.google.com/file/d/FILE_ID/view?...
 * - drive.google.com/open?id=FILE_ID&resourcekey=...
 * - drive.google.com/uc?id=FILE_ID&export=...
 */
export function extractGoogleDriveLinkInfo(input = '') {
  const val = String(input || '').trim()
  if (!val) return { fileId: null, resourceKey: '' }
  if (/\/drive\/.*\/folders\//i.test(val) || /\/folders\/[a-zA-Z0-9_-]+/i.test(val)) {
    return { fileId: null, resourceKey: '' }
  }

  let fileId = null
  const dMatch = val.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{15,})/)
  if (dMatch?.[1]) {
    fileId = dMatch[1]
  } else {
    const idMatch = val.match(/[?&]id=([a-zA-Z0-9_-]{15,})/)
    if (idMatch?.[1]) fileId = idMatch[1]
  }

  let resourceKey = ''
  try {
    const parsed = new URL(val)
    resourceKey = parsed.searchParams.get('resourcekey') || parsed.searchParams.get('resourceKey') || ''
  } catch {
    const rkMatch = val.match(/[?&]resourcekey=([^&#]+)/i)
    if (rkMatch?.[1]) resourceKey = decodeURIComponent(rkMatch[1])
  }

  return { fileId, resourceKey: String(resourceKey || '').trim() }
}

export function extractGoogleDriveId(input = '') {
  return extractGoogleDriveLinkInfo(input).fileId
}

export function isGoogleDriveUrl(url = '') {
  const val = String(url || '').toLowerCase()
  return val.includes('drive.google.com') || val.includes('docs.google.com')
}

export function buildGoogleDriveUrls(fileId, resourceKey = '') {
  if (!fileId) return { viewUrl: '', previewUrl: '', thumbnailUrl: '', downloadUrl: '' }
  const rkParam = resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : ''
  return {
    viewUrl: `https://drive.google.com/file/d/${fileId}/view?usp=sharing${rkParam}`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview${resourceKey ? `?resourcekey=${encodeURIComponent(resourceKey)}` : ''}`,
    thumbnailUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1280${rkParam}`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}${rkParam}`,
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

async function getAccessToken({ forceRefresh = false } = {}) {
  const cfg = await ensureDriveConfigLoaded(forceRefresh)
  if (!cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
    const err = new Error('Google Drive OAuth2 credentials are not connected yet.')
    err.status = 401
    err.code = 'DRIVE_NOT_CONFIGURED'
    throw err
  }

  const sig = getConfigSig(cfg)
  if (!forceRefresh && tokenCache.token && tokenCache.configSig === sig && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token
  }

  if (pendingTokenRefresh && !forceRefresh) {
    return pendingTokenRefresh
  }

  pendingTokenRefresh = (async () => {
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
      const detail = data.error_description || data.error || `HTTP ${res.status}`
      const isRevoked = data.error === 'invalid_grant' || res.status === 400 || res.status === 401
      tokenCache = { token: '', expiresAt: 0, configSig: '' }
      if (runtimeDriveConfig) {
        runtimeDriveConfig.lastError = `Token refresh failed (${detail})`
      }
      const err = new Error(
        isRevoked
          ? 'Google Drive connection has expired or been revoked. Please reconnect Google Drive in Admin.'
          : `Failed to refresh Google Drive access token (${detail})`
      )
      err.status = 401
      err.code = 'DRIVE_AUTH_EXPIRED'
      throw err
    }

    const expiresInSec = Number(data.expires_in) || 3500
    tokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + Math.max(expiresInSec - 120, 60) * 1000,
      configSig: sig,
    }
    if (runtimeDriveConfig) {
      runtimeDriveConfig.lastError = ''
    }
    return data.access_token
  })()

  try {
    return await pendingTokenRefresh
  } finally {
    pendingTokenRefresh = null
  }
}

async function findOrCreateFolder(accessToken, folderName, parentId) {
  const safeName = folderName.replace(/'/g, "\\'")
  let q = `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and trashed=false`
  if (parentId) {
    q += ` and '${parentId}' in parents`
  }

  const searchRes = await fetch(
    `${DRIVE_FILES_URL}?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1&supportsAllDrives=true&includeItemsFromAllDrives=true`,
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
  const createRes = await fetch(`${DRIVE_FILES_URL}?fields=id&supportsAllDrives=true`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(createMeta),
  })
  const created = await createRes.json().catch(() => ({}))
  if (!createRes.ok || !created.id) {
    throw new Error(created.error?.message || `Failed to create Drive folder '${folderName}'`)
  }
  return created.id
}

async function ensureFolderHierarchy(accessToken, folderPath) {
  const cfg = getDriveConfig()
  const normalized = normalizeDriveFolderPath(folderPath)
  let parentId = cfg.folderId || null
  const segments = String(normalized || '')
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)

  if (!parentId) {
    parentId = await findOrCreateFolder(accessToken, cfg.rootName || 'Assets Weber', null)
  }

  for (const seg of segments) {
    parentId = await findOrCreateFolder(accessToken, seg, parentId)
  }
  return parentId
}

export async function verifyGoogleDriveConnection() {
  const accessToken = await getAccessToken()
  const aboutRes = await fetch(`${DRIVE_ABOUT_URL}?fields=user(emailAddress,displayName)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const about = await aboutRes.json().catch(() => ({}))
  if (!aboutRes.ok) {
    const msg = about.error?.message || `Google Drive verification failed (${aboutRes.status})`
    const err = new Error(msg)
    err.status = aboutRes.status === 401 ? 401 : 400
    err.code = aboutRes.status === 401 ? 'DRIVE_AUTH_EXPIRED' : 'DRIVE_VERIFY_FAILED'
    throw err
  }
  const folderId = await ensureFolderHierarchy(accessToken, PRODUCT_DEMO_VIDEOS_FOLDER)
  return {
    ok: true,
    email: about.user?.emailAddress || getDriveConfig().connectedEmail || '',
    displayName: about.user?.displayName || '',
    folderId,
    folderPath: `${getDriveConfig().rootName || 'Assets Weber'} / Products / Demo Videos`,
  }
}

const VIDEO_EXT_MIME = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
}

function isSupportedDriveVideo(mimeType = '', fileName = '') {
  const lowerMime = String(mimeType || '').toLowerCase()
  if (lowerMime.startsWith('video/')) return true
  const ext = path.extname(String(fileName || '')).toLowerCase()
  return Boolean(VIDEO_EXT_MIME[ext])
}

function buildDriveHeaders(accessToken, fileId, resourceKey = '', extra = {}) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    ...extra,
  }
  if (resourceKey && fileId) {
    headers['X-Goog-Drive-Resource-Keys'] = `${fileId}/${resourceKey}`
  }
  return headers
}

/**
 * Inspect and verify that a Google Drive file exists, is accessible to the connected
 * account, can be downloaded, and is a valid video asset.
 */
export async function getDriveVideoMetadata(fileId, resourceKey = '', { bypassCache = false } = {}) {
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(String(fileId || ''))) {
    const err = new Error('Invalid Google Drive file ID.')
    err.status = 400
    err.code = 'INVALID_DRIVE_FILE_ID'
    throw err
  }

  const cacheKey = `${fileId}:${resourceKey}`
  if (!bypassCache) {
    const cached = lruGet(metaCache, cacheKey)
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data
    }
  }

  const cfg = await ensureDriveConfigLoaded()
  let accessToken = await getAccessToken()
  const fields = 'id,name,mimeType,size,trashed,capabilities(canDownload),videoMediaMetadata,thumbnailLink,webViewLink,resourceKey'
  let res = await fetch(
    `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`,
    { headers: buildDriveHeaders(accessToken, fileId, resourceKey) }
  )
  if (res.status === 401) {
    accessToken = await getAccessToken({ forceRefresh: true })
    res = await fetch(
      `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`,
      { headers: buildDriveHeaders(accessToken, fileId, resourceKey) }
    )
  }
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`
    if (res.status === 401) {
      const err = new Error('Google Drive authorization expired or revoked. Please reconnect Google Drive.')
      err.status = 401
      err.code = 'DRIVE_AUTH_EXPIRED'
      throw err
    }
    if (res.status === 403) {
      const acctHint = cfg.connectedEmail ? ` (${cfg.connectedEmail})` : ''
      const err = new Error(
        `Insufficient Drive permissions for this file${acctHint}. Share the video with your connected Google account or select it using Google Drive Picker.`
      )
      err.status = 403
      err.code = 'DRIVE_PERMISSION_DENIED'
      throw err
    }
    if (res.status === 404) {
      const acctHint = cfg.connectedEmail ? ` (${cfg.connectedEmail})` : ''
      const err = new Error(
        `Google Drive file not found or not accessible to the connected app${acctHint}. With narrow drive.file scope, pick the file via Google Drive Picker or upload it directly here.`
      )
      err.status = 404
      err.code = 'DRIVE_FILE_NOT_FOUND'
      throw err
    }
    const err = new Error(`Google Drive metadata check failed: ${apiMsg}`)
    err.status = res.status >= 400 ? res.status : 502
    err.code = 'DRIVE_METADATA_FAILED'
    throw err
  }

  if (data.trashed) {
    const err = new Error('This Google Drive file is in the Trash and cannot be streamed.')
    err.status = 404
    err.code = 'DRIVE_FILE_TRASHED'
    throw err
  }
  if (data.capabilities?.canDownload === false) {
    const err = new Error('Download/streaming is disabled on this Google Drive file.')
    err.status = 403
    err.code = 'DRIVE_PERMISSION_DENIED'
    throw err
  }
  if (!isSupportedDriveVideo(data.mimeType, data.name)) {
    const err = new Error(`Unsupported file type "${data.mimeType || data.name}". Please select a video file (MP4, WebM, MOV, MKV).`)
    err.status = 422
    err.code = 'INVALID_VIDEO_TYPE'
    throw err
  }

  const effectiveRk = data.resourceKey || resourceKey || ''
  const urls = buildGoogleDriveUrls(data.id, effectiveRk)
  const result = {
    fileId: data.id,
    fileName: data.name || `drive-${data.id}.mp4`,
    mimeType: data.mimeType === 'application/octet-stream'
      ? (VIDEO_EXT_MIME[path.extname(String(data.name || '')).toLowerCase()] || 'video/mp4')
      : (data.mimeType || 'video/mp4'),
    size: Number(data.size) || 0,
    resourceKey: effectiveRk,
    webViewLink: data.webViewLink || urls.viewUrl,
    thumbnailUrl: data.thumbnailLink || urls.thumbnailUrl,
    videoMediaMetadata: data.videoMediaMetadata || null,
  }
  metaCache.set(cacheKey, { data: result, expiresAt: Date.now() + META_CACHE_TTL_MS })
  return result
}

export async function getGoogleDriveThumbnail(fileId, resourceKey = '') {
  const cached = lruGet(thumbCache, `${fileId}:${resourceKey}`)
  if (cached && Date.now() < cached.expiresAt) {
    return cached
  }
  const meta = await getDriveVideoMetadata(fileId, resourceKey)
  const link = meta.thumbnailUrl
  if (!link) {
    const err = new Error('No thumbnail available for this video.')
    err.status = 404
    throw err
  }
  const accessToken = await getAccessToken()
  let imgRes = await fetch(link, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!imgRes.ok) {
    imgRes = await fetch(link)
  }
  if (!imgRes.ok) {
    const err = new Error(`Thumbnail unavailable (${imgRes.status})`)
    err.status = imgRes.status
    throw err
  }
  const buffer = Buffer.from(await imgRes.arrayBuffer())
  const contentType = imgRes.headers.get('content-type') || 'image/jpeg'
  const entry = { buffer, contentType, expiresAt: Date.now() + THUMB_CACHE_TTL_MS }
  if (thumbCache.size >= 64) {
    const oldest = thumbCache.keys().next().value
    thumbCache.delete(oldest)
  }
  thumbCache.set(`${fileId}:${resourceKey}`, entry)
  return entry
}

/**
 * Upload a local file or Buffer to Google Drive using resumable chunked upload (API v3).
 * Returns confirmed Drive file ID and metadata.
 */
export async function uploadToGoogleDrive(file, folder = PRODUCT_DEMO_VIDEOS_FOLDER) {
  const accessToken = await getAccessToken()
  const parentId = await ensureFolderHierarchy(accessToken, folder)

  const rawName = path.basename(String(file.originalname || (file.path ? path.basename(file.path) : `upload-${Date.now()}`)))
  const safeName = rawName.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || `video-${Date.now()}.mp4`
  const mimeType = file.mimetype || VIDEO_EXT_MIME[path.extname(safeName).toLowerCase()] || 'application/octet-stream'
  const isVideo = mimeType.startsWith('video/')

  let totalSize = file.size
  if (!totalSize && file.path && fs.existsSync(file.path)) {
    totalSize = fs.statSync(file.path).size
  } else if (!totalSize && file.buffer) {
    totalSize = file.buffer.length
  }

  const metadata = {
    name: safeName,
    ...(parentId ? { parents: [parentId] } : {}),
  }

  const initRes = await fetch(
    `${DRIVE_UPLOAD_URL}?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink,thumbnailLink,resourceKey`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        ...(totalSize ? { 'X-Upload-Content-Length': String(totalSize) } : {}),
      },
      body: JSON.stringify(metadata),
    }
  )

  if (!initRes.ok) {
    const errText = await initRes.text()
    throw new Error(`Google Drive upload init failed (${initRes.status}): ${errText}`)
  }

  const uploadSessionUri = initRes.headers.get('location')
  if (!uploadSessionUri) {
    throw new Error('Google Drive did not return a resumable upload location header.')
  }

  const chunkSize = 8 * 1024 * 1024 // 8 MiB (multiple of 256 KiB required by Drive resumable API)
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
      throw new Error(`Google Drive upload failed (${putRes.status}): ${await putRes.text()}`)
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

        let chunkRes = null
        let lastChunkErr = null
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            chunkRes = await fetch(uploadSessionUri, {
              method: 'PUT',
              headers: {
                'Content-Type': mimeType,
                'Content-Length': String(length),
                'Content-Range': `bytes ${offset}-${end - 1}/${size}`,
              },
              body: buf,
            })
            if (chunkRes.status === 308 || chunkRes.ok) {
              break
            }
            if (chunkRes.status >= 500 && attempt < 2) {
              await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
              continue
            }
            break
          } catch (netErr) {
            lastChunkErr = netErr
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
            }
          }
        }

        if (!chunkRes) {
          throw new Error(`Google Drive chunk upload failed: ${lastChunkErr?.message || 'Network error'}`)
        }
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
    throw new Error('Google Drive upload completed without a confirmed file ID.')
  }

  const rk = uploadedFile.resourceKey || ''
  const urls = buildGoogleDriveUrls(uploadedFile.id, rk)
  const confirmedSize = Number(uploadedFile.size) || Number(totalSize) || 0
  const confirmedMime = uploadedFile.mimeType || mimeType

  return {
    fileId: uploadedFile.id,
    publicId: uploadedFile.id,
    filename: uploadedFile.name || safeName,
    mimeType: confirmedMime,
    size: confirmedSize,
    resourceKey: rk,
    url: urls.viewUrl,
    viewUrl: uploadedFile.webViewLink || urls.viewUrl,
    thumbnailUrl: uploadedFile.thumbnailLink || urls.thumbnailUrl,
    mediaType: isVideo ? 'video' : 'image',
  }
}

export function parseByteRange(rangeHeader, totalSize = null) {
  if (!rangeHeader) return { valid: true, hasRange: false }
  const raw = String(rangeHeader).trim()
  const match = raw.match(/^bytes=(\d*)-(\d*)$/i)
  if (!match || (match[1] === '' && match[2] === '')) {
    return { valid: false, hasRange: true }
  }

  let start = match[1] === '' ? null : Number(match[1])
  let end = match[2] === '' ? null : Number(match[2])

  if ((start !== null && !Number.isFinite(start)) || (end !== null && !Number.isFinite(end))) {
    return { valid: false, hasRange: true }
  }

  if (totalSize !== null && Number.isFinite(totalSize) && totalSize >= 0) {
    if (totalSize === 0) return { valid: false, hasRange: true }
    if (start === null) {
      // Suffix-byte-range: bytes=-N
      const suffix = end
      if (suffix <= 0) return { valid: false, hasRange: true }
      start = Math.max(totalSize - suffix, 0)
      end = totalSize - 1
    } else {
      if (end === null || end >= totalSize) end = totalSize - 1
      if (start >= totalSize || start > end) {
        return { valid: false, hasRange: true }
      }
    }
    return {
      valid: true,
      hasRange: true,
      start,
      end,
      normalizedHeader: `bytes=${start}-${end}`,
    }
  }

  if (start !== null && end !== null && start > end) {
    return { valid: false, hasRange: true }
  }

  return {
    valid: true,
    hasRange: true,
    start,
    end,
    normalizedHeader: raw,
  }
}

/**
 * Stream a file from Google Drive API v3 using connected OAuth authorization,
 * supporting GET, HEAD, 200, 206 Partial Content, and 416 Range Not Satisfiable.
 */
export async function streamGoogleDriveFile(fileId, rangeOrOptions = '') {
  const opts = typeof rangeOrOptions === 'string'
    ? { rangeHeader: rangeOrOptions, method: 'GET', resourceKey: '', signal: undefined }
    : (rangeOrOptions || {})

  const rangeHeader = String(opts.rangeHeader || '').trim()
  const method = String(opts.method || 'GET').toUpperCase()
  const resourceKey = String(opts.resourceKey || '').trim()
  const signal = opts.signal
  const cachePublic = Boolean(opts.cachePublic)
  let knownSize = Number(opts.knownSize) || 0
  let knownMimeType = String(opts.knownMimeType || '').trim()

  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(String(fileId || ''))) {
    const err = new Error('Invalid Google Drive file ID.')
    err.status = 400
    err.code = 'INVALID_DRIVE_FILE_ID'
    throw err
  }

  const parsedSyntax = parseByteRange(rangeHeader)
  if (!parsedSyntax.valid) {
    return {
      status: 416,
      headers: {
        'Content-Range': 'bytes */*',
        'Accept-Ranges': 'bytes',
      },
      stream: null,
    }
  }

  let accessToken = await getAccessToken()

  if (!knownSize || !knownMimeType || method === 'HEAD') {
    const cachedMeta = lruGet(metaCache, `${fileId}:${resourceKey}`)
    if (cachedMeta && Date.now() < cachedMeta.expiresAt) {
      knownSize = knownSize || cachedMeta.data.size || 0
      knownMimeType = knownMimeType || cachedMeta.data.mimeType || 'video/mp4'
    } else if (method === 'HEAD' || (parsedSyntax.hasRange && parsedSyntax.end === null)) {
      const meta = await getDriveVideoMetadata(fileId, resourceKey)
      knownSize = meta.size || 0
      knownMimeType = meta.mimeType || 'video/mp4'
    }
  }

  const cachePolicyHeader = cachePublic
    ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
    : 'private, max-age=300'

  if (method === 'HEAD') {
    const total = knownSize || 0
    if (rangeHeader) {
      const resolved = parseByteRange(rangeHeader, total)
      if (!resolved.valid) {
        return {
          status: 416,
          headers: {
            'Content-Range': `bytes */${total}`,
            'Accept-Ranges': 'bytes',
          },
          stream: null,
        }
      }
      const chunkLen = resolved.end - resolved.start + 1
      return {
        status: 206,
        headers: {
          'Content-Type': knownMimeType || 'video/mp4',
          'Content-Length': String(chunkLen),
          'Content-Range': `bytes ${resolved.start}-${resolved.end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': cachePolicyHeader,
          ...(total ? { ETag: `W/"${fileId}-${total}"` } : {}),
          Vary: 'Range',
        },
        stream: null,
      }
    }
    return {
      status: 200,
      headers: {
        'Content-Type': knownMimeType || 'video/mp4',
        ...(total > 0 ? { 'Content-Length': String(total) } : {}),
        'Accept-Ranges': 'bytes',
        'Cache-Control': cachePolicyHeader,
        ...(total ? { ETag: `W/"${fileId}-${total}"` } : {}),
        Vary: 'Range',
      },
      stream: null,
    }
  }

  // Clamp unbounded open-ended range requests (e.g. "bytes=0-") to 2 MiB windows
  // when total file size exceeds 2 MiB so browsers get instant fast-start 206 frames.
  let effectiveRangeHeader = rangeHeader
  let reqStart = parsedSyntax.start
  let reqEnd = parsedSyntax.end

  if (parsedSyntax.hasRange && knownSize > 0) {
    const resolved = parseByteRange(rangeHeader, knownSize)
    if (!resolved.valid) {
      return {
        status: 416,
        headers: {
          'Content-Range': `bytes */${knownSize}`,
          'Accept-Ranges': 'bytes',
        },
        stream: null,
      }
    }
    reqStart = resolved.start
    reqEnd = resolved.end
    if (parsedSyntax.end === null && knownSize > DEFAULT_STREAM_WINDOW_BYTES) {
      reqEnd = Math.min(reqStart + DEFAULT_STREAM_WINDOW_BYTES - 1, knownSize - 1)
    }
    effectiveRangeHeader = `bytes=${reqStart}-${reqEnd}`
  }

  // Serve small bounded ranges directly from LRU chunk cache when available
  const expectedBytes = (reqStart !== null && reqEnd !== null) ? (reqEnd - reqStart + 1) : 0
  const canCacheChunk = Boolean(effectiveRangeHeader && expectedBytes > 0 && expectedBytes <= MAX_CACHED_CHUNK_BYTES)
  const chunkKey = `${fileId}:${effectiveRangeHeader}`

  if (canCacheChunk) {
    const cachedChunk = lruGet(chunkCache, chunkKey)
    if (cachedChunk) {
      return {
        status: cachedChunk.status,
        headers: {
          ...cachedChunk.headers,
          'Cache-Control': cachePolicyHeader,
        },
        stream: Readable.from(cachedChunk.buffer),
      }
    }
  }

  const fetchUpstreamRange = async (tok) => fetch(
    `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: buildDriveHeaders(tok, fileId, resourceKey, {
        ...(effectiveRangeHeader ? { Range: effectiveRangeHeader } : {}),
      }),
      signal,
    }
  )

  if (canCacheChunk && inFlightChunkFetches.has(chunkKey)) {
    const shared = await inFlightChunkFetches.get(chunkKey)
    return {
      status: shared.status,
      headers: {
        ...shared.headers,
        'Cache-Control': cachePolicyHeader,
      },
      stream: Readable.from(shared.buffer),
    }
  }

  const executeUpstream = async () => {
    let upstream = await fetchUpstreamRange(accessToken)
    if (upstream.status === 401) {
      accessToken = await getAccessToken({ forceRefresh: true })
      upstream = await fetchUpstreamRange(accessToken)
    }
    return upstream
  }

  const upstream = await executeUpstream()

  if (upstream.status === 416) {
    return {
      status: 416,
      headers: {
        'Content-Range': upstream.headers.get('content-range') || (knownSize ? `bytes */${knownSize}` : 'bytes */*'),
        'Accept-Ranges': 'bytes',
      },
      stream: null,
    }
  }

  if (!upstream.ok && upstream.status !== 206) {
    const status = upstream.status
    if (status === 401) {
      const err = new Error('Google Drive authorization expired. Reconnect Google Drive in Admin.')
      err.status = 401
      err.code = 'DRIVE_AUTH_EXPIRED'
      throw err
    }
    if (status === 403) {
      const err = new Error('Insufficient permissions to stream this Google Drive video.')
      err.status = 403
      err.code = 'DRIVE_PERMISSION_DENIED'
      throw err
    }
    if (status === 404) {
      const err = new Error('Video file not found in connected Google Drive.')
      err.status = 404
      err.code = 'DRIVE_FILE_NOT_FOUND'
      throw err
    }
    const err = new Error(`Google Drive stream returned HTTP ${status}`)
    err.status = status >= 400 ? status : 502
    err.code = 'DRIVE_STREAM_FAILED'
    throw err
  }

  const rawType = upstream.headers.get('content-type') || knownMimeType || 'video/mp4'
  const contentType = rawType === 'application/octet-stream' ? (knownMimeType || 'video/mp4') : rawType
  const contentRangeHeader = upstream.headers.get('content-range') || ''
  const contentLenHeader = upstream.headers.get('content-length') || ''

  const headers = {
    'Content-Type': contentType,
    ...(contentLenHeader ? { 'Content-Length': contentLenHeader } : {}),
    ...(contentRangeHeader ? { 'Content-Range': contentRangeHeader } : {}),
    'Accept-Ranges': upstream.headers.get('accept-ranges') || 'bytes',
    'Cache-Control': cachePolicyHeader,
    ...(knownSize ? { ETag: `W/"${fileId}-${knownSize}"` } : {}),
    Vary: 'Range',
  }

  if (canCacheChunk && upstream.body) {
    const p = (async () => {
      const buf = Buffer.from(await upstream.arrayBuffer())
      const entry = {
        status: upstream.status,
        headers: {
          ...headers,
          'Content-Length': String(buf.length),
        },
        buffer: buf,
      }
      setCachedChunk(chunkKey, entry)
      return entry
    })()
    inFlightChunkFetches.set(chunkKey, p)
    try {
      const entry = await p
      return {
        status: entry.status,
        headers: entry.headers,
        stream: Readable.from(entry.buffer),
      }
    } finally {
      inFlightChunkFetches.delete(chunkKey)
    }
  }

  return {
    status: upstream.status,
    headers,
    stream: upstream.body ? Readable.fromWeb(upstream.body) : null,
  }
}

export async function deleteFromGoogleDrive(fileId) {
  if (!fileId || !isGoogleDriveConfigured()) return { result: 'skipped' }
  try {
    const accessToken = await getAccessToken()
    const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?supportsAllDrives=true`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return { result: res.ok ? 'ok' : `http_${res.status}` }
  } catch (err) {
    console.warn('[GoogleDrive Delete Warning]:', err.message)
    return { result: 'error', message: err.message }
  }
}
