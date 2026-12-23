/** Construcción de la instantánea observable (`getSnapshot`). */
import { COURSES, TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';
import { explanations, rankModalities } from './profile';
import type { EngineCore } from './core';
import { DAY_MS } from './srs';
import { checkThresholds } from './integrity';
import { examView } from './exam';
import { activeMistakes, FIX_MAX } from './mistakes';
import { computeStreak, dailyProgress, DAILY_GOAL_KEY, goalSuggestion, paceOf, readDailyGoal, unitStrengths, weeklyStats } from './plan';
import { adaptView } from './notices';
import { paceFactor } from './pace';
import { predictor, recallOf } from './predict';
import { questionBudget } from './placement';
import { safetyView } from './safety';
import type {
  CourseSummary,
  DayStat,
  EngineSnapshot,
  ExamView,
  GoalHint,
  NextReason,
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

/** Tras atorarse en un tema, durante este tiempo se propone otra cosa primero. */
export const STUCK_MS = 20 * 3_600_000;

const isStuck = (core: EngineCore, id: string, t: number) => {
  const r = core.state.topics[id];
  return !!r && r.s === 'learning' && r.failRounds >= 2 && r.stuckAt !== null && t - r.stuckAt < STUCK_MS && !reinforced(core, id);
};

/** ¿Ya reforzó, después de atorarse, un prerrequisito en el que se apoya? Entonces toca volver a intentarlo. */
function reinforced(core: EngineCore, id: string): boolean {
  const at = core.state.topics[id]?.stuckAt ?? null;
  if (at === null) return false;
  return core.effPrereqs[core.graph.idx(id)].some((i) => {
    const r = core.state.topics[core.graph.ids[i]];
    return !!r && (r.s === 'learned' || r.s === 'mastered') && r.p >= 0.8 && (r.lastPracticed ?? 0) > at;
  });
}

/** Temas recomendados dentro del alcance de la meta, mejor primero, y por qué va ese primero. */
function recommend(core: EngineCore, statuses: TopicStatus[], exam: ExamView | null): { ids: string[]; reason: NextReason | null } {
  const g = core.graph;
  const { scope, dist } = core.scope();
  // Lo que falta para el examen (mientras no pase el día) va primero, aunque quede fuera de la meta.
  const forExam = new Map<number, number>();
  if (exam && exam.daysLeft >= 0) exam.pending.forEach((id, k) => forExam.set(g.idx(id), k));
  const t = core.time();
  const expected = predictor(core);
  const learning: number[] = [];
  const stuck: number[] = [];
  const review: number[] = [];
  const ready: { i: number; score: number; unlocks: number; sameUnit: boolean }[] = [];
  const last = core.state.lastTopic;
  const curUnit = last && g.has(last) ? g.unitOf[g.idx(last)] : null;
  const rec = (i: number) => core.state.topics[g.ids[i]];
  for (const i of forExam.size ? new Set([...scope, ...forExam.keys()]) : scope) {
    const st = statuses[i];
    if (st === 'learning') (isStuck(core, g.ids[i], t) ? stuck : learning).push(i);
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
      // Lo ideal es un reto alcanzable: éxito esperado cercano a 0.8.
      const fit = 1 - Math.min(1, Math.abs(expected(g.ids[i]) - 0.8) / 0.4);
      const sameUnit = !!curUnit && g.unitOf[i] === curUnit;
      const score =
        (sameUnit ? 2 : 0) + 1.5 * Math.min(1, unlocks / 3) + 0.5 * downstream + 1.5 * closeness + fit - 0.01 * g.depth[i];
      ready.push({ i, score, unlocks, sameUnit });
    }
  }
  const byRecent = (a: number, b: number) => (rec(b)?.lastPracticed ?? 0) - (rec(a)?.lastPracticed ?? 0) || a - b;
  learning.sort(byRecent);
  stuck.sort(byRecent);
  review.sort(byRecent);
  ready.sort((a, b) => b.score - a.score || a.i - b.i);
  let order = [...learning, ...review, ...ready.map((r) => r.i)];
  if (forExam.size) {
    const soon = order.filter((i) => forExam.has(i));
    // Lo ya empezado o por reaprender conserva su lugar; los temas nuevos siguen el orden de estudio del examen.
    const fresh = (i: number) => (statuses[i] === 'ready' ? forExam.get(i)! : -1);
    soon.sort((a, b) => fresh(a) - fresh(b));
    order = [...soon, ...order.filter((i) => !forExam.has(i))];
  }
  let reason: NextReason | null = null;
  if (stuck.length) {
    const title = TOPIC_BY_ID.get(g.ids[stuck[0]])!.title;
    const weak = core.effPrereqs[stuck[0]]
      .map((i) => ({ i, recall: recallOf(core.rec(g.ids[i]), t), p: core.rec(g.ids[i]).p }))
      .filter((x) => x.recall < 0.85 || x.p < 0.8)
      .sort((a, b) => a.p - b.p || a.recall - b.recall)[0];
    // Cambio de aire: lo que ya tenía empezado o un tema de otra unidad.
    const other =
      order.find((i) => forExam.has(i)) ?? learning[0] ?? review[0] ?? (ready.find((r) => g.unitOf[r.i] !== g.unitOf[stuck[0]]) ?? ready[0])?.i;
    const pick = weak?.i ?? other;
    if (pick !== undefined) {
      order = [pick, ...order.filter((i) => i !== pick)];
      reason = weak
        ? { kind: 'reinforce', why: `Antes de volver a «${title}», conviene reforzar esto en lo que se apoya.` }
        : { kind: 'change-of-air', why: `«${title}» puede esperar un rato; aquí tienes algo distinto para avanzar.` };
    }
    order = [...order, ...stuck];
  }
  const top = order[0];
  if (!reason && top !== undefined) {
    const st = statuses[top];
    const r = ready.find((x) => x.i === top);
    if (forExam.has(top)) reason = { kind: 'exam', why: examWhy(exam!, g.ids[top]) };
    else if (st === 'learning') {
      const back = (rec(top)?.failRounds ?? 0) >= 2 && reinforced(core, g.ids[top]);
      reason = { kind: 'continue', why: back ? 'Ya reforzaste en lo que se apoya: buen momento para volver a intentarlo.' : 'Sigues donde te quedaste.' };
    }
    else if (st === 'review') reason = { kind: 'relearn', why: 'Conviene volver a aprenderlo para afianzarlo.' };
    else if (!core.state.learnedOrder.length) reason = { kind: 'start', why: 'Es un buen punto de partida.' };
    else if (r?.sameUnit) reason = { kind: 'same-unit', why: 'Sigue la unidad en la que vas.' };
    else if (r && r.unlocks >= 2) reason = { kind: 'unlocks', why: 'Al aprenderlo se abren varios temas.' };
    else if ((dist.get(top) ?? 5) <= 1) reason = { kind: 'near-goal', why: 'Te acerca a tu meta.' };
    else reason = { kind: 'good-fit', why: 'Es un reto a tu medida.' };
  }
  return { ids: order.map((i) => g.ids[i]), reason };
}

/** «Entra en «Parcial 1» y faltan 6 días.» */
function examWhy(exam: ExamView, id: string): string {
  const what = exam.topics.includes(id) ? 'Entra en' : 'Lo necesitas para';
  const when = exam.daysLeft === 0 ? 'es hoy' : exam.daysLeft === 1 ? 'falta 1 día' : `faltan ${exam.daysLeft} días`;
  return `${what} «${exam.name}» y ${when}.`;
}

/** Propuesta de meta diaria (no se repite en 14 días tras responderla). */
export function goalHintOf(core: EngineCore): GoalHint | null {
  const st = core.state;
  const t = core.time();
  if (st.adapt.goalHintAt !== null && t - st.adapt.goalHintAt < 14 * DAY_MS) return null;
  return goalSuggestion(readDailyGoal(st.settings[DAILY_GOAL_KEY]), st.stats.days, core.dayKey(t));
}

/** Temas a medias dentro de la meta (o del examen): quitar un curso de la meta deja de proponer sus temas. */
function continueList(core: EngineCore, exam: ExamView | null): { id: string; lastActivity: number }[] {
  const { scope } = core.scope();
  const forExam = new Set(exam && exam.daysLeft >= 0 ? exam.pending : []);
  const out: { id: string; lastActivity: number }[] = [];
  for (const [id, r] of Object.entries(core.state.topics)) {
    if (r.s === 'learning' && (scope.has(core.graph.idx(id)) || forExam.has(id)) && core.statusOf(id) === 'learning') out.push({ id, lastActivity: r.lastPracticed ?? 0 });
  }
  // Lo del examen primero, para que «Continuar» no se vaya a otra cosa.
  const rank = (x: { id: string }) => (forExam.has(x.id) ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b) || b.lastActivity - a.lastActivity || (a.id < b.id ? -1 : 1)).slice(0, 5);
}

