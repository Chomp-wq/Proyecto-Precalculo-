/** Simulacro de examen (2.2): armado, reloj, persistencia, salidas y efectos sobre el avance. */
import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/curriculum/curriculum';
import { EngineCore } from '@/core/engine/core';
import { openMock, staleMock } from '@/core/engine/mock';
import type { MockOptions, MockSession, MockView } from '@/core/engine';
import { ALMOST, correctAnswer, INVALID, learnTopo, makeRig, onboarded, passCheckIfDue, wrongAnswer, type Rig } from './helpers';

const unitOf = (id: string) => TOPICS.find((t) => t.id === id)!.unit;

/** Motor con `n` temas aprendidos y las unidades de esos temas. */
async function ready(n = 8, more: Parameters<typeof onboarded>[0] = {}) {
  const rig = await onboarded(more);
  const learned = await learnTopo(rig, n);
  await passCheckIfDue(rig);
  const units = [...new Set(learned.map(unitOf))];
  const opts: MockOptions = { units, count: 8, minutes: 20 };
  return { rig, learned, units, opts };
}

const fill = (s: MockSession, good: (k: number) => boolean) => {
  for (let k = 0; k < s.getView().total; k++) {
    const v = s.goTo(k);
    s.answer(good(k) ? correctAnswer(v.problem!) : wrongAnswer(v.problem!));
  }
};

/** Lo que el simulacro nunca debe mover. */
const calendar = (rig: Rig, list: string[]) =>
  list.map((id) => {
    const t = rig.engine.getTopic(id);
    return [t.status, t.due, t.stability, t.reviews, t.learnedAt];
  });

describe('armar el simulacro', () => {
  it('pide al menos 5 preguntas posibles', async () => {
    const { rig, opts } = await ready(2);
    await expect(rig.engine.startMock(opts)).rejects.toMatchObject({ code: 'unavailable' });
    expect(rig.engine.getSnapshot().mockInProgress).toBe(false);
  });

  it('variantes distintas, sin repetir tema hasta agotarlos, repartidas y con niveles 2 y 3', async () => {
    const { rig, opts } = await ready(3);
    const s = await rig.engine.startMock({ ...opts, count: 30 });
    const v = s.getView();
    expect(v.total).toBe(6); // 3 temas con 2 variantes cada uno
    expect(new Set(v.items.slice(0, 3).map((x) => x.topicId)).size).toBe(3);
    const problems = v.items.map((_, k) => s.goTo(k));
    expect(new Set(problems.map((p) => `${p.topicId}/${p.problem!.variant}`)).size).toBe(6);
    expect(problems.map((p) => p.problem!.statement.slice(-2, -1))).toEqual(['2', '2', '2', '3', '2', '2']);
    expect(rig.engine.getSnapshot().mockInProgress).toBe(true);
  });

  it('solo temas aprendidos, salvo que se pidan los nuevos; entre 5 y 30 preguntas', async () => {
    const { rig, learned, opts } = await ready(8);
    const s = await rig.engine.startMock({ ...opts, count: 2 });
    expect(s.getView().total).toBe(5);
    for (const x of s.getView().items) expect(learned).toContain(x.topicId);
    s.finish();
    const all = await rig.engine.startMock({ ...opts, count: 99, includeNew: true, minutes: null });
    expect(all.getView().total).toBeLessThanOrEqual(30);
    expect(all.getView().items.some((x) => !learned.includes(x.topicId))).toBe(true);
    expect(all.getView().leftMs).toBeNull();
  });

  it('las unidades se alternan', async () => {
    const { rig, units, opts } = await ready(20);
    expect(units.length).toBeGreaterThan(1);
    const s = await rig.engine.startMock({ ...opts, count: units.length * 2 });
    expect(new Set(s.getView().items.slice(0, units.length).map((x) => unitOf(x.topicId))).size).toBe(units.length);
  });

  it('se arma sin los temas que no cargan', async () => {
    const failLoad = new Set<string>();
    const { rig, learned, opts } = await ready(8, { failLoad });
    failLoad.add(learned[0]);
    await rig.reopen();
    const s = await rig.engine.startMock(opts);
    expect(s.getView().total).toBe(8);
    expect(s.getView().items.map((x) => x.topicId)).not.toContain(learned[0]);
  });

  it('no se empieza con un repaso, una comprobación o la evaluación a medias', async () => {
    const { rig, opts } = await ready(8);
    rig.clock.days(8);
    await rig.engine.startReview();
    await expect(rig.engine.startMock(opts)).rejects.toMatchObject({ code: 'unavailable', message: expect.stringContaining('repaso') });

    const b = await ready(8);
    await b.rig.engine.startKnowledgeCheck();
    await expect(b.rig.engine.startMock(b.opts)).rejects.toMatchObject({ message: expect.stringContaining('comprobación') });

    const c = await makeRig();
    c.engine.setGoal(['precalculo']);
    await c.engine.startPlacement();
    await expect(c.engine.startMock({ ...opts, includeNew: true })).rejects.toMatchObject({ message: expect.stringContaining('evaluación') });
  });
});

