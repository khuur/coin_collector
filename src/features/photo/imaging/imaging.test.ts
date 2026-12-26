import { findCoin } from './findCoin.ts';
import { findTurn } from './findTurn.ts';
import { improve } from './improve.ts';

let seed = 7;
const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pixels = (width: number, height: number, valueAt: (x: number, y: number) => number) =>
  Float32Array.from({ length: width * height }, (_, i) =>
    valueAt(i % width, Math.floor(i / width)),
  );

describe('iskanje kovanca', () => {
  const photo = (width: number, height: number, coin?: { x: number; y: number; r: number }) =>
    pixels(width, height, (x, y) => {
      const distance = coin ? Math.hypot(x - coin.x, y - coin.y) / coin.r : Infinity;
      const brightness = distance < 0.73 ? 150 : distance < 1 ? 185 : 70;
      return brightness + noise() * 14;
    });

  test.each([
    { x: 120, y: 160, r: 100 },
    { x: 80, y: 220, r: 55 },
    { x: 170, y: 90, r: 45 },
  ])('najde zunanji rob, ne notranjega obroča: %o', (coin) => {
    const found = findCoin(photo(240, 320, coin), 240, 320);
    if (!found) throw new Error('Kovanca ni našel.');
    expect(Math.hypot(found.x - coin.x, found.y - coin.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(found.r - coin.r)).toBeLessThanOrEqual(2);
  });

  test('prazna podlaga ni kovanec', () => {
    expect(findCoin(photo(240, 240), 240, 240)?.coverage ?? 0).toBeLessThan(0.6);
  });
});

test('modrikast srebrn obroč postane nevtralen, slika svetlejša', () => {
  const size = 200;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const isRing = Math.hypot((i % size) - 100, Math.floor(i / size) - 100) >= 73;
    const gray = 60 + (i % 7) * 6 + (isRing ? 15 : 0);
    data.set([gray * 0.8, gray, gray * 1.25, 255], i * 4);
  }
  const ring = (100 * size + 186) * 4;
  expect(data[ring + 2] / data[ring]).toBeGreaterThan(1.5);
  improve(data, size);
  expect(data[ring + 2] / data[ring]).toBeLessThan(1.2);
  expect(data[ring + 1]).toBeGreaterThan(90);
});

describe('zasuk glede na uradno sliko', () => {
  const SIZE = 160;
  // Kvadranti z različnimi krogi: razdalja od središča, kot in polmer.
  const spots = [
    [0.3, 10, 0.16],
    [0.45, 100, 0.1],
    [0.5, 200, 0.13],
    [0.25, 250, 0.08],
  ];
  const picture = (degrees: number, contrast: number, base: number) =>
    pixels(SIZE, SIZE, (x, y) => {
      const hit = spots.some(([distance, angle, radius]) => {
        const direction = ((angle + degrees) * Math.PI) / 180;
        const dx = x - SIZE / 2 - Math.cos(direction) * distance * SIZE * 0.8;
        const dy = y - SIZE / 2 - Math.sin(direction) * distance * SIZE * 0.8;
        return Math.hypot(dx, dy) < radius * SIZE * 0.8;
      });
      return base + (hit ? 70 * contrast : 0) + noise() * 6;
    });

  test.each([0, 37, 180, 291])('%i°', (degrees) => {
    const { turns, sure } = findTurn(picture(degrees, 0.6, 40), picture(0, 1, 120), SIZE);
    const error = Math.abs(((turns[0] + degrees + 540) % 360) - 180);
    expect(sure).toBe(true);
    expect(error).toBeLessThanOrEqual(2);
  });
});
