import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { id, now } from './database.js'
import { courseToDb } from './database.js'
import { verifyIdToken } from './firebaseAdmin.js'
import { deleteFromCloudinary, generateCloudinarySignature } from './cloudinary.js'
import {
  buildGoogleDriveOAuthUrl,
  buildGoogleDriveUrls,
  deleteFromGoogleDrive,
  DRIVE_CALLBACK_PATH,
  ensureDriveConfigLoaded,
  exchangeGoogleDriveAuthCode,
  extractGoogleDriveFolderId,
  extractGoogleDriveId,
  extractGoogleDriveLinkInfo,
  getDriveConfig,
  getDriveOAuthRedirectUri,
  getDrivePublicStatus,
  getDriveVideoMetadata,
  getGoogleDriveThumbnail,
  isGoogleDriveConfigured,
  isGoogleDriveConfiguredAsync,
  isGoogleDriveUrl,
  normalizeDriveFolderPath,
  PRODUCT_DEMO_VIDEOS_FOLDER,
  PRODUCTION_DRIVE_REDIRECT_URI,
  setDriveRuntimeConfig,
  streamGoogleDriveFile,
  verifyGoogleDriveConnection,
} from './googleDrive.js'
import { isCloudinaryConfigured, uploadsDirectory } from './fileStorage.js'
import { isAdminEmail } from './utils/adminAllowlist.js'
import { auditProductVideos, migrateLegacyProductVideos } from './utils/migrateProductVideos.js'
import { sendInquiryNotification, sendVerificationEmail, sendVerificationSMS } from './utils/notifications.js'

function parseJsonSafely(val, fallback = []) {
  if (!val) return fallback
  if (Array.isArray(val)) return val
  if (typeof val === 'object') return val
  try {
    const parsed = JSON.parse(val)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    if (typeof val === 'string') {
      return val.split(',').map((s) => s.trim()).filter(Boolean)
    }
    return fallback
  }
}

function parseJsonObjectSafely(val, fallback = null) {
  if (val === undefined || val === null || val === '') return fallback
  let target = val
  if (typeof val === 'string') {
    try {
      target = JSON.parse(val)
    } catch {
      return fallback
    }
  }
  if (Array.isArray(target)) {
    const firstObj = target.find((item) => item && typeof item === 'object' && !Array.isArray(item))
    return firstObj || fallback
  }
  if (target && typeof target === 'object') {
    return target
  }
  return fallback
}

const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.m4v', '.webm', '.mov', '.mkv', '.avi'])
const DRIVE_OAUTH_SESSION_COOKIE = 'aw_drive_oauth_session'
const LEGACY_DRIVE_STATE_COOKIE = 'aw_gdrive_state'
const DRIVE_OAUTH_STATE_TTL_MS = 10 * 60 * 1000

function sha256Hex(val) {
  return crypto.createHash('sha256').update(String(val || '')).digest('hex')
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}

function extractCookieValues(req, name) {
  const values = []
  const rawCookie = String(req?.headers?.cookie || '')
  if (rawCookie) {
    for (const part of rawCookie.split(';')) {
      const eq = part.indexOf('=')
      if (eq <= 0) continue
      const k = part.slice(0, eq).trim()
      if (k === name) {
        const rawVal = part.slice(eq + 1).trim()
        try {
          values.push(decodeURIComponent(rawVal))
        } catch {
          values.push(rawVal)
        }
      }
    }
  }
  const parsed = req?.cookies?.[name]
  if (parsed && !values.includes(parsed)) {
    values.push(parsed)
  }
  return values.filter(Boolean)
}

