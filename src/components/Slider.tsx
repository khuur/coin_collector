import type { CSSProperties } from 'react';
import styles from './Slider.module.css';

interface Props {
  label: string;
  /** Vrednost za bralnike zaslona, npr. »120 %«. */
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export function Slider({ label, valueText, min, max, step, value, onChange }: Props) {
  const filled = { '--filled': `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
  return (
    <input
      type="range"
      className={styles.slider}
      style={filled}
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}
