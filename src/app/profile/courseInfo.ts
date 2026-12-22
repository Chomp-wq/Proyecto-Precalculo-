import { questionBudget } from '@/core/engine';
import { curriculumGraph } from '@/core/engine/graph';
import type { CourseId } from '@/core/types';
import { topicsOfCourse } from '@/curriculum/curriculum';

export interface GoalCounts {
  /** Temas propios de los cursos elegidos. */
  own: number;
  /** Temas de la meta en total (propios + prerrequisitos de otros cursos). */
  total: number;
  /** Temas que se agregan solos por ser prerrequisitos. */
  added: number;
  /** Preguntas como máximo en la evaluación inicial para esa meta. */
  questions: number;
}

/** Cuenta los temas de una meta: los propios y los prerrequisitos que se suman solos. */
export function goalCounts(courses: readonly CourseId[]): GoalCounts {
  if (courses.length === 0) return { own: 0, total: 0, added: 0, questions: 0 };
  const g = curriculumGraph();
  const total = g.scopeOf(courses).size;
  const own = new Set(courses.flatMap((c) => topicsOfCourse(c).map((t) => t.id))).size;
  return { own, total, added: total - own, questions: questionBudget(total) };
}

/** Qué incluye un curso: sus temas y cuántos de otros cursos se suman como prerrequisito. */
export function courseSummary(id: CourseId): string {
  const c = goalCounts([id]);
  return c.added > 0
    ? `${c.own} temas propios. Se suman solos ${c.added} temas de cursos anteriores que hacen falta como base (${c.total} en total).`
    : `${c.own} temas, desde cero.`;
}
