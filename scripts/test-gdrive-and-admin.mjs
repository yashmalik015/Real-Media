import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import multer from 'multer';

// Ensure test environment vars before importing app modules
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-assetsweber-suite-32bytes';
process.env.ADMIN_EMAILS = 'yashumalik015@gmail.com,yashmalik015@gmail.com';
process.env.TEAM_ACCESS_ID = '1234567890';
process.env.TEAM_ACCESS_PASSWORD = 'test-team-password';
process.env.FIREBASE_PROJECT_ID = 'assetsweber-db57d';

const tmpUploads = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-test-uploads-'));
process.env.UPLOADS_DIR = tmpUploads;

// Spin up in-memory MongoDB BEFORE importing database.js (reads MONGODB_URI at module load? Wait: let's import dynamically after setting URI!)
const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongod.getUri();
process.env.MONGODB_DB = 'assetsweber_test';

const { createDatabase, id, now } = await import('../server/database.js');
const { verifyIdTokenWithKeys } = await import('../server/firebaseAdmin.js');
const { isAdminEmail } = await import('../server/utils/adminAllowlist.js');
const { decryptSecret, encryptSecret, isEncryptedSecret } = await import('../server/utils/cryptoSecrets.js');
const { extractGoogleDriveLinkInfo, registerDriveConfigLoader, setDriveRuntimeConfig } = await import('../server/googleDrive.js');
const { uploadFile, uploadsDirectory } = await import('../server/fileStorage.js');
const { migrateLegacyProductVideos } = await import('../server/utils/migrateProductVideos.js');
const { verifyJwt } = await import('../server/middleware/auth.js');
const { signAccessToken } = await import('../server/utils/jwt.js');
const { registerV2Routes } = await import('../server/v2Routes.js');

// RSA test keypair to test strict RS256 cryptographic signature checks
const { privateKey: rsaPriv, publicKey: rsaPub } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
});
const rsaPubPem = rsaPub.export({ type: 'pkcs1', format: 'pem' });

function signFakeFirebaseJwt(claims, { kid = 'test-kid-1', alg = 'RS256' } = {}) {
  const header = Buffer.from(JSON.stringify({ alg, typ: 'JWT', kid })).toString('base64url');
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  signer.end();
  const sig = signer.sign(rsaPriv).toString('base64url');
  return `${header}.${payload}.${sig}`;
}

