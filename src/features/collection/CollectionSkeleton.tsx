import styles from './CollectionSkeleton.module.css';

/** Prvo nalaganje na novi napravi. */
export function CollectionSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Nalagam zbirko">
      <div className={styles.title} />
      <div className={styles.grid}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className={styles.coin} />
        ))}
      </div>
    </main>
  );
}
