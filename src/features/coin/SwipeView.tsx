import { useEffectEvent, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/useMediaQuery.ts';
import { pageKey } from '@/routing/browserHistory.ts';
import styles from './SwipeView.module.css';

const EDGE = 28; // ob robu zaslona je poteg za nazaj
const INTENT = 12; // od tod naprej je poteg vodoraven
const THRESHOLD = 56;
const DISTANCE = 90;

type Direction = -1 | 1;

interface Controls {
  goPrevious: () => void;
  goNext: () => void;
  contentRef: RefObject<HTMLDivElement | null>;
}

interface Props {
  /** Sprememba pomeni, da je na zaslonu nova vsebina. */
  contentKey: string;
  onPrevious?: () => void;
  onNext?: () => void;
  disabled?: boolean;
  children: (controls: Controls) => ReactNode;
}

const frame = (x: number, opacity = 1) => ({ transform: `translateX(${x}px)`, opacity });
const animate = (element: Element, from: Keyframe, to: Keyframe, duration: number) =>
  element.animate([from, to], {
    duration: prefersReducedMotion() ? 0 : duration,
    easing: 'ease-out',
    fill: 'forwards',
  });

/** Listanje s potegom vstran, puščicama na zaslonu in tipkama ← →. */
export function SwipeView({ contentKey, onPrevious, onNext, disabled, children }: Props) {
  const areaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const leaving = useRef<Direction | null>(null);
  const queued = useRef<Direction | null>(null); // hiter drugi poteg ali pritisk med animacijo

  const stay = () => {
    if (!leaving.current) return; // nova vsebina je že tu
    leaving.current = null;
    queued.current = null;
    for (const animation of contentRef.current?.getAnimations() ?? []) animation.cancel();
  };

  const go = async (direction: Direction, from = 0) => {
    const open = direction === 1 ? onNext : onPrevious;
    const content = contentRef.current;
    if (leaving.current) queued.current = direction;
    if (!open || !content || leaving.current) return;
    leaving.current = direction;
    const page = pageKey();
    const out = animate(content, frame(from), frame(from - direction * DISTANCE, 0), 110);
    await out.finished.catch(() => undefined);
    if (pageKey() !== page) {
      stay(); // medtem si šel drugam
      return;
    }
    try {
      open();
    } catch {
      stay(); // Safari omejuje število sprememb naslova v kratkem času
    }
  };

  // Nova vsebina pripelje z druge strani.
  const goQueued = useEffectEvent((direction: Direction) => void go(direction));
  useLayoutEffect(() => {
    const direction = leaving.current;
    const next = queued.current;
    const content = contentRef.current;
    leaving.current = null;
    queued.current = null;
    if (!direction || !content) return;
    for (const animation of content.getAnimations()) animation.cancel();
    if (next) {
      goQueued(next);
      return;
    }
    const enter = animate(content, frame(direction * DISTANCE, 0), frame(0), 200);
    enter.finished.then(() => enter.cancel()).catch(() => undefined);
  }, [contentKey]);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const withModifier = event.altKey || event.metaKey || event.ctrlKey || event.shiftKey;
    if (disabled || withModifier || document.querySelector('dialog[open]')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    void go(event.key === 'ArrowRight' ? 1 : -1);
  });

  const canGo = useEffectEvent((offset: number) => Boolean(offset < 0 ? onNext : onPrevious));
  const onSwipe = useEffectEvent((offset: number) => void go(offset < 0 ? 1 : -1, offset));
  const isDisabled = useEffectEvent(() => disabled);

  // Poslušalce dodamo pred izrisom: useEffect bi React med prehodom med stranema odložil.
  useLayoutEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);

  // React dotike posluša pasivno, zato drsenja strani med potegom tam ni mogoče ustaviti.
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    let drag: { x: number; y: number; offset: number; active: boolean } | null = null;

    const onStart = (event: TouchEvent) => {
      if (drag?.active && contentRef.current) contentRef.current.style.transform = ''; // drugi prst
      const [{ clientX: x, clientY: y }] = event.touches;
      const allowed =
        !isDisabled() &&
        event.touches.length === 1 &&
        x > EDGE &&
        x < innerWidth - EDGE &&
        !(event.target as Element).closest('[data-scrolls-sideways], dialog');
      drag = allowed ? { x, y, offset: 0, active: false } : null;
    };
    const onMove = (event: TouchEvent) => {
      if (!drag || !contentRef.current) return;
      const dx = event.touches[0].clientX - drag.x;
      const dy = event.touches[0].clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) drag = null;
        if (!drag || Math.abs(dx) < INTENT) return;
        drag.active = true;
      }
      // Poteg je naš: brskalnik ne drsi in ne požre naslednjega dotika.
      if (event.cancelable) event.preventDefault();
      drag.offset = canGo(dx) ? dx : dx / 4; // na koncu seznama se upre
      contentRef.current.style.transform = `translateX(${drag.offset}px)`;
    };
    const onEnd = (event: TouchEvent) => {
      const ended = drag;
      const content = contentRef.current;
      drag = null;
      if (!ended?.active || !content) return;
      content.style.transform = '';
      if (event.type === 'touchend' && Math.abs(ended.offset) > THRESHOLD && canGo(ended.offset)) {
        onSwipe(ended.offset);
      } else {
        const back = animate(content, frame(ended.offset), frame(0), 160);
        back.finished.then(() => back.cancel()).catch(() => undefined);
      }
    };

    area.addEventListener('touchstart', onStart, { passive: true });
    area.addEventListener('touchmove', onMove, { passive: false });
    area.addEventListener('touchend', onEnd);
    area.addEventListener('touchcancel', onEnd);
    return () => {
      area.removeEventListener('touchstart', onStart);
      area.removeEventListener('touchmove', onMove);
      area.removeEventListener('touchend', onEnd);
      area.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  return (
    <div ref={areaRef} className={styles.area}>
      {children({ goPrevious: () => void go(-1), goNext: () => void go(1), contentRef })}
    </div>
  );
}
