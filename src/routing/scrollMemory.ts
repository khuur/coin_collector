const PREFIX = 'pomik:';

/** Zapomni si, kako daleč je pomaknjena stran, da se ob vračanju odpre na istem mestu. */
export function rememberScroll(key: string) {
  try {
    sessionStorage.setItem(PREFIX + key, String(Math.round(scrollY)));
  } catch {
    // Zasebno okno: stran se odpre na vrhu.
  }
}

export function recallScroll(key: string): number {
  try {
    return Number(sessionStorage.getItem(PREFIX + key));
  } catch {
    return 0;
  }
}
