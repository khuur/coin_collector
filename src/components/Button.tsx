import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx.ts';
import styles from './Button.module.css';

interface Props extends ComponentProps<'button'> {
  /** go: dodajanje v zbirko; quiet: stransko dejanje. */
  variant?: 'primary' | 'go' | 'quiet';
}

export function Button({ variant = 'primary', className, ...props }: Props) {
  return (
    <button type="button" className={cx(styles.button, styles[variant], className)} {...props} />
  );
}
