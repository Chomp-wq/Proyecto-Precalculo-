import { describe, expect, it } from 'vitest';
import { COURSES, TOPICS, TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';

describe('mapa curricular', () => {
  it('no tiene ids duplicados', () => {
    const ids = TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const unitIds = UNITS.map((u) => u.id);
    expect(new Set(unitIds).size).toBe(unitIds.length);
  });

  it('todos los prerrequisitos existen y no hay autorreferencias', () => {
    const missing: string[] = [];
    for (const t of TOPICS) {
      for (const p of t.prereqs) {
        if (!TOPIC_BY_ID.has(p)) missing.push(`${t.id} -> ${p}`);
        if (p === t.id) missing.push(`${t.id} se requiere a sí mismo`);
      }
      expect(new Set(t.prereqs).size, `prerrequisitos repetidos en ${t.id}`).toBe(t.prereqs.length);
    }
    expect(missing).toEqual([]);
  });

  it('el grafo de prerrequisitos es acíclico', () => {
    const state = new Map<string, 0 | 1 | 2>();
    const cycles: string[] = [];
    const visit = (id: string, path: string[]) => {
      const s = state.get(id) ?? 0;
      if (s === 2) return;
      if (s === 1) {
        cycles.push([...path, id].join(' -> '));
        return;
      }
      state.set(id, 1);
      for (const p of TOPIC_BY_ID.get(id)!.prereqs) visit(p, [...path, id]);
      state.set(id, 2);
    };
    for (const t of TOPICS) visit(t.id, []);
    expect(cycles).toEqual([]);
  });

  it('cada unidad pertenece a un curso válido y tiene temas con metas claras', () => {
    const courses = new Set(COURSES.map((c) => c.id));
    for (const u of UNITS) {
      expect(courses.has(u.course)).toBe(true);
      expect(u.topics.length).toBeGreaterThan(0);
      for (const t of u.topics) {
        expect(t.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(t.title.length).toBeGreaterThan(3);
        expect(t.goal.length).toBeGreaterThan(20);
      }
    }
  });

  it('un tema solo depende de temas de su curso o de cursos anteriores', () => {
    const order = COURSES.map((c) => c.id);
    const courseOf = new Map(UNITS.flatMap((u) => u.topics.map((t) => [t.id, u.course] as const)));
    const bad: string[] = [];
    for (const t of TOPICS) {
      for (const p of t.prereqs) {
        if (order.indexOf(courseOf.get(p)!) > order.indexOf(courseOf.get(t.id)!)) bad.push(`${t.id} -> ${p}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
