import { createContext, use } from 'react';

export interface Session {
  /** Ključ, s katerim se odpre zbirka. */
  key: string;
  /** Pozabi ključ na tej napravi. Zbirka ostane na strežniku. */
  close: () => void;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession potrebuje SessionProvider.');
  return session;
}
