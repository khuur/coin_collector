import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/api.mjs';

const mem = () => {
  const all = {};
  const open = n => ({
    read: async () => ({ data: all[n] ? structuredClone(all[n].d) : null, etag: all[n]?.v }),
    write: async (d, e) => e === all[n]?.v ? (all[n] = { d: structuredClone(d), v: (e || 0) + 1 }, true) : false,
  });
  return { all, open };
};
const photoOf = (s, key, id) => handle(new Request('https://k.test/api/photo?id=' + id, { headers: { authorization: 'Bearer ' + encodeURIComponent(key) } }), s);
const call = (s, key, body) => handle(new Request('https://k.test/api/collection', {
  method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + encodeURIComponent(key) }, body: body && JSON.stringify(body),
}), s);
const get = async (s, key) => (await call(s, key)).json();
const add = { id: 'SI-2025-1', delta: 1 };

test('brez ključa ali s prekratkim ni dostopa', async () => {
  const s = mem();
  for (const k of ['', 'kljuc', '     a     ']) for (const b of [undefined, add]) assert.equal((await call(s, k, b)).status, 401);
  assert.deepEqual(s.all, {});
});
test('vsak ključ odpre svojo zbirko', async () => {
  const s = mem();
  assert.deepEqual(await get(s, 'ključ-ena'), { items: {}, isNew: true });
  await call(s, 'ključ-ena', add);
  const a = await get(s, 'ključ-ena');
  assert.equal(a.isNew, false); assert.equal(a.items['SI-2025-1'].qty, 1);
  assert.deepEqual(await get(s, 'ključ-dva'), { items: {}, isNew: true });
  assert.ok(!JSON.stringify(s.all).includes('ključ-ena'));
});
test('dodajanje, odvzem, slika; začetnega polnjenja ni več', async () => {
  const s = mem(), k = 'moj-ključ';
  assert.equal((await call(s, k, { seed: true })).status, 400);
  assert.deepEqual((await get(s, k)).items, {});
  for (const id of ['SI-2025-1', 'BE-2012-1', 'SI-2026-1']) await call(s, k, { id, delta: 1 });
  assert.equal((await (await call(s, k, add)).json()).items['SI-2025-1'].qty, 2);
  assert.equal((await (await call(s, k, { id: 'BE-2012-1', delta: -1 })).json()).items['BE-2012-1'], undefined);
  assert.equal((await call(s, k, { id: '__proto__', delta: 1 })).status, 400);
  const photo = 'data:image/jpeg;base64,AAAA';
  const p = (await (await call(s, k, { id: 'SI-2026-1', delta: 0, photo })).json()).items;
  assert.equal(p['SI-2026-1'].photo, photo); assert.equal(p['SI-2026-1'].qty, 1);
  assert.equal((await call(s, k, { id: 'BE-2012-1', delta: 0, photo })).status, 400);
  assert.equal((await call(s, k, { id: 'SI-2026-1', delta: 0, photo: 'javascript:1' })).status, 400);
  await Promise.all([1, 2, 3].map(() => call(s, k, { id: 'MC-2007-1', delta: 1 })));
  assert.equal((await get(s, k)).items['MC-2007-1'].qty, 3);
});
test('velika slika je v ločenem zapisu in samo pod svojim ključem', async () => {
  const s = mem(), k = 'moj-ključ', photo = 'data:image/jpeg;base64,AAAA', large = 'data:image/jpeg;base64,' + 'B'.repeat(4_400_000);
  const a = (await (await call(s, k, { ...add, photo, large })).json()).items['SI-2025-1'];
  assert.equal(a.photo, photo); assert.ok(a.large > 0);
  assert.ok(JSON.stringify(await get(s, k)).length < 1000);
  assert.equal((await (await photoOf(s, k, 'SI-2025-1')).json()).photo, large);
  assert.equal((await photoOf(s, 'drug-ključ', 'SI-2025-1')).status, 404);
  assert.equal((await photoOf(s, '', 'SI-2025-1')).status, 401);
  assert.equal((await photoOf(s, k, '../x')).status, 404);
  await call(s, k, add); // brez slike: obstoječa ostane
  assert.equal((await get(s, k)).items['SI-2025-1'].large, a.large);
  await call(s, k, { id: 'SI-2025-1', delta: 0, photo, large: large + 'C' });
  assert.ok((await (await photoOf(s, k, 'SI-2025-1')).json()).photo.endsWith('C'));
});
test('uvoz nastavi kose in ohrani vse drugo', async () => {
  const s = mem(), k = 'moj-ključ', photo = 'data:image/jpeg;base64,AAAA';
  await call(s, k, { ...add, photo }); await call(s, k, { id: 'BE-2012-1', delta: 1 });
  const before = (await get(s, k)).items;
  const list = [{ id: 'SI-2025-1', qty: 3, added: '2020-01-01' }, { id: 'IT-2006-1', qty: 2, added: '2025-05-06' }, { id: 'DE-2006-1', qty: 1, added: 'včeraj' }];
  const { items } = await (await call(s, k, { items: list })).json();
  assert.deepEqual(items['SI-2025-1'], { ...before['SI-2025-1'], qty: 3 });
  assert.deepEqual(items['BE-2012-1'], before['BE-2012-1']);
  assert.deepEqual(items['IT-2006-1'], { qty: 2, added: '2025-05-06', imported: 1 });
  assert.match(items['DE-2006-1'].added, /^20\d\d-/);
  for (const bad of [[], {}, 'x', [{ id: 'x', qty: 1 }], [{ id: 'SI-2025-1', qty: 0 }], [{ id: 'SI-2025-1', qty: 1.5 }], [null], [...list, { id: '__proto__', qty: 1 }]]) assert.equal((await call(s, k, { items: bad })).status, 400);
  assert.deepEqual((await get(s, k)).items, items);
});
