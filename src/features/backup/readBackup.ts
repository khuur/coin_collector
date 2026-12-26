import { findCoin } from '@shared/catalog.ts';
import { fromCsv, type ImportedRow } from './csv.ts';
import { unzip, type ArchiveFile } from './zip.ts';

export interface Backup {
  rows: Map<string, ImportedRow>;
  photos: Map<string, ArchiveFile['data']>;
  /** Število vrstic in slik, ki ne pripadajo nobenemu kovancu v katalogu. */
  unknown: number;
}

const PHOTO_NAME = /^([A-Z]{2}-\d{4}-\d+)\.(jpe?g|png|webp)$/i;

const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

async function isZip(file: File) {
  const [first, second] = await bytesOf(file.slice(0, 2));
  return first === 0x50 && second === 0x4b; // PK
}

/** Sprejme ZIP ali posamezne datoteke, ker nekatere naprave prenesen ZIP same razširijo. */
export async function readBackup(chosen: File[]): Promise<Backup> {
  const files: ArchiveFile[] = [];
  for (const file of chosen) {
    if (await isZip(file)) files.push(...(await unzip(file)));
    else files.push({ name: file.name, data: await bytesOf(file) });
  }

  const backup: Backup = { rows: new Map(), photos: new Map(), unknown: 0 };
  for (const { name, data } of files) {
    const fileName = name.split('/').at(-1) ?? '';
    if (name.startsWith('__MACOSX/') || fileName.startsWith('.')) continue;
    if (/\.csv$/i.test(fileName)) {
      for (const [id, row] of fromCsv(new TextDecoder().decode(data))) {
        if (findCoin(id)) backup.rows.set(id, row);
        else backup.unknown++;
      }
      continue;
    }
    // Uradne slike imajo daljše ime, zato jih ne zamenjamo za lastne.
    const id = PHOTO_NAME.exec(fileName)?.[1].toUpperCase();
    if (!id) continue;
    if (findCoin(id)) backup.photos.set(id, data);
    else backup.unknown++;
  }
  return backup;
}