describe('contestar', () => {
  it('no dice si está bien, se puede cambiar y «ilegible» no se guarda', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    const bad = s.answer(INVALID);
    expect(bad).toMatchObject({ invalid: true, message: 'No se entiende' });
    expect(bad.view.items[0].answered).toBe(false);
    const first = s.answer(ALMOST);
    expect(first.invalid).toBe(false);
    expect(first.message).toBeUndefined();
    expect(first.view.current).toBe(1);
    expect(first.view.summary).toBeNull();
    expect(s.goTo(0).answer).toBe(ALMOST);
    s.answer('123');
    expect(s.goTo(0).answer).toBe('123');
    expect(s.goTo(99).current).toBe(7);
    expect(s.goTo(-3).current).toBe(0);
    // Tras contestar la última pasa a la primera sin contestar.
    s.goTo(7);
    expect(s.answer('1').view.current).toBe(1);
  });

  it('califica al terminar: lo fallado va a corregir y queda dudoso; nada sube ni cambia de calendario', async () => {
    const { rig, learned, opts } = await ready();
    const before = calendar(rig, learned);
    const done = rig.engine.getSnapshot().stats.totalExercises;
    const s = await rig.engine.startMock(opts);
    for (let k = 0; k < 4; k++) {
      const v = s.goTo(k);
      s.answer(k < 2 ? correctAnswer(v.problem!) : k === 2 ? wrongAnswer(v.problem!) : ALMOST);
    }
    rig.clock.advance(5 * 60_000);
    const v = s.finish();
    expect(v).toMatchObject({ done: true, timeUp: false, problem: null, leftMs: null });
    expect(v.summary).toMatchObject({ total: 8, correct: 2, minutes: 5, limit: 20 });
    expect(v.summary!.questions.map((q) => q.result)).toEqual(['correct', 'correct', 'wrong', 'wrong', 'skip', 'skip', 'skip', 'skip']);
    expect(v.summary!.questions[0].problem.solution.length).toBeGreaterThan(0);
    expect(v.summary!.byUnit.reduce((a, u) => a + u.total, 0)).toBe(8);
    const snap = rig.engine.getSnapshot();
    expect(snap.stats.totalExercises).toBe(done + 4);
    expect(snap.mocks).toHaveLength(1);
    expect(snap.mockInProgress).toBe(false);
    const failed = [v.items[2].topicId, v.items[3].topicId];
    expect(snap.mistakes.items.map((m) => m.topic).sort()).toEqual([...failed].sort());
    for (const id of learned) expect(rig.engine.getTopic(id).suspect).toBe(failed.includes(id));
    expect(calendar(rig, learned)).toEqual(before);
    // Ya terminado no acepta nada más.
    expect(s.answer('1').view.done).toBe(true);
    expect(s.finish().summary!.correct).toBe(2);
    expect(rig.engine.getSnapshot().mocks).toHaveLength(1);
  });

  it('un «casi» por la constante o por redondeo sí cuenta', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    rig.deps.checkProblem = (_p, a) => ({ verdict: 'almost', kind: a === 'c' ? 'missing-c' : a === 'r' ? 'rounding' : 'form' });
    for (const [k, a] of ['c', 'r', 'f'].entries()) {
      s.goTo(k);
      s.answer(a);
    }
    expect(s.finish().summary!.correct).toBe(2);
  });

  it('acertar un tema nuevo no lo aprende', async () => {
    const { rig, learned, opts } = await ready();
    const s = await rig.engine.startMock({ ...opts, includeNew: true, count: 30 });
    const topics = s.getView().items.map((x) => x.topicId);
    const before = topics.map((id) => rig.engine.getTopic(id).status);
    fill(s, () => true);
    s.finish();
    expect(topics.some((id) => !learned.includes(id))).toBe(true);
    expect(topics.map((id) => rig.engine.getTopic(id).status)).toEqual(before);
  });

  it('guarda los últimos 10 resultados, el más reciente primero', async () => {
    const { rig, opts } = await ready();
    for (let k = 0; k < 12; k++) {
      rig.clock.advance(60_000);
      (await rig.engine.startMock(opts)).finish();
    }
    const list = rig.engine.getSnapshot().mocks;
    expect(list).toHaveLength(10);
    expect(list[0].at).toBeGreaterThan(list[9].at);
  });
});

