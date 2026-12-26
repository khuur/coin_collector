import { findCoin } from '@shared/catalog.ts';
import { searchCoins } from '@/domain/search.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';

/** Prejšnji in naslednji kovanec. Brez seznama (povezava od drugod) najprej tvoji, potem manjkajoči. */
export function useNeighbours(id: string, trail: string[] | undefined) {
  const { isListed, owns } = useCollection();
  let order = trail;
  if (!order?.includes(id)) {
    const listed = searchCoins('').filter(isListed);
    order = [...listed.filter(owns), ...listed.filter((coin) => !owns(coin))].map(
      (coin) => coin.id,
    );
  }
  const position = order.indexOf(id);
  if (position < 0) return {};
  return { previous: findCoin(order[position - 1]), next: findCoin(order[position + 1]) };
}
