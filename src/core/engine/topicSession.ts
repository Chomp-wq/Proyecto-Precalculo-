/**
 * Sesión de práctica de un tema: ejercicios nuevos con semilla fresca, niveles,
 * reintento con «casi», pistas, dominio (vía normal y rápida), verificación de proceso,
 * sugerencias tras fallos seguidos y señales de integridad.
 *
 * La sesión se guarda en `state.practice` con cada cambio y se retoma durante 24 h: se conserva lo que decide el
 * dominio y el ejercicio abierto se cambia por otro de la misma variante y nivel.
 */
import type { ChoiceOption, ErrorKind, Level, Problem, SolutionStep, StudentAnswer, TopicContent } from '@/core/types';
import type { EngineCore } from './core';
import { SLIP_KINDS } from './habits';
import { isSuspiciouslyFast, expectedMs, gradeSilently, TRUST_DELTA, UNFINISHED_MESSAGE, verifyProbability } from './integrity';
import { addMistake, noteCleanCorrect } from './mistakes';
import { paceFactor } from './pace';
import { expectedSuccess } from './predict';
import { DAY_MS } from './srs';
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
/** Cuánto se puede retomar una práctica a medias. */
const RESUME_MS = DAY_MS;
const MAX_EXERCISE_MS = 10 * 60_000;

/** Lo que se conserva tal cual al retomar. */
const KEPT = [
  'baseLevel', 'challenge', 'exerciseNumber', 'streak', 'streakLevels', 'failStreak', 'consecFails', 'fails', 'guidedUsed',
  'guidedPending', 'slipUsed', 'everFailed', 'failedVariant', 'insisted', 'variantsHonored', 'expected', 'warmups', 'easyOk',
  'answered', 'firstTries', 'ms', 'recorded', 'recordedFirst', 'log', 'fastTrack', 'voided',
] as const;

interface Saved {
  /** Estado del tema al guardar: si cambió por otra vía, la práctica ya no vale. */
  status: string;
  kept: Record<string, unknown>;
  ex: {
    phase: TopicSessionView['phase'];
    level: Level;
    variant?: string;
    attempt: 1 | 2;
    hintsUsed: number;
    notedKind?: ErrorKind;
    /** `variant` y `asked` (pasos preguntados): para repetirla igual al volver (las prácticas guardadas antes no los tienen). */
    verify?: { reason: VerificationView['reason']; wrong: number; retried: boolean; heldLevel: Level; variant?: string; asked?: number };
  };
}

function savedPractice(core: EngineCore, topicId: string): Saved | null {
  const p = core.state.practice;
  if (!p || p.topic !== topicId || core.time() - p.at >= RESUME_MS) return null;
  const d = p.data as unknown as Saved;
  return d?.kept && d.ex && d.status === core.rec(topicId).s ? d : null;
}

interface ExerciseLog {
  clean: boolean;
  level: Level;
  credited: boolean;
}

interface Verification {
  reason: VerificationView['reason'];
  problem: Problem;
  steps: VerificationStep[];
  /** Cuántos pasos traen pregunta propia (0: se pide el ejercicio completo). */
  asked: number;
  /** Opciones en el orden en que se muestran (solo si los pasos se preguntan aparte). */
  options?: ChoiceOption[];
  current: number;
  wrong: number;
  /** El «casi» del paso actual ya se gastó. */
  retried: boolean;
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
  private expected: number;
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
  /** Variante pedida para el ejercicio en pantalla. */
  private wanted: string | undefined;
  private guidedWanted: string | undefined;
  private ms = 0;
  /** Cuánto de la sesión ya se registró para el perfil (ejercicios y aciertos a la primera). */
  private recorded = 0;
  private recordedFirst = 0;
  private resumed = false;
  private readonly epoch: number;
  private readonly target: number;

  constructor(
    private core: EngineCore,
    readonly topicId: string,
    private content: TopicContent,
    opts: { challenge?: boolean } = {},
  ) {
    const rec = core.rec(topicId);
    this.epoch = core.epoch;
    this.target = rec.s === 'review' || rec.s === 'learned' || rec.s === 'mastered' ? 2 : TARGET_STREAK;
    this.expected = expectedSuccess(core, topicId);
    this.warmups = this.expected < 0.5 ? 2 : 1;
    this.baseLevel = rec.s === 'review' || rec.s === 'learned' || rec.s === 'mastered' || this.expected >= 0.85 ? 2 : 1;
    this.challenge = !!opts.challenge;
    core.active = this;
    core.practice = this;
    const saved = savedPractice(core, topicId);
    if (saved) this.restore(saved, !!opts.challenge);
    else this.newExercise();
    this.commit();
    // Abrir y salir sin contestar no es «seguir donde te quedaste».
    this.resumed = !!saved && this.answered > 0;
  }