/** Se propone un simulacro en la última semana, con 5 temas del examen aprendidos y sin otro ayer ni hoy. */
function mockAdvice(core: EngineCore, exam: ExamView | null): { name: string; daysLeft: number; questions: number } | null {
  if (!exam || exam.daysLeft < 0 || exam.daysLeft > 7 || exam.ready < 5) return null;
  const last = core.state.mock.history[0];
  if (last && core.dayKey(core.time()) - core.dayKey(last.at) < 2) return null;
  return { name: exam.name, daysLeft: exam.daysLeft, questions: Math.min(10, exam.ready) };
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
  /** El tema que sigue ya se aprendió: solo se refuerza. */
  nextKnown?: boolean;
  /** Tiempo propio respecto al estimado. */
  pace?: number;
  /** Simulacro que conviene hacer antes del examen. */
  mock?: { name: string; daysLeft: number; questions: number } | null;
}): PlanItem[] {
  const min = (n: number) => Math.max(1, Math.round(n * (i.pace ?? 1)));
  if (i.needsPlacement) return [{ kind: 'placement', started: i.placementStarted }];
  if (i.kc.mandatory) return [{ kind: 'check', mandatory: true }];
  const items: PlanItem[] = [];
  if (i.due > 0) items.push({ kind: 'review', count: i.due, total: i.dueTotal, minutes: min(i.due) });
  if (i.mistakes > 0) items.push({ kind: 'fix', count: Math.min(FIX_MAX, i.mistakes), minutes: min(Math.min(FIX_MAX, i.mistakes)) });
  if (i.cont) items.push({ kind: 'topic', topicId: i.cont, resume: true, minutes: min(8) });
  else if (i.next) items.push({ kind: 'topic', topicId: i.next, resume: false, minutes: min(i.nextKnown ? 5 : 12) });
  if (i.mock) items.push({ kind: 'mock', name: i.mock.name, daysLeft: i.mock.daysLeft, minutes: min(2 * i.mock.questions) });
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
  const exam = examView(core);
  const { ids: recommended, reason: nextReason } = recommend(core, statuses, exam);
  const continuing = continueList(core, exam);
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
  for (const r of Object.values(st.topics)) if (r.stuckAt !== null) consider(r.stuckAt + STUCK_MS);
  consider(st.placement.suspendedUntil);
  consider(st.check.active?.suspendedUntil);
  consider(st.review.active?.suspendedUntil);
  consider(st.mock.active?.endsAt);

  const due = dueReviews(core);
  const dueTotal = dueReviewsAll(core).length;
  const mistakes = activeMistakes(core);
  const dayNow = core.dayKey(t);
  const goalProgress = countsOf(statuses, scope, core.avail);
  const dayKeys = Object.keys(st.stats.days).map(Number);
  const firstDay = dayKeys.length ? Math.min(...dayKeys) : dayNow;
  // En un rodeo (reforzar o cambiar de aire), el plan propone lo mismo que la tarjeta principal.
  const detour = nextReason?.kind === 'reinforce' || nextReason?.kind === 'change-of-air';
  const plan = buildTodayPlan({
    needsPlacement: !!st.goal && pl.status !== 'done' && pl.status !== 'skipped',
    placementStarted: pl.status === 'active' || pl.status === 'suspended',
    kc,
    due: due.length,
    dueTotal,
    mistakes: mistakes.length,
    // Con examen a la vista solo se propone retomar algo que cuente para él.
    cont: detour
      ? null
      : (continuing.find((c) => !isStuck(core, c.id, t) && (nextReason?.kind !== 'exam' || exam!.pending.includes(c.id)))?.id ?? null),
    mock: mockAdvice(core, exam),
    next: recommended[0] ?? null,
    nextKnown: nextReason?.kind === 'reinforce',
    pace: paceFactor(st),
  });
  const snap: EngineSnapshot = {
    version: core.version,
    reviewInProgress: !!st.review.active,
    reviewQueue: st.review.active ? st.review.active.items.slice(st.review.active.cur).map((it) => it.topic) : null,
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
    continueLearning: continuing,
    recommended,
    next: recommended[0] ?? null,
    nextReason,
    adapt: adaptView(st),
    goalHint: goalHintOf(core),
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
    exam,
    mockInProgress: !!st.mock.active,
    mockTimeUp: !!st.mock.active && st.mock.active.endsAt !== null && t >= st.mock.active.endsAt,
    mocks: [...st.mock.history],
    safety: safetyView(core),
    catchUpDays: Math.max(0, Math.ceil(dueTotal / REVIEW_DAILY_CAP) - 1),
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
