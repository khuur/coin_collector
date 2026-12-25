import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/api.mjs';

const env = { APP_PASSWORD: 'dovolj-dolgo-geslo' };
const mem = () => { let d = null, v = 0; return { read: async () => ({ data: d && structuredClone(d), etag: v }), write: async (n, e) => e === v ? (d = structuredClone(n), v++, true) : false }; };
const call = (store, path, body, cookie, e = env) => handle(new Request('https://k.test/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json', cookie: cookie || '' }, body: JSON.stringify(body) } : { headers: { cookie: cookie || '' } }), { store, env: e });
const login = async s => (await call(s, 'login', { password: env.APP_PASSWORD })).headers.get('set-cookie').split(';')[0];

test('brez prijave ni dostopa', async () => {
  const s = mem();
  for (const [p, b] of [['collection'], ['collection', { id: 'SI-2025-1', delta: 1 }]]) assert.equal((await call(s, p, b)).status, 401);
  assert.equal((await call(s, 'login', { password: 'napačno' })).status, 401);
  assert.equal((await call(s, 'collection', null, 'seja=99999999999.ponarejeno')).status, 401);
  assert.equal((await call(s, 'collection', null, '', { APP_PASSWORD: 'kratko' })).status, 500);
});
test('zbirka: začetnih 17, dodajanje, odvzem', async () => {
  const s = mem(), c = await login(s);
  assert.equal(Object.keys((await (await call(s, 'collection', null, c)).json()).items).length, 17);
  assert.equal((await (await call(s, 'collection', { id: 'SI-2025-1', delta: 1 }, c)).json()).items['SI-2025-1'].qty, 2);
  const d = await (await call(s, 'collection', { id: 'BE-2012-1', delta: -1 }, c)).json();
  assert.equal(d.items['BE-2012-1'], undefined);
  assert.equal((await call(s, 'collection', { id: '__proto__', delta: 1 }, c)).status, 400);
  await Promise.all([1, 2, 3].map(() => call(s, 'collection', { id: 'MC-2007-1', delta: 1 }, c)));
  assert.equal((await (await call(s, 'collection', null, c)).json()).items['MC-2007-1'].qty, 3);
});
