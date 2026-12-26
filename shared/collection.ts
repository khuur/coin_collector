/** Zapis kovanca v zbirki, kot ga hrani strežnik. */
export interface CollectionItem {
  qty: number;
  /** Datum dodajanja, npr. 2026-12-25. */
  added: string;
  /** Sličica lastne slike (data:image/jpeg). */
  photo?: string;
  /** Različica velike lastne slike, ki je shranjena posebej. */
  large?: number;
  imported?: 1;
}

export type Items = Partial<Record<string, CollectionItem>>;

export interface CollectionResponse {
  items: Items;
  isNew?: boolean;
}

export interface ImportedItem {
  id: string;
  qty: number;
  added?: string;
}

export const MIN_KEY_LENGTH = 6;
export const MAX_QUANTITY = 999;
