/** Estudiantes sintéticos para simular la colocación y el estudio sostenido con el currículo completo. */
import type { CourseId } from '@/core/types';
import { TOPICS, UNITS } from '@/curriculum/curriculum';
import { curriculumGraph } from '@/core/engine/graph';
import type { QuizSession } from '@/core/engine';
import { correctAnswer, makeRig, mulberry32, styleResult, wrongAnswer, type Rig } from './helpers';

export interface Profile {
  name: string;
  /** Temas que de verdad domina (cerrado hacia los prerrequisitos). */
  known: Set<number>;
}

const g = () => curriculumGraph();
const courseOf = (i: number) => UNITS.find((u) => u.id === TOPICS[i].unit)!.course;

function closure(seed: Iterable<number>): Set<number> {
  const out = new Set<number>();
  for (const i of seed) {
    out.add(i);
    for (const a of g().ancestors(i).idx) out.add(a);
  }
  return out;
}

/** Primeros `frac` de los temas de un curso (en el orden del currículo), con sus prerrequisitos. */
function prefix(course: CourseId, frac: number): number[] {
  const ids = TOPICS.map((_, i) => i).filter((i) => courseOf(i) === course);
  return ids.slice(0, Math.round(ids.length * frac));
}

export function profiles(): Profile[] {
  const rnd = mulberry32(99);
  const ragged = TOPICS.map((_, i) => i).filter((i) => courseOf(i) === 'precalculo' && rnd() < 0.3);
  return [
    { name: 'novato', known: closure(prefix('precalculo', 0.08)) },
    { name: 'precalculo-mitad', known: closure(prefix('precalculo', 0.5)) },
    { name: 'precalculo-irregular', known: closure(ragged) },
    { name: 'precalculo-completo', known: closure(prefix('precalculo', 1)) },
    { name: 'diferencial-completo', known: closure([...prefix('precalculo', 1), ...prefix('diferencial', 1)]) },
    { name: 'casi-todo', known: closure([...prefix('precalculo', 1), ...prefix('diferencial', 1), ...prefix('integral', 1), ...prefix('multivariable', 0.85)]) },
  ];
}

export const GOALS: Record<string, CourseId[]> = {
  uno: ['precalculo'],
  varios: ['precalculo', 'diferencial'],
  todos: ['precalculo', 'diferencial', 'integral', 'multivariable'],
};

export interface PlacementStats {
  profile: string;
  goal: string;
  asked: number;
  scope: number;
  falseMastered: number;
  falseUnmastered: number;
  /** Preguntas hechas a temas que el estudiante no tiene a su alcance (todos sus prerrequisitos directos fallados). */
  maxMs: number;
  meanMs: number;
  wrong: number;
  /** Preguntas sobre un tema que el estudiante no sabe y cuyo prerrequisito (a cualquier distancia) ya había fallado antes. */
  hopeless: number;
}

export async function simulatePlacement(
  prof: Profile,
  goalName: string,
  seed: number,
  noise = { slip: 0.08, guess: 0.1 },
): Promise<PlacementStats> {
  const rig = await makeRig({ seed });
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleResult('reading'));
  rig.engine.setGoal(GOALS[goalName]);
  const rnd = mulberry32(seed * 7 + 1);
  const gr = g();
  const q: QuizSession = await rig.engine.startPlacement();
  let maxMs = 0;
  let sumMs = 0;
  let n = 0;
  let hopeless = 0;
  const failed = new Set<number>();
  for (let guard = 0; guard < 200; guard++) {
    const v = q.getView();
    if (v.done || !v.problem) break;
    const known = prof.known.has(gr.idx(v.topicId!));
    const ok = known ? rnd() >= noise.slip : rnd() < noise.guess;
    const ti = gr.idx(v.topicId!);
    if (!known && gr.ancestors(ti).idx.some((a) => failed.has(a))) hopeless++;
    if (!ok) failed.add(ti);
    const t0 = performance.now();
    await q.answer(ok ? correctAnswer(v.problem) : wrongAnswer(v.problem), { elapsedMs: 40_000 });
    const dt = performance.now() - t0;
    maxMs = Math.max(maxMs, dt);
    sumMs += dt;
    n++;
  }
  const snap = rig.engine.getSnapshot();
  let falseMastered = 0;
  let falseUnmastered = 0;
  let scope = 0;
  const scopeSet = gr.scopeOf(GOALS[goalName]);
  for (const i of scopeSet) {
    scope++;
    const st = snap.status[gr.ids[i]];
    const mastered = st === 'mastered' || st === 'learned';
    const known = prof.known.has(i);
    if (mastered && !known) falseMastered++;
    if (!mastered && known) falseUnmastered++;
  }
  return {
    profile: prof.name,
    goal: goalName,
    asked: q.getView().summary ? (q.getView().summary as { asked: number }).asked : n,
    scope,
    falseMastered,
    falseUnmastered,
    maxMs,
    meanMs: sumMs / Math.max(1, n),
    wrong: falseMastered + falseUnmastered,
    hopeless,
  };
}

export type { Rig };
