/** Seguridad del avance, antitrampas y retomar la práctica (docs/PLAN_2_2.md, secciones 1 a 4). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEngine, type EngineDeps, type ReviewSession } from '@/core/engine';
import { backupPayload, decodeBackup, packBackup } from '@/core/engine/backup';
import { KEY_SALT } from '@/core/engine/persistence';
import { UNDO_KEY } from '@/core/engine/safety';
import { initialState, type EngineState } from '@/core/engine/state';
import {
  ALMOST,
  MemoryStorage,
  ROOT,
  correctAnswer,
  fakeCheck,
  learnFast,
  learnTopo,
  makeRig,
  nextNormal,
  onboarded,
  runQuiz,
  solveBad,
  solveOk,
  styleResult,
  topoOrder,
  wrongAnswer,
  type Rig,
} from './helpers';

const DAY = 86_400_000;
const MIN = 60_000;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Deja `n` temas aprendidos con el repaso vencido. */
async function withDue(n: number, opts: Parameters<typeof onboarded>[0] = {}): Promise<{ rig: Rig; ids: string[] }> {
  const rig = await onboarded(opts);
  const ids = await learnTopo(rig, n);
  rig.clock.days(3.1);
  return { rig, ids };
}

const answerReview = (r: ReviewSession, ok: boolean) => {
  const p = r.getView().problem!;
  return r.submit(ok ? correctAnswer(p) : wrongAnswer(p), { elapsedMs: 60_000 });
};

/** Motor cuyo verificador responde «casi» (con `kind`) a la respuesta 'CASI'. */
async function rigWithKind(kind: string): Promise<Rig> {
  const rig = await makeRig();
  rig.deps.check = (spec, a) => (a === ALMOST ? ({ verdict: 'almost', kind, message: 'x' } as ReturnType<typeof fakeCheck>) : fakeCheck(spec, a));
  rig.engine = await createEngine(rig.deps);
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleResult('reading'));
  rig.engine.setGoal(['precalculo']);
  return rig;
}

/* ------------------------------------------------------------------ repaso */

