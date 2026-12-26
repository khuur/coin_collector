import type { CountryCode } from '@shared/catalog.ts';
import { Flag } from '@/components/Flag.tsx';
import { countryName } from '@/domain/countries.ts';
import { searchCoins } from '@/domain/search.ts';
import { useCollection } from './collectionContext.ts';
import styles from './CountryHeading.module.css';

export function CountryHeading({ country }: { country: CountryCode }) {
  const { isListed, owns } = useCollection();
  const coins = searchCoins('', country).filter(isListed);
  return (
    <>
      <Flag country={country} size={24} />
      {countryName(country)}
      <span className={styles.count}>
        {coins.filter(owns).length}/{coins.length}
      </span>
    </>
  );
}
