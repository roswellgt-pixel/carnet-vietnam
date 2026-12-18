import { CATEGORIES, AIRPORTS, CITIES, PLACES, PHRASES, askPhrases } from './data.js';
import { ICONS } from './vendor/icons.js';
import { APP_VERSION, APP_DATE } from './version.js';
import { CITY_PHOTOS } from './img/villes/credits.js';
// Icônes au trait (Lucide)
// Une couleur vive par type d'élément (repérage d'un coup d'œil)
const ICON_COLORS = {
  plane: '#2f80ed', 'train-front': '#0ea5c6', bus: '#f2552c', 'bed-double': '#8b5cf6', utensils: '#e83e8c', ticket: '#e5383b', 'file-text': '#4f6bed',
  landmark: '#f2a20c', star: '#f2b705', 'flower-2': '#ea8a0c', trees: '#16a96b', 'tree-palm': '#06a6d6', binoculars: '#0fb5a5', footprints: '#e07b10',
  'shopping-bag': '#ff7a00', drama: '#d9365a', 'map-pin': '#e5533d', 'calendar-days': '#12a594', 'file-up': '#f2a20c', map: '#2f80ed',
  'message-circle': '#8b5cf6', settings: '#64748b', camera: '#e83e8c', images: '#e83e8c', lock: '#4f6bed', sparkles: '#f2a20c', languages: '#12a594',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" style="--c:${ICON_COLORS[n] || '#12a594'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS['map-pin']}</svg>`;
const catIcon = c => ic(CATEGORIES[c]?.icon || 'map-pin');

/* =========================================================
   Utilitaires
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const OSM_TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// Avec une clé MapTiler (Réglages → Carte), les plans viennent de MapTiler (quota gratuit, téléchargement hors-ligne autorisé)
const tileTpl = () => S?.settings?.mapKey ? `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${encodeURIComponent(S.settings.mapKey)}` : OSM_TILE;
const tileFor = (z, x, y) => tileTpl().replace('{z}', z).replace('{x}', x).replace('{y}', y);
const TILE_ATTR = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const R = '';
const TILE_UA = 'VietnamTrip/carnet-de-voyage (appli personnelle; OpenStreetMap)';
// Couche de tuiles : lit d'abord le cache (zones déjà vues), sinon télécharge et garde la tuile.
// Dans l'APK, la tuile est téléchargée par la connexion native avec un User-Agent qui identifie l'appli
// (exigé par les règles d'OpenStreetMap).
function tiles(opts) {
  const Layer = L.TileLayer.extend({
    createTile(coords, done) {
      const img = document.createElement('img'); img.alt = ''; img.setAttribute('role', 'presentation');
      img.onload = () => done(null, img); img.onerror = e => done(e, img);
      const url = this.getTileUrl(coords);
      const H = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.CapacitorHttp;
      (async () => {
        const cache = 'caches' in window ? await caches.open('tiles-osm').catch(() => null) : null;
        const hit = cache && await cache.match(url).catch(() => null);
        if (hit && hit.type !== 'opaque') { img.src = URL.createObjectURL(await hit.blob()); return; }
        if (!H) { img.src = url; return; }  // navigateur : le service worker garde la tuile
        const r = await H.request({ url, method: 'GET', headers: { 'User-Agent': TILE_UA }, responseType: 'blob', connectTimeout: 15000, readTimeout: 20000 });
        if (r.status !== 200 || !r.data) throw new Error('tuile ' + r.status);
        const bin = atob(r.data); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const blob = new Blob([buf], { type: 'image/png' });
        cache?.put(url, new Response(blob, { headers: { 'Content-Type': 'image/png' } })).catch(() => { });
        img.src = URL.createObjectURL(blob);
      })().catch(() => { img.src = url; });
      return img;
    },
  });
  return new Layer(tileTpl(), { maxZoom: 19, ...opts, r: undefined, attribution: (S.settings.mapKey ? '© <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' : '') + TILE_ATTR });
}

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), ms);
}
function distM(a, b) {
  const r = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(x));
}
function bearing(a, b) {
  const toR = Math.PI / 180, y = Math.sin((b.lng - a.lng) * toR) * Math.cos(b.lat * toR);
  const x = Math.cos(a.lat * toR) * Math.sin(b.lat * toR) - Math.sin(a.lat * toR) * Math.cos(b.lat * toR) * Math.cos((b.lng - a.lng) * toR);
  return (Math.atan2(y, x) / toR + 360) % 360;
}
const fmtDist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
const fmtMin = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
const fmtDateLong = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const fmtVND = n => `${(Math.round(n / 5000) * 5000).toLocaleString('fr-FR')} ₫`;
function daysBetween(a, b) {
  const out = []; if (!a || !b) return out;
  for (let d = new Date(a + 'T12:00:00'); d <= new Date(b + 'T12:00:00'); d.setDate(d.getDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out.slice(0, 120);
}
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/* =========================================================
   État (localStorage) + fichiers (IndexedDB)
   ========================================================= */
const KEY = 'vntrip.v1';
const defaultState = () => ({
  version: 1,
  tripStart: '', tripEnd: '',
  cities: CITIES.map((c, i) => ({ ...c, start: '', end: '', order: i, custom: false })),
  places: PLACES.map(p => ({ ...p, id: `${p.cityId}-${slug(p.name)}`, selected: false, day: '', done: false, notes: '', verified: true, custom: false })),
  flights: [],
  journal: [],
  dayCity: {},
  dayInfo: {},
  tripTitle: '',
  coverId: '',
  chat: [],
  imgs: {},
  settings: { provider: '', apiKey: '', model: 'claude-opus-5-5', geminiKey: '', geminiModel: 'gemini-2.5-flash', pinHash: '' },
});
let S;
try { S = Object.assign(defaultState(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { S = defaultState(); }
const MODES = { light: 'Clair', dark: 'Sombre', auto: 'Auto' };
const ACCENTS = { ocean: ['Bleu océan', '#1F6FEB'], turquoise: ['Turquoise', '#0B9784'], jade: ['Vert jade', '#0F8B5F'], corail: ['Corail', '#D9483B'], mangue: ['Mangue', '#C2610C'], lotus: ['Lotus', '#C2367A'] };
// anciens thèmes (v16) → mode + couleur
const OLD_THEMES = { clair: ['light', 'turquoise'], sable: ['light', 'corail'], noir: ['dark', 'turquoise'], nuit: ['dark', 'turquoise'], lanternes: ['dark', 'mangue'], auto: ['auto', 'turquoise'] };
function applyTheme() {
  const st = S.settings;
  if (st.theme && OLD_THEMES[st.theme]) { [st.mode, st.accent] = OLD_THEMES[st.theme]; delete st.theme; save(); }
  const mode = MODES[st.mode] ? st.mode : 'light', accent = ACCENTS[st.accent] ? st.accent : 'ocean';
  const dark = mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  document.documentElement.dataset.accent = accent;
  const bar = dark ? '#0F0E0D' : '#F7F1E8';
  $$('meta[name=theme-color]').forEach(m => m.content = bar);
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Stockage plein : exportez une sauvegarde.'); } };
const UI = { tab: 'home', openDay: null, unlocked: false, sub: null, city: null, filter: 'all', onlyMine: false, mapShowAll: true, walletTab: 'flights' };

const db = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('vntrip', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
      r.onsuccess = () => res(this._db = r.result); r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('docs', mode); const st = t.objectStore('docs'); const out = fn(st); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); },
  put(doc) { return this.tx('readwrite', s => s.put(doc)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
  get(id) { return this.tx('readonly', s => s.get(id)); },
  all() { return this.tx('readonly', s => s.getAll()); },
};
navigator.storage?.persist?.();

const city = id => S.cities.find(c => c.id === id);
const place = id => S.places.find(p => p.id === id);

/* =========================================================
   Géolocalisation & boussole
   ========================================================= */
const GEO = { pos: null, acc: null, heading: null, watching: false, listeners: new Set() };
function startGeo() {
  if (GEO.watching || !navigator.geolocation) return;
  GEO.watching = true;
  navigator.geolocation.watchPosition(p => {
    GEO.pos = { lat: p.coords.latitude, lng: p.coords.longitude }; GEO.acc = p.coords.accuracy; GEO.at = Date.now();
    if (p.coords.heading != null && !isNaN(p.coords.heading) && p.coords.speed > 0.8) GEO.heading = p.coords.heading;
    GEO.listeners.forEach(f => f());
  }, err => { GEO.watching = false; if (err.code === 1 && !S.geoWarned) { S.geoWarned = true; save(); toast('Autorisez la localisation dans les réglages du téléphone pour être guidés.'); } }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
async function startCompass() {
  try { if (typeof DeviceOrientationEvent?.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } } catch { return; }
  const h = e => {
    let hd = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (hd != null) { GEO.heading = (hd + (screen.orientation?.angle || 0)) % 360; GEO.listeners.forEach(f => f()); }
  };
  window.addEventListener('deviceorientationabsolute', h); window.addEventListener('deviceorientation', h);
}

/* =========================================================
   Navigation entre onglets
   ========================================================= */
const TABS = { home: 'Aujourd’hui', days: 'Le voyage', map: 'Carte', docs: 'À montrer' };
const SUBS = { explore: 'Lieux à voir', ai: 'Guide' };
function go(tab) {
  UI.tab = tab; UI.sub = null; UI.openDay = null;
  $$('#tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  closeSheet(); render();
}
function openSub(sub, cityId) { UI.sub = sub; if (cityId !== undefined) UI.city = cityId; $('#view-' + sub).scrollTop = 0; render(); }
function render() {
  const id = UI.sub || UI.tab;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${id}`));
  $('#backBtn').classList.toggle('hidden', !UI.sub);
  $('#title').textContent = UI.sub === 'explore' && UI.city ? city(UI.city)?.name : UI.sub ? SUBS[UI.sub] : TABS[UI.tab];
  $('#kicker').textContent = UI.sub ? '' : kickerFor(id);
  document.body.dataset.tab = id;
  ({ home: renderHome, days: renderDays, map: renderMap, explore: renderExplore, docs: renderDocs, ai: renderAI })[id]();
  // après une modification faite depuis la fiche d'un jour, on y revient
  if (UI.openDay && $('#sheet').classList.contains('hidden')) daySheet(UI.openDay);
  syncBack();
}
$('#tabbar').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
$('#backBtn').addEventListener('click', () => { if (UI.sub === 'explore' && UI.city) UI.city = null; else UI.sub = null; render(); });
$('#settingsBtn').addEventListener('click', openSettings);
$('#guideBtn').addEventListener('click', () => { closeSheet(); UI.openDay = null; openSub('ai'); });
$('#plusBtn').addEventListener('click', quickAdd);

/* =========================================================
   Feuille du bas (sheet) & plein écran
   ========================================================= */
// Avant de fermer ou remplacer une fenêtre : tout texte modifié est enregistré
let flushing = false;
function flushSheet() {
  const body = $('#sheet-body'); if (flushing || !body?.firstChild) return;
  flushing = true;
  try {
    const hook = UI.sheetSave; UI.sheetSave = null;
    body.querySelectorAll('textarea, input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button])').forEach(x => { if (x.value !== x.defaultValue) { x.defaultValue = x.value; x.dispatchEvent(new Event('change', { bubbles: true })); } });
    if (hook) try { hook(); } catch { }
  } finally { flushing = false; }
}
function addSaveBtn(ta, done) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn block save-btn'; b.innerHTML = `${ic('check')} Enregistrer`;
  b.onclick = () => { ta.dispatchEvent(new Event('change', { bubbles: true })); ta.defaultValue = ta.value; done?.(); toast('Enregistré ✓'); };
  (ta.nextElementSibling?.classList.contains('mic-btn') ? ta.nextElementSibling : ta).after(b);
}
function openSheet(html, onMount) {
  flushSheet();
  UI.sheetIsDay = false;
  $('#sheet-body').innerHTML = html; $('#sheet').classList.remove('hidden'); $('#sheet-backdrop').classList.remove('hidden');
  $('#sheet').scrollTop = 0; onMount?.($('#sheet-body')); addMics($('#sheet-body')); syncBack();
}
// Flèche / geste « retour » d'Android (et du navigateur) : on garde une entrée d'historique
// tant que quelque chose est ouvert, et le retour ferme d'abord ce qui est au-dessus.
// Dans l'APK, la flèche d'Android est reçue directement (plugin App) : elle remonte d'un étage à chaque
// appui (plein écran → fenêtre → guidage → sous-page → onglet Aujourd'hui), et ne quitte l'appli qu'en
// appuyant deux fois de suite depuis l'écran Aujourd'hui.
let backArmed = false, ignorePop = false, syncT = null, exitAt = 0;
const anythingOpen = () => !!$('#tuto') || !$('#sheet').classList.contains('hidden') || !$('#fullscreen').classList.contains('hidden') || !!UI.sub || UI.tab !== 'home' || !!NAV;
const NATIVE_BACK = !!(window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.App);
if (NATIVE_BACK) window.Capacitor.Plugins.App.addListener('backButton', () => {
  if (anythingOpen()) { exitAt = 0; handleBack(); return; }
  if (Date.now() - exitAt < 2500) return window.Capacitor.Plugins.App.exitApp();
  exitAt = Date.now(); toast('Appuyez encore une fois sur retour pour quitter', 2500);
});
function syncBack() {
  if (NATIVE_BACK) return;
  clearTimeout(syncT);
  syncT = setTimeout(() => {
    if (anythingOpen()) { if (!backArmed) { history.pushState({ vt: 1 }, ''); backArmed = true; } }
    else if (backArmed) { backArmed = false; ignorePop = true; history.back(); }
  }, 60);
}
function handleBack() {
  if ($('.pinpad')) return;
  if ($('.tuto-modal-back')) { $('.tuto-modal-back').remove(); return; }
  if ($('#tuto')) { stopSpeak(); $('#tuto video')?.pause(); $('#tuto').remove(); return syncBack(); }
  if (!$('#fullscreen').classList.contains('hidden')) return closeFull();
  if (!$('#sheet').classList.contains('hidden')) { if (UI.openDay && !UI.sheetIsDay) return daySheet(UI.openDay); return userCloseSheet(); }
  if (NAV) return stopNav();
  if (UI.sub) { if (UI.sub === 'explore' && UI.city) UI.city = null; else UI.sub = null; return render(); }
  if (UI.tab !== 'home') return go('home');
}
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop = false; return; } backArmed = false; handleBack(); syncBack(); });
function userCloseSheet() { UI.openDay = null; closeSheet(); }
function closeSheet() { flushSheet(); $('#sheet').classList.remove('tall'); $('#sheet').classList.add('hidden'); $('#sheet-backdrop').classList.add('hidden'); $('#sheet-body').innerHTML = ''; syncBack(); }
$('#sheet-backdrop').addEventListener('click', userCloseSheet);
$('#sheet-close').addEventListener('click', userCloseSheet);
let sheetY0 = null;
$('#sheet').addEventListener('touchstart', e => { sheetY0 = $('#sheet').scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
$('#sheet').addEventListener('touchend', e => { if (sheetY0 != null && e.changedTouches[0].clientY - sheetY0 > 110) userCloseSheet(); sheetY0 = null; });

let wakeLock = null;
async function openFull(html, onMount, dark = false) {
  const f = $('#fullscreen'); f.classList.toggle('dark', dark); f.innerHTML = `<button class="close" aria-label="Fermer">${ic('x')}</button>${html}`; f.classList.remove('hidden');
  f.querySelector('.close').onclick = closeFull; onMount?.(f); syncBack();
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { }
}
function closeFull() { $('#fullscreen').classList.add('hidden'); $('#fullscreen').innerHTML = ''; wakeLock?.release?.(); wakeLock = null; syncBack(); }

/* =========================================================
   Images d'illustration (Wikimedia Commons / Wikipédia)
   ========================================================= */
async function commonsImages(query, n = 6) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=${n * 2}&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*`;
  const r = await fetch(u); const j = await r.json();
  return Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => p.imageinfo?.[0]?.thumburl).filter(Boolean).filter(x => /\.(jpe?g|png|webp)/i.test(x)).slice(0, n);
}
async function placeImages(p) {
  if (S.imgs[p.id]?.length) return S.imgs[p.id];
  let urls = [];
  try { urls = p.imageQuery ? await commonsImages(p.imageQuery) : []; if (urls.length < 2) urls = urls.concat(await commonsImages(p.vi || p.name)); if (urls.length < 2) urls = urls.concat(await commonsImages(`${p.name} ${city(p.cityId)?.name || ''}`)); } catch { }
  urls = [...new Set(urls)].slice(0, 6);
  if (urls.length) { S.imgs[p.id] = urls; save(); }
  return urls;
}
// Photos des villes choisies et livrées avec l'appli (belles, et toujours là, même hors-ligne)
const localCity = c => (CITY_PHOTOS[c?.id] || []).map(x => 'img/villes/' + x.f);
async function cityImage(c) {
  if (localCity(c).length) return localCity(c)[0];
  const k = 'city-' + c.id; if (S.imgs[k]) return S.imgs[k][0];
  try {
    const r = await fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(c.vi + ' Vietnam')}&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`);
    const j = await r.json(); const u = Object.values(j.query?.pages || {})[0]?.thumbnail?.source;
    if (u) { S.imgs[k] = [u]; save(); return u; }
  } catch { }
  return null;
}

/* =========================================================
   Géocodage OpenStreetMap (Nominatim)
   ========================================================= */
