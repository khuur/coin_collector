// Stran in katalog delujeta tudi brez interneta. Najprej omrežje, če ga ni, shranjena kopija.
const CACHE = 'kovanci-20';
const SHELL = ['/', '/style.css', '/app.js', '/catalog.js', '/match.js', '/enhance.js', '/value.js', '/photo.js', '/backup.js', '/font/figtree.woff2', '/font/figtree-ext.woff2', '/manifest.webmanifest', '/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
// Stare shrambe izbrišemo, sicer bi brez interneta odprli najstarejšo različico. Že ogledane slike in opise prenesemo v novo.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const now = await caches.open(CACHE);
  for (const name of (await caches.keys()).filter(k => k !== CACHE).reverse()) {
    const old = await caches.open(name);
    for (const r of await old.keys()) if (!await now.match(r)) await now.put(r, await old.match(r));
    await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
