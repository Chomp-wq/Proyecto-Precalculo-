/**
 * Sesión de práctica de un tema: ejercicios nuevos con semilla fresca, niveles,
 * reintento con «casi», pistas, dominio (vía normal y rápida), verificación de proceso,
 * sugerencias tras fallos seguidos y señales de integridad.
 */
import type { ErrorKind, Level, Problem, SolutionStep, StudentAnswer, TopicContent } from '@/core/types';
import type { EngineCore } from './core';
import { SLIP_KINDS } from './habits';
import { isSuspiciouslyFast, expectedMs, TRUST_DELTA, verifyProbability } from './integrity';
import { addMistake, noteCleanCorrect } from './mistakes';
import { paceFactor } from './pace';
import { expectedSuccess } from './predict';
import type {
  SubmitResult,
  Suggestion,
  TopicSession,
  TopicSessionView,
  VerificationStep,
  VerificationView,
  VerifyStepResult,
} from './types';

const TARGET_STREAK = 3;
/** Variantes distintas que deben haberse acertado (limpio) antes de dar el tema por aprendido. */
const VARIETY_TARGET = 3;
/** Pasado este ejercicio ya no se exige variedad (por si un contenido ignora la variante pedida). */
const VARIETY_GIVE_UP = 9;
/** Tras un fallo se insiste en la misma variante hasta este número de ejercicios seguidos. */
const MAX_INSIST = 2;

interface ExerciseLog {
  clean: boolean;
  level: Level;
  credited: boolean;
}

interface Verification {
  reason: VerificationView['reason'];
  problem: Problem;
  steps: VerificationStep[];
  current: number;
  wrong: number;
  /** Nivel del ejercicio cuyo crédito está en espera (si aplica). */
  heldLevel: Level;
}

export class TopicSessionImpl implements TopicSession {
  private baseLevel: Level;
  private challenge = false;
  private exerciseNumber = 0;
  private seed = 0;
  private problem!: Problem;
  private level: Level = 1;
  private attempt: 1 | 2 = 1;
  private hintsUsed = 0;
  private solutionShown = false;
  private suspicious = false;
  private startedAt = 0;
  private phase: TopicSessionView['phase'] = 'answering';
  private streak = 0;
  private streakLevels: Level[] = [];
  private failStreak = 0;
  private consecFails = 0;
  private mastered = false;
  private fastTrack = false;
  private lastResult: SubmitResult | null = null;
  private suggestion: Suggestion | null = null;
  private voided = 0;
  private verification: Verification | null = null;
  private log: ExerciseLog[] = [];
  private finished = false;
  private exercisesToMaster = 0;
  private everFailed = false;
  /** Variante del último ejercicio fallado (para insistir) y cuántas veces seguidas se insistió. */
  private failedVariant: string | null = null;
  private insisted = 0;
  private variantsHonored = true;
  /** Éxito esperado antes de practicar: fija el arranque y es la vara del resultado. */
  private readonly expected: number;
  /** Aciertos necesarios en nivel 1 antes de subir. */
  private warmups: number;
  private easyOk = 0;
  /** Ejercicios normales resueltos y cuántos a la primera. */
  private answered = 0;
  private firstTries = 0;
  private fails = 0;
  private guidedUsed = 0;
  private guidedPending = false;
  /** Guiado ya preparado tras el último fallo: solo se ofrece si de verdad hay uno con preguntas por paso. */
  private guidedReady: { problem: Problem; seed: number; level: Level } | null = null;
  private slipUsed = false;
  /** Tipo de descuido ya anotado en el «casi» de este ejercicio, para no contarlo dos veces. */
  private notedKind: ErrorKind | undefined;

  constructor(
    private core: EngineCore,
    readonly topicId: string,
    private content: TopicContent,
    opts: { challenge?: boolean } = {},
  ) {
    const rec = core.rec(topicId);
    this.expected = expectedSuccess(core, topicId);
    this.warmups = this.expected < 0.5 ? 2 : 1;
    this.baseLevel = rec.s === 'review' || rec.s === 'learned' || rec.s === 'mastered' || this.expected >= 0.85 ? 2 : 1;
    this.challenge = !!opts.challenge;
    // Un tema ya aprendido sin sospechas no necesita dominarse otra vez.
    this.newExercise();
    core.active = this;
  }

