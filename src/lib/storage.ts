import type { Items } from '@shared/collection.ts';

/** Kar si zapomni ta naprava. Imena so stalna, sicer bi se uporabniki morali znova prijaviti. */
interface Stored {
  kljuc: string;
  zbirka: Items;
  /** Razvrstitev manjkajočih kovancev. */
  red: string;
  /** Navodilo za Clauda je že kopirano. */
  navodilo: 1;
}

export const storage = {
  get<K extends keyof Stored>(name: K): Stored[K] | null {
    try {
      return JSON.parse(localStorage.getItem(name) ?? 'null') as Stored[K] | null;
    } catch {
      return null;
    }
  },
  set<K extends keyof Stored>(name: K, value: Stored[K]) {
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // Zasebno okno ali polna shramba: aplikacija deluje naprej, le zapomni si ne.
    }
  },
  remove(...names: (keyof Stored)[]) {
    try {
      for (const name of names) localStorage.removeItem(name);
    } catch {
      // Zasebno okno.
    }
  },
};
