/** Sesión de repaso espaciado: un ejercicio de nivel 2 por tema vencido (máx. 10). */
import type { Problem, SolutionStep, StudentAnswer, TopicContent } from '@/core/types';
import type { EngineCore } from './core';
import { expectedMs, isSuspiciouslyFast, TRUST_DELTA } from './integrity';
import { dueReviews } from './snapshot';
import { reviewLapse, reviewSuccess, speedFactor } from './srs';
import type { QuizState } from './state';
import type { AnswerOpts, ReviewSession, ReviewSummary, ReviewView, SubmitResult } from './types';

export const REVIEW_MAX = 10;
const MAX_VOIDS = 3;
const SUSPEND_MS = 10 * 60_000;

export class ReviewSessionImpl implements ReviewSession {
  private contents = new Map<string, TopicContent>();
  private problem: Problem | null = null;
  private phase: ReviewView['phase'] = 'answering';
  private attempt: 1 | 2 = 1;
  private startedAt = 0;
  private lastResult: SubmitResult | null = null;
  private summary: ReviewSummary | null = null;
  private tally = { correct: 0, lapsed: 0, toReview: [] as string[], promoted: [] as string[] };

  private constructor(private core: EngineCore) {}

  static async open(core: EngineCore): Promise<ReviewSession> {
    const s = new ReviewSessionImpl(core);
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
    for (let round = 0; round < 4; round++) {
      const q = rv.active;
      const ok = await Promise.all(
        q.items.map(async (it) => {
          if (!core.isAvailable(it.topic)) return false;
          try {
            s.contents.set(it.topic, await core.content(it.topic));
            return true;
          } catch {
            core.markUnavailable(it.topic);
            return false;
          }
        }),
      );
      if (ok.every(Boolean)) break;
      // Se sustituyen por otros temas vencidos.
      const kept = q.items.filter((_, k) => ok[k]);
      const have = new Set(kept.map((it) => it.topic));
      const more = dueReviews(core)
        .filter((id) => !have.has(id))
        .slice(0, REVIEW_MAX - kept.length)
        .map((topic) => ({ topic, seed: core.seed(), src: 'due' as const, result: 'pending' as const }));
      q.items = [...kept, ...more];
    }
    rv.active.items = rv.active.items.filter((it) => s.contents.has(it.topic));
    if (rv.active.cur >= rv.active.items.length) s.finish();
    else s.prepare();
    core.commit();
    return s;
  }

  private get q(): QuizState | null {
    return this.core.state.review.active;
  }

  private prepare(): void {
    const q = this.q!;
    if (q.suspendedUntil !== null) {
      this.problem = null;
      this.phase = 'suspended';
      return;
    }
    const it = q.items[q.cur];
    this.problem = this.core.generate(this.contents.get(it.topic)!, it.seed, 2);
    this.phase = 'answering';
    this.attempt = 1;
    this.startedAt = this.core.deps.uptime();
  }

  getView(): ReviewView {
    const q = this.q;
    return {
      answered: q ? q.cur : 0,
      total: q ? q.items.length : (this.summary?.correct ?? 0) + (this.summary?.lapsed ?? 0),
      topicId: q && this.phase !== 'done' ? (q.items[q.cur]?.topic ?? null) : null,
      problem: this.phase === 'done' ? null : this.problem,
      phase: this.phase,
      attempt: this.attempt,
      lastResult: this.lastResult,
      voided: q?.voids ?? 0,
      summary: this.summary,
    };
  }

  private elapsed(opts?: AnswerOpts): number {
    const e = opts?.elapsedMs;
    return typeof e === 'number' && Number.isFinite(e) && e >= 0 ? e : this.core.deps.uptime() - this.startedAt;
  }

