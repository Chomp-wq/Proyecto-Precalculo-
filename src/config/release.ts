/**
 * CONFIGURACIÓN DE LA VERSIÓN
 * ---------------------------------------------------------------------------
 * Única fuente de verdad de qué versión es esta compilación y qué cursos incluye.
 * La versión sale de `package.json` (de ahí la lee también Android).
 *
 * Para compilar solo algunos cursos: `VITE_DOMINIO_COURSES=precalculo,diferencial npx vite`.
 */
import { version as packageVersion } from '../../package.json';
import type { CourseId } from '@/core/types';
import { ALL_COURSE_IDS, parseCourseSelection } from './courses';

export { parseCourseSelection } from './courses';

export const APP_VERSION: string = packageVersion;
export const RELEASE_NAME = 'Precálculo y cálculo';

/** Cursos habilitados en esta compilación. */
export const ENABLED_COURSES: readonly CourseId[] = parseCourseSelection(import.meta.env?.VITE_DOMINIO_COURSES as string | undefined);

/** Etiqueta de los cursos que una compilación parcial no incluye. */
export const COMING_SOON_LABEL = 'Próximamente';

export function isCourseEnabled(id: CourseId): boolean {
  return ENABLED_COURSES.includes(id);
}

/** Cursos del currículo que esta compilación aún no incluye. */
export const DISABLED_COURSES: readonly CourseId[] = ALL_COURSE_IDS.filter((id) => !ENABLED_COURSES.includes(id));

/** Deja solo los cursos habilitados; si no queda ninguno, el primero habilitado. */
export function enabledGoal(goal: readonly CourseId[] | null | undefined): CourseId[] {
  const kept = (goal ?? []).filter(isCourseEnabled);
  return kept.length > 0 ? kept : [ENABLED_COURSES[0] ?? 'precalculo'];
}
