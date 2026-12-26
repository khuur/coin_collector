import { cx } from '@/lib/cx.ts';
import styles from './Meter.module.css';

interface Props {
  value: number;
  max: number;
  className?: string;
}

/** Okras ob številkah, zato ga bralniki zaslona preskočijo. */
export function Meter({ value, max, className }: Props) {
  const percent = max ? (value / max) * 100 : 0;
  return (
    <span aria-hidden="true" className={cx(styles.meter, className)}>
      <span className={styles.fill} style={{ width: `${percent}%` }} />
    </span>
  );
}
