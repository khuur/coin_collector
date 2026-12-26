import type { Coin } from '@shared/catalog.ts';
import { rarerThanPercent } from '@/domain/rarity.ts';
import { describeValue, isSoughtAfter } from '@/domain/value.ts';
import styles from './CoinNumbers.module.css';
import type { CoinStory } from './coinStories.ts';
import { PriceLinks } from './PriceLinks.tsx';

const WORTH_MENTIONING = 50;

function valueNote(coin: Coin) {
  if (coin.mintage === null) return 'naklada ni znana';
  return isSoughtAfter(coin) ? 'ocena, zelo iskan' : 'ocena za nerabljenega';
}

interface Props {
  coin: Coin;
  pricePages: CoinStory['pricePages'];
}

/** Naklada, ocenjena vrednost in povezava do trenutne cene. */
export function CoinNumbers({ coin, pricePages }: Props) {
  const rarerThan = rarerThanPercent(coin);
  return (
    <div className={styles.card}>
      <dl className={styles.numbers}>
        <div>
          <dt className={styles.label}>Naklada</dt>
          <dd className={styles.number}>{coin.mintage?.toLocaleString('sl') ?? 'ni znana'}</dd>
          {rarerThan >= WORTH_MENTIONING && (
            <dd className={styles.note}>redkejši od {rarerThan} % drugih</dd>
          )}
        </div>
        <div>
          <dt className={styles.label}>Vrednost</dt>
          <dd className={styles.number}>{describeValue(coin)}</dd>
          <dd className={styles.note}>{valueNote(coin)}</dd>
        </div>
      </dl>
      <PriceLinks coin={coin} pages={pricePages} />
    </div>
  );
}
