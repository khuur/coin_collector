import type { Items } from '@shared/collection.ts';

/** Sprememba, ki jo stran že pokaže, strežnik pa je še ni potrdil. */
export interface PendingChange {
  id: number;
  coinId: string;
  delta: 1 | -1;
}

export interface CollectionState {
  /** null, dokler zbirka ni naložena. */
  confirmed: Items | null;
  pending: PendingChange[];
  error: string | null;
}

export type CollectionAction =
  | { type: 'loaded'; items: Items }
  | { type: 'loadFailed'; message: string }
  | { type: 'changed'; change: PendingChange }
  | { type: 'confirmed'; id: number; items: Items }
  | { type: 'rejected'; id: number };

export function collectionReducer(
  state: CollectionState,
  action: CollectionAction,
): CollectionState {
  const without = (id: number) => state.pending.filter((change) => change.id !== id);
  switch (action.type) {
    case 'loaded':
      return { ...state, confirmed: action.items, error: null };
    case 'loadFailed':
      return { ...state, error: action.message };
    case 'changed':
      return { ...state, pending: [...state.pending, action.change] };
    case 'confirmed':
      return { ...state, confirmed: action.items, pending: without(action.id) };
    case 'rejected':
      return { ...state, pending: without(action.id) };
  }
}

/** Zbirka, kot jo vidi uporabnik: potrjeno stanje in vse, kar je še na poti. */
export function visibleItems({ confirmed, pending }: CollectionState, today: string): Items {
  const items: Items = { ...confirmed };
  for (const { coinId, delta } of pending) {
    const item = items[coinId] ?? { qty: 0, added: today };
    const qty = item.qty + delta;
    items[coinId] = qty > 0 ? { ...item, qty } : undefined;
  }
  return items;
}
