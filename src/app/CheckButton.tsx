import { Link } from 'react-router';
import { Icon } from '@/components/Icon.tsx';
import { cx } from '@/lib/cx.ts';
import { useScrolledPast } from '@/lib/useScrolledPast.ts';
import styles from './CheckButton.module.css';
import { CHECK } from '@/routing/paths.ts';

/** Glavno dejanje, vedno v spodnjem desnem kotu. Med branjem o kovancu ostane le znak, da ne prekriva besedila. */
export function CheckButton({ collapsible }: { collapsible: boolean }) {
  const collapsed = useScrolledPast(160) && collapsible;
  return (
    <Link
      to={CHECK}
      aria-label="Preveri kovanec"
      className={cx(
        styles.button,
        collapsible && styles.collapsible,
        collapsed && styles.collapsed,
      )}
    >
      <Icon name="verify" />
      <span className={styles.label}>Preveri</span>
    </Link>
  );
}
