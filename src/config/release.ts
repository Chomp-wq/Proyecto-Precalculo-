/**
 * CONFIGURACIÓN DE LA VERSIÓN
 * ---------------------------------------------------------------------------
 * Única fuente de verdad de qué versión es esta compilación y qué cursos incluye.
 * La versión sale de `package.json` (de ahí la lee también Android).
 *
 * Para desarrollar la 2.0: `VITE_DOMINIO_COURSES=all npx vite` (o una lista, p. ej. `precalculo,diferencial`).
 */
import { version as packageVersion } from '../../package.json';
import type { CourseId } from '@/core/types';
import { ALL_COURSE_IDS, parseCourseSelection } from './courses';

export { parseCourseSelection } from './courses';

export const APP_VERSION: string = packageVersion;
export const RELEASE_NAME = 'Precálculo';

/** Cursos habilitados en esta compilación. */
export const ENABLED_COURSES: readonly CourseId[] = parseCourseSelection(import.meta.env?.VITE_DOMINIO_COURSES as string | undefined);

/** Siguiente versión anunciada (para los textos de «Próximamente»). */
export const NEXT_RELEASE = {
  version: '2.0.0',
  name: 'Cálculo',
  courses: ['diferencial', 'integral', 'multivariable'] as readonly CourseId[],
} as const;

/** «2.0» a partir de «2.0.0». */
export const NEXT_RELEASE_SHORT = NEXT_RELEASE.version.split('.').slice(0, 2).join('.');
export const COMING_SOON_LABEL = `Llega en la versión ${NEXT_RELEASE_SHORT}`;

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
