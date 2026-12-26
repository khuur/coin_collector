import type { Coin } from '@shared/catalog.ts';
import type { Items } from '@shared/collection.ts';

// Slike prvih 17 kovancev so lastnikove, zato veljajo le za zbirko, ki je bila z njimi napolnjena naenkrat.
const STARTER_IDS = [
  'SI-2025-1',
  'DE-2014-1',
  'SI-2023-1',
  'DE-2021-1',
  'GR-2017-2',
  'DE-2006-1',
  'DE-2019-2',
  'IT-2013-1',
  'FR-2024-1',
  'IT-2012-1',
  'SI-2022-1',
  'SI-2026-1',
  'DE-2025-2',
  'IT-2006-1',
  'BE-2012-1',
  'DE-2017-1',
  'SI-2024-1',
];
const STARTER_MINIMUM = 10;

function startedWithStarterCoins(items: Items): boolean {
  const perDay = new Map<string, number>();
  for (const id of STARTER_IDS) {
    const item = items[id];
    if (item && !item.imported) perDay.set(item.added, (perDay.get(item.added) ?? 0) + 1);
  }
  return [...perDay.values()].some((count) => count >= STARTER_MINIMUM);
}

export type OwnPhotos = (coin: Coin) => string | undefined;

/** Naslov sličice lastne slike za kovanec v zbirki. */
export function ownPhotosOf(items: Items): OwnPhotos {
  const starters = new Set(startedWithStarterCoins(items) ? STARTER_IDS : []);
  return ({ id }) => {
    const item = items[id];
    if (!item) return undefined;
    if (item.photo) return item.photo;
    return starters.has(id) && !item.imported ? `/coins/${id}.jpg` : undefined;
  };
}
