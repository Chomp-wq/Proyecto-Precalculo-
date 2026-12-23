/**
 * Evaluaciones sin retroalimentación por pregunta: colocación inicial adaptativa y
 * comprobación de conocimiento. Ambas son reanudables: se persisten con la semilla de la
 * pregunta actual, así que al volver se regenera el mismo ejercicio, salvo que la app se haya
 * ocultado con él pendiente (entonces sale con otros números).
 */
import type { Problem, StudentAnswer, TopicContent } from '@/core/types';
import type { EngineCore } from './core';
import { EngineError } from './engine';
import { expectedMs, gradeSilently, isSuspiciouslyFast, TRUST_DELTA, UNFINISHED_MESSAGE } from './integrity';
import {
  applyResult,
  finalizePlacement,
  initPlacement,
  nextQuestion,
  type PlacementResult,
  type PlacementState,
} from './placement';
import { DAY_MS, reviewSuccess, scheduleFirst } from './srs';
import { memoryFactor } from './memory';
import { paceFactor } from './pace';
import type { QuizItem, QuizState } from './state';
import type { AnswerOpts, CheckSummary, PlacementSummary, QuizSession, QuizView, ReviewedQuestion } from './types';

const SUSPEND_MS = 10 * 60_000;
const MAX_VOIDS = 3;

abstract class BaseQuiz implements QuizSession {
  protected problem: Problem | null = null;
  protected startedAt = 0;
  protected summary: PlacementSummary | CheckSummary | null = null;
  protected done = false;
  private readonly epoch: number;

  constructor(
    protected core: EngineCore,
    protected kind: 'placement' | 'check',
  ) {
    this.epoch = core.epoch;
  }

  /** Se restauró o reinició el avance: esta sesión ya no escribe nada. */
  protected get stale(): boolean {
    return this.epoch !== this.core.epoch;
  }

  abstract getView(): QuizView;
  abstract answer(answer: StudentAnswer, opts?: AnswerOpts): Promise<{ invalid: boolean; message?: string; view: QuizView }>;
  abstract skip(): Promise<QuizView>;
  abstract resume(): Promise<QuizView>;
  protected abstract voidCurrent(why: string): void;

  reportFocusLost(): void {
    if (this.stale || this.done || !this.problem) return;
    this.voidCurrent('focus-lost');
  }

  /**
   * Compara con la respuesta correcta. `message`: hay que corregir la entrada (no se pudo leer o, una sola vez por
   * pregunta, está sin terminar).
   */
  protected grade(answer: StudentAnswer, slot: { retried?: boolean }): { result: 'correct' | 'wrong' } | { message: string } {
    const g = gradeSilently(this.core.checkProblem(this.problem!, answer));
    if (g === 'invalid') return { message: 'No pudimos leer tu respuesta; revísala.' };
    if (g !== 'unfinished') return { result: g };
    if (slot.retried) return { result: 'wrong' };
    slot.retried = true;
    this.core.commit();
    return { message: UNFINISHED_MESSAGE };
  }

  protected elapsed(opts?: AnswerOpts): number {
    const e = opts?.elapsedMs;
    return typeof e === 'number' && Number.isFinite(e) && e >= 0 ? e : this.core.deps.uptime() - this.startedAt;
  }
}

/* -------------------------------------------------------------------------- */
/*  Colocación                                                                 */
/* -------------------------------------------------------------------------- */

export class PlacementSession extends BaseQuiz {
  private st!: PlacementState;
  private content: TopicContent | null = null;
  private blocked = new Set<number>();

  private constructor(core: EngineCore) {
    super(core, 'placement');
  }

