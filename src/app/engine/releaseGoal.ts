import type { Engine } from '@/core/engine';
import { enabledGoal } from '@/config/release';

/**
 * Al arrancar: si la meta guardada incluye cursos que esta versión no trae (p. ej. de una compilación
 * de desarrollo), se recorta a los habilitados; si queda vacía, el primer curso habilitado.
 * Devuelve `true` si la cambió.
 */
export function restrictGoalToRelease(engine: Engine): boolean {
  const snap = engine.getSnapshot();
  if (snap.needsGoal) return false;
  const goal = enabledGoal(snap.goal);
  if (goal.join() === snap.goal.join()) return false;
  engine.setGoal(goal);
  return true;
}
