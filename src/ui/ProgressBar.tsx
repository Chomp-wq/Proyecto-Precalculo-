import { cx } from './cx';
import s from './display.module.css';

export type BarTone = 'primary' | 'success' | 'warning' | 'visual' | 'auditory' | 'reading' | 'kinesthetic';

export interface ProgressBarProps {
  /** Entre 0 y 1. */
  value: number;
  label: string;
  tone?: BarTone;
  large?: boolean;
  className?: string;
}

const TONE: Record<BarTone, string | undefined> = {
  primary: undefined,
  success: s.barSuccess,
  warning: s.barWarning,
  visual: s.barModVisual,
  auditory: s.barModAuditory,
  reading: s.barModReading,
  kinesthetic: s.barModKinesthetic,
};

export function ProgressBar({ value, label, tone = 'primary', large, className }: ProgressBarProps) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={cx(s.bar, large && s.barLg, className)}
    >
      <div className={cx(s.barFill, TONE[tone])} style={{ width: `${v * 100}%` }} />
    </div>
  );
}
