import { describe, expect, it } from 'vitest';
import type { NumberAnswer, Problem } from '@/core/types';
import { isSuspiciouslyFast, trustLevel } from '@/core/engine/integrity';
import { correctAnswer, learnTopo, makeRig, onboarded, runQuiz, solveBad, solveOk, topoOrder, wrongAnswer } from './helpers';

const ROOT = topoOrder()[0];

const prob = (seconds: number | undefined, steps: number): Problem =>
  ({ statement: '', answer: { kind: 'number', value: 1 } as NumberAnswer, solution: Array.from({ length: steps }, () => ({ text: 't' })), variant: 'a', seconds }) as Problem;

/** Responde los pasos de la verificación (bien o mal). */
function doVerification(s: import('@/core/engine').TopicSession, good: boolean) {
  let last;
  for (let guard = 0; guard < 10 && s.getView().phase === 'verifying'; guard++) {
    const step = s.getView().verification!.steps[s.getView().verification!.current];
    const v = (step.answer as NumberAnswer).value;
    last = s.submitVerificationStep(String(good ? v : v + 1));
  }
  return last!;
}

describe('integridad: señales', () => {
  it('«sospechosamente rápido»: < 20 % del esperado y < 6 s, sin marcar a quien es rápido en un paso', () => {
    expect(isSuspiciouslyFast(prob(60, 3), 2000)).toBe(true);
    expect(isSuspiciouslyFast(prob(60, 3), 7000)).toBe(false); // más de 6 s
    expect(isSuspiciouslyFast(prob(20, 3), 5000)).toBe(false); // 25 % del esperado
    expect(isSuspiciouslyFast(prob(undefined, 5), 5000)).toBe(true); // 20 s + 15 s por paso = 95 s
    // ejercicio de un paso con 10 s esperados: responder en 2.5 s es normal; en 0.8 s no
    expect(isSuspiciouslyFast(prob(10, 2), 2500)).toBe(false);
    expect(isSuspiciouslyFast(prob(10, 2), 800)).toBe(true);
  });

  it('niveles de confianza', () => {
    expect(trustLevel(100)).toBe('normal');
    expect(trustLevel(60)).toBe('normal');
    expect(trustLevel(59.9)).toBe('watch');
    expect(trustLevel(30)).toBe('watch');
    expect(trustLevel(29.9)).toBe('strict');
  });
});

