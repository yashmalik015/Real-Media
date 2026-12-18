import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-ecommerce-jwt-secret-32-chars-min';
process.env.ADMIN_EMAILS = 'yashumalik015@gmail.com';
process.env.RAZORPAY_KEY_ID = 'rzp_test_AssetsWeber123';
process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_assetsweber_xyz987';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_rzp_webhook_secret_abc456';

const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongod.getUri();
process.env.MONGODB_DB = 'assetsweber_ecommerce_test';

const { createDatabase, id } = await import('../server/database.js');
const { registerCommerceRoutes } = await import('../server/commerceRoutes.js');
const { signAccessToken } = await import('../server/utils/jwt.js');
const {
  calculateProductLinePricing,
  calculateCartTotals,
  normalizePackages,
} = await import('../shared/pricingCalculator.js');

const repository = await createDatabase();

// Stateful Mock Razorpay SDK Client
const rzpState = {
  orders: new Map(),
  payments: new Map(),
  refunds: new Map(),
};

const mockRazorpayClient = {
  orders: {
    create: async ({ amount, currency = 'INR', receipt, notes = {} }) => {
      const oid = `order_mock_${crypto.randomBytes(6).toString('hex')}`;
      const rec = {
        id: oid,
        amount: Number(amount),
        currency,
        receipt,
        notes,
        status: 'created',
      };
      rzpState.orders.set(oid, rec);
      return rec;
    },
  },
  payments: {
    fetch: async (paymentId) => {
      const p = rzpState.payments.get(paymentId);
      if (!p) {
        const err = new Error('Payment not found');
        err.error = { description: 'Payment ID not found' };
        throw err;
      }
      return p;
    },
    capture: async (paymentId, amount, currency = 'INR') => {
      const p = rzpState.payments.get(paymentId);
      if (!p) throw new Error('Payment not found');
      p.status = 'captured';
      p.amount = amount;
      p.currency = currency;
      return p;
    },
    refund: async (paymentId, { amount, notes = {} } = {}) => {
      const p = rzpState.payments.get(paymentId);
      if (!p) throw new Error('Payment not found');
      const rid = `rfnd_mock_${crypto.randomBytes(5).toString('hex')}`;
      const rec = {
        id: rid,
        payment_id: paymentId,
        amount: Number(amount) || p.amount,
        currency: 'INR',
        status: 'processed',
        notes,
      };
      rzpState.refunds.set(rid, rec);
      return rec;
    },
  },
};

const app = express();
app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(cookieParser());

const authFromReq = async (req) => {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return await repository.findUserById(payload.sub);
  } catch {
    return null;
  }
};

const requireAuth = async (req, res, next) => {
  const user = await authFromReq(req);
  if (!user) return res.status(401).json({ message: 'Authentication required.' });
  req.user = user;
  next();
};

registerCommerceRoutes(app, {
  repository,
  requireAuth,
  optionalUserFromReq: authFromReq,
  getRazorpayClient: () => mockRazorpayClient,
  getRazorpayCredentials: () => ({
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  }),
  createRateLimiter: () => (_req, _res, next) => next(),
});

const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

// Seed users & products
const adminUser = await repository.insertUser({
  id: id('usr'),
  role: 'team',
  name: 'Yashu Malik',
  email: 'yashumalik015@gmail.com',
  phone: '+919416085060',
});
const customerA = await repository.insertUser({
  id: id('usr'),
  role: 'client',
  name: 'Customer A',
  email: 'custA@example.com',
  phone: '+919800000001',
});
const customerB = await repository.insertUser({
  id: id('usr'),
  role: 'client',
  name: 'Customer B',
  email: 'custB@example.com',
  phone: '+919800000002',
});

const adminToken = signAccessToken({ sub: adminUser.id, role: 'team', email: adminUser.email });
const tokenA = signAccessToken({ sub: customerA.id, role: 'client', email: customerA.email });
const tokenB = signAccessToken({ sub: customerB.id, role: 'client', email: customerB.email });

const landingProduct = await repository.createProduct({
  id: id('prod'),
  slug: 'aw-landing-ecom-test',
  name: 'Landing Page',
  division: 'software',
  category: 'Websites & Web Applications',
  publishStatus: 'published',
  published: true,
  pricing: {
    type: 'fixed',
    currency: 'INR',
    currentPrice: 5999,
    gstNote: 'Exclusive of 18% GST',
    taxConfig: { mode: 'exclusive', ratePercent: 18, note: 'Exclusive of 18% GST' },
    packages: [
      { id: 'pkg_basic', name: 'Basic', priceInr: 5999, price: '₹5,999', description: 'Starter page', features: ['1 Custom Page'], active: true },
      { id: 'pkg_professional', name: 'Professional', priceInr: 9999, price: '₹9,999', description: 'Multi section', features: ['Motion UI', 'SEO'], active: true },
      { id: 'pkg_enterprise', name: 'Enterprise', priceInr: 11999, price: '₹11,999', description: 'Full funnel', features: ['CRM Sync', '3D Visuals'], active: true },
      { id: 'pkg_hidden', name: 'Legacy Tier', priceInr: 2000, price: '₹2,000', active: false },
    ],
  },
});

