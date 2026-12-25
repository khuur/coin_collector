// Vsa logika strežnika. Ista koda teče na Netlifyju (netlify/functions/api.mjs) in v Dockerju (server.mjs).
import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import catalog from '../public/catalog.js';
import seed from './seed.mjs';

const byId = new Map(catalog.map(c => [c.id, c]));
const YEAR = 365 * 24 * 3600;
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const fail = (status, error) => json({ error }, status);

let cached = {};
const keyFor = pw => (cached.pw === pw ? cached : (cached = { pw, key: scryptSync(pw, 'kovanci-seja-v1', 32) })).key;
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const sign = (pw, exp) => createHmac('sha256', keyFor(pw)).update(String(exp)).digest('base64url');

function loggedIn(req, pw) {
  const token = (req.headers.get('cookie') || '').match(/(?:^|;\s*)seja=(\d+)\.([\w-]+)/);
  return !!token && +token[1] > Date.now() / 1000 && same(token[2], sign(pw, token[1]));
}

const initial = () => ({ items: Object.fromEntries(seed.map(id => [id, { qty: 1, added: '2026-12-25' }])) });

async function change(store, fn) {
  for (let i = 0; i < 5; i++) {
    const { data, etag } = await store.read();
    const next = data || initial();
    fn(next);
    if (await store.write(next, etag)) return next;
  }
  throw new Error('Zbirke ni bilo mogoče shraniti.');
}

export async function handle(req, { store, env }) {
  const pw = env.APP_PASSWORD || '';
  if (pw.length < 12) return fail(500, 'Na strežniku nastavi APP_PASSWORD z vsaj 12 znaki.');
  const url = new URL(req.url), route = `${req.method} ${url.pathname}`;
  // Zahtevek JSON prisili brskalnik v preverjanje izvora, zato ga tuja stran ne more poslati.
  if (req.method === 'POST' && !(req.headers.get('content-type') || '').startsWith('application/json')) return fail(415, 'Pričakovan je JSON.');

  let body = {};
  if (req.method === 'POST') {
    const text = await req.text();
    if (text.length > 100_000) return fail(413, 'Slika je prevelika.');
    try { body = JSON.parse(text) || {}; } catch { return fail(400, 'Neveljaven zahtevek.'); }
  }
  const secure = url.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https' ? '; Secure' : '';
  const cookie = (v, age) => ({ 'set-cookie': `seja=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}` });

  if (route === 'POST /api/login') {
    if (typeof body.password !== 'string' || !same(body.password, pw)) {
      await new Promise(r => setTimeout(r, 1000));
      return fail(401, 'Geslo ni pravilno.');
    }
    const exp = Math.floor(Date.now() / 1000) + YEAR;
    return json({ ok: true }, 200, cookie(`${exp}.${sign(pw, exp)}`, YEAR));
  }
  if (route === 'POST /api/logout') return json({ ok: true }, 200, cookie('', 0));
  if (!loggedIn(req, pw)) return fail(401, 'Prijavi se.');

  if (route === 'GET /api/collection') return json((await store.read()).data || initial());

  if (route === 'POST /api/collection') {
    const { id, delta, photo } = body;
    if (!byId.has(id) || (delta !== 1 && delta !== -1)) return fail(400, 'Neznan kovanec.');
    const okPhoto = typeof photo === 'string' && photo.length < 40_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo);
    return json(await change(store, d => {
      const it = d.items[id] || { qty: 0, added: new Date().toISOString().slice(0, 10) };
      it.qty += delta;
      if (okPhoto && !it.photo) it.photo = photo;
      if (it.qty > 0) d.items[id] = it; else delete d.items[id];
    }));
  }

  return fail(404, 'Ne obstaja.');
}
