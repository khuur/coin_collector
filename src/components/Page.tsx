import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import { cx } from '@/lib/cx.ts';
import { usePreviousLocation } from '@/routing/previousLocation.ts';
import styles from './Page.module.css';

interface Props {
  /** Naslov zavihka v brskalniku. */
  title?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Ogrodje strani. Ob prihodu dobi fokus, da bralnik zaslona in tipkovnica začneta na vrhu; pri listanju,
 * ko stran ostane ista, ga ne vzame gumbu.
 */
export function Page({ title, className, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const arrived = usePreviousLocation() !== null;
  const onShow = useEffectEvent(() => {
    if (arrived) ref.current?.focus({ preventScroll: true });
  });
  useEffect(() => onShow(), []);

  return (
    <main ref={ref} tabIndex={-1} className={cx(styles.page, className)}>
      <title>{title ? `${title} – Kovanci` : 'Kovanci'}</title>
      {children}
    </main>
  );
}