export function registerV2Routes(app, { repository, v2, upload, requireAuth, hashPassword, verifyPassword, createSessionResponse: createAuthResponse, uploadFile, TEAM_ACCESS_ID, TEAM_ACCESS_PASSWORD, JWT_SECRET, jwt, io }) {

  const optionalUserFromReq = async (req) => {
    try {
      const authHeader = req.headers.authorization
      const cookieToken = req.cookies?.token || req.cookies?.accessToken
      const token = (authHeader && authHeader.startsWith('Bearer ')) ? authHeader.slice(7) : cookieToken
      if (!token || !jwt || !JWT_SECRET) return null
      const decoded = jwt.verify(token, JWT_SECRET)
      const uid = decoded.sub || decoded.id
      const dbUser = uid ? await repository.findUserById(uid) : null
      if (dbUser) {
        return isAdminEmail(dbUser.email) ? { ...dbUser, role: 'team' } : dbUser
      }
      return {
        id: uid,
        email: decoded.email || null,
        role: isAdminEmail(decoded.email) ? 'team' : decoded.role,
        name: decoded.name || 'User',
      }
    } catch {
      return null
    }
  }

  // ── Learner auth ──
  app.post('/api/auth/learner', async (req, res) => {
    const { mode = 'login', name = '', email = '', phone = '', password = '' } = req.body
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password || (mode === 'register' && !name.trim())) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' })
    }

    let user = await repository.findUserByEmail(cleanEmail)
    if (user && user.role !== 'learner') {
      return res.status(409).json({ success: false, message: 'This email is registered under a different account type.' })
    }

    if (mode === 'register') {
      if (user) return res.status(409).json({ success: false, message: 'Account already exists. Please login.' })
      user = await repository.insertUser({
        id: id('learner'),
        role: 'learner',
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        isEmailVerified: false,
        isPhoneVerified: false,
        passwordHash: hashPassword(password),
        teamId: null,
        teamCategory: null,
        googleId: null,
        createdAt: now(),
      })
      await v2.upsertLearnerProfile(user.id, { bio: '', skills: [] })
    } else if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' })
    }

    const sessionRes = await createAuthResponse(user)
    res.json({ success: true, accessToken: sessionRes.accessToken, token: sessionRes.accessToken, user: sessionRes.user })
  })

  // ── Verification endpoints ──
  app.post('/api/auth/send-verification', requireAuth, async (req, res) => {
    const { type } = req.body;
    const user = req.user;
    
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes

    await repository.updateUserOTP(user.id, type, otp, expiry);
    
    let sent = false;
    if (type === 'email') {
      if (!user.email) return res.status(400).json({ success: false, message: 'No email found.' });
      sent = await sendVerificationEmail(user.email, otp);
    } else if (type === 'phone') {
      if (!user.phone) return res.status(400).json({ success: false, message: 'No phone number found.' });
      sent = await sendVerificationSMS(user.phone, otp);
    } else {
      return res.status(400).json({ success: false, message: 'Invalid verification type.' });
    }

    if (sent) {
      res.json({ success: true, message: `Verification code sent to your ${type}.` });
    } else {
      res.status(500).json({ success: false, message: `Failed to send verification code to ${type}.` });
    }
  });

  app.post('/api/auth/verify-otp', requireAuth, async (req, res) => {
    const { type, otp } = req.body;
    const user = req.user;
    
    if (!type || !otp) {
      return res.status(400).json({ success: false, message: 'Type and OTP are required.' });
    }

    const isValid = await repository.verifyUserOTP(user.id, type, otp);
    if (isValid) {
      const updatedUser = await repository.findUserById(user.id);
      res.json({ success: true, user: updatedUser, message: `${type} verified successfully.` });
    } else {
      res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }
  });


  const handleGoogleAuth = async (req, res) => {
    try {
      const { idToken, picture: rawPicture = '' } = req.body || {}
      if (!idToken || typeof idToken !== 'string') {
        return res.status(400).json({ success: false, message: 'Verified Google idToken is required.' })
      }

      let decoded
      try {
        decoded = await verifyIdToken(idToken)
      } catch (verr) {
        return res.status(401).json({
          success: false,
          message: `Google token verification failed: ${verr.message}`,
        })
      }

      const uid = decoded.uid
      const email = String(decoded.email || '').trim().toLowerCase()
      const name = String(decoded.name || '').trim()
      const picture = decoded.picture || rawPicture || ''

      if (!email || decoded.emailVerified !== true) {
        return res.status(401).json({ success: false, message: 'Verified Google account email is required.' })
      }

      const isAdmin = isAdminEmail(email)
      let user = await repository.findUserByEmail(email)

      if (user) {
        if (typeof repository.updateUser === 'function') {
          user = await repository.updateUser(user.id, {
            ...(isAdmin ? { role: 'team', teamId: user.teamId || TEAM_ACCESS_ID } : {}),
            googleId: uid,
            avatar: picture || user.avatar,
            isEmailVerified: true,
            provider: 'google',
          })
        } else {
          user = await repository.updateUserGoogle(user.id, uid, picture)
        }
        if (isAdmin && user.role !== 'team') {
          user.role = 'team'
        }
      } else {
        const userRole = isAdmin ? 'team' : 'learner'
        user = await repository.insertUser({
          id: id(userRole),
          role: userRole,
          name: name || email.split('@')[0],
          email,
          isEmailVerified: true,
          passwordHash: null,
          teamId: null,
          teamCategory: null,
          googleId: uid,
          avatar: picture || null,
          provider: 'google',
          createdAt: now(),
        })
        if (!isAdmin) {
          await v2.upsertLearnerProfile(user.id, { bio: '', skills: [] })
        }
      }

      const session = await createAuthResponse(user)
      if (session.refreshToken) {
        res.cookie('refreshToken', session.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        })
      }

      return res.json({
        success: true,
        accessToken: session.accessToken,
        token: session.accessToken,
        user: session.user,
      })
    } catch (err) {
      console.error('[Google Auth Error]:', err.message || err)
      return res.status(500).json({
        success: false,
        message: err.message || 'Internal server error.',
      })
    }
  }

  app.post('/api/auth/google', handleGoogleAuth)
  app.post('/api/auth/learner/google', handleGoogleAuth)

  app.post('/api/auth/team/login', async (req, res) => {
    try {
      console.log('[auth/team/login] incoming body:', JSON.stringify(req.body))
      const { teamId = '', password = '' } = req.body

      // Validate teamId format and value
      const teamIdOk = /^\d{10}$/.test(teamId) && teamId === TEAM_ACCESS_ID
      const passwordOk = password === TEAM_ACCESS_PASSWORD
      console.log(`[auth/team/login] teamId="${teamId}" teamIdOk=${teamIdOk} passwordOk=${passwordOk}`)

      if (!teamIdOk) {
        console.log('[auth/team/login] rejected: invalid team ID')
        return res.status(401).json({ success: false, message: 'Invalid Team ID. Must be exactly the 10-digit team ID.' })
      }
      if (!passwordOk) {
        console.log('[auth/team/login] rejected: wrong password')
        return res.status(401).json({ success: false, message: 'Invalid Team password.' })
      }

      // Look up or create the team user
      let user = await repository.findTeamUser(TEAM_ACCESS_ID)
      console.log('[auth/team/login] findTeamUser result:', user ? `found id=${user.id}` : 'not found — will create')

      if (!user) {
        user = await repository.ensureTeamUser({
          id: id('team'),
          role: 'team',
          name: 'Assets Weber Team',
          email: 'team@assetsweber.internal',
          passwordHash: hashPassword(TEAM_ACCESS_PASSWORD),
          teamId: TEAM_ACCESS_ID,
          teamCategory: null,
          googleId: null,
          createdAt: now(),
        })
        console.log('[auth/team/login] ensureTeamUser result:', user ? `created id=${user.id}` : 'FAILED to create')
      }

      if (!user) {
        console.error('[auth/team/login] ERROR: could not find or create team user')
        return res.status(500).json({ success: false, message: 'Team account could not be found or created.' })
      }

      const sessionResult = await createAuthResponse(user)
      console.log('[auth/team/login] session created, accessToken length:', sessionResult.accessToken?.length)
      res.json({ success: true, accessToken: sessionResult.accessToken, token: sessionResult.accessToken, user: sessionResult.user })
    } catch (err) {
      console.error('[auth/team/login] EXCEPTION:', err.message, err.stack)
      res.status(500).json({
        success: false,
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
      })
    }
  })


  app.post('/api/auth/logout', async (req, res) => {
    try {
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
      if (token) {
        const payload = verifyToken(token)
        const userId = payload?.sub || payload?.id
        if (userId) await repository.deleteAllRefreshTokensForUser(userId).catch(() => {})
        await repository.deleteSession(token).catch(() => {})
      }
    } catch { /* silent */ }
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    })
    res.json({ ok: true, success: true })
  })

  // ── Settings ──
  app.get('/api/settings', async (_req, res) => {
    res.json({ settings: await v2.getSettings() })
  })

  app.put('/api/settings', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ settings: await v2.updateSettings(req.body) })
  })

  // ── Inquiries & Unified Project Enquiry Engine ──
  const handleSubmitEnquiry = async (req, res) => {
    try {
      const authUser = await optionalUserFromReq(req)
      const uploadedAttachments = req.files?.length
        ? await Promise.all(req.files.map((f) => uploadFile(f, 'enquiries/attachments')))
        : []

      const body = req.body || {}
      const refLinks = parseJsonSafely(body.referenceLinks, [])
      if (body.driveLink && !refLinks.includes(body.driveLink)) refLinks.push(body.driveLink)

      const inquiry = await v2.createInquiry({
        ...body,
        userId: authUser?.id || body.userId || null,
        name: body.name || authUser?.name || '',
        email: body.email || authUser?.email || '',
        phone: body.phone || authUser?.phone || '',
        features: parseJsonSafely(body.features, []),
        referenceLinks: refLinks,
        attachments: uploadedAttachments.map((u) => ({ name: u.filename || 'attachment', url: u.url })),
      })

      if (io) {
        io.emit('newInquiry', inquiry)
      }
      await sendInquiryNotification(inquiry).catch((err) => console.warn('[Inquiry Notification Error]:', err.message))
      res.status(201).json({ inquiry, enquiryCode: inquiry.enquiryCode })
    } catch (err) {
      console.error('[Create Inquiry Error]:', err)
      res.status(500).json({ message: err.message || 'Failed to submit enquiry.' })
    }
  }

  app.post('/api/inquiries', upload.array('attachments', 10), handleSubmitEnquiry)
  app.post('/api/enquiries', upload.array('attachments', 10), handleSubmitEnquiry)

  app.get('/api/inquiries', requireAuth, async (req, res) => {
    if (req.user.role === 'team') {
      return res.json({
        inquiries: await v2.allInquiries({
          division: req.query.division,
          status: req.query.status,
          productId: req.query.productId,
          source: req.query.source,
        }),
      })
    }
    return res.json({ inquiries: await v2.inquiriesForClient(req.user) })
  })
  app.get('/api/enquiries', requireAuth, async (req, res) => {
    if (req.user.role === 'team') {
      return res.json({
        enquiries: await v2.allInquiries({
          division: req.query.division,
          status: req.query.status,
          productId: req.query.productId,
          source: req.query.source,
        }),
      })
    }
    return res.json({ enquiries: await v2.inquiriesForClient(req.user) })
  })

  app.patch('/api/inquiries/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const inquiry = await v2.updateInquiry(req.params.id, req.body)
    await repository.logAudit?.({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'update_enquiry',
      targetType: 'inquiry',
      targetId: req.params.id,
      summary: `Updated enquiry status/assignment (${req.body.status || 'meta'})`,
    }).catch(() => {})
    res.json({ inquiry })
  })

  app.patch('/api/enquiries/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const existing = await v2.inquiryById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Enquiry not found.' })

    let convertedProject = null
    if (req.body.convertToProject && !existing.convertedProjectId) {
      let clientUser = existing.userId ? await repository.findUserById(existing.userId) : null
      if (!clientUser && existing.email) {
        clientUser = await repository.findUserByEmail(existing.email)
        if (!clientUser) {
          const newId = id('user')
          const stamp = now()
          clientUser = await repository.createUser({
            id: newId,
            email: existing.email.toLowerCase(),
            name: existing.name || 'Client',
            phone: existing.phone || '',
            role: 'client',
            createdAt: stamp,
            updatedAt: stamp,
          })
        }
      }
      const projId = id('project')
      const stamp = now()
      convertedProject = await repository.createProject(
        {
          id: projId,
          clientId: clientUser?.id || id('guest'),
          division: existing.division || 'general',
          enquiryId: existing.id,
          enquiryCode: existing.enquiryCode,
          service: existing.projectType || existing.service || existing.division,
          title: existing.title || `${existing.division.toUpperCase()} Project — ${existing.name}`,
          description: existing.description || existing.specs || 'Converted from project enquiry.',
          answersJson: JSON.stringify(existing),
          status: req.body.status || 'Under Review',
          createdAt: stamp,
          updatedAt: stamp,
          servicePlan: 'Custom Quotation',
          paymentStatus: 'pending',
          totalAmount: Number(req.body.totalAmount) || 0,
          amountPaid: 0,
          projectState: 'active',
          assignedTo: req.body.assignedTo || existing.assignedTo || null,
          deadline: req.body.deadline || null,
        },
        [],
        {
          id: id('msg'),
          projectId: projId,
          senderId: 'system',
          senderName: 'Assets Weber',
          senderRole: 'system',
          text: `Project created from enquiry ${existing.enquiryCode}.`,
          createdAt: stamp,
        },
      )
    }

    const updated = await v2.updateInquiry(existing.id, {
      status: req.body.status ?? (convertedProject ? 'Under Review' : undefined),
      assignedTo: req.body.assignedTo,
      additionalNotes: req.body.additionalNotes,
      internalNotes: req.body.internalNotes,
      convertedProjectId: convertedProject ? convertedProject.id : undefined,
    })

    await repository.logAudit?.({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: convertedProject ? 'convert_enquiry_to_project' : 'update_enquiry',
      targetType: 'enquiry',
      targetId: existing.id,
      summary: `${existing.enquiryCode} updated`,
    }).catch(() => {})

    res.json({ enquiry: updated, inquiry: updated, project: convertedProject })
  })

  const handleDeleteEnquiry = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await v2.deleteInquiry(req.params.id)
    res.json({ ok: true })
  }
  app.delete('/api/inquiries/:id', requireAuth, handleDeleteEnquiry)
  app.delete('/api/enquiries/:id', requireAuth, handleDeleteEnquiry)

  // ── Learner profile (with verified Completed Courses & Certificates) ──
  app.get('/api/learner/profile', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner' && req.user.role !== 'team') {
      return res.status(403).json({ message: 'Learner access required.' })
    }
    const [profile, projects, progress, courses, enrolments, certificates] = await Promise.all([
      v2.getLearnerProfile(req.user.id),
      v2.learnerProjects(req.user.id),
      v2.getProgress(req.user.id),
      v2.getCourses({ published: true }),
      repository.getEnrolments({ userId: req.user.id }),
      repository.getCertificates({ userId: req.user.id }),
    ])

    const enrolledCoursesList = courses
      .filter((c) => enrolments.some((e) => e.courseId === c.id) || progress.some((p) => p.courseId === c.id))
      .map((c) => {
        const totalLessons = (c.modules || []).reduce((s, m) => s + (m.lessons?.length || 0), 0)
        const prog = progress.find((p) => p.courseId === c.id)
        const enrol = enrolments.find((e) => e.courseId === c.id)
        const cert = certificates.find((ct) => ct.courseId === c.id) || null
        const doneCount = prog?.completedLessons?.length || 0
        const percent = totalLessons > 0 ? Math.min(100, Math.round((doneCount / totalLessons) * 100)) : 0
        const backendConfirmedCompleted = Boolean(
          enrol?.status === 'completed' || cert?.verified || (totalLessons > 0 && doneCount >= totalLessons)
        )
        return {
          courseId: c.id,
          title: c.title,
          category: c.category,
          description: c.description,
          thumbnail: c.thumbnail,
          instructor: c.instructor || c.teacherName || 'Assets Weber Academy',
          totalLessons,
          completedLessonsCount: doneCount,
          percent,
          completed: backendConfirmedCompleted,
          completionDate: cert?.issuedAt || enrol?.completedAt || (backendConfirmedCompleted ? prog?.updatedAt : null),
          certificate: cert,
        }
      })

    const completedCoursesList = enrolledCoursesList.filter((item) => item.completed)

    res.json({
      user: { id: req.user.id, name: req.user.name, email: req.user.email },
      profile: profile || { photo: '', bio: '', skills: [], github: '', linkedin: '', portfolioLink: '', resumeUrl: '', availability: 'available' },
      projects,
      progress,
      enrolments,
      certificates,
      enrolledCoursesList,
      completedCoursesList,
      completedCourses: completedCoursesList.length,
    })
  })

  app.put('/api/learner/profile', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const profile = await v2.upsertLearnerProfile(req.user.id, req.body)
    res.json({ profile })
  })

  app.post('/api/learner/profile/photo', requireAuth, upload.single('photo'), async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    if (!req.file) return res.status(400).json({ message: 'Photo file required.' })
    const uploaded = await uploadFile(req.file, 'profiles')
    const profile = await v2.upsertLearnerProfile(req.user.id, { photo: uploaded.url })
    res.json({ profile })
  })

  app.post('/api/learner/profile/resume', requireAuth, upload.single('resume'), async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    if (!req.file) return res.status(400).json({ message: 'Resume file required.' })
    const uploaded = await uploadFile(req.file, 'resumes')
    const profile = await v2.upsertLearnerProfile(req.user.id, { resumeUrl: uploaded.url })
    res.json({ profile })
  })

  app.post('/api/learner/projects', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const project = await v2.createLearnerProject(req.user.id, req.body)
    res.status(201).json({ project })
  })

  app.post('/api/learner/projects/:id/image', requireAuth, upload.single('image'), async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    if (!req.file) return res.status(400).json({ message: 'Image required.' })
    const uploaded = await uploadFile(req.file, 'learner-projects')
    res.json({ imageUrl: uploaded.url })
  })

  app.delete('/api/learner/projects/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    await v2.deleteLearnerProject(req.user.id, req.params.id)
    res.json({ ok: true })
  })

  // ── Courses ──
  app.get('/api/courses', async (_req, res) => {
    res.json({ courses: await v2.getCourses({ published: true }) })
  })

  app.get('/api/courses/search', async (req, res) => {
    const q = req.query.q || ''
    res.json({ courses: await v2.searchCourses(q) })
  })

  app.get('/api/courses/all', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ courses: await v2.getCourses() })
  })

  app.get('/api/courses/:id', async (req, res) => {
    const course = await v2.courseById(req.params.id)
    if (!course) return res.status(404).json({ message: 'Course not found.' })
    if (!course.published) {
      const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
      if (!token) return res.status(404).json({ message: 'Course not found.' })
      const user = await repository.findUserByToken(token)
      if (!user || user.role !== 'team') return res.status(404).json({ message: 'Course not found.' })
    }
    await v2.incrementCourseViews(req.params.id)
    res.json({ course })
  })

  app.post('/api/courses', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const course = await v2.createCourse(req.body, req.user.id)
    res.status(201).json({ course })
  })

  app.put('/api/courses/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const course = await v2.updateCourse(req.params.id, courseToDb(req.body))
    if (!course) return res.status(404).json({ message: 'Course not found.' })
    res.json({ course })
  })

  app.delete('/api/courses/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await v2.deleteCourse(req.params.id)
    res.json({ ok: true })
  })

  app.post('/api/courses/:id/thumbnail', requireAuth, upload.single('thumbnail'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!req.file) return res.status(400).json({ message: 'Thumbnail required.' })
    try {
      const uploaded = await uploadFile(req.file, 'courses/thumbnails')
      const course = await v2.updateCourse(req.params.id, { thumbnail: uploaded.url })
      res.json({ course, url: uploaded.url })
    } catch (err) {
      console.error('[Course Thumbnail Upload Error]:', err)
      res.status(500).json({ message: `Thumbnail upload failed: ${err.message || err}` })
    }
  })

  const buildCallbackRedirectUri = (req) => getDriveOAuthRedirectUri(req)

  const getCookieDomain = (req) => {
    const host = String(req.headers['x-forwarded-host'] || req.get?.('host') || '').split(',')[0].trim().toLowerCase()
    return host.endsWith('assetsweber.com') ? '.assetsweber.com' : undefined
  }

  const clearLegacyDriveStateCookie = (req, res) => {
    res.clearCookie(LEGACY_DRIVE_STATE_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax' })
    const domain = getCookieDomain(req)
    if (domain) {
      res.clearCookie(LEGACY_DRIVE_STATE_COOKIE, { path: '/', domain, httpOnly: true, sameSite: 'lax' })
    }
  }

  app.get('/api/storage/status', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await ensureDriveConfigLoaded(true)
    const gdriveStatus = getDrivePublicStatus(req)
    const cloudinaryConfigured = isCloudinaryConfigured()
    res.json({
      provider: gdriveStatus.gdriveConfigured ? 'gdrive' : (cloudinaryConfigured ? 'cloudinary' : 'local'),
      cloudinaryConfigured,
      callbackRouteRegistered: true,
      ...gdriveStatus,
    })
  })

  const handleSaveDriveConfig = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const folderInput = String(req.body.folderId || req.body.folderUrl || '').trim()
      const parsedFolderId = extractGoogleDriveFolderId(folderInput)
      const saved = await repository.saveDriveIntegration({
        ...(req.body.clientId !== undefined ? { clientId: req.body.clientId } : {}),
        ...(req.body.clientSecret !== undefined && String(req.body.clientSecret).trim() ? { clientSecret: req.body.clientSecret } : {}),
        ...(req.body.refreshToken !== undefined && String(req.body.refreshToken).trim() ? { refreshToken: req.body.refreshToken } : {}),
        ...(req.body.folderId !== undefined || req.body.folderUrl !== undefined ? { folderId: parsedFolderId } : {}),
        ...(req.body.rootName !== undefined ? { rootName: req.body.rootName } : {}),
        lastError: '',
      })
      setDriveRuntimeConfig(saved)
      const redirectUri = buildCallbackRedirectUri(req)
      res.json({ ...getDrivePublicStatus(req), redirectUri })
    } catch (err) {
      res.status(500).json({ message: err.message || 'Could not save Google Drive configuration.' })
    }
  }

  const handleClearDriveConfig = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await repository.clearDriveIntegration?.()
    setDriveRuntimeConfig(null)
    res.json({ ...getDrivePublicStatus(req) })
  }

  app.post('/api/storage/drive/config', requireAuth, handleSaveDriveConfig)
  app.post('/api/storage/gdrive/config', requireAuth, handleSaveDriveConfig)
  app.delete('/api/storage/drive/config', requireAuth, handleClearDriveConfig)
  app.delete('/api/storage/gdrive/config', requireAuth, handleClearDriveConfig)

  const handleDriveAuthUrl = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      await ensureDriveConfigLoaded()
      clearLegacyDriveStateCookie(req, res)
      const redirectUri = buildCallbackRedirectUri(req)
      const existingCandidates = extractCookieValues(req, DRIVE_OAUTH_SESSION_COOKIE)
      const validExistingSid = existingCandidates.find((c) => /^[a-f0-9]{48}$/.test(c))
      const browserSid = validExistingSid || crypto.randomBytes(24).toString('hex')
      const nonce = crypto.randomBytes(32).toString('hex')
      const secureCookie = redirectUri.startsWith('https://') || process.env.NODE_ENV === 'production'
      const domain = getCookieDomain(req)

      res.cookie(DRIVE_OAUTH_SESSION_COOKIE, browserSid, {
        httpOnly: true,
        sameSite: 'lax',
        secure: secureCookie,
        path: '/',
        maxAge: DRIVE_OAUTH_STATE_TTL_MS,
        ...(domain ? { domain } : {}),
      })

      await repository.createOAuthState({
        nonce,
        purpose: 'drive_oauth',
        adminId: req.user.id || req.user.sub,
        redirectUri,
        browserSidHash: sha256Hex(browserSid),
        ttlMs: DRIVE_OAUTH_STATE_TTL_MS,
      })

      const state = jwt.sign(
        { purpose: 'drive_oauth', nonce },
        JWT_SECRET,
        { expiresIn: '10m' }
      )
      const url = buildGoogleDriveOAuthUrl({ redirectUri, state })
      const statusInfo = getDrivePublicStatus(req)

      console.info(
        '[Drive OAuth Init]',
        JSON.stringify({
          reusedBrowserSession: Boolean(validExistingSid),
          effectiveRedirectUri: redirectUri,
          cookieSecure: secureCookie,
          cookieSameSite: 'lax',
          hasCookieDomain: Boolean(domain),
          stateIssued: true,
        })
      )

      res.json({
        url,
        redirectUri,
        canonicalProductionRedirectUri: PRODUCTION_DRIVE_REDIRECT_URI,
        clientIdPreview: statusInfo.clientIdPreview,
      })
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not create Google OAuth URL.' })
    }
  }

  app.get('/api/storage/drive/auth-url', requireAuth, handleDriveAuthUrl)
  app.get('/api/storage/gdrive/auth-url', requireAuth, handleDriveAuthUrl)

  const handleDriveCallbackHealth = (req, res) => {
    const redirectUri = buildCallbackRedirectUri(req)
    res.json({
      ok: true,
      callbackPath: DRIVE_CALLBACK_PATH,
      effectiveRedirectUri: redirectUri,
      canonicalProductionRedirectUri: PRODUCTION_DRIVE_REDIRECT_URI,
    })
  }

  app.get('/api/storage/drive/callback/health', handleDriveCallbackHealth)

  const handleDriveCallback = async (req, res) => {
    const code = String(req.query.code || '')
    const state = String(req.query.state || '')
    const oauthErr = String(req.query.error || '')

    clearLegacyDriveStateCookie(req, res)

    const sendResultHtml = (ok, message) => {
      const payload = JSON.stringify({ type: 'AW_GDRIVE_OAUTH', ok, message })
      res.status(ok ? 200 : 400).send(`<!doctype html><html><body style="background:#07070b;color:#fff;font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center"><div><h2 style="color:${ok ? '#34D399' : '#FF174F'}">${ok ? 'Google Drive Connected' : 'Google Drive Connection Failed'}</h2><p style="color:#b4b4be">${message.replace(/</g, '&lt;')}</p><script>try{if(window.opener){window.opener.postMessage(${payload}, '*');}}catch(e){} setTimeout(()=>window.close(), 1200);</script></div></body></html>`)
    }

    if (oauthErr) return sendResultHtml(false, `Google authorization error: ${oauthErr}`)
    if (!code || !state) return sendResultHtml(false, 'Missing authorization code or state parameter.')

    try {
      const decoded = jwt.verify(state, JWT_SECRET)
      if (decoded?.purpose !== 'drive_oauth' || !decoded?.nonce) {
        return sendResultHtml(false, 'Invalid OAuth state token.')
      }

      const cookieCandidates = extractCookieValues(req, DRIVE_OAUTH_SESSION_COOKIE)
      const stateRec = await repository.consumeOAuthState(decoded.nonce, 'drive_oauth')
      const stateFoundInStore = Boolean(stateRec)
      const notExpired = Boolean(stateRec && new Date(stateRec.expires_at).getTime() > Date.now())
      const sessionMatched = Boolean(
        stateRec &&
        cookieCandidates.some((c) => timingSafeHexEqual(sha256Hex(c), stateRec.browser_sid_hash))
      )

      console.info(
        '[Drive OAuth Callback]',
        JSON.stringify({
          hasStateParam: Boolean(state),
          hasSessionCookie: cookieCandidates.length > 0,
          stateFoundInStore,
          notExpired,
          sessionMatched,
          hasCode: Boolean(code),
          effectiveRedirectUri: stateRec?.redirect_uri || buildCallbackRedirectUri(req),
        })
      )

      if (!stateFoundInStore) {
        return sendResultHtml(false, 'OAuth state expired or was already used. Please click Connect Google Drive again.')
      }
      if (!notExpired) {
        return sendResultHtml(false, 'OAuth state expired. Please click Connect Google Drive again.')
      }
      if (cookieCandidates.length === 0) {
        return sendResultHtml(false, 'Missing OAuth browser session cookie. Allow cookies for assetsweber.com and try connecting again.')
      }
      if (!sessionMatched) {
        return sendResultHtml(false, 'OAuth browser session validation failed (different browser session or stale tab). Start Connect Google Drive again in the same browser.')
      }

      const redirectUri = stateRec.redirect_uri || buildCallbackRedirectUri(req)
      const tokens = await exchangeGoogleDriveAuthCode({
        code,
        redirectUri,
      })
      if (!tokens.refreshToken) {
        return sendResultHtml(false, 'Google did not issue a refresh token. Revoke app access in your Google Account permissions and reconnect.')
      }
      const saved = await repository.saveDriveIntegration({
        refreshToken: tokens.refreshToken,
        connectedEmail: tokens.connectedEmail,
        lastVerifiedAt: now(),
        lastError: '',
      })
      setDriveRuntimeConfig(saved)

      // Confirm Drive folder creation & API health immediately
      const verified = await verifyGoogleDriveConnection()
      const updated = await repository.saveDriveIntegration({
        connectedEmail: verified.email || tokens.connectedEmail,
        lastVerifiedAt: now(),
        lastError: '',
      })
      setDriveRuntimeConfig(updated)
      return sendResultHtml(true, `Connected${verified.email ? ` as ${verified.email}` : ''}. Target folder ready: ${verified.folderPath}.`)
    } catch (err) {
      return sendResultHtml(false, err.message || 'OAuth exchange failed.')
    }
  }

  app.get(DRIVE_CALLBACK_PATH, handleDriveCallback)

  const handlePickerConfig = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await ensureDriveConfigLoaded()
    const cfg = getDriveConfig()
    const apiKey = String(process.env.GOOGLE_PICKER_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim()
    const appId = cfg.clientId ? String(cfg.clientId).split('-')[0] : ''
    res.json({
      enabled: Boolean(cfg.clientId && apiKey),
      clientId: cfg.clientId || '',
      appId,
      apiKey,
      scope: 'https://www.googleapis.com/auth/drive.file',
    })
  }
  app.get('/api/storage/drive/picker-config', requireAuth, handlePickerConfig)
  app.get('/api/storage/gdrive/picker-config', requireAuth, handlePickerConfig)

  const handleValidateDriveLink = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const rawUrl = String(req.body?.url || req.body?.fileId || '').trim()
      if (!rawUrl) return res.status(400).json({ message: 'Google Drive link or file ID is required.' })
      const linkInfo = isGoogleDriveUrl(rawUrl)
        ? extractGoogleDriveLinkInfo(rawUrl)
        : { fileId: /^[a-zA-Z0-9_-]{15,120}$/.test(rawUrl) ? rawUrl : null, resourceKey: String(req.body?.resourceKey || '').trim() }
      if (!linkInfo.fileId) {
        return res.status(400).json({ message: 'Please provide a Google Drive file link (/file/d/... or ?id=...), not a folder URL.' })
      }
      const meta = await getDriveVideoMetadata(linkInfo.fileId, linkInfo.resourceKey)
      res.json({ ok: true, ...meta })
    } catch (err) {
      res.status(err.status || 400).json({ ok: false, code: err.code || 'DRIVE_VALIDATION_FAILED', message: err.message })
    }
  }
  app.post('/api/storage/drive/validate-link', requireAuth, handleValidateDriveLink)
  app.post('/api/storage/gdrive/validate-link', requireAuth, handleValidateDriveLink)

  const sendDriveStreamResponse = async (req, res, fileId, resourceKey = '', streamOpts = {}) => {
    const ac = new AbortController()
    req.on('close', () => {
      if (!res.writableEnded) ac.abort()
    })
    try {
      const result = await streamGoogleDriveFile(fileId, {
        rangeHeader: req.headers.range || '',
        method: req.method,
        resourceKey,
        signal: ac.signal,
        knownSize: streamOpts.knownSize || 0,
        knownMimeType: streamOpts.knownMimeType || '',
        cachePublic: Boolean(streamOpts.cachePublic),
      })
      res.status(result.status)
      for (const [k, v] of Object.entries(result.headers)) {
        if (v) res.setHeader(k, v)
      }
      if (req.method === 'HEAD' || !result.stream) {
        return res.end()
      }
      result.stream.on('error', () => {
        if (!res.headersSent) res.status(502).end()
        else res.end()
      })
      result.stream.pipe(res)
    } catch (err) {
      if (ac.signal.aborted) return
      const status = err.status || 502
      res.status(status).json({
        code: err.code || 'DRIVE_STREAM_FAILED',
        message: err.message || 'Could not stream video from Google Drive.',
      })
    }
  }

  const handleDriveThumbnail = async (req, res) => {
    try {
      const img = await getGoogleDriveThumbnail(req.params.fileId, String(req.query.resourceKey || ''))
      res.setHeader('Content-Type', img.contentType || 'image/jpeg')
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
      return res.send(img.buffer)
    } catch (err) {
      return res.status(err.status || 404).end()
    }
  }

  app.get('/api/storage/drive/thumbnail/:fileId', handleDriveThumbnail)
  app.get('/api/storage/gdrive/thumbnail/:fileId', handleDriveThumbnail)

  app.route('/api/storage/drive/stream/:fileId')
    .get((req, res) => sendDriveStreamResponse(req, res, req.params.fileId, String(req.query.resourceKey || ''), { cachePublic: true }))
    .head((req, res) => sendDriveStreamResponse(req, res, req.params.fileId, String(req.query.resourceKey || ''), { cachePublic: true }))

  app.route('/api/storage/gdrive/stream/:fileId')
    .get((req, res) => sendDriveStreamResponse(req, res, req.params.fileId, String(req.query.resourceKey || ''), { cachePublic: true }))
    .head((req, res) => sendDriveStreamResponse(req, res, req.params.fileId, String(req.query.resourceKey || ''), { cachePublic: true }))

  const handleTestDriveConnection = async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const info = await verifyGoogleDriveConnection()
      const saved = await repository.saveDriveIntegration({
        ...(info.email ? { connectedEmail: info.email } : {}),
        lastVerifiedAt: now(),
        lastError: '',
      })
      setDriveRuntimeConfig(saved)
      res.json(info)
    } catch (err) {
      const saved = await repository.saveDriveIntegration({
        lastError: err.message || 'Verification failed',
      }).catch(() => null)
      if (saved) setDriveRuntimeConfig(saved)
      res.status(err.status || 400).json({ ok: false, code: err.code || 'DRIVE_VERIFY_FAILED', message: err.message || 'Google Drive verification failed.' })
    }
  }
  app.post('/api/storage/drive/test', requireAuth, handleTestDriveConnection)
  app.post('/api/storage/gdrive/test', requireAuth, handleTestDriveConnection)

  app.get('/api/cloudinary/signature', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!isCloudinaryConfigured()) {
      return res.json({ enabled: false, message: 'Cloudinary credentials are not configured on the server.' })
    }
    try {
      const cleanFolder = req.query.folder ? `assetsweber/${req.query.folder.replace(/[^a-z0-9/_\\-]+/g, '-')}` : 'assetsweber/courses/videos'
      const sigData = generateCloudinarySignature({ folder: cleanFolder })
      if (!sigData) {
        return res.status(500).json({ enabled: false, message: 'Could not generate upload signature.' })
      }
      res.json({ enabled: true, ...sigData })
    } catch (err) {
      console.error('[Cloudinary Signature Error]:', err.message || err)
      res.status(500).json({ enabled: false, message: err.message || 'Signature error' })
    }
  })

  app.post('/api/courses/:courseId/lessons/:lessonId/video', requireAuth, upload.single('video'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!req.file) return res.status(400).json({ message: 'Video required.' })
    try {
      const uploaded = await uploadFile(req.file, 'courses/videos')
      const course = await v2.courseById(req.params.courseId)
      if (!course) return res.status(404).json({ message: 'Course not found.' })
      
      // Update if lesson exists, otherwise just return the URL for frontend to save.
      let updated = course
      let lessonExists = false
      const modules = (course.modules || []).map((m) => ({
        ...m,
        lessons: (m.lessons || []).map((l) => {
          if (l.id === req.params.lessonId) {
            lessonExists = true
            return {
              ...l,
              videoUrl: uploaded.url,
              ...(uploaded.thumbnailUrl && !l.thumbnail ? { thumbnail: uploaded.thumbnailUrl } : {}),
              uploadedAt: now(),
            }
          }
          return l
        }),
      }))
      if (lessonExists) {
        updated = await v2.updateCourse(req.params.courseId, { modules })
      }
      res.json({ course: updated, url: uploaded.url })
    } catch (err) {
      console.error('[Lesson Video Upload Error]:', err.message || err)
      res.status(500).json({ message: `Video upload failed: ${err.message || 'Unknown error'}` })
    }
  })

  // ── Chunked Upload Endpoint (Bypasses Nginx 413 & Hostinger body limits for files up to 3GB) ──
  const chunkUploadsDir = path.resolve(uploadsDirectory(), 'temp', 'chunks')
  try {
    fs.mkdirSync(chunkUploadsDir, { recursive: true })
    // Clean up stale chunks older than 24 hours on boot
    fs.readdir(chunkUploadsDir, (err, files) => {
      if (err || !files) return
      const nowMs = Date.now()
      for (const file of files) {
        const fp = path.join(chunkUploadsDir, file)
        fs.stat(fp, (e, st) => {
          if (!e && st && nowMs - st.mtimeMs > 24 * 60 * 60 * 1000) {
            fs.unlink(fp, () => {})
          }
        })
      }
    })
  } catch {}

  app.post('/api/upload/chunk', requireAuth, upload.single('chunk'), async (req, res) => {
    if (req.user.role !== 'team') {
      if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {})
      return res.status(403).json({ message: 'Team access required.' })
    }
    if (!req.file) return res.status(400).json({ message: 'Chunk file is required.' })

    const uploadId = (req.body.uploadId || '').replace(/[^a-zA-Z0-9_\-]/g, '')
    const chunkIndex = parseInt(req.body.chunkIndex, 10)
    const totalChunks = parseInt(req.body.totalChunks, 10)
    const baseName = path.basename(String(req.body.filename || 'video.mp4').trim())
    const filename = baseName.replace(/\s+/g, '-').replace(/[^\w.\-()]+/g, '_') || 'video.mp4'
    const rawFolder = (req.body.folder || 'courses/videos').replace(/[^a-zA-Z0-9_\-/ ]/g, '')
    const folder = normalizeDriveFolderPath(rawFolder)
    const isProductVideo = folder.toLowerCase().startsWith('products')
    const ext = path.extname(filename).toLowerCase()

    if (!uploadId || isNaN(chunkIndex) || isNaN(totalChunks) || totalChunks <= 0) {
      if (req.file.path) fs.promises.unlink(req.file.path).catch(() => {})
      return res.status(400).json({ message: 'Invalid chunk parameters.' })
    }

    if (isProductVideo && !ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
      if (req.file.path) fs.promises.unlink(req.file.path).catch(() => {})
      return res.status(400).json({
        message: 'Unsupported video file format. Allowed formats: MP4, M4V, WebM, MOV, MKV, AVI.',
      })
    }

    if (isProductVideo && !(await isGoogleDriveConfiguredAsync())) {
      if (req.file.path) fs.promises.unlink(req.file.path).catch(() => {})
      return res.status(400).json({
        code: 'DRIVE_NOT_CONFIGURED',
        message: 'Google Drive must be connected before uploading product demo videos. Hostinger local storage is disabled for product videos.',
      })
    }

    const tempPartFile = path.join(chunkUploadsDir, `${uploadId}.part`)

    try {
      const chunkData = req.file.path
        ? await fs.promises.readFile(req.file.path)
        : req.file.buffer

      if (chunkIndex === 0) {
        await fs.promises.writeFile(tempPartFile, chunkData)
      } else {
        await fs.promises.appendFile(tempPartFile, chunkData)
      }

      if (req.file.path) {
        await fs.promises.unlink(req.file.path).catch(() => {})
      }

      // If this was the final chunk, assemble and upload to Drive
      if (chunkIndex === totalChunks - 1) {
        const assembledStat = await fs.promises.stat(tempPartFile)
        const inferredMime =
          ext === '.webm'
            ? 'video/webm'
            : ext === '.mov'
              ? 'video/quicktime'
              : ext === '.mkv'
                ? 'video/x-matroska'
                : ext === '.avi'
                  ? 'video/x-msvideo'
                  : 'video/mp4'
        const assembledFile = {
          originalname: filename,
          mimetype: inferredMime,
          path: tempPartFile,
          size: assembledStat.size,
        }

        const requireDrive = isProductVideo || req.body.requireDrive === 'true' || req.body.requireDrive === true
        const uploaded = await uploadFile(assembledFile, folder, { requireDrive })

        if (requireDrive && (uploaded.storageProvider !== 'gdrive' || !uploaded.fileId)) {
          throw new Error('Google Drive upload confirmation missing file ID.')
        }

        return res.json({
          done: true,
          url: uploaded.fileId ? `/api/storage/gdrive/stream/${encodeURIComponent(uploaded.fileId)}` : uploaded.url,
          fileId: uploaded.fileId || uploaded.publicId || '',
          mimeType: uploaded.mimeType || inferredMime,
          size: uploaded.size || assembledStat.size,
          resourceKey: uploaded.resourceKey || '',
          webViewLink: uploaded.viewUrl || uploaded.url || '',
          thumbnailUrl: uploaded.thumbnailUrl || '',
          storageProvider: uploaded.storageProvider || 'gdrive',
          filename: uploaded.filename || filename,
          mediaType: 'video',
        })
      }

      return res.json({
        done: false,
        uploadId,
        chunkIndex,
        totalChunks,
        progress: Math.round(((chunkIndex + 1) / totalChunks) * 100),
      })
    } catch (err) {
      console.error('[Chunk Upload Error]:', err.message || err)
      if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {})
      if (fs.existsSync(tempPartFile)) fs.promises.unlink(tempPartFile).catch(() => {})
      return res.status(err.status || 500).json({ message: err.message || 'Chunk upload failed.' })
    } finally {
      if (chunkIndex === totalChunks - 1 && fs.existsSync(tempPartFile)) {
        fs.promises.unlink(tempPartFile).catch(() => {})
      }
    }
  })

  app.post('/api/courses/:courseId/lessons/:lessonId/thumbnail', requireAuth, upload.single('thumbnail'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!req.file) return res.status(400).json({ message: 'Thumbnail required.' })
    const uploaded = await uploadFile(req.file, 'courses/thumbnails')
    const course = await v2.courseById(req.params.courseId)
    if (!course) return res.status(404).json({ message: 'Course not found.' })
    
    let updated = course
    let lessonExists = false
    const modules = course.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => {
        if (l.id === req.params.lessonId) {
          lessonExists = true
          return { ...l, thumbnail: uploaded.url }
        }
        return l
      }),
    }))
    if (lessonExists) {
      updated = await v2.updateCourse(req.params.courseId, { modules })
    }
    res.json({ course: updated, url: uploaded.url })
  })

  // ── Learning progress ──
  app.post('/api/learning/progress', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const { courseId, lessonId } = req.body
    const progress = await v2.updateProgress(req.user.id, courseId, lessonId)
    res.json({ progress })
  })

  app.get('/api/learning/progress', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    res.json({ progress: await v2.getProgress(req.user.id) })
  })

  // ── Teachers ──
  app.get('/api/teachers', async (_req, res) => {
    const teachers = await v2.allTeachers()
    const courses = await v2.getCourses({ published: true })
    const enriched = teachers.map((t) => ({
      ...t,
      courses: courses.filter((c) => c.teacherId === t.id || c.teacherName === t.name),
      totalStudents: courses
        .filter((c) => c.teacherId === t.id)
        .reduce((sum, c) => sum + (c.views || 0), 0),
    }))
    res.json({ teachers: enriched })
  })

  app.get('/api/teachers/:id', async (req, res) => {
    const teacher = await v2.teacherById(req.params.id)
    if (!teacher) return res.status(404).json({ message: 'Teacher not found.' })
    const courses = (await v2.getCourses({ published: true })).filter((c) => c.teacherId === teacher.id)
    const packages = await v2.mentorshipPackages(teacher.id)
    res.json({ teacher: { ...teacher, courses, mentorshipPackages: packages } })
  })

  app.put('/api/teachers/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const teacher = await v2.upsertTeacher({ ...req.body, userId: req.user.id })
    res.json({ teacher })
  })

  app.post('/api/teachers/:id/photo', requireAuth, upload.single('photo'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!req.file) return res.status(400).json({ message: 'Photo required.' })
    const uploaded = await uploadFile(req.file, 'teachers')
    const teacher = await v2.upsertTeacher({ userId: req.user.id, photo: uploaded.url })
    res.json({ teacher })
  })

  // ── Subscriptions ──
  app.post('/api/subscriptions/:teacherId', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const result = await v2.subscribe(req.user.id, req.params.teacherId)
    res.json(result)
  })

  app.delete('/api/subscriptions/:teacherId', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const result = await v2.unsubscribe(req.user.id, req.params.teacherId)
    res.json(result)
  })

  app.get('/api/subscriptions/:teacherId/status', requireAuth, async (req, res) => {
    const subscribed = await v2.isSubscribed(req.user.id, req.params.teacherId)
    res.json({ subscribed })
  })

  // ── Comments ──
  app.get('/api/lessons/:lessonId/comments', async (req, res) => {
    const comments = await v2.commentsForLesson(req.params.lessonId)
    const withReplies = await Promise.all(
      comments.map(async (c) => ({
        ...c,
        replies: await v2.commentReplies(c.id),
      })),
    )
    res.json({ comments: withReplies })
  })

  app.post('/api/lessons/:lessonId/comments', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const comment = await v2.createComment({
      lessonId: req.params.lessonId,
      courseId: req.body.courseId,
      userId: req.user.id,
      userName: req.user.name,
      text: req.body.text,
      parentId: req.body.parentId || null,
    })
    res.status(201).json({ comment })
  })

  app.delete('/api/comments/:id', requireAuth, async (req, res) => {
    const ok = await v2.deleteComment(req.params.id, req.user.id)
    if (!ok) return res.status(403).json({ message: 'Cannot delete this comment.' })
    res.json({ ok: true })
  })

  app.post('/api/comments/:id/like', requireAuth, async (req, res) => {
    const comment = await v2.likeComment(req.params.id, req.user.id)
    res.json({ comment })
  })

  app.post('/api/lessons/:lessonId/like', requireAuth, async (req, res) => {
    const result = await v2.toggleLessonLike(req.user.id, req.params.lessonId)
    res.json(result)
  })

  app.get('/api/lessons/:lessonId/like', requireAuth, async (req, res) => {
    const liked = await v2.isLessonLiked(req.user.id, req.params.lessonId)
    res.json({ liked })
  })

  // ── Mentorship ──
  app.get('/api/teachers/:id/mentorship', async (req, res) => {
    res.json({ packages: await v2.mentorshipPackages(req.params.id) })
  })

  app.post('/api/teachers/:id/mentorship', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const pkg = await v2.createMentorshipPackage(req.params.id, req.body)
    res.status(201).json({ package: pkg })
  })

  app.delete('/api/mentorship/:packageId', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await v2.deleteMentorshipPackage(req.params.packageId, req.body.teacherId)
    res.json({ ok: true })
  })

  app.post('/api/mentorship/book', requireAuth, async (req, res) => {
    if (req.user.role !== 'learner') return res.status(403).json({ message: 'Learner access required.' })
    const booking = await v2.createMentorshipBooking({
      packageId: req.body.packageId,
      teacherId: req.body.teacherId,
      learnerId: req.user.id,
      learnerName: req.user.name,
      learnerEmail: req.user.email,
      message: req.body.message,
      paymentStatus: req.body.paymentStatus || 'pending',
    })
    res.status(201).json({ booking })
  })

  // ── Extended portfolio ──
  app.put('/api/portfolio/:id', requireAuth, upload.fields([
    { name: 'media', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
    { name: 'gallery', maxCount: 10 },
    { name: 'video', maxCount: 1 },
  ]), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const existing = await repository.portfolioById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Portfolio item not found.' })

    const body = req.body
    const serviceValue = (body.service || body.category || existing.service || '').trim()
    const updates = {
      title: body.title ?? existing.title,
      service: serviceValue || existing.service,
      description: body.description ?? existing.description,
      caseStudy: body.caseStudy ?? existing.caseStudy ?? '',
      liveUrl: body.liveUrl ?? existing.liveUrl ?? '',
      projectStatus: body.projectStatus ?? existing.projectStatus ?? 'Completed',
      published: body.published !== undefined ? (body.published === 'true' || body.published === true) : (existing.published !== false),
      client: body.client ?? existing.client,
      outcome: body.outcome ?? existing.outcome,
      category: body.category ?? existing.category ?? '',
      technologies: parseJsonSafely(body.technologies, existing.technologies),
      completionDate: body.completionDate ?? existing.completionDate ?? '',
      tags: parseJsonSafely(body.tags, existing.tags),
      cta: body.cta ?? existing.cta ?? '',
      featured: body.featured !== undefined ? (body.featured === 'true' || body.featured === true) : existing.featured,
      sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder,
      mediaUrl: existing.mediaUrl || existing.media_url || '',
      mediaPublicId: existing.mediaPublicId || existing.media_public_id || '',
      mediaType: existing.mediaType || existing.media_type || 'image',
      mediaName: existing.mediaName || existing.media_name || '',
      thumbnail: existing.thumbnail || '',
      videoUrl: existing.videoUrl || existing.video_url || '',
      galleryImages: existing.galleryImages || existing.gallery_images || [],
      updatedAt: now(),
    }

    if (req.files?.media?.[0]) {
      if (existing.mediaPublicId) {
        if (isGoogleDriveUrl(existing.mediaUrl) || isGoogleDriveUrl(existing.videoUrl)) {
          await deleteFromGoogleDrive(existing.mediaPublicId)
        } else if (isCloudinaryConfigured() && (existing.mediaUrl || '').includes('res.cloudinary.com')) {
          await deleteFromCloudinary(existing.mediaPublicId, existing.mediaType)
        }
      }
      const up = await uploadFile(req.files.media[0], `portfolio/${updates.service || 'general'}`)
      updates.mediaUrl = up.url
      updates.mediaPublicId = up.publicId || ''
      updates.mediaType = up.mediaType || (req.files.media[0].mimetype.startsWith('video/') ? 'video' : 'image')
      updates.mediaName = req.files.media[0].originalname
      if (up.thumbnailUrl && !updates.thumbnail) {
        updates.thumbnail = up.thumbnailUrl
      }
    }
    if (req.files?.thumbnail?.[0]) {
      const up = await uploadFile(req.files.thumbnail[0], 'portfolio/thumbnails')
      updates.thumbnail = up.url
    }
    if (req.files?.video?.[0]) {
      const up = await uploadFile(req.files.video[0], 'portfolio/videos')
      updates.videoUrl = up.url
      updates.mediaUrl = up.url
      updates.mediaPublicId = up.publicId || updates.mediaPublicId
      updates.mediaType = 'video'
      if (up.thumbnailUrl && !updates.thumbnail) {
        updates.thumbnail = up.thumbnailUrl
      }
    }

    // Allow updating portfolio video via direct Google Drive / external video link without re-uploading a file
    const bodyVideoLink = (body.driveLink || body.videoUrl || body.mediaUrl || '').trim()
    if (!req.files?.video?.[0] && !req.files?.media?.[0] && bodyVideoLink) {
      const driveId = isGoogleDriveUrl(bodyVideoLink) ? extractGoogleDriveId(bodyVideoLink) : null
      const driveUrls = driveId ? buildGoogleDriveUrls(driveId) : null
      const resolvedUrl = driveUrls?.previewUrl || bodyVideoLink
      updates.videoUrl = resolvedUrl
      updates.mediaUrl = resolvedUrl
      updates.mediaType = 'video'
      if (driveId) {
        updates.mediaPublicId = driveId
        if (!req.files?.thumbnail?.[0] && (!updates.thumbnail || updates.thumbnail.includes('res.cloudinary.com'))) {
          updates.thumbnail = driveUrls.thumbnailUrl
        }
      }
    }
    if (req.files?.gallery) {
      const gallery = await Promise.all(
        req.files.gallery.map((f) => uploadFile(f, 'portfolio/gallery')),
      )
      updates.galleryImages = [...(existing.galleryImages || []), ...gallery.map((g) => g.url)]
    }

    await repository.updatePortfolioFull(req.params.id, updates)
    res.json({ portfolioItem: await repository.portfolioById(req.params.id) })
  })

  // Quick toggle featured status for Landing Page Showcase
  app.patch('/api/portfolio/:id/feature', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const existing = await repository.portfolioById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Portfolio item not found.' })
    const targetState = req.body?.featured !== undefined ? Boolean(req.body.featured) : !existing.featured
    await repository.updatePortfolioFull(req.params.id, {
      ...existing,
      featured: targetState,
      updatedAt: now()
    })
    const updated = await repository.portfolioById(req.params.id)
    res.json({ success: true, portfolioItem: updated })
  })

  app.post('/api/portfolio/reorder', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const { order = [] } = req.body
    await Promise.all(order.map((itemId, index) =>
      repository.updatePortfolioFull(itemId, { sortOrder: index }),
    ))
    res.json({ portfolio: await repository.portfolio() })
  })

  app.post('/api/portfolio/full', requireAuth, upload.fields([
    { name: 'media', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
    { name: 'gallery', maxCount: 10 },
    { name: 'video', maxCount: 1 },
  ]), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })

    const { title = '', description = '', client = '', outcome = '' } = req.body
    const service = (req.body.service || req.body.category || '').trim()
    if (!title.trim() || !service.trim() || !description.trim()) {
      return res.status(400).json({ message: 'Title, category/service, and description are required.' })
    }

    const timestamp = now()
    const mediaFile = req.files?.media?.[0]
    const uploaded = mediaFile ? await uploadFile(mediaFile, `portfolio/${service.trim()}`) : null
    const thumbnailFile = req.files?.thumbnail?.[0]
    const thumbnailUp = thumbnailFile ? await uploadFile(thumbnailFile, 'portfolio/thumbnails') : null
    const videoFile = req.files?.video?.[0]
    const videoUp = videoFile ? await uploadFile(videoFile, 'portfolio/videos') : null
    const galleryUp = req.files?.gallery
      ? await Promise.all(req.files.gallery.map((f) => uploadFile(f, 'portfolio/gallery')))
      : []

    const finalLink = (req.body.driveLink || req.body.videoUrl || req.body.mediaUrl || '').trim()
    const driveId = !uploaded && !videoUp && isGoogleDriveUrl(finalLink) ? extractGoogleDriveId(finalLink) : null
    const driveUrls = driveId ? buildGoogleDriveUrls(driveId) : null

    const finalMediaUrl = uploaded?.url || videoUp?.url || driveUrls?.previewUrl || finalLink || thumbnailUp?.url || ''
    const finalVideoUrl = videoUp?.url || (uploaded?.mediaType === 'video' ? uploaded?.url : '') || (driveUrls?.previewUrl || (finalLink && (finalLink.includes('youtu') || /\.(mp4|webm|mov|mkv)/i.test(finalLink)) ? finalLink : ''))
    const finalThumbnail = thumbnailUp?.url || (uploaded?.mediaType === 'image' ? uploaded?.url : '') || uploaded?.thumbnailUrl || videoUp?.thumbnailUrl || driveUrls?.thumbnailUrl || (req.body.thumbnailUrl || '').trim() || ''
    const finalMediaType = uploaded?.mediaType || (videoUp || driveId || finalVideoUrl ? 'video' : (mediaFile?.mimetype?.startsWith('video/') ? 'video' : 'image'))

    const portfolioItem = await repository.addPortfolioFull({
      id: id('portfolio'),
      title: title.trim(),
      service: service.trim(),
      description: description.trim(),
      caseStudy: req.body.caseStudy || '',
      liveUrl: req.body.liveUrl || '',
      projectStatus: req.body.projectStatus || 'Completed',
      published: req.body.published !== undefined ? (req.body.published === 'true' || req.body.published === true) : true,
      client: client.trim(),
      outcome: outcome.trim(),
      category: req.body.category?.trim() || service.trim(),
      mediaUrl: finalMediaUrl,
      mediaPublicId: uploaded?.publicId || videoUp?.publicId || driveId || '',
      mediaType: finalMediaType,
      mediaName: mediaFile?.originalname || videoFile?.originalname || (driveId ? `gdrive-${driveId}` : ''),
      thumbnail: finalThumbnail,
      videoUrl: finalVideoUrl,
      galleryImages: galleryUp.map((g) => g.url),
      technologies: parseJsonSafely(req.body.technologies, []),
      completionDate: req.body.completionDate || '',
      tags: parseJsonSafely(req.body.tags, []),
      cta: req.body.cta || '',
      featured: req.body.featured === 'true' || req.body.featured === true,
      sortOrder: Date.now(),
      createdBy: req.user.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    })

    res.status(201).json({ portfolioItem })
  })

  // ── User Avatar ──
  app.post('/api/user/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded.' })
    const { url } = await uploadFile(req.file, 'avatars')
    const updatedUser = await repository.updateUserAvatar(req.user.id || req.user.sub, url)
    res.json({ message: 'Avatar updated.', user: updatedUser })
  })

  // ── Client Testimonials ──
  app.get('/api/testimonials/me', requireAuth, async (req, res) => {
    const userId = req.user.id || req.user.sub
    const all = await repository.allTestimonials()
    const mine = all.filter(t => t.userId === userId)
    res.json({ testimonials: mine })
  })

  // ── Testimonials (team CRUD) ──
  app.get('/api/testimonials/all', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ testimonials: await repository.allTestimonials() })
  })

  app.post('/api/testimonials/manage', requireAuth, upload.single('photo'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const photo = req.file ? (await uploadFile(req.file, 'testimonials')).url : req.body.image || ''
    const testimonial = await repository.createTestimonial({
      id: id('testimonial'),
      userId: req.user.id,
      projectId: null,
      name: req.body.name?.trim() || '',
      biz: req.body.company?.trim() || req.body.biz?.trim() || '',
      quote: req.body.review?.trim() || req.body.quote?.trim() || '',
      tag: req.body.service?.trim() || '',
      result: req.body.rating ? `${req.body.rating}★` : '',
      initials: (req.body.name || 'AW').slice(0, 2).toUpperCase(),
      photo,
      rating: Number(req.body.rating) || 5,
      approved: true,
      createdAt: now(),
    })
    res.status(201).json({ testimonial })
  })

  app.put('/api/testimonials/:id', requireAuth, upload.single('photo'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const photo = req.file ? (await uploadFile(req.file, 'testimonials')).url : undefined
    const testimonial = await repository.updateTestimonial(req.params.id, {
      name: req.body.name,
      biz: req.body.company || req.body.biz,
      quote: req.body.review || req.body.quote,
      tag: req.body.service,
      result: req.body.rating ? `${req.body.rating}★` : undefined,
      photo,
      rating: req.body.rating ? Number(req.body.rating) : undefined,
    })
    res.json({ testimonial })
  })

  app.delete('/api/testimonials/manage/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    await repository.deleteTestimonial(req.params.id)
    res.json({ ok: true })
  })

  // ── Pricing CRUD Routes ──
  app.get('/api/pricing', async (_req, res) => {
    try {
      res.json({ pricing: await repository.getPricing() })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.post('/api/pricing', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const item = await repository.createPricing(req.body)
      res.status(201).json({ pricingItem: item })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.put('/api/pricing/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const item = await repository.updatePricing(req.params.id, req.body)
      if (!item) return res.status(404).json({ message: 'Pricing not found.' })
      res.json({ pricingItem: item })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.delete('/api/pricing/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      await repository.deletePricing(req.params.id)
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Skills CRUD Routes ──
  app.get('/api/skills', async (_req, res) => {
    try {
      res.json({ skills: await repository.getSkills() })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.post('/api/skills', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const item = await repository.createSkill(req.body)
      res.status(201).json({ skill: item, message: 'Skill created' })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.put('/api/skills/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const item = await repository.updateSkill(req.params.id, req.body)
      if (!item) return res.status(404).json({ message: 'Skill not found.' })
      res.json({ skill: item, message: 'Skill updated' })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.delete('/api/skills/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      await repository.deleteSkill(req.params.id)
      res.json({ ok: true, message: 'Skill deleted' })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Analytics ──
  app.get('/api/analytics', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const [portfolio, courses, inquiries, testimonials, teachers] = await Promise.all([
      repository.portfolio(),
      v2.getCourses(),
      v2.allInquiries(),
      repository.allTestimonials(),
      v2.allTeachers(),
    ])
    res.json({
      analytics: {
        portfolioCount: portfolio.length,
        courseCount: courses.length,
        publishedCourses: courses.filter((c) => c.published).length,
        inquiryCount: inquiries.length,
        newInquiries: inquiries.filter((i) => i.status === 'New').length,
        testimonialCount: testimonials.length,
        teacherCount: teachers.length,
        totalCourseViews: courses.reduce((s, c) => s + (c.views || 0), 0),
      },
    })
  })

  // ── Media Library Routes ──
  app.get('/api/media', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const items = await repository.getMedia()
      res.json({ media: items })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.post('/api/media', requireAuth, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      if (!req.file) return res.status(400).json({ message: 'File is required' })
      const folder = req.body.folder || 'General'
      const uploaded = await uploadFile(req.file, `media/${folder}`)
      const item = await repository.createMedia({
        name: req.file.originalname,
        url: uploaded.url,
        type: req.file.mimetype.startsWith('video/') ? 'video' : 'image',
        size: `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`,
        folder,
        usedBy: req.body.usedBy || 'General'
      })
      await repository.logActivity('Media Uploaded', `Uploaded ${req.file.originalname} to ${folder}`)
      res.status(201).json({ media: item })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.delete('/api/media/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      await repository.deleteMedia(req.params.id)
      await repository.logActivity('Media Deleted', `Deleted media ID: ${req.params.id}`)
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Activity Log Routes ──
  app.get('/api/activities', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const activities = await repository.getActivities()
      res.json({ activities })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.post('/api/activities', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const { action, details } = req.body
      const item = await repository.logActivity(action || 'Action', details || '')
      res.status(201).json({ activity: item })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Global Search Route ──
  app.get('/api/search', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const q = req.query.q || ''
      const results = await repository.globalSearch(q)
      res.json({ results })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Bulk Actions Routes ──
  app.post('/api/bulk/delete', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const { collection, ids } = req.body
      await repository.bulkDelete(collection, ids)
      await repository.logActivity('Bulk Delete', `Deleted ${ids?.length || 0} items from ${collection}`)
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  app.post('/api/bulk/publish', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    try {
      const { collection, ids, published } = req.body
      await repository.bulkPublish(collection, ids, published)
      await repository.logActivity('Bulk Publish', `Updated ${ids?.length || 0} items in ${collection} to ${published ? 'Published' : 'Draft'}`)
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  // ── Persona Mode Switcher (Student/Learner ↔ Client) ──
  app.post('/api/auth/switch-mode', requireAuth, async (req, res) => {
    try {
      const { targetRole = 'client' } = req.body
      if (targetRole !== 'client' && targetRole !== 'learner') {
        return res.status(400).json({ success: false, message: 'Invalid target role. Must be client or learner.' })
      }
      const userId = req.user.sub || req.user.id
      let user = await repository.findUserById(userId)
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' })

      if (user.role === 'team' || isAdminEmail(user.email)) {
        // Master admin retains team role always
        user.role = 'team'
        const sessionRes = await createAuthResponse(user)
        return res.json({
          success: true,
          user: sessionRes.user,
          accessToken: sessionRes.accessToken,
          token: sessionRes.accessToken,
        })
      }

      await repository.updateUserRole(userId, targetRole)
      user = await repository.findUserById(userId)

      const sessionRes = await createAuthResponse(user)
      res.json({
        success: true,
        user: sessionRes.user,
        accessToken: sessionRes.accessToken,
        token: sessionRes.accessToken,
      })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  // ── Client ↔ Admin Two-Way Live Chat ──
  const emitClientChatRoomEvent = (chatUserId, eventName, payload) => {
    if (!io || !chatUserId) return
    io.to(`user:${chatUserId}`).to('role:team').emit(eventName, payload)
  }

  app.get('/api/admin/client-chats', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ success: false, message: 'Team access required.' })
    }
    try {
      const result = await repository.getClientChatThreads({
        search: req.query.search || '',
        filter: req.query.filter || 'all',
        includeEmpty: req.query.includeEmpty === 'true',
      })
      res.json({ success: true, ...result })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  app.get('/api/client-chat/unread-count', requireAuth, async (req, res) => {
    try {
      const unreadCount = await repository.getClientChatUnreadCount(req.user)
      res.json({ success: true, unreadCount })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  app.post('/api/client-chat/read', requireAuth, async (req, res) => {
    try {
      const currentUserId = req.user.sub || req.user.id
      const isTeam = req.user.role === 'team'
      const targetUserId = isTeam ? String(req.body?.targetUserId || req.body?.userId || '').trim() : currentUserId
      if (!targetUserId) {
        return res.status(400).json({ success: false, message: 'targetUserId is required.' })
      }
      const modified = await repository.markClientChatRead(targetUserId, isTeam ? 'team' : 'client')
      const unreadCount = await repository.getClientChatUnreadCount(req.user)
      if (modified > 0) {
        emitClientChatRoomEvent(targetUserId, 'clientChatRead', {
          userId: targetUserId,
          readerRole: isTeam ? 'team' : 'client',
          modified,
          at: now(),
        })
      }
      res.json({ success: true, modified, unreadCount })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  app.get('/api/client-chat', requireAuth, async (req, res) => {
    try {
      const userId = req.user.sub || req.user.id
      const isTeam = req.user.role === 'team'
      if (req.query.userId && req.query.userId !== userId && !isTeam) {
        return res.status(403).json({ success: false, message: 'Not authorized to access another user conversation.' })
      }
      const targetUserId = isTeam && req.query.userId ? String(req.query.userId) : userId
      const markRead = req.query.markRead !== 'false'
      let modified = 0
      if (markRead) {
        modified = await repository.markClientChatRead(targetUserId, isTeam ? 'team' : 'client')
      }
      const [messages, unreadCount, targetClient] = await Promise.all([
        repository.clientChatMessages(targetUserId),
        repository.getClientChatUnreadCount(req.user),
        isTeam ? repository.findUserById(targetUserId) : Promise.resolve(null),
      ])
      if (modified > 0) {
        emitClientChatRoomEvent(targetUserId, 'clientChatRead', {
          userId: targetUserId,
          readerRole: isTeam ? 'team' : 'client',
          modified,
          at: now(),
        })
      }
      res.json({
        success: true,
        messages,
        unreadCount,
        client: targetClient
          ? {
              id: targetClient.id,
              name: targetClient.name,
              email: targetClient.email,
              phone: targetClient.phone,
              avatar: targetClient.avatar,
              clientStatus: targetClient.clientStatus,
            }
          : null,
      })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  app.post('/api/client-chat', requireAuth, async (req, res) => {
    try {
      const { text = '', isVoice = false, voiceDuration = null, audioUrl = null, targetUserId = null } = req.body
      const currentUserId = req.user.sub || req.user.id
      const isTeam = req.user.role === 'team'
      if (isTeam && !targetUserId) {
        return res.status(400).json({ success: false, message: 'targetUserId is required when sending an admin reply.' })
      }
      const chatUserId = isTeam ? String(targetUserId) : currentUserId
      if (isTeam) {
        const targetClient = await repository.findUserById(chatUserId)
        if (!targetClient) {
          return res.status(404).json({ success: false, message: 'Target client user not found.' })
        }
      }
      const senderRole = isTeam ? 'team' : 'client'
      const senderName = req.user.name || (isTeam ? 'Assets Weber Studio' : 'Client')

      if (!text.trim() && !audioUrl) {
        return res.status(400).json({ success: false, message: 'Message content is required.' })
      }

      const msg = await repository.addClientChatMessage({
        id: id('cmsg'),
        userId: chatUserId,
        recipientId: isTeam ? chatUserId : 'team',
        senderId: currentUserId,
        senderName,
        senderRole,
        text: text.trim(),
        audioUrl,
        isVoice,
        voiceDuration,
        readByClient: !isTeam,
        readByAdmin: isTeam,
        read: !isTeam,
        createdAt: now(),
      })

      if (isTeam) {
        await repository.notify(
          chatUserId,
          null,
          'New Reply from Assets Weber',
          `${senderName}: ${text.trim().slice(0, 110)}`
        ).catch(() => {})
      } else {
        const teamUsers = await repository.allTeamUsers().catch(() => [])
        await Promise.all(
          teamUsers.slice(0, 8).map((tm) =>
            repository.notify(
              tm.id,
              null,
              `New Message from ${senderName}`,
              text.trim().slice(0, 110)
            ).catch(() => {})
          )
        )
      }

      emitClientChatRoomEvent(chatUserId, 'clientChatMessage', msg)
      res.status(201).json({ success: true, message: msg })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  app.post('/api/client-chat/upload', requireAuth, upload.single('file'), async (req, res) => {
    try {
      const currentUserId = req.user.sub || req.user.id
      const isTeam = req.user.role === 'team'
      const targetUserId = req.body.targetUserId
      if (isTeam && !targetUserId) {
        return res.status(400).json({ success: false, message: 'targetUserId is required when uploading an admin attachment.' })
      }
      const chatUserId = isTeam ? String(targetUserId) : currentUserId
      const senderRole = isTeam ? 'team' : 'client'
      const senderName = req.user.name || (isTeam ? 'Assets Weber Studio' : 'Client')

      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded.' })
      }

      const uploaded = await uploadFile(req.file, `client-chat/${chatUserId}`)
      const fileType = req.file.mimetype.startsWith('image/') ? 'image'
        : req.file.mimetype.startsWith('audio/') ? 'audio'
        : req.file.mimetype.startsWith('video/') ? 'video'
        : 'document'

      const msg = await repository.addClientChatMessage({
        id: id('cmsg'),
        userId: chatUserId,
        recipientId: isTeam ? chatUserId : 'team',
        senderId: currentUserId,
        senderName,
        senderRole,
        text: req.body.text || '',
        fileUrl: uploaded.url,
        fileName: req.file.originalname,
        fileType,
        audioUrl: fileType === 'audio' ? uploaded.url : null,
        isVoice: fileType === 'audio',
        readByClient: !isTeam,
        readByAdmin: isTeam,
        read: !isTeam,
        createdAt: now(),
      })

      emitClientChatRoomEvent(chatUserId, 'clientChatMessage', msg)
      res.status(201).json({ success: true, message: msg })
    } catch (err) {
      res.status(500).json({ success: false, message: err.message })
    }
  })

  // ── Proprietary Products CMS (Software / Hardware / Creative) ──
  const normalizeDivision = (val) => {
    const clean = String(val || 'software').trim().toLowerCase()
    if (clean === 'hardware' || clean === 'creative' || clean === 'software') return clean
    return 'software'
  }

  const normalizeExternalUrl = (val) => {
    const raw = String(val || '').trim()
    if (!raw) return ''
    if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) return raw
    return `https://${raw}`
  }

  // ── Product Categories CMS & Public Retrieval ──
  app.get('/api/product-categories', async (req, res) => {
    const authUser = req.query.all === 'true' ? await optionalUserFromReq(req) : null
    const isTeam = authUser?.role === 'team'
    const activeOnly = !(req.query.all === 'true' && isTeam)
    res.json({
      categories: await repository.productCategories({
        division: req.query.division,
        activeOnly,
      }),
    })
  })

  app.post('/api/product-categories', requireAuth, upload.single('image'), async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can manage categories.' })
    }
    const name = String(req.body.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Category name is required.' })
    try {
      const uploadedImg = req.file ? await uploadFile(req.file, 'products/categories') : null
      const category = await repository.createProductCategory({
        name,
        slug: req.body.slug,
        division: normalizeDivision(req.body.division || 'software'),
        description: req.body.description,
        image: uploadedImg?.url || String(req.body.imageUrl || '').trim(),
        status: req.body.status === 'inactive' ? 'inactive' : 'active',
        displayOrder: req.body.displayOrder,
      })
      await repository.logAudit?.({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'create_category',
        targetType: 'product_category',
        targetId: category.id,
        summary: `Created category "${category.name}"`,
      }).catch(() => {})
      res.status(201).json({ category })
    } catch (err) {
      if (err.code === 'DUPLICATE_SLUG') return res.status(409).json({ message: err.message })
      res.status(500).json({ message: err.message || 'Could not create category.' })
    }
  })

  app.put('/api/product-categories/:id', requireAuth, upload.single('image'), async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can update categories.' })
    }
    try {
      const uploadedImg = req.file ? await uploadFile(req.file, 'products/categories') : null
      const payload = { ...req.body }
      if (uploadedImg?.url) payload.image = uploadedImg.url
      else if (req.body.imageUrl !== undefined) payload.image = String(req.body.imageUrl || '').trim()
      const category = await repository.updateProductCategory(req.params.id, payload)
      if (!category) return res.status(404).json({ message: 'Category not found.' })
      res.json({ category })
    } catch (err) {
      if (err.code === 'DUPLICATE_SLUG') return res.status(409).json({ message: err.message })
      res.status(500).json({ message: err.message || 'Could not update category.' })
    }
  })

  app.delete('/api/product-categories/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can delete categories.' })
    }
    const ok = await repository.deleteProductCategory(req.params.id)
    if (!ok) return res.status(404).json({ message: 'Category not found.' })
    res.json({ ok: true, deletedId: req.params.id })
  })

  const extractStreamFileId = (rawUrl = '') => {
    const m = String(rawUrl || '').match(/\/api\/storage\/gdrive\/stream\/([a-zA-Z0-9_-]{10,120})/i)
    return m?.[1] || null
  }

  const resolveProductDemoVideo = async ({ productId, videoFile, body, existing = null }) => {
    const hasVideoUrlField = body.videoUrl !== undefined || body.driveLink !== undefined || body.driveFileId !== undefined
    const rawVideoUrl = String(body.videoUrl ?? body.driveLink ?? '').trim()
    const bodyDriveId = String(body.driveFileId || '').trim()
    const bodyResourceKey = String(body.driveResourceKey || body.resourceKey || '').trim()

    if (videoFile) {
      const ext = path.extname(videoFile.originalname || '').toLowerCase()
      if (!ALLOWED_VIDEO_EXTENSIONS.has(ext) && !String(videoFile.mimetype || '').startsWith('video/')) {
        if (videoFile.path) fs.promises.unlink(videoFile.path).catch(() => {})
        const err = new Error('Unsupported video file format. Upload MP4, WebM, MOV, MKV, or AVI.')
        err.status = 400
        throw err
      }
      const uploaded = await uploadFile(videoFile, PRODUCT_DEMO_VIDEOS_FOLDER, { requireDrive: true })
      const streamUrl = `/api/products/${encodeURIComponent(productId)}/demo-video/stream`
      return {
        videoUrl: streamUrl,
        mediaPublicId: uploaded.fileId,
        thumbnailUrl: uploaded.thumbnailUrl || '',
        videoStorageProvider: 'gdrive',
        driveFileId: uploaded.fileId,
        driveFileName: uploaded.filename,
        driveMimeType: uploaded.mimeType || videoFile.mimetype || 'video/mp4',
        driveFileSize: uploaded.size || videoFile.size || 0,
        driveResourceKey: uploaded.resourceKey || '',
        driveWebViewLink: uploaded.viewUrl || uploaded.url || '',
        videoStatus: 'ready',
        videoError: '',
      }
    }

    if (!hasVideoUrlField) {
      if (!existing) {
        return {
          videoUrl: '',
          mediaPublicId: '',
          thumbnailUrl: '',
          videoStorageProvider: 'none',
          driveFileId: '',
          driveFileName: '',
          driveMimeType: '',
          driveFileSize: 0,
          driveResourceKey: '',
          driveWebViewLink: '',
          videoStatus: 'none',
          videoError: '',
        }
      }
      return {
        videoUrl: existing.videoUrl,
        mediaPublicId: existing.mediaPublicId,
        thumbnailUrl: '',
        videoStorageProvider: existing.videoStorageProvider,
        driveFileId: existing.driveFileId,
        driveFileName: existing.driveFileName,
        driveMimeType: existing.driveMimeType,
        driveFileSize: existing.driveFileSize,
        driveResourceKey: existing.driveResourceKey,
        driveWebViewLink: existing.driveWebViewLink,
        videoStatus: existing.videoStatus,
        videoError: existing.videoError,
      }
    }

    // Explicitly clearing video
    if (!rawVideoUrl && !bodyDriveId) {
      return {
        videoUrl: '',
        mediaPublicId: '',
        thumbnailUrl: '',
        videoStorageProvider: 'none',
        driveFileId: '',
        driveFileName: '',
        driveMimeType: '',
        driveFileSize: 0,
        driveResourceKey: '',
        driveWebViewLink: '',
        videoStatus: 'none',
        videoError: '',
      }
    }

    // Reject local /uploads paths for new/updated product videos
    if (rawVideoUrl.startsWith('/uploads/') || rawVideoUrl.includes('/uploads/products/videos/')) {
      const err = new Error('Local Hostinger video paths (/uploads/products/videos/...) are disabled. Upload the video directly to Google Drive or paste an accessible Google Drive link.')
      err.status = 400
      throw err
    }

    if (rawVideoUrl && isGoogleDriveUrl(rawVideoUrl) && !extractGoogleDriveId(rawVideoUrl)) {
      const err = new Error('Please paste a Google Drive file link (/file/d/... or ?id=...), not a Google Drive folder link.')
      err.status = 400
      throw err
    }

    const linkInfo = isGoogleDriveUrl(rawVideoUrl)
      ? extractGoogleDriveLinkInfo(rawVideoUrl)
      : { fileId: bodyDriveId || extractStreamFileId(rawVideoUrl) || null, resourceKey: bodyResourceKey }

    // Preserving existing product stream URL cleanly when unchanged during edit
    if (!linkInfo.fileId && existing?.driveFileId && rawVideoUrl.includes(`/api/products/${existing.id}/demo-video/stream`)) {
      return {
        videoUrl: `/api/products/${encodeURIComponent(productId)}/demo-video/stream`,
        mediaPublicId: existing.driveFileId,
        thumbnailUrl: '',
        videoStorageProvider: 'gdrive',
        driveFileId: existing.driveFileId,
        driveFileName: existing.driveFileName,
        driveMimeType: existing.driveMimeType,
        driveFileSize: existing.driveFileSize,
        driveResourceKey: existing.driveResourceKey,
        driveWebViewLink: existing.driveWebViewLink,
        videoStatus: 'ready',
        videoError: '',
      }
    }

    if (linkInfo.fileId) {
      const rk = linkInfo.resourceKey || bodyResourceKey
      const meta = await getDriveVideoMetadata(linkInfo.fileId, rk)
      const streamUrl = `/api/products/${encodeURIComponent(productId)}/demo-video/stream`
      return {
        videoUrl: streamUrl,
        mediaPublicId: meta.fileId,
        thumbnailUrl: meta.thumbnailUrl || '',
        videoStorageProvider: 'gdrive',
        driveFileId: meta.fileId,
        driveFileName: meta.fileName,
        driveMimeType: meta.mimeType,
        driveFileSize: meta.size,
        driveResourceKey: meta.resourceKey || rk,
        driveWebViewLink: meta.webViewLink,
        videoStatus: 'ready',
        videoError: '',
      }
    }

    // Non-Drive URLs (e.g. YouTube) disallowed only if Google Drive strict mode? Keep support ONLY for YouTube/explicit https video, never local uploads
    if (/youtube\.com|youtu\.be/i.test(rawVideoUrl)) {
      return {
        videoUrl: rawVideoUrl,
        mediaPublicId: '',
        thumbnailUrl: '',
        videoStorageProvider: 'youtube',
        driveFileId: '',
        driveFileName: '',
        driveMimeType: '',
        driveFileSize: 0,
        driveResourceKey: '',
        driveWebViewLink: '',
        videoStatus: 'ready',
        videoError: '',
      }
    }

    const err = new Error('Product demonstration videos must be uploaded to Google Drive or linked via an accessible Google Drive file URL.')
    err.status = 400
    throw err
  }

  // ── Products & Software Catalogue CMS ──
  const handleProductDemoVideoStream = async (req, res) => {
    const product = await repository.productById(req.params.productId)
    if (!product) {
      return res.status(404).json({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found.' })
    }
    if (product.publishStatus !== 'published' || product.published === false) {
      const authUser = await optionalUserFromReq(req)
      if (authUser?.role !== 'team') {
        return res.status(404).json({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found.' })
      }
    }

    if (product.videoStatus === 'missing_legacy' || (!product.driveFileId && String(product.videoUrl || '').startsWith('/uploads/'))) {
      return res.status(404).json({
        code: 'VIDEO_MISSING_REUPLOAD',
        message: 'Legacy local video file no longer exists on the server. Re-upload this demo video to Google Drive.',
      })
    }

    const linkInfo = isGoogleDriveUrl(product.videoUrl)
      ? extractGoogleDriveLinkInfo(product.videoUrl)
      : { fileId: '', resourceKey: '' }
    const driveFileId =
      product.driveFileId ||
      linkInfo.fileId ||
      extractStreamFileId(product.videoUrl) ||
      (product.videoStorageProvider === 'gdrive' ? product.mediaPublicId : '')

    if (!driveFileId) {
      return res.status(404).json({
        code: 'VIDEO_NOT_FOUND',
        message: 'No Google Drive demo video is attached to this product.',
      })
    }

    const resourceKey = product.driveResourceKey || linkInfo.resourceKey || ''
    const isPublic = product.publishStatus === 'published' && product.published !== false
    return sendDriveStreamResponse(req, res, driveFileId, resourceKey, {
      knownSize: product.driveFileSize || 0,
      knownMimeType: product.driveMimeType || 'video/mp4',
      cachePublic: isPublic,
    })
  }

  app.route('/api/products/:productId/demo-video/stream')
    .get(handleProductDemoVideoStream)
    .head(handleProductDemoVideoStream)

  app.route('/api/public/products/:productId/demo-video')
    .get(handleProductDemoVideoStream)
    .head(handleProductDemoVideoStream)

  app.get('/api/products/:productId/thumbnail', async (req, res) => {
    const product = await repository.productById(req.params.productId)
    if (!product) return res.status(404).end()
    if (product.publishStatus !== 'published' || product.published === false) {
      const authUser = await optionalUserFromReq(req)
      if (authUser?.role !== 'team') return res.status(404).end()
    }
    const driveId = product.driveFileId || extractGoogleDriveId(product.thumbnail || product.videoUrl)
    if (!driveId) return res.status(404).end()
    try {
      const img = await getGoogleDriveThumbnail(driveId, product.driveResourceKey || '')
      res.setHeader('Content-Type', img.contentType || 'image/jpeg')
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
      return res.send(img.buffer)
    } catch {
      return res.status(404).end()
    }
  })

  app.get('/api/admin/products/video-audit', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const report = await auditProductVideos(repository, uploadsDirectory())
    res.json(report)
  })

  app.post('/api/admin/products/migrate-videos', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const report = await migrateLegacyProductVideos(repository, uploadsDirectory())
    res.json(report)
  })

  app.get('/api/products', async (req, res) => {
    const wantsAll = req.query.all === 'true' || (req.query.publishStatus && req.query.publishStatus !== 'published')
    const authUser = wantsAll ? await optionalUserFromReq(req) : null
    const isTeam = authUser?.role === 'team'
    const publishedOnly = !isTeam
    res.json({
      products: await repository.products({
        division: req.query.division,
        category: req.query.category,
        showOnHomepage: req.query.showOnHomepage === 'true',
        marketplaceOnly: !isTeam && req.query.marketplace !== 'false',
        publishStatus: isTeam ? req.query.publishStatus : 'published',
        publishedOnly,
      }),
    })
  })

  app.get('/api/products/public', async (req, res) => {
    res.json({
      products: await repository.products({
        division: req.query.division,
        category: req.query.category,
        showOnHomepage: req.query.showOnHomepage === 'true',
        publishedOnly: true,
      }),
    })
  })

  app.get('/api/products/:id', async (req, res) => {
    const product = await repository.productById(req.params.id)
    if (!product) return res.status(404).json({ message: 'Product not found.' })
    if (product.publishStatus !== 'published' || product.published === false) {
      const authUser = await optionalUserFromReq(req)
      if (authUser?.role !== 'team') {
        return res.status(404).json({ message: 'Product not found.' })
      }
    }
    res.json({ product })
  })

  app.post('/api/products', requireAuth, upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
    { name: 'screenshots', maxCount: 8 },
    { name: 'gallery', maxCount: 8 },
  ]), async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can manage products.' })
    }

    const name = String(req.body.name || req.body.title || '').trim()
    if (!name) {
      return res.status(400).json({ message: 'Product name is required.' })
    }

    try {
      const videoFile = req.files?.video?.[0]
      const thumbnailFile = req.files?.thumbnail?.[0]
      const logoFile = req.files?.logo?.[0]
      const productId = id('prod')

      const videoMeta = await resolveProductDemoVideo({ productId, videoFile, body: req.body })
      const uploadedThumb = thumbnailFile ? await uploadFile(thumbnailFile, 'products/thumbnails') : null
      const uploadedLogo = logoFile ? await uploadFile(logoFile, 'products/logos') : null
      const shotFiles = [...(req.files?.screenshots || []), ...(req.files?.gallery || [])]
      const uploadedShots = shotFiles.length > 0
        ? await Promise.all(shotFiles.map((f) => uploadFile(f, 'products/screenshots')))
        : []

      const finalThumbnail = uploadedThumb?.url || String(req.body.thumbnailUrl || '').trim() || videoMeta.thumbnailUrl || ''
      const existingGalleryUrls = parseJsonSafely(req.body.gallery || req.body.screenshots, [])
      const combinedGallery = [...existingGalleryUrls, ...uploadedShots.map((s) => s.url)]

      const parsedPricing = parseJsonObjectSafely(req.body.pricing, null)
      const parsedSeo = parseJsonObjectSafely(req.body.seo, null)
      const parsedPlans = req.body.plans !== undefined ? parseJsonSafely(req.body.plans, []) : null
      const syncedPlans = Array.isArray(parsedPricing?.packages)
        ? parsedPricing.packages
        : (Array.isArray(parsedPlans) ? parsedPlans : [])

      const product = await repository.createProduct({
        id: productId,
        name,
        slug: req.body.slug ? String(req.body.slug).trim() : undefined,
        subtitle: String(req.body.subtitle || req.body.tagline || '').trim(),
        shortDescription: String(req.body.shortDescription || '').trim(),
        description: String(req.body.description || '').trim(),
        problemSolved: String(req.body.problemSolved || '').trim(),
        division: normalizeDivision(req.body.division || 'software'),
        subGroup: req.body.subGroup ? String(req.body.subGroup).trim() : null,
        category: String(req.body.category || '').trim(),
        categoryId: req.body.categoryId || null,
        status: String(req.body.status || 'Custom Build to Order').trim(),
        publishStatus: req.body.publishStatus,
        published: req.body.published !== undefined ? (req.body.published === 'true' || req.body.published === true) : true,
        tagline: String(req.body.tagline || req.body.subtitle || '').trim(),
        features: parseJsonSafely(req.body.features, []),
        inclusions: parseJsonSafely(req.body.inclusions, []),
        technologies: parseJsonSafely(req.body.technologies || req.body.techStack, []),
        timeline: String(req.body.timeline || '').trim(),
        maintenance: String(req.body.maintenance || '').trim(),
        faqs: parseJsonSafely(req.body.faqs, []),
        seo: parsedSeo || {
          title: String(req.body.seoTitle || name).trim(),
          description: String(req.body.seoDescription || req.body.shortDescription || '').trim(),
        },
        pricing: parsedPricing ? { ...parsedPricing, packages: syncedPlans } : null,
        specs: parseJsonSafely(req.body.specs, []),
        plans: syncedPlans,
        pricingType: String(req.body.pricingType || parsedPricing?.type || 'starting_from').trim(),
        price: String(req.body.price || parsedPricing?.currentPrice || '').trim(),
        docsUrl: normalizeExternalUrl(req.body.docsUrl),
        logo: uploadedLogo?.url || String(req.body.logoUrl || '').trim(),
        gallery: combinedGallery,
        screenshots: combinedGallery,
        relatedWorkIds: parseJsonSafely(req.body.relatedWorkIds, []),
        productUrl: normalizeExternalUrl(req.body.productUrl),
        appStoreUrl: normalizeExternalUrl(req.body.appStoreUrl),
        playStoreUrl: normalizeExternalUrl(req.body.playStoreUrl),
        videoUrl: videoMeta.videoUrl,
        thumbnail: finalThumbnail,
        mediaPublicId: videoMeta.mediaPublicId,
        videoStorageProvider: videoMeta.videoStorageProvider,
        driveFileId: videoMeta.driveFileId,
        driveFileName: videoMeta.driveFileName,
        driveMimeType: videoMeta.driveMimeType,
        driveFileSize: videoMeta.driveFileSize,
        driveResourceKey: videoMeta.driveResourceKey,
        driveWebViewLink: videoMeta.driveWebViewLink,
        videoStatus: videoMeta.videoStatus,
        videoError: videoMeta.videoError,
        featured: req.body.featured === 'true' || req.body.featured === true,
        showOnHomepage: req.body.showOnHomepage === 'true' || req.body.showOnHomepage === true,
        showInMarketplace: req.body.showInMarketplace !== undefined ? (req.body.showInMarketplace === 'true' || req.body.showInMarketplace === true) : true,
        requireRequirements: req.body.requireRequirements === 'true' || req.body.requireRequirements === true,
        displayOrder: req.body.displayOrder !== undefined ? Number(req.body.displayOrder) || 0 : 0,
        availabilityStatus: String(req.body.availabilityStatus || 'Custom-Developed Solution (Built to Order)').trim(),
        enquiryButtonLabel: String(req.body.enquiryButtonLabel || 'Get This Product').trim(),
        createdBy: req.user.id || req.user.sub,
        createdAt: now(),
        updatedAt: now(),
      })

      await repository.logAudit?.({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'create_product',
        targetType: 'product',
        targetId: product.id,
        summary: `Created ${product.division} product "${product.name}"`,
      }).catch(() => {})

      res.status(201).json({ product })
    } catch (err) {
      if (err.code === 'DUPLICATE_SLUG') return res.status(409).json({ message: err.message })
      res.status(err.status || 500).json({ code: err.code, message: err.message || 'Could not create product.' })
    }
  })

  app.put('/api/products/:id', requireAuth, upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
    { name: 'screenshots', maxCount: 8 },
    { name: 'gallery', maxCount: 8 },
  ]), async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can update products.' })
    }

    const existing = await repository.productById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Product not found.' })

    try {
      const videoFile = req.files?.video?.[0]
      const thumbnailFile = req.files?.thumbnail?.[0]
      const logoFile = req.files?.logo?.[0]

      const videoMeta = await resolveProductDemoVideo({
        productId: existing.id,
        videoFile,
        body: req.body,
        existing,
      })

      const uploadedThumb = thumbnailFile ? await uploadFile(thumbnailFile, 'products/thumbnails') : null
      const uploadedLogo = logoFile ? await uploadFile(logoFile, 'products/logos') : null
      const shotFiles = [...(req.files?.screenshots || []), ...(req.files?.gallery || [])]
      const uploadedShots = shotFiles.length > 0
        ? await Promise.all(shotFiles.map((f) => uploadFile(f, 'products/screenshots')))
        : []

      const finalThumbnail = uploadedThumb?.url || (req.body.thumbnailUrl !== undefined ? String(req.body.thumbnailUrl || '').trim() : existing.thumbnail) || videoMeta.thumbnailUrl || ''

      const hasGalleryField = req.body.gallery !== undefined || req.body.screenshots !== undefined
      const baseGallery = hasGalleryField
        ? parseJsonSafely(req.body.gallery ?? req.body.screenshots, [])
        : (existing.gallery || existing.screenshots || [])
      const nextGallery = [...baseGallery, ...uploadedShots.map((s) => s.url)]

      const parsedPricing = req.body.pricing !== undefined ? parseJsonObjectSafely(req.body.pricing, existing.pricing) : undefined
      const parsedSeo = req.body.seo !== undefined
        ? parseJsonObjectSafely(req.body.seo, existing.seo)
        : (req.body.seoTitle !== undefined || req.body.seoDescription !== undefined
            ? {
                title: req.body.seoTitle !== undefined ? String(req.body.seoTitle).trim() : (existing.seo?.title || existing.name),
                description: req.body.seoDescription !== undefined ? String(req.body.seoDescription).trim() : (existing.seo?.description || ''),
              }
            : undefined)
      const parsedPlans = req.body.plans !== undefined ? parseJsonSafely(req.body.plans, []) : undefined
      const syncedPlans = Array.isArray(parsedPricing?.packages)
        ? parsedPricing.packages
        : (parsedPlans !== undefined ? parsedPlans : existing.plans)

      const updated = await repository.updateProduct(req.params.id, {
        name: req.body.name !== undefined ? String(req.body.name).trim() : existing.name,
        slug: req.body.slug !== undefined ? String(req.body.slug).trim() : undefined,
        subtitle: req.body.subtitle !== undefined ? String(req.body.subtitle).trim() : existing.subtitle,
        shortDescription: req.body.shortDescription !== undefined ? String(req.body.shortDescription).trim() : existing.shortDescription,
        description: req.body.description !== undefined ? String(req.body.description).trim() : existing.description,
        problemSolved: req.body.problemSolved !== undefined ? String(req.body.problemSolved).trim() : existing.problemSolved,
        division: req.body.division !== undefined ? normalizeDivision(req.body.division) : existing.division,
        subGroup: req.body.subGroup !== undefined ? String(req.body.subGroup || '').trim() || null : existing.subGroup,
        category: req.body.category !== undefined ? String(req.body.category).trim() : existing.category,
        categoryId: req.body.categoryId !== undefined ? (req.body.categoryId || null) : existing.categoryId,
        status: req.body.status !== undefined ? String(req.body.status).trim() : existing.status,
        publishStatus: req.body.publishStatus,
        published: req.body.published !== undefined ? (req.body.published === 'true' || req.body.published === true) : existing.published,
        tagline: req.body.subtitle !== undefined ? String(req.body.subtitle).trim() : (req.body.tagline !== undefined ? String(req.body.tagline).trim() : existing.tagline),
        features: req.body.features !== undefined ? parseJsonSafely(req.body.features, []) : existing.features,
        inclusions: req.body.inclusions !== undefined ? parseJsonSafely(req.body.inclusions, []) : existing.inclusions,
        technologies: (req.body.technologies !== undefined || req.body.techStack !== undefined)
          ? parseJsonSafely(req.body.technologies ?? req.body.techStack, [])
          : existing.technologies,
        timeline: req.body.timeline !== undefined ? String(req.body.timeline).trim() : existing.timeline,
        maintenance: req.body.maintenance !== undefined ? String(req.body.maintenance).trim() : existing.maintenance,
        faqs: req.body.faqs !== undefined ? parseJsonSafely(req.body.faqs, []) : existing.faqs,
        seo: parsedSeo,
        pricing: parsedPricing,
        specs: req.body.specs !== undefined ? parseJsonSafely(req.body.specs, []) : existing.specs,
        plans: syncedPlans,
        pricingType: req.body.pricingType !== undefined ? String(req.body.pricingType).trim() : undefined,
        price: req.body.price !== undefined ? String(req.body.price).trim() : undefined,
        docsUrl: req.body.docsUrl !== undefined ? normalizeExternalUrl(req.body.docsUrl) : existing.docsUrl,
        logo: uploadedLogo?.url || (req.body.logoUrl !== undefined ? String(req.body.logoUrl || '').trim() : existing.logo),
        gallery: nextGallery,
        screenshots: nextGallery,
        relatedWorkIds: req.body.relatedWorkIds !== undefined ? parseJsonSafely(req.body.relatedWorkIds, []) : existing.relatedWorkIds,
        productUrl: req.body.productUrl !== undefined ? normalizeExternalUrl(req.body.productUrl) : existing.productUrl,
        appStoreUrl: req.body.appStoreUrl !== undefined ? normalizeExternalUrl(req.body.appStoreUrl) : existing.appStoreUrl,
        playStoreUrl: req.body.playStoreUrl !== undefined ? normalizeExternalUrl(req.body.playStoreUrl) : existing.playStoreUrl,
        videoUrl: videoMeta.videoUrl,
        thumbnail: finalThumbnail,
        mediaPublicId: videoMeta.mediaPublicId,
        videoStorageProvider: videoMeta.videoStorageProvider,
        driveFileId: videoMeta.driveFileId,
        driveFileName: videoMeta.driveFileName,
        driveMimeType: videoMeta.driveMimeType,
        driveFileSize: videoMeta.driveFileSize,
        driveResourceKey: videoMeta.driveResourceKey,
        driveWebViewLink: videoMeta.driveWebViewLink,
        videoStatus: videoMeta.videoStatus,
        videoError: videoMeta.videoError,
        featured: req.body.featured !== undefined ? (req.body.featured === 'true' || req.body.featured === true) : existing.featured,
        showOnHomepage: req.body.showOnHomepage !== undefined ? (req.body.showOnHomepage === 'true' || req.body.showOnHomepage === true) : existing.showOnHomepage,
        showInMarketplace: req.body.showInMarketplace !== undefined ? (req.body.showInMarketplace === 'true' || req.body.showInMarketplace === true) : existing.showInMarketplace,
        displayOrder: req.body.displayOrder !== undefined ? Number(req.body.displayOrder) || 0 : existing.displayOrder,
        availabilityStatus: req.body.availabilityStatus !== undefined ? String(req.body.availabilityStatus).trim() : existing.availabilityStatus,
        enquiryButtonLabel: req.body.enquiryButtonLabel !== undefined ? String(req.body.enquiryButtonLabel).trim() : existing.enquiryButtonLabel,
        requireRequirements: req.body.requireRequirements !== undefined ? (req.body.requireRequirements === 'true' || req.body.requireRequirements === true) : existing.requireRequirements,
      })

      await repository.logAudit?.({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'update_product',
        targetType: 'product',
        targetId: updated.id,
        summary: `Updated product "${updated.name}" (${updated.publishStatus})`,
      }).catch(() => {})

      res.json({ product: updated })
    } catch (err) {
      if (err.code === 'DUPLICATE_SLUG') return res.status(409).json({ message: err.message })
      res.status(err.status || 500).json({ code: err.code, message: err.message || 'Could not update product.' })
    }
  })

  app.patch('/api/products/:id/status', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can change product status.' })
    }
    const existing = await repository.productById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Product not found.' })
    const patch = {}
    if (req.body.publishStatus !== undefined) patch.publishStatus = req.body.publishStatus
    if (req.body.published !== undefined) patch.published = Boolean(req.body.published)
    if (req.body.featured !== undefined) patch.featured = Boolean(req.body.featured)
    if (req.body.showOnHomepage !== undefined) patch.showOnHomepage = Boolean(req.body.showOnHomepage)
    if (req.body.showInMarketplace !== undefined) patch.showInMarketplace = Boolean(req.body.showInMarketplace)
    if (req.body.displayOrder !== undefined) patch.displayOrder = Number(req.body.displayOrder) || 0
    const updated = await repository.updateProduct(req.params.id, patch)
    res.json({ product: updated })
  })

  app.delete('/api/products/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') {
      return res.status(403).json({ message: 'Only team members can delete products.' })
    }
    const existing = await repository.productById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Product not found.' })

    const force = req.query.force === 'true' || req.body?.force === true
    const delResult = await repository.deleteProduct(req.params.id, { force })
    if (delResult.requiresForce) {
      return res.status(409).json({
        requiresForce: true,
        enquiryCount: delResult.enquiryCount,
        message: `This product has ${delResult.enquiryCount} historical enquiry record(s). Confirm force deletion to archive historical references safely.`,
      })
    }

    const driveDeleteId = existing.driveFileId || existing.mediaPublicId
    if (driveDeleteId) {
      if (existing.videoStorageProvider === 'gdrive' || existing.driveFileId || isGoogleDriveUrl(existing.videoUrl)) {
        await deleteFromGoogleDrive(driveDeleteId).catch(() => {})
      } else if (isCloudinaryConfigured() && (existing.videoUrl || '').includes('res.cloudinary.com')) {
        await deleteFromCloudinary(driveDeleteId, 'video').catch(() => {})
      }
    }

    res.json({ ok: true, deletedId: req.params.id, enquiryCount: delResult.enquiryCount || 0 })
  })

  // ── Work Portfolio Public Endpoints (Distinct from Products) ──
  app.get('/api/work', async (_req, res) => {
    res.json({ work: await repository.publishedWork() })
  })

  app.get('/api/work/:id', async (req, res) => {
    const item = await repository.portfolioById(req.params.id)
    if (!item || item.published === false) return res.status(404).json({ message: 'Work item not found.' })
    res.json({ item })
  })

  // ── Quotations Workflow ──
  app.get('/api/quotations', requireAuth, async (req, res) => {
    if (req.user.role === 'team') {
      return res.json({ quotations: await repository.getQuotations() })
    }
    const [byId, byEmail] = await Promise.all([
      repository.getQuotations({ clientId: req.user.id }),
      req.user.email ? repository.getQuotations({ clientEmail: req.user.email }) : Promise.resolve([]),
    ])
    const map = new Map()
    ;[...byId, ...byEmail].forEach((q) => map.set(q.id, q))
    res.json({ quotations: Array.from(map.values()) })
  })

  app.post('/api/quotations', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const { enquiryId, projectId, clientId, clientEmail, clientName, division, title, scopeSummary, items, totalAmount, currency, timeline, notes } = req.body
    if (!title || !totalAmount) {
      return res.status(400).json({ message: 'Quotation title and totalAmount are required.' })
    }

    const quote = await repository.createQuotation({
      enquiryId,
      projectId,
      clientId,
      clientEmail,
      clientName,
      division,
      title,
      scopeSummary,
      items: parseJsonSafely(items, []),
      totalAmount: Number(totalAmount),
      currency: currency || 'INR',
      timeline,
      notes,
      status: 'Sent',
      createdBy: req.user.id,
    })

    if (enquiryId) {
      await v2.updateInquiry(enquiryId, { status: 'Quotation Prepared' }).catch(() => {})
    }
    if (projectId) {
      await repository.updateProjectPrice(projectId, Number(totalAmount), 'Awaiting Approval').catch(() => {})
    }
    if (clientId) {
      await repository.notify(clientId, projectId || null, 'New Quotation Prepared', `Quotation ${quote.quoteCode} (${currency || 'INR'} ${totalAmount}) is ready in your Client Portal.`).catch(() => {})
    }

    await repository.logAudit?.({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'create_quotation',
      targetType: 'quotation',
      targetId: quote.id,
      summary: `Issued ${quote.quoteCode} for ${clientName || clientEmail || 'client'}`,
    }).catch(() => {})

    res.status(201).json({ quotation: quote })
  })

  app.patch('/api/quotations/:id/respond', requireAuth, async (req, res) => {
    const existing = await repository.getQuotationById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Quotation not found.' })
    const ownsQuote =
      req.user.role === 'team' ||
      existing.clientId === req.user.id ||
      (req.user.email && existing.clientEmail === req.user.email.toLowerCase().trim())
    if (!ownsQuote) return res.status(403).json({ message: 'Not authorized to respond to this quotation.' })

    const decision = req.body.decision === 'Rejected' ? 'Rejected' : 'Approved'
    const updated = await repository.respondToQuotation(existing.id, decision)

    if (existing.enquiryId) {
      await v2.updateInquiry(existing.enquiryId, { status: decision === 'Approved' ? 'Approved' : 'Under Review' }).catch(() => {})
    }
    if (existing.projectId) {
      await repository.updateProjectPrice(
        existing.projectId,
        existing.totalAmount,
        decision === 'Approved' ? 'Approved' : 'Revision Requested'
      ).catch(() => {})
    }

    res.json({ quotation: updated })
  })

  // ── Invoices Ledger ──
  app.get('/api/invoices', requireAuth, async (req, res) => {
    if (req.user.role === 'team') {
      return res.json({ invoices: await repository.getInvoices() })
    }
    res.json({ invoices: await repository.getInvoices({ clientId: req.user.id }) })
  })

  // ── Academy Enrolments, Assignments & Verified Certificates ──
  app.get('/api/academy/enrolments', requireAuth, async (req, res) => {
    if (req.user.role === 'team' && req.query.all === 'true') {
      return res.json({ enrolments: await repository.getEnrolments() })
    }
    res.json({ enrolments: await repository.getEnrolments({ userId: req.user.id }) })
  })

  app.post('/api/academy/enrol', requireAuth, async (req, res) => {
    const { courseId } = req.body
    if (!courseId) return res.status(400).json({ message: 'courseId required.' })
    const course = await v2.courseById(courseId)
    if (!course) return res.status(404).json({ message: 'Course not found.' })
    const enrolment = await repository.enrolUser(req.user.id, courseId, 'active')
    res.status(201).json({ enrolment })
  })

  app.get('/api/academy/assignments', requireAuth, async (req, res) => {
    res.json({ assignments: await repository.getAssignments(req.query.courseId || null) })
  })

  app.post('/api/academy/assignments', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    if (!req.body.courseId || !req.body.title) {
      return res.status(400).json({ message: 'courseId and title are required.' })
    }
    const assignment = await repository.createAssignment({ ...req.body, createdBy: req.user.id })
    res.status(201).json({ assignment })
  })

  app.post('/api/academy/assignments/:id/submit', requireAuth, async (req, res) => {
    const link = String(req.body.submissionUrl || req.body.notes || '').trim()
    if (!link) return res.status(400).json({ message: 'Submission URL or notes required.' })
    const assignment = await repository.submitAssignment(req.params.id, req.user.id, req.user.name, link)
    res.json({ assignment })
  })

  app.patch('/api/academy/assignments/:id/review', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const assignment = await repository.reviewAssignmentSubmission(req.params.id, req.body.submissionId, req.body.status || 'approved', req.body.feedback || '')
    res.json({ assignment })
  })

  app.get('/api/academy/certificates', requireAuth, async (req, res) => {
    if (req.user.role === 'team' && req.query.all === 'true') {
      return res.json({ certificates: await repository.getCertificates() })
    }
    res.json({ certificates: await repository.getCertificates({ userId: req.user.id }) })
  })

  app.post('/api/academy/certificates', requireAuth, async (req, res) => {
    const targetUserId = req.user.role === 'team' && req.body.userId ? req.body.userId : req.user.id
    const courseId = req.body.courseId
    if (!courseId) return res.status(400).json({ message: 'courseId is required.' })

    const [targetUser, course, progressList] = await Promise.all([
      repository.findUserById(targetUserId),
      v2.courseById(courseId),
      v2.getProgress(targetUserId),
    ])
    if (!targetUser || !course) return res.status(404).json({ message: 'Student or course not found.' })

    const totalLessons = (course.modules || []).reduce((s, m) => s + (m.lessons?.length || 0), 0)
    const prog = progressList.find((p) => p.courseId === courseId)
    const doneLessons = prog?.completedLessons?.length || 0
    if (req.user.role !== 'team' && (totalLessons === 0 || doneLessons < totalLessons)) {
      return res.status(400).json({ message: 'Complete all lessons in this course before claiming a verified certificate.' })
    }

    const certificate = await repository.issueCertificate({
      userId: targetUserId,
      studentName: targetUser.name,
      studentEmail: targetUser.email,
      courseId,
      courseTitle: course.title,
      instructor: course.instructor || course.teacherName || 'Assets Weber Academy',
      verifiedBy: req.user.role === 'team' ? req.user.id : 'system_completion_check',
    })

    res.status(201).json({ certificate })
  })

  app.get('/api/certificates/verify/:code', async (req, res) => {
    const certificate = await repository.verifyCertificateByCode(req.params.code)
    if (!certificate) return res.status(404).json({ valid: false, message: 'Certificate code not found.' })
    res.json({ valid: true, certificate })
  })

  // ── Unified Admin Dashboard Endpoints ──
  app.get('/api/admin/overview', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ overview: await repository.getAdminOverview() })
  })

  app.get('/api/admin/clients', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ clients: await repository.allClients() })
  })

  app.patch('/api/admin/clients/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const client = await repository.updateClientCrm(req.params.id, req.body)
    res.json({ client })
  })

  app.get('/api/admin/students', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ students: await repository.allStudents() })
  })

  app.patch('/api/admin/enrolments/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const enrolment = await repository.updateEnrolmentStatus(req.params.id, req.body.status || 'active')
    res.json({ enrolment })
  })

  app.patch('/api/projects/:id/meta', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const project = await repository.updateProjectMeta(req.params.id, req.body)
    if (!project) return res.status(404).json({ message: 'Project not found.' })
    res.json({ project })
  })

  app.get('/api/admin/team', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ team: await repository.allTeamUsers() })
  })

  app.patch('/api/admin/team/:id', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const member = await repository.updateTeamRole(req.params.id, req.body)
    res.json({ member })
  })

  app.get('/api/admin/audit-logs', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    res.json({ logs: await repository.getAuditLogs(100) })
  })
}
