// Aplikacija se odpre takoj iz shrambe na napravi, tudi brez interneta. Oznako različice zapiše scripts/stamp.mjs: ko se spremeni, naprava v ozadju naloži novo.
const CACHE = 'kovanci-63f0d7ea34';
const SHELL = ['/', '/style.css', '/app.js', '/catalog.js', '/match.js', '/enhance.js', '/value.js', '/photo.js', '/viewer.js', '/backup.js', '/font/figtree.woff2', '/font/figtree-ext.woff2', '/manifest.webmanifest', '/icon-192.png'];
// Vse datoteke aplikacije se zamenjajo naenkrat, da se različici nikoli ne pomešata.
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Stare shrambe izbrišemo. Že ogledane slike in opise prenesemo v novo.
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
  const saved = () => caches.match(e.request), load = () => fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  });
  if (SHELL.includes(u.pathname) && !u.search) return e.respondWith(saved().then(r => r || load()));
  // Slike pokažemo takoj iz shrambe in jih osvežimo v ozadju. Besedila najprej z omrežja.
  if (/^\/(official|coins|flags)\//.test(u.pathname)) {
    const fresh = load();
    fresh.catch(() => {});
    return e.respondWith(saved().then(r => r || fresh));
  }
  e.respondWith(load().catch(async () => (await saved()) || Response.error()));
});