let lastNomi = 0;
async function nominatim(q, { near, lang = 'fr', limit = 6 } = {}) {
  const wait = 1100 - (Date.now() - lastNomi); if (wait > 0) await sleep(wait); lastNomi = Date.now();
  let u = `https://nominatim.openstreetmap.org/search?format=jsonv2&namedetails=1&addressdetails=1&countrycodes=vn&limit=${limit}&accept-language=${lang}&q=${encodeURIComponent(q)}`;
  if (near) { const d = 0.25; u += `&viewbox=${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`; }
  const r = await fetch(u); if (!r.ok) throw new Error('Nominatim ' + r.status); return r.json();
}
function nomiToPlace(res, cityId) {
  const nd = res.namedetails || {};
  const vi = nd['name:vi'] || nd.name || res.name || '';
  return {
    id: `${cityId}-${slug(res.name || vi)}-${uid().slice(0, 4)}`, cityId, name: nd['name:fr'] || nd['name:en'] || res.name || vi, vi,
    lat: +res.lat, lng: +res.lon, cat: guessCat(res), desc: '', tips: '', viAddr: '', selected: true, day: '', done: false, notes: '', verified: true, custom: true,
    _display: res.display_name,
  };
}
function guessCat(r) {
  const t = `${r.category} ${r.type}`;
  if (/station|aerodrome|airport|bus_station|ferry|terminal/.test(t)) return 'transport';
  if (/place_of_worship|temple|pagoda/.test(t)) return 'temple';
  if (/museum|memorial|monument|castle|ruins/.test(t)) return 'musee';
  if (/marketplace|mall|shop/.test(t)) return 'marche';
  if (/restaurant|cafe|bar|food/.test(t)) return 'food';
  if (/beach/.test(t)) return 'plage';
  if (/viewpoint|peak/.test(t)) return 'vue';
  if (/hotel|hostel|guest_house/.test(t)) return 'hotel';
  if (/park|nature|water|cave/.test(t)) return 'nature';
  return 'autre';
}
async function fillViAddress(p) {
  try {
    const wait = 1100 - (Date.now() - lastNomi); if (wait > 0) await sleep(wait); lastNomi = Date.now();
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=vi&lat=${p.lat}&lon=${p.lng}&zoom=18`);
    const j = await r.json(); if (j.display_name) p.viAddr = j.display_name.replace(/, \d{5,6}, Việt Nam$|, Việt Nam$/, '');
  } catch { }
}

/* =========================================================
   1. EXPLORER : villes → lieux à cocher
   ========================================================= */
let miniMap = null;
function renderExplore() {
  const v = $('#view-explore');
  if (!UI.city) {
    const cs = [...S.cities].sort((a, b) => (a.start || '9') < (b.start || '9') ? -1 : (a.start || '9') > (b.start || '9') ? 1 : a.order - b.order);
    v.innerHTML = `
      <div class="helper"><b>1.</b> Touchez une ville &nbsp; <b>2.</b> Cochez ${ic('check')} ce qui vous plaît.<br>Tout ce qui est coché arrive dans <b>${ic('calendar-days')} Prévu</b>.</div>
      ${cs.map(c => {
        const n = S.places.filter(p => p.cityId === c.id && p.selected).length;
        return `<button class="citycard" data-city="${c.id}"><img data-cityimg="${c.id}" alt="" loading="lazy" style="opacity:0" onload="this.style.opacity=1">
          <div class="ov"><div class="n">${esc(c.name)}</div><div class="v">${esc(c.vi)}${c.start ? ` · ${fmtDate(c.start)} → ${fmtDate(c.end)}` : ''}</div></div>
          ${n ? `<span class="cnt">${ic('check')} ${n}</span>` : ''}</button>`;
      }).join('')}
      <button class="btn sec block" id="addCity">${ic('plus')} Ajouter une autre ville</button>`;
    $$('[data-city]', v).forEach(b => b.onclick = () => { UI.city = b.dataset.city; UI.filter = 'all'; render(); v.scrollTop = 0; });
    $$('[data-cityimg]', v).forEach(async img => { const u = await cityImage(city(img.dataset.cityimg)); if (u) img.src = u; else img.remove(); });
    $('#addCity').onclick = addCityDialog;
    return;
  }
  const c = city(UI.city);
  let ps = S.places.filter(p => p.cityId === c.id);
  const cats = [...new Set(ps.map(p => p.cat))];
  if (UI.filter !== 'all') ps = ps.filter(p => p.cat === UI.filter);
  if (UI.onlyMine) ps = ps.filter(p => p.selected);
  if (GEO.pos) ps.sort((a, b) => distM(GEO.pos, a) - distM(GEO.pos, b));
  const nSel = S.places.filter(p => p.cityId === c.id && p.selected).length;
  v.innerHTML = `
    <div class="helper">Cochez ${ic('check')} ce que vous voulez voir · touchez un nom pour sa fiche (photos, comment y aller, phrases en vietnamien).</div>
    <div class="minimap" id="minimap"></div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center"><div><b>${esc(c.vi)}</b><div class="small muted">${nSel} lieu(x) choisi(s)</div></div>
      <button class="btn ghost" id="cityDates">${ic('calendar-days')} ${c.start ? `${fmtDate(c.start)} → ${fmtDate(c.end)}` : 'Dates'}</button></div>
    </div>
    <div class="btns">
      <button class="btn sec" id="searchPlace">${ic('search')} Chercher un lieu</button>
      <button class="btn sec" id="aiSuggest">${ic('sparkles')} Suggestions IA</button>
      <button class="btn sec" id="pasteList">${ic('clipboard-list')} Coller une liste</button>
      <button class="btn sec" id="offline">${ic('download')} Carte hors-ligne</button>
    </div>
    <div class="chips">
      <button class="chip ${UI.onlyMine ? 'on' : ''}" data-mine>${ic('check')} Mes choix</button>
      <button class="chip ${UI.filter === 'all' ? 'on' : ''}" data-f="all">Tout</button>
      ${cats.map(k => `<button class="chip ${UI.filter === k ? 'on' : ''}" data-f="${k}">${catIcon(k)} ${CATEGORIES[k]?.label || k}</button>`).join('')}
    </div>
    <div class="list">${ps.map(placeRow).join('') || '<div class="empty">Aucun lieu. Ajoutez-en avec les boutons ci-dessus.</div>'}</div>
    <p class="small muted">Astuce : sur la carte, un appui long ajoute un lieu à cet endroit.</p>`;
  bindPlaceRows(v);
  $$('[data-f]', v).forEach(b => b.onclick = () => { UI.filter = b.dataset.f; renderExplore(); });
  $('[data-mine]', v).onclick = () => { UI.onlyMine = !UI.onlyMine; renderExplore(); };
  $('#cityDates').onclick = () => cityDatesDialog(c);
  $('#searchPlace').onclick = () => searchPlaceDialog(c);
  $('#aiSuggest').onclick = () => aiSuggestDialog(c);
  $('#pasteList').onclick = () => pasteListDialog(c);
  $('#offline').onclick = () => offlineDialog(c);
  // mini carte
  miniMap?.remove();
  miniMap = L.map('minimap', { zoomControl: false, attributionControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([c.lat, c.lng], c.zoom - 1);
  tiles({ r: R, maxZoom: 19 }).addTo(miniMap);
  const all = S.places.filter(p => p.cityId === c.id);
  all.forEach(p => L.marker([p.lat, p.lng], { icon: pinIcon(p) }).addTo(miniMap).on('click', () => openPlace(p.id)));
  if (all.length > 1) miniMap.fitBounds(all.map(p => [p.lat, p.lng]), { padding: [24, 24], maxZoom: 15 });
  miniMap.on('contextmenu', e => addPointHere(c, e.latlng));
}
function placeRow(p) {
  const d = GEO.pos ? ` · ${fmtDist(distM(GEO.pos, p))}` : '';
  return `<div class="row">
    <button class="check ${p.selected ? 'on' : ''}" data-check="${p.id}" aria-label="Choisir">${p.selected ? ic('check') : ''}</button>
    <div class="grow tap" data-open="${p.id}">
      <div class="t">${catIcon(p.cat)} ${esc(p.name)} ${p.done ? '<span class="badge ok">vu</span>' : ''}${!p.verified ? '<span class="badge warn">à vérifier</span>' : ''}</div>
      <div class="s">${esc(p.vi)}${d}${p.day ? ` · ${ic('calendar-days')} ${fmtDate(p.day)}` : ''}</div>
    </div><span class="chev" data-open="${p.id}">${ic('chevron-right')}</span></div>`;
}
function bindPlaceRows(el) {
  $$('[data-check]', el).forEach(b => b.onclick = () => { const p = place(b.dataset.check); p.selected = !p.selected; if (!p.selected) p.day = ''; save(); render(); });
  $$('[data-open]', el).forEach(b => b.onclick = () => openPlace(b.dataset.open));
}
function pinIcon(p) {
  return L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 34], html: `<div class="pin ${p.done ? 'done' : p.selected ? '' : 'off'}"><span>${catIcon(p.cat)}</span></div>` });
}

function cityDatesDialog(c) {
  openSheet(`<h2>Dates à ${esc(c.name)}</h2>
    <div class="field-row"><div><label>Arrivée</label><input type="date" id="cs" value="${c.start}"></div><div><label>Départ</label><input type="date" id="ce" value="${c.end}"></div></div>
    <div class="btns"><button class="btn ghost" id="cx">Effacer</button><button class="btn" id="ok">Enregistrer</button></div>`, el => {
    $('#ok', el).onclick = () => { c.start = $('#cs', el).value; c.end = $('#ce', el).value || c.start; extendTrip(c.start, c.end); save(); closeSheet(); render(); };
    $('#cx', el).onclick = () => { c.start = c.end = ''; save(); closeSheet(); render(); };
  });
}
function extendTrip(a, b) {
  if (a && (!S.tripStart || a < S.tripStart)) S.tripStart = a;
  if (b && (!S.tripEnd || b > S.tripEnd)) S.tripEnd = b;
}

function addCityDialog() {
  openSheet(`<h2>Ajouter une ville</h2><input id="q" placeholder="ex : Đà Lạt, Nha Trang, Hà Giang…"><div id="res" style="margin-top:10px"></div>`, el => {
    let t; $('#q', el).focus();
    $('#q', el).oninput = () => { clearTimeout(t); t = setTimeout(async () => {
      const q = $('#q', el).value.trim(); if (q.length < 3) return;
      $('#res', el).innerHTML = '<span class="spinner"></span>';
      try {
        const rs = await nominatim(q, { limit: 5 });
        $('#res', el).innerHTML = `<div class="list">${rs.map((r, i) => `<div class="row tap" data-i="${i}"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${esc(r.display_name)}</div></div></div>`).join('') || '<div class="empty">Rien trouvé</div>'}</div>`;
        $$('[data-i]', el).forEach(row => row.onclick = () => {
          const r = rs[row.dataset.i]; const nd = r.namedetails || {};
          const c = { id: slug(r.name) + '-' + uid().slice(0, 3), name: nd['name:fr'] || r.name, vi: nd['name:vi'] || nd.name || r.name, lat: +r.lat, lng: +r.lon, zoom: 14, start: '', end: '', order: S.cities.length, custom: true };
          S.cities.push(c); save(); closeSheet(); UI.city = c.id; render();
        });
      } catch { $('#res', el).innerHTML = '<p class="muted">Pas de connexion ?</p>'; }
    }, 500); };
  });
}

function searchPlaceDialog(c, day = '') {
  openSheet(`<h2>Chercher un lieu à ${esc(c.name)}</h2>
    <p class="small muted">Nom d’un site, d’une gare, d’un hôtel, d’un restaurant, une adresse… (recherche OpenStreetMap)</p>
    <input id="q" placeholder="ex : gare routière Mỹ Đình, Hotel …"><div id="res" style="margin-top:10px"></div>`, el => {
    let t; $('#q', el).focus();
    $('#q', el).oninput = () => { clearTimeout(t); t = setTimeout(async () => {
      const q = $('#q', el).value.trim(); if (q.length < 3) return;
      $('#res', el).innerHTML = '<span class="spinner"></span>';
      try {
        const rs = (await nominatim(q, { near: c })).filter(r => distM(c, { lat: +r.lat, lng: +r.lon }) < 60000);
        $('#res', el).innerHTML = `<div class="list">${rs.map((r, i) => `<div class="row tap" data-i="${i}"><div class="grow"><div class="t">${esc(r.name || r.display_name.split(',')[0])}</div><div class="s">${esc(r.display_name)}</div></div><span class="chev">${ic('plus')}</span></div>`).join('') || '<div class="empty">Rien trouvé près de cette ville. Essayez le nom vietnamien.</div>'}</div>`;
        $$('[data-i]', el).forEach(row => row.onclick = async () => {
          const p = nomiToPlace(rs[row.dataset.i], c.id); p.desc = p._display; delete p._display; if (day) p.day = day;
          S.places.push(p); await fillViAddress(p); save(); closeSheet(); render(); toast('Ajouté et coché '); openPlace(p.id);
        });
      } catch { $('#res', el).innerHTML = '<p class="muted">Pas de connexion ?</p>'; }
    }, 600); };
  });
}

function addPointHere(c, ll) {
  openSheet(`<h2>Ajouter un lieu ici</h2><label>Nom</label><input id="n" placeholder="ex : Notre hôtel"><label>Catégorie</label>
    <select id="cat">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
    <button class="btn block" style="margin-top:12px" id="ok">Ajouter</button>`, el => {
    $('#ok', el).onclick = async () => {
      const name = $('#n', el).value.trim() || 'Lieu perso';
      const p = { id: `${c.id}-${slug(name)}-${uid().slice(0, 4)}`, cityId: c.id, name, vi: name, lat: ll.lat, lng: ll.lng, cat: $('#cat', el).value, desc: '', tips: '', viAddr: '', selected: true, day: '', done: false, notes: '', verified: true, custom: true };
      S.places.push(p); closeSheet(); await fillViAddress(p); save(); render(); toast('Lieu ajouté ');
    };
  });
}

/* =========================================================
   Fiche d'un lieu : photos, infos, comment y aller, qui demander
   ========================================================= */
function goAdvice(p) {
  const lines = [];
  if (GEO.pos) {
    const d = distM(GEO.pos, p) * 1.3;
    if (d < 1800) lines.push(`${ic('footprints')} <b>À pied</b> : ~${fmtDist(d)}, environ ${fmtMin(d / 1.3)}. Appuyez sur « Y aller à pied » pour être guidés.`);
    else if (d < 8000) lines.push(`${ic('bike')} <b>Grab Bike</b> (moto-taxi) ≈ ${fmtVND(12000 + d / 1000 * 5000)} ou ${ic('car')} <b>Grab Car</b> ≈ ${fmtVND(25000 + d / 1000 * 13000)} · à pied ${fmtMin(d / 1.3)}.`);
    else lines.push(`${ic('car')} <b>Grab Car / taxi</b> conseillé (${fmtDist(d)}) ≈ ${fmtVND(25000 + d / 1000 * 12000)}. Taxis fiables : Mai Linh (vert) ou Vinasun (blanc). Pour une longue distance : bus, train ou excursion.`);
  } else lines.push(ic('map-pin') + ' Activez la localisation pour voir la distance et le temps à pied.');
  lines.push(ic('circle-help') + ' <b>Qui demander ?</b> La réception de votre hôtel (demandez-leur d’écrire l’adresse), un commerçant, un chauffeur Grab ou la police touristique. Montrez-leur la carte en vietnamien ci-dessous : beaucoup de gens ne parlent pas anglais mais liront volontiers.');
  if (p.cat === 'transport') lines.push(ic('ticket') + ' Gardez votre billet à portée (onglet Billets) et arrivez 30 min avant (2 h pour un vol international).');
  return lines.map(l => `<p style="margin:6px 0">${l}</p>`).join('');
}
// Un lieu sans vrai nom vietnamien (nom resté en français, sans accents vietnamiens)
const VI_CHARS = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
const needsVi = p => !p.vi || (!VI_CHARS.test(p.vi) && slug(p.vi) === slug(p.name));
const fixingVi = new Set();
async function ensureVi(p) {
  if (!needsVi(p) || !aiProvider() || fixingVi.has(p.id)) return false;
  fixingVi.add(p.id);
  try {
    const c = city(p.cityId);
    const r = await ai({ system: 'Tu es un expert du Vietnam. Tu donnes le nom vietnamien officiel d’un lieu, avec tous les accents, tel qu’un habitant ou un chauffeur le reconnaîtrait. N’invente pas : si le lieu n’a pas de nom vietnamien propre, traduis le nom de façon naturelle.', effort: 'low', maxTokens: 1500, timeout: 40000,
      schema: { type: 'object', additionalProperties: false, required: ['vi', 'viAddr'], properties: { vi: { type: 'string', description: 'nom vietnamien avec accents' }, viAddr: { type: 'string', description: 'localisation courte en vietnamien (village/quartier, district, province) ou vide si inconnue' } } },
      messages: [{ role: 'user', content: `Lieu : ${p.name}${c ? `, ${c.name} (${c.vi})` : ''}, Vietnam.${p.desc ? ' Infos : ' + p.desc.slice(0, 200) : ''}` }] });
    if (r.vi && VI_CHARS.test(r.vi)) { p.vi = r.vi.trim(); if (!p.viAddr && r.viAddr) p.viAddr = r.viAddr.trim(); save(); return true; }
  } catch (e) { console.warn('nom vietnamien', e); } finally { fixingVi.delete(p.id); }
  return false;
}
async function openPlace(id) {
  const p = place(id); if (!p) return; const c = city(p.cityId);
  const days = daysBetween(S.tripStart, S.tripEnd);
  const souvenirs = (await db.all()).filter(d => d.placeId === p.id);
  const phr = askPhrases(p.vi, p.viAddr);
  openSheet(`
    <div class="gallery" id="gal"><div class="thumb" style="width:100%;height:190px"><span class="spinner"></span></div></div>
    <h2>${catIcon(p.cat)} ${esc(p.name)}</h2>
    <div class="muted">${esc(p.vi)} · ${esc(c?.name || '')} ${!p.verified ? '<span class="badge warn">position approximative</span>' : ''}</div>
    <div class="btns">
      <button class="btn ${p.selected ? 'ghost' : ''}" id="sel">${p.selected ? ic('check') + ' Dans mon voyage' : ic('plus') + ' Ajouter au voyage'}</button>
      <button class="btn ${p.done ? 'ghost' : 'sec'}" id="done">${p.done ? ic('check') + ' Déjà vu' : ic('eye') + ' Marquer comme vu'}</button>
    </div>
    ${p.selected ? `<label>Jour prévu</label><select id="day"><option value="">— pas encore —</option>${days.map(d => `<option value="${d}" ${p.day === d ? 'selected' : ''}>${fmtDate(d)}</option>`).join('')}</select>${days.length ? '' : '<p class="small muted">Réglez les dates du voyage (onglet Voyage) pour choisir un jour.</p>'}` : ''}
    <div class="dmap" id="pmap"></div>
    <h3>Comment y aller</h3>
    <div class="btns">
      <button class="btn" id="walk">${ic('footprints')} Y aller à pied</button>
      <button class="btn sec" id="ext">${isIOS ? ' Ouvrir dans Plans' : ic('map') + ' Google Maps'}</button>
    </div>
    <div class="card small">${goAdvice(p)}</div>
    <h3>À montrer / à dire en vietnamien</h3>
    ${needsVi(p) ? `<div class="notice" id="viFix">${aiProvider() ? '<span class="spinner"></span> Recherche du nom vietnamien de ce lieu…' : 'Ce lieu n’a pas encore de nom vietnamien : ajoutez une clé IA dans les Réglages pour le trouver automatiquement.'}</div>` : ''}
    ${phr.map((x, i) => `<div class="vi-card"><div class="small muted">${esc(x.fr)}</div><div class="vi">${esc(x.vi)}</div>
      <div style="margin-top:6px;display:flex;gap:8px"><button class="btn ghost" data-show="${i}">${ic('maximize-2')} Montrer</button><button class="btn ghost" data-say="${i}">${ic('volume-2')} Écouter</button></div></div>`).join('')}
    ${p.viAddr ? `<div class="small muted">Adresse : ${esc(p.viAddr)}</div>` : ''}
    ${p.desc ? `<h3>À savoir</h3><p>${esc(p.desc)}</p>` : ''}
    ${p.tips ? `<div class="card small">${ic('lightbulb')} ${esc(p.tips)}</div>` : ''}
    <h3>Mes notes</h3><textarea id="notes" placeholder="Horaires, prix payés, impressions…">${esc(p.notes)}</textarea>
    <h3>Souvenirs (${souvenirs.length})</h3>
    <div class="grid3" id="souv">${souvenirs.map(tileHTML).join('')}<button class="tile" id="addSouv">${ic('camera')}</button></div>
    <div class="btns" style="margin-top:16px">
      <button class="btn sec" id="askAI">${ic('sparkles')} Demander au guide</button>
      <button class="btn ghost" id="move">${ic('move')} Corriger la position</button>
    </div>
    ${p.custom ? '<button class="btn danger block" id="del">Supprimer ce lieu</button>' : ''}
  `, el => {
    $('#sel', el).onclick = () => { p.selected = !p.selected; if (!p.selected) p.day = ''; save(); render(); openPlace(id); };
    $('#done', el).onclick = () => { p.done = !p.done; p.doneDate = p.done ? today() : ''; save(); render(); openPlace(id); };
    $('#day', el)?.addEventListener('change', e => { p.day = e.target.value; save(); render(); });
    $('#walk', el).onclick = () => { closeSheet(); startNav(p); };
    $('#ext', el).onclick = () => openExternalMaps(p);
    $$('[data-show]', el).forEach(b => b.onclick = () => showPhrase(phr[b.dataset.show].vi, phr[b.dataset.show].fr));
    $$('[data-say]', el).forEach(b => b.onclick = () => speakVi(phr[b.dataset.say].vi));
    if (needsVi(p) && aiProvider()) ensureVi(p).then(ok => {
      if (ok && $('#viFix', el) && !$('#sheet').classList.contains('hidden')) { const top = $('#sheet').scrollTop; openPlace(id).then(() => { $('#sheet').scrollTop = top; }); render(); }
      else if (!ok && $('#viFix', el)) $('#viFix', el).textContent = 'Nom vietnamien introuvable pour l’instant (pas de connexion ?). Réessayez plus tard.';
    });
    $('#notes', el).onchange = $('#notes', el).oninput = e => { p.notes = e.target.value; save(); };
    addMics(el); addSaveBtn($('#notes', el));
    $('#addSouv', el).onclick = () => photoMenu({ placeId: p.id, date: p.day || '' });
    bindTiles(el);
    $('#askAI', el).onclick = () => { closeSheet(); askGuide(`Nous sommes à ${c?.name}. Donne-nous des conseils pratiques pour visiter « ${p.name} » (${p.vi}) : comment y aller, horaires/prix à vérifier, quoi voir, pièges à éviter, et ce qu'on peut faire juste à côté.`); };
    $('#move', el).onclick = () => { closeSheet(); movePlace(p); };
    $('#del', el)?.addEventListener('click', () => { if (confirm('Supprimer ce lieu ?')) { S.places = S.places.filter(x => x.id !== p.id); save(); closeSheet(); render(); } });
    (async () => {
      const m = L.map($('#pmap', el), { zoomControl: true, attributionControl: true, zoomAnimation: false, fadeAnimation: false, tap: false }); tiles({ r: R, maxZoom: 18 }).addTo(m);
      const pts = [[p.lat, p.lng]]; L.marker([p.lat, p.lng], { icon: pinIcon(p) }).addTo(m);
      const h = p.day ? hotelFor(p.day, await db.all()) : null;
      if (h?.lat) { L.marker([h.lat, h.lng], { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="mapnum hotel">${ic('bed-double')}</div>` }) }).bindTooltip(h.title).addTo(m); pts.push([h.lat, h.lng]); }
      if (GEO.pos && distM(GEO.pos, p) < 30000) { L.marker([GEO.pos.lat, GEO.pos.lng], { icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="me-dot"></div>' }) }).addTo(m); pts.push([GEO.pos.lat, GEO.pos.lng]); }
      if (pts.length > 1) m.fitBounds(pts, { padding: [30, 30], maxZoom: 16 }); else m.setView(pts[0], 15);
      setTimeout(() => m.invalidateSize(), 80);
    })();
    placeImages(p).then(async urls0 => {
      const urls = await Promise.all(urls0.map(cachedImg));
      const g = $('#gal', el); if (!g) return;
      const own = souvenirs.filter(d => d.mime?.startsWith('image/')).slice(0, 3).map(d => URL.createObjectURL(d.blob));
      const all = [...own, ...urls];
      g.innerHTML = all.length ? all.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('') : `<div class="thumb" style="width:100%;height:120px">${catIcon(p.cat)}</div>`;
      $$('img', g).forEach(img => { img.onerror = () => img.remove(); img.onclick = () => openFull(`<img src="${img.src}" style="max-height:85vh">`); });
    });
  });
}
function openExternalMaps(p) {
  const url = isIOS ? `https://maps.apple.com/?daddr=${p.lat},${p.lng}&dirflg=w&q=${encodeURIComponent(p.name)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking`;
  openURL(url);
}
// Dans l'APK (Capacitor), les liens externes s'ouvrent dans l'appli Maps / le navigateur
function openURL(url) { if (window.Capacitor?.isNativePlatform?.()) location.href = url; else window.open(url, '_blank'); }
// Partage d'un fichier : feuille de partage iPhone/Android, ou plugins natifs dans l'APK
async function shareFile(blob, name, title) {
  const P = window.Capacitor?.Plugins;
  if (P?.Filesystem && P?.Share) {
    const data = (await blobToDataURL(blob)).split(',')[1];
    const { uri } = await P.Filesystem.writeFile({ path: name, data, directory: 'CACHE' });
    await P.Share.share({ title, files: [uri] }); return;
  }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
}
function showPhrase(vi, fr) {
  openFull(`<div class="small" style="color:#666;margin-bottom:14px">${esc(fr)}</div><div class="huge">${esc(vi)}</div>
    <button class="btn" style="margin-top:28px" id="say">${ic('volume-2')} Écouter</button>`, f => { $('#say', f).onclick = () => speakVi(vi); });
}
async function speakVi(text) {
  const T = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.TextToSpeech;
  if (T) {
    try {
      const { supported } = await T.isLanguageSupported({ lang: 'vi-VN' }).catch(() => ({ supported: true }));
      if (!supported) {
        if (confirm('La voix vietnamienne n’est pas installée sur ce téléphone.\n\nOuvrir l’installation (gratuite, par Google) ? Ensuite, revenez dans l’appli et touchez à nouveau « Écouter ».')) T.openInstall().catch(() => toast('Réglages Android → Accessibilité → Synthèse vocale → installer le vietnamien'));
        return;
      }
      await T.stop().catch(() => { });
      toast('Lecture…', 1200);
      await T.speak({ text, lang: 'vi-VN', rate: 0.85 });
    } catch (e) { toast('Lecture impossible : ' + (e.message || e)); }
    return;
  }
  if (!('speechSynthesis' in window)) return toast('Lecture vocale non disponible ici : touchez « Montrer » pour afficher la phrase en grand.');
  const u = new SpeechSynthesisUtterance(text); u.lang = 'vi-VN'; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith('vi')); if (v) u.voice = v; else toast('Voix vietnamienne non installée : montrez plutôt le texte.');
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function movePlace(p) {
  go('map'); bigMap.setView([p.lat, p.lng], 17);
  const m = L.marker([p.lat, p.lng], { draggable: true, icon: pinIcon(p), zIndexOffset: 1000 }).addTo(bigMap);
  toast('Faites glisser le repère au bon endroit, puis touchez-le pour valider.', 5000);
  m.on('click', async () => { const ll = m.getLatLng(); p.lat = ll.lat; p.lng = ll.lng; p.verified = true; bigMap.removeLayer(m); await fillViAddress(p); save(); renderMap(); toast('Position enregistrée '); });
}

/* =========================================================
   2. PLAN : grande carte, ma position, guidage à pied
   ========================================================= */
let bigMap, bigTiles, layerPlaces, meMarker, accCircle, routeLine, NAV = null;
// clé de carte ajoutée ou retirée : la grande carte change de fond tout de suite
function refreshTiles() { if (!bigMap) return; bigTiles?.remove(); bigTiles = tiles({ r: R, maxZoom: 19 }).addTo(bigMap); bigTiles.bringToBack(); }
function initBigMap() {
  if (bigMap) return;
  bigMap = L.map('bigmap', { zoomControl: false }).setView([16.2, 106.5], 6);
  bigTiles = tiles({ r: R, maxZoom: 19 }).addTo(bigMap);
  layerPlaces = L.layerGroup().addTo(bigMap);
  bigMap.on('contextmenu', e => {
    const near = [...S.cities].sort((a, b) => distM(a, e.latlng) - distM(b, e.latlng))[0];
    addPointHere(near, e.latlng);
  });
  GEO.listeners.add(updateMe);
}
function renderMap() {
  if (!$('#view-map .map-tuto')) $('#view-map').insertAdjacentHTML('beforeend', `<div class="map-tuto">${tutoButton('carte')}</div>`);
  initBigMap(); setTimeout(() => bigMap.invalidateSize(), 50);
  layerPlaces.clearLayers();
  const ps = S.places.filter(p => p.selected || (UI.mapShowAll && UI.city && p.cityId === UI.city));
  ps.forEach(p => L.marker([p.lat, p.lng], { icon: pinIcon(p) }).bindTooltip(p.name, { direction: 'top', offset: [0, -30] }).on('click', () => openPlace(p.id)).addTo(layerPlaces));
  if (UI.mapPhotos !== false) drawPhotoPins(bigMap, layerPlaces);
  db.all().then(docs => docs.filter(x => x.kind === 'hotel' && x.lat).forEach(h => L.marker([h.lat, h.lng], { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="mapnum hotel">${ic('bed-double')}</div>` }) }).bindTooltip(h.title, { direction: 'top' }).on('click', () => taxiFull(h)).addTo(layerPlaces)));
  if (!renderMap._fitted && !NAV) {
    renderMap._fitted = true;
    const c = UI.city && city(UI.city);
    if (GEO.pos && S.cities.some(c => distM(c, GEO.pos) < 30000)) bigMap.setView([GEO.pos.lat, GEO.pos.lng], 16);
    else if (c) bigMap.setView([c.lat, c.lng], c.zoom);
    else if (ps.length) bigMap.fitBounds(ps.map(p => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 15 });
  }
  startGeo(); updateMe();
}
function updateMe() {
  if (!bigMap || !GEO.pos) return;
  const ll = [GEO.pos.lat, GEO.pos.lng];
  if (!meMarker) { meMarker = L.marker(ll, { icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="me-dot"></div>' }), zIndexOffset: 2000 }).addTo(bigMap); accCircle = L.circle(ll, { radius: GEO.acc || 20, color: '#007aff', weight: 1, fillOpacity: .08 }).addTo(bigMap); }
  meMarker.setLatLng(ll); accCircle.setLatLng(ll).setRadius(GEO.acc || 20);
  if (NAV) updateNav();
}
$('#locateBtn').onclick = () => {
  startGeo(); startCompass();
  if (GEO.pos) bigMap.setView([GEO.pos.lat, GEO.pos.lng], Math.max(bigMap.getZoom(), 16)); else toast('Recherche de votre position…');
};
$('#layerBtn').onclick = () => {
  openSheet(`<h2>Afficher sur le plan</h2>
    <div class="list">
      <div class="row tap" id="o1"><div class="grow">Seulement mes lieux choisis</div>${!UI.mapShowAll ? ic('check') : ''}</div>
      <div class="row tap" id="o2"><div class="grow">Tous les lieux de la ville en cours</div>${UI.mapShowAll ? ic('check') : ''}</div>
      <div class="row tap" id="o3"><div class="grow">Nos photos repérées</div>${UI.mapPhotos !== false ? ic('check') : ''}</div>
    </div>
    <button class="btn ghost block" id="o4" style="margin-top:8px">${ic('images')} Voir toutes nos photos sur la carte</button>
    <h3>Aller à une ville</h3><div class="list">${S.cities.map(c => `<div class="row tap" data-c="${c.id}"><div class="grow">${esc(c.name)}</div><span class="chev">${ic('chevron-right')}</span></div>`).join('')}</div>`, el => {
    $('#o1', el).onclick = () => { UI.mapShowAll = false; closeSheet(); renderMap(); };
    $('#o2', el).onclick = () => { UI.mapShowAll = true; closeSheet(); renderMap(); };
    $('#o3', el).onclick = () => { UI.mapPhotos = UI.mapPhotos === false; closeSheet(); renderMap(); };
    $('#o4', el).onclick = () => { UI.mapPhotos = true; closeSheet(); renderMap(); fitPhotos(); };
    $$('[data-c]', el).forEach(r => r.onclick = () => { const c = city(r.dataset.c); UI.city = c.id; closeSheet(); renderMap(); bigMap.setView([c.lat, c.lng], c.zoom); });
  });
};

async function startNav(p) {
  go('map'); startGeo(); startCompass();
  NAV = { p, route: null, arrived: false };
  bigMap.setView([p.lat, p.lng], 16);
  $('#navbar').classList.remove('hidden');
  $('#navbar').innerHTML = `<div class="arrow">${ic('arrow-up')}</div><div style="flex:1"><div class="big">${esc(p.name)}</div><div class="small" id="navInfo">Recherche de votre position…</div></div><button id="navStop">${ic('x')}</button>`;
  $('#navStop').onclick = stopNav;
  if (!GEO.pos) { for (let i = 0; i < 30 && !GEO.pos; i++) await sleep(500); }
  if (!GEO.pos) { $('#navInfo').textContent = 'Position introuvable. Utilisez « Ouvrir dans Plans ».'; return; }
  await fetchRoute();
  updateNav();
}
async function fetchRoute() {
  const p = NAV.p, a = GEO.pos;
  routeLine?.remove(); routeLine = null;
  try {
    const r = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lng},${a.lat};${p.lng},${p.lat}?overview=full&geometries=geojson`);
    const j = await r.json(); const rt = j.routes?.[0];
    if (rt) {
      NAV.route = { coords: rt.geometry.coordinates.map(([x, y]) => [y, x]), dist: rt.distance, dur: rt.distance / 1.3, from: { ...a } };
      routeLine = L.polyline(NAV.route.coords, { color: '#007aff', weight: 6, opacity: .85 }).addTo(bigMap);
      bigMap.fitBounds(routeLine.getBounds(), { padding: [90, 40] });
      return;
    }
  } catch { }
  routeLine = L.polyline([[a.lat, a.lng], [p.lat, p.lng]], { color: '#007aff', weight: 4, dashArray: '8 8' }).addTo(bigMap);
  toast('Itinéraire détaillé indisponible (réseau) : suivez la flèche.');
}
function updateNav() {
  if (!NAV || !GEO.pos) return;
  const d = distM(GEO.pos, NAV.p);
  const b = bearing(GEO.pos, NAV.p);
  const rel = GEO.heading != null ? (b - GEO.heading + 360) % 360 : b;
  const arrow = $('#navbar .arrow'); if (arrow) arrow.style.transform = `rotate(${rel}deg)`;
  const remaining = NAV.route ? Math.max(d, NAV.route.dist - distM(NAV.route.from, GEO.pos)) : d * 1.3;
  const info = $('#navInfo');
  if (info) info.textContent = d < 35 ? 'Vous êtes arrivés ! ' : `${fmtDist(remaining)} · ${fmtMin(remaining / 1.3)} à pied${GEO.heading == null ? ' · flèche = direction (nord en haut)' : ''}`;
  if (d < 35 && !NAV.arrived) {
    NAV.arrived = true; navigator.vibrate?.(300);
    const p = NAV.p; p.done = true; p.doneDate ||= today(); save();
    openSheet(`<h2>Bienvenue à ${esc(p.name)} ${ic('party-popper')}</h2><p>Marqué comme « vu ». Ajoutez une photo ou le ticket d’entrée en souvenir ?</p>
      <div class="btns"><button class="btn" id="ph">${ic('camera')} Ajouter un souvenir</button><button class="btn ghost" id="cl">Plus tard</button></div>`, el => {
      $('#ph', el).onclick = () => { closeSheet(); photoMenu({ placeId: p.id }); };
      $('#cl', el).onclick = closeSheet;
    });
  }
  // recalcul si on s'éloigne beaucoup du tracé
  if (NAV.route && !NAV.arrived && !NAV.rerouting) {
    const off = Math.min(...NAV.route.coords.filter((_, i) => i % 3 === 0).map(([lat, lng]) => distM(GEO.pos, { lat, lng })));
    if (off > 80) { NAV.rerouting = true; fetchRoute().finally(() => { if (NAV) NAV.rerouting = false; }); }
  }
}
function stopNav() { NAV = null; routeLine?.remove(); routeLine = null; $('#navbar').classList.add('hidden'); syncBack(); }

/* Cartes hors-ligne : les zones affichées sont gardées automatiquement */
function offlineDialog(c) {
  openSheet(`<h2>Carte sans internet : ${esc(c.name)}</h2>
    <p>Chaque morceau de carte que vous regardez est <b>gardé sur le téléphone</b> et reste visible ensuite sans internet.</p>
    <p><b>Pour préparer ${esc(c.name)} :</b> au Wi-Fi de l’hôtel, ouvrez la carte de la ville et parcourez les quartiers où vous irez, en zoomant sur les rues.</p>
    <p class="small muted">Les cartes viennent d’OpenStreetMap (gratuites) : leurs règles interdisent de télécharger une ville entière d’un coup. Votre position GPS, les fiches et les billets marchent sans internet.</p>
    <button class="btn block" id="go">${ic('map')} Ouvrir la carte de ${esc(c.name)}</button>`, el => {
    $('#go', el).onclick = () => { closeSheet(); go('map'); bigMap.setView([c.lat, c.lng], 15); };
  });
}

/* =========================================================
   Outils communs pour les jours du voyage
   ========================================================= */
const CITY_COLORS = ['#e63946', '#fb8500', '#06a77d', '#219ebc', '#7b5cff', '#ff5d8f', '#d99a00', '#2a9d8f', '#c1121f', '#3a86ff'];
const cityColor = c => c ? CITY_COLORS[Math.max(0, S.cities.indexOf(c)) % CITY_COLORS.length] : '#9a94a8';
const tripDays = () => daysBetween(S.tripStart, S.tripEnd);
const cityOn = d => S.dayCity?.[d] && city(S.dayCity[d]) ? [city(S.dayCity[d])] : S.cities.filter(c => c.start && d >= c.start && d <= (c.end || c.start)).sort((a, b) => a.start.localeCompare(b.start));
const nowHM = () => new Date().toTimeString().slice(0, 5);

function tripDatesDialog() {
  openSheet(`<h2>${ic('calendar-days')} Dates du voyage</h2>
    <div class="field-row"><div><label>Départ de France</label><input type="date" id="ts" value="${S.tripStart}"></div><div><label>Retour</label><input type="date" id="te" value="${S.tripEnd}"></div></div>
    <button class="btn block big" style="margin-top:16px" id="ok">C’est noté !</button>`, el => {
    $('#ok', el).onclick = () => {
      S.tripStart = $('#ts', el).value; S.tripEnd = $('#te', el).value || S.tripStart;
      if (S.tripEnd < S.tripStart) S.tripEnd = S.tripStart;
      save(); closeSheet(); render(); toast('Dates enregistrées ');
    };
  });
}
function phrasesSheet() {
  openSheet(`<h2>${ic('languages')} Parler vietnamien</h2><p class="small muted">Touchez une phrase pour l’afficher en grand et la montrer.</p>
    <div class="list">${PHRASES.map((p, i) => `<div class="row tap" data-ph="${i}"><div class="grow"><div class="t">${esc(p[1])}</div><div class="s">${esc(p[0])} · <i>${esc(p[2])}</i></div></div><span class="chev">${ic('maximize-2')}</span></div>`).join('')}</div>
    <button class="btn sec block" id="tr">${ic('sparkles')} Traduire une autre phrase</button>`, el => {
    $$('[data-ph]', el).forEach(r => r.onclick = () => { const p = PHRASES[r.dataset.ph]; showPhrase(p[1], p[0]); });
    $('#tr', el).onclick = () => translateDialog();
  });
}

/* =========================================================
   PRÉVU : billets en haut, puis le programme jour par jour
   ========================================================= */
function miniDocHTML(d) {
  return `<button class="mini-doc" data-doc="${d.id}"><span class="e">${d.type === 'doc' ? ic('file-text') : ic('ticket')}</span><b>${esc(d.title || 'Document')}</b><span class="small muted">${d.day ? fmtDate(d.day) : ''}</span></button>`;
}
function miniPassHTML(f) {
  return `<button class="mini-pass" data-fl="${f.id}"><div class="d">${fmtDate(f.date)} ${esc(f.time || '')}</div><div class="r">${esc(f.from || '?')} → ${esc(f.to || '?')}</div><div class="d">${esc(f.airline || '')} ${esc(f.number || '')}</div><span class="qr">${f.barcode ? ic('qr-code') + ' QR code' : f.docId ? ic('file-text') + ' Billet' : ic('pencil') + ' Compléter'}</span></button>`;
}
function bindMiniDocs(el) {
  $$('[data-doc]', el).forEach(b => b.onclick = () => viewDoc(b.dataset.doc));
  $$('[data-fl]', el).forEach(b => b.onclick = () => { const f = S.flights.find(x => x.id === b.dataset.fl); f.barcode ? showBarcode(f) : f.docId ? viewDoc(f.docId) : flightDialog(f); });
}
/* =========================================================
   PROGRAMME : un tableau
   | date & ville | ce qui est prévu (avec images) | ce qu'on a vécu |
   ========================================================= */
const KINDS = {
  transport: { icon: 'train-front', label: 'Transport (train, bus, bateau)' },
  circuit: { icon: 'bus', label: 'Circuit / excursion' },
  hotel: { icon: 'bed-double', label: 'Hôtel / hébergement' },
  ticket: { icon: 'ticket', label: 'Billet d’entrée / spectacle' },
  food: { icon: 'utensils', label: 'Restaurant / cours de cuisine' },
  doc: { icon: 'file-text', label: 'Document (visa, assurance…)' },
  passport: { icon: 'id-card', label: 'Passeport / identité' },
};
const kindIcon = d => ic(d.kind === 'flight' ? 'plane' : KINDS[d.kind]?.icon || (d.type === 'doc' ? 'file-text' : 'ticket'));
function dayCityDialog(d) {
  const days = tripDays(); const cur = cityOn(d).at(-1);
  openSheet(`<h2>Ville du ${fmtDateLong(d)}</h2>
    <label>Jusqu’au (inclus)</label><select id="until">${days.filter(x => x >= d).map(x => `<option value="${x}">${fmtDateLong(x)}</option>`).join('')}</select>
    <label>Choisir la ville</label>
    <div class="list">${S.cities.map(c => `<div class="row tap" data-c="${c.id}"><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.vi)}</div></div>${cur?.id === c.id ? '<span class="tick">' + ic('check') + '</span>' : ''}</div>`).join('')}</div>
    <div class="btns"><button class="btn ghost" id="other">${ic('plus')} Autre ville</button><button class="btn ghost" id="clear">Aucune ville</button></div>`, el => {
    const apply = id => { for (const x of days.filter(x => x >= d && x <= $('#until', el).value)) { if (id) S.dayCity[x] = id; else delete S.dayCity[x]; } save(); closeSheet(); render(); };
    $$('[data-c]', el).forEach(r => r.onclick = () => apply(r.dataset.c));
    $('#clear', el).onclick = () => apply('');
    $('#other', el).onclick = addCityDialog;
  });
}

function addPlanSheet(d) {
  openSheet(`<h2>Ajouter au ${fmtDateLong(d)}</h2>
    <div class="list">
      <div class="row tap" id="k-visit"><span class="kic">${ic('landmark')}</span><div class="grow"><div class="t">Une visite</div><div class="s">Choisir parmi les sites, avec photos</div></div><span class="chev">${ic('chevron-right')}</span></div>
      <div class="row tap" id="k-flight"><span class="kic">${ic('plane')}</span><div class="grow"><div class="t">Un vol</div><div class="s">La carte d’embarquement et son QR code</div></div><span class="chev">${ic('chevron-right')}</span></div>
      ${Object.entries(KINDS).map(([k, x]) => `<div class="row tap" data-kind="${k}"><span class="kic">${ic(x.icon)}</span><div class="grow"><div class="t">${x.label}</div><div class="s">Avec ou sans billet joint</div></div><span class="chev">${ic('chevron-right')}</span></div>`).join('')}
    </div>`, el => {
    $('#k-visit', el).onclick = () => visitPicker(d);
    $('#k-flight', el).onclick = () => flightDialog(null, d);
    $$('[data-kind]', el).forEach(r => r.onclick = () => planItemDialog({ kind: r.dataset.kind, day: d }));
  });
}

function visitPicker(d) {
  let cur = cityOn(d).at(-1)?.id || S.cities[0].id;
  openSheet(`<h2>Choisir des visites</h2>
    <p class="small muted" style="margin-top:0">${fmtDateLong(d)} · touchez une image pour l’ajouter ou la retirer.</p>
    <div class="chips" id="cc"></div><div class="vgrid" id="vg"></div>
    <div class="btns"><button class="btn ghost" id="srch">${ic('search')} Chercher un lieu</button><button class="btn ghost" id="ai">${ic('sparkles')} Idées de l’IA</button></div>
    <button class="btn block" id="fin">Terminé</button>`, el => {
    const draw = () => {
      $('#cc', el).innerHTML = S.cities.map(c => `<button class="chip ${c.id === cur ? 'on' : ''}" data-cc="${c.id}">${esc(c.name)}</button>`).join('');
      $$('[data-cc]', el).forEach(b => b.onclick = () => { cur = b.dataset.cc; draw(); });
      const ps = S.places.filter(p => p.cityId === cur);
      $('#vg', el).innerHTML = ps.map(p => `<div class="vcard ${p.day === d ? 'on' : ''}" data-v="${p.id}">
        <div class="vimg" data-vimg="${p.id}">${catIcon(p.cat)}</div><span class="vck">${ic('check')}</span>
        <div class="vt">${esc(p.name)}</div><div class="vs">${p.day && p.day !== d ? 'déjà le ' + fmtDate(p.day) : esc(CATEGORIES[p.cat]?.label || '')}</div>
        <button class="vinfo" data-info="${p.id}" aria-label="Infos">i</button></div>`).join('') || '<div class="empty">Aucun lieu pour cette ville.</div>';
      $$('[data-v]', el).forEach(card => card.onclick = e => {
        if (e.target.closest('[data-info]')) return;
        const p = place(card.dataset.v);
        if (p.day === d) { p.day = ''; p.selected = false; } else { p.selected = true; p.day = d; }
        save(); card.classList.toggle('on', p.day === d);
      });
      $$('[data-info]', el).forEach(b => b.onclick = () => openPlace(b.dataset.info));
      $$('[data-vimg]', el).forEach(async im => { const u = (await placeImages(place(im.dataset.vimg)))[0]; if (u) im.innerHTML = `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">`; });
    };
    draw();
    $('#srch', el).onclick = () => searchPlaceDialog(city(cur), d);
    $('#ai', el).onclick = () => aiSuggestDialog(city(cur));
    $('#fin', el).onclick = () => { closeSheet(); render(); };
  });
}

function unplacedSheet(list, days) {
  openSheet(`<h2>Visites sans jour</h2><div class="list">${list.map(p => `<div class="row"><div class="grow tap" data-open="${p.id}"><div class="t">${esc(p.name)}</div><div class="s">${esc(city(p.cityId)?.name || '')}</div></div>
    <select data-assign="${p.id}" style="width:130px"><option value="">Quel jour ?</option>${days.map(d => `<option value="${d}">${fmtDate(d)}</option>`).join('')}</select></div>`).join('')}</div>
    <button class="btn ghost block" id="auto">Répartir automatiquement</button>`, el => {
    $$('[data-assign]', el).forEach(x => x.onchange = () => { place(x.dataset.assign).day = x.value; save(); x.closest('.row').remove(); render(); });
    $$('[data-open]', el).forEach(b => b.onclick = () => openPlace(b.dataset.open));
    $('#auto', el).onclick = () => { autoPlan(); closeSheet(); render(); };
  });
}

// Billet / réservation / circuit… (fichier facultatif)
function planItemDialog({ kind = 'ticket', day = '', doc, person = '' } = {}) {
  const days = tripDays(); const x = doc || { kind, day, title: '', time: '', note: '', person };
  const isHotel = () => $('#kind')?.value === 'hotel';
  openSheet(`<h2>${ic(KINDS[x.kind]?.icon || 'ticket')} ${doc ? 'Modifier' : KINDS[x.kind]?.label || 'Billet'}</h2>
    <label>Type</label><select id="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${x.kind === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
    <label>Nom</label><input id="title" value="${esc(x.title || '')}" placeholder="ex : Hôtel Silk Path, Train de nuit Hanoï → Hué, Passeport…">
    <div class="field-row"><div><label id="dayLbl">Jour</label><select id="day"><option value="">—</option>${days.map(d => `<option value="${d}" ${x.day === d ? 'selected' : ''}>${fmtDate(d)}</option>`).join('')}</select></div><div id="timeBox"><label>Heure</label><input type="time" id="time" value="${esc(x.time || '')}"></div></div>
    <div id="hotelBox">
      <div class="tuto-line">${tutoButton('hotel')}</div>
      <div class="field-row"><div><label>Nombre de nuits</label><input type="number" min="1" max="30" id="nights" value="${esc(x.nights || '')}" placeholder="ex : 2"></div><div><label>Téléphone</label><input type="tel" id="phone" value="${esc(x.phone || '')}"></div></div>
      <label>Adresse (en vietnamien si possible, pour le taxi)</label><textarea id="addr" data-nomic style="min-height:60px" placeholder="ex : 12 Hàng Bạc, Hoàn Kiếm, Hà Nội">${esc(x.addr || '')}</textarea>
      ${aiProvider() ? `<button class="btn ghost block" id="aiAddr" type="button">${ic('sparkles')} Trouver l’adresse en vietnamien</button>` : ''}
    </div>
    ${personSel(x.person || '')}
    <label>Infos (n° de réservation, contact…)</label><textarea id="note">${esc(x.note || '')}</textarea>
    <label>Fichier (photo ou PDF, facultatif)</label><input type="file" id="file" accept="image/*,application/pdf">
    ${doc?.blob ? '<p class="small muted">Un fichier est déjà joint (en choisir un autre le remplace).</p>' : ''}
    <button class="btn block" style="margin-top:16px" id="ok">Enregistrer</button>
    ${doc ? '<button class="btn danger block" style="margin-top:8px" id="del">Supprimer</button>' : ''}`, el => {
    const sync = () => { $('#hotelBox', el).classList.toggle('hidden', !isHotel()); $('#dayLbl', el).textContent = isHotel() ? 'Première nuit' : 'Jour'; $('#timeBox', el).classList.toggle('hidden', ['passport', 'doc'].includes($('#kind', el).value)); };
    $('#kind', el).onchange = sync; sync();
    $('#aiAddr', el)?.addEventListener('click', async () => {
      const name = $('#title', el).value.trim(); if (!name) return toast('Indiquez d’abord le nom de l’hôtel');
      const b = $('#aiAddr', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span> Recherche…';
      try {
        const c = $('#day', el).value && cityOn($('#day', el).value).at(-1);
        const r = await ai({ system: 'Tu donnes l’adresse postale exacte d’un hôtel au Vietnam, écrite en vietnamien avec les accents, telle qu’on la montre à un chauffeur de taxi. Si tu n’es pas sûr, dis-le dans "doute". Réponds uniquement avec le JSON demandé.', messages: [{ role: 'user', content: `${name}${c ? ', ' + c.vi : ''}${$('#addr', el).value ? ' — indice : ' + $('#addr', el).value : ''}` }], effort: 'low', maxTokens: 1500,
          schema: { type: 'object', additionalProperties: false, required: ['addr', 'doute'], properties: { addr: { type: 'string' }, doute: { type: 'string' } } } });
        if (r.addr) $('#addr', el).value = r.addr;
        toast(r.doute ? 'À vérifier : ' + r.doute : 'Adresse trouvée — vérifiez-la avec la réservation', 4500);
      } catch (e) { toast(aiErr(e)); } finally { b.disabled = false; b.innerHTML = `${ic('sparkles')} Trouver l’adresse en vietnamien`; }
    });
    $('#ok', el).onclick = async () => {
      const k = $('#kind', el).value;
      const meta = { type: ['doc', 'passport'].includes(k) ? 'doc' : 'ticket', kind: k, title: $('#title', el).value.trim() || KINDS[k].label, day: $('#day', el).value, time: $('#time', el).value, note: $('#note', el).value.trim(), person: $('#person', el)?.value || '' };
      if (k === 'hotel') { meta.addr = $('#addr', el).value.trim(); meta.phone = $('#phone', el).value.trim(); meta.nights = $('#nights', el).value; if (doc?.lat && doc.addr === meta.addr && doc.title === meta.title) { meta.lat = doc.lat; meta.lng = doc.lng; } }
      meta.date = meta.day || today();
      const f = $('#file', el).files[0];
      $('#ok', el).disabled = true; $('#ok', el).innerHTML = '<span class="spinner"></span> Enregistrement…';
      if (k === 'hotel' && !meta.lat && navigator.onLine) await geocodeHotel(meta);
      if (f) { await storeFile(f, meta); if (doc) await db.del(doc.id); }
      else await db.put({ id: doc?.id || uid(), created: Date.now(), mime: doc?.mime || '', blob: doc?.blob || null, thumb: doc?.thumb || null, ...(doc || {}), ...meta });
      closeSheet(); toast(k === 'hotel' && !meta.lat ? 'Enregistré (position de l’hôtel non trouvée : l’adresse reste affichable au taxi)' : 'Enregistré', 3500); render();
    };
    $('#del', el)?.addEventListener('click', async () => { if (confirm('Supprimer ?')) { await db.del(doc.id); closeSheet(); render(); } });
  });
}

function entrySheet(e) {
  if (!e) return;
  const p = e.placeId && place(e.placeId);
  openSheet(`<div class="gallery" id="eg"></div>
    <h2>${e.mood ? e.mood + ' ' : ''}${esc(p?.name || 'Souvenir')}</h2>
    <div class="muted small">${fmtDateLong(e.date)}${e.time ? ' · ' + esc(e.time) : ''}</div>
    ${e.text ? `<p style="white-space:pre-wrap;font-size:17px">${esc(e.text)}</p>` : ''}
    <div class="btns"><button class="btn ghost" id="edit">Modifier</button>${p ? '<button class="btn ghost" id="pl">Fiche du lieu</button>' : ''}</div>`, async el => {
    $('#edit', el).onclick = () => journalDialog({ entry: e });
    $('#pl', el)?.addEventListener('click', () => openPlace(p.id));
    const g = $('#eg', el);
    for (const [i, id] of (e.photoIds || []).entries()) { const d = await db.get(id); if (!d) continue; const img = document.createElement('img'); img.src = URL.createObjectURL(d.blob); img.onclick = () => photoViewer(e.photoIds, i); g.appendChild(img); }
    if (!g.children.length) g.remove();
  });
}

/* =========================================================
   ACCUEIL : l'affiche du séjour
   ========================================================= */
// Illustration (baie aux pitons karstiques au coucher du soleil), utilisable hors-ligne


function tripRoute() {
  const out = [];
  for (const d of tripDays()) { const c = cityOn(d).at(-1); if (c && out.at(-1)?.id !== c.id) out.push(c); }
  return out;
}
const dayInfo = d => (S.dayInfo[d] ||= {});

/* =========================================================
   NOS JOURS : une carte illustrée par jour
   ========================================================= */
function dayParts(d, docs) {
  const flights = S.flights.filter(f => f.date === d);
  const items = docs.filter(x => (x.type === 'ticket' || x.type === 'doc') && x.day === d);
  const visits = S.places.filter(p => p.selected && p.day === d);
  const entries = S.journal.filter(e => e.date === d);
  const photos = entries.flatMap(e => e.photoIds || []);
  const seen = S.places.filter(p => p.done && p.doneDate === d);
  return { flights, items, visits, entries, photos, seen };
}
function daySummary(d, parts) {
  const s = dayInfo(d).summary;
  if (s) return s;
  const names = [...parts.flights.map(f => `vol ${f.from} → ${f.to}`), ...parts.items.filter(x => x.kind !== 'hotel').map(x => x.title), ...parts.visits.map(p => p.name)];
  return names.length ? names.slice(0, 3).join(' · ') + (names.length > 3 ? '…' : '') : 'Journée libre — touchez pour l’organiser';
}
/* =========================================================
   Éléments d'une journée, triés par heure (vols, billets, visites)
   ========================================================= */
const KCOL = { flight: 'flight', transport: 'flight', circuit: 'visit', hotel: 'hotel', ticket: 'food', food: 'food', doc: 'hotel' };
const placeTime = p => p.time || (p.notes?.match(/Prévu à (\d{1,2})[:h](\d{2})/) || []).slice(1).map(x => x.padStart(2, '0')).join(':');
function dayItems(d, parts) {
  const L = [
    ...parts.flights.filter((f, i, a) => a.findIndex(g => (g.number || '') === (f.number || '') && (g.from || '') === (f.from || '') && (g.time || '') === (f.time || '')) === i).map(f => { const n = parts.flights.filter(g => (g.number || '') === (f.number || '') && (g.from || '') === (f.from || '')).length; return { time: f.time || '', title: `Vol ${f.from || '?'} → ${f.to || '?'}`, sub: [f.airline, f.number, n > 1 ? n + ' cartes d’embarquement' : ''].filter(Boolean).join(' · '), k: 'flight', icon: ic('plane'), fl: f }; }),
    ...parts.items.filter(x => x.kind !== 'hotel' && !(x.kind === 'flight' && parts.flights.length)).map(x => ({ time: x.time || '', title: x.title || 'Billet', sub: (x.note || '').split('\n')[0], k: KCOL[x.kind] || 'food', icon: kindIcon(x), doc: x })),
    ...parts.visits.map(p => ({ time: placeTime(p), title: p.name, sub: p.vi && p.vi !== p.name ? p.vi : '', k: 'visit', icon: catIcon(p.cat), place: p })),
  ].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  // fait : visite cochée, ou heure passée (jours passés : tout)
  const t = today(), hm = nowHM();
  L.forEach(x => { x.done = x.place ? !!x.place.done : d < t || (d === t && !!x.time && x.time < hm && L.some(y => y.time > x.time && y.time <= hm)); });
  return L;
}
const itemIco = x => `<span class="ico" data-k="${x.k}">${x.icon}</span>`;
function itemAct(x) {
  if (x.place) return openPlace(x.place.id);
  if (x.fl) return x.fl.barcode ? showBarcode(x.fl) : flightDialog(x.fl);
  if (x.doc) return viewDoc(x.doc.id);
}
// image d'illustration d'un élément : photo du site, sinon de la ville
async function imgFor(x, c) { let u = x?.place ? (await placeImages(x.place))[0] : null; if (!u && c) u = await cityImage(c); return u; }
function kickerFor(id) {
  const days = tripDays(), t = today(), i = days.indexOf(t);
  if (id === 'home') return i >= 0 ? `${fmtDate(t)} · Jour ${i + 1}/${days.length}` : days.length && t < S.tripStart ? `Départ dans ${Math.round((new Date(S.tripStart + 'T12:00') - new Date(t + 'T12:00')) / 864e5)} jours` : fmtDate(t);
  if (id === 'days') return days.length ? `${fmtDate(S.tripStart)} → ${fmtDate(S.tripEnd)} · ${days.length} jours` : '';
  if (id === 'docs') return 'Hors ligne · luminosité max';
  if (id === 'map') { const c = cityOn(t).at(-1); return c ? c.name : ''; }
  return '';
}

/* =========================================================
   AUJOURD'HUI : ce qu'on fait maintenant, la suite, le billet du jour
   ========================================================= */
async function renderHome() {
  const v = $('#view-home'); const days = tripDays(); const t = today(); const idx = days.indexOf(t);
  if (!days.length) {
    v.innerHTML = `<div class="tuto-line">${tutoButton('decouvrir')}</div><div class="welcome2"><h2>Bienvenue à bord ${ic('globe')}</h2><p class="muted">Deux façons de commencer :</p>
      <button class="btn block" id="hImport">${ic('file-text')} Importer notre programme (PDF)</button>
      <button class="btn ghost block" id="hDates" style="margin-top:8px">${ic('calendar-days')} Saisir les dates moi-même</button></div>
      <button class="btn block papers-btn" id="hPapers" style="margin-top:12px">${ic('id-card')} Passeports & papiers</button>`;
    $('#hImport', v).onclick = importProgramDialog; $('#hDates', v).onclick = tripDatesDialog; $('#hPapers', v).onclick = passportsSheet; return;
  }
  const docs = await db.all();
  const d = idx >= 0 ? t : t < S.tripStart ? days[0] : days.at(-1);
  const parts = dayParts(d, docs); const items = dayItems(d, parts); const c = cityOn(d).at(-1);
  const left = items.filter(x => !x.done);
  const hm = nowHM();
  const cur = idx >= 0 ? ([...left].reverse().find(x => x.time && x.time <= hm) || left[0]) : left[0] || items[0];
  const next = items.filter(x => x !== cur && !x.done && (!cur?.time || !x.time || x.time >= cur.time)).slice(0, 4);
  let pct = 0;
  if (cur?.time && idx >= 0) {
    const toMin = s => +s.slice(0, 2) * 60 + +s.slice(3, 5); const a = toMin(cur.time), b = next[0]?.time ? toMin(next[0].time) : a + 90;
    pct = Math.max(4, Math.min(100, Math.round((toMin(hm) - a) / Math.max(1, b - a) * 100)));
  }
  const before = idx < 0 && t < S.tripStart;
  const tk = parts.flights.find(f => f.barcode) || parts.items.find(x => x.blob && x.kind !== 'hotel');
  const hotel = hotelFor(d, docs);
  const yest = idx > 0 ? days[idx - 1] : null; const askY = yest && !dayInfo(yest).validated;
  const askBk = !FS() && docs.length > 0 && (S.lastExport || '') <= addDays(t, -2);
  $('#title').textContent = before ? (S.tripTitle || 'Vietnam') : idx >= 0 ? 'Aujourd’hui' : 'Voyage terminé';
  v.innerHTML = `
    <div class="tuto-line">${tutoButton('decouvrir')}</div>
    ${before ? `<p class="muted" style="margin:0 2px 12px">Premier jour du voyage${c ? ' · ' + esc(c.name) : ''} :</p>` : ''}
    ${askY ? `<div class="vcard2"><span class="ico">${ic('circle-check')}</span><div class="tx"><div class="t">Hier, c’était comment ?</div><div class="s">Validez la journée et ajoutez vos photos</div></div><button class="btn sm" id="valY">Valider</button><button class="btn sm soft" id="seeY">Voir</button></div>` : ''}
    ${askBk ? `<div class="vcard2"><span class="ico">${ic('save')}</span><div class="tx"><div class="t">${S.lastExport ? 'Sauvegarde à refaire' : 'Pas encore de sauvegarde'}</div><div class="s">${S.lastExport ? 'Dernière : ' + esc(fmtDate(S.lastExport)) + '. ' : ''}Copiez le carnet dans Fichiers / iCloud pour ne rien perdre</div></div><button class="btn sm" id="bkNow">Sauvegarder</button></div>` : ''}
    ${cur ? `<button class="now" id="nowCard">
      <div class="shade"></div>
      ${c ? `<span class="chipc">${esc(c.name)}</span>` : ''}
      <div class="nc">
        <div class="row1">${idx >= 0 ? '<span class="badge-now">MAINTENANT</span>' : `<span class="badge-now">${esc(fmtDate(d).toUpperCase())}</span>`}<span>${esc(cur.time || '')}</span></div>
        <div class="row2">${itemIco(cur)}<h2>${esc(cur.title)}</h2></div>
        ${idx >= 0 && cur.time ? `<div class="prog"><i style="width:${pct}%"></i></div>` : ''}
      </div></button>`
    : `<button class="now" id="nowCard"><div class="shade"></div><div class="nc"><div class="row1"><span class="badge-now">${idx >= 0 ? 'AUJOURD’HUI' : esc(fmtDate(d).toUpperCase())}</span></div><div class="row2"><h2>${esc(daySummary(d, parts))}</h2></div></div></button>`}
    ${cur && idx >= 0 ? `<div class="btns"><button class="btn" id="nowSouv">${ic('camera')} Photo / vidéo ici</button><button class="btn soft" id="nowGo">${cur.place ? ic('navigation') + ' Y aller' : ic('calendar-days') + ' Détails'}</button></div>` : ''}
    ${next.length ? `<h3 class="sec">Ensuite</h3><div class="nlist">${next.map((x, k) => `<button class="nrow" data-nx="${k}"><span class="h">${esc(x.time || '—')}</span>${itemIco(x)}<span class="tx"><span class="t">${esc(x.title)}</span>${x.sub ? `<span class="s">${esc(x.sub)}</span>` : ''}</span></button>`).join('')}</div>` : ''}
    ${hotel ? `<h3 class="sec">Ce soir</h3><div class="hwrap">${hotelCardHTML(hotel)}</div>` : ''}
    ${tk ? `<div class="tk"><span class="ico" data-k="${tk.from ? 'flight' : 'food'}">${tk.from ? ic('plane') : kindIcon(tk)}</span><span class="tx"><div class="t">${esc(tk.from ? `Vol ${tk.from} → ${tk.to}` : tk.title || 'Billet')}</div><div class="s">${esc(tk.from ? [tk.airline, tk.number, tk.time].filter(Boolean).join(' · ') : (tk.note || '').split('\n')[0])}</div></span><button class="btn sm" id="tkShow">${ic('qr-code')} Montrer</button></div>` : ''}
    <div class="btns" style="margin-top:14px"><button class="btn ghost" id="hDay">${ic('calendar-days')} Toute la journée</button><button class="btn ghost" id="hTr">${ic('languages')} Traduire</button></div>
    <button class="btn block papers-btn" id="hPapers" style="margin-top:10px">${ic('id-card')} Passeports & papiers</button>
    <button class="btn block voice-btn" id="hVoice" style="margin-top:10px">${ic('mic')} Parler à l’appli</button>${voiceHelp()}`;
  $('#nowCard', v).onclick = () => cur ? itemAct(cur) : daySheet(d);
  $('#nowSouv', v)?.addEventListener('click', () => photoMenu({ date: d, placeId: cur.place?.id }));
  $('#nowGo', v)?.addEventListener('click', () => cur.place ? startNav(cur.place) : daySheet(d));
  $('#valY', v)?.addEventListener('click', () => { toggleValidate(yest, true); toast('Journée d’hier validée ✓'); render(); });
  $('#seeY', v)?.addEventListener('click', () => daySheet(yest));
  $('#bkNow', v)?.addEventListener('click', () => exportData(true));
  $$('[data-nx]', v).forEach(b => b.onclick = () => itemAct(next[+b.dataset.nx]));
  $('#tkShow', v)?.addEventListener('click', () => tk.from ? showBarcode(tk) : viewDoc(tk.id));
  $('#hDay', v).onclick = () => daySheet(d);
  $('#hTr', v).onclick = () => translateDialog();
  $('#hVoice', v).onclick = voiceCommand;
  $('#hPapers', v).onclick = passportsSheet;
  bindHotel(v, docs);
  (cur?.place ? imgFor(cur, c).then(cachedImg) : dayImage(d, false)).then(u => { if (!u) return; const im = new Image(); im.alt = ''; im.onload = () => $('#nowCard', v)?.prepend(im); im.src = u; });
}

/* =========================================================
   VOYAGE : l'itinéraire puis la liste des jours
   ========================================================= */
function routeStops() {
  const out = [], t = today();
  for (const d of tripDays()) { const c = cityOn(d).at(-1); if (!c) continue; const l = out.at(-1); if (l && l.c.id === c.id) l.end = d; else out.push({ c, start: d, end: d }); }
  out.forEach(s => s.st = s.end < t ? 'done' : s.start <= t ? 'now' : 'todo');
  return out;
}
const dd = d => new Date(d + 'T12:00').getDate();
async function renderDays() {
  const v = $('#view-days'); const days = tripDays();
  if (!days.length) {
    v.innerHTML = `<div class="welcome2"><h2>Préparons le voyage</h2><p class="muted">Importez votre programme ou indiquez les dates du séjour.</p>
      <button class="btn block" id="dImport">${ic('file-text')} Importer le programme (PDF)</button><button class="btn ghost block" id="dDates" style="margin-top:8px">${ic('calendar-days')} Choisir les dates</button></div>`;
    $('#dImport', v).onclick = importProgramDialog; $('#dDates', v).onclick = tripDatesDialog; return;
  }
  const docs = await db.all(); const t = today();
  const stops = routeStops();
  const doneW = stops.length > 1 ? Math.round((stops.filter(s => s.st === 'done').length + (stops.some(s => s.st === 'now') ? .5 : 0)) / (stops.length - 1) * 100) : 0;
  const nf = [...S.flights].filter(f => f.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const unplaced = S.places.filter(p => p.selected && (!p.day || !days.includes(p.day)));
  const nVal = days.filter(d => d < t && dayInfo(d).validated).length, nPast = days.filter(d => d < t).length;
  const rows = days.map((d, i) => {
    const p = dayParts(d, docs); const c = cityOn(d).at(-1); const dt = new Date(d + 'T12:00:00'); const val = dayInfo(d).validated; const h = hotelFor(d, docs);
    return `<button class="drow ${d === t ? 'today' : ''} ${d < t ? 'past' : ''} ${val ? 'val' : ''}" data-day="${d}">
      <span class="db"><small>${dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small><b>${dt.getDate()}</b>${val ? `<span class="vok">${ic('check')}</span>` : ''}</span>
      <span class="tx"><span class="t">Jour ${i + 1} · ${c ? esc(c.name) : 'Ville à choisir'}</span><span class="s">${esc(daySummary(d, p))}</span>
        <span class="meta2">${h ? `<span>${ic('bed-double')} ${esc(h.title)}</span>` : ''}${p.photos.length ? `<span class="p">${ic('camera')} ${p.photos.length}</span>` : ''}${d < t && !val ? '<span class="todo">à valider</span>' : ''}</span></span>
      <span class="th" data-dcover="${d}"></span></button>`;
  });
  const off = S.offlineAt ? new Date(S.offlineAt) : null;
  v.innerHTML = `
    ${stops.length ? `<div class="routec"><div class="hd"><b>L’itinéraire</b><span>${stops.length} étape${stops.length > 1 ? 's' : ''} · ${S.flights.length} vol${S.flights.length > 1 ? 's' : ''}</span></div>
      <div class="stops"><div class="line"><i style="width:${Math.min(100, doneW)}%"></i></div>${stops.map((s, k) => `<button class="stop2 ${s.st}" data-stop="${k}"><span class="dot"></span><span class="n">${esc(s.c.name)}</span><span class="d">${dd(s.start)}${s.end !== s.start ? '–' + dd(s.end) : ''}</span></button>`).join('')}</div>
      ${nf ? `<button class="nf" id="nf"><span class="ico" data-k="flight">${ic('plane')}</span><span><div class="t">Prochain vol · ${esc(nf.from)} → ${esc(nf.to)}</div><div class="s">${esc([fmtDate(nf.date), nf.time, nf.number].filter(Boolean).join(' · '))}</div></span></button>` : ''}</div>` : ''}
    <button class="offc ${off ? 'ok' : ''}" id="offl"><span class="ico">${ic(off ? 'circle-check' : 'download')}</span><span class="tx"><span class="t">${off ? 'Prêt pour le hors-ligne' : 'Préparer le voyage hors-ligne'}</span><span class="s">${off ? 'Plans et photos téléchargés le ' + off.toLocaleDateString('fr-FR') + ' · toucher pour mettre à jour' : 'Plans des villes, hôtels et sites + photos, à faire en Wi-Fi avant de partir'}</span></span></button>
    <div class="dhead2"><h3>Jour par jour</h3><button class="linkbtn" id="imp">Importer un PDF</button></div>
    <div class="tuto-line" style="margin-top:-6px">${tutoButton('programme')}</div>
    ${nPast ? `<p class="small muted" style="margin:-4px 2px 10px">${nVal}/${nPast} journées passées validées</p>` : ''}
    ${unplaced.length ? `<button class="notice" id="unplaced">${unplaced.length} visite(s) choisie(s) sans jour — toucher pour les placer</button>` : ''}
    ${rows.join('')}
    <button class="linkbtn" id="editDates" style="display:block;margin:14px auto">Modifier les dates du voyage</button>`;
  $('#imp', v).onclick = importProgramDialog;
  $('#offl', v).onclick = prepareOffline;
  $('#editDates', v).onclick = tripDatesDialog;
  $('#nf', v)?.addEventListener('click', () => go('docs'));
  $('#unplaced', v)?.addEventListener('click', () => unplacedSheet(unplaced, days));
  $$('[data-stop]', v).forEach(b => b.onclick = () => { const s = stops[+b.dataset.stop]; daySheet(s.st === 'now' && days.includes(t) ? t : s.start); });
  $$('[data-day]', v).forEach(b => b.onclick = () => daySheet(b.dataset.day));
  $$('[data-dcover]', v).forEach(async el => { const u = await dayImage(el.dataset.dcover); if (u) el.style.backgroundImage = `url("${u}")`; });
  if (days.includes(t) && !renderDays._scrolled) { renderDays._scrolled = true; setTimeout(() => $(`[data-day="${t}"]`, v)?.scrollIntoView({ block: 'center' }), 80); }
}

/* =========================================================
   La page d'un jour : Prévu · Vécu · Carte
   ========================================================= */
let dayMap = null;
async function daySheet(d, pane) {
  const days = tripDays(); const i = days.indexOf(d); if (i < 0) return;
  UI.openDay = d; pane ||= UI.dayPane || 'plan'; UI.dayPane = pane;
  const docs = await db.all(); const parts = dayParts(d, docs); const c = cityOn(d).at(-1);
  const info = dayInfo(d); const items = dayItems(d, parts);
  const hotel = hotelFor(d, docs);
  const cur = d === today() ? items.find(x => !x.done) : null;
  const dt = new Date(d + 'T12:00:00');
  const nSouv = parts.entries.length + parts.seen.filter(p => !parts.entries.some(e => e.placeId === p.id)).length;
  const ideas = c ? S.places.filter(p => p.cityId === c.id && !p.selected).slice(0, 6) : [];
  const docsDay = docs.filter(x => (x.type === 'doc' || x.type === 'photo' && !x.entryId) && x.day === d);
  const tl = items.map((x, k) => `<div class="tli ${x.done ? 'done' : ''} ${x === cur ? 'cur' : ''}">
      <div class="rail"><button class="rd" data-ck="${k}" aria-label="Fait">${ic('check')}</button><div class="rl"></div></div>
      <div class="tc" data-it="${k}">${itemIco(x)}<span class="tx">${x.time ? `<span class="h">${esc(x.time)}</span>` : ''}<span class="t">${esc(x.title)}</span>${x.sub ? `<span class="s">${esc(x.sub)}</span>` : ''}</span>
        <button class="cam" data-cam="${k}" aria-label="Ajouter un souvenir">${ic('camera')}</button>
        ${x === cur ? `<div class="acts">${x.place ? `<button class="btn sm" data-go="${k}">${ic('navigation')} Y aller</button><button class="btn sm soft" data-ask="${k}">${ic('circle-help')} Quoi demander</button>` : x.fl || x.doc?.blob ? `<button class="btn sm" data-show="${k}">${ic('qr-code')} Montrer</button>` : ''}</div>` : ''}</div></div>`).join('');
  openSheet(`
    <div class="dhero" id="dhero"><button class="dclose" id="dclose" aria-label="Retour">${ic('arrow-left')}</button><button class="dshare" id="dshare" aria-label="Partager">${ic('share-2')}</button>
      <div class="dhero-txt"><div class="kicker">${esc(dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase())} · JOUR ${i + 1}${info.validated ? ' · ✓ VALIDÉE' : ''}</div>
      <h2>${c ? esc(c.name) : 'Ville à choisir'}</h2><div class="small" style="opacity:.9">${c?.vi ? esc(c.vi) + ' · ' : ''}${items.length} étape${items.length > 1 ? 's' : ''}</div></div></div>
    <div class="segc"><button data-seg="plan">Prévu</button><button data-seg="lived">Vécu${nSouv ? ' · ' + nSouv : ''}</button>${c || hotel?.lat ? '<button data-seg="map">Carte</button>' : ''}</div>
    <div data-pane="plan">
      <p class="dsum big" id="sumTxt">${esc(daySummary(d, parts))}</p>
      <div class="dtools"><button class="chip" id="city">${ic('map-pin')} ${c ? 'Changer la ville' : 'Choisir la ville'}</button><button class="chip" id="editSum">${ic('pencil')} Résumé</button>${tutoButton('journee')}</div>
      <div class="tl" style="margin-top:12px">${tl || '<div class="empty small">Rien de prévu pour l’instant.</div>'}</div>
      <button class="btn ghost block" id="addPlan">${ic('plus')} Ajouter une visite, un billet, un circuit…</button>
      <h3 class="sec">${ic('bed-double')} Où on dort</h3>
      ${hotel ? `<div class="hwrap">${hotelCardHTML(hotel)}</div>` : `<button class="btn ghost block" id="addHotel">${ic('plus')} Ajouter l’hôtel de ce soir (adresse pour le taxi)</button>`}
      ${ideas.length ? `<h3 class="sec">${ic('lightbulb')} Idées à ${esc(c.name)}</h3><div class="nlist">${ideas.map(p => `<div class="nrow"><span class="ico" data-k="visit">${catIcon(p.cat)}</span><button class="tx linkrow" data-open="${p.id}"><span class="t">${esc(p.name)}</span><span class="s">${esc(p.desc || p.vi || '').slice(0, 80)}</span></button><button class="btn sm soft" data-addidea="${p.id}">${ic('plus')}</button></div>`).join('')}</div>` : ''}
      ${parts.visits.length ? `<h3 class="sec">Images des sites</h3><div class="gallery" id="sites"></div>` : ''}
      <h3 class="sec">Remarques</h3>
      <textarea id="note" placeholder="Infos utiles, idées, ce qu’on a pensé de la journée…">${esc(info.note || '')}</textarea>
    </div>
    <div data-pane="lived">
      <div class="btns"><button class="btn" id="addSouv">${ic('camera')} Photo / vidéo</button><button class="btn soft" id="addNote">${ic('notebook-pen')} Note</button></div>
      <button class="btn ghost block" id="addDocD" style="margin-top:8px">${ic('paperclip')} Ajouter un document, un billet, un reçu…</button>
      ${parts.photos.length ? `<h3 class="sec">Nos photos et vidéos</h3><div class="souvs">${parts.photos.slice(0, 12).map((id, k) => `<button data-thumb="${id}" data-ph="${k}"></button>`).join('')}</div>` : ''}
      <h3 class="sec">Notre carnet</h3>
      <div class="lived" id="lived">${parts.entries.map(e => `<div class="lentry tap" data-entry="${e.id}"><div class="ltxt">${e.mood ? `<span class="mood">${e.mood}</span>` : ''}<b>${esc(place(e.placeId)?.name || 'Souvenir')}</b>${e.time ? ` <span class="muted small">${esc(e.time)}</span>` : ''}${e.photoIds?.length ? ` <span class="muted small">· ${e.photoIds.length} ${ic('camera')}${e.photosElsewhere ? ' sur l’autre téléphone' : ''}</span>` : ''}${e.text ? `<div>${esc(e.text)}</div>` : ''}</div></div>`).join('')}
        ${parts.seen.filter(p => !parts.entries.some(e => e.placeId === p.id)).map(p => `<div class="seen tap" data-open="${p.id}">${ic('check')} ${esc(p.name)}</div>`).join('')}
        ${!parts.entries.length && !parts.seen.length ? '<div class="empty small">Les photos, vidéos et mots de cette journée apparaîtront ici.</div>' : ''}</div>
      ${docsDay.length ? `<h3 class="sec">Documents du jour</h3><div class="grid3">${docsDay.map(tileHTML).join('')}</div>` : ''}
    </div>
    <div data-pane="map"><div class="dmap big" id="dmap"></div><div class="legend small muted"><span><i class="lg v"></i> sites</span>${hotel?.lat ? '<span><i class="lg h"></i> hôtel</span>' : ''}<span><i class="lg me"></i> vous</span><span><i class="lg ph"></i> photos</span></div><button class="btn block" id="bigMapBtn">${ic('map')} Ouvrir la carte en grand</button></div>
    <button class="btn block vbtn ${info.validated ? 'on' : ''}" id="valid">${ic('circle-check')} ${info.validated ? 'Journée validée' : d <= today() ? 'Valider la journée' : 'Valider la journée (une fois vécue)'}</button>
    <div class="dnav"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>${ic('chevron-left')} ${i ? 'Jour ' + i : 'Précédent'}</button><button class="btn ghost" id="next" ${i === days.length - 1 ? 'disabled' : ''}>${i < days.length - 1 ? 'Jour ' + (i + 2) : 'Suivant'} ${ic('chevron-right')}</button></div>`, async el => {
    $('#sheet').classList.add('tall'); UI.sheetIsDay = true;
    const show = k => {
      if (k === 'map' && !$('[data-seg="map"]', el)) k = 'plan';
      UI.dayPane = k; $$('[data-seg]', el).forEach(b => b.classList.toggle('on', b.dataset.seg === k)); $$('[data-pane]', el).forEach(p => p.classList.toggle('on', p.dataset.pane === k));
      if (k === 'map') drawMap();
    };
    $$('[data-seg]', el).forEach(b => b.onclick = () => show(b.dataset.seg));
    $('#dclose', el).onclick = userCloseSheet;
    $('#dshare', el).onclick = async () => {
      const txt = `Jour ${i + 1} · ${c?.name || ''} — ${daySummary(d, parts)}\n${items.map(x => `${x.time ? x.time + ' ' : ''}${x.title}`).join('\n')}${hotel ? '\nHôtel : ' + hotel.title : ''}`;
      try { if (navigator.share) await navigator.share({ title: `Jour ${i + 1}`, text: txt }); else { await navigator.clipboard.writeText(txt); toast('Résumé copié'); } } catch { }
    };
    $('#city', el).onclick = () => dayCityDialog(d);
    $('#editSum', el).onclick = () => { const s = prompt('Résumé de la journée', info.summary || ''); if (s !== null) { info.summary = s.trim(); save(); daySheet(d); render(); } };
    $('#addPlan', el).onclick = () => addPlanSheet(d);
    $('#addHotel', el)?.addEventListener('click', () => planItemDialog({ kind: 'hotel', day: d }));
    $('#addSouv', el).onclick = () => photoMenu({ date: d });
    $('#addNote', el).onclick = () => journalDialog({ date: d, noteOnly: true });
    $('#addDocD', el).onclick = () => addDocDialog({ day: d }, () => daySheet(d, 'lived'));
    $('#note', el).oninput = e => { info.note = e.target.value; save(); };
    $('#note', el).onchange = e => { info.note = e.target.value; save(); writeDayText(d); };
    addMics(el); addSaveBtn($('#note', el));
    $('#valid', el).onclick = () => { toggleValidate(d); toast(dayInfo(d).validated ? 'Journée validée ✓' : 'Validation retirée'); daySheet(d); render(); };
    $('#prev', el).onclick = () => daySheet(days[i - 1]);
    $('#next', el).onclick = () => daySheet(days[i + 1]);
    $('#bigMapBtn', el).onclick = () => { UI.openDay = null; closeSheet(); go('map'); const pts = [...parts.visits.map(p => [p.lat, p.lng]), ...(hotel?.lat ? [[hotel.lat, hotel.lng]] : [])]; if (pts.length) bigMap.fitBounds(pts, { padding: [50, 50], maxZoom: 16 }); else if (c) bigMap.setView([c.lat, c.lng], c.zoom || 13); };
    $$('[data-it]', el).forEach(b => b.onclick = e => { if (!e.target.closest('button')) itemAct(items[+b.dataset.it]); });
    $$('[data-ck]', el).forEach(b => b.onclick = () => { const x = items[+b.dataset.ck]; if (!x.place) return itemAct(x); x.place.done = !x.place.done; x.place.doneDate = x.place.done ? d : ''; save(); daySheet(d); render(); });
    $$('[data-cam]', el).forEach(b => b.onclick = () => { const x = items[+b.dataset.cam]; photoMenu({ date: d, placeId: x.place?.id || '' }); });
    $$('[data-go]', el).forEach(b => b.onclick = () => { const p = items[+b.dataset.go].place; UI.openDay = null; closeSheet(); startNav(p); });
    $$('[data-ask]', el).forEach(b => b.onclick = () => openPlace(items[+b.dataset.ask].place.id));
    $$('[data-show]', el).forEach(b => b.onclick = () => itemAct(items[+b.dataset.show]));
    $$('[data-open]', el).forEach(b => b.onclick = () => openPlace(b.dataset.open));
    $$('[data-addidea]', el).forEach(b => b.onclick = () => { const p = place(b.dataset.addidea); p.selected = true; p.day = d; save(); toast(`${p.name} ajouté au jour ${i + 1}`); daySheet(d); render(); });
    $$('[data-entry]', el).forEach(b => b.onclick = () => entrySheet(S.journal.find(e => e.id === b.dataset.entry)));
    $$('[data-ph]', el).forEach(b => b.onclick = () => photoViewer(parts.photos, +b.dataset.ph));
    $$('[data-thumb]', el).forEach(async s => { const x = await db.get(s.dataset.thumb); if (x) { s.style.backgroundImage = `url(${URL.createObjectURL(x.thumb || x.blob)})`; if (x.mime?.startsWith('video/')) s.classList.add('isvid'); } });
    bindHotel(el, docs); bindTiles(el);
    dayImage(d).then(u => { if (u) { const im = new Image(); im.alt = ''; im.onload = () => $('#dhero', el)?.prepend(im); im.src = u; } });
    const g = $('#sites', el);
    (async () => { if (g) for (const p of parts.visits) { const urls = (await placeImages(p)).slice(0, 3); for (const u0 of urls) { const u = await cachedImg(u0); const im = document.createElement('img'); im.src = u; im.alt = p.name; im.title = p.name; im.onerror = () => im.remove(); im.onclick = () => openFull(`<img src="${esc(u)}" style="max-height:80vh"><div style="margin-top:10px;font-weight:600">${esc(p.name)}</div>`); g.appendChild(im); } } })();
    let drawn = false;
    function drawMap() {
      if (drawn) return; drawn = true;
      dayMap?.remove();
      dayMap = L.map($('#dmap', el), { zoomControl: true, attributionControl: true, zoomAnimation: false, fadeAnimation: false, tap: false });
      tiles({ r: R, maxZoom: 18 }).addTo(dayMap);
      const pts = parts.visits.map(p => [p.lat, p.lng]);
      parts.visits.forEach((p, k) => L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: `<div class="mapnum ${p.done ? 'done' : ''}">${k + 1}</div>` }) }).bindTooltip(p.name).on('click', () => openPlace(p.id)).addTo(dayMap));
      if (pts.length > 1) L.polyline(pts, { color: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#1F6FEB', weight: 3, dashArray: '5 7' }).addTo(dayMap);
      if (hotel?.lat) { L.marker([hotel.lat, hotel.lng], { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="mapnum hotel">${ic('bed-double')}</div>` }) }).bindTooltip(hotel.title).addTo(dayMap); pts.push([hotel.lat, hotel.lng]); }
      if (GEO.pos && (!c || distM(GEO.pos, c) < 40000)) { L.marker([GEO.pos.lat, GEO.pos.lng], { icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: '<div class="me-dot"></div>' }) }).addTo(dayMap); pts.push([GEO.pos.lat, GEO.pos.lng]); }
      const lp = L.layerGroup().addTo(dayMap); drawPhotoPins(dayMap, lp, x => x.date === d);
      if (pts.length > 1) dayMap.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
      else if (pts.length) dayMap.setView(pts[0], 15);
      else if (c) dayMap.setView([c.lat, c.lng], c.zoom || 13);
      setTimeout(() => dayMap?.invalidateSize(), 60);
    }
    show(pane);
  });
}

/* =========================================================
   Le « + » : un souvenir en deux gestes
   ========================================================= */
function quickAdd() {
  const d = tripDays().includes(today()) ? today() : '';
  openSheet(`<h2>Ajouter</h2><p class="small muted" style="margin-top:0">${d ? 'Rangé automatiquement dans la journée d’aujourd’hui.' : 'Vous choisirez la journée.'}</p>
    <div class="nlist">
      <button class="nrow" data-q="photo"><span class="ico" data-k="flight">${ic('camera')}</span><span class="tx"><span class="t">Photo ou vidéo</span><span class="s">Avec un commentaire et l’humeur</span></span></button>
      <button class="nrow" data-q="note"><span class="ico" data-k="hotel">${ic('notebook-pen')}</span><span class="tx"><span class="t">Note</span><span class="s">Un mot, une info, une anecdote</span></span></button>
      <button class="nrow" data-q="ticket"><span class="ico" data-k="food">${ic('ticket')}</span><span class="tx"><span class="t">Billet, réservation, reçu</span><span class="s">Photo ou PDF</span></span></button>
      <button class="nrow" data-q="hotel"><span class="ico" data-k="hotel">${ic('bed-double')}</span><span class="tx"><span class="t">Hôtel</span><span class="s">Adresse pour le taxi, nombre de nuits</span></span></button>
      <button class="nrow" data-q="passport"><span class="ico" data-k="visit">${ic('id-card')}</span><span class="tx"><span class="t">Passeport, visa, document</span><span class="s">Rangé au nom de chacun</span></span></button>
      <button class="nrow" data-q="flight"><span class="ico" data-k="flight">${ic('plane')}</span><span class="tx"><span class="t">Vol / carte d’embarquement</span><span class="s">Le QR est relu et réaffiché</span></span></button>
      <button class="nrow" data-q="visit"><span class="ico" data-k="visit">${ic('landmark')}</span><span class="tx"><span class="t">Visite à prévoir</span><span class="s">Un lieu à voir ce jour-là</span></span></button>
    </div>`, el => {
    $$('[data-q]', el).forEach(b => b.onclick = () => {
      const k = b.dataset.q; closeSheet();
      if (k === 'photo') photoMenu({ date: d || today() });
      else if (k === 'note') journalDialog({ date: d || today(), noteOnly: true });
      else if (k === 'ticket') planItemDialog({ kind: 'ticket', day: d });
      else if (k === 'hotel') planItemDialog({ kind: 'hotel', day: d });
      else if (k === 'passport') planItemDialog({ kind: 'passport' });
      else if (k === 'flight') flightDialog(null, d);
      else if (d) visitPicker(d); else go('days');
    });
  });
}

/* =========================================================
   À MONTRER : carte d'embarquement, adresse taxi, phrases
   ========================================================= */
async function showBlockHTML(docs) {
  const t = today();
  const fs = [...S.flights].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const nf = fs.find(f => f.date >= t) || fs.at(-1);
  // toutes les cartes d'embarquement du prochain vol (une par personne)
  const passes = nf ? fs.filter(f => f.date === nf.date && (f.number || '') === (nf.number || '') && (f.from || '') === (nf.from || '')).filter(f => !UI.person || flightPerson(f) === UI.person || !flightPerson(f)) : [];
  const hotel = hotelFor(t, docs) || docs.filter(x => x.kind === 'hotel' && (x.day || '') >= t).sort((a, b) => a.day.localeCompare(b.day))[0];
  const nTk = docs.filter(x => x.type === 'ticket' && x.kind !== 'hotel' && forPerson(x)).length;
  const nDoc = docs.filter(x => isPaper(x) && forPerson(x)).length;
  const passHTML = f => `<div class="bpass">
      <div class="top"><div class="hd"><span>${esc([f.airline, f.number].filter(Boolean).join(' · ').toUpperCase() || 'VOL')}</span><span>${esc(fmtDate(f.date).toUpperCase())}</span></div>
        <div class="rt"><span><div class="code">${esc(f.from || '???')}</div><div class="city">${esc((AIRPORTS[f.from]?.name || '').split(' – ')[0])}${f.time ? ' · ' + esc(f.time) : ''}</div></span>${ic('plane')}<span style="text-align:right"><div class="code">${esc(f.to || '???')}</div><div class="city">${esc((AIRPORTS[f.to]?.name || '').split(' – ')[0])}</div></span></div></div>
      <div class="bot"><button class="qr ${f.barcode ? 'has' : ''}" data-bpqr="${f.id}">${f.barcode ? '' : 'Ajouter le QR du billet'}</button>
        <div class="f"><div><small>Passager</small><b>${esc(f.passenger || flightPerson(f) || '—')}</b></div><div><small>Siège</small><b>${esc(f.seat || '—')}</b></div><div><small>Réservation</small><b>${esc(f.pnr || '—')}</b></div></div></div></div>`;
  return `<button class="btn block papers-btn" id="topPapers">${ic('id-card')} Passeports & papiers${nDoc ? ' · ' + nDoc : ''}</button><div class="tuto-line">${tutoButton('billets')}</div>${personChips()}
    ${passes.length ? `<div class="passes ${passes.length > 1 ? 'multi' : ''}">${passes.map(passHTML).join('')}</div>${passes.length > 1 ? `<p class="small muted" style="text-align:center;margin:6px 0 0">← ${passes.length} cartes d’embarquement, glissez →</p>` : ''}` : `<button class="offc" id="addFl"><span class="ico" data-k="flight">${ic('plane')}</span><span class="tx"><span class="t">Ajouter vos cartes d’embarquement</span><span class="s">Une par personne : le QR est relu et réaffiché en grand</span></span></button>`}
    <h3 class="sec">À portée de main</h3>
    <div class="qrows">
      <button class="nrow" id="qTaxi"><span class="ico" data-k="hotel">${ic('bed-double')}</span><span class="tx"><span class="t">Adresse pour le taxi</span><span class="s">${hotel ? esc(hotel.title) : 'Ajouter l’hôtel et son adresse'}</span></span>${ic('chevron-right', 'chevi')}</button>
      <button class="nrow" id="qTr"><span class="ico">${ic('mic')}</span><span class="tx"><span class="t">Traduire à la voix</span><span class="s">Parlez français, l’appli le dit en vietnamien</span></span>${ic('chevron-right', 'chevi')}</button>
      <button class="nrow" id="qPhr"><span class="ico">${ic('messages-square')}</span><span class="tx"><span class="t">Phrases utiles</span><span class="s">En grand + lues à voix haute</span></span>${ic('chevron-right', 'chevi')}</button>
      <button class="nrow" id="qTk"><span class="ico" data-k="food">${ic('ticket')}</span><span class="tx"><span class="t">Billets & réservations${nTk ? ' · ' + nTk : ''}</span><span class="s">Croisières, trains, entrées…</span></span>${ic('chevron-right', 'chevi')}</button>
      <button class="nrow" id="qDoc"><span class="ico" data-k="visit">${ic('id-card')}</span><span class="tx"><span class="t">Passeports & documents${nDoc ? ' · ' + nDoc : ''}</span><span class="s">Rangés par personne · ${S.settings.pinHash ? 'verrouillés par code · ' : ''}jamais vus par l’IA</span></span>${ic('chevron-right', 'chevi')}</button>
    </div>
    <h3 class="sec" id="wallet">Tout le portefeuille</h3>`;
}
function bindShowBlock(v, docs) {
  $('#topPapers', v)?.addEventListener('click', passportsSheet);
  $$('[data-person]', v).forEach(b => b.onclick = () => { UI.person = b.dataset.person; renderDocs(); });
  $('#addFl', v)?.addEventListener('click', () => flightDialog());
  $$('[data-bpqr]', v).forEach(q => {
    const f = S.flights.find(x => x.id === q.dataset.bpqr); if (!f) return;
    q.onclick = () => f.barcode ? showBarcode(f) : flightDialog(f);
    if (f.barcode && !S.settings.pinHash) (async () => {
      try {
        await loadScript('vendor/bwip-js-min.js');
        const bcid = { QR_CODE: 'qrcode', PDF_417: 'pdf417', AZTEC: 'azteccode', DATA_MATRIX: 'datamatrix', CODE_128: 'code128' }[f.barcode.format] || 'pdf417';
        const cv = document.createElement('canvas'); window.bwipjs.toCanvas(cv, { bcid, text: f.barcode.text, scale: 3, backgroundcolor: 'FFFFFF' }); q.appendChild(cv);
      } catch { q.textContent = 'Toucher pour afficher'; }
    })();
    else if (f.barcode) q.textContent = 'Toucher pour afficher le code';
  });
  $('#qTaxi', v).onclick = () => {
    const h = hotelFor(today(), docs) || docs.filter(x => x.kind === 'hotel').sort((a, b) => (a.day || '').localeCompare(b.day || '')).find(x => (x.day || '') >= today()) || docs.find(x => x.kind === 'hotel');
    if (!h) return planItemDialog({ kind: 'hotel', day: tripDays().includes(today()) ? today() : '' });
    taxiFull(h);
  };
  $('#qTr', v).onclick = () => translateDialog();
  $('#qPhr', v).onclick = phrasesSheet;
  $('#qTk', v).onclick = () => { UI.walletTab = 'ticket'; renderDocs().then(() => $('#wallet')?.scrollIntoView({ behavior: 'smooth' })); };
  $('#qDoc', v).onclick = passportsSheet;
}

/* =========================================================
   Import du programme (PDF) par l'IA, validé jour par jour
   ========================================================= */
const FLIGHT_FIELDS = ['from', 'to', 'date', 'time', 'number', 'airline', 'pnr', 'seat', 'passenger'];
const FLIGHTS_PROP = { type: 'array', description: 'TOUS les vols : chaque tronçon séparément (escales comprises), aller, vols intérieurs et retour, et une ligne par passager si plusieurs passagers sont nommés. Chaque tronçon une seule fois : pas de ligne récapitulative pour le trajet complet, pas de répétition si le vol apparaît sur plusieurs pages', items: { type: 'object', additionalProperties: false, required: FLIGHT_FIELDS, properties: Object.fromEntries(FLIGHT_FIELDS.map(k => [k, { type: 'string', description: { from: 'code IATA 3 lettres du départ', to: 'code IATA 3 lettres de l’arrivée', date: 'AAAA-MM-JJ du départ', time: 'HH:MM locale du départ', passenger: 'nom du passager tel qu’écrit, sinon vide' }[k] || 'sinon vide' }])) } };
const PROGRAM_SCHEMA = { type: 'object', additionalProperties: false, required: ['title', 'start', 'days', 'flights'], properties: {
  flights: FLIGHTS_PROP,
  title: { type: 'string', description: 'titre court du séjour' },
  start: { type: 'string', description: 'date du jour 1 au format AAAA-MM-JJ si elle est indiquée, sinon chaîne vide' },
  days: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['dayNumber', 'date', 'city', 'summary', 'items'], properties: {
    dayNumber: { type: 'integer' },
    date: { type: 'string', description: 'AAAA-MM-JJ si connue, sinon chaîne vide' },
    city: { type: 'string', description: 'ville ou région principale du jour, en français' },
    summary: { type: 'string', description: 'une phrase courte et vivante qui résume la journée' },
    items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['type', 'name', 'vi', 'time', 'note', 'imageQuery', 'addr'], properties: {
      type: { type: 'string', enum: ['visit', 'transport', 'flight', 'hotel', 'circuit', 'food', 'other'] },
      name: { type: 'string', description: 'nom du site ou de l’activité (pour une visite : le nom exact du lieu)' },
      time: { type: 'string', description: 'HH:MM si indiquée, sinon vide' },
      note: { type: 'string', description: 'détails utiles du programme (n° de réservation, point de rendez-vous…), sinon vide' },
      vi: { type: 'string', description: 'pour une visite : nom vietnamien officiel du lieu avec les accents (ex. « Bản Sử Pán »), sinon vide' },
      imageQuery: { type: 'string', description: 'pour une visite : mots-clés en anglais pour trouver une photo du site sur Wikimedia Commons ; sinon vide' },
      addr: { type: 'string', description: 'pour un hôtel : son adresse si elle est indiquée (sinon vide)' },
    } } },
  } } },
} };

function importProgramDialog() {
  if (!aiProvider()) return openSheet(`<h2>${ic('file-text')} Importer le programme</h2><p>Pour lire votre programme, l’appli a besoin d’une clé <b>Claude</b> ou <b>Gemini</b>.</p><button class="btn block" id="set">Ajouter une clé dans les réglages</button>`, el => { $('#set', el).onclick = openSettings; });
  openSheet(`<h2>${ic('file-text')} Importer notre programme</h2>
    <p class="muted">Choisissez le programme du séjour (PDF, photo ou capture). ${aiName()} le lit et vous propose les journées une par une : rien n’est ajouté sans votre accord.</p>
    <label class="photo-pick" for="pf"><span class="e">${ic('file-text')}</span><span id="pfName">Choisir le fichier</span></label>
    <input type="file" id="pf" accept="application/pdf,image/*,.txt" class="hidden">
    <label>Ou collez le texte du programme</label><textarea id="pt" placeholder="Jour 1 : arrivée à Hanoï…"></textarea>
    <label><input type="checkbox" id="keep" checked style="width:auto"> Garder le PDF dans « Billets & documents »</label>
    <button class="btn block big" id="go" style="margin-top:14px">Analyser avec ${aiName()}</button>
    <p class="small muted">${ic('lock')} Seul ce fichier est envoyé à ${aiName()}, après votre confirmation.</p>
    <div id="st" class="small muted"></div>`, el => {
    let file = null;
    $('#pf', el).onchange = e => { file = e.target.files[0]; $('#pfName', el).textContent = file ? file.name : 'Choisir le fichier'; };
    $('#go', el).onclick = async () => {
      const text = $('#pt', el).value.trim();
      if (!file && !text) return toast('Choisissez le fichier du programme');
      if (file && !okToSend(`« ${file.name} »`)) return;
      const btn = $('#go', el); btn.disabled = true; const t0 = Date.now(); const lbl = () => { btn.innerHTML = `<span class="spinner"></span> ${aiName()} lit le programme… ${Math.round((Date.now() - t0) / 1000)} s`; }; lbl(); const tick = setInterval(lbl, 1000);
      try {
        const content = [];
        if (file) content.push(await aiFilePart(file));
        content.push({ type: 'text', text: `${text ? 'Programme :\n' + text + '\n\n' : ''}Lis ce programme de voyage au Vietnam et découpe-le jour par jour. Pour chaque jour : la date si elle figure (sinon vide), la ville principale, un résumé d'une phrase, et la liste des éléments (visites, transports, vols, hôtels, circuits, repas) avec l'heure si indiquée. Liste aussi à part, dans « flights », TOUS les vols du document : chaque tronçon séparément (un vol avec escale = 2 vols, sans ligne récapitulative du trajet complet, sans répétition), aller, vols intérieurs et retour, avec le passager si nommé (une ligne par passager). Ne rien inventer : seulement ce qui est dans le programme. Dates de référence si utiles : début saisi dans l'appli = ${S.tripStart || 'inconnu'}. Aujourd'hui = ${today()}.` });
        const prog = await ai({ system: 'Tu es un assistant de voyage précis. Tu extrais fidèlement un programme de voyage, sans rien ajouter.', messages: [{ role: 'user', content }], schema: PROGRAM_SCHEMA, maxTokens: 32000, effort: 'medium', timeout: 300000 }).finally(() => clearInterval(tick));
        if (!prog.days?.length) throw new Error('Aucune journée trouvée dans ce document');
        let pdfId = '';
        const twin = file && (await db.all()).find(d => d.kind === 'doc' && d.blob?.size === file.size);
        if (twin) pdfId = twin.id;
        else if (file && $('#keep', el).checked) pdfId = (await storeFile(file, { type: 'doc', kind: 'doc', title: prog.title || 'Programme du séjour', day: '' })).id;
        reviewProgram(prog, pdfId);
      } catch (e) { clearInterval(tick); btn.disabled = false; btn.textContent = `Analyser avec ${aiName()}`; $('#st', el).textContent = aiErr(e); }
    };
  });
}

function reviewProgram(prog, pdfId) {
  const days = prog.days.sort((a, b) => a.dayNumber - b.dayNumber);
  const decisions = days.map(() => null); // true = OK, false = ignoré
  const keepItem = days.map(d => d.items.map(() => true));
  let start = /^\d{4}-\d{2}-\d{2}$/.test(prog.start) ? prog.start : (/^\d{4}-\d{2}-\d{2}$/.test(days[0].date) ? days[0].date : S.tripStart || '');
  const dateOf = (x, k) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : start ? addDays(start, (x.dayNumber || k + 1) - 1) : '';
  const TYPE = { visit: 'landmark', transport: 'train-front', flight: 'plane', hotel: 'bed-double', circuit: 'bus', food: 'utensils', other: 'map-pin' };
  let k = 0;
  const step = () => {
    const x = days[k]; const date = dateOf(x, k);
    openSheet(`<div class="review-top"><span>Proposition de ${aiName()}</span><b>${k + 1} / ${days.length}</b></div>
      <div class="rbar"><i style="width:${Math.round(k / days.length * 100)}%"></i></div>
      ${!start ? `<div class="card"><label style="margin-top:0">Le programme ne donne pas de dates : quel est le jour 1 ?</label><input type="date" id="st"></div>` : ''}
      <div class="rday"><div class="kicker dark">Jour ${x.dayNumber || k + 1}${date ? ' · ' + fmtDateLong(date) : ''}</div>
        <h2>${esc(x.city || 'Ville ?')}</h2><p class="dsum big">${esc(x.summary)}</p>
        <div class="plist">${x.items.map((it, j) => `<label class="prow2 rit"><input type="checkbox" data-j="${j}" ${keepItem[k][j] ? 'checked' : ''}><span class="pic">${ic(TYPE[it.type] || 'map-pin')}</span><span class="grow"><span class="t">${esc(it.name)}</span><span class="s">${[it.time, it.note].filter(Boolean).map(esc).join(' · ')}</span></span></label>`).join('') || '<div class="empty small">Pas d’élément ce jour-là.</div>'}</div></div>
      <p class="small muted">Décochez ce qui ne convient pas. Vous pourrez tout modifier ensuite.</p>
      <div class="btns"><button class="btn ghost" id="no">Ignorer ce jour</button><button class="btn" id="yes">${ic('check')} C’est bon</button></div>
      <div class="btns"><button class="btn ghost" id="back" ${k === 0 ? 'disabled' : ''}>${ic('chevron-left')} Précédent</button><button class="btn ghost" id="all">Tout accepter (${days.length - k})</button></div>`, el => {
      $('#sheet').classList.add('tall');
      $('#st', el)?.addEventListener('change', e => { start = e.target.value; step(); });
      $$('[data-j]', el).forEach(cb => cb.onchange = () => { keepItem[k][+cb.dataset.j] = cb.checked; });
      const need = () => { if (!start) { toast('Indiquez d’abord la date du jour 1'); return false; } return true; };
      $('#yes', el).onclick = () => { if (!need()) return; decisions[k] = true; next(); };
      $('#no', el).onclick = () => { decisions[k] = false; next(); };
      $('#back', el).onclick = () => { k--; step(); };
      $('#all', el).onclick = () => { if (!need()) return; for (let j = k; j < days.length; j++) if (decisions[j] === null || j === k) decisions[j] = true; k = days.length; finish(); };
    });
  };
  const next = () => { k++; if (k < days.length) step(); else finish(); };
  const finish = () => {
    const chosen = days.map((x, j) => ({ x, j, date: dateOf(x, j) })).filter(o => decisions[o.j]);
    if (!chosen.length) { closeSheet(); return toast('Rien n’a été ajouté'); }
    openSheet(`<h2>Tout est prêt ${ic('sparkles')}</h2><p>${chosen.length} jour(s) validé(s) sur ${days.length}${prog.flights?.length ? ` et ${prog.flights.length} vol(s) trouvé(s) (escales comprises)` : ''}. Ajouter au voyage ?</p>
      <div class="btns"><button class="btn ghost" id="redo">${ic('chevron-left')} Revoir</button><button class="btn" id="apply">Ajouter au voyage</button></div><div id="pr" class="small muted"></div>`, el => {
      $('#redo', el).onclick = () => { k = 0; step(); };
      $('#apply', el).onclick = async () => {
        $('#apply', el).disabled = true;
        await applyProgram(chosen, keepItem, prog, pdfId, m => { const p = $('#pr', el); if (p) p.textContent = m; });
        closeSheet(); toast(`${chosen.length} jour(s) ajouté(s)${prog._nFlights ? ` · ${prog._nFlights} vol(s) dans « Billets → Vols »` : ''}`, 4500); go('days');
      };
    });
  };
  step();
}
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

async function findOrCreateCity(name) {
  if (!name) return null;
  const n = slug(name);
  const hit = S.cities.find(c => slug(c.name) === n || slug(c.vi) === n || n.includes(slug(c.name)) || slug(c.name).includes(n) || n.includes(slug(c.vi)));
  if (hit) return hit;
  try {
    const r = (await nominatim(name, { limit: 1 }))[0];
    if (r) { const nd = r.namedetails || {}; const c = { id: slug(name) + '-' + uid().slice(0, 3), name, vi: nd['name:vi'] || nd.name || r.name, lat: +r.lat, lng: +r.lon, zoom: 13, start: '', end: '', order: S.cities.length, custom: true }; S.cities.push(c); return c; }
  } catch { }
  return null;
}
async function applyProgram(chosen, keepItem, prog, pdfId, progress) {
  if (prog.title) S.tripTitle ||= prog.title.length < 40 ? prog.title : '';
  const KIND = { transport: 'transport', flight: 'flight', hotel: 'hotel', circuit: 'circuit', food: 'food', other: 'ticket' };
  const nFlights = addFlights(prog.flights, pdfId); prog._nFlights = nFlights;
  const have = new Set((await db.all()).map(d => `${d.date}|${slug(d.title || '')}`));
  for (const [n, { x, j, date }] of chosen.entries()) {
    progress(`Jour ${n + 1}/${chosen.length} : ${x.city}…`);
    extendTrip(date, date);
    const c = await findOrCreateCity(x.city);
    if (c) S.dayCity[date] = c.id;
    dayInfo(date).summary = x.summary;
    for (const [m, it] of x.items.entries()) {
      if (!keepItem[j][m]) continue;
      if (it.type === 'visit') {
        const ns = slug(it.name);
        let p = S.places.find(p => (!c || p.cityId === c.id) && (slug(p.name) === ns || slug(p.vi) === ns || slug(p.name).includes(ns) || ns.includes(slug(p.name))));
        if (!p) {
          p = { id: `${c?.id || 'vn'}-${slug(it.name)}-${uid().slice(0, 4)}`, cityId: c?.id || '', name: it.name, vi: it.vi && VI_CHARS.test(it.vi) ? it.vi : it.name, lat: c?.lat || 16.2, lng: c?.lng || 106.5, cat: 'incontournable', desc: it.note || '', tips: '', viAddr: '', selected: true, day: date, done: false, notes: '', verified: false, custom: true, imageQuery: it.imageQuery || '' };
          try {
            const rs = await nominatim(`${it.name}${c ? ' ' + c.vi : ''}`, { near: c || undefined, limit: 1 });
            if (rs[0] && (!c || distM(c, { lat: +rs[0].lat, lng: +rs[0].lon }) < 60000)) { const q = nomiToPlace(rs[0], p.cityId); Object.assign(p, { lat: q.lat, lng: q.lng, vi: q.vi || p.vi, cat: q.cat !== 'autre' ? q.cat : p.cat, verified: true }); }
          } catch { }
          S.places.push(p);
        }
        p.selected = true; p.day = date; if (it.imageQuery && !p.imageQuery) p.imageQuery = it.imageQuery;
        if (it.time) { p.time = it.time; p.notes = p.notes || `Prévu à ${it.time}`; }
      } else {
        if (it.type === 'flight' && prog.flights?.length) continue;
        const key = `${date}|${slug(it.name)}`; if (have.has(key)) continue; have.add(key);
        const meta = { id: uid(), created: Date.now(), type: 'ticket', kind: KIND[it.type] || 'ticket', title: it.name, time: it.time, note: it.note, day: date, date, mime: '', blob: null, thumb: null };
        if (it.type === 'hotel') { meta.addr = it.addr || ''; if (navigator.onLine) await geocodeHotel(meta); }
        await db.put(meta);
      }
    }
    save();
  }
  if (pdfId) { const d = await db.get(pdfId); if (d) { d.day = ''; await db.put(d); } }
  save();
}

function autoPlan() {
  const days = daysBetween(S.tripStart, S.tripEnd); let n = 0;
  for (const c of S.cities.filter(c => c.start)) {
    const cd = days.filter(d => d >= c.start && d <= (c.end || c.start)); if (!cd.length) continue;
    let todo = S.places.filter(p => p.selected && p.cityId === c.id && (!p.day || !days.includes(p.day)) && p.cat !== 'transport');
    const load = Object.fromEntries(cd.map(d => [d, S.places.filter(p => p.day === d).length]));
    while (todo.length) {
      const d = cd.reduce((a, b) => load[a] <= load[b] ? a : b);
      const seed = todo.shift(); seed.day = d; load[d]++; n++;
      todo.sort((a, b) => distM(seed, a) - distM(seed, b));
      const per = Math.ceil((todo.length + 1) / cd.length);
      for (let k = 1; k < Math.min(per, 4) && todo.length && distM(seed, todo[0]) < 2500; k++) { const x = todo.shift(); x.day = d; load[d]++; n++; }
    }
  }
  save(); toast(n ? `${n} lieu(x) répartis ` : 'Rien à répartir : définissez les dates des villes.');
}

/* =========================================================
   4. BILLETS & SOUVENIRS : vols + QR code, tickets, photos, PDF
   ========================================================= */
function tileHTML(d) {
  if (d.type === 'doc' && S.settings.pinHash && !UI.unlocked) return `<button class="tile locked" data-doc="${d.id}">${ic('lock')}<span class="cap">${esc(d.title || '')}</span></button>`;
  const img = (d.thumb || (d.mime?.startsWith('image/') && d.blob)) ? `<img src="${URL.createObjectURL(d.thumb || d.blob)}" alt="">` : (d.mime === 'application/pdf' ? ic('file-text') : ic('paperclip'));
  return `<button class="tile" data-doc="${d.id}">${img}<span class="cap">${esc(d.title || '')}</span></button>`;
}
function bindTiles(el) { $$('[data-doc]', el).forEach(b => b.onclick = () => viewDoc(b.dataset.doc)); }

async function renderDocs() {
  const v = $('#view-docs');
  if (S.settings.pinHash && !UI.unlocked) {
    const docs0 = await db.all();
    v.innerHTML = `${await showBlockHTML(docs0)}<div class="card welcome lockcard" style="text-align:center"><div class="pp-ic">${ic('lock')}</div><h2>Portefeuille protégé</h2><p class="muted">Billets, passeports et documents s’affichent avec votre code.</p><button class="btn block" id="unl">Déverrouiller</button></div>`;
    bindShowBlock(v, docs0);
    $('#unl', v).onclick = async () => { if (await unlockDocs()) renderDocs(); };
    return;
  } const docs = await db.all();
  const tab = UI.walletTab;
  const tabs = { flights: ic('plane') + ' Vols', ticket: ic('ticket') + ' Billets & résas', doc: ic('file-text') + ' Documents' };
  let body = '';
  if (tab === 'flights') {
    const fs = [...S.flights].filter(f => !UI.person || !flightPerson(f) || flightPerson(f) === UI.person).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    let lastLeg = '';
    body = fs.map(f => { const leg = flightLeg(f), who = flightPerson(f); const hd = leg !== lastLeg ? `<h3 class="sec">${ic('plane')} ${leg}</h3>` : ''; lastLeg = leg; return hd + `<div class="pass">
      <div class="small" style="opacity:.85">${esc(f.airline || 'Vol')} ${esc(f.number || '')} · ${fmtDate(f.date)} ${esc(f.time || '')}${who ? ' · ' + esc(who) : ''}</div>
      <div class="route"><span>${esc(f.from || '???')}</span><span class="plane">${ic('plane')}</span><span>${esc(f.to || '???')}</span></div>
      <div class="small" style="opacity:.85;display:flex;justify-content:space-between"><span>${esc(AIRPORTS[f.from]?.name || '')}</span><span>${esc(AIRPORTS[f.to]?.name || '')}</span></div>
      <div class="meta" style="margin-top:10px"><div>Passager<b>${esc(f.passenger || '—')}</b></div><div>Siège<b>${esc(f.seat || '—')}</b></div><div>Réservation<b>${esc(f.pnr || '—')}</b></div></div>
      <div class="actions">${f.barcode ? '<button data-qr="' + f.id + '">' + ic('qr-code') + ' QR / code</button>' : ''}${f.docId ? '<button data-fdoc="' + f.docId + '">' + ic('file-text') + ' Billet</button>' : ''}<button data-fedit="${f.id}">${ic('pencil')}</button></div></div>`; }).join('')
      || '<div class="empty"><div class="big">' + ic('plane') + '</div>Ajoutez vos vols. Importez la carte d’embarquement (photo, capture ou PDF) : l’appli lit le QR code et le réaffiche en grand.</div>';
    body += `<button class="btn block" id="addFlight">${ic('plus')} Ajouter un vol</button>
      <p class="small muted">Conseil : si la compagnie propose « Ajouter à Apple Wallet / Google Wallet », faites-le aussi : c’est le plus fiable à l’embarquement. Gardez une capture d’écran en secours.</p>`;
  } else {
    const ds = docs.filter(d => d.type === tab && forPerson(d)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    body = ds.length ? `<div class="grid3">${ds.map(tileHTML).join('')}</div>` : `<div class="empty"><div class="big">${tabs[tab].split(' ')[0]}</div>Rien pour l’instant.</div>`;
    body += `<button class="btn block" style="margin-top:12px" id="addDoc">${ic('plus')} Ajouter</button>`;
  }
  v.innerHTML = `${await showBlockHTML(docs)}<div class="chips">${Object.entries(tabs).map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-wt="${k}">${l}</button>`).join('')}</div>${body}`;
  bindShowBlock(v, docs);
  $$('[data-wt]', v).forEach(b => b.onclick = () => { UI.walletTab = b.dataset.wt; const y = v.scrollTop; renderDocs().then(() => v.scrollTop = y); });
  $('#addFlight', v)?.addEventListener('click', () => flightDialog());
  $('#addDoc', v)?.addEventListener('click', () => planItemDialog({ kind: tab === 'doc' ? 'doc' : 'ticket' }));
  $$('[data-qr]', v).forEach(b => b.onclick = () => showBarcode(S.flights.find(f => f.id === b.dataset.qr)));
  $$('[data-fdoc]', v).forEach(b => b.onclick = () => viewDoc(b.dataset.fdoc));
  $$('[data-fedit]', v).forEach(b => b.onclick = () => flightDialog(S.flights.find(f => f.id === b.dataset.fedit)));
  bindTiles(v);
}

function flightDialog(f, day = '') {
  const isNew = !f; f = f ? { ...f } : { id: uid(), from: '', to: '', date: day || '', time: '', number: '', airline: '', pnr: '', seat: '', passenger: '', docId: '', barcode: null };
  const ap = Object.entries(AIRPORTS).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join('');
  openSheet(`<h2>${isNew ? 'Nouveau vol' : 'Modifier le vol'}</h2>
    <label>Carte d’embarquement / billet (photo, capture d’écran ou PDF)</label>
    <input type="file" id="file" accept="image/*,application/pdf">
    <div id="fstat" class="small muted" style="margin-top:6px">${f.barcode ? ic('check') + ' Code lu : ' + esc(f.barcode.format) : f.docId ? ic('check') + ' Fichier joint' : ''}</div>
    <button class="btn sec block" id="aiRead" style="margin-top:8px">${ic('sparkles')} Remplir automatiquement avec l’IA</button>
    <datalist id="aps">${ap}</datalist>
    <div class="field-row"><div><label>Départ (code)</label><input id="from" list="aps" value="${esc(f.from)}" placeholder="CDG" autocapitalize="characters"></div><div><label>Arrivée (code)</label><input id="to" list="aps" value="${esc(f.to)}" placeholder="HAN" autocapitalize="characters"></div></div>
    <div class="field-row"><div><label>Date</label><input type="date" id="date" value="${esc(f.date)}"></div><div><label>Heure</label><input type="time" id="time" value="${esc(f.time)}"></div></div>
    <div class="field-row"><div><label>Compagnie</label><input id="airline" value="${esc(f.airline)}"></div><div><label>N° de vol</label><input id="number" value="${esc(f.number)}" placeholder="VN18"></div></div>
    <div class="field-row"><div><label>Réservation (PNR)</label><input id="pnr" value="${esc(f.pnr)}"></div><div><label>Siège</label><input id="seat" value="${esc(f.seat)}"></div></div>
    <label>Passager (nom sur le billet)</label><input id="passenger" value="${esc(f.passenger)}">
    ${personSel(flightPerson(f))}
    <label>Texte du code (si saisi à la main)</label><input id="bc" value="${esc(f.barcode?.text || '')}" placeholder="facultatif">
    <div class="btns"><button class="btn ghost" id="cancel">${isNew ? 'Annuler' : 'Supprimer'}</button><button class="btn" id="ok">Enregistrer</button></div>`, el => {
    let file = null;
    $('#file', el).onchange = async e => {
      file = e.target.files[0]; if (!file) return;
      $('#fstat', el).innerHTML = '<span class="spinner"></span> Lecture du code…';
      const bc = await decodeBarcode(file);
      if (bc) { f.barcode = bc; $('#bc', el).value = bc.text; $('#fstat', el).textContent = `Code ${bc.format} lu`; fillFromBCBP(bc.text, el); }
      else $('#fstat', el).textContent = 'Code non détecté : le fichier sera affiché tel quel (recadrez la photo sur le code si besoin).';
    };
    $('#aiRead', el).onclick = async () => {
      if (!file) return toast('Choisissez d’abord le fichier du billet');
      const b = $('#aiRead', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span> Lecture…';
      try {
        const r = await aiReadTicket(file);
        const x = r.flights?.[0]; if (!x) throw new Error('Aucun vol trouvé');
        for (const k of ['from', 'to', 'date', 'time', 'number', 'airline', 'pnr', 'seat', 'passenger']) if (x[k]) $('#' + k, el).value = x[k];
        if (r.flights.length > 1) toast(`${r.flights.length} vols trouvés : le 1er est rempli, les autres ajoutés.`, 4000);
        f._extra = r.flights.slice(1);
      } catch (e) { toast(aiErr(e)); } finally { b.disabled = false; b.textContent = 'Remplir automatiquement avec l’IA'; }
    };
    $('#cancel', el).onclick = async () => { if (!isNew && confirm('Supprimer ce vol ?')) { S.flights = S.flights.filter(x => x.id !== f.id); if (f.docId) await db.del(f.docId); save(); renderAll(); } closeSheet(); };
    $('#ok', el).onclick = async () => {
      for (const k of ['from', 'to', 'date', 'time', 'number', 'airline', 'pnr', 'seat', 'passenger']) f[k] = $('#' + k, el).value.trim();
      f.from = f.from.toUpperCase(); f.to = f.to.toUpperCase(); f.person = $('#person', el)?.value || '';
      const t = $('#bc', el).value.trim(); if (t && (!f.barcode || f.barcode.text !== t)) f.barcode = { text: t, format: f.barcode?.format || 'PDF_417' }; if (!t) f.barcode = null;
      if (file) { const d = await storeFile(file, { type: 'flight', title: `${f.from}→${f.to} ${f.number}`, date: f.date }); f.docId = d.id; }
      const extras = f._extra || []; delete f._extra;
      S.flights = S.flights.filter(x => x.id !== f.id).concat(f);
      addFlights(extras, f.docId); dedupeFlights();
      S.flights.forEach(x => extendTrip(x.date, x.date));
      save(); closeSheet(); renderAll(); toast('Vol enregistré ');
    };
  });
}
// Décodage du format IATA BCBP (cartes d'embarquement) pour pré-remplir
function fillFromBCBP(t, el) {
  if (!/^M[1-4]/.test(t) || t.length < 58) return;
  const name = t.slice(2, 22).trim().replace('/', ' '), pnr = t.slice(23, 30).trim(), from = t.slice(30, 33), to = t.slice(33, 36), car = t.slice(36, 39).trim(), num = t.slice(39, 44).trim().replace(/^0+/, ''), jd = +t.slice(44, 47), seat = t.slice(48, 52).trim().replace(/^0+/, '');
  const set = (k, v) => { if (v && !$('#' + k, el).value) $('#' + k, el).value = v; };
  set('passenger', name); set('pnr', pnr); set('from', from); set('to', to); set('number', car + num); set('seat', seat);
  if (jd && !$('#date', el).value) { const y = new Date().getFullYear(); let d = new Date(Date.UTC(y, 0, jd)); if (d < new Date(Date.now() - 60 * 864e5)) d = new Date(Date.UTC(y + 1, 0, jd)); $('#date', el).value = d.toISOString().slice(0, 10); }
}

/* Lecture / génération de QR, PDF417, Aztec… */
const loadScript = src => (loadScript[src] ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = e => { delete loadScript[src]; rej(e); }; document.head.appendChild(s); }));
let pdfjs = null;
async function getPdf() { if (!pdfjs) { pdfjs = await import('./vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href; } return pdfjs; }
async function fileToCanvases(file, scale = 3) {
  if (file.type === 'application/pdf') {
    const lib = await getPdf(); const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise; const out = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 4); i++) { const pg = await pdf.getPage(i); const vp = pg.getViewport({ scale }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push(c); }
    return out;
  }
  const bmp = await createImageBitmap(file); const out = [];
  for (const max of [1600, 2600, 900]) { const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); out.push(c); }
  return out;
}
async function decodeBarcode(file) {
  try {
    if ('BarcodeDetector' in window) {
      try { const det = new BarcodeDetector({ formats: ['qr_code', 'pdf417', 'aztec', 'data_matrix'] }); for (const c of await fileToCanvases(file)) { const r = await det.detect(c); if (r[0]) return { text: r[0].rawValue, format: { qr_code: 'QR_CODE', pdf417: 'PDF_417', aztec: 'AZTEC', data_matrix: 'DATA_MATRIX' }[r[0].format] || r[0].format }; } } catch { }
    }
    await loadScript('vendor/zxing.min.js'); const Z = window.ZXing;
    const hints = new Map(); hints.set(Z.DecodeHintType.TRY_HARDER, true);
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.PDF_417, Z.BarcodeFormat.AZTEC, Z.BarcodeFormat.DATA_MATRIX, Z.BarcodeFormat.CODE_128]);
    const reader = new Z.MultiFormatReader(); reader.setHints(hints);
    for (const c of await fileToCanvases(file)) {
      try { const src = new Z.HTMLCanvasElementLuminanceSource(c); const r = reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(src)), hints); return { text: r.getText(), format: Z.BarcodeFormat[r.getBarcodeFormat()] }; } catch { }
    }
  } catch (e) { console.warn(e); }
  return null;
}
async function showBarcode(f) {
  if (!(await unlockDocs())) return;
  const bcid = { QR_CODE: 'qrcode', PDF_417: 'pdf417', AZTEC: 'azteccode', DATA_MATRIX: 'datamatrix', CODE_128: 'code128' }[f.barcode.format] || 'pdf417';
  openFull(`<div style="font-size:22px;font-weight:800">${esc(f.from)} → ${esc(f.to)}</div><div style="color:#555;margin-bottom:18px">${esc(f.airline)} ${esc(f.number)} · ${fmtDate(f.date)} ${esc(f.time)} · siège ${esc(f.seat || '—')}</div>
    <canvas id="bc"></canvas><div style="color:#777;font-size:12px;margin-top:16px">Montez la luminosité au maximum</div>`, async el => {
    try { await loadScript('vendor/bwip-js-min.js'); window.bwipjs.toCanvas($('#bc', el), { bcid, text: f.barcode.text, scale: bcid === 'pdf417' ? 3 : 6, paddingwidth: 8, paddingheight: 8, backgroundcolor: 'FFFFFF' }); }
    catch (e) { $('#bc', el).replaceWith(Object.assign(document.createElement('div'), { textContent: 'Impossible de redessiner le code : ouvrez le billet original.' })); }
  });
}

/* Stockage des fichiers (compression des photos) */
async function compressImage(file, max = 1800, q = 0.82) {
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', q));
  } catch { return file; }
}
async function storeFile(file, meta) {
  if (file.type.startsWith('video/')) {
    if (file.size > 400e6) toast('Vidéo très lourde : elle prend beaucoup de place sur le téléphone.', 4000);
    const doc = { id: uid(), date: today(), title: file.name, ...meta, mime: file.type, blob: file, thumb: await videoThumb(file), created: Date.now() };
    await db.put(doc); mirrorDoc(doc).catch(() => { }); return doc;
  }
  const isImg = file.type.startsWith('image/');
  const blob = isImg && meta.type !== 'flight' ? await compressImage(file) : file;
  const thumb = isImg ? await compressImage(file, 360, 0.7) : null;
  const doc = { id: uid(), date: today(), title: file.name, ...meta, mime: isImg && meta.type !== 'flight' ? 'image/jpeg' : file.type, blob, thumb, created: Date.now() };
  await db.put(doc); mirrorDoc(doc).catch(() => { }); return doc;
}
function addDocDialog(meta = {}, after) {
  const days = tripDays();
  openSheet(`<h2>${ic('ticket')} Ajouter un billet ou document</h2>
    <p class="small muted">Billet de train/bus/bateau, ticket d’entrée, réservation d’hôtel, visa, passeport, assurance… (photo, capture ou PDF)</p>
    <label>C’est quoi ?</label><select id="type"><option value="ticket" ${meta.type !== 'doc' ? 'selected' : ''}>Billet, ticket ou réservation</option><option value="doc" ${meta.type === 'doc' ? 'selected' : ''}>Document (passeport, visa, assurance…)</option></select>
    <label>Le fichier</label><input type="file" id="files" accept="image/*,application/pdf,video/*" multiple>
    <label>Nom</label><input id="title" value="${esc(meta.title || '')}" placeholder="ex : Train de nuit Hanoï → Hué">
    ${personSel(meta.person || '')}
    <label>Pour quel jour ? (il apparaîtra dans ce jour)</label><select id="day"><option value="">— aucun jour précis —</option>${days.map(d => `<option value="${d}" ${meta.day === d ? 'selected' : ''}>${fmtDate(d)}</option>`).join('')}</select>
    <button class="btn block big" style="margin-top:16px" id="ok">Enregistrer</button>`, el => {
    $('#ok', el).onclick = async () => {
      const files = [...$('#files', el).files]; if (!files.length) return toast('Choisissez le fichier (photo ou PDF)');
      $('#ok', el).disabled = true; $('#ok', el).innerHTML = '<span class="spinner"></span>';
      const day = $('#day', el).value; const c = day && cityOn(day).at(-1);
      for (const f of files) await storeFile(f, { type: $('#type', el).value, title: $('#title', el).value || f.name.replace(/\.\w+$/, ''), day, date: day || today(), cityId: c?.id || '', placeId: meta.placeId || '', person: $('#person', el)?.value || '' });
      closeSheet(); toast('Enregistré '); render(); after?.();
    };
  });
}
async function viewDoc(id) {
  if (!(await unlockDocs())) return;
  const d = await db.get(id); if (!d) return;
  if (d.kind) return openSheet(`<h2>${kindIcon(d)} ${esc(d.title || '')}</h2>
    <div class="muted">${d.day ? fmtDateLong(d.day) : ''}${d.time ? ' · ' + esc(d.time) : ''}</div>
    ${d.note ? `<div class="card" style="margin-top:12px;white-space:pre-wrap">${esc(d.note)}</div>` : ''}
    <div class="btns">${d.blob ? `<button class="btn" id="file">${ic('maximize-2')} ${d.type === 'doc' || d.kind === 'passport' ? 'Voir en grand' : 'Voir le billet'}</button>` : ''}<button class="btn ghost" id="edit">Modifier</button></div>`, el => {
    $('#file', el)?.addEventListener('click', () => viewDocFile(id));
    $('#edit', el).onclick = () => planItemDialog({ doc: d });
  });
  return viewDocFile(id);
}
async function viewDocFile(id) {
  if (!(await unlockDocs())) return;
  const d = await db.get(id); if (!d) return;
  const url = URL.createObjectURL(d.blob);
  const p = d.placeId && place(d.placeId);
  openFull(`<div id="docv" style="overflow:auto;max-height:78vh;width:100%">${d.mime?.startsWith('image/') ? `<img src="${url}" style="max-height:76vh">` : '<span class="spinner"></span>'}</div>
    <div style="margin-top:10px;font-weight:600">${esc(d.title || '')}</div><div style="color:#666;font-size:13px">${fmtDate(d.date)}${p ? ' · ' + esc(p.name) : ''}</div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn ghost" id="share">Partager</button><button class="btn danger" id="del">Supprimer</button></div>`, async el => {
    if (d.mime === 'application/pdf') {
      try {
        const lib = await getPdf(); const pdf = await lib.getDocument({ data: await d.blob.arrayBuffer() }).promise; const box = $('#docv', el); box.innerHTML = '';
        for (let i = 1; i <= Math.min(pdf.numPages, 10); i++) { const pg = await pdf.getPage(i); const vp = pg.getViewport({ scale: 2 }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.cssText = 'width:100%;max-height:none;margin-bottom:8px;box-shadow:0 1px 4px #0003'; box.appendChild(c); await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; }
      } catch { $('#docv', el).innerHTML = `<a href="${url}" target="_blank">Ouvrir le PDF</a>`; }
    }
    $('#share', el).onclick = () => shareFile(d.blob, (d.title || 'document').replace(/[^\w.-]+/g, '_') + (d.mime === 'application/pdf' ? '.pdf' : '.jpg'), d.title).catch(() => toast('Partage impossible'));
    $('#del', el).onclick = async () => { if (!confirm('Supprimer ce fichier ?')) return; await db.del(id); S.flights.forEach(f => { if (f.docId === id) f.docId = ''; }); save(); closeFull(); renderAll(); };
  });
}
function renderAll() { render(); }

/* =========================================================
   VÉCU : le carnet de voyage (photos, petits mots, humeur)
   ========================================================= */
const MOODS = ['😍', '🤩', '😋', '😂', '😌', '🥵', '😴', '🥲'];
async function photoViewer(ids, start = 0) {
  const urls = [];
  const vids = [], metas = [];
  for (const id of ids) { const d = await db.get(id); if (d) { urls.push(URL.createObjectURL(d.blob)); vids.push(d.mime?.startsWith('video/')); metas.push(d); } }
  openFull(`<div id="pv" style="display:flex;overflow-x:auto;scroll-snap-type:x mandatory;width:100vw;margin:0 -20px;scrollbar-width:none">${urls.map((u, k) => `<div style="flex:none;width:100vw;display:flex;align-items:center;justify-content:center;scroll-snap-align:center">${vids[k] ? `<video src="${u}" controls playsinline style="max-width:100vw;max-height:82vh"></video>` : `<img src="${u}" style="max-width:100vw;max-height:82vh;object-fit:contain">`}</div>`).join('')}</div>
    <div class="pv-meta" id="pvm"></div><div style="margin-top:6px;font-weight:800;opacity:.8">${urls.length > 1 ? '← glissez pour voir les autres →' : ''}</div>`, f => {
    const pv = $('#pv', f); setTimeout(() => pv.scrollLeft = start * pv.clientWidth, 30);
    const meta = () => { const k = Math.round(pv.scrollLeft / Math.max(1, pv.clientWidth)); const d = metas[k] || metas[0]; if (!d) return; $('#pvm', f).innerHTML = `${geoLine(d)}${d.lat != null ? ` <button class="btn sm" id="pvmap">${ic('map')} Sur la carte</button>` : ''}`; $('#pvmap', f)?.addEventListener('click', () => { closeFull(); closeSheet(); UI.openDay = null; UI.mapPhotos = true; go('map'); bigMap.setView([d.lat, d.lng], 17); }); };
    pv.addEventListener('scroll', () => { clearTimeout(meta._t); meta._t = setTimeout(meta, 120); }); setTimeout(meta, 60);
  }, true);
}
function nearestPlace() {
  if (!GEO.pos) return null;
  const p = S.places.map(p => [p, distM(GEO.pos, p)]).filter(([, d]) => d < 400).sort((a, b) => a[1] - b[1])[0];
  return p?.[0] || null;
}
function journalDialog({ entry, placeId, date, noteOnly = false, files = [] } = {}) {
  const isNew = !entry;
  const e = entry ? { ...entry, photoIds: [...(entry.photoIds || [])] } : { id: uid(), date: date || today(), time: date && date !== today() ? '' : nowHM(), placeId: placeId || nearestPlace()?.id || '', cityId: '', text: '', mood: '', photoIds: [] };
  const newFiles = [...files];
  // liste des lieux : ceux à proximité d'abord, puis ceux du jour, puis les lieux cochés
  const t = e.date; const near = GEO.pos ? S.places.filter(p => distM(GEO.pos, p) < 1500).sort((a, b) => distM(GEO.pos, a) - distM(GEO.pos, b)) : [];
  const groups = [['Tout près de vous', near], ['Prévu ce jour-là', S.places.filter(p => p.day === t)], ['Nos choix', S.places.filter(p => p.selected)]];
  const usedIds = new Set();
  const opts = groups.map(([label, ps]) => { const list = ps.filter(p => !usedIds.has(p.id)); list.forEach(p => usedIds.add(p.id)); return list.length ? `<optgroup label="${label}">${list.map(p => `<option value="${p.id}" ${e.placeId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const extra = e.placeId && !usedIds.has(e.placeId) && place(e.placeId) ? `<option value="${e.placeId}" selected>${esc(place(e.placeId).name)}</option>` : '';
  openSheet(`<h2>${isNew ? (noteOnly ? ic('notebook-pen') + ' Nouvelle note' : ic('camera') + ' Nouveau souvenir') : ic('pencil') + ' Modifier le souvenir'}</h2>
    <label class="photo-pick" for="jfiles"><span class="e">${ic('camera')}</span>${isNew ? 'Ajouter photos ou vidéos' : 'Ajouter d’autres photos ou vidéos'}<span class="small" style="font-weight:700;opacity:.8">appareil photo ou galerie</span></label>
    <input type="file" id="jfiles" accept="image/*,video/*" multiple class="hidden">
    <div class="preview" id="prev"></div>
    <div class="small geo-sum" id="geoSum"></div>
    <label>${ic('notebook-pen')} Racontez…</label><textarea id="txt" placeholder="Ce qu’on a vu, mangé, ressenti, une anecdote…">${esc(e.text)}</textarea>
    <label>${ic('smile')} L’humeur</label><div class="moods">${MOODS.map(m => `<button data-mood="${m}" class="${e.mood === m ? 'on' : ''}">${m}</button>`).join('')}</div>
    <label>Où étiez-vous ?</label><select id="pl"><option value="">— Pas de lieu précis —</option>${extra}${opts}</select>
    <div class="field-row"><div><label>Jour</label><input type="date" id="dt" value="${e.date}"></div><div><label>Heure</label><input type="time" id="tm" value="${e.time || ''}"></div></div>
    <button class="btn big block" style="margin-top:18px" id="ok">${isNew ? 'Ajouter au carnet ' + ic('book-open') : 'Enregistrer'}</button>
    ${isNew ? '' : '<button class="btn danger block" style="margin-top:10px" id="del">Supprimer ce souvenir</button>'}`, async el => {
    const prev = $('#prev', el);
    const drawPrev = async () => {
      prev.innerHTML = '';
      for (const id of e.photoIds) { const d = await db.get(id); if (!d) continue; const img = document.createElement('img'); img.src = URL.createObjectURL(d.thumb || d.blob); img.title = 'Toucher pour retirer'; img.onclick = async () => { if (confirm('Retirer cette photo ?')) { e.photoIds = e.photoIds.filter(x => x !== id); await db.del(id); drawPrev(); } }; prev.appendChild(img); }
      for (const f of newFiles) { const img = document.createElement(f.type.startsWith('video/') ? 'video' : 'img'); img.src = URL.createObjectURL(f); img.muted = true; img.onclick = () => { newFiles.splice(newFiles.indexOf(f), 1); drawPrev(); }; prev.appendChild(img); }
    };
    drawPrev();
    const geos = new Map();
    const sumGeo = async () => { for (const f of newFiles) if (!geos.has(f)) geos.set(f, await photoGeo(f)); const n = newFiles.length; if (!n) { $('#geoSum', el).innerHTML = ''; return; } const gs = newFiles.map(f => geos.get(f)); const ok = gs.filter(g => g.lat != null); const g0 = ok[0]; const np = g0 && nearPlaceOf(g0); if (np && !$('#pl', el).value && [...$('#pl', el).options].some(o => o.value === np.id)) $('#pl', el).value = np.id; $('#geoSum', el).innerHTML = `${ic('clock')} ${esc(fmtTaken(gs[0].takenAt))} · ${ok.length ? `${ic('map-pin')} ${ok.length}/${n} repérée${ok.length > 1 ? 's' : ''} (${esc(g0.geoSrc)})${np ? ' · près de ' + esc(np.name) : ''}` : `${ic('map-pin')} pas de position (GPS de l’appareil photo désactivé ?)`}`; };
    sumGeo();
    if (noteOnly) { $('.photo-pick', el).classList.add('compact'); setTimeout(() => $('#txt', el)?.focus(), 250); }
    if (isIOS && !FS()) $('.photo-pick', el).outerHTML = `<p class="small muted" style="margin:0 0 8px">Sur iPhone, photos et vidéos restent dans l’appli Photos (non prises en charge ici).</p>`;
    $('#jfiles', el).onchange = ev => { newFiles.push(...ev.target.files); ev.target.value = ''; drawPrev(); sumGeo(); };
    $$('[data-mood]', el).forEach(b => b.onclick = () => { e.mood = e.mood === b.dataset.mood ? '' : b.dataset.mood; $$('[data-mood]', el).forEach(x => x.classList.toggle('on', x.dataset.mood === e.mood)); });
    UI.sheetSave = () => {
      const t = $('#txt', el)?.value.trim(); if (!t || t === (e.text || '').trim()) return;
      e.text = t; e.placeId = $('#pl', el).value; e.date = $('#dt', el).value || e.date || today(); e.time = $('#tm', el).value;
      S.journal = S.journal.filter(x => x.id !== e.id).concat(e); save(); writeDayText(e.date);
      toast(newFiles.length ? 'Texte enregistré (rouvrez-le pour ajouter les photos)' : 'Note enregistrée ✓', 3500); setTimeout(render, 0);
    };
    $('#ok', el).onclick = async () => {
      UI.sheetSave = null;
      e.text = $('#txt', el).value.trim(); e.placeId = $('#pl', el).value; e.date = $('#dt', el).value || today(); e.time = $('#tm', el).value;
      if (!e.text && !newFiles.length && !e.photoIds.length && !e.placeId) return toast('Ajoutez une photo, une vidéo ou quelques mots');
      const p = e.placeId && place(e.placeId);
      e.cityId = p?.cityId || cityOn(e.date).at(-1)?.id || (GEO.pos ? [...S.cities].sort((a, b) => distM(a, GEO.pos) - distM(b, GEO.pos))[0].id : '');
      $('#ok', el).disabled = true; $('#ok', el).innerHTML = '<span class="spinner"></span> Enregistrement…';
      for (const f of newFiles) { const g = geos.get(f) || await photoGeo(f); const d = await storeFile(f, { type: 'photo', entryId: e.id, placeId: e.placeId, cityId: e.cityId, date: e.date, title: p?.name || 'Souvenir', ...g }); e.photoIds.push(d.id); if (g.lat != null && e.lat == null) { e.lat = g.lat; e.lng = g.lng; } }
      if (p && !p.done) { p.done = true; p.doneDate = e.date; }
      S.journal = S.journal.filter(x => x.id !== e.id).concat(e); save(); writeDayText(e.date);
      closeSheet(); toast(isNew ? 'Ajouté au carnet ' : 'Modifié '); render();
    };
    $('#del', el)?.addEventListener('click', async () => {
      if (!confirm('Supprimer ce souvenir et ses photos ?')) return;
      UI.sheetSave = null;
      for (const id of e.photoIds) await db.del(id);
      S.journal = S.journal.filter(x => x.id !== e.id); save(); closeSheet(); render();
    });
  });
}
// Les photos ajoutées avec l'ancienne version deviennent des souvenirs du carnet
async function migratePhotos() {
  try {
    const orphans = (await db.all()).filter(d => d.type === 'photo' && !d.entryId);
    for (const d of orphans) {
      const e = { id: uid(), date: d.date || today(), time: '', placeId: d.placeId || '', cityId: d.cityId || '', text: d.title && d.title !== d.placeId ? '' : '', mood: '', photoIds: [d.id] };
      d.entryId = e.id; await db.put(d); S.journal.push(e);
    }
    if (orphans.length) { save(); render(); }
  } catch { }
}

/* =========================================================
   5. GUIDE : IA (Claude) + phrases utiles
   ========================================================= */
/* ---------- IA : Claude (Anthropic) ou Gemini (Google) ---------- */
const MODELS = { 'claude-opus-5-5': 'Claude Opus 5.5 (le plus précis)', 'claude-sonnet-5-5': 'Claude Sonnet 5.5 (rapide, ~2× moins cher)', 'claude-haiku-5-5': 'Claude Haiku 5.5 (très économique)' };
const GEMINI_MODELS = { 'gemini-2.5-flash': 'Gemini 2.5 Flash (rapide, économique)', 'gemini-2.5-pro': 'Gemini 2.5 Pro (plus précis)' };
// Nettoie une clé collée (espaces, retours à la ligne, guillemets) — aucun format imposé
const cleanKey = k => (k || '').replace(/[\s"'`«»]/g, '');
function aiProvider() {
  const c = !!S.settings.apiKey, g = !!S.settings.geminiKey;
  if (S.settings.provider === 'gemini' && g) return 'gemini';
  if (S.settings.provider === 'claude' && c) return 'claude';
  return c ? 'claude' : g ? 'gemini' : null;
}
const aiName = () => ({ claude: 'Claude', gemini: 'Gemini' })[aiProvider()] || 'l’IA';
const b64 = async blob => { const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s); };
// Un fichier prêt à être envoyé à l'IA (les photos sont réduites)
async function aiFilePart(file) {
  if (file.type === 'application/pdf') return { type: 'file', mime: 'application/pdf', data: await b64(file) };
  if (file.type.startsWith('image/')) { const img = await compressImage(file, 1800, 0.85); return { type: 'file', mime: 'image/jpeg', data: await b64(img) }; }
  return { type: 'text', text: await file.text() };
}
// Confidentialité : rien n'est envoyé à l'IA sans accord explicite
function okToSend(what) {
  return confirm(`Envoyer ${what} à ${aiName()} pour analyse ?\n\nSeul ce fichier est envoyé. Vos autres billets, documents et photos restent uniquement sur ce téléphone.`);
}
function parseJSON(t) {
  t = t.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t);
}
async function ai({ system = '', messages, maxTokens = 8000, effort = 'low', schema, onText, timeout = 120000, model, mode }) {
  const prov = aiProvider();
  if (!prov) throw Object.assign(new Error('nokey'), { nokey: true });
  if (!navigator.onLine) throw new Error('offline');
  if (prov === 'gemini') {
    try { return await gemini({ system, messages, maxTokens, effort, schema, onText, timeout, model, mode }); }
    catch (e) { if (isQuota(e) && S.settings.apiKey) { toast('Gemini épuisé pour aujourd’hui : Claude prend le relais', 3000); return claude({ system, messages, maxTokens, effort, schema, onText, timeout }); } throw e; }
  }
  try { return await claude({ system, messages, maxTokens, effort, schema, onText, timeout }); }
  catch (e) { if ((e?.status === 429 || e?.status === 529) && S.settings.geminiKey) { toast('Claude saturé : Gemini prend le relais', 3000); return gemini({ system, messages, maxTokens, effort, schema, onText, timeout, mode }); } throw e; }
}
let Anthropic = null;
async function claude({ system, messages, maxTokens, effort, schema, onText, timeout }) {
  Anthropic ||= (await import('./vendor/anthropic-sdk.mjs')).default;
  const client = new Anthropic({ apiKey: S.settings.apiKey, dangerouslyAllowBrowser: true, maxRetries: 1, timeout });
  const model = S.settings.model || 'claude-opus-5-5';
  const toBlock = p => p.type === 'file'
    ? (p.mime === 'application/pdf' ? { type: 'document', source: { type: 'base64', media_type: p.mime, data: p.data } } : { type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } })
    : { type: 'text', text: p.text };
  const msgs = messages.map(m => ({ role: m.role, content: typeof m.content === 'string' ? m.content : m.content.map(toBlock) }));
  const params = { model, max_tokens: maxTokens, system, messages: msgs, output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) } };
  // repli automatique côté serveur si le modèle refuse une demande (pas disponible pour Haiku)
  if (model !== 'claude-haiku-5-5') { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
  let msg;
  if (onText || maxTokens > 16000) { const st = client.beta.messages.stream(params); if (onText) st.on('text', onText); msg = await st.finalMessage(); }
  else msg = await client.beta.messages.create(params);
  if (msg.stop_reason === 'refusal') throw new Error('refusal');
  const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return schema ? JSON.parse(text) : text;
}
// Requête JSON : dans l'APK on passe par la connexion native d'Android, sinon fetch.
// Un seul délai maximum au total ; si la connexion native échoue tout de suite, on réessaie avec fetch.
async function httpJSON(method, url, headers, body, timeout, mode = S.settings.httpMode || 'auto') {
  const t0 = Date.now(); const left = () => Math.max(3000, timeout - (Date.now() - t0));
  const isTimeout = m => /time ?out|timed out|délai/i.test(m || '');
  const timer = ms => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { timeout: true })), ms));
  const H = mode !== 'web' && window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.CapacitorHttp;
  let nativeErr = '';
  if (H) {
    try {
      const r = await Promise.race([H.request({ url, method, headers, ...(body ? { data: body } : {}), connectTimeout: 15000, readTimeout: timeout, responseType: 'json' }), timer(timeout + 2000)]);
      let data = r.data; if (typeof data === 'string') { try { data = JSON.parse(data); } catch { data = { raw: data.slice(0, 200) }; } }
      return { ok: r.status >= 200 && r.status < 300, status: r.status, data: data || {}, via: 'natif' };
    } catch (e) {
      if (e.timeout || isTimeout(e.message)) throw Object.assign(new Error('timeout'), { timeout: true, detail: 'connexion native : ' + (e.message || 'délai') });
      nativeErr = e.message || String(e);
      if (mode === 'natif') throw Object.assign(new Error(nativeErr), { network: true, detail: 'natif : ' + nativeErr });
    }
  }
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), left());
  try {
    const r = await fetch(url, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}), signal: ac.signal });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})), via: 'web' };
  } catch (e) {
    const detail = (nativeErr ? 'natif : ' + nativeErr + ' · ' : '') + 'web : ' + (e.name === 'AbortError' ? 'délai dépassé' : e.message);
    if (e.name === 'AbortError') throw Object.assign(new Error('timeout'), { timeout: true, detail });
    throw Object.assign(new Error(e.message || 'réseau'), { network: true, detail });
  } finally { clearTimeout(t); }
}
const postJSON = (url, headers, body, timeout, mode) => httpJSON('POST', url, headers, body, timeout, mode);
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta';
// Liste des modèles réellement disponibles pour cette clé (rapide : vérifie la clé et la connexion)
async function geminiModels(timeout = 20000) {
  const r = await httpJSON('GET', `${GEMINI_API}/models?pageSize=200`, { 'x-goog-api-key': S.settings.geminiKey }, null, timeout);
  const j = r.data || {};
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'HTTP ' + r.status), { status: r.status, gemini: true, reason: (j.error?.details || []).map(d => d.reason).join(' ') });
  return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /^models\/gemini/.test(m.name) && !/embed|tts|image|audio|live|robotics|computer|aqa/i.test(m.name))
    .map(m => ({ id: m.name.replace('models/', ''), label: m.displayName || m.name.replace('models/', '') }));
}
// Choisit le meilleur modèle « Flash » disponible (le plus récent, stable de préférence)
// modèle conseillé par Google dans un message d'erreur (« Please update your code to use models/xxx »)
const suggestedModel = msg => ((msg || '').match(/use (?:models\/)?(gemini-[\w.-]+)/i) || [])[1] || '';
function bestGemini(list, kind = 'flash') {
  const ver = id => parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  const c = list.filter(m => m.id.includes(kind) && (kind.includes('lite') || !/lite/i.test(m.id)) && !/thinking|exp|tools|customtools/i.test(m.id))
    .sort((a, b) => (/preview/.test(a.id) - /preview/.test(b.id)) || ver(b.id) - ver(a.id) || a.id.length - b.id.length);
  return c[0]?.id || list[0]?.id || '';
}
const isQuota = e => e?.status === 429 || /RESOURCE_EXHAUSTED|quota/i.test((e?.reason || '') + ' ' + (e?.message || ''));
async function gemini(opts) {
  const model = (opts.model || S.settings.geminiModel || 'gemini-flash-latest').trim();
  try { return await geminiCall({ ...opts, model }); }
  catch (e) {
    // quota de ce modèle épuisé : chaque modèle a son propre quota gratuit, on essaie les autres modèles rapides
    if (isQuota(e) && !opts.noSpare) {
      for (const m of ['gemini-flash-lite-latest', 'gemini-flash-latest', S.settings.geminiOk].filter((m, i, a) => m && m !== model && a.indexOf(m) === i)) {
        try { const r = await geminiCall({ ...opts, model: m }); toast('Quota Gemini atteint : modèle de secours utilisé', 2500); return r; }
        catch (e2) { if (!isQuota(e2) && ![400, 404].includes(e2?.status)) throw e2; }
      }
    }
    const ok = S.settings.geminiOk;
    if (!opts.model && ok && ok !== model && (e.timeout || (e.gemini && [400, 404].includes(e.status) && !/API_KEY/i.test(e.reason + e.message)))) {
      return geminiCall({ ...opts, model: ok });
    }
    throw e;
  }
}
async function geminiCall({ system, messages, maxTokens, effort = 'low', schema, onText, timeout, model, mode, noThinkCfg }) {
  const sys = system + (schema ? `\n\nRéponds UNIQUEMENT avec un objet JSON valide, sans aucun texte autour, qui respecte exactement ce schéma JSON :\n${JSON.stringify(schema)}` : '');
  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: (typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content).map(p => p.type === 'file' ? { inline_data: { mime_type: p.mime, data: p.data } } : { text: p.text }),
  }));
  const body = { contents, generationConfig: { maxOutputTokens: Math.max(maxTokens, 8192), ...(schema ? { responseMimeType: 'application/json' } : {}) } };
  if (sys.trim()) body.systemInstruction = { parts: [{ text: sys }] };
  const gen = parseFloat((model.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  if (!noThinkCfg && gen >= 3 && effort !== 'high') body.generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  const r = await postJSON(`${GEMINI_API}/models/${encodeURIComponent(model)}:generateContent`,
    { 'Content-Type': 'application/json', 'x-goog-api-key': S.settings.geminiKey }, body, timeout, mode);
  const j = r.data;
  // réglage de réflexion refusé par ce modèle : on recommence sans
  if (!r.ok && r.status === 400 && body.generationConfig.thinkingConfig && /think/i.test(j.error?.message || '')) return geminiCall({ system, messages, maxTokens, effort, schema, onText, timeout, model, mode, noThinkCfg: true });
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'HTTP ' + r.status), { status: r.status, gemini: true, reason: (j.error?.details || []).map(d => d.reason).join(' ') });
  const c = j.candidates?.[0];
  if (!c) throw new Error(j.promptFeedback?.blockReason ? 'refusal' : 'Réponse vide');
  if (c.finishReason === 'SAFETY') throw new Error('refusal');
  const text = (c.content?.parts || []).filter(p => !p.thought && p.text).map(p => p.text).join('');
  onText?.(text);
  return schema ? parseJSON(text) : text;
}
function aiErr(e) {
  if (e?.nokey) return 'Ajoutez une clé Claude ou Gemini dans Réglages.';
  if (e?.cancel) return 'Envoi annulé : rien n’a été transmis.';
  if (e?.message === 'offline') return 'Pas de connexion internet.';
  if (e?.timeout || e?.name === 'APIConnectionTimeoutError') return `${aiName()} ne répond pas (délai dépassé). Vérifiez internet et réessayez.${e.detail ? ' [' + e.detail + ']' : ''}`;
  if (e?.network || e?.name === 'APIConnectionError') return `Impossible de joindre ${aiName()} : vérifiez la connexion internet. [${e.detail || e.message}]`;
  if (e?.message === 'refusal') return 'L’IA n’a pas pu répondre à cette demande.';
  if (e instanceof SyntaxError) return 'Réponse de l’IA illisible, réessayez.';
  if (e?.gemini) {
    if (/API_KEY_INVALID|API key not valid/i.test(e.reason + e.message)) return 'Clé Gemini invalide (vérifiez dans Réglages).';
    if (e.status === 404) return `Modèle refusé par Google (404). [${(e.message || '').slice(0, 160)}]`;
    if (e.status === 403) return 'Clé Gemini refusée : vérifiez qu’elle est active sur aistudio.google.com.';
    if (e.status === 429) return `Quota gratuit Gemini épuisé pour aujourd’hui (il revient demain). Pour continuer : ajoutez une clé Claude en secours, ou activez la facturation sur aistudio.google.com (quelques centimes). [${(e.message || '').slice(0, 100)}]`;
    if (e.status >= 500) return 'Gemini momentanément indisponible, réessayez.';
    return `Erreur Gemini ${e.status || ''} : ${(e.message || '').slice(0, 200)}`;
  }
  if (e?.status === 401) return 'Clé Claude invalide (vérifiez dans Réglages).';
  if (e?.status === 429) return 'Trop de demandes, réessayez dans une minute.';
  if (e?.status === 400 && /credit|balance/i.test(e.message)) return 'Crédit Claude épuisé : rechargez sur console.anthropic.com.';
  if (e?.status >= 500) return 'Service IA momentanément indisponible, réessayez.';
  return 'Erreur IA : ' + (e?.message || e);
}
function tripContext() {
  const cs = S.cities.filter(c => c.start).sort((a, b) => a.start.localeCompare(b.start)).map(c => `${c.name} (${c.start}→${c.end})`).join(', ');
  const sel = S.places.filter(p => p.selected).map(p => `${p.name} [${city(p.cityId)?.name}${p.day ? ', ' + p.day : ''}${p.done ? ', vu' : ''}]`).join('; ');
  let here = '';
  if (GEO.pos) { const nc = [...S.cities].sort((a, b) => distM(a, GEO.pos) - distM(b, GEO.pos))[0]; here = `Position actuelle : ${GEO.pos.lat.toFixed(5)}, ${GEO.pos.lng.toFixed(5)} (près de ${nc.name}, ${fmtDist(distM(nc, GEO.pos))} du centre).`; }
  return `Date du jour : ${today()}. Voyage : ${S.tripStart || '?'} → ${S.tripEnd || '?'}. Étapes : ${cs || 'non définies'}. Lieux choisis : ${sel || 'aucun'}. ${here}`;
}
const GUIDE_SYSTEM = `Tu es le guide de voyage personnel d'une famille française pendant trois semaines au Vietnam, dans une application mobile.
Réponds en français, de façon concrète, courte et lisible sur un téléphone (listes courtes, pas de longs paragraphes, pas de tableaux).
Quand c'est utile, donne la phrase en vietnamien avec les accents (à montrer à quelqu'un), suivie de sa traduction.
Pour se déplacer : à pied si c'est proche, sinon Grab (moto ou voiture), taxis Mai Linh / Vinasun, bus, train, et donne des ordres de prix en VND.
Sois honnête : les horaires et les prix changent, dis quand une information est à vérifier sur place et ne l'invente pas.
Signale les arnaques courantes et les règles de respect (tenue dans les temples, chaussures, etc.) quand c'est pertinent.`;

