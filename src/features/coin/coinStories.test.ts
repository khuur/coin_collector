import { readFileSync } from 'node:fs';
import { coins } from '@shared/catalog.ts';
import { storiesOf, type RawStories } from './coinStories.ts';
import { priceLinksFor, pricePageUrl } from './pricePages.ts';

const MONTH =
  '(januarja|februarja|marca|aprila|maja|junija|julija|avgusta|septembra|oktobra|novembra|decembra) 20\\d\\d';
const ISSUED = new RegExp(
  `^(uradno )?((\\d{1,2}\\. )?${MONTH}|v zadnjem četrtletju 20\\d\\d)(, v prodaji od ${MONTH})?$`,
);
const years = [...new Set(coins.map((coin) => coin.year))];
const stories = new Map(
  years.flatMap((year) => {
    const file = readFileSync(`public/info/${year}.json`, 'utf8');
    return [...storiesOf(JSON.parse(file) as RawStories)];
  }),
);

test('zgodbe so natanko za kovance iz kataloga', () => {
  expect([...stories.keys()].sort()).toEqual(coins.map((coin) => coin.id).sort());
});

test.each(coins)('$id: zgodba, zanimivosti, datum in viri', ({ id, year }) => {
  const story = stories.get(id);
  if (!story) throw new Error('Zgodbe ni.');
  expect(story.story).not.toHaveLength(0);
  expect(story.trivia).not.toHaveLength(0);
  expect(story.sources).not.toHaveLength(0);
  expect(story.issued).toMatch(ISSUED);
  if (year < 2026) expect(story.design).toBeTruthy(); // zadnjih ECB še ni opisala

  const { story: paragraphs, trivia, watchFor, design = '', author = '', mint = '' } = story;
  for (const text of [...paragraphs, ...trivia, ...watchFor, design, author, mint]) {
    expect(text.split('»').length, text).toBe(text.split('«').length);
    expect(text).not.toMatch(/[<>]|undefined| {2}|^\s|\s$/);
  }
  for (const [title, url] of story.sources) {
    expect(title).toBeTruthy();
    expect(url).toMatch(/^https:\/\/[^\s"<>]+$/);
  }
});

test('povezava do cene odpre stran prav tega kovanca', () => {
  const seen = new Set<string>();
  for (const coin of coins) {
    const links = priceLinksFor(coin, stories.get(coin.id)?.pricePages);
    expect(links.map((link) => link.mint?.letter ?? '').join('')).toBe(
      coin.country === 'DE' ? 'ADFGJ' : '',
    );
    for (const { url } of links) {
      expect(url).toMatch(/^https:\/\/www\.euro-coins\.tv\/[\w./%-]+$/);
      expect(url).not.toBe(pricePageUrl(coin)); // seznam države je le rezerva
      expect(seen.has(url), url).toBe(false);
      seen.add(url);
    }
  }
});
