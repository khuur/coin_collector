import { coins, groupOf, type Coin, type CountryCode } from '@shared/catalog.ts';
import { countryName } from './countries.ts';
import { alike, fold } from './text.ts';

interface Entry {
  coin: Coin;
  text: string;
  words: string[];
}

const newestFirst = (a: Coin, b: Coin) => b.year - a.year || a.country.localeCompare(b.country);

const index: Entry[] = coins.toSorted(newestFirst).map((coin) => {
  const { country, year, title, keywords = '' } = coin;
  const text = fold(
    `${countryName(country)} ${year} ${title} ${keywords} ${groupOf(coin)?.title ?? ''}`,
  );
  return { coin, text, words: text.split(/[^\p{L}\d]+/u) };
});

/** Išče po državi, letu, naslovu in drugih imenih, tudi v drugem sklonu. Najnovejši so prvi. */
export function searchCoins(query: string, country: CountryCode | null = null): Coin[] {
  const wanted = fold(query).split(/\s+/).filter(Boolean);
  return index
    .filter(({ coin }) => !country || coin.country === country)
    .filter(({ text, words }) =>
      wanted.every((part) => text.includes(part) || words.some((word) => alike(word, part))),
    )
    .map(({ coin }) => coin);
}
