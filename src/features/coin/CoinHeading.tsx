import type { Coin } from '@shared/catalog.ts';
import { Flag } from '@/components/Flag.tsx';
import { placeOf } from '@/domain/countries.ts';
import { RARITY_LABEL, rarityOf } from '@/domain/rarity.ts';
import styles from './CoinHeading.module.css';

export function CoinHeading({ coin }: { coin: Coin }) {
  const rarity = RARITY_LABEL[rarityOf(coin)];
  return (
    <div className={styles.heading}>
      <h1>{coin.title}</h1>
      <p className={styles.place}>
        <Flag country={coin.country} />
        {placeOf(coin)}
        {rarity && <span className={styles.rarity}>{rarity}</span>}
      </p>
    </div>
  );
}