  static async open(core: EngineCore): Promise<PlacementSession> {
    const state = core.state;
    if (!state.goal) throw new Error('Elige primero una meta (setGoal).');
    const pl = state.placement;
    if (pl.status === 'done' || pl.status === 'skipped') throw new Error('La evaluación inicial ya terminó.');
    const s = new PlacementSession(core);
    const g = core.graph;
    s.st = initPlacement(g, core.scope().scope);
    // Reproduce las respuestas guardadas (la sesión es reanudable).
    pl.asked.forEach((t, k) => applyResult(g, s.st, t, pl.results[k]));
    if (pl.status === 'none') {
      pl.status = 'active';
      core.log('placement-start');
      core.commit();
    }
    core.active = s;
    s.applyReseed();
    await s.loadCurrent();
    return s;
  }

  private applyReseed(): void {
    const pl = this.pl;
    if (!pl.reseed) return;
    pl.reseed = false;
    if (pl.cur) pl.cur = { topic: pl.cur.topic, seed: this.core.seed() };
    this.core.commit();
  }

  private get pl() {
    return this.core.state.placement;
  }

  /** Prepara la pregunta actual (o termina si ya no hay incertidumbre útil). */
  private async loadCurrent(): Promise<void> {
    const pl = this.pl;
    if (pl.suspendedUntil !== null) {
      this.problem = null;
      return;
    }
    // Si el tema no carga (o dejó de estar disponible) se sustituye por otro.
    for (;;) {
      if (pl.cur && !this.core.avail[pl.cur.topic]) pl.cur = null;
      if (!pl.cur) {
        const q = nextQuestion(this.core.graph, this.st, undefined, this.blocked);
        if (q === null) {
          await this.finish();
          return;
        }
        pl.cur = { topic: q, seed: this.core.seed() };
        this.core.commit();
      }
      const id = this.core.graph.ids[pl.cur.topic];
      try {
        this.content = await this.core.content(id);
        if (this.stale) return;
        break;
      } catch {
        if (this.stale) return;
        this.blocked.add(pl.cur.topic);
        this.core.markUnavailable(id);
        pl.cur = null;
      }
    }
    this.problem = this.core.generate(this.content!, pl.cur!.seed, 2);
    this.startedAt = this.core.deps.uptime();
  }

  getView(): QuizView {
    const pl = this.pl;
    const g = this.core.graph;
    if (this.stale) {
      return { kind: 'placement', answered: 0, total: this.st.max, topicId: null, problem: null, done: true, suspended: false, resumeAfter: null, voided: 0, summary: this.summary };
    }
    return {
      kind: 'placement',
      answered: pl.asked.length,
      total: this.st.max,
      topicId: this.done || pl.suspendedUntil !== null || !pl.cur ? null : g.ids[pl.cur.topic],
      problem: this.done ? null : this.problem,
      done: this.done,
      suspended: pl.suspendedUntil !== null,
      resumeAfter: pl.suspendedUntil,
      voided: pl.voids,
      summary: this.summary,
    };
  }

  async answer(answer: StudentAnswer, opts?: AnswerOpts) {
    const noop = (invalid = false, message?: string) => ({ invalid, message, view: this.getView() });
    if (this.stale || this.done || !this.problem || !this.pl.cur) return noop();
    if (this.core.multiWindow) {
      this.voidCurrent('multiwindow');
      await this.loadCurrent();
      return noop();
    }
    const g = this.grade(answer, this.pl);
    if ('message' in g) return noop(true, g.message);
    return this.record(g.result, this.elapsed(opts), noop);
  }

  async skip() {
    if (this.stale || this.done || !this.problem || !this.pl.cur) return this.getView();
    await this.record('skip', 0, () => ({}) as never);
    return this.getView();
  }

