import type { CSSProperties, PointerEvent } from 'react';
import { CoinDisc } from '@/features/collection/CoinDisc.tsx';
import styles from './ZoomablePicture.module.css';

interface Props {
  src: string;
  alt: string;
  official?: boolean;
  /** Majhna različica, ki je že naložena; velika pride čeznjo. */
  preview?: string;
  className?: string;
  onOpen: () => void;
}

const percent = (position: number, start: number, size: number) =>
  `${Math.max(0, Math.min(100, ((position - start) / size) * 100))}%`;

/** Pod miško se slika poveča na mestu, klik ali dotik pa jo odpre čez cel zaslon. */
export function ZoomablePicture({ src, alt, official, preview, className, onOpen }: Props) {
  const followMouse = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const { currentTarget: button, clientX, clientY } = event;
    const { left, top, width, height } = button.getBoundingClientRect();
    const origin = `${percent(clientX, left, width)} ${percent(clientY, top, height)}`;
    button.style.setProperty('--origin', origin);
  };
  const background: CSSProperties | undefined = preview
    ? { background: `center / cover url(${preview})` }
    : undefined;
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={`${alt} čez cel zaslon`}
      onPointerMove={followMouse}
      onClick={onOpen}
    >
      <CoinDisc src={src} alt={alt} official={official} className={className} style={background} />
    </button>
  );
}
