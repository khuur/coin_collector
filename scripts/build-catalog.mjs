// Iz scripts/catalog.txt, scripts/dopolnila.txt in scripts/skupine.txt naredi shared/catalog.json. Zagon: npm run catalog
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = (name) => new URL(name, import.meta.url);
const lines = (name) =>
  readFileSync(file(name), 'utf8')
    .split('\n')
    .filter((line) => line.trim());
const isComment = (line) => line.startsWith('#');

// dopolnila.txt: oznaka|dejanska naklada|dodatne besede za iskanje
const extras = new Map();
for (const line of lines('dopolnila.txt')) {
  if (isComment(line)) continue;
  const [id, mintage, keywords] = line.split('|');
  extras.set(id, { mintage: Number(mintage) || null, keywords });
}

const JOINT = / \((skupna[^)]*)\)$/; // da je izdaja skupna, pove podskupina
const coins = [];
const perCountry = {};

function addCoin(country, year, fullTitle, thousands) {
  const key = `${country}-${year}`;
  perCountry[key] = (perCountry[key] ?? 0) + 1;
  const id = `${key}-${perCountry[key]}`;
  const extra = extras.get(id);
  extras.delete(id);
  const keywords = [extra?.keywords, fullTitle.match(JOINT)?.[1]].filter(Boolean).join(' ');
  coins.push({
    id,
    country,
    year,
    title: fullTitle.replace(JOINT, ''),
    mintage: extra?.mintage ?? (thousands ? Math.round(thousands * 1000) : null),
    hasImage: existsSync(file(`../public/official/${id}.webp`)),
    ...(keywords && { keywords }),
  });
}

let year;
for (const line of lines('catalog.txt')) {
  if (/^#\d{4}$/.test(line)) year = Number(line.slice(1));
  if (isComment(line)) continue;
  const [countries, title, thousands] = line.split('|');
  if (thousands === undefined) throw new Error(`Napačna vrstica: ${line}`);
  for (const country of countries.replace('*', '').split(' ')) {
    addCoin(country, year, title, Number(thousands));
  }
}
if (extras.size) throw new Error(`Dopolnilo brez kovanca: ${[...extras.keys()]}`);

// skupine.txt: oznaka|ime|kovanci; zvezdica pomeni isti motiv v več državah
const known = new Set(coins.map((coin) => coin.id));
if (known.size !== coins.length) throw new Error('Podvojena oznaka');
const taken = new Set();
const groups = lines('skupine.txt')
  .filter((line) => !isComment(line))
  .map((line) => {
    const [key, title, list] = line.split('|');
    const coinIds = list.split(' ');
    for (const id of coinIds) {
      if (!known.has(id) || taken.has(id)) throw new Error(`Napačen kovanec v skupini: ${id}`);
      taken.add(id);
    }
    return { id: key.replace('*', ''), title, sameDesign: key.endsWith('*'), coinIds };
  });

const rows = (list) => list.map((entry) => JSON.stringify(entry)).join(',\n');
writeFileSync(
  file('../shared/catalog.json'),
  `{"coins":[\n${rows(coins)}\n],"groups":[\n${rows(groups)}\n]}\n`,
);
console.log(`${coins.length} kovancev, ${groups.length} podskupin`);