  private restore(d: Saved, challenge: boolean): void {
    const self = this as unknown as Record<string, unknown>;
    for (const k of KEPT) if (d.kept[k] !== undefined) self[k] = d.kept[k];
    this.challenge = this.challenge || challenge;
    const ex = d.ex;
    if (ex.phase === 'answering') {
      this.newExercise(false, ex.variant, ex.level);
      this.attempt = ex.attempt;
      this.notedKind = ex.notedKind;
      this.hintsUsed = Math.min(ex.hintsUsed, this.problem.hints?.length ?? 0);
    } else if (ex.phase === 'verifying' && ex.verify) {
      // La comprobación pendiente no se esquiva saliendo: otra, con los fallos que ya llevaba.
      this.newExercise(false, ex.variant, ex.level);
      this.startVerification(ex.verify.reason, ex.verify);
      Object.assign(this.verification!, { wrong: ex.verify.wrong, retried: ex.verify.retried, heldLevel: ex.verify.heldLevel });
    } else {
      // Ya calificado (o guiado): se sigue con el que venía.
      if (this.guidedPending) this.prepareGuided();
      if (!this.guidedPending || !this.newGuided()) this.newExercise(true, ex.phase === 'guided' ? ex.variant : undefined);
      this.guidedPending = false;
    }
  }

  private get stale(): boolean {
    return this.epoch !== this.core.epoch;
  }

  /** Guarda la sesión (si es la vigente) y el resto del estado. */
  private commit(): void {
    const core = this.core;
    this.resumed = false;
    if (core.practice === this) {
      const self = this as unknown as Record<string, unknown>;
      const v = this.verification;
      const data: Saved = {
        status: core.rec(this.topicId).s,
        kept: Object.fromEntries(KEPT.map((k) => [k, self[k]])),
        ex: {
          phase: this.phase,
          level: this.level,
          variant: this.wanted,
          attempt: this.attempt,
          hintsUsed: this.hintsUsed,
          notedKind: this.notedKind,
          ...(v ? { verify: { reason: v.reason, wrong: v.wrong, retried: v.retried, heldLevel: v.heldLevel, variant: v.problem.variant, asked: v.asked } } : {}),
        },
      };
      core.state.practice = this.mastered ? null : { topic: this.topicId, at: core.time(), data: data as unknown as Record<string, unknown> };
    }
    core.commit();
  }

  /* --------------------------------- ejercicios ---------------------------- */

  private newExercise(count = true, variant?: string, level?: Level): void {
    this.level = level ?? (this.challenge ? 3 : this.baseLevel);
    this.seed = this.core.seed();
    const wanted = (this.wanted = variant ?? this.pickVariant());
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
      target: this.target,
      mastered: this.mastered,
      fastTrack: this.fastTrack,
      challenge: this.challenge,
      voided: this.voided,
      lastResult: this.lastResult,
      suggestion: this.suggestion,
      resumed: this.resumed,
      ref: { topic: this.topicId, level: this.level, seed: this.seed, variant: this.wanted },
      tally: { done: this.answered, firstTry: this.firstTries, minutes: Math.round(this.ms / 60_000) },
      verification: v
        ? { statement: v.problem.statement, figure: v.problem.figure, options: v.options, steps: v.steps, current: v.current, reason: v.reason }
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
    return !this.stale && this.canGuide() ? this.advance(true) : this.getView();
  }

  finishGuided(): TopicSessionView {
    if (this.stale || this.phase !== 'guided') return this.getView();
    this.newExercise(true, this.problem.variant);
    this.commit();
    return this.getView();
  }

  /** Busca un ejercicio con preguntas por paso: de la variante fallada y, si no hay, de cualquiera del tema. */
  private prepareGuided(): void {
    this.guidedReady = null;
    if (!this.guidedLeft()) return;
    for (let k = 0; k < 6; k++) {
      const seed = this.core.seed();
      const variant = k < 3 ? (this.failedVariant ?? undefined) : undefined;
      const problem = this.core.generate(this.content, seed, this.baseLevel, variant);
      if (!problem.solution.some((s) => s.ask)) continue;
      this.guidedWanted = variant;
      this.guidedReady = { problem, seed, level: this.baseLevel };
      return;
    }
  }

