/** Cierre de la 2.2: deshacer una restauración no devuelve lo que ya se terminó (con sus soluciones a la vista). */
import { describe, expect, it } from 'vitest';
import { correctAnswer, learnTopo, onboarded, runQuiz, wrongAnswer } from './helpers';

const MIN = 60_000;
const OPTS = { units: ['reales'], count: 5, minutes: null, includeNew: true };

async function started() {
  const rig = await onboarded();
  await learnTopo(rig, 6);
  return { rig, code: await rig.engine.exportBackup() };
}

describe('deshacer una restauración en el mismo teléfono', () => {
  it('un simulacro terminado después no vuelve a abrirse', async () => {
    const { rig, code } = await started();
    await rig.engine.startMock(OPTS);
    expect(await rig.engine.importBackup(code)).toEqual({ ok: true });
    expect(rig.engine.getSnapshot().mockInProgress).toBe(true);
    rig.clock.wall += MIN;
    (await rig.engine.startMock(OPTS)).finish();
    expect(await rig.engine.undoReplace()).toEqual({ ok: true });
    expect(rig.engine.getSnapshot().mockInProgress).toBe(false);
    // Y su resultado se queda en el historial.
    expect(rig.engine.getSnapshot().mocks).toHaveLength(1);
  });

  it('una comprobación terminada después no vuelve a abrirse', async () => {
    const { rig, code } = await started();
    await rig.engine.startKnowledgeCheck();
    await rig.engine.importBackup(code);
    await runQuiz(await rig.engine.startKnowledgeCheck(), () => false);
    expect(rig.engine.getSnapshot().knowledgeCheck.inProgress).toBe(false);
    await rig.engine.undoReplace();
    expect(rig.engine.getSnapshot().knowledgeCheck.inProgress).toBe(false);
  });

  it('lo que sigue a medias no se pierde', async () => {
    const { rig, code } = await started();
    const m = await rig.engine.startMock(OPTS);
    m.answer(correctAnswer(m.getView().problem!));
    await rig.engine.importBackup(code);
    await rig.engine.undoReplace();
    expect((await rig.engine.startMock(OPTS)).getView().items.filter((x) => x.answered)).toHaveLength(1);
  });

  it('una racha fallada después no revive', async () => {
    const { rig, code } = await started();
    // Un tema ya aprendido: la comprobación que se exige al restaurar no lo cierra.
    const id = Object.entries(rig.engine.getSnapshot().status).find(([, s]) => s === 'learned')![0];
    const a = await rig.engine.startTopic(id);
    a.submit(correctAnswer(a.getView().problem), { elapsedMs: MIN });
    a.next();
    const streak = a.getView().streak;
    expect(streak).toBeGreaterThan(0);
    await rig.engine.importBackup(code);
    const b = await rig.engine.startTopic(id);
    for (let k = 0; k < 3; k++) b.submit(wrongAnswer(b.getView().problem), { elapsedMs: MIN });
    await rig.engine.undoReplace();
    expect((await rig.engine.startTopic(id)).getView().streak).toBe(0);
  });
});

describe('deshacer un reinicio a medio simulacro', () => {
  it('lo contestado vuelve cerrado y la pregunta vista, con otros números', async () => {
    const { rig } = await started();
    const m = await rig.engine.startMock(OPTS);
    m.answer(correctAnswer(m.getView().problem!));
    const seen = m.getView();
    await rig.engine.resetProgress();
    rig.engine.reportAppHidden();
    expect(await rig.engine.undoReplace()).toEqual({ ok: true });
    const back = (await rig.engine.startMock(OPTS)).getView();
    expect(back.items.map((x) => x.locked)).toEqual(back.items.map((x) => x.answered));
    expect(back.items.filter((x) => x.answered)).toHaveLength(1);
    expect(back.current).toBe(seen.current);
    expect(correctAnswer(back.problem!)).not.toEqual(correctAnswer(seen.problem!));
  });
});
