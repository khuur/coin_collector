import { useParams } from 'react-router';
import { coinsOf, findGroup, type Coin, type CoinGroup } from '@shared/catalog.ts';
import { Flag } from '@/components/Flag.tsx';
import { Meter } from '@/components/Meter.tsx';
import { NotFoundPage } from '@/components/NotFoundPage.tsx';
import { Page } from '@/components/Page.tsx';
import { PageHeader } from '@/components/PageHeader.tsx';
import { compareCountries, countryName } from '@/domain/countries.ts';
import { CoinGrid } from '@/features/collection/CoinGrid.tsx';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { ProgressCount } from '@/features/collection/ProgressCount.tsx';
import { coinCells } from '@/features/collection/stacks.ts';
import { useGroupProgress } from '@/features/collection/useGroupProgress.ts';
import { useReturnToCoin } from '@/features/collection/useReturnToCoin.ts';
import styles from './GroupPage.module.css';

export function GroupPage() {
  const { id = '' } = useParams();
  const group = findGroup(id);
  return group ? <GroupDetails group={group} /> : <NotFoundPage />;
}

function GroupDetails({ group }: { group: CoinGroup }) {
  const { isListed } = useCollection();
  const { owned, total } = useGroupProgress()(group);
  const listRef = useReturnToCoin();
  const coins = coinsOf(group).filter(isListed);
  if (group.sameDesign) coins.sort((a, b) => compareCountries(a.country, b.country));

  return (
    <Page title={group.title} className={styles.page}>
      <PageHeader />
      <h1>{group.title}</h1>
      <GroupSummary group={group} coins={coins} />
      <div className={styles.progress} data-testid="progress">
        <ProgressCount owned={owned} total={total} />
        <Meter value={owned} max={total} />
      </div>
      <div ref={listRef}>
        <CoinGrid
          cells={coinCells(coins)}
          trail={coins.map((coin) => coin.id)}
          captionOf={(coin) => <GroupCaption coin={coin} sameDesign={group.sameDesign} />}
        />
      </div>
    </Page>
  );
}

function GroupSummary({ group, coins }: { group: CoinGroup; coins: Coin[] }) {
  const years = coins.map((coin) => coin.year);
  if (group.sameDesign) {
    return <p className={styles.summary}>Isti motiv v različnih državah, {years[0]}</p>;
  }
  const [{ country }] = coins;
  return (
    <p className={styles.summary}>
      <Flag country={country} /> {countryName(country)}, serija {Math.min(...years)}–
      {Math.max(...years)}
    </p>
  );
}

function GroupCaption({ coin, sameDesign }: { coin: Coin; sameDesign: boolean }) {
  if (!sameDesign) {
    return (
      <>
        <b>{coin.year}</b> {coin.title}
      </>
    );
  }
  return (
    <span className={styles.country}>
      <Flag country={coin.country} size={18} /> {countryName(coin.country)}
    </span>
  );
}
