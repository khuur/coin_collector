// Izvoz in uvoz zbirke: datoteka ZIP z zbirka.csv in slikami. Brez knjižnic, zato ZIP zapišemo sami (brez stiskanja, slike so že stisnjene).
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
const encode = s => new TextEncoder().encode(s), decode = b => new TextDecoder().decode(b);

// files: [{ name, data: Uint8Array }]
export function zip(files, now = new Date()) {
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  const parts = [], central = [];
  let at = 0;
  const record = (size, fields) => { const v = new DataView(new ArrayBuffer(size)); for (const [o, n, long] of fields) long ? v.setUint32(o, n, true) : v.setUint16(o, n, true); return new Uint8Array(v.buffer); };
  for (const { name, data } of files) {
    const n = encode(name), crc = crc32(data);
    const common = o => [[o, 20], [o + 2, 0x800], [o + 6, time], [o + 8, day], [o + 10, crc, 1], [o + 14, data.length, 1], [o + 18, data.length, 1], [o + 22, n.length]]; // 0x800: imena so v UTF-8
    parts.push(record(30, [[0, 0x04034b50, 1], ...common(4)]), n, data);
    central.push(record(46, [[0, 0x02014b50, 1], [4, 20], ...common(6), [42, at, 1]]), n);
    at += 30 + n.length + data.length;
  }
  const size = central.reduce((s, b) => s + b.length, 0);
  return new Blob([...parts, ...central, record(22, [[0, 0x06054b50, 1], [8, files.length], [10, files.length], [12, size, 1], [16, at, 1]])], { type: 'application/zip' });
}

const BAD = 'Datoteke ZIP ni mogoče prebrati.';
export async function unzip(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer), out = [];
  let end = b.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error(BAD);
  let p = v.getUint32(end + 16, true);
  try {
    for (let i = v.getUint16(end + 10, true); i > 0; i--) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error(BAD);
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), from = v.getUint32(p + 42, true);
      const name = decode(b.subarray(p + 46, p + 46 + n)), start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), raw = b.subarray(start, start + size);
      if (raw.length !== size || ![0, 8].includes(method)) throw new Error(BAD);
      // Če datoteko ZIP narediš znova z računalnikom, je vsebina stisnjena.
      if (!name.endsWith('/')) out.push({ name, data: method ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : raw });
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
  } catch { throw new Error(BAD); }
  return out;
}

const COLUMNS = ['oznaka', 'kosov', 'dodano', 'država', 'leto', 'kovanec', 'moja slika'];
const cell = s => /[;"\n]/.test(s = String(s ?? '')) ? `"${s.replace(/"/g, '""')}"` : s;
// rows: vrstice v vrstnem redu stolpcev. Podpičje in oznaka UTF-8 (BOM), da slovenski Excel datoteko odpre pravilno.
export const toCsv = rows => '\ufeff' + [COLUMNS, ...rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';

const MAX = 999;
// Vrne Map oznaka -> { qty, added }. Prebere tudi datoteko, ki jo je Excel shranil po svoje: drugo ločilo in datum 25. 12. 2026.
export function fromCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const head = text.split(/\r?\n/, 1)[0], sep = [';', ',', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [[]];
  let value = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch !== '"') value += ch; else if (text[i + 1] === '"') { value += ch; i++; } else quoted = false; }
    else if (ch === '"') quoted = true;
    else if (ch === sep) { rows.at(-1).push(value); value = ''; }
    else if (ch === '\n') { rows.at(-1).push(value); value = ''; rows.push([]); }
    else if (ch !== '\r') value += ch;
  }
  rows.at(-1).push(value);
  const names = rows.shift().map(s => s.trim().toLowerCase()), [id, qty, added] = ['oznaka', 'kosov', 'dodano'].map(n => names.indexOf(n));
  if (id < 0) throw new Error('V tabeli manjka stolpec »oznaka«.');
  const out = new Map();
  for (const r of rows) {
    const key = r[id]?.trim().toUpperCase();
    if (!key) continue;
    const n = qty < 0 || !r[qty]?.trim() ? 1 : Number(r[qty]), d = r[added]?.trim() || '', m = d.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
    if (!Number.isInteger(n) || n < 1) continue; // 0 kosov pomeni, da kovanca ni
    out.set(key, { qty: Math.min(n, MAX), added: m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : d });
  }
  return out;
}

// Sprejme ZIP ali posamezne datoteke, ker nekatere naprave prenesen ZIP same razširijo.
export async function readBackup(files, known) {
  const all = [];
  for (const f of files) {
    const data = new Uint8Array(await f.slice(0, 4).arrayBuffer());
    if (data[0] === 0x50 && data[1] === 0x4b) all.push(...await unzip(f));
    else all.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
  }
  const rows = new Map(), photos = new Map();
  let unknown = 0;
  for (const { name, data } of all) {
    const base = name.split('/').pop();
    if (name.startsWith('__MACOSX/') || base.startsWith('.')) continue;
    if (/\.csv$/i.test(base)) { for (const [id, x] of fromCsv(decode(data))) known.has(id) ? rows.set(id, x) : unknown++; continue; }
    const id = base.match(/^([A-Z]{2}-\d{4}-\d+)\.(jpe?g|png|webp)$/i)?.[1].toUpperCase(); // uradne slike imajo daljše ime in jih preskočimo
    if (id) known.has(id) ? photos.set(id, data) : unknown++;
  }
  return { rows, photos, unknown };
}
