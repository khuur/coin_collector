import type { ReactNode } from 'react';
import styles from './Notice.module.css';

/** Sporočilo namesto vsebine: ni zadetkov, prazna zbirka, napaka. */
export function Notice({ children }: { children: ReactNode }) {
  return <div className={styles.notice}>{children}</div>;
}
