const WA = '201090985062';
const urlLang = new URLSearchParams(location.search).get('lang');
if (urlLang === 'en' || urlLang === 'ar') localStorage.setItem('lang', urlLang);
const state = { lang: localStorage.getItem('lang') || 'ar', content: null };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function setLang(lang) {
  state.lang = lang;
  localStorage.setItem('lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const btn = $('#langBtn');
  if (btn) btn.textContent = lang === 'ar' ? 'EN' : 'ع';
  $$('[data-ar-ph]').forEach(el => {
    el.placeholder = lang === 'ar' ? el.dataset.arPh : el.dataset.enPh;
  });
  $$('select option[data-ar]').forEach(o => { o.textContent = o.dataset[lang]; });
  document.title = lang === 'ar'
    ? 'كابتن موسى أبو حجازي | مدرب جمباز ولياقة بدنية — تدريب فردي'
    : 'Captin Mousa Abo Hegaze | Gymnastics & Fitness Coach';
}

function waLink(text) {
  return `https://wa.me/${WA}${text ? '?text=' + encodeURIComponent(text) : ''}`;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3600);
}

function renderContent(c) {
  const preview = new URLSearchParams(location.search).has('preview');
  const gallery = (c && c.gallery) || [];
  const voices = (c && c.testimonials) || [];

  // hide nav links to sections that have no content yet (and bring them back if it arrives)
  const showGal = gallery.length > 0 || preview;
  const showVoices = voices.length > 0 || preview;
  document.querySelectorAll('a[href="#gallery"]').forEach(a => { a.style.display = showGal ? '' : 'none'; });
  document.querySelectorAll('a[href="#voices"]').forEach(a => { a.style.display = showVoices ? '' : 'none'; });

  const grid = $('#galleryGrid');
  const galSec = $('#gallery');
  if (gallery.length) {
    grid.innerHTML = gallery.map(g => {
      const alt = state.lang === 'ar' ? (g.ar || '') : (g.en || '');
      if (g.type === 'video') {
        return `<div class="shot shot-v"${g.aspect ? ` style="--va:${g.aspect}"` : ''}>
          <video src="${g.src}"${g.poster ? ` poster="${g.poster}"` : ''} controls playsinline preload="none" aria-label="${alt}"></video>
          <span class="vbadge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>${state.lang === 'ar' ? 'فيديو' : 'Video'}</span></div>`;
      }
      return `<a class="shot" href="${g.src}" target="_blank" rel="noopener">
        <img src="${g.src}" alt="${alt}" loading="lazy"></a>`;
    }).join('');
    galSec.hidden = false;
  } else if (preview) {
    grid.innerHTML = Array.from({ length: 6 }).map(() => `<div class="shot">صورة من التدريبات</div>`).join('');
    galSec.hidden = false;
  }

  const vg = $('#voicesGrid');
  const vSec = $('#voices');
  if (voices.length) {
    vg.innerHTML = voices.map(v => `<figure class="quote">
      <p>${state.lang === 'ar' ? v.ar : v.en}</p>
      <figcaption class="who"><div class="av">${(v.name || '?').trim().charAt(0)}</div>
      <div><b>${v.name}</b><span>${state.lang === 'ar' ? (v.role_ar || '') : (v.role_en || '')}</span></div></figcaption>
    </figure>`).join('');
    vSec.hidden = false;
  } else if (preview) {
    vg.innerHTML = ['تدريب منظم وواضح، والفرق بان من أول شهر.', 'بيشرح الحركة قبل ما تتمرن، وده اللي فرق معايا.', 'متابعة أسبوعية على واتساب، مش بيسيبك لوحدك.']
      .map((q, i) => `<figure class="quote"><p>${q}</p><figcaption class="who"><div class="av">${'م ع س'[i]}</div>
      <div><b>—</b><span>نموذج للعرض</span></div></figcaption></figure>`).join('');
    vSec.hidden = false;
  }
}