  private async record(result: PlacementResult, elapsed: number, noop: () => { invalid: boolean; message?: string; view: QuizView }) {
    const core = this.core;
    const pl = this.pl;
    const topic = pl.cur!.topic;
    const id = core.graph.ids[topic];
    if (result === 'correct' && isSuspiciouslyFast(this.problem!, elapsed, paceFactor(core.state))) {
      core.state.integrity.fastFlags += 1;
      core.addTrust(-2, 'fast-correct', id);
      core.log('fast-correct', id, { ms: Math.round(elapsed), expected: Math.round(expectedMs(this.problem!)), where: 'placement' });
    }
    if (result !== 'skip') core.recordExercise(result === 'correct', elapsed);
    applyResult(core.graph, this.st, topic, result);
    // Las evaluaciones empezadas antes de guardar semillas se rellenan con -1 (no se pueden revisar).
    const seeds = (pl.seeds ??= []);
    while (seeds.length < pl.asked.length) seeds.push(-1);
    seeds.push(pl.cur!.seed);
    core.noteResult();
    pl.retried = false;
    pl.reseed = false;
    pl.asked.push(topic);
    pl.results.push(result);
    pl.cur = null;
    core.commit();
    await this.loadCurrent();
    core.commit();
    return noop();
  }

  protected voidCurrent(why: string): void {
    const core = this.core;
    const pl = this.pl;
    if (!pl.cur) return;
    pl.voids += 1;
    core.state.integrity.voids += 1;
    core.addTrust(TRUST_DELTA.focusLost, why);
    core.log('voided', core.graph.ids[pl.cur.topic], { why, where: 'placement' });
    if (pl.voids >= MAX_VOIDS) {
      pl.suspendedUntil = core.time() + SUSPEND_MS;
      pl.status = 'suspended';
      core.addTrust(TRUST_DELTA.suspendedSession, 'suspended');
      core.log('placement-suspended');
      this.problem = null;
    }
    // Siempre otros números, también al suspender.
    pl.cur = { topic: pl.cur.topic, seed: core.seed() };
    pl.reseed = false;
    pl.retried = false;
    if (pl.voids < MAX_VOIDS) {
      this.problem = core.generate(this.content!, pl.cur.seed, 2);
      this.startedAt = core.deps.uptime();
    }
    core.commit();
  }

  async resume(): Promise<QuizView> {
    const pl = this.pl;
    if (!this.stale && pl.suspendedUntil !== null && this.core.time() >= pl.suspendedUntil) {
      pl.suspendedUntil = null;
      pl.voids = 0;
      pl.status = 'active';
      pl.cur = pl.cur ? { topic: pl.cur.topic, seed: this.core.seed() } : null;
      await this.loadCurrent();
      this.core.commit();
    }
    return this.getView();
  }

  /** Las preguntas contestadas, regeneradas con su semilla para revisarlas. */
  private async questions(): Promise<ReviewedQuestion[]> {
    const { asked, results, seeds } = this.pl;
    const out: ReviewedQuestion[] = [];
    for (let k = 0; k < asked.length; k++) {
      const seed = seeds?.[k];
      if (seed === undefined || seed < 0) continue;
      const topicId = this.core.graph.ids[asked[k]];
      try {
        const problem = this.core.generate(await this.core.content(topicId), seed, 2);
        out.push({ topicId, problem, result: results[k], answer: null });
      } catch {
        /* sin contenido: se omite */
      }
    }
    return out;
  }

  private async finish(): Promise<void> {
    const questions = await this.questions();
    if (this.stale) return;
    const core = this.core;
    const g = core.graph;
    const t = core.time();
    const mastered = finalizePlacement(g, this.st, undefined, core.effPrereqs);
    for (const i of g.topo) {
      if (!mastered.has(i) || !core.avail[i]) continue;
      const id = g.ids[i];
      const r = core.recW(id);
      if (r.s === 'learned' || r.s === 'mastered') continue;
      r.s = 'mastered';
      delete core.state.ledger.review[id];
      r.p = Math.max(0.85, this.st.p[i]);
      r.learnedAt = t;
      scheduleFirst(r, t, 3);
      // Reparte los repasos iniciales a lo largo de unas semanas.
      r.due = t + (2 + ((i * 7) % 28)) * DAY_MS;
      core.state.learnedOrder.push(id);
    }
    const scope = [...this.st.scope];
    const p: Record<string, number> = {};
    for (const i of scope) p[g.ids[i]] = Math.round(this.st.p[i] * 1000) / 1000;
    this.summary = { asked: this.st.asked.length, mastered: mastered.size, scope: scope.length, p, questions };
    this.pl.status = 'done';
    this.pl.cur = null;
    this.pl.voids = 0;
    this.done = true;
    this.problem = null;
    if (core.active === this) core.active = null;
    core.log('placement-done', undefined, { asked: this.st.asked.length, mastered: mastered.size });
    core.commit();
  }
}

