import { createCanvas, toGray } from './canvas.ts';
import { findCoin, type CoinCircle } from './findCoin.ts';
import { improve } from './improve.ts';

// Izboljšava slike kovanca, v celoti na napravi: poišče kovanec, popravi barvo in svetlobo, izostri.
// Podrobnosti ne dodaja: kar kamera ni posnela, ostane neostro.

const SURE = 0.6; // pod to pokritostjo raje ne režemo
const MARGIN = 1.15; // prostor okoli najdenega kovanca
const LOOK_SIZE = 120;
const MIN_SIZE = 480;

export interface EnhancedPhoto<T> {
  better: T;
  /** Nespremenjena cela slika v kvadratu, da jo lahko ročno obrežeš kjer koli. */
  plain: T;
  /** Povečava, ki lepo zapolni krog. */
  zoom: { better: number; plain: number };
  found: boolean;
}

interface Area {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}

function lookForCoin(
  photo: ImageBitmap,
  area: Area,
  from?: number,
  to?: number,
): CoinCircle | null {
  const { x, y, halfWidth, halfHeight } = area;
  const scale = LOOK_SIZE / Math.min(halfWidth, halfHeight);
  const width = Math.round(halfWidth * 2 * scale);
  const height = Math.round(halfHeight * 2 * scale);
  const { context } = createCanvas(width, height);
  context.drawImage(
    photo,
    (halfWidth - x) * scale,
    (halfHeight - y) * scale,
    photo.width * scale,
    photo.height * scale,
  );
  const coin = findCoin(toGray(context.getImageData(0, 0, width, height)), width, height, from, to);
  return (
    coin && {
      x: (coin.x + 0.5) / scale + x - halfWidth,
      y: (coin.y + 0.5) / scale + y - halfHeight,
      r: coin.r / scale,
      coverage: coin.coverage,
    }
  );
}

/** Prvi pogled na celo sliko, nato natančneje samo okoli najdenega kovanca. */
function locateCoin(photo: ImageBitmap): CoinCircle | null {
  const center = { x: photo.width / 2, y: photo.height / 2 };
  const rough = lookForCoin(photo, { ...center, halfWidth: center.x, halfHeight: center.y });
  if (!rough) return null;
  const half = rough.r * 1.3;
  const area = { x: rough.x, y: rough.y, halfWidth: half, halfHeight: half };
  const exact = lookForCoin(photo, area, 0.27, 0.46);
  return exact && exact.coverage >= SURE ? exact : null;
}

/** Izreže kvadrat okoli točke; manjšega od limit ne povečuje, da se nič ne zmehča. */
function cutSquare(photo: ImageBitmap, x: number, y: number, half: number, limit: number) {
  const size = Math.round(Math.min(limit, Math.max(MIN_SIZE, half * 2)));
  const { canvas, context } = createCanvas(size);
  if (size === Math.round(half * 2)) {
    // Ena na ena, brez preračunavanja pik.
    context.drawImage(photo, Math.round(half - x), Math.round(half - y));
  } else {
    const scale = size / (half * 2);
    context.drawImage(
      photo,
      (half - x) * scale,
      (half - y) * scale,
      photo.width * scale,
      photo.height * scale,
    );
  }
  return { canvas, context, size };
}

/** maxSize: največji premer kovanca v pikah. */
export async function enhancePhoto(file: Blob, maxSize = 2000) {
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const coin = locateCoin(photo);
    const x = photo.width / 2;
    const y = photo.height / 2;
    const whole = Math.max(x, y);
    const fill = whole / Math.min(x, y);

    const plain = cutSquare(photo, x, y, whole, maxSize * 1.5);
    const better = coin
      ? cutSquare(photo, coin.x, coin.y, coin.r * MARGIN, maxSize * 1.15)
      : cutSquare(photo, x, y, whole, maxSize * 1.25);
    const pixels = better.context.getImageData(0, 0, better.size, better.size);
    improve(pixels.data, better.size, coin ? 1 / MARGIN : 1 / fill);
    better.context.putImageData(pixels, 0, 0);

    return {
      better: better.canvas,
      plain: plain.canvas,
      zoom: { better: coin ? MARGIN / 1.02 : fill, plain: fill },
      found: coin !== null,
    } satisfies EnhancedPhoto<unknown>;
  } finally {
    photo.close();
  }
}
