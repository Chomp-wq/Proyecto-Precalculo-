/** Repaso espaciado: escalera de intervalos con ajuste por rapidez. */
import type { TopicRecord } from './state';

export const DAY_MS = 86_400_000;
/** Intervalos en días de cada etapa. Más allá se multiplica por ~2.2. */
export const LADDER = [1, 3, 7, 16, 35, 75];

export function intervalForStage(stage: number): number {
  if (stage < LADDER.length) return LADDER[stage];
  return Math.min(365, Math.round(LADDER[LADDER.length - 1] * 2.2 ** (stage - LADDER.length + 1)));
}

/** 0.85 (lento) … 1.15 (rápido) según el tiempo respecto al esperado. */
export function speedFactor(elapsedMs: number, expectedMs: number): number {
  if (!(elapsedMs > 0) || !(expectedMs > 0)) return 1;
  const r = elapsedMs / expectedMs;
  if (r <= 0.5) return 1.15;
  if (r >= 1.5) return 0.85;
  return 1.15 - ((r - 0.5) / 1) * 0.3;
}

/** Intervalo con la memoria personal (`k`), en días enteros. */
const scaled = (days: number, k: number) => Math.max(1, k < 1 ? Math.floor(days * k) : Math.round(days * k));

/** Programa el primer repaso de un tema recién aprendido. `days` sustituye al intervalo de la etapa. */
export function scheduleFirst(rec: TopicRecord, now: number, stage = 0, k = 1, days = intervalForStage(stage)): void {
  rec.stage = stage;
  rec.stability = scaled(days, k);
  rec.due = now + rec.stability * DAY_MS;
  rec.lastReview = now;
  rec.consecLapses = 0;
}

/** Repaso acertado: sube de etapa y crece el intervalo. */
export function reviewSuccess(rec: TopicRecord, now: number, speed: number, k = 1): void {
  rec.stage += 1;
  rec.stability = scaled(intervalForStage(rec.stage) * speed, k);
  rec.due = now + rec.stability * DAY_MS;
  rec.lastReview = now;
  rec.reviews += 1;
  rec.consecLapses = 0;
}

/** Lapso: intervalo corto. */
export function reviewLapse(rec: TopicRecord, now: number, k = 1): void {
  rec.stage = Math.max(0, rec.stage - 3);
  rec.stability = scaled(intervalForStage(rec.stage), k);
  rec.due = now + Math.min(rec.stability, 3) * DAY_MS;
  rec.lastReview = now;
  rec.lapses += 1;
  rec.consecLapses += 1;
}

/** Cuánto del intervalo propio se concede a un prerrequisito a esa distancia cuando se acierta un tema avanzado. */
export const IMPLICIT_WEIGHT: Record<number, number> = { 1: 0.5, 2: 0.25 };

/**
 * Repaso implícito: acertar un tema avanzado demuestra que sus prerrequisitos siguen en uso. Reprograma el repaso
 * del prerrequisito a, al menos, una fracción de su intervalo (no sube de etapa: es crédito parcial).
 * Devuelve true si cambió el vencimiento.
 */
export function implicitCredit(rec: TopicRecord, dist: number, now: number): boolean {
  const w = IMPLICIT_WEIGHT[dist];
  if (!w || rec.due === null || rec.suspect) return false;
  const next = now + Math.max(1, w * rec.stability) * DAY_MS;
  if (next <= rec.due) return false;
  rec.due = next;
  return true;
}
