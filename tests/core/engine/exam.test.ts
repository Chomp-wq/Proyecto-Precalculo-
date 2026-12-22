/** Preparación de un examen (2.2): configuración, ritmo, orden de lo que falta y recomendaciones. */
import { describe, expect, it } from 'vitest';
import { TOPICS, UNITS, UNIT_BY_ID } from '@/curriculum/curriculum';
import { curriculumGraph } from '@/core/engine/graph';
import { learnFast, learnTopo, makeRig, nextNormal, onboarded, solveBad, topoOrder, type Rig } from './helpers';

const g = curriculumGraph();
const ids = topoOrder();
const unitOf = (id: string) => TOPICS.find((t) => t.id === id)!.unit;
const today = (rig: Rig) => Math.floor((rig.clock.wall - new Date(rig.clock.wall).getTimezoneOffset() * 60_000) / 86_400_000);
const exam = (rig: Rig, inDays: number, units: string[], name = 'Parcial 1') => rig.engine.setExam({ name, day: today(rig) + inDays, units });
const view = (rig: Rig) => rig.engine.getSnapshot().exam!;
/** Una unidad avanzada: necesita prerrequisitos de otras. */
const far = UNITS.filter((u) => u.course === 'precalculo').reverse().find((u) => u.topics.some((t) => t.prereqs.some((p) => unitOf(p) !== u.id)))!.id;

describe('configurar el examen', () => {
  it('recorta el nombre, pone uno por omisión, ordena las unidades y se puede quitar', async () => {
    const rig = await onboarded();
    const units = [UNITS[1].id, UNITS[0].id, UNITS[1].id, 'no-existe'];
    exam(rig, 10, units, `  ${'x'.repeat(60)}  `);
    expect(view(rig).name).toBe('x'.repeat(40));
    expect(view(rig).units).toEqual([UNITS[0].id, UNITS[1].id]);
    expect(view(rig).daysLeft).toBe(10);
    expect(view(rig).date).toBe(new Date(view(rig).day * 86_400_000).toISOString().slice(0, 10));
    exam(rig, 0, units, '   ');
    expect(view(rig).name).toBe('Mi examen');
    rig.engine.setExam(null);
    expect(rig.engine.getSnapshot().exam).toBeNull();
  });

  it('rechaza fechas fuera de rango y unidades sin temas', async () => {
    const rig = await onboarded({ available: (id) => unitOf(id) === UNITS[0].id });
    for (const d of [-1, 366, 1.5, NaN]) expect(() => exam(rig, d, [UNITS[0].id])).toThrow(/fecha/);
    expect(() => exam(rig, 5, [UNITS[1].id])).toThrow(/unidad/);
    expect(() => exam(rig, 5, [])).toThrow(/unidad/);
    expect(rig.engine.getSnapshot().exam).toBeNull();
    exam(rig, 365, [UNITS[0].id]);
    expect(view(rig).daysLeft).toBe(365);
  });
});

describe('lo que falta y el ritmo', () => {
  it('pendientes: con sus prerrequisitos, cada tema después de lo que necesita', async () => {
    const rig = await onboarded();
    exam(rig, 30, [far]);
    const v = view(rig);
    expect(v.topics).toEqual(UNIT_BY_ID.get(far)!.topics.map((t) => t.id));
    expect(v.extra).toBe(v.pending.filter((id) => !v.topics.includes(id)).length);
    expect(v.extra).toBeGreaterThan(0);
    const at = new Map(v.pending.map((id, k) => [id, k]));
    for (const id of v.pending) for (const p of g.prereqs[g.idx(id)]) expect(at.get(g.ids[p])).toBeLessThan(at.get(id)!);
  });

  it('lo aprendido sale de pendientes, cuenta para hoy y para qué tan listo se está', async () => {
    const rig = await onboarded();
    const unit = unitOf(ids[0]);
    exam(rig, 20, [unit]);
    const before = view(rig);
    expect(before.readiness).toBe(0);
    expect(before.today.done).toBe(0);
    await learnFast(rig, ids[0]);
    const v = view(rig);
    expect(v.ready).toBe(1);
    expect(v.pending).not.toContain(ids[0]);
    expect(v.today).toEqual({ done: 1, target: before.today.target });
    expect(v.readiness).toBeCloseTo(1 / v.topics.length, 3);
    expect(v.byUnit[0]).toMatchObject({ unit, ready: 1, total: v.topics.length });
    expect(v.byUnit[0].recall).toBeCloseTo(1, 3);
    rig.clock.days(1);
    expect(view(rig).today.done).toBe(0);
    expect(view(rig).daysLeft).toBe(19);
    expect(view(rig).byUnit[0].recall).toBeLessThan(1);
  });

  it('días de repaso, temas por día y estados', async () => {
    const rig = await onboarded();
    const unit = unitOf(ids[0]);
    const expected: [number, number][] = [[0, 0], [1, 0], [2, 1], [9, 1], [10, 2], [15, 3], [60, 3]];
    for (const [left, reviewDays] of expected) {
      exam(rig, left, [unit]);
      const v = view(rig);
      expect(v.reviewDays).toBe(reviewDays);
      expect(v.perDay).toBe(Math.ceil(v.pending.length / Math.max(1, left - reviewDays)));
    }
    exam(rig, 200, [unit]);
    expect(view(rig).status).toBe('on-track');
    // Sin historia se suponen 1.5 temas al día: hasta 1.8 va bien y hasta 3.75 va justo.
    const n = view(rig).pending.length;
    expect(n).toBeGreaterThan(8);
    const atRate = (rate: number) => {
      const useful = Math.ceil(n / rate);
      exam(rig, useful + 3, [unit]);
      return view(rig);
    };
    for (const rate of [1, 2, 3, 5, 9]) {
      const v = atRate(rate);
      expect(v.status).toBe(v.perDay <= 1.8 ? 'on-track' : v.perDay <= 3.75 ? 'tight' : 'late');
    }
    exam(rig, 0, [far]);
    expect(view(rig).status).toBe('late');
  });

  it('listo cuando no falta nada; pasado se muestra 3 días y luego desaparece', async () => {
    const rig = await onboarded();
    const unit = unitOf(ids[0]);
    await learnTopo(rig, ids.map(unitOf).lastIndexOf(unit) + 1);
    exam(rig, 2, [unit]);
    expect(view(rig).pending).toEqual([]);
    expect(view(rig).status).toBe('ready');
    expect(view(rig).perDay).toBe(0);
    for (const left of [-1, -3]) {
      rig.clock.days(view(rig).daysLeft - left);
      rig.engine.tick();
      expect(view(rig)).toMatchObject({ daysLeft: left, status: 'past', perDay: 0, today: { target: 0 } });
    }
    rig.clock.days(1);
    expect(rig.engine.getSnapshot().exam).toBeNull();
  });

  it('las unidades que se quedan sin temas no rompen nada', async () => {
    const gone = new Set<string>();
    const rig = await onboarded({ available: (id) => !gone.has(unitOf(id)) });
    exam(rig, 8, [UNITS[0].id, UNITS[1].id]);
    for (const t of UNITS[1].topics) gone.add(t.unit);
    rig.engine.tick();
    expect(view(rig).byUnit.map((u) => u.unit)).toEqual([UNITS[0].id]);
    gone.add(UNITS[0].id);
    rig.engine.tick();
    expect(rig.engine.getSnapshot().exam).toBeNull();
  });
});

