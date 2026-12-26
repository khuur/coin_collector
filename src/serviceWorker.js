// Aplikacija se odpre takoj iz shrambe na napravi, tudi brez interneta.
// Različico in seznam datotek ob gradnji vpiše vite/serviceWorker.ts.
const CACHE = 'kovanci-' + '__VERSION__';
const SHELL = ['__SHELL__'];
const PICTURES = /^\/(official|coins)\//;
const KEPT = /^\/(official|coins|info)\//; // že ogledane slike in opise prenesemo v novo različico

// Vse datoteke aplikacije se zamenjajo naenkrat, da se različici nikoli ne pomešata.
async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function activate() {
  const current = await caches.open(CACHE);
  const names = await caches.keys();
  for (const name of names.filter((n) => n !== CACHE).reverse()) {
    const old = await caches.open(name);
    for (const request of await old.keys()) {
      if (KEPT.test(new URL(request.url).pathname) && !(await current.match(request))) {
        await current.put(request, await old.match(request));
      }
    }
    await caches.delete(name);
  }
  await self.clients.claim();
}

async function fromNetwork(event) {
  const response = await fetch(event.request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
  }
  return response;
}

async function cacheFirst(event, key = event.request) {
  return (await caches.match(key)) ?? fetch(event.request);
}

// Takoj iz shrambe, v ozadju pa osveži.
async function staleWhileRevalidate(event) {
  const fresh = fromNetwork(event);
  fresh.catch(() => {});
  return (await caches.match(event.request)) ?? fresh;
}

async function networkFirst(event) {
  try {
    return await fromNetwork(event);
  } catch {
    return (await caches.match(event.request)) ?? Response.error();
  }
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin || pathname.startsWith('/api/'))
    return;
  if (request.mode === 'navigate') event.respondWith(cacheFirst(event, '/'));
  else if (SHELL.includes(pathname)) event.respondWith(cacheFirst(event));
  else if (PICTURES.test(pathname)) event.respondWith(staleWhileRevalidate(event));
  else event.respondWith(networkFirst(event));
});
