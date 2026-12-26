import { coins } from '@shared/catalog.ts';
import { isLabelledReply, matchReply, parseReply, PROMPT } from './match.ts';
import { alike } from './text.ts';

const reply = (country: string, year: number | string, design: string, kind = 'spominski') =>
  `VRSTA: ${kind}\nDRŽAVA: ${country}\nLETO: ${year}\nMOTIV: ${design}\nNAPISI: ?`;

function match(text: string) {
  const result = matchReply(text, coins);
  if (result.status !== 'match') throw new Error(`Ni zadetka: ${result.status}`);
  return { ...result, best: result.candidates[0] };
}

test('vsak kovanec iz kataloga najde samega sebe', () => {
  for (const { id, country, year, title } of coins) {
    expect(match(reply(country, year, title)), title).toMatchObject({ best: id, confident: true });
  }
});

test.each([
  [reply('SI', 2022, 'Arhitekt Jože Plečnik, 150-letnica rojstva'), 'SI-2022-1'],
  [reply('SI', 2022, 'Plečnik'), 'SI-2022-1'],
  ['**Država:** Nemčija\n**Leto:** 2019\n**Motiv:** Bundesrat, 70 let', 'DE-2019-2'],
  ['To je slovenski kovanec, Slovenija 2023, Josip Plemelj, matematik.', 'SI-2023-1'],
  ['DRŽAVA: IT LETO: 2012 MOTIV: pesnik Giovanni Pascoli', 'IT-2012-1'],
  [reply('DE', 2023, 'Elbphilharmonie'), 'DE-2023-2'], // drugo ime, ki ga v naslovu ni
  [/```[^]*?```/.exec(PROMPT)?.[0] ?? '', 'SI-2022-1'], // primer iz navodila
])('drugačen opis istega kovanca: %j', (text, id) => {
  expect(match(text)).toMatchObject({ best: id, confident: true });
});

describe('ob dvomu odloči uporabnik', () => {
  test('motiv ni viden', () => {
    const result = match(reply('SI', 2022, '?'));
    expect(result.confident).toBe(false);
    expect(result.candidates).toHaveLength(2);
  });
  test('skupna izdaja brez države', () => {
    const { confident, candidates } = match(reply('?', 2022, '35 let programa Erasmus'));
    expect(confident).toBe(false);
    expect(candidates.length).toBeGreaterThan(10);
    expect(candidates.every((id) => id.includes('-2022-'))).toBe(true);
  });
  test('opis se ne ujema', () => {
    expect(match(reply('SI', 2025, 'nekaj povsem drugega')).confident).toBe(false);
    expect(match(reply('SI', 2004, 'Plečnik')).confident).toBe(false);
  });
});

test.each([
  [reply('SI', 2007, 'Prešeren', 'navaden'), 'regular'],
  [reply('?', '?', '?', 'skupna stran'), 'common-side'],
  ['živjo', 'none'],
  ['', 'none'],
])('ni spominski kovanec: %j', (text, status) => {
  expect(matchReply(text, coins)).toEqual({ status });
});

test('branje odgovora', () => {
  expect(parseReply('DRŽAVA: Slovaška').countries).toEqual(['SK']);
  expect(isLabelledReply('Država: SI')).toBe(true);
  expect(isLabelledReply('slovenija 2022')).toBe(false);
});

test('sklon ne moti, letnica pa mora biti točna', () => {
  expect(alike('muster', 'mustra')).toBe(true);
  expect(alike('2023', '2024')).toBe(false);
});
