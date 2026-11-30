// TerenRad – rad bez interneta: aplikacija i potrebne biblioteke spremaju se na uređaj
const CACHE = 'terenrad-v1';
const PRECACHE = [
  './',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-storage-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com\/ajax\/libs|cdn\.jsdelivr\.net\/npm)\//;
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // stranica aplikacije: prvo internet (uvijek najnovija verzija), bez interneta spremljena kopija
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith((async () => {
      try {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
        const r = await fetch(req, { signal: ctrl.signal, cache: 'no-store' }); clearTimeout(t);
        if (r && r.ok) { const c = await caches.open(CACHE); c.put('./', r.clone()); }
        return r;
      } catch (x) {
        const c = await caches.open(CACHE);
        return (await c.match('./')) || (await c.match(req, { ignoreSearch: true })) || new Response('<h2 style="font-family:sans-serif">Bez interneta – aplikacija još nije spremljena na ovaj uređaj. Otvori je jednom s internetom.</h2>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  // biblioteke s CDN-a: spremljena kopija, inače internet (i spremi)
  if (CDN.test(req.url)) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r;
    }));
  }
});
