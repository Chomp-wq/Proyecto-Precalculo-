import { describe, expect, it } from 'vitest';
import type { CourseId } from '@/core/types';
import { curriculumGraph } from '@/core/engine/graph';
import { applyResult, finalizePlacement, initPlacement, nextQuestion, PLACEMENT_PARAMS, type PlacementResult } from '@/core/engine/placement';
import { correctAnswer, makeRig, mulberry32, runQuiz, styleResult, wrongAnswer } from './helpers';

const g = curriculumGraph();
const GOALS: CourseId[][] = [['precalculo'], ['diferencial'], ['integral'], ['multivariable'], ['precalculo', 'diferencial']];

/** Estado de conocimiento «real»: prefijo aleatorio de una extensión lineal (cerrado bajo prerrequisitos). */
function randomDownset(scope: Set<number>, size: number, rnd: () => number): Set<number> {
  const known = new Set<number>();
  const avail = new Set<number>([...scope].filter((i) => g.prereqs[i].length === 0));
  while (known.size < size && avail.size) {
    const arr = [...avail];
    const pick = arr[Math.floor(rnd() * arr.length)];
    avail.delete(pick);
    known.add(pick);
    for (const d of g.dependents[pick]) if (scope.has(d) && !known.has(d) && g.prereqs[d].every((p) => known.has(p))) avail.add(d);
  }
  return known;
}

function simulateStudent(seed: number, n: number, index: number) {
  const rnd = mulberry32(seed + index);
  const goal = GOALS[index % GOALS.length];
  const scope = g.scopeOf(goal);
  const frac = 0.03 + 0.94 * (index / (n - 1)); // de «casi nada» a «casi todo»
  const known = randomDownset(scope, Math.round(frac * scope.size), rnd);
  const st = initPlacement(g, scope);
  for (;;) {
    const q = nextQuestion(g, st);
    if (q === null) break;
    let res: PlacementResult;
    if (known.has(q)) res = rnd() < 0.92 ? 'correct' : 'wrong'; // 8 % de descuidos
    else res = rnd() < 0.05 ? 'correct' : rnd() < 0.5 ? 'wrong' : 'skip'; // 5 % de suerte
    applyResult(g, st, q, res);
  }
  const mastered = finalizePlacement(g, st);
  let ok = 0;
  for (const i of scope) if (mastered.has(i) === known.has(i)) ok++;
  return { acc: ok / scope.size, asked: st.asked.length, frac };
}

describe('evaluación inicial adaptativa — simulación', () => {
  it('≥ 30 estudiantes sintéticos: precisión por tema ≥ 85 % con ≤ 30 preguntas', () => {
    const N = 40;
    const runs = Array.from({ length: N }, (_, i) => simulateStudent(1000, N, i));
    const mean = runs.reduce((a, r) => a + r.acc, 0) / N;
    const meanQ = runs.reduce((a, r) => a + r.asked, 0) / N;
    console.log(
      `PRECISIÓN colocación: media=${(mean * 100).toFixed(1)} % | mínima=${(Math.min(...runs.map((r) => r.acc)) * 100).toFixed(1)} % | preguntas medias=${meanQ.toFixed(1)} | máx=${Math.max(...runs.map((r) => r.asked))}`,
    );
    expect(mean).toBeGreaterThanOrEqual(0.85);
    expect(Math.max(...runs.map((r) => r.asked))).toBeLessThanOrEqual(30);
  });

  it('es robusta con otras semillas (100 estudiantes en total)', () => {
    for (const seed of [5000, 9000]) {
      const N = 30;
      const mean = Array.from({ length: N }, (_, i) => simulateStudent(seed, N, i)).reduce((a, r) => a + r.acc, 0) / N;
      expect(mean).toBeGreaterThanOrEqual(0.85);
    }
  });

  it('el cierre es consistente: nada dominado con prerrequisitos sin dominar', () => {
    const scope = g.scopeOf(['integral']);
    const st = initPlacement(g, scope);
    const rnd = mulberry32(7);
    for (let k = 0; k < 20; k++) {
      const q = nextQuestion(g, st);
      if (q === null) break;
      applyResult(g, st, q, rnd() < 0.5 ? 'correct' : 'wrong');
    }
    const m = finalizePlacement(g, st);
    for (const i of m) for (const p of g.prereqs[i]) expect(m.has(p)).toBe(true);
  });

  it('elegir la siguiente pregunta tarda < 30 ms con el currículo completo', () => {
    const all = new Set<number>(g.ids.map((_, i) => i));
    const st = initPlacement(g, all);
    nextQuestion(g, st); // calienta cierres transitivos
    const rnd = mulberry32(3);
    let worst = 0;
    for (let k = 0; k < 28; k++) {
      const t0 = performance.now();
      const q = nextQuestion(g, st);
      worst = Math.max(worst, performance.now() - t0);
      if (q === null) break;
      applyResult(g, st, q, rnd() < 0.5 ? 'correct' : 'wrong');
    }
    expect(worst).toBeLessThan(30);
  });

  it('evita repetir tema y favorece la variedad de unidades', () => {
    const st = initPlacement(g, g.scopeOf(['precalculo']));
    const seen = new Set<number>();
    const units: string[] = [];
    for (let k = 0; k < 12; k++) {
      const q = nextQuestion(g, st)!;
      expect(seen.has(q)).toBe(false);
      seen.add(q);
      units.push(g.unitOf[q]);
      applyResult(g, st, q, k % 2 ? 'correct' : 'wrong');
    }
    let sameUnitRuns = 0;
    for (let k = 1; k < units.length; k++) if (units[k] === units[k - 1]) sameUnitRuns++;
    expect(sameUnitRuns).toBeLessThan(6);
  });
});