function renderAI() {
  const v = $('#view-ai');
  v.innerHTML = `
    ${!aiProvider() ? `<div class="card"><b>${ic('sparkles')} Activez le guide IA</b><p class="small">Le guide fonctionne avec Claude (Anthropic) ou Gemini (Google). Ajoutez une clé personnelle dans Réglages (Gemini propose une clé gratuite).</p><button class="btn block" id="toSettings">Ajouter ma clé</button></div>` : ''}
    <div class="chips">
      <button class="chip" data-q="Que faire aujourd'hui selon notre programme et l'endroit où on est ? Propose un ordre de visite à pied.">${ic('calendar-days')} Programme du jour</button>
      <button class="chip" data-q="On a faim : que manger de typique près d'ici, et comment commander ? Donne les phrases en vietnamien.">${ic('utensils')} Manger</button>
      <button class="chip" data-q="Comment aller de notre position à notre prochaine étape ? Options, durée et prix.">${ic('compass')} Prochaine étape</button>
      <button class="chip" data-q="Quelles arnaques éviter dans cette ville, et quels prix sont normaux (taxi, eau, repas, massage) ?">${ic('triangle-alert')} Arnaques & prix</button>
      <button class="chip" data-tr>${ic('languages')} Traduire</button>
      <button class="chip" id="tutoG">${ic('play')} Tutoriels</button>
    </div>
    <div class="chat" id="chat">${S.chat.map(m => `<div class="msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.content)}</div>`).join('') || '<div class="empty"><div class="big">' + ic('message-circle') + '</div>Posez une question : « comment aller à la gare ? », « que voir ce soir à Hội An ? », « comment dire sans glaçons ? »…</div>'}</div>
    <div class="composer"><textarea id="q" placeholder="Votre question…"></textarea><button class="btn" id="send">${ic('send')}</button></div>
    ${S.chat.length ? '<button class="btn ghost block" id="clear">Effacer la conversation</button>' : ''}
    <h3>Phrases utiles</h3>
    <div class="list">${PHRASES.map((p, i) => `<div class="row tap" data-ph="${i}"><div class="grow"><div class="t">${esc(p[1])}</div><div class="s">${esc(p[0])} · <i>${esc(p[2])}</i></div></div><span class="chev">${ic('maximize-2')}</span></div>`).join('')}</div>`;
  $('#toSettings')?.addEventListener('click', openSettings);
  $('#send').onclick = () => { const q = $('#q').value.trim(); if (q) { $('#q').value = ''; askGuide(q); } };
  addMics(v);
  $$('[data-q]', v).forEach(b => b.onclick = () => askGuide(b.dataset.q));
  $('[data-tr]', v).onclick = () => translateDialog();
  $('#tutoG', v).onclick = tutorialsSheet;
  $('#clear')?.addEventListener('click', () => { S.chat = []; save(); renderAI(); });
  $$('[data-ph]', v).forEach(r => r.onclick = () => { const p = PHRASES[r.dataset.ph]; showPhrase(p[1], p[0]); });
  const chat = $('#chat'); chat.lastElementChild?.scrollIntoView({ block: 'end' });
}
async function askGuide(q) {
  closeSheet(); UI.openDay = null; if (UI.sub !== 'ai') openSub('ai');
  S.chat.push({ role: 'user', content: q }); save(); renderAI();
  const chat = $('#chat'); const bot = document.createElement('div'); bot.className = 'msg bot'; bot.innerHTML = '<span class="spinner"></span>'; chat.appendChild(bot); bot.scrollIntoView({ block: 'end' });
  try {
    let acc = '';
    const msgs = S.chat.slice(-16).map(m => ({ role: m.role, content: m.content }));
    while (msgs[0]?.role !== 'user') msgs.shift();
    msgs[msgs.length - 1] = { role: 'user', content: `[Contexte de l'appli — ${tripContext()}]\n\n${q}` };
    const text = await ai({ system: GUIDE_SYSTEM, messages: msgs, effort: 'low', maxTokens: 16000, onText: t => { acc += t; bot.textContent = acc; } });
    S.chat.push({ role: 'assistant', content: text }); save(); bot.textContent = text;
  } catch (e) { bot.textContent = aiErr(e); S.chat.pop(); save(); }
}