function init() {
  setLang(state.lang);
  const wa = waLink('السلام عليكم كابتن موسى، عايز أعرف تفاصيل التدريب.');
  ['#waHero', '#waContact', '#waFab'].forEach(s => { const el = $(s); if (el) el.href = wa; });

  $('#langBtn').addEventListener('click', () => {
    setLang(state.lang === 'ar' ? 'en' : 'ar');
    renderContent(state.content);
  });

  const nav = $('#nav');
  $('#menuBtn').addEventListener('click', () => nav.classList.toggle('open'));
  $$('#nav a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  $('#bookForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const data = {
      name: f.name.value.trim(), phone: f.phone.value.trim(), age: f.age.value.trim(),
      mode: f.mode.value, goal: f.goal.value, time: f.time.value.trim(), notes: f.notes.value.trim(),
      lang: state.lang
    };
    if (!data.name || !data.phone) {
      toast(state.lang === 'ar' ? 'اكتب الاسم والموبايل الأول' : 'Please add your name and phone');
      return;
    }
    const modeTxt = f.mode.selectedOptions[0].dataset[state.lang];
    const goalTxt = f.goal.selectedOptions[0].dataset[state.lang];
    const msg = state.lang === 'ar'
      ? `السلام عليكم كابتن موسى، عايز أحجز.\nالاسم: ${data.name}\nالموبايل: ${data.phone}\nالسن: ${data.age || '-'}\nنوع التدريب: ${modeTxt}\nالهدف: ${goalTxt}\nالوقت المفضل: ${data.time || '-'}\nملاحظات: ${data.notes || '-'}`
      : `Hello coach Mousa, I'd like to book.\nName: ${data.name}\nPhone: ${data.phone}\nAge: ${data.age || '-'}\nType: ${modeTxt}\nGoal: ${goalTxt}\nPreferred time: ${data.time || '-'}\nNotes: ${data.notes || '-'}`;
    try {
      await fetch('/api/booking', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data)
      });
    } catch (_) { /* offline or not deployed yet: WhatsApp still works */ }
    window.open(waLink(msg), '_blank');
    toast(state.lang === 'ar' ? 'فتح واتساب — ابعت الرسالة وهرد عليك' : 'WhatsApp opened — send it and I will reply');
  });

  // the live site reads what the admin panel saved (D1); the bundled content.json
  // is only a local-preview fallback so a published site never shows stale media
  const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  fetch('/api/content').then(r => r.ok ? r.json() : Promise.reject(new Error('api')))
    .then(c => { state.content = c; renderContent(c); })
    .catch(() => isLocal
      ? fetch('content.json').then(r => r.json()).then(c => { state.content = c; renderContent(c); }).catch(() => renderContent(null))
      : renderContent(null));

  $('#yr').textContent = new Date().getFullYear();

  // keep the floating WhatsApp button off the booking form and the footer
  // (its own WhatsApp button is right there, and the footer holds the admin link)
  const fab = $('#waFab');
  const zones = [$('#book'), document.querySelector('footer')].filter(Boolean);
  if (fab && zones.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      fab.classList.toggle('hide', seen.size > 0);
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
    zones.forEach(z => io.observe(z));
    // the hero has its own WhatsApp button, so the floating one only appears
    // once he has scrolled past it
    const heroEdge = () => {
      const limit = window.innerHeight * 0.55;
      fab.classList.toggle('top-hide', window.scrollY < limit);
    };
    addEventListener('scroll', heroEdge, { passive: true });
    addEventListener('resize', heroEdge);
    heroEdge();
  }

  // bottom tab bar (phone): jump to a section and keep the active tab in sync
  const tabbar = $('#tabbar');
  if (tabbar) {
    const links = [...tabbar.querySelectorAll('a[data-tab]')];
    const items = links.map(a => ({ a, el: document.getElementById(a.dataset.tab) })).filter(i => i.el);
    const setActive = id => links.forEach(a => a.classList.toggle('on', a.dataset.tab === id));
    const sync = () => {
      const line = window.innerHeight * 0.35;
      const live = items.filter(i => !i.el.hidden && i.el.getBoundingClientRect().height > 0 && i.a.offsetParent !== null);
      if (!live.length) return;
      let current = live[0];
      live.forEach(i => { if (i.el.getBoundingClientRect().top <= line) current = i; });
      setActive(current.a.dataset.tab);
    };
    links.forEach(a => a.addEventListener('click', e => {
      const el = document.getElementById(a.dataset.tab);
      if (!el) return;
      e.preventDefault();
      setActive(a.dataset.tab);
      if (el.hidden) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', '#' + a.dataset.tab);
    }));
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; sync(); });
    }, { passive: true });
    addEventListener('resize', sync);
    addEventListener('load', sync);
    sync();
    [400, 1200, 2500].forEach(t => setTimeout(sync, t));
  }
}
document.addEventListener('DOMContentLoaded', init);
