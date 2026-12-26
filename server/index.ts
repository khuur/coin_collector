// Strežnik za Docker ali domač računalnik. Zbirke se shranijo v DATA_DIR.
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './api.ts';
import { fileStore } from './fileStore.ts';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);
const MAX_REQUEST = 6_000_000;
const TYPES: Partial<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};
const HEADERS = {
  'content-security-policy':
    "default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
  'cache-control': 'no-cache',
};

const open = await fileStore(process.env.DATA_DIR ?? './data');

// Zahtevki za zbirko potekajo drug za drugim.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job, job);
  queue = result;
  return result;
}

async function serveApi(incoming: IncomingMessage, response: ServerResponse, path: string) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of incoming as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_REQUEST) {
      response.writeHead(413).end();
      return;
    }
    chunks.push(chunk);
  }
  const method = incoming.method ?? 'GET';
  const request = new Request(`http://localhost${incoming.url ?? '/'}`, {
    method,
    headers: { authorization: incoming.headers.authorization ?? '' },
    body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
  });
  const run = () => handle(request, open);
  const result = await (path === '/api/collection' ? serial(run) : run());
  response
    .writeHead(result.status, { ...HEADERS, ...Object.fromEntries(result.headers) })
    .end(Buffer.from(await result.arrayBuffer()));
}

async function serveFile(response: ServerResponse, path: string) {
  // Naslovi strani, npr. /kovanec/SI-2025-1, nimajo končnice in odprejo aplikacijo.
  const file = normalize(join(DIST, extname(path) ? path : 'index.html'));
  if (!file.startsWith(DIST + sep)) {
    response.writeHead(404).end();
    return;
  }
  const content = await readFile(file);
  const immutable = path.startsWith('/assets/') && {
    'cache-control': 'public, max-age=31536000, immutable',
  };
  response
    .writeHead(200, {
      ...HEADERS,
      ...immutable,
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    })
    .end(content);
}

/** null: naslov ni veljaven. */
function pathOf(url = '/'): string | null {
  try {
    return decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
}

createServer((incoming, response) => {
  const respond = async () => {
    const path = pathOf(incoming.url);
    if (path === null) {
      response.writeHead(400).end();
      return;
    }
    await (path.startsWith('/api/')
      ? serveApi(incoming, response, path)
      : serveFile(response, path));
  };
  respond().catch((error: unknown) => {
    const missing = ['ENOENT', 'EISDIR'].includes((error as NodeJS.ErrnoException).code ?? '');
    if (!missing) console.error(error);
    if (!response.headersSent) response.writeHead(missing ? 404 : 500);
    response.end();
  });
}).listen(PORT, () => console.log(`Kovanci tečejo na vratih ${PORT}`));
