// V public/sw.js zapiše oznako različice, izračunano iz vsebine datotek aplikacije. Zagon: npm run catalog (tudi ob vsaki objavi na Netlifyju).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const file = new URL('../public/sw.js', import.meta.url), LINE = /const CACHE = '[^']*'/;
export function stamped() {
  const sw = readFileSync(file, 'utf8').replace(LINE, "const CACHE = ''"), h = createHash('sha256').update(sw);
  for (const u of sw.match(/const SHELL = \[(.*?)\]/s)[1].match(/'[^']+'/g)) h.update(readFileSync(new URL('../public' + (u === "'/'" ? '/index.html' : u.slice(1, -1)), import.meta.url)));
  return sw.replace(LINE, `const CACHE = 'kovanci-${h.digest('hex').slice(0, 10)}'`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(file, stamped()); console.log(stamped().match(LINE)[0]); }
