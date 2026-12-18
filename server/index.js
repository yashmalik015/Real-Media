import 'dotenv/config'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import http from 'node:http'
import { Server as SocketIOServer } from 'socket.io'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import multer from 'multer'
import Razorpay from 'razorpay'
import jwt from 'jsonwebtoken'
import { createDatabase, id, now } from './database.js'
import { deleteFromCloudinary } from './cloudinary.js'
import { buildGoogleDriveUrls, deleteFromGoogleDrive, extractGoogleDriveId, isGoogleDriveConfigured, isGoogleDriveUrl, registerDriveConfigLoader, setDriveRuntimeConfig } from './googleDrive.js'
import { isCloudinaryConfigured, uploadFile, uploadsDirectory } from './fileStorage.js'
import { registerV2Routes } from './v2Routes.js';
import { registerAiRoutes } from './aiChat.js';
import { registerWorkspaceRoutes } from './workspace/workspaceRoutes.js';
import { registerCommerceRoutes } from './commerceRoutes.js';
import { verifyJwt, requireRoles, firebaseLoginHandler } from './middleware/auth.js';
import { signAccessToken, signRefreshToken, hashRefreshToken, verifyToken } from './utils/jwt.js';
import { sendPurchaseNotifications } from './utils/notifications.js';
import { isAdminEmail } from './utils/adminAllowlist.js';
import { migrateLegacyProductVideos } from './utils/migrateProductVideos.js';

// Safely load .env file if it exists locally, without crashing if absent (e.g. production host environments)
try {
  const envPath = path.resolve(process.cwd(), '.env')
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8')
    for (const line of envConfig.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eqIdx = trimmed.indexOf('=')
      if (eqIdx > 0) {
        const key = trimmed.substring(0, eqIdx).trim()
        let val = trimmed.substring(eqIdx + 1).trim()
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1)
        }
        if (key && !process.env[key]) {
          process.env[key] = val
        }
      }
    }
  }
} catch (_envErr) {
  // Ignore env file errors in production
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const rawPort = process.env.PORT || process.env.API_PORT || 4000
const PORT = (typeof rawPort === 'string' && isNaN(Number(rawPort)))
  ? rawPort
  : (Number(rawPort) || 4000)
const TEAM_ACCESS_ID = process.env.TEAM_ACCESS_ID
const TEAM_ACCESS_PASSWORD = process.env.TEAM_ACCESS_PASSWORD
const JWT_SECRET = process.env.JWT_SECRET
const MAX_UPLOAD_GB = Number(process.env.MAX_UPLOAD_GB || 3)
const CORS_ORIGIN = process.env.CORS_ORIGIN
const FRONTEND_ONLY = (process.env.FRONTEND_ONLY === 'true' || process.env.FRONTEND_ONLY === '1')

const isValidRzpCred = (v) => Boolean(v && !String(v).includes('<') && !String(v).includes('>') && String(v).trim().length >= 10)

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET

const razorpay = (isValidRzpCred(RAZORPAY_KEY_ID) && isValidRzpCred(RAZORPAY_KEY_SECRET)) ? new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
}) : null;

let repository = null
let dbAvailable = false
const app = express()

app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(helmet({
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: false,
}))
// Explicitly list allowed origins so credentials:true works correctly.
// Browser spec forbids credentials with a wildcard origin.
const ALLOWED_ORIGINS = CORS_ORIGIN
  ? CORS_ORIGIN.split(',').map((o) => o.trim())
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
      'http://localhost:4000',
      'http://127.0.0.1:4000',
      'https://assetsweber.com',
      'https://www.assetsweber.com',
    ]

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Postman, same-origin via Vite proxy)
    if (!origin) return cb(null, true)
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true)
    return cb(new Error(`CORS: origin '${origin}' not allowed`))
  },
  credentials: true,
}))
app.use(express.json({
  limit: '100mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf
  },
}))
app.use(express.urlencoded({ extended: true, limit: '100mb' }))
app.use(cookieParser())
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  skip: (req) =>
    req.path.startsWith('/storage/drive/stream/') ||
    req.path.startsWith('/storage/gdrive/stream/') ||
    req.path.startsWith('/storage/drive/thumbnail/') ||
    /\/products\/[^/]+\/(demo-video\/stream|thumbnail)/i.test(req.path),
  standardHeaders: true,
  legacyHeaders: false,
}))

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 auth requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts from this IP, please try again after 15 minutes.' }
})
app.use('/api/auth', authRateLimiter)
// Progressive HTTP 206 Partial Content streaming for uploaded video playback (Express 5 compatible)
app.use('/uploads', (req, res, next) => {
  if (req.method !== 'GET') return next()
  let relPath = req.path ? decodeURIComponent(req.path.replace(/^\//, '')) : ''
  if (!relPath) return next()
  let filePath = path.join(uploadsDirectory(), relPath)
  if (!fs.existsSync(filePath) && relPath.includes('%')) {
    try {
      const twiceDecoded = decodeURIComponent(relPath)
      const altPath = path.join(uploadsDirectory(), twiceDecoded)
      if (fs.existsSync(altPath)) {
        relPath = twiceDecoded
        filePath = altPath
      }
    } catch { /* ignore malformed escapes */ }
  }
  if (!fs.existsSync(filePath)) return next()

  const ext = path.extname(filePath).toLowerCase()
  const isVideo = ['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'].includes(ext)
  if (!isVideo) return next()

  const stat = fs.statSync(filePath)
  const fileSize = stat.size
  const range = req.headers.range

  const mimeMap = {
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
    '.m4v': 'video/x-m4v',
  }
  const contentType = mimeMap[ext] || 'video/mp4'

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-')
    const start = parseInt(parts[0], 10)
    // 2MB chunk buffer for instant zero-buffering playback & seeking
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 2 * 1024 * 1024 - 1, fileSize - 1)
    const chunkSize = end - start + 1
    const fileStream = fs.createReadStream(filePath, { start, end })

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
    fileStream.pipe(res)
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
    fs.createReadStream(filePath).pipe(res)
  }
})
app.use('/uploads', express.static(uploadsDirectory()))

