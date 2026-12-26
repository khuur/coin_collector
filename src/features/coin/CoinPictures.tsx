import { useState, ViewTransition } from 'react';
import type { Coin } from '@shared/catalog.ts';
import { CoinDisc } from '@/features/collection/CoinDisc.tsx';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { largeOfficialPicture, officialPicture } from '@/features/collection/pictures.ts';
import { largePhotoKey, largePhotos } from '@/features/photo/largePhotos.ts';
import { OwnPicture } from '@/features/photo/OwnPicture.tsx';
import { PhotoViewer } from '@/features/photo/PhotoViewer.tsx';
import { ZoomablePicture } from '@/features/photo/ZoomablePicture.tsx';
import { useSession } from '@/features/session/sessionContext.ts';
import { cx } from '@/lib/cx.ts';
import { useResource } from '@/lib/resource.ts';
import styles from './CoinPictures.module.css';

/** Uradna slika in, če je kovanec v zbirki, še tvoja. */
export function CoinPictures({ coin, justAdded }: { coin: Coin; justAdded: boolean }) {
  const session = useSession();
  const { itemOf, ownPhotoOf } = useCollection();
  const [openPicture, setOpenPicture] = useState<number | null>(null);

  const item = itemOf(coin);
  const thumbnail = ownPhotoOf(coin);
  const fullSizeKey = item?.large ? largePhotoKey(session.key, coin.id, item.large) : null;
  const { data: fullSize } = useResource(largePhotos, fullSizeKey);
  const own = fullSize ?? thumbnail;
  const official = largeOfficialPicture(coin);

  const pictures = [
    ...(official ? [{ src: official, label: 'Original', alt: 'Uradna slika' }] : []),
    ...(own ? [{ src: own, label: 'Moja', alt: 'Moja slika' }] : []),
  ];

  return (
    <div className={cx(styles.pictures, item && styles.pair)}>
      <figure className={styles.official}>
        <ViewTransition name={`coin-${coin.id}`} share="coin" default="none">
          <div className={cx(styles.disc, justAdded && styles.added)}>
            {official ? (
              <ZoomablePicture
                official
                src={official}
                preview={officialPicture(coin)}
                alt="Uradna slika"
                onOpen={() => setOpenPicture(0)}
              />
            ) : (
              <CoinDisc>Uradne slike še ni</CoinDisc>
            )}
          </div>
        </ViewTransition>
        {item && <figcaption className={styles.caption}>Original</figcaption>}
      </figure>
      {item && (
        <OwnPicture
          coin={coin}
          src={own}
          loadFullSize={() =>
            fullSizeKey ? largePhotos.load(fullSizeKey) : Promise.resolve(thumbnail)
          }
          onZoom={() => setOpenPicture(pictures.length - 1)}
        />
      )}
      {openPicture !== null && (
        <PhotoViewer
          pictures={pictures}
          initial={openPicture}
          onClose={() => setOpenPicture(null)}
        />
      )}
    </div>
  );
}
