import type { Coin } from '@shared/catalog.ts';
import { ExternalLink } from '@/components/ExternalLink.tsx';
import type { CoinStory } from './coinStories.ts';
import styles from './PriceLinks.module.css';
import { priceLinksFor } from './pricePages.ts';

interface Props {
  coin: Coin;
  pages: CoinStory['pricePages'];
}

export function PriceLinks({ coin, pages }: Props) {
  const links = priceLinksFor(coin, pages);
  if (links.length === 1) {
    return (
      <div className={styles.prices} data-testid="prices">
        <ExternalLink href={links[0].url} className={styles.link}>
          Preveri trenutno ceno
        </ExternalLink>
      </div>
    );
  }
  return (
    <div className={styles.prices} data-testid="prices">
      <p className={styles.question}>Preveri trenutno ceno: katera črka je na kovancu?</p>
      <div className={styles.mints}>
        {links.map(
          ({ url, mint }) =>
            mint && (
              <ExternalLink
                key={mint.letter}
                href={url}
                className={styles.mint}
                aria-label={`Cena kovanca s črko ${mint.letter}, ${mint.city}`}
              >
                {mint.letter}
              </ExternalLink>
            ),
        )}
      </div>
    </div>
  );
}
