import { coins, type Coin } from '@shared/catalog.ts';
import { countryName } from '@/domain/countries.ts';
import type { Collection } from '@/features/collection/collectionContext.ts';
import { largeOfficialPicture } from '@/features/collection/pictures.ts';
import { api } from '@/lib/api.ts';
import { toCsv } from './csv.ts';
import { zip, type ArchiveFile } from './zip.ts';

const PARALLEL_DOWNLOADS = 3;

type Progress = (done: number, total: number) => void;

async function bytesFrom(url: string): Promise<ArchiveFile['data']> {
  if (url.startsWith('data:')) {
    const encoded = url.slice(url.indexOf(',') + 1);
    return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error('Slike ni mogoče naložiti.');
  return new Uint8Array(await response.arrayBuffer());
}

export const coinsToExport = ({ owns }: Collection) =>
  coins.filter(owns).sort((a, b) => a.country.localeCompare(b.country) || a.year - b.year);

/** ZIP s tabelo zbirka.csv, lastnimi slikami v izvirni kakovosti in uradnimi slikami. */
export async function createBackup(collection: Collection, key: string, onProgress: Progress) {
  const { itemOf, ownPhotoOf } = collection;
  const exported = coinsToExport(collection);

  const picturesOf = async (coin: Coin): Promise<ArchiveFile[]> => {
    const files: ArchiveFile[] = [];
    const version = itemOf(coin)?.large;
    const own = version ? await api.photo(key, coin.id, version) : ownPhotoOf(coin);
    if (own) files.push({ name: `slike/${coin.id}.jpg`, data: await bytesFrom(own) });
    const official = largeOfficialPicture(coin);
    if (official) {
      files.push({ name: `uradne/${coin.id}-uradna.webp`, data: await bytesFrom(official) });
    }
    return files;
  };

  // Ob napaki se ustavijo vsi: nepopolne datoteke ne ponudimo.
  onProgress(0, exported.length);
  const waiting = [...exported];
  const pictures: ArchiveFile[] = [];
  let done = 0;
  const download = async () => {
    for (let coin = waiting.shift(); coin; coin = waiting.shift()) {
      pictures.push(...(await picturesOf(coin)));
      onProgress(++done, exported.length);
    }
  };
  try {
    await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, download));
  } finally {
    waiting.length = 0;
  }

  const table = toCsv(
    exported.map((coin) => ({
      id: coin.id,
      quantity: itemOf(coin)?.qty ?? 1,
      added: itemOf(coin)?.added ?? '',
      country: countryName(coin.country),
      year: coin.year,
      title: coin.title,
      hasOwnPhoto: ownPhotoOf(coin) !== undefined,
    })),
  );
  return zip([
    { name: 'zbirka.csv', data: new TextEncoder().encode(table) },
    ...pictures.sort((a, b) => (a.name < b.name ? -1 : 1)),
  ]);
}
