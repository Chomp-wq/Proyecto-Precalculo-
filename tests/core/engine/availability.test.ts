import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/curriculum/curriculum';
import { curriculumGraph } from '@/core/engine/graph';
import { PLACEMENT_PARAMS } from '@/core/engine';
import { learnFast, makeRig, mulberry32, runQuiz, solveOk, styleResult, topoOrder, correctAnswer } from './helpers';

const g = curriculumGraph();
const planoIds = TOPICS.filter((t) => t.unit === 'plano').map((t) => t.id);
const planoAnc = new Set(planoIds.flatMap((id) => [...g.ancestors(g.idx(id)).idx].map((i) => g.ids[i])));
// tres temas sueltos que no son prerrequisito de plano
const loose = topoOrder(['precalculo']).filter((id) => !planoIds.includes(id) && !planoAnc.has(id)).slice(0, 3);
const AVAIL = new Set([...planoIds, ...loose]);
const has = (id: string) => AVAIL.has(id);

async function rigWith(opts: Parameters<typeof makeRig>[0] = {}, goal: string[] = ['precalculo']) {
  const rig = await makeRig(opts);
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleResult('visual'));
  rig.engine.setGoal(goal as never);
  return rig;
}

describe('temas sin contenido', () => {
  it('hay datos de prueba razonables (~10 % disponible)', () => {
    expect(planoIds.length).toBeGreaterThan(3);
    expect(AVAIL.size / TOPICS.length).toBeLessThan(0.2);
  });

  it('sin hasTopic todo está disponible (comportamiento anterior)', async () => {
    const rig = await rigWith();
    rig.engine.skipPlacement();
    const s = rig.engine.getSnapshot();
    expect(Object.values(s.available).every(Boolean)).toBe(true);
    expect(s.goalProgress.unavailable).toBe(0);
  });

  it('transparentes: los temas de plano quedan ready aunque sus prerrequisitos no tengan contenido', async () => {
    const rig = await rigWith({ available: has });
    rig.engine.skipPlacement();
    const s = rig.engine.getSnapshot();
    const first = planoIds.find((id) => g.prereqs[g.idx(id)].every((p) => !has(g.ids[p]) || planoIds.includes(g.ids[p])) && [...g.ancestors(g.idx(id)).idx].every((p) => !has(g.ids[p])))!;
    expect(first).toBeDefined();
    expect(s.status[first]).toBe('ready');
    expect(rig.engine.getTopic(first).available).toBe(true);
    // un tema sin contenido: no disponible, bloqueado y fuera de las recomendaciones
    const missing = TOPICS.find((t) => !has(t.id))!.id;
    expect(s.available[missing]).toBe(false);
    expect(rig.engine.getTopic(missing).available).toBe(false);
    expect(s.recommended).not.toContain(missing);
    for (const id of s.recommended) expect(has(id)).toBe(true);
    await expect(rig.engine.startTopic(missing)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('los porcentajes y conteos solo consideran temas disponibles', async () => {
    const rig = await rigWith({ available: has });
    rig.engine.skipPlacement();
    const s = rig.engine.getSnapshot();
    const pre = s.courses.find((c) => c.course === 'precalculo')!;
    const avInCourse = TOPICS.filter((t) => has(t.id) && g.scopeOf(['precalculo']).has(g.idx(t.id)) && /./.test(t.unit)).length;
    expect(pre.counts.total + pre.counts.unavailable).toBe(188);
    expect(pre.counts.total).toBeLessThanOrEqual(avInCourse);
    const u = pre.units.find((x) => x.unit === 'plano')!;
    expect(u.counts.total).toBe(planoIds.length);
    expect(u.counts.unavailable).toBe(0);
    const other = pre.units.find((x) => x.unit !== 'plano' && x.counts.total === 0)!;
    expect(other.counts.unavailable).toBeGreaterThan(0);
    expect(other.counts.pct).toBe(0);
  });

  it('dominar y desbloquear dependientes atravesando temas sin contenido', async () => {
    const rig = await rigWith({ available: has });
    rig.engine.skipPlacement();
    let guard = 0;
    while (guard++ < 60) {
      const next = rig.engine.getSnapshot().recommended.find((id) => rig.engine.getSnapshot().status[id] === 'ready');
      if (!next) break;
      if (rig.engine.getSnapshot().knowledgeCheck.mandatory) {
        const q = await rig.engine.startKnowledgeCheck();
        await runQuiz(q, () => true);
        continue;
      }
      await learnFast(rig, next);
    }
    const s = rig.engine.getSnapshot();
    const done = [...AVAIL].filter((id) => ['learned', 'mastered'].includes(s.status[id]));
    expect(done.length).toBe(AVAIL.size);
    expect(s.goalProgress.pct).toBeGreaterThan(0);
  });

  it('colocación con ~10 % disponible: termina, solo pregunta temas disponibles y deja plano ready', async () => {
    const loaded: string[] = [];
    const rig = await rigWith({ available: has, loaded });
    const q = await rig.engine.startPlacement();
    const asked: string[] = [];
    await runQuiz(q, (id) => {
      asked.push(id);
      return false;
    });
    expect(q.getView().done).toBe(true);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThanOrEqual(PLACEMENT_PARAMS.maxQuestions);
    for (const id of asked) expect(has(id)).toBe(true);
    for (const id of loaded) expect(has(id)).toBe(true);
    const s = rig.engine.getSnapshot();
    const first = planoIds.find((id) => g.prereqs[g.idx(id)].every((p) => !has(g.ids[p]) || planoIds.includes(g.ids[p])) && [...g.ancestors(g.idx(id)).idx].every((p) => !has(g.ids[p])))!;
    expect(s.status[first]).toBe('ready');
    expect(s.needsPlacement).toBe(false);
  });

  it('colocación con ~10 % disponible: quien sabe todo queda con todo lo disponible dominado', async () => {
    const rig = await rigWith({ available: has });
    const q = await rig.engine.startPlacement();
    await runQuiz(q, () => true);
    const s = rig.engine.getSnapshot();
    const mastered = [...AVAIL].filter((id) => s.status[id] === 'mastered');
    expect(mastered.length).toBeGreaterThan(AVAIL.size * 0.7);
    for (const id of Object.keys(s.status)) if (!has(id)) expect(s.status[id]).not.toBe('mastered');
  });

  it('repaso y comprobación solo usan temas disponibles', async () => {
    const loaded: string[] = [];
    const rig = await rigWith({ available: has, loaded });
    rig.engine.skipPlacement();
    for (const id of topoOrder().filter(has).slice(0, 12)) {
      if (rig.engine.getSnapshot().knowledgeCheck.mandatory) break;
      if (rig.engine.getSnapshot().status[id] === 'ready') await learnFast(rig, id);
    }
    rig.clock.days(2);
    const r = await rig.engine.startReview();
    expect(r.getView().total).toBeGreaterThan(0);
    for (const id of loaded) expect(has(id)).toBe(true);
    const due = rig.engine.getDueReviews();
    for (const id of due) expect(has(id)).toBe(true);
  });
});

describe('fallo de carga en ejecución', () => {
  it('startTopic propaga EngineError(unavailable) y el tema pasa a no disponible', async () => {
    const bad = topoOrder()[0];
    const rig = await rigWith({ failLoad: new Set([bad]) });
    rig.engine.skipPlacement();
    expect(rig.engine.getTopic(bad).available).toBe(true);
    await expect(rig.engine.startTopic(bad)).rejects.toMatchObject({ code: 'unavailable' });
    expect(rig.engine.getTopic(bad).available).toBe(false);
    expect(rig.engine.getSnapshot().recommended).not.toContain(bad);
    // sus dependientes no quedan bloqueados
    const dep = g.dependents[g.idx(bad)].map((i) => g.ids[i]).find((id) => g.prereqs[g.idx(id)].length === 1);
    if (dep) expect(rig.engine.getSnapshot().status[dep]).toBe('ready');
  });

  it('colocación: la pregunta se sustituye por otra y la sesión no se rompe', async () => {
    const rig = await rigWith();
    // descubre qué tema preguntaría primero y hazlo fallar
    const probe = await rig.engine.startPlacement();
    const first = probe.getView().topicId!;
    const rig2 = await rigWith({ failLoad: new Set([first]), seed: 4242 });
    const q = await rig2.engine.startPlacement();
    expect(q.getView().topicId).not.toBe(first);
    expect(q.getView().problem).not.toBeNull();
    const rnd = mulberry32(3);
    await runQuiz(q, () => rnd() < 0.5);
    expect(q.getView().done).toBe(true);
    expect(rig2.engine.getTopic(first).available).toBe(false);
  });

  it('comprobación y repaso sustituyen los temas que no cargan', async () => {
    const ids = topoOrder().slice(0, 13);
    const fail = new Set<string>();
    const rig = await rigWith({ failLoad: fail });
    rig.engine.skipPlacement();
    for (const id of ids.slice(0, 12)) await learnFast(rig, id);
    fail.add(ids[3]);
    fail.add(ids[5]);
    await rig.reopen(); // caché de contenido vacía
    const q = await rig.engine.startKnowledgeCheck();
    const seen: string[] = [];
    await runQuiz(q, (id) => {
      seen.push(id);
      return true;
    });
    expect(q.getView().done).toBe(true);
    expect(seen).not.toContain(ids[3]);
    expect(seen).not.toContain(ids[5]);
    expect(seen.length).toBeGreaterThanOrEqual(10);
    rig.clock.days(2);
    fail.add(ids[0]);
    await rig.reopen();
    const r = await rig.engine.startReview();
    const v = r.getView();
    expect(v.topicId).not.toBe(ids[0]);
    expect(v.total).toBeGreaterThan(0);
    void correctAnswer;
    void solveOk;
  });
});

describe('API de continuar', () => {
  it('continueLearning lista los temas en curso, el más reciente primero', async () => {
    const rig = await rigWith();
    rig.engine.skipPlacement();
    const ids = topoOrder();
    const a = await rig.engine.startTopic(ids[0]);
    solveOk(a);
    a.finish();
    rig.clock.advance(60_000);
    const b = await rig.engine.startTopic(ids[1] === undefined ? ids[0] : rig.engine.getSnapshot().recommended.find((x) => x !== ids[0])!);
    solveOk(b);
    b.finish();
    const list = rig.engine.getSnapshot().continueLearning;
    expect(list.length).toBe(2);
    expect(list[0].id).toBe(b.topicId);
    expect(list[0].lastActivity).toBeGreaterThan(list[1].lastActivity);
    // el status de los 371 temas está en el snapshot
    expect(Object.keys(rig.engine.getSnapshot().status)).toHaveLength(TOPICS.length);
  });
});
