import crypto from 'node:crypto'
import { MongoClient } from 'mongodb'
import { SOFTWARE_CATEGORIES_SEED, SOFTWARE_PRODUCTS_SEED } from './softwareCatalogueSeed.js'
import { isAdminEmail } from './utils/adminAllowlist.js'
import { decryptSecret, encryptSecret } from './utils/cryptoSecrets.js'
import { normalizePackages, resolveTaxConfig } from '../shared/pricingCalculator.js'

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://yashmalik015_db_user:TIHJvglnODWAHuah@cluster0.dqhp8cg.mongodb.net/assetsweber?retryWrites=true&w=majority&appName=Cluster0'
const MONGODB_DB = process.env.MONGODB_DB || 'assetsweber'

export async function createDatabase() {
  const activeUri = MONGODB_URI
  const isProd = process.env.NODE_ENV === 'production'

  try {
    const testClient = new MongoClient(activeUri, { serverSelectionTimeoutMS: 5000 })
    await testClient.connect()
    await testClient.close()
  } catch (err) {
    console.error(`[MongoDB Error] Primary MongoDB connection failed:`, err.message)
    // In production, we might want to throw to let PM2/Passenger restart,
    // but throwing here is caught by index.js which gracefully starts in 503 mode.
    throw err
  }

  const client = new MongoClient(activeUri)
  await client.connect()
  const db = client.db(MONGODB_DB)

  // V1 Collections
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const projects = db.collection('projects')
  const projectFiles = db.collection('project_files')
  const projectMessages = db.collection('project_messages')
  const notifications = db.collection('notifications')
  const portfolioItems = db.collection('portfolio_items')
  const testimonials = db.collection('testimonials')
  const teamChatMessages = db.collection('team_chat_messages')
  const refreshTokens = db.collection('refresh_tokens') // New collection for JWT refresh tokens

  // V2 Collections
  const learnerProfiles = db.collection('learner_profiles')
  const courses = db.collection('courses')
  const teachers = db.collection('teachers')
  const comments = db.collection('comments')
  const subscriptions = db.collection('subscriptions')
  const mentorshipPackages = db.collection('mentorship_packages')
  const mentorshipBookings = db.collection('mentorship_bookings')
  const inquiries = db.collection('inquiries')
  const siteSettings = db.collection('site_settings')
  const learnerProjects = db.collection('learner_projects')
  const learningProgress = db.collection('learning_progress')
  const lessonLikes = db.collection('lesson_likes')

  // New Pricing & Skills Collections
  const pricing = db.collection('pricing')
  const skills = db.collection('skills')

  // New Media & Activities Collections
  const media = db.collection('media')
  const activities = db.collection('activities')
  const clientChatMessages = db.collection('client_chat_messages')
  const products = db.collection('products')
  const productCategories = db.collection('product_categories')
  const quotations = db.collection('quotations')
  const invoices = db.collection('invoices')
  const enrolments = db.collection('enrolments')
  const assignments = db.collection('assignments')
  const certificates = db.collection('certificates')
  const auditLogs = db.collection('audit_logs')
  const oauthStates = db.collection('oauth_states')
  const productOrders = db.collection('product_orders')
  const webhookEvents = db.collection('webhook_events')
  const carts = db.collection('carts')

  // Automatic migration for outdated team_id_1_role_1 index & data backfill
  try {
    const existingIndexes = await users.indexes()
    const teamIdx = existingIndexes.find((i) => i.name === 'team_id_1_role_1')
    if (teamIdx && (!teamIdx.partialFilterExpression || teamIdx.sparse)) {
      console.log('[MongoDB Migration] Dropping outdated sparse index team_id_1_role_1...')
      await users.dropIndex('team_id_1_role_1')
      console.log('[MongoDB Migration] Outdated index dropped.')
    }
  } catch (_err) {
    // Ignore if collection doesn't exist yet
  }

  try {
    await users.updateMany(
      { teamId: { $exists: true, $ne: null }, $or: [{ team_id: { $exists: false } }, { team_id: null }] },
      [{ $set: { team_id: '$teamId' } }]
    )
  } catch (_err) {
    // Ignore if update fails
  }

  await Promise.all([
    // V1 Indexes
    users.createIndex({ email: 1, role: 1 }, { unique: true, sparse: true }),
    users.createIndex({ team_id: 1, role: 1 }, { unique: true, partialFilterExpression: { team_id: { $type: 'string' } } }),
    sessions.createIndex({ token: 1 }, { unique: true }),
    projects.createIndex({ client_id: 1 }),
    projects.createIndex({ service: 1 }),
    projects.createIndex({ project_state: 1 }),
    projectFiles.createIndex({ project_id: 1 }),
    projectMessages.createIndex({ project_id: 1, created_at: 1 }),
    notifications.createIndex({ user_id: 1, created_at: -1 }),
    portfolioItems.createIndex({ service: 1 }),
    portfolioItems.createIndex({ created_at: -1 }),
    testimonials.createIndex({ approved: 1, created_at: -1 }),
    testimonials.createIndex({ project_id: 1 }),
    teamChatMessages.createIndex({ created_at: 1 }),

    // V2 Indexes
    learnerProfiles.createIndex({ user_id: 1 }, { unique: true }),
    courses.createIndex({ published: 1, created_at: -1 }),
    courses.createIndex({ category: 1 }),
    teachers.createIndex({ user_id: 1 }, { unique: true, sparse: true }),
    comments.createIndex({ lesson_id: 1, created_at: -1 }),
    subscriptions.createIndex({ learner_id: 1, teacher_id: 1 }, { unique: true }),
    mentorshipPackages.createIndex({ teacher_id: 1 }),
    mentorshipBookings.createIndex({ teacher_id: 1, created_at: -1 }),
    inquiries.createIndex({ status: 1, created_at: -1 }),
    learnerProjects.createIndex({ user_id: 1 }),
    learningProgress.createIndex({ user_id: 1, course_id: 1 }, { unique: true }),
    lessonLikes.createIndex({ user_id: 1, lesson_id: 1 }, { unique: true }),

    // Pricing & Skills Index
    pricing.createIndex({ category: 1 }),
    skills.createIndex({ category: 1 }),
    // Client Chat Index
    clientChatMessages.createIndex({ user_id: 1, created_at: 1 }),
    clientChatMessages.createIndex({ user_id: 1, sender_role: 1, read_by_admin: 1 }),
    clientChatMessages.createIndex({ user_id: 1, sender_role: 1, read_by_client: 1 }),
    // Products & Categories Index
    products.createIndex({ division: 1, display_order: 1, created_at: -1 }),
    products.createIndex({ slug: 1 }, { sparse: true }),
    productCategories.createIndex({ division: 1, display_order: 1 }),
    productCategories.createIndex({ slug: 1 }, { unique: true, sparse: true }),
    inquiries.createIndex({ product_id: 1, status: 1, created_at: -1 }),
    // Ecosystem Indexes
    quotations.createIndex({ enquiry_id: 1 }),
    quotations.createIndex({ client_id: 1, created_at: -1 }),
    invoices.createIndex({ project_id: 1 }),
    invoices.createIndex({ client_id: 1, issued_at: -1 }),
    enrolments.createIndex({ user_id: 1, course_id: 1 }, { unique: true }),
    assignments.createIndex({ course_id: 1, created_at: -1 }),
    certificates.createIndex({ certificate_code: 1 }, { unique: true }),
    certificates.createIndex({ user_id: 1, course_id: 1 }),
    auditLogs.createIndex({ created_at: -1 }),
    oauthStates.createIndex({ nonce: 1, purpose: 1 }, { unique: true }),
    oauthStates.createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 }),
    productOrders.createIndex({ id: 1 }, { unique: true }),
    productOrders.createIndex({ order_code: 1 }, { unique: true }),
    productOrders.createIndex({ razorpay_order_id: 1 }, { sparse: true }),
    productOrders.createIndex({ user_id: 1, created_at: -1 }),
    productOrders.createIndex({ customer_email: 1, created_at: -1 }),
    productOrders.createIndex({ payment_status: 1, order_status: 1, created_at: -1 }),
    webhookEvents.createIndex({ event_key: 1 }, { unique: true }),
    webhookEvents.createIndex({ created_at: -1 }),
    carts.createIndex({ session_key: 1 }, { unique: true }),
  ])

  await seedDefaultSettings(siteSettings)
  await seedSoftwareCatalogue(siteSettings, productCategories, products)

  const repo = makeRepository(client, {
    users,
    sessions,
    projects,
    projectFiles,
    projectMessages,
    notifications,
    portfolioItems,
    testimonials,
    teamChatMessages,
    refreshTokens,
    learnerProfiles,
    courses,
    teachers,
    comments,
    subscriptions,
    mentorshipPackages,
    mentorshipBookings,
    inquiries,
    siteSettings,
    learnerProjects,
    learningProgress,
    lessonLikes,
    pricing,
    skills,
    media,
    activities,
    clientChatMessages,
    products,
    productCategories,
    quotations,
    invoices,
    enrolments,
    assignments,
    certificates,
    auditLogs,
    oauthStates,
    productOrders,
    webhookEvents,
    carts,
  })

  return {
    ...repo,
    v2: repo,
    db,
    bucket: null,
  }
}

export function id(prefix) {
  return `${prefix}_${crypto.randomBytes(12).toString('hex')}`
}