  submit(answer: StudentAnswer, opts?: AnswerOpts): SubmitResult {
    const base: SubmitResult = { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false };
    const q = this.q;
    if (!q || this.phase !== 'answering' || !this.problem) return base;
    const core = this.core;
    if (core.multiWindow) {
      this.voidCurrent('multiwindow');
      return { ...base, outcome: 'voided' };
    }
    const check = core.deps.check(this.problem.answer, answer);
    if (check.verdict === 'invalid') return { ...base, outcome: 'invalid', check, message: check.message };
    if (check.verdict === 'almost' && this.attempt === 1) {
      this.attempt = 2;
      return { ...base, outcome: 'almost', check, message: check.message };
    }
    const elapsed = this.elapsed(opts);
    const it = q.items[q.cur];
    const id = it.topic;
    const r = core.recW(id);
    const t = core.time();
    let res: SubmitResult;
    if (check.verdict === 'correct') {
      core.recordExercise(true, elapsed);
      r.attempts += 1;
      r.correct += 1;
      r.lastPracticed = t;
      it.result = 'correct';
      if (isSuspiciouslyFast(this.problem, elapsed)) {
        core.state.integrity.fastFlags += 1;
        core.addTrust(TRUST_DELTA.fastCorrect, 'fast-correct', id);
        core.log('fast-correct', id, { where: 'review' });
        r.verify = true;
        res = { ...base, outcome: 'correct', check, credited: false };
      } else if (core.clockAnomaly) {
        core.log('review-no-credit-clock', id);
        res = { ...base, outcome: 'correct', check, credited: false };
      } else {
        if (r.s === 'learned') {
          r.s = 'mastered';
          this.tally.promoted.push(id);
        }
        reviewSuccess(r, t, speedFactor(elapsed, expectedMs(this.problem)));
        r.p = Math.max(r.p, 0.9);
        r.suspect = false;
        core.addTrust(TRUST_DELTA.cleanCorrect, 'clean-correct', id);
        this.tally.correct += 1;
        res = { ...base, outcome: 'correct', check, credited: true };
      }
    } else {
      core.recordExercise(false, elapsed);
      res = this.lapse(id, check.message, base);
    }
    this.phase = 'feedback';
    this.lastResult = res;
    core.commit();
    return res;
  }

  private lapse(id: string, message: string | undefined, base: SubmitResult): SubmitResult {
    const core = this.core;
    const r = core.recW(id);
    r.attempts += 1;
    r.lastPracticed = core.time();
    this.q!.items[this.q!.cur].result = 'wrong';
    this.tally.lapsed += 1;
    if (!core.clockAnomaly) {
      reviewLapse(r, core.time());
      if (r.consecLapses >= 2) {
        core.toReview(id, 'two-lapses');
        this.tally.toReview.push(id);
      }
    }
    return { ...base, outcome: 'incorrect', message, solution: this.problem!.solution };
  }

  showSolution(): SolutionStep[] {
    if (this.phase === 'answering' && this.problem && this.q) {
      const id = this.q.items[this.q.cur].topic;
      this.core.recordExercise(false, this.elapsed());
      this.lastResult = this.lapse(id, undefined, { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false });
      this.phase = 'feedback';
      this.core.commit();
    }
    return this.problem?.solution ?? [];
  }

  next(): ReviewView {
    const q = this.q;
    if (!q || this.phase === 'done') return this.getView();
    if (this.phase === 'answering') return this.getView();
    q.cur += 1;
    q.voids = 0;
    this.lastResult = null;
    if (q.cur >= q.items.length) this.finish();
    else this.prepare();
    this.core.commit();
    return this.getView();
  }

  reportFocusLost(): void {
    if (this.phase === 'answering') this.voidCurrent('focus-lost');
  }

  private voidCurrent(why: string): void {
    const core = this.core;
    const q = this.q!;
    q.voids += 1;
    core.state.integrity.voids += 1;
    core.addTrust(TRUST_DELTA.focusLost, why);
    core.log('voided', q.items[q.cur].topic, { why, where: 'review' });
    if (q.voids >= MAX_VOIDS) {
      q.suspendedUntil = core.time() + SUSPEND_MS;
      this.problem = null;
      this.phase = 'suspended';
    } else {
      q.items[q.cur].seed = core.seed();
      this.prepare();
    }
    core.commit();
  }

  private finish(): void {
    const core = this.core;
    this.summary = { ...this.tally };
    this.phase = 'done';
    this.problem = null;
    core.state.review.active = null;
    if (core.active === this) core.active = null;
    core.log('review-done', undefined, { correct: this.tally.correct, lapsed: this.tally.lapsed });
  }
}
