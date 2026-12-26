import type { PhotoFiles } from '@/lib/api.ts';
import { createCanvas, widthOf, type Picture } from './imaging/canvas.ts';
import { startView, type PhotoView } from './photoView.ts';

export const LARGE_SIZE = 2000;
const THUMBNAIL_SIZE = 240;
const MAX_CHARACTERS = 4_400_000; // omejitev Netlifyja je 6 MB na zahtevek
const MIN_QUALITY = 0.6;

export async function loadPicture(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/** Močno pomanjšanje po korakih na pol, sicer nekateri brskalniki izpuščajo pike. */
function shrinkTowards(picture: Picture, target: number): Picture {
  let current = picture;
  let width = widthOf(picture);
  while (width > target * 2) {
    width = Math.ceil(width / 2);
    const { canvas, context } = createCanvas(width);
    context.drawImage(current, 0, 0, width, width);
    current = canvas;
  }
  return current;
}

/** Nariše sliko tako, kot je postavljena v krogu. */
export function drawView(picture: Picture, size: number, { turn, zoom, x, y }: PhotoView) {
  const { canvas, context } = createCanvas(size);
  context.translate(size / 2 + x * size, size / 2 + y * size);
  context.rotate((turn * Math.PI) / 180);
  context.scale(zoom, zoom);
  context.drawImage(shrinkTowards(picture, size * zoom), -size / 2, -size / 2, size, size);
  return canvas as HTMLCanvasElement;
}

export function toJpeg(
  picture: Picture,
  maxSize: number,
  quality: number,
  view = startView(),
): string {
  const natural = widthOf(picture) / view.zoom;
  const size = Math.round(Math.min(maxSize, Math.max(THUMBNAIL_SIZE, natural)));
  const canvas = drawView(picture, size, view);
  let url = canvas.toDataURL('image/jpeg', quality);
  for (let q = quality - 0.05; url.length > MAX_CHARACTERS && q >= MIN_QUALITY; q -= 0.05) {
    url = canvas.toDataURL('image/jpeg', q);
  }
  return url;
}

export const toThumbnail = (picture: Picture, view?: PhotoView) =>
  toJpeg(picture, THUMBNAIL_SIZE, 0.8, view);

export const toPhotoFiles = (picture: Picture, view?: PhotoView): PhotoFiles => ({
  photo: toThumbnail(picture, view),
  large: toJpeg(picture, LARGE_SIZE, 0.93, view),
});