app.use('/assets', express.static(path.join(rootDir, 'public', 'assets')))

// AI task assistant: registered before the database guard so the chat works without a database.
// Only website auto-deploys use it (through getDb), and they report when it is unavailable.
registerAiRoutes(app, { frontendOnly: FRONTEND_ONLY, getDb: () => repository?.db || null })

// If the database is not available, return 503 for API routes except health.
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next()
  if (FRONTEND_ONLY) return res.status(404).json({ message: 'API disabled (frontend-only deployment).' })
  if (!dbAvailable || !repository) return res.status(503).json({ message: 'Service Unavailable: database not connected.' })
  next()
})

const distDir = path.join(rootDir, 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next()
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

const tempUploadsDir = path.resolve(uploadsDirectory(), 'temp')
fs.mkdirSync(tempUploadsDir, { recursive: true })

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, tempUploadsDir),
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `${unique}${ext}`)
    }
  }),
  limits: { fileSize: MAX_UPLOAD_GB * 1024 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const forbidden = ['.exe', '.sh', '.bat', '.cmd', '.msi', '.php', '.js', '.py', '.rb']
    if (forbidden.includes(ext)) {
      return cb(new Error('File type not allowed for security reasons.'))
    }
    cb(null, true)
  }
})

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

function verifyPassword(password, stored) {
  if (!stored) return false
  const [salt, hash] = stored.split(':')
  const check = crypto.scryptSync(password, salt, 64)
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), check)
}

function publicUser(user) {
  if (!user) return null
  const rest = { ...user }
  delete rest.passwordHash
  delete rest.password_hash
  if (isAdminEmail(rest.email)) {
    rest.role = 'team'
  }
  return rest
}

const requireAuth = verifyJwt;

async function createAuthResponse(user) {
  const role = isAdminEmail(user.email) ? 'team' : user.role;
  const accessToken = signAccessToken({ sub: user.id, role, email: user.email });
  const refreshToken = signRefreshToken({ sub: user.id });
  // Store hashed refresh token with expiration
  const expiresAt = new Date(Date.now() + parseDuration(process.env.JWT_REFRESH_EXPIRES_IN || '7d'));
  await repository.saveRefreshToken(user.id, hashRefreshToken(refreshToken), expiresAt);
  return { accessToken, refreshToken, user: publicUser({ ...user, role }) };
}

/** Parse a duration string like '7d', '15m', '1h' into milliseconds */
function parseDuration(str) {
  const match = str.match(/^(\d+)([smhd])$/)
  if (!match) return 7 * 24 * 60 * 60 * 1000 // default 7 days
  const val = parseInt(match[1], 10)
  switch (match[2]) {
    case 's': return val * 1000
    case 'm': return val * 60 * 1000
    case 'h': return val * 60 * 60 * 1000
    case 'd': return val * 24 * 60 * 60 * 1000
    default: return 7 * 24 * 60 * 60 * 1000
  }
}

// Keep backward-compat alias so v2Routes and existing callers still work
const createSessionResponse = createAuthResponse;

async function serviceQuestions(service) {
  const base = [
    'What is the main goal of this project?',
    'Who is the target audience?',
    'What deadline or launch date should we plan around?',
    'What budget range should the team keep in mind?',
    'Do you have references, examples, competitors, or a style direction?',
  ]

  const byService = {
    'Video Editing': [
      'Which platform is this for: YouTube, Instagram, ads, or something else?',
      'What final duration and format do you need?',
      'What editing style should we follow: cinematic, fast reels, documentary, gaming, corporate, or music video?',
      'Do you need subtitles, voiceover, sound design, motion graphics, thumbnails, or color grading?',
    ],
    'VFX': [
      'What type of VFX do you need: compositing, CGI, motion tracking, or full scene build?',
      'What is the source footage format and resolution?',
      'Do you have reference films, shots, or mood boards for the look you want?',
      'How many shots or scenes need VFX work?',
    ],
    'Web Development': [
      'What pages do you need on the website?',
      'Do you need payments, bookings, forms, admin panel, or user login?',
      'Do you already have brand assets, domain, hosting, and copy?',
      'Which websites do you like visually or functionally?',
    ],
    'App Development': [
      'Should this be Android, iOS, or both?',
      'What are the must-have screens and user roles?',
      'Do you need payments, maps, chat, notifications, or admin controls?',
      'Do you have an existing API/backend or should we build it?',
    ],
    'Software Development': [
      'Which business process should this software automate?',
      'Who will use it and what permissions do they need?',
      'What data needs to be imported, exported, or reported?',
      'Do you need dashboards, invoices, CRM, inventory, or workflow approvals?',
    ],
    'Game Development': [
      'What genre, platform, and core gameplay loop do you want?',
      'Should it be 2D, 3D, single-player, multiplayer, or online?',
      'What art style and reference games should guide the experience?',
      'Do you need monetization, levels, leaderboard, or player accounts?',
    ],
    Marketing: [
      'Which platform should we focus on first?',
      'What product, offer, or funnel are we promoting?',
      'What audience, location, and budget should the campaign target?',
      'Do you need content creation, ad creatives, copywriting, or analytics reporting?',
    ],
  }

  return [...base, ...(byService[service] || [])]
}

