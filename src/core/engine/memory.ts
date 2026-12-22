/** Memoria personal: multiplicador `k` de los intervalos, ajustado con los repasos hechos en fecha. */
import { DAY_MS } from './srs';
import type { EngineState, TopicRecord } from './state';

/** Acierto que se busca en los repasos. */
export const MEMORY_TARGET = 0.88;
export const MEMORY_MIN_SAMPLES = 5;
const LIMIT = Math.log(2);

/** `k` que se aplica a los intervalos (1 mientras haya pocos datos). */
export function memoryFactor(s: EngineState): number {
  const m = s.adapt.memory;
  return m.n < MEMORY_MIN_SAMPLES ? 1 : Math.exp(m.lnk);
}

/**
 * Anota un repaso (llamar ANTES de reprogramarlo). No cuentan los anticipados (< 80 % del intervalo) ni los fallos
 * muy atrasados: olvidar después de dejarlo pasar más del doble no dice nada del intervalo propuesto.
 * Los sospechosos y los de reloj alterado no se deben pasar.
 */
export function noteReview(s: EngineState, r: TopicRecord, ok: boolean, now: number): void {
  if (r.lastReview === null || !(r.stability > 0)) return;
  const ratio = (now - r.lastReview) / (r.stability * DAY_MS);
  if (ratio < 0.8 || (!ok && ratio > 2.5)) return;
  const m = s.adapt.memory;
  const eta = 0.08 + 0.27 * Math.exp(-m.n / 20);
  m.lnk = Math.min(LIMIT, Math.max(-LIMIT, m.lnk + eta * ((ok ? 1 : 0) - MEMORY_TARGET)));
  m.n += 1;
  m.ok += ((ok ? 1 : 0) - m.ok) * Math.max(0.05, 1 / m.n);
}