  private newGuided(): boolean {
    const g = this.guidedReady;
    if (!g) return false;
    this.problem = g.problem;
    this.wanted = this.guidedWanted;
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
    this.commit();
    return this.getView();
  }

  setChallenge(on: boolean): void {
    if (this.stale) return;
    this.challenge = on;
    this.commit();
  }

  hint(): string | null {
    if (this.stale || this.phase !== 'answering') return null;
    const h = this.problem.hints?.[this.hintsUsed];
    if (h === undefined) return null;
    this.hintsUsed += 1;
    this.core.log('hint', this.topicId, { n: this.hintsUsed });
    this.commit();
    return h;
  }

  showSolution(): SolutionStep[] {
    if (this.stale) return [];
    if (this.phase === 'answering') {
      this.solutionShown = true;
      this.core.addTrust(TRUST_DELTA.solutionViewed, 'solution-viewed', this.topicId);
      this.registerFailure(this.elapsed(), 'solution');
      this.phase = 'feedback';
      this.lastResult = { outcome: 'incorrect', credited: false, verificationRequired: false, learned: false, fastTrack: false, solution: this.problem.solution, suggestion: this.suggestion ?? undefined };
    } else if (this.phase === 'feedback') {
      this.solutionShown = true;
    } else if (this.phase === 'guided') return [];
    this.commit();
    return this.problem.solution;
  }

  next(): TopicSessionView {
    if (this.stale || this.phase === 'verifying') return this.getView();
    if (this.phase === 'guided') return this.finishGuided();
    return this.advance(this.guidedPending);
  }

  /* ---------------------------------- respuestas --------------------------- */

  submit(answer: StudentAnswer, opts?: { elapsedMs?: number }): SubmitResult {
    const base: SubmitResult = { outcome: 'ignored', credited: false, verificationRequired: false, learned: false, fastTrack: false };
    if (this.stale || this.phase !== 'answering') return base;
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
      this.commit();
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
    this.commit();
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
    this.addTime(elapsed);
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
      this.commit();
      return res;
    }
    if (suspicious) {
      core.state.integrity.fastFlags += 1;
      core.addTrust(TRUST_DELTA.fastCorrect, 'fast-correct', this.topicId);
      core.log('fast-correct', this.topicId, { ms: Math.round(elapsed), expected: Math.round(expectedMs(this.problem)) });
      this.log.push({ clean: false, level: this.level, credited: false });
      this.startVerification('fast');
      res.verificationRequired = true;
      this.commit();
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
      this.commit();
      return res;
    }
    this.applyCredit(this.level, res);
    this.commit();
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
    // Ya dominado (reto o práctica extra): no hay nada a lo que sumar.
    if (this.mastered) return;
    if (res) res.credited = true;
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

  private addTime(elapsed: number): void {
    this.ms += Math.min(Math.max(elapsed, 0), MAX_EXERCISE_MS);
  }

