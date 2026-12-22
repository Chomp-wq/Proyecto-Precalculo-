/** Adaptación 2.1: unidades de cada módulo y su integración con el motor. */
import { describe, expect, it } from 'vitest';
import type { ErrorKind } from '@/core/types';
import { TOPICS, UNITS } from '@/curriculum/curriculum';
import { AREA_OF_UNIT } from '@/core/engine/areas';
import { noteError, wearHabits } from '@/core/engine/habits';
import { isSuspiciouslyFast } from '@/core/engine/integrity';
import { memoryFactor, noteReview } from '@/core/engine/memory';
import { notePace, paceFactor } from '@/core/engine/pace';
import { expectedSuccess } from '@/core/engine/predict';
import { applyVote, attributeOutcome } from '@/core/engine/profile';
import { emptyProfile, emptyTopic, initialState, normalizeState } from '@/core/engine/state';
import { DAY_MS } from '@/core/engine/srs';
import { goalSuggestion } from '@/core/engine/plan';
import type { EngineCore } from '@/core/engine/core';
import type { EngineDeps } from '@/core/engine';
import { correctAnswer, learnFast, makeProblem, makeRig, makeRng, onboarded, solveBad, solveOk, styleResult, topoOrder, type Rig } from './helpers';

const ids = topoOrder();
const core = (rig: Rig) => (rig.engine as unknown as { core: EngineCore }).core;

/** Motor cuyo verificador etiqueta los fallos con un tipo de descuido. */
async function withKind(kind: ErrorKind): Promise<Rig> {
  const rig = await onboarded();
  const deps = rig.deps as EngineDeps;
  deps.checkProblem = (p, a) => (String(a) === correctAnswer(p) ? { verdict: 'correct' } : { verdict: 'incorrect', kind });
  return rig;
}

/** Tres temas con dos fallos cada uno. */
async function failSomeTopics(rig: Rig) {
  for (const id of ids.slice(0, 3)) {
    await learnFast(rig, id);
    const s = await rig.engine.startTopic(id);
    solveBad(s);
    s.next();
    solveBad(s);
    s.finish();
  }
}

