// Okvirna vrednost nerabljenega kovanca glede na naklado. To je naša ocena, ne cenik: trg določajo tudi motiv, ohranjenost in povpraševanje.
const SMALL = new Set(['AD', 'MC', 'MT', 'SM', 'VA']); // izdaje malih držav gredo skoraj vse zbirateljem
export function range({ c, y, m }) { // [od, do] v evrih; do je null, če zgornje meje ni; brez naklade ni ocene
  if (m == null) return null;
  if (m <= 25_000) return [250, null];
  if (m <= 150_000) return !SMALL.has(c) ? [10, 50] : y <= 2007 ? [40, 220] : [20, 100];
  if (m <= 500_000) return [3, 30];
  if (c === 'BE' && m <= 5_000_000) return [3, 12]; // od 2016 večinoma v karticah
  if (m <= 1_500_000) return [3, 7];
  return m <= 5_000_000 ? [2.5, 5] : [2, 4];
}
const eur = n => n.toLocaleString('sl', { maximumFractionDigits: 1 });
export const worth = c => { const r = range(c); return !r ? 'vsaj 2 €' : r[1] ? `približno ${eur(r[0])}–${eur(r[1])} €` : `več kot ${eur(r[0])} €`; };
const PAGE = { AD: 'andorra', AT: 'austria', BE: 'belgium', CY: 'cyprus', DE: 'germany', EE: 'estonia', ES: 'spain', FI: 'finland', FR: 'france', GR: 'greece', HR: 'croatia', IE: 'ireland', IT: 'italy', LT: 'lithuania', LU: 'luxembourg', LV: 'latvia', MC: 'monaco', MT: 'malta', NL: 'netherlands', PT: 'portugal', SI: 'slovenia', SK: 'slovakia', SM: 'san-marino', VA: 'vatican' };
export const pricePage = c => `https://www.euro-coins.tv/${PAGE[c.c]}-2-euro-commemorative-coins.php`; // cene trgovcev, posodobljene vsak dan
