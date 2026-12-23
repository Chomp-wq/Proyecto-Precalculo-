/**
 * Sesión de repaso espaciado: un ejercicio de nivel 2 por tema vencido (máx. 10).
 * Lo ya calificado no se vuelve a preguntar: al reabrir se sigue en el primer ejercicio sin resultado.
 */
import type { ErrorKind, Problem, SolutionStep, StudentAnswer, TopicContent } from '@/core/types';
import type { EngineCore } from './core';
import { habitViews } from './habits';
import { expectedMs, isSuspiciouslyFast, TRUST_DELTA } from './integrity';
import { memoryFactor, noteReview } from './memory';
import { paceFactor } from './pace';
import { activeMistakes, addMistake, FIX_MAX, noteCleanCorrect } from './mistakes';
import { dueReviews } from './snapshot';
import { implicitCredit, reviewLapse, reviewSuccess, speedFactor } from './srs';
import type { MistakeRec, QuizState, ReviewTally } from './state';
import type { AnswerOpts, ReviewSession, ReviewSummary, ReviewView, SubmitResult } from './types';

export const REVIEW_MAX = 10;
const MAX_VOIDS = 3;
const SUSPEND_MS = 10 * 60_000;

const emptyTally = (): ReviewTally => ({ correct: 0, lapsed: 0, toReview: [], promoted: [], implicit: [], fixed: [], uncredited: 0 });

export class ReviewSessionImpl implements ReviewSession {
  private contents = new Map<string, TopicContent>();
  private problem: Problem | null = null;
  private phase: ReviewView['phase'] = 'answering';
  private attempt: 1 | 2 = 1;
  private startedAt = 0;
  private lastResult: SubmitResult | null = null;
  private summary: ReviewSummary | null = null;
  private tally: ReviewTally = emptyTally();
  private readonly epoch: number;
  /** Sesión «Corrige tus errores»: no persiste, no toca el calendario de repasos. */
  private local: QuizState | null = null;

  private constructor(
    private core: EngineCore,
    private mode: 'review' | 'fix',
  ) {
    this.epoch = core.epoch;
  }

  private get stale(): boolean {
    return this.epoch !== this.core.epoch;
  }

  /** Sesión corta con ejercicios NUEVOS de las variantes falladas. Lanza si no hay errores por corregir. */
  static async openFix(core: EngineCore): Promise<ReviewSession> {
    const s = new ReviewSessionImpl(core, 'fix');
    // Un error por tema y variante; de temas distintos primero para no repetir el mismo tema seguido.
    // Primero los errores del hábito activo.
    const habits = new Set(habitViews(core.state).map((h) => h.kind));
    const first = (m: MistakeRec) => (m.kind && habits.has(m.kind) ? 0 : 1);
    const list = activeMistakes(core).sort((a, b) => first(a) - first(b)).slice(0, FIX_MAX);
    s.local = {
      items: list.map((m) => ({ topic: m.topic, seed: core.seed(), src: 'fix' as const, variant: m.variant, result: 'pending' as const })),
      cur: 0,
      voids: 0,
      suspendedUntil: null,
      startedAt: core.time(),
      retried: false,
    };
    core.log('fix-start', undefined, { n: list.length });
    core.active = s;
    await s.loadContents();
    if (s.stale) return s;
    if (s.q!.cur >= s.q!.items.length) s.finish();
    else s.prepare();
    core.commit();
    return s;
  }

