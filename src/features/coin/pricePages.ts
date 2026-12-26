import type { Coin, CountryCode } from '@shared/catalog.ts';
import type { CoinStory } from './coinStories.ts';

// Cene več trgovcev, posodobljene vsak dan.
const SITE = 'https://www.euro-coins.tv/';
const COUNTRY_PAGE: Record<CountryCode, string> = {
  AD: 'andorra',
  AT: 'austria',
  BE: 'belgium',
  CY: 'cyprus',
  DE: 'germany',
  EE: 'estonia',
  ES: 'spain',
  FI: 'finland',
  FR: 'france',
  GR: 'greece',
  HR: 'croatia',
  IE: 'ireland',
  IT: 'italy',
  LT: 'lithuania',
  LU: 'luxembourg',
  LV: 'latvia',
  MC: 'monaco',
  MT: 'malta',
  NL: 'netherlands',
  PT: 'portugal',
  SI: 'slovenia',
  SK: 'slovakia',
  SM: 'san-marino',
  VA: 'vatican',
};

/** Stran tega kovanca; dokler naslova ne poznamo, seznam države. */
export const pricePageUrl = ({ country }: Pick<Coin, 'country'>, page?: string) =>
  SITE + encodeURI(page ?? `${COUNTRY_PAGE[country]}-2-euro-commemorative-coins.php`);

/** Črke nemških kovnic. */
const GERMAN_MINTS = { A: 'Berlin', D: 'München', F: 'Stuttgart', G: 'Karlsruhe', J: 'Hamburg' };

export interface PriceLink {
  url: string;
  mint?: { letter: string; city: string };
}

/** Vsaka nemška kovnica ima svojo ceno, zato je povezav več. */
export function priceLinksFor(
  coin: Pick<Coin, 'country'>,
  pages: CoinStory['pricePages'],
): PriceLink[] {
  if (coin.country !== 'DE') {
    return [{ url: pricePageUrl(coin, typeof pages === 'string' ? pages : undefined) }];
  }
  return Object.entries(GERMAN_MINTS).map(([letter, city]) => ({
    url: pricePageUrl(coin, typeof pages === 'object' ? pages[letter] : undefined),
    mint: { letter, city },
  }));
}