/* =========================================================
   v19 — Famille, hôtels, validation des jours, idées, médias, voix, hors-ligne
   ========================================================= */
// ----- La famille : chaque billet / document peut appartenir à quelqu'un -----
const people = () => (S.people || []).map(s => (s || '').trim()).filter(Boolean);
const personSel = (cur = '') => people().length ? `<label>Pour qui ?</label><select id="person"><option value="">Toute la famille</option>${people().map(n => `<option ${cur === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : '';
const VN_AIRPORTS = new Set(['HAN', 'SGN', 'DAD', 'HUI', 'CXR', 'PQC', 'DLI', 'VCA', 'HPH', 'VDO', 'DIN', 'VII', 'UIH', 'BMV', 'THD', 'VCL', 'TBB', 'VCS', 'VKG', 'PXU', 'CAH', 'VDH']);
function flightLeg(f) {
  const a = VN_AIRPORTS.has(f.from), b = VN_AIRPORTS.has(f.to);
  if (a && b) return 'Vols intérieurs';
  if (b) return 'Aller';
  if (a) return 'Retour';
  const vn = S.flights.filter(x => VN_AIRPORTS.has(x.from) || VN_AIRPORTS.has(x.to)).map(x => x.date).filter(Boolean).sort();
  const ref = vn[0] || S.tripStart || '';
  return !ref || (f.date || '') <= ref ? 'Aller' : 'Retour';
}
// Ajoute des vols lus par l'IA, sans doublon, en les rangeant par personne
function addFlights(list, docId = '') {
  let n = 0;
  for (const x of list || []) {
    const f = { id: uid(), docId, barcode: null, ...Object.fromEntries(FLIGHT_FIELDS.map(k => [k, String(x[k] || '').trim()])) };
    f.from = f.from.toUpperCase(); f.to = f.to.toUpperCase(); f.number = f.number.replace(/\s+/g, '').toUpperCase();
    if (!f.from && !f.to && !f.number) continue;
    f.person = people().find(n => f.passenger && slug(f.passenger).includes(slug(n))) || '';
    const same = S.flights.find(o => o.date === f.date && (f.number && o.number ? o.number.replace(/\s+/g, '').toUpperCase() === f.number : o.from === f.from && o.to === f.to) && (!o.passenger || !f.passenger || slug(o.passenger) === slug(f.passenger)));
    if (same) { for (const k of FLIGHT_FIELDS) if (!same[k] && f[k]) same[k] = f[k]; if (!same.person && f.person) same.person = f.person; if (!same.docId && docId) same.docId = docId; continue; }
    S.flights.push(f); extendTrip(f.date, f.date); n++;
  }
  return Math.max(0, n - dedupeFlights());
}
// Retire les doublons (même vol écrit autrement) et les lignes « récapitulatives » d'un vol avec escale
const flightNo = x => (x || '').replace(/\s+/g, '').toUpperCase().replace(/^([A-Z0-9]{2})0+(?=\d)/, '$1');
const paxKey = f => flightPerson(f) || slug(f.passenger || '').split('-').filter(w => w && !['mr', 'mrs', 'ms', 'mme', 'mlle', 'miss', 'mstr', 'chd', 'inf', 'm'].includes(w)).sort().join('-');
const dayGap = (a, b) => a && b ? Math.abs((new Date(a) - new Date(b)) / 864e5) : 0;
function dedupeFlights() {
  const before = S.flights.length;
  const samePax = (a, b) => !paxKey(a) || !paxKey(b) || paxKey(a) === paxKey(b);
  const keep = [];
  for (const f of [...S.flights].sort((a, b) => (b.barcode ? 2 : 0) + (b.docId ? 1 : 0) - (a.barcode ? 2 : 0) - (a.docId ? 1 : 0))) {
    const o = keep.find(o => samePax(o, f) && dayGap(o.date, f.date) <= 1 && (flightNo(o.number) && flightNo(f.number) ? flightNo(o.number) === flightNo(f.number) : o.from === f.from && o.to === f.to));
    if (!o) { keep.push(f); continue; }
    for (const k of [...FLIGHT_FIELDS, 'person', 'docId']) if (!o[k] && f[k]) o[k] = f[k];
    if (!o.barcode && f.barcode) o.barcode = f.barcode;
  }
  // Paris→Hanoï alors que Paris→Doha et Doha→Hanoï existent : la ligne globale est en trop
  S.flights = keep.filter(f => !keep.some(a => a !== f && samePax(a, f) && a.from === f.from && a.to !== f.to && !f.barcode && keep.some(b => b !== f && b !== a && samePax(b, f) && b.from === a.to && b.to === f.to && dayGap(a.date, f.date) <= 2 && dayGap(b.date, f.date) <= 2 && (!flightNo(f.number) || [a, b].some(x => flightNo(x.number) === flightNo(f.number))))));
  const removed = before - S.flights.length;
  if (removed) save();
  return removed;
}
const flightPerson = f => f.person || (people().find(n => f.passenger && slug(f.passenger).includes(slug(n))) || '');
const forPerson = x => !UI.person || !(x.person ?? '') || x.person === UI.person;
const personChips = () => people().length ? `<div class="chips pchips">${['', ...people()].map(n => `<button class="chip ${(UI.person || '') === n ? 'on' : ''}" data-person="${esc(n)}">${n ? ic('user') + ' ' + esc(n) : 'Toute la famille'}</button>`).join('')}</div>` : '';

// ----- Hôtels : la nuit du jour d -----
const nightsOf = h => Math.max(1, parseInt(h.nights) || 0);
function hotelFor(d, docs) {
  const hs = docs.filter(x => x.kind === 'hotel' && x.day).sort((a, b) => a.day.localeCompare(b.day));
  const exact = hs.filter(h => h.nights && d >= h.day && d < addDays(h.day, nightsOf(h))).at(-1);
  if (exact) return exact;
  const prev = hs.filter(h => !h.nights && h.day <= d).at(-1);
  // sans nombre de nuits : valable jusqu'au prochain hôtel, et seulement dans la même ville
  if (prev && !hs.some(h => h.day > prev.day && h.day <= d) && (cityOn(d).at(-1)?.id || '') === (cityOn(prev.day).at(-1)?.id || '')) return prev;
  return null;
}
function taxiFull(h) {
  const addr = h.addr || h.note || '';
  openFull(`<div class="small" style="color:#7a6650;font-weight:700;letter-spacing:1px">MONTREZ AU CHAUFFEUR</div><div class="bigtext">${esc(h.title || '')}</div>${addr ? `<div style="font-size:24px;font-weight:700;white-space:pre-line">${esc(addr)}</div>` : ''}
    ${h.phone ? `<div style="margin-top:10px;font-size:20px">☎ ${esc(h.phone)}</div>` : ''}
    <div style="margin-top:22px;font-size:20px">Làm ơn chở tôi đến địa chỉ này.</div><div class="small" style="color:#666">S’il vous plaît, emmenez-moi à cette adresse.</div>
    <button class="btn" style="margin-top:24px" id="say">${ic('volume-2')} Écouter</button>`, el => { $('#say', el).onclick = () => speakVi('Làm ơn chở tôi đến địa chỉ này. ' + (h.title || '') + '. ' + addr); });
}
function hotelCardHTML(h) {
  return `<div class="hcard"><span class="ico" data-k="hotel">${ic('bed-double')}</span><div class="tx"><div class="s">Où on dort</div><div class="t">${esc(h.title || 'Hôtel')}</div>${h.addr || h.note ? `<div class="s">${esc((h.addr || h.note).split('\n')[0])}</div>` : ''}</div></div>
    <div class="hacts"><button class="btn sm" data-taxi="${h.id}">${ic('car')} Montrer au taxi</button>${h.lat ? `<button class="btn sm soft" data-hgo="${h.id}">${ic('navigation')} Y aller</button>` : ''}${h.phone ? `<a class="btn sm soft" href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}</a>` : ''}<button class="btn sm soft" data-hedit="${h.id}">${ic('pencil')}</button></div>`;
}
function bindHotel(el, docs) {
  $$('[data-taxi]', el).forEach(b => b.onclick = () => taxiFull(docs.find(x => x.id === b.dataset.taxi)));
  $$('[data-hgo]', el).forEach(b => b.onclick = () => { const h = docs.find(x => x.id === b.dataset.hgo); UI.openDay = null; closeSheet(); startNav({ id: h.id, name: h.title, vi: h.addr || '', lat: h.lat, lng: h.lng }); });
  $$('[data-hedit]', el).forEach(b => b.onclick = () => planItemDialog({ doc: docs.find(x => x.id === b.dataset.hedit) }));
}
async function geocodeHotel(meta) {
  if (!meta.addr && !meta.title) return;
  try {
    const c = meta.day && cityOn(meta.day).at(-1);
    const q = meta.addr || `${meta.title} ${c?.vi || ''}`;
    const rs = await Promise.race([nominatim(q, { near: c || undefined, limit: 1 }), sleep(9000).then(() => [])]);
    if (rs[0] && (!c || distM(c, { lat: +rs[0].lat, lng: +rs[0].lon }) < 80000)) { meta.lat = +rs[0].lat; meta.lng = +rs[0].lon; }
  } catch { }
}