const inclusiveProduct = await repository.createProduct({
  id: id('prod'),
  slug: 'aw-seo-pack',
  name: 'SEO Pack',
  division: 'software',
  category: 'Websites & Web Applications',
  publishStatus: 'published',
  published: true,
  pricing: {
    type: 'fixed',
    currency: 'INR',
    currentPrice: 11800,
    gstNote: 'Inclusive of 18% GST',
    taxConfig: { mode: 'inclusive', ratePercent: 18, note: 'Inclusive of 18% GST' },
    packages: [
      { id: 'pkg_standard', name: 'Standard', priceInr: 11800, price: '₹11,800', features: ['Technical Audit'], active: true },
    ],
  },
});

const exemptProduct = await repository.createProduct({
  id: id('prod'),
  slug: 'aw-exempt-tool',
  name: 'Exempt Audit',
  division: 'software',
  publishStatus: 'published',
  published: true,
  pricing: {
    type: 'fixed',
    currency: 'INR',
    currentPrice: 4000,
    gstNote: 'GST Exempt',
    taxConfig: { mode: 'exempt', ratePercent: 0, note: 'GST Exempt' },
  },
});

const draftProduct = await repository.createProduct({
  id: id('prod'),
  slug: 'aw-draft-secret',
  name: 'Draft Product',
  division: 'software',
  publishStatus: 'draft',
  published: false,
  pricing: { type: 'fixed', currentPrice: 5000 },
});