describe('adaptación: módulos', () => {
  it('cada unidad del currículo tiene área', () => {
    for (const u of UNITS) expect(AREA_OF_UNIT.has(u.id), u.id).toBe(true);
  });

  it('ritmo: se usa desde 8 datos, acotado, y solo baja el umbral de rapidez', () => {
    const s = initialState(0);
    for (let k = 0; k < 7; k++) notePace(s, 10_000, 60_000);
    expect(paceFactor(s)).toBe(1);
    notePace(s, 10_000, 60_000);
    expect(paceFactor(s)).toBe(0.6);
    const p = makeProblem(makeRng(1), 1);
    expect(isSuspiciouslyFast(p, 5000)).toBe(true);
    expect(isSuspiciouslyFast(p, 5000, 0.6)).toBe(false);
    expect(isSuspiciouslyFast(p, 6500, 1.8)).toBe(false); // nunca sube
  });

  it('memoria: crece con aciertos en fecha, baja con fallos e ignora repasos anticipados', () => {
    const s = initialState(0);
    const r = { ...emptyTopic(), lastReview: 0, stability: 10, reviews: 1 };
    for (let k = 0; k < 20; k++) noteReview(s, r, true, 3 * DAY_MS);
    expect(s.adapt.memory.n).toBe(0);
    for (let k = 0; k < 20; k++) noteReview(s, r, true, 10 * DAY_MS);
    expect(memoryFactor(s)).toBeGreaterThan(1.2);
    for (let k = 0; k < 60; k++) noteReview(s, r, false, 10 * DAY_MS);
    expect(memoryFactor(s)).toBeCloseTo(0.5);
  });

  it('hábitos: se activan con 3 apariciones en 2 temas y los aciertos los desgastan', () => {
    const s = initialState(0);
    expect(noteError(s, 'sign', ids[0])).toBe(false);
    expect(noteError(s, 'sign', ids[0])).toBe(false);
    expect(noteError(s, 'sign', ids[0])).toBe(false); // un solo tema
    expect(noteError(s, 'sign', ids[1])).toBe(true);
    let solved: ErrorKind[] = [];
    for (let k = 0; k < 40 && !solved.length; k++) solved = wearHabits(s, ids[0]);
    expect(solved).toEqual(['sign']);
    expect(s.adapt.habits.sign).toBeUndefined();
  });

  it('el formato que rinde más de lo esperado pasa a ser el principal; con datos neutros no cambia', () => {
    const p = emptyProfile();
    p.declared = p.effective = { visual: 0.1, auditory: 0.1, reading: 0.7, kinesthetic: 0.1 };
    p.primary = 'reading';
    const run = (m: 'reading' | 'visual', result: number) =>
      attributeOutcome(p, { ms: { [m]: 60_000 } }, { score: result, result, expected: 0.6, firstOk: true, fast: false, exercises: 3, failed: false }, 'algebra');
    for (let k = 0; k < 10; k++) run('reading', 0.6);
    expect(p.primary).toBe('reading');
    for (let k = 0; k < 6; k++) run('visual', 1);
    expect(p.primary).toBe('visual');
    for (let k = 0; k < 60; k++) run('visual', 0.6);
    expect(p.primary).toBe('visual');
  });

  it('votar varias veces que otro formato sirvió lo vuelve principal; votar por todos no cambia nada', () => {
    const start = () => ({ ...emptyProfile(), declared: { visual: 0.2, auditory: 0.15, reading: 0.45, kinesthetic: 0.2 }, primary: 'reading' as const });
    const p = start();
    const changes = Array.from({ length: 8 }, () => applyVote(p, 'kinesthetic', true, 'algebra')).flat();
    expect(changes).toEqual([{ kind: 'modality', prev: 'reading', next: 'kinesthetic' }]);
    const q = start();
    const none = Array.from({ length: 24 }, (_, i) => applyVote(q, (['visual', 'auditory', 'reading', 'kinesthetic'] as const)[i % 4], true, 'algebra')).flat();
    expect(none).toEqual([]);
  });

  it('meta: propone otra solo con datos suficientes y lejos de la actual', () => {
    const days = (m: number, n: number) => Object.fromEntries(Array.from({ length: n }, (_, k) => [String(99 - k), { minutes: m, exercises: 3, correct: 3 }]));
    expect(goalSuggestion({ kind: 'minutes', n: 10 }, days(30, 4), 100)).toBeNull();
    expect(goalSuggestion({ kind: 'minutes', n: 10 }, days(12, 9), 100)).toBeNull();
    expect(goalSuggestion({ kind: 'minutes', n: 10 }, days(30, 9), 100)!.to).toEqual({ kind: 'minutes', n: 20 });
    expect(goalSuggestion({ kind: 'minutes', n: 20 }, days(6, 9), 100)!.to).toEqual({ kind: 'minutes', n: 5 });
  });

  it('el éxito esperado baja tras fallar en el tema', async () => {
    const rig = await onboarded();
    const before = expectedSuccess(core(rig), ids[0]);
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    expect(expectedSuccess(core(rig), ids[0])).toBeLessThan(before);
  });
});

describe('adaptación: práctica', () => {
  it('tras 2 fallos seguidos viene un guiado que no suma, no resta ni se anula', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    s.next();
    expect(solveBad(s).guidedNext).toBe(true);
    const trust = rig.engine.getSnapshot().integrity.trust;
    const { attempts } = rig.engine.getTopic(ids[0]);
    const v = s.next();
    expect(v.phase).toBe('guided');
    expect(v.exerciseNumber).toBe(2);
    s.reportFocusLost();
    expect(solveOk(s).outcome).toBe('ignored');
    expect(s.hint()).toBeNull();
    expect(s.showSolution()).toEqual([]);
    expect(s.getView().problem).toBe(v.problem);
    const after = s.finishGuided();
    expect(after.phase).toBe('answering');
    expect(after.exerciseNumber).toBe(3);
    expect(after.problem.variant).toBe(v.problem.variant);
    expect(rig.engine.getTopic(ids[0]).attempts).toBe(attempts);
    expect(rig.engine.getSnapshot().integrity.trust).toBe(trust);
  });

  it('se puede pedir tras un fallo, máximo uno por cada dos fallados; sin pasos `ask` no hay', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    expect(s.getView().canGuide).toBe(true);
    expect(s.startGuided().phase).toBe('guided');
    s.finishGuided();
    solveBad(s);
    expect(s.getView().canGuide).toBe(false);
    const plain = await onboarded({ content: { askSteps: 0 } });
    const p = await plain.engine.startTopic(ids[0]);
    solveBad(p);
    expect(p.getView().canGuide).toBe(false);
    expect(p.startGuided().phase).toBe('feedback');
    p.next();
    expect(solveBad(p).guidedNext).toBeUndefined(); // no se ofrece lo que no hay
    expect(p.next().phase).toBe('answering');
  });

  it('descuido: conserva un acierto de la racha una sola vez y siguen haciendo falta 3', async () => {
    const rig = await withKind('sign');
    const s = await rig.engine.startTopic(ids[0]);
    s.hint();
    solveOk(s);
    s.next();
    solveOk(s);
    s.next();
    solveOk(s);
    s.next();
    expect(s.getView().streak).toBe(2);
    expect(solveBad(s).slip).toBe(true);
    expect(s.getView().streak).toBe(1);
    s.next();
    expect(solveOk(s).learned).toBe(false);
    s.next();
    expect(solveOk(s).learned).toBe(true);
  });
});

