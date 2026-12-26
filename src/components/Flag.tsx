import type { CountryCode } from '@shared/catalog.ts';
import styles from './Flag.module.css';

/** Ime države vedno stoji ob zastavi, zato ta nima nadomestnega besedila. */
export function Flag({ country, size = 20 }: { country: CountryCode; size?: number }) {
  return (
    <img alt="" className={styles.flag} src={`/flags/${country}.svg`} width={size} height={size} />
  );
}
