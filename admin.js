const $ = s => document.querySelector(s);
let token = '';   // kept in memory only: the panel never signs in by itself
let content = { settings: {}, gallery: [], testimonials: [] };

// a confirmation that lands at the field he just used, not at the bottom of the page
function fieldMsg(el, text, isErr) {
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('err', !!isErr);
  el.classList.remove('hidden');
  el.scrollIntoView({ block: 'center' });
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 6000);
}
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); };
const auth = () => ({ 'authorization': 'Bearer ' + token, 'content-type': 'application/json' });

// the panel is split into sections; one is visible at a time
let currentTab = 'bookings';
function showTab(name) {
  currentTab = name || 'bookings';
  document.querySelectorAll('.tabsec').forEach(sec => sec.classList.toggle('hidden', sec.dataset.tab !== currentTab));
  document.querySelectorAll('.tabbtn').forEach(b => b.classList.toggle('is-on', b.dataset.tab === currentTab));
  window.scrollTo(0, 0);
}
document.querySelectorAll('.tabbtn').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

async function loadAll() {
  const r = await fetch('/api/content', { headers: auth() });
  if (!r.ok) throw new Error('auth');
  content = await r.json();
  fillSettings(); renderVoices(); renderGallery();
  await loadBookings();
  await loadAdmins();
  $('#loginBox').classList.add('hidden');
  $('#panel').classList.remove('hidden');
  $('#logout').classList.remove('hidden');
  showTab(currentTab);
}
function fillSettings() {
  const s = content.settings || {};
  $('#cWa').value = s.whatsapp || '';
  $('#cPhone').value = s.phoneDisplay || '';
  $('#cIg').value = s.instagram || '';
}
async function loadBookings() {
  const r = await fetch('/api/booking', { headers: auth() });
  const rows = await r.json();
  const tb = $('#bookTable tbody');
  tb.innerHTML = (rows || []).map(b => `<tr>
    <td>${(b.created_at || '').slice(0, 16).replace('T', ' ')}</td>
    <td>${b.name || ''}</td><td dir="ltr">${b.phone || ''}</td>
    <td>${b.mode || ''}</td><td>${b.goal || ''}</td><td>${b.time || ''}</td><td>${b.notes || ''}</td>
    <td><select data-id="${b.id}">
      <option ${b.status === 'new' ? 'selected' : ''}>new</option>
      <option ${b.status === 'done' ? 'selected' : ''}>done</option>
      <option ${b.status === 'cancelled' ? 'selected' : ''}>cancelled</option></select></td></tr>`).join('');
  $('#bookTable').classList.toggle('hidden', !rows || !rows.length);
  $('#bookEmpty').classList.toggle('hidden', !!(rows && rows.length));
  tb.querySelectorAll('select').forEach(sel => sel.addEventListener('change', async e => {
    await fetch('/api/booking', { method: 'PATCH', headers: auth(), body: JSON.stringify({ id: e.target.dataset.id, status: e.target.value }) });
    toast('تم تحديث الحالة');
  }));
}
function renderVoices() {
  $('#voiceList').innerHTML = (content.testimonials || []).map((v, i) => `<div class="item">
    <div><b>${v.name || ''}</b> <span class="pill">${v.role_ar || ''}</span><div class="muted">${v.ar || ''}</div></div>
    <button class="x" data-i="${i}">×</button></div>`).join('');
  $('#voiceList').querySelectorAll('.x').forEach(b => b.onclick = () => { content.testimonials.splice(+b.dataset.i, 1); renderVoices(); });
}
function renderGallery() {
  $('#galList').innerHTML = (content.gallery || []).map((g, i) => `<div class="item">
    <div><span class="pill">${g.ar || ''}</span><div class="muted" dir="ltr">${g.src || ''}</div></div>
    <button class="x" data-i="${i}">×</button></div>`).join('');
  $('#galList').querySelectorAll('.x').forEach(b => b.onclick = () => { content.gallery.splice(+b.dataset.i, 1); renderGallery(); });
}
async function save() {
  content.settings = { whatsapp: $('#cWa').value.trim(), phoneDisplay: $('#cPhone').value.trim(), instagram: $('#cIg').value.trim() };
  const r = await fetch('/api/content', { method: 'PUT', headers: auth(), body: JSON.stringify(content) });
  toast(r.ok ? 'تم الحفظ' : 'مشكلة في الحفظ');
}
// both fields open empty, with no hint text at all, and nothing about the
// username is kept on the device.
try { localStorage.removeItem('adminUser'); } catch (e) {}
$('#user').value = '';
$('#user').placeholder = '';
// a phone keyboard or password manager can drop credentials into these fields the
// moment the page opens. Until he touches them himself, keep them empty, so the
// panel can never sign in without him typing.
let loginTouched = false;
['#user', '#pw'].forEach(sel => {
  const el = $(sel);
  ['pointerdown', 'touchstart', 'focus', 'keydown'].forEach(ev =>
    el.addEventListener(ev, () => { loginTouched = true; }, { passive: true }));
});
// keep both fields empty until he touches them himself. A phone password manager
// can drop a saved password in seconds after the page opens, so this runs until
// the first real tap or keypress on either field, not just for a second.
const clearAutofill = () => {
  if (loginTouched) return false;
  if ($('#pw').value) $('#pw').value = '';
  if ($('#user').value) $('#user').value = '';
  $('#pw').setAttribute('readonly', '');
  return true;
};
const autofillGuard = setInterval(() => { if (!clearAutofill()) clearInterval(autofillGuard); }, 300);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(clearAutofill, 300); });
$('#loginBtn').onclick = async () => {
  const u = ($('#user').value || '').trim();
  if (!u) return toast('اكتب اسم المستخدم');
  token = u + ':' + $('#pw').value;
  try {
    await loadAll();
  }
  catch { toast('كلمة السر غلط'); }
};
// Enter never saves anything: it would fire with half-typed credentials.
// The one exception is a complete login, where Enter is what people expect.
let lastKeyAt = 0;
document.addEventListener('keydown', e => {
  lastKeyAt = Date.now();
  if (e.key !== 'Enter') return;
  const t = e.target;
  if (t && t.tagName === 'TEXTAREA') return;
  e.preventDefault();
  if (t && t.id === 'pw' && ($('#user').value || '').trim() && $('#pw').value) $('#loginBtn').click();
}, true);
// a stray tap right after typing (keyboard dismissal, layout shift) must not save
const stillTyping = () => Date.now() - lastKeyAt < 400;
$('#addVoice').onclick = () => {
  const v = { name: $('#vName').value.trim(), role_ar: $('#vRole').value.trim(), role_en: $('#vRole').value.trim(), ar: $('#vAr').value.trim(), en: $('#vEn').value.trim() };
  if (!v.ar) return toast('اكتب الرأي');
  content.testimonials = content.testimonials || []; content.testimonials.push(v); renderVoices();
  ['#vName', '#vRole', '#vAr', '#vEn'].forEach(s => $(s).value = '');
};
$('#addGal').onclick = () => {
  const type = ($('#gType') && $('#gType').value) || 'image';
  const g = { type, src: $('#gSrc').value.trim(), poster: ($('#gPoster') ? $('#gPoster').value.trim() : ''),
    ar: $('#gAlt').value.trim(), en: $('#gAlt').value.trim() };
  if (!g.src) return toast('حط لينك الصورة أو الفيديو');
  content.gallery = content.gallery || []; content.gallery.push(g); renderGallery();
  $('#gSrc').value = ''; if ($('#gPoster')) $('#gPoster').value = ''; $('#gAlt').value = '';
};
async function loadAdmins() {
  const r = await fetch('/api/admins', { headers: auth() });
  if (!r.ok) return;
  const data = await r.json();
  const rows = data.admins || [];
  $('#adminList').innerHTML = rows.map(a => `<div class="item">
    <div><b dir="ltr">${a.username}</b>${a.username === data.me ? ' <span class="pill">أنت</span>' : ''}
    <div class="muted" dir="ltr">${(a.updated_at || '').slice(0, 10)}</div></div></div>`).join('');
  const cur = $('#meCurrent');
  if (cur) cur.textContent = data.me || '';
  if (document.activeElement !== $('#meUser') && !$('#meUser').dataset.dirty) $('#meUser').value = '';
  $('#meUser').placeholder = data.me || '';
}
$('#meUser').addEventListener('input', () => { $('#meUser').dataset.dirty = '1'; });
$('#aUser').addEventListener('input', () => { $('#aUser').dataset.dirty = '1'; });
// password fields stay locked until he taps them, so no browser autofill can land in them
document.querySelectorAll('input[type=password]').forEach(el => {
  el.setAttribute('readonly', '');
  const unlock = () => el.removeAttribute('readonly');
  el.addEventListener('focus', unlock);
  el.addEventListener('pointerdown', unlock);
  el.addEventListener('touchstart', unlock, { passive: true });
});
$('#addAdmin').onclick = async () => {
  if (stillTyping()) return fieldMsg($('#admMsg'), 'استنى لحظة تكمل الكتابة، وبعدها اضغط إضافة', true);
  const username = $('#aUser').value.trim(), password = $('#aPass').value;
  if (username.length < 3) return fieldMsg($('#admMsg'), 'اسم المستخدم قصير', true);
  if (password.length < 8) return fieldMsg($('#admMsg'), 'كلمة السر ٨ حروف على الأقل', true);
  const r = await fetch('/api/admins', { method: 'POST', headers: auth(), body: JSON.stringify({ username, password }) });
  if (r.ok) { $('#aUser').value = ''; $('#aPass').value = ''; fieldMsg($('#admMsg'), 'تمت إضافة المشرف'); loadAdmins(); }
  else fieldMsg($('#admMsg'), (await r.json().catch(() => ({}))).error === 'exists' ? 'الاسم مستخدم بالفعل' : 'مش مشكلة', true);
};
$('#saveMe').onclick = async () => {
  if (stillTyping()) return fieldMsg($('#meMsg'), 'استنى لحظة تكمل الكتابة، وبعدها اضغط حفظ', true);
  const username = $('#meUser').value.trim(), password = $('#mePass').value;
  if (!username && !password) return fieldMsg($('#meMsg'), 'مفيش حاجة تتغير', true);
  const body = {};
  if (username) body.username = username;
  if (password) body.password = password;
  const r = await fetch('/api/admins/self', { method: 'PUT', headers: auth(), body: JSON.stringify(body) });
  if (r.ok) {
    const d = await r.json();
    token = d.username + ':' + (password || token.slice(token.indexOf(':') + 1));
    $('#mePass').value = '';
    $('#meUser').value = '';
    $('#meUser').dataset.dirty = '';
    fieldMsg($('#meMsg'), 'تم حفظ بياناتك');
    loadAdmins();
  } else {
    const e = await r.json().catch(() => ({}));
    fieldMsg($('#meMsg'), e.error === 'exists' ? 'الاسم مستخدم بالفعل' : e.error === 'password_short' ? 'كلمة السر ٨ حروف على الأقل' : 'مش مشكلة', true);
  }
};
$('#saveAll').onclick = save;
$('#logout').onclick = () => { token = ''; location.reload(); };
// nothing runs on load: no auto sign-in, no auto save
