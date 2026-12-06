// Stateless HMAC-SHA256 session tokens + SHA-256 salted password hashing (Web Crypto API)

const enc = new TextEncoder();

function toBase64Url(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function hashPassword(password, salt = 'getpin_guard_v1') {
  const data = enc.encode(`${salt}:${String(password || '')}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toBase64Url(new Uint8Array(digest));
}

async function signHmac(message, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

export function getAuthSecret(env) {
  return env.SESSION_SECRET || env.ADMIN_PASSWORD || 'getpin_ads_guard_default_secret_2026';
}

export function getAdminCredentials(env) {
  return {
    username: (env.ADMIN_USERNAME || 'admin').trim().toLowerCase(),
    password: env.ADMIN_PASSWORD || 'Getpin2026!'
  };
}

export async function createSessionToken(payload, env) {
  const header = toBase64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const body = toBase64Url(enc.encode(JSON.stringify({ ...payload, exp })));
  const sig = await signHmac(`${header}.${body}`, getAuthSecret(env));
  return `${header}.${body}.${sig}`;
}

export async function verifySessionToken(token, env) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = await signHmac(`${header}.${body}`, getAuthSecret(env));
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (!payload || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = req.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)gp_guard_token=([^;]+)/);
  if (m) return decodeURIComponent(m[1]);
  const url = new URL(req.url);
  return url.searchParams.get('token') || '';
}
