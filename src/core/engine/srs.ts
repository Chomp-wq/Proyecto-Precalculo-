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

/** Programa el primer repaso de un tema recién aprendido. */
export function scheduleFirst(rec: TopicRecord, now: number, stage = 0): void {
  rec.stage = stage;
  rec.stability = intervalForStage(stage);
  rec.due = now + rec.stability * DAY_MS;
  rec.lastReview = now;
  rec.consecLapses = 0;
}

/** Repaso acertado: sube de etapa y crece el intervalo. */
export function reviewSuccess(rec: TopicRecord, now: number, speed: number): void {
  rec.stage += 1;
  rec.stability = Math.max(1, Math.round(intervalForStage(rec.stage) * speed));
  rec.due = now + rec.stability * DAY_MS;
  rec.lastReview = now;
  rec.reviews += 1;
  rec.consecLapses = 0;
}

/** Lapso: intervalo corto. */
export function reviewLapse(rec: TopicRecord, now: number): void {
  rec.stage = Math.max(0, rec.stage - 3);
  rec.stability = intervalForStage(rec.stage);
  rec.due = now + Math.min(rec.stability, 3) * DAY_MS;
  rec.lastReview = now;
  rec.lapses += 1;
  rec.consecLapses += 1;
}
