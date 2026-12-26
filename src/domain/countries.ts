import { coins, type Coin, type CountryCode } from '@shared/catalog.ts';

const NAMES: Record<CountryCode, string> = {
  AD: 'Andora',
  AT: 'Avstrija',
  BE: 'Belgija',
  CY: 'Ciper',
  DE: 'Nemčija',
  EE: 'Estonija',
  ES: 'Španija',
  FI: 'Finska',
  FR: 'Francija',
  GR: 'Grčija',
  HR: 'Hrvaška',
  IE: 'Irska',
  IT: 'Italija',
  LT: 'Litva',
  LU: 'Luksemburg',
  LV: 'Latvija',
  MC: 'Monako',
  MT: 'Malta',
  NL: 'Nizozemska',
  PT: 'Portugalska',
  SI: 'Slovenija',
  SK: 'Slovaška',
  SM: 'San Marino',
  VA: 'Vatikan',
};

export const countryName = (code: CountryCode) => NAMES[code];
export const compareCountries = (a: CountryCode, b: CountryCode) =>
  NAMES[a].localeCompare(NAMES[b], 'sl');

/** Države, ki imajo kovance v katalogu, po abecedi. */
export const countries = [...new Set(coins.map((coin) => coin.country))].sort(compareCountries);

export const placeOf = (coin: Coin) => `${NAMES[coin.country]}, ${coin.year}`;
export const fullName = (coin: Coin) => `${coin.title}, ${placeOf(coin)}`;
