import test from 'node:test';
import assert from 'node:assert/strict';
import { findCoin, findTurn, improve } from '../public/enhance.js';

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const scene = (w, h, coin) => Float32Array.from({ length: w * h }, (_, i) => {
  const q = coin && Math.hypot(i % w - coin.x, Math.floor(i / w) - coin.y) / coin.r;
  return (q && q < 1 ? q < .73 ? 150 : 185 : 70) + rnd() * 14;
});
test('najde zunanji rob, ne notranjega obroča', () => {
  for (const c of [{ x: 120, y: 160, r: 100 }, { x: 80, y: 220, r: 55 }, { x: 170, y: 90, r: 45 }]) {
    const f = findCoin(scene(240, 320, c), 240, 320);
    assert.ok(f && Math.hypot(f.x - c.x, f.y - c.y) <= 2 && Math.abs(f.r - c.r) <= 2, JSON.stringify([c, f]));
  }
});
test('prazna podlaga ni kovanec', () => { const f = findCoin(scene(240, 240), 240, 240); assert.ok(!f || f.c < .6, JSON.stringify(f)); });
test('modrikast srebrn obroč postane nevtralen, slika svetlejša', () => {
  const n = 200, d = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) { const g = 60 + (i % 7) * 6 + (Math.hypot(i % n - 100, Math.floor(i / n) - 100) < 73 ? 0 : 15); d.set([g * .8, g, g * 1.25, 255], i * 4); }
  const i = (100 * n + 186) * 4, was = d[i + 2] / d[i];
  improve(d, n);
  assert.ok(was > 1.5 && d[i + 2] / d[i] < 1.2, String(d.slice(i, i + 3))); assert.ok(d[i + 1] > 90);
});
test('zasuk glede na original', () => {
  const n = 160, shapes = [[.3, 10, .16], [.45, 100, .1], [.5, 200, .13], [.25, 250, .08]];
  const pic = (deg, k, base) => Float32Array.from({ length: n * n }, (_, i) => {
    const x = i % n - n / 2, y = Math.floor(i / n) - n / 2;
    const hit = shapes.some(([q, a, r]) => { const w = (a + deg) * Math.PI / 180; return Math.hypot(x - Math.cos(w) * q * n * .8, y - Math.sin(w) * q * n * .8) < r * n * .8; });
    return base + (hit ? 70 : 0) * k + rnd() * 6;
  });
  for (const deg of [0, 37, 180, 291]) {
    const f = findTurn(pic(deg, .6, 40), pic(0, 1, 120), n), off = Math.abs(((f.turns[0] + deg + 540) % 360) - 180);
    assert.ok(f.sure && off <= 2, `${deg}: ${JSON.stringify(f)}`);
  }
});
