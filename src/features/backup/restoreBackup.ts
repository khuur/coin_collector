import { findCoin } from '@shared/catalog.ts';
import type { ImportedItem } from '@shared/collection.ts';
import type { Collection } from '@/features/collection/collectionContext.ts';
import { isOffline } from '@/lib/api.ts';
import { preparePhoto } from './preparePhoto.ts';
import type { Backup } from './readBackup.ts';

/** Vrstice tabele; slika brez vrstice pomeni en kos. */
export function itemsToImport({ rows, photos }: Backup, { items }: Collection): ImportedItem[] {
  const listed = [...rows].map(([id, row]) => ({ id, ...row }));
  const photoOnly = [...photos.keys()].filter((id) => !rows.has(id) && !items[id]);
  return [...listed, ...photoOnly.map((id) => ({ id, qty: 1 }))];
}

/** Vrne oznake kovancev, pri katerih slike ni bilo mogoče uvoziti. */
export async function restoreBackup(
  { importItems, savePhoto }: Collection,
  items: ImportedItem[],
  photos: Backup['photos'],
  onProgress: (done: number, total: number) => void,
): Promise<string[]> {
  const total = photos.size || 1;
  onProgress(0, total);
  if (items.length) await importItems(items);

  const withoutPhoto: string[] = [];
  let done = 0;
  for (const [id, data] of photos) {
    const coin = findCoin(id);
    try {
      if (coin) await savePhoto(coin, await preparePhoto(data));
    } catch (error) {
      if (isOffline(error)) throw error;
      withoutPhoto.push(id);
    }
    onProgress(++done, total);
  }
  return withoutPhoto;
}
