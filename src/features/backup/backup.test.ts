import { deflateRawSync } from 'node:zlib';
import { fromCsv, toCsv, type BackupRow } from './csv.ts';
import { readBackup } from './readBackup.ts';
import { unzip, zip } from './zip.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const row = (id: string, changes: Partial<BackupRow> = {}): BackupRow => ({
  id,
  quantity: 1,
  added: '2026-12-25',
  country: 'Slovenija',
  year: 2025,
  title: 'Kovanec',
  hasOwnPhoto: false,
  ...changes,
});

describe('ZIP', () => {
  test('kar zapišemo, tudi preberemo', async () => {
    const files = [
      { name: 'zbirka.csv', data: bytes('čšž') },
      { name: 'slike/SI-2025-1.jpg', data: Uint8Array.from({ length: 70_000 }, (_, i) => i * 7) },
      { name: 'prazna', data: new Uint8Array() },
    ];
    const read = await unzip(zip(files));
    expect(read.map((file) => file.name)).toEqual(files.map((file) => file.name));
    read.forEach((file, i) => expect(Buffer.compare(file.data, files[i].data)).toBe(0));
  });

  test('prebere tudi stisnjene datoteke', async () => {
    const text = 'oznaka;kosov\r\nSI-2025-1;2\r\n'.repeat(3);
    const raw = new Uint8Array(deflateRawSync(text));
    const archive = new Uint8Array(await zip([{ name: 'a.csv', data: raw }]).arrayBuffer());
    const directory = 30 + 'a.csv'.length + raw.length;
    new DataView(archive.buffer).setUint16(directory + 10, 8, true); // način stiskanja
    const [file] = await unzip(new Blob([archive]));
    expect(new TextDecoder().decode(file.data)).toBe(text);
  });

  test('poškodovano datoteko zavrne', async () => {
    const broken = new Blob(['PK to ni zip, je pa dovolj dolgo besedilo']);
    await expect(unzip(broken)).rejects.toThrow('ni mogoče prebrati');
  });
});

describe('tabela', () => {
  test('posebni znaki preživijo krog', () => {
    const text = toCsv([
      row('SI-2025-1', { quantity: 2, title: 'a;b "c"\nd' }),
      row('IT-2006-1', { added: '2026-12-26' }),
    ]);
    expect([...fromCsv(text)]).toEqual([
      ['SI-2025-1', { qty: 2, added: '2026-12-25' }],
      ['IT-2006-1', { qty: 1, added: '2026-12-26' }],
    ]);
  });

  test('Excelov zapis: vejice, slovenski datum, prazno in 0 kosov', () => {
    const text = 'Oznaka,Kosov,Dodano\nsi-2025-1,3,5. 1. 2026\nIT-2006-1,0,\nDE-2006-1,,';
    expect([...fromCsv(text)]).toEqual([
      ['SI-2025-1', { qty: 3, added: '2026-01-05' }],
      ['DE-2006-1', { qty: 1, added: '' }],
    ]);
  });

  test('brez stolpca z oznako ni uvoza', () => {
    expect(() => fromCsv('ime;leto\na;1')).toThrow('oznaka');
  });
});

describe('branje varnostne kopije', () => {
  const table = bytes(toCsv([row('SI-2025-1'), row('XX-2025-1')]));
  const picture = bytes('slika');
  const zipped = zip([
    { name: 'kopija/zbirka.csv', data: table },
    { name: 'kopija/slike/SI-2025-1.jpg', data: picture },
    { name: 'uradne/SI-2025-1-uradna.webp', data: picture },
    { name: '__MACOSX/slike/IT-2006-1.jpg', data: picture },
  ]);

  test.each([
    ['ZIP', [new File([zipped], 'kovanci.zip')]],
    [
      'posamezne datoteke',
      [
        new File([table], 'zbirka.csv'),
        new File([picture], 'SI-2025-1.jpg'),
        new File([picture], 'SI-2025-1-uradna.webp'),
      ],
    ],
  ])('%s; uradnih slik ne vzame za svoje', async (_, files) => {
    const { rows, photos, unknown } = await readBackup(files);
    expect([...rows.keys()]).toEqual(['SI-2025-1']);
    expect([...photos.keys()]).toEqual(['SI-2025-1']);
    expect(unknown).toBe(1);
  });
});