// Install mock Google APIs fetch interceptor so Drive OAuth/upload/metadata/Range streaming are tested deterministically
const sampleVideoBytes = crypto.randomBytes(4096); // 4 KB synthetic MP4 payload
const largeVideoBytes = crypto.randomBytes(5 * 1024 * 1024); // 5 MiB MP4 for fast-start chunk windowing tests
const fakeThumbBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]); // minimal JPEG header bytes
const createdFolders = [];
const fetchMetrics = { oauthTokenHits: 0, driveMediaHits: 0 };
const driveStore = new Map([
  [
    'validDriveVideoFileId123',
    {
      id: 'validDriveVideoFileId123',
      name: 'demo-verified.mp4',
      mimeType: 'video/mp4',
      size: String(sampleVideoBytes.length),
      trashed: false,
      capabilities: { canDownload: true },
      webViewLink: 'https://drive.google.com/file/d/validDriveVideoFileId123/view',
      thumbnailLink: 'https://drive.google.com/thumbnail?id=validDriveVideoFileId123',
      resourceKey: 'rk_test_999',
      bytes: sampleVideoBytes,
    },
  ],
  [
    'largeDriveVideoFileId456',
    {
      id: 'largeDriveVideoFileId456',
      name: 'large-faststart.mp4',
      mimeType: 'video/mp4',
      size: String(largeVideoBytes.length),
      trashed: false,
      capabilities: { canDownload: true },
      webViewLink: 'https://drive.google.com/file/d/largeDriveVideoFileId456/view',
      thumbnailLink: 'https://drive.google.com/thumbnail?id=largeDriveVideoFileId456',
      bytes: largeVideoBytes,
    },
  ],
  [
    'nonVideoFileId123456',
    {
      id: 'nonVideoFileId123456',
      name: 'notes.txt',
      mimeType: 'text/plain',
      size: '128',
      trashed: false,
      capabilities: { canDownload: true },
      bytes: Buffer.from('not a video'),
    },
  ],
]);

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const strUrl = String(url);

  // Drive thumbnail mock
  if (strUrl.startsWith('https://drive.google.com/thumbnail?id=')) {
    return new Response(fakeThumbBytes, {
      status: 200,
      headers: { 'content-type': 'image/jpeg' },
    });
  }

  // Firebase X.509 public certs endpoint
  if (strUrl.startsWith('https://www.googleapis.com/robot/v1/metadata/x509/')) {
    return new Response(JSON.stringify({ 'test-kid-1': rsaPubPem }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'cache-control': 'max-age=300' },
    });
  }

  // Google OAuth token endpoint (code exchange + refresh_token)
  if (strUrl === 'https://oauth2.googleapis.com/token') {
    fetchMetrics.oauthTokenHits += 1;
    return new Response(
      JSON.stringify({
        access_token: 'mock-access-token-secret-123',
        refresh_token: '1//mock-refresh-token-secret-xyz',
        expires_in: 3600,
        token_type: 'Bearer',
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }

  if (strUrl === 'https://www.googleapis.com/oauth2/v2/userinfo') {
    return new Response(JSON.stringify({ email: 'yashumalik015@gmail.com' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  if (strUrl.startsWith('https://www.googleapis.com/drive/v3/about')) {
    return new Response(
      JSON.stringify({ user: { emailAddress: 'yashumalik015@gmail.com', displayName: 'Yashu Malik' } }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }

  // Drive resumable upload init
  if (strUrl.startsWith('https://www.googleapis.com/upload/drive/v3/files')) {
    const meta = JSON.parse(init.body || '{}');
    const sessionId = `sess_${Date.now()}`;
    return new Response('', {
      status: 200,
      headers: {
        location: `https://www.googleapis.com/upload/mock-session/${sessionId}?name=${encodeURIComponent(meta.name || 'video.mp4')}`,
      },
    });
  }

  // Drive resumable upload PUT chunk
  if (strUrl.startsWith('https://www.googleapis.com/upload/mock-session/')) {
    const parsed = new URL(strUrl);
    const fname = parsed.searchParams.get('name') || 'video.mp4';
    const bodyBuf = Buffer.isBuffer(init.body) ? init.body : Buffer.from(init.body || '');
    const newFileId = `uploadedDriveFile_${crypto.randomBytes(6).toString('hex')}`;
    driveStore.set(newFileId, {
      id: newFileId,
      name: fname,
      mimeType: 'video/mp4',
      size: String(bodyBuf.length),
      trashed: false,
      capabilities: { canDownload: true },
      webViewLink: `https://drive.google.com/file/d/${newFileId}/view`,
      thumbnailLink: `https://drive.google.com/thumbnail?id=${newFileId}`,
      bytes: bodyBuf,
    });
    return new Response(
      JSON.stringify({
        id: newFileId,
        name: fname,
        mimeType: 'video/mp4',
        size: String(bodyBuf.length),
        webViewLink: `https://drive.google.com/file/d/${newFileId}/view`,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }

  // Drive folder list / create
  if (strUrl.startsWith('https://www.googleapis.com/drive/v3/files?q=')) {
    return new Response(JSON.stringify({ files: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (strUrl.startsWith('https://www.googleapis.com/drive/v3/files?fields=id')) {
    const body = JSON.parse(init.body || '{}');
    const folderId = `fld_${createdFolders.length + 1}`;
    createdFolders.push({ id: folderId, name: body.name, parents: body.parents || [] });
    return new Response(JSON.stringify({ id: folderId }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  // Drive file metadata & ?alt=media stream
  if (strUrl.startsWith('https://www.googleapis.com/drive/v3/files/')) {
    const u = new URL(strUrl);
    const fileId = decodeURIComponent(u.pathname.split('/').pop());
    if (fileId === 'inaccessibleFileId123') {
      return new Response(JSON.stringify({ error: { message: 'Forbidden' } }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      });
    }
    const rec = driveStore.get(fileId);
    if (!rec) {
      return new Response(JSON.stringify({ error: { message: 'File not found' } }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (u.searchParams.get('alt') === 'media') {
      fetchMetrics.driveMediaHits += 1;
      const rangeHeader = init.headers?.Range || init.headers?.range || '';
      const total = rec.bytes.length;
      if (rangeHeader) {
        const m = String(rangeHeader).match(/^bytes=(\d+)-(\d*)$/i);
        if (!m) {
          return new Response('', {
            status: 416,
            headers: { 'content-range': `bytes */${total}` },
          });
        }
        const start = Number(m[1]);
        const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (start >= total || start > end) {
          return new Response('', {
            status: 416,
            headers: { 'content-range': `bytes */${total}` },
          });
        }
        const slice = rec.bytes.subarray(start, end + 1);
        return new Response(slice, {
          status: 206,
          headers: {
            'content-type': rec.mimeType,
            'content-length': String(slice.length),
            'content-range': `bytes ${start}-${end}/${total}`,
            'accept-ranges': 'bytes',
          },
        });
      }
      return new Response(rec.bytes, {
        status: 200,
        headers: {
          'content-type': rec.mimeType,
          'content-length': String(total),
          'accept-ranges': 'bytes',
        },
      });
    }
    return new Response(
      JSON.stringify({
        id: rec.id,
        name: rec.name,
        mimeType: rec.mimeType,
        size: rec.size,
        trashed: false,
        capabilities: rec.capabilities,
        webViewLink: rec.webViewLink,
        thumbnailLink: rec.thumbnailLink,
        resourceKey: rec.resourceKey || '',
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }

  return originalFetch(url, init);
};

// Bootstrap Express app with real repository + registerV2Routes
const repository = await createDatabase();
const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
const upload = multer({ dest: path.join(tmpUploads, 'multer') });

async function createSessionResponse(user) {
  const role = isAdminEmail(user.email) ? 'team' : user.role;
  const accessToken = signAccessToken({ sub: user.id, role, email: user.email });
  return { accessToken, refreshToken: 'test-refresh', user: { ...user, role } };
}

registerV2Routes(app, {
  repository,
  v2: repository.v2,
  upload,
  requireAuth: verifyJwt,
  hashPassword: (p) => p,
  verifyPassword: () => true,
  createSessionResponse,
  uploadFile,
  TEAM_ACCESS_ID: process.env.TEAM_ACCESS_ID,
  TEAM_ACCESS_PASSWORD: process.env.TEAM_ACCESS_PASSWORD,
  JWT_SECRET: process.env.JWT_SECRET,
  jwt,
  io: { emit: () => {} },
});

const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await repository.client.close();
  await mongod.stop();
  fs.rmSync(tmpUploads, { recursive: true, force: true });
});

test('1. Secret encryption at rest & DB Drive config round-trip', async () => {
  const cipher = encryptSecret('1//my-secret-refresh-token');
  assert.ok(isEncryptedSecret(cipher));
  assert.ok(!cipher.includes('my-secret-refresh-token'));
  assert.equal(decryptSecret(cipher), '1//my-secret-refresh-token');

  const saved = await repository.saveDriveIntegration({
    clientId: '182103444451-test.apps.googleusercontent.com',
    clientSecret: 'GOCSPX-test-secret',
    refreshToken: '1//mock-refresh-token-secret-xyz',
    rootName: 'Assets Weber',
    connectedEmail: 'yashumalik015@gmail.com',
  });
  setDriveRuntimeConfig(saved);

  const rawDoc = await repository.client
    .db(process.env.MONGODB_DB)
    .collection('site_settings')
    .findOne({ id: 'gdrive_integration' });
  assert.ok(isEncryptedSecret(rawDoc.refresh_token));
  assert.ok(isEncryptedSecret(rawDoc.client_secret));

  const readBack = await repository.getDriveIntegration();
  assert.equal(readBack.refreshToken, '1//mock-refresh-token-secret-xyz');
  assert.equal(readBack.clientSecret, 'GOCSPX-test-secret');
});

test('2. Strict cryptographic ID token verification & Google Admin login (yashumalik015@gmail.com)', async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const validAdminToken = signFakeFirebaseJwt({
    iss: 'https://securetoken.google.com/assetsweber-db57d',
    aud: 'assetsweber-db57d',
    sub: 'google-uid-yashu',
    email: 'YashuMalik015@gmail.com',
    email_verified: true,
    name: 'Yashu Malik',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  // Cryptographic helper rejects tampered / expired / unverified email
  const verified = await verifyIdTokenWithKeys(validAdminToken, () => rsaPubPem);
  assert.equal(verified.email, 'yashumalik015@gmail.com');

  const unverifiedEmailToken = signFakeFirebaseJwt({
    iss: 'https://securetoken.google.com/assetsweber-db57d',
    aud: 'assetsweber-db57d',
    sub: 'uid-2',
    email: 'yashumalik015@gmail.com',
    email_verified: false,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  await assert.rejects(() => verifyIdTokenWithKeys(unverifiedEmailToken, () => rsaPubPem), /verified/i);

  const expiredToken = signFakeFirebaseJwt({
    iss: 'https://securetoken.google.com/assetsweber-db57d',
    aud: 'assetsweber-db57d',
    sub: 'uid-3',
    email: 'yashumalik015@gmail.com',
    email_verified: true,
    iat: nowSec - 1000,
    exp: nowSec - 10,
  });
  await assert.rejects(() => verifyIdTokenWithKeys(expiredToken, () => rsaPubPem), /expired/i);

  const tamperedParts = validAdminToken.split('.');
  const fakePayload = Buffer.from(
    JSON.stringify({
      iss: 'https://securetoken.google.com/assetsweber-db57d',
      aud: 'assetsweber-db57d',
      sub: 'attacker',
      email: 'yashumalik015@gmail.com',
      email_verified: true,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  ).toString('base64url');
  await assert.rejects(
    () => verifyIdTokenWithKeys(`${tamperedParts[0]}.${fakePayload}.${tamperedParts[2]}`, () => rsaPubPem),
    /signature/i
  );

  // Reject unverified googleId body spoofing
  const spoofRes = await originalFetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ googleId: 'fake-id', email: 'yashumalik015@gmail.com' }),
  });
  assert.equal(spoofRes.status, 400);

  // Legitimate verified Google login for yashumalik015@gmail.com grants persistent team admin role
  const loginRes = await originalFetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: validAdminToken }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.user.role, 'team');
  assert.equal(loginData.user.email, 'yashumalik015@gmail.com');

  const dbUser = await repository.findUserByEmail('yashumalik015@gmail.com');
  assert.equal(dbUser.role, 'team');

  // Ordinary non-admin user gets 403 on admin APIs
  const normalToken = signFakeFirebaseJwt({
    iss: 'https://securetoken.google.com/assetsweber-db57d',
    aud: 'assetsweber-db57d',
    sub: 'google-uid-user',
    email: 'ordinary.student@example.com',
    email_verified: true,
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  const userLoginRes = await originalFetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: normalToken }),
  });
  const userLoginData = await userLoginRes.json();
  assert.equal(userLoginData.user.role, 'learner');

  const forbiddenRes = await originalFetch(`${baseUrl}/api/admin/products/video-audit`, {
    headers: { Authorization: `Bearer ${userLoginData.accessToken}` },
  });
  assert.equal(forbiddenRes.status, 403);

  globalThis.__adminToken = loginData.accessToken;
});

test('3. OAuth CSRF state protection & Drive link validation (including resourceKey)', async () => {
  const adminToken = globalThis.__adminToken;

  const cbHealthRes = await originalFetch(`${baseUrl}/api/storage/drive/callback/health`, {
    headers: { 'x-forwarded-host': 'www.assetsweber.com', 'x-forwarded-proto': 'http' },
  });
  assert.equal(cbHealthRes.status, 200);
  const cbHealthData = await cbHealthRes.json();
  assert.equal(cbHealthData.effectiveRedirectUri, 'https://assetsweber.com/api/storage/drive/callback');

  const authUrlRes = await originalFetch(`${baseUrl}/api/storage/drive/auth-url`, {
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'x-forwarded-host': 'www.assetsweber.com',
      'x-forwarded-proto': 'https',
    },
  });
  assert.equal(authUrlRes.status, 200);
  const authUrlData = await authUrlRes.json();
  assert.equal(authUrlData.redirectUri, 'https://assetsweber.com/api/storage/drive/callback');
  assert.equal(
    new URL(authUrlData.url).searchParams.get('redirect_uri'),
    'https://assetsweber.com/api/storage/drive/callback'
  );
  assert.ok(authUrlData.url.includes('access_type=offline'));
  assert.ok(authUrlData.url.includes('drive.file'));

  // Verify strict cookie security attributes
  const setCookieHeader = authUrlRes.headers.get('set-cookie') || '';
  assert.ok(setCookieHeader.includes('aw_drive_oauth_session='));
  assert.ok(/httponly/i.test(setCookieHeader));
  assert.ok(/samesite=lax/i.test(setCookieHeader));
  assert.ok(/path=\//i.test(setCookieHeader));
  assert.ok(/secure/i.test(setCookieHeader));

  // Extract browser session cookie value cleanly (strip Domain/Secure for local HTTP test fetch)
  const sessionCookie = setCookieHeader.match(/aw_drive_oauth_session=([^;]+)/)?.[0] || '';
  assert.ok(sessionCookie);
  const stateParam = new URL(authUrlData.url).searchParams.get('state');

  // 1) Reject tampered state
  const badCbRes = await originalFetch(`${baseUrl}/api/storage/drive/callback?code=abc&state=tampered`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(badCbRes.status, 400);

  // 2) Reject missing browser session cookie (even with valid state)
  const missingCookieCbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode1&state=${encodeURIComponent(stateParam)}`
  );
  assert.equal(missingCookieCbRes.status, 400);

  // 3) Reject different browser session trying to use another browser's state (fresh unconsumed state!)
  const hijackInitRes = await originalFetch(`${baseUrl}/api/storage/drive/auth-url`, {
    headers: { Authorization: `Bearer ${adminToken}`, Cookie: sessionCookie },
  });
  const hijackState = new URL((await hijackInitRes.json()).url).searchParams.get('state');
  const hijackCbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode1&state=${encodeURIComponent(hijackState)}`,
    { headers: { Cookie: 'aw_drive_oauth_session=000000000000000000000000000000000000000000000000' } }
  );
  assert.equal(hijackCbRes.status, 400);
  const hijackHtml = await hijackCbRes.text();
  assert.ok(hijackHtml.includes('session validation failed'));

  // 3b) Reject expired state record in DB
  const expiredNonce = crypto.randomBytes(32).toString('hex');
  const expiredJwt = jwt.sign({ purpose: 'drive_oauth', nonce: expiredNonce }, process.env.JWT_SECRET, { expiresIn: '10m' });
  await repository.createOAuthState({
    nonce: expiredNonce,
    purpose: 'drive_oauth',
    redirectUri: 'https://assetsweber.com/api/storage/drive/callback',
    browserSidHash: crypto.createHash('sha256').update(sessionCookie.split('=')[1]).digest('hex'),
    ttlMs: -5000,
  });
  const expCbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode_exp&state=${encodeURIComponent(expiredJwt)}`,
    { headers: { Cookie: sessionCookie } }
  );
  assert.equal(expCbRes.status, 400);

  // 4) Start a second OAuth tab in the SAME browser session — must NOT invalidate Tab 1, and both complete cleanly!
  const tab1Res = await originalFetch(`${baseUrl}/api/storage/drive/auth-url`, {
    headers: { Authorization: `Bearer ${adminToken}`, Cookie: sessionCookie },
  });
  assert.equal(tab1Res.status, 200);
  const tab1State = new URL((await tab1Res.json()).url).searchParams.get('state');

  const tab2Res = await originalFetch(`${baseUrl}/api/storage/drive/auth-url`, {
    headers: { Authorization: `Bearer ${adminToken}`, Cookie: sessionCookie },
  });
  assert.equal(tab2Res.status, 200);
  const tab2State = new URL((await tab2Res.json()).url).searchParams.get('state');

  const tab1CbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode1&state=${encodeURIComponent(tab1State)}`,
    { headers: { Cookie: sessionCookie } }
  );
  assert.equal(tab1CbRes.status, 200);

  const tab2CbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode2&state=${encodeURIComponent(tab2State)}`,
    { headers: { Cookie: sessionCookie } }
  );
  assert.equal(tab2CbRes.status, 200);

  // 5) Replaying consumed state must fail
  const replayCbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode1&state=${encodeURIComponent(tab1State)}`,
    { headers: { Cookie: sessionCookie } }
  );
  assert.equal(replayCbRes.status, 400);

  // 6) Duplicate cookie header (e.g. stale + fresh) still matches valid session securely
  const dupTabRes = await originalFetch(`${baseUrl}/api/storage/drive/auth-url`, {
    headers: { Authorization: `Bearer ${adminToken}`, Cookie: sessionCookie },
  });
  const dupState = new URL((await dupTabRes.json()).url).searchParams.get('state');
  const dupCbRes = await originalFetch(
    `${baseUrl}/api/storage/drive/callback?code=authcode3&state=${encodeURIComponent(dupState)}`,
    { headers: { Cookie: `aw_drive_oauth_session=staleoldcookievalue; ${sessionCookie}` } }
  );
  assert.equal(dupCbRes.status, 200);

  // Extract Drive fileId & resourceKey across sharing URL variants
  assert.deepEqual(
    extractGoogleDriveLinkInfo('https://drive.google.com/file/d/validDriveVideoFileId123/view?usp=sharing&resourcekey=rk_test_999'),
    { fileId: 'validDriveVideoFileId123', resourceKey: 'rk_test_999' }
  );
  assert.deepEqual(
    extractGoogleDriveLinkInfo('https://drive.google.com/open?id=validDriveVideoFileId123&resourcekey=rk_test_999'),
    { fileId: 'validDriveVideoFileId123', resourceKey: 'rk_test_999' }
  );

  // Validate accessible Drive video
  const okLinkRes = await originalFetch(`${baseUrl}/api/storage/gdrive/validate-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ url: 'https://drive.google.com/file/d/validDriveVideoFileId123/view?resourcekey=rk_test_999' }),
  });
  assert.equal(okLinkRes.status, 200);
  const okLinkData = await okLinkRes.json();
  assert.equal(okLinkData.fileId, 'validDriveVideoFileId123');
  assert.equal(okLinkData.mimeType, 'video/mp4');

  // Reject inaccessible / forbidden Drive video
  const forbiddenLinkRes = await originalFetch(`${baseUrl}/api/storage/gdrive/validate-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ url: 'https://drive.google.com/file/d/inaccessibleFileId123/view' }),
  });
  assert.equal(forbiddenLinkRes.status, 403);

  // Reject non-video Drive file
  const nonVidRes = await originalFetch(`${baseUrl}/api/storage/gdrive/validate-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ url: 'https://drive.google.com/file/d/nonVideoFileId123456/view' }),
  });
  assert.equal(nonVidRes.status, 422);
});

test('4. Chunked Drive video upload (Assets Weber / Products / Demo Videos), no local storage, & HTTP Range streaming', async () => {
  const adminToken = globalThis.__adminToken;

  // Reject invalid file extension
  const badFd = new FormData();
  badFd.append('chunk', new Blob([Buffer.from('bad')]), 'malware.exe');
  badFd.append('uploadId', 'up_bad_1');
  badFd.append('chunkIndex', '0');
  badFd.append('totalChunks', '1');
  badFd.append('filename', 'malware.exe');
  badFd.append('folder', 'Products/Demo Videos');
  const badUploadRes = await originalFetch(`${baseUrl}/api/upload/chunk`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: badFd,
  });
  assert.equal(badUploadRes.status, 400);

  // Upload real MP4 bytes in 2 chunks to Google Drive folder hierarchy
  createdFolders.length = 0;
  const uploadId = `up_vid_${Date.now()}`;
  const mid = Math.floor(sampleVideoBytes.length / 2);
  const parts = [sampleVideoBytes.subarray(0, mid), sampleVideoBytes.subarray(mid)];

  let finalUploadData = null;
  for (let i = 0; i < parts.length; i++) {
    const fd = new FormData();
    fd.append('chunk', new Blob([parts[i]], { type: 'video/mp4' }), 'Landing Demo.mp4');
    fd.append('uploadId', uploadId);
    fd.append('chunkIndex', String(i));
    fd.append('totalChunks', String(parts.length));
    fd.append('filename', 'Landing Demo.mp4');
    fd.append('folder', 'Products/Demo Videos');
    const upRes = await originalFetch(`${baseUrl}/api/upload/chunk`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd,
    });
    assert.equal(upRes.status, 200);
    finalUploadData = await upRes.json();
  }

  assert.equal(finalUploadData.done, true);
  assert.equal(finalUploadData.storageProvider, 'gdrive');
  assert.ok(finalUploadData.fileId.startsWith('uploadedDriveFile_'));
  assert.deepEqual(
    createdFolders.map((f) => f.name),
    ['Assets Weber', 'Products', 'Demo Videos']
  );

  // Verify zero persistent files written under local uploads/products/videos
  const localProdVideos = path.join(uploadsDirectory(), 'products', 'videos');
  const remainingFiles = fs.existsSync(localProdVideos) ? fs.readdirSync(localProdVideos) : [];
  assert.equal(remainingFiles.length, 0);

  // Create product with uploaded Drive video ID; verify canonical stream URL saved in DB
  const createFd = new FormData();
  createFd.append('name', 'AW Stream Test Product');
  createFd.append('division', 'software');
  createFd.append('category', 'Websites & Web Applications');
  createFd.append('pricingType', 'fixed');
  createFd.append('price', '6000');
  createFd.append('driveFileId', finalUploadData.fileId);
  createFd.append('videoUrl', finalUploadData.url);

  const createRes = await originalFetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: createFd,
  });
  assert.equal(createRes.status, 201);
  const { product } = await createRes.json();
  assert.equal(product.videoStorageProvider, 'gdrive');
  assert.equal(product.driveFileId, finalUploadData.fileId);
  assert.equal(product.videoStatus, 'ready');
  assert.equal(product.videoUrl, `/api/products/${encodeURIComponent(product.id)}/demo-video/stream`);

  // Reject saving a legacy local /uploads/ path
  const legacyRejectFd = new FormData();
  legacyRejectFd.append('name', 'Legacy Reject');
  legacyRejectFd.append('videoUrl', '/uploads/products/videos/old.mp4');
  const legacyRejectRes = await originalFetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: legacyRejectFd,
  });
  assert.equal(legacyRejectRes.status, 400);

  // Test streaming endpoint: full GET (200), Range GET (206), invalid Range (416), HEAD (200/206)
  const fullStreamRes = await originalFetch(`${baseUrl}${product.videoUrl}`);
  assert.equal(fullStreamRes.status, 200);
  assert.equal(fullStreamRes.headers.get('accept-ranges'), 'bytes');
  assert.equal(fullStreamRes.headers.get('content-type'), 'video/mp4');
  const fullBody = Buffer.from(await fullStreamRes.arrayBuffer());
  assert.ok(fullBody.equals(sampleVideoBytes));

  const rangeRes = await originalFetch(`${baseUrl}${product.videoUrl}`, {
    headers: { Range: 'bytes=0-1023' },
  });
  assert.equal(rangeRes.status, 206);
  assert.equal(rangeRes.headers.get('content-range'), `bytes 0-1023/${sampleVideoBytes.length}`);
  assert.equal(rangeRes.headers.get('content-length'), '1024');
  const rangeBody = Buffer.from(await rangeRes.arrayBuffer());
  assert.ok(rangeBody.equals(sampleVideoBytes.subarray(0, 1024)));

  const badRangeRes = await originalFetch(`${baseUrl}${product.videoUrl}`, {
    headers: { Range: 'bytes=999999-1000500' },
  });
  assert.equal(badRangeRes.status, 416);

  const headRes = await originalFetch(`${baseUrl}${product.videoUrl}`, {
    method: 'HEAD',
    headers: { Range: 'bytes=0-1023' },
  });
  assert.equal(headRes.status, 206);
  assert.equal(headRes.headers.get('content-range'), `bytes 0-1023/${sampleVideoBytes.length}`);
});

test('5. Legacy product video migration (existing file migrates & cleans local disk; missing file marked cleanly)', async () => {
  const localDir = path.join(uploadsDirectory(), 'products', 'videos');
  fs.mkdirSync(localDir, { recursive: true });
  const existingLocalFile = path.join(localDir, 'legacy-exists.mp4');
  fs.writeFileSync(existingLocalFile, sampleVideoBytes);

  const pExisting = await repository.createProduct({
    id: id('prod'),
    name: 'Legacy Present Product',
    slug: 'legacy-present-product',
    division: 'software',
    price: '9999',
    videoUrl: '/uploads/products/videos/legacy-exists.mp4',
  });

  const pMissing = await repository.createProduct({
    id: id('prod'),
    name: 'Legacy Missing Product',
    slug: 'legacy-missing-product',
    division: 'software',
    price: '6000',
    videoUrl: '/uploads/products/videos/deleted-on-hostinger.mp4',
  });

  const rep = await migrateLegacyProductVideos(repository, uploadsDirectory());
  assert.equal(rep.migrated.length, 1);
  assert.equal(rep.migrated[0].id, pExisting.id);
  assert.equal(rep.markedMissing.length, 1);
  assert.equal(rep.markedMissing[0].id, pMissing.id);

  // Old local file removed after Drive verification
  assert.equal(fs.existsSync(existingLocalFile), false);

  const updatedExisting = await repository.productById(pExisting.id);
  assert.equal(updatedExisting.videoStorageProvider, 'gdrive');
  assert.equal(updatedExisting.videoStatus, 'ready');
  assert.ok(updatedExisting.driveFileId.startsWith('uploadedDriveFile_'));
  assert.equal(updatedExisting.price, '9999');

  const updatedMissing = await repository.productById(pMissing.id);
  assert.equal(updatedMissing.videoStatus, 'missing_legacy');
  assert.equal(updatedMissing.videoUrl, '');
  assert.equal(updatedMissing.videoLegacyUrl, '/uploads/products/videos/deleted-on-hostinger.mp4');
  assert.equal(updatedMissing.price, '6000');

  const missingStreamRes = await originalFetch(`${baseUrl}/api/products/${encodeURIComponent(pMissing.id)}/demo-video/stream`);
  assert.equal(missingStreamRes.status, 404);
  const missingBody = await missingStreamRes.json();
  assert.equal(missingBody.code, 'VIDEO_MISSING_REUPLOAD');
});

test('6. Cross-worker DB auto-sync, public playback, 2 MiB Range windowing, token/chunk caching, & thumbnail proxy', async () => {
  registerDriveConfigLoader(() => repository.getDriveIntegration());

  const pLarge = await repository.createProduct({
    id: id('prod'),
    name: 'Fast Start Showcase',
    slug: 'fast-start-showcase',
    division: 'software',
    publishStatus: 'published',
    published: true,
    price: '12000',
    videoStorageProvider: 'gdrive',
    driveFileId: 'largeDriveVideoFileId456',
    driveMimeType: 'video/mp4',
    driveFileSize: largeVideoBytes.length,
    videoStatus: 'ready',
    videoUrl: '/api/products/fast-start-showcase/demo-video/stream',
  });

  // Simulate another Hostinger worker process (empty runtimeDriveConfig in memory) receiving an anonymous customer request
  setDriveRuntimeConfig(null);
  const tokenHitsBefore = fetchMetrics.oauthTokenHits;

  const anonRes1 = await originalFetch(`${baseUrl}/api/products/${encodeURIComponent(pLarge.id)}/demo-video/stream`, {
    headers: { Range: 'bytes=0-' },
  });
  assert.equal(anonRes1.status, 206);
  // Open-ended bytes=0- is cleanly windowed to 2 MiB for fast start
  const twoMb = 2 * 1024 * 1024;
  assert.equal(anonRes1.headers.get('content-range'), `bytes 0-${twoMb - 1}/${largeVideoBytes.length}`);
  assert.equal(anonRes1.headers.get('content-length'), String(twoMb));
  assert.ok((anonRes1.headers.get('cache-control') || '').includes('public'));
  const chunk1Body = Buffer.from(await anonRes1.arrayBuffer());
  assert.ok(chunk1Body.equals(largeVideoBytes.subarray(0, twoMb)));

  const tokenHitsAfterFirst = fetchMetrics.oauthTokenHits;
  const mediaHitsAfterFirst = fetchMetrics.driveMediaHits;
  assert.ok(tokenHitsAfterFirst > tokenHitsBefore);

  // Repeat identical open-ended request from another public visitor — served from LRU chunk cache + cached OAuth token (0 upstream calls!)
  const anonRes2 = await originalFetch(`${baseUrl}/api/products/${encodeURIComponent(pLarge.id)}/demo-video/stream`, {
    headers: { Range: 'bytes=0-' },
  });
  assert.equal(anonRes2.status, 206);
  assert.equal(fetchMetrics.oauthTokenHits, tokenHitsAfterFirst);
  assert.equal(fetchMetrics.driveMediaHits, mediaHitsAfterFirst);

  // Verify anonymous thumbnail proxy works without 403
  const thumbRes = await originalFetch(`${baseUrl}/api/products/${encodeURIComponent(pLarge.id)}/thumbnail`);
  assert.equal(thumbRes.status, 200);
  assert.equal(thumbRes.headers.get('content-type'), 'image/jpeg');
  assert.ok((thumbRes.headers.get('cache-control') || '').includes('public'));

  // Verify public alias /api/public/products/:slug/demo-video (HEAD + GET Range)
  const aliasHead = await originalFetch(`${baseUrl}/api/public/products/fast-start-showcase/demo-video`, {
    method: 'HEAD',
  });
  assert.equal(aliasHead.status, 200);
  assert.equal(aliasHead.headers.get('accept-ranges'), 'bytes');

  const aliasRange = await originalFetch(`${baseUrl}/api/public/products/fast-start-showcase/demo-video`, {
    headers: { Range: 'bytes=0-1023' },
  });
  assert.equal(aliasRange.status, 206);
  const aliasBytes = Buffer.from(await aliasRange.arrayBuffer());
  assert.ok(aliasBytes.equals(largeVideoBytes.subarray(0, 1024)));
});

test('7. Admin package tier edits persist to both pricing.packages and plans via PUT /api/products/:id', async () => {
  const adminToken = globalThis.__adminToken;
  // Seed a product whose pricing was previously corrupted with a numeric '0' key (from legacy array wrapping)
  const pkgProd = await repository.createProduct({
    id: id('prod'),
    name: 'Editable Package Product',
    slug: 'editable-package-product',
    division: 'software',
    publishStatus: 'published',
    published: true,
    pricing: {
      type: 'fixed',
      currency: 'INR',
      currentPrice: 6000,
      packages: [
        { name: 'Basic', price: '₹14,999', description: 'Old desc', features: ['Old feat'] },
        { name: 'Professional', price: '₹24,999', description: 'Old pro', features: ['Pro feat'] },
      ],
      0: { type: 'fixed', currentPrice: 9999, packages: [{ name: 'Corrupt', price: '₹1' }] },
    },
    plans: [
      { name: 'Basic', price: '₹14,999', description: 'Old desc', features: ['Old feat'] },
    ],
  });

  // Update packages + price using FormData just like ProductsManager.jsx
  const fd = new FormData();
  fd.append('name', 'Editable Package Product');
  fd.append('pricingType', 'starting_from');
  fd.append('price', '12000');
  const updatedPackages = [
    { name: 'Starter', price: '₹9,999', description: 'Updated starter', features: ['Custom Hero', 'SEO'] },
    { name: 'Growth', price: '₹19,999', description: 'Updated growth', features: ['Multi Page', 'Motion'] },
    { name: 'Scale', price: '₹49,999', description: 'Full suite', features: ['CRM', 'Priority Support'] },
  ];
  fd.append(
    'pricing',
    JSON.stringify({
      type: 'starting_from',
      currency: 'INR',
      currentPrice: 12000,
      originalPrice: 18000,
      billingCycle: 'one_time',
      gstNote: 'Exclusive of 18% GST',
      packages: updatedPackages,
    })
  );
  fd.append('plans', JSON.stringify(updatedPackages));

  const putRes = await originalFetch(`${baseUrl}/api/products/${encodeURIComponent(pkgProd.id)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: fd,
  });
  assert.equal(putRes.status, 200);
  const putBody = await putRes.json();

  assert.equal(Array.isArray(putBody.product.pricing), false);
  assert.equal(putBody.product.pricing['0'], undefined);
  assert.equal(putBody.product.pricing.type, 'starting_from');
  assert.equal(putBody.product.pricing.currentPrice, 12000);
  assert.equal(putBody.product.pricing.packages.length, 3);
  assert.deepEqual(
    putBody.product.pricing.packages.map((p) => ({ name: p.name, price: p.price, priceInr: p.priceInr, description: p.description, features: p.features })),
    [
      { name: 'Starter', price: '₹9,999', priceInr: 9999, description: 'Updated starter', features: ['Custom Hero', 'SEO'] },
      { name: 'Growth', price: '₹19,999', priceInr: 19999, description: 'Updated growth', features: ['Multi Page', 'Motion'] },
      { name: 'Scale', price: '₹49,999', priceInr: 49999, description: 'Full suite', features: ['CRM', 'Priority Support'] },
    ]
  );
  assert.deepEqual(putBody.product.plans, putBody.product.pricing.packages);

  // Re-fetch via public endpoint to confirm persistence in MongoDB
  const getRes = await originalFetch(`${baseUrl}/api/products/editable-package-product`);
  assert.equal(getRes.status, 200);
  const getBody = await getRes.json();
  assert.deepEqual(getBody.product.pricing.packages, putBody.product.pricing.packages);
  assert.deepEqual(getBody.product.plans, putBody.product.pricing.packages);
  assert.equal(getBody.product.price, '12000');
});
