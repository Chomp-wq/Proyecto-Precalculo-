/** Búsqueda y filtros del mapa (funciones puras). */
import { COURSE_BY_ID, TOPICS, UNIT_BY_ID } from '@/curriculum/curriculum';
import { isCourseEnabled } from '@/config/release';
import type { TopicMeta } from '@/core/types';
import { type UiState } from '../home/topicState';
import { makeDoc, searchDocs, type SearchDoc } from './textSearch';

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

const docs = new Map<string, SearchDoc>();

/** Texto buscable de un tema: título, unidad, curso y meta. */
function topicDoc(t: TopicMeta): SearchDoc {
  let d = docs.get(t.id);
  if (!d) {
    const u = UNIT_BY_ID.get(t.unit)!;
    d = makeDoc([[t.title, 1], [u.title, 0.45], [COURSE_BY_ID.get(u.course)?.title ?? '', 0.3], [t.goal, 0.2]]);
    docs.set(t.id, d);
  }
  return d;
}

/** Temas que coinciden con la búsqueda, los más relevantes primero (ver `textSearch.ts`). Solo cursos habilitados. */
export function searchTopics(query: string): TopicMeta[] {
  return searchDocs(enabledTopics(), topicDoc, query);
}

/** Todos los temas de cursos habilitados, en el orden del currículo. */
export function enabledTopics(): TopicMeta[] {
  return TOPICS.filter((t) => isCourseEnabled(UNIT_BY_ID.get(t.unit)!.course));
}
