/** Construcción de la instantánea observable (`getSnapshot`). */
import { COURSES, UNITS } from '@/curriculum/curriculum';
import { explanations, rankModalities } from './profile';
import type { EngineCore } from './core';
import { DAY_MS } from './srs';
import { checkThresholds } from './integrity';
import { activeMistakes, FIX_MAX } from './mistakes';
import { computeStreak, dailyProgress, DAILY_GOAL_KEY, paceOf, readDailyGoal, unitStrengths, weeklyStats } from './plan';
import { questionBudget } from './placement';
import type {
  CourseSummary,
  DayStat,
  EngineSnapshot,
  PlanItem,
  ProfileView,
  StatsView,
  StatusCounts,
  TopicInfo,
  TopicStatus,
} from './types';

function countsOf(statuses: TopicStatus[], idxs: Iterable<number>, avail: boolean[]): StatusCounts {
  const c: StatusCounts = { locked: 0, ready: 0, learning: 0, learned: 0, mastered: 0, review: 0, unavailable: 0, total: 0, pct: 0 };
  for (const i of idxs) {
    if (!avail[i]) {
      c.unavailable += 1;
      continue;
    }
    c[statuses[i]] += 1;
    c.total += 1;
  }
  c.pct = c.total ? Math.round(((c.learned + c.mastered) / c.total) * 1000) / 10 : 0;
  return c;
}

export function topicInfo(core: EngineCore, id: string): TopicInfo {
  const i = core.graph.idx(id);
  const r = core.rec(id);
  const learned = r.s === 'learned' || r.s === 'mastered';
  return {
    id,
    status: core.statusOfIdx(i),
    p: r.p,
    streak: r.streak,
    attempts: r.attempts,
    correct: r.correct,
    learnedAt: r.learnedAt,
    lastPracticed: r.lastPracticed,
    due: learned ? r.due : null,
    stability: r.stability,
    reviews: r.reviews,
    lapses: r.lapses,
    suspect: r.suspect,
    inGoal: core.scope().scope.has(i),
    available: core.avail[i],
  };
}

/** Tope de repasos por día: con cientos de temas dominados el repaso no puede crecer sin límite. */
export const REVIEW_DAILY_CAP = 20;

/** Prioridad de un repaso vencido: riesgo de olvido (atraso respecto a su intervalo) y cuántos temas dependen de él. */
function reviewPriority(core: EngineCore, id: string, t: number): number {
  const r = core.state.topics[id];
  const overdue = Math.max(0, t - (r.due ?? t)) / DAY_MS;
  const ratio = Math.min(3, overdue / Math.max(1, r.stability));
  const dependents = Math.min(1, core.graph.descendants(core.graph.idx(id)).idx.length / 20);
  return (1 + ratio) * (1 + 0.5 * dependents) + (r.suspect ? 0.5 : 0);
}

/** Todos los temas vencidos, los más urgentes primero (sin tope diario). */
export function dueReviewsAll(core: EngineCore): string[] {
  if (core.clockAnomaly) return [];
  const t = core.time();
  const out: { id: string; score: number; due: number }[] = [];
  for (const [id, r] of Object.entries(core.state.topics)) {
    if ((r.s === 'learned' || r.s === 'mastered') && r.due !== null && r.due <= t && core.isAvailable(id)) {
      out.push({ id, score: reviewPriority(core, id, t), due: r.due });
    }
  }
  return out.sort((a, b) => b.score - a.score || a.due - b.due || (a.id < b.id ? -1 : 1)).map((x) => x.id);
}

/** Repasos que tocan hoy: los más urgentes, hasta completar el tope diario. */
export function dueReviews(core: EngineCore): string[] {
  const left = Math.max(0, REVIEW_DAILY_CAP - core.reviewedToday());
  return left === 0 ? [] : dueReviewsAll(core).slice(0, left);
}

function profileView(core: EngineCore): ProfileView {
  const p = core.state.profile;
  const rank = rankModalities(p.effective);
  return {
    hasStyle: p.hasStyle,
    declared: { ...p.declared },
    effective: { ...p.effective },
    approach: p.approach,
    pacing: p.pacing,
    primary: rank[0],
    secondary: rank[1],
    locked: { ...p.locks },
    explanations: explanations(p),
  };
}

