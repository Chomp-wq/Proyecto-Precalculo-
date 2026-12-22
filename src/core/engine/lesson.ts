/** Plan de lección personalizado según perfil e historial del tema. */
import type { Modality } from '@/core/types';
import { areaOfTopic } from './areas';
import type { EngineCore } from './core';
import { habitViews } from './habits';
import { activeMistakes } from './mistakes';
import { recallOf } from './predict';
import { areaPrimaryOf, exploreCandidate, rankModalities } from './profile';
import type { TopicRecord } from './state';
import type { LessonPlan, Stage } from './types';

export function exampleModeFor(m: Modality): 'read' | 'guided' | 'narrated' {
  return m === 'kinesthetic' ? 'guided' : m === 'auditory' ? 'narrated' : 'read';
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** El estudiante viene fallando en este tema. */
export function isStruggling(rec: TopicRecord): boolean {
  return rec.recentFails >= 2 || rec.failRounds >= 1 || rec.s === 'review';
}

/** Prerrequisitos directos que conviene recordar antes de empezar (máx. 2). */
function refreshList(core: EngineCore, topicId: string): LessonPlan['refresh'] {
  const now = core.time();
  const failed = new Set(activeMistakes(core).map((m) => m.topic));
  return core.effPrereqs[core.graph.idx(topicId)]
    .map((i) => core.graph.ids[i])
    .flatMap((id) => {
      const r = core.state.topics[id];
      if (!r || r.s === 'none') return [];
      const recall = recallOf(r, now);
      const reason = failed.has(id) ? ('mistakes' as const) : r.p < 0.6 ? ('weak' as const) : recall < 0.85 ? ('forgotten' as const) : null;
      return reason ? [{ topicId: id, reason, recall }] : [];
    })
    .sort((a, b) => a.recall - b.recall)
    .slice(0, 2)
    .map(({ topicId, reason }) => ({ topicId, reason }));
}

/** Cada cuántos temas se propone un formato distinto: más al principio y cuando anda flojo. */
function explorePeriod(observed: number, recent: number): number {
  return observed < 12 ? 3 : recent < 0.65 ? 4 : 8;
}

export function buildPlan(core: EngineCore, topicId: string): LessonPlan {
  const profile = core.state.profile;
  const rec = core.rec(topicId);
  const area = areaOfTopic(topicId);
  const first = areaPrimaryOf(profile, area);
  const rank = [first, ...rankModalities(profile.effective).filter((m) => m !== first)];
  const primary = rank[0];
  const secondary = rank[1];
  const others = rank.slice(2);
  const { approach, pacing } = profile;
  const shortPath = rec.s === 'review';

  const mode = exampleModeFor(primary);
  const examples: Stage[] = [{ kind: 'example', mode, index: 0 }];
  if (isStruggling(rec)) examples.push({ kind: 'example', mode, index: 1 });

  const head: Stage[] = [{ kind: 'intro' }];
  if (pacing === 'global') {
    if (!shortPath) head.push({ kind: 'why' });
    head.push({ kind: 'formulas' });
  }
  const block = (m: Modality, open: boolean): Stage => ({ kind: 'block', modality: m, open });

  let stages: Stage[];
  let after: Stage[] = [];
  let theoryOnTap: Modality[] = [];
  if (shortPath) {
    stages = [...head, { kind: 'example', mode, index: 0 }, { kind: 'practice' }];
    theoryOnTap = [primary, secondary, ...others];
  } else if (approach === 'theory-first') {
    stages = [...head, block(primary, true), block(secondary, false), ...examples, { kind: 'mistakes' }, { kind: 'practice' }];
  } else if (approach === 'practice-first') {
    stages = [...head, { kind: 'example', mode: 'guided', index: 0 }, { kind: 'practice' }];
    if (isStruggling(rec)) stages.splice(stages.length - 1, 0, { kind: 'example', mode: 'guided', index: 1 });
    theoryOnTap = [primary, secondary, ...others];
  } else {
    stages = [...head, block(primary, true), ...examples, { kind: 'practice' }];
    after = [block(secondary, true)];
  }
  const alternatives = approach === 'theory-first' && !shortPath ? others : [secondary, ...others];
  const period = explorePeriod(profile.observedTopics, core.state.adapt.recent);
  const explore = hashString(topicId) % period === profile.observedTopics % period ? exploreCandidate(profile, alternatives) : null;
  if (explore) {
    const i = stages.findIndex((s) => s.kind === 'practice');
    // Abierto, salvo que la persona haya fijado su formato.
    stages.splice(i, 0, { kind: 'block', modality: explore, open: !profile.locks.modality, explore: true });
  }
  return {
    topicId,
    approach,
    pacing,
    reveal: pacing === 'sequential' ? 'steps' : 'overview',
    primary,
    secondary,
    stages,
    afterFirstFailure: after,
    alternatives,
    explore,
    theoryOnTap,
    shortPath,
    area,
    areaBased: first !== rankModalities(profile.effective)[0],
    refresh: refreshList(core, topicId),
    watchFor: habitViews(core.state, area)[0] ?? null,
  };
}
