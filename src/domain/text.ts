/** Brez strešic in velikih črk, da »Plečnik« najde tudi »plecnik«. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Ista beseda v drugem sklonu: Plečnik in Plečnika, Muster in Mustra. Številke se morajo ujemati v celoti. */
export function alike(a: string, b: string): boolean {
  if (a === b) return true;
  if (/^\d/.test(a) || /^\d/.test(b) || Math.abs(a.length - b.length) > 3) return false;
  const shorter = Math.min(a.length, b.length);
  let common = 0;
  while (common < shorter && a[common] === b[common]) common++;
  return common >= Math.max(4, shorter - 2);
}