export function now() {
  return new Date().toISOString()
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function seedDefaultPortfolio(portfolioItems) {
  const count = await portfolioItems.countDocuments()
  if (count > 0) return

  const createdAt = now()
  const defaults = [
    {
      id: 'portfolio_batch_2',
      _id: 'portfolio_batch_2',
      title: 'BATCH 2.0 – Cinematic Cut',
      service: 'Video Editing',
      description: 'Cinematic production with premium transitions and professional color grading.',
      client: 'Buildbig',
      outcome: 'Viral reach across multiple platforms.',
      media_url: '/assets/BATCH 2.0.mp4',
      media_type: 'video',
      media_name: 'BATCH 2.0.mp4',
      created_by: null,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'portfolio_game_change',
      _id: 'portfolio_game_change',
      title: 'Game Change – Official Music Video',
      service: 'Video Editing',
      description: 'Full music video production with cinematic visuals and professional editing.',
      client: 'Buildbig Productions',
      outcome: 'Official release content delivered.',
      media_url: '/assets/GAME CHANGE OFFICIAL SONG (MUSIC VIDEO).mp4',
      media_type: 'video',
      media_name: 'GAME CHANGE OFFICIAL SONG (MUSIC VIDEO).mp4',
      created_by: null,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'portfolio_mine_trailer',
      _id: 'portfolio_mine_trailer',
      title: 'Mine – Official Trailer',
      service: 'Video Editing',
      description: 'High-impact trailer cut with dramatic pacing, SFX, and visual storytelling.',
      client: 'Buildbig',
      outcome: 'Theatrical trailer quality achieved.',
      media_url: '/assets/MINE OFFICIAl TRAILER .mp4',
      media_type: 'video',
      media_name: 'MINE OFFICIAl TRAILER .mp4',
      created_by: null,
      created_at: createdAt,
      updated_at: createdAt,
    },
  ]

  await portfolioItems.insertMany(defaults)
}

async function seedDefaultSettings(siteSettings) {
  const existing = await siteSettings.findOne({ id: 'default' })
  if (existing) return
  await siteSettings.insertOne({
    id: 'default',
    _id: 'default',
    whatsapp_number: '+919416085060',
    booking_url: 'https://calendly.com/',
    contact_email: 'assetwebermail@gmail.com',
    updated_at: now(),
  })
}

async function seedSoftwareCatalogue(siteSettings, productCategories, products) {
  const marker = await siteSettings.findOne({ id: 'software_catalogue_seed_v1' })
  if (marker) return

  const ts = now()
  for (const cat of SOFTWARE_CATEGORIES_SEED) {
    const exists = await productCategories.findOne({ slug: cat.slug })
    if (!exists) {
      await productCategories.insertOne({
        id: cat.id,
        _id: cat.id,
        name: cat.name,
        slug: cat.slug,
        division: cat.division || 'software',
        description: cat.description || '',
        image: '',
        status: cat.status || 'active',
        display_order: cat.displayOrder || 0,
        created_at: ts,
        updated_at: ts,
      })
    }
  }

  for (const prod of SOFTWARE_PRODUCTS_SEED) {
    const exists = await products.findOne({ slug: prod.slug })
    if (!exists) {
      const pid = id('prod')
      const catDoc = await productCategories.findOne({ name: prod.category })
      const pObj = prod.pricing || {}
      await products.insertOne({
        id: pid,
        _id: pid,
        slug: prod.slug,
        name: prod.name,
        subtitle: prod.subtitle || '',
        short_description: prod.shortDescription || '',
        description: prod.description || '',
        problem_solved: prod.problemSolved || '',
        division: 'software',
        sub_group: null,
        category: prod.category,
        category_id: catDoc?.id || catDoc?._id || null,
        status: 'Custom Build to Order',
        publish_status: 'published',
        published: true,
        tagline: prod.subtitle || prod.shortDescription || '',
        features: prod.features || [],
        inclusions: prod.inclusions || [],
        technologies: prod.technologies || [],
        tech_stack: prod.technologies || [],
        timeline: prod.timeline || '',
        maintenance: prod.maintenance || '',
        faqs: prod.faqs || [],
        seo: prod.seo || { title: prod.name, description: prod.shortDescription || '' },
        pricing: pObj,
        pricing_type: pObj.type || 'starting_from',
        price: pObj.currentPrice ? String(pObj.currentPrice) : '',
        plans: pObj.packages || [],
        specs: [],
        docs_url: '',
        logo: '',
        gallery: [],
        screenshots: [],
        related_work_ids: [],
        product_url: '',
        app_store_url: '',
        play_store_url: '',
        video_url: '',
        thumbnail: '',
        media_public_id: '',
        featured: Boolean(prod.featured),
        show_on_homepage: Boolean(prod.showOnHomepage),
        display_order: prod.displayOrder || 0,
        availability_status: prod.availabilityStatus || 'Custom-Developed Solution (Built to Order)',
        enquiry_button_label: prod.enquiryButtonLabel || 'Get This Product',
        created_by: 'system_seed',
        created_at: ts,
        updated_at: ts,
      })
    }
  }

  await siteSettings.updateOne(
    { id: 'software_catalogue_seed_v1' },
    { $set: { id: 'software_catalogue_seed_v1', _id: 'software_catalogue_seed_v1', seeded_at: ts } },
    { upsert: true }
  )
}

function makeRepository(client, collections) {
  const {
    users,
    sessions,
    projects,
    projectFiles,
    projectMessages,
    notifications,
    portfolioItems,
    testimonials,
    teamChatMessages,
    refreshTokens,
    learnerProfiles,
    courses,
    teachers,
    comments,
    subscriptions,
    mentorshipPackages,
    mentorshipBookings,
    inquiries,
    siteSettings,
    learnerProjects,
    learningProgress,
    lessonLikes,
    pricing,
    skills,
    media,
    activities,
    clientChatMessages,
    products,
    productCategories,
    quotations,
    invoices,
    enrolments,
    assignments,
    certificates,
    auditLogs,
    oauthStates,
    productOrders,
    webhookEvents,
    carts,
  } = collections

  async function hydrateProject(row) {
    if (!row) return null
    const [files, messages, clientUser] = await Promise.all([
      projectFiles.find({ project_id: row.id }).sort({ uploaded_at: 1 }).toArray(),
      projectMessages.find({ project_id: row.id }).sort({ created_at: 1 }).toArray(),
      users.findOne({ id: row.client_id }),
    ])

    return {
      id: row.id,
      clientId: row.client_id,
      clientName: clientUser?.name || '',
      clientEmail: clientUser?.email || '',
      division: row.division || 'general',
      enquiryId: row.enquiry_id || null,
      enquiryCode: row.enquiry_code || null,
      service: row.service,
      title: row.title,
      description: row.description,
      answers: JSON.parse(row.answers_json || '{}'),
      files: files.map(fileRow),
      status: row.status,
      messages: messages.map(messageRow),
      servicePlan: row.service_plan,
      paymentStatus: row.payment_status,
      totalAmount: row.total_amount,
      amountPaid: row.amount_paid,
      projectState: row.project_state,
      razorpayOrderId: row.razorpay_order_id,
      razorpayPaymentId: row.razorpay_payment_id,
      deliveryLink: row.delivery_link || '',
      deliverables: row.deliverables || [],
      assignedTo: row.assigned_to || null,
      deadline: row.deadline || null,
      internalNotes: row.internal_notes || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }

  return {
    client,

    // ── Users & Authentication ──
    findClientByEmail: async (email) => userRow(await users.findOne({ email: email.trim().toLowerCase(), role: 'client' })),
    findUserByEmail: async (email) => {
      const normalized = String(email || '').trim().toLowerCase()
      if (!normalized) return null
      const docs = await users.find({ email: normalized }).toArray()
      if (!docs.length) return null
      const preferred = docs.find((d) => d.role === 'team') || docs[0]
      return userRow(preferred)
    },
    findTeamById: async (teamId) => {
      const doc = await users.findOne({
        role: 'team',
        $or: [{ team_id: teamId }, { teamId: teamId }],
      })
      return userRow(doc)
    },
    findTeamUser: async (teamId) => {
      const doc = await users.findOne({
        role: 'team',
        $or: [
          { team_id: teamId },
          { teamId: teamId },
          { email: 'team@assetsweber.internal' },
        ],
      })
      return userRow(doc)
    },
    findUserById: async (userId) => userRow(await users.findOne({ id: userId })),
    findUserByToken: async (token) => {
      const session = await sessions.findOne({ token })
      if (!session) return null
      return userRow(await users.findOne({ id: session.user_id }))
    },
    insertUser: async (user) => {
      const email = user.email ? user.email.trim().toLowerCase() : null
      const payload = {
        ...user,
        _id: user.id,
        email,
        phone: user.phone ?? null,
        isEmailVerified: user.isEmailVerified ?? false,
        isPhoneVerified: user.isPhoneVerified ?? false,
        team_id: user.teamId ?? user.team_id ?? null,
        team_category: user.teamCategory ?? user.team_category ?? null,
        password_hash: user.passwordHash ?? user.password_hash ?? null,
        google_id: user.googleId ?? user.google_id ?? null,
        created_at: user.createdAt ?? user.created_at ?? now(),
      }
      await users.insertOne(payload)
      return userRow(payload)
    },
    updateUserOTP: async (userId, type, otp, expiry) => {
      const set = {}
      if (type === 'email') {
        set.emailOtp = otp
        set.emailOtpExpiry = expiry
      } else if (type === 'phone') {
        set.phoneOtp = otp
        set.phoneOtpExpiry = expiry
      }
      await users.updateOne({ id: userId }, { $set: set })
      return userRow(await users.findOne({ id: userId }))
    },
    verifyUserOTP: async (userId, type, otp) => {
      const doc = await users.findOne({ id: userId })
      if (!doc) return false
      
      const nowTime = Date.now()
      if (type === 'email') {
        if (doc.emailOtp === otp && doc.emailOtpExpiry > nowTime) {
          await users.updateOne({ id: userId }, { $set: { isEmailVerified: true, emailOtp: null, emailOtpExpiry: null } })
          return true
        }
      } else if (type === 'phone') {
        if (doc.phoneOtp === otp && doc.phoneOtpExpiry > nowTime) {
          await users.updateOne({ id: userId }, { $set: { isPhoneVerified: true, phoneOtp: null, phoneOtpExpiry: null } })
          return true
        }
      }
      return false
    },
    updateUser: async (userId, data = {}) => {
      const existing = await users.findOne({ $or: [{ id: userId }, { _id: userId }] })
      if (!existing) return null
      const set = { updated_at: now() }
      if (data.role !== undefined) set.role = data.role
      if (data.name !== undefined) set.name = data.name
      if (data.avatar !== undefined) set.avatar = data.avatar
      if (data.provider !== undefined) set.provider = data.provider
      if (data.googleId !== undefined || data.google_id !== undefined) {
        set.google_id = data.googleId ?? data.google_id ?? null
      }
      if (data.isEmailVerified !== undefined) set.isEmailVerified = Boolean(data.isEmailVerified)
      if (data.teamId !== undefined || data.team_id !== undefined) {
        const candidateTeamId = data.teamId ?? data.team_id ?? null
        if (candidateTeamId) {
          const collision = await users.findOne({
            role: 'team',
            team_id: candidateTeamId,
            id: { $ne: existing.id || existing._id },
          })
          set.team_id = collision ? null : candidateTeamId
        } else {
          set.team_id = null
        }
      }
      await users.updateOne({ _id: existing._id }, { $set: set })
      return userRow(await users.findOne({ _id: existing._id }))
    },
    updateUserGoogle: async (userId, googleId, avatar) => {
      const set = { google_id: googleId }
      if (avatar) set.avatar = avatar
      await users.updateOne({ id: userId }, { $set: set })
      return userRow(await users.findOne({ id: userId }))
    },
    updateUserRole: async (userId, newRole) => {
      const existing = await users.findOne({ $or: [{ id: userId }, { _id: userId }] })
      if (existing && isAdminEmail(existing.email)) {
        await users.updateOne({ _id: existing._id }, { $set: { role: 'team', active_mode: newRole, updated_at: now() } })
        return userRow(await users.findOne({ _id: existing._id }))
      }
      await users.updateOne({ $or: [{ id: userId }, { _id: userId }] }, { $set: { role: newRole, active_mode: newRole, updated_at: now() } })
      return userRow(await users.findOne({ $or: [{ id: userId }, { _id: userId }] }))
    },
    updateUserAvatar: async (userId, avatarUrl) => {
      await users.updateOne({ id: userId }, { $set: { avatar: avatarUrl } })
      return userRow(await users.findOne({ id: userId }))
    },
    ensureTeamUser: async (defaults) => {
      const teamId = defaults.teamId ?? defaults.team_id
      const email = defaults.email?.trim().toLowerCase()
      const teamQuery = {
        role: 'team',
        $or: [
          ...(teamId ? [{ team_id: teamId }, { teamId: teamId }] : []),
          ...(email ? [{ email }] : []),
        ],
      }
      let existing = await users.findOne(teamQuery)
      if (existing) return userRow(existing)
      try {
        const payload = {
          ...defaults,
          _id: defaults.id,
          email,
          team_id: teamId ?? null,
          team_category: defaults.teamCategory ?? defaults.team_category ?? null,
          password_hash: defaults.passwordHash ?? defaults.password_hash ?? null,
          google_id: defaults.googleId ?? defaults.google_id ?? null,
          created_at: defaults.createdAt ?? defaults.created_at ?? now(),
        }
        await users.insertOne(payload)
        return userRow(payload)
      } catch (err) {
        if (err.code !== 11000) throw err
        existing = await users.findOne(teamQuery)
        if (existing) return userRow(existing)
        throw err
      }
    },
    createSession: async (userId) => {
      const session = {
        id: id('session'),
        _id: id('session'),
        token: crypto.randomBytes(32).toString('hex'),
        user_id: userId,
        created_at: now(),
      }
      await sessions.insertOne(session)
      return session
    },
    // ── Session & Refresh Token Management ──
    deleteSession: async (token) => {
      await sessions.deleteOne({ token })
    },
    // Store a hashed refresh token
    saveRefreshToken: async (userId, tokenHash, expiresAt) => {
      const doc = {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        created_at: now(),
      }
      await refreshTokens.insertOne(doc)
      return doc
    },
    // Find a stored refresh token by its hash
    findRefreshToken: async (tokenHash) => {
      return await refreshTokens.findOne({ token_hash: tokenHash })
    },
    // Delete a specific refresh token
    deleteRefreshToken: async (tokenHash) => {
      await refreshTokens.deleteOne({ token_hash: tokenHash })
    },
    // Delete all refresh tokens for a user (e.g., on logout)
    deleteAllRefreshTokensForUser: async (userId) => {
      await refreshTokens.deleteMany({ user_id: userId })
    },
    notify: async (userId, projectId, title, message) => {
      const note = {
        id: id('note'),
        _id: id('note'),
        user_id: userId,
        project_id: projectId || null,
        title,
        message,
        read: false,
        created_at: now(),
      }
      await notifications.insertOne(note)
    },
    teamUsers: async () => (await users.find({ role: 'team' }).toArray()).map(userRow),
    teamUsersByCategory: async (category) => {
      const all = (await users.find({ role: 'team' }).toArray()).map(userRow)
      if (!category || category === 'All') return all
      return all.filter((u) => !u.teamCategory || u.teamCategory === category)
    },
    notificationsForUser: async (userId) => (await notifications.find({ user_id: userId }).sort({ created_at: -1 }).toArray()).map(notificationRow),
    markNotificationsRead: async (userId) => {
      await notifications.updateMany({ user_id: userId }, { $set: { read: true } })
    },

    // ── V1 Portfolio / Work ──
    // One public source ordered by publication time, newest first.
    portfolio: async () => (await portfolioItems.find().sort({ sort_order: 1, created_at: -1 }).toArray()).map(portfolioRow),
    publishedWork: async () => (await portfolioItems.find({ published: { $ne: false } }).sort({ sort_order: 1, created_at: -1 }).toArray()).map(portfolioRow),
    portfolioByService: async (service) => (await portfolioItems.find({ service }).sort({ created_at: -1 }).toArray()).map(portfolioRow),
    portfolioById: async (portfolioId) => portfolioRow(await portfolioItems.findOne({ $or: [{ id: portfolioId }, { slug: portfolioId }] })),
    createPortfolio: async (item) => {
      const payload = { ...item, _id: item.id }
      await portfolioItems.insertOne(payload)
      return portfolioRow(await portfolioItems.findOne({ id: item.id }))
    },
    updatePortfolio: async (idOrItem, data) => {
      const portfolioId = typeof idOrItem === 'string' ? idOrItem : idOrItem?.id
      if (!portfolioId) return null
      const set = typeof idOrItem === 'string' ? portfolioToDb(data || {}) : portfolioToDb(idOrItem || {})
      delete set._id
      delete set.id
      set.updated_at = now()
      await portfolioItems.updateOne({ id: portfolioId }, { $set: set })
      return portfolioRow(await portfolioItems.findOne({ id: portfolioId }))
    },
    deletePortfolio: async (portfolioId) => {
      await portfolioItems.deleteOne({ id: portfolioId })
    },

    // ── V2 Portfolio Consolidation ──
    addPortfolioFull: async (item) => {
      const payload = portfolioToDb(item)
      payload._id = payload.id
      await portfolioItems.insertOne(payload)
      return portfolioRow(await portfolioItems.findOne({ id: item.id }))
    },
    createPortfolioFull: async (item) => {
      const payload = portfolioToDb(item)
      payload._id = payload.id
      await portfolioItems.insertOne(payload)
      return portfolioRow(await portfolioItems.findOne({ id: item.id }))
    },
    updatePortfolioFull: async (portfolioId, data) => {
      const set = portfolioToDb(data)
      delete set.id
      delete set._id
      set.updated_at = data.updatedAt || now()
      await portfolioItems.updateOne({ id: portfolioId }, { $set: set })
      return portfolioRow(await portfolioItems.findOne({ id: portfolioId }))
    },
    deletePortfolioFull: async (portfolioId) => {
      await portfolioItems.deleteOne({ id: portfolioId })
    },
    createPortfolioExtended: async (item) => {
      const payload = portfolioToDb(item)
      payload._id = payload.id
      await portfolioItems.insertOne(payload)
      return portfolioRow(await portfolioItems.findOne({ id: item.id }))
    },
    updatePortfolioExtended: async (portfolioId, data) => {
      const set = portfolioToDb(data)
      delete set.id
      delete set._id
      set.updated_at = data.updatedAt || now()
      await portfolioItems.updateOne({ id: portfolioId }, { $set: set })
      return portfolioRow(await portfolioItems.findOne({ id: portfolioId }))
    },

    // ── Testimonials ──
    approvedTestimonials: async () => (await testimonials.find({ approved: true }).sort({ created_at: -1 }).toArray()).map(testimonialRow),
    allTestimonials: async () => (await testimonials.find().sort({ created_at: -1 }).toArray()).map(testimonialRow),
    createTestimonial: async (item) => {
      const payload = { ...item, _id: item.id }
      await testimonials.insertOne(payload)
      return testimonialRow(await testimonials.findOne({ id: item.id }))
    },
    findClientProjectByTitle: async (clientId, title) => {
      const project = await projects.findOne({
        client_id: clientId,
        title: { $regex: `^${escapeRegExp(title.trim())}$`, $options: 'i' },
      })
      return hydrateProject(project)
    },
    approveTestimonial: async (testimonialId) => {
      await testimonials.updateOne({ id: testimonialId }, { $set: { approved: true } })
    },
    deleteTestimonial: async (testimonialId) => {
      await testimonials.deleteOne({ id: testimonialId })
    },
    updateTestimonial: async (testimonialId, data) => {
      const set = {}
      if (data.name !== undefined) set.name = data.name
      if (data.biz !== undefined) set.biz = data.biz
      if (data.quote !== undefined) set.quote = data.quote
      if (data.tag !== undefined) set.tag = data.tag
      if (data.result !== undefined) set.result = data.result
      if (data.photo !== undefined) set.photo = data.photo
      if (data.rating !== undefined) set.rating = data.rating
      set.updated_at = now()
      await testimonials.updateOne({ id: testimonialId }, { $set: set })
      return testimonialRow(await testimonials.findOne({ id: testimonialId }))
    },

    // ── Projects ──
    visibleProjects: async (user) => {
      const query = { project_state: 'active' }
      if (user.role === 'team') {
        if (user.teamCategory && user.teamCategory !== 'All') {
          query.service = user.teamCategory
        }
      } else {
        query.client_id = user.id
      }
      const rows = await projects.find(query).sort({ updated_at: -1 }).toArray()
      return Promise.all(rows.map(hydrateProject))
    },
    visibleProject: async (user, projectId) => {
      const row = await projects.findOne({ id: projectId })
      if (!row) return null
      if (user.role !== 'team' && row.client_id !== user.id) return null
      return hydrateProject(row)
    },
    createProject: async (project, files, initialMessage) => {
      const payload = {
        ...project,
        _id: project.id,
        client_id: project.clientId,
        division: project.division || 'general',
        enquiry_id: project.enquiryId || null,
        enquiry_code: project.enquiryCode || null,
        answers_json: project.answersJson,
        service_plan: project.servicePlan,
        payment_status: project.paymentStatus,
        total_amount: project.totalAmount,
        amount_paid: project.amountPaid,
        project_state: project.projectState,
        razorpay_order_id: project.razorpayOrderId,
        razorpay_payment_id: project.razorpayPaymentId,
        delivery_link: project.deliveryLink || '',
        deliverables: project.deliverables || [],
        assigned_to: project.assignedTo || null,
        deadline: project.deadline || null,
        internal_notes: project.internalNotes || '',
        created_at: project.createdAt,
        updated_at: project.updatedAt,
      }
      delete payload.clientId
      delete payload.enquiryId
      delete payload.enquiryCode
      delete payload.assignedTo
      delete payload.internalNotes
      delete payload.deliveryLink
      delete payload.answersJson
      delete payload.servicePlan
      delete payload.paymentStatus
      delete payload.totalAmount
      delete payload.amountPaid
      delete payload.projectState
      delete payload.razorpayOrderId
      delete payload.razorpayPaymentId
      delete payload.createdAt
      delete payload.updatedAt
      await projects.insertOne(payload)
      if (files.length > 0) {
        await projectFiles.insertMany(files.map((file) => ({ ...file, _id: file.id, project_id: file.projectId })))
      }
      await projectMessages.insertOne({ ...initialMessage, _id: initialMessage.id, project_id: initialMessage.projectId })
      return hydrateProject(await projects.findOne({ id: project.id }))
    },
    updateProjectMeta: async (projectId, data) => {
      const set = { updated_at: now() }
      if (data.status !== undefined) set.status = data.status
      if (data.division !== undefined) set.division = data.division
      if (data.assignedTo !== undefined) set.assigned_to = data.assignedTo
      if (data.deadline !== undefined) set.deadline = data.deadline
      if (data.internalNotes !== undefined) set.internal_notes = data.internalNotes
      if (data.deliveryLink !== undefined) set.delivery_link = data.deliveryLink
      if (data.deliverables !== undefined) set.deliverables = Array.isArray(data.deliverables) ? data.deliverables : []
      if (data.status === 'Delivered' || data.status === 'Completed') set.project_state = 'finished'
      await projects.updateOne({ id: projectId }, { $set: set })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    updateProjectDeliveryLink: async (projectId, deliveryLink) => {
      await projects.updateOne({ id: projectId }, { $set: { delivery_link: deliveryLink, updated_at: now() } })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    addMessage: async (projectId, message) => {
      await projectMessages.insertOne({ ...message, _id: message.id, project_id: projectId })
      await projects.updateOne({ id: projectId }, { $set: { updated_at: now() } })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    updateProjectStatus: async (projectId, status) => {
      const isFinished = status === 'Delivered' || status === 'Completed';
      await projects.updateOne(
        { id: projectId },
        {
          $set: {
            status,
            updated_at: now(),
            ...(isFinished ? { project_state: 'finished' } : {})
          }
        }
      )
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    updateProjectPrice: async (projectId, totalAmount, status = 'Quote Ready - Awaiting Payment') => {
      await projects.updateOne(
        { id: projectId },
        { $set: { total_amount: Number(totalAmount), payment_status: 'pending', status, updated_at: now() } }
      )
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    addProjectFiles: async (projectId, files) => {
      if (files.length > 0) {
        await projectFiles.insertMany(files.map((file) => ({ ...file, _id: file.id, project_id: projectId })))
      }
      await projects.updateOne({ id: projectId }, { $set: { updated_at: now() } })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    updateProjectPayment: async (projectId, paymentStatus, amountToAdd, paymentId) => {
      await projects.updateOne(
        { id: projectId },
        { $inc: { amount_paid: amountToAdd }, $set: { payment_status: paymentStatus, razorpay_payment_id: paymentId, updated_at: now() } }
      )
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    setRazorpayOrderId: async (projectId, orderId) => {
      await projects.updateOne({ id: projectId }, { $set: { razorpay_order_id: orderId, updated_at: now() } })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    updateProjectState: async (projectId, state) => {
      if (state === 'stopped' || state === 'finished') {
        await projectFiles.deleteMany({ project_id: projectId })
      }
      await projects.updateOne({ id: projectId }, { $set: { project_state: state, updated_at: now() } })
      return hydrateProject(await projects.findOne({ id: projectId }))
    },
    deleteProject: async (projectId) => {
      await Promise.all([
        projectFiles.deleteMany({ project_id: projectId }),
        projectMessages.deleteMany({ project_id: projectId }),
        projects.deleteOne({ id: projectId }),
      ])
    },

    // ── Team Chat ──
    teamChatMessages: async () => (await teamChatMessages.find().sort({ created_at: 1 }).toArray()).map(teamChatRow),
    addTeamChatMessage: async (msg) => {
      const payload = { ...msg, _id: msg.id }
      await teamChatMessages.insertOne(payload)
      return teamChatRow(await teamChatMessages.findOne({ id: msg.id }))
    },

    // ── Client WhatsApp-Style Chat ──
    clientChatMessages: async (userId) => {
      const query = userId ? { user_id: userId } : {}
      const list = await clientChatMessages.find(query).sort({ created_at: 1 }).toArray()
      return list.map(clientChatRow)
    },
    addClientChatMessage: async (msg) => {
      const senderRole = msg.senderRole || 'client'
      const readByClient = msg.readByClient !== undefined ? Boolean(msg.readByClient) : (senderRole === 'client')
      const readByAdmin = msg.readByAdmin !== undefined ? Boolean(msg.readByAdmin) : (senderRole !== 'client')
      const payload = {
        ...msg,
        _id: msg.id,
        user_id: msg.userId,
        recipient_id: msg.recipientId || (senderRole === 'client' ? 'team' : msg.userId),
        sender_id: msg.senderId,
        sender_name: msg.senderName,
        sender_role: senderRole,
        text: msg.text || '',
        file_url: msg.fileUrl || null,
        file_name: msg.fileName || null,
        file_type: msg.fileType || null,
        audio_url: msg.audioUrl || null,
        is_voice: Boolean(msg.isVoice),
        voice_duration: msg.voiceDuration || null,
        read: senderRole === 'client' ? readByAdmin : readByClient,
        read_by_client: readByClient,
        read_by_admin: readByAdmin,
        created_at: msg.createdAt || now(),
      }
      await clientChatMessages.insertOne(payload)
      return clientChatRow(await clientChatMessages.findOne({ id: msg.id }))
    },
    markClientChatRead: async (userId, viewerRole = 'client') => {
      if (!userId) return 0
      if (viewerRole === 'team') {
        const res = await clientChatMessages.updateMany(
          { user_id: userId, sender_role: 'client', read_by_admin: { $ne: true } },
          { $set: { read_by_admin: true, read_at_admin: now() } }
        )
        return Number(res?.modifiedCount || 0)
      }
      const res = await clientChatMessages.updateMany(
        { user_id: userId, sender_role: { $ne: 'client' }, $or: [{ read_by_client: { $ne: true } }, { read: { $ne: true } }] },
        { $set: { read_by_client: true, read: true, read_at_client: now() } }
      )
      return Number(res?.modifiedCount || 0)
    },
    getClientChatUnreadCount: async (user) => {
      if (!user) return 0
      if (user.role === 'team') {
        return clientChatMessages.countDocuments({ sender_role: 'client', read_by_admin: { $ne: true } })
      }
      return clientChatMessages.countDocuments({
        user_id: user.id,
        sender_role: { $ne: 'client' },
        read_by_client: { $ne: true },
      })
    },
    getClientChatThreads: async ({ search = '', filter = 'all', includeEmpty = false } = {}) => {
      const [allMsgsRaw, allUsersRaw] = await Promise.all([
        clientChatMessages.find().sort({ created_at: 1 }).toArray(),
        users.find().toArray(),
      ])
      const usersById = new Map()
      for (const u of allUsersRaw) {
        const mapped = userRow(u)
        if (mapped?.id) usersById.set(mapped.id, mapped)
      }

      const grouped = new Map()
      for (const rawMsg of allMsgsRaw) {
        const m = clientChatRow(rawMsg)
        if (!m?.userId) continue
        if (!grouped.has(m.userId)) grouped.set(m.userId, [])
        grouped.get(m.userId).push(m)
      }

      if (includeEmpty) {
        for (const u of allUsersRaw) {
          const mapped = userRow(u)
          if (mapped?.id && mapped.role !== 'team' && !grouped.has(mapped.id)) {
            grouped.set(mapped.id, [])
          }
        }
      }

      const threads = []
      let unreadTotal = 0

      for (const [uidKey, msgs] of grouped.entries()) {
        const uInfo = usersById.get(uidKey) || {}
        const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null
        const unreadAdminCount = msgs.filter((m) => m.senderRole === 'client' && !m.readByAdmin).length
        const unreadClientCount = msgs.filter((m) => m.senderRole !== 'client' && !m.readByClient).length
        unreadTotal += unreadAdminCount

        const thread = {
          userId: uidKey,
          name: uInfo.name || msgs.find((m) => m.senderRole === 'client')?.senderName || 'Client User',
          email: uInfo.email || '',
          phone: uInfo.phone || '',
          avatar: uInfo.avatar || null,
          role: uInfo.role || 'client',
          clientStatus: uInfo.clientStatus || 'Active',
          lastMessage: lastMsg
            ? {
                id: lastMsg.id,
                text: lastMsg.text || (lastMsg.fileName ? `Attachment: ${lastMsg.fileName}` : ''),
                senderRole: lastMsg.senderRole,
                senderName: lastMsg.senderName,
                fileUrl: lastMsg.fileUrl,
                fileName: lastMsg.fileName,
                createdAt: lastMsg.createdAt,
              }
            : null,
          lastMessageAt: lastMsg?.createdAt || uInfo.createdAt || null,
          totalMessages: msgs.length,
          unreadAdminCount,
          unreadClientCount,
        }
        threads.push(thread)
      }

      threads.sort((a, b) => {
        if (b.unreadAdminCount !== a.unreadAdminCount && (!a.lastMessageAt || !b.lastMessageAt)) {
          return b.unreadAdminCount - a.unreadAdminCount
        }
        const tA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
        const tB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
        return tB - tA
      })

      const q = String(search || '').trim().toLowerCase()
      const filtered = threads.filter((t) => {
        if (filter === 'unread' && t.unreadAdminCount === 0) return false
        if (filter === 'read' && t.unreadAdminCount > 0) return false
        if (q) {
          const hay = `${t.name} ${t.email} ${t.phone} ${t.lastMessage?.text || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })

      return { threads: filtered, allCount: threads.length, unreadTotal }
    },

    // ── Settings (V2) ──
    getSettings: async () => {
      const doc = await siteSettings.findOne({ id: 'default' })
      return settingsRow(doc)
    },
    updateSettings: async (data) => {
      const payload = {
        whatsapp_number: data.whatsappNumber || data.whatsapp_number,
        booking_url: data.bookingUrl || data.booking_url,
        contact_email: data.contactEmail || data.contact_email,
        updated_at: now(),
      }
      await siteSettings.updateOne({ id: 'default' }, { $set: payload }, { upsert: true })
      return settingsRow(await siteSettings.findOne({ id: 'default' }))
    },
    getDriveIntegration: async () => {
      const doc = await siteSettings.findOne({ id: 'gdrive_integration' })
      if (!doc) return null
      return {
        clientId: doc.client_id || '',
        clientSecret: decryptSecret(doc.client_secret || ''),
        refreshToken: decryptSecret(doc.refresh_token || ''),
        folderId: doc.folder_id || '',
        rootName: doc.root_name || 'Assets Weber',
        connectedEmail: doc.connected_email || '',
        lastVerifiedAt: doc.last_verified_at || null,
        lastError: doc.last_error || '',
        updatedAt: doc.updated_at || null,
      }
    },
    saveDriveIntegration: async (data) => {
      const existing = await siteSettings.findOne({ id: 'gdrive_integration' })
      const plainSecret = data.clientSecret !== undefined
        ? String(data.clientSecret || '').trim()
        : decryptSecret(existing?.client_secret || '')
      const plainRefresh = data.refreshToken !== undefined
        ? String(data.refreshToken || '').trim()
        : decryptSecret(existing?.refresh_token || '')
      const payload = {
        id: 'gdrive_integration',
        client_id: data.clientId !== undefined ? String(data.clientId || '').trim() : (existing?.client_id || ''),
        client_secret: plainSecret ? encryptSecret(plainSecret) : '',
        refresh_token: plainRefresh ? encryptSecret(plainRefresh) : '',
        folder_id: data.folderId !== undefined ? String(data.folderId || '').trim() : (existing?.folder_id || ''),
        root_name: data.rootName !== undefined ? (String(data.rootName || '').trim() || 'Assets Weber') : (existing?.root_name || 'Assets Weber'),
        connected_email: data.connectedEmail !== undefined ? String(data.connectedEmail || '').trim() : (existing?.connected_email || ''),
        last_verified_at: data.lastVerifiedAt !== undefined ? data.lastVerifiedAt : (existing?.last_verified_at || null),
        last_error: data.lastError !== undefined ? String(data.lastError || '').trim() : (existing?.last_error || ''),
        updated_at: now(),
      }
      await siteSettings.updateOne({ id: 'gdrive_integration' }, { $set: payload }, { upsert: true })
      return {
        clientId: payload.client_id,
        clientSecret: plainSecret,
        refreshToken: plainRefresh,
        folderId: payload.folder_id,
        rootName: payload.root_name,
        connectedEmail: payload.connected_email,
        lastVerifiedAt: payload.last_verified_at,
        lastError: payload.last_error,
        updatedAt: payload.updated_at,
      }
    },
    clearDriveIntegration: async () => {
      await siteSettings.deleteOne({ id: 'gdrive_integration' })
      return true
    },
    createOAuthState: async ({ nonce, purpose = 'drive_oauth', adminId = '', redirectUri = '', browserSidHash = '', ttlMs = 10 * 60 * 1000 }) => {
      const nowDate = new Date()
      const expiresAt = new Date(nowDate.getTime() + ttlMs)
      const doc = {
        nonce: String(nonce),
        purpose: String(purpose),
        admin_id: String(adminId || ''),
        redirect_uri: String(redirectUri || ''),
        browser_sid_hash: String(browserSidHash || ''),
        created_at: nowDate,
        expires_at: expiresAt,
      }
      await oauthStates.insertOne(doc)
      return doc
    },
    consumeOAuthState: async (nonce, purpose = 'drive_oauth') => {
      const res = await oauthStates.findOneAndDelete({ nonce: String(nonce), purpose: String(purpose) })
      return res?.value !== undefined ? res.value : res
    },

    // ── Learner Profiles (V2) ──
    getLearnerProfile: async (userId) => profileRow(await learnerProfiles.findOne({ user_id: userId })),
    upsertLearnerProfile: async (userId, data) => {
      const existing = await learnerProfiles.findOne({ user_id: userId })
      const payload = {
        user_id: userId,
        photo: data.photo ?? existing?.photo ?? '',
        bio: data.bio ?? existing?.bio ?? '',
        skills: data.skills ?? existing?.skills ?? [],
        github: data.github ?? existing?.github ?? '',
        linkedin: data.linkedin ?? existing?.linkedin ?? '',
        portfolio_link: data.portfolioLink ?? data.portfolio_link ?? existing?.portfolio_link ?? '',
        resume_url: data.resumeUrl ?? data.resume_url ?? existing?.resume_url ?? '',
        availability: data.availability ?? existing?.availability ?? 'available',
        updated_at: now(),
      }
      if (existing) {
        await learnerProfiles.updateOne({ user_id: userId }, { $set: payload })
      } else {
        await learnerProfiles.insertOne({ id: id('profile'), _id: id('profile'), ...payload, created_at: now() })
      }
      return profileRow(await learnerProfiles.findOne({ user_id: userId }))
    },

    // ── Learner Projects (V2) ──
    learnerProjects: async (userId) =>
      (await learnerProjects.find({ user_id: userId }).sort({ created_at: -1 }).toArray()).map(learnerProjectRow),
    createLearnerProject: async (userId, data) => {
      const item = {
        id: id('lproj'),
        _id: id('lproj'),
        user_id: userId,
        title: data.title?.trim() || '',
        description: data.description?.trim() || '',
        link: data.link?.trim() || '',
        image_url: data.imageUrl || data.image_url || '',
        technologies: data.technologies || [],
        created_at: now(),
      }
      await learnerProjects.insertOne(item)
      return learnerProjectRow(item)
    },
    deleteLearnerProject: async (userId, projectId) => {
      await learnerProjects.deleteOne({ id: projectId, user_id: userId })
    },

    // ── Learning Progress (V2) ──
    getProgress: async (userId) =>
      (await learningProgress.find({ user_id: userId }).toArray()).map(progressRow),
    updateProgress: async (userId, courseId, lessonId) => {
      const existing = await learningProgress.findOne({ user_id: userId, course_id: courseId })
      const completed = existing ? [...new Set([...(existing.completed_lessons || []), lessonId])] : [lessonId]
      const lastLesson = lessonId
      const payload = {
        user_id: userId,
        course_id: courseId,
        completed_lessons: completed,
        last_lesson_id: lastLesson,
        updated_at: now(),
      }
      if (existing) {
        await learningProgress.updateOne({ user_id: userId, course_id: courseId }, { $set: payload })
      } else {
        await learningProgress.insertOne({ id: id('prog'), _id: id('prog'), ...payload, created_at: now() })
      }
      return progressRow(await learningProgress.findOne({ user_id: userId, course_id: courseId }))
    },

    // ── Courses (V2 & Required Names) ──
    getCourses: async (query = {}) => {
      return (await courses.find(query).sort({ sort_order: 1, created_at: -1 }).toArray()).map(courseRow)
    },
    publishedCourses: async () =>
      (await courses.find({ published: true }).sort({ sort_order: 1, created_at: -1 }).toArray()).map(courseRow),
    allCourses: async () =>
      (await courses.find().sort({ sort_order: 1, created_at: -1 }).toArray()).map(courseRow),
    courseById: async (courseId) => courseRow(await courses.findOne({ $or: [{ id: courseId }, { _id: courseId }] })),
    createCourse: async (data, userId) => {
      const item = {
        id: id('course'),
        _id: id('course'),
        title: data.title?.trim() || '',
        category: data.category?.trim() || 'General',
        description: data.description?.trim() || '',
        tags: data.tags || [],
        thumbnail: data.thumbnail || '',
        banner: data.banner || '',
        teacher_id: data.teacherId || data.teacher_id || userId,
        teacher_name: data.teacherName || data.teacher_name || data.instructor || '',
        instructor: data.instructor || data.teacherName || '',
        difficulty: data.difficulty || 'Intermediate',
        duration: data.duration || '',
        price: Number(data.price) || 0,
        isFree: Boolean(data.isFree),
        published: Boolean(data.published),
        views: 0,
        modules: data.modules || [],
        sort_order: data.sortOrder ?? data.sort_order ?? Date.now(),
        created_at: now(),
        updated_at: now(),
      }
      await courses.insertOne(item)
      return courseRow(item)
    },
    updateCourse: async (courseId, data) => {
      const existing = await courses.findOne({ $or: [{ id: courseId }, { _id: courseId }] })
      if (!existing) return null
      const payload = {
        title: data.title ?? existing.title,
        category: data.category ?? existing.category,
        description: data.description ?? existing.description,
        tags: data.tags ?? existing.tags,
        thumbnail: (data.thumbnail !== undefined && data.thumbnail !== '') ? data.thumbnail : existing.thumbnail,
        banner: (data.banner !== undefined && data.banner !== '') ? data.banner : existing.banner,
        teacher_id: data.teacherId ?? data.teacher_id ?? existing.teacher_id,
        teacher_name: data.teacherName ?? data.teacher_name ?? existing.teacher_name,
        instructor: data.instructor ?? existing.instructor,
        difficulty: data.difficulty ?? existing.difficulty,
        duration: data.duration ?? existing.duration,
        price: data.price ?? existing.price,
        isFree: data.isFree !== undefined ? Boolean(data.isFree) : existing.isFree,
        published: data.published !== undefined ? Boolean(data.published) : existing.published,
        modules: data.modules ?? existing.modules,
        sort_order: data.sortOrder ?? data.sort_order ?? existing.sort_order,
        updated_at: now(),
      }
      await courses.updateOne({ $or: [{ id: courseId }, { _id: courseId }] }, { $set: payload })
      return courseRow(await courses.findOne({ $or: [{ id: courseId }, { _id: courseId }] }))
    },
    deleteCourse: async (courseId) => {
      await courses.deleteOne({ $or: [{ id: courseId }, { _id: courseId }] })
    },
    incrementCourseViews: async (courseId) => {
      await courses.updateOne({ $or: [{ id: courseId }, { _id: courseId }] }, { $inc: { views: 1 } })
    },
    searchCourses: async (query) => {
      const q = query.trim().toLowerCase()
      if (!q) return (await courses.find({ published: true }).sort({ created_at: -1 }).toArray()).map(courseRow)
      const all = await courses.find({ published: true }).toArray()
      const scored = all.map((c) => {
        let score = 0
        const title = (c.title || '').toLowerCase()
        const desc = (c.description || '').toLowerCase()
        const cat = (c.category || '').toLowerCase()
        const teacher = (c.teacher_name || '').toLowerCase()
        const tags = (c.tags || []).join(' ').toLowerCase()
        const moduleText = (c.modules || [])
          .flatMap((m) => [m.title, ...(m.lessons || []).map((l) => l.title)])
          .join(' ')
          .toLowerCase()
        if (title === q) score += 100
        else if (title.startsWith(q)) score += 80
        else if (title.includes(q)) score += 60
        if (teacher.includes(q)) score += 40
        if (cat.includes(q)) score += 35
        if (tags.includes(q)) score += 30
        if (desc.includes(q)) score += 20
        if (moduleText.includes(q)) score += 15
        return { c, score }
      })
      return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => courseRow(s.c))
    },

    // ── Teachers (V2) ──
    allTeachers: async () => (await teachers.find().sort({ created_at: -1 }).toArray()).map(teacherRow),
    teacherById: async (teacherId) => teacherRow(await teachers.findOne({ id: teacherId })),
    teacherByUserId: async (userId) => teacherRow(await teachers.findOne({ user_id: userId })),
    upsertTeacher: async (data) => {
      const existing = data.userId ? await teachers.findOne({ user_id: data.userId }) : null
      const payload = {
        user_id: data.userId || data.user_id || existing?.user_id || null,
        name: data.name?.trim() || existing?.name || '',
        photo: data.photo ?? existing?.photo ?? '',
        bio: data.bio ?? existing?.bio ?? '',
        skills: data.skills ?? existing?.skills ?? [],
        experience: data.experience ?? existing?.experience ?? '',
        social_links: data.socialLinks ?? data.social_links ?? existing?.social_links ?? {},
        updated_at: now(),
      }
      if (existing) {
        await teachers.updateOne({ id: existing.id }, { $set: payload })
        return teacherRow(await teachers.findOne({ id: existing.id }))
      }
      const item = { id: id('teacher'), _id: id('teacher'), ...payload, subscribers: 0, created_at: now() }
      await teachers.insertOne(item)
      return teacherRow(item)
    },

    // ── Subscriptions (V2) ──
    isSubscribed: async (learnerId, teacherId) => {
      const sub = await subscriptions.findOne({ learner_id: learnerId, teacher_id: teacherId })
      return Boolean(sub)
    },
    subscribe: async (learnerId, teacherId) => {
      const existing = await subscriptions.findOne({ learner_id: learnerId, teacher_id: teacherId })
      if (existing) return { subscribed: true }
      await subscriptions.insertOne({
        id: id('sub'),
        _id: id('sub'),
        learner_id: learnerId,
        teacher_id: teacherId,
        created_at: now(),
      })
      await teachers.updateOne({ id: teacherId }, { $inc: { subscribers: 1 } })
      return { subscribed: true }
    },
    unsubscribe: async (learnerId, teacherId) => {
      const result = await subscriptions.deleteOne({ learner_id: learnerId, teacher_id: teacherId })
      if (result.deletedCount) await teachers.updateOne({ id: teacherId }, { $inc: { subscribers: -1 } })
      return { subscribed: false }
    },
    subscriberCount: async (teacherId) => {
      const t = await teachers.findOne({ id: teacherId })
      return t?.subscribers || 0
    },

    // ── Comments (V2) ──
    commentsForLesson: async (lessonId) =>
      (await comments.find({ lesson_id: lessonId, parent_id: null }).sort({ created_at: -1 }).toArray()).map((c) =>
        commentRow(c),
      ),
    commentReplies: async (parentId) =>
      (await comments.find({ parent_id: parentId }).sort({ created_at: 1 }).toArray()).map(commentRow),
    createComment: async (data) => {
      const item = {
        id: id('comment'),
        _id: id('comment'),
        lesson_id: data.lessonId,
        course_id: data.courseId,
        user_id: data.userId,
        user_name: data.userName,
        text: data.text?.trim() || '',
        parent_id: data.parentId || null,
        likes: 0,
        liked_by: [],
        created_at: now(),
      }
      await comments.insertOne(item)
      return commentRow(item)
    },
    deleteComment: async (commentId, userId) => {
      const c = await comments.findOne({ id: commentId })
      if (!c || c.user_id !== userId) return false
      await comments.deleteMany({ $or: [{ id: commentId }, { parent_id: commentId }] })
      return true
    },
    likeComment: async (commentId, userId) => {
      const c = await comments.findOne({ id: commentId })
      if (!c) return null
      const liked = (c.liked_by || []).includes(userId)
      if (liked) {
        await comments.updateOne(
          { id: commentId },
          { $pull: { liked_by: userId }, $inc: { likes: -1 } },
        )
      } else {
        await comments.updateOne(
          { id: commentId },
          { $addToSet: { liked_by: userId }, $inc: { likes: 1 } },
        )
      }
      return commentRow(await comments.findOne({ id: commentId }))
    },

    // ── Lesson Likes (V2) ──
    toggleLessonLike: async (userId, lessonId) => {
      const existing = await lessonLikes.findOne({ user_id: userId, lesson_id: lessonId })
      if (existing) {
        await lessonLikes.deleteOne({ user_id: userId, lesson_id: lessonId })
        return { liked: false }
      }
      await lessonLikes.insertOne({ id: id('like'), _id: id('like'), user_id: userId, lesson_id: lessonId, created_at: now() })
      return { liked: true }
    },
    isLessonLiked: async (userId, lessonId) => Boolean(await lessonLikes.findOne({ user_id: userId, lesson_id: lessonId })),

    // ── Mentorship (V2) ──
    mentorshipPackages: async (teacherId) =>
      (await mentorshipPackages.find({ teacher_id: teacherId }).sort({ price: 1 }).toArray()).map(mentorshipPackageRow),
    createMentorshipPackage: async (teacherId, data) => {
      const item = {
        id: id('mpkg'),
        _id: id('mpkg'),
        teacher_id: teacherId,
        title: data.title?.trim() || '',
        duration: data.duration?.trim() || '',
        price: Number(data.price) || 0,
        description: data.description?.trim() || '',
        features: data.features || [],
        created_at: now(),
      }
      await mentorshipPackages.insertOne(item)
      return mentorshipPackageRow(item)
    },
    deleteMentorshipPackage: async (packageId, teacherId) => {
      await mentorshipPackages.deleteOne({ id: packageId, teacher_id: teacherId })
    },
    createMentorshipBooking: async (data) => {
      const item = {
        id: id('book'),
        _id: id('book'),
        package_id: data.packageId,
        teacher_id: data.teacherId,
        learner_id: data.learnerId,
        learner_name: data.learnerName,
        learner_email: data.learnerEmail,
        message: data.message?.trim() || '',
        status: 'pending',
        payment_status: data.paymentStatus || 'pending',
        created_at: now(),
      }
      await mentorshipBookings.insertOne(item)
      return mentorshipBookingRow(item)
    },
    mentorshipBookingsForTeacher: async (teacherId) =>
      (await mentorshipBookings.find({ teacher_id: teacherId }).sort({ created_at: -1 }).toArray()).map(mentorshipBookingRow),

    // ── Inquiries & Unified Project Enquiry Engine ──
    allInquiries: async (filters = {}) => {
      const query = {}
      if (filters.division && filters.division !== 'all') query.division = filters.division
      if (filters.status && filters.status !== 'all') query.status = filters.status
      if (filters.productId && filters.productId !== 'all') query.product_id = filters.productId
      if (filters.source && filters.source !== 'all') query.enquiry_source = filters.source
      return (await inquiries.find(query).sort({ created_at: -1 }).toArray()).map(inquiryRow)
    },
    inquiryById: async (inquiryId) => inquiryRow(await inquiries.findOne({ $or: [{ id: inquiryId }, { enquiry_code: inquiryId }] })),
    inquiriesForClient: async (user) => {
      const ors = [{ user_id: user.id }]
      if (user.email) ors.push({ email: { $regex: `^${escapeRegExp(user.email.trim())}$`, $options: 'i' } })
      return (await inquiries.find({ $or: ors }).sort({ created_at: -1 }).toArray()).map(inquiryRow)
    },
    createInquiry: async (data) => {
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const randPart = crypto.randomBytes(2).toString('hex').toUpperCase()
      const enquiryCode = data.enquiryCode || `AW-ENQ-${datePart}-${randPart}`
      const eid = id('inq')
      const item = {
        id: eid,
        _id: eid,
        enquiry_code: enquiryCode,
        division: String(data.division || 'general').toLowerCase().trim(),
        enquiry_source: data.enquirySource?.trim() || 'general',
        project_type: data.projectType?.trim() || data.service?.trim() || '',
        product_id: data.productId || null,
        product_name: data.productName?.trim() || '',
        product_slug: data.productSlug?.trim() || '',
        product_category: data.productCategory?.trim() || '',
        user_id: data.userId || null,
        name: data.name?.trim() || '',
        email: data.email?.trim() || '',
        phone: data.phone?.trim() || '',
        company: data.company?.trim() || '',
        service: data.service?.trim() || data.productName?.trim() || data.projectType?.trim() || data.division || '',
        title: data.title?.trim() || data.projectConcept?.trim() || (data.productName ? `Product Enquiry: ${data.productName}` : ''),
        description: data.description?.trim() || '',
        features: Array.isArray(data.features) ? data.features : [],
        preferred_tech: data.preferredTech?.trim() || '',
        specs: data.specs?.trim() || '',
        intended_application: data.intendedApplication?.trim() || '',
        components: data.components?.trim() || '',
        budget: data.budget?.trim() || '',
        timeline: data.timeline?.trim() || '',
        reference_links: Array.isArray(data.referenceLinks) ? data.referenceLinks : (data.driveLink ? [data.driveLink] : []),
        attachments: Array.isArray(data.attachments) ? data.attachments : [],
        additional_notes: data.additionalNotes?.trim() || '',
        internal_notes: data.internalNotes?.trim() || '',
        assigned_to: data.assignedTo || null,
        converted_project_id: data.convertedProjectId || null,
        status: data.status || 'New',
        created_at: now(),
        updated_at: now(),
      }
      await inquiries.insertOne(item)
      return inquiryRow(item)
    },
    updateInquiryStatus: async (inquiryId, status) => {
      await inquiries.updateOne({ id: inquiryId }, { $set: { status, updated_at: now() } })
      return inquiryRow(await inquiries.findOne({ id: inquiryId }))
    },
    updateInquiry: async (inquiryId, data) => {
      const set = { updated_at: now() }
      if (data.status !== undefined) set.status = data.status
      if (data.assignedTo !== undefined) set.assigned_to = data.assignedTo
      if (data.convertedProjectId !== undefined) set.converted_project_id = data.convertedProjectId
      if (data.additionalNotes !== undefined) set.additional_notes = data.additionalNotes
      if (data.internalNotes !== undefined) set.internal_notes = data.internalNotes
      await inquiries.updateOne({ $or: [{ id: inquiryId }, { enquiry_code: inquiryId }] }, { $set: set })
      return inquiryRow(await inquiries.findOne({ $or: [{ id: inquiryId }, { enquiry_code: inquiryId }] }))
    },
    deleteInquiry: async (inquiryId) => {
      await inquiries.deleteOne({ id: inquiryId })
    },

    // ── Pricing CRUD ──
    getPricing: async (query = {}) => {
      return (await pricing.find(query).toArray()).map(pricingRow)
    },
    createPricing: async (data) => {
      const item = {
        id: data.id || id('price'),
        _id: data.id || id('price'),
        service: data.service || data.category || '',
        category: data.category || data.service || '',
        name: data.name || '',
        plan: data.plan || '',
        price: data.price || '',
        period: data.period || null,
        badge: data.badge || null,
        desc: data.desc || '',
        deliveryTime: data.deliveryTime || '3-5 days',
        inclusions: data.inclusions || [],
        features: data.features || [],
        highlight: Boolean(data.highlight || data.popular || data.badge === 'Most Popular'),
        popular: Boolean(data.popular || data.highlight),
        cta: data.cta || '',
        best: data.best || null,
        starting: Boolean(data.starting),
        created_at: now(),
        updated_at: now(),
      }
      await pricing.insertOne(item)
      return pricingRow(item)
    },
    updatePricing: async (pricingId, data) => {
      const existing = await pricing.findOne({ $or: [{ id: pricingId }, { _id: pricingId }] })
      if (!existing) return null
      const targetId = existing.id || existing._id
      const payload = {
        service: data.service ?? existing.service,
        category: data.category ?? existing.category,
        name: data.name ?? existing.name,
        plan: data.plan ?? existing.plan,
        price: data.price ?? existing.price,
        period: data.period !== undefined ? data.period : existing.period,
        badge: data.badge !== undefined ? data.badge : existing.badge,
        desc: data.desc ?? existing.desc,
        deliveryTime: data.deliveryTime ?? existing.deliveryTime,
        inclusions: data.inclusions ?? existing.inclusions,
        features: data.features ?? existing.features,
        highlight: data.highlight !== undefined ? Boolean(data.highlight) : existing.highlight,
        popular: data.popular !== undefined ? Boolean(data.popular) : existing.popular,
        cta: data.cta ?? existing.cta,
        best: data.best !== undefined ? data.best : existing.best,
        starting: data.starting !== undefined ? Boolean(data.starting) : existing.starting,
        updated_at: now(),
      }
      await pricing.updateOne({ id: targetId }, { $set: payload })
      return pricingRow(await pricing.findOne({ id: targetId }))
    },
    deletePricing: async (pricingId) => {
      await pricing.deleteOne({ $or: [{ id: pricingId }, { _id: pricingId }] })
      return true
    },

    // ── Skills CRUD ──
    getSkills: async (query = {}) => {
      let list = await skills.find(query).toArray()
      if (list.length === 0 && Object.keys(query).length === 0) {
        // Auto-seed default initial skills
        for (const item of DEFAULT_INITIAL_SKILLS) {
          await skills.insertOne({
            ...item,
            _id: item.id,
            rating: item.rating || 5.0,
            reviews: item.reviews || 0,
            created_at: now(),
            updated_at: now(),
          }).catch(() => {})
        }
        list = await skills.find(query).toArray()
      }
      return list.map(skillRow)
    },
    createSkill: async (data) => {
      const item = {
        id: data.id || id('skill'),
        _id: data.id || id('skill'),
        title: data.title || '',
        category: data.category || '',
        icon: data.icon || '🎬',
        rating: Number(data.rating) || 5.0,
        reviews: Number(data.reviews) || 0,
        desc: data.desc || '',
        startingPrice: Number(data.startingPrice) || 0,
        turnaround: data.turnaround || '',
        features: data.features || [],
        popular: Boolean(data.popular),
        tiers: data.tiers || [],
        created_at: now(),
        updated_at: now(),
      }
      await skills.insertOne(item)
      return skillRow(item)
    },
    updateSkill: async (skillId, data) => {
      const existing = await skills.findOne({ $or: [{ id: skillId }, { _id: skillId }, { title: skillId }] })
      if (!existing) return null
      const targetId = existing.id || existing._id
      const payload = {
        title: data.title ?? existing.title,
        category: data.category ?? existing.category,
        icon: data.icon ?? existing.icon,
        rating: data.rating !== undefined ? Number(data.rating) : existing.rating,
        reviews: data.reviews !== undefined ? Number(data.reviews) : existing.reviews,
        desc: data.desc ?? existing.desc,
        startingPrice: data.startingPrice !== undefined ? Number(data.startingPrice) : existing.startingPrice,
        turnaround: data.turnaround ?? existing.turnaround,
        features: data.features ?? existing.features,
        popular: data.popular !== undefined ? Boolean(data.popular) : existing.popular,
        tiers: data.tiers ?? existing.tiers,
        updated_at: now(),
      }
      await skills.updateOne({ id: targetId }, { $set: payload })
      return skillRow(await skills.findOne({ id: targetId }))
    },
    deleteSkill: async (skillId) => {
      await skills.deleteOne({ $or: [{ id: skillId }, { _id: skillId }, { title: skillId }] })
      return true
    },

    // ── Product Categories CRUD ──
    productCategories: async (query = {}) => {
      const filter = {}
      if (query.division && query.division !== 'all') filter.division = query.division
      if (query.activeOnly) filter.status = { $ne: 'inactive' }
      return (await productCategories.find(filter).sort({ display_order: 1, name: 1 }).toArray()).map(productCategoryRow)
    },
    productCategoryById: async (catId) => productCategoryRow(
      await productCategories.findOne({ $or: [{ id: catId }, { _id: catId }, { slug: catId }] })
    ),
    createProductCategory: async (data) => {
      const cid = data.id || id('pcat')
      const baseSlug = String(data.slug || data.name || cid).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      const clash = await productCategories.findOne({ slug: baseSlug })
      if (clash) {
        const err = new Error(`Category slug "${baseSlug}" already exists.`)
        err.code = 'DUPLICATE_SLUG'
        throw err
      }
      const item = {
        id: cid,
        _id: cid,
        name: String(data.name || '').trim(),
        slug: baseSlug,
        division: String(data.division || 'software').trim().toLowerCase(),
        description: String(data.description || '').trim(),
        image: String(data.image || '').trim(),
        status: data.status === 'inactive' ? 'inactive' : 'active',
        display_order: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 0,
        created_at: data.createdAt || now(),
        updated_at: now(),
      }
      await productCategories.insertOne(item)
      return productCategoryRow(item)
    },
    updateProductCategory: async (catId, data) => {
      const existing = await productCategories.findOne({ $or: [{ id: catId }, { _id: catId }, { slug: catId }] })
      if (!existing) return null
      const targetId = existing.id || existing._id
      let nextSlug = existing.slug
      if (data.slug !== undefined && String(data.slug).trim()) {
        nextSlug = String(data.slug).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
        const clash = await productCategories.findOne({ slug: nextSlug, id: { $ne: targetId } })
        if (clash) {
          const err = new Error(`Category slug "${nextSlug}" is already used by another category.`)
          err.code = 'DUPLICATE_SLUG'
          throw err
        }
      }
      const nextName = data.name !== undefined ? String(data.name).trim() : existing.name
      await productCategories.updateOne({ id: targetId }, {
        $set: {
          name: nextName,
          slug: nextSlug,
          description: data.description !== undefined ? String(data.description).trim() : existing.description,
          image: data.image !== undefined ? String(data.image).trim() : existing.image,
          status: data.status !== undefined ? (data.status === 'inactive' ? 'inactive' : 'active') : existing.status,
          display_order: data.displayOrder !== undefined ? Number(data.displayOrder) || 0 : existing.display_order,
          updated_at: now(),
        },
      })
      if (nextName && nextName !== existing.name) {
        await products.updateMany({ category_id: targetId }, { $set: { category: nextName, updated_at: now() } })
      }
      return productCategoryRow(await productCategories.findOne({ id: targetId }))
    },
    deleteProductCategory: async (catId) => {
      const existing = await productCategories.findOne({ $or: [{ id: catId }, { _id: catId }, { slug: catId }] })
      if (!existing) return false
      const targetId = existing.id || existing._id
      await productCategories.deleteOne({ id: targetId })
      // Unlink category_id cleanly without deleting associated products
      await products.updateMany({ category_id: targetId }, { $set: { category_id: null } })
      return true
    },

    // ── Proprietary Products & Software Catalogue CMS ──
    products: async (query = {}) => {
      const filter = {}
      if (query.division && query.division !== 'all') filter.division = query.division
      if (query.category && query.category !== 'all') filter.category = query.category
      if (query.showOnHomepage) filter.show_on_homepage = true
      if (query.marketplaceOnly) filter.show_in_marketplace = { $ne: false }
      if (query.publishedOnly) {
        filter.$and = [
          { published: { $ne: false } },
          { publish_status: { $nin: ['draft', 'archived'] } },
        ]
      } else if (query.publishStatus && query.publishStatus !== 'all') {
        if (query.publishStatus === 'published') {
          filter.$or = [{ publish_status: 'published' }, { publish_status: { $exists: false }, published: { $ne: false } }]
        } else {
          filter.publish_status = query.publishStatus
        }
      }
      const [docs, enqCountsAgg] = await Promise.all([
        products.find(filter).sort({ display_order: 1, featured: -1, created_at: -1 }).toArray(),
        inquiries.aggregate([
          { $match: { product_id: { $ne: null } } },
          { $group: { _id: '$product_id', count: { $sum: 1 } } },
        ]).toArray().catch(() => []),
      ])
      const countMap = {}
      for (const row of enqCountsAgg) {
        if (row._id) countMap[row._id] = row.count
      }
      return docs.map((d) => productRow(d, countMap[d.id || d._id] || 0))
    },
    productById: async (productId) => {
      const doc = await products.findOne({ $or: [{ id: productId }, { _id: productId }, { slug: productId }] })
      if (!doc) return null
      const cnt = await inquiries.countDocuments({ product_id: doc.id || doc._id })
      return productRow(doc, cnt)
    },
    createProduct: async (data) => {
      const pid = data.id || id('prod')
      const rawSlug = String(data.slug || data.name || pid).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      const clash = await products.findOne({ slug: rawSlug })
      if (clash) {
        const err = new Error(`Product slug "${rawSlug}" already exists.`)
        err.code = 'DUPLICATE_SLUG'
        throw err
      }
      const pStatus = ['draft', 'published', 'archived'].includes(data.publishStatus)
        ? data.publishStatus
        : (data.published === false ? 'draft' : 'published')
      const rawPricing = Array.isArray(data.pricing)
        ? (data.pricing.find((item) => item && typeof item === 'object' && !Array.isArray(item)) || null)
        : data.pricing
      const pricingObj = rawPricing && typeof rawPricing === 'object'
        ? {
            ...rawPricing,
            packages: Array.isArray(rawPricing.packages)
              ? rawPricing.packages
              : (Array.isArray(data.plans) ? data.plans : []),
          }
        : {
            type: data.pricingType || 'custom_quote',
            currency: 'INR',
            currentPrice: data.price ? Number(String(data.price).replace(/[^0-9.]/g, '')) || 0 : 0,
            originalPrice: null,
            plusSuffix: false,
            billingCycle: 'one_time',
            gstNote: 'Exclusive of 18% GST',
            packages: Array.isArray(data.plans) ? data.plans : [],
          }
      const item = {
        id: pid,
        _id: pid,
        slug: rawSlug,
        name: data.name || '',
        subtitle: data.subtitle || data.tagline || '',
        short_description: data.shortDescription || data.description || '',
        description: data.description || '',
        problem_solved: data.problemSolved || '',
        division: data.division || 'software',
        sub_group: data.subGroup || null,
        category: data.category || '',
        category_id: data.categoryId || null,
        status: data.status || 'Custom Build to Order',
        publish_status: pStatus,
        published: pStatus === 'published',
        tagline: data.subtitle || data.tagline || '',
        features: Array.isArray(data.features) ? data.features : [],
        inclusions: Array.isArray(data.inclusions) ? data.inclusions : [],
        technologies: Array.isArray(data.technologies) ? data.technologies : (Array.isArray(data.techStack) ? data.techStack : []),
        tech_stack: Array.isArray(data.technologies) ? data.technologies : (Array.isArray(data.techStack) ? data.techStack : []),
        timeline: data.timeline || '',
        maintenance: data.maintenance || '',
        faqs: Array.isArray(data.faqs) ? data.faqs : [],
        seo: data.seo || { title: data.seoTitle || data.name || '', description: data.seoDescription || data.shortDescription || '' },
        specs: Array.isArray(data.specs) ? data.specs : [],
        plans: pricingObj.packages || (Array.isArray(data.plans) ? data.plans : []),
        pricing: pricingObj,
        pricing_type: pricingObj.type || data.pricingType || 'custom',
        price: pricingObj.currentPrice ? String(pricingObj.currentPrice) : (data.price || ''),
        docs_url: data.docsUrl || '',
        logo: data.logo || '',
        gallery: Array.isArray(data.gallery) ? data.gallery : (Array.isArray(data.screenshots) ? data.screenshots : []),
        screenshots: Array.isArray(data.gallery) ? data.gallery : (Array.isArray(data.screenshots) ? data.screenshots : []),
        related_work_ids: Array.isArray(data.relatedWorkIds) ? data.relatedWorkIds : [],
        product_url: data.productUrl || '',
        app_store_url: data.appStoreUrl || '',
        play_store_url: data.playStoreUrl || '',
        video_url: data.videoUrl || '',
        thumbnail: data.thumbnail || '',
        media_public_id: data.mediaPublicId || '',
        video_storage_provider: data.videoStorageProvider || (data.driveFileId ? 'gdrive' : (data.videoUrl ? 'external' : 'none')),
        drive_file_id: data.driveFileId || '',
        drive_file_name: data.driveFileName || '',
        drive_mime_type: data.driveMimeType || '',
        drive_file_size: Number(data.driveFileSize) || 0,
        drive_resource_key: data.driveResourceKey || '',
        drive_web_view_link: data.driveWebViewLink || '',
        video_status: data.videoStatus || (data.driveFileId || data.videoUrl ? 'ready' : 'none'),
        video_error: data.videoError || '',
        video_legacy_url: data.videoLegacyUrl || '',
        featured: Boolean(data.featured || data.isFeatured),
        show_on_homepage: Boolean(data.showOnHomepage),
        show_in_marketplace: data.showInMarketplace !== undefined ? Boolean(data.showInMarketplace) : true,
        display_order: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 0,
        availability_status: data.availabilityStatus || 'Custom-Developed Solution (Built to Order)',
        enquiry_button_label: data.enquiryButtonLabel || 'Get This Product',
        require_requirements: data.requireRequirements === true,
        created_by: data.createdBy || null,
        created_at: data.createdAt || now(),
        updated_at: data.updatedAt || now(),
      }
      await products.insertOne(item)
      return productRow(item)
    },
    updateProduct: async (productId, data) => {
      const existing = await products.findOne({ $or: [{ id: productId }, { _id: productId }, { slug: productId }] })
      if (!existing) return null
      const targetId = existing.id || existing._id
      let nextSlug = existing.slug
      if (data.slug !== undefined && String(data.slug).trim()) {
        nextSlug = String(data.slug).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
        const clash = await products.findOne({ slug: nextSlug, id: { $ne: targetId } })
        if (clash) {
          const err = new Error(`Product slug "${nextSlug}" is already assigned to another product.`)
          err.code = 'DUPLICATE_SLUG'
          throw err
        }
      }
      const nextPublishStatus = ['draft', 'published', 'archived'].includes(data.publishStatus)
        ? data.publishStatus
        : data.published !== undefined
          ? (data.published ? 'published' : 'draft')
          : (existing.publish_status || (existing.published !== false ? 'published' : 'draft'))
      const sanitizePricingObject = (raw) => {
        const unwrapped = Array.isArray(raw)
          ? raw.find((item) => item && typeof item === 'object' && !Array.isArray(item))
          : raw
        if (!unwrapped || typeof unwrapped !== 'object') return null
        const clean = {}
        for (const [k, v] of Object.entries(unwrapped)) {
          if (!/^\d+$/.test(k)) clean[k] = v
        }
        return clean
      }
      const existingPricing = sanitizePricingObject(existing.pricing) || {
        type: existing.pricing_type || 'custom_quote',
        currency: 'INR',
        currentPrice: Number(String(existing.price || '').replace(/[^0-9.]/g, '')) || 0,
        originalPrice: null,
        plusSuffix: false,
        billingCycle: 'one_time',
        gstNote: 'Exclusive of 18% GST',
        packages: existing.plans || [],
      }
      const incomingPricing = data.pricing !== undefined ? sanitizePricingObject(data.pricing) : null
      const nextPricing = incomingPricing
        ? {
            ...existingPricing,
            ...incomingPricing,
            packages: Array.isArray(incomingPricing.packages)
              ? incomingPricing.packages
              : (Array.isArray(data.plans) ? data.plans : (existingPricing.packages || [])),
          }
        : {
            ...existingPricing,
            ...(data.pricingType !== undefined ? { type: data.pricingType } : {}),
            ...(data.price !== undefined ? { currentPrice: Number(String(data.price).replace(/[^0-9.]/g, '')) || 0 } : {}),
            ...(data.plans !== undefined ? { packages: data.plans } : {}),
          }
      const nextTechnologies = data.technologies !== undefined
        ? data.technologies
        : (data.techStack !== undefined ? data.techStack : (existing.technologies || existing.tech_stack || []))
      const nextGallery = data.gallery !== undefined
        ? data.gallery
        : (data.screenshots !== undefined ? data.screenshots : (existing.gallery || existing.screenshots || []))

      const payload = {
        slug: nextSlug,
        name: data.name !== undefined ? data.name : existing.name,
        subtitle: data.subtitle !== undefined ? data.subtitle : (existing.subtitle ?? existing.tagline ?? ''),
        short_description: data.shortDescription !== undefined ? data.shortDescription : (existing.short_description ?? existing.description ?? ''),
        description: data.description !== undefined ? data.description : existing.description,
        problem_solved: data.problemSolved !== undefined ? data.problemSolved : (existing.problem_solved || ''),
        division: data.division !== undefined ? data.division : existing.division,
        sub_group: data.subGroup !== undefined ? data.subGroup : existing.sub_group,
        category: data.category !== undefined ? data.category : existing.category,
        category_id: data.categoryId !== undefined ? data.categoryId : existing.category_id,
        status: data.status !== undefined ? data.status : existing.status,
        publish_status: nextPublishStatus,
        published: nextPublishStatus === 'published',
        tagline: data.subtitle !== undefined ? data.subtitle : (data.tagline !== undefined ? data.tagline : existing.tagline),
        features: data.features !== undefined ? data.features : (existing.features || []),
        inclusions: data.inclusions !== undefined ? data.inclusions : (existing.inclusions || []),
        technologies: nextTechnologies,
        tech_stack: nextTechnologies,
        timeline: data.timeline !== undefined ? data.timeline : (existing.timeline || ''),
        maintenance: data.maintenance !== undefined ? data.maintenance : (existing.maintenance || ''),
        faqs: data.faqs !== undefined ? data.faqs : (existing.faqs || []),
        seo: data.seo !== undefined ? data.seo : (existing.seo || { title: existing.name, description: existing.short_description || '' }),
        specs: data.specs !== undefined ? data.specs : (existing.specs || []),
        plans: Array.isArray(nextPricing.packages) ? nextPricing.packages : (existing.plans || []),
        pricing: nextPricing,
        pricing_type: nextPricing.type || 'custom_quote',
        price: nextPricing.currentPrice ? String(nextPricing.currentPrice) : (data.price !== undefined ? data.price : existing.price),
        docs_url: data.docsUrl !== undefined ? data.docsUrl : existing.docs_url,
        logo: data.logo !== undefined ? data.logo : existing.logo,
        gallery: nextGallery,
        screenshots: nextGallery,
        related_work_ids: data.relatedWorkIds !== undefined ? data.relatedWorkIds : (existing.related_work_ids || []),
        product_url: data.productUrl !== undefined ? data.productUrl : existing.product_url,
        app_store_url: data.appStoreUrl !== undefined ? data.appStoreUrl : existing.app_store_url,
        play_store_url: data.playStoreUrl !== undefined ? data.playStoreUrl : existing.play_store_url,
        video_url: data.videoUrl !== undefined ? data.videoUrl : existing.video_url,
        thumbnail: data.thumbnail !== undefined ? data.thumbnail : existing.thumbnail,
        media_public_id: data.mediaPublicId !== undefined ? data.mediaPublicId : existing.media_public_id,
        video_storage_provider: data.videoStorageProvider !== undefined ? data.videoStorageProvider : (existing.video_storage_provider || ''),
        drive_file_id: data.driveFileId !== undefined ? data.driveFileId : (existing.drive_file_id || ''),
        drive_file_name: data.driveFileName !== undefined ? data.driveFileName : (existing.drive_file_name || ''),
        drive_mime_type: data.driveMimeType !== undefined ? data.driveMimeType : (existing.drive_mime_type || ''),
        drive_file_size: data.driveFileSize !== undefined ? (Number(data.driveFileSize) || 0) : (Number(existing.drive_file_size) || 0),
        drive_resource_key: data.driveResourceKey !== undefined ? data.driveResourceKey : (existing.drive_resource_key || ''),
        drive_web_view_link: data.driveWebViewLink !== undefined ? data.driveWebViewLink : (existing.drive_web_view_link || ''),
        video_status: data.videoStatus !== undefined ? data.videoStatus : (existing.video_status || 'none'),
        video_error: data.videoError !== undefined ? data.videoError : (existing.video_error || ''),
        video_legacy_url: data.videoLegacyUrl !== undefined ? data.videoLegacyUrl : (existing.video_legacy_url || ''),
        featured: data.featured !== undefined ? Boolean(data.featured) : Boolean(existing.featured),
        show_on_homepage: data.showOnHomepage !== undefined ? Boolean(data.showOnHomepage) : Boolean(existing.show_on_homepage),
        show_in_marketplace: data.showInMarketplace !== undefined ? Boolean(data.showInMarketplace) : (existing.show_in_marketplace !== false),
        display_order: data.displayOrder !== undefined ? Number(data.displayOrder) || 0 : (existing.display_order || 0),
        availability_status: data.availabilityStatus !== undefined ? data.availabilityStatus : (existing.availability_status || 'Custom-Developed Solution (Built to Order)'),
        enquiry_button_label: data.enquiryButtonLabel !== undefined ? data.enquiryButtonLabel : (existing.enquiry_button_label || 'Get This Product'),
        require_requirements: data.requireRequirements !== undefined ? Boolean(data.requireRequirements) : Boolean(existing.require_requirements),
        updated_at: now(),
      }
      await products.updateOne({ id: targetId }, { $set: payload })
      return productRow(await products.findOne({ id: targetId }))
    },
    deleteProduct: async (productId, options = {}) => {
      const existing = await products.findOne({ $or: [{ id: productId }, { _id: productId }, { slug: productId }] })
      if (!existing) return { deleted: false, notFound: true }
      const targetId = existing.id || existing._id
      const enquiryCount = await inquiries.countDocuments({ product_id: targetId })
      if (enquiryCount > 0 && !options.force) {
        return { deleted: false, requiresForce: true, enquiryCount }
      }
      await products.deleteOne({ id: targetId })
      return { deleted: true, enquiryCount }
    },

    // ── Media Library ──
    getMedia: async () => {
      const [directMedia, coursesList, portfolioList, testimonialsList] = await Promise.all([
        media.find({}).sort({ created_at: -1 }).toArray(),
        courses.find({}).toArray(),
        portfolioItems.find({}).toArray(),
        testimonials.find({}).toArray()
      ])

      const items = []
      const seenUrls = new Set()

      // 1. Direct uploads to Media Library
      for (const m of directMedia) {
        if (m.url && !seenUrls.has(m.url)) {
          seenUrls.add(m.url)
          items.push({
            id: m.id || m._id?.toString(),
            name: m.name || 'Media Asset',
            url: m.url,
            type: m.type || (/\.(mp4|webm|mov|mkv)/i.test(m.url) ? 'video' : 'image'),
            size: m.size || 'Direct Upload',
            folder: m.folder || 'General',
            usedBy: m.used_by || 'Media Library',
            createdAt: m.created_at || m.createdAt || null
          })
        }
      }

      // 2. Course assets (thumbnails, promo videos, lesson videos)
      for (const cr of coursesList) {
        if (cr.thumbnail && !seenUrls.has(cr.thumbnail)) {
          seenUrls.add(cr.thumbnail)
          items.push({
            id: 'course_thumb_' + (cr.id || cr._id),
            name: (cr.title ? cr.title.slice(0, 40) : 'Course') + ' Thumbnail',
            url: cr.thumbnail,
            type: 'image',
            size: 'Course Image',
            folder: 'Courses',
            usedBy: cr.title || 'Course LMS',
            createdAt: cr.created_at || cr.createdAt || null
          })
        }
        const courseVid = cr.video_url || cr.videoUrl
        if (courseVid && !seenUrls.has(courseVid)) {
          seenUrls.add(courseVid)
          items.push({
            id: 'course_vid_' + (cr.id || cr._id),
            name: (cr.title ? cr.title.slice(0, 40) : 'Course') + ' Promo Video',
            url: courseVid,
            type: 'video',
            size: 'Course Video',
            folder: 'Courses',
            usedBy: cr.title || 'Course LMS',
            createdAt: cr.created_at || cr.createdAt || null
          })
        }
        if (Array.isArray(cr.lessons)) {
          for (let i = 0; i < cr.lessons.length; i++) {
            const l = cr.lessons[i]
            const lVid = l?.video_url || l?.videoUrl
            if (lVid && !seenUrls.has(lVid)) {
              seenUrls.add(lVid)
              items.push({
                id: 'lesson_vid_' + (cr.id || cr._id) + '_' + i,
                name: (l.title ? l.title.slice(0, 35) : `Lesson ${i+1}`) + ' Video',
                url: lVid,
                type: 'video',
                size: 'Lesson Video',
                folder: 'Courses',
                usedBy: cr.title || 'Course LMS',
                createdAt: cr.created_at || cr.createdAt || null
              })
            }
          }
        }
      }

      // 3. Portfolio assets (media, thumbnails, gallery)
      for (const p of portfolioList) {
        const pUrl = p.media_url || p.mediaUrl
        if (pUrl && !seenUrls.has(pUrl)) {
          seenUrls.add(pUrl)
          const isVid = p.media_type === 'video' || /\.(mp4|webm|mov|mkv)/i.test(pUrl)
          items.push({
            id: 'port_media_' + (p.id || p._id),
            name: p.media_name || (p.title ? p.title.slice(0, 40) : 'Portfolio') + (isVid ? ' Video' : ' Image'),
            url: pUrl,
            type: isVid ? 'video' : 'image',
            size: p.category || 'Portfolio CMS',
            folder: 'Portfolio',
            usedBy: p.title || 'Portfolio CMS',
            createdAt: p.created_at || p.createdAt || null
          })
        }
        if (p.thumbnail && !seenUrls.has(p.thumbnail)) {
          seenUrls.add(p.thumbnail)
          items.push({
            id: 'port_thumb_' + (p.id || p._id),
            name: (p.title ? p.title.slice(0, 40) : 'Portfolio') + ' Thumbnail',
            url: p.thumbnail,
            type: 'image',
            size: 'Portfolio Thumb',
            folder: 'Portfolio',
            usedBy: p.title || 'Portfolio CMS',
            createdAt: p.created_at || p.createdAt || null
          })
        }
        if (Array.isArray(p.gallery_images)) {
          for (let gIdx = 0; gIdx < p.gallery_images.length; gIdx++) {
            const gUrl = p.gallery_images[gIdx]
            if (gUrl && !seenUrls.has(gUrl)) {
              seenUrls.add(gUrl)
              items.push({
                id: 'port_gallery_' + (p.id || p._id) + '_' + gIdx,
                name: (p.title ? p.title.slice(0, 35) : 'Portfolio') + ` Gallery #${gIdx+1}`,
                url: gUrl,
                type: 'image',
                size: 'Portfolio Gallery',
                folder: 'Portfolio',
                usedBy: p.title || 'Portfolio CMS',
                createdAt: p.created_at || p.createdAt || null
              })
            }
          }
        }
      }

      // 4. Testimonials (avatars/photos)
      for (const t of testimonialsList) {
        const tImg = t.image || t.avatar || t.photo
        if (tImg && !seenUrls.has(tImg)) {
          seenUrls.add(tImg)
          items.push({
            id: 'test_img_' + (t.id || t._id),
            name: (t.name || 'Client') + ' Photo',
            url: tImg,
            type: 'image',
            size: 'Avatar',
            folder: 'Testimonials',
            usedBy: t.name || 'Testimonials',
            createdAt: t.created_at || t.createdAt || null
          })
        }
      }

      return items
    },
    createMedia: async (data) => {
      const item = {
        id: id('med'),
        _id: id('med'),
        name: data.name,
        url: data.url,
        type: data.type || 'image',
        size: data.size || '0 KB',
        folder: data.folder || 'General',
        used_by: data.usedBy || 'General',
        created_at: now()
      }
      await media.insertOne(item)
      return item
    },
    deleteMedia: async (mediaId) => {
      if (typeof mediaId === 'string' && mediaId.startsWith('course_thumb_')) {
        const courseId = mediaId.replace('course_thumb_', '')
        await courses.updateOne({ $or: [{ id: courseId }, { _id: courseId }] }, { $set: { thumbnail: '' } })
        return true
      }
      if (typeof mediaId === 'string' && mediaId.startsWith('port_media_')) {
        const portId = mediaId.replace('port_media_', '')
        await portfolioItems.deleteOne({ $or: [{ id: portId }, { _id: portId }] })
        return true
      }
      await media.deleteOne({ $or: [{ id: mediaId }, { _id: mediaId }] })
      return true
    },

    // ── Activity Log ──
    getActivities: async () => {
      return await activities.find({}).sort({ created_at: -1 }).limit(20).toArray()
    },
    logActivity: async (action, details) => {
      const item = {
        id: id('act'),
        _id: id('act'),
        action,
        details,
        created_at: now()
      }
      await activities.insertOne(item)
      return item
    },

    // ── Global Search ──
    globalSearch: async (queryStr) => {
      if (!queryStr || !queryStr.trim()) return []
      const regex = new RegExp(queryStr.trim(), 'i')
      const [ports, crs, tests, inqs] = await Promise.all([
        portfolioItems.find({ $or: [{ title: regex }, { service: regex }, { client: regex }, { description: regex }] }).limit(5).toArray(),
        courses.find({ $or: [{ title: regex }, { category: regex }, { description: regex }] }).limit(5).toArray(),
        testimonials.find({ $or: [{ name: regex }, { biz: regex }, { quote: regex }] }).limit(5).toArray(),
        inquiries.find({ $or: [{ name: regex }, { company: regex }, { service: regex }, { email: regex }] }).limit(5).toArray()
      ])
      return [
        ...ports.map(p => ({ type: 'Portfolio', id: p.id, title: p.title, subtitle: p.service })),
        ...crs.map(c => ({ type: 'Course', id: c.id, title: c.title, subtitle: c.category })),
        ...tests.map(t => ({ type: 'Testimonial', id: t.id, title: t.name, subtitle: t.biz || t.company })),
        ...inqs.map(i => ({ type: 'Request', id: i.id, title: i.name, subtitle: `${i.service} - ${i.company}` }))
      ]
    },

    // ── Bulk Actions ──
    bulkDelete: async (colName, idsArr) => {
      if (!Array.isArray(idsArr) || idsArr.length === 0) return true
      if (colName === 'portfolio') await portfolioItems.deleteMany({ id: { $in: idsArr } })
      else if (colName === 'courses') await courses.deleteMany({ id: { $in: idsArr } })
      else if (colName === 'testimonials') await testimonials.deleteMany({ id: { $in: idsArr } })
      else if (colName === 'inquiries') await inquiries.deleteMany({ id: { $in: idsArr } })
      else if (colName === 'media') await media.deleteMany({ id: { $in: idsArr } })
      return true
    },
    bulkPublish: async (colName, idsArr, published) => {
      if (!Array.isArray(idsArr) || idsArr.length === 0) return true
      if (colName === 'courses') await courses.updateMany({ id: { $in: idsArr } }, { $set: { published: Boolean(published), updated_at: now() } })
      return true
    },

    // ── Quotations ──
    getQuotations: async (query = {}) => {
      const filter = {}
      if (query.clientId) filter.client_id = query.clientId
      if (query.enquiryId) filter.enquiry_id = query.enquiryId
      if (query.clientEmail) filter.client_email = query.clientEmail.toLowerCase().trim()
      return (await quotations.find(filter).sort({ created_at: -1 }).toArray()).map(quotationRow)
    },
    getQuotationById: async (qId) => quotationRow(await quotations.findOne({ $or: [{ id: qId }, { quote_code: qId }] })),
    createQuotation: async (data) => {
      const qid = id('quote')
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const randPart = crypto.randomBytes(2).toString('hex').toUpperCase()
      const item = {
        id: qid,
        _id: qid,
        quote_code: `AW-QT-${datePart}-${randPart}`,
        enquiry_id: data.enquiryId || null,
        project_id: data.projectId || null,
        client_id: data.clientId || null,
        client_email: (data.clientEmail || '').toLowerCase().trim(),
        client_name: data.clientName || '',
        division: data.division || 'software',
        title: data.title || '',
        scope_summary: data.scopeSummary || '',
        items: Array.isArray(data.items) ? data.items : [],
        total_amount: Number(data.totalAmount) || 0,
        currency: data.currency || 'INR',
        timeline: data.timeline || '',
        notes: data.notes || '',
        status: data.status || 'Sent',
        approved_at: null,
        rejected_at: null,
        created_by: data.createdBy || null,
        created_at: now(),
        updated_at: now(),
      }
      await quotations.insertOne(item)
      return quotationRow(item)
    },
    respondToQuotation: async (qId, status) => {
      const stamp = now()
      const set = { status, updated_at: stamp }
      if (status === 'Approved') set.approved_at = stamp
      if (status === 'Rejected') set.rejected_at = stamp
      await quotations.updateOne({ id: qId }, { $set: set })
      return quotationRow(await quotations.findOne({ id: qId }))
    },

    // ── Invoices & Payments Ledger ──
    getInvoices: async (query = {}) => {
      const filter = {}
      if (query.clientId) filter.client_id = query.clientId
      if (query.projectId) filter.project_id = query.projectId
      return (await invoices.find(filter).sort({ issued_at: -1 }).toArray()).map(invoiceRow)
    },
    createInvoice: async (data) => {
      const iid = id('inv')
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const randPart = crypto.randomBytes(2).toString('hex').toUpperCase()
      const item = {
        id: iid,
        _id: iid,
        invoice_number: `AW-INV-${datePart}-${randPart}`,
        project_id: data.projectId || null,
        client_id: data.clientId || null,
        client_name: data.clientName || '',
        client_email: data.clientEmail || '',
        title: data.title || 'Project Invoice',
        amount: Number(data.amount) || 0,
        currency: data.currency || 'INR',
        method: data.method || 'Razorpay',
        razorpay_order_id: data.razorpayOrderId || '',
        razorpay_payment_id: data.razorpayPaymentId || '',
        verified: Boolean(data.verified),
        status: data.verified ? 'Paid' : (data.status || 'Pending'),
        issued_at: now(),
        paid_at: data.verified ? now() : null,
      }
      await invoices.insertOne(item)
      return invoiceRow(item)
    },

    // ── Academy Enrolments, Assignments & Verified Certificates ──
    getEnrolments: async (query = {}) => {
      const filter = {}
      if (query.userId) filter.user_id = query.userId
      if (query.courseId) filter.course_id = query.courseId
      return (await enrolments.find(filter).sort({ created_at: -1 }).toArray()).map(enrolmentRow)
    },
    enrolUser: async (userId, courseId, status = 'active') => {
      const existing = await enrolments.findOne({ user_id: userId, course_id: courseId })
      if (existing) return enrolmentRow(existing)
      const eid = id('enr')
      const item = {
        id: eid,
        _id: eid,
        user_id: userId,
        course_id: courseId,
        status,
        completed_at: null,
        created_at: now(),
        updated_at: now(),
      }
      await enrolments.insertOne(item)
      return enrolmentRow(item)
    },
    updateEnrolmentStatus: async (enrolmentId, status) => {
      const set = { status, updated_at: now() }
      if (status === 'completed') set.completed_at = now()
      await enrolments.updateOne({ id: enrolmentId }, { $set: set })
      return enrolmentRow(await enrolments.findOne({ id: enrolmentId }))
    },
    getAssignments: async (courseId = null) => {
      const filter = courseId ? { course_id: courseId } : {}
      return (await assignments.find(filter).sort({ created_at: -1 }).toArray()).map(assignmentRow)
    },
    createAssignment: async (data) => {
      const aid = id('asg')
      const item = {
        id: aid,
        _id: aid,
        course_id: data.courseId,
        title: data.title || '',
        instructions: data.instructions || '',
        due_info: data.dueInfo || '',
        submissions: [],
        created_by: data.createdBy || null,
        created_at: now(),
      }
      await assignments.insertOne(item)
      return assignmentRow(item)
    },
    submitAssignment: async (assignmentId, userId, userName, linkOrNotes) => {
      const submission = {
        id: id('sub'),
        userId,
        userName,
        submissionUrl: linkOrNotes,
        status: 'submitted',
        submittedAt: now(),
      }
      await assignments.updateOne({ id: assignmentId }, { $push: { submissions: submission } })
      return assignmentRow(await assignments.findOne({ id: assignmentId }))
    },
    reviewAssignmentSubmission: async (assignmentId, submissionId, status, feedback = '') => {
      const asg = await assignments.findOne({ id: assignmentId })
      if (!asg) return null
      const subs = (asg.submissions || []).map((s) =>
        s.id === submissionId ? { ...s, status, feedback, reviewedAt: now() } : s
      )
      await assignments.updateOne({ id: assignmentId }, { $set: { submissions: subs } })
      return assignmentRow(await assignments.findOne({ id: assignmentId }))
    },
    getCertificates: async (query = {}) => {
      const filter = {}
      if (query.userId) filter.user_id = query.userId
      if (query.courseId) filter.course_id = query.courseId
      return (await certificates.find(filter).sort({ issued_at: -1 }).toArray()).map(certificateRow)
    },
    verifyCertificateByCode: async (code) => {
      const clean = String(code || '').trim().toUpperCase()
      return certificateRow(await certificates.findOne({ certificate_code: clean }))
    },
    issueCertificate: async ({ userId, studentName, studentEmail, courseId, courseTitle, instructor, verifiedBy }) => {
      const existing = await certificates.findOne({ user_id: userId, course_id: courseId })
      if (existing) return certificateRow(existing)
      const cid = id('cert')
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const randPart = crypto.randomBytes(3).toString('hex').toUpperCase()
      const item = {
        id: cid,
        _id: cid,
        certificate_code: `AW-CERT-${datePart}-${randPart}`,
        user_id: userId,
        student_name: studentName || '',
        student_email: studentEmail || '',
        course_id: courseId,
        course_title: courseTitle || '',
        instructor: instructor || 'Assets Weber Academy',
        verified: true,
        verified_by: verifiedBy || null,
        issued_at: now(),
      }
      await certificates.insertOne(item)
      await enrolments.updateOne(
        { user_id: userId, course_id: courseId },
        { $set: { status: 'completed', completed_at: now(), updated_at: now() } },
        { upsert: true }
      ).catch(() => {})
      return certificateRow(item)
    },

    // ── Clients CRM, Students CRM & Team RBAC ──
    allClients: async () => {
      const [clientUsers, allProjects, allQuotes, allInvs, allInqs] = await Promise.all([
        users.find({ role: 'client' }).sort({ created_at: -1 }).toArray(),
        projects.find().toArray(),
        quotations.find().toArray(),
        invoices.find().toArray(),
        inquiries.find().toArray(),
      ])
      return clientUsers.map((u) => {
        const mapped = userRow(u)
        const cProjects = allProjects.filter((p) => p.client_id === u.id)
        const cQuotes = allQuotes.filter((q) => q.client_id === u.id || (u.email && q.client_email === u.email.toLowerCase()))
        const cInvoices = allInvs.filter((inv) => inv.client_id === u.id)
        const cInquiries = allInqs.filter((inq) => inq.user_id === u.id || (u.email && inq.email?.toLowerCase() === u.email.toLowerCase()))
        const totalSpent = cProjects.reduce((s, p) => s + (Number(p.amount_paid) || 0), 0)
        return {
          ...mapped,
          projectCount: cProjects.length,
          quoteCount: cQuotes.length,
          invoiceCount: cInvoices.length,
          inquiryCount: cInquiries.length,
          totalSpent,
        }
      })
    },
    updateClientCrm: async (clientId, data) => {
      const set = { updated_at: now() }
      if (data.clientStatus !== undefined) set.client_status = data.clientStatus
      if (data.assignedTeamId !== undefined) set.assigned_team_id = data.assignedTeamId
      if (data.internalNotes !== undefined) set.internal_notes = data.internalNotes
      await users.updateOne({ id: clientId }, { $set: set })
      return userRow(await users.findOne({ id: clientId }))
    },
    allStudents: async () => {
      const [studentUsers, allProfiles, allProg, allEnrols, allCerts, allCourses] = await Promise.all([
        users.find({ role: 'learner' }).sort({ created_at: -1 }).toArray(),
        learnerProfiles.find().toArray(),
        learningProgress.find().toArray(),
        enrolments.find().toArray(),
        certificates.find().toArray(),
        courses.find().toArray(),
      ])
      return studentUsers.map((u) => {
        const mapped = userRow(u)
        const prof = profileRow(allProfiles.find((p) => p.user_id === u.id))
        const progList = allProg.filter((p) => p.user_id === u.id).map(progressRow)
        const enrolList = allEnrols.filter((e) => e.user_id === u.id).map(enrolmentRow)
        const certList = allCerts.filter((c) => c.user_id === u.id).map(certificateRow)
        const completedCount = certList.length || progList.filter((pr) => {
          const crs = allCourses.find((c) => c.id === pr.courseId)
          if (!crs) return false
          const total = (crs.modules || []).reduce((s, m) => s + (m.lessons?.length || 0), 0)
          return total > 0 && pr.completedLessons.length >= total
        }).length
        return {
          ...mapped,
          profile: prof,
          progress: progList,
          enrolments: enrolList,
          certificates: certList,
          completedCoursesCount: completedCount,
        }
      })
    },
    allTeamUsers: async () => (await users.find({ role: 'team' }).sort({ created_at: -1 }).toArray()).map(userRow),
    updateTeamRole: async (userId, data) => {
      const set = { updated_at: now() }
      if (data.teamCategory !== undefined) set.team_category = data.teamCategory
      if (data.role !== undefined) set.role = data.role
      if (data.internalNotes !== undefined) set.internal_notes = data.internalNotes
      await users.updateOne({ id: userId }, { $set: set })
      return userRow(await users.findOne({ id: userId }))
    },

    // ── Audit Logs & Admin Real-DB Overview ──
    logAudit: async ({ actorId, actorRole, action, targetType, targetId, summary }) => {
      const aid = id('aud')
      const item = {
        id: aid,
        _id: aid,
        actor_id: actorId || null,
        actor_role: actorRole || 'team',
        action,
        target_type: targetType || '',
        target_id: targetId || '',
        summary: summary || '',
        created_at: now(),
      }
      await auditLogs.insertOne(item)
      return auditLogRow(item)
    },
    getAuditLogs: async (limit = 50) => (await auditLogs.find().sort({ created_at: -1 }).limit(limit).toArray()).map(auditLogRow),
    getAdminOverview: async () => {
      const [
        allClientsCount,
        allStudentsCount,
        allProjectsList,
        allInqsList,
        allProductsList,
        allCoursesList,
        allEnrolsList,
        allCertsList,
        allPortfolioList,
        allInvoicesList,
      ] = await Promise.all([
        users.countDocuments({ role: 'client' }),
        users.countDocuments({ role: 'learner' }),
        projects.find().toArray(),
        inquiries.find().toArray(),
        products.find().toArray(),
        courses.find().toArray(),
        enrolments.find().toArray(),
        certificates.find().toArray(),
        portfolioItems.find().toArray(),
        invoices.find().toArray(),
      ])

      const activeProjects = allProjectsList.filter((p) => p.project_state !== 'finished' && p.project_state !== 'stopped' && p.status !== 'Completed' && p.status !== 'Delivered' && p.status !== 'Cancelled')
      const completedProjects = allProjectsList.filter((p) => p.status === 'Completed' || p.status === 'Delivered' || p.project_state === 'finished')
      const revenue = allProjectsList.reduce((s, p) => s + (Number(p.amount_paid) || 0), 0)
      const allPaidProductOrders = await productOrders.find({ payment_status: 'paid' }).toArray()
      const ecommerceRevenue = allPaidProductOrders.reduce((s, o) => s + (Number(o.pricing_summary?.totalInr) || 0), 0)
      const combinedRevenue = revenue + ecommerceRevenue
      const pendingPayments = allProjectsList.reduce((s, p) => {
        const due = Math.max(0, (Number(p.total_amount) || 0) - (Number(p.amount_paid) || 0))
        return s + due
      }, 0)
      const pendingEnquiries = allInqsList.filter((i) => i.status === 'New' || i.status === 'New Enquiry' || i.status === 'Under Review').length
      const publishedProducts = allProductsList.filter((p) => p.published !== false && p.status !== 'Archived').length
      const activeOrders = allProjectsList.filter((p) => (Number(p.total_amount) || 0) > 0 && p.project_state === 'active').length + allPaidProductOrders.length

      const projectStatusCounts = {}
      for (const p of allProjectsList) {
        const st = p.status || 'New Enquiry'
        projectStatusCounts[st] = (projectStatusCounts[st] || 0) + 1
      }

      const monthBuckets = {}
      for (const inv of allInvoicesList) {
        if (!inv.created_at) continue
        const d = new Date(inv.created_at)
        if (Number.isNaN(d.getTime())) continue
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        monthBuckets[key] = (monthBuckets[key] || 0) + (Number(inv.amount) || 0)
      }
      const monthlyRevenue = Object.entries(monthBuckets)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([month, amount]) => ({ month, amount }))

      const projectsByDivision = {
        software: allProjectsList.filter((p) => p.division === 'software' || /web|app|saas|ai/i.test(p.service || '')).length,
        hardware: allProjectsList.filter((p) => p.division === 'hardware' || /hardware|iot|robot/i.test(p.service || '')).length,
        creative: allProjectsList.filter((p) => p.division === 'creative' || /video|vfx|3d|game/i.test(p.service || '')).length,
      }
      const enquiriesByDivision = {
        software: allInqsList.filter((i) => i.division === 'software').length,
        hardware: allInqsList.filter((i) => i.division === 'hardware').length,
        creative: allInqsList.filter((i) => i.division === 'creative').length,
        general: allInqsList.filter((i) => !i.division || i.division === 'general').length,
      }

      const kpis = {
        totalClients: allClientsCount,
        totalStudents: allStudentsCount,
        activeProjects: activeProjects.length,
        completedProjects: completedProjects.length,
        pendingEnquiries,
        totalEnquiries: allInqsList.length,
        activeOrders,
        revenue,
        pendingPayments,
        publishedProducts,
        totalProducts: allProductsList.length,
        workCount: allPortfolioList.length,
        totalCourses: allCoursesList.length,
        publishedCourses: allCoursesList.filter((c) => c.published).length,
        courseEnrolments: allEnrolsList.length,
        completedCourses: allCertsList.length,
      }

      return {
        ...kpis,
        projectsByDivision,
        enquiriesByDivision,
        kpis: { ...kpis, revenue: combinedRevenue, ecommerceRevenue, ecommerceOrdersCount: allPaidProductOrders.length },
        charts: {
          projectsByDivision,
          enquiriesByDivision,
          projectStatusCounts,
          monthlyRevenue,
        },
      }
    },

    // ── E-Commerce Product Orders, Persistent Carts & Idempotent Razorpay Webhooks ──
    getCart: async (sessionKey) => {
      if (!sessionKey) return { sessionKey: '', items: [], updatedAt: null }
      const doc = await carts.findOne({ session_key: String(sessionKey) })
      return doc
        ? { sessionKey: doc.session_key, items: Array.isArray(doc.items) ? doc.items : [], updatedAt: doc.updated_at }
        : { sessionKey: String(sessionKey), items: [], updatedAt: null }
    },
    upsertCart: async (sessionKey, items = []) => {
      if (!sessionKey) return { sessionKey: '', items: [], updatedAt: now() }
      const stamped = now()
      await carts.updateOne(
        { session_key: String(sessionKey) },
        { $set: { session_key: String(sessionKey), items: Array.isArray(items) ? items : [], updated_at: stamped } },
        { upsert: true }
      )
      return { sessionKey: String(sessionKey), items: Array.isArray(items) ? items : [], updatedAt: stamped }
    },
    clearCart: async (sessionKey) => {
      if (!sessionKey) return
      await carts.deleteOne({ session_key: String(sessionKey) })
    },

    createProductOrder: async (data) => {
      const oid = data.id || id('ord')
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      const randPart = crypto.randomBytes(3).toString('hex').toUpperCase()
      const orderCode = data.orderCode || `AW-ORD-${datePart}-${randPart}`
      const accessToken = data.accessToken || crypto.randomBytes(24).toString('hex')
      const stamped = now()
      const customerEmail = String(data.customer?.email || '').trim().toLowerCase()
      const doc = {
        id: oid,
        _id: oid,
        order_code: orderCode,
        access_token: accessToken,
        user_id: data.userId || null,
        cart_session_key: data.cartSessionKey || null,
        customer: {
          name: String(data.customer?.name || '').trim(),
          email: customerEmail,
          phone: String(data.customer?.phone || '').trim(),
          company: String(data.customer?.company || '').trim(),
        },
        customer_email: customerEmail,
        items: Array.isArray(data.items) ? data.items : [],
        pricing_summary: data.pricingSummary || {},
        requirements: String(data.requirements || '').trim(),
        razorpay_order_id: data.razorpayOrderId || '',
        razorpay_payment_id: data.razorpayPaymentId || '',
        razorpay_signature_verified: Boolean(data.razorpaySignatureVerified),
        payment_status: data.paymentStatus || 'pending_payment',
        order_status: data.orderStatus || 'Pending Payment',
        failure_reason: '',
        refunds: [],
        admin_notes: '',
        invoice_id: null,
        confirmation_email_sent: false,
        status_history: [
          {
            status: data.orderStatus || 'Pending Payment',
            paymentStatus: data.paymentStatus || 'pending_payment',
            note: 'Order initialized for Razorpay checkout',
            at: stamped,
          },
        ],
        created_at: stamped,
        updated_at: stamped,
        paid_at: null,
      }
      await productOrders.insertOne(doc)
      return productOrderRow(doc, { includeAccessToken: true })
    },

    getProductOrderById: async (idOrCode, { includeAccessToken = false } = {}) => {
      if (!idOrCode) return null
      const doc = await productOrders.findOne({ $or: [{ id: idOrCode }, { order_code: idOrCode }] })
      return productOrderRow(doc, { includeAccessToken })
    },

    getProductOrderByRazorpayOrderId: async (rzpOrderId, { includeAccessToken = false } = {}) => {
      if (!rzpOrderId) return null
      const doc = await productOrders.findOne({ razorpay_order_id: rzpOrderId })
      return productOrderRow(doc, { includeAccessToken })
    },

    getProductOrders: async (query = {}) => {
      const filter = {}
      if (query.userId && query.customerEmail) {
        filter.$or = [{ user_id: query.userId }, { customer_email: String(query.customerEmail).toLowerCase().trim() }]
      } else if (query.userId) {
        filter.user_id = query.userId
      } else if (query.customerEmail) {
        filter.customer_email = String(query.customerEmail).toLowerCase().trim()
      }
      if (query.paymentStatus && query.paymentStatus !== 'all') {
        filter.payment_status = query.paymentStatus
      }
      if (query.orderStatus && query.orderStatus !== 'all') {
        filter.order_status = query.orderStatus
      }
      if (query.fromDate || query.toDate) {
        filter.created_at = {}
        if (query.fromDate) filter.created_at.$gte = new Date(query.fromDate).toISOString()
        if (query.toDate) {
          const end = new Date(query.toDate)
          end.setHours(23, 59, 59, 999)
          filter.created_at.$lte = end.toISOString()
        }
      }
      if (query.search) {
        const rx = new RegExp(escapeRegExp(String(query.search).trim()), 'i')
        const searchOr = [
          { order_code: rx },
          { id: rx },
          { 'customer.name': rx },
          { customer_email: rx },
          { 'customer.phone': rx },
          { 'customer.company': rx },
          { razorpay_order_id: rx },
          { razorpay_payment_id: rx },
        ]
        if (filter.$or) {
          filter.$and = [{ $or: filter.$or }, { $or: searchOr }]
          delete filter.$or
        } else {
          filter.$or = searchOr
        }
      }
      const docs = await productOrders.find(filter).sort({ created_at: -1 }).toArray()
      return docs.map((d) => productOrderRow(d, { includeAccessToken: false }))
    },

    attachRazorpayRetryOrder: async (orderId, nextRazorpayOrderId) => {
      const existing = await productOrders.findOne({ id: orderId })
      if (!existing) return null
      if (existing.payment_status === 'paid') {
        const err = new Error('Order has already been paid.')
        err.status = 409
        throw err
      }
      const stamped = now()
      await productOrders.updateOne(
        { id: orderId },
        {
          $set: {
            razorpay_order_id: nextRazorpayOrderId,
            payment_status: 'pending_payment',
            order_status: 'Pending Payment',
            failure_reason: '',
            updated_at: stamped,
          },
          $push: {
            status_history: {
              status: 'Pending Payment',
              paymentStatus: 'pending_payment',
              note: `New Razorpay checkout attempt initialized (${nextRazorpayOrderId})`,
              at: stamped,
            },
          },
        }
      )
      return productOrderRow(await productOrders.findOne({ id: orderId }), { includeAccessToken: true })
    },

    markProductOrderPaid: async ({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      signatureVerified = false,
      verifiedVia = 'checkout',
      invoiceId = null,
    }) => {
      const filter = orderId ? { id: orderId } : { razorpay_order_id: razorpayOrderId }
      const existing = await productOrders.findOne(filter)
      if (!existing) return { order: null, newlyPaid: false }
      if (existing.payment_status === 'paid') {
        const setExtra = {}
        if (signatureVerified && !existing.razorpay_signature_verified) setExtra.razorpay_signature_verified = true
        if (invoiceId && !existing.invoice_id) setExtra.invoice_id = invoiceId
        if (Object.keys(setExtra).length > 0) {
          setExtra.updated_at = now()
          await productOrders.updateOne({ id: existing.id }, { $set: setExtra })
        }
        return {
          order: productOrderRow(await productOrders.findOne({ id: existing.id }), { includeAccessToken: true }),
          newlyPaid: false,
        }
      }
      const stamped = now()
      const nextStatus = ['Processing', 'In Progress', 'Completed'].includes(existing.order_status)
        ? existing.order_status
        : 'Paid'
      await productOrders.updateOne(
        { id: existing.id },
        {
          $set: {
            razorpay_order_id: razorpayOrderId || existing.razorpay_order_id,
            razorpay_payment_id: razorpayPaymentId || existing.razorpay_payment_id,
            razorpay_signature_verified: Boolean(signatureVerified || existing.razorpay_signature_verified),
            payment_status: 'paid',
            order_status: nextStatus,
            failure_reason: '',
            paid_at: existing.paid_at || stamped,
            updated_at: stamped,
            ...(invoiceId ? { invoice_id: invoiceId } : {}),
          },
          $push: {
            status_history: {
              status: nextStatus,
              paymentStatus: 'paid',
              note: `Verified payment via ${verifiedVia} (${razorpayPaymentId || 'webhook'})`,
              at: stamped,
            },
          },
        }
      )
      return {
        order: productOrderRow(await productOrders.findOne({ id: existing.id }), { includeAccessToken: true }),
        newlyPaid: true,
      }
    },

    markProductOrderFailed: async ({ orderId, razorpayOrderId, razorpayPaymentId = '', reason = 'Payment failed or cancelled' }) => {
      const filter = orderId ? { id: orderId } : { razorpay_order_id: razorpayOrderId }
      const existing = await productOrders.findOne(filter)
      if (!existing || existing.payment_status === 'paid') {
        return productOrderRow(existing, { includeAccessToken: false })
      }
      const stamped = now()
      await productOrders.updateOne(
        { id: existing.id },
        {
          $set: {
            payment_status: 'payment_failed',
            order_status: 'Payment Failed',
            failure_reason: String(reason || 'Payment failed or cancelled').slice(0, 300),
            ...(razorpayPaymentId ? { razorpay_payment_id: razorpayPaymentId } : {}),
            updated_at: stamped,
          },
          $push: {
            status_history: {
              status: 'Payment Failed',
              paymentStatus: 'payment_failed',
              note: String(reason || 'Payment attempt failed'),
              at: stamped,
            },
          },
        }
      )
      return productOrderRow(await productOrders.findOne({ id: existing.id }), { includeAccessToken: false })
    },

    claimOrderConfirmationEmail: async (orderId) => {
      const res = await productOrders.findOneAndUpdate(
        { id: orderId, confirmation_email_sent: { $ne: true } },
        { $set: { confirmation_email_sent: true, updated_at: now() } },
        { returnDocument: 'after' }
      )
      return Boolean(res)
    },

    updateProductOrderAdmin: async (orderId, data = {}) => {
      const existing = await productOrders.findOne({ id: orderId })
      if (!existing) return null
      const stamped = now()
      const allowedStatuses = ['Pending Payment', 'Payment Failed', 'Paid', 'Processing', 'In Progress', 'Completed', 'Cancelled', 'Refunded']
      const set = { updated_at: stamped }
      let nextStatus = existing.order_status
      if (data.orderStatus && allowedStatuses.includes(data.orderStatus)) {
        set.order_status = data.orderStatus
        nextStatus = data.orderStatus
      }
      if (data.adminNotes !== undefined) {
        set.admin_notes = String(data.adminNotes || '')
      }
      const updateOp = { $set: set }
      if (data.orderStatus && data.orderStatus !== existing.order_status) {
        updateOp.$push = {
          status_history: {
            status: nextStatus,
            paymentStatus: existing.payment_status,
            note: data.note || `Admin updated delivery status to ${nextStatus}`,
            at: stamped,
          },
        }
      }
      await productOrders.updateOne({ id: orderId }, updateOp)
      return productOrderRow(await productOrders.findOne({ id: orderId }), { includeAccessToken: false })
    },

    recordProductOrderRefund: async ({ orderId, razorpayOrderId, razorpayPaymentId, refundRecord }) => {
      const filter = orderId
        ? { id: orderId }
        : razorpayPaymentId
          ? { razorpay_payment_id: razorpayPaymentId }
          : { razorpay_order_id: razorpayOrderId }
      const existing = await productOrders.findOne(filter)
      if (!existing) return null
      const alreadyRecorded = (existing.refunds || []).some((r) => r.refundId && r.refundId === refundRecord.refundId)
      if (alreadyRecorded) {
        return productOrderRow(existing, { includeAccessToken: false })
      }
      const nextRefunds = [...(existing.refunds || []), refundRecord]
      const totalRefundedPaise = nextRefunds.reduce((s, r) => s + (Number(r.amountPaise) || 0), 0)
      const orderTotalPaise = Number(existing.pricing_summary?.totalPaise) || 0
      const fullyRefunded = orderTotalPaise > 0 && totalRefundedPaise >= orderTotalPaise
      const stamped = now()
      await productOrders.updateOne(
        { id: existing.id },
        {
          $set: {
            payment_status: fullyRefunded ? 'refunded' : 'partially_refunded',
            order_status: fullyRefunded ? 'Refunded' : existing.order_status,
            refunds: nextRefunds,
            updated_at: stamped,
          },
          $push: {
            status_history: {
              status: fullyRefunded ? 'Refunded' : existing.order_status,
              paymentStatus: fullyRefunded ? 'refunded' : 'partially_refunded',
              note: `Refund processed (${refundRecord.refundId || 'manual'})`,
              at: stamped,
            },
          },
        }
      )
      return productOrderRow(await productOrders.findOne({ id: existing.id }), { includeAccessToken: false })
    },

    recordWebhookEventOnce: async (eventKey, summary = {}) => {
      if (!eventKey) return { duplicate: false }
      try {
        await webhookEvents.insertOne({
          event_key: String(eventKey),
          ...summary,
          created_at: now(),
        })
        return { duplicate: false }
      } catch (err) {
        if (err.code === 11000) {
          return { duplicate: true }
        }
        throw err
      }
    },
  }
}

// ── Model Row Converters & Mappers ──

function userRow(doc) {
  if (!doc) return null
  const email = (doc.email || '').toLowerCase().trim()
  const isAdmin = isAdminEmail(email)
  const role = isAdmin ? 'team' : doc.role
  return {
    id: doc.id || doc._id || null,
    role,
    name: doc.name,
    email: doc.email || null,
    phone: doc.phone || null,
    isEmailVerified: doc.isEmailVerified || false,
    isPhoneVerified: doc.isPhoneVerified || false,
    passwordHash: doc.password_hash || doc.passwordHash || null,
    teamId: doc.team_id || doc.teamId || null,
    teamCategory: doc.team_category || doc.teamCategory || null,
    clientStatus: doc.client_status || doc.clientStatus || 'Active',
    assignedTeamId: doc.assigned_team_id || doc.assignedTeamId || null,
    internalNotes: doc.internal_notes || doc.internalNotes || '',
    googleId: doc.google_id || doc.googleId || null,
    avatar: doc.avatar || null,
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function portfolioToDb(item) {
  const slug = item.slug || (item.title ? String(item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '')
  return {
    id: item.id,
    slug,
    title: item.title,
    service: item.service,
    description: item.description,
    case_study: item.caseStudy || item.case_study || '',
    live_url: item.liveUrl || item.live_url || '',
    project_status: item.projectStatus || item.project_status || 'Completed',
    published: item.published !== undefined ? Boolean(item.published) : true,
    client: item.client || '',
    outcome: item.outcome || '',
    category: item.category || '',
    media_url: item.mediaUrl || item.media_url || '',
    media_public_id: item.mediaPublicId || item.media_public_id || item.publicId || item.public_id || '',
    media_type: item.mediaType || item.media_type || 'image',
    media_name: item.mediaName || item.media_name || '',
    thumbnail: item.thumbnail || '',
    gallery_images: item.galleryImages || item.gallery_images || [],
    video_url: item.videoUrl || item.video_url || '',
    technologies: item.technologies || [],
    completion_date: item.completionDate || item.completion_date || '',
    tags: item.tags || [],
    cta: item.cta || '',
    featured: Boolean(item.featured),
    sort_order: item.sortOrder ?? item.sort_order ?? 0,
    created_by: item.createdBy || item.created_by || null,
    created_at: item.createdAt || item.created_at || now(),
    updated_at: item.updatedAt || item.updated_at || now(),
  }
}

function portfolioRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    slug: doc.slug || doc.id || doc._id,
    title: doc.title,
    service: doc.service,
    description: doc.description,
    caseStudy: doc.case_study || doc.caseStudy || '',
    liveUrl: doc.live_url || doc.liveUrl || '',
    projectStatus: doc.project_status || doc.projectStatus || 'Completed',
    published: doc.published !== false,
    client: doc.client || '',
    outcome: doc.outcome || '',
    category: doc.category || doc.service || '',
    mediaUrl: doc.media_url || doc.mediaUrl || '',
    mediaPublicId: doc.media_public_id || doc.mediaPublicId || doc.public_id || '',
    mediaType: doc.media_type || doc.mediaType || 'image',
    mediaName: doc.media_name || doc.mediaName || '',
    thumbnail: doc.thumbnail || '',
    galleryImages: doc.gallery_images || doc.galleryImages || [],
    videoUrl: doc.video_url || doc.videoUrl || '',
    technologies: doc.technologies || [],
    completionDate: doc.completion_date || doc.completionDate || '',
    tags: doc.tags || [],
    cta: doc.cta || '',
    featured: Boolean(doc.featured),
    sortOrder: doc.sort_order ?? doc.sortOrder ?? 0,
    createdBy: doc.created_by || doc.createdBy || '',
    createdAt: doc.created_at || doc.createdAt || null,
    updatedAt: doc.updated_at || doc.updatedAt || null,
  }
}

function testimonialRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    userId: doc.user_id || doc.userId || null,
    projectId: doc.project_id || doc.projectId || null,
    name: doc.name,
    biz: doc.biz || doc.company || '',
    company: doc.biz || doc.company || '',
    quote: doc.quote || doc.review || '',
    review: doc.quote || doc.review || '',
    tag: doc.tag || '',
    result: doc.result || '',
    rating: doc.rating || 5,
    photo: doc.photo || doc.image || '',
    image: doc.photo || doc.image || '',
    initials: doc.initials || (doc.name ? doc.name.slice(0, 2).toUpperCase() : ''),
    approved: Boolean(doc.approved),
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function fileRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    projectId: doc.project_id || doc.projectId,
    originalName: doc.original_name || doc.originalName,
    filename: doc.filename,
    size: doc.size,
    mimetype: doc.mimetype,
    url: doc.url,
    uploadedAt: doc.uploaded_at || doc.uploadedAt || null,
  }
}

function messageRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    projectId: doc.project_id || doc.projectId,
    senderId: doc.sender_id || doc.senderId || null,
    senderName: doc.sender_name || doc.senderName,
    senderRole: doc.sender_role || doc.senderRole,
    text: doc.text,
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function notificationRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    userId: doc.user_id || doc.userId,
    projectId: doc.project_id || doc.projectId || null,
    title: doc.title,
    message: doc.message,
    read: Boolean(doc.read),
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function teamChatRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    senderId: doc.sender_id || doc.senderId,
    senderName: doc.sender_name || doc.senderName,
    text: doc.text,
    fileUrl: doc.file_url || doc.fileUrl || null,
    fileName: doc.file_name || doc.fileName || null,
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function clientChatRow(doc) {
  if (!doc) return null
  const senderRole = doc.sender_role || doc.senderRole || 'client'
  const readByClient = doc.read_by_client !== undefined
    ? Boolean(doc.read_by_client)
    : (senderRole === 'client' ? true : Boolean(doc.read))
  const readByAdmin = doc.read_by_admin !== undefined
    ? Boolean(doc.read_by_admin)
    : (senderRole !== 'client')
  return {
    id: doc.id || doc._id,
    userId: doc.user_id || doc.userId,
    recipientId: doc.recipient_id || doc.recipientId || (senderRole === 'client' ? 'team' : (doc.user_id || doc.userId)),
    senderId: doc.sender_id || doc.senderId,
    senderName: doc.sender_name || doc.senderName,
    senderRole,
    text: doc.text || '',
    fileUrl: doc.file_url || doc.fileUrl || null,
    fileName: doc.file_name || doc.fileName || null,
    fileType: doc.file_type || doc.fileType || null,
    audioUrl: doc.audio_url || doc.audioUrl || null,
    isVoice: Boolean(doc.is_voice || doc.isVoice),
    voiceDuration: doc.voice_duration || doc.voiceDuration || null,
    read: senderRole === 'client' ? readByAdmin : readByClient,
    readByClient,
    readByAdmin,
    createdAt: doc.created_at || doc.createdAt || null,
  }
}

function settingsRow(doc) {
  if (!doc) return { whatsappNumber: '+919416085060', bookingUrl: 'https://calendly.com/', contactEmail: 'assetwebermail@gmail.com' }
  return {
    whatsappNumber: doc.whatsapp_number || doc.whatsappNumber || '',
    bookingUrl: doc.booking_url || doc.bookingUrl || '',
    contactEmail: doc.contact_email || doc.contactEmail || '',
  }
}

function profileRow(doc) {
  if (!doc) return null
  return {
    userId: doc.user_id,
    photo: doc.photo || '',
    bio: doc.bio || '',
    skills: doc.skills || [],
    github: doc.github || '',
    linkedin: doc.linkedin || '',
    portfolioLink: doc.portfolio_link || '',
    resumeUrl: doc.resume_url || '',
    availability: doc.availability || 'available',
  }
}

function learnerProjectRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    title: doc.title,
    description: doc.description,
    link: doc.link,
    imageUrl: doc.image_url || '',
    technologies: doc.technologies || [],
    createdAt: doc.created_at,
  }
}

function progressRow(doc) {
  if (!doc) return null
  return {
    courseId: doc.course_id,
    completedLessons: doc.completed_lessons || [],
    lastLessonId: doc.last_lesson_id || null,
    updatedAt: doc.updated_at,
  }
}

function courseRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    title: doc.title,
    category: doc.category,
    description: doc.description,
    tags: doc.tags || [],
    thumbnail: doc.thumbnail || '',
    banner: doc.banner || '',
    teacherId: doc.teacher_id || '',
    teacherName: doc.teacher_name || '',
    instructor: doc.instructor || doc.teacher_name || '',
    difficulty: doc.difficulty || 'Intermediate',
    duration: doc.duration || '',
    price: doc.price || 0,
    isFree: Boolean(doc.isFree),
    published: Boolean(doc.published),
    views: doc.views || 0,
    modules: (doc.modules || []).map((m) => ({
      id: m.id,
      title: m.title,
      lessons: (m.lessons || []).map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description || '',
        videoUrl: l.video_url || l.videoUrl || '',
        thumbnail: l.thumbnail || '',
        duration: l.duration || '',
        driveLink: l.drive_link || l.driveLink || '',
        resources: l.resources || '',
        notes: l.notes || '',
        tags: l.tags || [],
        views: l.views || 0,
        uploadedAt: l.uploaded_at || l.uploadedAt || '',
      })),
    })),
    sortOrder: doc.sort_order ?? 0,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  }
}

