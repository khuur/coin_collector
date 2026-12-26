import { useEffectEvent, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { cx } from '@/lib/cx.ts';
import styles from './Dialog.module.css';

interface Props {
  label: string;
  /** Brez onClose okna ni mogoče zapreti, npr. med uvozom. */
  onClose?: () => void;
  className?: string;
  /** sheet: list z dna zaslona, na računalniku okno; bare: brez oblike. */
  variant?: 'sheet' | 'bare';
  children: ReactNode;
}

/** Modalno okno. Odprto je, dokler je v drevesu; gumb za nazaj ga zapre. */
export function Dialog({ label, onClose, className, variant = 'sheet', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Zapre se, preden ga React odstrani, da brskalnik vrne fokus gumbu, ki ga je odprl.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.focus(); // sicer bi bil ob odprtju označen prvi gumb
    return () => dialog?.close();
  }, []);

  const onBack = useEffectEvent(() => onClose?.());
  useLayoutEffect(() => {
    const listener = () => onBack();
    addEventListener('popstate', listener);
    return () => removeEventListener('popstate', listener);
  }, []);

  const closeOnBackdrop = (event: MouseEvent) => {
    if (event.target === event.currentTarget) onClose?.();
  };

  return (
    // Tipka Esc in gumb za zapiranje opravita isto kot dotik ob oknu.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog
      ref={ref}
      aria-label={label}
      className={cx(variant === 'sheet' && styles.sheet, className)}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return; // preklicana izbira datoteke
        event.preventDefault();
        onClose?.();
      }}
      onClick={closeOnBackdrop}
    >
      {variant === 'sheet' ? <div className={styles.content}>{children}</div> : children}
    </dialog>
  );
}
