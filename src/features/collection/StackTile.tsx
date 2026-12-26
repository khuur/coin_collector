import { Link } from 'react-router';
import type { Coin, CoinGroup } from '@shared/catalog.ts';
import { cx } from '@/lib/cx.ts';
import { groupPath } from '@/routing/paths.ts';
import { GroupBadge } from './Badge.tsx';
import { CoinDisc } from './CoinDisc.tsx';
import { officialPicture } from './pictures.ts';
import styles from './StackTile.module.css';
import { useGroupProgress } from './useGroupProgress.ts';

const SHOWN = 3;

interface Props {
  group: CoinGroup;
  /** Kovanci, ki jih kup nadomešča. */
  coins: Coin[];
  missing: boolean;
}

/** Kovanci iste podskupine, zloženi v kup. */
export function StackTile({ group, coins, missing }: Props) {
  const { owned, total } = useGroupProgress()(group);
  const shown = coins.filter((coin) => coin.hasImage).slice(0, SHOWN);
  return (
    <Link
      to={groupPath(group.id)}
      className={styles.stack}
      title={group.title}
      aria-label={`${group.title}, podskupina, imaš ${owned} od ${total}`}
      data-group={group.id}
    >
      {shown.map((coin) => (
        <CoinDisc
          key={coin.id}
          className={cx(styles.disc, shown.length === 2 && styles.pair)}
          src={officialPicture(coin)}
          official
          missing={missing}
          lazy
        />
      ))}
      <span className={styles.badges}>
        <GroupBadge owned={owned} total={total} />
      </span>
    </Link>
  );
}
