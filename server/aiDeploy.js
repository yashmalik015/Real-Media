// Auto-deploys websites written by the AI task assistant to Vercel.
//
// When an assistant answer contains a complete static website (index.html plus optional CSS,
// JS and other text files), the chat route calls deploySite() for logged-in users. Files are
// uploaded inline through the Vercel REST API to one dedicated project (VERCEL_AI_PROJECT),
// separate from the main Assets Weber site. Every deployment is recorded in the
// `ai_deployments` collection and deleted from Vercel after SITE_LIFETIME_DAYS.
//
// Security: VERCEL_TOKEN is read on the server only, sent in the Authorization header, and
// never logged or returned to the browser.

const VERCEL_API = 'https://api.vercel.com'
export const SITE_LIFETIME_DAYS = 7
const SITE_LIFETIME_MS = SITE_LIFETIME_DAYS * 24 * 60 * 60 * 1000
const MAX_FILES = 30
const MAX_TOTAL_BYTES = 1_500_000
const READY_TIMEOUT_MS = 120_000
const POLL_INTERVAL_MS = 2000
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000
const CLEANUP_FIRST_RUN_MS = 30_000

// Plain static files that work on Vercel without a build step.
const STATIC_EXTENSIONS = new Set(['html', 'htm', 'css', 'js', 'mjs', 'json', 'svg', 'txt', 'xml', 'webmanifest', 'md'])
// Files that mean the project needs a build step or a server: not deployed automatically.
const NON_STATIC_PATTERN = /(^|\/)(package\.json|vite\.config\.[cm]?[jt]s|next\.config\.[cm]?[jt]s)$|\.(jsx|tsx|ts|vue|svelte|py|php|rb|go|java)$/i
const FILE_NAME_PATTERN = /((?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.[A-Za-z0-9]+)/g

export class DeployError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export function deployConfig() {
  const token = (process.env.VERCEL_TOKEN || '').trim()
  return {
    token,
    teamId: (process.env.VERCEL_TEAM_ID || '').trim(),
    project: (process.env.VERCEL_AI_PROJECT || 'aw-ai-sites').trim().toLowerCase(),
    dailyLimit: Math.max(1, Number.parseInt(process.env.AI_DEPLOY_DAILY_LIMIT || '10', 10) || 10),
    enabled: Boolean(token),
  }
}

// ── Extracting website files from an assistant answer ─────────────────────────────

function fileNameFrom(text) {
  if (!text) return null
  const cleaned = text.replace(/[`*_#>]/g, ' ')
  const matches = [...cleaned.matchAll(FILE_NAME_PATTERN)].map((m) => m[1])
  // Prefer a name with a known file extension, e.g. "### 1. index.html (main page)".
  const known = matches.filter((name) => {
    const ext = name.split('.').pop().toLowerCase()
    return STATIC_EXTENSIONS.has(ext) || NON_STATIC_PATTERN.test(name)
  })
  return known.length ? known[known.length - 1] : null
}

function safePath(name) {
  const path = name.replace(/\\/g, '/').replace(/^\.?\/+/, '')
  if (!path || path.split('/').some((part) => part === '..' || part === '' || part.startsWith('.'))) return null
  return path
}

// Splits Markdown into fenced code blocks with the label line just above each block.
function codeBlocks(markdown) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let lastTextLine = ''
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^\s*(`{3,}|~{3,})\s*([^`]*)$/)
    if (!open) {
      if (lines[i].trim()) lastTextLine = lines[i]
      continue
    }
    const fence = open[1]
    const info = open[2].trim()
    const body = []
    let j = i + 1
    for (; j < lines.length; j++) {
      const close = lines[j].match(/^\s*(`{3,}|~{3,})\s*$/)
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) break
      body.push(lines[j])
    }
    if (j >= lines.length) break // unclosed block: the answer was cut off
    blocks.push({ info, label: lastTextLine, code: body.join('\n') })
    lastTextLine = ''
    i = j
  }
  return blocks
}

