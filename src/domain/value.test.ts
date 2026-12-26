import { coins, type Coin } from '@shared/catalog.ts';
import { describeTotal, describeValue, isSoughtAfter, valueRange } from './value.ts';

const coin = (country: Coin['country'], year: number, mintage: number | null) => ({
  id: 'preizkus',
  country,
  year,
  mintage,
});

test('vsak kovanec ima oceno ali jasno sporočilo', () => {
  for (const item of coins) {
    const range = valueRange(item);
    expect(range === null, item.id).toBe(item.mintage === null);
    if (range) {
      expect(range[0], item.id).toBeGreaterThanOrEqual(2);
      expect(range[1] ?? Infinity, item.id).toBeGreaterThan(range[0]);
    }
    expect(describeValue(item), item.id).toMatch(/^(vsaj 2|več kot \d+|[\d,]+–\d+) €$/);
  }
});

test('zapis vrednosti', () => {
  expect(describeValue(coin('MC', 2007, 20_001))).toBe('več kot 250 €');
  expect(describeValue(coin('SI', 2022, 1_000_000))).toBe('3–7 €');
  expect(describeValue(coin('SI', 2026, null))).toBe('vsaj 2 €');
});

test('vrednost zbirke', () => {
  const common = { coin: coin('SI', 2022, 1_000_000), quantity: 2 };
  expect(describeTotal([common])).toBe('4–14 €');
  const grace = { coin: coin('MC', 2007, 20_001), quantity: 1 };
  expect(describeTotal([common, grace])).toBe('6–264 € in več');
});

// Oznaka brez kovanca bi pomenila tipkarsko napako.
test('vsi iskani kovanci so v katalogu', () => {
  expect(coins.filter(isSoughtAfter)).toHaveLength(16);
});