  /* --------------------------------- ejercicios ---------------------------- */

  private newExercise(count = true, variant?: string): void {
    this.level = this.challenge ? 3 : this.baseLevel;
    this.seed = this.core.seed();
    const wanted = variant ?? this.pickVariant();
    this.problem = this.core.generate(this.content, this.seed, this.level, wanted);
    // Un contenido que ignora la variante pedida no puede cumplir la exigencia de variedad.
    if (wanted && this.problem.variant !== wanted) this.variantsHonored = false;
    this.attempt = 1;
    this.hintsUsed = 0;
    this.solutionShown = false;
    this.suspicious = false;
    this.notedKind = undefined;
    this.phase = 'answering';
    this.startedAt = this.core.deps.uptime();
    this.verification = null;
    if (count) this.exerciseNumber += 1;
  }

  /**
   * Elige la variante del ejercicio: tras un fallo se insiste en esa misma (hasta MAX_INSIST veces); si no, primero las
   * variantes que aún no se han acertado y, cuando ya se vieron todas, las más falladas con más probabilidad.
   */
  private pickVariant(): string | undefined {
    const vs = this.content.variants;
    if (!vs || vs.length < 2) return undefined;
    if (this.failedVariant && this.insisted < MAX_INSIST && vs.includes(this.failedVariant)) {
      this.insisted += 1;
      return this.failedVariant;
    }
    this.insisted = 0;
    const stats = this.core.rec(this.topicId).variants;
    const fail = (v: string) => {
      const st = stats[v];
      return ((st ? st.n - st.ok : 0) + 1) / ((st?.n ?? 0) + 2);
    };
    const unseen = vs.filter((v) => !(stats[v]?.ok > 0));
    const pool = unseen.length > 0 ? unseen : vs;
    const weights = pool.map((v) => (unseen.length > 0 ? 1 + fail(v) : fail(v) ** 2));
    let x = this.core.deps.entropy() * weights.reduce((a, b) => a + b, 0);
    for (let k = 0; k < pool.length; k++) {
      x -= weights[k];
      if (x < 0) return pool[k];
    }
    return pool[pool.length - 1];
  }

  /** ¿Ya se acertaron suficientes variantes distintas? (con un solo tipo de ejercicio no se exige). */
  private varietyOk(need = VARIETY_TARGET): boolean {
    const total = this.content.variants?.length ?? 1;
    const required = Math.min(total, need);
    if (required <= 1 || !this.variantsHonored || this.exerciseNumber >= VARIETY_GIVE_UP) return true;
    const stats = this.core.rec(this.topicId).variants;
    return Object.values(stats).filter((v) => v.ok > 0).length >= required;
  }

  private elapsed(opts?: { elapsedMs?: number }): number {
    const e = opts?.elapsedMs;
    return typeof e === 'number' && Number.isFinite(e) && e >= 0 ? e : this.core.deps.uptime() - this.startedAt;
  }

  getView(): TopicSessionView {
    const v = this.verification;
    return {
      topicId: this.topicId,
      phase: this.phase,
      canGuide: this.canGuide(),
      exerciseNumber: this.exerciseNumber,
      level: this.level,
      problem: this.problem,
      attempt: this.attempt,
      hintsUsed: this.hintsUsed,
      hintsTotal: this.problem.hints?.length ?? 0,
      solutionShown: this.solutionShown,
      streak: this.streak,
      target: this.core.rec(this.topicId).s === 'review' ? 2 : TARGET_STREAK,
      mastered: this.mastered,
      fastTrack: this.fastTrack,
      challenge: this.challenge,
      voided: this.voided,
      lastResult: this.lastResult,
      suggestion: this.suggestion,
      resumed: false,
      ref: { topic: this.topicId, level: this.level, seed: this.seed, variant: this.problem.variant },
      tally: { done: this.answered, firstTry: this.firstTries, minutes: 0 },
      verification: v
        ? { statement: v.problem.statement, steps: v.steps, current: v.current, reason: v.reason }
        : null,
    };
  }

