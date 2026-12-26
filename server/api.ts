// Vsa logika strežnika. Ista koda teče na Netlifyju (netlify/functions/api.mts) in v Dockerju (server/index.ts).
import { createHash } from 'node:crypto';
import { coins } from '../shared/catalog.ts';
import {
  MAX_QUANTITY,
  MIN_KEY_LENGTH,
  type CollectionItem,
  type ImportedItem,
  type Items,
} from '../shared/collection.ts';

/** Shramba enega zapisa. Pisanje uspe le, če se zapis od branja ni spremenil. */
export interface Store<T> {
  read(): Promise<{ data: T | null; etag: unknown }>;
  write(data: T, etag: unknown): Promise<boolean>;
}
export type OpenStore = <T>(name: string) => Store<T>;

interface Collection {
  items: Items;
}
interface ChangeRequest {
  items?: unknown;
  id?: unknown;
  delta?: unknown;
  photo?: unknown;
  large?: unknown;
}

const ATTEMPTS = 5;
const MAX_BODY = 5_000_000;
const MAX_THUMBNAIL = 40_000;
const MAX_PHOTO = 4_800_000;
const FOREVER = 'private, max-age=31536000, immutable';

const knownIds = new Set(coins.map((coin) => coin.id));
const today = () => new Date().toISOString().slice(0, 10);

const json = (data: unknown, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': cache, vary: 'authorization' },
  });
const fail = (status: number, error: string) => json({ error }, status);

function readKey(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  try {
    return decodeURIComponent(header.replace(/^Bearer\s*/, '')).trim();
  } catch {
    return '';
  }
}

// Vsak ključ ima svojo zbirko, shranjeno pod zgoščeno vrednostjo. Ključa samega ne shranimo.
const hashOf = (key: string) => createHash('sha256').update(`kovanci:${key}`).digest('hex');

const isJpeg = (value: unknown, maxLength: number): value is string =>
  typeof value === 'string' &&
  value.length < maxLength &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);

function isImport(list: unknown): list is ImportedItem[] {
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= knownIds.size &&
    list.every((entry: Partial<ImportedItem> | null) => {
      const { id, qty } = entry ?? {};
      return (
        id !== undefined &&
        knownIds.has(id) &&
        Number.isInteger(qty) &&
        Number(qty) > 0 &&
        Number(qty) <= MAX_QUANTITY
      );
    })
  );
}

async function update<T>(store: Store<T>, change: (current: T | null) => T): Promise<T> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const { data, etag } = await store.read();
    const next = change(data);
    if (await store.write(next, etag)) return next;
  }
  throw new Error('Zbirke ni bilo mogoče shraniti.');
}

export async function handle(request: Request, open: OpenStore): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url);
  const { method } = request;
  const isPhoto = method === 'GET' && pathname === '/api/photo';
  const isCollection = pathname === '/api/collection' && (method === 'GET' || method === 'POST');
  if (!isPhoto && !isCollection) return fail(404, 'Ne obstaja.');

  const key = readKey(request);
  if (key.length < MIN_KEY_LENGTH) return fail(401, `Ključ naj ima vsaj ${MIN_KEY_LENGTH} znakov.`);
  const hash = hashOf(key);
  const collection = open<Collection>(`zbirka-${hash}`);
  // Velika slika ima svoj zapis, da seznam ostane majhen.
  const photoStore = (id: string) => open<{ photo: string }>(`slika-${hash}-${id}`);
  const change = (fn: (items: Items) => void) =>
    update(collection, (current) => {
      const next = current ?? { items: {} };
      fn(next.items);
      return next;
    });

  if (isPhoto) {
    const id = searchParams.get('id') ?? '';
    const photo = knownIds.has(id) ? (await photoStore(id).read()).data : null;
    // Naslov vsebuje različico (v), zato si sliko lahko zapomni brskalnik.
    return photo
      ? json(photo, 200, searchParams.has('v') ? FOREVER : 'no-store')
      : fail(404, 'Slike ni.');
  }

  if (method === 'GET') {
    const { data } = await collection.read();
    return json({ items: data?.items ?? {}, isNew: !data });
  }

  const text = await request.text();
  if (text.length > MAX_BODY) return fail(413, 'Slika je prevelika.');
  let body: ChangeRequest;
  try {
    body = (JSON.parse(text) ?? {}) as ChangeRequest;
  } catch {
    return fail(400, 'Neveljaven zahtevek.');
  }

  // Uvoz nastavi število kosov za več kovancev naenkrat. Kovanci, ki jih na seznamu ni, ostanejo.
  if (body.items) {
    const list = body.items;
    if (!isImport(list)) return fail(400, 'Datoteke ni mogoče uvoziti.');
    return json(
      await change((items) => {
        for (const { id, qty, added } of list) {
          const date = added && /^20\d\d-\d\d-\d\d$/.test(added) ? added : today();
          items[id] = items[id] ? { ...items[id], qty } : { qty, added: date, imported: 1 };
        }
      }),
    );
  }

  const { id, delta, photo, large } = body;
  if (typeof id !== 'string' || !knownIds.has(id) || (delta !== 1 && delta !== 0 && delta !== -1)) {
    return fail(400, 'Neznan kovanec.');
  }
  const thumbnail = isJpeg(photo, MAX_THUMBNAIL) ? photo : null;
  const fullSize = thumbnail && isJpeg(large, MAX_PHOTO) ? large : null;
  // delta 0: samo nova slika kovanca, ki je že v zbirki
  if (delta === 0) {
    if (!thumbnail) return fail(400, 'Slike ni mogoče shraniti.');
    if (!(await collection.read()).data?.items[id]) return fail(400, 'Kovanca ni v zbirki.');
  }
  // Najprej velika slika, da zapis v zbirki nikoli ne kaže v prazno.
  if (fullSize) await update(photoStore(id), () => ({ photo: fullSize }));

  return json(
    await change((items) => {
      const current = items[id];
      if (delta === 0 && !current) return;
      const item: CollectionItem = current ?? { qty: 0, added: today() };
      item.qty += delta;
      if (thumbnail) {
        item.photo = thumbnail;
        // Različica velike slike: po zamenjavi jo naprave naložijo znova.
        if (fullSize) item.large = Date.now();
        else delete item.large;
      }
      if (item.qty > 0) items[id] = item;
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- oznaka je preverjena
      else delete items[id];
    }),
  );
}
