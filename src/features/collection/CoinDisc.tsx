import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx.ts';
import styles from './CoinDisc.module.css';

interface Props {
  /** Brez slike pokaže children, npr. ime kovanca. */
  src?: string;
  alt?: string;
  /** Kovanca še ni v zbirki: vdolbina z odtisom. */
  missing?: boolean;
  /** Uradne slike imajo ozek rob ozadja, ki ga skrijemo. */
  official?: boolean;
  /** Seznami slike naložijo šele, ko se približajo zaslonu. */
  lazy?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** Okrogla slika kovanca. */
export function CoinDisc({
  src,
  alt = '',
  missing,
  official,
  lazy,
  className,
  style,
  children,
}: Props) {
  return (
    <span className={cx(styles.disc, missing && styles.missing, className)} style={style}>
      {src ? (
        <img
          alt={alt}
          className={cx(styles.image, official && styles.official)}
          decoding="async"
          draggable={false}
          loading={lazy ? 'lazy' : undefined}
          src={src}
        />
      ) : (
        <span className={styles.placeholder}>{children}</span>
      )}
    </span>
  );
}
