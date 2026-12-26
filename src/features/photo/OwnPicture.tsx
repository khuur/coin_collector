import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type RefObject,
} from 'react';
import type { Coin } from '@shared/catalog.ts';
import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Icon } from '@/components/Icon.tsx';
import { OptionButton } from '@/components/OptionButton.tsx';
import { useToast } from '@/components/toast.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { isOffline, messageOf } from '@/lib/api.ts';
import { useMediaQuery } from '@/lib/useMediaQuery.ts';
import type { Picture } from './imaging/canvas.ts';
import styles from './OwnPicture.module.css';
import type { PhotoDraft } from './photoDraft.ts';
import { isUnchanged, type PhotoView } from './photoView.ts';
import { PreparingDialog } from './PreparingDialog.tsx';
import { ZoomablePicture } from './ZoomablePicture.tsx';

const PhotoEditor = lazy(() => import('./PhotoEditor.tsx'));

/** Velika slika zasede veliko pomnilnika, zato ga sprostimo takoj. */
function release({ pictures }: PhotoDraft) {
  for (const picture of [pictures.better, pictures.plain]) {
    if (picture && 'close' in picture) picture.close();
  }
}

interface Props {
  coin: Coin;
  /** Najboljša slika, ki je na voljo; brez nje pokaže gumb za dodajanje. */
  src: string | undefined;
  /** Naloži veliko sliko. Male ne urejamo, sicer bi prepisala veliko. */
  loadFullSize: () => Promise<string | undefined>;
  onZoom: () => void;
}

/** Lastna slika kovanca: dodajanje, zamenjava in urejanje. */
export function OwnPicture({ coin, src, loadFullSize, onZoom }: Props) {
  const toast = useToast();
  const { savePhoto } = useCollection();
  const hasCamera = useMediaQuery('(pointer: coarse)');
  const [isChoosing, setIsChoosing] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [draft, setDraft] = useState<PhotoDraft | null>(null);
  const preparation = useRef<AbortController>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => preparation.current?.abort(), []);

  const prepare = async (makeDraft: (signal: AbortSignal) => Promise<PhotoDraft>) => {
    const controller = new AbortController();
    const { signal } = controller;
    preparation.current = controller;
    setIsPreparing(true);
    try {
      const next = await makeDraft(signal);
      if (signal.aborted) release(next);
      else setDraft(next);
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      toast('Slike ni mogoče odpreti. Poskusi znova.');
    } finally {
      if (preparation.current === controller) setIsPreparing(false);
    }
  };
  const cancelPreparation = () => {
    preparation.current?.abort();
    setIsPreparing(false);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // isto datoteko lahko izbereš še enkrat
    if (!file) return;
    void prepare(async (signal) =>
      (await import('./photoDraft.ts')).draftFromFile(file, coin, signal),
    );
  };

  const edit = () =>
    prepare(async () => {
      const fullSize = await loadFullSize();
      if (!fullSize) throw new Error('Velike slike ni mogoče naložiti.');
      return (await import('./photoDraft.ts')).draftFromSaved(fullSize, coin);
    });

  const save = async (picture: Picture, view: PhotoView) => {
    if (!draft) return;
    const isNew = draft.pictures.plain !== undefined;
    setDraft(null);
    if (!isNew && isUnchanged(view)) return;
    toast('Shranjujem sliko.');
    try {
      const { toPhotoFiles } = await import('./pictureFiles.ts');
      const files = toPhotoFiles(picture, view);
      release(draft);
      await savePhoto(coin, files);
      toast('Slika je shranjena.');
    } catch (error) {
      toast(isOffline(error) ? 'Brez interneta slike ni mogoče shraniti.' : messageOf(error));
    }
  };

  // Telefon: kamera ali galerija. Računalnik: takoj izbira datoteke.
  const choose = () => {
    if (hasCamera) setIsChoosing(true);
    else galleryRef.current?.click();
  };
  const pickFrom = (input: RefObject<HTMLInputElement | null>) => {
    setIsChoosing(false);
    input.current?.click();
  };

  return (
    <figure className={styles.figure} data-testid="own-picture">
      {src ? (
        <>
          <ZoomablePicture src={src} alt="Moja slika" onOpen={onZoom} />
          <figcaption className={styles.caption}>Moja</figcaption>
          <div className={styles.links}>
            <button type="button" className={styles.link} onClick={() => void edit()}>
              Uredi
            </button>
            <button type="button" className={styles.link} onClick={choose}>
              Zamenjaj
            </button>
          </div>
        </>
      ) : (
        <button type="button" className={styles.add} onClick={choose}>
          <Icon name="camera" className={styles.camera} />
          Dodaj svojo sliko
        </button>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={onFile}
      />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={onFile} />

      {isChoosing && (
        <Dialog label="Dodaj sliko" onClose={() => setIsChoosing(false)}>
          <OptionButton icon="camera" title="Slikaj zdaj" onClick={() => pickFrom(cameraRef)} />
          <OptionButton
            icon="image"
            title="Izberi iz galerije"
            onClick={() => pickFrom(galleryRef)}
          />
          <Button variant="quiet" onClick={() => setIsChoosing(false)}>
            Prekliči
          </Button>
        </Dialog>
      )}
      {isPreparing && <PreparingDialog onCancel={cancelPreparation} />}
      {draft && (
        <Suspense>
          <PhotoEditor
            draft={draft}
            onSave={(picture, view) => void save(picture, view)}
            onCancel={() => {
              setDraft(null);
              release(draft);
            }}
          />
        </Suspense>
      )}
    </figure>
  );
}
