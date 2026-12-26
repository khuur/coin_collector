import { useState, type ReactNode } from 'react';
import { largePhotos } from '@/features/photo/largePhotos.ts';
import { storage } from '@/lib/storage.ts';
import { HOME } from '@/routing/paths.ts';
import { LoginPage } from './LoginPage.tsx';
import { SessionContext } from './sessionContext.ts';

/** Brez ključa pokaže prijavo, z njim aplikacijo. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState(() => storage.get('kljuc'));

  if (!key) return <LoginPage onOpen={setKey} />;

  const close = () => {
    storage.remove('kljuc', 'zbirka');
    largePhotos.clear();
    history.replaceState(null, '', HOME); // nova zbirka se začne na prvi strani, brez iskanja
    setKey(null);
  };
  return <SessionContext value={{ key, close }}>{children}</SessionContext>;
}
