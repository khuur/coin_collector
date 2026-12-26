import type { Coin } from '@shared/catalog.ts';
import { Meter } from '@/components/Meter.tsx';
import { describeTotal } from '@/domain/value.ts';
import { useCollection } from './collectionContext.ts';
import { ProgressCount } from './ProgressCount.tsx';
import styles from './CollectionProgress.module.css';

export function CollectionProgress({ owned, total }: { owned: Coin[]; total: number }) {
  const { itemOf } = useCollection();
  const value = describeTotal(owned.map((coin) => ({ coin, quantity: itemOf(coin)?.qty ?? 0 })));
  return (
    <div className={styles.progress} data-testid="progress">
      <ProgressCount owned={owned.length} total={total} />
      <Meter value={owned.length} max={total} />
      {owned.length > 0 && (
        <p className={styles.value} title="Od nominalne vrednosti do ocene za nerabljene kovance">
          vredno {value}
        </p>
      )}
    </div>
  );
}
