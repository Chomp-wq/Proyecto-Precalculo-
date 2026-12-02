import type { ReactNode } from 'react';
import { cx } from './cx';
import s from './display.module.css';

export interface ProgressRingProps {
  /** Entre 0 y 1. */
  value: number;
  label: string;
  size?: number;
  stroke?: number;
  tone?: 'primary' | 'success';
  /** Contenido central; por omisión, el porcentaje. */
  children?: ReactNode;
}

export function ProgressRing({ value, label, size = 72, stroke = 7, tone = 'primary', children }: ProgressRingProps) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={s.ringWrap}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle className={s.ringTrack} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className={cx(s.ringArc, tone === 'success' && s.ringArcSuccess)}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
        />
      </svg>
      <div className={s.ringCenter} style={{ fontSize: Math.max(11, size * 0.22) }}>
        {children ?? `${Math.round(v * 100)}%`}
      </div>
    </div>
  );
}