function statsView(core: EngineCore): StatsView {
  const today = core.dayKey(core.time());
  const days = core.state.stats.days;
  const mk = (day: number): DayStat => {
    const d = days[String(day)];
    const dt = new Date(day * DAY_MS);
    return {
      day,
      date: dt.toISOString().slice(0, 10),
      minutes: Math.round((d?.minutes ?? 0) * 10) / 10,
      exercises: d?.exercises ?? 0,
      correct: d?.correct ?? 0,
    };
  };
  const list: DayStat[] = [];
  for (let k = 13; k >= 0; k--) list.push(mk(today - k));
  const { streak, graceDay } = computeStreak(days, today);
  const { strong, weak } = unitStrengths(core.state.stats.units);
  const s = core.state.stats;
  return {
    streakDays: streak,
    graceDay,
    weeks: weeklyStats(days, today),
    strongUnits: strong,
    weakUnits: weak,
    today: list[list.length - 1],
    days: list,
    totalExercises: s.totalExercises,
    totalCorrect: s.totalCorrect,
    accuracy: s.totalExercises ? s.totalCorrect / s.totalExercises : 0,
    totalMinutes: Math.round((s.totalMs / 60_000) * 10) / 10,
  };
}

/** Temas recomendados dentro del alcance de la meta, mejor primero. */
function recommend(core: EngineCore, statuses: TopicStatus[]): string[] {
  const g = core.graph;
  const { scope, dist } = core.scope();
  const learning: number[] = [];
  const review: number[] = [];
  const ready: { i: number; score: number }[] = [];
  const last = core.state.lastTopic;
  const curUnit = last && g.has(last) ? g.unitOf[g.idx(last)] : null;
  const rec = (i: number) => core.state.topics[g.ids[i]];
  for (const i of scope) {
    const st = statuses[i];
    if (st === 'learning') learning.push(i);
    else if (st === 'review') review.push(i);
    else if (st === 'ready') {
      // Cuántos temas directos quedarían listos al aprender este.
      let unlocks = 0;
      for (const d of core.effDependents[i]) {
        if (!scope.has(d)) continue;
        if (core.effPrereqs[d].every((p) => p === i || statuses[p] === 'learned' || statuses[p] === 'mastered')) unlocks++;
      }
      const downstream = Math.min(1, g.descendants(i).idx.length / 30);
      const closeness = 1 / (1 + (dist.get(i) ?? 5));
      const score =
        (curUnit && g.unitOf[i] === curUnit ? 2 : 0) +
        1.5 * Math.min(1, unlocks / 3) +
        0.5 * downstream +
        1.5 * closeness -
        0.01 * g.depth[i];
      ready.push({ i, score });
    }
  }
  const byRecent = (a: number, b: number) => (rec(b)?.lastPracticed ?? 0) - (rec(a)?.lastPracticed ?? 0) || a - b;
  learning.sort(byRecent);
  review.sort(byRecent);
  ready.sort((a, b) => b.score - a.score || a.i - b.i);
  return [...learning, ...review, ...ready.map((r) => r.i)].map((i) => g.ids[i]);
}

function continueList(core: EngineCore): { id: string; lastActivity: number }[] {
  const out: { id: string; lastActivity: number }[] = [];
  for (const [id, r] of Object.entries(core.state.topics)) {
    if (r.s === 'learning' && core.avail[core.graph.idx(id)] && core.statusOf(id) === 'learning') out.push({ id, lastActivity: r.lastPracticed ?? 0 });
  }
  return out.sort((a, b) => b.lastActivity - a.lastActivity || (a.id < b.id ? -1 : 1)).slice(0, 5);
}

/** Lista «Hoy toca»: lo obligatorio primero; luego repasos, errores y el tema siguiente (máximo 4). */
export function buildTodayPlan(i: {
  needsPlacement: boolean;
  placementStarted: boolean;
  kc: { mandatory: boolean; due: boolean };
  due: number;
  dueTotal: number;
  mistakes: number;
  cont: string | null;
  next: string | null;
}): PlanItem[] {
  if (i.needsPlacement) return [{ kind: 'placement', started: i.placementStarted }];
  if (i.kc.mandatory) return [{ kind: 'check', mandatory: true }];
  const items: PlanItem[] = [];
  if (i.due > 0) items.push({ kind: 'review', count: i.due, total: i.dueTotal, minutes: Math.max(1, i.due) });
  if (i.mistakes > 0) items.push({ kind: 'fix', count: Math.min(FIX_MAX, i.mistakes), minutes: Math.min(FIX_MAX, i.mistakes) });
  if (i.cont) items.push({ kind: 'topic', topicId: i.cont, resume: true, minutes: 8 });
  else if (i.next) items.push({ kind: 'topic', topicId: i.next, resume: false, minutes: 12 });
  if (i.kc.due) items.push({ kind: 'check', mandatory: false });
  return items.slice(0, 4);
}

