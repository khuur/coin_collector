import type { Coin, CountryCode } from '@shared/catalog.ts';

// Okvirna vrednost nerabljenega kovanca glede na naklado, državo in starost. To je naša ocena, ne cenik:
// trg določajo tudi motiv, ohranjenost in povpraševanje.

/** Od–do v evrih; zgornje meje pri najredkejših ni. */
export type ValueRange = readonly [from: number, to: number | null];
type Valued = Pick<Coin, 'id' | 'country' | 'year' | 'mintage'>;

const FACE_VALUE = 2;
// Izdaje malih držav gredo skoraj vse zbirateljem.
const MICROSTATES = new Set<CountryCode>(['AD', 'MC', 'SM', 'VA']);
// Kovanci, ki jih zbiralci iščejo precej bolj, kot bi sklepali po nakladi.
const SOUGHT_AFTER = new Map<string, ValueRange>([
  ...pricedAt([60, 200], 'AD-2019-2 MT-2021-2'),
  ...pricedAt([15, 60], 'FI-2004-1 SI-2007-1 ES-2018-2 FI-2019-1 FR-2019-2 NL-2022-1'),
  ...pricedAt(
    [8, 20],
    'BE-2005-1 BE-2006-1 FI-2008-1 FI-2009-1 NL-2011-1 BE-2014-1 FR-2021-1 FR-2026-2',
  ),
]);

function pricedAt(range: ValueRange, ids: string): [string, ValueRange][] {
  return ids.split(' ').map((id) => [id, range]);
}

export const isSoughtAfter = ({ id }: Pick<Coin, 'id'>) => SOUGHT_AFTER.has(id);

/** Brez znane naklade ocene ni. */
export function valueRange({ id, country, year, mintage }: Valued): ValueRange | null {
  if (mintage === null) return null;
  const known = SOUGHT_AFTER.get(id);
  if (known) return known;
  if (mintage <= 25_000) return [250, null];
  if (mintage <= 150_000) {
    if (MICROSTATES.has(country)) return year <= 2007 ? [50, 230] : [20, 110];
    return country === 'MT' ? [12, 70] : [8, 40];
  }
  if (mintage <= 250_000) return [8, 20];
  if (country === 'BE' && year >= 2015) return [7, 18]; // večinoma le v karticah
  if (mintage <= 550_000) return [4, 12];
  if (mintage <= 5_000_000) return year <= 2012 ? [3.5, 9] : [3, 7];
  return year <= 2007 ? [3.5, 8] : [2.5, 6];
}

const euros = (amount: number) => amount.toLocaleString('sl', { maximumFractionDigits: 1 });

export function describeValue(coin: Valued): string {
  const range = valueRange(coin);
  if (!range) return `vsaj ${FACE_VALUE} €`;
  const [from, to] = range;
  return to === null ? `več kot ${euros(from)} €` : `${euros(from)}–${euros(to)} €`;
}

/** Vrednost zbirke: od nominalne do ocene za nerabljene kovance. */
export function describeTotal(owned: { coin: Valued; quantity: number }[]): string {
  let low = 0;
  let high = 0;
  let openEnded = false;
  for (const { coin, quantity } of owned) {
    const [from, to] = valueRange(coin) ?? [FACE_VALUE, FACE_VALUE];
    low += FACE_VALUE * quantity;
    high += (to ?? from) * quantity;
    openEnded ||= to === null;
  }
  const range = `${low.toLocaleString('sl')}–${Math.round(high).toLocaleString('sl')} €`;
  return openEnded ? `${range} in več` : range;
}
