/** Diagnóstico de errores, variantes, errores por corregir, repaso implícito, tope de repasos y plan de hoy. */
import { describe, expect, it } from 'vitest';
import { createEngine, type Engine, type EngineDeps } from '@/core/engine';
import { computeStreak, dailyProgress, paceOf, readDailyGoal, unitStrengths } from '@/core/engine/plan';
import { REVIEW_DAILY_CAP } from '@/core/engine/snapshot';
import { MISTAKES_MAX, pruneMistakes } from '@/core/engine/mistakes';
import { DAY_MS } from '@/core/engine/srs';
import { correctAnswer, fakeCheck, learnFast, learnTopo, makeRig, onboarded, runQuiz, solveBad, solveOk, styleResult, topoOrder, wrongAnswer, type Rig } from './helpers';

const ids = topoOrder();

async function withDeps(extra: Partial<EngineDeps>): Promise<{ rig: Rig; engine: Engine }> {
  const rig = await makeRig();
  const engine = await createEngine({ ...rig.deps, ...extra });
  engine.acceptPledge();
  engine.setStyleResult(styleResult('reading'));
  engine.setGoal(['precalculo']);
  engine.skipPlacement();
  return { rig, engine };
}

describe('diagnóstico de errores (checkProblem)', () => {
  const checkProblem: EngineDeps['checkProblem'] = (p, a) =>
    String(a) === correctAnswer(p) ? { verdict: 'correct' } : { verdict: 'incorrect', message: 'Parece que cambiaste un signo' };

  it('el mensaje específico llega a la práctica y al repaso', async () => {
    const { rig, engine } = await withDeps({ checkProblem });
    const s = await engine.startTopic(ids[0]);
    const r = solveBad(s);
    expect(r.outcome).toBe('incorrect');
    expect(r.message).toBe('Parece que cambiaste un signo');
    solveOk(s);
    s.finish();
    // Repaso
    await learnFast({ engine } as unknown as Rig, ids[1]).catch(() => undefined);
    rig.clock.days(2);
    engine.tick();
    const rv = await engine.startReview();
    const v = rv.getView();
    const res = rv.submit(wrongAnswer(v.problem!), { elapsedMs: 40_000 });
    expect(res.message).toBe('Parece que cambiaste un signo');
  });

  it('sin checkProblem se usa check; en evaluaciones nunca se muestra el mensaje', async () => {
    const { engine } = await withDeps({});
    const s = await engine.startTopic(ids[0]);
    expect(solveBad(s).message).toBe('Revisa tu resultado');
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('reading'));
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    const out = await q.answer(wrongAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    expect(out.invalid).toBe(false);
    expect(out.message).toBeUndefined();
  });
});

