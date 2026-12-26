import { useLayoutEffect, useRef } from 'react';
import { widthOf, type Picture } from './imaging/canvas.ts';
import { LARGE_SIZE } from './pictureFiles.ts';
import styles from './PictureCanvas.module.css';

interface Props {
  picture: Picture;
  label: string;
  transform: string;
}

/** Pokaže sliko iz pomnilnika. */
export function PictureCanvas({ picture, label, transform }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const size = Math.min(LARGE_SIZE, widthOf(picture));
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, 0, 0, size, size);
  }, [picture]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={styles.canvas}
      style={{ transform }}
    />
  );
}