describe('reloj, cierres y salidas', () => {
  it('al acabarse el tiempo se califica al consultar y no acepta la respuesta tardía', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    s.answer(correctAnswer(s.getView().problem!));
    rig.clock.advance(19 * 60_000);
    expect(s.getView().leftMs).toBe(60_000);
    const late = correctAnswer(s.getView().problem!);
    rig.clock.advance(3_600_000);
    const v = s.answer(late).view;
    expect(v).toMatchObject({ done: true, timeUp: true });
    expect(v.summary).toMatchObject({ correct: 1, minutes: 20, limit: 20 });
  });

  it('se retoma tras cerrar la app, con las mismas preguntas y respuestas; el reloj siguió', async () => {
    const { rig, opts } = await ready();
    let s = await rig.engine.startMock(opts);
    s.answer('7');
    const a = s.getView();
    rig.clock.advance(3 * 60_000);
    await rig.reopen();
    expect(rig.engine.getSnapshot().mockInProgress).toBe(true);
    s = await rig.engine.startMock({ units: [], count: 30, minutes: null });
    const b = s.getView();
    expect(b.items).toEqual(a.items);
    expect(b.current).toBe(a.current);
    expect(b.problem).toEqual(a.problem);
    expect(s.goTo(0).answer).toBe('7');
    expect(b.leftMs).toBe(17 * 60_000);
    rig.clock.advance(30 * 60_000);
    await rig.reopen();
    const late = await rig.engine.startMock(opts);
    expect(rig.engine.getSnapshot().mockInProgress).toBe(false);
    expect(late.getView()).toMatchObject({ done: true, timeUp: true });
  });

  it('al retomar se quitan las preguntas de temas que ya no cargan', async () => {
    const failLoad = new Set<string>();
    const { rig, opts } = await ready(8, { failLoad });
    const a = (await rig.engine.startMock(opts)).getView();
    failLoad.add(a.items[0].topicId);
    await rig.reopen();
    const s = await rig.engine.startMock(opts);
    expect(s.getView().total).toBeLessThan(a.total);
    expect(s.getView().items.map((x) => x.topicId)).not.toContain(a.items[0].topicId);
    expect(s.finish().done).toBe(true);
  });

  it('salir cambia los números de la pregunta abierta y borra su respuesta', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    s.answer('7');
    s.goTo(0);
    const a = s.getView();
    rig.engine.reportFocusLost();
    rig.engine.reportFocusLost(); // los dos avisos de una misma salida
    const b: MockView = s.getView();
    expect(b.voided).toBe(1);
    expect(b.answer).toBeNull();
    expect(b.topicId).toBe(a.topicId);
    expect(b.problem!.variant).toBe(a.problem!.variant);
    expect(b.problem!.answer).not.toEqual(a.problem!.answer);
  });

  it('ver una pregunta, pasar a otra y salir a buscarla no sirve: también cambia; lo contestado se conserva', async () => {
    const { rig, opts } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const s = await openMock(core, opts);
    s.getView(); // se ve la primera
    const second = s.goTo(1).problem!;
    s.answer(correctAnswer(second)); // queda contestada y pasa a la 3
    const seeds = () => core.state.mock.active!.items.map((x) => x.seed);
    const before = seeds();
    s.reportFocusLost();
    const changed = seeds().map((x, k) => x !== before[k]);
    expect(changed).toEqual([true, false, true, false, false, false, false, false]);
    expect(s.goTo(1).answer).toEqual(correctAnswer(second));
    expect(s.getView().voided).toBe(1);
  });

  it('los dos avisos de una misma salida (app oculta y foco perdido) cambian la pregunta una sola vez', async () => {
    const { rig, opts } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const s = await openMock(core, opts);
    for (const calls of [[() => staleMock(core), () => s.reportFocusLost()], [() => s.reportFocusLost(), () => staleMock(core)]]) {
      const before = s.getView().voided;
      calls.forEach((f) => f());
      expect(s.getView().voided).toBe(before + 1);
      rig.clock.advance(60_000);
    }
  });

  it('staleMock: sin simulacro no hace nada; con tiempo agotado conserva lo contestado', async () => {
    const { rig, opts } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const version = core.version;
    staleMock(core);
    expect(core.version).toBe(version);
    const s = await openMock(core, opts);
    s.answer('7');
    s.goTo(0);
    const problem = s.getView().problem;
    staleMock(core);
    expect(s.getView()).toMatchObject({ answer: null, voided: 1 });
    expect(s.getView().problem).not.toEqual(problem);
    s.answer('8');
    s.goTo(0);
    rig.clock.advance(3_600_000);
    staleMock(core);
    expect(s.getView().summary!.questions[0].answer).toBe('8');
  });

  it('con pantalla dividida no acepta respuestas', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    rig.engine.reportMultiWindow(true);
    expect(s.answer('7')).toMatchObject({ invalid: true, message: expect.stringContaining('pantalla dividida') });
    expect(s.getView().items.every((x) => !x.answered)).toBe(true);
    rig.engine.reportMultiWindow(false);
    expect(s.answer('7').invalid).toBe(false);
  });

  it('atrasar el reloj del teléfono no detiene el tiempo', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    rig.clock.wall -= 86_400_000;
    rig.clock.mono += 15 * 60_000;
    expect(s.getView().leftMs).toBe(5 * 60_000);
    rig.clock.mono += 6 * 60_000;
    expect(s.getView()).toMatchObject({ done: true, timeUp: true, summary: { minutes: 20 } });
  });

  it('dos toques a «empezar» no crean dos simulacros', async () => {
    const { rig, opts } = await ready();
    const [a, b] = await Promise.all([rig.engine.startMock(opts), rig.engine.startMock(opts)]);
    expect(b.getView().problem).toEqual(a.getView().problem);
    b.finish();
    expect(a.getView()).toMatchObject({ done: true, summary: { total: 8 } });
  });
});
