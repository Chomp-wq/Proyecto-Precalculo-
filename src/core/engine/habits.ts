/** Hábitos de error: el mismo tipo de descuido en varios temas. */
import type { ErrorKind } from '@/core/types';
import { areaOfTopic } from './areas';
import type { EngineState, HabitRec } from './state';
import type { Area, HabitView } from './types';

export const HABIT_TEXT: Record<ErrorKind, { label: string; tip: string }> = {
  sign: { label: 'Se escapa el signo', tip: 'Antes de responder, revisa el signo de cada término.' },
  factor: { label: 'Sobra o falta un factor', tip: 'Revisa los coeficientes: multiplica de regreso para comprobarlo.' },
  constant: { label: 'Cambia el término independiente', tip: 'Sustituye un valor sencillo, como x = 0, y compara.' },
  reciprocal: { label: 'Se invierte la fracción', tip: 'Antes de escribir, identifica qué va arriba y qué va abajo.' },
  'angle-unit': { label: 'Grados y radianes se mezclan', tip: 'Fíjate en qué unidad te piden el ángulo.' },
  order: { label: 'Cambia el orden', tip: 'Verifica el orden de las coordenadas, componentes o filas.' },
  complement: { label: 'La condición queda al revés', tip: 'Prueba un valor de tu respuesta en el enunciado original.' },
  'missing-solutions': { label: 'Faltan soluciones', tip: 'Antes de responder, pregúntate si hay más casos o raíces.' },
  'extra-solutions': { label: 'Sobran soluciones', tip: 'Comprueba cada solución en el enunciado original.' },
  'derive-integrate': { label: 'Derivar e integrar se cruzan', tip: 'Antes de empezar, subraya si piden derivada o integral.' },
  'missing-c': { label: 'Falta la constante C', tip: 'Una antiderivada lleva + C.' },
  form: { label: 'La forma final no es la pedida', tip: 'Da un último paso: simplifica y revisa en qué forma la piden.' },
  rounding: { label: 'El redondeo se desvía', tip: 'Redondea hasta el final, con los decimales que se piden.' },
};

/** Descuidos que no indican falta de comprensión (ver `topicSession`). */
export const SLIP_KINDS: ReadonlySet<ErrorKind> = new Set(['sign', 'factor', 'constant', 'order', 'rounding', 'missing-c']);

const MAX_TOPICS = 8;
/** Lo que desgasta cada acierto limpio. */
const WEAR = 0.12;

/** Suma una aparición; devuelve true si el hábito acaba de activarse. */
export function noteError(s: EngineState, kind: ErrorKind, topicId: string): boolean {
  if (!(kind in HABIT_TEXT)) return false;
  const h = (s.adapt.habits[kind] ??= { w: 0, count: 0, topics: [], seen: [], active: false });
  h.w = Math.min(6, h.w + 1);
  h.count += 1;
  if (!h.topics.includes(topicId)) h.topics = [...h.topics, topicId].slice(-MAX_TOPICS);
  h.seen = [...h.seen, s.stats.totalExercises].slice(-3);
  if (h.active || h.count < 3 || h.topics.length < 2 || h.w < 2) return false;
  h.active = true;
  return true;
}

/** Un acierto limpio desgasta los hábitos propios de esa área; devuelve los que quedaron superados. */
export function wearHabits(s: EngineState, topicId: string): ErrorKind[] {
  const area = areaOfTopic(topicId);
  const solved: ErrorKind[] = [];
  for (const [kind, h] of Object.entries(s.adapt.habits) as [ErrorKind, HabitRec][]) {
    if (!h.topics.some((t) => areaOfTopic(t) === area)) continue;
    h.w -= WEAR;
    if (h.w > (h.active ? 1 : 0)) continue;
    if (h.active) solved.push(kind);
    delete s.adapt.habits[kind];
  }
  return solved;
}

function trendOf(h: HabitRec, total: number): HabitView['trend'] {
  const last = h.seen[h.seen.length - 1] ?? 0;
  if (total - last >= 12) return 'improving';
  return h.seen.length >= 3 && last - h.seen[0] <= 8 ? 'worse' : 'steady';
}

/** Hábitos activos, el de más peso primero. Con `area`, solo los propios de ella. */
export function habitViews(s: EngineState, area?: Area): HabitView[] {
  return (Object.entries(s.adapt.habits) as [ErrorKind, HabitRec][])
    .filter(([kind, h]) => h.active && kind in HABIT_TEXT && (!area || h.topics.some((t) => areaOfTopic(t) === area)))
    .sort(([, a], [, b]) => b.w - a.w)
    .map(([kind, h]) => ({ kind, ...HABIT_TEXT[kind], count: h.count, topics: h.topics.length, trend: trendOf(h, s.stats.totalExercises) }));
}
