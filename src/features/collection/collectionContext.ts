import { createContext, use } from 'react';
import type { Coin } from '@shared/catalog.ts';
import type { CollectionItem, ImportedItem, Items } from '@shared/collection.ts';
import type { PhotoFiles } from '@/lib/api.ts';
import type { OwnPhotos } from './ownPhotos.ts';

export interface Collection {
  items: Items;
  itemOf: (coin: Coin) => CollectionItem | undefined;
  owns: (coin: Coin) => boolean;
  ownPhotoOf: OwnPhotos;
  /** Brez slike kovanca ni mogoče iskati, zato ga seznami ne omenjajo, dokler ga nimaš. */
  isListed: (coin: Coin) => boolean;
  /** Pokaže spremembo takoj; če je strežnik ne sprejme, jo razveljavi in zavrne obljubo. */
  changeQuantity: (coin: Coin, delta: 1 | -1) => Promise<void>;
  savePhoto: (coin: Coin, files: PhotoFiles) => Promise<void>;
  importItems: (items: ImportedItem[]) => Promise<void>;
}

export const CollectionContext = createContext<Collection | null>(null);

export function useCollection(): Collection {
  const collection = use(CollectionContext);
  if (!collection) throw new Error('useCollection potrebuje CollectionProvider.');
  return collection;
}
