/**
 * Preparación de un examen: qué falta, a qué ritmo y qué tan listo se está.
 * Contrato en `types.ts` (`ExamConfig`, `ExamView`) y reglas en docs/PLAN_2_2.md.
 */
import type { EngineCore } from './core';
import type { ExamConfig, ExamView } from './types';

export function setExam(core: EngineCore, exam: ExamConfig | null): void {
  core.mutate((s) => {
    s.exam = exam ? { ...exam, createdAt: core.time() } : null;
  });
}

export function examView(_core: EngineCore): ExamView | null {
  return null;
}
