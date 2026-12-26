import type { ReactNode } from 'react';
import { cx } from '@/lib/cx.ts';
import styles from './Icon.module.css';

const PATHS = {
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  camera: (
    <>
      <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="12" rx="2" />
      <path d="M5 15H4V5a2 2 0 0 1 2-2h9v2" />
    </>
  ),
  down: <path d="m6 9 6 6 6-6" />,
  download: <path d="M12 4v11M7 10.5l5 5 5-5M4 20h16" />,
  exchange: <path d="M8 20V5M4.5 8.5 8 5l3.5 3.5M16 4v15M12.5 15.5 16 19l3.5-3.5" />,
  group: (
    <>
      <circle cx="9.5" cy="14.5" r="6" />
      <path d="M11 4.6a6 6 0 1 1 8.5 8" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-4 3 2 4-5 5 5" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="5" />
      <path d="M11.5 11.5 20 3M16 7l3 3" />
    </>
  ),
  left: <path d="m15 6-6 6 6 6" />,
  minus: <path d="M5 12h14" />,
  paste: (
    <>
      <rect x="5" y="5" width="14" height="16" rx="2" />
      <path d="M9 5a3 3 0 0 1 6 0v2H9zM9 13h6M9 17h4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  right: <path d="m9 6 6 6-6 6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </>
  ),
  upload: <path d="M12 16V5M7 9.5l5-5 5 5M4 20h16" />,
  verify: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5M8 11l2.2 2.2L14 9.4" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cx(styles.icon, className)}>
      {PATHS[name]}
    </svg>
  );
}
