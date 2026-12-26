import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx.ts';
import styles from './ExternalLink.module.css';

/** Povezava na drugo spletno stran, odpre se v novem zavihku. */
export function ExternalLink({ className, children, ...props }: ComponentProps<'a'>) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={cx(styles.link, className)} {...props}>
      {children}
    </a>
  );
}
