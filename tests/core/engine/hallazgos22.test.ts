/** Hallazgos de la revisión de la 2.2 en el motor: copias para deshacer, reloj del simulacro, reaprender y «casi» tras anular. */
import { describe, expect, it } from 'vitest';
import { createEngine } from '@/core/engine';
import {
  ALMOST,
  ROOT,
  correctAnswer,
  learnFast,
  learnTopo,
  makeRig,
  onboarded,
  passCheckIfDue,
  solveOk,
  styleResult,
  wrongAnswer,
  type Rig,
} from './helpers';

const DAY = 86_400_000;

const learned = (rig: Rig) => rig.engine.getSnapshot().formulary.length;

/** Falla `id` en dos repasos seguidos: queda para reaprender. */
async function sendToReview(rig: Rig, id: string): Promise<void> {
  for (let k = 0; k < 6 && rig.engine.getTopic(id).status !== 'review'; k++) {
    rig.clock.days(40);
    const r = await rig.engine.startReview();
    while (r.getView().phase !== 'done') {
      const v = r.getView();
      r.submit(v.topicId === id ? wrongAnswer(v.problem!) : correctAnswer(v.problem!), { elapsedMs: 60_000 });
      r.next();
    }
  }
  expect(rig.engine.getTopic(id).status).toBe('review');
}

describe('deshacer: reiniciar y luego restaurar no pierde lo de antes de reiniciar', () => {
  it('con apuntes: se deshace la restauración y después el reinicio', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    await learnTopo(rig, 9, 3);
    const before = learned(rig);
    expect(before).toBe(12);
    rig.engine.setNote(ROOT, 'mi apunte');
    rig.engine.resetProgress();
    await rig.engine.flush();
    expect(await rig.engine.importBackup(code)).toEqual({ ok: true });
    expect(learned(rig)).toBe(3);
    expect(rig.engine.getSnapshot().safety.undo).toMatchObject({ kind: 'import' });
    await rig.reopen();
    expect(await rig.engine.undoReplace()).toEqual({ ok: true });
    expect(rig.engine.getSnapshot().safety.undo).toMatchObject({ kind: 'reset', learned: before });
    await rig.reopen();
    expect(await rig.engine.undoReplace()).toEqual({ ok: true });
    expect(learned(rig)).toBe(before);
    expect(rig.engine.getNote(ROOT)).toBe('mi apunte');
    expect(rig.engine.getSnapshot().safety.undo).toBeNull();
  });

  it('un segundo reinicio con menos avance tampoco la pisa', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 4);
    rig.engine.resetProgress();
    await rig.engine.flush();
    rig.engine.setGoal(['precalculo']);
    rig.engine.skipPlacement();
    await learnFast(rig, ROOT);
    rig.engine.resetProgress();
    await rig.engine.flush();
    await rig.engine.undoReplace();
    expect(learned(rig)).toBe(1);
    await rig.engine.undoReplace();
    expect(learned(rig)).toBe(4);
  });

  it('deshacer el reinicio después de restaurar no borra los fallos posteriores', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    rig.engine.resetProgress();
    await rig.engine.flush();
    await rig.engine.importBackup(code);
    rig.clock.days(3.5); // la copia para deshacer dura 7 días
    const r = await rig.engine.startReview();
    const failed = r.getView().topicId!;
    r.submit(wrongAnswer(r.getView().problem!), { elapsedMs: 60_000 });
    // Después de reiniciar no había nada que copiar: lo que se ofrece deshacer sigue siendo el reinicio.
    expect(rig.engine.getSnapshot().safety.undo).toMatchObject({ kind: 'reset' });
    await rig.reopen();
    await rig.engine.undoReplace();
    expect(rig.engine.getSnapshot().mistakes.items.map((m) => m.topic)).toContain(failed);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(true);
  });
});

