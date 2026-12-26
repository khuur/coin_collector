import { useEffect, useState } from 'react';

/** Podatki, ki se naložijo enkrat in si jih stran zapomni do zaprtja. */
export interface Resource<T> {
  peek: (key: string) => T | undefined;
  load: (key: string) => Promise<T>;
  remember: (key: string, value: T) => void;
  clear: () => void;
}

export function createResource<T>(fetcher: (key: string) => Promise<T>): Resource<T> {
  const values = new Map<string, T>();
  const loading = new Map<string, Promise<T>>();
  const remember = (key: string, value: T) => void values.set(key, value);
  return {
    peek: (key) => values.get(key),
    async load(key) {
      const known = values.get(key);
      if (known !== undefined) return known;
      let request = loading.get(key);
      if (!request) {
        request = fetcher(key).finally(() => loading.delete(key));
        loading.set(key, request);
      }
      const value = await request;
      remember(key, value);
      return value;
    },
    remember,
    clear: () => values.clear(),
  };
}

interface Result<T> {
  key: string;
  data?: T;
  failed: boolean;
}

/** key null: ni kaj naložiti. */
export function useResource<T>(resource: Resource<T>, key: string | null) {
  const [result, setResult] = useState<Result<T> | null>(null);

  useEffect(() => {
    if (key === null) return;
    let current = true;
    const load = () => {
      resource.load(key).then(
        (data) => current && setResult({ key, data, failed: false }),
        () => current && setResult({ key, failed: true }),
      );
    };
    load();
    addEventListener('online', load); // kar brez interneta ni uspelo; že naložene podatke dobi iz spomina
    return () => {
      current = false;
      removeEventListener('online', load);
    };
  }, [resource, key]);

  if (key === null) return { data: undefined, failed: false };
  return result?.key === key ? result : { data: resource.peek(key), failed: false };
}
