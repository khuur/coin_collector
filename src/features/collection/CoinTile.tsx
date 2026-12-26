import { ViewTransition, type ReactNode } from 'react';
import { Link } from 'react-router';
import { groupOf, type Coin } from '@shared/catalog.ts';
import { Icon } from '@/components/Icon.tsx';
import { fullName } from '@/domain/countries.ts';
import { cx } from '@/lib/cx.ts';
import { coinPath, type CoinLinkState } from '@/routing/paths.ts';
import { Badge, GroupBadge } from './Badge.tsx';
import { CoinDisc } from './CoinDisc.tsx';
import styles from './CoinTile.module.css';
import { useCollection } from './collectionContext.ts';
import { largeOfficialPicture, officialPicture } from './pictures.ts';
import { useGroupProgress } from './useGroupProgress.ts';

interface Props {
  coin: Coin;
  /** Vrstni red, po katerem se na strani kovanca lista naprej in nazaj. */
  trail: string[];
  /** Napis pod kovancem; v podskupini nadomesti oznako podskupine. */
  caption?: ReactNode;
}

export function CoinTile({ coin, trail, caption }: Props) {
  const { itemOf, ownPhotoOf } = useCollection();
  const progressOf = useGroupProgress();
  const item = itemOf(coin);
  const photo = ownPhotoOf(coin);
  const group = groupOf(coin);
  const quantity = item?.qty ?? 0;
  const name = fullName(coin);
  const label = [
    name,
    !item && 'še nimaš',
    photo && 's tvojo sliko',
    quantity > 1 && `kosov: ${quantity}`,
  ];

  return (
    <Link
      to={coinPath(coin.id)}
      state={{ trail } satisfies CoinLinkState}
      className={cx(styles.tile, !item && styles.missing)}
      title={name}
      aria-label={label.filter(Boolean).join(', ')}
      data-coin={coin.id}
    >
      <ViewTransition name={`coin-${coin.id}`} share="coin" default="none">
        <CoinDisc
          className={styles.disc}
          src={(item ? largeOfficialPicture(coin) : officialPicture(coin)) ?? photo}
          official={coin.hasImage}
          missing={!item}
          lazy
        >
          {coin.title}
        </CoinDisc>
      </ViewTransition>
      {photo && (
        <span className={styles.photo} title="Imaš svojo sliko">
          <Icon name="camera" />
        </span>
      )}
      {item && (
        <span className={styles.badges}>
          {group && !caption && <GroupBadge {...progressOf(group)} />}
          {quantity > 1 && <Badge>{quantity}×</Badge>}
        </span>
      )}
      {caption && <span className={styles.caption}>{caption}</span>}
    </Link>
  );
}
