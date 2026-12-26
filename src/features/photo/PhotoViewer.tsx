import { useRef, useState, type PointerEvent } from 'react';
import { Dialog } from '@/components/Dialog.tsx';
import { IconButton } from '@/components/IconButton.tsx';
import { Segmented } from '@/components/Segmented.tsx';
import { cx } from '@/lib/cx.ts';
import { usePointerGestures, type Point } from '@/lib/usePointerGestures.ts';
import { useWheel } from '@/lib/useWheel.ts';
import styles from './PhotoViewer.module.css';

const TAP_ZOOM = 2.5;
const MAX_ZOOM = 6;
const TAP_TOLERANCE = 8;
const SWIPE = 60;
const FITTED = { zoom: 1, x: 0, y: 0 };

export interface ViewerPicture {
  src: string;
  /** Kratko ime na izbiri, npr. »Original«. */
  label: string;
  alt: string;
}

interface Props {
  pictures: ViewerPicture[];
  initial: number;
  onClose: () => void;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Slika čez cel zaslon: povečava s prsti, kolescem ali dotikom, poteg vstran zamenja sliko. */
export function PhotoViewer({ pictures, initial, onClose }: Props) {
  const [index, setIndex] = useState(initial);
  const [view, setView] = useState(FITTED);
  const [isMoving, setIsMoving] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const picture = pictures[index];
  const isZoomed = view.zoom > 1;
  const radius = () => (imageRef.current?.offsetWidth ?? 0) / 2;

  const show = (next: number) => {
    setIndex((next + pictures.length) % pictures.length);
    setView(FITTED);
  };
  /** Točka point ostane pri povečavi pod prstom. */
  const zoomTo = (
    target: (current: number) => number,
    point: Point,
    move: Point = { x: 0, y: 0 },
  ) =>
    setView((current) => {
      const zoom = Math.max(1, Math.min(MAX_ZOOM, target(current.zoom)));
      const ratio = zoom / current.zoom;
      const limit = radius() * (zoom - 1);
      return {
        zoom,
        x: clamp(point.x + (current.x + move.x - point.x) * ratio, limit),
        y: clamp(point.y + (current.y + move.y - point.y) * ratio, limit),
      };
    });

  const gestures = usePointerGestures(stageRef, {
    onStart: () => setIsMoving(true),
    onMove({ dx, dy, scale, center, fingers }) {
      if (fingers > 1 || isZoomed) {
        zoomTo((zoom) => zoom * scale, center, { x: dx, y: dy });
      } else if (pictures.length > 1) {
        setView((current) => ({ ...current, x: current.x + dx }));
      }
    },
    onEnd({ point, travelled, cancelled }) {
      setIsMoving(false);
      if (!cancelled && travelled < TAP_TOLERANCE) {
        const besideCoin = Math.hypot(point.x, point.y) > radius();
        if (isZoomed) setView(FITTED);
        else if (besideCoin) onClose();
        else zoomTo(() => TAP_ZOOM, point);
      } else if (!isZoomed) {
        if (Math.abs(view.x) > SWIPE) show(index + 1);
        else setView(FITTED);
      }
    },
  });

  // Povečana slika sledi miški tudi brez pritiska.
  const followMouse = (event: PointerEvent<HTMLElement>) => {
    gestures.bind.onPointerMove(event);
    if (event.pointerType !== 'mouse' || event.buttons || !isZoomed) return;
    const { x, y } = gestures.locate(event);
    const r = radius();
    setView(({ zoom }) => ({
      zoom,
      x: -clamp(x / r, 1) * r * (zoom - 1),
      y: -clamp(y / r, 1) * r * (zoom - 1),
    }));
  };

  useWheel(stageRef, (event) => {
    zoomTo((zoom) => zoom * Math.exp(-event.deltaY / 400), gestures.locate(event));
  });

  return (
    <Dialog label="Slika kovanca" variant="bare" className={styles.dialog} onClose={onClose}>
      <div
        ref={stageRef}
        className={cx(styles.stage, isZoomed && styles.zoomed)}
        data-testid="stage"
        {...gestures.bind}
        onPointerMove={followMouse}
      >
        <img
          ref={imageRef}
          alt={picture.alt}
          className={cx(styles.image, !isMoving && styles.smooth)}
          draggable={false}
          src={picture.src}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
        />
      </div>
      {pictures.length > 1 && (
        <Segmented
          label="Slika"
          className={cx(styles.pictures, isZoomed && styles.hidden)}
          options={pictures.map(({ label }, i) => ({ value: String(i), label }))}
          value={String(index)}
          onChange={(value) => show(Number(value))}
        />
      )}
      <IconButton icon="close" label="Zapri" className={styles.close} onClick={onClose} />
    </Dialog>
  );
}
