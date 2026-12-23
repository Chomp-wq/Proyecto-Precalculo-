/** Cierre 2.2: simulacro con respuestas cerradas al salir y pasos anteriores de la comprobación. */
import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/curriculum/curriculum';
import { EngineCore } from '@/core/engine/core';
import { openMock, staleMock } from '@/core/engine/mock';
import { TopicSessionImpl } from '@/core/engine/topicSession';
import type { MockOptions } from '@/core/engine';
import { correctAnswer, learnTopo, onboarded, passCheckIfDue } from './helpers';

const unitOf = (id: string) => TOPICS.find((t) => t.id === id)!.unit;

async function ready(minutes: number | null = 20) {
  const rig = await onboarded();
  const learned = await learnTopo(rig, 8);
  await passCheckIfDue(rig);
  const opts: MockOptions = { units: [...new Set(learned.map(unitOf))], count: 5, minutes };
  return { rig, opts };
}

describe('simulacro: al salir, lo contestado queda cerrado', () => {
  it.each([20, null])('con o sin reloj (%s): conserva respuesta y números; lo visto sin contestar cambia', async (minutes) => {
    const { rig, opts } = await ready(minutes);
    const s = await rig.engine.startMock(opts);
    const first = s.getView().problem!;
    s.answer(correctAnswer(first));
    const second = s.getView().problem!;
    rig.engine.reportAppHidden();
    const v = s.getView();
    expect(v.items.map((x) => x.locked)).toEqual([true, false, false, false, false]);
    expect(v.locked).toBe(false);
    expect(v.problem!.answer).not.toEqual(second.answer);
    const back = s.goTo(0);
    expect(back).toMatchObject({ locked: true, voided: 1, answer: correctAnswer(first) });
    expect(back.problem!.statement).toBe(first.statement);
    const r = s.answer('999');
    expect(r).toMatchObject({ invalid: true, message: 'Esta respuesta se cerró porque saliste de la app.' });
    expect(r.view).toMatchObject({ current: 0, answer: correctAnswer(first) });
  });

  it('la abierta ya contestada se cierra sin borrarse, también si era la única pendiente', async () => {
    const { rig, opts } = await ready();
    const s = await rig.engine.startMock(opts);
    for (let k = 0; k < 5; k++) s.answer(correctAnswer(s.goTo(k).problem!));
    const problem = s.goTo(4).problem!;
    rig.engine.reportFocusLost();
    const v = s.getView();
    expect(v.items.every((x) => x.locked && x.answered)).toBe(true);
    expect(v.problem!.statement).toBe(problem.statement);
    expect(s.finish().summary!.correct).toBe(5);
  });

  it('los dos avisos de una salida cuentan una vez y no vuelven a cambiar números', async () => {
    const { rig, opts } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const s = await openMock(core, opts);
    s.answer(correctAnswer(s.getView().problem!));
    staleMock(core);
    const after = s.getView();
    s.reportFocusLost();
    expect(s.getView().voided).toBe(1);
    expect(s.getView().problem).toEqual(after.problem);
  });

  it('dos copias abiertas y la sesión reabierta: tampoco se puede cambiar', async () => {
    const { rig, opts } = await ready();
    const a = await rig.engine.startMock(opts);
    const b = await rig.engine.startMock(opts);
    a.answer(correctAnswer(a.getView().problem!));
    rig.engine.reportFocusLost(); // solo lo atiende la copia activa
    for (const s of [a, b]) {
      s.goTo(0);
      expect(s.answer('999').invalid).toBe(true);
    }
    await rig.reopen();
    const c = await rig.engine.startMock(opts);
    expect(c.goTo(0).locked).toBe(true);
    expect(c.answer('999').invalid).toBe(true);
  });

  it('un simulacro guardado sin el candado se sigue pudiendo abrir y contestar', async () => {
    const { rig, opts } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const s = await openMock(core, opts);
    s.answer('7');
    for (const it of core.state.mock.active!.items) expect(it.locked).toBeUndefined();
    s.goTo(0);
    expect(s.answer('8').invalid).toBe(false);
  });
});

describe('comprobación: cada pregunta lleva los pasos anteriores de la solución', () => {
  it('nunca el preguntado ni los siguientes; juntos reconstruyen el recorrido', async () => {
    const { rig } = await ready();
    await rig.engine.flush();
    const core = await EngineCore.create(rig.deps);
    const q = (p: string) => ({ prompt: p, answer: { kind: 'number' as const, value: 1 } });
    const solution = [{ text: 'a' }, { text: 'b', ask: q('uno') }, { text: 'c' }, { text: 'd', ask: q('dos') }, { text: 'e' }];
    const generate = core.generate.bind(core);
    core.generate = (...args) => ({ ...generate(...args), solution });
    const id = TOPICS.find((t) => core.statusOf(t.id) === 'ready')!.id;
    const s = new TopicSessionImpl(core, id, await core.content(id), {});
    (s as unknown as { startVerification(r: string): void }).startVerification('random');
    const steps = s.getView().verification!.steps;
    expect(steps.map((x) => x.before.map((y) => y.text))).toEqual([['a'], ['b', 'c']]);
  });
});
