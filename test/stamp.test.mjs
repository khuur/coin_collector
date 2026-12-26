import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import catalog from '../public/catalog.js';
import { stamped } from '../scripts/stamp.mjs';

const path = p => new URL('../public/' + p, import.meta.url);
test('oznaka različice ustreza datotekam (sicer zaženi npm run catalog)', () => assert.equal(readFileSync(path('sw.js'), 'utf8'), stamped()));
test('vsak modul aplikacije je na voljo tudi brez interneta', () => {
  const sw = readFileSync(path('sw.js'), 'utf8');
  for (const f of ['app.js', 'photo.js', 'viewer.js', 'backup.js']) for (const [, m] of readFileSync(path(f), 'utf8').matchAll(/from '\.(\/[\w-]+\.js)'/g)) assert.ok(sw.includes(`'${m}'`), m);
});
test('vsaka država ima zastavo', () => { for (const c of new Set(catalog.map(c => c.c))) assert.ok(existsSync(path(`flags/${c}.svg`)), c); });
test('strežnik pozna vrsto vsake datoteke', async () => {
  const server = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  for (const e of new Set(readdirSync(path(''), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => extname(f.name)))) assert.ok(server.includes(`'${e}':`), e);
});
