import type { Coin, CountryCode } from '@shared/catalog.ts';
import { alike, fold } from './text.ts';

// Iz odgovora, ki ga vrne Claude v pogovoru, poišče kovanec v katalogu. Teče v brskalniku, brez plačljivega API-ja.
export const PROMPT = `V tem pogovoru ti bom pošiljal slike kovancev za 2 €, vsakič eno, brez dodatnega besedila. Vsako sliko obravnavaj posebej, neodvisno od prejšnjih. Preberi, kar je na kovancu res vidno, in vedno odgovori samo z enim blokom kode v tej obliki, brez uvoda in razlage:

\`\`\`
VRSTA: spominski
DRŽAVA: SI
LETO: 2022
MOTIV: 150 let rojstva arhitekta Jožeta Plečnika
NAPISI: JOŽE PLEČNIK SLOVENIJA 2022
\`\`\`

VRSTA: spominski, navaden, skupna stran (številka 2 in zemljevid) ali nejasno
DRŽAVA: dvočrkovna oznaka države izdajateljice
LETO: letnica izdaje (štiri števke), ne letnica dogodka
MOTIV: kratek opis v slovenščini: dogodek ali obletnica, oseba, stavba, kraj
NAPISI: napisi, kot so na kovancu

Če česa ne vidiš zanesljivo, v tisto vrstico napiši samo ? in ne ugibaj. Če je kovancev več, opiši najbolj sredinskega. Na to sporočilo odgovori samo: Pripravljen.`;

const COUNTRY_PATTERNS = Object.entries({
  AD: 'andor',
  AT: 'avstri|austria|osterreich',
  BE: 'belgi|belgij',
  CY: 'ciper|cipr|cypr|kypros',
  DE: 'nemcij|nemsk|german|deutsch',
  EE: 'eston|eesti',
  ES: 'spanij|spansk|spain|spanish|espana',
  FI: 'finsk|finland|finnish|suomi',
  FR: 'francij|francos|france\\b|french',
  GR: 'grcij|grsk|greece|greek|hellas|ellada',
  HR: 'hrvas|hrvat|croat',
  IE: 'irsk|ireland|irish|eire\\b',
  IT: 'italij|italy|italia',
  LT: 'litv|litov|lithuan|lietuv',
  LU: 'luksemb|luxemb|letzeb',
  LV: 'latvi',
  MC: 'monak|monac',
  MT: 'malt',
  NL: 'nizozem|netherl|nederl|dutch',
  PT: 'portug',
  SI: 'sloveni',
  SK: 'slovas|slovak|slovensko\\b',
  SM: 'san marin',
  VA: 'vatik|vatic',
} satisfies Record<CountryCode, string>).map(
  ([code, names]) => [code as CountryCode, new RegExp(`\\b(?:${names})`)] as const,
);

const LABELS =
  'vrsta|type|drzava|country|leto|letnica|year|motiv|design|theme|napisi|inscriptions?';
const SKIPPED_WORDS = new Set(['let', 'the', 'and', 'pri']);
const MAX_CANDIDATES = 24;

function wordsOf(text: string): string[] {
  const words = fold(text).match(/[\p{L}\d]+/gu) ?? [];
  return [...new Set(words)].filter(
    (word) => /^\d{2,}$/.test(word) || (word.length >= 3 && !SKIPPED_WORDS.has(word)),
  );
}

/** Ali je besedilo Claudov odgovor z označenimi vrsticami? */
export const isLabelledReply = (text: string) =>
  /\b(drzava|motiv|vrsta|country|design)\s*:/.test(fold(text));

export interface ParsedReply {
  kind: 'coin' | 'regular' | 'common-side';
  countries: CountryCode[];
  years: number[];
  words: string[];
}

