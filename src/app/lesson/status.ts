import type { TopicStatus } from '@/core/engine';
import type { ChipTone } from '@/ui';

export const STATUS_LABEL: Record<TopicStatus, string> = {
  locked: 'Bloqueado',
  ready: 'Listo para empezar',
  learning: 'En curso',
  learned: 'Aprendido',
  mastered: 'Dominado',
  review: 'Por repasar',
};

export const STATUS_TONE: Record<TopicStatus, ChipTone> = {
  locked: 'neutral',
  ready: 'primary',
  learning: 'primary',
  learned: 'success',
  mastered: 'success',
  review: 'warning',
};

/** Ruta de la lección de un tema (`unidad/tema`). */
export const lessonPath = (id: string): string => `/tema/${id}`;
export const practicePath = (id: string): string => `/practica/${id}`;