  static async open(core: EngineCore): Promise<ReviewSession> {
    const s = new ReviewSessionImpl(core, 'review');
    const rv = core.state.review;
    if (!rv.active) {
      const ids = dueReviews(core).slice(0, REVIEW_MAX);
      rv.active = {
        items: ids.map((topic) => ({ topic, seed: core.seed(), src: 'due' as const, result: 'pending' as const })),
        cur: 0,
        voids: 0,
        suspendedUntil: null,
        startedAt: core.time(),
        retried: false,
      };
      core.log('review-start', undefined, { n: ids.length });
    }
    if (rv.active.suspendedUntil !== null && core.time() >= rv.active.suspendedUntil) {
      rv.active.suspendedUntil = null;
      rv.active.voids = 0;
    }
    core.active = s;
    const q = rv.active;
    await s.loadContents();
    if (s.stale) return s;
    // Las sesiones guardadas sin cuenta la reconstruyen de sus resultados.
    q.tally ??= {
      ...emptyTally(),
      correct: q.items.filter((it) => it.result === 'correct').length,
      lapsed: q.items.filter((it) => it.result === 'wrong').length,
    };
    s.tally = q.tally;
    while (q.items[q.cur] && q.items[q.cur].result !== 'pending') {
      q.cur += 1;
      q.retried = false;
    }
    if (q.reseed) {
      q.reseed = false;
      if (q.items[q.cur]) q.items[q.cur].seed = core.seed();
    }
    if (q.cur >= q.items.length) s.finish();
    else s.prepare();
    core.commit();
    return s;
  }

