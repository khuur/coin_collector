import { useState } from 'react';
import { useLocation } from 'react-router';
import { readHistory, updateHistory } from './browserHistory.ts';

type PageState = Record<string, unknown> | null;

/**
 * Stanje strani, ki preživi vračanje in osvežitev, ker je zapisano v zgodovini brskalnika.
 * Sprememba ne sproži navigacije.
 */
export function useHistoryState<T>(name: string, initial: T) {
  const { state } = useLocation() as { state: PageState };
  const [value, setValue] = useState(() => (state && name in state ? (state[name] as T) : initial));

  const update = (next: T) => {
    setValue(next);
    updateHistory({ usr: { ...(readHistory().usr as PageState), [name]: next } });
  };
  return [value, update] as const;
}
