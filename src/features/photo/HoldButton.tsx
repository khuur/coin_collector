import { useEffect, useRef, type ComponentProps } from 'react';

const HOLD_AFTER = 400;
const REPEAT_EVERY = 50;

interface Props extends Omit<ComponentProps<'button'>, 'onClick'> {
  onStep: () => void;
}

/** Dotik naredi natanko en korak, držanje ga ponavlja. */
export function HoldButton({ onStep, ...props }: Props) {
  const timer = useRef<number>(undefined);
  const held = useRef(false);

  const stop = () => clearInterval(timer.current);
  const start = () => {
    stop();
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      timer.current = window.setInterval(onStep, REPEAT_EVERY);
    }, HOLD_AFTER);
  };
  useEffect(() => stop, []);

  return (
    <button
      type="button"
      onPointerDown={(event) => {
        if (!event.button) start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(event) => event.preventDefault()} // dolg dotik na Androidu
      onClick={() => {
        if (!held.current) onStep();
        held.current = false;
      }}
      {...props}
    />
  );
}
