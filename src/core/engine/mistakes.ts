/**
 * Errores por corregir: variantes de un tema donde se falló. Se guardan con tope y caducidad,
 * y salen de la lista al acertar 2 veces seguidas esa variante.
 */
import type { ErrorKind } from '@/core/types';
import type { EngineCore } from './core';
import { DAY_MS } from './srs';
import type { MistakeRec } from './state';

export const MISTAKES_MAX = 30;
/** Ejercicios de una sesión «Corrige tus errores». */
export const FIX_MAX = 6;
export const MISTAKE_TTL_DAYS = 30;
/** Aciertos limpios seguidos para dar por corregido un error. */
export const MISTAKE_FIX_STREAK = 2;

/** Quita los caducados y recorta al tope (se conservan los más recientes). */
export function pruneMistakes(list: MistakeRec[], now: number): MistakeRec[] {
  const fresh = list.filter((m) => now - m.at <= MISTAKE_TTL_DAYS * DAY_MS);
  if (fresh.length <= MISTAKES_MAX) return fresh;
  return fresh.sort((a, b) => b.at - a.at).slice(0, MISTAKES_MAX);
}

export function addMistake(core: EngineCore, topic: string, variant: string, kind?: ErrorKind): void {
  const t = core.time();
  const list = core.state.mistakes;
  const found = list.find((m) => m.topic === topic && m.variant === variant);
  if (found) {
    found.at = t;
    found.fails += 1;
    found.streak = 0;
    if (kind) found.kind = kind;
  } else list.push({ topic, variant, at: t, fails: 1, streak: 0, ...(kind ? { kind } : {}) });
  core.state.mistakes = pruneMistakes(list, t);
}

/** Un acierto limpio de esa variante; devuelve true si el error quedó corregido. */
export function noteCleanCorrect(core: EngineCore, topic: string, variant: string): boolean {
  const list = core.state.mistakes;
  const k = list.findIndex((m) => m.topic === topic && m.variant === variant);
  if (k < 0) return false;
  list[k].streak += 1;
  if (list[k].streak >= MISTAKE_FIX_STREAK) {
    list.splice(k, 1);
    core.log('mistake-fixed', topic, { variant });
    return true;
  }
  return false;
}

/** Errores vigentes, el más reciente primero, solo de temas disponibles. */
export function activeMistakes(core: EngineCore): MistakeRec[] {
  const t = core.time();
  return core.state.mistakes
    .filter((m) => t - m.at <= MISTAKE_TTL_DAYS * DAY_MS && core.graph.has(m.topic) && core.isAvailable(m.topic))
    .sort((a, b) => b.at - a.at || (a.topic < b.topic ? -1 : 1));
}
