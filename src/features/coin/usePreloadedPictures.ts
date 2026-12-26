import { useEffect } from 'react';
import type { Coin } from '@shared/catalog.ts';
import { largeOfficialPicture } from '@/features/collection/pictures.ts';

/** Sliki sosednjih kovancev naloži vnaprej, da je listanje gladko. */
export function usePreloadedPictures(previous: Coin | undefined, next: Coin | undefined) {
  useEffect(() => {
    for (const coin of [previous, next]) {
      const src = coin && largeOfficialPicture(coin);
      if (src) new Image().src = src;
    }
  }, [previous, next]);
}