// ----- Images : une photo différente par jour, gardées pour le hors-ligne -----
const IMGC = 'img-v1';
async function cachedImg(u) {
  if (!u || u.startsWith('blob:') || u.startsWith('img/') || !('caches' in window)) return u;
  try {
    const c = await caches.open(IMGC); const hit = await c.match(u);
    if (hit) return URL.createObjectURL(await hit.blob());
    fetch(u, { mode: 'cors' }).then(r => { if (r.ok) c.put(u, r); }).catch(() => { });
  } catch { }
  return u;
}
async function cityImages(c) {
  if (localCity(c).length) return localCity(c);
  const k = 'cityimgs-' + c.id; if (S.imgs[k]?.length) return S.imgs[k];
  let urls = [];
  try { urls = await commonsImages(`${c.vi} Vietnam`, 8); } catch { }
  const one = await cityImage(c); if (one) urls.unshift(one);
  urls = [...new Set(urls)];
  if (urls.length) { S.imgs[k] = urls; save(); }
  return urls;
}
// image d'un jour : 1ʳᵉ photo prise ce jour-là, sinon un site prévu, sinon une vue de la ville qui change chaque jour
async function dayImage(d, own = true) {
  if (own) { const e = S.journal.find(e => e.date === d && e.photoIds?.length); if (e) { const x = await db.get(e.photoIds[0]); if (x) return URL.createObjectURL(x.thumb || x.blob); } }
  const days = tripDays(); const i = Math.max(0, days.indexOf(d));
  const vs = S.places.filter(p => p.selected && p.day === d);
  for (const p of vs) { const u = (await placeImages(p))[0]; if (u) return cachedImg(u); }
  const c = cityOn(d).at(-1); if (!c) return null;
  const us = await cityImages(c); if (!us.length) return null;
  const k = days.slice(0, i + 1).filter(x => cityOn(x).at(-1)?.id === c.id).length - 1;
  return cachedImg(us[Math.max(0, k) % us.length]);
}