  /** Devuelve true si el fallo se trató como descuido. */
  private registerFailure(elapsed: number, why: 'wrong' | 'solution', kind?: ErrorKind): boolean {
    const core = this.core;
    const rec = core.recW(this.topicId);
    rec.attempts += 1;
    rec.lastPracticed = core.time();
    core.recordExercise(false, elapsed, this.topicId);
    this.addTime(elapsed);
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
    core.noteResult(this.topicId);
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

  /** `like`: la comprobación pendiente se repite con números nuevos, no se cambia por otra más corta. */
  private startVerification(reason: VerificationView['reason'], like?: { variant?: string; asked?: number }): void {
    const known = like?.variant !== undefined && this.content.variants?.includes(like.variant) ? like.variant : undefined;
    const asks = (p: Problem) => p.solution.filter((s) => s.ask).length;
    let problem = this.core.generate(this.content, this.core.seed(), 2, known);
    // Una misma variante puede preguntar más o menos pasos según los números: se busca el mismo recorrido.
    for (let k = 0; k < 40 && known !== undefined && like?.asked !== undefined && asks(problem) !== like.asked; k++) {
      problem = this.core.generate(this.content, this.core.seed(), 2, known);
    }
    const asked = asks(problem);
    let steps: VerificationStep[] = [];
    let from = 0;
    problem.solution.forEach((s, i) => {
      if (!s.ask) return;
      steps.push({ prompt: s.ask.prompt, answer: s.ask.answer, before: problem.solution.slice(from, i) });
      from = i;
    });
    let options: ChoiceOption[] | undefined;
    const answer = problem.answer;
    if (steps.length === 0) steps = [{ prompt: problem.statement, answer: answer as VerificationStep['answer'], before: [] }];
    else if (answer.kind === 'choice' || answer.kind === 'multichoice') {
      // Revueltas con otra semilla: con la del ejercicio se repetiría la mezcla del generador y la correcta quedaría fija.
      const all = answer.options.map((o) => (typeof o === 'string' ? { text: o } : o));
      options = answer.kind === 'choice' && answer.fixedOrder ? all : this.core.deps.createRng(this.core.seed()).shuffle(all);
    }
    this.verification = { reason, problem, steps, asked, options, current: 0, wrong: 0, retried: false, heldLevel: this.level };
    this.phase = 'verifying';
    this.core.log('verify-start', this.topicId, { reason });
  }

  submitVerificationStep(answer: StudentAnswer): VerifyStepResult {
    const v = this.verification;
    if (this.stale || this.phase !== 'verifying' || !v) return { outcome: 'invalid', done: false };
    const step = v.steps[v.current];
    const check = this.core.deps.check(step.answer, answer);
    const grade = gradeSilently(check);
    if (grade === 'invalid') return { outcome: 'invalid', message: check.message, done: false };
    if (grade === 'unfinished' && !v.retried) {
      v.retried = true;
      this.commit();
      return { outcome: 'invalid', message: UNFINISHED_MESSAGE, done: false };
    }
    const ok = grade === 'correct';
    const message = ok ? undefined : grade === 'unfinished' ? UNFINISHED_MESSAGE : check.message;
    v.retried = false;
    if (!ok) v.wrong += 1;
    v.current += 1;
    if (v.current < v.steps.length) {
      this.commit();
      return { outcome: ok ? 'correct' : 'incorrect', message, done: false };
    }
    const allowed = v.steps.length >= 4 ? 1 : 0;
    const passed = v.wrong <= allowed;
    const res: VerifyStepResult = { outcome: ok ? 'correct' : 'incorrect', message, done: true, passed };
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
    this.commit();
    return res;
  }

  /* ------------------------------- integridad ------------------------------ */

  reportFocusLost(): void {
    if (this.stale) return;
    if (this.phase === 'answering') this.voidExercise('focus-lost');
    // Durante un guiado no hay nada que anular ni penalizar.
    else if (this.phase === 'verifying' && this.verification) {
      const reason = this.verification.reason;
      this.core.addTrust(TRUST_DELTA.focusLost, 'focus-lost', this.topicId);
      this.core.state.integrity.voids += 1;
      this.voided += 1;
      // Los fallos se conservan; el reintento es del paso nuevo.
      const { wrong, heldLevel, problem, asked } = this.verification;
      this.startVerification(reason, { variant: problem.variant, asked });
      Object.assign(this.verification!, { wrong, heldLevel });
      this.commit();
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
    this.commit();
  }

  /* ---------------------------------- cierre ------------------------------- */

  private recordOutcome(): void {
    const core = this.core;
    const failed = !this.mastered && this.everFailed;
    const firstOk = this.log[0]?.clean ?? false; // primer ejercicio correcto a la primera
    const fresh = this.answered > this.recorded;
    const n = fresh ? this.answered - this.recorded : this.answered;
    const first = fresh ? this.firstTries - this.recordedFirst : this.firstTries;
    this.recorded = this.answered;
    this.recordedFirst = this.firstTries;
    core.setOutcome(this.topicId, {
      score: 0.5 * (firstOk ? 1 : 0) + 0.5 * (this.mastered && this.exercisesToMaster <= 4 ? 1 : 0),
      firstOk,
      fast: this.mastered && this.exercisesToMaster <= 4,
      exercises: this.exerciseNumber,
      failed,
      // El primer ejercicio es el que mejor mide la explicación; la proporción quita ruido.
      // Si ya se había registrado parte de la sesión, solo cuenta lo nuevo.
      result: 0.25 * (firstOk ? 1 : 0) + 0.75 * (n ? first / n : 0),
      expected: this.expected,
    });
  }

  finish(): void {
    if (this.finished || this.stale) return;
    this.finished = true;
    const core = this.core;
    // Otra sesión del mismo tema tomó el relevo (retomó esta): ella registra.
    if (core.practice !== this && core.practice?.topicId === this.topicId) return;
    if (!this.mastered && this.exerciseNumber >= 2 && this.answered > this.recorded && !core.state.profile.outcomes[this.topicId]) this.recordOutcome();
    core.attributeTopic(this.topicId);
    if (core.active === this) core.active = null;
    this.commit();
  }
}
