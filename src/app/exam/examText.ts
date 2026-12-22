/** Fechas y textos compartidos por las pantallas de examen. */
import type { ExamView } from '@/core/engine';

const DAY_MS = 86_400_000;

/** Día local (entero desde 1970), como `ExamConfig.day`. */
export function localDay(now: number): number {
  const d = new Date(now);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
}

/** 'AAAA-MM-DD' de un día. */
export const dayToIso = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** Día de un 'AAAA-MM-DD', o null si no es una fecha. */
export function isoToDay(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const day = Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS;
  return dayToIso(day) === iso ? day : null;
}

export const shortDate = (ms: number): string => new Date(ms).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

export const examDate = (day: number): string =>
  new Date(day * DAY_MS).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export const minutesText = (m: number): string => (m < 1 ? 'menos de 1 min' : `${Math.round(m)} min`);

export function daysLeftText(daysLeft: number): string {
  if (daysLeft < 0) return 'Ya pasó';
  if (daysLeft === 0) return 'Es hoy';
  if (daysLeft === 1) return 'Es mañana';
  return `Faltan ${daysLeft} días`;
}

export const STATUS_LABEL: Record<ExamView['status'], string> = {
  ready: 'Ya aprendiste todo',
  'on-track': 'Vas a buen ritmo',
  tight: 'Vas justo',
  late: 'No alcanza así',
  past: '¿Cómo te fue?',
};

export const STATUS_TONE: Record<ExamView['status'], 'success' | 'warning' | 'primary'> = {
  ready: 'success',
  'on-track': 'success',
  tight: 'warning',
  late: 'warning',
  past: 'primary',
};

/** Qué significa el ritmo y qué se puede hacer. */
export function paceText(e: ExamView): string {
  const perDay = plural(e.perDay, 'tema nuevo al día', 'temas nuevos al día');
  if (e.status === 'ready') return 'Ya aprendiste todo lo que entra. Ahora repasa y haz simulacros para llegar con la memoria fresca.';
  if (e.status === 'late')
    return `Con estas unidades harían falta ${perDay}, y eso no es realista. Quita alguna unidad o empieza por lo que más va a venir: cada tema que aprendas cuenta.`;
  if (e.status === 'tight')
    return `Necesitas ${perDay}, más de lo que has avanzado últimamente. Dedica un rato extra o quita la unidad que menos pese.`;
  const review = e.reviewDays > 0 ? ` y te quedan ${plural(e.reviewDays, 'día', 'días')} para repasar` : '';
  return `Con ${perDay} llegas a tiempo${review}.`;
}
