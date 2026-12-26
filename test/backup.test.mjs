import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import catalog, { groups } from '../public/catalog.js';
import { fromCsv, readBackup, toCsv, unzip, zip } from '../public/backup.js';

const bytes = s => new TextEncoder().encode(s), known = new Set(catalog.map(c => c.id));
const file = (data, name) => Object.assign(new Blob([data]), { name });

test('ZIP: kar zapišemo, tudi preberemo', async () => {
  const files = [{ name: 'zbirka.csv', data: bytes('čšž') }, { name: 'slike/SI-2025-1.jpg', data: Uint8Array.from({ length: 70_000 }, (_, i) => i * 7) }, { name: 'prazna', data: new Uint8Array() }];
  assert.deepEqual((await unzip(zip(files))).map(f => [f.name, [...f.data]]), files.map(f => [f.name, [...f.data]]));
  await assert.rejects(unzip(new Blob(['PK to ni zip, je pa dovolj dolgo besedilo'])), /ni mogoče prebrati/);
});
test('ZIP: prebere tudi stisnjene datoteke', async () => {
  const text = 'oznaka;kosov\r\nSI-2025-1;2\r\n'.repeat(3), raw = deflateRawSync(text);
  const b = new Uint8Array(await zip([{ name: 'a.csv', data: new Uint8Array(raw) }]).arrayBuffer()), v = new DataView(b.buffer);
  v.setUint16(30 + 5 + raw.length + 10, 8, true); // način stiskanja v osrednjem kazalu
  assert.equal(new TextDecoder().decode((await unzip(new Blob([b])))[0].data), text);
});
test('tabela: krog, posebni znaki in Excelov zapis', () => {
  const t = toCsv([['SI-2025-1', 2, '2026-12-25', 'Slovenija', 2025, 'a;b "c"\nd', 'da'], ['IT-2006-1', 1, '2026-12-26', 'Italija', 2006, 'x', '']]);
  assert.deepEqual([...fromCsv(t)], [['SI-2025-1', { qty: 2, added: '2026-12-25' }], ['IT-2006-1', { qty: 1, added: '2026-12-26' }]]);
  assert.deepEqual([...fromCsv('Oznaka,Kosov,Dodano\nsi-2025-1,3,5. 1. 2026\nIT-2006-1,0,\nDE-2006-1,,')], [['SI-2025-1', { qty: 3, added: '2026-01-05' }], ['DE-2006-1', { qty: 1, added: '' }]]);
  assert.throws(() => fromCsv('ime;leto\na;1'), /oznaka/);
});
test('uvoz: ZIP ali posamezne datoteke, uradnih slik ne vzame za svoje', async () => {
  const csv = toCsv([['SI-2025-1', 1, '', '', '', '', ''], ['XX-2025-1', 1, '', '', '', '', '']]), jpg = bytes('slika');
  const all = [{ name: 'kopija/zbirka.csv', data: bytes(csv) }, { name: 'kopija/slike/SI-2025-1.jpg', data: jpg }, { name: 'uradne/SI-2025-1-uradna.webp', data: jpg }, { name: '__MACOSX/slike/IT-2006-1.jpg', data: jpg }];
  for (const files of [[zip(all)], [file(csv, 'zbirka.csv'), file(jpg, 'SI-2025-1.jpg'), file(jpg, 'SI-2025-1-uradna.webp')]]) {
    const r = await readBackup(files, known);
    assert.deepEqual([[...r.rows.keys()], [...r.photos.keys()], r.unknown], [['SI-2025-1'], ['SI-2025-1'], 1]);
  }
});
test('podskupine: isti motiv je v različnih državah, serija v eni državi', () => {
  const by = new Map(catalog.map(c => [c.id, c])), seen = new Set();
  for (const [k, g] of Object.entries(groups)) {
    const l = g.ids.map(id => by.get(id));
    assert.ok(l.length > 1 && l.every(Boolean), k);
    assert.equal(new Set(l.map(c => c.c)).size, g.same ? l.length : 1, k);
    for (const id of g.ids) { assert.ok(!seen.has(id), id); seen.add(id); }
  }
  assert.equal(groups.erasmus.ids.length, 19);
  for (const c of catalog) if (/skupna/.test(c.t)) assert.ok(seen.has(c.id), c.id);
});
