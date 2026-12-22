/** Frases de «Cómo me adapto a ti» (funciones puras). Nunca juzgan a la persona. */
import type { AdaptView, Approach, HabitView, Pacing } from '@/core/engine';

export const UNDONE_TEXT = 'Listo, volví a como estaba.';

export const APPROACH_TEXT: Record<Approach, string> = {
  'theory-first': 'Primero la teoría y después la práctica.',
  balanced: 'Un poco de teoría y práctica, combinadas.',
  'practice-first': 'Primero la práctica; la teoría queda a un toque.',
};

export const PACING_TEXT: Record<Pacing, string> = {
  sequential: 'Las explicaciones avanzan paso a paso.',
  global: 'Las explicaciones muestran primero el panorama.',
};

export const TREND_TEXT: Record<HabitView['trend'], string> = {
  improving: 'Cada vez aparece menos',
  steady: 'Se mantiene igual',
  worse: 'Ha aparecido más últimamente',
};

export function paceText(pace: NonNullable<AdaptView['pace']>): string {
  const diff = Math.round((pace.factor - 1) * 100);
  if (diff <= -5) return `Sueles tardar un ${-diff} % menos de lo previsto; con eso calculo los minutos.`;
  if (diff >= 5) return 'Te tomas tu tiempo, y está bien: tus repasos no se castigan por eso.';
  return 'Sueles tardar más o menos lo previsto; con eso calculo los minutos.';
}

export function memoryText(memory: NonNullable<AdaptView['memory']>): string {
  const k = memory.factor.toFixed(1);
  if (k === '1.0') return 'Tus repasos van con el espacio normal.';
  return memory.factor > 1 ? `Tus repasos se espacian ${k} veces lo normal.` : `Tus repasos se espacian ${k} veces lo normal: vuelven antes para que no se te escapen.`;
}

/** «hoy», «ayer», «hace 3 días»… según días de calendario locales. */
export function relativeDate(at: number, now: number): string {
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 14) return `hace ${days} días`;
  if (days < 60) return `hace ${Math.floor(days / 7)} semanas`;
  return `hace ${Math.floor(days / 30)} meses`;
}
