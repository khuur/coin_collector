import type { ReactNode } from 'react';
import type { Coin } from '@shared/catalog.ts';
import { cx } from '@/lib/cx.ts';
import { CoinTile } from './CoinTile.tsx';
import styles from './CoinGrid.module.css';
import type { Cell } from './stacks.ts';
import { StackTile } from './StackTile.tsx';

interface Props {
  cells: Cell[];
  trail: string[];
  /** Manjši kovanci: seznam manjkajočih. */
  missing?: boolean;
  captionOf?: (coin: Coin) => ReactNode;
}

export function CoinGrid({ cells, trail, missing = false, captionOf }: Props) {
  return (
    <div className={cx(styles.grid, missing && styles.small)}>
      {cells.map((cell) =>
        cell.type === 'coin' ? (
          <CoinTile
            key={cell.coin.id}
            coin={cell.coin}
            trail={trail}
            caption={captionOf?.(cell.coin)}
          />
        ) : (
          <StackTile key={cell.group.id} group={cell.group} coins={cell.coins} missing={missing} />
        ),
      )}
    </div>
  );
}