async function notifyTeam(project, clientName) {
  const teamUsers = await repository.teamUsers()
  await Promise.all(teamUsers.map((teamUser) => repository.notify(teamUser.id, project.id, 'New client project', `${clientName} submitted ${project.title}.`)))
}

async function filePayload(file, projectId) {
  const uploaded = await uploadFile(file, `projects/${projectId}`)
  return {
    id: id('file'),
    projectId,
    originalName: file.originalname,
    filename: uploaded.filename,
    size: file.size,
    mimetype: file.mimetype,
    url: uploaded.url,
    uploadedAt: now(),
  }
}

app.get('/api/health', (_req, res) => {
  if (!dbAvailable) {
    return res.status(503).json({
      ok: false,
      database: 'disconnected',
      message: 'Service Unavailable: database not connected.'
    })
  }
  res.json({
    ok: true,
    database: 'connected',
    uploadLimitGb: MAX_UPLOAD_GB,
    teamAccessIdLength: TEAM_ACCESS_ID.length,
    // Whether the AI assistant's settings are present (yes/no only; never the values).
    ai: {
      geminiKeySet: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      geminiModelSet: Boolean((process.env.GEMINI_MODEL || '').trim()),
      geminiModelValid: /^(models\/)?[A-Za-z0-9._-]+$/.test((process.env.GEMINI_MODEL || '').trim()),
      vercelTokenSet: Boolean((process.env.VERCEL_TOKEN || '').trim()),
      jwtSecretSet: Boolean(process.env.JWT_SECRET),
    },
  })
})

app.post('/api/auth/client', async (req, res) => {
  const { mode = 'login', name = '', email = '', password = '' } = req.body
  const cleanEmail = email.trim().toLowerCase()
  if (!cleanEmail || !password || (mode === 'register' && !name.trim())) {
    return res.status(400).json({ message: 'Name, email, and password are required.' })
  }

  let user = await repository.findClientByEmail(cleanEmail)
  if (mode === 'register') {
    if (user) return res.status(409).json({ message: 'Client account already exists. Please login.' })
    user = await repository.insertUser({
      id: id('user'),
      role: 'client',
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      teamId: null,
      teamCategory: null,
      googleId: null,
      createdAt: now(),
    })
  } else if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid client login.' })
  }

  const authResult = await createAuthResponse(user)
  // Set refresh token as HttpOnly session cookie
  res.cookie('refreshToken', authResult.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  })
  res.json({ accessToken: authResult.accessToken, user: authResult.user })
})

app.post('/api/auth/team', async (req, res) => {
  try {
    const { teamId = '', password = '', name = 'Buildbig Team' } = req.body
    
    if (!TEAM_ACCESS_ID || !TEAM_ACCESS_PASSWORD) {
      return res.status(500).json({ message: 'Team authentication is not properly configured on the server.' })
    }

    if (teamId !== TEAM_ACCESS_ID) {
      return res.status(401).json({ message: 'Invalid Team ID.' })
    }
    
    if (password !== TEAM_ACCESS_PASSWORD) {
      return res.status(401).json({ message: 'Invalid Team Password.' })
    }

    const legacyEmail = `${name.trim()}@team.internal`.toLowerCase()
    let user = await repository.findTeamUser(TEAM_ACCESS_ID)
    if (!user) {
      user = await repository.findUserByEmail(legacyEmail)
      if (user?.role !== 'team') user = null
    }

    if (!user) {
      user = await repository.ensureTeamUser({
        id: id('team'),
        role: 'team',
        name: name.trim() || 'Buildbig Team',
        email: legacyEmail,
        passwordHash: null,
        teamId: TEAM_ACCESS_ID,
        teamCategory: null,
        googleId: null,
        createdAt: now(),
      })
    }

    if (!user) {
      return res.status(404).json({ message: 'Team account not found.' })
    }

    const authResult = await createAuthResponse(user)
    res.cookie('refreshToken', authResult.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    })
    res.json({ accessToken: authResult.accessToken, user: authResult.user })
  } catch (err) {
    console.error('[auth/team]', err.message)
    res.status(500).json({ message: 'Internal server error.' })
  }
})

// ── Token Refresh ──
app.post('/api/auth/refresh', async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken
    if (!token) return res.status(400).json({ message: 'Refresh token missing.' })

    const payload = verifyToken(token)
    if (!payload) return res.status(401).json({ message: 'Invalid or expired refresh token.' })

    const tokenHash = hashRefreshToken(token)
    const stored = await repository.findRefreshToken(tokenHash)
    if (!stored) return res.status(401).json({ message: 'Refresh token not recognized.' })

    // Check expiration
    if (new Date(stored.expires_at) < new Date()) {
      await repository.deleteRefreshToken(tokenHash)
      return res.status(401).json({ message: 'Refresh token expired.' })
    }

    // Rotate: delete old, issue new
    await repository.deleteRefreshToken(tokenHash)

    const user = await repository.findUserById(payload.sub)
    if (!user) return res.status(401).json({ message: 'User not found.' })

    const authResult = await createAuthResponse(user)
    res.cookie('refreshToken', authResult.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    })
    res.json({ accessToken: authResult.accessToken, user: authResult.user })
  } catch (err) {
    console.error('[auth/refresh]', err.message)
    res.status(500).json({ message: 'Internal server error.' })
  }
})

