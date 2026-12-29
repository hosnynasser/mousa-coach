const DEFAULT_CONTENT = {
  settings: { whatsapp: '201090985062', phoneDisplay: '+20 109 098 5062', instagram: 'mousa_hegaze' },
  gallery: [],
  testimonials: []
};

const isAdmin = (request, env) => {
  const h = request.headers.get('authorization') || '';
  return !!env.ADMIN_PASSWORD && h === 'Bearer ' + env.ADMIN_PASSWORD;
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function onRequestGet({ request, env }) {
  try {
    const row = await env.DB.prepare('SELECT json FROM content WHERE id = 1').first();
    return json(row ? JSON.parse(row.json) : DEFAULT_CONTENT);
  } catch {
    return json(DEFAULT_CONTENT);
  }
}

export async function onRequestPut({ request, env }) {
  if (!isAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  const body = await request.json();
  const clean = {
    settings: {
      whatsapp: String(body?.settings?.whatsapp || '').slice(0, 32),
      phoneDisplay: String(body?.settings?.phoneDisplay || '').slice(0, 40),
      instagram: String(body?.settings?.instagram || '').slice(0, 60)
    },
    gallery: (Array.isArray(body?.gallery) ? body.gallery : []).slice(0, 40).map(g => ({
      type: g.type === 'video' ? 'video' : 'image',
      src: String(g.src || '').slice(0, 500), poster: String(g.poster || '').slice(0, 500),
      ar: String(g.ar || '').slice(0, 200), en: String(g.en || '').slice(0, 200)
    })),
    testimonials: (Array.isArray(body?.testimonials) ? body.testimonials : []).slice(0, 40).map(v => ({
      name: String(v.name || '').slice(0, 80), role_ar: String(v.role_ar || '').slice(0, 120),
      role_en: String(v.role_en || '').slice(0, 120), ar: String(v.ar || '').slice(0, 600), en: String(v.en || '').slice(0, 600)
    }))
  };
  await env.DB.prepare('INSERT INTO content (id, json, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at')
    .bind(JSON.stringify(clean), new Date().toISOString()).run();
  return json({ ok: true });
}
