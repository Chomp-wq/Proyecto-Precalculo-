import { describe, expect, it } from 'vitest';
import { COURSES, TOPICS, UNITS, unitsOfCourse } from '@/curriculum/curriculum';
import { curriculumGraph } from '@/core/engine/graph';
import { learnFast, learnTopo, makeRig, mulberry32, onboarded, runQuiz, solveBad, solveOk, styleResult, topoOrder, nextNormal } from './helpers';

const g = curriculumGraph();
const ids = topoOrder();

describe('estado observable', () => {
  it('fases de arranque en orden: compromiso, estilo, meta, evaluación', async () => {
    const rig = await makeRig();
    let s = rig.engine.getSnapshot();
    expect([s.needsPledge, s.needsStyleTest, s.needsGoal, s.needsPlacement]).toEqual([true, true, true, false]);
    expect(s.pledgeAccepted).toBe(false);
    rig.engine.acceptPledge();
    s = rig.engine.getSnapshot();
    expect(s.needsPledge).toBe(false);
    expect(s.pledgeAccepted).toBe(true);
    rig.engine.setStyleResult(styleResult('visual'));
    expect(rig.engine.getSnapshot().needsStyleTest).toBe(false);
    rig.engine.setGoal(['precalculo']);
    s = rig.engine.getSnapshot();
    expect([s.needsGoal, s.needsPlacement]).toEqual([false, true]);
    rig.engine.skipPlacement();
    expect(rig.engine.getSnapshot().needsPlacement).toBe(false);
    expect(() => rig.engine.setGoal([])).toThrow();
  });

  it('identidad estable entre cambios y aviso a suscriptores (useSyncExternalStore)', async () => {
    const rig = await onboarded();
    const a = rig.engine.getSnapshot();
    expect(rig.engine.getSnapshot()).toBe(a);
    let calls = 0;
    const off = rig.engine.subscribe(() => calls++);
    rig.engine.setSetting('x', 1);
    expect(calls).toBe(1);
    const b = rig.engine.getSnapshot();
    expect(b).not.toBe(a);
    expect(b.version).toBeGreaterThan(a.version);
    expect(rig.engine.getSnapshot()).toBe(b);
    off();
    rig.engine.setSetting('x', 2);
    expect(calls).toBe(1);
  });

  it('el paso del tiempo (repasos vencidos) renueva la instantánea y tick() avisa', async () => {
    const rig = await onboarded();
    await learnFast(rig, ids[0]);
    const a = rig.engine.getSnapshot();
    expect(a.dueReviews).toEqual([]);
    rig.clock.days(4);
    let calls = 0;
    rig.engine.subscribe(() => calls++);
    rig.engine.tick();
    expect(calls).toBe(1);
    const b = rig.engine.getSnapshot();
    expect(b).not.toBe(a);
    expect(b.dueReviews).toEqual([ids[0]]);
    expect(rig.engine.getSnapshot()).toBe(b);
  });

  it('resumen por curso y unidad con conteo por estado y % de avance', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 5);
    const s = rig.engine.getSnapshot();
    expect(s.courses.map((c) => c.course)).toEqual(COURSES.map((c) => c.id));
    expect(s.courses.reduce((a, c) => a + c.counts.total, 0)).toBe(TOPICS.length);
    const pre = s.courses.find((c) => c.course === 'precalculo')!;
    expect(pre.counts.learned).toBe(5);
    expect(pre.counts.pct).toBeCloseTo((5 / pre.counts.total) * 100, 0);
    expect(pre.units.map((u) => u.unit)).toEqual(unitsOfCourse('precalculo').map((u) => u.id));
    for (const u of pre.units) {
      const meta = UNITS.find((x) => x.id === u.unit)!;
      expect(u.counts.total).toBe(meta.topics.length);
      expect(u.counts.locked + u.counts.ready + u.counts.learning + u.counts.learned + u.counts.mastered + u.counts.review).toBe(u.counts.total);
    }
    expect(s.courses.find((c) => c.course === 'integral')!.counts.pct).toBe(0);
  });

  it('la meta incluye los prerrequisitos transitivos aunque sean de otro curso', async () => {
    const rig = await makeRig();
    rig.engine.setGoal(['diferencial']);
    rig.engine.skipPlacement();
    const s = rig.engine.getSnapshot();
    expect(s.goalProgress.total).toBe(g.scopeOf(['diferencial']).size);
    expect(s.goalProgress.total).toBeGreaterThan(65); // más que los temas propios del curso
    const preInScope = s.recommended.filter((id) => TOPICS.find((t) => t.id === id)!.unit.length > 0);
    const courseOf = (id: string) => UNITS.find((u) => u.id === id.split('/')[0])!.course;
    expect(preInScope.some((id) => courseOf(id) === 'precalculo')).toBe(true);
    rig.engine.setGoal(['precalculo', 'diferencial']);
    expect(rig.engine.getSnapshot().goalProgress.total).toBe(g.scopeOf(['precalculo', 'diferencial']).size);
  });

  it('temas listos ordenados: continúa la unidad actual y prefiere lo que desbloquea más y está cerca de la meta', async () => {
    const rig = await onboarded();
    const first = rig.engine.getSnapshot();
    expect(first.next).toBe(first.recommended[0]);
    await learnFast(rig, first.next!);
    const s = rig.engine.getSnapshot();
    const unit = first.next!.split('/')[0];
    const readyIds = s.recommended.filter((id) => s.status[id] === 'ready');
    // si quedan temas listos en la unidad actual, el siguiente recomendado es uno de ellos
    if (readyIds.some((id) => id.startsWith(unit + '/'))) expect(s.next!.startsWith(unit + '/')).toBe(true);
    for (const id of s.recommended) expect(['ready', 'learning', 'review']).toContain(s.status[id]);
    expect(new Set(s.recommended).size).toBe(s.recommended.length);
  });

  it('un tema en curso o por reaprender va antes que los nuevos', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 2);
    const s0 = await rig.engine.startTopic(ids[2]);
    s0.finish();
    expect(rig.engine.getSnapshot().recommended[0]).toBe(ids[2]);
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    s.next();
    solveBad(s);
    nextNormal(s);
    solveBad(s);
    expect(rig.engine.getSnapshot().status[ids[0]]).toBe('review');
    expect(rig.engine.getSnapshot().recommended).toContain(ids[0]);
    expect(rig.engine.getSnapshot().recommended.indexOf(ids[0])).toBeLessThan(rig.engine.getSnapshot().recommended.indexOf(ids[3]));
  });

  it('estadísticas: racha de días, minutos y ejercicios por día, precisión', async () => {
    const rig = await onboarded();
    for (let d = 0; d < 3; d++) {
      const s = await rig.engine.startTopic(ids[0]);
      solveOk(s, 60_000);
      s.next();
      solveBad(s, 30_000);
      s.finish();
      if (d < 2) rig.clock.days(1);
    }
    let st = rig.engine.getSnapshot().stats;
    expect(st.streakDays).toBe(3);
    expect(st.today.exercises).toBe(2);
    expect(st.today.minutes).toBeCloseTo(1.5, 1);
    expect(st.days).toHaveLength(14);
    expect(st.days[13]).toEqual(st.today);
    expect(st.totalExercises).toBe(6);
    expect(st.accuracy).toBeCloseTo(0.5);
    expect(st.totalMinutes).toBeCloseTo(4.5, 1);
    rig.clock.days(1); // un día sin practicar: la racha sigue viva hasta hoy
    expect(rig.engine.getSnapshot().stats.streakDays).toBe(3);
    rig.clock.days(1); // ayer no se practicó: el día de gracia la mantiene
    st = rig.engine.getSnapshot().stats;
    expect(st.streakDays).toBe(3);
    expect(st.graceDay).not.toBeNull();
    rig.clock.days(1); // dos días seguidos sin practicar: se rompe
    expect(rig.engine.getSnapshot().stats.streakDays).toBe(0);
  });

  it('formulario acumulado: ids de temas aprendidos, en orden', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 4);
    expect(rig.engine.getSnapshot().formulary).toEqual(ids.slice(0, 4));
  });

  it('apuntes y ajustes libres', async () => {
    const rig = await onboarded();
    expect(rig.engine.getNote(ids[0])).toBe('');
    rig.engine.setNote(ids[0], 'mi apunte');
    expect(rig.engine.getNote(ids[0])).toBe('mi apunte');
    rig.engine.setNote(ids[0], '');
    expect(rig.engine.getNote(ids[0])).toBe('');
    expect(rig.engine.getSetting('voz')).toBeUndefined();
    rig.engine.setSetting('voz', { velocidad: 1.2 });
    expect(rig.engine.getSetting<{ velocidad: number }>('voz')!.velocidad).toBe(1.2);
    rig.engine.setSetting('voz', undefined);
    expect(rig.engine.getSetting('voz')).toBeUndefined();
  });

  it('resetProgress borra el avance pero conserva compromiso, estilo, apuntes y ajustes', async () => {
    const rig = await onboarded({ pref: 'kinesthetic' });
    await learnTopo(rig, 4);
    rig.engine.setNote(ids[0], 'n');
    rig.engine.setSetting('a', 1);
    rig.engine.resetProgress();
    const s = rig.engine.getSnapshot();
    expect(Object.values(s.status).filter((x) => x === 'learned' || x === 'mastered')).toHaveLength(0);
    expect(s.needsGoal).toBe(true);
    expect(s.pledgeAccepted).toBe(true);
    expect(s.needsStyleTest).toBe(false);
    expect(s.profile.primary).toBe('kinesthetic');
    expect(s.formulary).toEqual([]);
    expect(s.stats.totalExercises).toBe(0);
    expect(s.knowledgeCheck.learnedSince).toBe(0);
    expect(rig.engine.getNote(ids[0])).toBe('n');
    expect(rig.engine.getSetting('a')).toBe(1);
    const e2 = await rig.reopen();
    expect(e2.getSnapshot().needsGoal).toBe(true);
  });
});

