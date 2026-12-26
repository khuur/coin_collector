import { useEffect, useEffectEvent, type RefObject } from 'react';

/** React kolesce posluša pasivno, zato drsenja strani tam ni mogoče preprečiti. */
export function useWheel(ref: RefObject<HTMLElement | null>, onWheel: (event: WheelEvent) => void) {
  const handle = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    onWheel(event);
  });
  useEffect(() => {
    const element = ref.current;
    const listener = (event: WheelEvent) => handle(event);
    element?.addEventListener('wheel', listener, { passive: false });
    return () => element?.removeEventListener('wheel', listener);
  }, [ref]);
}
