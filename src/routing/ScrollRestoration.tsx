import { useLayoutEffect } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { usePreviousLocation } from './previousLocation.ts';
import { recallScroll } from './scrollMemory.ts';

/** V drevesu mora biti pred stranjo, da lahko ta pomik še popravi. */
export function ScrollRestoration() {
  const { key, pathname } = useLocation();
  const samePage = usePreviousLocation()?.pathname === pathname;
  const action = useNavigationType();
  useLayoutEffect(() => {
    if (action === NavigationType.Replace && samePage) return; // spremenilo se je le stanje strani
    scrollTo(0, action === NavigationType.Pop ? recallScroll(key) : 0);
  }, [key, action, samePage]);
  return null;
}
