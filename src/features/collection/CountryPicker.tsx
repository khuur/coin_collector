import type { CountryCode } from '@shared/catalog.ts';
import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Flag } from '@/components/Flag.tsx';
import { Meter } from '@/components/Meter.tsx';
import { countries, countryName } from '@/domain/countries.ts';
import { searchCoins } from '@/domain/search.ts';
import { useCollection } from './collectionContext.ts';
import styles from './CountryPicker.module.css';

interface Props {
  value: CountryCode | null;
  onPick: (country: CountryCode | null) => void;
  onClose: () => void;
}

/** Vse države z zastavo in številom kovancev, ki jih imaš. */
export function CountryPicker({ value, onPick, onClose }: Props) {
  const { isListed, owns } = useCollection();
  return (
    <Dialog label="Izberi državo" onClose={onClose} className={styles.dialog}>
      <div className={styles.list}>
        {[null, ...countries].map((country) => {
          const coins = searchCoins('', country).filter(isListed);
          const owned = coins.filter(owns).length;
          return (
            <button
              key={country ?? 'all'}
              type="button"
              className={styles.country}
              aria-current={country === value ? 'true' : undefined}
              onClick={() => onPick(country)}
            >
              {country ? (
                <Flag country={country} size={30} />
              ) : (
                <span className={styles.all}>€</span>
              )}
              <span>
                <b className={styles.name}>{country ? countryName(country) : 'Vse države'}</b>
                <small className={styles.count}>
                  {owned}/{coins.length}
                </small>
              </span>
              <Meter value={owned} max={coins.length} className={styles.meter} />
            </button>
          );
        })}
      </div>
      <div className={styles.footer}>
        <Button variant="quiet" onClick={onClose}>
          Prekliči
        </Button>
      </div>
    </Dialog>
  );
}
