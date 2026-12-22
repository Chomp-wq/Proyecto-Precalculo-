/** Ritmo personal: media móvil de ln(tiempo / esperado) con aciertos limpios. */
import type { EngineState } from './state';

export const PACE_MIN_SAMPLES = 8;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Solo para aciertos limpios: a la primera, sin pistas y no sospechosos. */
export function notePace(s: EngineState, elapsedMs: number, expectedMs: number): void {
  if (!(elapsedMs > 0) || !(expectedMs > 0)) return;
  const p = s.adapt.pace;
  p.n += 1;
  p.mean += Math.max(0.08, 1 / p.n) * (clamp(Math.log(elapsedMs / expectedMs), -1.5, 1.5) - p.mean);
}

/** Tiempo propio respecto al estimado; 1 mientras no haya datos suficientes. */
export function paceFactor(s: EngineState): number {
  const p = s.adapt.pace;
  return p.n < PACE_MIN_SAMPLES ? 1 : clamp(Math.exp(p.mean), 0.6, 1.8);
}
