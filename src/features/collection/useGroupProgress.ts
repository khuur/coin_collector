import type { CoinGroup } from '@shared/catalog.ts';
import { useCollection } from './collectionContext.ts';

/** Koliko kovancev podskupine je v zbirki. */
export function useGroupProgress() {
  const { items } = useCollection();
  return ({ coinIds }: CoinGroup) => ({
    owned: coinIds.filter((id) => items[id]).length,
    total: coinIds.length,
  });
}
