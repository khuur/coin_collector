/** Slika, ki jo je mogoče narisati na platno. */
export type Picture = HTMLImageElement | HTMLCanvasElement | OffscreenCanvas | ImageBitmap;

export const widthOf = (picture: Picture) =>
  picture instanceof Object && 'naturalWidth' in picture ? picture.naturalWidth : picture.width;

/** Platno deluje tudi v ozadju (Web Worker), kjer dokumenta ni. */
export function createCanvas(width: number, height = width) {
  const canvas =
    typeof document === 'undefined'
      ? new OffscreenCanvas(width, height)
      : Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Brskalnik ne podpira obdelave slik.');
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

export function toGray({ data }: ImageData): Float32Array {
  const gray = new Float32Array(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  return gray;
}