describe('el mensaje de checkProblem no aparece en evaluaciones', () => {
  const checkProblem: EngineDeps['checkProblem'] = (p, a) =>
    String(a) === correctAnswer(p) ? { verdict: 'correct' } : { verdict: 'incorrect', message: 'Parece que cambiaste un signo' };

  it('ni en la evaluación inicial ni en la comprobación de conocimiento (con checkProblem inyectado)', async () => {
    const rig = await makeRig();
    const engine = await createEngine({ ...rig.deps, checkProblem });
    engine.acceptPledge();
    engine.setStyleResult(styleResult('reading'));
    engine.setGoal(['precalculo']);
    const q = await engine.startPlacement();
    const out = await q.answer(wrongAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    expect(out.message).toBeUndefined();
    // Comprobación de conocimiento: se aprenden temas hasta que sea obligatoria.
    const rig2 = await onboarded();
    const eng2 = await createEngine({ ...rig2.deps, checkProblem });
    eng2.acceptPledge();
    eng2.setStyleResult(styleResult('reading'));
    eng2.setGoal(['precalculo']);
    eng2.skipPlacement();
    for (const id of ids.slice(0, 12)) await learnFast({ engine: eng2 } as unknown as Rig, id).catch(() => undefined);
    // La comprobación se abre aunque todavía no sea obligatoria: la prueba no depende de ese umbral.
    const k = await eng2.startKnowledgeCheck();
    const kp = k.getView().problem;
    expect(kp).toBeTruthy();
    const o = await k.answer(wrongAnswer(kp!), { elapsedMs: 30_000 });
    expect(o.message).toBeUndefined();
  });
});

describe('variantes del ejercicio', () => {
  it('tras un fallo se insiste en la misma variante', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    const failed = s.getView().problem.variant;
    solveBad(s);
    s.next();
    expect(s.getView().problem.variant).toBe(failed);
    solveOk(s);
    s.finish();
  });

  it('no se aprende acertando siempre la misma variante: hacen falta variantes distintas', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    const seen = new Set<string>();
    let learned = false;
    for (let k = 0; k < 12 && !learned; k++) {
      seen.add(s.getView().problem.variant);
      learned = solveOk(s).learned;
      if (!learned) s.next();
    }
    expect(learned).toBe(true);
    expect(seen.size).toBeGreaterThanOrEqual(2);
  });

  it('si el contenido ignora la variante pedida no se atasca (se relaja la exigencia)', async () => {
    const rig = await makeRig();
    const base = rig.deps.content.loadTopic;
    rig.deps.content.loadTopic = async (id) => {
      const c = await base(id);
      return { ...c, generate: (rng, o) => ({ ...c.generate(rng, o), variant: 'a' }) };
    };
    const engine = await createEngine(rig.deps);
    engine.acceptPledge();
    engine.setStyleResult(styleResult('reading'));
    engine.setGoal(['precalculo']);
    engine.skipPlacement();
    const s = await engine.startTopic(ids[0]);
    let learned = false;
    for (let k = 0; k < 14 && !learned; k++) {
      learned = solveOk(s).learned;
      if (!learned) s.next();
    }
    expect(learned).toBe(true);
  });
});

describe('errores por corregir', () => {
  it('se guardan al fallar y salen de la lista tras 2 aciertos seguidos de esa variante', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    const variant = s.getView().problem.variant;
    solveBad(s);
    s.finish();
    let snap = rig.engine.getSnapshot();
    expect(snap.mistakes.count).toBe(1);
    expect(snap.mistakes.items[0]).toMatchObject({ topic: ids[0], variant });
    expect(snap.plan.some((p) => p.kind === 'fix')).toBe(true);

    const fix = await rig.engine.startFixMistakes();
    const v0 = fix.getView();
    expect(v0.mode).toBe('fix');
    expect(v0.problem!.variant).toBe(variant); // ejercicio nuevo de la misma variante
    expect(fix.submit(correctAnswer(v0.problem!), { elapsedMs: 40_000 }).outcome).toBe('correct');
    expect(rig.engine.getSnapshot().mistakes.count).toBe(1); // un acierto no basta
    // Segundo acierto en una nueva sesión.
    fix.next();
    const fix2 = await rig.engine.startFixMistakes();
    const v1 = fix2.getView();
    fix2.submit(correctAnswer(v1.problem!), { elapsedMs: 40_000 });
    snap = rig.engine.getSnapshot();
    expect(snap.mistakes.count).toBe(0);
    await expect(rig.engine.startFixMistakes()).rejects.toThrow();
  });

  it('un fallo en la sesión reinicia el avance y no mueve el calendario de repasos', async () => {
    const rig = await onboarded();
    await learnFast(rig, ids[0]);
    const due = rig.engine.getTopic(ids[0]).due;
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    s.finish();
    const before = rig.engine.getTopic(ids[0]).due;
    const fix = await rig.engine.startFixMistakes();
    fix.submit(wrongAnswer(fix.getView().problem!), { elapsedMs: 40_000 });
    expect(rig.engine.getTopic(ids[0]).due).toBe(before);
    expect(due).not.toBeNull();
    expect(rig.engine.getSnapshot().mistakes.count).toBe(1);
  });

  it('tiene tope y caducidad', () => {
    const now = 100 * DAY_MS;
    const many = Array.from({ length: 50 }, (_, k) => ({ topic: 't' + k, variant: 'a', at: now - k * 1000, fails: 1, streak: 0 }));
    expect(pruneMistakes(many, now)).toHaveLength(MISTAKES_MAX);
    expect(pruneMistakes([{ topic: 'x', variant: 'a', at: now - 31 * DAY_MS, fails: 1, streak: 0 }], now)).toHaveLength(0);
  });
});

