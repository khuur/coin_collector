import type { CountryCode } from '@shared/catalog.ts';

const STARS = '2 ★ ★, šestkrat ponovljeno';
const STAR = '2 ★, šestkrat ponovljeno';

/** Napis na robu je pri vseh kovancih države enak; izjeme so zapisane pri kovancu. */
export const EDGE_INSCRIPTIONS: Record<CountryCode, string> = {
  AD: STARS,
  AT: '2 EURO ★★★, štirikrat ponovljeno',
  BE: STARS,
  CY: '2 ΕΥΡΩ 2 EURO, dvakrat ponovljeno',
  DE: 'EINIGKEIT UND RECHT UND FREIHEIT (enotnost in pravica in svoboda) in zvezni orel',
  EE: 'EESTI ○, dvakrat',
  ES: STARS,
  FI: 'SUOMI FINLAND in tri levje glave',
  FR: STARS,
  GR: 'ΕΛΛΗΝΙΚΗ ΔΗΜΟΚΡΑΤΙΑ ★ (Helenska republika)',
  HR: 'O LIJEPA O DRAGA O SLATKA SLOBODO (Ivan Gundulić, Dubravka)',
  IE: STARS,
  IT: STAR,
  LT: 'LAISVĖ ★ VIENYBĖ ★ GEROVĖ ★ (svoboda, enotnost, blaginja)',
  LU: STARS,
  LV: 'DIEVS ★ SVĒTĪ ★ LATVIJU ★ (Bog, blagoslovi Latvijo)',
  MC: STARS,
  MT: '2 ✠ ✠, šestkrat ponovljeno',
  NL: 'GOD ★ ZIJ ★ MET ★ ONS ★ (Bog z nami)',
  PT: 'sedem gradov in pet grbov',
  SI: 'SLOVENIJA •',
  SK: 'SLOVENSKÁ REPUBLIKA, dve zvezdi in lipov list',
  SM: STAR,
  VA: STAR,
};
