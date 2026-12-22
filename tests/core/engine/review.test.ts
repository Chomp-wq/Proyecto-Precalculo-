import { describe, expect, it } from 'vitest';
import { correctAnswer, learnFast, learnTopo, onboarded, runQuiz, topoOrder, wrongAnswer, ALMOST } from './helpers';
import { LADDER } from '@/core/engine/srs';
const ROOT = topoOrder()[0];

/** Hace un repaso completo de los temas vencidos; `ok(id)` decide si se responde bien. */
async function doReview(rig: Awaited<ReturnType<typeof onboarded>>, ok: (id: string) => boolean = () => true, elapsedMs = 60_000) {
  const r = await rig.engine.startReview();
  const seen: string[] = [];
  for (let guard = 0; guard < 30 && r.getView().phase !== 'done'; guard++) {
    const v = r.getView();
    seen.push(v.topicId!);
    r.submit(ok(v.topicId!) ? correctAnswer(v.problem!) : wrongAnswer(v.problem!), { elapsedMs });
    r.next();
  }
  return { r, seen };
}

describe('repaso espaciado', () => {
  it('programa el primer repaso a 3 días si salió con soltura y luego la escalera 3, 7, 16, 35, 75', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    const t0 = rig.clock.wall;
    expect(rig.engine.getTopic(ROOT).due).toBe(t0 + 3 * 86_400_000);
    expect(rig.engine.getDueReviews()).toEqual([]);
    const seen: number[] = [];
    let status = '';
    for (let k = 0; k < 5; k++) {
      const due = rig.engine.getTopic(ROOT).due!;
      rig.clock.advance(due - rig.clock.wall + 1000);
      expect(rig.engine.getDueReviews()).toContain(ROOT);
      const { r } = await doReview(rig);
      expect(r.getView().summary!.correct).toBe(1);
      seen.push(rig.engine.getTopic(ROOT).stability);
      status = rig.engine.getTopic(ROOT).status;
    }
    expect(seen.slice(0, 4)).toEqual(LADDER.slice(1, 5));
    // Con 5 repasos acertados la memoria personal ya estira el intervalo.
    expect(seen[4]).toBeGreaterThan(75);
    expect(status).toBe('mastered');
    expect(LADDER).toEqual([1, 3, 7, 16, 35, 75]);
  });

  it('acierto: «aprendido» pasa a «dominado»; la rapidez ajusta el intervalo', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.days(3.1);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
    await doReview(rig, () => true, 25_000); // rápido (mitad del esperado o menos)
    expect(rig.engine.getTopic(ROOT).status).toBe('mastered');
    expect(rig.engine.getTopic(ROOT).stability).toBeGreaterThanOrEqual(3);
    const fast = rig.engine.getTopic(ROOT).stability;

    const rig2 = await onboarded();
    await learnFast(rig2, ROOT);
    rig2.clock.days(3.1);
    await doReview(rig2, () => true, 120_000); // lento
    expect(rig2.engine.getTopic(ROOT).stability).toBeLessThanOrEqual(fast);
  });

  it('fallo: lapso con intervalo corto; dos lapsos seguidos llevan a «review»', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    // sube de etapa un par de veces
    for (let k = 0; k < 2; k++) {
      rig.clock.advance(rig.engine.getTopic(ROOT).due! - rig.clock.wall + 1000);
      await doReview(rig);
    }
    const before = rig.engine.getTopic(ROOT).stability;
    rig.clock.advance(rig.engine.getTopic(ROOT).due! - rig.clock.wall + 1000);
    await doReview(rig, () => false);
    const t1 = rig.engine.getTopic(ROOT);
    expect(t1.lapses).toBe(1);
    expect(t1.stability).toBeLessThan(before);
    expect(t1.status).not.toBe('review');
    expect(t1.due! - rig.clock.wall).toBeLessThanOrEqual(3 * 86_400_000);
    rig.clock.advance(t1.due! - rig.clock.wall + 1000);
    await doReview(rig, () => false);
    expect(rig.engine.getTopic(ROOT).status).toBe('review');
    expect(rig.engine.getSnapshot().dueReviews).not.toContain(ROOT);
  });

  it('un acierto entre lapsos rompe la cuenta de lapsos seguidos', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.advance(rig.engine.getTopic(ROOT).due! - rig.clock.wall + 1000);
    await doReview(rig, () => false);
    rig.clock.advance(rig.engine.getTopic(ROOT).due! - rig.clock.wall + 1000);
    await doReview(rig, () => true);
    rig.clock.advance(rig.engine.getTopic(ROOT).due! - rig.clock.wall + 1000);
    await doReview(rig, () => false);
    expect(rig.engine.getTopic(ROOT).status).not.toBe('review');
  });

  it('máximo 10 temas por sesión, uno por tema vencido, en nivel 2', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 11);
    rig.clock.days(4);
    expect(rig.engine.getDueReviews().length).toBe(11);
    const r = await rig.engine.startReview();
    expect(r.getView().total).toBe(10);
    expect(r.getView().problem!.statement).toMatch(/nivel 2/);
    const { seen } = await doReview(rig);
    expect(seen.length).toBeLessThanOrEqual(10);
    expect(rig.engine.getDueReviews().length).toBe(1);
  });

  it('«casi» permite un reintento y la solución se muestra tras fallar', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.days(4);
    const r = await rig.engine.startReview();
    expect(r.submit(ALMOST).outcome).toBe('almost');
    expect(r.submit(ALMOST).outcome).toBe('incorrect');
    expect(r.getView().phase).toBe('feedback');
    expect(r.getView().lastResult!.solution).toBeDefined();
  });

  it('el reloj hacia atrás no concede crédito de repaso y se registra la señal', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.days(4);
    await rig.engine.flush();
    expect(rig.engine.getDueReviews()).toContain(ROOT);
    const trustBefore = rig.engine.getSnapshot().integrity.trust;
    // el estudiante retrasa el reloj 10 días
    rig.clock.wall -= 10 * 86_400_000;
    const e = await rig.reopen();
    const snap = e.getSnapshot();
    expect(snap.integrity.clockAnomaly).toBe(true);
    expect(snap.integrity.trust).toBeLessThan(trustBefore);
    expect(e.getLog().some((l) => l.type === 'clock-back')).toBe(true);
    expect(snap.dueReviews).toEqual([]);
    const stab = e.getTopic(ROOT).stability;
    const r = await e.startReview();
    expect(r.getView().total).toBe(0);
    // lo mismo en una sesión de repaso ya abierta: sin crecimiento de intervalo
    void stab;
    // al volver la hora real, todo se normaliza
    rig.clock.wall += 10 * 86_400_000 + 1000;
    expect(e.getSnapshot().integrity.clockAnomaly).toBe(false);
  });

  it('con el reloj atrás, responder un repaso vencido no hace crecer el intervalo', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.days(4);
    const r = await rig.engine.startReview(); // sesión abierta con el reloj normal
    rig.clock.wall -= 5 * 86_400_000; // luego retrocede el reloj
    const before = rig.engine.getTopic(ROOT).stability;
    const res = r.submit(correctAnswer(r.getView().problem!), { elapsedMs: 60_000 });
    expect(res.credited).toBe(false);
    expect(rig.engine.getTopic(ROOT).stability).toBe(before);
    expect(rig.engine.getSnapshot().integrity.clockAnomaly).toBe(true);
  });
});

