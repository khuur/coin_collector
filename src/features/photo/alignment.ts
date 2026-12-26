import { createCanvas, toGray, type Picture } from './imaging/canvas.ts';
import { findTurn } from './imaging/findTurn.ts';
import { drawView } from './pictureFiles.ts';
import { startView, type PhotoView } from './photoView.ts';

const COMPARED_SIZE = 160;

function toComparable(picture: Picture): Float32Array {
  const { context } = createCanvas(COMPARED_SIZE);
  context.drawImage(picture, 0, 0, COMPARED_SIZE, COMPARED_SIZE);
  return toGray(context.getImageData(0, 0, COMPARED_SIZE, COMPARED_SIZE));
}

/** Za koliko stopinj je treba zavrteti sliko, da bo obrnjena kot uradna. Najverjetnejši zasuk je prvi. */
export const findAlignment = (picture: Picture, view: PhotoView, official: Picture) =>
  findTurn(
    toComparable(drawView(picture, COMPARED_SIZE * 2, view)),
    toComparable(official),
    COMPARED_SIZE,
  );

/** Samodejna poravnava nove slike, le ob jasnem ujemanju. */
export function suggestTurn(picture: Picture, zoom: number, official: Picture | null): number {
  if (!official) return 0;
  const { turns, sure } = findAlignment(picture, startView(zoom), official);
  return sure ? turns[0] : 0;
}