function signCheckoutResponse(rzpOrderId, rzpPaymentId) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${rzpOrderId}|${rzpPaymentId}`)
    .digest('hex');
}

function signWebhookPayload(rawJson) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawJson)
    .digest('hex');
}

test.after(async () => {
  try { server.closeAllConnections?.(); } catch {}
  await new Promise((resolve) => server.close(resolve));
  await mongod.stop();
  setTimeout(() => process.exit(0), 50).unref();
});

test('A. Dynamic package pricing & integer-paise GST calculations (Basic / Pro / Enterprise / Inclusive / Exempt)', async () => {
  const activePkgs = normalizePackages(landingProduct, { includeInactive: false });
  assert.equal(activePkgs.length, 3);
  assert.ok(!activePkgs.some((p) => p.id === 'pkg_hidden'));

  const basic = calculateProductLinePricing(landingProduct, 'pkg_basic');
  assert.equal(basic.packageId, 'pkg_basic');
  assert.equal(basic.unitPricePaise, 599900);
  assert.equal(basic.taxPaise, 107982); // ₹1,079.82
  assert.equal(basic.totalPaise, 707882); // ₹7,078.82
  assert.equal(basic.formatted.total, '₹7,078.82');

  const pro = calculateProductLinePricing(landingProduct, 'pkg_professional');
  assert.equal(pro.packageId, 'pkg_professional');
  assert.equal(pro.unitPricePaise, 999900);
  assert.equal(pro.taxPaise, 179982);
  assert.equal(pro.totalPaise, 1179882);
  assert.equal(pro.formatted.total, '₹11,798.82');

  const ent = calculateProductLinePricing(landingProduct, 'pkg_enterprise');
  assert.equal(ent.packageId, 'pkg_enterprise');
  assert.equal(ent.unitPricePaise, 1199900);
  assert.equal(ent.taxPaise, 215982);
  assert.equal(ent.totalPaise, 1415882);
  assert.equal(ent.formatted.total, '₹14,158.82');

  const incl = calculateProductLinePricing(inclusiveProduct, 'pkg_standard');
  assert.equal(incl.subtotalPaise, 1000000);
  assert.equal(incl.taxPaise, 180000);
  assert.equal(incl.totalPaise, 1180000);

  const exempt = calculateProductLinePricing(exemptProduct, '');
  assert.equal(exempt.taxPaise, 0);
  assert.equal(exempt.totalPaise, 400000);

  const inactive = calculateProductLinePricing(landingProduct, 'pkg_hidden');
  assert.equal(inactive.isPurchasable, false);

  const combined = calculateCartTotals([pro, incl]);
  assert.equal(combined.totalPaise, 1179882 + 1180000);
});

test('B. Cart server persistence, price-change detection, unpublished product & invalid package rejection', async () => {
  const sessionHeader = 'guest_sess_1234567890';
  // Save cart with tampered price expectations (should detect priceChanged & compute server prices)
  const saveRes = await fetch(`${baseUrl}/api/cart`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-cart-session': sessionHeader },
    body: JSON.stringify({
      items: [
        { productId: landingProduct.id, packageId: 'pkg_basic', expectedUnitPricePaise: 100 }, // tampered client price!
        { productId: inclusiveProduct.id, packageId: 'pkg_standard' },
        { productId: draftProduct.id, packageId: 'base' }, // draft product should be rejected
        { productId: landingProduct.id, packageId: 'pkg_nonexistent' }, // invalid package should be rejected
      ],
    }),
  });
  assert.equal(saveRes.status, 200);
  const saved = await saveRes.json();
  assert.equal(saved.validItems.length, 2);
  assert.equal(saved.invalidItems.length, 2);
  assert.equal(saved.priceChanged, true);
  assert.equal(saved.pricingSummary.totalPaise, 707882 + 1180000);

  // Reload persisted cart across refresh
  const getRes = await fetch(`${baseUrl}/api/cart`, {
    headers: { 'x-cart-session': sessionHeader },
  });
  assert.equal(getRes.status, 200);
  const loaded = await getRes.json();
  assert.equal(loaded.validItems.length, 2);
  assert.equal(loaded.validItems[0].packageName, 'Basic');
  assert.equal(loaded.validItems[0].unitPricePaise, 599900);
});

test('C & D. Security (tamper defense, IDOR protection), Checkout create -> fail -> retry -> verify -> webhook idempotency -> refund', async () => {
  // 1. Public config never leaks secret
  const cfgRes = await fetch(`${baseUrl}/api/checkout/config`);
  assert.equal(cfgRes.status, 200);
  const cfg = await cfgRes.json();
  assert.equal(cfg.configured, true);
  assert.equal(cfg.keyId, process.env.RAZORPAY_KEY_ID);
  assert.equal(cfg.keySecret, undefined);
  assert.equal(cfg.webhookSecret, undefined);

  // 2. Tampering: attacker passes price: 1, totalPaise: 100 for Professional (₹9,999 + 18% GST = 1179882 paise)
  const createRes = await fetch(`${baseUrl}/api/checkout/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      items: [
        {
          productId: landingProduct.id,
          packageId: 'pkg_professional',
          unitPriceInr: 1,
          lineTotalPaise: 100,
        },
      ],
      amount: 100,
      customer: { name: 'Customer A', email: 'custA@example.com', phone: '+919800000001' },
      requirements: 'Build fast launch site',
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.razorpayOrder.amount, 1179882);
  assert.equal(created.order.pricingSummary.totalPaise, 1179882);
  assert.equal(created.order.paymentStatus, 'pending_payment');

  const orderId = created.order.id;
  const orderToken = created.accessToken;
  const firstRzpOrderId = created.razorpayOrder.id;

  // 3. Invalid package ID is rejected
  const badPkgRes = await fetch(`${baseUrl}/api/checkout/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: [{ productId: landingProduct.id, packageId: 'pkg_hidden' }],
      customer: { name: 'Guest', email: 'guest@example.com', phone: '+919811111111' },
    }),
  });
  assert.equal(badPkgRes.status, 400);

  // 4. Access control: Customer B & unauthenticated requests without token cannot read Customer A's order
  const unauthGet = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}`);
  assert.equal(unauthGet.status, 401);
  const otherUserGet = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(otherUserGet.status, 403);
  const guestWithToken = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}?token=${encodeURIComponent(orderToken)}`);
  assert.equal(guestWithToken.status, 200);

  // 5. Forged Razorpay signature is rejected and marks attempt failed (NOT paid)
  const forgedVerify = await fetch(`${baseUrl}/api/checkout/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId,
      orderToken,
      razorpay_order_id: firstRzpOrderId,
      razorpay_payment_id: 'pay_forged_123',
      razorpay_signature: '0000000000000000000000000000000000000000000000000000000000000000',
    }),
  });
  assert.equal(forgedVerify.status, 400);
  const afterFail = await (await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}?token=${encodeURIComponent(orderToken)}`)).json();
  assert.equal(afterFail.order.paymentStatus, 'payment_failed');

  // 6. Retry failed order cleanly reuses same internal order & issues fresh Razorpay order
  const retryRes = await fetch(`${baseUrl}/api/checkout/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      retryOrderId: orderId,
      orderToken,
      items: [{ productId: landingProduct.id, packageId: 'pkg_professional' }],
      customer: { name: 'Customer A', email: 'custA@example.com', phone: '+919800000001' },
    }),
  });
  assert.equal(retryRes.status, 200);
  const retried = await retryRes.json();
  assert.equal(retried.order.id, orderId);
  const retryRzpOrderId = retried.razorpayOrder.id;
  assert.notEqual(retryRzpOrderId, firstRzpOrderId);

  // 7. Complete test payment & verify signature + amount match
  const rzpPaymentId = 'pay_mock_verified_001';
  rzpState.payments.set(rzpPaymentId, {
    id: rzpPaymentId,
    order_id: retryRzpOrderId,
    amount: 1179882,
    currency: 'INR',
    status: 'captured',
  });

  const verifyRes = await fetch(`${baseUrl}/api/checkout/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId,
      orderToken,
      razorpay_order_id: retryRzpOrderId,
      razorpay_payment_id: rzpPaymentId,
      razorpay_signature: signCheckoutResponse(retryRzpOrderId, rzpPaymentId),
    }),
  });
  assert.equal(verifyRes.status, 200);
  const verified = await verifyRes.json();
  assert.equal(verified.success, true);
  assert.equal(verified.order.paymentStatus, 'paid');
  assert.equal(verified.order.orderStatus, 'Paid');
  assert.equal(verified.order.razorpaySignatureVerified, true);

  // 8. Retrying an already-paid order is rejected with 409 (prevents duplicate paid orders)
  const dupRetry = await fetch(`${baseUrl}/api/checkout/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      retryOrderId: orderId,
      orderToken,
      items: [{ productId: landingProduct.id, packageId: 'pkg_professional' }],
      customer: { name: 'Customer A', email: 'custA@example.com', phone: '+919800000001' },
    }),
  });
  assert.equal(dupRetry.status, 409);

  // 9. Immutable snapshot: admin updates product package price AFTER order -> historical order retains ₹9,999 + 18% GST!
  await repository.updateProduct(landingProduct.id, {
    pricing: {
      ...landingProduct.pricing,
      packages: landingProduct.pricing.packages.map((p) =>
        p.id === 'pkg_professional' ? { ...p, priceInr: 14999, price: '₹14,999' } : p
      ),
    },
  });
  const histOrder = await (await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  })).json();
  assert.equal(histOrder.order.items[0].unitPriceInr, 9999);
  assert.equal(histOrder.order.pricingSummary.totalPaise, 1179882);

  // 10. Browser-closed scenario: guest checkout receives raw-body Razorpay webhook payment.captured -> marks paid + idempotent
  const guestOrderRes = await fetch(`${baseUrl}/api/checkout/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: [{ productId: inclusiveProduct.id, packageId: 'pkg_standard' }],
      customer: { name: 'Guest Buyer', email: 'guestbuyer@example.com', phone: '+919822222222' },
    }),
  });
  const guestCreated = await guestOrderRes.json();
  const guestRzpOrderId = guestCreated.razorpayOrder.id;
  const webhookPayload = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_webhook_guest_777',
          order_id: guestRzpOrderId,
          amount: 1180000,
          currency: 'INR',
          status: 'captured',
        },
      },
    },
  });

  // Invalid webhook signature rejected
  const badWh = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': 'deadbeef',
      'x-razorpay-event-id': 'evt_guest_1',
    },
    body: webhookPayload,
  });
  assert.equal(badWh.status, 400);

  // Valid raw-body webhook marks paid
  const okWh1 = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signWebhookPayload(webhookPayload),
      'x-razorpay-event-id': 'evt_guest_1',
    },
    body: webhookPayload,
  });
  assert.equal(okWh1.status, 200);
  assert.equal((await okWh1.json()).duplicate, false);

  const guestFetched = await (await fetch(`${baseUrl}/api/orders/${encodeURIComponent(guestCreated.order.id)}?token=${encodeURIComponent(guestCreated.accessToken)}`)).json();
  assert.equal(guestFetched.order.paymentStatus, 'paid');

  // Repeat delivery of same webhook event is idempotent
  const okWh2 = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signWebhookPayload(webhookPayload),
      'x-razorpay-event-id': 'evt_guest_1',
    },
    body: webhookPayload,
  });
  assert.equal(okWh2.status, 200);
  assert.equal((await okWh2.json()).duplicate, true);

  // 11. Admin status update & refund flow
  const patchRes = await fetch(`${baseUrl}/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ orderStatus: 'In Progress', adminNotes: 'Assigned to lead engineer' }),
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.order.orderStatus, 'In Progress');
  assert.equal(patched.order.adminNotes, 'Assigned to lead engineer');

  const refundRes = await fetch(`${baseUrl}/api/admin/orders/${encodeURIComponent(orderId)}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ reason: 'Test refund verification' }),
  });
  assert.equal(refundRes.status, 200);
  const refunded = await refundRes.json();
  assert.equal(refunded.order.paymentStatus, 'refunded');
  assert.equal(refunded.order.orderStatus, 'Refunded');
});
