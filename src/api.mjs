// Vsa logika strežnika. Ista koda teče na Netlifyju (netlify/functions/api.mjs) in v Dockerju (server.mjs).
import { createHash } from 'node:crypto';
import catalog from '../public/catalog.js';

export const MIN_KEY = 6;
const ids = new Set(catalog.map(c => c.id));
const json = (data, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': cache, vary: 'authorization' } });
const fail = (status, error) => json({ error }, status);
const today = () => new Date().toISOString().slice(0, 10);

function readKey(req) {
  try { return decodeURIComponent((req.headers.get('authorization') || '').replace(/^Bearer\s*/, '')).trim(); } catch { return ''; }
}
// Vsak ključ ima svojo zbirko, shranjeno pod zgoščeno vrednostjo. Ključa samega ne shranimo.
const nameFor = key => 'zbirka-' + createHash('sha256').update('kovanci:' + key).digest('hex');

async function change(store, fn) {
  for (let i = 0; i < 5; i++) {
    const { data, etag } = await store.read();
    const next = data || { items: {} };
    fn(next);
    if (await store.write(next, etag)) return next;
  }
  throw new Error('Zbirke ni bilo mogoče shraniti.');
}

const isJpeg = (s, max) => typeof s === 'string' && s.length < max && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);

// open(ime) vrne shrambo { read, write } za eno zbirko.
export async function handle(req, { open }) {
  const url = new URL(req.url), isPhoto = req.method === 'GET' && url.pathname === '/api/photo';
  if (!isPhoto && (url.pathname !== '/api/collection' || !['GET', 'POST'].includes(req.method))) return fail(404, 'Ne obstaja.');
  const key = readKey(req);
  if (key.length < MIN_KEY) return fail(401, `Ključ naj ima vsaj ${MIN_KEY} znakov.`);
  const store = open(nameFor(key));
  // Velika slika ima svoj zapis, da seznam ostane majhen.
  const photoStore = id => open(nameFor(key).replace('zbirka-', 'slika-') + '-' + id);

  if (isPhoto) {
    const id = url.searchParams.get('id'), data = ids.has(id) && (await photoStore(id).read()).data;
    // naslov vsebuje različico (v), zato si sliko lahko zapomni brskalnik
    return data ? json(data, 200, url.searchParams.has('v') ? 'private, max-age=31536000, immutable' : 'no-store') : fail(404, 'Slike ni.');
  }

  if (req.method === 'GET') {
    const { data } = await store.read();
    return json({ items: data?.items || {}, isNew: !data });
  }

  const text = await req.text();
  if (text.length > 5_000_000) return fail(413, 'Slika je prevelika.');
  let body;
  try { body = JSON.parse(text) || {}; } catch { return fail(400, 'Neveljaven zahtevek.'); }

  // Uvoz: nastavi število kosov za več kovancev naenkrat; kovanci, ki jih na seznamu ni, ostanejo. Slike pridejo potem posamič.
  if (body.items) {
    const list = body.items;
    if (!Array.isArray(list) || !list.length || list.length > ids.size || !list.every(x => ids.has(x?.id) && Number.isInteger(x.qty) && x.qty > 0 && x.qty < 1000)) return fail(400, 'Datoteke ni mogoče uvoziti.');
    return json(await change(store, d => {
      for (const { id, qty, added } of list) {
        if (d.items[id]) d.items[id].qty = qty;
        else d.items[id] = { qty, added: /^20\d\d-\d\d-\d\d$/.test(added) ? added : today(), imported: 1 };
      }
    }));
  }

  const { id, delta, photo, large } = body;
  if (!ids.has(id) || ![1, 0, -1].includes(delta)) return fail(400, 'Neznan kovanec.');
  const okPhoto = isJpeg(photo, 40_000), okLarge = okPhoto && isJpeg(large, 4_800_000);
  // delta 0: samo nova slika kovanca, ki je že v zbirki
  if (delta === 0 && !okPhoto) return fail(400, 'Slike ni mogoče shraniti.');
  if (delta === 0 && !(await store.read()).data?.items[id]) return fail(400, 'Kovanca ni v zbirki.');
  if (okLarge) { // najprej velika slika, da zapis v zbirki nikoli ne kaže v prazno
    let done = false;
    for (let i = 0; i < 5 && !done; i++) done = await photoStore(id).write({ photo: large }, (await photoStore(id).read()).etag);
    if (!done) throw new Error('Slike ni bilo mogoče shraniti.');
  }
  // large: različica velike slike, da jo naprave po zamenjavi naložijo znova
  const setPhoto = it => { if (!okPhoto) return; it.photo = photo; if (okLarge) it.large = Date.now(); else delete it.large; };
  return json(await change(store, d => {
    if (delta === 0) { if (d.items[id]) setPhoto(d.items[id]); return; }
    const it = d.items[id] || { qty: 0, added: today() };
    it.qty += delta;
    setPhoto(it);
    if (it.qty > 0) d.items[id] = it; else delete d.items[id];
  }));
}
