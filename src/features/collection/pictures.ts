import type { Coin } from '@shared/catalog.ts';

export const officialPicture = (coin: Coin) =>
  coin.hasImage ? `/official/${coin.id}.webp` : undefined;
export const largeOfficialPicture = (coin: Coin) =>
  coin.hasImage ? `/official/big/${coin.id}.webp` : undefined;