describe('adaptación: hábitos, repaso y avisos', () => {
  it('detecta el hábito, avisa en la lección y lo pone primero en «Corrige tus errores»', async () => {
    const rig = await withKind('sign');
    await failSomeTopics(rig);
    const { adapt } = rig.engine.getSnapshot();
    expect(adapt.habits[0]).toMatchObject({ kind: 'sign' });
    const habit = adapt.notices.find((n) => n.kind === 'habit')!;
    expect(habit.undoable).toBe(false);
    for (const n of adapt.notices) rig.engine.seeAdaptation(n.id);
    expect(rig.engine.getSnapshot().adapt.unseen).toBeNull();
    expect(rig.engine.planLesson(ids[0]).watchFor?.kind).toBe('sign');
    expect((await rig.engine.startFixMistakes()).getView().problem).not.toBeNull();
  });

  it('rateTopic ajusta solo el primer repaso y no acumula', async () => {
    const rig = await onboarded();
    await learnFast(rig, ids[0]);
    const t = rig.clock.wall;
    const due = () => (rig.engine.getTopic(ids[0]).due! - t) / DAY_MS;
    expect(due()).toBe(3);
    rig.engine.rateTopic(ids[0], 'easy');
    rig.engine.rateTopic(ids[0], 'easy');
    expect(due()).toBe(5);
    rig.engine.rateTopic(ids[0], 'hard');
    expect(due()).toBe(1);
    rig.engine.rateTopic(ids[0], 'ok');
    expect(due()).toBe(3);
    rig.clock.days(4);
    rig.engine.rateTopic(ids[0], 'easy'); // ya toca: no se pospone
    expect(due()).toBe(3);
  });

  it('atasco: durante 20 h se propone otra cosa y el tema sigue en «Continuar»', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ids[0]);
    for (let k = 0; k < 6; k++) {
      solveBad(s);
      s.next();
      s.finishGuided();
    }
    s.finish();
    const snap = rig.engine.getSnapshot();
    expect(snap.next).not.toBe(ids[0]);
    expect(snap.nextReason?.kind).toBe('change-of-air');
    expect(snap.continueLearning[0].id).toBe(ids[0]);
    rig.clock.days(1);
    expect(rig.engine.getSnapshot().next).toBe(ids[0]);
    expect(rig.engine.getSnapshot().nextReason?.kind).toBe('continue');
  });

  it('atasco con prerrequisito flojo: propone reforzarlo y, al hacerlo, volver al tema', async () => {
    const rig = await onboarded();
    const t = TOPICS.find((x) => x.prereqs.length === 1 && TOPICS.find((y) => y.id === x.prereqs[0])!.prereqs.length === 0)!;
    const pre = t.prereqs[0];
    await learnFast(rig, pre);
    const s = await rig.engine.startTopic(t.id);
    for (let k = 0; k < 6; k++) {
      solveBad(s);
      s.next();
      s.finishGuided();
    }
    s.finish();
    let snap = rig.engine.getSnapshot();
    expect(snap.nextReason?.kind).toBe('reinforce');
    expect(snap.next).toBe(pre);
    // El plan de hoy propone lo mismo que la tarjeta principal.
    expect(snap.plan.find((p) => p.kind === 'topic')).toMatchObject({ topicId: pre });
    rig.clock.advance(60_000);
    await learnFast(rig, pre);
    snap = rig.engine.getSnapshot();
    expect(snap.next).toBe(t.id);
    expect(snap.nextReason).toMatchObject({ kind: 'continue', why: expect.stringContaining('Ya reforzaste') });
  });

  it('repasar antes un prerrequisito olvidado', async () => {
    const rig = await onboarded();
    const t = TOPICS.find((x) => x.prereqs.length === 1 && TOPICS.find((y) => y.id === x.prereqs[0])!.prereqs.length === 0)!;
    await learnFast(rig, t.prereqs[0]);
    expect(rig.engine.planLesson(t.id).refresh).toEqual([]);
    rig.clock.days(30);
    expect(rig.engine.planLesson(t.id).refresh).toEqual([{ topicId: t.prereqs[0], reason: 'forgotten' }]);
  });

  it('cambia el orden con aviso y «Prefiero como antes» lo restaura y lo fija', async () => {
    const rig = await onboarded();
    for (const id of ids.slice(0, 3)) await learnFast(rig, id);
    const n = rig.engine.getSnapshot().adapt.unseen!;
    expect(n).toMatchObject({ kind: 'approach', undoable: true });
    expect(rig.engine.getSnapshot().profile.approach).toBe('practice-first');
    rig.engine.undoAdaptation(n.id);
    const snap = rig.engine.getSnapshot();
    expect(snap.profile.approach).toBe('balanced');
    expect(snap.profile.locked.approach).toBe(true);
    expect(snap.adapt.unseen).toBeNull();
  });

  it('panorama: fallar el primer ejercicio no basta para cambiar el ritmo; rendir claramente menos, sí', () => {
    const run = (result: number, usage = true) => {
      const p = { ...emptyProfile(), pacing: 'global' as const };
      const o = { score: 0, firstOk: false, fast: false, exercises: 5, failed: false, result, expected: 0.7 };
      return [1, 2, 3, 4].flatMap(() => attributeOutcome(p, usage ? { ms: { visual: 60_000 } } : undefined, o, 'algebra')).filter((c) => c.kind === 'pacing');
    };
    expect(run(0.65)).toEqual([]);
    expect(run(0.4, false)).toEqual([]);
    expect(run(0.4)).toHaveLength(1);
  });

  it('ritmo por pasos: saltar pronto y que vaya bien lleva a panorama', async () => {
    const rig = await onboarded();
    for (const id of ids.slice(0, 3)) {
      rig.engine.reportLessonUsage(id, { blocks: { reading: 60_000 }, steps: { seen: 1, total: 6 } });
      await learnFast(rig, id);
    }
    expect(rig.engine.getSnapshot().profile.pacing).toBe('global');
  });

  it('repetir el cuestionario reinicia formatos, no memoria ni hábitos', async () => {
    const rig = await withKind('sign');
    await failSomeTopics(rig);
    core(rig).state.adapt.memory.n = 9;
    rig.engine.setStyleResult(styleResult('visual'));
    expect(core(rig).state.adapt.memory.n).toBe(9);
    expect(rig.engine.getSnapshot().adapt.habits).toHaveLength(1);
    rig.engine.resetProgress();
    expect(rig.engine.getSnapshot().adapt).toMatchObject({ memory: null, habits: [], notices: [], areas: [] });
  });
});