// ── Logout ──
app.post('/api/auth/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader) {
      const token = authHeader.replace(/^Bearer\s+/i, '')
      const payload = verifyToken(token)
      const userId = payload?.sub || payload?.id
      if (userId) {
        await repository.deleteAllRefreshTokensForUser(userId).catch(() => {})
      }
      await repository.deleteSession(token).catch(() => {})
    }
  } catch (err) {
    console.error('[auth/logout]', err.message)
  }
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  })
  res.json({ ok: true, success: true })
})

app.get('/api/me', requireAuth, async (req, res) => {
  const userId = req.user.sub || req.user.id
  let user = await repository.findUserById(userId)
  if (!user && req.user.email) {
    user = await repository.findUserByEmail(req.user.email)
  }
  if (!user) return res.status(404).json({ message: 'User not found.' })
  if (isAdminEmail(user.email)) {
    user.role = 'team'
  }
  res.json({ user: publicUser(user) })
})

app.get('/api/questions/:service', requireAuth, (req, res) => {
  res.json({ questions: serviceQuestions(req.params.service) })
})

app.get('/api/portfolio', requireAuth, async (_req, res) => {
  res.json({ portfolio: await repository.portfolio() })
})

app.get('/api/portfolio/public', async (_req, res) => {
  res.json({ portfolio: await repository.portfolio() })
})

app.post('/api/portfolio', requireAuth, upload.fields([
  { name: 'media', maxCount: 1 },
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]), async (req, res) => {
  if (req.user.role !== 'team') {
    return res.status(403).json({ message: 'Only team members can add portfolio work.' })
  }

  const { title = '', service = '', description = '', client = '', outcome = '' } = req.body
  if (!title.trim() || !service.trim() || !description.trim()) {
    return res.status(400).json({ message: 'Project name, service, and description are required.' })
  }

  const file = req.file || req.files?.media?.[0] || req.files?.video?.[0]
  const timestamp = now()
  const uploaded = file ? await uploadFile(file, `portfolio/${service.trim() || 'general'}`) : null
  const rawLink = (req.body.driveLink || req.body.videoUrl || req.body.mediaUrl || '').trim()
  const driveId = !uploaded && isGoogleDriveUrl(rawLink) ? extractGoogleDriveId(rawLink) : null
  const driveUrls = driveId ? buildGoogleDriveUrls(driveId) : null

  const finalMediaUrl = uploaded?.url || driveUrls?.previewUrl || rawLink || ''
  const finalThumbnail = uploaded?.thumbnailUrl || driveUrls?.thumbnailUrl || (req.body.thumbnail || '').trim()
  const finalMediaType = uploaded?.mediaType || (file?.mimetype?.startsWith('video/') || driveId || /\.(mp4|webm|mov|mkv)/i.test(rawLink) || rawLink.includes('youtu') ? 'video' : 'image')

  const portfolioItem = await repository.createPortfolio({
    id: id('portfolio'),
    title: title.trim(),
    service: service.trim(),
    description: description.trim(),
    client: client.trim(),
    outcome: outcome.trim(),
    mediaUrl: finalMediaUrl,
    videoUrl: finalMediaType === 'video' ? finalMediaUrl : '',
    thumbnail: finalThumbnail,
    mediaPublicId: uploaded?.publicId || driveId || '',
    mediaType: finalMediaType,
    mediaName: file?.originalname || (driveId ? `gdrive-${driveId}` : ''),
    createdBy: req.user.id,
    createdAt: timestamp,
    updatedAt: timestamp,
  })

  res.status(201).json({ portfolioItem })
})

app.delete('/api/portfolio/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') {
    return res.status(403).json({ message: 'Only team members can delete portfolio work.' })
  }

  const portfolioItem = await repository.portfolioById(req.params.id)
  if (!portfolioItem) return res.status(404).json({ message: 'Portfolio item not found.' })

  if (portfolioItem.mediaPublicId) {
    if (isGoogleDriveUrl(portfolioItem.mediaUrl) || isGoogleDriveUrl(portfolioItem.videoUrl)) {
      await deleteFromGoogleDrive(portfolioItem.mediaPublicId)
    } else if (isCloudinaryConfigured() && (portfolioItem.mediaUrl || '').includes('res.cloudinary.com')) {
      await deleteFromCloudinary(portfolioItem.mediaPublicId, portfolioItem.mediaType)
    }
  }

  await repository.deletePortfolio(req.params.id)
  res.json({ ok: true, deletedId: req.params.id })
})