describe('repaso: lo calificado no se vuelve a preguntar', () => {
  it('[pan0/mot0] salir tras ver la solución sigue con el siguiente y conserva el fallo', async () => {
    const { rig } = await withDue(3);
    let r = await rig.engine.startReview();
    const first = r.getView().topicId!;
    r.showSolution();
    const lapses = rig.engine.getTopic(first).lapses;
    for (let k = 0; k < 3; k++) r = await (await rig.reopen()).startReview();
    expect(r.getView().topicId).not.toBe(first);
    expect(r.getView().answered).toBe(1);
    expect(rig.engine.getTopic(first).lapses).toBe(lapses);
  });

  it('[fl0] el resumen de un repaso retomado incluye lo contestado antes de salir', async () => {
    const { rig } = await withDue(3);
    let r = await rig.engine.startReview();
    answerReview(r, true);
    r.next();
    answerReview(r, false);
    r = await (await rig.reopen()).startReview();
    answerReview(r, true);
    r.next();
    expect(r.getView().summary).toMatchObject({ correct: 2, lapsed: 1 });
  });

  it('el «casi» gastado se recuerda al volver', async () => {
    const { rig } = await withDue(2);
    let r = await rig.engine.startReview();
    r.submit(ALMOST);
    r = await (await rig.reopen()).startReview();
    expect(r.getView().attempt).toBe(2);
    expect(r.submit(ALMOST, { elapsedMs: 60_000 }).outcome).toBe('incorrect');
  });

  it('[fl5] un previo reforzado por dos temas se cuenta una vez', async () => {
    const rig = await onboarded();
    const base = 'reales/orden-operaciones';
    const two = ['reales/fracciones', 'reales/propiedades'];
    for (const id of ['reales/clasificacion', base, ...two]) await learnFast(rig, id);
    // Solo esos dos vencen; el previo que comparten vence mañana, con un intervalo largo.
    const { topics } = (rig.engine as unknown as { core: { state: EngineState } }).core.state;
    for (const [id, r] of Object.entries(topics)) r.due = rig.clock.wall + (two.includes(id) ? 0 : id === base ? DAY : 90 * DAY);
    topics[base].stability = 40;
    topics['reales/clasificacion'].s = 'review';
    const r = await rig.engine.startReview();
    while (r.getView().phase !== 'done') {
      answerReview(r, true);
      rig.clock.advance(MIN);
      r.next();
    }
    expect(r.getView().summary!.implicit).toBe(1);
  });

  it('[fl8] los aciertos demasiado rápidos se cuentan aparte', async () => {
    const { rig } = await withDue(2);
    const r = await rig.engine.startReview();
    while (r.getView().phase !== 'done') {
      r.submit(correctAnswer(r.getView().problem!), { elapsedMs: 100 });
      r.next();
    }
    expect(r.getView().summary).toMatchObject({ correct: 0, lapsed: 0, uncredited: 2 });
    expect(r.getView().answered).toBe(2);
  });

  it('[mot3] al suspender por tres salidas cambia el ejercicio', async () => {
    const { rig } = await withDue(2);
    let r = await rig.engine.startReview();
    r.reportFocusLost();
    r.reportFocusLost();
    const seed = r.getView().ref!.seed;
    r.reportFocusLost();
    expect(r.getView().phase).toBe('suspended');
    rig.clock.advance(11 * MIN);
    r = await rig.engine.startReview();
    expect(r.getView().ref!.seed).not.toBe(seed);
  });

  it('[tr3] las salidas se cuentan por sesión, no por ejercicio (repaso y comprobación)', async () => {
    const { rig } = await withDue(3);
    const r = await rig.engine.startReview();
    r.reportFocusLost();
    r.reportFocusLost();
    answerReview(r, true);
    r.next();
    r.reportFocusLost();
    expect(r.getView().phase).toBe('suspended');

    const q = await rig.engine.startKnowledgeCheck();
    q.reportFocusLost();
    q.reportFocusLost();
    await q.answer(correctAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    q.reportFocusLost();
    expect(q.getView().suspended).toBe(true);
  });
});

/* -------------------------------------------------------------- evaluación */

describe('[tr0] en evaluaciones un «casi» de forma no cuenta como acierto', () => {
  it('colocación: primero pide terminarla y a la segunda es fallo', async () => {
    const rig = await rigWithKind('form');
    const q = await rig.engine.startPlacement();
    const topic = q.getView().topicId;
    const first = await q.answer(ALMOST);
    expect(first).toMatchObject({ invalid: true, message: 'Revisa que tu respuesta esté terminada como lo pide el ejercicio.' });
    expect(q.getView()).toMatchObject({ answered: 0, topicId: topic });
    const second = await q.answer(ALMOST);
    expect(second.invalid).toBe(false);
    expect(q.getView().answered).toBe(1);
    for (let k = 0; k < 40 && !q.getView().done; k++) {
      await q.answer(ALMOST);
    }
    expect(rig.engine.getSnapshot().formulary).toEqual([]);
  });

  it('solo se perdonan la constante de integración y el redondeo', async () => {
    for (const kind of ['missing-c', 'rounding']) {
      const rig = await rigWithKind(kind);
      const q = await rig.engine.startPlacement();
      expect((await q.answer(ALMOST)).invalid).toBe(false);
      expect(q.getView().answered).toBe(1);
    }
  });

  it('comprobación: copiar el enunciado manda a repasar', async () => {
    const rig = await onboarded();
    const ids = await learnTopo(rig, 6);
    const q = await rig.engine.startKnowledgeCheck();
    for (let k = 0; k < 60 && !q.getView().done; k++) await q.answer(ALMOST);
    for (const id of ids) expect(rig.engine.getTopic(id).status).toBe('review');
  });

  it('verificación de proceso: un «casi» no la aprueba', async () => {
    const rig = await onboarded({ content: { askSteps: 2 } });
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s, 100); // demasiado rápido: pide comprobar el proceso
    expect(s.getView().phase).toBe('verifying');
    expect(s.submitVerificationStep(ALMOST)).toMatchObject({ outcome: 'invalid', done: false });
    expect(s.submitVerificationStep(ALMOST)).toMatchObject({ outcome: 'incorrect' });
    expect(s.submitVerificationStep(ALMOST).outcome).toBe('invalid');
    expect(s.submitVerificationStep(ALMOST)).toMatchObject({ done: true, passed: false });
  });
});

