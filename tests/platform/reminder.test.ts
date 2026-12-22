import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { planReminders, REMINDER_IDS, type ReminderFacts, type ReminderSettings } from '@/platform/reminder';

const TZ = process.env.TZ;
// Tijuana conserva el horario de verano (cambió el 8 de marzo y el 1 de noviembre de 2026).
beforeAll(() => {
  process.env.TZ = 'America/Tijuana';
});
afterAll(() => {
  if (TZ === undefined) delete process.env.TZ;
  else process.env.TZ = TZ;
});

const on: ReminderSettings = { on: true, hour: 19, minute: 0 };
const facts = (o: Partial<ReminderFacts> = {}): ReminderFacts => ({
  doneToday: false,
  streakDays: 0,
  dueByDay: [0, 0, 0, 0, 0, 0, 0],
  exam: null,
  ...o,
});
const at = (month: number, day: number, hour = 10, minute = 0) => new Date(2026, month - 1, day, hour, minute).getTime();

describe('planReminders', () => {
  it('apagado no programa nada', () => {
    expect(planReminders({ ...on, on: false }, facts(), at(5, 4))).toEqual([]);
  });

  it('siete avisos, uno por día a la hora elegida, con ids fijos', () => {
    const list = planReminders(on, facts(), at(5, 4));
    expect(list.map((n) => n.id)).toEqual(REMINDER_IDS);
    expect(list.map((n) => [n.at.getDate(), n.at.getHours(), n.at.getMinutes()])).toEqual([4, 5, 6, 7, 8, 9, 10].map((d) => [d, 19, 0]));
  });

  it('la hora ya pasada hoy (o justo ahora) se salta', () => {
    for (const now of [at(5, 4, 19, 0), at(5, 4, 23)]) {
      const list = planReminders(on, facts(), now);
      expect(list).toHaveLength(6);
      expect(list[0]!.at.getDate()).toBe(5);
      expect(list[0]!.id).toBe(REMINDER_IDS[1]);
    }
  });

  it('con la meta cumplida hoy no se avisa', () => {
    const list = planReminders(on, facts({ doneToday: true }), at(5, 4));
    expect(list).toHaveLength(6);
    expect(list[0]!.at.getDate()).toBe(5);
  });

  it('el cambio de hora de verano no mueve la hora local', () => {
    for (const now of [at(3, 5), at(10, 29)]) {
      const list = planReminders(on, facts(), now);
      expect(list.every((n) => n.at.getHours() === 19 && n.at.getMinutes() === 0)).toBe(true);
      expect(new Set(list.map((n) => n.at.getDate())).size).toBe(7);
    }
    const spring = planReminders(on, facts(), at(3, 7));
    expect((spring[1]!.at.getTime() - spring[0]!.at.getTime()) / 3_600_000).toBe(23);
  });

  it('examen mañana, hoy y ya pasado', () => {
    const list = planReminders(on, facts({ exam: { name: 'Parcial 1', daysLeft: 1 } }), at(5, 4));
    expect(list[0]!.body).toContain('Mañana es «Parcial 1»');
    expect(list[1]!.body).toContain('Hoy es «Parcial 1»');
    expect(list[2]!.body).not.toContain('Parcial 1');
    const far = planReminders(on, facts({ exam: { name: 'Parcial 1', daysLeft: 6 } }), at(5, 4));
    expect(far[0]!.body).toContain('Faltan 6 días para «Parcial 1»');
  });

  it('repasos: dice cuántos y en singular', () => {
    const list = planReminders(on, facts({ dueByDay: [1, 3, 0, 0, 0, 0, 0] }), at(5, 4));
    expect(list[0]!.body).toContain('1 repaso ');
    expect(list[1]!.body).toContain('3 repasos');
  });

  it('sin repasos no los menciona y varía el texto', () => {
    const list = planReminders(on, facts(), at(5, 4));
    expect(list.some((n) => /repaso/i.test(n.body) && /\d/.test(n.body))).toBe(false);
    expect(new Set(list.map((n) => n.body)).size).toBe(7);
  });

  it('en dos semanas salen al menos 8 frases distintas', () => {
    const bodies = [...planReminders(on, facts(), at(5, 4)), ...planReminders(on, facts(), at(5, 11))].map((n) => n.body);
    expect(new Set(bodies).size).toBeGreaterThanOrEqual(8);
  });

  it('la racha se menciona solo el día en que sigue viva', () => {
    const list = planReminders(on, facts({ streakDays: 5 }), at(5, 4));
    expect(list[0]!.body).toContain('5 días seguidos');
    expect(list.slice(1).every((n) => !n.body.includes('seguidos'))).toBe(true);
    const done = planReminders(on, facts({ streakDays: 5, doneToday: true }), at(5, 4));
    expect(done[0]!.body).toContain('5 días seguidos');
  });
});
