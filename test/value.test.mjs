import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import catalog from '../public/catalog.js';
import { pricePage, range, wanted, worth } from '../public/value.js';

const info = new Map([...new Set(catalog.map(c => c.y))].map(y => [y, JSON.parse(readFileSync(new URL(`../public/info/${y}.json`, import.meta.url), 'utf8'))]));

test('vsak kovanec ima oceno ali jasno sporočilo', () => {
  for (const c of catalog) {
    const r = range(c);
    assert.equal(r === null, c.m == null, c.id);
    if (r) assert.ok(r[0] >= 2 && (r[1] === null || r[1] > r[0]), c.id);
    assert.doesNotMatch(worth(c), /undefined|NaN|null/, c.id);
  }
  assert.equal(worth({ c: 'MC', y: 2007, m: 20001 }), 'več kot 250 €');
  assert.equal(worth({ c: 'SI', y: 2022, m: 1e6 }), 'približno 3–7 €');
  assert.equal(catalog.filter(wanted).length, 16); // oznaka brez kovanca bi pomenila tipkarsko napako
});

test('povezava do cene odpre stran prav tega kovanca', () => {
  const seen = new Set();
  for (const c of catalog) {
    const p = info.get(c.y)[c.id].p;
    if (c.c === 'DE') assert.equal(Object.keys(p).join(''), 'ADFGJ', c.id); // vsaka nemška kovnica ima svojo stran
    for (const page of c.c === 'DE' ? Object.values(p) : [p]) {
      const u = pricePage(c, page);
      assert.match(u, /^https:\/\/www\.euro-coins\.tv\/[\w./%-]+$/, c.id); assert.ok(!seen.has(u), u); seen.add(u);
    }
    assert.ok(!seen.has(pricePage(c)), c.id); // brez strani kovanca odpremo seznam države
  }
});

test('vsak kovanec ima zgodbo, zanimivosti, datum in vire', () => {
  const month = '(januarja|februarja|marca|aprila|maja|junija|julija|avgusta|septembra|oktobra|novembra|decembra) 20\\d\\d', issued = new RegExp(`^(uradno )?((\\d{1,2}\\. )?${month}|v zadnjem četrtletju 20\\d\\d)(, v prodaji od ${month})?$`);
  for (const [y, { '*': all, ...own }] of info) {
    assert.deepEqual(Object.keys(own).sort(), catalog.filter(c => c.y === y).map(c => c.id).sort());
    for (const [id, x] of Object.entries(own)) {
      const i = x.j ? { ...all, ...x, z: [...x.z || [], ...all.z] } : x;
      assert.ok(i.s.length && i.z.length && i.v.length, id);
      assert.ok(i.d || y === 2026, id); // zadnjih ECB še ni opisala
      assert.match(i.t, issued, id);
      for (const t of [...i.s, ...i.z, ...i.n || [], i.d || '', i.a || '', i.k || '']) {
        assert.equal(t.split('»').length, t.split('«').length, `${id}: ${t}`);
        assert.doesNotMatch(t, /[<>]|undefined| {2}|^\s|\s$/, id);
      }
      for (const [name, url] of i.v) { assert.ok(name, id); assert.match(url, /^https:\/\/[^\s"<>]+$/, id); }
    }
  }
});

test('vsaka uradna slika je samo pri enem kovancu', () => { // ECB za neobjavljene kovance uporablja isto začasno sliko
  const seen = new Map();
  for (const { id, o } of catalog) {
    if (!o) continue;
    const h = createHash('sha256').update(readFileSync(new URL(`../public/official/big/${id}.webp`, import.meta.url))).digest('hex');
    assert.equal(seen.get(h), undefined, id); seen.set(h, id);
  }
});
