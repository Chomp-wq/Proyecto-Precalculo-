/** De un `LessonPlan` a la lista de secciones que se dibujan (y en qué orden). */
import type { Lesson, Modality } from '@/core/types';
import type { LessonPlan, Stage } from '@/core/engine';

export type LessonItem =
  | { key: string; kind: 'intro' | 'why' | 'formulas' | 'mistakes' | 'theory' }
  | { key: string; kind: 'block'; modality: Modality; open: boolean; explore: boolean }
  | { key: string; kind: 'example'; mode: 'read' | 'guided' | 'narrated'; index: number };

/**
 * Etapas del plan sin la práctica (esa es el botón fijo al pie). Se omiten las secciones que el tema no trae
 * (sin «para qué sirve», sin errores comunes…). Con teoría a un toque se agrega al final la sección «Teoría».
 */
export function buildItems(plan: LessonPlan, lesson: Lesson, stages: Stage[] = plan.stages, withTheory = true): LessonItem[] {
  const out: LessonItem[] = [];
  const seen = new Set<string>();
  const push = (it: LessonItem) => {
    if (seen.has(it.key)) return;
    seen.add(it.key);
    out.push(it);
  };
  for (const st of stages) {
    switch (st.kind) {
      case 'intro':
        push({ key: 'intro', kind: 'intro' });
        break;
      case 'why':
        if (lesson.realWorld) push({ key: 'why', kind: 'why' });
        break;
      case 'formulas':
        if (lesson.formulas.length > 0) push({ key: 'formulas', kind: 'formulas' });
        break;
      case 'mistakes':
        if (lesson.mistakes.length > 0) push({ key: 'mistakes', kind: 'mistakes' });
        break;
      case 'block':
        push({ key: `block:${st.modality}`, kind: 'block', modality: st.modality, open: st.open, explore: !!st.explore });
        break;
      case 'example':
        push({ key: `example:${st.index ?? 0}`, kind: 'example', mode: st.mode, index: st.index ?? 0 });
        break;
      case 'practice':
        break;
    }
  }
  if (withTheory && plan.theoryOnTap.length > 0) push({ key: 'theory', kind: 'theory' });
  return out;
}

export const ITEM_TITLE: Record<'intro' | 'why' | 'formulas' | 'mistakes' | 'theory' | 'example', string> = {
  intro: 'Idea clave',
  why: '¿Para qué sirve?',
  formulas: 'Fórmulas',
  mistakes: 'Errores comunes',
  theory: 'Teoría completa',
  example: 'Ejemplo resuelto',
};
