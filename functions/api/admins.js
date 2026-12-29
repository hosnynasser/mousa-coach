import { verifyAdmin, makeHash } from '../_lib/auth.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function onRequestGet({ request, env }) {
  const me = await verifyAdmin(request, env);
  if (!me) return json({ error: 'unauthorized' }, 401);
  const rows = await env.DB.prepare('SELECT id, username, created_at, updated_at FROM admins ORDER BY id').all();
  return json({ me: me.username, admins: rows.results || [] });
}

export async function onRequestPost({ request, env }) {
  const me = await verifyAdmin(request, env);
  if (!me) return json({ error: 'unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || '').trim().slice(0, 40);
  const password = String(body.password || '');
  if (username.length < 3) return json({ error: 'username_short' }, 400);
  if (password.length < 8) return json({ error: 'password_short' }, 400);
  const exists = await env.DB.prepare('SELECT id FROM admins WHERE username = ?').bind(username).first();
  if (exists) return json({ error: 'exists' }, 409);
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO admins (username, password_hash, created_at, updated_at) VALUES (?,?,?,?)')
    .bind(username, await makeHash(password), now, now).run();
  return json({ ok: true, username });
}
