// Iz scripts/catalog.txt naredi public/catalog.js. Zagon: npm run catalog
import { readFileSync, writeFileSync } from 'node:fs';
const known = { 'SI|50 let Rimske': 400, 'FR|35 let programa Erasmus': 3500 };
const out = [], n = {};
let year;
const add = (cc, title, k) => {
  const key = `${cc}-${year}`;
  n[key] = (n[key] || 0) + 1;
  for (const [p, v] of Object.entries(known)) if (!k && `${cc}|${title}`.startsWith(p)) k = v;
  out.push({ id: `${key}-${n[key]}`, c: cc, y: year, t: title, m: k ? Math.round(k * 1000) : null });
};
for (const line of readFileSync(new URL('catalog.txt', import.meta.url), 'utf8').split('\n')) {
  const y = line.match(/^#(\d{4})$/);
  if (y) { year = +y[1]; continue; }
  if (!line.trim() || line.startsWith('#')) continue;
  const [cc, title, vol] = line.split('|');
  if (vol === undefined) throw new Error('Napačna vrstica: ' + line);
  for (const c of cc.replace('*', '').split(' ')) add(c, title, vol ? +vol : null);
}
if (new Set(out.map(x => x.id)).size !== out.length) throw new Error('Podvojena oznaka');
writeFileSync(new URL('../public/catalog.js', import.meta.url),
  '// Ustvarjeno s scripts/build-catalog.mjs, ne urejaj ročno.\nexport default [\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n];\n');
console.log(out.length, 'kovancev');