describe('[mot4] comprobación sin preguntas', () => {
  it('no se abre: nada queda a medias en disco ni da confianza', async () => {
    const rig = await onboarded({ available: () => false });
    const trust = rig.engine.getSnapshot().integrity.trust;
    rig.engine.reportFocusLost();
    await expect(rig.engine.startKnowledgeCheck()).rejects.toMatchObject({ code: 'unavailable' });
    const e = await rig.reopen();
    expect(e.getSnapshot().knowledgeCheck.inProgress).toBe(false);
    expect(e.getSnapshot().integrity.trust).toBe(trust);
  });
});

describe('cambiar de meta no perdona la pausa de la evaluación', () => {
  it('[tr3] sigue suspendida', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    let q = await rig.engine.startPlacement();
    for (let k = 0; k < 3; k++) q.reportFocusLost();
    expect(q.getView().suspended).toBe(true);
    rig.engine.setGoal(['diferencial']);
    rig.engine.setGoal(['precalculo']);
    q = await rig.engine.startPlacement();
    expect(q.getView().suspended).toBe(true);
    rig.clock.advance(11 * MIN);
    await q.resume();
    expect(q.getView().problem).toBeTruthy();
  });
});

describe('[nat3] salir de la app con una pregunta pendiente', () => {
  it('evaluación, comprobación y repaso: al volver sale con otros números, sin anulación', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    let q = await rig.engine.startPlacement();
    const [topic, statement] = [q.getView().topicId, JSON.stringify(q.getView().problem)];
    rig.engine.reportAppHidden();
    q = await (await rig.reopen()).startPlacement();
    expect(q.getView()).toMatchObject({ topicId: topic, voided: 0 });
    expect(JSON.stringify(q.getView().problem)).not.toBe(statement);

    const { rig: r2 } = await withDue(3);
    let rv = await r2.engine.startReview();
    const seed = rv.getView().ref!.seed;
    r2.engine.reportAppHidden();
    rv = await r2.engine.startReview();
    expect(rv.getView().ref!.seed).not.toBe(seed);

    let c = await r2.engine.startKnowledgeCheck();
    const before = JSON.stringify(c.getView().problem);
    r2.engine.reportAppHidden();
    c = await r2.engine.startKnowledgeCheck();
    expect(c.getView().voided).toBe(0);
    expect(JSON.stringify(c.getView().problem)).not.toBe(before);
  });
});

/* -------------------------------------------------------------- revisar */

describe('revisar lo contestado', () => {
  it('colocación y comprobación traen cada pregunta con su ejercicio, regenerado igual', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    let q = await rig.engine.startPlacement();
    const shown: string[] = [];
    shown.push(JSON.stringify(q.getView().problem));
    await q.answer(correctAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    q = await (await rig.reopen()).startPlacement(); // retomada a la mitad
    for (let k = 0; k < 40 && !q.getView().done; k++) {
      shown.push(JSON.stringify(q.getView().problem));
      await q.skip();
    }
    const sum = q.getView().summary as { questions: { problem: unknown; result: string; answer: unknown }[] };
    expect(sum.questions.map((x) => JSON.stringify(x.problem))).toEqual(shown);
    expect(sum.questions[0]).toMatchObject({ result: 'correct', answer: null });
    expect(sum.questions[1].result).toBe('skip');

    const r2 = await onboarded();
    await learnTopo(r2, 6);
    const c = await r2.engine.startKnowledgeCheck();
    const seen: string[] = [];
    while (!c.getView().done) {
      seen.push(JSON.stringify(c.getView().problem));
      await c.answer(wrongAnswer(c.getView().problem!), { elapsedMs: 30_000 });
    }
    const cs = c.getView().summary as typeof sum;
    expect(cs.questions.map((x) => JSON.stringify(x.problem))).toEqual(seen);
    expect(cs.questions.every((x) => x.result === 'wrong')).toBe(true);
  });
});

/* -------------------------------------------------------------- práctica */

