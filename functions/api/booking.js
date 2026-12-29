const isAdmin = (request, env) => {
  const h = request.headers.get('authorization') || '';
  return !!env.ADMIN_PASSWORD && h === 'Bearer ' + env.ADMIN_PASSWORD;
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json();
    const name = String(b.name || '').trim().slice(0, 80);
    const phone = String(b.phone || '').trim().slice(0, 30);
    if (!name || !phone) return json({ error: 'name and phone required' }, 400);
    await env.DB.prepare(
      'INSERT INTO bookings (created_at, name, phone, age, mode, goal, time, notes, lang, status) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).bind(
      new Date().toISOString(), name, phone,
      String(b.age || '').slice(0, 10), String(b.mode || '').slice(0, 20),
      String(b.goal || '').slice(0, 20), String(b.time || '').slice(0, 120),
      String(b.notes || '').slice(0, 800), String(b.lang || 'ar').slice(0, 4), 'new'
    ).run();
    return json({ ok: true });
  } catch (e) {
    return json({ error: 'failed' }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  const { results } = await env.DB.prepare('SELECT * FROM bookings ORDER BY id DESC LIMIT 300').all();
  return json(results || []);
}

export async function onRequestPatch({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  const { id, status } = await request.json();
  if (!id || !['new', 'done', 'cancelled'].includes(status)) return json({ error: 'bad request' }, 400);
  await env.DB.prepare('UPDATE bookings SET status = ? WHERE id = ?').bind(status, id).run();
  return json({ ok: true });
}
