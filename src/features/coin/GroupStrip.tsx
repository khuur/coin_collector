import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { coinsOf, type Coin, type CoinGroup } from '@shared/catalog.ts';
import { Icon } from '@/components/Icon.tsx';
import { countryName, fullName } from '@/domain/countries.ts';
import { CoinDisc } from '@/features/collection/CoinDisc.tsx';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { officialPicture } from '@/features/collection/pictures.ts';
import { useGroupProgress } from '@/features/collection/useGroupProgress.ts';
import { coinPath, groupPath, type CoinLinkState } from '@/routing/paths.ts';
import styles from './GroupStrip.module.css';

/** Drugi kovanci iste podskupine. */
export function GroupStrip({ group, current }: { group: CoinGroup; current: Coin }) {
  const { isListed, owns, ownPhotoOf } = useCollection();
  const { owned, total } = useGroupProgress()(group);
  const stripRef = useRef<HTMLDivElement>(null);
  const coins = coinsOf(group).filter(isListed);
  const state: CoinLinkState = { trail: coins.map((coin) => coin.id) };

  // Trenutni kovanec je na sredini traku.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const item = strip?.querySelector<HTMLElement>('[aria-current]');
    if (!strip || !item) return;
    strip.scrollLeft =
      item.offsetLeft - strip.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2;
  }, []);

  return (
    <section className={styles.card} aria-label="Podskupina">
      <Link to={groupPath(group.id)} className={styles.header}>
        <span className={styles.name}>
          <b className={styles.title}>{group.title}</b>
          <small className={styles.kind}>
            {group.sameDesign ? 'Isti motiv v drugih državah' : 'Serija'}
          </small>
        </span>
        <span className={styles.progress}>
          {owned}/{total}
          <Icon name="right" />
        </span>
      </Link>
      <div ref={stripRef} className={styles.strip} data-scrolls-sideways>
        {coins.map((coin) => (
          <Link
            key={coin.id}
            to={coinPath(coin.id)}
            state={state}
            replace
            className={styles.coin}
            aria-current={coin === current ? 'true' : undefined}
            title={fullName(coin)}
            aria-label={owns(coin) ? fullName(coin) : `${fullName(coin)} (še nimaš)`}
          >
            <CoinDisc
              className={styles.disc}
              src={officialPicture(coin) ?? ownPhotoOf(coin)}
              official={coin.hasImage}
              missing={!owns(coin)}
              lazy
            />
            <small className={styles.label}>
              {group.sameDesign ? countryName(coin.country) : coin.year}
            </small>
          </Link>
        ))}
      </div>
    </section>
  );
}
