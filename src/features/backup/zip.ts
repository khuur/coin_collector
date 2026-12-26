// ZIP zapišemo sami: brez knjižnic in brez stiskanja, ker so slike že stisnjene.

export interface ArchiveFile {
  name: string;
  data: Uint8Array<ArrayBuffer>;
}

const LOCAL_HEADER = { signature: 0x04034b50, size: 30 };
const CENTRAL_HEADER = { signature: 0x02014b50, size: 46 };
const END_RECORD = { signature: 0x06054b50, size: 22 };
const UTF8_NAMES = 0x800;
const STORED = 0;
const DEFLATED = 8;

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function crc32(bytes: Uint8Array): number {
  let crc = -1;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

/** Polje zapisa: odmik, vrednost in dolžina v bajtih. */
type Field = [offset: number, value: number, bytes: 2 | 4];

function record({ signature, size }: { signature: number; size: number }, fields: Field[]) {
  const view = new DataView(new ArrayBuffer(size));
  view.setUint32(0, signature, true);
  for (const [offset, value, bytes] of fields) {
    if (bytes === 4) view.setUint32(offset, value, true);
    else view.setUint16(offset, value, true);
  }
  return new Uint8Array(view.buffer);
}

function dosDateTime(date: Date) {
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    day: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

export function zip(files: ArchiveFile[], now = new Date()): Blob {
  const { time, day } = dosDateTime(now);
  const contents: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let position = 0;

  for (const { name, data } of files) {
    const encodedName = new TextEncoder().encode(name);
    const crc = crc32(data);
    // Ista polja so pred datoteko in v kazalu, le na drugem mestu.
    const shared = (start: number): Field[] => [
      [start, 20, 2],
      [start + 2, UTF8_NAMES, 2],
      [start + 4, STORED, 2],
      [start + 6, time, 2],
      [start + 8, day, 2],
      [start + 10, crc, 4],
      [start + 14, data.length, 4],
      [start + 18, data.length, 4],
      [start + 22, encodedName.length, 2],
    ];
    contents.push(record(LOCAL_HEADER, shared(4)), encodedName, data);
    directory.push(
      record(CENTRAL_HEADER, [[4, 20, 2], ...shared(6), [42, position, 4]]),
      encodedName,
    );
    position += LOCAL_HEADER.size + encodedName.length + data.length;
  }

  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(END_RECORD, [
    [8, files.length, 2],
    [10, files.length, 2],
    [12, directorySize, 4],
    [16, position, 4],
  ]);
  return new Blob([...contents, ...directory, end], { type: 'application/zip' });
}

async function inflate(data: Uint8Array<ArrayBuffer>) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Prebere tudi stisnjen ZIP, ki ga računalnik naredi iz razširjene mape. */
export async function unzip(archive: Blob): Promise<ArchiveFile[]> {
  try {
    return await readArchive(archive);
  } catch (cause) {
    throw new Error('Datoteke ZIP ni mogoče prebrati.', { cause });
  }
}

async function readArchive(archive: Blob): Promise<ArchiveFile[]> {
  const bytes = new Uint8Array(await archive.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const short = (offset: number) => view.getUint16(offset, true);
  const long = (offset: number) => view.getUint32(offset, true);

  let end = bytes.length - END_RECORD.size;
  while (end >= 0 && long(end) !== END_RECORD.signature) end--;
  if (end < 0) throw new Error('Kazala ni.');

  const files: ArchiveFile[] = [];
  let entry = long(end + 16);
  for (let left = short(end + 10); left > 0; left--) {
    if (long(entry) !== CENTRAL_HEADER.signature) throw new Error('Kazalo je poškodovano.');
    const method = short(entry + 10);
    const size = long(entry + 20);
    const nameLength = short(entry + 28);
    const header = long(entry + 42);

    const nameStart = entry + CENTRAL_HEADER.size;
    const name = new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLength));
    const dataStart = header + LOCAL_HEADER.size + short(header + 26) + short(header + 28);
    const data = bytes.subarray(dataStart, dataStart + size);
    if (data.length !== size) throw new Error('Datoteka je nepopolna.');
    if (method !== STORED && method !== DEFLATED) throw new Error('Neznano stiskanje.');

    const isFolder = name.endsWith('/');
    if (!isFolder) files.push({ name, data: method === DEFLATED ? await inflate(data) : data });
    entry = nameStart + nameLength + short(entry + 30) + short(entry + 32);
  }
  return files;
}