describe('retomar la práctica', () => {
  it('conserva racha, número, pista y variante; el ejercicio es otro', async () => {
    const rig = await onboarded();
    let s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    s.hint();
    const v = s.getView();
    s.finish();
    rig.clock.advance(60 * MIN);
    s = await (await rig.reopen()).startTopic(ROOT);
    const w = s.getView();
    expect(w).toMatchObject({ resumed: true, streak: 1, exerciseNumber: v.exerciseNumber, level: v.level, hintsUsed: 1 });
    expect(w.ref.variant).toBe(v.ref.variant);
    expect(w.ref.seed).not.toBe(v.ref.seed);
    expect(w.tally).toMatchObject({ done: 1, firstTry: 1 });
    expect(solveOk(s).credited).toBe(false); // la pista sigue contando
    expect(s.getView().resumed).toBe(false);
  });

  it('el «casi» gastado y la solución vista se conservan', async () => {
    const rig = await onboarded();
    let s = await rig.engine.startTopic(ROOT);
    s.submit(ALMOST);
    s = await (await rig.reopen()).startTopic(ROOT);
    expect(s.getView().attempt).toBe(2);
    s.showSolution();
    const n = s.getView().exerciseNumber;
    s = await (await rig.reopen()).startTopic(ROOT);
    expect(s.getView()).toMatchObject({ exerciseNumber: n + 1, phase: 'answering', streak: 0 });
    expect(rig.engine.getTopic(ROOT).attempts).toBe(1);
  });

  it('la comprobación del proceso no se esquiva saliendo', async () => {
    const rig = await onboarded();
    let s = await rig.engine.startTopic(ROOT);
    solveOk(s, 100);
    s = await (await rig.reopen()).startTopic(ROOT);
    expect(s.getView().phase).toBe('verifying');
  });

  it('caduca a las 24 h, con otro tema o al aprenderlo', async () => {
    const rig = await onboarded();
    let s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    rig.clock.days(1.1);
    s = await rig.engine.startTopic(ROOT);
    expect(s.getView()).toMatchObject({ resumed: false, streak: 0 });
    solveOk(s);
    await learnFast(rig, topoOrder().filter((id) => rig.engine.getTopic(id).status === 'ready' && id !== ROOT)[0]);
    s = await rig.engine.startTopic(ROOT);
    expect(s.getView().resumed).toBe(false);
  });

  it('no registra dos veces el mismo resultado para el perfil', async () => {
    const rig = await onboarded();
    const count = () => rig.engine.getLog().filter((e) => e.type === 'profile-update').length;
    let s = await rig.engine.startTopic(ROOT);
    solveBad(s);
    nextNormal(s);
    solveOk(s);
    s.finish();
    expect(count()).toBe(1);
    s = await rig.engine.startTopic(ROOT);
    s.finish();
    expect(count()).toBe(1);
  });

  it('view.ref lleva la variante pedida', async () => {
    const rig = await onboarded();
    const base = rig.deps.content.loadTopic;
    rig.deps.content.loadTopic = async (id) => {
      const c = await base(id);
      return { ...c, generate: (rng, o) => ({ ...c.generate(rng, o), variant: 'otra' }) };
    };
    rig.engine = await createEngine(rig.deps);
    const s = await rig.engine.startTopic(ROOT);
    expect(['a', 'b']).toContain(s.getView().ref.variant);
  });

  it('[fl3] un tema ya aprendido pide 2 aciertos y lo dice desde el principio', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    const s = await rig.engine.startTopic(ROOT);
    expect(s.getView().target).toBe(2);
  });

  it('[fl4] con el tema ya dominado en la sesión, el reto no «suma»', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    expect(solveOk(s).learned).toBe(true);
    s.setChallenge(true);
    s.next();
    expect(solveOk(s).credited).toBe(false);
  });
});

/* ------------------------------------------------------------- guardado */

