/** Avisos de cambios hechos por la app, deshacer y la vista «Cómo me adapto a ti». */
import type { Modality } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { AREA_OF_UNIT, AREA_TITLES, AREAS, areaOfTopic } from './areas';
import { HABIT_TEXT, habitViews, noteError, wearHabits } from './habits';
import { MEMORY_MIN_SAMPLES, memoryFactor } from './memory';
import { PACE_MIN_SAMPLES, paceFactor } from './pace';
import { areaPrimaryOf, fixModality, type ProfileChange } from './profile';
import type { EngineState, NoticeRec } from './state';
import { DAY_MS } from './srs';
import type { AdaptationNotice, AdaptView, AreaView } from './types';
import type { ErrorKind } from '@/core/types';

export const NOTICES_MAX = 12;
const REPEAT_MS = 3 * DAY_MS;

/** ¿Pasó el tiempo mínimo desde el último aviso de este tipo? Si no, el cambio se pospone. */
export function canNotify(s: EngineState, kind: AdaptationNotice['kind'], now: number): boolean {
  const last = s.adapt.lastNotice[kind];
  return last === undefined || now - last >= REPEAT_MS;
}

export function pushNotice(
  s: EngineState,
  now: number,
  n: Pick<NoticeRec, 'kind' | 'text'> & Partial<Pick<NoticeRec, 'prev' | 'area'>>,
): void {
  if (!canNotify(s, n.kind, now)) return;
  const a = s.adapt;
  a.seq += 1;
  a.lastNotice[n.kind] = now;
  const undoable = n.kind === 'modality' || n.kind === 'area' || n.kind === 'approach' || n.kind === 'pacing';
  a.notices = [{ ...n, id: `a${a.seq}`, at: now, undoable, seen: false }, ...a.notices].slice(0, NOTICES_MAX);
}

const name = (m: string) => MODALITY_INFO[m as Modality].name.toLowerCase();
const APPROACH_TEXT = {
  'practice-first': 'Te ha ido bien entrando directo a practicar, así que ahora va primero la práctica y la teoría queda a un toque.',
  'theory-first': 'Ahora verás la explicación antes de practicar: sin ella los primeros ejercicios han costado más.',
  balanced: 'Ahora combino una explicación breve con la práctica, según cómo te ha ido últimamente.',
} as const;

export function noteProfileChanges(s: EngineState, now: number, changes: ProfileChange[]): void {
  for (const c of changes) {
    if (c.kind === 'modality') {
      pushNotice(s, now, { kind: 'modality', prev: c.prev, text: `El formato ${name(c.next)} es el que mejor te está funcionando, así que ahora va primero (antes: ${name(c.prev)}).` });
    } else if (c.kind === 'area') {
      const title = AREA_TITLES[c.area!];
      pushNotice(s, now, {
        kind: 'area',
        prev: c.prev,
        area: c.area,
        text: c.back
          ? `En ${title} vuelvo a empezar con el formato ${name(c.next)}, como en el resto.`
          : `En ${title} te funciona mejor el formato ${name(c.next)}: ahí irá primero.`,
      });
    } else if (c.kind === 'approach') {
      pushNotice(s, now, { kind: 'approach', prev: c.prev, text: APPROACH_TEXT[c.next as keyof typeof APPROACH_TEXT] });
    } else {
      pushNotice(s, now, {
        kind: 'pacing',
        prev: c.prev,
        text:
          c.next === 'global'
            ? 'Sueles pasar a practicar sin ver todos los pasos y te va bien: ahora te muestro primero el panorama.'
            : 'Ahora las lecciones van paso a paso, porque los primeros ejercicios han costado más con el panorama.',
      });
    }
  }
}

