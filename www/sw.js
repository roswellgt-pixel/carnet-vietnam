// Service worker : appli disponible hors-ligne + cache des cartes et photos consultées
const VERSION = 'v35';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'version.js', 'manifest.webmanifest',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/font/font.css', 'vendor/icons.js', 'img/villes/credits.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const LAZY = ['vendor/anthropic-sdk.mjs', 'vendor/zxing.min.js', 'vendor/bwip-js-min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open('shell-' + VERSION).then(async c => { await c.addAll(SHELL); c.addAll(LAZY).catch(() => {});
    // tutoriels : gardés pour le hors-ligne
    fetch('img/villes/credits.js').then(r => r.text()).then(t => c.addAll([...t.matchAll(/f: '([^']+)'/g)].map(m => 'img/villes/' + m[1]))).catch(() => {});
    fetch('tuto/durees.json').then(r => r.json()).then(t => c.addAll(['tuto/durees.json', ...Object.keys(t).flatMap(id => ['tuto/' + id + '.jpg', 'tuto/' + id + '.mp4'])])).catch(() => {}); }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shell-') && k !== 'shell-' + VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Tuiles de carte & photos Wikimedia : cache d'abord
  if (/tile\.openstreetmap\.org$/.test(url.hostname) || (url.hostname === 'api.maptiler.com' && url.pathname.startsWith('/maps/')) || /(upload|thumb)\.wikimedia\.org$/.test(url.hostname)) {
    const name = url.hostname.includes('wikimedia') ? 'img-v1' : 'tiles-osm';
    e.respondWith(caches.open(name).then(async c => {
      const hit = await c.match(e.request.url); if (hit) return hit;
      try { const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request.url, r.clone()); return r; } catch { return hit || Response.error(); }
    }));
    return;
  }
  // Fichiers de l'appli : réseau d'abord (mises à jour), sinon cache
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('.apk')) return;
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open('shell-' + VERSION).then(c => c.put(e.request, cp)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  }
});
