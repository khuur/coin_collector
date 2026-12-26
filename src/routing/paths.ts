export const HOME = '/';
export const CHECK = '/preveri';
export const COIN = '/kovanec/:id';
export const GROUP = '/skupina/:id';

export const coinPath = (id: string) => `/kovanec/${id}`;
export const groupPath = (id: string) => `/skupina/${id}`;

/** Kar potuje s povezavo na stran kovanca. */
export interface CoinLinkState {
  /** Vrstni red za listanje: seznam, s katerega si prišel. */
  trail?: string[];
  /** Prišel si s strani Preveri; candidates so drugi možni kovanci. */
  checked?: { candidates: string[] };
}
