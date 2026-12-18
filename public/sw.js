// KING School — oflayn rejim uchun service worker
const CACHE = 'king-school-v6';
const CORE = ['./', './index.html', './admin.html', './data.json', './logo.png', './icon-192.png', './icon-512.png',
  './manifest.webmanifest', './admin.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Sahifalar va data.json — avval internetdan (yangi ma’lumot), bo‘lmasa keshdan
  if (req.mode === 'navigate' || url.pathname.endsWith('/data.json') || url.pathname.endsWith('.webmanifest')) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    return;
  }

  // Qolgan fayllar (JS, CSS, shrift, rasm) — nomida hash bor, keshdan beriladi
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
