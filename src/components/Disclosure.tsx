import type { ReactNode } from 'react';
import styles from './Disclosure.module.css';

interface Props {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Naslov, ki ob dotiku razpre vsebino. */
export function Disclosure({ title, defaultOpen, children }: Props) {
  return (
    <details className={styles.disclosure} open={defaultOpen}>
      <summary className={styles.title}>{title}</summary>
      <div className={styles.content}>{children}</div>
    </details>
  );
}
