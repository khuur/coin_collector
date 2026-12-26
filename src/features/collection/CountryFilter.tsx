import { useState } from 'react';
import type { CountryCode } from '@shared/catalog.ts';
import { Flag } from '@/components/Flag.tsx';
import { Icon } from '@/components/Icon.tsx';
import { countryName } from '@/domain/countries.ts';
import styles from './CountryFilter.module.css';
import { CountryPicker } from './CountryPicker.tsx';

interface Props {
  value: CountryCode | null;
  onChange: (country: CountryCode | null) => void;
}

export function CountryFilter({ value, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const name = value ? countryName(value) : 'Vse države';
  return (
    <>
      <button
        type="button"
        className={styles.button}
        aria-haspopup="dialog"
        aria-label={`Država: ${name}`}
        onClick={() => setIsOpen(true)}
      >
        {value && <Flag country={value} />}
        <span className={styles.name}>{name}</span>
        <Icon name="down" className={styles.arrow} />
      </button>
      {isOpen && (
        <CountryPicker
          value={value}
          onClose={() => setIsOpen(false)}
          onPick={(country) => {
            setIsOpen(false);
            onChange(country);
          }}
        />
      )}
    </>
  );
}
