/**
 * Server-side administrator email allowlist.
 * Reads ADMIN_EMAILS (comma/semicolon/whitespace separated) and ADMIN_EMAIL
 * dynamically from process.env, normalized to lowercase.
 */

const DEFAULT_ADMIN_EMAILS = ['yashumalik015@gmail.com', 'yashmalik015@gmail.com'];

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function getAdminEmails() {
  const rawList = [
    process.env.ADMIN_EMAILS || '',
    process.env.ADMIN_EMAIL || '',
  ]
    .filter(Boolean)
    .join(',');

  const parsed = rawList
    .split(/[\s,;]+/)
    .map(normalizeEmail)
    .filter(Boolean);

  if (parsed.length > 0) {
    // Always preserve existing default admins unless explicitly removed?
    // Include parsed allowlist plus defaults so legacy admins aren't downgraded unexpectedly
    // unless ADMIN_EMAILS_STRICT=true is set.
    if (process.env.ADMIN_EMAILS_STRICT === 'true') {
      return Array.from(new Set(parsed));
    }
    return Array.from(new Set([...parsed, ...DEFAULT_ADMIN_EMAILS]));
  }

  return [...DEFAULT_ADMIN_EMAILS];
}

export function isAdminEmail(email) {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  return getAdminEmails().includes(clean);
}