app.post('/api/projects', upload.array('files', 20), async (req, res) => {
  let authUser = null
  try {
    const authHeader = req.headers.authorization
    const cookieToken = req.cookies?.token || req.cookies?.accessToken
    const token = (authHeader && authHeader.startsWith('Bearer ')) ? authHeader.slice(7) : cookieToken
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET)
      authUser = await repository.findUserById(decoded.sub || decoded.id)
    }
  } catch {}

  const { service, title, description, answers = '{}', servicePlan = 'Custom', totalAmount = 0 } = req.body
  if (!service || !title || !description) {
    return res.status(400).json({ message: 'Service, title, and project description are required.' })
  }

  let parsedAnswers
  try {
    parsedAnswers = typeof answers === 'string' ? JSON.parse(answers || '{}') : answers
  } catch {
    return res.status(400).json({ message: 'Project answers must be valid JSON.' })
  }

  const timestamp = now()
  const projectId = id('project')
  const amountNum = Number(totalAmount) || 0

  let clientId = authUser?.id
  let clientName = authUser?.name || parsedAnswers.name || req.body.name || 'Client'
  let clientEmail = (authUser?.email || parsedAnswers.email || req.body.email || '').trim().toLowerCase()
  let clientPhone = (authUser?.phone || parsedAnswers.phone || req.body.phone || '').trim()

  if (!clientId && clientEmail) {
    let clientUser = await repository.findUserByEmail(clientEmail)
    if (!clientUser) {
      const newUserId = id('user')
      clientUser = await repository.createUser({
        id: newUserId,
        email: clientEmail,
        name: clientName,
        phone: clientPhone,
        role: 'client',
        createdAt: timestamp,
        updatedAt: timestamp
      })
    }
    clientId = clientUser.id
    clientName = clientUser.name

    try {
      const auth = await createAuthResponse(clientUser)
      res.cookie('token', auth.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: 'lax',
      })
    } catch {}
  }

  if (!clientId) {
    clientId = id('guest')
  }

  const isCustomQuote = servicePlan?.toLowerCase().includes('custom') || amountNum === 0
  const initialStatus = isCustomQuote ? 'Custom Quote Requested - Under Review' : (amountNum > 0 ? 'Pending Payment' : 'New brief submitted')

  const project = await repository.createProject(
    {
      id: projectId,
      clientId,
      service,
      title,
      description,
      answersJson: JSON.stringify(parsedAnswers),
      status: initialStatus,
      createdAt: timestamp,
      updatedAt: timestamp,
      servicePlan,
      paymentStatus: amountNum > 0 && parsedAnswers?.paymentId ? 'fully_paid' : 'pending',
      totalAmount: amountNum,
      amountPaid: amountNum > 0 && parsedAnswers?.paymentId ? amountNum : 0,
      projectState: 'active',
      razorpayOrderId: null,
      razorpayPaymentId: parsedAnswers?.paymentId || null,
    },
    await Promise.all((req.files || []).map((file) => filePayload(file, projectId))),
    {
      id: id('msg'),
      projectId,
      senderId: 'system',
      senderName: 'Assets Weber',
      senderRole: 'system',
      text: isCustomQuote
        ? 'Custom project brief received! Our engineering team will review requirements, contact you via phone/chat, and provide your quote.'
        : (amountNum > 0 ? 'Project brief received. Please complete the payment to begin.' : 'Project brief received. A project handler will review it and continue here.'),
      createdAt: timestamp,
    },
  )

  if (amountNum === 0 || isCustomQuote) {
    await repository.notify(clientId, project.id, 'Project submitted', `${project.title} was sent to the Assets Weber team.`)
    await notifyTeam(project, clientName)
  } else if (parsedAnswers && parsedAnswers.paymentId) {
    await repository.notify(clientId, project.id, 'Purchase Successful', `${project.title} purchase completed.`)
    await notifyTeam(project, clientName)
    await sendPurchaseNotifications({ ...project, answersJson: JSON.stringify(parsedAnswers) }).catch(() => {});
  }

  res.status(201).json({ project })
})

app.get('/api/projects', requireAuth, async (req, res) => {
  res.json({ projects: await repository.visibleProjects(req.user) })
})

app.get('/api/projects/:id', requireAuth, async (req, res) => {
  const project = await repository.visibleProject(req.user, req.params.id)
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  res.json({ project })
})

app.post('/api/projects/:id/messages', requireAuth, async (req, res) => {
  const { text = '' } = req.body
  if (!text.trim()) return res.status(400).json({ message: 'Message is required.' })

  const existingProject = await repository.visibleProject(req.user, req.params.id)
  if (!existingProject) return res.status(404).json({ message: 'Project not found.' })

  const project = await repository.addMessage(req.params.id, {
    id: id('msg'),
    senderId: req.user.id,
    senderName: req.user.name,
    senderRole: req.user.role,
    text: text.trim(),
    createdAt: now(),
  })

  if (req.user.role === 'client') {
    const teamUsers = await repository.teamUsers()
    await Promise.all(teamUsers.map((teamUser) => repository.notify(teamUser.id, project.id, 'Client message', `${req.user.name}: ${text.trim()}`)))
  } else {
    await repository.notify(project.clientId, project.id, 'Handler message', `${req.user.name}: ${text.trim()}`)
  }

  res.status(201).json({ message: project.messages.at(-1), project })
})

app.patch('/api/projects/:id/status', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') return res.status(403).json({ message: 'Only team can update status.' })
  const { status = '' } = req.body
  if (!status.trim()) return res.status(400).json({ message: 'Status is required.' })

  const existingProject = await repository.visibleProject(req.user, req.params.id)
  if (!existingProject) return res.status(404).json({ message: 'Project not found.' })

  const project = await repository.updateProjectStatus(req.params.id, status.trim())
  await repository.notify(project.clientId, project.id, 'Project status updated', `${project.title}: ${project.status}`)
  res.json({ project })
})

app.patch('/api/projects/:id/delivery-link', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') return res.status(403).json({ message: 'Only team can update delivery link.' })
  const { deliveryLink = '' } = req.body

  const existingProject = await repository.visibleProject(req.user, req.params.id)
  if (!existingProject) return res.status(404).json({ message: 'Project not found.' })

  const project = await repository.updateProjectDeliveryLink(req.params.id, deliveryLink.trim())
  if (deliveryLink.trim()) {
    await repository.notify(project.clientId, project.id, 'Delivery Link Provided', `Your order "${project.title}" has a delivery link.`)
  }
  res.json({ project })
})