describe('rendimiento (371 temas)', () => {
  it('consultas < 5 ms con un estado grande', async () => {
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('visual'));
    rig.engine.setGoal(['precalculo', 'diferencial', 'integral', 'multivariable']);
    const q = await rig.engine.startPlacement();
    const rnd = mulberry32(5);
    await runQuiz(q, () => rnd() < 0.55);
    const times = (fn: () => void, n = 25) => {
      const t: number[] = [];
      for (let i = 0; i < n; i++) {
        const t0 = performance.now();
        fn();
        t.push(performance.now() - t0);
      }
      t.sort((a, b) => a - b);
      return t[Math.floor(n / 2)];
    };
    let k = 0;
    expect(times(() => { rig.engine.setSetting('k', k++); rig.engine.getSnapshot(); })).toBeLessThan(5);
    expect(times(() => rig.engine.getSnapshot())).toBeLessThan(1);
    expect(times(() => rig.engine.getTopic(ids[10]))).toBeLessThan(1);
    expect(times(() => rig.engine.planLesson(ids[10]))).toBeLessThan(1);
    expect(times(() => rig.engine.getDueReviews())).toBeLessThan(5);
    expect(rig.engine.getSnapshot().goalProgress.total).toBe(g.scopeOf(['precalculo', 'diferencial', 'integral', 'multivariable']).size);
  });
});

describe('meta que se achica', () => {
  it('un tema a medias de un curso que ya no está en la meta no se propone como «Continuar»', async () => {
    const outside = unitsOfCourse('diferencial')[0].topics[0].id;
    // Solo dos temas con contenido: así el de diferencial no pide prerrequisitos.
    const rig = await onboarded({ available: (id) => id === ids[0] || id === outside });
    rig.engine.setGoal(['precalculo', 'diferencial']);
    const s = await rig.engine.startTopic(outside);
    solveBad(s);
    s.finish();
    expect(rig.engine.getSnapshot().continueLearning.map((c) => c.id)).toEqual([outside]);
    rig.engine.setGoal(['precalculo']);
    const snap = rig.engine.getSnapshot();
    expect(snap.continueLearning).toEqual([]);
    expect(snap.next).toBe(ids[0]);
    expect(snap.plan.flatMap((p) => (p.kind === 'topic' ? [p.topicId] : []))).toEqual([ids[0]]);
    // Al volver a la meta de antes, sigue donde se quedó.
    rig.engine.setGoal(['precalculo', 'diferencial']);
    expect(rig.engine.getSnapshot().continueLearning.map((c) => c.id)).toEqual([outside]);
  });
});
