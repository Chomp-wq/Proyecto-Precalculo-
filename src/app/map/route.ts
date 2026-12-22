/** Ruta de prerrequisitos de un tema: qué falta para llegar y qué desbloquea (funciones puras). */
import { isCourseEnabled } from '@/config/release';
import type { EngineSnapshot } from '@/core/engine';
import { TOPICS, TOPIC_BY_ID, UNIT_BY_ID } from '@/curriculum/curriculum';
import { isDone, uiState } from '../home/topicState';

export interface RouteInfo {
  /** Prerrequisitos (transitivos) que aún no están aprendidos, en el orden en que conviene estudiarlos. */
  missing: string[];
  /** Prerrequisitos transitivos ya aprendidos o dominados. */
  have: string[];
  /** Temas que dependen directamente de este. */
  unlocks: string[];
  /** Cuántos temas más se alcanzan más adelante (dependientes indirectos). */
  ahead: number;
}

const enabled = (id: string): boolean => {
  const t = TOPIC_BY_ID.get(id);
  return !!t && isCourseEnabled(UNIT_BY_ID.get(t.unit)!.course);
};

let dependents: Map<string, string[]> | null = null;
function dependentsOf(id: string): string[] {
  if (!dependents) {
    dependents = new Map();
    for (const t of TOPICS) {
      for (const p of t.prereqs) {
        const list = dependents.get(p) ?? [];
        list.push(t.id);
        dependents.set(p, list);
      }
    }
  }
  return dependents.get(id) ?? [];
}

export function routeInfo(snap: Pick<EngineSnapshot, 'status' | 'available'>, id: string): RouteInfo {
  // Orden topológico: los prerrequisitos de cada tema van antes que él.
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (tid: string) => {
    if (seen.has(tid)) return;
    seen.add(tid);
    for (const p of TOPIC_BY_ID.get(tid)?.prereqs ?? []) visit(p);
    order.push(tid);
  };
  visit(id);
  order.pop(); // el propio tema
  const chain = order.filter(enabled);
  const missing = chain.filter((p) => !isDone(uiState(snap, p)));
  const have = chain.filter((p) => isDone(uiState(snap, p)));

  const unlocks = dependentsOf(id).filter(enabled);
  const reach = new Set<string>();
  const stack = [...unlocks];
  while (stack.length) {
    const d = stack.pop()!;
    if (reach.has(d)) continue;
    reach.add(d);
    for (const n of dependentsOf(d)) if (enabled(n)) stack.push(n);
  }
  return { missing, have, unlocks, ahead: Math.max(0, reach.size - unlocks.length) };
}
