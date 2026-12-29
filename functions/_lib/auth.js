const enc = new TextEncoder();
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const ITER = 100000;

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: unb64(salt), iterations, hash: 'SHA-256' }, key, 256);
  return b64(new Uint8Array(bits));
}

export async function makeHash(password) {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = b64(saltBytes);
  return `pbkdf2$${ITER}$${salt}$${await pbkdf2(password, salt, ITER)}`;
}

const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export async function checkHash(password, stored) {
  const [alg, it, salt, hash] = String(stored || '').split('$');
  if (alg !== 'pbkdf2' || !salt || !hash) return false;
  return same(await pbkdf2(password, salt, Number(it) || ITER), hash);
}

// the first admin is seeded from the ADMIN_PASSWORD secret, so the password
// the owner already holds keeps working until he changes it in the panel
export async function ensureSeeded(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM admins').first();
  if ((row && row.n) > 0) return;
  if (!env.ADMIN_PASSWORD) return;
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO admins (username, password_hash, created_at, updated_at) VALUES (?,?,?,?)')
    .bind('admin', await makeHash(env.ADMIN_PASSWORD), now, now).run();
}

export async function verifyAdmin(request, env) {
  const h = request.headers.get('authorization') || '';
  if (!h.startsWith('Bearer ')) return null;
  const raw = h.slice(7);
  const i = raw.indexOf(':');
  const username = i >= 0 ? raw.slice(0, i) : 'admin';
  const password = i >= 0 ? raw.slice(i + 1) : raw;
  if (!username || !password) return null;
  try {
    await ensureSeeded(env);
    const row = await env.DB.prepare('SELECT id, username, password_hash FROM admins WHERE username = ?')
      .bind(username).first();
    if (!row) return null;
    return (await checkHash(password, row.password_hash)) ? { id: row.id, username: row.username } : null;
  } catch {
    // database unavailable: fall back to the original single-password check
    return env.ADMIN_PASSWORD && same(password, env.ADMIN_PASSWORD) ? { id: 0, username: 'admin' } : null;
  }
}