describe('guardado', () => {
  it('[mot2] una escritura fallida se avisa, se reintenta y se quita al lograrlo', async () => {
    vi.useFakeTimers();
    const rig = await onboarded();
    await rig.engine.flush();
    rig.storage.failWrites = true;
    rig.engine.setNote(ROOT, 'uno');
    await rig.engine.flush();
    expect(rig.engine.getSnapshot().safety.storageFailing).toBe(true);
    rig.storage.failWrites = false;
    await vi.advanceTimersByTimeAsync(1100);
    expect(rig.engine.getSnapshot().safety.storageFailing).toBe(false);
    expect((await createEngine(rig.deps)).getNote(ROOT)).toBe('uno');
    // Una segunda caída también se avisa.
    const seen: boolean[] = [];
    rig.engine.subscribe(() => seen.push(rig.engine.getSnapshot().safety.storageFailing));
    rig.storage.failWrites = true;
    rig.engine.setNote(ROOT, 'dos');
    await rig.engine.flush();
    expect(seen.at(-1)).toBe(true);
  });

  it('[nat1] una lectura fallida al abrir no crea sal ni escribe nada', async () => {
    for (const bad of [KEY_SALT, 'dominio.state.1', UNDO_KEY]) {
      const rig = await onboarded();
      await rig.engine.flush();
      const storage = new MemoryStorage();
      storage.data = new Map(rig.storage.data);
      const get = storage.get.bind(storage);
      storage.get = async (k) => {
        if (k === bad) throw new Error('no se pudo leer');
        return get(k);
      };
      const deps: EngineDeps = { ...rig.deps, storage };
      await expect(createEngine(deps)).rejects.toThrow('no se pudo leer');
      expect(storage.writes).toBe(0);
    }
    // Primera apertura con las ranuras ilegibles: tampoco se crea la sal.
    const rig = await makeRig();
    const storage = new MemoryStorage();
    storage.get = async (k) => {
      if (k !== KEY_SALT) throw new Error('no se pudo leer');
      return null;
    };
    await expect(createEngine({ ...rig.deps, storage })).rejects.toThrow();
    expect(storage.writes).toBe(0);
  });

  it('el respaldo vence a los 30 días con 5 temas aprendidos por la persona', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 5);
    expect(rig.engine.getSnapshot().safety.backupDue).toBe(false);
    rig.clock.days(31);
    rig.engine.tick();
    expect(rig.engine.getSnapshot().safety.backupDue).toBe(true);
    await rig.engine.exportBackup();
    expect(rig.engine.getSnapshot().safety).toMatchObject({ backupDue: false, lastBackupAt: rig.clock.wall });
  });
});

/* ------------------------------------------------------------- respaldo */

