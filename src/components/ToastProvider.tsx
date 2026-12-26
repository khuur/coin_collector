import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx.ts';
import { ToastContext } from './toast.ts';
import styles from './ToastProvider.module.css';

const VISIBLE_FOR = 3500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const timer = useRef<number>(undefined);

  const show = (text: string) => {
    setMessage(text);
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), VISIBLE_FOR);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className={cx(styles.toast, visible && styles.visible)}>
        {message}
      </div>
    </ToastContext>
  );
}
