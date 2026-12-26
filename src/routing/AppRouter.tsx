import { startTransition, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  createPath,
  NavigationType,
  parsePath,
  Router,
  type Location,
  type Navigator,
  type To,
} from 'react-router';
import { newKey, readHistory, updateHistory, writeHistory } from './browserHistory.ts';
import { PreviousLocation } from './previousLocation.ts';
import { rememberScroll } from './scrollMemory.ts';

interface Entry {
  location: Location;
  action: NavigationType;
  previous: Location | null;
}

const hrefOf = (to: To) => (typeof to === 'string' ? to : createPath(to));

function currentLocation(): Location {
  const { pathname, search, hash } = window.location;
  // Nov obisk dobi svoj ključ, da ne podeduje pomika prejšnjega.
  if (!readHistory().key) updateHistory({ key: newKey(), idx: 0 });
  const { usr = null, key = '' } = readHistory();
  return { pathname, search, hash, state: usr, key, mask: undefined };
}

/**
 * Usmerjevalnik, ki za razliko od BrowserRouter animira tudi vračanje: React prehode, sprožene neposredno
 * iz dogodka popstate, izriše brez animacije, zato jih začnemo po njem. Če je prehod že pokazal brskalnik
 * (poteg z roba na iPhonu), ga ne ponovimo.
 */
export function AppRouter({ children }: { children: ReactNode }) {
  const [{ location, action, previous }, setEntry] = useState<Entry>(() => ({
    location: currentLocation(),
    action: NavigationType.Pop,
    previous: null,
  }));
  const shownKey = useRef(location.key);

  const show = (nextAction: NavigationType) => {
    const next = currentLocation();
    rememberScroll(shownKey.current);
    shownKey.current = next.key;
    setEntry((shown) => ({ location: next, action: nextAction, previous: shown.location }));
  };

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (event.hasUAVisualTransition) show(NavigationType.Pop);
      else setTimeout(() => startTransition(() => show(NavigationType.Pop)));
    };
    const onPageHide = () => rememberScroll(shownKey.current);
    history.scrollRestoration = 'manual';
    addEventListener('popstate', onPopState);
    addEventListener('pagehide', onPageHide);
    return () => {
      removeEventListener('popstate', onPopState);
      removeEventListener('pagehide', onPageHide);
    };
  }, []);

  const navigator: Navigator = {
    createHref: hrefOf,
    encodeLocation: (to) => ({
      pathname: '/',
      search: '',
      hash: '',
      ...(typeof to === 'string' ? parsePath(to) : to),
    }),
    push(to, state) {
      writeHistory('push', hrefOf(to), state);
      startTransition(() => show(NavigationType.Push));
    },
    replace(to, state) {
      writeHistory('replace', hrefOf(to), state);
      startTransition(() => show(NavigationType.Replace));
    },
    go: (delta) => history.go(delta),
  };

  return (
    <PreviousLocation value={previous}>
      <Router location={location} navigationType={action} navigator={navigator}>
        {children}
      </Router>
    </PreviousLocation>
  );
}