describe('integridad: anulación por pérdida de foco', () => {
  it('en práctica: se anula el ejercicio (ni a favor ni en contra) y se genera otro', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    const p1 = s.getView().problem;
    const attempts = rig.engine.getTopic(ROOT).attempts;
    const n = s.getView().exerciseNumber;
    const trust = rig.engine.getSnapshot().integrity.trust;
    rig.engine.reportFocusLost(); // la interfaz avisa al motor
    const v = s.getView();
    expect(v.voided).toBe(1);
    expect(v.lastResult!.outcome).toBe('voided');
    expect(correctAnswer(v.problem)).not.toBe(correctAnswer(p1));
    expect(v.exerciseNumber).toBe(n);
    expect(v.streak).toBe(1);
    expect(rig.engine.getTopic(ROOT).attempts).toBe(attempts);
    expect(rig.engine.getSnapshot().integrity.trust).toBeLessThan(trust);
    expect(rig.engine.getLog().some((l) => l.type === 'voided')).toBe(true);
    // la respuesta del ejercicio anulado ya no sirve y lo nuevo se resuelve normal
    expect(solveBad(s).outcome).toBe('incorrect');
  });

  it('fuera de un ejercicio (retroalimentación) no anula nada', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    rig.engine.reportFocusLost();
    expect(s.getView().voided).toBe(0);
    expect(s.getView().phase).toBe('feedback');
  });

  it('multiventana: se anula al activarse y las respuestas posteriores también', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    rig.engine.reportMultiWindow(true);
    expect(s.getView().voided).toBe(1);
    expect(solveOk(s).outcome).toBe('voided');
    expect(rig.engine.getTopic(ROOT).attempts).toBe(0);
    rig.engine.reportMultiWindow(false);
    expect(solveOk(s).outcome).toBe('correct');
  });

  it('colocación: se sustituye por otra pregunta del mismo tema; a la tercera se suspende y se retoma después', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    const q = await rig.engine.startPlacement();
    const topic = q.getView().topicId;
    const first = q.getView().problem;
    q.reportFocusLost();
    expect(q.getView().topicId).toBe(topic);
    expect(correctAnswer(q.getView().problem!)).not.toBe(correctAnswer(first!));
    expect(q.getView().answered).toBe(0);
    q.reportFocusLost();
    expect(q.getView().suspended).toBe(false);
    q.reportFocusLost();
    const v = q.getView();
    expect(v.suspended).toBe(true);
    expect(v.problem).toBeNull();
    expect(v.resumeAfter).toBeGreaterThan(rig.clock.wall);
    expect(rig.engine.getSnapshot().integrity.trust).toBeLessThan(90);
    // demasiado pronto: sigue suspendida
    expect((await q.resume()).suspended).toBe(true);
    // persiste y se puede retomar más tarde
    await rig.reopen();
    const q2 = await rig.engine.startPlacement();
    expect(q2.getView().suspended).toBe(true);
    rig.clock.advance(11 * 60_000);
    const v2 = await q2.resume();
    expect(v2.suspended).toBe(false);
    expect(v2.problem).not.toBeNull();
    expect(v2.topicId).toBe(topic);
    expect(v2.voided).toBe(0);
  });

  it('comprobación: misma regla de sustitución y suspensión', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 12);
    const q = await rig.engine.startKnowledgeCheck();
    const topic = q.getView().topicId;
    q.reportFocusLost();
    q.reportFocusLost();
    expect(q.getView().topicId).toBe(topic);
    expect(q.getView().suspended).toBe(false);
    q.reportFocusLost();
    expect(q.getView().suspended).toBe(true);
    rig.clock.advance(11 * 60_000);
    expect((await q.resume()).suspended).toBe(false);
    await runQuiz(q, () => true);
    expect(q.getView().done).toBe(true);
  });
});