  /** Carga el contenido de cada ejercicio; los temas que fallen se sustituyen por otros vencidos (solo en repaso). */
  private async loadContents(): Promise<void> {
    const core = this.core;
    for (let round = 0; round < 4; round++) {
      const q = this.q!;
      const ok = await Promise.all(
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
      if (this.stale) return;
      if (ok.every(Boolean)) break;
      q.cur -= ok.slice(0, q.cur).filter((x) => !x).length;
      const kept = q.items.filter((_, k) => ok[k]);
      if (this.mode === 'fix') {
        q.items = kept;
        break;
      }
      // Se sustituyen por otros temas vencidos.
      const have = new Set(kept.map((it) => it.topic));
      const more = dueReviews(core)
        .filter((id) => !have.has(id))
        .slice(0, REVIEW_MAX - kept.length)
        .map((topic) => ({ topic, seed: core.seed(), src: 'due' as const, result: 'pending' as const }));
      q.items = [...kept, ...more];
    }
    this.q!.items = this.q!.items.filter((it) => this.contents.has(it.topic));
  }

  private get q(): QuizState | null {
    return this.mode === 'fix' ? this.local : this.core.state.review.active;
  }

  private prepare(): void {
    const q = this.q!;
    if (q.suspendedUntil !== null) {
      this.problem = null;
      this.phase = 'suspended';
      return;
    }
    const it = q.items[q.cur];
    this.problem = this.core.generate(this.contents.get(it.topic)!, it.seed, 2, it.variant);
    this.phase = 'answering';
    this.attempt = q.retried ? 2 : 1;
    this.startedAt = this.core.deps.uptime();
  }

  getView(): ReviewView {
    const q = this.stale ? null : this.q;
    const answered = this.summary ? this.summary.correct + this.summary.lapsed + this.summary.uncredited : 0;
    return {
      mode: this.mode,
      answered: q ? q.cur : answered,
      total: q ? q.items.length : answered,
      topicId: q && this.phase !== 'done' ? (q.items[q.cur]?.topic ?? null) : null,
      problem: this.phase === 'done' || this.stale ? null : this.problem,
      phase: this.stale ? 'done' : this.phase,
      attempt: this.attempt,
      lastResult: this.lastResult,
      voided: q?.voids ?? 0,
      summary: this.summary,
      ref: q && this.problem && q.items[q.cur] ? { topic: q.items[q.cur].topic, level: 2, seed: q.items[q.cur].seed, variant: q.items[q.cur].variant } : null,
    };
  }

  private elapsed(opts?: AnswerOpts): number {
    const e = opts?.elapsedMs;
    return typeof e === 'number' && Number.isFinite(e) && e >= 0 ? e : this.core.deps.uptime() - this.startedAt;
  }

  submit(answer: StudentAnswer, opts?: AnswerOpts): SubmitResult {
    const base: SubmitResult = { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false };
    const q = this.q;
    if (this.stale || !q || this.phase !== 'answering' || !this.problem || q.items[q.cur]?.result !== 'pending') return base;
    const core = this.core;
    if (core.multiWindow) {
      this.voidCurrent('multiwindow');
      return { ...base, outcome: 'voided' };
    }
    const check = core.checkProblem(this.problem, answer);
    if (check.verdict === 'invalid') return { ...base, outcome: 'invalid', check, message: check.message };
    if (check.verdict === 'almost' && this.attempt === 1) {
      this.attempt = 2;
      q.retried = true;
      if (check.kind) core.noteAnswer(q.items[q.cur].topic, { kind: check.kind });
      core.commit();
      return { ...base, outcome: 'almost', check, message: check.message };
    }
    const elapsed = this.elapsed(opts);
    const it = q.items[q.cur];
    const id = it.topic;
    const r = core.recW(id);
    const t = core.time();
    let res: SubmitResult;
    q.reseed = false;
    if (this.mode === 'fix') {
      // «Corrige tus errores»: práctica con retroalimentación; no mueve el calendario de repasos.
      const ok = check.verdict === 'correct';
      core.recordExercise(ok, elapsed, id);
      core.noteVariant(id, this.problem.variant, ok);
      r.attempts += 1;
      if (ok) r.correct += 1;
      r.lastPracticed = t;
      it.result = ok ? 'correct' : 'wrong';
      if (ok) {
        this.tally.correct += 1;
        if (noteCleanCorrect(core, id, this.problem.variant)) this.tally.fixed.push(id);
        res = { ...base, outcome: 'correct', check, credited: true };
      } else {
        this.tally.lapsed += 1;
        core.noteResult(id);
        addMistake(core, id, this.problem.variant, check.kind);
        res = { ...base, outcome: 'incorrect', check, message: check.message, solution: this.problem.solution };
      }
      core.noteAnswer(id, ok ? { clean: this.attempt === 1, elapsed, expected: expectedMs(this.problem) } : { kind: check.kind });
      this.phase = 'feedback';
      this.lastResult = res;
      core.commit();
      return res;
    }
    core.countReview();
    core.noteResult();
    if (check.verdict === 'correct') {
      core.recordExercise(true, elapsed, id);
      core.noteVariant(id, this.problem.variant, true);
      r.attempts += 1;
      r.correct += 1;
      r.lastPracticed = t;
      it.result = 'correct';
      if (isSuspiciouslyFast(this.problem, elapsed, paceFactor(core.state))) {
        core.state.integrity.fastFlags += 1;
        core.addTrust(TRUST_DELTA.fastCorrect, 'fast-correct', id);
        core.log('fast-correct', id, { where: 'review' });
        r.verify = true;
        this.tally.uncredited += 1;
        res = { ...base, outcome: 'correct', check, credited: false, message: 'Contestaste muy rápido, así que este acierto no sumó al repaso: el tema sigue pendiente.' };
      } else if (core.clockAnomaly) {
        core.log('review-no-credit-clock', id);
        this.tally.uncredited += 1;
        res = { ...base, outcome: 'correct', check, credited: false, message: 'La fecha del teléfono parece atrasada, así que este acierto no sumó al repaso: el tema sigue pendiente.' };
      } else {
        if (r.s === 'learned') {
          r.s = 'mastered';
          this.tally.promoted.push(id);
        }
        noteReview(core.state, r, true, t);
        // La rapidez se mide contra el ritmo propio: nadie pierde intervalo por tomarse su tiempo.
        reviewSuccess(r, t, speedFactor(elapsed, expectedMs(this.problem) * paceFactor(core.state)), memoryFactor(core.state));
        r.p = Math.max(r.p, 0.9);
        r.suspect = false;
        core.addTrust(TRUST_DELTA.cleanCorrect, 'clean-correct', id);
        this.tally.correct += 1;
        this.creditPrereqs(id, t);
        noteCleanCorrect(core, id, this.problem.variant);
        core.noteAnswer(id, { clean: this.attempt === 1, elapsed, expected: expectedMs(this.problem) });
        res = { ...base, outcome: 'correct', check, credited: true };
      }
    } else {
      core.recordExercise(false, elapsed, id);
      core.noteVariant(id, this.problem.variant, false);
      core.noteAnswer(id, { kind: check.kind });
      res = this.lapse(id, check.message, base, check.kind);
    }
    this.phase = 'feedback';
    this.lastResult = res;
    core.commit();
    return res;
  }

  /** Repaso implícito: un acierto en un tema avanzado da crédito parcial a sus prerrequisitos cercanos. */
  private creditPrereqs(id: string, t: number): void {
    const core = this.core;
    const g = core.graph;
    const reach = g.ancestors(g.idx(id));
    let n = 0;
    for (let k = 0; k < reach.idx.length; k++) {
      if (reach.dist[k] > 2) continue;
      const pid = g.ids[reach.idx[k]];
      const pr = core.state.topics[pid];
      if (!pr || (pr.s !== 'learned' && pr.s !== 'mastered')) continue;
      if (!implicitCredit(pr, reach.dist[k], t)) continue;
      n++;
      if (!this.tally.implicit.includes(pid)) this.tally.implicit.push(pid);
    }
    if (n > 0) core.log('implicit-review', id, { n });
  }

  private lapse(id: string, message: string | undefined, base: SubmitResult, kind?: ErrorKind): SubmitResult {
    const core = this.core;
    const r = core.recW(id);
    r.attempts += 1;
    r.lastPracticed = core.time();
    this.q!.items[this.q!.cur].result = 'wrong';
    this.tally.lapsed += 1;
    core.noteResult(id);
    addMistake(core, id, this.problem!.variant, kind);
    if (this.mode === 'review' && !core.clockAnomaly) {
      noteReview(core.state, r, false, core.time());
      reviewLapse(r, core.time(), memoryFactor(core.state));
      if (r.consecLapses >= 2) {
        core.toReview(id, 'two-lapses');
        this.tally.toReview.push(id);
      }
    }
    return { ...base, outcome: 'incorrect', message, solution: this.problem!.solution };
  }

  showSolution(): SolutionStep[] {
    if (!this.stale && this.phase === 'answering' && this.problem && this.q?.items[this.q.cur]?.result === 'pending') {
      const id = this.q.items[this.q.cur].topic;
      if (this.mode === 'review') this.core.countReview();
      this.core.recordExercise(false, this.elapsed(), id);
      this.lastResult = this.lapse(id, undefined, { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false });
      this.phase = 'feedback';
      this.core.commit();
    }
    return this.problem?.solution ?? [];
  }

  next(): ReviewView {
    const q = this.q;
    if (this.stale || !q || this.phase === 'done') return this.getView();
    if (this.phase === 'answering') return this.getView();
    q.cur += 1;
    q.retried = false;
    this.lastResult = null;
    if (q.cur >= q.items.length) this.finish();
    else this.prepare();
    this.core.commit();
    return this.getView();
  }

  reportFocusLost(): void {
    if (!this.stale && this.phase === 'answering') this.voidCurrent('focus-lost');
  }

  private voidCurrent(why: string): void {
    const core = this.core;
    const q = this.q!;
    q.voids += 1;
    core.state.integrity.voids += 1;
    core.addTrust(TRUST_DELTA.focusLost, why);
    core.log('voided', q.items[q.cur].topic, { why, where: 'review' });
    // Siempre otros números, también al suspender.
    q.items[q.cur].seed = core.seed();
    q.reseed = false;
    q.retried = false;
    if (q.voids >= MAX_VOIDS) {
      q.suspendedUntil = core.time() + SUSPEND_MS;
      this.problem = null;
      this.phase = 'suspended';
    } else this.prepare();
    core.commit();
  }

  private finish(): void {
    const core = this.core;
    this.summary = { ...this.tally, implicit: this.tally.implicit.length };
    this.phase = 'done';
    this.problem = null;
    if (this.mode === 'review') core.state.review.active = null;
    if (core.active === this) core.active = null;
    core.log(this.mode === 'fix' ? 'fix-done' : 'review-done', undefined, { correct: this.tally.correct, lapsed: this.tally.lapsed });
  }
}