/** Hábitos: registra un error con diagnóstico o desgasta con un acierto limpio. */
export function noteHabit(s: EngineState, now: number, topicId: string, kind: ErrorKind | 'clean'): void {
  if (kind === 'clean') {
    for (const k of wearHabits(s, topicId)) {
      pushNotice(s, now, { kind: 'habit-solved', text: `Lo lograste: «${HABIT_TEXT[k].label.toLowerCase()}» ya casi no aparece.` });
    }
  } else if (noteError(s, kind, topicId)) {
    pushNotice(s, now, { kind: 'habit', text: `Noté un patrón en varios temas: ${HABIT_TEXT[kind].label.toLowerCase()}. ${HABIT_TEXT[kind].tip}` });
  }
}

/** Avisa la primera vez que la memoria o el ritmo cambian las cosas en más de ±20 %. */
export function noteFactors(s: EngineState, now: number): void {
  const k = memoryFactor(s);
  const m = s.adapt.memory;
  if (!m.noticed && Math.abs(k - 1) > 0.2) {
    m.noticed = true;
    pushNotice(s, now, {
      kind: 'memory',
      text: k > 1 ? 'Recuerdas bien lo que aprendes, así que espacié más tus repasos.' : 'Para que no se te olvide, tus repasos van a llegar un poco antes.',
    });
  }
  const f = paceFactor(s);
  const p = s.adapt.pace;
  if (!p.noticed && Math.abs(f - 1) > 0.2) {
    p.noticed = true;
    pushNotice(s, now, {
      kind: 'pace',
      text:
        f < 1
          ? 'Resuelves en menos tiempo del estimado: ajusté los minutos que te propongo.'
          : 'Ajusté los minutos estimados a tu ritmo; tomarte tu tiempo no acorta tus repasos.',
    });
  }
}

/** «Prefiero como antes»: restaura el valor anterior y lo fija. */
export function undoNotice(s: EngineState, id: string): void {
  const n = s.adapt.notices.find((x) => x.id === id);
  if (!n || !n.undoable) return;
  const p = s.profile;
  if (n.kind === 'modality' && n.prev) fixModality(p, n.prev as Modality);
  else if (n.kind === 'area' && n.area) {
    delete p.areaPrimary[n.area];
    p.areaLocks[n.area] = true;
  } else if (n.kind === 'approach' && n.prev) {
    p.approach = n.prev as typeof p.approach;
    p.locks.approach = true;
  } else if (n.kind === 'pacing' && n.prev) {
    p.pacing = n.prev as typeof p.pacing;
    p.locks.pacing = true;
  }
  n.undoable = false;
  n.seen = true;
}

export function adaptView(s: EngineState): AdaptView {
  const a = s.adapt;
  const byArea = new Map<string, { n: number; ok: number }>();
  for (const [unit, u] of Object.entries(s.stats.units)) {
    const area = AREA_OF_UNIT.get(unit);
    if (!area) continue;
    const x = byArea.get(area) ?? { n: 0, ok: 0 };
    byArea.set(area, { n: x.n + u.n, ok: x.ok + u.ok });
  }
  const topics = new Map<string, number>();
  for (const [id, r] of Object.entries(s.topics)) {
    if (r.attempts > 0) topics.set(areaOfTopic(id), (topics.get(areaOfTopic(id)) ?? 0) + 1);
  }
  const areas: AreaView[] = AREAS.filter((area) => topics.has(area)).map((area) => {
    const x = byArea.get(area);
    const primary = areaPrimaryOf(s.profile, area);
    return {
      area,
      title: AREA_TITLES[area],
      primary,
      differs: primary !== areaPrimaryOf(s.profile),
      topics: topics.get(area)!,
      accuracy: x && x.n >= 6 ? x.ok / x.n : null,
    };
  });
  const notices = a.notices.map(({ prev: _prev, area: _area, ...n }) => n);
  return {
    pace: a.pace.n >= PACE_MIN_SAMPLES ? { factor: paceFactor(s), samples: a.pace.n } : null,
    memory: a.memory.n >= MEMORY_MIN_SAMPLES ? { factor: memoryFactor(s), samples: a.memory.n, successRate: a.memory.ok } : null,
    areas,
    habits: habitViews(s),
    notices,
    unseen: notices.find((n) => !n.seen) ?? null,
  };
}
