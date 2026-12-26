import { searchCoins } from './search.ts';

const idsOf = (query: string) => searchCoins(query).map((coin) => coin.id);

test('išče po državi, letu, motivu in podskupini', () => {
  expect(idsOf('slovenija 2022').sort()).toEqual(['SI-2022-1', 'SI-2022-2']);
  expect(idsOf('plečnik')).toEqual(['SI-2022-1']);
  expect(idsOf('PLECNIK')).toEqual(['SI-2022-1']);
  expect(idsOf('erasmus')).toHaveLength(19);
  expect(idsOf('elbphilharmonie')).toEqual(['DE-2023-2']);
  expect(idsOf('qwxzy')).toEqual([]);
});

test('omeji na državo, najnovejši so prvi', () => {
  const slovenian = searchCoins('', 'SI');
  expect(slovenian.every((coin) => coin.country === 'SI')).toBe(true);
  const years = slovenian.map((coin) => coin.year);
  expect(years).toEqual(years.toSorted((a, b) => b - a));
});