describe('evaluación inicial — sesión del motor', () => {
  it('termina, marca dominados con cierre consistente y programa repasos', async () => {
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('visual'));
    rig.engine.setGoal(['precalculo']);
    expect(rig.engine.getSnapshot().needsPlacement).toBe(true);
    const scope = g.scopeOf(['precalculo']);
    const rnd = mulberry32(99);
    const known = randomDownset(scope, 90, rnd);
    const q = await rig.engine.startPlacement();
    let answers = 0;
    await runQuiz(q, (id) => {
      answers++;
      return known.has(g.idx(id));
    });
    expect(answers).toBeLessThanOrEqual(PLACEMENT_PARAMS.maxQuestions);
    const view = q.getView();
    expect(view.done).toBe(true);
    const snap = rig.engine.getSnapshot();
    expect(snap.needsPlacement).toBe(false);
    expect(snap.placement.state).toBe('done');
    const masteredIds = Object.entries(snap.status).filter(([, s]) => s === 'mastered').map(([id]) => id);
    expect(masteredIds.length).toBeGreaterThan(30);
    for (const id of masteredIds) {
      for (const p of g.prereqs[g.idx(id)]) expect(snap.status[g.ids[p]]).toBe('mastered');
      expect(rig.engine.getTopic(id).due).not.toBeNull();
    }
    let acc = 0;
    for (const i of scope) if ((snap.status[g.ids[i]] === 'mastered') === known.has(i)) acc++;
    expect(acc / scope.size).toBeGreaterThan(0.8);
    // invariante: listos/en curso solo con prerrequisitos aprendidos
    for (const [id, s] of Object.entries(snap.status)) {
      if (s === 'ready' || s === 'learning') for (const p of g.prereqs[g.idx(id)]) expect(['learned', 'mastered']).toContain(snap.status[g.ids[p]]);
    }
  });

  it('sin retroalimentación por pregunta', async () => {
    const rig2 = await makeRig();
    rig2.engine.setGoal(['precalculo']);
    const q = await rig2.engine.startPlacement();
    const v = q.getView();
    const res = await q.answer(correctAnswer(v.problem!), { elapsedMs: 30000 });
    expect(Object.keys(res).sort()).toEqual(['invalid', 'message', 'view'].filter((k) => k in res).sort());
    expect(JSON.stringify(res)).not.toMatch(/correct|incorrect|verdict/i);
  });

  it('«No lo sé todavía» y entradas ilegibles', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    const before = q.getView().answered;
    const r = await q.answer('ILEGIBLE');
    expect(r.invalid).toBe(true);
    expect(q.getView().answered).toBe(before);
    await q.skip();
    expect(q.getView().answered).toBe(before + 1);
  });

  it('es reanudable: tras reabrir se regenera la misma pregunta', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    for (let k = 0; k < 5; k++) await q.answer(correctAnswer(q.getView().problem!), { elapsedMs: 30000 });
    const v = q.getView();
    expect(v.answered).toBe(5);
    await rig.reopen();
    expect(rig.engine.getSnapshot().placement.state).toBe('active');
    const q2 = await rig.engine.startPlacement();
    const v2 = q2.getView();
    expect(v2.answered).toBe(5);
    expect(v2.topicId).toBe(v.topicId);
    expect(v2.problem!.statement).toBe(v.problem!.statement);
    expect(correctAnswer(v2.problem!)).toBe(correctAnswer(v.problem!));
  });

  it('se puede omitir («empezar desde cero»)', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    rig.engine.skipPlacement();
    const snap = rig.engine.getSnapshot();
    expect(snap.needsPlacement).toBe(false);
    expect(Object.values(snap.status).filter((s) => s === 'mastered')).toHaveLength(0);
    expect(snap.recommended.length).toBeGreaterThan(0);
    await expect(rig.engine.startPlacement()).rejects.toThrow();
  });

  it('exige una meta y termina antes si ya no hay incertidumbre útil', async () => {
    const rig = await makeRig();
    await expect(rig.engine.startPlacement()).rejects.toThrow();
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    let n = 0;
    await runQuiz(q, () => {
      n++;
      return 'skip';
    });
    // quien no sabe nada: se detiene mucho antes de 30 preguntas
    expect(n).toBeLessThan(30);
    expect(rig.engine.getSnapshot().goalProgress.mastered).toBe(0);
  });

  it('wrongAnswer existe', () => {
    expect(wrongAnswer({ answer: { kind: 'number', value: 1 } } as never)).toBe('2');
  });
});
