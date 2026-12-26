import type { ComponentProps } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import styles from './OptionButton.module.css';

interface Props extends Omit<ComponentProps<'button'>, 'children' | 'title'> {
  icon: IconName;
  title: string;
  description?: string;
}

/** Velika možnost v oknu. */
export function OptionButton({ icon, title, description, ...props }: Props) {
  return (
    <button type="button" className={styles.option} {...props}>
      <Icon name={icon} className={styles.icon} />
      <span>
        <b className={styles.title}>{title}</b>
        {description && <small className={styles.description}>{description}</small>}
      </span>
    </button>
  );
}
