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

export const fold = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const NAMES = {
  AD: 'andor', AT: 'avstri|austria|osterreich', BE: 'belgi|belgij', CY: 'ciper|cipr|cypr|kypros', DE: 'nemcij|nemsk|german|deutsch',
  EE: 'eston|eesti', ES: 'spanij|spansk|spain|spanish|espana', FI: 'finsk|finland|finnish|suomi', FR: 'francij|francos|france\\b|french',
  GR: 'grcij|grsk|greece|greek|hellas|ellada', HR: 'hrvas|hrvat|croat', IE: 'irsk|ireland|irish|eire\\b', IT: 'italij|italy|italia',
  LT: 'litv|litov|lithuan|lietuv', LU: 'luksemb|luxemb|letzeb', LV: 'latvi', MC: 'monak|monac', MT: 'malt', NL: 'nizozem|netherl|nederl|dutch',
  PT: 'portug', SI: 'sloveni', SK: 'slovas|slovak|slovensko\\b', SM: 'san marin', VA: 'vatik|vatic',
};
const COUNTRIES = Object.entries(NAMES).map(([c, r]) => [c, new RegExp(`\\b(?:${r})`)]);
const LABELS = 'vrsta|type|drzava|country|leto|letnica|year|motiv|design|theme|napisi|inscriptions?';

const words = s => [...new Set(fold(s).match(/[\p{L}\d]+/gu) || [])].filter(w => /^\d{2,}$/.test(w) || w.length >= 3 && !['let', 'the', 'and', 'pri'].includes(w));
// Ista beseda v drugem sklonu: Plečnik in Plečnika, Muster in Mustra. Številke se morajo ujemati v celoti.
export function alike(a, b) {
  if (a === b) return true;
  if (/^\d/.test(a) || /^\d/.test(b) || Math.abs(a.length - b.length) > 3) return false;
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i]) i++;
  return i >= Math.max(4, n - 2);
}

export function parse(text) {
  const t = fold(text).replace(/[*_`#]/g, '');
  const field = names => t.match(new RegExp(`(?:^|\\s)(?:${names})\\s*:\\s*(.*?)(?=\\s+(?:${LABELS})\\s*:|\\n|$)`))?.[1].trim() ?? null;
  const type = field('vrsta|type'), land = field('drzava|country'), year = field('leto|letnica|year');
  const code = land?.match(/^([a-z]{2})\b/)?.[1].toUpperCase().replace('EL', 'GR');
  const named = s => COUNTRIES.filter(([, r]) => r.test(s)).map(([c]) => c);
  const years = s => [...new Set((s.match(/\b20\d\d\b/g) || []).map(Number))];
  return {
    // Oznaka v vrstici ima prednost; prosto besedilo preiščemo le, če vrstice ni.
    countries: land === null ? named(t) : NAMES[code] ? [code] : named(land),
    years: years(year === null ? t : year),
    kind: /^(navad|regular)/.test(type || '') ? 'regular' : /^(skupna|common)/.test(type || '') ? 'common_side' : 'coin',
    words: words([field('motiv|design|theme'), field('napisi|inscriptions?')].filter(Boolean).join(' ') || t),
  };
}

// status: match (candidates, confident) | none | regular | common_side
export function match(text, catalog) {
  const p = parse(text);
  if (p.kind !== 'coin') return { status: p.kind, candidates: [], confident: false };
  const titles = catalog.map(c => words(`${c.t} ${c.w || ''}`)), seen = {}, hit = {};
  for (const s of titles) for (const w of s) seen[w] = (seen[w] || 0) + 1;
  for (const w in seen) hit[w] = p.words.some(x => alike(w, x));
  // Redkejša beseda pove več: »Plečnik« več kot »rojstva«.
  const all = catalog.map((c, i) => ({ c, score: titles[i].reduce((n, w) => n + (hit[w] ? Math.log(1 + catalog.length / seen[w]) : 0), 0) }));
  const land = x => !p.countries.length || p.countries.includes(x.c.c), year = x => !p.years.length || p.years.includes(x.c.y);
  const order = l => l.sort((a, b) => b.score - a.score || b.c.y - a.c.y);
  const ids = l => l.slice(0, 24).map(x => x.c.id);

  const exact = p.countries.length || p.years.length ? order(all.filter(x => land(x) && year(x))) : [];
  if (p.countries.length && p.years.length && exact.length) {
    const [a, b] = exact;
    return { status: 'match', candidates: ids(exact), confident: p.countries.length === 1 && p.years.length === 1 && a.score > 0 && (!b || a.score > b.score) };
  }
  // Država ali leto manjka oziroma se ne ujemata: ponudimo podobne, odloči uporabnik.
  const strong = l => { const top = l[0]?.score || 0; return l.filter(x => x.score > 0 && x.score >= top * .6); };
  let list = strong(exact);
  if (!list.length && p.countries.length) list = exact.length ? exact : strong(order(all.filter(land)));
  if (!list.length) list = strong(order(all));
  return list.length ? { status: 'match', candidates: ids(list), confident: false } : { status: 'none', candidates: [], confident: false };
}
