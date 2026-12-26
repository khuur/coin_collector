import type { PhotoFiles } from '@/lib/api.ts';
import { createCanvas, type Picture } from '@/features/photo/imaging/canvas.ts';
import {
  LARGE_SIZE,
  loadPicture,
  toPhotoFiles,
  toThumbnail,
} from '@/features/photo/pictureFiles.ts';
import type { ArchiveFile } from './zip.ts';

const MAX_UNCHANGED_BYTES = 3_200_000;

const isJpeg = (data: Uint8Array) => data[0] === 0xff && data[1] === 0xd8;

function toDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Slike ni mogoče prebrati.'));
    reader.readAsDataURL(blob);
  });
}

function cropToSquare(image: HTMLImageElement): Picture {
  const { naturalWidth: width, naturalHeight: height } = image;
  const side = Math.min(width, height);
  const { canvas, context } = createCanvas(side);
  context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, side, side);
  return canvas;
}

/** Izvožena slika se vrne nespremenjena, drugo pripravimo znova. */
export async function preparePhoto(data: ArchiveFile['data']): Promise<PhotoFiles> {
  const blob = new Blob([data], { type: isJpeg(data) ? 'image/jpeg' : '' });
  const url = URL.createObjectURL(blob);
  const image = await loadPicture(url);
  URL.revokeObjectURL(url);
  if (!image) throw new Error('Slike ni mogoče odpreti.');

  const isSquare = Math.abs(image.naturalWidth - image.naturalHeight) <= 2;
  if (!isSquare) return toPhotoFiles(cropToSquare(image));
  const canKeep =
    isJpeg(data) && image.naturalWidth <= LARGE_SIZE && data.length < MAX_UNCHANGED_BYTES;
  return canKeep
    ? { photo: toThumbnail(image), large: await toDataUrl(blob) }
    : toPhotoFiles(image);
}