describe('respaldo, deshacer y sesiones abiertas', () => {
  it('deshacer no tira una comprobación que se empezó a contestar después', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    await rig.engine.importBackup(await rig.engine.exportBackup());
    const q = await rig.engine.startKnowledgeCheck();
    await q.answer(wrongAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    await rig.engine.undoReplace();
    expect(rig.engine.getSnapshot().knowledgeCheck.inProgress).toBe(true);
  });

  it('deshacer una importación devuelve la evaluación inicial como estaba', async () => {
    const done = await makeRig();
    done.engine.setGoal(['precalculo']);
    done.engine.skipPlacement();
    const code = await done.engine.exportBackup();
    const rig = await makeRig({ seed: 5 });
    rig.clock.advance(MIN);
    rig.engine.setGoal(['precalculo']);
    rig.engine.setNote(ROOT, 'x');
    await rig.engine.importBackup(code);
    await rig.engine.undoReplace();
    expect(rig.engine.getSnapshot().needsPlacement).toBe(true);
  });

  it('un simulacro abierto no escribe sobre el avance restaurado', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    const code = await rig.engine.exportBackup();
    const m = await rig.engine.startMock({ units: ['reales'], count: 5, minutes: null });
    await rig.engine.importBackup(code);
    const before = rig.engine.getSnapshot().stats.totalExercises;
    m.answer(correctAnswer(m.getView().problem ?? ({ answer: { value: 0 } } as never)));
    m.finish();
    expect(rig.engine.getSnapshot().stats.totalExercises).toBe(before);
    expect(rig.engine.getSnapshot().mocks).toEqual([]);
  });

  it('[tr1] restaurar no borra una comprobación reprobada', async () => {
    const rig = await onboarded();
    const ids = await learnTopo(rig, 12);
    const code = await rig.engine.exportBackup();
    rig.clock.advance(MIN);
    await runQuiz(await rig.engine.startKnowledgeCheck(), () => false);
    rig.clock.advance(MIN);
    expect(await rig.engine.importBackup(code)).toEqual({ ok: true });
    const snap = rig.engine.getSnapshot();
    for (const id of ids) expect(snap.status[id]).toBe('review');
    expect(snap.mistakes.count).toBe(0);
    // Con todo por reaprender no hay qué preguntar; la comprobación pendiente sale en cuanto haya algo.
    expect(snap.knowledgeCheck.mandatory).toBe(false);
    await learnFast(rig, ids[0]);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(true);
  });

  it('[tr1] un fallo en práctica deja el tema por confirmar y el error por corregir; también tras reiniciar', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    const s = await rig.engine.startTopic(ROOT);
    solveBad(s);
    rig.engine.resetProgress();
    expect(await rig.engine.importBackup(code)).toEqual({ ok: true });
    expect(rig.engine.getTopic(ROOT).suspect).toBe(true);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(true);
  });

  it('sin resultados posteriores, restaurar no castiga', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const code = await rig.engine.exportBackup();
    await rig.engine.importBackup(code);
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(false);
  });

  it('[tr1] restaurar no repite la evaluación inicial ni tira una comprobación a medias', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['precalculo']);
    const code = await rig.engine.exportBackup();
    await runQuiz(await rig.engine.startPlacement(), () => false);
    await rig.engine.importBackup(code);
    expect(rig.engine.getSnapshot().needsPlacement).toBe(false);

    const r2 = await onboarded();
    await learnTopo(r2, 6);
    const c2 = await r2.engine.exportBackup();
    const q = await r2.engine.startKnowledgeCheck();
    await q.answer(wrongAnswer(q.getView().problem!), { elapsedMs: 30_000 });
    await r2.engine.importBackup(c2);
    expect(r2.engine.getSnapshot().knowledgeCheck.inProgress).toBe(true);
  });

  it('deshacer una importación o un reinicio, una sola vez y durante 7 días', async () => {
    const other = await onboarded();
    const code = await other.engine.exportBackup();
    const rig = await onboarded({ seed: 7 });
    rig.clock.advance(MIN);
    await learnTopo(rig, 4);
    await rig.engine.importBackup(code);
    expect(rig.engine.getSnapshot().safety.undo).toMatchObject({ kind: 'import', learned: 4 });
    let e = await rig.reopen();
    expect(await e.undoReplace()).toEqual({ ok: true });
    expect(e.getSnapshot().formulary).toHaveLength(4);
    expect(e.getSnapshot().safety.undo).toBeNull();
    expect((await e.undoReplace()).ok).toBe(false);

    e.resetProgress();
    e.resetProgress(); // el segundo no pisa la copia buena
    await e.flush();
    e = await rig.reopen();
    expect(e.getSnapshot().safety.undo).toMatchObject({ kind: 'reset', learned: 4 });
    expect(await e.undoReplace()).toEqual({ ok: true });
    expect(e.getSnapshot().formulary).toHaveLength(4);

    e.resetProgress();
    await e.flush();
    rig.clock.days(8);
    e.tick();
    expect(e.getSnapshot().safety.undo).toBeNull();
    expect((await e.undoReplace()).ok).toBe(false);
  });

  it('deshacer una importación no borra lo reprobado después', async () => {
    const rig = await onboarded();
    const ids = await learnTopo(rig, 6);
    await rig.engine.importBackup(await rig.engine.exportBackup());
    await runQuiz(await rig.engine.startKnowledgeCheck(), () => false);
    await rig.engine.undoReplace();
    for (const id of ids) expect(rig.engine.getTopic(id).status).toBe('review');
  });

  it('si no se puede guardar la copia, no se restaura', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 2);
    const code = await (await onboarded()).engine.exportBackup();
    rig.storage.failWrites = true;
    expect((await rig.engine.importBackup(code)).ok).toBe(false);
    expect(rig.engine.getSnapshot().formulary).toHaveLength(2);
  });

  it('el respaldo lleva examen e historial de simulacros, no la práctica ni el simulacro a medias', async () => {
    const st = initialState(1);
    st.exam = { name: 'Parcial', day: 100, units: ['u'], createdAt: 1 };
    st.mock = { active: { units: [], items: [], cur: 0, startedAt: 1, endsAt: null, minutes: null, voids: 0 }, history: [{ at: 1, units: [], total: 5, correct: 4, minutes: 3, limit: null, byUnit: [] }] };
    st.practice = { topic: ROOT, at: 1, data: {} };
    st.lastBackupAt = 5;
    const r = await decodeBackup(await packBackup(backupPayload(st, 2)));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.exam?.name).toBe('Parcial');
    expect(r.state.mock.history).toHaveLength(1);
    expect(r.state).toMatchObject({ mock: { active: null }, practice: null, lastBackupAt: null });
  });

  it('[nat6] sin «deflate-raw» el código se declara no compatible, no dañado', async () => {
    const code = await (await onboarded()).engine.exportBackup();
    vi.stubGlobal(
      'DecompressionStream',
      class {
        constructor() {
          throw new TypeError('Unsupported compression format');
        }
      },
    );
    expect(await decodeBackup(code)).toMatchObject({ ok: false, reason: 'unsupported' });
  });

  it('[fl7] importar un respaldo sin ajuste de letra conserva el del aparato', async () => {
    const code = await (await onboarded()).engine.exportBackup();
    const rig = await onboarded();
    rig.engine.setSetting('a11y', { fontSize: 'xlarge' });
    await rig.engine.importBackup(code);
    expect(rig.engine.getSetting('a11y')).toEqual({ fontSize: 'xlarge' });
  });

  it('las sesiones abiertas antes de reiniciar o restaurar ya no escriben', async () => {
    const { rig } = await withDue(3);
    const topic = await rig.engine.startTopic(ROOT);
    const review = await rig.engine.startReview();
    const check = await rig.engine.startKnowledgeCheck();
    const [a, b, c] = [topic.getView().problem, review.getView().problem!, check.getView().problem!];
    rig.engine.resetProgress();
    topic.submit(correctAnswer(a));
    topic.finish();
    review.submit(correctAnswer(b));
    review.next();
    review.showSolution();
    await check.answer(correctAnswer(c));
    await check.skip();
    check.reportFocusLost();
    const snap = rig.engine.getSnapshot();
    expect(snap.stats.totalExercises).toBe(0);
    expect(snap.formulary).toEqual([]);
    await rig.engine.flush();
    const newest = ['dominio.state.0', 'dominio.state.1'].map((k) => JSON.parse(rig.storage.data.get(k)!)).sort((x, y) => y.g - x.g)[0];
    expect(JSON.parse(newest.d).practice).toBeNull();
  });
});