/* -------------------------------------------------------------------------- */
/*  Comprobación de conocimiento                                               */
/* -------------------------------------------------------------------------- */

const CHECK_MAX = 15;
const CHECK_MIN = 12;

/** Elige las preguntas: sobre todo temas sin confirmar, algunos dominados antiguos y 2-3 listos. */
export function pickCheckItems(core: EngineCore): QuizItem[] {
  const g = core.graph;
  const topics = core.state.topics;
  const learned: string[] = [];
  const mastered: string[] = [];
  const suspect: string[] = [];
  for (const [id, r] of Object.entries(topics)) {
    if (!core.isAvailable(id)) continue;
    if (r.s === 'learned') (r.suspect ? suspect : learned).push(id);
    else if (r.s === 'mastered') (r.suspect ? suspect : mastered).push(id);
  }
  const byOld = (a: string, b: string) => (topics[a].lastReview ?? 0) - (topics[b].lastReview ?? 0) || (a < b ? -1 : 1);
  learned.sort(byOld);
  mastered.sort(byOld);
  const { scope } = core.scope();
  const ready: string[] = [];
  for (const i of scope) if (core.statusOfIdx(i) === 'ready') ready.push(g.ids[i]);
  ready.sort((a, b) => g.dependents[g.idx(b)].length - g.dependents[g.idx(a)].length || (a < b ? -1 : 1));

  const nReady = Math.min(3, ready.length);
  const nMastered = Math.min(3, mastered.length);
  const items: QuizItem[] = [];
  const add = (id: string, src: QuizItem['src']) => items.push({ topic: id, seed: core.seed(), src, result: 'pending' });
  const room = CHECK_MAX - nReady - nMastered;
  const main = [...suspect.map((id) => ['suspect', id] as const), ...learned.map((id) => ['learned', id] as const)].slice(0, room);
  main.forEach(([src, id]) => add(id, src));
  mastered.slice(0, nMastered).forEach((id) => add(id, 'mastered'));
  // Si faltan preguntas para llegar al mínimo, se completa con más dominados antiguos.
  let extra = mastered.slice(nMastered);
  while (items.length + nReady < CHECK_MIN && extra.length) {
    add(extra[0], 'mastered');
    extra = extra.slice(1);
  }
  ready.slice(0, nReady).forEach((id) => add(id, 'ready'));
  // Orden barajado de forma determinista con el RNG inyectado.
  const rng = core.deps.createRng(core.seed());
  return rng.shuffle(items);
}

const nothingToCheck = () => new EngineError('unavailable', 'Ahora no hay temas que comprobar. Sigue aprendiendo y te avisaremos.');

export class CheckSession extends BaseQuiz {
  private contents = new Map<string, TopicContent>();

  private constructor(core: EngineCore) {
    super(core, 'check');
  }

  static async open(core: EngineCore): Promise<CheckSession> {
    const s = new CheckSession(core);
    const chk = core.state.check;
    if (!chk.active) {
      const items = pickCheckItems(core);
      if (!items.length) throw nothingToCheck();
      chk.active = { items, cur: 0, voids: 0, suspendedUntil: null, startedAt: core.time(), retried: false };
      core.log('check-start', undefined, { n: items.length });
      core.commit();
    }
    core.active = s;
    const q = chk.active;
    await s.loadAll(q);
    if (s.stale) return s;
    if (!q.items.length) {
      // Se quedó sin preguntas (contenido que ya no está): se descarta sin reiniciar la cuenta de temas.
      chk.active = null;
      core.active = null;
      core.commit();
      throw nothingToCheck();
    }
    if (q.cur >= q.items.length) {
      s.finish();
      core.commit();
      return s;
    }
    if (q.reseed) {
      q.reseed = false;
      q.items[q.cur].seed = core.seed();
      core.commit();
    }
    s.prepare();
    return s;
  }