export function parseReply(reply: string): ParsedReply {
  const text = fold(reply).replace(/[*_`#]/g, '');
  const field = (names: string) =>
    new RegExp(`(?:^|\\s)(?:${names})\\s*:\\s*(.*?)(?=\\s+(?:${LABELS})\\s*:|\\n|$)`)
      .exec(text)?.[1]
      .trim() ?? null;

  const type = field('vrsta|type') ?? '';
  const country = field('drzava|country');
  const year = field('leto|letnica|year');
  const code = /^([a-z]{2})\b/
    .exec(country ?? '')?.[1]
    .toUpperCase()
    .replace('EL', 'GR');

  const named = (source: string) =>
    COUNTRY_PATTERNS.filter(([, pattern]) => pattern.test(source)).map(([name]) => name);
  const byCode = COUNTRY_PATTERNS.filter(([name]) => name === code).map(([name]) => name);
  const described = [field('motiv|design|theme'), field('napisi|inscriptions?')].filter(Boolean);

  let kind: ParsedReply['kind'] = 'coin';
  if (/^(navad|regular)/.test(type)) kind = 'regular';
  if (/^(skupna|common)/.test(type)) kind = 'common-side';

  return {
    kind,
    // Oznaka v vrstici ima prednost; prosto besedilo preiščemo le, če vrstice ni.
    countries: byCode.length ? byCode : named(country ?? text),
    years: [...new Set((year ?? text).match(/\b20\d\d\b/g)?.map(Number))],
    words: wordsOf(described.join(' ') || text),
  };
}

export type MatchResult =
  | { status: 'match'; candidates: string[]; confident: boolean }
  | { status: 'none' | 'regular' | 'common-side' };

interface Scored {
  coin: Coin;
  score: number;
}

/** Redkejša beseda pove več: »Plečnik« več kot »rojstva«. */
function scoreCoins(words: string[], coins: Coin[]): Scored[] {
  const titles = coins.map((coin) => wordsOf(`${coin.title} ${coin.keywords ?? ''}`));
  const occurrences = new Map<string, number>();
  for (const word of titles.flat()) occurrences.set(word, (occurrences.get(word) ?? 0) + 1);

  const weights = new Map<string, number>();
  for (const [word, count] of occurrences) {
    if (words.some((other) => alike(word, other)))
      weights.set(word, Math.log(1 + coins.length / count));
  }
  return coins.map((coin, i) => ({
    coin,
    score: titles[i].reduce((sum, word) => sum + (weights.get(word) ?? 0), 0),
  }));
}

const byScore = (a: Scored, b: Scored) => b.score - a.score || b.coin.year - a.coin.year;

/** Le tisti, ki so blizu najboljšemu. */
function strongest(sorted: Scored[]): Scored[] {
  const best = sorted[0]?.score ?? 0;
  return sorted.filter(({ score }) => score > 0 && score >= best * 0.6);
}

export function matchReply(reply: string, coins: Coin[]): MatchResult {
  const { kind, countries, years, words } = parseReply(reply);
  if (kind !== 'coin') return { status: kind };

  const all = scoreCoins(words, coins).sort(byScore);
  const inCountry = ({ coin }: Scored) => !countries.length || countries.includes(coin.country);
  const inYear = ({ coin }: Scored) => !years.length || years.includes(coin.year);
  const found = (list: Scored[], confident = false): MatchResult => ({
    status: 'match',
    candidates: list.slice(0, MAX_CANDIDATES).map(({ coin }) => coin.id),
    confident,
  });

  const exact =
    countries.length || years.length ? all.filter((x) => inCountry(x) && inYear(x)) : [];
  if (countries.length && years.length && exact.length) {
    const [first, second] = exact as [Scored, Scored?];
    const clearWinner = first.score > 0 && first.score > (second?.score ?? 0);
    return found(exact, countries.length === 1 && years.length === 1 && clearWinner);
  }

  // Država ali leto manjka oziroma se ne ujemata: ponudimo podobne, odloči uporabnik.
  let similar = strongest(exact);
  if (!similar.length && countries.length)
    similar = exact.length ? exact : strongest(all.filter(inCountry));
  if (!similar.length) similar = strongest(all);
  return similar.length ? found(similar) : { status: 'none' };
}
