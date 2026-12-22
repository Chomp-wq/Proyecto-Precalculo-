/**
 * Selección de cursos de una compilación (lógica pura, sin dependencias de Vite).
 * La comparten `src/config/release.ts` (interfaz) y `build/contentPlugin.ts` (empaquetado).
 */
import type { CourseId } from '@/core/types';

export const ALL_COURSE_IDS: readonly CourseId[] = ['precalculo', 'diferencial', 'integral', 'multivariable'];

/** Cursos que incluye la versión publicada: todos desde la 2.0 (la 1.0 solo traía `precalculo`). */
export const RELEASE_COURSES: readonly CourseId[] = ALL_COURSE_IDS;

/**
 * Interpreta `VITE_DOMINIO_COURSES`: `all` o una lista separada por comas.
 * Sin valor (o sin ningún id válido) devuelve `fallback`. El resultado va en el orden del currículo.
 */
export function parseCourseSelection(raw: string | undefined | null, fallback: readonly CourseId[] = RELEASE_COURSES): CourseId[] {
  const text = (raw ?? '').trim().toLowerCase();
  if (!text) return [...fallback];
  if (text === 'all') return [...ALL_COURSE_IDS];
  const wanted = new Set(text.split(',').map((x) => x.trim()));
  const picked = ALL_COURSE_IDS.filter((id) => wanted.has(id));
  return picked.length > 0 ? picked : [...fallback];
}
