import { useRef, type PointerEvent, type RefObject } from 'react';

export interface Point {
  x: number;
  y: number;
}

/** Premik od prejšnjega dogodka. Točke so merjene od središča elementa, v pikah. */
export interface Gesture {
  dx: number;
  dy: number;
  /** Koliko sta se prsta razmaknila; 1 pri enem prstu. */
  scale: number;
  center: Point;
  fingers: number;
}

interface Handlers {
  onStart?: () => void;
  onMove: (gesture: Gesture) => void;
  /** travelled: dolžina celotnega potega v pikah. */
  onEnd?: (end: { point: Point; travelled: number; cancelled: boolean }) => void;
}

const MAX_FINGERS = 2;
const centerOf = (points: Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
const spreadOf = ([a, b]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);

/** Vleka z enim prstom ali miško in razteg z dvema prstoma. */
export function usePointerGestures(ref: RefObject<HTMLElement | null>, handlers: Handlers) {
  const pointers = useRef(new Map<number, Point>());
  const travelled = useRef(0);

  const locate = (event: { clientX: number; clientY: number }): Point => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return {
      x: event.clientX - box.left - box.width / 2,
      y: event.clientY - box.top - box.height / 2,
    };
  };

  const finish = (event: PointerEvent, cancelled: boolean) => {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size) return;
    handlers.onEnd?.({ point: locate(event), travelled: travelled.current, cancelled });
  };

  return {
    locate,
    bind: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button || pointers.current.size >= MAX_FINGERS) return;
        if (!pointers.current.size) {
          travelled.current = 0;
          handlers.onStart?.();
        }
        pointers.current.set(event.pointerId, locate(event));
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (!pointers.current.has(event.pointerId)) return;
        const before = [...pointers.current.values()];
        pointers.current.set(event.pointerId, locate(event));
        const after = [...pointers.current.values()];
        const from = centerOf(before);
        const center = centerOf(after);
        const dx = center.x - from.x;
        const dy = center.y - from.y;
        const pinching = after.length === MAX_FINGERS;
        const scale = pinching ? spreadOf(after) / (spreadOf(before) || 1) : 1;
        travelled.current += pinching ? Infinity : Math.hypot(dx, dy); // razteg nikoli ni dotik
        handlers.onMove({ dx, dy, scale, center, fingers: after.length });
      },
      onPointerUp: (event: PointerEvent) => finish(event, false),
      onPointerCancel: (event: PointerEvent) => finish(event, true),
    },
  };
}
