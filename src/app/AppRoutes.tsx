import { Activity, useState } from 'react';
import { matchPath, Route, Routes, useLocation } from 'react-router';
import { NotFoundPage } from '@/components/NotFoundPage.tsx';
import { CheckPage } from '@/features/check/CheckPage.tsx';
import { CoinPage } from '@/features/coin/CoinPage.tsx';
import { HomePage } from '@/features/collection/HomePage.tsx';
import { GroupPage } from '@/features/group/GroupPage.tsx';
import { CHECK, COIN, GROUP, HOME } from '@/routing/paths.ts';
import { ScrollRestoration } from '@/routing/ScrollRestoration.tsx';
import { CheckButton } from './CheckButton.tsx';

export function AppRoutes() {
  const { pathname, key } = useLocation();
  const isHome = pathname === HOME;
  const isCoin = matchPath(COIN, pathname) !== null;
  // Drug obisk začetne strani (ne vrnitev nanjo) ima svoje iskanje, zato dobi nov ključ.
  const [homeKey, setHomeKey] = useState(isHome ? key : null);
  if (isHome && homeKey !== key) setHomeKey(key);

  return (
    <>
      <ScrollRestoration />
      {/* Zbirka s 600 kovanci ostane pripravljena v ozadju, da je vrnitev nanjo takojšnja. */}
      {homeKey !== null && (
        <Activity mode={isHome ? 'visible' : 'hidden'}>
          <HomePage key={homeKey} />
        </Activity>
      )}
      <Routes>
        <Route path={HOME} element={null} />
        <Route path={COIN} element={<CoinPage />} />
        <Route path={GROUP} element={<GroupPage />} />
        <Route path={CHECK} element={<CheckPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {pathname !== CHECK && <CheckButton collapsible={isCoin} />}
    </>
  );
}