// ----- Vidéos : stockées telles quelles, avec une vignette -----
async function videoThumb(file) {
  try {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = URL.createObjectURL(file);
    await Promise.race([new Promise(r => v.onloadeddata = r), sleep(6000)]);
    v.currentTime = Math.min(1, (v.duration || 2) / 3); await Promise.race([new Promise(r => v.onseeked = r), sleep(4000)]);
    const k = Math.min(1, 480 / Math.max(v.videoWidth || 1, v.videoHeight || 1)); const c = document.createElement('canvas'); c.width = Math.round((v.videoWidth || 320) * k); c.height = Math.round((v.videoHeight || 240) * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); URL.revokeObjectURL(v.src);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.7));
  } catch { return null; }
}

// ----- Validation des jours passés -----
function toggleValidate(d, on) {
  const info = dayInfo(d); info.validated = on ?? !info.validated;
  if (info.validated) S.places.filter(p => p.selected && p.day === d && !p.done).forEach(p => { p.done = true; p.doneDate = d; });
  save(); writeDayText(d);
}

// ----- Passeports & documents, rangés par personne -----
const isPaper = x => x.type === 'doc' || x.kind === 'passport' || /passe?port|visa|identit|\bcni\b/i.test(x.title || '');
async function passportsSheet() {
  if (!(await unlockDocs())) return;
  const all = await db.all();
  const docs = all.filter(isPaper);
  const others = all.filter(x => !isPaper(x) && x.type === 'ticket' && x.blob);
  const groups = [...people(), ''];
  openSheet(`<h2>${ic('id-card')} Passeports & papiers</h2>
    <p class="small muted" style="margin-top:0">Rangés par personne · jamais envoyés à l’IA · ${S.settings.pinHash ? 'protégés par le code' : 'ajoutez un code dans les Réglages pour les protéger'}</p>
    ${!people().length ? `<div class="notice" id="setPeople">Indiquez les prénoms des 3 voyageurs (Réglages → Voyageurs) pour séparer les papiers de chacun.</div>` : ''}
    ${groups.map(n => { const ds = docs.filter(x => (x.person || '') === n); if (!n && !ds.length && people().length) return ''; return `<h3 class="sec">${n ? ic('user') + ' ' + esc(n) : 'Toute la famille'}</h3>
      ${ds.length ? `<div class="grid3">${ds.map(tileHTML).join('')}</div>` : '<div class="empty small">Aucun document.</div>'}
      <button class="btn ghost block" style="margin-top:8px" data-addp="${esc(n)}">${ic('plus')} Ajouter ${n ? 'pour ' + esc(n) : 'un document'}</button>`; }).join('')}
    ${others.length ? `<h3 class="sec">${ic('ticket')} Autres papiers enregistrés</h3><p class="small muted" style="margin-top:0">Billets et réservations avec une image ou un PDF.</p><div class="grid3">${others.map(tileHTML).join('')}</div>` : ''}
    <p class="small muted" style="margin-top:14px">${ic('info')} Ajoutés sur l’autre téléphone ? Ils arrivent ici après la synchro : Réglages → Synchroniser → Recevoir.</p>`, el => {
    $('#setPeople', el)?.addEventListener('click', openSettings);
    $$('[data-addp]', el).forEach(b => b.onclick = () => planItemDialog({ kind: 'passport', person: b.dataset.addp }));
    bindTiles(el);
  });
}

// ----- Traduction : texte ou voix, dans les deux sens -----
async function listen(lang) {
  const SR = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.SpeechRecognition;
  const canRec0 = () => !!(S.settings.geminiKey && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  if (SR) {
    try { return await nativeListen(SR, lang); }
    catch (e) { if (canRec0() && /pas disponible/.test(e.message || '')) return recordAndTranscribe(lang); throw e; }
  }
  return webOrRec(lang);
}
async function nativeListen(SR, lang) {
  {
    const av = await SR.available().catch(() => ({ available: false }));
    if (!av.available) throw new Error('La reconnaissance vocale n’est pas disponible sur ce téléphone (installez « Google » / Speech Services).');
    const pm = await SR.requestPermissions().catch(() => ({}));
    if (pm.speechRecognition && pm.speechRecognition !== 'granted') throw new Error('Autorisez le micro pour cette appli dans les réglages du téléphone.');
    const r = await SR.start({ language: lang, maxResults: 1, partialResults: false, popup: true, prompt: lang.startsWith('vi') ? 'Nói đi…' : 'Parlez…' });
    return r?.matches?.[0] || '';
  }
}
async function webOrRec(lang) {
  const W = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRec = !!(S.settings.geminiKey && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  if (canRec && (isIOS || !W)) return recordAndTranscribe(lang);
  if (!W) throw new Error(isIOS ? 'Sur iPhone, ajoutez une clé Gemini (Réglages → Intelligence artificielle) pour parler à l’appli. Sinon, touchez le micro 🎤 du clavier pour dicter.' : 'Micro non disponible ici : tapez le texte.');
  try { return await webListen(W, lang); } catch (e) { if (canRec) return recordAndTranscribe(lang); throw e; }
}
function webListen(W, lang) {
  return new Promise((res, rej) => { const r = new W(); r.lang = lang; r.interimResults = false; const to = setTimeout(() => { try { r.abort(); } catch { } res(''); }, 15000); r.onresult = e => { clearTimeout(to); res(e.results[0][0].transcript); }; r.onerror = e => { clearTimeout(to); rej(new Error('Micro : ' + e.error)); }; r.onend = () => { clearTimeout(to); res(''); }; try { r.start(); } catch (e) { clearTimeout(to); rej(e); } });
}
// Enregistre la voix (bouton Terminer, 25 s max), la convertit en WAV et la fait écrire par Gemini
async function recordAndTranscribe(lang) {
  if (!navigator.onLine) throw new Error('La dictée vocale a besoin d’Internet.');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { throw new Error('Autorisez le micro : Réglages de l’iPhone → Safari → Micro (ou touchez « Autoriser »).'); }
  const rec = new MediaRecorder(stream); const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const vi = lang.startsWith('vi');
  const ov = document.createElement('div'); ov.className = 'rec-ov';
  ov.innerHTML = `<div class="rec-box"><div class="rec-dot"></div><div class="t">${vi ? 'Nói đi… (Parlez en vietnamien)' : 'Je vous écoute…'}</div><div class="small muted" id="recT">0 s</div>
    <button class="btn big" id="recOk">${ic('check')} Terminer</button><button class="btn ghost" id="recNo">Annuler</button></div>`;
  document.body.append(ov);
  const blob = await new Promise((res, rej) => {
    let n = 0; const tick = setInterval(() => { n++; const t = $('#recT', ov); if (t) t.textContent = n + ' s'; if (n >= 25) stop(true); }, 1000);
    function stop(ok) { clearInterval(tick); rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); ov.remove(); ok ? res(new Blob(chunks, { type: rec.mimeType || 'audio/mp4' })) : rej(Object.assign(new Error(''), { cancel: true })); }; try { rec.stop(); } catch { rec.onstop(); } }
    $('#recOk', ov).onclick = () => stop(true); $('#recNo', ov).onclick = () => stop(false);
    rec.start();
  }).catch(e => { if (e.cancel) return null; throw e; });
  if (!blob || !blob.size) return '';
  const wav = await toWav16k(blob);
  const data = (await blobToDataURL(wav)).split(',')[1];
  const r = await gemini({ system: `Tu transcris mot pour mot ce qui est dit dans l’enregistrement, en ${vi ? 'vietnamien (avec les accents)' : 'français'}. N’ajoute rien, ne traduis pas.`,
    messages: [{ role: 'user', content: [{ type: 'file', mime: 'audio/wav', data }, { type: 'text', text: 'Transcris cet enregistrement.' }] }], maxTokens: 1500, timeout: 45000,
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } }).catch(e => { throw new Error(aiErr(e)); });
  return (r?.text || '').trim();
}
async function toWav16k(blob) {
  const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
  const src = await new Promise((res, rej) => blob.arrayBuffer().then(b => ac.decodeAudioData(b, res, rej)));
  ac.close?.();
  const rate = 16000, len = Math.max(1, Math.ceil(src.duration * rate));
  const off = new OfflineAudioContext(1, len, rate); const n = off.createBufferSource(); n.buffer = src; n.connect(off.destination); n.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf); const w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return new Blob([buf], { type: 'audio/wav' });
}
// ----- Commande vocale : « note … », « traduis … », « mon billet », « l'hôtel », « passeports », « programme », « carte », ou une question -----
const deacc = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
async function voiceCommand() {
  let said;
  try { said = await listen('fr-FR'); } catch (e) { if (e?.message) toast(e.message, 5000); return; }
  if (!said) return toast('Rien entendu, réessayez.');
  runCommand(said);
}
async function runCommand(said) {
  const t = deacc(said).trim();
  const after = re => said.replace(re, '').replace(/^[\s,:.-]+/, '').trim();
  const d = tripDays().includes(today()) ? today() : (tripDays()[0] || today());
  toast('« ' + said + ' »', 3000);
  if (/^(prends? (une )?note|note[rz]?|ecris|ajoute (une )?note)\b/.test(t)) {
    const txt = after(/^\s*(prends? (une )?note|note[rz]?|[ée]cris|ajoute (une )?note)\b/i);
    journalDialog({ date: d, noteOnly: true }); setTimeout(() => { const ta = $('#txt'); if (ta) ta.value = txt; }, 80); return;
  }
  if (/^(tradui|traduction|comment (on )?dit|dis en vietnamien|en vietnamien)/.test(t)) {
    const txt = after(/^\s*(traduis(-moi)?|traduire|traduction( de)?|comment (on )?dit(-on)?|dis en vietnamien|en vietnamien)\b/i).replace(/\s*en vietnamien\s*\??$/i, '');
    translateDialog(txt); return;
  }
  if (/passeport/.test(t)) { passportsSheet(); return; }
  if (/billet|carte d embarquement|embarquement|\bqr\b|\bvol\b|avion/.test(t)) { go('docs'); return; }
  if (/hotel|taxi|ou (est-ce qu on )?dort|adresse/.test(t)) {
    const h = hotelFor(d, await db.all()); if (h) taxiFull(h); else toast('Aucun hôtel enregistré pour aujourd’hui.'); return;
  }
  if (/programme|aujourd hui|journee|qu est-ce qu on fait|ensuite/.test(t)) { daySheet(d); return; }
  if (/\bcarte\b|ou (suis-je|sommes-nous|est-on)|plan\b/.test(t)) { go('map'); return; }
  if (/tutoriel|comment ca marche|aide/.test(t)) { tutorialsSheet(); return; }
  if (aiProvider()) { openSub('ai'); setTimeout(() => askGuide(said), 150); return; }
  toast('Je n’ai pas compris. Dites par exemple « note … », « traduis … », « mon billet », « l’hôtel ».', 5000);
}
function voiceHelp() {
  return `<p class="small muted" style="margin:6px 2px 0">${ic('mic')} Touchez <b>Parler</b> et dites : « note : … », « traduis : … », « mon billet », « nos passeports », « l’hôtel », « le programme », « la carte »… ou posez une question au guide.</p>`;
}
// Un bouton « Dicter » sous chaque zone de texte des fenêtres : on parle, le texte s'ajoute
function addMics(root) {
  root.querySelectorAll('textarea:not([data-nomic])').forEach(ta => {
    if (ta.nextElementSibling?.classList.contains('mic-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mic-btn'; b.innerHTML = `${ic('mic')} Dicter`;
    b.onclick = async () => {
      b.disabled = true; b.innerHTML = '<span class="spinner"></span> J’écoute…';
      try { const t = await listen('fr-FR'); if (t) { ta.value = (ta.value.trim() ? ta.value.trimEnd() + ' ' : '') + t; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true })); } else toast('Rien entendu, réessayez.'); }
      catch (e) { if (e?.message) toast(e.message, 5000); }
      b.disabled = false; b.innerHTML = `${ic('mic')} Dicter`;
    };
    ta.after(b);
  });
}
function translateDialog(pre = '') {
  if (typeof pre !== 'string') pre = '';
  S.trHist ||= [];
  const auto = S.settings.autoSpeak !== false;
  openSheet(`<h2>${ic('languages')} Traduire</h2>
    <div class="tuto-line">${tutoButton('traduire')}</div>
    <div class="trbtns"><button class="btn big" id="micFr">${ic('mic')} Je parle français</button><button class="btn big soft" id="micVi">${ic('mic')} Il/elle parle vietnamien</button></div>
    <textarea id="t" data-nomic placeholder="…ou tapez : « Sans glaçons s’il vous plaît, nous sommes trois »">${esc(pre)}</textarea>
    <div class="btns"><button class="btn" id="go">${ic('arrow-up')} Français → vietnamien</button><button class="btn ghost" id="back">Vietnamien → français</button></div>
    <label class="tog"><input type="checkbox" id="auto" ${auto ? 'checked' : ''}> Lire la traduction à voix haute automatiquement</label>
    <div id="out"></div>
    ${S.trHist.length ? `<h3 class="sec">Déjà traduit (marche hors-ligne)</h3><div class="nlist">${S.trHist.slice(-12).reverse().map((h, i) => `<button class="nrow" data-h="${S.trHist.length - 1 - i}"><span class="tx"><span class="t">${esc(h.vi)}</span><span class="s">${esc(h.fr)}</span></span>${ic('maximize-2', 'chevi')}</button>`).join('')}</div>` : ''}
    <h3 class="sec">Phrases toutes prêtes</h3><div class="nlist">${PHRASES.slice(0, 12).map((p, i) => `<button class="nrow" data-ph="${i}"><span class="tx"><span class="t">${esc(p[1])}</span><span class="s">${esc(p[0])}</span></span>${ic('maximize-2', 'chevi')}</button>`).join('')}</div>`, el => {
    $('#auto', el).onchange = e => { S.settings.autoSpeak = e.target.checked; save(); };
    const run = async (dir, text) => {
      const t = (text ?? $('#t', el).value).trim(); if (!t) return toast('Dites ou tapez une phrase');
      if (!aiProvider()) { $('#out', el).innerHTML = `<div class="notice">La traduction libre utilise l’IA (clé dans Réglages) et Internet. Hors-ligne : utilisez les phrases toutes prêtes ou celles déjà traduites ci-dessous.</div>`; return; }
      $('#out', el).innerHTML = '<p><span class="spinner"></span> Traduction…</p>';
      try {
        const r = await ai({ system: dir === 'fr' ? 'Tu traduis du français vers le vietnamien courant et poli, pour un touriste qui montre son téléphone ou le fait lire à voix haute. Réponds uniquement avec le JSON demandé.' : 'Tu traduis du vietnamien (éventuellement mal reconnu par la dictée vocale) vers un français simple. Réponds uniquement avec le JSON demandé.',
          messages: [{ role: 'user', content: t }], effort: 'low', maxTokens: 2000,
          schema: { type: 'object', properties: { out: { type: 'string', description: dir === 'fr' ? 'texte vietnamien avec accents' : 'traduction française' }, pron: { type: 'string', description: dir === 'fr' ? 'prononciation approximative pour un francophone' : 'vide' } }, required: ['out', 'pron'], additionalProperties: false } });
        const vi = dir === 'fr' ? r.out : t, fr = dir === 'fr' ? t : r.out;
        S.trHist = S.trHist.filter(h => h.vi !== vi).concat({ vi, fr }).slice(-60); save();
        $('#out', el).innerHTML = `<div class="vi-card"><div class="small muted">${esc(dir === 'fr' ? fr : vi)}</div><div class="vi">${esc(dir === 'fr' ? vi : fr)}</div>${dir === 'fr' && r.pron ? `<div class="small muted">${esc(r.pron)}</div>` : ''}
          <div style="display:flex;gap:8px;margin-top:8px"><button class="btn ghost" id="sh">${ic('maximize-2')} Montrer en grand</button>${dir === 'fr' ? `<button class="btn ghost" id="sa">${ic('volume-2')} Écouter</button>` : ''}</div></div>`;
        $('#sh', el).onclick = () => dir === 'fr' ? showPhrase(vi, fr) : openFull(`<div class="small" style="color:#666">${esc(vi)}</div><div class="huge">${esc(fr)}</div>`);
        $('#sa', el)?.addEventListener('click', () => speakVi(vi));
        if (dir === 'fr' && $('#auto', el).checked) speakVi(vi);
      } catch (e) { $('#out', el).innerHTML = `<p>${esc(aiErr(e))}</p>`; }
    };
    $('#go', el).onclick = () => run('fr');
    $('#back', el).onclick = () => run('vi');
    const mic = (lang, dir) => async () => {
      try { $('#out', el).innerHTML = '<p><span class="spinner"></span> J’écoute…</p>'; const t = await listen(lang); if (t === '' && !$('#out', el)) return; if (!t) { $('#out', el).innerHTML = '<p class="muted">Rien entendu, réessayez.</p>'; return; } $('#t', el).value = t; run(dir, t); }
      catch (e) { $('#out', el).innerHTML = `<p>${esc(e.message || String(e))}</p>`; }
    };
    $('#micFr', el).onclick = mic('fr-FR', 'fr');
    $('#micVi', el).onclick = mic('vi-VN', 'vi');
    $$('[data-h]', el).forEach(b => b.onclick = () => { const h = S.trHist[+b.dataset.h]; showPhrase(h.vi, h.fr); });
    $$('[data-ph]', el).forEach(b => b.onclick = () => { const p = PHRASES[+b.dataset.ph]; showPhrase(p[1], p[0]); });
    if (pre) run('fr', pre);
  });
}