  /* ---------------------------------- guiado ------------------------------- */

  /** Máximo un guiado por cada 2 ejercicios fallados (redondeando hacia arriba). */
  private guidedLeft(): boolean {
    return !this.mastered && this.guidedUsed < Math.ceil(this.fails / 2);
  }

  private canGuide(): boolean {
    return this.phase === 'feedback' && this.lastResult?.outcome === 'incorrect' && !!this.guidedReady && this.guidedLeft();
  }

  startGuided(): TopicSessionView {
    return this.canGuide() ? this.advance(true) : this.getView();
  }

  finishGuided(): TopicSessionView {
    if (this.phase !== 'guided') return this.getView();
    this.newExercise(true, this.problem.variant);
    this.core.commit();
    return this.getView();
  }

  /** Busca un ejercicio con preguntas por paso: de la variante fallada y, si no hay, de cualquiera del tema. */
  private prepareGuided(): void {
    this.guidedReady = null;
    if (!this.guidedLeft()) return;
    for (let k = 0; k < 6; k++) {
      const seed = this.core.seed();
      const problem = this.core.generate(this.content, seed, this.baseLevel, k < 3 ? (this.failedVariant ?? undefined) : undefined);
      if (!problem.solution.some((s) => s.ask)) continue;
      this.guidedReady = { problem, seed, level: this.baseLevel };
      return;
    }
  }

  private newGuided(): boolean {
    const g = this.guidedReady;
    if (!g) return false;
    this.problem = g.problem;
    this.seed = g.seed;
    this.level = g.level;
    this.guidedReady = null;
    this.attempt = 1;
    this.hintsUsed = 0;
    this.solutionShown = false;
    this.phase = 'guided';
    this.guidedUsed += 1;
    this.core.log('guided', this.topicId);
    return true;
  }

  private advance(guided: boolean): TopicSessionView {
    this.suggestion = null;
    this.lastResult = null;
    this.guidedPending = false;
    if (!guided || !this.newGuided()) this.newExercise();
    this.core.commit();
    return this.getView();
  }

  setChallenge(on: boolean): void {
    this.challenge = on;
  }

  hint(): string | null {
    if (this.phase !== 'answering') return null;
    const h = this.problem.hints?.[this.hintsUsed];
    if (h === undefined) return null;
    this.hintsUsed += 1;
    this.core.log('hint', this.topicId, { n: this.hintsUsed });
    this.core.commit();
    return h;
  }

  showSolution(): SolutionStep[] {
    if (this.phase === 'answering') {
      this.solutionShown = true;
      this.core.addTrust(TRUST_DELTA.solutionViewed, 'solution-viewed', this.topicId);
      this.registerFailure(this.elapsed(), 'solution');
      this.phase = 'feedback';
      this.lastResult = { outcome: 'incorrect', credited: false, verificationRequired: false, learned: false, fastTrack: false, solution: this.problem.solution, suggestion: this.suggestion ?? undefined };
    } else if (this.phase === 'feedback') {
      this.solutionShown = true;
    } else if (this.phase === 'guided') return [];
    this.core.commit();
    return this.problem.solution;
  }

  next(): TopicSessionView {
    if (this.phase === 'verifying') return this.getView();
    if (this.phase === 'guided') return this.finishGuided();
    return this.advance(this.guidedPending);
  }

  /* ---------------------------------- respuestas --------------------------- */

