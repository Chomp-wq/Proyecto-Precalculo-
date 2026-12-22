/** Plan de lección personalizado según perfil e historial del tema. */
import type { Modality } from '@/core/types';
import { exploreCandidate, rankModalities } from './profile';
import type { ProfileState, TopicRecord } from './state';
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

export function buildPlan(topicId: string, profile: ProfileState, rec: TopicRecord): LessonPlan {
  const rank = rankModalities(profile.effective);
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
  const explore = hashString(topicId) % 6 === profile.observedTopics % 6 ? exploreCandidate(profile, alternatives) : null;
  if (explore) {
    const i = stages.findIndex((s) => s.kind === 'practice');
    stages.splice(i, 0, { kind: 'block', modality: explore, open: false, explore: true });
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
    area: 'algebra',
    areaBased: false,
    refresh: [],
    watchFor: null,
  };
}
