import type { ReactNode } from 'react';
import { Icon } from '@/components/Icon.tsx';
import styles from './Badge.module.css';

export function Badge({ children }: { children: ReactNode }) {
  return <span className={styles.badge}>{children}</span>;
}

/** Koliko kovancev podskupine imaš, npr. 3/19. */
export function GroupBadge({ owned, total }: { owned: number; total: number }) {
  return (
    <Badge>
      <Icon name="group" />
      {owned}/{total}
    </Badge>
  );
}