function courseToDb(data) {
  return {
    ...data,
    modules: (data.modules || []).map((m) => ({
      id: m.id,
      title: m.title,
      lessons: (m.lessons || []).map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description || '',
        video_url: l.videoUrl || l.video_url || '',
        thumbnail: l.thumbnail || '',
        duration: l.duration || '',
        drive_link: l.driveLink || l.drive_link || '',
        resources: l.resources || '',
        notes: l.notes || '',
        tags: l.tags || [],
        views: l.views || 0,
        uploaded_at: l.uploadedAt || l.uploaded_at || now(),
      })),
    })),
  }
}

export { courseToDb }

function teacherRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    userId: doc.user_id || null,
    name: doc.name,
    photo: doc.photo || '',
    bio: doc.bio || '',
    skills: doc.skills || [],
    experience: doc.experience || '',
    socialLinks: doc.social_links || {},
    subscribers: doc.subscribers || 0,
    createdAt: doc.created_at,
  }
}

function commentRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    lessonId: doc.lesson_id,
    courseId: doc.course_id,
    userId: doc.user_id,
    userName: doc.user_name,
    text: doc.text,
    parentId: doc.parent_id,
    likes: doc.likes || 0,
    likedBy: doc.liked_by || [],
    createdAt: doc.created_at,
  }
}

function mentorshipPackageRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    teacherId: doc.teacher_id,
    title: doc.title,
    duration: doc.duration,
    price: doc.price,
    description: doc.description,
    features: doc.features || [],
  }
}

function mentorshipBookingRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    packageId: doc.package_id,
    teacherId: doc.teacher_id,
    learnerId: doc.learner_id,
    learnerName: doc.learner_name,
    learnerEmail: doc.learner_email,
    message: doc.message,
    status: doc.status,
    paymentStatus: doc.payment_status,
    createdAt: doc.created_at,
  }
}

function inquiryRow(doc) {
  if (!doc) return null
  return {
    id: doc.id,
    enquiryCode: doc.enquiry_code || doc.id,
    division: doc.division || 'general',
    enquirySource: doc.enquiry_source || 'general',
    projectType: doc.project_type || doc.service || '',
    productId: doc.product_id || null,
    productName: doc.product_name || '',
    productSlug: doc.product_slug || '',
    productCategory: doc.product_category || '',
    userId: doc.user_id || null,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    company: doc.company,
    service: doc.service,
    title: doc.title || '',
    description: doc.description,
    features: doc.features || [],
    preferredTech: doc.preferred_tech || '',
    specs: doc.specs || '',
    intendedApplication: doc.intended_application || '',
    components: doc.components || '',
    budget: doc.budget,
    timeline: doc.timeline || '',
    referenceLinks: doc.reference_links || [],
    attachments: doc.attachments || [],
    additionalNotes: doc.additional_notes || '',
    internalNotes: doc.internal_notes || '',
    assignedTo: doc.assigned_to || null,
    convertedProjectId: doc.converted_project_id || null,
    status: doc.status,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at || null,
  }
}

function quotationRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    quoteCode: doc.quote_code || doc.id,
    enquiryId: doc.enquiry_id || null,
    projectId: doc.project_id || null,
    clientId: doc.client_id || null,
    clientEmail: doc.client_email || '',
    clientName: doc.client_name || '',
    division: doc.division || 'software',
    title: doc.title || '',
    scopeSummary: doc.scope_summary || '',
    items: doc.items || [],
    totalAmount: Number(doc.total_amount) || 0,
    currency: doc.currency || 'INR',
    timeline: doc.timeline || '',
    notes: doc.notes || '',
    status: doc.status || 'Sent',
    approvedAt: doc.approved_at || null,
    rejectedAt: doc.rejected_at || null,
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

function invoiceRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    invoiceNumber: doc.invoice_number || doc.id,
    projectId: doc.project_id || null,
    clientId: doc.client_id || null,
    clientName: doc.client_name || '',
    clientEmail: doc.client_email || '',
    title: doc.title || '',
    amount: Number(doc.amount) || 0,
    currency: doc.currency || 'INR',
    method: doc.method || 'Razorpay',
    razorpayOrderId: doc.razorpay_order_id || '',
    razorpayPaymentId: doc.razorpay_payment_id || '',
    verified: Boolean(doc.verified),
    status: doc.status || 'Pending',
    issuedAt: doc.issued_at || null,
    paidAt: doc.paid_at || null,
  }
}

function enrolmentRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    userId: doc.user_id,
    courseId: doc.course_id,
    status: doc.status || 'active',
    completedAt: doc.completed_at || null,
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

function assignmentRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    courseId: doc.course_id,
    title: doc.title || '',
    instructions: doc.instructions || '',
    dueInfo: doc.due_info || '',
    submissions: doc.submissions || [],
    createdAt: doc.created_at || null,
  }
}

function certificateRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    certificateCode: doc.certificate_code,
    userId: doc.user_id,
    studentName: doc.student_name || '',
    studentEmail: doc.student_email || '',
    courseId: doc.course_id,
    courseTitle: doc.course_title || '',
    instructor: doc.instructor || '',
    verified: Boolean(doc.verified),
    issuedAt: doc.issued_at || null,
  }
}

function auditLogRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    actorId: doc.actor_id || null,
    actorRole: doc.actor_role || 'team',
    action: doc.action || '',
    targetType: doc.target_type || '',
    targetId: doc.target_id || '',
    summary: doc.summary || '',
    createdAt: doc.created_at || null,
  }
}

function pricingRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    service: doc.service || doc.category || '',
    category: doc.category || doc.service || '',
    name: doc.name || '',
    plan: doc.plan || '',
    price: doc.price || '',
    period: doc.period || null,
    badge: doc.badge || null,
    desc: doc.desc || '',
    deliveryTime: doc.deliveryTime || '',
    inclusions: doc.inclusions || [],
    features: doc.features || [],
    highlight: Boolean(doc.highlight || doc.popular || doc.badge === 'Most Popular'),
    popular: Boolean(doc.popular || doc.highlight),
    cta: doc.cta || '',
    best: doc.best || null,
    starting: Boolean(doc.starting),
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

function productCategoryRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    name: doc.name || '',
    slug: doc.slug || doc.id || doc._id,
    division: doc.division || 'software',
    description: doc.description || '',
    image: doc.image || '',
    status: doc.status || 'active',
    displayOrder: Number(doc.display_order) || 0,
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

function productRow(doc, enquiryCount = 0) {
  if (!doc) return null
  const pStatus = doc.publish_status || (doc.published === false ? 'draft' : 'published')
  const defaultPricing = {
    type: doc.pricing_type || 'custom_quote',
    currency: 'INR',
    currentPrice: Number(String(doc.price || '').replace(/[^0-9.]/g, '')) || 0,
    originalPrice: null,
    plusSuffix: false,
    billingCycle: 'one_time',
    gstNote: 'Exclusive of 18% GST',
    packages: doc.plans || [],
  }
  const rawDocPricing = Array.isArray(doc.pricing)
    ? doc.pricing.find((item) => item && typeof item === 'object' && !Array.isArray(item))
    : doc.pricing
  const cleanedDocPricing = rawDocPricing && typeof rawDocPricing === 'object'
    ? Object.fromEntries(Object.entries(rawDocPricing).filter(([k]) => !/^\d+$/.test(k)))
    : null
  const pricingObj = cleanedDocPricing
    ? { ...defaultPricing, ...cleanedDocPricing }
    : defaultPricing
  const normalizedBase = { pricing: pricingObj, plans: pricingObj.packages || doc.plans || [], shortDescription: doc.short_description || '' }
  const normalizedPackages = normalizePackages(normalizedBase, { includeInactive: true })
  const taxConfig = resolveTaxConfig(normalizedBase)
  const enrichedPricing = {
    ...pricingObj,
    gstNote: taxConfig.note || pricingObj.gstNote || '',
    taxConfig,
    packages: normalizedPackages.length > 0 ? normalizedPackages : (pricingObj.packages || []),
  }

  return {
    id: doc.id || doc._id,
    slug: doc.slug || doc.id || doc._id,
    name: doc.name || '',
    title: doc.name || '',
    subtitle: doc.subtitle || doc.tagline || '',
    shortDescription: doc.short_description || doc.description || '',
    description: doc.description || '',
    problemSolved: doc.problem_solved || '',
    division: doc.division || 'software',
    subGroup: doc.sub_group || null,
    category: doc.category || '',
    categoryId: doc.category_id || null,
    status: doc.status || 'Custom Build to Order',
    publishStatus: pStatus,
    published: pStatus === 'published',
    tagline: doc.tagline || doc.subtitle || '',
    features: doc.features || [],
    inclusions: doc.inclusions || [],
    technologies: doc.technologies || doc.tech_stack || [],
    techStack: doc.tech_stack || doc.technologies || [],
    timeline: doc.timeline || '',
    maintenance: doc.maintenance || '',
    faqs: doc.faqs || [],
    seo: doc.seo || { title: doc.name || '', description: doc.short_description || '' },
    specs: doc.specs || [],
    plans: enrichedPricing.packages || doc.plans || [],
    pricing: enrichedPricing,
    pricingType: enrichedPricing.type || doc.pricing_type || 'custom_quote',
    price: enrichedPricing.currentPrice ? String(enrichedPricing.currentPrice) : (doc.price || ''),
    requireRequirements: Boolean(doc.require_requirements),
    docsUrl: doc.docs_url || '',
    logo: doc.logo || '',
    gallery: doc.gallery || doc.screenshots || [],
    screenshots: doc.screenshots || doc.gallery || [],
    relatedWorkIds: doc.related_work_ids || [],
    productUrl: doc.product_url || '',
    appStoreUrl: doc.app_store_url || '',
    playStoreUrl: doc.play_store_url || '',
    videoUrl: doc.video_url || '',
    thumbnail: doc.thumbnail || '',
    thumbnailUrl: doc.thumbnail || '',
    mediaPublicId: doc.media_public_id || '',
    videoStorageProvider: doc.video_storage_provider || (doc.drive_file_id ? 'gdrive' : (String(doc.video_url || '').startsWith('/uploads/') ? 'legacy_local' : '')),
    driveFileId: doc.drive_file_id || '',
    driveFileName: doc.drive_file_name || '',
    driveMimeType: doc.drive_mime_type || '',
    driveFileSize: Number(doc.drive_file_size) || 0,
    driveResourceKey: doc.drive_resource_key || '',
    driveWebViewLink: doc.drive_web_view_link || '',
    videoStatus: doc.video_status || (doc.drive_file_id ? 'ready' : (String(doc.video_url || '').startsWith('/uploads/') ? 'legacy_local' : (doc.video_url ? 'ready' : 'none'))),
    videoError: doc.video_error || '',
    videoLegacyUrl: doc.video_legacy_url || '',
    featured: Boolean(doc.featured),
    isFeatured: Boolean(doc.featured),
    showOnHomepage: Boolean(doc.show_on_homepage),
    showInMarketplace: doc.show_in_marketplace !== false,
    enquiryCount: Number(enquiryCount) || 0,
    displayOrder: Number(doc.display_order) || 0,
    availabilityStatus: doc.availability_status || 'Custom-Developed Solution (Built to Order)',
    enquiryButtonLabel: doc.enquiry_button_label || 'Get This Product',
    createdBy: doc.created_by || null,
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

function skillRow(doc) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    title: doc.title || '',
    category: doc.category || '',
    icon: doc.icon || '🎬',
    rating: doc.rating || 5.0,
    reviews: doc.reviews || 0,
    desc: doc.desc || '',
    startingPrice: doc.startingPrice || 0,
    turnaround: doc.turnaround || '',
    features: doc.features || [],
    popular: Boolean(doc.popular),
    tiers: doc.tiers || [],
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
  }
}

