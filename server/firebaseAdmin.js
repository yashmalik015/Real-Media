/**
 * Firebase & Google ID Token verification — strict cryptographic verification.
 * Never trusts unsigned or unverified JWT payloads.
 */
import crypto from 'node:crypto';
import admin from 'firebase-admin';

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'assetsweber-db57d';
const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const GOOGLE_OAUTH_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
const privateKey = rawPrivateKey
  ? rawPrivateKey
      .trim()
      .replace(/^["']|["']$/g, '')
      .replace(/\\n/g, '\n')
  : null;

let appInstance = null;
let firebaseCertCache = { keys: null, expiresAt: 0 };
let googleJwksCache = { keys: null, expiresAt: 0 };

function hasServiceAccountCert() {
  return Boolean(FIREBASE_PROJECT_ID && clientEmail && privateKey);
}

function getAdminApp() {
  if (appInstance) return appInstance;
  const apps = admin.apps || [];
  if (apps.length > 0) {
    appInstance = apps[0];
    return appInstance;
  }

  if (hasServiceAccountCert()) {
    try {
      appInstance = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: FIREBASE_PROJECT_ID,
          clientEmail,
          privateKey,
        }),
      });
    } catch (err) {
      console.error('[FirebaseAdmin] Service account init error:', err.message);
    }
  }
  return appInstance;
}

function decodeBase64UrlJson(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
}

function decodeBase64UrlBuffer(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  return Buffer.from(padded, 'base64');
}

function parseCacheMaxAge(cacheControl = '') {
  const match = String(cacheControl).match(/max-age=(\d+)/i);
  const seconds = match ? parseInt(match[1], 10) : 300;
  return Date.now() + Math.max(seconds, 60) * 1000;
}

async function fetchFirebasePublicKeys() {
  if (firebaseCertCache.keys && Date.now() < firebaseCertCache.expiresAt) {
    return firebaseCertCache.keys;
  }
  const res = await fetch(FIREBASE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase public certificates (HTTP ${res.status}).`);
  }
  const certs = await res.json();
  firebaseCertCache = {
    keys: certs,
    expiresAt: parseCacheMaxAge(res.headers.get('cache-control')),
  };
  return certs;
}

async function fetchGoogleOAuthJwks() {
  if (googleJwksCache.keys && Date.now() < googleJwksCache.expiresAt) {
    return googleJwksCache.keys;
  }
  const res = await fetch(GOOGLE_OAUTH_JWKS_URL);
  if (!res.ok) {
    throw new Error(`Unable to fetch Google OAuth JWKs (HTTP ${res.status}).`);
  }
  const data = await res.json();
  const map = {};
  for (const jwk of data.keys || []) {
    if (jwk.kid) {
      map[jwk.kid] = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    }
  }
  googleJwksCache = {
    keys: map,
    expiresAt: parseCacheMaxAge(res.headers.get('cache-control')),
  };
  return map;
}

/**
 * Cryptographically verify an RS256 JWT (Firebase Auth or Google Sign-In ID token)
 * against Google public keys / certificates with strict claim checks.
 */
export async function verifyIdTokenWithKeys(idToken, keyResolver = null) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('ID token is required.');
  }
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT token format.');
  }

  const [headerSeg, payloadSeg, sigSeg] = parts;
  let header;
  let claims;
  try {
    header = decodeBase64UrlJson(headerSeg);
    claims = decodeBase64UrlJson(payloadSeg);
  } catch {
    throw new Error('Malformed JWT header or payload.');
  }

  if (header?.alg !== 'RS256' || !header?.kid) {
    throw new Error('Unsupported or missing JWT signing algorithm / key ID.');
  }

  const iss = String(claims?.iss || '');
  const firebaseIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  const isFirebaseToken = iss === firebaseIss;
  const isGoogleOAuthToken = iss === 'https://accounts.google.com' || iss === 'accounts.google.com';

  if (!isFirebaseToken && !isGoogleOAuthToken) {
    throw new Error(`Untrusted token issuer: ${iss || 'missing'}`);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('ID token has expired.');
  }
  if (typeof claims.iat !== 'number' || claims.iat > nowSec + 300) {
    throw new Error('ID token issued-at timestamp is invalid.');
  }
  if (claims.auth_time !== undefined && Number(claims.auth_time) > nowSec + 300) {
    throw new Error('ID token auth_time timestamp is invalid.');
  }

  if (isFirebaseToken) {
    if (claims.aud !== FIREBASE_PROJECT_ID) {
      throw new Error('ID token audience does not match Firebase project.');
    }
  } else {
    const allowedGoogleAudiences = [
      process.env.GOOGLE_AUTH_CLIENT_ID,
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_DRIVE_CLIENT_ID,
    ].filter(Boolean);
    if (!allowedGoogleAudiences.length || !allowedGoogleAudiences.includes(claims.aud)) {
      throw new Error('Google ID token audience is not authorized.');
    }
  }

  const sub = String(claims.sub || claims.user_id || '').trim();
  if (!sub || sub.length > 128) {
    throw new Error('ID token subject is missing.');
  }

  let publicKey = null;
  if (typeof keyResolver === 'function') {
    publicKey = await keyResolver(header.kid, iss);
  } else if (isFirebaseToken) {
    const certs = await fetchFirebasePublicKeys();
    publicKey = certs[header.kid] || null;
  } else {
    const jwks = await fetchGoogleOAuthJwks();
    publicKey = jwks[header.kid] || null;
  }

  if (!publicKey) {
    throw new Error(`Public signing key not found for kid="${header.kid}".`);
  }

  const signature = decodeBase64UrlBuffer(sigSeg);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();

  if (!verifier.verify(publicKey, signature)) {
    throw new Error('Invalid ID token cryptographic signature.');
  }

  const email = String(claims.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('ID token does not include an email address.');
  }
  if (claims.email_verified !== true) {
    throw new Error('Google account email is not verified.');
  }

  return {
    uid: sub,
    email,
    emailVerified: true,
    name: claims.name || claims.displayName || email.split('@')[0],
    picture: claims.picture || '',
    issuer: iss,
    audience: claims.aud,
    expiresAt: claims.exp,
  };
}

/**
 * Verify a Firebase or Google ID token on the backend with full signature,
 * issuer, audience, expiration, and email_verified checks.
 */
export async function verifyIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('ID token is required.');
  }

  const app = getAdminApp();
  if (app && hasServiceAccountCert()) {
    const decoded = await admin.auth(app).verifyIdToken(idToken, true);
    const email = String(decoded.email || '').trim().toLowerCase();
    if (!email || decoded.email_verified !== true) {
      throw new Error('Google account email must be verified.');
    }
    return {
      uid: decoded.uid,
      email,
      emailVerified: true,
      name: decoded.name || decoded.displayName || email.split('@')[0],
      picture: decoded.picture || '',
      issuer: decoded.iss,
      audience: decoded.aud,
      expiresAt: decoded.exp,
    };
  }

  return verifyIdTokenWithKeys(idToken);
}

export default admin;
