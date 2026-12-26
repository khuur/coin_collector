import { groupOf, type Coin, type CoinGroup } from '@shared/catalog.ts';

export type Cell =
  { type: 'coin'; coin: Coin } | { type: 'stack'; group: CoinGroup; coins: Coin[] };

export const coinCells = (coins: Coin[]): Cell[] => coins.map((coin) => ({ type: 'coin', coin }));

/**
 * Kovance iste podskupine zloži v kup na mestu prvega. Lastne zloži le, če imajo isti motiv,
 * sicer bi kup skril različne slike.
 */
export function stackCells(coins: Coin[], owned: boolean): Cell[] {
  const stacks = new Map<CoinGroup, Coin[]>();
  for (const coin of coins) {
    const group = groupOf(coin);
    if (group && (!owned || group.sameDesign)) {
      stacks.set(group, [...(stacks.get(group) ?? []), coin]);
    }
  }
  return coins.flatMap((coin): Cell[] => {
    const group = groupOf(coin);
    const stack = group && stacks.get(group);
    if (!group || !stack || stack.length < 2) return [{ type: 'coin', coin }];
    return stack[0] === coin ? [{ type: 'stack', group, coins: stack }] : [];
  });
}

/** Kovanci v vrstnem redu na zaslonu, tudi tisti v kupih. */
export const coinIdsIn = (cells: Cell[]) =>
  cells.flatMap((cell) => (cell.type === 'coin' ? cell.coin.id : cell.coins.map(({ id }) => id)));