app.patch('/api/projects/:id/price', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') return res.status(403).json({ message: 'Only team can update project price.' })
  const { totalAmount, note = '', status } = req.body
  const numAmount = Number(totalAmount)
  if (isNaN(numAmount) || numAmount < 0) return res.status(400).json({ message: 'Valid price amount required.' })

  const existingProject = await repository.visibleProject(req.user, req.params.id)
  if (!existingProject) return res.status(404).json({ message: 'Project not found.' })

  const targetStatus = status || (numAmount > 0 ? 'Quote Ready - Awaiting Payment' : 'Review')
  const project = await repository.updateProjectPrice(req.params.id, numAmount, targetStatus)
  
  await repository.addMessage(req.params.id, {
    id: id('msg'),
    projectId: req.params.id,
    senderId: 'system',
    senderName: 'Assets Weber Team',
    senderRole: 'system',
    text: `Quote updated: ₹${numAmount.toLocaleString('en-IN')}.${note ? ` Note: ${note}` : ''} You can now pay via Razorpay on your Client Portal to start production.`,
    createdAt: now(),
  })
  
  await repository.notify(project.clientId, project.id, 'Quote Ready', `Quote for "${project.title}" has been updated to ₹${numAmount.toLocaleString('en-IN')}. Pay now to proceed.`)
  res.json({ project })
})

app.post('/api/projects/:id/stop', requireAuth, async (req, res) => {
  const project = await repository.visibleProject(req.user, req.params.id)
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  if (project.projectState !== 'active') return res.status(400).json({ message: 'Project is already stopped or finished.' })

  const updatedProject = await repository.updateProjectState(req.params.id, 'stopped')
  await repository.addMessage(req.params.id, {
    id: id('msg'),
    senderId: 'system',
    senderName: 'Buildbig',
    senderRole: 'system',
    text: `Project has been stopped by ${req.user.name}. All project files have been securely deleted.`,
    createdAt: now(),
  })
  res.json({ project: updatedProject })
})

app.post('/api/projects/:id/finish', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') return res.status(403).json({ message: 'Only team can finish projects.' })
  const project = await repository.visibleProject(req.user, req.params.id)
  if (!project) return res.status(404).json({ message: 'Project not found.' })
  if (project.projectState !== 'active') return res.status(400).json({ message: 'Project is already stopped or finished.' })

  const updatedProject = await repository.updateProjectState(req.params.id, 'finished')
  await repository.addMessage(req.params.id, {
    id: id('msg'),
    senderId: 'system',
    senderName: 'Buildbig',
    senderRole: 'system',
    text: `Project has been marked as finished by ${req.user.name}. All working files have been securely deleted.`,
    createdAt: now(),
  })
  res.json({ project: updatedProject })
})

app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') return res.status(403).json({ message: 'Only team can delete projects.' })
  const project = await repository.visibleProject(req.user, req.params.id)
  if (!project) return res.status(404).json({ message: 'Project not found.' })

  await repository.deleteProject(req.params.id)
  res.json({ ok: true, deletedId: req.params.id })
})

app.get('/api/payment/key', (_req, res) => {
  res.json({ key: RAZORPAY_KEY_ID })
})

// Handler: Create Razorpay Order (Standard Web Checkout)
const createOrderHandler = async (req, res) => {
  const { amount, currency = 'INR', receipt } = req.body
  const numAmount = Number(amount)
  
  if (isNaN(numAmount) || numAmount < 100) {
    return res.status(400).json({ message: 'Amount must be at least 100 paise / cents.' })
  }

  if (!razorpay) {
    return res.status(503).json({ message: 'Razorpay is not configured on this server.' })
  }

  try {
    const order = await razorpay.orders.create({
      amount: Math.round(numAmount),
      currency: currency || 'INR',
      receipt: receipt || `receipt_${Date.now()}`,
    })
    return res.json({
      order_id: order.id,
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    })
  } catch (err) {
    console.error('[Razorpay Create Order Error]:', err)
    return res.status(500).json({ message: err?.error?.description || err?.message || 'Failed to create payment order.' })
  }
}

// Handler: Verify Razorpay Signature (HMAC-SHA256)
const verifyPaymentHandler = async (req, res) => {
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body

  if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
    return res.status(400).json({ message: 'Missing required payment verification fields (razorpay_payment_id, razorpay_order_id, razorpay_signature).' })
  }

  try {
    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' })
    }

    return res.json({
      success: true,
      ok: true,
      message: 'Payment verified successfully.',
      payment_id: razorpay_payment_id,
      order_id: razorpay_order_id,
    })
  } catch (err) {
    console.error('[Razorpay Verify Error]:', err)
    return res.status(500).json({ success: false, message: 'Failed to verify payment signature.' })
  }
}


app.post('/api/create-order', createOrderHandler)
app.post('/api/payment/create-package-order', createOrderHandler)
app.post('/api/verify-payment', verifyPaymentHandler)
app.post('/api/payment/verify-package', verifyPaymentHandler)

app.post('/api/payment/create-order', requireAuth, async (req, res) => {
  const { projectId, amount, currency } = req.body
  const project = await repository.visibleProject(req.user, projectId)
  if (!project) return res.status(404).json({ message: 'Project not found.' })

  const orderCurrency = currency || 'INR'

  if (!razorpay) {
    const mockOrderId = `order_mock_${Date.now()}`
    await repository.setRazorpayOrderId(projectId, mockOrderId)
    return res.json({ id: mockOrderId, amount: amount * 100, currency: orderCurrency })
  }

  try {
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: orderCurrency,
      receipt: `receipt_${projectId}`,
    })
    await repository.setRazorpayOrderId(projectId, order.id)
    res.json(order)
  } catch {
    res.status(500).json({ message: 'Failed to create payment order.' })
  }
})

