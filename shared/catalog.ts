import data from './catalog.json' with { type: 'json' };

export type CountryCode =
  | 'AD'
  | 'AT'
  | 'BE'
  | 'CY'
  | 'DE'
  | 'EE'
  | 'ES'
  | 'FI'
  | 'FR'
  | 'GR'
  | 'HR'
  | 'IE'
  | 'IT'
  | 'LT'
  | 'LU'
  | 'LV'
  | 'MC'
  | 'MT'
  | 'NL'
  | 'PT'
  | 'SI'
  | 'SK'
  | 'SM'
  | 'VA';

export interface Coin {
  id: string;
  country: CountryCode;
  year: number;
  title: string;
  /** Število izdanih kosov; null, če ni znano. */
  mintage: number | null;
  hasImage: boolean;
  /** Druga imena, po katerih kovanec najde iskanje. */
  keywords?: string;
}

/** Podskupina: isti motiv v več državah ali serija ene države skozi leta. */
export interface CoinGroup {
  id: string;
  title: string;
  sameDesign: boolean;
  coinIds: string[];
}

export const coins = data.coins as Coin[];
export const groups: CoinGroup[] = data.groups;

const coinsById = new Map(coins.map((coin) => [coin.id, coin]));
const groupsById = new Map(groups.map((group) => [group.id, group]));
const groupsByCoin = new Map(groups.flatMap((group) => group.coinIds.map((id) => [id, group])));

export const findCoin = (id: string) => coinsById.get(id);
export const findGroup = (id: string) => groupsById.get(id);
export const groupOf = (coin: Coin) => groupsByCoin.get(coin.id);
export const coinsOf = (group: CoinGroup) =>
  group.coinIds.map(findCoin).filter((coin) => coin !== undefined);
