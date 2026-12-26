import type { CollectionResponse } from '../shared/collection.ts';
import { handle } from './api.ts';
import { memoryStore } from './memoryStore.ts';

const PHOTO = 'data:image/jpeg;base64,AAAA';
const KEY = 'moj-ključ';
const add = { id: 'SI-2025-1', delta: 1 };

function createServer() {
  const { open, records } = memoryStore();
  const send = (path: string, key: string, body?: unknown) =>
    handle(
      new Request(`https://kovanci.test/api/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { authorization: `Bearer ${encodeURIComponent(key)}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      open,
    );
  const collection = async (key = KEY, body?: unknown) => {
    const response = await send('collection', key, body);
    expect(response.status).toBe(200);
    return (await response.json()) as CollectionResponse;
  };
  const statusOf = async (body: unknown, key = KEY) => (await send('collection', key, body)).status;
  const photo = async (id: string, key = KEY) => {
    const response = await send(`photo?id=${id}`, key);
    return { status: response.status, ...((await response.json()) as { photo?: string }) };
  };
  return { records, collection, statusOf, photo };
}

test('brez ključa ali s prekratkim ni dostopa', async () => {
  const { statusOf, records } = createServer();
  for (const key of ['', 'kljuc', '     a     ']) {
    expect(await statusOf(undefined, key)).toBe(401);
    expect(await statusOf(add, key)).toBe(401);
  }
  expect(records.size).toBe(0);
});

test('vsak ključ odpre svojo zbirko, ključ sam ni shranjen', async () => {
  const { collection, records } = createServer();
  expect(await collection('ključ-ena')).toEqual({ items: {}, isNew: true });
  await collection('ključ-ena', add);
  const first = await collection('ključ-ena');
  expect(first.isNew).toBe(false);
  expect(first.items['SI-2025-1']?.qty).toBe(1);
  expect(await collection('ključ-dva')).toEqual({ items: {}, isNew: true });
  expect(JSON.stringify([...records])).not.toContain('ključ-ena');
});

test('dodajanje in odvzem', async () => {
  const { collection } = createServer();
  await collection(KEY, add);
  expect((await collection(KEY, add)).items['SI-2025-1']?.qty).toBe(2);
  await collection(KEY, { ...add, delta: -1 });
  expect((await collection(KEY, { ...add, delta: -1 })).items).toEqual({});
});

test('sočasne spremembe se ne izgubijo', async () => {
  const { collection } = createServer();
  await Promise.all([1, 2, 3].map(() => collection(KEY, { id: 'MC-2007-1', delta: 1 })));
  expect((await collection()).items['MC-2007-1']?.qty).toBe(3);
});

test.each([
  ['neznan kovanec', { id: 'XX-2025-1', delta: 1 }],
  ['ime iz prototipa', { id: '__proto__', delta: 1 }],
  ['napačna sprememba', { id: 'SI-2025-1', delta: 5 }],
  ['slika kovanca, ki ga ni v zbirki', { id: 'BE-2012-1', delta: 0, photo: PHOTO }],
  ['slika, ki ni JPEG', { id: 'SI-2025-1', delta: 0, photo: 'javascript:1' }],
  ['prazen zahtevek', null],
])('zavrne: %s', async (_, body) => {
  const { collection, statusOf } = createServer();
  const before = await collection(KEY, add);
  expect(await statusOf(body)).toBe(400);
  expect((await collection()).items).toEqual(before.items);
});

test('velika slika je v ločenem zapisu in samo pod svojim ključem', async () => {
  const { collection, photo } = createServer();
  const large = `data:image/jpeg;base64,${'B'.repeat(4_400_000)}`;
  const saved = (await collection(KEY, { ...add, photo: PHOTO, large })).items['SI-2025-1'];
  expect(saved?.photo).toBe(PHOTO);
  expect(saved?.large).toBeGreaterThan(0);
  expect(JSON.stringify(await collection()).length).toBeLessThan(1000);

  expect((await photo('SI-2025-1')).photo === large).toBe(true);
  expect((await photo('SI-2025-1', 'drug-ključ')).status).toBe(404);
  expect((await photo('SI-2025-1', '')).status).toBe(401);
  expect((await photo('../x')).status).toBe(404);

  // Sprememba brez slike obstoječo ohrani, nova jo zamenja.
  expect((await collection(KEY, add)).items['SI-2025-1']?.large).toBe(saved?.large);
  await collection(KEY, { id: 'SI-2025-1', delta: 0, photo: PHOTO, large: `${large}C` });
  expect((await photo('SI-2025-1')).photo?.endsWith('C')).toBe(true);
});

describe('uvoz', () => {
  const list = [
    { id: 'SI-2025-1', qty: 3, added: '2020-01-01' },
    { id: 'IT-2006-1', qty: 2, added: '2025-05-06' },
    { id: 'DE-2006-1', qty: 1, added: 'včeraj' },
  ];

  test('nastavi število kosov in ohrani vse drugo', async () => {
    const { collection } = createServer();
    await collection(KEY, { ...add, photo: PHOTO });
    const before = (await collection(KEY, { id: 'BE-2012-1', delta: 1 })).items;
    const { items } = await collection(KEY, { items: list });
    expect(items['SI-2025-1']).toEqual({ ...before['SI-2025-1'], qty: 3 });
    expect(items['BE-2012-1']).toEqual(before['BE-2012-1']);
    expect(items['IT-2006-1']).toEqual({ qty: 2, added: '2025-05-06', imported: 1 });
    expect(items['DE-2006-1']?.added).toMatch(/^20\d\d-\d\d-\d\d$/);
  });

  test.each([
    [[]],
    [{}],
    ['x'],
    [[null]],
    [[{ id: 'x', qty: 1 }]],
    [[{ id: 'SI-2025-1', qty: 0 }]],
    [[{ id: 'SI-2025-1', qty: 1.5 }]],
    [[...list, { id: '__proto__', qty: 1 }]],
  ])('neveljaven seznam ne spremeni ničesar: %j', async (items) => {
    const { collection, statusOf } = createServer();
    expect(await statusOf({ items })).toBe(400);
    expect((await collection()).items).toEqual({});
  });
});
