import type { Items } from '@shared/collection.ts';
import { collectionReducer, visibleItems, type CollectionState } from './collectionReducer.ts';

const TODAY = '2026-12-26';
const owned: Items = { 'SI-2025-1': { qty: 2, added: '2020-01-01' } };
const loaded: CollectionState = { confirmed: owned, pending: [], error: null };
const change = (id: number, coinId: string, delta: 1 | -1) =>
  ({ type: 'changed', change: { id, coinId, delta } }) as const;

test('sprememba je vidna takoj, potrjeno stanje ostane', () => {
  const state = collectionReducer(loaded, change(1, 'IT-2006-1', 1));
  expect(visibleItems(state, TODAY)['IT-2006-1']).toEqual({ qty: 1, added: TODAY });
  expect(state.confirmed).toBe(owned);
});

test('več sprememb se sešteje; zadnji kos izgine', () => {
  const state = [change(1, 'SI-2025-1', -1), change(2, 'SI-2025-1', -1)].reduce(
    collectionReducer,
    loaded,
  );
  expect(visibleItems(state, TODAY)['SI-2025-1']).toBeUndefined();
});

test('zavrnjena sprememba se razveljavi, druge ostanejo', () => {
  const waiting = [change(1, 'SI-2025-1', 1), change(2, 'IT-2006-1', 1)].reduce(
    collectionReducer,
    loaded,
  );
  const state = collectionReducer(waiting, { type: 'rejected', id: 1 });
  expect(visibleItems(state, TODAY)['SI-2025-1']?.qty).toBe(2);
  expect(visibleItems(state, TODAY)['IT-2006-1']?.qty).toBe(1);
});

test('potrjena sprememba se ne šteje dvakrat', () => {
  const waiting = collectionReducer(loaded, change(1, 'SI-2025-1', 1));
  const items: Items = { 'SI-2025-1': { qty: 3, added: '2020-01-01' } };
  const state = collectionReducer(waiting, { type: 'confirmed', id: 1, items });
  expect(visibleItems(state, TODAY)['SI-2025-1']?.qty).toBe(3);
});