describe('integridad: verificación de proceso', () => {
  it('un acierto sospechosamente rápido queda en espera y solo cuenta si se supera la verificación', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    const trust0 = rig.engine.getSnapshot().integrity.trust;
    const r = solveOk(s, 1500);
    expect(r.outcome).toBe('correct');
    expect(r.credited).toBe(false);
    expect(r.verificationRequired).toBe(true);
    const v = s.getView();
    expect(v.phase).toBe('verifying');
    expect(v.streak).toBe(0);
    expect(v.verification!.steps).toHaveLength(2);
    expect(v.verification!.reason).toBe('fast');
    const trustMid = rig.engine.getSnapshot().integrity.trust;
    expect(trustMid).toBeLessThan(trust0);
    // mientras verifica no se puede responder el ejercicio
    expect(solveOk(s).outcome).toBe('ignored');
    const end = doVerification(s, true);
    expect(end.done && end.passed).toBe(true);
    expect(s.getView().streak).toBe(1); // el crédito en espera se concede
    expect(s.getView().phase).toBe('feedback');
    expect(rig.engine.getSnapshot().integrity.trust).toBeGreaterThan(trustMid);
  });

  it('si falla la verificación el acierto no cuenta, baja la confianza y el dominio exigirá verificar', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s); // ej. 1 limpio
    s.next();
    const trust = rig.engine.getSnapshot().integrity.trust;
    expect(solveOk(s, 1000).verificationRequired).toBe(true);
    const end = doVerification(s, false);
    expect(end.passed).toBe(false);
    expect(s.getView().streak).toBe(0);
    expect(rig.engine.getSnapshot().integrity.trust).toBeLessThan(trust - 8);
    expect(rig.engine.getTopic(ROOT).status).not.toBe('learned');
    // a partir de aquí, alcanzar el dominio exige otra verificación de proceso
    s.next();
    solveOk(s);
    s.next();
    solveOk(s);
    s.next();
    const r = solveOk(s);
    expect(r.learned).toBe(false);
    expect(r.verificationRequired).toBe(true);
    expect(s.getView().verification!.reason).toBe('mastery');
    expect(doVerification(s, true).learned).toBe(true);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
  });

  it('sin pasos con «ask», se verifica con un ejercicio completo del mismo tema', async () => {
    const rig = await onboarded({ content: { askSteps: 0 } });
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s, 1000);
    expect(s.getView().verification!.steps).toHaveLength(1);
    const step = s.getView().verification!.steps[0];
    const ok = s.submitVerificationStep(String((step.answer as NumberAnswer).value));
    expect(ok.passed).toBe(true);
  });

  it('entrada ilegible en la verificación no consume el paso', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s, 1000);
    expect(s.submitVerificationStep('ILEGIBLE').outcome).toBe('invalid');
    expect(s.getView().verification!.current).toBe(0);
  });

  it('en nivel «watch» (confianza < 60) ~35 % de los aciertos exigen verificación', async () => {
    const rig = await onboarded({ seed: 11 });
    const s = await rig.engine.startTopic(ROOT);
    let asked = 0;
    let trials = 0;
    for (let k = 0; k < 120; k++) {
      s.next();
      while (rig.engine.getSnapshot().integrity.level === 'normal') s.reportFocusLost();
      expect(rig.engine.getSnapshot().integrity.level).toBe('watch');
      const r = solveOk(s);
      trials++;
      if (r.verificationRequired) {
        asked++;
        expect(s.getView().verification!.reason).toBe('random');
        expect(r.credited).toBe(false);
        doVerification(s, true);
      }
    }
    expect(asked / trials).toBeGreaterThan(0.22);
    expect(asked / trials).toBeLessThan(0.5);
  });

  it('en nivel «strict» (< 30) todo dominio exige verificación de proceso', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    for (let k = 0; k < 26; k++) s.reportFocusLost();
    expect(rig.engine.getSnapshot().integrity.level).toBe('strict');
    s.next();
    solveOk(s); // L1
    s.next();
    solveOk(s); // L2 (sin vía rápida: confianza baja)
    s.next();
    const r = solveOk(s);
    expect(r.verificationRequired).toBe(true);
    expect(r.learned).toBe(false);
    expect(s.getView().verification!.reason).toBe('mastery');
    const end = doVerification(s, true);
    expect(end.learned).toBe(true);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
  });

  it('perder el foco durante la verificación la reinicia con otro ejercicio guiado', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s, 1000);
    const stmt = s.getView().verification!.steps[0].prompt;
    const before = JSON.stringify(s.getView().verification!.steps.map((x) => (x.answer as NumberAnswer).value));
    s.reportFocusLost();
    expect(s.getView().phase).toBe('verifying');
    expect(s.getView().voided).toBe(1);
    expect(JSON.stringify(s.getView().verification!.steps.map((x) => (x.answer as NumberAnswer).value))).not.toBe(before);
    expect(stmt).toBeTruthy();
  });
});

describe('integridad: confianza', () => {
  it('sube con trabajo limpio y nunca pasa de 100', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    s.reportFocusLost();
    const low = rig.engine.getSnapshot().integrity.trust;
    expect(low).toBeLessThan(100);
    for (let k = 0; k < 12; k++) {
      solveOk(s);
      s.next();
    }
    const high = rig.engine.getSnapshot().integrity.trust;
    expect(high).toBeGreaterThan(low);
    expect(high).toBeLessThanOrEqual(100);
  });

  it('ver soluciones y fallar no se trata como trampa grave', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    for (let k = 0; k < 5; k++) {
      s.showSolution();
      s.next();
    }
    expect(rig.engine.getSnapshot().integrity.level).toBe('normal');
    void wrongAnswer;
  });
});
