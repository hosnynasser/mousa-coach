import { verifyAdmin, makeHash } from '../../_lib/auth.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function onRequestPut({ request, env }) {
  const me = await verifyAdmin(request, env);
  if (!me) return json({ error: 'unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const username = body.username ? String(body.username).trim().slice(0, 40) : '';
  const password = body.password ? String(body.password) : '';
  if (!username && !password) return json({ error: 'nothing_to_change' }, 400);
  if (username && username.length < 3) return json({ error: 'username_short' }, 400);
  if (password && password.length < 8) return json({ error: 'password_short' }, 400);
  if (username && username !== me.username) {
    const taken = await env.DB.prepare('SELECT id FROM admins WHERE username = ?').bind(username).first();
    if (taken) return json({ error: 'exists' }, 409);
  }
  const now = new Date().toISOString();
  if (username && password) {
    await env.DB.prepare('UPDATE admins SET username = ?, password_hash = ?, updated_at = ? WHERE id = ?')
      .bind(username, await makeHash(password), now, me.id).run();
  } else if (username) {
    await env.DB.prepare('UPDATE admins SET username = ?, updated_at = ? WHERE id = ?')
      .bind(username, now, me.id).run();
  } else {
    await env.DB.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?')
      .bind(await makeHash(password), now, me.id).run();
  }
  return json({ ok: true, username: username || me.username });
}
