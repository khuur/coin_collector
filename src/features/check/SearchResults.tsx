import type { Coin } from '@shared/catalog.ts';
import { Notice } from '@/components/Notice.tsx';
import { CoinRow } from './CoinRow.tsx';
import styles from './SearchResults.module.css';

const SHOWN = 40;

interface Props {
  title?: string;
  coins: Coin[];
  /** Kovanci, ki jih ponudi stran kovanca, če izbrani ni pravi. */
  candidates?: string[];
}

export function SearchResults({ title, coins, candidates = [] }: Props) {
  if (!coins.length) return <Notice>Ni zadetkov.</Notice>;
  const hidden = coins.length - SHOWN;
  return (
    <section className={styles.results}>
      {title && <h2 className={styles.title}>{title}</h2>}
      <ul className={styles.list}>
        {coins.slice(0, SHOWN).map((coin) => (
          <li key={coin.id}>
            <CoinRow coin={coin} candidates={candidates} />
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className={styles.more}>Še {hidden}. Dopiši kakšno besedo.</p>}
    </section>
  );
}
