/** Položaj slike v krogu: zasuk v stopinjah, povečava in premik v deležu premera. */
export interface PhotoView {
  turn: number;
  zoom: number;
  x: number;
  y: number;
}
export interface Center {
  x: number;
  y: number;
}

export const MIN_ZOOM = 0.7;
export const MAX_ZOOM = 8;
const MIDDLE: Center = { x: 0, y: 0 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const startView = (zoom = 1): PhotoView => ({ turn: 0, zoom, x: 0, y: 0 });
export const isUnchanged = ({ turn, zoom, x, y }: PhotoView) => !turn && !x && !y && zoom === 1;

/** Slika lahko zdrsne le toliko, da središče kroga ostane na njej. */
const keepInside = (view: PhotoView): PhotoView => {
  const limit = view.zoom / 2;
  return { ...view, x: clamp(view.x, -limit, limit), y: clamp(view.y, -limit, limit) };
};

export const moveBy = (view: PhotoView, dx: number, dy: number) =>
  keepInside({ ...view, x: view.x + dx, y: view.y + dy });

/** Točka center ostane pri povečavi na istem mestu. */
export function zoomTo(view: PhotoView, target: number, center = MIDDLE): PhotoView {
  const zoom = clamp(target, MIN_ZOOM, MAX_ZOOM);
  const ratio = zoom / view.zoom;
  return keepInside({
    ...view,
    zoom,
    x: center.x + (view.x - center.x) * ratio,
    y: center.y + (view.y - center.y) * ratio,
  });
}

export function turnBy(view: PhotoView, degrees: number): PhotoView {
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return keepInside({
    ...view,
    turn: ((view.turn + degrees + 540) % 360) - 180, // od -180 do 179
    x: view.x * cos - view.y * sin,
    y: view.x * sin + view.y * cos,
  });
}

export const toTransform = ({ turn, zoom, x, y }: PhotoView) =>
  `translate(${x * 100}%, ${y * 100}%) rotate(${turn}deg) scale(${zoom})`;