  submit(answer: StudentAnswer, opts?: { elapsedMs?: number }): SubmitResult {
    const base: SubmitResult = { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false };
    if (this.phase !== 'answering') return base;
    if (this.core.multiWindow) {
      this.voidExercise('multiwindow');
      return this.remember({ ...base, outcome: 'voided', message: 'La app estaba en multiventana: este ejercicio se anuló y tienes uno nuevo.' });
    }
    const elapsed = this.elapsed(opts);
    const check = this.core.checkProblem(this.problem, answer);
    if (check.verdict === 'invalid') {
      return this.remember({ ...base, outcome: 'invalid', check, message: check.message });
    }
    if (check.verdict === 'almost' && this.attempt === 1) {
      this.attempt = 2;
      this.notedKind = check.kind;
      if (check.kind) this.core.noteAnswer(this.topicId, { kind: check.kind });
      this.core.log('almost', this.topicId);
      this.core.commit();
      return this.remember({ ...base, outcome: 'almost', check, message: check.message });
    }
    if (check.verdict === 'correct') return this.remember(this.onCorrect(elapsed, check));
    // incorrecto (o segundo «casi»)
    const slip = this.registerFailure(elapsed, 'wrong', check.kind);
    this.phase = 'feedback';
    const res: SubmitResult = {
      ...base,
      outcome: 'incorrect',
      check,
      message: check.message,
      solution: this.problem.solution,
      suggestion: this.suggestion ?? undefined,
      ...(slip ? { slip } : {}),
      ...(this.guidedPending ? { guidedNext: true } : {}),
    };
    this.core.commit();
    return this.remember(res);
  }

  private remember(r: SubmitResult): SubmitResult {
    this.lastResult = r;
    return r;
  }

  private onCorrect(elapsed: number, check: SubmitResult['check']): SubmitResult {
    const core = this.core;
    const rec = core.recW(this.topicId);
    const t = core.time();
    const usedHelp = this.hintsUsed > 0;
    const suspicious = !usedHelp && isSuspiciouslyFast(this.problem, elapsed, paceFactor(core.state));
    this.suspicious = suspicious;
    rec.attempts += 1;
    rec.correct += 1;
    rec.lastPracticed = t;
    core.recordExercise(true, elapsed, this.topicId);
    this.phase = 'feedback';
    core.noteVariant(this.topicId, this.problem.variant, !usedHelp && !suspicious);
    this.failedVariant = null;
    this.insisted = 0;
    const res: SubmitResult = { outcome: 'correct', check, credited: false, verificationRequired: false, learned: false, fastTrack: false };
    const cleanFirst = this.attempt === 1 && !usedHelp && !suspicious;
    this.countAnswer(cleanFirst);

    if (usedHelp) {
      // Con pistas: no suma a la racha ni la reinicia.
      this.log.push({ clean: false, level: this.level, credited: false });
      core.log('correct-with-hint', this.topicId);
      core.commit();
      return res;
    }
    if (suspicious) {
      core.state.integrity.fastFlags += 1;
      core.addTrust(TRUST_DELTA.fastCorrect, 'fast-correct', this.topicId);
      core.log('fast-correct', this.topicId, { ms: Math.round(elapsed), expected: Math.round(expectedMs(this.problem)) });
      this.log.push({ clean: false, level: this.level, credited: false });
      this.startVerification('fast');
      res.verificationRequired = true;
      core.commit();
      return res;
    }
    core.addTrust(TRUST_DELTA.cleanCorrect, 'clean-correct', this.topicId);
    noteCleanCorrect(core, this.topicId, this.problem.variant);
    core.noteAnswer(this.topicId, { clean: cleanFirst, elapsed, expected: expectedMs(this.problem) });
    rec.p = rec.p + (1 - rec.p) * 0.3;
    this.log.push({ clean: cleanFirst, level: this.level, credited: true });
    // En nivel «watch» una parte de los aciertos exige comprobar el proceso.
    if (core.level() === 'watch' && core.deps.entropy() < verifyProbability('watch')) {
      this.log[this.log.length - 1].credited = false;
      this.startVerification('random');
      res.verificationRequired = true;
      core.commit();
      return res;
    }
    this.applyCredit(this.level, res);
    core.commit();
    return res;
  }

