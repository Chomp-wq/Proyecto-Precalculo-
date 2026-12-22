/** Elemento «simulacro» del plan de hoy. */
import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/curriculum/curriculum';
import { learnTopo, onboarded, passCheckIfDue, topoOrder, type Rig } from './helpers';

const unitOf = (id: string) => TOPICS.find((t) => t.id === id)!.unit;
const item = (rig: Rig) => rig.engine.getSnapshot().plan.find((p) => p.kind === 'mock');

async function withExam(learned: number, inDays: number) {
  const rig = await onboarded();
  const list = await learnTopo(rig, learned);
  await passCheckIfDue(rig);
  const units = [...new Set(topoOrder().slice(0, 8).map(unitOf))];
  const day = Math.floor((rig.clock.wall - new Date(rig.clock.wall).getTimezoneOffset() * 60_000) / 86_400_000) + inDays;
  rig.engine.setExam({ name: 'Parcial', day, units });
  return { rig, units, list };
}

describe('plan de hoy: simulacro', () => {
  it('aparece en la última semana con 5 temas del examen aprendidos', async () => {
    const { rig } = await withExam(8, 7);
    expect(item(rig)).toMatchObject({ kind: 'mock', name: 'Parcial', daysLeft: 7 });
    expect((item(rig) as { minutes: number }).minutes).toBeGreaterThan(0);
  });

  it('no aparece antes, ni con pocos temas, ni sin examen', async () => {
    expect(item((await withExam(8, 8)).rig)).toBeUndefined();
    expect(item((await withExam(4, 3)).rig)).toBeUndefined();
    const { rig } = await withExam(8, 3);
    rig.engine.setExam(null);
    expect(item(rig)).toBeUndefined();
  });

  it('tras un simulacro descansa dos días (hoy y mañana)', async () => {
    const { rig, units } = await withExam(8, 6);
    (await rig.engine.startMock({ units, count: 5, minutes: null })).finish();
    expect(item(rig)).toBeUndefined();
    rig.clock.days(1);
    expect(item(rig)).toBeUndefined();
    rig.clock.days(1);
    expect(item(rig)).toBeDefined();
  });
});