// ----- Préparer le voyage hors-ligne : plans des villes + photos -----
const tileXY = (lat, lng, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
function tilesAround(lat, lng, radiusM, zs) {
  const out = [];
  for (const z of zs) {
    const size = 40075016 * Math.cos(lat * Math.PI / 180) / 2 ** z; const k = Math.ceil(radiusM / size); const [x, y] = tileXY(lat, lng, z);
    for (let dx = -k; dx <= k; dx++) for (let dy = -k; dy <= k; dy++) out.push(tileFor(z, x + dx, y + dy));
  }
  return out;
}
async function fetchTile(cache, url) {
  if (await cache.match(url)) return 'hit';
  const H = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.CapacitorHttp;
  let blob;
  if (H) {
    const r = await H.request({ url, method: 'GET', headers: { 'User-Agent': TILE_UA }, responseType: 'blob', connectTimeout: 15000, readTimeout: 20000 });
    if (r.status !== 200 || !r.data) throw new Error('tuile');
    const bin = atob(r.data); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); blob = new Blob([buf], { type: 'image/png' });
  } else { const r = await fetch(url, { mode: 'cors' }); if (!r.ok) throw new Error('tuile'); blob = await r.blob(); }
  await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'image/png' } }));
  return 'new';
}
async function prepareOffline() {
  if (!navigator.onLine) return toast('Connectez-vous à Internet (Wi-Fi) pour préparer le voyage.');
  const docs = await db.all();
  const stops = routeStops().map(s => s.c);
  const cities = stops.length ? [...new Map(stops.map(c => [c.id, c])).values()] : S.cities.filter(c => S.places.some(p => p.selected && p.cityId === c.id));
  const spots = [...S.places.filter(p => p.selected), ...docs.filter(x => x.kind === 'hotel' && x.lat)];
  const urls = [...new Set([
    ...cities.flatMap(c => [...tilesAround(c.lat, c.lng, 2500, [12, 13, 14]), ...tilesAround(c.lat, c.lng, 1500, [15]), ...tilesAround(c.lat, c.lng, 900, [16])]),
    ...spots.flatMap(p => tilesAround(p.lat, p.lng, 350, [15, 16])),
  ])].slice(0, 3000);
  let cancel = false;
  openSheet(`<h2>${ic('download')} Préparer le voyage hors-ligne</h2>
    <p class="small muted" style="margin-top:0">Télécharge une fois, en Wi-Fi : les plans autour de chaque étape, de l’hôtel et des sites (${urls.length} morceaux de carte), et les photos des sites. Ensuite tout s’affiche sans Internet.</p>
    <div class="prog big"><i id="pg" style="width:0%"></i></div><p id="ps" class="small">Démarrage…</p>
    <button class="btn ghost block" id="stop">Arrêter</button>`, async el => {
    $('#stop', el).onclick = () => { cancel = true; closeSheet(); };
    const st = t => { const e = $('#ps', el); if (e) e.textContent = t; };
    const cache = await caches.open('tiles-osm');
    let done = 0, fail = 0; const total = urls.length;
    const q = [...urls];
    const worker = async () => { while (q.length && !cancel) { const u = q.shift(); try { const r = await fetchTile(cache, u); if (r === 'new') await sleep(60); } catch { fail++; } done++; if (done % 10 === 0 || done === total) { const g = $('#pg', el); if (g) g.style.width = Math.round(done / total * 70) + '%'; st(`Plans : ${done}/${total}`); } } };
    await Promise.all([worker(), worker()]);
    if (cancel) return;
    // photos des sites, des villes et des jours
    const imgs = [];
    for (const p of S.places.filter(p => p.selected)) imgs.push(...(await placeImages(p)).slice(0, 3));
    for (const c of cities) imgs.push(...(await cityImages(c)).slice(0, 4));
    const ic2 = await caches.open(IMGC); let k = 0;
    for (const u of [...new Set(imgs)]) { if (cancel) return; k++; try { if (!(await ic2.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await ic2.put(u, r); } } catch { fail++; } const g = $('#pg', el); if (g) g.style.width = (70 + Math.round(k / Math.max(1, imgs.length) * 30)) + '%'; st(`Photos : ${k}/${new Set(imgs).size}`); }
    S.offlineAt = new Date().toISOString(); save();
    { const g = $('#pg', el); if (g) g.style.width = '100%'; }
    st(`Terminé ✓ ${fail ? `(${fail} éléments non récupérés, relancez plus tard)` : ''}`);
    const b = $('#stop', el); if (b) { b.textContent = 'Fermer'; b.className = 'btn block'; }
    render();
  });
}

/* =========================================================
   v20 — Photos repérées (GPS + heure), sécurité, tutoriels commentés
   ========================================================= */
// ----- Lecture des métadonnées EXIF d'une photo JPEG (date de prise de vue, position GPS) -----
async function readExif(file) {
  try {
    if (!/jpe?g/i.test(file.type || '') && !/\.jpe?g$/i.test(file.name || '')) return {};
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xFFD8) return {};
    let o = 2;
    while (o < v.byteLength - 10) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return parseTiff(v, o + 10);
      if ((m & 0xFF00) !== 0xFF00) break;
      o += 2 + len;
    }
  } catch { }
  return {};
}
function parseTiff(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le);
  const ifd = p => { const n = u16(p), out = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), count: u32(e + 4), off: e + 8 }; } return out; };
  const str = e => { const p = e.count > 4 ? t + u32(e.off) : e.off; let s = ''; for (let i = 0; i < e.count - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
  const rat = (e, i) => { const p = t + u32(e.off) + i * 8; return u32(p) / (u32(p + 4) || 1); };
  const r = {}; const i0 = ifd(t + u32(t + 4));
  if (i0[0x8769]) { const ex = ifd(t + u32(i0[0x8769].off)); const e = ex[0x9003] || ex[0x9004]; if (e) r.dt = str(e); }
  if (!r.dt && i0[0x0132]) r.dt = str(i0[0x0132]);
  if (i0[0x8825]) {
    const g = ifd(t + u32(i0[0x8825].off));
    if (g[2] && g[4]) {
      const dms = e => rat(e, 0) + rat(e, 1) / 60 + rat(e, 2) / 3600; const ref = e => e ? String.fromCharCode(v.getUint8(e.off)) : '';
      let lat = dms(g[2]), lng = dms(g[4]); if (ref(g[1]) === 'S') lat = -lat; if (ref(g[3]) === 'W') lng = -lng;
      if ((lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) { r.lat = lat; r.lng = lng; }
    }
  }
  const m = (r.dt || '').match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/); if (m) r.takenAt = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;
  return r;
}
const localISO = ms => new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
// Repère d'une photo : position de l'appareil photo (EXIF) sinon GPS de l'appli au moment de la prise ; date et heure de prise de vue
async function photoGeo(file) {
  const ex = await readExif(file);
  const fresh = Date.now() - (file.lastModified || 0) < 20 * 60e3;
  const g = { takenAt: ex.takenAt || localISO(file.lastModified || Date.now()), geoSrc: '' };
  if (ex.lat != null) Object.assign(g, { lat: ex.lat, lng: ex.lng, geoSrc: 'appareil photo' });
  else if (fresh && GEO.pos && Date.now() - (GEO.at || 0) < 5 * 60e3) Object.assign(g, { lat: GEO.pos.lat, lng: GEO.pos.lng, acc: Math.round(GEO.acc || 0), geoSrc: 'GPS du téléphone' });
  return g;
}
const nearPlaceOf = (pt, max = 350) => pt?.lat == null ? null : S.places.filter(p => p.selected || p.day).map(p => [p, distM(pt, p)]).filter(([, d]) => d < max).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
const fmtTaken = s => s ? new Date(s).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
function geoLine(d) {
  const p = d.placeId && place(d.placeId);
  const where = d.lat != null ? `${p ? esc(p.name) + ' · ' : ''}${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}${d.acc ? ` (±${d.acc} m)` : ''}` : 'position non enregistrée';
  return `${ic('clock')} ${esc(fmtTaken(d.takenAt) || fmtDate(d.date))} · ${ic('map-pin')} ${where}`;
}

// ----- Le menu photo -----
function photoMenu({ placeId = '', date = '' } = {}) {
  startGeo();
  const d0 = date || (tripDays().includes(today()) ? today() : today());
  if (isIOS && !FS()) {
    openSheet(`<h2>${ic('camera')} Photo & vidéo</h2>
      <div class="notice">Sur iPhone, les photos et les vidéos ne sont pas prises en charge par l’appli. Prenez-les avec l’appareil photo de l’iPhone : elles sont rangées comme d’habitude dans l’appli <b>Photos</b> (avec le lieu et l’heure).</div>
      <button class="btn block" id="pmNote" style="margin-top:12px">${ic('notebook-pen')} Écrire ou dicter une note</button>`, el => {
      $('#pmNote', el).onclick = () => { closeSheet(); journalDialog({ date: d0, placeId, noteOnly: true }); };
    });
    return;
  }
  openSheet(`<h2>${ic('camera')} Photo & vidéo</h2>
    <div class="tuto-line">${tutoButton('photos')}</div>
    <div class="geo-status" id="gs"></div>
    <div class="pm-grid">
      <label class="pm big" for="pmPhoto">${ic('camera')}<b>Prendre une photo</b><small>appareil photo du téléphone</small></label>
      <label class="pm" for="pmVideo">${ic('video')}<b>Filmer</b></label>
      <label class="pm" for="pmGal">${ic('images')}<b>Galerie</b></label>
      <button class="pm" id="pmNote">${ic('notebook-pen')}<b>Note</b></button>
      <button class="pm" id="pmMap">${ic('map')}<b>Photos sur la carte</b></button>
    </div>
    <input type="file" id="pmPhoto" accept="image/*" capture="environment" class="hidden">
    <input type="file" id="pmVideo" accept="video/*" capture="environment" class="hidden">
    <input type="file" id="pmGal" accept="image/*,video/*" multiple class="hidden">
    <p class="small muted">Chaque photo est repérée : <b>date, heure et lieu</b>. La position vient de l’appareil photo (activez « Position / Localisation » dans les réglages de l’appli Appareil photo du téléphone) ou, sinon, du GPS de cette appli au moment de la prise.</p>`, el => {
    const upd = () => {
      const g = $('#gs', el); if (!g) return GEO.listeners.delete(upd);
      if (!GEO.pos) { g.className = 'geo-status wait'; g.innerHTML = `<span class="spinner"></span> Recherche de la position GPS…`; return; }
      const p = nearPlaceOf(GEO.pos, 500) || (placeId && place(placeId));
      const acc = Math.round(GEO.acc || 0);
      g.className = 'geo-status ' + (acc && acc < 40 ? 'ok' : 'meh');
      g.innerHTML = `${ic('map-pin')} <b>${p ? esc(p.name) : 'Position trouvée'}</b> <span>±${acc} m · ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>`;
    };
    upd(); GEO.listeners.add(upd);
    const pick = files => { if (!files.length) return; GEO.listeners.delete(upd); closeSheet(); journalDialog({ date: d0, placeId, files: [...files] }); };
    $('#pmPhoto', el).onchange = e => pick(e.target.files);
    $('#pmVideo', el).onchange = e => pick(e.target.files);
    $('#pmGal', el).onchange = e => pick(e.target.files);
    $('#pmNote', el).onclick = () => { GEO.listeners.delete(upd); closeSheet(); journalDialog({ date: d0, placeId, noteOnly: true }); };
    $('#pmMap', el).onclick = () => { GEO.listeners.delete(upd); UI.mapPhotos = true; closeSheet(); UI.openDay = null; go('map'); fitPhotos(); };
  });
}

// ----- Les photos sur la carte -----
let layerPhotos = null;
async function drawPhotoPins(map, layer, filter = () => true) {
  const docs = (await db.all()).filter(d => d.type === 'photo' && d.lat != null && filter(d)).slice(-400);
  docs.forEach(d => {
    const u = URL.createObjectURL(d.thumb || d.blob);
    L.marker([d.lat, d.lng], { icon: L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 20], html: `<div class="ppin${d.mime?.startsWith('video/') ? ' vid' : ''}" style="background-image:url(${u})"></div>` }) })
      .bindTooltip(esc(fmtTaken(d.takenAt))).on('click', () => photoViewer([d.id])).addTo(layer);
  });
  return docs;
}
async function fitPhotos() {
  initBigMap(); const docs = (await db.all()).filter(d => d.type === 'photo' && d.lat != null);
  if (!docs.length) return toast('Pas encore de photo repérée : prenez-en une depuis le menu photo.');
  const t = today(); const sel = docs.filter(d => d.date === t).length ? docs.filter(d => d.date === t) : docs;
  bigMap.fitBounds(sel.map(d => [d.lat, d.lng]), { padding: [60, 60], maxZoom: 16 });
}

// ----- Sécurité : clavier à code, verrouillage de l'appli -----
function pinPad(title, sub = '') {
  return new Promise(res => {
    const o = document.createElement('div'); o.className = 'pinpad';
    let v = '';
    o.innerHTML = `<div class="pp-box"><div class="pp-ic">${ic('lock')}</div><h2>${esc(title)}</h2>${sub ? `<p class="small muted">${esc(sub)}</p>` : ''}<div class="pp-dots"></div>
      <div class="pp-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => `<button data-k="${k}" ${k === '' ? 'disabled' : ''}>${k}</button>`).join('')}</div>
      <div class="pp-act"><button class="btn ghost" data-x="cancel">Annuler</button><button class="btn" data-x="ok">Valider</button></div></div>`;
    const dots = () => { $('.pp-dots', o).innerHTML = v ? '●'.repeat(v.length) : '<span class="muted small">entrez le code</span>'; };
    dots();
    const done = r => { o.remove(); document.removeEventListener('keydown', kb); res(r); };
    const kb = e => { if (/^\d$/.test(e.key)) { v += e.key; dots(); } else if (e.key === 'Backspace') { v = v.slice(0, -1); dots(); } else if (e.key === 'Enter') done(v); };
    document.addEventListener('keydown', kb);
    o.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return done(b.dataset.x === 'ok' ? v : null); const k = b.dataset.k; if (k === '⌫') v = v.slice(0, -1); else if (k !== '' && v.length < 12) v += k; dots(); };
    if (title.includes('Appli verrouillée')) $('[data-x="cancel"]', o).remove();
    document.body.appendChild(o);
  });
}
let hiddenAt = 0, appLocked = false;
async function lockApp() {
  if (appLocked || !S.settings.appLock || !S.settings.pinHash) return;
  appLocked = true; UI.unlocked = false; document.body.classList.add('locked');
  for (;;) {
    const p = await pinPad('Appli verrouillée', 'Entrez votre code pour ouvrir le carnet');
    if (p && await sha256(p.trim()) === S.settings.pinHash) break;
    if (p !== null) toast('Code incorrect');
  }
  appLocked = false; UI.unlocked = true; document.body.classList.remove('locked');
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60e3) lockApp();
});

// ----- Tutoriels commentés (voix féminine, français du Canada) -----
let speakToken = 0;
function stopSpeak() { speakToken++; const T = window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.TextToSpeech; T?.stop?.().catch(() => { }); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
// Tutoriels vidéo (voix et légendes) : la page qui les liste, le lecteur, et le bouton « Comment ça marche » — comme dans Lecka.
const TUTOS = [
  { id: 'voyage', title: 'Un voyage complet, comme en vrai', text: '4 jours avec la famille : préparation, vol, passeports, hôtel, circuit, photos, vidéo, notes' },
  { id: 'decouvrir', title: 'Découvrir l’appli', text: 'Les onglets, le bouton ＋, le Guide et le profil' },
  { id: 'programme', title: 'Le programme du voyage', text: 'Itinéraire, import du PDF, jour par jour' },
  { id: 'journee', title: 'Une journée, étape par étape', text: 'Prévu, Vécu, Carte, hôtel, idées, valider' },
  { id: 'photos', title: 'Photos et vidéos repérées', text: 'Menu photo, GPS, heure, carte des photos' },
  { id: 'billets', title: 'Billets, vols et passeports', text: 'Cartes d’embarquement, QR, papiers de chacun' },
  { id: 'hotel', title: 'Hôtel et taxi', text: 'Adresse en vietnamien, Montrer au taxi' },
  { id: 'traduire', title: 'Traduire à la voix', text: 'Parler français, entendre le vietnamien' },
  { id: 'carte', title: 'Carte et guidage à pied', text: 'Position, lieux, Y aller à pied' },
  { id: 'securite', title: 'Hors-ligne et sécurité', text: 'Code, verrouillage, sans Internet' },
  { id: 'reglages', title: 'Réglages et apparence', text: 'Voyageurs, mode, couleur, clé IA' },
  { id: 'rangement', title: 'Rangement sur le téléphone', text: 'Le dossier Documents / Carnet Vietnam' },
];
let TDUR = null;
const tutoDur = async () => { if (!TDUR) { try { TDUR = await (await fetch('tuto/durees.json')).json(); } catch { TDUR = {}; } } return TDUR; };
const fmtDur = s => !s ? '' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ' ' + String(s % 60).padStart(2, '0') : ''}`;
const tutoSeen = () => S.tutosSeen || [];
const markSeen = id => { S.tutosSeen = [...new Set([...tutoSeen(), id])]; save(); };

/** Lecteur plein écran ; se ferme avec la croix, la flèche retour ou à la fin de la vidéo. */
function playTutorial(id) {
  const t = TUTOS.find(x => x.id === id);
  if (!t || $('.tuto-player')) return;
  const back = document.createElement('div');
  back.className = 'tuto-player'; back.id = 'tuto';
  back.innerHTML = `<div class="tuto-box" role="dialog" aria-modal="true" aria-label="${esc(t.title)}">
    <header><b>${esc(t.title)}</b><button class="round" data-close aria-label="Fermer">${ic('x')}</button></header>
    <video src="tuto/${t.id}.mp4" poster="tuto/${t.id}.jpg" controls autoplay playsinline preload="auto"></video>
  </div>`;
  const close = () => { const v = $('video', back); v.pause(); back.remove(); document.removeEventListener('keydown', onKey); syncBack(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  const v = $('video', back);
  v.addEventListener('ended', () => { markSeen(id); setTimeout(close, 600); });
  v.play?.().catch(() => { /* lecture au toucher si le téléphone l'exige */ });
  syncBack();
}
/** Petit bouton « ▶ Comment ça marche » à placer en haut d'un écran. */
const tutoButton = id => `<button class="tuto-btn" data-tuto="${id}">${ic('play')} Comment ça marche</button>`;
/** Les boutons « Comment ça marche » de toute l'appli (un seul écouteur). */
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-tuto]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if ($('#sheet') && !$('#sheet').classList.contains('hidden') && !b.closest('#sheet')) closeSheet();
  playTutorial(b.dataset.tuto);
}, true);
/** Première ouverture : proposer le tour de l'appli (une seule fois). */
function welcomeOnce() {
  if (S.welcomed) return; S.welcomed = true; save();
  if (navigator.webdriver) return;
  const back = document.createElement('div');
  back.className = 'tuto-modal-back';
  back.innerHTML = `<div class="tuto-welcome" role="dialog" aria-modal="true" aria-label="Bienvenue">
    <img src="tuto/decouvrir.jpg" alt="">
    <h2>Bienvenue dans votre carnet de voyage</h2>
    <p class="muted">Une minute pour faire le tour de l’appli, avec la voix et les légendes.</p>
    <button class="btn block" data-go>${ic('play')} Voir le tutoriel</button>
    <button class="btn ghost block" data-close style="margin-top:8px">Plus tard</button>
    <p class="small muted" style="margin:8px 0 0;text-align:center">Les tutoriels restent dans Profil → Tutoriels.</p>
  </div>`;
  back.addEventListener('click', e => {
    if (e.target.closest('[data-go]')) { back.remove(); playTutorial('decouvrir'); } else if (e.target === back || e.target.closest('[data-close]')) back.remove();
  });
  document.body.append(back);
}
/** La page Tutoriels. */
async function tutorialsSheet() {
  const done = tutoSeen(); const dur = await tutoDur();
  openSheet(`<h2>Tutoriels</h2><p class="muted small" style="margin:2px 0 0">Des vidéos courtes, avec la voix et les légendes, pour tout comprendre.</p>
    <div class="tuto-list">${TUTOS.map((t, i) => `<button class="tuto-card" data-tuto="${t.id}">
      <span class="tuto-thumb"><img src="tuto/${t.id}.jpg" alt="" loading="lazy"><span class="tuto-play">${ic('play')}</span></span>
      <span class="grow"><small>${i + 1}${dur[t.id] ? ' · ' + fmtDur(dur[t.id]) : ''}${done.includes(t.id) ? ' · vu ✓' : ''}</small><b>${esc(t.title)}</b><span>${esc(t.text)}</span></span>
    </button>`).join('')}</div>`);
}

/* =========================================================
   v21 — Rangement sur le téléphone : Documents/Carnet Vietnam/…
   ========================================================= */
const FS = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.Filesystem;
const ROOT = 'Carnet Vietnam';
const FOLDERS = { photo: '1 - Photos et vidéos', ticket: '2 - Billets et réservations', flight: '3 - Vols', doc: '4 - Passeports et documents', text: '5 - Carnet (textes et notes)', backup: '6 - Sauvegardes' };
const fsName = s => String(s || '').replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'sans titre';
const extOf = d => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp' })[d.mime] || (d.mime?.split('/')[1] || 'bin').slice(0, 5);
function dayLabel(d) {
  const days = tripDays(); const i = days.indexOf(d); const c = d && cityOn(d).at(-1);
  if (!d) return 'Sans date';
  return fsName(`${i >= 0 ? 'Jour ' + String(i + 1).padStart(2, '0') + ' - ' : ''}${d}${c ? ' - ' + c.name : ''}`);
}
function pathFor(d) {
  const t = (d.takenAt || '').replace('T', ' ').replace(':', 'h');
  const p = d.placeId && place(d.placeId);
  if (d.type === 'photo') return `${FOLDERS.photo}/${dayLabel(d.date)}/${fsName(`${t || d.date} - ${p?.name || d.title || 'souvenir'}`)} (${d.id.slice(0, 4)}).${extOf(d)}`;
  if (d.type === 'flight') return `${FOLDERS.flight}/${fsName(d.title || 'vol')} (${d.id.slice(0, 4)}).${extOf(d)}`;
  if (d.type === 'doc') return `${FOLDERS.doc}/${fsName(d.person || 'Toute la famille')}/${fsName(d.title || 'document')} (${d.id.slice(0, 4)}).${extOf(d)}`;
  return `${FOLDERS.ticket}/${dayLabel(d.day || d.date)}/${fsName(d.title || 'billet')} (${d.id.slice(0, 4)}).${extOf(d)}`;
}
async function fsWriteBlob(path, blob) {
  const F = FS(); const full = `${ROOT}/${path}`;
  const CH = 3 * 1024 * 1024; // morceaux de 3 Mo : les vidéos ne saturent pas la mémoire
  if (blob.size <= CH) return F.writeFile({ path: full, data: await b64(blob), directory: 'DOCUMENTS', recursive: true });
  await F.writeFile({ path: full, data: await b64(blob.slice(0, CH)), directory: 'DOCUMENTS', recursive: true });
  for (let o = CH; o < blob.size; o += CH) await F.appendFile({ path: full, data: await b64(blob.slice(o, o + CH)), directory: 'DOCUMENTS' });
}
const fsWriteText = (path, text) => FS().writeFile({ path: `${ROOT}/${path}`, data: text, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
const storeOn = () => !!FS() && S.settings.phoneStore !== false;
// copie d'un fichier dans le dossier rangé (une seule fois par fichier)
async function mirrorDoc(d) {
  if (!storeOn() || !d?.blob || (S.mirror ||= {})[d.id]) return false;
  if (d.type === 'cover' || (d.kind === 'passport' && !S.settings.storePassports)) return false;
  try { const p = pathFor(d); await fsWriteBlob(p, d.blob); S.mirror[d.id] = p; save(); if (d.type !== 'photo') backupSoon(); return true; } catch (e) { console.warn('rangement', e); return false; }
}
// un papier ajouté (billet, passeport, réservation…) : la sauvegarde du jour est refaite peu après
function backupSoon() { clearTimeout(backupSoon._t); backupSoon._t = setTimeout(() => writeBackup(), 4000); }
// le carnet d'une journée en texte (programme, notes, souvenirs, positions)
async function writeDayText(date) {
  if (!storeOn() || !date) return;
  const docs = await db.all(); const parts = dayParts(date, docs); const items = dayItems(date, parts); const h = hotelFor(date, docs); const info = dayInfo(date);
  const lines = [`${dayLabel(date)}`, '='.repeat(40), '', daySummary(date, parts), info.validated ? '✓ Journée validée' : '', '',
    'PROGRAMME', ...items.map(x => `- ${x.time ? x.time + ' ' : ''}${x.title}${x.sub ? ' (' + x.sub + ')' : ''}${x.done ? ' ✓' : ''}`), '',
    h ? `HÔTEL : ${h.title}${h.addr ? '\n  ' + h.addr : ''}${h.phone ? '\n  ' + h.phone : ''}` : '', '',
    'SOUVENIRS', ...parts.entries.map(e => { const p = place(e.placeId); return `- ${e.time || ''} ${e.mood || ''} ${p ? p.name + ' : ' : ''}${e.text || ''}${e.lat != null ? ` [${e.lat.toFixed(5)}, ${e.lng.toFixed(5)}]` : ''}${e.photoIds?.length ? ` (${e.photoIds.length} photo/vidéo)` : ''}`; }), '',
    info.note ? 'REMARQUES\n' + info.note : ''];
  try { await fsWriteText(`${FOLDERS.text}/${dayLabel(date)}.txt`, lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')); } catch { }
}
// Sauvegarde automatique complète du carnet (dans Documents/Carnet Vietnam/6 - Sauvegardes) :
// tout le voyage + les billets, cartes d'embarquement, réservations et PDF (les photos et vidéos ont déjà
// leur copie d'origine dans « 1 - Photos et vidéos »). Pour tout récupérer après une réinstallation :
// Réglages → Importer → ce fichier. Les clés d'IA et de carte n'y sont jamais.
async function writeBackup() {
  if (!storeOn()) return;
  const docs = [];
  for (const d of await db.all()) {
    if (d.type === 'cover') continue;
    const keepFile = d.type !== 'photo' && (d.kind !== 'passport' || S.settings.storePassports);
    docs.push({ ...d, blob: keepFile && d.blob ? await blobToDataURL(d.blob) : null, thumb: keepFile && d.thumb ? await blobToDataURL(d.thumb) : null });
  }
  const data = { app: 'vntrip', exported: new Date().toISOString(), state: { ...S, settings: { ...S.settings, apiKey: '', geminiKey: '', mapKey: '' }, chat: [] }, docs };
  try { await fsWriteText(`${FOLDERS.backup}/carnet-${today()}.json`, JSON.stringify(data)); S.lastBackup = today(); save(); } catch { }
}
const README_TXT = `CARNET VIETNAM — rangement automatique de l’appli Vietnam Trip

1 - Photos et vidéos : une copie de chaque photo/vidéo, rangée par jour (Jour 03 - date - ville), nommée « date heure - lieu ».
2 - Billets et réservations : billets, tickets, réservations, rangés par jour.
3 - Vols : cartes d’embarquement.
4 - Passeports et documents : un dossier par personne (seulement si vous l’avez autorisé dans l’appli).
5 - Carnet (textes et notes) : chaque journée en texte : programme, hôtel, souvenirs avec positions GPS, remarques.
6 - Sauvegardes : une sauvegarde complète du carnet par jour (voyage, notes, billets, cartes d’embarquement, réservations ; sans les clés). Pour tout récupérer, même après avoir réinstallé l’appli : Réglages → Sauvegarde & partage → Importer → choisir le fichier le plus récent de ce dossier.