app.post('/api/payment/verify', requireAuth, async (req, res) => {
  const { projectId, razorpay_payment_id, razorpay_order_id, razorpay_signature, amount } = req.body
  const project = await repository.visibleProject(req.user, projectId)
  if (!project) return res.status(404).json({ message: 'Project not found.' })

  if (!razorpay || !RAZORPAY_KEY_SECRET) {
    return res.status(503).json({ message: 'Payment gateway verification is not configured on this server.' })
  }
  if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
    return res.status(400).json({ message: 'Missing Razorpay payment signature fields.' })
  }

  const body = razorpay_order_id + '|' + razorpay_payment_id
  const expectedSignature = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(body.toString()).digest('hex')
  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ message: 'Invalid payment signature.' })
  }

  const paidAmount = Number(amount) || 0
  if (paidAmount <= 0) {
    return res.status(400).json({ message: 'Invalid payment amount.' })
  }

  const newAmountPaid = project.amountPaid + paidAmount
  const newStatus = newAmountPaid >= project.totalAmount ? 'fully_paid' : 'half_paid'

  const updatedProject = await repository.updateProjectPayment(projectId, newStatus, paidAmount, razorpay_payment_id)
  await repository.updateProjectStatus(projectId, 'In Progress')

  const invoice = await repository.createInvoice({
    projectId,
    clientId: project.clientId || req.user.id,
    clientName: project.clientName || req.user.name,
    clientEmail: project.clientEmail || req.user.email,
    title: project.title,
    amount: paidAmount,
    currency: 'INR',
    method: 'Razorpay',
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    verified: true,
  })

  await repository.addMessage(projectId, {
    id: id('msg'),
    senderId: 'system',
    senderName: 'Assets Weber',
    senderRole: 'system',
    text: `Verified payment of ₹${paidAmount} received (${invoice.invoiceNumber}). Project is now active.`,
    createdAt: now(),
  })

  await repository.notify(req.user.id, projectId, 'Payment Verified', `Payment of ₹${paidAmount} for ${project.title} verified (${invoice.invoiceNumber}).`)
  await notifyTeam(updatedProject, req.user.name)

  res.json({ success: true, project: updatedProject, invoice })
})

app.post('/api/projects/:id/files', requireAuth, upload.array('files', 20), async (req, res) => {
  const existingProject = await repository.visibleProject(req.user, req.params.id)
  if (!existingProject) return res.status(404).json({ message: 'Project not found.' })

  const files = await Promise.all((req.files || []).map((file) => filePayload(file, req.params.id)))
  const project = await repository.addProjectFiles(req.params.id, files)
  await repository.notify(project.clientId, project.id, 'Footage uploaded', `${files.length} file(s) were added to ${project.title}.`)

  res.status(201).json({ files: project.files, project })
})

app.get('/api/notifications', requireAuth, async (req, res) => {
  res.json({ notifications: await repository.notificationsForUser(req.user.id) })
})

app.patch('/api/notifications/read', requireAuth, async (req, res) => {
  await repository.markNotificationsRead(req.user.id)
  res.json({ ok: true })
})

app.get('/api/testimonials', async (_req, res) => {
  res.json({ testimonials: await repository.approvedTestimonials() })
})

app.post('/api/testimonials/verify', requireAuth, async (req, res) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Only clients can submit project feedback.' })
  }
  const { projectTitle = '' } = req.body
  if (!projectTitle.trim()) {
    return res.status(400).json({ message: 'Project name is required.' })
  }

  const project = await repository.findClientProjectByTitle(req.user.id, projectTitle.trim())
  if (!project) {
    return res.status(404).json({ message: 'No matching project found. Enter the exact project title from your workspace.' })
  }
  res.json({ ok: true, project: { id: project.id, title: project.title, service: project.service } })
})

app.post('/api/testimonials', requireAuth, async (req, res) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Only clients can submit feedback.' })
  }
  const { projectTitle = '', name = '', biz = '', quote = '', tag = '', result = '' } = req.body
  if (!projectTitle.trim() || !name.trim() || !quote.trim()) {
    return res.status(400).json({ message: 'Project name, your name, and feedback are required.' })
  }
  const project = await repository.findClientProjectByTitle(req.user.id, projectTitle.trim())
  if (!project) {
    return res.status(404).json({ message: 'No matching project found. Enter the exact project title from your workspace.' })
  }
  const initials = name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const testimonial = await repository.createTestimonial({
    id: id('testi'),
    userId: req.user.id,
    projectId: project.id,
    name: name.trim(),
    biz: biz.trim(),
    quote: quote.trim(),
    tag: tag.trim() || project.service,
    result: result.trim(),
    initials,
    photo: req.user.avatar || '',
    approved: true,
    createdAt: now(),
  })
  res.status(201).json({ testimonial })
})

app.get('/api/team-chat', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') {
    return res.status(403).json({ message: 'Only team members can access team chat.' })
  }
  res.json({ messages: await repository.teamChatMessages() })
})

app.post('/api/team-chat', requireAuth, async (req, res) => {
  if (req.user.role !== 'team') {
    return res.status(403).json({ message: 'Only team members can post in team chat.' })
  }
  const { text = '' } = req.body
  if (!text.trim()) {
    return res.status(400).json({ message: 'Message text is required.' })
  }
  const message = await repository.addTeamChatMessage({
    id: id('tmsg'),
    senderId: req.user.id,
    senderName: req.user.name,
    text: text.trim(),
    fileUrl: null,
    fileName: null,
    createdAt: now(),
  })
  res.status(201).json({ message })
})

