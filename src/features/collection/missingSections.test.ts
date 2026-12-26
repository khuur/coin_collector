import { coins, findCoin, groupOf } from '@shared/catalog.ts';
import { searchCoins } from '@/domain/search.ts';
import { missingSections, SORT_ORDERS, type SortOrder } from './missingSections.ts';
import { coinIdsIn, stackCells } from './stacks.ts';

const newestFirst = searchCoins('');
const all = { country: null, isFiltered: false };
const titlesBy = (order: SortOrder) =>
  missingSections(newestFirst, { ...all, order }).map((section) => section.title);

test.each(SORT_ORDERS)('$label: vsak kovanec je na seznamu natanko enkrat', ({ value }) => {
  const sections = missingSections(newestFirst, { ...all, order: value });
  const ids = sections.flatMap((section) => coinIdsIn(section.cells));
  expect(ids.toSorted()).toEqual(coins.map((coin) => coin.id).toSorted());
});

test('po letih: najnovejše leto je prvo', () => {
  const years = titlesBy('year').map(Number);
  expect(years).toEqual(years.toSorted((a, b) => b - a));
});

test('po redkosti: najredkejši je prvi', () => {
  expect(titlesBy('rarity')).toEqual(['Zelo redki', 'Redki', 'Pogostejši']);
  const [veryRare] = missingSections(newestFirst, { ...all, order: 'rarity' });
  const mintages = coinIdsIn(veryRare.cells).map((id) => findCoin(id)?.mintage ?? Infinity);
  expect(mintages).toEqual(mintages.toSorted((a, b) => a - b));
});

test('ena država ali iskanje ne potrebuje naslovov držav', () => {
  const slovenian = searchCoins('', 'SI');
  const sections = missingSections(slovenian, {
    order: 'country',
    country: 'SI',
    isFiltered: true,
  });
  expect(sections).toHaveLength(1);
  expect(sections[0].title).toBeUndefined();
});

test('lastne kovance zloži le, če imajo isti motiv', () => {
  const series = newestFirst.filter((coin) => groupOf(coin)?.id === 'de1');
  expect(series.length).toBeGreaterThan(1);
  expect(stackCells(series, false)).toHaveLength(1);
  expect(stackCells(series, true)).toHaveLength(series.length);
  const erasmus = newestFirst.filter((coin) => groupOf(coin)?.id === 'erasmus');
  expect(stackCells(erasmus, true)).toHaveLength(1);
});
