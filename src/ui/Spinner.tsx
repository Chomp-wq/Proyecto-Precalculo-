import { cx } from './cx';
import s from './controls.module.css';

export interface SpinnerProps {
  size?: number;
  /** Texto accesible. */
  label?: string;
  /** Dentro de un botón: hereda el color del texto. */
  inline?: boolean;
}

export function Spinner({ size = 32, label = 'Cargando', inline }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cx(s.spinner, inline && s.btnSpinner)}
      style={{ width: size, height: size }}
    />
  );
}