app.post('/api/team-chat/files', requireAuth, upload.array('files', 10), async (req, res) => {
  if (req.user.role !== 'team') {
    return res.status(403).json({ message: 'Only team members can upload files.' })
  }
  const messages = await Promise.all((req.files || []).map(async (file) => {
    const uploaded = await uploadFile(file, `team-chat/${req.user.id}`)
    return repository.addTeamChatMessage({
      id: id('tmsg'),
      senderId: req.user.id,
      senderName: req.user.name,
      text: '',
      fileUrl: uploaded.url,
      fileName: file.originalname,
      createdAt: now(),
    })
  }))
  res.status(201).json({ messages })
})

app.use((err, _req, res, next) => {
  void next
  console.error('[Unhandled Express Error]:', err.message || err)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: `Upload error: ${err.message}`, error: err.message })
  }
  const status = err.status || err.statusCode || 500
  res.status(status).json({
    message: err.message || 'Internal server error.',
    error: err.message || 'Server error',
  })
})

async function startServer() {
  const server = http.createServer(app)
  const io = new SocketIOServer(server, { cors: { origin: ALLOWED_ORIGINS, credentials: true } })

  io.use(async (socket, next) => {
    try {
      const authHeader = String(socket.handshake.headers?.authorization || '')
      const rawToken = socket.handshake.auth?.token || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '')
      if (!rawToken || !JWT_SECRET) {
        socket.user = null
        return next()
      }
      const payload = jwt.verify(rawToken, JWT_SECRET)
      const user = repository ? await repository.findUserById(payload.sub) : null
      socket.user = user || (payload?.sub ? { id: payload.sub, role: payload.role } : null)
      return next()
    } catch {
      socket.user = null
      return next()
    }
  })

  io.on('connection', (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`)
      if (socket.user.role === 'team') {
        socket.join('role:team')
      }
    }
    socket.on('disconnect', () => {})
  })

  try {
    if (process.env.FRONTEND_ONLY !== 'true') {
      repository = await createDatabase()
      dbAvailable = true
      registerDriveConfigLoader(() => repository.getDriveIntegration?.())
      const driveCfg = await repository.getDriveIntegration?.().catch(() => null)
      if (driveCfg) {
        setDriveRuntimeConfig(driveCfg)
      }
      migrateLegacyProductVideos(repository, uploadsDirectory())
        .then((rep) => {
          if (rep.migrated.length || rep.markedMissing.length || rep.normalizedDrive.length) {
            console.log('[Product Video Migration]', JSON.stringify(rep))
          }
        })
        .catch((mErr) => console.warn('[Product Video Migration Warning]:', mErr.message))
      console.log('✓ Database connected')
      console.log('✓ Database selected')
      console.log('✓ Repository initialized')
      console.log('✓ dbAvailable=true')
    } else {
      console.log('FRONTEND_ONLY set — skipping database connection')
      repository = null
      dbAvailable = false
    }
  } catch (error) {
    console.error('Failed to connect to database:', error)
    console.error('Exact failure reason:', error.message)
    repository = null
    dbAvailable = false
  }

  // Always register V2 routes so Express handles requests cleanly without throwing 500 errors
  registerV2Routes(app, {
    repository,
    v2: repository?.v2 || {},
    upload,
    requireAuth,
    hashPassword,
    verifyPassword,
    createSessionResponse,
    uploadFile,
    TEAM_ACCESS_ID,
    TEAM_ACCESS_PASSWORD,
    JWT_SECRET,
    jwt,
    io
  })

  registerWorkspaceRoutes(app, {
    repository,
    upload,
    requireAuth,
    JWT_SECRET,
    jwt,
    io,
  })

  registerCommerceRoutes(app, {
    repository,
    requireAuth,
    optionalUserFromReq: async (req) => {
      const auth = String(req.headers.authorization || '')
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null
      if (!token) return null
      try {
        const payload = jwt.verify(token, JWT_SECRET)
        return await repository?.findUserById?.(payload.sub)
      } catch {
        return null
      }
    },
    getRazorpayClient: () => razorpay,
    getRazorpayCredentials: () => ({
      keyId: RAZORPAY_KEY_ID,
      keySecret: RAZORPAY_KEY_SECRET,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    }),
  })

  // Central error handling middleware for Multer, body size limits, and uncaught route errors
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          message: `File is too large for direct upload (limit: ${MAX_UPLOAD_GB}GB). For videos, consider using YouTube or Google Drive links, or check your web server upload limits.`,
          code: 'LIMIT_FILE_SIZE',
        })
      }
      return res.status(400).json({ message: `Upload error: ${err.message}`, code: err.code })
    }
    if (err.status === 413 || err.statusCode === 413 || err.type === 'entity.too.large') {
      return res.status(413).json({
        message: 'Request payload too large (413). Please reduce the file size or increase proxy client_max_body_size.',
        code: 'PAYLOAD_TOO_LARGE',
      })
    }
    console.error('[Express Error Handler]:', err.message || err)
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' })
  })

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[Server Error] Port/Socket ${PORT} is in use by another process. Retrying in 1.5s...`)
      setTimeout(() => {
        try { server.close() } catch {}
        server.listen(PORT)
      }, 1500)
    } else {
      console.error('[Server Error]:', err.message || err)
    }
  })

  server.listen(PORT, () => {
    console.log(`Buildbig backend running on ${typeof PORT === 'string' ? PORT : 'http://localhost:' + PORT}`)
    console.log(`MongoDB database: ${process.env.MONGODB_DB || 'assetsweber'}`)
    console.log(`Team login ID: ${TEAM_ACCESS_ID}`)
    if (!dbAvailable) console.warn('Warning: database not connected — API endpoints will return 503.')
  })

  server.ref()
  setInterval(() => {}, 1 << 30)
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason)
})

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error.message || error)
})

startServer()
