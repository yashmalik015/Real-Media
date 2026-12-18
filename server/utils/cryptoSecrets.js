/**
 * Symmetric AES-256-GCM encryption helpers for sensitive secrets stored at rest
 * in the database (such as Google Drive OAuth refresh tokens and client secrets).
 */
import crypto from 'node:crypto';

const PREFIX = 'enc:v1:';

function deriveKey() {
  const rawSecret =
    process.env.DRIVE_TOKEN_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'dev-only-assetsweber-fallback-encryption-key-change-me';
  return crypto.createHash('sha256').update(String(rawSecret)).digest();
}

export function isEncryptedSecret(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

export function encryptSecret(plaintext) {
  const val = String(plaintext || '').trim();
  if (!val) return '';
  if (val.startsWith(PREFIX)) return val;

  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(val, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(stored) {
  const val = String(stored || '').trim();
  if (!val) return '';
  if (!val.startsWith(PREFIX)) {
    // Transparent backward compatibility for pre-existing unencrypted rows
    return val;
  }

  try {
    const parts = val.slice(PREFIX.length).split(':');
    if (parts.length !== 3) return '';
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');

    const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8').trim();
  } catch (err) {
    console.warn('[CryptoSecrets] Failed to decrypt stored secret (key mismatch or corrupted payload):', err.message);
    return '';
  }
}
