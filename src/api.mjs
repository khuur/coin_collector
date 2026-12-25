// Vsa logika strežnika. Ista koda teče na Netlifyju (netlify/functions/api.mjs) in v Dockerju (server.mjs).
import { createHash } from 'node:crypto';
import catalog from '../public/catalog.js';
import seed from './seed.mjs';

export const MIN_KEY = 6;
const ids = new Set(catalog.map(c => c.id));
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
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

// open(ime) vrne shrambo { read, write } za eno zbirko.
export async function handle(req, { open }) {
  if (new URL(req.url).pathname !== '/api/collection' || !['GET', 'POST'].includes(req.method)) return fail(404, 'Ne obstaja.');
  const key = readKey(req);
  if (key.length < MIN_KEY) return fail(401, `Ključ naj ima vsaj ${MIN_KEY} znakov.`);
  const store = open(nameFor(key));

  if (req.method === 'GET') {
    const { data } = await store.read();
    return json({ items: data?.items || {}, isNew: !data });
  }

  const text = await req.text();
  if (text.length > 100_000) return fail(413, 'Slika je prevelika.');
  let body;
  try { body = JSON.parse(text) || {}; } catch { return fail(400, 'Neveljaven zahtevek.'); }

  // Začetni kovanci: samo v prazno zbirko.
  if (body.seed === true) return json(await change(store, d => {
    if (!Object.keys(d.items).length) for (const id of seed) d.items[id] = { qty: 1, added: today() };
  }));

  const { id, delta, photo } = body;
  if (!ids.has(id) || ![1, 0, -1].includes(delta)) return fail(400, 'Neznan kovanec.');
  const okPhoto = typeof photo === 'string' && photo.length < 40_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo);
  // delta 0: samo nova slika kovanca, ki je že v zbirki
  if (delta === 0 && !okPhoto) return fail(400, 'Slike ni mogoče shraniti.');
  return json(await change(store, d => {
    if (delta === 0) { if (d.items[id]) d.items[id].photo = photo; return; }
    const it = d.items[id] || { qty: 0, added: today() };
    it.qty += delta;
    if (okPhoto && !it.photo) it.photo = photo;
    if (it.qty > 0) d.items[id] = it; else delete d.items[id];
  }));
}
