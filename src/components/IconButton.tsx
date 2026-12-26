import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx.ts';
import { Icon, type IconName } from './Icon.tsx';
import styles from './IconButton.module.css';

interface Props extends Omit<ComponentProps<'button'>, 'children'> {
  icon: IconName;
  label: string;
  /** Napis je viden na širokih zaslonih. */
  showLabel?: boolean;
}

export function IconButton({ icon, label, showLabel = false, className, ...props }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(styles.button, showLabel && styles.labelled, className)}
      {...props}
    >
      <Icon name={icon} />
      {showLabel && <span className={styles.label}>{label}</span>}
    </button>
  );
}