function referencedNames(html, pattern) {
  return [...html.matchAll(pattern)].map((m) => m[1]).filter((n) => !/^(https?:)?\/\//i.test(n))
}

/**
 * Finds a deployable static website in an assistant answer.
 * Returns { files: [{ file, data }] }, { skip: 'not_static' | 'too_large' }, or null when the
 * answer contains no website.
 */
export function extractSiteFiles(markdown) {
  if (typeof markdown !== 'string' || !markdown.includes('```')) return null
  const named = new Map()
  const unnamed = []
  let nonStatic = false

  for (const block of codeBlocks(markdown)) {
    const name = fileNameFrom(block.info) || fileNameFrom(block.label)
    const lang = (block.info.split(/[\s:{]/)[0] || '').toLowerCase()
    if (name) {
      if (NON_STATIC_PATTERN.test(name)) nonStatic = true
      const path = safePath(name)
      const ext = path?.split('.').pop().toLowerCase()
      if (path && STATIC_EXTENSIONS.has(ext)) named.set(path, block.code) // a later version of a file wins
    } else {
      unnamed.push({ lang, code: block.code })
    }
  }

  // A single unnamed HTML document counts as index.html.
  if (!named.has('index.html')) {
    const doc = unnamed.find((b) => (b.lang === 'html' || !b.lang) && /<html[\s>]|<!doctype html/i.test(b.code))
    if (doc) {
      named.set('index.html', doc.code)
      unnamed.splice(unnamed.indexOf(doc), 1)
    }
  }
  if (!named.has('index.html')) return null
  if (nonStatic) return { skip: 'not_static' }

  // Unnamed CSS / JS blocks fill in a single missing stylesheet / script the page links to.
  const html = named.get('index.html')
  const fill = (langs, refs) => {
    const missing = refs.filter((r) => !named.has(safePath(r) || ''))
    const candidates = unnamed.filter((b) => langs.includes(b.lang))
    if (missing.length === 1 && candidates.length === 1 && safePath(missing[0])) named.set(safePath(missing[0]), candidates[0].code)
  }
  fill(['css'], referencedNames(html, /<link[^>]+href=["']([^"'?#]+\.css)/gi))
  fill(['js', 'javascript'], referencedNames(html, /<script[^>]+src=["']([^"'?#]+\.m?js)/gi))

  const files = [...named.entries()].map(([file, data]) => ({ file, data }))
  const totalBytes = files.reduce((sum, f) => sum + Buffer.byteLength(f.data, 'utf8'), 0)
  if (files.length > MAX_FILES || totalBytes > MAX_TOTAL_BYTES) return { skip: 'too_large' }
  return { files }
}

// A small fixed label on every deployed page, so a generated page cannot pass as a real site.
function addDemoBadge(html) {
  const badge = `<div style="position:fixed;right:10px;bottom:10px;z-index:2147483647;font:12px/1.4 system-ui,sans-serif;background:#0b0b0f;color:#fff;border:1px solid #FF174F;border-radius:6px;padding:6px 10px;opacity:.92;pointer-events:none">Demo site generated by Assets Weber AI · removed after ${SITE_LIFETIME_DAYS} days</div>`
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${badge}\n</body>`) : `${html}\n${badge}\n`
}

// ── Vercel API ─────────────────────────────────────────────────────────────────

async function vercel(cfg, path, { method = 'GET', body, signal } = {}) {
  const url = new URL(VERCEL_API + path)
  if (cfg.teamId) url.searchParams.set('teamId', cfg.teamId)
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(30_000),
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    // Empty body (e.g. DELETE) is fine.
  }
  return { status: res.status, ok: res.ok, data }
}

function vercelErrorText(result) {
  return result.data?.error?.code || result.data?.error?.message || `HTTP ${result.status}`
}

let projectReady = null // promise, so concurrent deploys set the project up only once

// Creates the dedicated project if needed and makes its deployment URLs public: new Vercel
// projects protect deployment URLs behind a Vercel login by default.
async function ensureProject(cfg) {
  let result = await vercel(cfg, `/v9/projects/${encodeURIComponent(cfg.project)}`)
  if (result.status === 404) {
    result = await vercel(cfg, '/v11/projects', { method: 'POST', body: { name: cfg.project, framework: null } })
    if (result.ok) console.log(`[AI deploy] Created Vercel project "${cfg.project}".`)
  }
  if (!result.ok) throw new DeployError('deploy_failed', `Vercel project setup failed (${vercelErrorText(result)}).`)

  const project = result.data || {}
  if (project.ssoProtection || project.passwordProtection) {
    const patch = {}
    if (project.ssoProtection) patch.ssoProtection = null
    if (project.passwordProtection) patch.passwordProtection = null
    const patched = await vercel(cfg, `/v9/projects/${encodeURIComponent(cfg.project)}`, { method: 'PATCH', body: patch })
    if (!patched.ok) {
      throw new DeployError('deploy_failed', `Could not make "${cfg.project}" deployments public (${vercelErrorText(patched)}). Turn off Deployment Protection for that project in Vercel.`)
    }
    console.log(`[AI deploy] Turned off Deployment Protection for Vercel project "${cfg.project}" so deployed sites are public.`)
  }
}

function setupProjectOnce(cfg) {
  if (!projectReady) {
    projectReady = ensureProject(cfg).catch((err) => {
      projectReady = null // try again on the next deploy
      throw err
    })
  }
  return projectReady
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitUntilReady(cfg, deploymentId) {
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const result = await vercel(cfg, `/v13/deployments/${encodeURIComponent(deploymentId)}`)
    const state = result.data?.readyState || result.data?.status
    if (result.ok && state === 'READY') return result.data
    if (result.ok && (state === 'ERROR' || state === 'CANCELED')) {
      throw new DeployError('deploy_failed', `Vercel could not build the site (${state}).`)
    }
    await sleep(POLL_INTERVAL_MS)
  }
  throw new DeployError('deploy_timeout', 'Vercel is taking too long to publish the site.')
}

// ── Public API used by the chat route ──────────────────────────────────────────

export async function deploysInLastDay(db, userId) {
  return db.collection('ai_deployments').countDocuments({
    userId,
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  })
}

/** Deploys files to Vercel, records the deployment and returns { url, expiresAt }. */
export async function deploySite({ files, user, prompt, db }) {
  const cfg = deployConfig()
  if (!cfg.enabled) throw new DeployError('deploy_unavailable', 'Automatic deployment is not set up.')
  await setupProjectOnce(cfg)

  const upload = files.map((f) => ({ file: f.file, data: f.file === 'index.html' ? addDemoBadge(f.data) : f.data }))
  const created = await vercel(cfg, '/v13/deployments', {
    method: 'POST',
    body: { name: cfg.project, files: upload, projectSettings: { framework: null } },
  })
  if (!created.ok || !created.data?.id) {
    throw new DeployError('deploy_failed', `Vercel rejected the deployment (${vercelErrorText(created)}).`)
  }

  const createdAt = new Date()
  const expiresAt = new Date(createdAt.getTime() + SITE_LIFETIME_MS)
  const deploymentId = created.data.id
  const url = `https://${created.data.url}`
  // Record it before waiting, so it is cleaned up after 7 days even if publishing fails later.
  await db.collection('ai_deployments').insertOne({
    deploymentId,
    url,
    userId: user.id,
    userEmail: user.email || null,
    prompt: String(prompt || '').slice(0, 300),
    fileCount: files.length,
    createdAt,
    expiresAt,
    deletedAt: null,
  })

  await waitUntilReady(cfg, deploymentId)
  return { url, expiresAt: expiresAt.toISOString() }
}

/** Deletes deployments older than SITE_LIFETIME_DAYS from Vercel. Returns how many were removed. */
export async function cleanupExpiredDeployments(db) {
  const cfg = deployConfig()
  if (!cfg.enabled || !db) return 0
  const expired = await db.collection('ai_deployments')
    .find({ deletedAt: null, expiresAt: { $lte: new Date() } })
    .limit(50)
    .toArray()
  let removed = 0
  for (const record of expired) {
    const result = await vercel(cfg, `/v13/deployments/${encodeURIComponent(record.deploymentId)}`, { method: 'DELETE' })
    if (result.ok || result.status === 404) {
      await db.collection('ai_deployments').updateOne({ _id: record._id }, { $set: { deletedAt: new Date() } })
      removed++
    } else {
      console.warn(`[AI deploy] Could not delete expired deployment ${record.deploymentId} (${vercelErrorText(result)}).`)
    }
  }
  if (removed) console.log(`[AI deploy] Deleted ${removed} expired deployment(s) from Vercel.`)
  return removed
}

/** Runs the 7-day cleanup shortly after start-up and then every hour. */
export function startDeployCleanup(getDb) {
  if (!deployConfig().enabled) {
    console.log('[AI deploy] VERCEL_TOKEN is not set; websites from the assistant will not be deployed.')
    return
  }
  const run = () => cleanupExpiredDeployments(getDb()).catch((err) => {
    console.warn(`[AI deploy] Cleanup failed: ${err.message}`)
  })
  setTimeout(run, CLEANUP_FIRST_RUN_MS).unref()
  setInterval(run, CLEANUP_INTERVAL_MS).unref()
}