describe('adaptación: estado', () => {
  it('lee un avance de la 2.0 sin pérdida', () => {
    const old = JSON.parse(JSON.stringify(initialState(0))) as Record<string, any>;
    delete old.adapt;
    for (const k of ['fx', 'areaFx', 'areaPrimary', 'areaLocks', 'lastSwitch', 'stepSignals']) delete old.profile[k];
    const { firstDays: _f, stuckAt: _s, ...topic } = { ...emptyTopic(), s: 'learned', stability: 16 };
    old.topics = { [ids[0]]: topic };
    old.profile.primary = 'auditory';
    for (const v of [1, 2]) {
      const st = normalizeState({ ...old, v }, 0);
      expect(st.topics[ids[0]]).toMatchObject({ s: 'learned', stability: 16, firstDays: 0, stuckAt: null });
      expect(st.profile.primary).toBe('auditory');
      expect(st.profile.fx.visual).toEqual({ d: 0, n: 0 });
      expect(st.adapt.notices).toEqual([]);
    }
  });

  it('lo aprendido sobre la persona viaja en el respaldo y sobrevive a cerrar la app', async () => {
    const rig = await withKind('sign');
    await failSomeTopics(rig);
    const before = rig.engine.getSnapshot().adapt;
    const code = await rig.engine.exportBackup();
    await rig.reopen();
    expect(rig.engine.getSnapshot().adapt).toEqual(before);
    const other = await makeRig({ clock: rig.clock });
    expect(await other.engine.importBackup(code)).toEqual({ ok: true });
    expect(other.engine.getSnapshot().adapt.habits).toEqual(before.habits);
  });

  it('la instantánea con todo aprendido sigue siendo barata', async () => {
    const rig = await onboarded();
    const c = core(rig);
    for (const t of TOPICS) Object.assign(c.recW(t.id), { s: 'learned', attempts: 3, stability: 16, lastReview: rig.clock.wall, due: rig.clock.wall + 9 * DAY_MS });
    const times = Array.from({ length: 9 }, () => {
      c.commit();
      const t0 = performance.now();
      rig.engine.getSnapshot();
      return performance.now() - t0;
    }).sort((a, b) => a - b);
    expect(times[4]).toBeLessThan(15);
  });
});