  /** Suma un acierto con crédito y evalúa si el tema queda aprendido. */
  private applyCredit(level: Level, res?: SubmitResult): void {
    this.streak += 1;
    this.streakLevels.push(level);
    this.failStreak = 0;
    this.consecFails = 0;
    const rec = this.core.recW(this.topicId);
    rec.streak = this.streak;
    rec.recentFails = Math.max(0, rec.recentFails - 0.5);
    if (res) res.credited = true;
    if (this.mastered) return;
    if (level === 1) this.easyOk += 1;
    if (this.baseLevel < 2 && this.easyOk >= this.warmups) this.baseLevel = 2;
    const isReview = rec.s === 'review';
    const learnedAlready = rec.s === 'learned' || rec.s === 'mastered';
    const needed = isReview || learnedAlready ? 2 : TARGET_STREAK;
    const lv = this.streakLevels;
    let ok = this.streak >= needed && (isReview || learnedAlready || (lv[lv.length - 1] >= 2 && lv[lv.length - 2] >= 2 && this.varietyOk()));
    let fast = false;
    if (!ok && !isReview && !learnedAlready && this.exerciseNumber === 2 && this.streak === 2) {
      const [a, b] = this.log.slice(-2);
      if (a?.clean && b?.clean && b.level >= 2 && this.core.level() === 'normal' && !rec.verify && this.varietyOk(2)) {
        ok = true;
        fast = true;
      }
    }
    if (!ok) return;
    if (this.core.level() === 'strict' || rec.verify) {
      this.startVerification('mastery');
      if (res) res.verificationRequired = true;
      this.fastTrack = fast;
      return;
    }
    this.finalizeLearned(fast, res);
  }

  private finalizeLearned(fast: boolean, res?: SubmitResult): void {
    const core = this.core;
    const rec = core.recW(this.topicId);
    this.mastered = true;
    this.fastTrack = fast;
    this.exercisesToMaster = this.exerciseNumber;
    if (rec.s === 'learned' || rec.s === 'mastered') {
      rec.suspect = false;
      rec.p = Math.max(rec.p, 0.85);
      core.log('practice-confirmed', this.topicId);
    } else {
      core.learn(this.topicId, { fast, smooth: fast || (!this.everFailed && this.exerciseNumber <= 4) });
    }
    rec.verify = false;
    if (res) {
      res.learned = true;
      res.fastTrack = fast;
    }
    this.recordOutcome();
  }

  /** Los retos y lo que se practica ya con el tema dominado no dicen nada de la explicación. */
  private countAnswer(firstTry: boolean): void {
    if (this.level === 3 || this.mastered) return;
    this.answered += 1;
    if (firstTry) this.firstTries += 1;
  }

  /** Devuelve true si el fallo se trató como descuido. */
  private registerFailure(elapsed: number, why: 'wrong' | 'solution', kind?: ErrorKind): boolean {
    const core = this.core;
    const rec = core.recW(this.topicId);
    rec.attempts += 1;
    rec.lastPracticed = core.time();
    core.recordExercise(false, elapsed, this.topicId);
    this.log.push({ clean: false, level: this.level, credited: false });
    this.everFailed = true;
    this.countAnswer(false);
    core.noteVariant(this.topicId, this.problem.variant, false);
    core.noteAnswer(this.topicId, { kind: kind === this.notedKind ? undefined : kind });
    if (this.level === 3 && this.challenge) {
      // Los retos son opcionales: no afectan al dominio.
      core.log('challenge-miss', this.topicId);
      return false;
    }
    addMistake(core, this.topicId, this.problem.variant, kind);
    this.failedVariant = this.problem.variant;
    // Un descuido con la idea clara (una sola vez por sesión) conserva un acierto de la racha.
    const slip =
      !this.slipUsed && !!kind && SLIP_KINDS.has(kind) && this.attempt === 1 && this.hintsUsed === 0 && this.streak >= 2 && this.expected >= 0.6;
    if (slip) this.slipUsed = true;
    this.streak = slip ? 1 : 0;
    this.streakLevels = slip ? this.streakLevels.slice(-1) : [];
    rec.streak = this.streak;
    rec.p *= 0.7;
    rec.recentFails += 1;
    this.failStreak += 1;
    this.consecFails += 1;
    this.fails += 1;
    // Automático solo cuando ya hay dos fallos por cada guiado.
    this.guidedPending = this.consecFails >= 2 && !this.mastered && this.guidedUsed < Math.floor(this.fails / 2);
    if (this.consecFails >= 2 && this.baseLevel > 1 && rec.s !== 'review' && rec.s !== 'learned' && rec.s !== 'mastered') this.baseLevel = 1;
    this.prepareGuided();
    if (!this.guidedReady) this.guidedPending = false;
    core.log('incorrect', this.topicId, slip ? { why, slip } : { why });
    if (this.failStreak >= 3) this.onThreeFailures();
    return slip;
  }

