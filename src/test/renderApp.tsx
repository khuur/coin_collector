import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { handle } from '../../server/api.ts';
import { memoryStore } from '../../server/memoryStore.ts';
import type { CollectionResponse } from '@shared/collection.ts';
import { App } from '@/app/App.tsx';
import { storage } from '@/lib/storage.ts';

const KEY = 'preizkusni-ključ';

interface Options {
  path?: string;
  /** Kovanci, ki so že v zbirki. */
  owned?: string[];
  loggedIn?: boolean;
}

/** Cela aplikacija s pravo logiko strežnika, le shramba je v pomnilniku. */
export async function renderApp({ path = '/', owned = [], loggedIn = true }: Options = {}) {
  const { open } = memoryStore();
  const server = {
    offline: false,
    /** Zahtevki počakajo nanj, kot na počasni povezavi. */
    ready: Promise.resolve(),
  };

  const request = (url: string, init?: RequestInit) =>
    handle(new Request(new URL(url, 'https://kovanci.test'), init), open);
  const headers = { authorization: `Bearer ${encodeURIComponent(KEY)}` };
  const collection = async () => {
    const response = await request('/api/collection', { headers });
    return ((await response.json()) as CollectionResponse).items;
  };
  for (const id of owned) {
    const body = JSON.stringify({ id, delta: 1 });
    await request('/api/collection', { method: 'POST', headers, body });
  }

  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    await server.ready;
    if (server.offline || !url.startsWith('/api/')) throw new TypeError('offline');
    return request(url, init);
  });
  if (loggedIn) {
    storage.set('kljuc', KEY);
    storage.set('zbirka', await collection());
  }
  history.replaceState(null, '', path);

  const user = userEvent.setup();
  render(<App />);
  return { user, server, collection };
}

/** Sporočilo na dnu zaslona. */
export const toast = (text: string | RegExp) =>
  screen.findByText(text, { selector: '[role=status]' });
