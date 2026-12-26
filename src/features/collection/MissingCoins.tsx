import { Segmented } from '@/components/Segmented.tsx';
import { CoinGrid } from './CoinGrid.tsx';
import { CountryHeading } from './CountryHeading.tsx';
import styles from './MissingCoins.module.css';
import { SORT_ORDERS, type MissingSection, type SortOrder } from './missingSections.ts';

const WORTH_SORTING = 6;

interface Props {
  count: number;
  sections: MissingSection[];
  trail: string[];
  order: SortOrder;
  /** Znotraj ene države razvrstitev po državah ni smiselna. */
  canSortByCountry: boolean;
  onOrderChange: (order: SortOrder) => void;
}

export function MissingCoins({
  count,
  sections,
  trail,
  order,
  canSortByCountry,
  onOrderChange,
}: Props) {
  const orders = SORT_ORDERS.filter(({ value }) => value !== 'country' || canSortByCountry);
  return (
    <section aria-labelledby="missing">
      <div className={styles.header}>
        <h2 id="missing">
          Še iščem <span className={styles.count}>{count}</span>
        </h2>
        {count > WORTH_SORTING && (
          <Segmented
            label="Razvrsti"
            options={orders}
            value={orders.some(({ value }) => value === order) ? order : 'year'}
            onChange={onOrderChange}
          />
        )}
      </div>
      {sections.map(({ key, title, country, cells }) => (
        <section key={key}>
          {(title ?? country) && (
            <h3 className={styles.heading}>
              {country ? <CountryHeading country={country} /> : title}
            </h3>
          )}
          <CoinGrid cells={cells} trail={trail} missing />
        </section>
      ))}
    </section>
  );
}
