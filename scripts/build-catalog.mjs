// Iz scripts/catalog.txt, scripts/dopolnila.txt in scripts/skupine.txt naredi public/catalog.js. Zagon: npm run catalog
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const lines = f => readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter(l => l.trim());
const more = new Map(lines('dopolnila.txt').filter(l => !l.startsWith('#')).map(l => { const [id, m, w] = l.split('|'); return [id, { m: +m || null, w }]; }));
const out = [], n = {};
let year;
const add = (cc, title, k) => {
  const key = `${cc}-${year}`;
  n[key] = (n[key] || 0) + 1;
  const id = `${key}-${n[key]}`, x = more.get(id);
  more.delete(id);
  // m: naklada, o: uradna slika obstaja v public/official, w: dodatne besede za iskanje
  out.push({ id, c: cc, y: year, t: title, m: x?.m || (k ? Math.round(k * 1000) : null), ...(existsSync(new URL(`../public/official/${id}.webp`, import.meta.url)) && { o: 1 }), ...(x?.w && { w: x.w }) });
};
for (const line of lines('catalog.txt')) {
  const y = line.match(/^#(\d{4})$/);
  if (y) { year = +y[1]; continue; }
  if (line.startsWith('#')) continue;
  const [cc, title, vol] = line.split('|');
  if (vol === undefined) throw new Error('Napačna vrstica: ' + line);
  for (const c of cc.replace('*', '').split(' ')) add(c, title, vol ? +vol : null);
}
if (new Set(out.map(x => x.id)).size !== out.length) throw new Error('Podvojena oznaka');
if (more.size) throw new Error('Dopolnilo brez kovanca: ' + [...more.keys()]);
// Podskupine: isti motiv po državah (same) ali serija po letih.
const taken = new Set(), groups = {};
for (const l of lines('skupine.txt').filter(l => !l.startsWith('#'))) {
  const [k, t, list] = l.split('|'), ids = list.split(' ');
  for (const id of ids) { if (!out.some(x => x.id === id) || taken.has(id)) throw new Error('Napačen kovanec v skupini: ' + id); taken.add(id); }
  groups[k.replace('*', '')] = { t, ...(k.endsWith('*') && { same: 1 }), ids };
}
writeFileSync(new URL('../public/catalog.js', import.meta.url),
  '// Ustvarjeno s scripts/build-catalog.mjs, ne urejaj ročno.\nexport default [\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n];\nexport const groups = {\n' + Object.entries(groups).map(([k, g]) => `${k}: ${JSON.stringify(g)}`).join(',\n') + '\n};\n');
console.log(out.length, 'kovancev');
