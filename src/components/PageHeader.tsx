import type { ReactNode } from 'react';
import { useGoBack } from '@/routing/useGoBack.ts';
import { IconButton } from './IconButton.tsx';
import styles from './PageHeader.module.css';

/** Vrstica z gumbom za nazaj na vrhu vseh strani razen začetne. */
export function PageHeader({ title, children }: { title?: string; children?: ReactNode }) {
  const goBack = useGoBack();
  return (
    <header className={styles.header}>
      <IconButton icon="back" label="Nazaj" className={styles.back} onClick={goBack} />
      {title && <h1 className={styles.title}>{title}</h1>}
      {children && <div className={styles.actions}>{children}</div>}
    </header>
  );
}
