import styles from './ProgressCount.module.css';

export function ProgressCount({ owned, total }: { owned: number; total: number }) {
  return (
    <p className={styles.count}>
      <b className={styles.owned}>{owned}</b> od {total}
    </p>
  );
}