describe('repaso: prioridad, tope diario y repaso implícito', () => {
  it('con 100 temas dominados por la colocación solo tocan 20 al día, los más urgentes primero', async () => {
    const rig = await makeRig();
    const e = rig.engine;
    e.acceptPledge();
    e.setStyleResult(styleResult('reading'));
    e.setGoal(['precalculo', 'diferencial']);
    await runQuiz(await e.startPlacement(), () => true);
    rig.clock.days(40); // todo vence
    e.tick();
    const snap = e.getSnapshot();
    expect(snap.dueTotal).toBeGreaterThan(100);
    expect(snap.dueReviews).toHaveLength(REVIEW_DAILY_CAP);
    // Se hacen dos sesiones de 10: el tope se agota.
    for (let k = 0; k < 2; k++) {
      const r = await e.startReview();
      for (let v = r.getView(); v.phase !== 'done' && v.problem; v = r.getView()) {
        r.submit(correctAnswer(v.problem), { elapsedMs: 40_000 });
        r.next();
      }
    }
    expect(e.getSnapshot().dueReviews).toHaveLength(0);
    expect(e.getSnapshot().dueTotal).toBeGreaterThan(80);
    rig.clock.days(1);
    e.tick();
    expect(e.getSnapshot().dueReviews.length).toBeGreaterThan(0);
  });

  it('acertar un tema avanzado da crédito parcial a sus prerrequisitos', async () => {
    const rig = await onboarded();
    const learned = await learnTopo(rig, 12);
    const g = (await import('@/core/engine/graph')).curriculumGraph();
    // Un tema aprendido con un prerrequisito directo también aprendido.
    const adv = learned.find((id) => g.prereqs[g.idx(id)].some((p) => learned.includes(g.ids[p])))!;
    const pre = g.ids[g.prereqs[g.idx(adv)].find((p) => learned.includes(g.ids[p]))!];
    rig.clock.days(2);
    rig.engine.tick();
    const preDue0 = rig.engine.getTopic(pre).due!;
    expect(rig.engine.getDueReviews()).toContain(pre);
    // Se repasa solo el tema avanzado.
    const r = await rig.engine.startReview();
    for (let guard = 0; guard < 20 && r.getView().phase !== 'done'; guard++) {
      const v = r.getView();
      if (v.topicId === adv) {
        r.submit(correctAnswer(v.problem!), { elapsedMs: 40_000 });
        break;
      }
      r.showSolution();
      r.next();
    }
    expect(rig.engine.getTopic(pre).due!).toBeGreaterThan(preDue0);
  });
});

