/**
 * Estado visible de un tema (derivado del snapshot) y utilidades de navegación compartidas
 * por Inicio, Mapa, Unidad, Perfil y Formulario.
 */
import { isCourseEnabled } from '@/config/release';
import type { CourseId, TopicMeta } from '@/core/types';
import type { EngineSnapshot, TopicStatus } from '@/core/engine';
import { TOPIC_BY_ID, TOPICS, UNIT_BY_ID } from '@/curriculum/curriculum';

/** Estado de un tema tal como lo ve el estudiante: los de motor + «Próximamente». */
export type UiState = TopicStatus | 'unavailable';

export const STATE_LABEL: Record<UiState, string> = {
  mastered: 'Dominado',
  learned: 'Aprendido',
  learning: 'En curso',
  ready: 'Listo para aprender',
  review: 'Por reaprender',
  locked: 'Bloqueado',
  unavailable: 'Próximamente',
};

/** Orden de la leyenda. */
export const STATE_ORDER: UiState[] = ['mastered', 'learned', 'learning', 'ready', 'review', 'locked', 'unavailable'];

export function uiState(snap: Pick<EngineSnapshot, 'status' | 'available'>, id: string): UiState {
  if (snap.available[id] === false) return 'unavailable';
  return snap.status[id] ?? 'locked';
}

/** ¿El estudiante puede abrir la lección? (todo salvo bloqueado y próximamente). */
export function isOpenable(state: UiState): boolean {
  return state !== 'locked' && state !== 'unavailable';
}

export const isDone = (state: UiState) => state === 'learned' || state === 'mastered';

export function topicHref(id: string): string {
  const t = TOPIC_BY_ID.get(id);
  return t ? `/tema/${t.unit}/${t.slug}` : '/mapa';
}

export function unitTitle(unitId: string): string {
  return UNIT_BY_ID.get(unitId)?.title ?? unitId;
}

/** Texto sin acentos y en minúsculas, para buscar. */
export function norm(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Ids de los temas de la meta: los cursos elegidos más todos sus prerrequisitos transitivos. */
export function goalScope(goal: readonly CourseId[]): Set<string> {
  const scope = new Set<string>();
  const stack: string[] = TOPICS.filter((t) => goal.includes(unitCourse(t))).map((t) => t.id);
  while (stack.length) {
    const id = stack.pop()!;
    if (scope.has(id)) continue;
    scope.add(id);
    for (const p of TOPIC_BY_ID.get(id)?.prereqs ?? []) stack.push(p);
  }
  return scope;
}

/** ¿El tema pertenece a un curso habilitado en esta versión? */
export function topicEnabled(id: string): boolean {
  const t = TOPIC_BY_ID.get(id);
  return !!t && isCourseEnabled(unitCourse(t));
}

function unitCourse(t: TopicMeta): CourseId {
  return UNIT_BY_ID.get(t.unit)!.course;
}

/**
 * Prerrequisitos que faltan para desbloquear un tema. Los temas sin contenido son transparentes
 * para el motor: se salta al siguiente prerrequisito disponible.
 */
export function missingPrereqs(snap: Pick<EngineSnapshot, 'status' | 'available'>, id: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (topicId: string) => {
    for (const p of TOPIC_BY_ID.get(topicId)?.prereqs ?? []) {
      if (seen.has(p)) continue;
      seen.add(p);
      const st = uiState(snap, p);
      if (st === 'unavailable') visit(p);
      else if (!isDone(st)) out.push(p);
    }
  };
  visit(id);
  for (let i = out.length - 1; i >= 0; i--) if (!topicEnabled(out[i])) out.splice(i, 1);
  // Primero lo que ya se puede estudiar.
  const rank = (s: UiState) => (isOpenable(s) ? 0 : 1);
  return out.sort((a, b) => rank(uiState(snap, a)) - rank(uiState(snap, b)));
}
