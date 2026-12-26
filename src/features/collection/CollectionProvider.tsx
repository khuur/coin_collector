import { useEffect, useEffectEvent, useReducer, useRef, type ReactNode } from 'react';
import type { CollectionResponse } from '@shared/collection.ts';
import { Button } from '@/components/Button.tsx';
import { Notice } from '@/components/Notice.tsx';
import { useToast } from '@/components/toast.ts';
import { largePhotoKey, largePhotos } from '@/features/photo/largePhotos.ts';
import { useSession } from '@/features/session/sessionContext.ts';
import { api, isOffline, isUnauthorized, messageOf } from '@/lib/api.ts';
import { storage } from '@/lib/storage.ts';
import { CollectionContext, type Collection } from './collectionContext.ts';
import { collectionReducer, visibleItems } from './collectionReducer.ts';
import { CollectionSkeleton } from './CollectionSkeleton.tsx';
import { ownPhotosOf } from './ownPhotos.ts';

const RESYNC_AFTER = 60_000;
const today = () => new Date().toLocaleDateString('sv');

/** Najprej pokaže zbirko, shranjeno na napravi, potem jo v ozadju uskladi s strežnikom. */
export function CollectionProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  const toast = useToast();
  const [state, dispatch] = useReducer(collectionReducer, null, () => ({
    confirmed: storage.get('zbirka'),
    pending: [],
    error: null,
  }));
  const { confirmed, error } = state;
  const lastSync = useRef(0);
  const changes = useRef(0); // odgovor, ki je starejši od zadnje spremembe, je že zastarel
  const inFlight = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (confirmed) storage.set('zbirka', confirmed);
  }, [confirmed]);

  const sync = async ({ quiet = false } = {}) => {
    const before = changes.current;
    try {
      const { items } = await api.collection(session.key);
      lastSync.current = Date.now();
      if (before === changes.current && !inFlight.current) dispatch({ type: 'loaded', items });
    } catch (reason) {
      if (isUnauthorized(reason)) session.close();
      else if (!confirmed) dispatch({ type: 'loadFailed', message: messageOf(reason) });
      else if (!quiet)
        toast(
          isOffline(reason) ? 'Brez interneta: prikazana je shranjena zbirka.' : messageOf(reason),
        );
    }
  };

  const syncOnStart = useEffectEvent(() => void sync());
  const syncWhenVisible = useEffectEvent(() => {
    if (!document.hidden && Date.now() - lastSync.current > RESYNC_AFTER)
      void sync({ quiet: true });
  });
  useEffect(() => {
    const onVisibilityChange = () => syncWhenVisible();
    syncOnStart();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  if (!confirmed) {
    if (!error) return <CollectionSkeleton />;
    return (
      <Notice>
        <p>{error}</p>
        <div>
          <Button variant="quiet" onClick={() => void sync()}>
            Poskusi znova
          </Button>
        </div>
      </Notice>
    );
  }

  /** Spremembe gredo na strežnik druga za drugo, v istem vrstnem redu kot na zaslonu. */
  const send = async (request: () => Promise<CollectionResponse>) => {
    changes.current++;
    inFlight.current++;
    const job = queue.current.then(request, request);
    queue.current = job;
    try {
      return (await job).items;
    } finally {
      changes.current++;
      inFlight.current--;
    }
  };

  const items = visibleItems(state, today());
  const collection: Collection = {
    items,
    itemOf: (coin) => items[coin.id],
    owns: (coin) => items[coin.id] !== undefined,
    ownPhotoOf: ownPhotosOf(items),
    isListed: (coin) => coin.hasImage || items[coin.id] !== undefined,
    async changeQuantity(coin, delta) {
      const id = changes.current;
      dispatch({ type: 'changed', change: { id, coinId: coin.id, delta } });
      try {
        const next = await send(() => api.changeQuantity(session.key, coin.id, delta));
        dispatch({ type: 'confirmed', id, items: next });
      } catch (reason) {
        dispatch({ type: 'rejected', id });
        void sync({ quiet: true }); // odgovor se je morda izgubil, sprememba pa je shranjena
        throw reason;
      }
    },
    async savePhoto(coin, files) {
      const next = await send(() => api.savePhoto(session.key, coin.id, files));
      const version = next[coin.id]?.large;
      if (version) largePhotos.remember(largePhotoKey(session.key, coin.id, version), files.large);
      dispatch({ type: 'loaded', items: next });
    },
    async importItems(list) {
      dispatch({ type: 'loaded', items: await send(() => api.importItems(session.key, list)) });
    },
  };

  return <CollectionContext value={collection}>{children}</CollectionContext>;
}
