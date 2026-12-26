import { useState } from 'react';
import type { CountryCode } from '@shared/catalog.ts';
import { Notice } from '@/components/Notice.tsx';
import { Page } from '@/components/Page.tsx';
import { SearchField } from '@/components/SearchField.tsx';
import { searchCoins } from '@/domain/search.ts';
import { storage } from '@/lib/storage.ts';
import { useHistoryState } from '@/routing/useHistoryState.ts';
import { CoinGrid } from './CoinGrid.tsx';
import { useCollection } from './collectionContext.ts';
import { CollectionMenu } from './CollectionMenu.tsx';
import { CollectionProgress } from './CollectionProgress.tsx';
import { CountryFilter } from './CountryFilter.tsx';
import styles from './HomePage.module.css';
import { MissingCoins } from './MissingCoins.tsx';
import { isSortOrder, missingSections, type SortOrder } from './missingSections.ts';
import { coinIdsIn, stackCells } from './stacks.ts';
import { useReturnToCoin } from './useReturnToCoin.ts';

/** Oznake, ki jih je na napravo zapisala prejšnja različica aplikacije. */
const OLD_ORDERS: Partial<Record<string, SortOrder>> = { y: 'year', c: 'country', m: 'rarity' };

const savedOrder = (): SortOrder => {
  const order = storage.get('red') ?? '';
  return isSortOrder(order) ? order : (OLD_ORDERS[order] ?? 'year');
};

export function HomePage() {
  const { owns, isListed } = useCollection();
  const [query, setQuery] = useHistoryState('query', '');
  const [country, setCountry] = useHistoryState<CountryCode | null>('country', null);
  const [order, setOrder] = useState(savedOrder);
  const listRef = useReturnToCoin();

  const found = searchCoins(query, country).filter(isListed);
  const owned = found.filter(owns);
  const missing = found.filter((coin) => !owns(coin));
  const isFiltered = query.trim() !== '' || country !== null;

  const ownedCells = stackCells(owned, true);
  const sections = missingSections(missing, { order, country, isFiltered });
  const trail = coinIdsIn([...ownedCells, ...sections.flatMap((section) => section.cells)]);

  const changeOrder = (next: SortOrder) => {
    storage.set('red', next);
    setOrder(next);
  };

  return (
    <Page>
      <header className={styles.header}>
        <h1>Moja zbirka</h1>
        <CollectionMenu />
      </header>
      <CollectionProgress owned={owned} total={found.length} />
      <div className={styles.filters}>
        <SearchField label="Išči po zbirki" placeholder="Išči" value={query} onChange={setQuery} />
        <CountryFilter
          value={country}
          onChange={(next) => {
            setCountry(next);
            scrollTo(0, 0);
          }}
        />
      </div>
      <div ref={listRef}>
        {!found.length && <Notice>Ni zadetkov.</Notice>}
        {owned.length > 0 && <CoinGrid cells={ownedCells} trail={trail} />}
        {!owned.length && !isFiltered && <Notice>Tapni kovanec, ki ga imaš, in ga dodaj.</Notice>}
        {missing.length > 0 && (
          <MissingCoins
            count={missing.length}
            sections={sections}
            trail={trail}
            order={order}
            canSortByCountry={country === null}
            onOrderChange={changeOrder}
          />
        )}
      </div>
    </Page>
  );
}
