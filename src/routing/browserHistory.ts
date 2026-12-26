/** Zapis v zgodovini brskalnika. Imena polj so ista, kot jih uporablja React Router. */
interface HistoryState {
  usr?: unknown;
  key?: string;
  idx?: number;
}

export const readHistory = () => (history.state ?? {}) as HistoryState;

// crypto.randomUUID na domačem strežniku brez HTTPS ne obstaja.
export const newKey = () => Math.random().toString(36).slice(2, 10);

export function writeHistory(action: 'push' | 'replace', href: string, usr: unknown) {
  const index = readHistory().idx ?? 0;
  if (action === 'push') history.pushState({ usr, key: newKey(), idx: index + 1 }, '', href);
  else history.replaceState({ usr, key: newKey(), idx: index }, '', href);
}

/** Dopolni zapis trenutne strani brez navigacije. */
export function updateHistory(changes: HistoryState) {
  try {
    history.replaceState({ ...readHistory(), ...changes }, '');
  } catch {
    // Safari omejuje število sprememb v kratkem času: stanje se zapiše ob naslednji.
  }
}

/** Ključ odprte strani. Po čakanju na strežnik ali animacijo pove, ali si še na isti. */
export const pageKey = () => readHistory().key;

export const canGoBack = () => (readHistory().idx ?? 0) > 0;
