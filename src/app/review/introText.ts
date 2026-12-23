import { REVIEW_MAX } from '@/core/engine/review';

/**
 * Cuántos se harán ahora, cuántos quedan hoy y cuántos otro día. `today`: los que caben hoy; `total`: todos los vencidos.
 */
export function reviewIntroText(today: number, total: number): string {
  const now = Math.min(today, REVIEW_MAX);
  const later = today - now;
  const other = Math.max(0, total - today);
  const first = `Ahora haremos ${now === 1 ? 'un ejercicio' : `${now} ejercicios`}, uno por tema, para afianzar lo que ya aprendiste.`;
  const rest = [
    later > 0 ? `hoy ${later === 1 ? 'queda 1 más' : `quedan ${later} más`}` : '',
    other > 0 ? `${other === 1 ? '1 espera' : `${other} esperan`} para otro día` : '',
  ].filter(Boolean);
  if (!rest.length) return first;
  const tail = rest.join(' y ');
  return `${first} Después, ${tail}.`;
}