Les originaux restent dans l’appli : effacer ce dossier ne supprime rien dans l’appli.
`;
async function storeEverything(el) {
  if (!FS()) return toast('Le rangement sur le téléphone fonctionne dans l’appli Android.');
  const docs = (await db.all()).filter(d => d.blob && d.type !== 'cover' && (d.kind !== 'passport' || S.settings.storePassports));
  const st = t => { const e = el && $('#stp', el); if (e) e.textContent = t; };
  let k = 0, ok = 0;
  try { await fsWriteText('Lisez-moi.txt', README_TXT); } catch (e) { st('Impossible d’écrire dans Documents : ' + (e.message || e)); return; }
  for (const d of docs) { k++; if (await mirrorDoc(d)) ok++; st(`Fichiers : ${k}/${docs.length}`); }
  const all = await db.all();
  for (const d of tripDays()) { const pt = dayParts(d, all); if (pt.visits.length || pt.items.length || pt.flights.length || pt.entries.length || dayInfo(d).note || cityOn(d).length) await writeDayText(d); }
  await writeBackup();
  st(`Terminé ✓ ${ok} nouveau${ok > 1 ? 'x' : ''} fichier${ok > 1 ? 's' : ''} rangé${ok > 1 ? 's' : ''}, carnet et sauvegarde mis à jour.`);
}
function storageSheet() {
  const native = !!FS();
  openSheet(`<h2>${ic('folder')} Rangement sur le téléphone</h2>
    <div class="tuto-line">${tutoButton('rangement')}</div>
    <p class="small muted" style="margin-top:0">${native ? 'L’appli range une copie de tout ce que vous ajoutez dans un dossier bien organisé du téléphone :' : 'Disponible dans l’appli Android. Sur iPhone, utilisez Réglages → Sauvegarde.'}</p>
    <div class="tree"><b>📁 Documents / ${ROOT}</b>${Object.values(FOLDERS).map(f => `<div>📁 ${esc(f)}</div>`).join('')}<div>📄 Lisez-moi.txt</div></div>
    ${native ? `<label class="tog"><input type="checkbox" id="psOn" ${S.settings.phoneStore !== false ? 'checked' : ''}> Ranger automatiquement chaque photo, vidéo, billet et note</label>
    <label class="tog"><input type="checkbox" id="psPass" ${S.settings.storePassports ? 'checked' : ''}> Inclure les passeports <span class="small muted">(ils seront visibles par l’appli Fichiers du téléphone)</span></label>
    <button class="btn block" id="psAll" style="margin-top:12px">${ic('folder')} Tout ranger maintenant</button><p class="small" id="stp"></p>
    <p class="small muted">Pour voir le dossier : appli <b>Gestionnaire de fichiers</b> du téléphone → Stockage interne → <b>Documents</b> → <b>${ROOT}</b>.</p>` : ''}`, el => {
    $('#psOn', el)?.addEventListener('change', e => { S.settings.phoneStore = e.target.checked; save(); });
    $('#psPass', el)?.addEventListener('change', e => { S.settings.storePassports = e.target.checked; save(); });
    $('#psAll', el)?.addEventListener('click', async () => { const b = $('#psAll', el); b.disabled = true; b.innerHTML = '<span class="spinner"></span> Rangement…'; await storeEverything(el); b.disabled = false; b.innerHTML = `${ic('folder')} Tout ranger maintenant`; });
  });
}
// au démarrage : sauvegarde du jour + rangement de ce qui manque, sans gêner
async function storageOnStart() {
  if (!storeOn()) return;
  await sleep(4000);
  if (S.lastBackup !== today()) { try { await fsWriteText('Lisez-moi.txt', README_TXT); } catch { } await writeBackup(); }
  for (const d of await db.all()) if (d.blob && !(S.mirror || {})[d.id]) await mirrorDoc(d);
}

/* IA : suggestions de lieux, vérifiées sur OpenStreetMap */
const PLACE_SCHEMA = { type: 'object', additionalProperties: false, required: ['places'], properties: { places: { type: 'array', items: { type: 'object', additionalProperties: false,
  required: ['name', 'vi', 'viAddr', 'cat', 'desc', 'tips', 'lat', 'lng'],
  properties: { name: { type: 'string', description: 'nom en français' }, vi: { type: 'string', description: 'nom officiel en vietnamien avec accents' }, viAddr: { type: 'string', description: 'adresse en vietnamien' },
    cat: { type: 'string', enum: Object.keys(CATEGORIES) }, desc: { type: 'string', description: '1-2 phrases' }, tips: { type: 'string', description: 'conseil pratique, prix/horaires indicatifs à vérifier' }, lat: { type: 'number' }, lng: { type: 'number' } } } } } };
async function importAIPlaces(c, list, statusEl) {
  let added = 0;
  for (const [i, x] of list.entries()) {
    if (statusEl) statusEl.textContent = `Vérification de la position sur la carte ${i + 1}/${list.length}…`;
    const p = { id: `${c.id}-${slug(x.name)}-${uid().slice(0, 4)}`, cityId: c.id, ...x, selected: false, day: '', done: false, notes: '', verified: false, custom: true };
    try {
      let rs = await nominatim(`${x.vi}`, { near: c, limit: 3 });
      if (!rs.length) rs = await nominatim(`${x.name} ${c.vi}`, { near: c, limit: 3 });
      const best = rs.map(r => ({ r, d: distM({ lat: +r.lat, lng: +r.lon }, x.lat ? x : c) })).sort((a, b) => a.d - b.d)[0];
      if (best && (best.d < 4000 || !x.lat)) { p.lat = +best.r.lat; p.lng = +best.r.lon; p.verified = true; }
    } catch { }
    if (!p.lat) { p.lat = c.lat; p.lng = c.lng; }
    if (S.places.some(o => o.cityId === c.id && (slug(o.vi) === slug(p.vi) || distM(o, p) < 40))) continue;
    S.places.push(p); added++;
  }
  save(); return added;
}
function aiSuggestDialog(c) {
  openSheet(`<h2>${ic('sparkles')} Suggestions pour ${esc(c.name)}</h2>
    <label>Vos envies (facultatif)</label><textarea id="w" placeholder="ex : avec des enfants, street-food, moins touristique, couchers de soleil, marchés…"></textarea>
    <button class="btn block" id="go" style="margin-top:10px">Proposer des lieux</button><div id="st" class="small muted" style="margin-top:10px"></div>`, el => {
    $('#go', el).onclick = async () => {
      $('#go', el).disabled = true; $('#st', el).innerHTML = '<span class="spinner"></span> Le guide réfléchit…';
      try {
        const known = S.places.filter(p => p.cityId === c.id).map(p => p.name).join(', ');
        const r = await ai({ system: 'Tu es un guide expert du Vietnam. Tu proposes des lieux réels et existants, avec leurs coordonnées GPS les plus exactes possible.', effort: 'medium', maxTokens: 12000, schema: PLACE_SCHEMA,
          messages: [{ role: 'user', content: `Propose 10 lieux à voir à ${c.name} (${c.vi}), Vietnam, en plus de ceux-ci déjà connus : ${known || 'aucun'}. Envies : ${$('#w', el).value || 'classique, varié'}. Inclure si utile des lieux pratiques (gare, gare routière, embarcadère).` }] });
        const n = await importAIPlaces(c, r.places, $('#st', el));
        closeSheet(); UI.filter = 'all'; UI.onlyMine = false; render(); toast(`${n} lieu(x) ajouté(s) : cochez ceux qui vous plaisent`, 4000);
      } catch (e) { $('#st', el).textContent = aiErr(e); $('#go', el).disabled = false; }
    };
  });
}
function pasteListDialog(c) {
  openSheet(`<h2>${ic('clipboard-list')} Vos lieux pour ${esc(c.name)}</h2>
    <p class="small muted">Collez une liste (un lieu par ligne), un texte de blog, des notes, un message WhatsApp… ${aiProvider() ? 'L’IA en extrait les lieux.' : 'Sans clé IA : un lieu par ligne.'} Chaque lieu est ensuite placé sur la carte via OpenStreetMap.</p>
    <textarea id="t" style="min-height:160px" placeholder="Pagode Thiên Mụ&#10;Restaurant Madam Thu&#10;Gare routière An Cựu"></textarea>
    <button class="btn block" id="go" style="margin-top:10px">Ajouter</button><div id="st" class="small muted" style="margin-top:10px"></div>`, el => {
    $('#go', el).onclick = async () => {
      const t = $('#t', el).value.trim(); if (!t) return; $('#go', el).disabled = true; $('#st', el).innerHTML = '<span class="spinner"></span>';
      try {
        let list;
        if (aiProvider()) {
          const r = await ai({ system: 'Tu extrais des lieux réels d’un texte fourni par l’utilisateur. N’ajoute aucun lieu absent du texte.', effort: 'low', maxTokens: 12000, schema: PLACE_SCHEMA, messages: [{ role: 'user', content: `Ville : ${c.name} (${c.vi}), Vietnam. Extrais tous les lieux de ce texte et complète leurs infos :\n\n${t}` }] });
          list = r.places;
        } else list = t.split('\n').map(s => s.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean).map(s => ({ name: s, vi: s, viAddr: '', cat: 'autre', desc: '', tips: '', lat: 0, lng: 0 }));
        const n = await importAIPlaces(c, list, $('#st', el));
        S.places.filter(p => p.cityId === c.id && !p.selected && list.some(x => x.name === p.name)).forEach(p => p.selected = true); save();
        closeSheet(); render(); toast(`${n} lieu(x) ajouté(s) — vérifiez ceux marqués « à vérifier »`, 4000);
      } catch (e) { $('#st', el).textContent = aiErr(e); $('#go', el).disabled = false; }
    };
  });
}
async function aiReadTicket(file) {
  if (!aiProvider()) throw Object.assign(new Error('nokey'), { nokey: true });
  if (!okToSend('ce billet')) throw Object.assign(new Error('cancel'), { cancel: true });
  return ai({ system: 'Tu lis des billets d’avion et cartes d’embarquement. Réponds avec le JSON demandé. Laisse une chaîne vide si une information est absente. Codes aéroports IATA à 3 lettres, date AAAA-MM-JJ, heure HH:MM locale de départ.', effort: 'low', maxTokens: 4000,
    schema: { type: 'object', additionalProperties: false, required: ['flights'], properties: { flights: FLIGHTS_PROP } },
    messages: [{ role: 'user', content: [await aiFilePart(file), { type: 'text', text: 'Extrais TOUS les vols de ce document : chaque tronçon séparément (un vol avec escale = 2 vols, sans ligne récapitulative du trajet complet), aller et retour, chaque tronçon une seule fois par passager.' }] }] });
}

/* =========================================================
   Réglages, sauvegarde & partage entre téléphones
   ========================================================= */
/* ---------- Verrou des billets & documents ---------- */
const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vntrip:' + t)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function unlockDocs() {
  if (!S.settings.pinHash || UI.unlocked) return true;
  const p = await pinPad('Billets & documents protégés', 'Entrez votre code');
  if (p === null) return false;
  if (await sha256(p.trim()) === S.settings.pinHash) { UI.unlocked = true; return true; }
  toast('Code incorrect'); return false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) UI.unlocked = false; });

function openSettings() {
  const prov = aiProvider();
  openSheet(`<h2>Réglages</h2>
    <button class="tuto-row" id="tutoBtn"><span class="ic">${ic('play')}</span><span class="grow"><b>Tutoriels</b><small>12 vidéos avec la voix et les légendes</small></span>${ic('chevron-right')}</button>
    <div class="tuto-line">${tutoButton('reglages')}</div>
    <h3 class="sec">${ic('sun')} Apparence</h3>
    <div class="seg">${Object.entries(MODES).map(([k, n]) => `<button data-mode-pick="${k}" class="${(S.settings.mode || 'light') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="accents">${Object.entries(ACCENTS).map(([k, [n, c]]) => `<button data-accent-pick="${k}" class="${(S.settings.accent || 'ocean') === k ? 'on' : ''}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
    <h3 class="sec">${ic('user')} Voyageurs</h3>
    <p class="small muted" style="margin-top:0">Les prénoms servent à ranger les billets, cartes d’embarquement et passeports de chacun.</p>
    ${[0, 1, 2, 3].map(k => `<input class="pname" data-pk="${k}" value="${esc((S.people || [])[k] || '')}" placeholder="Prénom ${k + 1}${k === 3 ? ' (facultatif)' : ''}" style="margin-bottom:6px">`).join('')}
    <h3 class="sec">${ic('folder')} Rangement sur le téléphone</h3>
    <p class="small muted" style="margin-top:0">Une copie de chaque photo, vidéo, billet et note, rangée dans <b>Documents / Carnet Vietnam</b>, par jour et par personne.</p>
    <button class="btn ghost block" id="storeBtn">${ic('folder')} Dossier « Carnet Vietnam »</button>
    <h3 class="sec">${ic('download')} Hors-ligne</h3>
    <p class="small muted" style="margin-top:0">L’appli, vos billets, photos et notes marchent toujours sans Internet. Pour avoir aussi les plans et les photos des sites, préparez le voyage une fois en Wi-Fi${S.offlineAt ? ` (fait le ${new Date(S.offlineAt).toLocaleDateString('fr-FR')})` : ''}.</p>
    <button class="btn ghost block" id="prepOff">${ic('download')} Préparer le voyage hors-ligne</button>
    <h3 class="sec">${ic('sparkles')} Intelligence artificielle</h3>
    <p class="small muted">Une seule clé suffit : Claude (Anthropic) <b>ou</b> Gemini (Google). Les clés restent uniquement sur ce téléphone.</p>
    <label>IA utilisée</label>
    <div class="seg"><button data-p="claude" class="${prov === 'claude' ? 'on' : ''}">Claude</button><button data-p="gemini" class="${prov === 'gemini' ? 'on' : ''}">Gemini</button></div>
    <div class="card" style="margin-top:12px">
      <b>Claude</b> <span class="small muted">· clé sur <a href="#" data-url="https://console.anthropic.com/settings/keys">console.anthropic.com</a></span>
      <label>Clé API Claude</label><input id="key" type="password" value="${esc(S.settings.apiKey)}" placeholder="sk-ant-…" autocomplete="off" autocapitalize="off" spellcheck="false">
      <label for="model">Modèle</label><select id="model">${Object.entries(MODELS).map(([k, l]) => `<option value="${k}" ${S.settings.model === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <div class="card">
      <b>Gemini</b> <span class="small muted">· clé gratuite sur <a href="#" data-url="https://aistudio.google.com/apikey">aistudio.google.com</a></span>
      <label>Clé API Gemini</label><input id="gkey" type="password" value="${esc(S.settings.geminiKey || '')}" placeholder="Collez votre clé Gemini" autocomplete="off" autocapitalize="off" spellcheck="false">
      <label for="gmodel">Modèle</label><select id="gmodel"></select>
      <input id="gcustom" class="hidden" style="margin-top:6px" placeholder="nom exact du modèle, ex : gemini-2.5-flash">
      <p class="small muted" style="margin-bottom:0">La liste se met à jour avec les modèles de votre compte quand vous touchez « Tester la connexion ».</p>
    </div>
    <p class="small muted">${ic('mic')} La clé Gemini sert aussi à <b>parler à l’appli</b> sur iPhone : traduction à la voix et bouton « Dicter » sous les notes.</p>
    <button class="btn block" id="test">Tester la connexion</button>
    <div id="diag" class="diag hidden"></div>

    <h3 class="sec">${ic('map')} Carte</h3>
    <div class="card">
      <p class="small muted" style="margin-top:0">Sans clé, la carte utilise OpenStreetMap (gratuit). Avec une clé <b>MapTiler</b> gratuite (<a href="#" data-url="https://cloud.maptiler.com/account/keys/">cloud.maptiler.com</a>), les plans sont plus fiables et le téléchargement hors-ligne est autorisé. Refaites ensuite « Préparer le voyage hors-ligne ».</p>
      <label>Clé MapTiler (facultatif)</label><input id="mkey" type="password" value="${esc(S.settings.mapKey || '')}" placeholder="Collez votre clé MapTiler" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button class="btn ghost block" id="mtest" style="margin-top:8px">Tester la carte</button><p class="small" id="mres"></p>
    </div>

    <h3 class="sec">${ic('lock')} Confidentialité</h3>
    <div class="tuto-line">${tutoButton('securite')}</div>
    <div class="card small">
      <p style="margin-top:0">• L’IA ne voit <b>jamais</b> vos billets, documents ou photos enregistrés.</p>
      <p>• Un fichier n’est envoyé que lorsque vous le demandez (lecture d’un billet, import du programme), et toujours après confirmation.</p>
      <p style="margin-bottom:0">• Le guide reçoit seulement les noms des villes et des visites prévues, et votre position si elle est activée.</p>
    </div>
    <p class="small muted">Vos données restent dans l’appli, dans l’espace privé et chiffré d’Android : aucune autre appli ne peut les lire, et rien n’est envoyé sur Internet sans votre accord.</p>
    <label>Code pour ouvrir les billets & documents</label>
    <div class="btns" style="margin-top:0"><button class="btn ghost" id="pin">${S.settings.pinHash ? 'Changer le code' : 'Définir un code'}</button>${S.settings.pinHash ? '<button class="btn ghost" id="unpin">Retirer le code</button>' : ''}</div>
    <label class="tog"><input type="checkbox" id="applock" ${S.settings.appLock ? 'checked' : ''} ${S.settings.pinHash ? '' : 'disabled'}> Verrouiller toute l’appli avec ce code (à l’ouverture et après 5 min en arrière-plan)</label>

    <h3 class="sec">${ic('image')} L’affiche</h3>
    <label>Titre du voyage</label><input id="ttl" value="${esc(S.tripTitle || '')}" placeholder="Vietnam">
    <div class="btns"><button class="btn ghost" id="cover">Choisir une photo</button><button class="btn ghost" id="uncover">Illustration</button></div>
    <input type="file" id="coverFile" accept="image/*" class="hidden">

    <h3 class="sec">${ic('share-2')} Synchroniser avec l’autre téléphone</h3>
    <p class="small muted">iPhone ↔ Android : envoyez le voyage à l’autre téléphone (WhatsApp, e-mail…), il l’ajoute au sien sans rien effacer. Faites-le dans les deux sens, par exemple chaque soir. Contient les billets et passeports : à n’envoyer qu’à votre famille. <b>Les photos et vidéos restent sur le téléphone qui les a prises</b> (l’autre voit « 📷 sur l’autre téléphone ») ; les clés ne sont jamais envoyées.${S.lastSync ? ` Dernière synchro reçue : ${esc(fmtDate(S.lastSync))}.` : ''}</p>
    <div class="btns"><button class="btn" id="syncOut">${ic('share-2')} Envoyer</button><button class="btn soft" id="syncIn">${ic('download')} Recevoir</button></div>
    <input type="file" id="syncFile" accept=".json,application/json,text/plain,*/*" class="hidden">

    <h3 class="sec">${ic('save')} Sauvegarde & partage</h3>
    <p class="small muted">Tout est enregistré sur ce téléphone. Exportez régulièrement et envoyez le fichier à l’autre téléphone pour avoir le même voyage (les clés IA ne sont pas exportées).${!FS() ? `<br><b>iPhone :</b> Exporter → « Enregistrer dans Fichiers » → iCloud Drive. Pour tout récupérer : Importer ce fichier. Ne supprimez jamais l’icône de l’appli : cela efface ses données.${S.lastExport ? ` Dernière sauvegarde : ${esc(fmtDate(S.lastExport))}.` : ''}` : ''}</p>
    <div class="btns"><button class="btn ghost" id="exp">${ic('upload')} Exporter</button><button class="btn ghost" id="imp">${ic('download')} Importer</button></div>
    <label><input type="checkbox" id="withFiles" checked style="width:auto"> Inclure billets, photos et PDF</label>
    <input type="file" id="impFile" accept=".json,application/json" class="hidden">
    <h3 class="sec">Autres</h3>
    <div class="list">
      <div class="row tap" id="places"><div class="grow"><div class="t">Tous les lieux à voir par ville</div></div><span class="chev">${ic('chevron-right')}</span></div>
      <div class="row tap" id="phr"><div class="grow"><div class="t">Phrases utiles en vietnamien</div></div><span class="chev">${ic('chevron-right')}</span></div>
    </div>
    <p class="small muted">${isIOS ? 'iPhone : dans Safari, Partager → « Sur l’écran d’accueil ».' : 'Android : installez l’APK, ou menu ⋮ de Chrome → « Installer l’application ».'}<br>Cartes © OpenStreetMap · Itinéraires FOSSGIS · Photos Wikimedia Commons · <a href="#" id="credits">Auteurs des photos des villes</a></p>
    <button class="btn ghost block" id="chkUpd" style="margin-top:14px">${ic('download')} Vérifier les mises à jour</button>
    <p class="version">Version ${APP_VERSION} · ${fmtDateLong(APP_DATE)}</p>
    <button class="btn danger block" id="reset">Tout réinitialiser</button>`, el => {
    $('#tutoBtn', el).onclick = () => { closeSheet(); tutorialsSheet(); };
    $('#storeBtn', el).onclick = () => { closeSheet(); storageSheet(); };
    $('#chkUpd', el)?.addEventListener('click', () => checkUpdate(true));
    $('#credits', el).onclick = e => { e.preventDefault(); openSheet(`<h2>Photos des villes</h2><p class="small muted">Photos de Wikimedia Commons, utilisées selon leur licence.</p><div class="list">${CITIES.flatMap(c => (CITY_PHOTOS[c.id] || []).map(x => `<div class="row"><img src="img/villes/${x.f}" alt="" style="width:64px;height:44px;object-fit:cover;border-radius:8px"><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(x.author)} · ${esc(x.lic)}<br><a href="#" data-url="${esc(x.src)}">Source</a></div></div></div>`)).join('')}</div>`, s2 => $$('[data-url]', s2).forEach(a => a.onclick = ev => { ev.preventDefault(); openURL(a.dataset.url); })); };
    $('#mkey', el).onchange = e => { S.settings.mapKey = cleanKey(e.target.value); e.target.value = S.settings.mapKey; save(); refreshTiles(); };
    $('#mtest', el).onclick = async () => {
      const k = cleanKey($('#mkey', el).value); S.settings.mapKey = k; $('#mkey', el).value = k; save(); refreshTiles(); const out = $('#mres', el);
      if (!k) { out.textContent = 'Pas de clé : la carte OpenStreetMap est utilisée.'; return; }
      out.innerHTML = '<span class="spinner"></span> Test…';
      try { const r = await fetch(tileFor(13, 6499, 3606)); out.textContent = r.ok ? 'Clé MapTiler valide ✓ La carte l’utilise maintenant.' : `Clé refusée par MapTiler (${r.status}).`; }
      catch { out.textContent = 'Impossible de joindre MapTiler : vérifiez Internet.'; }
    };
    $$('.pname', el).forEach(i => i.onchange = () => { S.people ||= []; S.people[+i.dataset.pk] = i.value.trim(); save(); });
    $('#prepOff', el).onclick = () => { closeSheet(); prepareOffline(); };
    $$('[data-mode-pick]', el).forEach(b => b.onclick = () => { S.settings.mode = b.dataset.modePick; save(); applyTheme(); $$('[data-mode-pick]', el).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-accent-pick]', el).forEach(b => b.onclick = () => { S.settings.accent = b.dataset.accentPick; save(); applyTheme(); $$('[data-accent-pick]', el).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-url]', el).forEach(a => a.onclick = e => { e.preventDefault(); openURL(a.dataset.url); });
    $$('[data-p]', el).forEach(b => b.onclick = () => { S.settings.provider = b.dataset.p; save(); $$('[data-p]', el).forEach(x => x.classList.toggle('on', x === b)); });
    const saveKeys = () => {
      let k = cleanKey($('#key', el).value), g = cleanKey($('#gkey', el).value);
      // clé collée dans la mauvaise case : on la range au bon endroit
      if (k && !k.startsWith('sk-') && /^(AIza|AQ\.)/.test(k) && !g) { g = k; k = ''; toast('C’était une clé Gemini : rangée dans la case Gemini'); }
      if (g && g.startsWith('sk-ant') && !k) { k = g; g = ''; toast('C’était une clé Claude : rangée dans la case Claude'); }
      S.settings.apiKey = k; S.settings.geminiKey = g; $('#key', el).value = k; $('#gkey', el).value = g;
      if (!S.settings.provider || (S.settings.provider === 'claude' && !k && g) || (S.settings.provider === 'gemini' && !g && k)) S.settings.provider = g && !k ? 'gemini' : 'claude';
      $$('[data-p]', el).forEach(x => x.classList.toggle('on', x.dataset.p === aiProvider()));
      save();
    };
    $('#key', el).onchange = saveKeys; $('#gkey', el).onchange = saveKeys;
    $('#model', el).onchange = e => { S.settings.model = e.target.value; save(); };
    const fillModels = () => {
      let list = S.settings.geminiList?.length ? S.settings.geminiList.map(m => [m.id, `${m.label} (${m.id})`]) : Object.entries(GEMINI_MODELS);
      const ok = S.settings.geminiOk; if (ok) list = [...list.filter(([k]) => k === ok).map(([k, l]) => [k, '✓ ' + l + ' · testé']), ...list.filter(([k]) => k !== ok)];
      const cur = S.settings.geminiModel || 'gemini-2.5-flash';
      const known = list.some(([k]) => k === cur);
      $('#gmodel', el).innerHTML = list.map(([k, l]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(l)}</option>`).join('') + `<option value="_custom" ${known ? '' : 'selected'}>Autre modèle…</option>`;
      $('#gcustom', el).classList.toggle('hidden', known); if (!known) $('#gcustom', el).value = cur;
    };
    fillModels();
    $('#gmodel', el).onchange = e => { const c = e.target.value === '_custom'; $('#gcustom', el).classList.toggle('hidden', !c); if (!c) { S.settings.geminiModel = e.target.value; save(); } };
    $('#gcustom', el).onchange = e => { S.settings.geminiModel = e.target.value.trim() || 'gemini-2.5-flash'; save(); };
    $('#test', el).onclick = async () => {
      saveKeys(); const b = $('#test', el), diag = $('#diag', el);
      if (!aiProvider()) { diag.classList.remove('hidden'); diag.innerHTML = '<div class="dl bad">Collez d’abord une clé Claude ou Gemini.</div>'; return; }
      b.disabled = true; diag.classList.remove('hidden'); diag.innerHTML = '';
      const line = txt => { const d = document.createElement('div'); d.className = 'dl'; d.innerHTML = `<span class="spinner"></span> ${txt}`; diag.appendChild(d); return d; };
      const done = (d, ok, txt) => { d.className = 'dl ' + (ok ? 'good' : 'bad'); d.innerHTML = `${ic(ok ? 'check' : 'x')} <span>${txt}</span>`; };
      const sec = t0 => ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',') + ' s';
      const live = (d, txt, t0) => setInterval(() => { d.innerHTML = `<span class="spinner"></span> ${txt} ${Math.round((Date.now() - t0) / 1000)} s`; }, 1000);
      try {
        if (aiProvider() === 'gemini') {
          // 1. la clé et la connexion (requête légère)
          let t0 = Date.now(); let d = line('1/2 · Vérification de la clé…'); let tk = live(d, '1/2 · Vérification de la clé…', t0);
          let list;
          try { list = await geminiModels(20000); } finally { clearInterval(tk); }
          done(d, true, `1/2 · Clé valide, ${list.length} modèles disponibles (${sec(t0)})`);
          S.settings.geminiList = list;
          if (!list.some(m => m.id === S.settings.geminiModel)) { S.settings.geminiModel = bestGemini(list) || S.settings.geminiModel; }
          save(); fillModels();
          // 2. essai de réponse : modèles récents d'abord, puis ceux conseillés par Google ; on garde le premier qui marche
          const has = id => list.some(m => m.id === id);
          const queue = [S.settings.geminiModel, bestGemini(list), bestGemini(list, 'flash-lite'), 'gemini-flash-latest', 'gemini-flash-lite-latest', bestGemini(list, 'pro')];
          const tried = new Set(), sugs = new Set(); const native = !!window.Capacitor?.isNativePlatform?.();
          const tStart = Date.now(); let found = null, lastErr = null, n = 0;
          while (queue.length && !found && n < 6 && Date.now() - tStart < 170000) {
            const m = queue.shift(); if (!m || tried.has(m) || (!has(m) && !sugs.has(m))) continue; tried.add(m); n++;
            for (const mode of native ? ['natif', 'web'] : ['web']) {
              t0 = Date.now(); const lbl = `2/2 · Essai ${esc(m)}…`; d = line(lbl); tk = live(d, lbl, t0);
              try { await ai({ messages: [{ role: 'user', content: 'Réponds juste "OK".' }], maxTokens: 50, timeout: 50000, model: m, mode }); found = { m, mode }; done(d, true, `2/2 · ${esc(m)} répond en ${sec(t0)}`); break; }
              catch (e) {
                lastErr = e; done(d, false, `${esc(m)}${native ? ' (' + mode + ')' : ''} : ${esc(aiErr(e))}`);
                if (/API_KEY/i.test((e.reason || '') + e.message)) throw e;
                const sug = e.gemini && suggestedModel(e.message); if (sug && !tried.has(sug)) { sugs.add(sug); queue.unshift(sug); }
                if (!e.network) break;   // Google a répondu (refus, quota) ou délai : inutile de réessayer par l'autre chemin
              } finally { clearInterval(tk); }
            }
          }
          if (!found) throw Object.assign(lastErr || new Error('Aucun modèle ne répond'), { tried: true });
          S.settings.geminiModel = found.m; S.settings.geminiOk = found.m; S.settings.httpMode = native ? found.mode : 'auto'; save(); fillModels();
        } else {
          const t0 = Date.now(); const d = line('Essai de réponse avec Claude…'); const tk = live(d, 'Essai de réponse avec Claude…', t0);
          try { await ai({ messages: [{ role: 'user', content: 'Réponds juste "OK".' }], maxTokens: 50, timeout: 45000 }); } finally { clearInterval(tk); }
          done(d, true, `Claude répond (${sec(t0)})`);
        }
        b.textContent = `${aiName()} fonctionne`;
      } catch (e) {
        if (!e.tried) { const d = diag.lastElementChild; done(d, false, esc(aiErr(e))); }
        else diag.insertAdjacentHTML('beforeend', '<div class="dl hint">La clé est valide, mais aucun modèle n’a répondu. Envoyez une capture de ces lignes pour diagnostic.</div>');
        b.textContent = 'Réessayer';
      } finally { b.disabled = false; }
    };
    $('#pin', el).onclick = async () => {
      if (S.settings.pinHash && !(await unlockDocs())) return;
      const p = await pinPad('Nouveau code', '4 chiffres ou plus'); if (!p) return;
      if (p.trim().length < 4) return toast('Au moins 4 chiffres');
      if (await pinPad('Retapez le code') !== p) return toast('Les deux codes sont différents');
      S.settings.pinHash = await sha256(p.trim()); UI.unlocked = true; save(); toast('Code enregistré '); openSettings();
    };
    $('#applock', el).onchange = e => { S.settings.appLock = e.target.checked; save(); toast(e.target.checked ? 'L’appli demandera le code à l’ouverture' : 'Verrouillage de l’appli désactivé'); };
    $('#unpin', el)?.addEventListener('click', async () => { if (await unlockDocs()) { S.settings.pinHash = ''; S.settings.appLock = false; save(); toast('Code retiré'); openSettings(); } });
    $('#ttl', el).onchange = e => { S.tripTitle = e.target.value.trim(); save(); render(); };
    $('#cover', el).onclick = () => $('#coverFile', el).click();
    $('#coverFile', el).onchange = async e => { const f = e.target.files[0]; if (!f) return; if (S.coverId) await db.del(S.coverId); S.coverId = (await storeFile(f, { type: 'cover', title: 'Affiche' })).id; save(); toast('Affiche mise à jour'); render(); };
    $('#uncover', el).onclick = async () => { if (S.coverId) await db.del(S.coverId); S.coverId = ''; save(); toast('Illustration remise'); render(); };
    $('#exp', el).onclick = () => exportData($('#withFiles', el).checked);
    $('#syncOut', el).onclick = () => exportData('papers');
    $('#syncIn', el).onclick = () => $('#syncFile', el).click();
    $('#syncFile', el).onchange = e => e.target.files[0] && importData(e.target.files[0], 'merge');
    $('#imp', el).onclick = () => $('#impFile', el).click();
    $('#impFile', el).onchange = e => e.target.files[0] && importData(e.target.files[0]);
    $('#places', el).onclick = () => { closeSheet(); openSub('explore', null); };
    $('#phr', el).onclick = phrasesSheet;
    $('#reset', el).onclick = async () => { if (confirm('Effacer TOUT le voyage, les billets et les photos de ce téléphone ?')) { localStorage.removeItem(KEY); for (const d of await db.all()) await db.del(d.id); location.reload(); } };
  });
}
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function exportData(withFiles) {
  toast('Préparation…');
  const data = { app: 'vntrip', exported: new Date().toISOString(), state: { ...S, settings: { model: S.settings.model, geminiModel: S.settings.geminiModel, provider: S.settings.provider }, chat: [] }, docs: [] };
  const sync = withFiles === 'papers'; if (sync) data.sync = true;
  if (withFiles) for (const d of await db.all()) { if (sync && (d.type === 'photo' || d.type === 'cover')) continue; data.docs.push({ ...d, blob: d.blob ? await blobToDataURL(d.blob) : null, thumb: d.thumb ? await blobToDataURL(d.thumb) : null }); }
  const hm = new Date().toTimeString().slice(0, 5).replace(':', 'h');
  const ok = await shareFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), sync ? `synchro-vietnam-${today()}-${hm}.json` : `voyage-vietnam-${today()}.json`, sync ? 'Voyage Vietnam – synchro' : 'Voyage Vietnam').then(r => r !== false, () => { toast('Export impossible'); return false; });
  if (ok) { S.lastExport = today(); save(); if (UI.tab === 'home') render(); }
}
async function importData(file, mode) {
  try {
    const data = JSON.parse(await file.text()); if (data.app !== 'vntrip') throw new Error();
    const replace = mode === 'merge' || data.sync ? false : confirm('OK = remplacer le voyage de ce téléphone par celui du fichier.\nAnnuler = fusionner (ajouter ce qui manque).');
    const st = data.state;
    if (replace) { const keep = S.settings; S = { ...defaultState(), ...st, settings: { ...keep, model: st.settings?.model || keep.model } }; }
    else {
      for (const c of st.cities) { const o = city(c.id); if (!o) S.cities.push(c); else if (!o.start && c.start) Object.assign(o, { start: c.start, end: c.end }); }
      for (const p of st.places) { const o = place(p.id); if (!o) S.places.push(p); else { o.selected ||= p.selected; o.done ||= p.done; o.day ||= p.day; o.time ||= p.time; if (!o.verified && p.verified) Object.assign(o, { lat: p.lat, lng: p.lng, verified: true }); if (p.notes && !o.notes.includes(p.notes)) o.notes = (o.notes ? o.notes + '\n' : '') + p.notes; } }
      for (const f of st.flights) if (!S.flights.some(x => x.id === f.id)) S.flights.push(f);
      for (const j of st.journal || []) if (!S.journal.some(x => x.id === j.id)) S.journal.push(j.photoIds?.length && data.sync ? { ...j, photosElsewhere: true } : j);
      if (st.tripStart) extendTrip(st.tripStart, st.tripEnd);
      for (const [d, c] of Object.entries(st.dayCity || {})) S.dayCity[d] ||= c;
      for (const [d, x] of Object.entries(st.dayInfo || {})) { const o = S.dayInfo[d] ||= {}; o.summary ||= x.summary; o.validated ||= x.validated; if (x.note && !(o.note || '').includes(x.note)) o.note = (o.note ? o.note + '\n' : '') + x.note; }
      if (st.people?.length) { S.people ||= []; st.people.forEach((n, i) => { if (n && !S.people[i]) S.people[i] = n; }); }
      if (st.trHist?.length) { S.trHist ||= []; for (const h of st.trHist) if (!S.trHist.some(x => x.vi === h.vi)) S.trHist.push(h); S.trHist = S.trHist.slice(-60); }
      S.tripTitle ||= st.tripTitle || '';
      if (st.tripStart && !S.tripStart) { S.tripStart = st.tripStart; S.tripEnd = st.tripEnd; }
    }
    const toBlob = async u => u ? (await fetch(u)).blob() : null;
    for (const d of data.docs || []) { if (!d.blob && (d.type === 'photo' || await db.get(d.id))) continue; await db.put({ ...d, blob: await toBlob(d.blob), thumb: await toBlob(d.thumb) }); }
    if (!replace) S.lastSync = today();
    save(); closeSheet(); render(); toast(replace ? 'Import réussi ' : `Voyage de l’autre téléphone ajouté ✓ (${(data.docs || []).filter(d => d.blob).length} papiers)`, 4000);
  } catch { toast('Fichier invalide'); }
}

/* =========================================================
   Démarrage
   ========================================================= */
// Mise à jour des lieux de départ ajoutés dans une nouvelle version
for (const p of PLACES) { const id = `${p.cityId}-${slug(p.name)}`; if (!place(id)) S.places.push({ ...p, id, selected: false, day: '', done: false, notes: '', verified: true, custom: false }); }
for (const c of CITIES) if (!city(c.id)) S.cities.push({ ...c, start: '', end: '', order: S.cities.length, custom: false });
save();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
// ----- Nouvelle version disponible ? (vérifié à l'ouverture et au retour dans l'appli) -----
const UPDATE_SITE = 'https://roswellgt-pixel.github.io/carnet-vietnam/';
const APK_URL = UPDATE_SITE + 'vietnam-trip.apk';
async function latestVersion() {
  const r = await fetch(UPDATE_SITE + 'version.js?t=' + Date.now(), { cache: 'no-store' });
  const m = (await r.text()).match(/APP_VERSION\s*=\s*(\d+)/); return m ? +m[1] : 0;
}
async function applyUpdate() {
  if (FS()) { openURL(APK_URL); toast('Téléchargement de la nouvelle version… ouvrez le fichier pour l’installer (vos données sont gardées).', 7000); return; }
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { }
  location.reload();
}
async function checkUpdate(manual = false) {
  if (!manual && (!navigator.onLine || Date.now() - (checkUpdate.t || 0) < 30 * 60e3)) return;
  checkUpdate.t = Date.now();
  try {
    const v = await latestVersion();
    if (v > APP_VERSION) {
      if ($('#updBar')) return v;
      const bar = document.createElement('div'); bar.id = 'updBar'; bar.className = 'upd-bar'; bar.setAttribute('role', 'status');
      bar.innerHTML = `<span>${ic('download')} Version ${v} disponible</span><button class="btn" id="updGo">${FS() ? 'Télécharger' : 'Mettre à jour'}</button><button class="upd-x" id="updX" aria-label="Plus tard">✕</button>`;
      document.body.appendChild(bar);
      $('#updGo', bar).onclick = applyUpdate; $('#updX', bar).onclick = () => bar.remove();
    } else if (manual) toast(`C’est la dernière version (${APP_VERSION}) ✓`);
    return v;
  } catch { if (manual) toast('Pas de connexion : impossible de vérifier.'); }
}
setTimeout(() => checkUpdate(), 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
migratePhotos();
db.all().then(ds => ds.filter(d => d.kind === 'passport' && d.type !== 'doc').forEach(d => db.put({ ...d, type: 'doc' }))).catch(() => { });
if (dedupeFlights()) setTimeout(() => toast('Vols en double retirés'), 1500);
startGeo();
GEO.listeners.add(() => { if (UI.sub === 'explore' && UI.city && !render._geoOnce) { render._geoOnce = true; renderExplore(); } });
window.addEventListener('online', () => toast('Connexion rétablie'));
window.addEventListener('offline', () => toast('Hors-ligne : cartes et billets enregistrés restent disponibles'));
applyTheme();
lockApp().then(() => setTimeout(welcomeOnce, 800));
storageOnStart();
if (/[?&]test\b/.test(location.search)) window.__vt = { db, readExif, tutorialsSheet, playTutorial, UI, today, pathFor, storeEverything, S: () => S, save, render };
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
render();
