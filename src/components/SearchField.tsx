import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx.ts';
import { Icon } from './Icon.tsx';
import styles from './SearchField.module.css';

interface Props extends Omit<ComponentProps<'textarea'>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Enovrstično polje za iskanje. Je textarea, da ohrani vrstice prilepljenega odgovora;
 * Enter le skrije tipkovnico, ker se zadetki izpisujejo sproti.
 */
export function SearchField({ label, value, onChange, className, ...props }: Props) {
  return (
    <div className={cx(styles.field, className)}>
      <Icon name="search" className={styles.icon} />
      <textarea
        rows={1}
        aria-label={label}
        className={styles.input}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.blur();
        }}
        {...props}
      />
      {value && (
        <button
          type="button"
          aria-label="Počisti iskanje"
          className={styles.clear}
          onClick={() => onChange('')}
        >
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}
