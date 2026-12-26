import { useSyncExternalStore } from 'react';

const subscribe = (notify: () => void) => {
  addEventListener('scroll', notify, { passive: true });
  return () => removeEventListener('scroll', notify);
};

export const useScrolledPast = (distance: number) =>
  useSyncExternalStore(subscribe, () => scrollY > distance);
