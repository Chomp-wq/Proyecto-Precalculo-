/**
 * Redirecciones de arranque: decisiones puras a partir del estado del motor.
 * Las fases son, en orden: compromiso → cuestionario de estilo → meta → evaluación inicial.
 */
import type { EngineSnapshot } from '@/core/engine';

export type PhaseFlags = Pick<EngineSnapshot, 'needsPledge' | 'needsStyleTest' | 'needsGoal' | 'needsPlacement'> & {
  placement: Pick<EngineSnapshot['placement'], 'state'>;
};

/** Ruta con la que se abre la app (o cualquier ruta desconocida). */
export function startRoute(s: PhaseFlags): string {
  if (s.needsPledge) return '/bienvenida';
  if (s.needsStyleTest) return '/estilo';
  if (s.needsGoal) return '/meta';
  if (s.needsPlacement) return '/evaluacion';
  return '/inicio';
}

/** Pantallas generales (Inicio, Mapa, Tema, Perfil…): exigen compromiso, estilo y meta. */
export function guardGeneral(s: PhaseFlags): string | null {
  if (s.needsPledge) return '/bienvenida';
  if (s.needsStyleTest) return '/estilo';
  if (s.needsGoal) return '/meta';
  return null;
}

/** `/bienvenida`: solo mientras falte el compromiso. */
export function guardWelcome(s: PhaseFlags): string | null {
  return s.needsPledge ? null : startRoute(s);
}

/** `/estilo` y `/estilo/resultado`: exigen el compromiso (repetir el cuestionario es válido con perfil). */
export function guardStyle(s: PhaseFlags): string | null {
  return s.needsPledge ? '/bienvenida' : null;
}

/** `/estilo/resultado`: además exige que el cuestionario ya esté contestado. */
export function guardStyleResult(s: PhaseFlags): string | null {
  return guardStyle(s) ?? (s.needsStyleTest ? '/estilo' : null);
}

/** `/meta`: exige compromiso y estilo. */
export function guardGoal(s: PhaseFlags): string | null {
  return guardStyleResult(s);
}

/** `/evaluacion`: exige meta y que la evaluación no haya terminado ni se haya omitido. */
export function guardPlacement(s: PhaseFlags): string | null {
  const g = guardGeneral(s);
  if (g) return g;
  return s.placement.state === 'done' || s.placement.state === 'skipped' ? '/inicio' : null;
}
