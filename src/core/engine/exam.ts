/**
 * Preparación de un examen: qué falta, a qué ritmo y qué tan listo se está.
 * Contrato en `types.ts` (`ExamConfig`, `ExamView`) y reglas en docs/PLAN_2_2.md.
 */
import { UNITS, UNIT_BY_ID } from '@/curriculum/curriculum';
import type { EngineCore } from './core';
import { EngineError } from './engine';
import { paceOf } from './plan';
import { recallOf } from './predict';
import { DAY_MS } from './srs';
import type { ExamConfig, ExamView } from './types';

export const EXAM_NAME_MAX = 40;
export const EXAM_DEFAULT_NAME = 'Mi examen';
/** Días que se sigue mostrando un examen que ya pasó. */
export const EXAM_PAST_DAYS = 3;
/** Temas por día que se suponen mientras no hay historia. */
const DEFAULT_CAPACITY = 1.5;

export function setExam(core: EngineCore, exam: ExamConfig | null): void {
  if (!exam) {
    core.mutate((s) => {
      s.exam = null;
    });
    return;
  }
  const t = core.time();
  const today = core.dayKey(t);
  if (!Number.isInteger(exam.day) || exam.day < today || exam.day > today + 365) {
    throw new EngineError('unavailable', 'Elige una fecha de examen entre hoy y dentro de un año.');
  }
  const wanted = new Set(exam.units);
  // En el orden del currículo y sin repetidas.
  const units = UNITS.filter((u) => wanted.has(u.id) && u.topics.some((x) => core.isAvailable(x.id))).map((u) => u.id);
  if (!units.length) throw new EngineError('unavailable', 'Elige al menos una unidad con temas disponibles.');
  const name = String(exam.name ?? '').trim().slice(0, EXAM_NAME_MAX).trim() || EXAM_DEFAULT_NAME;
  core.mutate((s) => {
    s.exam = { name, day: exam.day, units, createdAt: t };
    core.log('exam-set', undefined, { day: exam.day, units: units.length });
  });
}

export function examView(core: EngineCore): ExamView | null {
  const e = core.state.exam;
  if (!e || !Array.isArray(e.units)) return null;
  const t = core.time();
  const today = core.dayKey(t);
  const daysLeft = e.day - today;
  if (!Number.isFinite(daysLeft) || daysLeft < -EXAM_PAST_DAYS) return null;

  const g = core.graph;
  const learned = (i: number) => {
    const s = core.state.topics[g.ids[i]]?.s;
    return s === 'learned' || s === 'mastered';
  };
  const perUnit = e.units
    .map((unit) => ({ unit, idx: (UNIT_BY_ID.get(unit)?.topics ?? []).map((x) => g.idx(x.id)).filter((i) => core.avail[i]) }))
    .filter((u) => u.idx.length);
  const topics = perUnit.flatMap((u) => u.idx);
  if (!topics.length) return null;

  // Recorrido en profundidad: cada tema va después de lo que le falta y, en lo demás, en el orden del currículo.
  // Un tema aprendido corta la búsqueda: lo que haya detrás de él no estorba.
  const pending: number[] = [];
  const seen = new Set<number>();
  const need = (i: number) => {
    if (seen.has(i) || learned(i)) return;
    seen.add(i);
    for (const p of [...core.effPrereqs[i]].sort((a, b) => a - b)) need(p);
    pending.push(i);
  };
  topics.forEach(need);

  // Lo aprendido hoy que cuenta: temas del examen o de sus bases (la evaluación inicial no cuenta).
  const base = new Set<number>();
  const collect = (i: number) => {
    if (base.has(i)) return;
    base.add(i);
    core.effPrereqs[i].forEach(collect);
  };
  topics.forEach(collect);
  let done = 0;
  for (const i of base) {
    const r = core.state.topics[g.ids[i]];
    if (r && learned(i) && r.sessions > 0 && r.learnedAt !== null && core.dayKey(r.learnedAt) === today) done++;
  }

  const past = daysLeft < 0;
  const reviewDays = daysLeft <= 1 ? 0 : Math.min(3, Math.max(1, Math.floor(daysLeft / 5)));
  const useful = Math.max(1, daysLeft - reviewDays);
  const perDay = past ? 0 : Math.ceil(pending.length / useful);

  const days = core.state.stats.days;
  const firstDay = Math.min(today, ...Object.keys(days).map(Number));
  const recent = paceOf(days, today, firstDay, 0).learnedPerWeek / 7;
  const capacity = recent > 0 ? Math.max(1, recent) : DEFAULT_CAPACITY;
  const status: ExamView['status'] = past
    ? 'past'
    : !pending.length
      ? 'ready'
      : perDay <= 1.2 * capacity
        ? 'on-track'
        : perDay <= 2.5 * capacity
          ? 'tight'
          : 'late';

  const recall = (i: number) => (learned(i) ? recallOf(core.rec(g.ids[i]), t) : 0);
  const sum = (idx: number[]) => idx.reduce((a, i) => a + recall(i), 0);
  const byUnit = perUnit.map((u) => {
    const ready = u.idx.filter(learned).length;
    return { unit: u.unit, ready, total: u.idx.length, recall: ready ? sum(u.idx) / ready : 0 };
  });
  const own = new Set(topics);
  return {
    name: e.name,
    day: e.day,
    units: [...e.units],
    date: new Date(e.day * DAY_MS).toISOString().slice(0, 10),
    daysLeft,
    topics: topics.map((i) => g.ids[i]),
    ready: topics.filter(learned).length,
    pending: pending.map((i) => g.ids[i]),
    extra: pending.filter((i) => !own.has(i)).length,
    perDay,
    reviewDays,
    status,
    today: { done, target: past ? 0 : Math.ceil((pending.length + done) / useful) },
    byUnit,
    readiness: sum(topics) / topics.length,
  };
}
