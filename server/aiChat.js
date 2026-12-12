// POST /api/ai/chat — Assets Weber AI task assistant (Google Gemini, streamed as SSE).
//
// Security: the Gemini key is read from process.env.GEMINI_API_KEY on the server only,
// sent to Google in the x-goog-api-key header (never in a URL), and never logged or
// returned to the browser. Upstream error bodies are not forwarded.
import rateLimit from 'express-rate-limit'

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
const MAX_MESSAGES = 20
const MAX_CHARS = 4000
const MAX_OUTPUT_TOKENS = 2048
const FIRST_BYTE_TIMEOUT_MS = 20_000 // time allowed for Gemini to start responding
const TOTAL_TIMEOUT_MS = 120_000 // hard cap for one streamed answer

const SYSTEM_INSTRUCTION = [
  'You are the Assets Weber assistant on the Assets Weber website.',
  'Assets Weber is a technology and innovation company working across software, hardware and creative technology, with an education division (Academy).',
  'Help the user think through and scope their software, hardware or creative technology task: clarify goals, break the work into steps, outline approaches, technologies, risks and the questions they should answer.',
  'Be concise and practical. Use short paragraphs, lists and code blocks where they help.',
  'Never invent Assets Weber products, prices, timelines, clients, case studies or capabilities. If asked about them, say you do not have that information and suggest contacting the team.',
  'When the user describes a real project they want built, suggest they use the Start a Project form on this website so the Assets Weber team can follow up.',
].join(' ')

const MODEL_NAME_PATTERN = /^[A-Za-z0-9._-]+$/

const aiChatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      code: 'rate_limited',
      message: 'Too many assistant requests from your network. Please wait a few minutes and try again.',
    })
  },
})

function jsonError(res, status, code, message) {
  return res.status(status).json({ code, message })
}

// Returns an error string, or null when the body is valid.
function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return 'messages must be a non-empty array.'
  if (messages.length > MAX_MESSAGES) return `A conversation can contain at most ${MAX_MESSAGES} messages.`
  for (const m of messages) {
    if (!m || typeof m !== 'object') return 'Each message must be an object.'
    if (m.role !== 'user' && m.role !== 'assistant') return "Each message role must be 'user' or 'assistant'."
    if (typeof m.content !== 'string' || !m.content.trim()) return 'Each message needs non-empty text content.'
    if (m.content.length > MAX_CHARS) return `Each message can be at most ${MAX_CHARS} characters.`
  }
  if (messages[0].role !== 'user') return 'The conversation must start with a user message.'
  if (messages[messages.length - 1].role !== 'user') return 'The last message must be from the user.'
  return null
}

function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))
}

function extractText(chunk) {
  const parts = chunk?.candidates?.[0]?.content?.parts || []
  return parts
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
}

const BLOCKED_MESSAGE = 'The assistant could not answer this request. Please rephrase it and try again.'

export function registerAiRoutes(app, { frontendOnly = false } = {}) {
  app.post('/api/ai/chat', aiChatLimiter, async (req, res) => {
    if (frontendOnly) return jsonError(res, 404, 'api_disabled', 'API disabled (frontend-only deployment).')

    const messages = req.body?.messages
    const validationError = validateMessages(messages)
    if (validationError) return jsonError(res, 400, 'invalid_request', validationError)

    const apiKey = process.env.GEMINI_API_KEY
    const model = (process.env.GEMINI_MODEL || '').trim().replace(/^models\//, '')
    if (!apiKey || !model || !MODEL_NAME_PATTERN.test(model)) {
      return jsonError(res, 503, 'ai_unavailable', 'The AI assistant is not available right now.')
    }

    const controller = new AbortController()
    let abortReason = null
    const abort = (reason) => {
      if (!abortReason) abortReason = reason
      controller.abort()
    }
    const firstByteTimer = setTimeout(() => abort('timeout'), FIRST_BYTE_TIMEOUT_MS)
    const totalTimer = setTimeout(() => abort('timeout'), TOTAL_TIMEOUT_MS)
    // Stop the upstream request when the visitor presses Stop or leaves.
    res.on('close', () => {
      if (!res.writableEnded) abort('client')
    })
    const cleanup = () => {
      clearTimeout(firstByteTimer)
      clearTimeout(totalTimer)
    }

    let upstream
    try {
      upstream = await fetch(`${GEMINI_BASE_URL}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: toGeminiContents(messages),
          generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
        }),
        signal: controller.signal,
      })
    } catch {
      cleanup()
      if (abortReason === 'client') return undefined
      if (abortReason === 'timeout') {
        return jsonError(res, 504, 'ai_timeout', 'The assistant took too long to respond. Please try again.')
      }
      console.warn('[AI chat] Could not reach Gemini.')
      return jsonError(res, 502, 'ai_upstream_error', 'The assistant is having trouble right now. Please try again shortly.')
    }
    clearTimeout(firstByteTimer)

    if (!upstream.ok || !upstream.body) {
      cleanup()
      console.warn(`[AI chat] Gemini returned HTTP ${upstream.status}.`)
      upstream.body?.cancel().catch(() => {})
      return jsonError(res, 502, 'ai_upstream_error', 'The assistant is having trouble right now. Please try again shortly.')
    }

    res.status(200).set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders()

    const send = (event, data) => {
      if (res.writableEnded) return
      res.write(`${event ? `event: ${event}\n` : ''}data: ${JSON.stringify(data)}\n\n`)
    }

    let finishReason = null
    let blocked = false
    const handleEvent = (rawEvent) => {
      const data = rawEvent
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n')
      if (!data) return
      let chunk
      try {
        chunk = JSON.parse(data)
      } catch {
        return
      }
      if (chunk?.promptFeedback?.blockReason) blocked = true
      const text = extractText(chunk)
      if (text) send(null, { text })
      const reason = chunk?.candidates?.[0]?.finishReason
      if (reason) finishReason = reason
    }

    try {
      const reader = upstream.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split(/\r?\n\r?\n/)
        buffer = events.pop() || ''
        events.forEach(handleEvent)
      }
      buffer += decoder.decode()
      if (buffer.trim()) handleEvent(buffer)

      if (blocked || ['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII'].includes(finishReason)) {
        send('error', { code: 'ai_blocked', message: BLOCKED_MESSAGE })
      }
      send('done', { finishReason: finishReason || 'STOP' })
    } catch {
      if (abortReason !== 'client') {
        if (abortReason !== 'timeout') console.warn('[AI chat] Stream from Gemini was interrupted.')
        send('error', {
          code: abortReason === 'timeout' ? 'ai_timeout' : 'ai_upstream_error',
          message: abortReason === 'timeout'
            ? 'The answer took too long and was cut off.'
            : 'The answer was interrupted. Please try again.',
        })
      }
    } finally {
      cleanup()
      if (!res.writableEnded) res.end()
    }
    return undefined
  })
}