describe('recomendación con examen', () => {
  it('propone primero lo del examen, con su razón, aunque la meta cambie después', async () => {
    const rig = await onboarded();
    const plain = rig.engine.getSnapshot().next!;
    exam(rig, 6, [far]);
    let s = rig.engine.getSnapshot();
    const first = s.exam!.pending.find((id) => s.status[id] === 'ready')!;
    expect(s.next).toBe(first);
    expect(s.nextReason).toEqual({ kind: 'exam', why: s.exam!.topics.includes(first) ? 'Entra en «Parcial 1» y faltan 6 días.' : 'Lo necesitas para «Parcial 1» y faltan 6 días.' });
    expect(s.plan.find((p) => p.kind === 'topic')).toMatchObject({ topicId: first, resume: false });
    // Lo demás sigue en la lista, después.
    expect(s.recommended).toContain(plain);
    rig.engine.setGoal(['diferencial']);
    expect(rig.engine.getSnapshot().next).toBe(first);
    rig.clock.days(5);
    expect(rig.engine.getSnapshot().nextReason!.why).toContain('falta 1 día');
    rig.clock.days(1);
    expect(rig.engine.getSnapshot().nextReason!.why).toContain('es hoy');
    rig.clock.days(1);
    expect(rig.engine.getSnapshot().nextReason!.kind).not.toBe('exam');
  });

  it('un examen de fuera de la meta también se recomienda y se puede continuar', async () => {
    const rig = await onboarded();
    const out = UNITS.find((u) => u.course === 'diferencial')!.id;
    exam(rig, 10, [out]);
    const s = rig.engine.getSnapshot();
    expect(s.nextReason!.kind).toBe('exam');
    expect(s.exam!.pending).toContain(s.next);
  });

  it('lo que no entra en el examen no se queda con el «Continuar» del plan', async () => {
    // Solo dos temas con contenido, sin relación entre ellos.
    const other = ids[0];
    const mine = UNITS.find((u) => u.course === 'diferencial')!;
    const rig = await onboarded({ available: (id) => id === other || id === mine.topics[0].id });
    const s0 = await rig.engine.startTopic(other);
    solveBad(s0);
    s0.finish();
    expect(rig.engine.getSnapshot().plan.find((p) => p.kind === 'topic')).toMatchObject({ topicId: other, resume: true });
    exam(rig, 6, [mine.id]);
    const s = rig.engine.getSnapshot();
    expect(s.exam!.pending).not.toContain(other);
    expect(s.plan.find((p) => p.kind === 'topic')).toMatchObject({ topicId: s.next, resume: false });
  });

  it('no se salta un tema atorado ni una comprobación obligatoria', async () => {
    const rig = await onboarded();
    exam(rig, 6, [unitOf(ids[0])]);
    const stuck = rig.engine.getSnapshot().next!;
    for (let round = 0; round < 2; round++) {
      const s = await rig.engine.startTopic(stuck);
      for (let k = 0; k < 3; k++) {
        solveBad(s);
        nextNormal(s);
      }
      s.finish();
    }
    const snap = rig.engine.getSnapshot();
    expect(snap.next).not.toBe(stuck);
    expect(['reinforce', 'change-of-air', 'exam']).toContain(snap.nextReason!.kind);

    const rig2 = await onboarded();
    await learnTopo(rig2, 12);
    exam(rig2, 6, [far]);
    expect(rig2.engine.getSnapshot().plan).toEqual([{ kind: 'check', mandatory: true }]);
  });

  it('el examen se conserva al cerrar la app', async () => {
    const rig = await makeRig();
    rig.engine.setExam({ name: 'Final', day: today(rig) + 4, units: [UNITS[0].id] });
    await rig.reopen();
    expect(view(rig)).toMatchObject({ name: 'Final', daysLeft: 4 });
  });
});
