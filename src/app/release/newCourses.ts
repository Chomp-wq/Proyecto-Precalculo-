import type { Engine } from '@/core/engine';
import { ENABLED_COURSES } from '@/config/release';
import type { CourseId } from '@/core/types';

/** Ajuste del motor: cursos que ya se le ofrecieron a esta persona (lista de ids). */
const SEEN_KEY = 'coursesSeen';

/** Lo único que ofrecía la 1.0, que aún no guardaba este ajuste. */
const SEEN_IN_V1: readonly CourseId[] = ['precalculo'];

/** Cursos que llegaron con una actualización: nunca se le han ofrecido y no están en su meta. */
export function newCourses(engine: Engine): CourseId[] {
  const snap = engine.getSnapshot();
  if (snap.needsGoal) return [];
  const raw = engine.getSetting(SEEN_KEY);
  const seen: readonly unknown[] = Array.isArray(raw) ? raw : SEEN_IN_V1;
  return ENABLED_COURSES.filter((id) => !seen.includes(id) && !snap.goal.includes(id));
}

/** Ya vio la lista completa de cursos (eligió su meta o descartó el aviso). */
export function markCoursesSeen(engine: Engine): void {
  engine.setSetting(SEEN_KEY, [...ENABLED_COURSES]);
}
