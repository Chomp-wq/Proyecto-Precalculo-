import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/curriculum/curriculum';
import { curriculumGraph } from '@/core/engine/graph';
import { ALMOST, INVALID, correctAnswer, learnFast, learnTopo, onboarded, solveBad, solveOk, topoOrder, wrongAnswer, nextNormal } from './helpers';

const g = curriculumGraph();
const ROOT = topoOrder()[0];

/** Un tema con exactamente `n` prerrequisitos directos y pocos ancestros. */
function topicWithPrereqs(n: number): string {
  return TOPICS.find((t) => t.prereqs.length === n && g.ancestors(g.idx(t.id)).idx.length <= 6)!.id;
}

async function learnWithAncestors(rig: Awaited<ReturnType<typeof onboarded>>, id: string): Promise<void> {
  const anc = new Set(g.ancestors(g.idx(id)).idx);
  for (const i of g.topo) if (anc.has(i)) await learnFast(rig, g.ids[i]);
}

describe('sesión de tema: dominio', () => {
  it('vía normal: 3 aciertos seguidos, los dos últimos en nivel ≥ 2', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    expect(s.getView().level).toBe(1);
    s.hint(); // el primero sin crédito: descarta la vía rápida
    solveOk(s);
    expect(s.getView().streak).toBe(0);
    s.next();
    expect(solveOk(s).credited).toBe(true); // ej. 2, nivel 1
    expect(s.next().level).toBe(2);
    expect(solveOk(s).learned).toBe(false); // racha 2
    s.next();
    const r = solveOk(s);
    expect(r.learned).toBe(true);
    expect(r.fastTrack).toBe(false);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
    expect(rig.engine.getTopic(ROOT).due).not.toBeNull();
  });

  it('no domina si el tercer acierto sigue en nivel 1 (racha de 3 con solo uno en nivel ≥ 2)', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    s.hint();
    solveOk(s); // sin crédito
    s.next();
    solveOk(s); // L1, racha 1
    s.next(); // ahora L2
    solveBad(s); // falla: racha 0, sigue en L2 (un solo fallo)
    s.next();
    solveOk(s);
    s.next();
    solveOk(s);
    s.next();
    expect(solveOk(s).learned).toBe(true);
  });

  it('vía rápida: dos primeros bien a la primera (el segundo en nivel 2)', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    expect(solveOk(s).learned).toBe(false);
    expect(s.next().level).toBe(2);
    const r = solveOk(s);
    expect(r.learned).toBe(true);
    expect(r.fastTrack).toBe(true);
    expect(s.getView().mastered).toBe(true);
  });

  it('la vía rápida no aplica si hubo «casi», pista o fallo', async () => {
    for (const how of ['almost', 'hint', 'fail'] as const) {
      const rig = await onboarded();
      const s = await rig.engine.startTopic(ROOT);
      if (how === 'almost') {
        s.submit(ALMOST);
        solveOk(s);
      } else if (how === 'hint') {
        s.hint();
        solveOk(s);
      } else {
        solveBad(s);
      }
      s.next();
      solveOk(s);
      s.next();
      const r = solveOk(s);
      expect(r.fastTrack, how).toBe(false);
    }
  });

  it('«casi»: un reintento sobre el mismo ejercicio sin penalizar; el segundo cuenta como incorrecto', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    const p = s.getView().problem;
    const a = s.submit(ALMOST);
    expect(a.outcome).toBe('almost');
    expect(s.getView().problem).toBe(p);
    expect(s.getView().attempt).toBe(2);
    expect(rig.engine.getTopic(ROOT).attempts).toBe(0);
    const ok = solveOk(s);
    expect(ok.credited).toBe(true);
    // segundo «casi» = incorrecto
    s.next();
    s.submit(ALMOST);
    const second = s.submit(ALMOST);
    expect(second.outcome).toBe('incorrect');
    expect(second.solution).toBeDefined();
    expect(s.getView().streak).toBe(0);
  });

  it('entrada inválida: no cuenta y se corrige', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    const before = rig.engine.getTopic(ROOT).attempts;
    const r = s.submit(INVALID);
    expect(r.outcome).toBe('invalid');
    expect(rig.engine.getTopic(ROOT).attempts).toBe(before);
    expect(s.getView().phase).toBe('answering');
    expect(solveOk(s).credited).toBe(true);
  });

  it('pistas: quitan el crédito del ejercicio pero no reinician la racha', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    s.hint();
    solveOk(s);
    s.next();
    solveOk(s); // L1 limpio: racha 1 (no es el 2.º limpio seguido ⇒ nada de vía rápida: el 1.º usó pista)
    expect(s.getView().streak).toBe(1);
    s.next();
    expect(s.hint()).toBe('Pista 1');
    expect(s.hint()).toBe('Pista 2');
    expect(s.hint()).toBeNull();
    const r = solveOk(s);
    expect(r.credited).toBe(false);
    expect(s.getView().streak).toBe(1); // ni suma ni reinicia
  });

  it('fallo: racha a 0, se ofrece la solución y el siguiente ejercicio es nuevo', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    const first = s.getView().problem;
    const r = solveBad(s);
    expect(r.outcome).toBe('incorrect');
    expect(r.solution).toEqual(first.solution);
    expect(s.getView().streak).toBe(0);
    const nxt = s.next().problem;
    expect(correctAnswer(nxt)).not.toBe(correctAnswer(first));
    expect(s.getView().phase).toBe('answering');
  });

  it('ver la solución completa cuenta como fallo y bloquea responder ese ejercicio', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    expect(s.getView().streak).toBe(1);
    const steps = s.showSolution();
    expect(steps.length).toBeGreaterThanOrEqual(2);
    expect(s.getView().streak).toBe(0);
    expect(s.getView().solutionShown).toBe(true);
    expect(solveOk(s).outcome).toBe('ignored');
    expect(rig.engine.getTopic(ROOT).attempts).toBe(2);
  });

  it('nunca repite ejercicio', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    const seen = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const p = s.getView().problem;
      const key = correctAnswer(p);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      solveBad(s);
      s.next();
    }
  });

  it('tras 3 fallos seguidos sugiere releer o un prerrequisito, y baja la confianza en él', async () => {
    const rig = await onboarded();
    const T = topicWithPrereqs(2);
    await learnWithAncestors(rig, T);
    for (const p of g.prereqs[g.idx(T)]) expect(rig.engine.getTopic(g.ids[p]).status).toMatch(/learned|mastered/);
    const prereqs = g.prereqs[g.idx(T)].map((i) => g.ids[i]);
    // un prerrequisito más flojo que el otro
    const weak = prereqs[1];
    const s0 = await rig.engine.startTopic(weak);
    solveBad(s0);
    s0.finish();
    const pBefore = rig.engine.getTopic(weak).p;

    const s = await rig.engine.startTopic(T);
    solveBad(s);
    s.next();
    solveBad(s);
    nextNormal(s);
    const r = solveBad(s);
    expect(r.suggestion).toBeDefined();
    expect(['reread', 'prereq']).toContain(r.suggestion!.kind);
    if (r.suggestion!.kind === 'prereq') {
      expect(prereqs).toContain(r.suggestion!.topicId);
      expect(rig.engine.getTopic(r.suggestion!.topicId).p).toBeLessThan(pBefore + 0.001);
      expect(rig.engine.getTopic(r.suggestion!.topicId).suspect).toBe(true);
    }
    expect(s.getView().suggestion).toEqual(r.suggestion);
    // el segundo ciclo de 3 fallos ya apunta al prerrequisito más débil
    s.next();
    solveBad(s);
    nextNormal(s);
    solveBad(s);
    nextNormal(s);
    const r2 = solveBad(s);
    expect(r2.suggestion).toEqual({ kind: 'prereq', topicId: weak });
  });

  it('un tema en repaso se reaprende con 2 aciertos seguidos', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    const s = await rig.engine.startTopic(ROOT); // práctica extra de un tema aprendido
    solveBad(s);
    s.next();
    solveBad(s);
    nextNormal(s);
    solveBad(s);
    expect(rig.engine.getTopic(ROOT).status).toBe('review');
    s.finish();
    const s2 = await rig.engine.startTopic(ROOT);
    expect(s2.getView().level).toBe(2);
    expect(s2.getView().target).toBe(2);
    solveOk(s2);
    s2.next();
    expect(solveOk(s2).learned).toBe(true);
    expect(rig.engine.getTopic(ROOT).status).toBe('learned');
  });

  it('modo reto: nivel 3 y sus fallos no penalizan el dominio', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT, { challenge: true });
    expect(s.getView().level).toBe(3);
    expect(s.getView().challenge).toBe(true);
    solveBad(s); // fallo en reto
    expect(s.getView().streak).toBe(0);
    s.next();
    s.setChallenge(false);
    expect(s.next().level).toBe(1);
  });

  it('bloquea temas con prerrequisitos pendientes y respeta el invariante', async () => {
    const rig = await onboarded();
    const T = topicWithPrereqs(1);
    await expect(rig.engine.startTopic(T)).rejects.toMatchObject({ code: 'locked' });
    await expect(rig.engine.startTopic('no/existe')).rejects.toMatchObject({ code: 'unknown-topic' });
    expect(rig.engine.getSnapshot().status[T]).toBe('locked');
    await learnWithAncestors(rig, T);
    expect(rig.engine.getSnapshot().status[T]).toBe('ready');
    const s = await rig.engine.startTopic(T);
    expect(rig.engine.getSnapshot().status[T]).toBe('learning');
    s.finish();
  });

  it('invariante: ready/learning solo con prerrequisitos aprendidos o dominados', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 14);
    const snap = rig.engine.getSnapshot();
    for (const [id, st] of Object.entries(snap.status)) {
      if (st === 'ready' || st === 'learning') {
        for (const p of g.prereqs[g.idx(id)]) expect(['learned', 'mastered']).toContain(snap.status[g.ids[p]]);
      }
      if (st === 'locked') expect(g.prereqs[g.idx(id)].some((p) => !['learned', 'mastered'].includes(snap.status[g.ids[p]]))).toBe(true);
    }
    // un prerrequisito que vuelve a 'review' bloquea de nuevo a sus dependientes no aprendidos
    const dependentReady = Object.entries(snap.status).find(([, s]) => s === 'ready')![0];
    const pre = g.prereqs[g.idx(dependentReady)][0];
    if (pre !== undefined) {
      const ss = await rig.engine.startTopic(g.ids[pre]);
      solveBad(ss);
      ss.next();
      solveBad(ss);
      nextNormal(ss);
      solveBad(ss);
      expect(rig.engine.getSnapshot().status[g.ids[pre]]).toBe('review');
      expect(rig.engine.getSnapshot().status[dependentReady]).toBe('locked');
    }
  });

  it('acumula estadísticas y racha del tema', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    solveOk(s);
    s.next();
    solveBad(s);
    const info = rig.engine.getTopic(ROOT);
    expect(info.attempts).toBe(2);
    expect(info.correct).toBe(1);
    const st = rig.engine.getSnapshot().stats;
    expect(st.today.exercises).toBe(2);
    expect(st.accuracy).toBeCloseTo(0.5);
    expect(st.today.minutes).toBeGreaterThan(0);
  });

  it('respuestas incorrectas: wrongAnswer no coincide con la correcta', async () => {
    const rig = await onboarded();
    const s = await rig.engine.startTopic(ROOT);
    expect(wrongAnswer(s.getView().problem)).not.toBe(correctAnswer(s.getView().problem));
  });
});
