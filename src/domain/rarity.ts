import { coins, type Coin } from '@shared/catalog.ts';

export const RARITIES = ['very-rare', 'rare', 'common'] as const;
export type Rarity = (typeof RARITIES)[number];

const VERY_RARE_UP_TO = 150_000;
const RARE_BELOW = 900_000;

export function rarityOf({ mintage }: Coin): Rarity {
  if (mintage === null || mintage >= RARE_BELOW) return 'common';
  return mintage <= VERY_RARE_UP_TO ? 'very-rare' : 'rare';
}

/** Oznaka enega kovanca; pogostejši je nima. */
export const RARITY_LABEL: Record<Rarity, string | null> = {
  'very-rare': 'Zelo redek',
  rare: 'Redek',
  common: null,
};

/** Koliko odstotkov kovancev v katalogu je izdanih v večji nakladi. */
export function rarerThanPercent({ mintage }: Coin): number {
  if (mintage === null) return 0;
  const larger = coins.filter((other) => (other.mintage ?? 0) > mintage).length;
  return Math.floor((larger / coins.length) * 100);
}
