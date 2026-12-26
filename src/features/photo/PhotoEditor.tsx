import { useRef, useState } from 'react';
import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Segmented } from '@/components/Segmented.tsx';
import { Slider } from '@/components/Slider.tsx';
import { usePointerGestures } from '@/lib/usePointerGestures.ts';
import { useWheel } from '@/lib/useWheel.ts';
import { findAlignment } from './alignment.ts';
import { HoldButton } from './HoldButton.tsx';
import type { Picture } from './imaging/canvas.ts';
import type { PhotoDraft, Version } from './photoDraft.ts';
import styles from './PhotoEditor.module.css';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  moveBy,
  toTransform,
  turnBy,
  zoomTo,
  type PhotoView,
} from './photoView.ts';
import { PictureCanvas } from './PictureCanvas.tsx';

const VERSIONS = [
  { value: 'better', label: 'Izboljšana' },
  { value: 'plain', label: 'Izvirna' },
] as const;
const LEFT_TURNS = [-45, -15, -1];
const RIGHT_TURNS = [1, 15, 45];

/** Možni zasuki glede na original; vsak nov pritisk ponudi naslednjega. */
interface Alignment {
  turns: number[];
  position: number;
  startTurn: number;
}

interface Props {
  draft: PhotoDraft;
  onSave: (picture: Picture, view: PhotoView) => void;
  onCancel: () => void;
}

/** Premik, povečava in vrtenje slike v krogu. */
export default function PhotoEditor({ draft, onSave, onCancel }: Props) {
  const { pictures, coinFound, official } = draft;
  const [version, setVersion] = useState<Version>('better');
  const [views, setViews] = useState(draft.views);
  const [alignment, setAlignment] = useState<Alignment | null>(null);
  const cropRef = useRef<HTMLDivElement>(null);
  const picture = pictures[version] ?? pictures.better;
  const view = views[version];

  const change = (
    update: (current: PhotoView) => PhotoView,
    nextAlignment: Alignment | null = null,
  ) => {
    setViews((current) => ({ ...current, [version]: update(current[version]) }));
    setAlignment(nextAlignment);
  };
  const nudgeZoom = (percent: number) =>
    change((current) => zoomTo(current, (Math.round(current.zoom * 100) + percent) / 100));

  const align = () => {
    if (!official) return;
    let next: Alignment;
    if (alignment) {
      next = { ...alignment, position: (alignment.position + 1) % alignment.turns.length };
    } else {
      const { turns } = findAlignment(picture, view, official);
      next = { turns, position: 0, startTurn: view.turn };
    }
    const target = next.startTurn + next.turns[next.position];
    change((current) => turnBy(current, target - current.turn), next);
  };

  // Kretnje so v pikah, položaj slike pa v deležu premera kroga.
  const size = () => cropRef.current?.clientWidth ?? 1;
  const gestures = usePointerGestures(cropRef, {
    onMove({ dx, dy, scale, center }) {
      const d = size();
      change((current) => {
        const moved = moveBy(current, dx / d, dy / d);
        return scale === 1
          ? moved
          : zoomTo(moved, moved.zoom * scale, { x: center.x / d, y: center.y / d });
      });
    },
  });
  useWheel(cropRef, (event) => {
    const d = size();
    const point = gestures.locate(event);
    const factor = Math.exp(-event.deltaY / 600);
    change((current) => zoomTo(current, current.zoom * factor, { x: point.x / d, y: point.y / d }));
  });

  const turnButton = (degrees: number) => {
    const amount = Math.abs(degrees);
    const side = degrees < 0 ? 'levo' : 'desno';
    return (
      <button
        key={degrees}
        type="button"
        className={styles.control}
        aria-label={`Zavrti za ${amount}° v ${side}`}
        onClick={() => change((current) => turnBy(current, degrees))}
      >
        {degrees < 0 ? '↺' : '↻'}
        <small className={styles.degrees}>{amount}°</small>
      </button>
    );
  };

  return (
    <Dialog label="Uredi sliko" onClose={onCancel} className={styles.dialog}>
      {pictures.plain && (
        <Segmented
          label="Različica slike"
          className={styles.versions}
          options={VERSIONS}
          value={version}
          onChange={(next) => {
            setVersion(next);
            setAlignment(null);
          }}
        />
      )}
      {!coinFound && <p className={styles.hint}>Kovanca nisem našel, obreži ga ročno.</p>}

      <div className={styles.workspace}>
        <div ref={cropRef} className={styles.crop} data-testid="crop" {...gestures.bind}>
          <PictureCanvas picture={picture} label="Slika kovanca" transform={toTransform(view)} />
        </div>
        {official && (
          <figure className={styles.reference}>
            <img alt="Uradna slika za primerjavo" src={official.src} />
            <figcaption>Original</figcaption>
          </figure>
        )}
      </div>

      <div className={styles.zoom}>
        <HoldButton
          className={styles.control}
          aria-label="Pomanjšaj za 1 odstotek"
          onStep={() => nudgeZoom(-1)}
        >
          −
        </HoldButton>
        <Slider
          label="Povečava"
          valueText={`${Math.round(view.zoom * 100)} %`}
          min={Math.log2(MIN_ZOOM)}
          max={Math.log2(MAX_ZOOM)}
          step={0.001}
          value={Math.log2(view.zoom)}
          onChange={(exponent) => change((current) => zoomTo(current, 2 ** exponent))}
        />
        <HoldButton
          className={styles.control}
          aria-label="Povečaj za 1 odstotek"
          onStep={() => nudgeZoom(1)}
        >
          +
        </HoldButton>
        <output className={styles.percent}>{Math.round(view.zoom * 100)} %</output>
      </div>

      <div className={styles.turn}>
        {LEFT_TURNS.map(turnButton)}
        <output className={styles.angle}>{view.turn}°</output>
        {RIGHT_TURNS.map(turnButton)}
      </div>

      <div className={styles.actions}>
        {official && (
          <Button variant="quiet" className={styles.align} onClick={align}>
            Poravnaj z originalom
          </Button>
        )}
        <Button variant="quiet" onClick={onCancel}>
          Prekliči
        </Button>
        <Button onClick={() => onSave(picture, view)}>Shrani</Button>
      </div>
    </Dialog>
  );
}
