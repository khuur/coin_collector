// Strežnik za Docker ali domač računalnik. Zbirke se shranijo v DATA_DIR, za vsak ključ ena datoteka.
import { createServer } from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './src/api.mjs';

const PUBLIC = fileURLToPath(new URL('./public', import.meta.url));
const DATA = process.env.DATA_DIR || './data';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const HEADERS = {
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'cache-control': 'no-cache',
};
await mkdir(DATA, { recursive: true });

const revs = {};
const open = name => {
  const file = join(DATA, name + '.json'), rev = () => revs[name] || 0;
  return {
    async read() {
      const etag = rev();
      try { return { data: JSON.parse(await readFile(file, 'utf8')), etag }; }
      catch (e) { if (e.code === 'ENOENT') return { data: null, etag }; throw e; }
    },
    async write(data, etag) {
      if (etag !== rev()) return false;
      revs[name] = etag + 1;
      await writeFile(file + '.tmp', JSON.stringify(data));
      await rename(file + '.tmp', file);
      return true;
    },
  };
};
let queue = Promise.resolve();
const serial = fn => (queue = queue.then(fn, fn)); // zahtevki za zbirko drug za drugim

createServer(async (q, s) => {
  try {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (path.startsWith('/api/')) {
      const chunks = []; let size = 0;
      for await (const c of q) { if ((size += c.length) > 6e6) { s.writeHead(413).end(); return; } chunks.push(c); }
      const req = new Request(`http://${q.headers.host || 'localhost'}${q.url}`, {
        method: q.method, headers: Object.entries(q.headers).filter(([, v]) => typeof v === 'string'),
        body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks),
      });
      const run = () => handle(req, { open });
      const res = await (path === '/api/collection' ? serial(run) : run());
      s.writeHead(res.status, { ...HEADERS, ...Object.fromEntries(res.headers) }).end(Buffer.from(await res.arrayBuffer()));
      return;
    }
    const file = normalize(join(PUBLIC, path === '/' ? 'index.html' : path));
    if (!file.startsWith(PUBLIC)) { s.writeHead(404).end(); return; }
    const data = await readFile(file);
    s.writeHead(200, { ...HEADERS, 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(data);
  } catch (e) {
    if (!['ENOENT', 'EISDIR'].includes(e.code)) console.error(e);
    if (!s.headersSent) s.writeHead(['ENOENT', 'EISDIR'].includes(e.code) ? 404 : 500);
    s.end();
  }
}).listen(process.env.PORT || 8080, () => console.log('Kovanci tečejo na vratih', process.env.PORT || 8080));
