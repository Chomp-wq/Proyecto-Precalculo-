/** Búsqueda y filtros del mapa (funciones puras). */
import { COURSE_BY_ID, TOPICS, UNIT_BY_ID } from '@/curriculum/curriculum';
import { isCourseEnabled } from '@/config/release';
import type { TopicMeta } from '@/core/types';
import { norm, type UiState } from '../home/topicState';

export type StateFilter = 'all' | 'ready' | 'learning' | 'review' | 'learned' | 'mastered';

export const FILTERS: { id: StateFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'ready', label: 'Listos' },
  { id: 'learning', label: 'En curso' },
  { id: 'review', label: 'Por repasar' },
  { id: 'learned', label: 'Aprendidos' },
  { id: 'mastered', label: 'Dominados' },
];

/** ¿Un tema en este estado entra en el filtro? `due` = tiene un repaso vencido. */
export function matchesFilter(state: UiState, f: StateFilter, due = false): boolean {
  switch (f) {
    case 'all': return true;
    case 'ready': return state === 'ready';
    case 'learning': return state === 'learning';
    case 'review': return state === 'review' || due;
    case 'learned': return state === 'learned';
    case 'mastered': return state === 'mastered';
  }
}

interface Entry {
  topic: TopicMeta;
  title: string;
  titleWords: string[];
  unit: string;
  course: string;
  goal: string;
}

let index: Entry[] | null = null;

function entries(): Entry[] {
  if (!index) {
    index = TOPICS.map((t) => {
      const u = UNIT_BY_ID.get(t.unit)!;
      const title = norm(t.title);
      return {
        topic: t,
        title,
        titleWords: title.split(/[^a-z0-9]+/).filter(Boolean),
        unit: norm(u.title),
        course: norm(COURSE_BY_ID.get(u.course)?.title ?? ''),
        goal: norm(t.goal),
      };
    });
  }
  return index;
}

/**
 * Temas que coinciden con TODAS las palabras de la búsqueda, en el título, la unidad, el curso o la meta.
 * Primero los que coinciden por título, luego por unidad y al final por meta. Solo cursos habilitados.
 */
export function searchTopics(query: string): TopicMeta[] {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  const out: { t: TopicMeta; score: number; i: number }[] = [];
  entries().forEach((e, i) => {
    if (!isCourseEnabled(UNIT_BY_ID.get(e.topic.unit)!.course)) return;
    let score = 0;
    for (const tok of tokens) {
      let s = 0;
      if (e.title.includes(tok)) s = e.titleWords.some((w) => w.startsWith(tok)) ? 6 : 4;
      else if (e.unit.includes(tok)) s = 2.5;
      else if (e.course.includes(tok)) s = 1.5;
      else if (e.goal.includes(tok)) s = 1;
      if (s === 0) return;
      score += s;
    }
    out.push({ t: e.topic, score, i });
  });
  out.sort((a, b) => b.score - a.score || a.i - b.i);
  return out.map((o) => o.t);
}

/** Todos los temas de cursos habilitados, en el orden del currículo. */
export function enabledTopics(): TopicMeta[] {
  return TOPICS.filter((t) => isCourseEnabled(UNIT_BY_ID.get(t.unit)!.course));
}
