import crypto from 'node:crypto'
import rateLimit from 'express-rate-limit'
import {
  calculateCartTotals,
  calculateProductLinePricing,
  normalizePackages,
} from '../shared/pricingCalculator.js'
import { sendOrderConfirmationNotifications } from './utils/notifications.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ORDER_PUBLIC_BASE_URL = process.env.APP_PUBLIC_URL || 'https://assetsweber.com'

function timingSafeHexEqual(a, b) {
  const strA = String(a || '')
  const strB = String(b || '')
  if (!strA || !strB) return false
  const bufA = Buffer.from(strA, 'utf8')
  const bufB = Buffer.from(strB, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function isPlaceholderCredential(val) {
  const s = String(val || '').trim()
  return !s || s.includes('<') || s.includes('>') || s.length < 10
}

function stripAccessToken(order) {
  if (!order) return null
  const { accessToken: _hidden, ...rest } = order
  return rest
}

function resolveCartSessionKey(req, authUser) {
  if (authUser?.id) return `user:${authUser.id}`
  const headerKey = String(req.headers['x-cart-session'] || req.body?.cartSessionKey || req.query?.cartSessionKey || '').trim()
  if (headerKey && /^[a-zA-Z0-9_-]{8,80}$/.test(headerKey)) {
    return `guest:${headerKey}`
  }
  return ''
}

export function registerCommerceRoutes(app, deps) {
  const {
    repository,
    requireAuth,
    optionalUserFromReq,
    getRazorpayClient,
    getRazorpayCredentials,
    createRateLimiter,
  } = deps

  const resolveGateway = () => {
    const creds = typeof getRazorpayCredentials === 'function' ? getRazorpayCredentials() : {}
    const keyId = String(creds.keyId || '').trim()
    const keySecret = String(creds.keySecret || '').trim()
    const webhookSecret = String(creds.webhookSecret || '').trim()
    const client = typeof getRazorpayClient === 'function' ? getRazorpayClient() : null
    const validKey = !isPlaceholderCredential(keyId) && !isPlaceholderCredential(keySecret) && Boolean(client)
    return {
      configured: validKey,
      client,
      keyId: validKey ? keyId : '',
      keySecret: validKey ? keySecret : '',
      webhookSecret: !isPlaceholderCredential(webhookSecret) ? webhookSecret : '',
      mode: keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : 'unconfigured',
    }
  }

  const checkoutRateLimiter = typeof createRateLimiter === 'function'
    ? createRateLimiter()
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 40,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: 'Too many checkout requests from this IP. Please try again in a few minutes.' },
      })

  async function validateRequestedItems(rawItems = []) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return { validItems: [], invalidItems: [], pricingSummary: calculateCartTotals([]), priceChanged: false }
    }
    const capped = rawItems.slice(0, 20)
    const validItems = []
    const invalidItems = []
    const lineBreakdowns = []
    let priceChanged = false

    for (const raw of capped) {
      const productId = String(raw?.productId || raw?.slug || '').trim()
      if (!productId) {
        invalidItems.push({ productId: '', reason: 'Missing product identifier.' })
        continue
      }
      const product = await repository.productById(productId)
      if (!product || product.publishStatus !== 'published' || product.published === false) {
        invalidItems.push({ productId, reason: 'Product is unavailable or unpublished.' })
        continue
      }

      const activePackages = normalizePackages(product, { includeInactive: false })
      const reqPkgRef = raw?.packageId || raw?.packageName || ''
      if (activePackages.length > 0 && !String(reqPkgRef || '').trim()) {
        invalidItems.push({
          productId: product.id,
          productName: product.name,
          reason: 'Please select a valid package tier for this product.',
        })
        continue
      }

      const line = calculateProductLinePricing(product, reqPkgRef, 1)
      if (!line.isPurchasable) {
        invalidItems.push({
          productId: product.id,
          productName: product.name,
          packageId: reqPkgRef,
          reason: line.invalidReason || 'Invalid or unavailable package selection.',
        })
        continue
      }

      if (raw?.expectedUnitPricePaise !== undefined && Number(raw.expectedUnitPricePaise) !== line.unitPricePaise) {
        priceChanged = true
      }
      if (raw?.expectedTotalPaise !== undefined && Number(raw.expectedTotalPaise) !== line.totalPaise) {
        priceChanged = true
      }

      lineBreakdowns.push(line)
      validItems.push({
        productId: product.id,
        productSlug: product.slug || product.id,
        productName: product.name,
        division: product.division || 'software',
        category: product.category || '',
        thumbnail: product.thumbnailUrl || product.thumbnail || '',
        packageId: line.packageId,
        packageName: line.packageName,
        packageDescription: line.packageDescription || '',
        features: Array.isArray(line.packageFeatures) ? line.packageFeatures : [],
        requireRequirements: Boolean(product.requireRequirements),
        quantity: 1,
        unitPriceInr: line.unitPriceInr,
        unitPricePaise: line.unitPricePaise,
        subtotalPaise: line.subtotalPaise,
        subtotalInr: line.subtotalInr,
        taxMode: line.taxMode,
        taxRatePercent: line.taxRatePercent,
        gstNote: line.gstNote,
        taxPaise: line.taxPaise,
        taxInr: line.taxInr,
        lineTotalPaise: line.totalPaise,
        lineTotalInr: line.totalInr,
        requirements: String(raw?.requirements || '').trim(),
      })
    }

    return {
      validItems,
      invalidItems,
      pricingSummary: calculateCartTotals(lineBreakdowns),
      priceChanged,
    }
  }

  async function finalizeVerifiedOrder({
    order,
    razorpayOrderId,
    razorpayPaymentId,
    signatureVerified,
    verifiedVia,
  }) {
    if (!order) return { order: null, invoice: null }

    let invoiceId = order.invoiceId || null
    let invoice = null

    if (order.paymentStatus !== 'paid' && !invoiceId) {
      invoice = await repository.createInvoice({
        projectId: null,
        clientId: order.userId || null,
        clientName: order.customer?.name || 'Guest Customer',
        clientEmail: order.customer?.email || '',
        title: `${order.orderCode} — ${(order.items || []).map((i) => `${i.productName} (${i.packageName})`).join(', ')}`.slice(0, 180),
        amount: order.pricingSummary?.totalInr || 0,
        currency: 'INR',
        method: 'Razorpay',
        razorpayOrderId,
        razorpayPaymentId,
        verified: true,
      }).catch(() => null)
      if (invoice?.id) invoiceId = invoice.id
    }

    const { order: updatedOrder, newlyPaid } = await repository.markProductOrderPaid({
      orderId: order.id,
      razorpayOrderId,
      razorpayPaymentId,
      signatureVerified,
      verifiedVia,
      invoiceId,
    })

    if (updatedOrder && updatedOrder.userId && newlyPaid) {
      await repository.notify(
        updatedOrder.userId,
        null,
        'Purchase Confirmed',
        `Order ${updatedOrder.orderCode} (₹${Number(updatedOrder.pricingSummary?.totalInr || 0).toLocaleString('en-IN')}) has been verified and confirmed.`
      ).catch(() => {})
    }

    if (updatedOrder) {
      const canSendEmail = await repository.claimOrderConfirmationEmail(updatedOrder.id).catch(() => false)
      if (canSendEmail) {
        const tokenParam = updatedOrder.accessToken ? `?token=${encodeURIComponent(updatedOrder.accessToken)}` : ''
        const orderUrl = `${ORDER_PUBLIC_BASE_URL}/orders/${encodeURIComponent(updatedOrder.id)}${tokenParam}`
        await sendOrderConfirmationNotifications({ order: updatedOrder, orderUrl }).catch(() => {})
      }
    }

    if (updatedOrder?.cartSessionKey || updatedOrder?.userId) {
      const key = updatedOrder.userId ? `user:${updatedOrder.userId}` : updatedOrder.cartSessionKey
      if (key) await repository.clearCart(key).catch(() => {})
    }

    return { order: updatedOrder, invoice }
  }

  function isOrderAuthorized(req, authUser, order, rawToken) {
    if (!order) return false
    if (authUser?.role === 'team') return true
    if (authUser && order.userId && authUser.id === order.userId) return true
    if (
      authUser?.email &&
      order.customer?.email &&
      authUser.email.toLowerCase().trim() === order.customer.email.toLowerCase().trim()
    ) {
      return true
    }
    const token = String(rawToken || req.query?.token || req.headers['x-order-token'] || '').trim()
    if (token && order.accessToken && timingSafeHexEqual(token, order.accessToken)) {
      return true
    }
    return false
  }

  // ── Gateway Public Status (Never exposes secrets) ──
  app.get('/api/checkout/config', async (_req, res) => {
    const gw = resolveGateway()
    res.json({
      configured: gw.configured,
      keyId: gw.keyId,
      mode: gw.mode,
      webhookConfigured: Boolean(gw.webhookSecret),
      currency: 'INR',
    })
  })

  // ── Server-Side Cart Validation & Persistence ──
  app.post('/api/cart/validate', async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const result = await validateRequestedItems(req.body?.items || [])
    res.json(result)
  })

  app.get('/api/cart', async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const sessionKey = resolveCartSessionKey(req, authUser)
    if (!sessionKey) {
      return res.json({ validItems: [], invalidItems: [], pricingSummary: calculateCartTotals([]), priceChanged: false })
    }
    const stored = await repository.getCart(sessionKey)
    const result = await validateRequestedItems(stored.items || [])
    res.json(result)
  })

  app.put('/api/cart', async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const sessionKey = resolveCartSessionKey(req, authUser)
    const validation = await validateRequestedItems(req.body?.items || [])
    if (sessionKey) {
      const compactItems = validation.validItems.map((it) => ({
        productId: it.productId,
        packageId: it.packageId,
        requirements: it.requirements || '',
        expectedUnitPricePaise: it.unitPricePaise,
      }))
      await repository.upsertCart(sessionKey, compactItems)
    }
    res.json(validation)
  })

  // ── Create Authoritative Order + Razorpay Order ──
  app.post('/api/checkout/create-order', checkoutRateLimiter, async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const gw = resolveGateway()
    if (!gw.configured) {
      return res.status(503).json({
        message: 'Razorpay payment gateway credentials are not configured on the server. Add valid RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.',
        code: 'RAZORPAY_NOT_CONFIGURED',
      })
    }

    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const body = req.body || {}
    const customerRaw = body.customer || {}
    const customer = {
      name: String(customerRaw.name || body.name || authUser?.name || '').trim(),
      email: String(customerRaw.email || body.email || authUser?.email || '').trim().toLowerCase(),
      phone: String(customerRaw.phone || body.phone || authUser?.phone || '').trim(),
      company: String(customerRaw.company || body.company || '').trim(),
    }

    if (!customer.name || !EMAIL_REGEX.test(customer.email) || customer.phone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({
        message: 'Valid full name, email address, and phone / WhatsApp number are required for order checkout.',
      })
    }

    const rawItems = Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : body.productId
        ? [{ productId: body.productId, packageId: body.packageId || body.packageName || '', requirements: body.requirements || '' }]
        : []

    if (rawItems.length === 0) {
      return res.status(400).json({ message: 'At least one product and package must be selected for checkout.' })
    }

    const { validItems, invalidItems, pricingSummary } = await validateRequestedItems(rawItems)
    if (invalidItems.length > 0) {
      return res.status(400).json({
        message: invalidItems[0].reason || 'One or more selected products or package tiers are invalid.',
        invalidItems,
      })
    }

    if (!pricingSummary.totalPaise || pricingSummary.totalPaise < 100) {
      return res.status(400).json({ message: 'Order total must be at least ₹1.00 to initiate Razorpay checkout.' })
    }

    const topRequirements = String(body.requirements || customerRaw.requirements || '').trim()
    const requiresProjectBrief = validItems.some((it) => it.requireRequirements && !it.requirements)
    if (requiresProjectBrief && !topRequirements) {
      return res.status(400).json({ message: 'This product requires brief project requirements before checkout.' })
    }

    const cartSessionKey = resolveCartSessionKey(req, authUser)

    // Retry existing pending/failed order if caller passes retryOrderId (prevents duplicate paid orders)
    if (body.retryOrderId) {
      const existing = await repository.getProductOrderById(String(body.retryOrderId), { includeAccessToken: true })
      if (!existing) return res.status(404).json({ message: 'Original order not found for retry.' })
      if (!isOrderAuthorized(req, authUser, existing, body.orderToken)) {
        return res.status(403).json({ message: 'Not authorized to retry payment for this order.' })
      }
      if (existing.paymentStatus === 'paid') {
        return res.status(409).json({ message: 'This order is already paid and confirmed.', order: stripAccessToken(existing) })
      }
      try {
        const retryRzpOrder = await gw.client.orders.create({
          amount: existing.pricingSummary.totalPaise,
          currency: 'INR',
          receipt: `${existing.orderCode}_R${Date.now().toString().slice(-4)}`,
          notes: {
            internalOrderId: existing.id,
            orderCode: existing.orderCode,
            customerEmail: existing.customer.email,
          },
        })
        const refreshed = await repository.attachRazorpayRetryOrder(existing.id, retryRzpOrder.id)
        return res.json({
          order: stripAccessToken(refreshed),
          accessToken: refreshed.accessToken,
          razorpayOrder: {
            id: retryRzpOrder.id,
            amount: retryRzpOrder.amount,
            currency: retryRzpOrder.currency,
            keyId: gw.keyId,
          },
        })
      } catch (err) {
        return res.status(502).json({ message: err?.error?.description || err?.message || 'Could not re-initialize Razorpay order.' })
      }
    }

    // Create DB order first or prepare orderCode so Razorpay receipt references our canonical order
    const draftOrder = await repository.createProductOrder({
      userId: authUser?.id || null,
      cartSessionKey: cartSessionKey || null,
      customer,
      items: validItems,
      pricingSummary,
      requirements: topRequirements,
      paymentStatus: 'pending_payment',
      orderStatus: 'Pending Payment',
    })

    try {
      const rzpOrder = await gw.client.orders.create({
        amount: pricingSummary.totalPaise,
        currency: 'INR',
        receipt: draftOrder.orderCode,
        notes: {
          internalOrderId: draftOrder.id,
          orderCode: draftOrder.orderCode,
          customerEmail: customer.email,
          packages: validItems.map((i) => `${i.productSlug}:${i.packageId}`).join(',').slice(0, 240),
        },
      })
      const boundOrder = await repository.attachRazorpayRetryOrder(draftOrder.id, rzpOrder.id)
      return res.status(201).json({
        order: stripAccessToken(boundOrder),
        accessToken: boundOrder.accessToken,
        razorpayOrder: {
          id: rzpOrder.id,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          keyId: gw.keyId,
        },
      })
    } catch (err) {
      await repository.markProductOrderFailed({
        orderId: draftOrder.id,
        reason: err?.error?.description || err?.message || 'Razorpay order creation failed',
      }).catch(() => {})
      return res.status(502).json({
        message: err?.error?.description || err?.message || 'Failed to create Razorpay payment order.',
      })
    }
  })

  // ── Verify Razorpay Payment Signature + Fetch Authoritative Payment Status ──
  app.post('/api/checkout/verify-payment', checkoutRateLimiter, async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const gw = resolveGateway()
    if (!gw.configured) {
      return res.status(503).json({ message: 'Razorpay payment verification is not configured on this server.' })
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, orderToken } = req.body || {}
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Missing Razorpay verification parameters.' })
    }

    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const dbOrder = orderId
      ? await repository.getProductOrderById(String(orderId), { includeAccessToken: true })
      : await repository.getProductOrderByRazorpayOrderId(String(razorpay_order_id), { includeAccessToken: true })

    if (!dbOrder) {
      return res.status(404).json({ message: 'Order record not found for verification.' })
    }

    if (orderId && orderToken && dbOrder.accessToken && !isOrderAuthorized(req, authUser, dbOrder, orderToken)) {
      return res.status(403).json({ message: 'Order access token mismatch.' })
    }

    if (dbOrder.razorpayOrderId && dbOrder.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: 'Razorpay order ID does not match the database order.' })
    }

    const expectedSignature = crypto
      .createHmac('sha256', gw.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (!timingSafeHexEqual(expectedSignature, razorpay_signature)) {
      await repository.markProductOrderFailed({
        orderId: dbOrder.id,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        reason: 'Razorpay payment signature verification failed.',
      })
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' })
    }

    // Fetch authoritative payment state and amount from Razorpay API
    let paymentInfo
    try {
      paymentInfo = await gw.client.payments.fetch(razorpay_payment_id)
    } catch (err) {
      return res.status(502).json({
        success: false,
        message: err?.error?.description || err?.message || 'Unable to confirm payment status with Razorpay.',
      })
    }

    if (!paymentInfo || (paymentInfo.order_id && paymentInfo.order_id !== dbOrder.razorpayOrderId)) {
      return res.status(400).json({ success: false, message: 'Razorpay payment order mismatch.' })
    }

    const expectedPaise = Number(dbOrder.pricingSummary?.totalPaise) || 0
    if (Number(paymentInfo.amount) !== expectedPaise || String(paymentInfo.currency || 'INR').toUpperCase() !== 'INR') {
      return res.status(400).json({
        success: false,
        message: 'Verified payment amount or currency does not match the server order total.',
      })
    }

    if (paymentInfo.status === 'authorized' && typeof gw.client.payments.capture === 'function') {
      try {
        paymentInfo = await gw.client.payments.capture(razorpay_payment_id, expectedPaise, 'INR')
      } catch (capErr) {
        return res.status(400).json({
          success: false,
          message: capErr?.error?.description || 'Authorized payment could not be captured.',
        })
      }
    }

    if (!['captured', 'authorized'].includes(paymentInfo.status)) {
      await repository.markProductOrderFailed({
        orderId: dbOrder.id,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        reason: paymentInfo.error_description || `Payment status is ${paymentInfo.status}`,
      })
      return res.status(400).json({
        success: false,
        message: paymentInfo.error_description || `Payment was not completed (${paymentInfo.status}).`,
      })
    }

    const { order: finalizedOrder, invoice } = await finalizeVerifiedOrder({
      order: dbOrder,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      signatureVerified: true,
      verifiedVia: 'checkout_signature',
    })

    return res.json({
      success: true,
      order: stripAccessToken(finalizedOrder),
      accessToken: finalizedOrder?.accessToken || dbOrder.accessToken,
      invoice,
    })
  })

  // ── Record Failed / Cancelled Checkout Attempt ──
  app.post('/api/checkout/payment-failed', checkoutRateLimiter, async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const { orderId, razorpay_order_id, razorpay_payment_id, reason, orderToken } = req.body || {}
    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const dbOrder = orderId
      ? await repository.getProductOrderById(String(orderId), { includeAccessToken: true })
      : await repository.getProductOrderByRazorpayOrderId(String(razorpay_order_id), { includeAccessToken: true })

    if (!dbOrder) return res.status(404).json({ message: 'Order not found.' })
    if (!isOrderAuthorized(req, authUser, dbOrder, orderToken)) {
      return res.status(403).json({ message: 'Not authorized to update this order.' })
    }
    if (dbOrder.paymentStatus === 'paid') {
      return res.json({ order: stripAccessToken(dbOrder) })
    }
    const updated = await repository.markProductOrderFailed({
      orderId: dbOrder.id,
      razorpayOrderId: razorpay_order_id || dbOrder.razorpayOrderId,
      razorpayPaymentId: razorpay_payment_id || '',
      reason: reason || 'Checkout cancelled or payment declined',
    })
    return res.json({ order: updated })
  })

  // ── Raw-Body Idempotent Razorpay Webhook Handler ──
  app.post('/api/webhooks/razorpay', async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const gw = resolveGateway()
    if (!gw.webhookSecret) {
      return res.status(503).json({ message: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.' })
    }

    const receivedSig = String(req.headers['x-razorpay-signature'] || '').trim()
    const rawBody = Buffer.isBuffer(req.rawBody)
      ? req.rawBody
      : Buffer.isBuffer(req.body)
        ? req.body
        : null

    if (!receivedSig || !rawBody) {
      return res.status(400).json({ message: 'Missing webhook signature or raw payload.' })
    }

    const expectedSig = crypto
      .createHmac('sha256', gw.webhookSecret)
      .update(rawBody)
      .digest('hex')

    if (!timingSafeHexEqual(expectedSig, receivedSig)) {
      return res.status(400).json({ message: 'Invalid Razorpay webhook signature.' })
    }

    let event
    try {
      event = JSON.parse(rawBody.toString('utf8'))
    } catch {
      return res.status(400).json({ message: 'Invalid JSON webhook body.' })
    }

    const eventName = String(event?.event || '')
    const payEntity = event?.payload?.payment?.entity || null
    const ordEntity = event?.payload?.order?.entity || null
    const refEntity = event?.payload?.refund?.entity || null
    const headerEventId = String(req.headers['x-razorpay-event-id'] || '').trim()
    const fallbackEntityId = refEntity?.id || payEntity?.id || ordEntity?.id || crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 16)
    const eventKey = headerEventId || `${eventName}:${fallbackEntityId}`

    const { duplicate } = await repository.recordWebhookEventOnce(eventKey, {
      eventName,
      entityId: fallbackEntityId,
    })
    if (duplicate) {
      return res.json({ received: true, duplicate: true })
    }

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const rzpOrderId = payEntity?.order_id || ordEntity?.id || ''
      const rzpPaymentId = payEntity?.id || ''
      if (rzpOrderId) {
        const order = await repository.getProductOrderByRazorpayOrderId(rzpOrderId, { includeAccessToken: true })
        if (order) {
          const paidPaise = Number(payEntity?.amount ?? ordEntity?.amount_paid ?? ordEntity?.amount ?? 0)
          const paidCurrency = String(payEntity?.currency || ordEntity?.currency || 'INR').toUpperCase()
          if (paidPaise === Number(order.pricingSummary?.totalPaise) && paidCurrency === 'INR') {
            await finalizeVerifiedOrder({
              order,
              razorpayOrderId: rzpOrderId,
              razorpayPaymentId: rzpPaymentId,
              signatureVerified: true,
              verifiedVia: `webhook:${eventName}`,
            })
          }
        }
      }
    } else if (eventName === 'payment.failed') {
      const rzpOrderId = payEntity?.order_id || ''
      if (rzpOrderId) {
        await repository.markProductOrderFailed({
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: payEntity?.id || '',
          reason: payEntity?.error_description || payEntity?.error_reason || 'Webhook: payment.failed',
        })
      }
    } else if (eventName === 'refund.processed' || eventName === 'refund.created') {
      const refundId = refEntity?.id || ''
      const rzpPaymentId = refEntity?.payment_id || payEntity?.id || ''
      if (rzpPaymentId) {
        await repository.recordProductOrderRefund({
          razorpayPaymentId: rzpPaymentId,
          refundRecord: {
            refundId,
            amountPaise: Number(refEntity?.amount) || 0,
            status: refEntity?.status || 'processed',
            reason: refEntity?.notes?.reason || 'Razorpay webhook refund',
            at: new Date().toISOString(),
          },
        })
      }
    }

    return res.json({ received: true, duplicate: false })
  })

  // ── Orders Listing & Secure Order Lookup ──
  app.get('/api/orders', requireAuth, async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    if (req.user.role === 'team' && req.query.scope !== 'mine') {
      const orders = await repository.getProductOrders({
        paymentStatus: req.query.paymentStatus,
        orderStatus: req.query.orderStatus,
        search: req.query.search,
        fromDate: req.query.fromDate,
        toDate: req.query.toDate,
      })
      return res.json({ orders })
    }
    const orders = await repository.getProductOrders({
      userId: req.user.id,
      customerEmail: req.user.email,
      paymentStatus: req.query.paymentStatus,
      orderStatus: req.query.orderStatus,
    })
    return res.json({ orders })
  })

  app.get('/api/orders/:orderId', async (req, res) => {
    if (!repository) return res.status(503).json({ message: 'Database unavailable.' })
    const authUser = optionalUserFromReq ? await optionalUserFromReq(req) : null
    const order = await repository.getProductOrderById(req.params.orderId, { includeAccessToken: true })
    if (!order) return res.status(404).json({ message: 'Order not found.' })
    if (!isOrderAuthorized(req, authUser, order)) {
      return res.status(authUser ? 403 : 401).json({ message: 'Not authorized to view this order.' })
    }
    return res.json({ order: stripAccessToken(order) })
  })

  // ── Admin Order Status, Notes & Refunds ──
  app.patch('/api/admin/orders/:orderId', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const updated = await repository.updateProductOrderAdmin(req.params.orderId, req.body || {})
    if (!updated) return res.status(404).json({ message: 'Order not found.' })
    await repository.logAudit?.({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'update_product_order',
      targetType: 'product_order',
      targetId: updated.id,
      summary: `Updated ${updated.orderCode} status to ${updated.orderStatus}`,
    }).catch(() => {})
    return res.json({ order: updated })
  })

  app.post('/api/admin/orders/:orderId/refund', requireAuth, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' })
    const gw = resolveGateway()
    const order = await repository.getProductOrderById(req.params.orderId, { includeAccessToken: false })
    if (!order) return res.status(404).json({ message: 'Order not found.' })
    if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'partially_refunded') {
      return res.status(400).json({ message: 'Only paid orders can be refunded.' })
    }
    if (!gw.configured || !order.razorpayPaymentId) {
      return res.status(503).json({ message: 'Razorpay gateway or payment ID missing for automated refund.' })
    }
    const maxPaise = Number(order.pricingSummary?.totalPaise) || 0
    const reqPaise = req.body?.amountPaise ? Math.min(maxPaise, Math.round(Number(req.body.amountPaise))) : maxPaise
    if (reqPaise <= 0) return res.status(400).json({ message: 'Invalid refund amount.' })

    try {
      const rzpRefund = await gw.client.payments.refund(order.razorpayPaymentId, {
        amount: reqPaise,
        notes: {
          orderCode: order.orderCode,
          reason: String(req.body?.reason || 'Admin initiated refund').slice(0, 200),
          actorId: req.user.id,
        },
      })
      const updated = await repository.recordProductOrderRefund({
        orderId: order.id,
        razorpayPaymentId: order.razorpayPaymentId,
        refundRecord: {
          refundId: rzpRefund.id,
          amountPaise: Number(rzpRefund.amount) || reqPaise,
          status: rzpRefund.status || 'processed',
          reason: String(req.body?.reason || 'Admin initiated refund'),
          at: new Date().toISOString(),
        },
      })
      await repository.logAudit?.({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'refund_product_order',
        targetType: 'product_order',
        targetId: order.id,
        summary: `Issued refund ${rzpRefund.id} on ${order.orderCode}`,
      }).catch(() => {})
      return res.json({ order: updated, refund: rzpRefund })
    } catch (err) {
      return res.status(502).json({ message: err?.error?.description || err?.message || 'Razorpay refund failed.' })
    }
  })
}
