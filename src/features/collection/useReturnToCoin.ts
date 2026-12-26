import { useLayoutEffect, useRef } from 'react';
import { matchPath, NavigationType, useNavigationType } from 'react-router';
import { findCoin, groupOf } from '@shared/catalog.ts';
import { COIN } from '@/routing/paths.ts';
import { usePreviousLocation } from '@/routing/previousLocation.ts';

const STICKY_HEADER = 70;

/** Po listanju na strani kovanca se seznam odpre pri zadnjem kovancu, ne pri prvem. */
export function useReturnToCoin() {
  const listRef = useRef<HTMLDivElement>(null);
  const cameBack = useNavigationType() === NavigationType.Pop;
  const previous = usePreviousLocation();
  const coin = findCoin(matchPath(COIN, previous?.pathname ?? '')?.params.id ?? '');

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!cameBack || !coin || !list) return;
    const group = groupOf(coin);
    const tile =
      list.querySelector(`[data-coin="${coin.id}"]`) ??
      (group && list.querySelector(`[data-group="${group.id}"]`));
    if (!tile) return;
    const { top, bottom } = tile.getBoundingClientRect();
    if (top < STICKY_HEADER || bottom > innerHeight) tile.scrollIntoView({ block: 'center' });
  }, [cameBack, coin]);

  return listRef;
}
