import type { Coin } from '@shared/catalog.ts';
import { largeOfficialPicture } from '@/features/collection/pictures.ts';
import { suggestTurn } from './alignment.ts';
import type { Picture } from './imaging/canvas.ts';
import { enhanceInBackground } from './imaging/enhanceInBackground.ts';
import { loadPicture } from './pictureFiles.ts';
import { startView, turnBy, type PhotoView } from './photoView.ts';

export type Version = 'better' | 'plain';

/** Slika, pripravljena za urejanje. */
export interface PhotoDraft {
  /** Pri že shranjeni sliki je na voljo le ena različica. */
  pictures: { better: Picture; plain?: Picture };
  views: Record<Version, PhotoView>;
  coinFound: boolean;
  /** Uradna slika za primerjavo. */
  official: HTMLImageElement | null;
}

export async function draftFromFile(
  file: File,
  coin: Coin,
  signal: AbortSignal,
): Promise<PhotoDraft> {
  const [photo, official] = await Promise.all([
    enhanceInBackground(file, signal),
    loadPicture(largeOfficialPicture(coin)),
  ]);
  const { better, plain, zoom, found } = photo;
  const turn = found ? suggestTurn(better, zoom.better, official) : 0;
  return {
    pictures: { better, plain },
    views: {
      better: turnBy(startView(zoom.better), turn),
      plain: turnBy(startView(zoom.plain), turn),
    },
    coinFound: found,
    official,
  };
}

export async function draftFromSaved(src: string, coin: Coin): Promise<PhotoDraft> {
  const [saved, official] = await Promise.all([
    loadPicture(src),
    loadPicture(largeOfficialPicture(coin)),
  ]);
  if (!saved) throw new Error('Slike ni mogoče odpreti.');
  return {
    pictures: { better: saved },
    views: { better: startView(), plain: startView() },
    coinFound: true,
    official,
  };
}