const DEFAULT_INITIAL_SKILLS = [
  {
    id: 'skill_video_editing',
    title: 'Video Editing',
    category: 'Video & Film',
    icon: '🎬',
    desc: 'Cinematic edits, reels, ads, trailers, and brand films built for retention.',
    startingPrice: 0,
    turnaround: '48-72 hrs',
    popular: true,
    features: ['Dynamic cuts & pacing', 'Color grading & sound design', '4K & Social exports'],
    tiers: []
  },
  {
    id: 'skill_web_development',
    title: 'Web Development',
    category: 'Engineering',
    icon: '🌐',
    desc: 'High-converting websites, landing pages, portals, and scalable web applications.',
    startingPrice: 0,
    turnaround: '5-7 days',
    popular: true,
    features: ['Responsive UI/UX', 'SEO Optimization', 'CMS & Backend Integration'],
    tiers: []
  },
  {
    id: 'skill_app_development',
    title: 'App Development',
    category: 'Engineering',
    icon: '📱',
    desc: 'Reliable mobile apps with a clean user experience for growing businesses.',
    startingPrice: 0,
    turnaround: '2-4 weeks',
    popular: false,
    features: ['iOS & Android', 'Cross-Platform Speed', 'Backend API Architecture'],
    tiers: []
  },
  {
    id: 'skill_digital_marketing',
    title: 'Digital Marketing',
    category: 'Marketing',
    icon: '📈',
    desc: 'Campaigns and social strategy that turn attention into measurable growth.',
    startingPrice: 0,
    turnaround: 'Monthly',
    popular: true,
    features: ['Content Strategy', 'Ad Creatives', 'Monthly Reporting'],
    tiers: []
  },
  {
    id: 'skill_graphic_design',
    title: 'Graphic Design',
    category: 'Design',
    icon: '🎨',
    desc: 'Distinctive visual assets that keep every customer touchpoint polished.',
    startingPrice: 0,
    turnaround: '48 hrs',
    popular: false,
    features: ['Social Media Assets', 'Brand Kits & Logos', 'Print & Campaign Design'],
    tiers: []
  },
  {
    id: 'skill_ui_ux_design',
    title: 'UI/UX Design',
    category: 'Design',
    icon: '✨',
    desc: 'Intuitive digital experiences shaped around user needs and business outcomes.',
    startingPrice: 0,
    turnaround: '3-5 days',
    popular: true,
    features: ['User Journeys', 'Figma Prototypes', 'Design Systems'],
    tiers: []
  },
  {
    id: 'skill_game_development',
    title: 'Game Development',
    category: 'Gaming',
    icon: '🎮',
    desc: 'Memorable interactive experiences for brands, publishers, and products.',
    startingPrice: 0,
    turnaround: '2-4 weeks',
    popular: false,
    features: ['2D & 3D Mechanics', 'Multiplayer & Backend', 'Cross-Platform Build'],
    tiers: []
  },
  {
    id: 'skill_vfx',
    title: 'VFX',
    category: 'Visual Effects',
    icon: '🌌',
    desc: 'High-impact visual effects and compositing for content that stands out.',
    startingPrice: 0,
    turnaround: '48 hrs',
    popular: true,
    features: ['Clean Compositing', '3D Motion Tracking', 'CGI Integration'],
    tiers: []
  }
];

function productOrderRow(doc, { includeAccessToken = false } = {}) {
  if (!doc) return null
  return {
    id: doc.id || doc._id,
    orderCode: doc.order_code || doc.id,
    ...(includeAccessToken ? { accessToken: doc.access_token || '' } : {}),
    userId: doc.user_id || null,
    customer: {
      name: doc.customer?.name || '',
      email: doc.customer?.email || doc.customer_email || '',
      phone: doc.customer?.phone || '',
      company: doc.customer?.company || '',
    },
    items: Array.isArray(doc.items) ? doc.items : [],
    pricingSummary: doc.pricing_summary || {
      currency: 'INR',
      subtotalPaise: 0,
      taxPaise: 0,
      totalPaise: 0,
      subtotalInr: 0,
      taxInr: 0,
      totalInr: 0,
    },
    requirements: doc.requirements || '',
    razorpayOrderId: doc.razorpay_order_id || '',
    razorpayPaymentId: doc.razorpay_payment_id || '',
    razorpaySignatureVerified: Boolean(doc.razorpay_signature_verified),
    paymentStatus: doc.payment_status || 'pending_payment',
    orderStatus: doc.order_status || 'Pending Payment',
    failureReason: doc.failure_reason || '',
    refunds: Array.isArray(doc.refunds) ? doc.refunds : [],
    adminNotes: doc.admin_notes || '',
    invoiceId: doc.invoice_id || null,
    confirmationEmailSent: Boolean(doc.confirmation_email_sent),
    statusHistory: Array.isArray(doc.status_history) ? doc.status_history : [],
    createdAt: doc.created_at || null,
    updatedAt: doc.updated_at || null,
    paidAt: doc.paid_at || null,
  }
}