  private onThreeFailures(): void {
    const core = this.core;
    const rec = core.recW(this.topicId);
    this.failStreak = 0;
    rec.failRounds += 1;
    if (rec.failRounds >= 2) rec.stuckAt = core.time();
    if (rec.s === 'learned' || rec.s === 'mastered') {
      core.toReview(this.topicId, 'three-failures');
      this.suggestion = { kind: 'reread' };
      return;
    }
    // Prerrequisito más débil: menor p y, a igualdad, el más antiguo.
    const g = core.graph;
    const pre = core.effPrereqs[g.idx(this.topicId)].map((i) => g.ids[i]);
    let weakest: string | null = null;
    for (const id of pre) {
      const r = core.rec(id);
      const w = weakest ? core.rec(weakest) : null;
      if (!w || r.p < w.p || (r.p === w.p && (r.lastPracticed ?? r.learnedAt ?? 0) < (w.lastPracticed ?? w.learnedAt ?? 0))) weakest = id;
    }
    const useful = weakest !== null && (rec.failRounds >= 2 || core.rec(weakest).p < 0.8);
    if (weakest && useful) {
      const w = core.recW(weakest);
      w.p = Math.max(0.2, w.p - 0.25);
      w.suspect = true;
      this.suggestion = { kind: 'prereq', topicId: weakest };
      core.log('suggest-prereq', this.topicId, { prereq: weakest });
    } else {
      this.suggestion = { kind: 'reread' };
      core.log('suggest-reread', this.topicId);
    }
  }

  /* ------------------------ verificación de proceso ------------------------ */

  private startVerification(reason: VerificationView['reason']): void {
    const seed = this.core.seed();
    const problem = this.core.generate(this.content, seed, 2);
    let steps: VerificationStep[] = problem.solution
      .filter((s) => s.ask)
      .map((s) => ({ prompt: s.ask!.prompt, answer: s.ask!.answer }));
    if (steps.length === 0) steps = [{ prompt: problem.statement, answer: problem.answer as VerificationStep['answer'] }];
    this.verification = { reason, problem, steps, current: 0, wrong: 0, heldLevel: this.level };
    this.phase = 'verifying';
    this.core.log('verify-start', this.topicId, { reason });
  }