describe('meta diaria, racha y ritmo', () => {
  it('lee metas válidas y rechaza basura', () => {
    expect(readDailyGoal({ kind: 'exercises', n: 10 })).toEqual({ kind: 'exercises', n: 10 });
    expect(readDailyGoal({ kind: 'x', n: 3 })).toEqual({ kind: 'minutes', n: 10 });
    expect(readDailyGoal(undefined)).toEqual({ kind: 'minutes', n: 10 });
    expect(dailyProgress({ kind: 'minutes', n: 10 }, { minutes: 4, exercises: 3, correct: 3 })).toMatchObject({ done: 4, pct: 0.4, reached: false });
    expect(dailyProgress({ kind: 'exercises', n: 5 }, { minutes: 1, exercises: 6, correct: 3 })).toMatchObject({ pct: 1, reached: true });
  });

  it('el motor guarda la meta y la muestra con el avance de hoy', async () => {
    const rig = await onboarded();
    expect(rig.engine.getSnapshot().daily.goal).toEqual({ kind: 'minutes', n: 10 });
    rig.engine.setDailyGoal({ kind: 'exercises', n: 5 });
    const s = await rig.engine.startTopic(ids[0]);
    solveOk(s);
    s.next();
    solveOk(s);
    const d = rig.engine.getSnapshot().daily;
    expect(d.goal).toEqual({ kind: 'exercises', n: 5 });
    expect(d.done).toBe(2);
    const e2 = await rig.reopen();
    expect(e2.getSnapshot().daily.goal.n).toBe(5);
  });

  const mk = (list: number[]) => Object.fromEntries(list.map((d) => [String(d), { minutes: 1, exercises: 2, correct: 2 }]));
  it('racha con un día de gracia por semana', () => {
    expect(computeStreak(mk([97, 98, 99, 100]), 100)).toEqual({ streak: 4, graceDay: null });
    // Falta el 99: se perdona una vez.
    expect(computeStreak(mk([96, 97, 98, 100]), 100).streak).toBe(4);
    // Dos faltas dentro de la misma semana: se rompe en la segunda.
    expect(computeStreak(mk([95, 96, 98, 100]), 100).streak).toBe(2);
    // Dos faltas separadas por 7 o más días: ambas se perdonan.
    expect(computeStreak(mk([90, 91, 93, 94, 95, 96, 97, 98, 100]), 100).streak).toBe(9);
    // Hoy sin practicar no rompe; ayer y hoy sin practicar sí (si antes no había racha que perdonar).
    expect(computeStreak(mk([98, 99]), 100).streak).toBe(2);
    expect(computeStreak(mk([97, 98]), 100).streak).toBe(2); // ayer sin practicar: gracia
    expect(computeStreak(mk([96, 97]), 100).streak).toBe(0); // dos días sin practicar
    expect(computeStreak({}, 100).streak).toBe(0);
  });

  it('puntos fuertes, por reforzar y ritmo real', () => {
    const u = unitStrengths({ a: { n: 20, ok: 19 }, b: { n: 10, ok: 4 }, c: { n: 3, ok: 0 }, d: { n: 9, ok: 6 } });
    expect(u.strong.map((x) => x.unit)).toEqual(['a']);
    expect(u.weak.map((x) => x.unit)).toEqual(['b', 'd']);
    const days = { '100': { minutes: 1, exercises: 1, correct: 1, learned: 3 }, '95': { minutes: 1, exercises: 1, correct: 1, learned: 4 } };
    const p = paceOf(days, 100, 94, 70);
    expect(p.learnedPerWeek).toBe(7); // 7 temas en la ventana mínima de 7 días
    expect(p.etaDays).toBe(70);
    expect(paceOf({}, 100, 100, 5).etaDays).toBeNull();
    expect(paceOf({}, 100, 100, 0).etaDays).toBe(0);
  });
});

describe('plan de hoy', () => {
  it('ordena: repasos, errores y tema siguiente; una sola vez cada cosa', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const s = await rig.engine.startTopic(rig.engine.getSnapshot().next!);
    solveBad(s);
    s.finish();
    rig.clock.days(2);
    rig.engine.tick();
    const kinds = rig.engine.getSnapshot().plan.map((p) => p.kind);
    expect(kinds.slice(0, 3)).toEqual(['review', 'fix', 'topic']);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it('antes de la colocación el plan es solo la evaluación', async () => {
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('reading'));
    rig.engine.setGoal(['precalculo']);
    expect(rig.engine.getSnapshot().plan).toEqual([{ kind: 'placement', started: false }]);
  });
});

void fakeCheck;
