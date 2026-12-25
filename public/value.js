// Okvirna vrednost nerabljenega kovanca glede na naklado, državo in starost. To je naša ocena, ne cenik: trg določajo tudi motiv, ohranjenost in povpraševanje.
const SMALL = new Set(['AD', 'MC', 'SM', 'VA']); // izdaje malih držav gredo skoraj vse zbirateljem
// Kovanci, ki jih zbiralci iščejo precej bolj, kot bi sklepali po nakladi.
const WANTED = [
  [[60, 200], 'AD-2019-2 MT-2021-2'],
  [[15, 60], 'FI-2004-1 SI-2007-1 ES-2018-2 FI-2019-1 FR-2019-2 NL-2022-1'],
  [[8, 20], 'BE-2005-1 BE-2006-1 FI-2008-1 FI-2009-1 NL-2011-1 BE-2014-1 FR-2021-1 FR-2026-2'],
];
const wantedRange = id => WANTED.find(([, ids]) => ids.split(' ').includes(id))?.[0];
export const wanted = c => !!wantedRange(c.id);
export function range({ id, c, y, m }) { // [od, do] v evrih; do je null, če zgornje meje ni; brez naklade ni ocene
  if (m == null) return null;
  if (wanted({ id })) return wantedRange(id);
  if (m <= 25_000) return [250, null];
  if (m <= 150_000) return SMALL.has(c) ? y <= 2007 ? [50, 230] : [20, 110] : c === 'MT' ? [12, 70] : [8, 40];
  if (m <= 250_000) return [8, 20];
  if (c === 'BE' && y >= 2015) return [7, 18]; // večinoma le v karticah
  if (m <= 550_000) return [4, 12];
  if (m <= 5_000_000) return y <= 2012 ? [3.5, 9] : [3, 7];
  return y <= 2007 ? [3.5, 8] : [2.5, 6];
}
const eur = n => n.toLocaleString('sl', { maximumFractionDigits: 1 });
export const worth = c => { const r = range(c); return !r ? 'vsaj 2 €' : r[1] ? `približno ${eur(r[0])}–${eur(r[1])} €` : `več kot ${eur(r[0])} €`; };
// Cene več trgovcev, posodobljene vsak dan. page je naslov strani tega kovanca; brez njega odpremo seznam države.
const LIST = { AD: 'andorra', AT: 'austria', BE: 'belgium', CY: 'cyprus', DE: 'germany', EE: 'estonia', ES: 'spain', FI: 'finland', FR: 'france', GR: 'greece', HR: 'croatia', IE: 'ireland', IT: 'italy', LT: 'lithuania', LU: 'luxembourg', LV: 'latvia', MC: 'monaco', MT: 'malta', NL: 'netherlands', PT: 'portugal', SI: 'slovenia', SK: 'slovakia', SM: 'san-marino', VA: 'vatican' };
export const pricePage = (c, page) => 'https://www.euro-coins.tv/' + encodeURI(page || `${LIST[c.c]}-2-euro-commemorative-coins.php`);
