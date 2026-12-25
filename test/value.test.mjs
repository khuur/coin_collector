import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import catalog from '../public/catalog.js';
import { pricePage, range, worth } from '../public/value.js';

test('vsak kovanec ima oceno ali jasno sporočilo in povezavo do cene', () => {
  for (const c of catalog) {
    const r = range(c);
    assert.equal(r === null, c.m == null, c.id);
    if (r) assert.ok(r[0] >= 2 && (r[1] === null || r[1] > r[0]), c.id);
    assert.doesNotMatch(worth(c) + pricePage(c), /undefined|NaN|null/, c.id);
  }
  assert.equal(worth({ c: 'MC', y: 2007, m: 20001 }), 'več kot 250 €');
  assert.equal(worth({ c: 'SI', y: 2022, m: 1e6 }), 'približno 3–7 €');
});

test('opisi se ujemajo s katalogom', () => {
  const missing = [];
  for (const y of new Set(catalog.map(c => c.y))) {
    const f = new URL(`../public/info/${y}.json`, import.meta.url), info = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
    const ids = catalog.filter(c => c.y === y).map(c => c.id);
    for (const [id, i] of Object.entries(info)) { assert.ok(ids.includes(id), id); assert.ok(i.d.length > 80 && i.t && !/Opis:|Motiv:|<|undefined/.test(i.d + i.t), id); }
    missing.push(...ids.filter(id => !info[id]));
  }
  assert.ok(missing.every(id => id.includes('-2026-')), missing.join());
});

test('vsaka uradna slika je samo pri enem kovancu', () => { // ECB za neobjavljene kovance uporablja isto začasno sliko
  const seen = new Map();
  for (const { id, o } of catalog) {
    if (!o) continue;
    const h = createHash('sha256').update(readFileSync(new URL(`../public/official/big/${id}.webp`, import.meta.url))).digest('hex');
    assert.equal(seen.get(h), undefined, id); seen.set(h, id);
  }
});
