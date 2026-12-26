import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { coins, coinsOf, findCoin, groupOf, groups } from './catalog.ts';

test('oznake so enolične in skladne z državo in letom', () => {
  expect(new Set(coins.map((coin) => coin.id)).size).toBe(coins.length);
  for (const { id, country, year } of coins) expect(id).toMatch(new RegExp(`^${country}-${year}-`));
});

test('isti motiv je v različnih državah, serija v eni državi', () => {
  const seen = new Set<string>();
  for (const group of groups) {
    const members = coinsOf(group);
    expect(members.length, group.id).toBe(group.coinIds.length);
    expect(members.length, group.id).toBeGreaterThan(1);
    const countries = new Set(members.map((coin) => coin.country)).size;
    expect(countries, group.id).toBe(group.sameDesign ? members.length : 1);
    for (const { id } of members) {
      expect(seen.has(id), id).toBe(false);
      seen.add(id);
    }
  }
  expect(groups.find((group) => group.id === 'erasmus')?.coinIds).toHaveLength(19);
});

test('skupne izdaje so v podskupinah', () => {
  const joint = coins.filter((coin) => coin.keywords?.includes('skupna'));
  expect(joint.length).toBeGreaterThan(50);
  for (const coin of joint) expect(groupOf(coin), coin.id).toBeDefined();
  expect(findCoin('XX-2000-1')).toBeUndefined();
});

// ECB za neobjavljene kovance uporablja isto začasno sliko.
test('vsaka uradna slika je samo pri enem kovancu', () => {
  const owners = new Map<string, string>();
  for (const { id, hasImage } of coins) {
    if (!hasImage) continue;
    const file = readFileSync(`public/official/big/${id}.webp`);
    const hash = createHash('sha256').update(file).digest('hex');
    expect(owners.get(hash), id).toBeUndefined();
    owners.set(hash, id);
  }
});