describe('comprobación de conocimiento', () => {
  it('se vuelve obligatoria tras 12 temas nuevos aprendidos', async () => {
    const rig = await onboarded();
    const ids = topoOrder();
    for (let k = 0; k < 11; k++) await learnFast(rig, ids[k]);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(false);
    await learnFast(rig, ids[11]);
    const kc = rig.engine.getSnapshot().knowledgeCheck;
    expect(kc.mandatory).toBe(true);
    expect(kc.reason).toBe('learned-count');
    expect(kc.learnedSince).toBe(12);
    await expect(rig.engine.startTopic(ids[12])).rejects.toMatchObject({ code: 'check-required' });
    // los temas ya aprendidos siguen disponibles
    await expect(rig.engine.startTopic(ids[0])).resolves.toBeDefined();
  });

  it('o a los 7 días con ≥ 5 aprendidos sin comprobar', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 4);
    rig.clock.days(8);
    expect(rig.engine.getSnapshot().knowledgeCheck.due).toBe(false); // solo 4 aprendidos
    await learnFast(rig, topoOrder()[4]);
    // los 5 llevan más de 7 días sin comprobar (desde el primero)
    expect(rig.engine.getSnapshot().knowledgeCheck).toMatchObject({ due: true, reason: 'days' });

    const rig2 = await onboarded();
    await learnTopo(rig2, 5);
    rig2.clock.days(6);
    expect(rig2.engine.getSnapshot().knowledgeCheck.due).toBe(false);
    rig2.clock.days(1);
    expect(rig2.engine.getSnapshot().knowledgeCheck).toMatchObject({ due: true, reason: 'days' });
  });

  it('12–15 preguntas: sobre todo «aprendidos», más «dominados» antiguos y 2–3 «listos»', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 12);
    const q = await rig.engine.startKnowledgeCheck();
    const v = q.getView();
    expect(v.total).toBeGreaterThanOrEqual(12);
    expect(v.total).toBeLessThanOrEqual(15);
    const status = rig.engine.getSnapshot().status;
    const kinds: string[] = [];
    await runQuiz(q, (id) => {
      kinds.push(status[id]);
      return true;
    });
    expect(kinds.filter((k) => k === 'ready').length).toBeGreaterThanOrEqual(2);
    expect(kinds.filter((k) => k === 'ready').length).toBeLessThanOrEqual(3);
    expect(kinds.filter((k) => k === 'learned').length).toBeGreaterThanOrEqual(9);
    const summary = q.getView().summary as { confirmed: number; discovered: number };
    expect(summary.confirmed).toBe(12);
    expect(summary.discovered).toBeGreaterThanOrEqual(2);
    const snap = rig.engine.getSnapshot();
    expect(snap.knowledgeCheck.mandatory).toBe(false);
    expect(snap.knowledgeCheck.learnedSince).toBe(0);
    expect(Object.values(snap.status).filter((s) => s === 'mastered')).toHaveLength(12);
  });

  it('resultados: fallo en aprendido → review; acierto en listo → aprendido; sin retroalimentación por pregunta', async () => {
    const rig = await onboarded();
    const ids = await learnTopo(rig, 12);
    const status = rig.engine.getSnapshot().status;
    const q = await rig.engine.startKnowledgeCheck();
    const wrong = new Set(ids.slice(0, 3));
    let leak = false;
    for (let guard = 0; guard < 30 && !q.getView().done; guard++) {
      const v = q.getView();
      const res = await q.answer(wrong.has(v.topicId!) ? wrongAnswer(v.problem!) : correctAnswer(v.problem!), { elapsedMs: 30_000 });
      // Mientras no termina no se dice nada; al final el resumen sí trae los resultados para revisarlos.
      if (!res.view.done && /correct|incorrect|verdict/i.test(JSON.stringify(res))) leak = true;
    }
    expect(leak).toBe(false);
    const snap = rig.engine.getSnapshot();
    for (const id of wrong) expect(snap.status[id]).toBe('review');
    for (const id of ids.slice(3)) expect(snap.status[id]).toBe('mastered');
    const readyBefore = Object.entries(status).filter(([, s]) => s === 'ready').map(([id]) => id);
    expect(readyBefore.some((id) => snap.status[id] === 'learned')).toBe(true);
    // descubrir conocimiento no cuenta como «tema nuevo aprendido»
    expect(snap.knowledgeCheck.learnedSince).toBe(0);
  });

  it('es reanudable: tras reabrir sigue en la misma pregunta', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 12);
    const q = await rig.engine.startKnowledgeCheck();
    for (let k = 0; k < 4; k++) await q.answer(correctAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    const v = q.getView();
    expect(v.answered).toBe(4);
    await rig.reopen();
    expect(rig.engine.getSnapshot().knowledgeCheck.inProgress).toBe(true);
    const q2 = await rig.engine.startKnowledgeCheck();
    const v2 = q2.getView();
    expect(v2.answered).toBe(4);
    expect(v2.topicId).toBe(v.topicId);
    expect(v2.problem!.statement).toBe(v.problem!.statement);
    expect(v2.total).toBe(v.total);
    await runQuiz(q2, () => true);
    expect(q2.getView().done).toBe(true);
  });

  it('los umbrales son más estrictos si la confianza es baja', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 8);
    expect(rig.engine.getSnapshot().knowledgeCheck.due).toBe(false); // 8 < 12 con confianza normal
    const s = await rig.engine.startTopic(topoOrder()[0]);
    for (let k = 0; k < 14; k++) s.reportFocusLost(); // 14 anulaciones: la confianza baja de 60
    expect(rig.engine.getSnapshot().integrity.level).toBe('watch');
    expect(rig.engine.getSnapshot().knowledgeCheck).toMatchObject({ due: true, reason: 'learned-count' }); // umbral 8
  });
});
