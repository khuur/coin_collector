import type { Coin, CountryCode } from '@shared/catalog.ts';
import { compareCountries } from '@/domain/countries.ts';
import { RARITIES, rarityOf, type Rarity } from '@/domain/rarity.ts';
import { coinCells, stackCells, type Cell } from './stacks.ts';

export const SORT_ORDERS = [
  { value: 'year', label: 'Leto' },
  { value: 'country', label: 'Država' },
  { value: 'rarity', label: 'Redkost' },
] as const;
export type SortOrder = (typeof SORT_ORDERS)[number]['value'];
export const isSortOrder = (value: unknown): value is SortOrder =>
  SORT_ORDERS.some((order) => order.value === value);

const RARITY_HEADING: Record<Rarity, string> = {
  'very-rare': 'Zelo redki',
  rare: 'Redki',
  common: 'Pogostejši',
};

export interface MissingSection {
  key: string;
  /** Naslov; pri državi ga sestavi prikaz, ker vsebuje zastavo in napredek. */
  title?: string;
  country?: CountryCode;
  cells: Cell[];
}

interface Options {
  order: SortOrder;
  country: CountryCode | null;
  isFiltered: boolean;
}

const unique = <T>(values: T[]) => [...new Set(values)];

/** Manjkajoči kovanci po izbranem vrstnem redu. Vhod je urejen od najnovejšega. */
export function missingSections(
  coins: Coin[],
  { order, country, isFiltered }: Options,
): MissingSection[] {
  if (order === 'rarity') {
    const rarestFirst = coins.toSorted(
      (a, b) => (a.mintage ?? Infinity) - (b.mintage ?? Infinity) || 0,
    );
    return RARITIES.map((rarity) => ({
      key: rarity,
      title: RARITY_HEADING[rarity],
      cells: coinCells(rarestFirst.filter((coin) => rarityOf(coin) === rarity)),
    })).filter((section) => section.cells.length > 0);
  }
  if (order === 'country' && !country) {
    return unique(coins.map((coin) => coin.country))
      .sort(compareCountries)
      .map((code) => ({
        key: code,
        country: code,
        cells: stackCells(
          coins.filter((coin) => coin.country === code),
          false,
        ),
      }));
  }
  const cells = stackCells(coins, false);
  if (isFiltered) return [{ key: 'all', cells }];
  const yearOf = (cell: Cell) => (cell.type === 'coin' ? cell.coin : cell.coins[0]).year;
  return unique(cells.map(yearOf)).map((year) => ({
    key: String(year),
    title: String(year),
    cells: cells.filter((cell) => yearOf(cell) === year),
  }));
}