  /** Carga el contenido de todas las preguntas; las que fallen se sustituyen por otras. */
  private async loadAll(q: QuizState): Promise<void> {
    const core = this.core;
    for (let round = 0; round < 4; round++) {
      const results = await Promise.all(
        q.items.map(async (it) => {
          if (!core.isAvailable(it.topic)) return false;
          try {
            this.contents.set(it.topic, await core.content(it.topic));
            return true;
          } catch {
            core.markUnavailable(it.topic);
            return false;
          }
        }),
      );
      if (results.every(Boolean)) return;
      const kept = q.items.filter((_, k) => results[k]);
      const have = new Set(kept.map((it) => it.topic));
      const extra = pickCheckItems(core).filter((it) => !have.has(it.topic)).slice(0, q.items.length - kept.length);
      q.items = [...kept, ...extra];
      q.cur = Math.min(q.cur, q.items.length);
    }
    q.items = q.items.filter((it) => this.contents.has(it.topic));
  }

  private get q(): QuizState | null {
    return this.core.state.check.active;
  }

  private prepare(): void {
    const q = this.q;
    if (!q || q.suspendedUntil !== null) {
      this.problem = null;
      return;
    }
    const it = q.items[q.cur];
    this.problem = this.core.generate(this.contents.get(it.topic)!, it.seed, 2);
    this.startedAt = this.core.deps.uptime();
  }

  getView(): QuizView {
    const q = this.q;
    if (this.stale) {
      return { kind: 'check', answered: 0, total: 0, topicId: null, problem: null, done: true, suspended: false, resumeAfter: null, voided: 0, summary: this.summary };
    }
    return {
      kind: 'check',
      answered: q ? q.cur : this.summary ? (this.summary as CheckSummary).asked : 0,
      total: q ? q.items.length : this.summary ? (this.summary as CheckSummary).asked : 0,
      topicId: q && !this.done && q.suspendedUntil === null ? q.items[q.cur].topic : null,
      problem: this.done ? null : this.problem,
      done: this.done,
      suspended: !!q && q.suspendedUntil !== null,
      resumeAfter: q?.suspendedUntil ?? null,
      voided: q?.voids ?? 0,
      summary: this.summary,
    };
  }

  async answer(answer: StudentAnswer, opts?: AnswerOpts) {
    const noop = (invalid = false, message?: string) => ({ invalid, message, view: this.getView() });
    if (this.stale || this.done || !this.problem || !this.q) return noop();
    if (this.core.multiWindow) {
      this.voidCurrent('multiwindow');
      return noop();
    }
    const g = this.grade(answer, this.q);
    if ('message' in g) return noop(true, g.message);
    this.record(g.result, this.elapsed(opts));
    return noop();
  }

  async skip() {
    if (this.stale || this.done || !this.problem || !this.q) return this.getView();
    this.record('skip', 0);
    return this.getView();
  }

  private record(result: QuizItem['result'], elapsed: number): void {
    const core = this.core;
    const q = this.q!;
    const it = q.items[q.cur];
    it.result = result;
    if (result === 'correct' && isSuspiciouslyFast(this.problem!, elapsed, paceFactor(core.state))) {
      core.state.integrity.fastFlags += 1;
      core.addTrust(-2, 'fast-correct', it.topic);
      core.log('fast-correct', it.topic, { where: 'check' });
      it.result = 'held'; // sin verificación posible: ni confirma ni castiga
      core.recW(it.topic).verify = true;
    }
    if (result !== 'skip' && it.result !== 'held') core.recordExercise(result === 'correct', elapsed);
    q.cur += 1;
    q.retried = false;
    q.reseed = false;
    if (q.cur >= q.items.length) this.finish();
    else this.prepare();
    core.commit();
  }

