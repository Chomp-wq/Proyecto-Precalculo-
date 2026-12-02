import type { Engine, EngineSnapshot } from '@/core/engine';

/** Fecha (ms) del próximo repaso programado entre los temas aprendidos, o null si no hay ninguno. */
export function nextDueAt(engine: Engine, snap: EngineSnapshot, now: number): number | null {
  let min: number | null = null;
  for (const id of snap.formulary) {
    const d = engine.getTopic(id).due;
    if (d !== null && d > now && (min === null || d < min)) min = d;
  }
  return min;
}

const DAY = 86_400_000;
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** «en menos de una hora», «hoy más tarde», «mañana», «en 3 días». */
export function describeWhen(at: number, now: number): string {
  const diff = at - now;
  if (diff < 3_600_000) return 'en menos de una hora';
  const days = Math.round((startOfDay(at) - startOfDay(now)) / DAY);
  if (days <= 0) return 'hoy más tarde';
  if (days === 1) return 'mañana';
  return `en ${days} días`;
}