/* ---------------------------------------------------------------- reloj */

describe('[mot1] fecha adelantada', () => {
  it('fixClock recorre las fechas por la misma diferencia, sin regalar nada', async () => {
    const rig = await onboarded();
    const real = () => rig.clock.wall;
    let ahead = 365 * DAY;
    rig.deps.now = () => real() + ahead;
    rig.deps.clockSkew = () => ahead;
    rig.deps.resync = async () => {
      ahead = 0;
    };
    rig.engine = await createEngine(rig.deps);
    await learnTopo(rig, 5);
    const due = rig.engine.getTopic(ROOT).due! - (real() + ahead);
    const before = rig.engine.getSnapshot();
    expect(before.safety.clockAheadDays).toBe(365);
    await rig.engine.fixClock();
    const after = rig.engine.getSnapshot();
    expect(after.safety.clockAheadDays).toBe(0);
    expect(rig.engine.getTopic(ROOT).due! - real()).toBe(due);
    expect(after.stats.today.exercises).toBe(before.stats.today.exercises);
    expect(after.integrity.trust).toBeCloseTo(before.integrity.trust - 5);
    expect(after.knowledgeCheck.mandatory).toBe(true);
    expect(rig.engine.getLog().some((e) => e.type === 'clock-back')).toBe(false);
  });

  it('sin reloj de confianza: el piso del motor también se corrige, y reiniciar lo corrige', async () => {
    const rig = await onboarded();
    rig.clock.days(200);
    rig.engine.tick();
    await learnFast(rig, ROOT);
    rig.clock.wall -= 200 * DAY;
    expect(rig.engine.getSnapshot().safety.clockAheadDays).toBe(200);
    rig.engine.resetProgress();
    await rig.engine.flush();
    await Promise.resolve();
    expect(rig.engine.getSnapshot().safety.clockAheadDays).toBe(0);
    // La copia se hizo con la fecha adelantada: al deshacer se trae a la de hoy.
    await rig.engine.undoReplace();
    expect(rig.engine.getTopic(ROOT).due! - rig.clock.wall).toBeLessThanOrEqual(3 * DAY);
  });
});