  protected voidCurrent(why: string): void {
    const core = this.core;
    const q = this.q;
    if (!q) return;
    q.voids += 1;
    core.state.integrity.voids += 1;
    core.addTrust(TRUST_DELTA.focusLost, why);
    core.log('voided', q.items[q.cur].topic, { why, where: 'check' });
    if (q.voids >= MAX_VOIDS) {
      q.suspendedUntil = core.time() + SUSPEND_MS;
      core.addTrust(TRUST_DELTA.suspendedSession, 'suspended');
      core.log('check-suspended');
      this.problem = null;
    }
    q.items[q.cur].seed = core.seed();
    q.reseed = false;
    q.retried = false;
    if (q.voids < MAX_VOIDS) this.prepare();
    core.commit();
  }

  async resume(): Promise<QuizView> {
    const q = this.q;
    if (!this.stale && q && q.suspendedUntil !== null && this.core.time() >= q.suspendedUntil) {
      q.suspendedUntil = null;
      q.voids = 0;
      q.items[q.cur].seed = this.core.seed();
      this.prepare();
      this.core.commit();
    }
    return this.getView();
  }

  private finish(): void {
    const core = this.core;
    const q = this.q!;
    const t = core.time();
    const byTopic: CheckSummary['byTopic'] = {};
    let confirmed = 0;
    let toReview = 0;
    let discovered = 0;
    for (const it of q.items) {
      const r = core.recW(it.topic);
      const knownBefore = r.s === 'learned' || r.s === 'mastered';
      if (it.result === 'pending') continue;
      if (it.result === 'held') {
        byTopic[it.topic] = 'unchanged';
        continue;
      }
      if (it.result === 'correct') {
        if (knownBefore) {
          if (!core.clockAnomaly) {
            if (r.s === 'learned') r.s = 'mastered';
            reviewSuccess(r, t, 1, memoryFactor(core.state));
          } else if (r.s === 'learned') r.s = 'mastered';
          r.suspect = false;
          r.p = Math.max(r.p, 0.9);
          confirmed++;
          byTopic[it.topic] = 'confirmed';
        } else if (core.statusOf(it.topic) === 'ready') {
          core.learn(it.topic, { discovered: true });
          discovered++;
          byTopic[it.topic] = 'discovered';
        } else byTopic[it.topic] = 'unchanged';
      } else if (it.result === 'wrong' || it.result === 'skip') {
        if (knownBefore) {
          core.toReview(it.topic, 'check-failed');
          toReview++;
          byTopic[it.topic] = 'review';
          core.noteResult(it.topic);
        } else {
          r.p = Math.max(0.1, r.p - 0.1);
          byTopic[it.topic] = 'unchanged';
        }
      }
    }
    const c = core.state.check;
    c.learnedSince = 0;
    c.sinceAt = null;
    c.lastAt = t;
    c.forced = false;
    c.active = null;
    core.addTrust(TRUST_DELTA.checkClean, 'check-done');
    core.noteResult();
    const questions: ReviewedQuestion[] = [];
    for (const it of q.items) {
      const content = this.contents.get(it.topic);
      if (!content || it.result === 'pending') continue;
      // «held» fue un acierto que no se cuenta.
      const result = it.result === 'held' ? 'correct' : it.result;
      questions.push({ topicId: it.topic, problem: core.generate(content, it.seed, 2), result, answer: null });
    }
    this.summary = { asked: q.items.length, confirmed, toReview, discovered, byTopic, questions };
    this.done = true;
    this.problem = null;
    if (core.active === this) core.active = null;
    core.log('check-done', undefined, { confirmed, toReview, discovered });
  }
}
