import { ViewTransition } from 'react';
import { Link } from 'react-router';
import type { Coin } from '@shared/catalog.ts';
import { Flag } from '@/components/Flag.tsx';
import { Icon } from '@/components/Icon.tsx';
import { placeOf } from '@/domain/countries.ts';
import { CoinDisc } from '@/features/collection/CoinDisc.tsx';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { officialPicture } from '@/features/collection/pictures.ts';
import { coinPath, type CoinLinkState } from '@/routing/paths.ts';
import styles from './CoinRow.module.css';

/** Zadetek na strani Preveri. */
export function CoinRow({ coin, candidates }: { coin: Coin; candidates: string[] }) {
  const { owns, ownPhotoOf } = useCollection();
  const state: CoinLinkState = { checked: { candidates } };
  return (
    <Link to={coinPath(coin.id)} state={state} className={styles.row} data-coin={coin.id}>
      <ViewTransition name={`coin-${coin.id}`} share="coin" default="none">
        <CoinDisc
          className={styles.disc}
          src={officialPicture(coin) ?? ownPhotoOf(coin)}
          official={coin.hasImage}
          lazy
        >
          {coin.country}
        </CoinDisc>
      </ViewTransition>
      <span className={styles.name}>
        <b className={styles.title}>{coin.title}</b>
        <small className={styles.place}>
          <Flag country={coin.country} size={17} />
          {placeOf(coin)}
        </small>
      </span>
      {owns(coin) ? (
        <span className={styles.owned}>
          <Icon name="check" />
          Imaš
        </span>
      ) : (
        <Icon name="right" className={styles.arrow} />
      )}
    </Link>
  );
}