  submitVerificationStep(answer: StudentAnswer): VerifyStepResult {
    const v = this.verification;
    if (this.phase !== 'verifying' || !v) return { outcome: 'invalid', done: false };
    const step = v.steps[v.current];
    const check = this.core.deps.check(step.answer, answer);
    if (check.verdict === 'invalid') return { outcome: 'invalid', message: check.message, done: false };
    const ok = check.verdict === 'correct' || check.verdict === 'almost';
    if (!ok) v.wrong += 1;
    v.current += 1;
    if (v.current < v.steps.length) {
      this.core.commit();
      return { outcome: ok ? 'correct' : 'incorrect', message: check.message, done: false };
    }
    const allowed = v.steps.length >= 4 ? 1 : 0;
    const passed = v.wrong <= allowed;
    const res: VerifyStepResult = { outcome: ok ? 'correct' : 'incorrect', message: check.message, done: true, passed };
    const core = this.core;
    const rec = core.recW(this.topicId);
    this.verification = null;
    this.phase = 'feedback';
    if (passed) {
      core.state.integrity.verifyPassed += 1;
      core.addTrust(TRUST_DELTA.verifyPassed, 'verify-passed', this.topicId);
      core.log('verify-passed', this.topicId, { reason: v.reason });
      const sr: SubmitResult = { outcome: 'correct', credited: true, verificationRequired: false, learned: false, fastTrack: false };
      if (v.reason === 'mastery') {
        this.finalizeLearned(this.fastTrack, sr);
      } else {
        this.log[this.log.length - 1].credited = true;
        if (v.reason === 'fast') rec.p = rec.p + (1 - rec.p) * 0.3;
        this.applyCredit(v.heldLevel, sr);
      }
      res.learned = sr.learned;
      this.lastResult = sr;
    } else {
      core.state.integrity.verifyFailed += 1;
      core.addTrust(TRUST_DELTA.verifyFailed, 'verify-failed', this.topicId);
      core.log('verify-failed', this.topicId, { reason: v.reason });
      rec.verify = true;
      this.streak = 0;
      this.streakLevels = [];
      rec.streak = 0;
      this.mastered = false;
      this.fastTrack = false;
      this.lastResult = { outcome: 'incorrect', credited: false, verificationRequired: false, learned: false, fastTrack: false, message: 'No pudimos confirmar el proceso; sigue practicando y lo intentamos de nuevo.' };
    }
    core.commit();
    return res;
  }

  /* ------------------------------- integridad ------------------------------ */

  reportFocusLost(): void {
    if (this.phase === 'answering') this.voidExercise('focus-lost');
    // Durante un guiado no hay nada que anular ni penalizar.
    else if (this.phase === 'verifying' && this.verification) {
      const reason = this.verification.reason;
      this.core.addTrust(TRUST_DELTA.focusLost, 'focus-lost', this.topicId);
      this.core.state.integrity.voids += 1;
      this.voided += 1;
      this.startVerification(reason);
      this.core.commit();
    }
  }

  /** Anula el ejercicio actual (no cuenta a favor ni en contra) y genera otro. */
  private voidExercise(why: string): void {
    const core = this.core;
    core.addTrust(TRUST_DELTA.focusLost, why, this.topicId);
    core.state.integrity.voids += 1;
    core.log('voided', this.topicId, { why });
    this.voided += 1;
    this.newExercise(false);
    this.lastResult = { outcome: 'voided', credited: false, verificationRequired: false, learned: false, fastTrack: false, message: 'Saliste de la app durante el ejercicio: se anuló y aquí tienes uno nuevo.' };
    core.commit();
  }

  /* ---------------------------------- cierre ------------------------------- */

  private recordOutcome(): void {
    const core = this.core;
    const failed = !this.mastered && this.everFailed;
    const firstOk = this.log[0]?.clean ?? false; // primer ejercicio correcto a la primera
    core.setOutcome(this.topicId, {
      score: 0.5 * (firstOk ? 1 : 0) + 0.5 * (this.mastered && this.exercisesToMaster <= 4 ? 1 : 0),
      firstOk,
      fast: this.mastered && this.exercisesToMaster <= 4,
      exercises: this.exerciseNumber,
      failed,
      // El primer ejercicio es el que mejor mide la explicación; la proporción quita ruido.
      result: 0.25 * (firstOk ? 1 : 0) + 0.75 * (this.answered ? this.firstTries / this.answered : 0),
      expected: this.expected,
    });
  }

  finish(): void {
    if (this.finished) return;
    this.finished = true;
    const core = this.core;
    if (!this.mastered && this.exerciseNumber >= 2 && !core.state.profile.outcomes[this.topicId]) this.recordOutcome();
    core.attributeTopic(this.topicId);
    if (core.active === this) core.active = null;
    core.commit();
  }
}
