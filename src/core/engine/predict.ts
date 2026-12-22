/** Éxito esperado y recuerdo estimado: la vara contra la que se comparan los resultados. */
import { AREA_OF_UNIT, areaOfTopic } from './areas';
import type { EngineCore } from './core';
import { DAY_MS } from './srs';
import type { TopicRecord } from './state';
import type { Area } from './types';

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Probabilidad de recordar hoy un tema (0–1). */
export function recallOf(r: TopicRecord, now: number): number {
  if (r.s === 'review') return 0.4;
  if (r.s !== 'learned' && r.s !== 'mastered') return Math.min(r.p, 0.5);
  const days = Math.max(0, now - (r.lastReview ?? r.learnedAt ?? now)) / DAY_MS;
  return 0.9 ** (days / Math.max(1, r.stability)) * (r.suspect ? 0.85 : 1);
}

/** Precalcula los aciertos por área y global, y devuelve la función por tema (barata: sirve para todo el currículo). */
export function predictor(core: EngineCore): (topicId: string) => number {
  const units = core.state.stats.units;
  const total = { n: 0, ok: 0 };
  const areas = new Map<Area, { n: number; ok: number }>();
  for (const [unit, u] of Object.entries(units)) {
    const area = AREA_OF_UNIT.get(unit);
    if (!area) continue;
    const a = areas.get(area) ?? { n: 0, ok: 0 };
    areas.set(area, { n: a.n + u.n, ok: a.ok + u.ok });
    total.n += u.n;
    total.ok += u.ok;
  }
  // Previas tipo Beta encadenadas: global → área → unidad.
  const smooth = (s: { n: number; ok: number } | undefined, prior: number, k: number) => ((s?.ok ?? 0) + prior * k) / ((s?.n ?? 0) + k);
  const global = smooth(total, 0.7, 8);
  const feels = core.state.adapt.feels;
  const bias = feels.length ? -0.08 * (feels.filter((f) => f.feel === 'hard').length / feels.length) : 0;
  const now = core.time();
  return (id) => {
    const i = core.graph.idx(id);
    const area = areaOfTopic(id);
    let e = smooth(units[core.graph.unitOf[i]], smooth(areas.get(area), global, 10), 8);
    let weakest = 1;
    for (const p of core.effPrereqs[i] ?? []) weakest = Math.min(weakest, recallOf(core.rec(core.graph.ids[p]), now));
    const r = core.rec(id);
    e -= 0.3 * Math.max(0, 0.9 - weakest);
    e -= 0.08 * Math.min(3, r.recentFails) + 0.05 * Math.min(2, r.failRounds);
    return clamp(e + bias, 0.05, 0.97);
  };
}

/** 0–1: acierto suavizado en la unidad, el área y global, con prerrequisitos y fallos recientes del tema. */
export function expectedSuccess(core: EngineCore, topicId: string): number {
  return predictor(core)(topicId);
}