describe('reiniciar y restaurar no devuelve como aprendido lo que se mandó a reaprender', () => {
  it('sigue en repaso', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    await sendToReview(rig, ROOT);
    rig.engine.resetProgress();
    await rig.engine.flush();
    await rig.reopen();
    await rig.engine.importBackup(code);
    expect(rig.engine.getTopic(ROOT).status).toBe('review');
  });

  it('también si el envío es anterior a llevar la cuenta', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    await sendToReview(rig, ROOT);
    const { state } = (rig.engine as unknown as { core: { state: { ledger: { review: object } } } }).core;
    state.ledger.review = {};
    rig.engine.resetProgress();
    await rig.engine.importBackup(code);
    expect(rig.engine.getTopic(ROOT).status).toBe('review');
  });

  it('si ya se reaprendió, se restaura como aprendido', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    await sendToReview(rig, ROOT);
    await passCheckIfDue(rig);
    const s = await rig.engine.startTopic(ROOT);
    for (let k = 0; k < 12 && rig.engine.getTopic(ROOT).status !== 'learned'; k++) {
      solveOk(s);
      s.next();
      s.finishGuided();
    }
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
    rig.engine.resetProgress();
    await rig.engine.importBackup(code);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
  });
});

describe('corregir la fecha con un simulacro abierto', () => {
  it('no lo termina ni le quita tiempo', async () => {
    const rig = await onboarded();
    const real = () => rig.clock.wall;
    let ahead = 3 * DAY;
    rig.deps.now = () => real() + ahead;
    rig.deps.clockSkew = () => ahead;
    rig.deps.resync = async () => {
      ahead = 0;
    };
    rig.engine = await createEngine(rig.deps);
    const ids = await learnTopo(rig, 8);
    await passCheckIfDue(rig);
    const units = [...new Set(ids.map((id) => id.split('/')[0]))];
    const s = await rig.engine.startMock({ units, count: 6, minutes: 30, includeNew: true });
    s.answer(correctAnswer(s.getView().problem!));
    rig.engine.subscribe(() => s.getView());
    await rig.engine.fixClock();
    expect(s.getView()).toMatchObject({ done: false, leftMs: 30 * 60_000 });
    rig.clock.advance(60_000);
    expect(s.getView().leftMs).toBe(29 * 60_000);
  });
});

describe('el ejercicio que sustituye a uno anulado trae su propio reintento', () => {
  async function fresh(): Promise<Rig> {
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('reading'));
    rig.engine.setGoal(['precalculo']);
    return rig;
  }

  it('evaluación inicial', async () => {
    const q = await (await fresh()).engine.startPlacement();
    expect((await q.answer(ALMOST)).invalid).toBe(true);
    q.reportFocusLost();
    expect((await q.answer(ALMOST)).invalid).toBe(true);
    expect(q.getView().answered).toBe(0);
  });

  it('comprobación', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    const q = await rig.engine.startKnowledgeCheck();
    expect((await q.answer(ALMOST)).invalid).toBe(true);
    q.reportFocusLost();
    expect((await q.answer(ALMOST)).invalid).toBe(true);
  });

  it('repaso', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    rig.clock.days(3.1);
    const r = await rig.engine.startReview();
    expect(r.submit(ALMOST).outcome).toBe('almost');
    r.reportFocusLost();
    expect(r.getView().attempt).toBe(1);
    expect(r.submit(ALMOST).outcome).toBe('almost');
  });

  it('verificación de proceso', async () => {
    const rig = await onboarded({ content: { askSteps: 2 } });
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s, 100);
    expect(s.submitVerificationStep(ALMOST).outcome).toBe('invalid');
    s.reportFocusLost();
    expect(s.submitVerificationStep(ALMOST).outcome).toBe('invalid');
  });
});

describe('las evaluaciones califican con el mismo criterio que la práctica, sin mostrar el diagnóstico', () => {
  it('lo que `checkProblem` da por correcto (√2(√3 − 1) por √6 − √2) no se pide corregir', async () => {
    const rig = await makeRig();
    rig.deps.check = () => ({ verdict: 'almost', message: 'Desarrolla el producto' });
    rig.deps.checkProblem = () => ({ verdict: 'correct' });
    rig.engine = await createEngine(rig.deps);
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    const before = q.getView().answered;
    const res = await q.answer('x', { elapsedMs: 60_000 });
    expect(res.message).toBeUndefined();
    expect(res.view.answered).toBe(before + 1);
  });

  it('un error con pista no enseña la pista', async () => {
    const rig = await makeRig();
    rig.deps.checkProblem = () => ({ verdict: 'incorrect', message: 'Parece que cambiaste un signo', kind: 'sign' });
    rig.engine = await createEngine(rig.deps);
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    const res = await q.answer('x', { elapsedMs: 60_000 });
    expect(JSON.stringify(res)).not.toContain('signo');
  });
});