export function buildSnapshot(core: EngineCore): EngineSnapshot {
  const g = core.graph;
  const st = core.state;
  const statuses = g.ids.map((_, i) => core.statusOfIdx(i));
  const status: Record<string, TopicStatus> = {};
  g.ids.forEach((id, i) => (status[id] = statuses[i]));
  const idxOf = (id: string) => g.index.get(id)!;

  const courses: CourseSummary[] = COURSES.map((c) => {
    const units = UNITS.filter((u) => u.course === c.id);
    return {
      course: c.id,
      counts: countsOf(statuses, units.flatMap((u) => u.topics.map((t) => idxOf(t.id))), core.avail),
      units: units.map((u) => ({ unit: u.id, counts: countsOf(statuses, u.topics.map((t) => idxOf(t.id)), core.avail) })),
    };
  });
  const { scope } = core.scope();
  const recommended = recommend(core, statuses);
  const pl = st.placement;
  const kc = core.knowledgeCheckStatus();
  const t = core.time();

  // La instantánea queda vigente hasta el próximo vencimiento de repaso.
  let nextDue = Infinity;
  for (const r of Object.values(st.topics)) if ((r.s === 'learned' || r.s === 'mastered') && r.due !== null && r.due > t && r.due < nextDue) nextDue = r.due;
  const consider = (x: number | null | undefined) => {
    if (typeof x === 'number' && x > t && x < nextDue) nextDue = x;
  };
  if (st.check.sinceAt !== null) consider(st.check.sinceAt + checkThresholds(core.level()).days * DAY_MS);
  // Cambio de día local: renueva rachas y estadísticas del día.
  consider((core.dayKey(t) + 1) * DAY_MS + new Date(t).getTimezoneOffset() * 60_000);
  consider(st.placement.suspendedUntil);
  consider(st.check.active?.suspendedUntil);
  consider(st.review.active?.suspendedUntil);

  const due = dueReviews(core);
  const dueTotal = dueReviewsAll(core).length;
  const mistakes = activeMistakes(core);
  const dayNow = core.dayKey(t);
  const goalProgress = countsOf(statuses, scope, core.avail);
  const dayKeys = Object.keys(st.stats.days).map(Number);
  const firstDay = dayKeys.length ? Math.min(...dayKeys) : dayNow;
  const plan = buildTodayPlan({
    needsPlacement: !!st.goal && pl.status !== 'done' && pl.status !== 'skipped',
    placementStarted: pl.status === 'active' || pl.status === 'suspended',
    kc,
    due: due.length,
    dueTotal,
    mistakes: mistakes.length,
    cont: continueList(core)[0]?.id ?? null,
    next: recommended[0] ?? null,
  });
  const snap: EngineSnapshot = {
    version: core.version,
    reviewInProgress: !!st.review.active,
    needsPledge: st.pledgeAt === null,
    needsStyleTest: !st.profile.hasStyle,
    needsGoal: st.goal === null,
    needsPlacement: st.goal !== null && pl.status !== 'done' && pl.status !== 'skipped',
    goal: st.goal ? [...st.goal] : [],
    placement: { state: pl.status, asked: pl.asked.length, max: questionBudget(scope.size) },
    courses,
    goalProgress,
    status,
    available: Object.fromEntries(g.ids.map((id, i) => [id, core.avail[i]])),
    continueLearning: continueList(core),
    recommended,
    next: recommended[0] ?? null,
    nextReason: null,
    adapt: { pace: null, memory: null, areas: [], habits: [], notices: [], unseen: null },
    goalHint: null,
    dueReviews: due,
    dueTotal,
    mistakes: { count: mistakes.length, items: mistakes.slice(0, FIX_MAX).map((m) => ({ topic: m.topic, variant: m.variant, fails: m.fails })) },
    daily: dailyProgress(readDailyGoal(st.settings[DAILY_GOAL_KEY]), st.stats.days[String(dayNow)]),
    plan,
    pace: paceOf(st.stats.days, dayNow, firstDay, Math.max(0, goalProgress.total - goalProgress.learned - goalProgress.mastered)),
    knowledgeCheck: kc,
    profile: profileView(core),
    stats: statsView(core),
    integrity: { trust: st.integrity.trust, level: core.level(), clockAnomaly: core.clockAnomaly },
    formulary: st.learnedOrder.filter((id) => st.topics[id] && (st.topics[id].s === 'learned' || st.topics[id].s === 'mastered')),
    pledgeAccepted: st.pledgeAt !== null,
  };
  core.snapCache = { snap, validUntil: nextDue };
  return snap;
}

export function getSnapshot(core: EngineCore): EngineSnapshot {
  const c = core.snapCache;
  if (c && core.time() < c.validUntil) return c.snap;
  if (c) core.version++; // venció un repaso: nueva identidad
  return buildSnapshot(core);
}
