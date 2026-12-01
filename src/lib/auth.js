// Admin login: one password (Cloudflare secret ADMIN_PASSWORD), stateless signed session cookie.
const enc = new TextEncoder();
export const COOKIE = 'jm_admin';
const WEEK = 7 * 24 * 3600;

async function key(password) {
  return crypto.subtle.importKey('raw', enc.encode(`jm-session:${password}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);

export async function checkPassword(given, password) {
  if (!password || typeof given !== 'string') return false;
  // compare hashes so the comparison time doesn't depend on where the strings differ
  const [a, b] = await Promise.all([given, password].map((s) => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function makeSession(password, now = Date.now()) {
  const exp = Math.floor(now / 1000) + WEEK;
  const sig = await crypto.subtle.sign('HMAC', await key(password), enc.encode(String(exp)));
  return `${exp}.${hex(sig)}`;
}

export async function validSession(token, password, now = Date.now()) {
  if (!password || !token) return false;
  const [exp, sig] = String(token).split('.');
  if (!/^\d+$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig ?? '')) return false;
  if (Number(exp) * 1000 < now) return false;
  return crypto.subtle.verify('HMAC', await key(password), unhex(sig), enc.encode(exp));
}

export function sessionCookie(token, secure = true) {
  return `${COOKIE}=${token}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${WEEK}${secure ? '; Secure' : ''}`;
}
export const clearCookie = `${COOKIE}=; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=0`;

export function readCookie(request) {
  return request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1] ?? null;
}

// Forms are only accepted from our own pages (blocks cross-site form posts).
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return origin !== null && origin === new URL(request.url).origin;
}
