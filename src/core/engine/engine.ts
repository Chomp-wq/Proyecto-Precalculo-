/** Fachada del motor de aprendizaje: `createEngine`. */
import type { CourseId, Modality } from '@/core/types';
import { MODALITIES, type StyleResult } from '@/curriculum/styleTest';
import { EngineCore } from './core';
import { keepDamaged } from './persistence';
import { decodeBackup, encodeBackup, summarizeState } from './backup';
import { assertFree } from './pending';
import { fixClock, importBackup, markAppHidden, resetClock, saveUndo, undoReplace } from './safety';
import { areaOfTopic } from './areas';
import { setExam } from './exam';
import { buildPlan } from './lesson';
import { noteProfileChanges, undoNotice } from './notices';
import { activeMistakes } from './mistakes';
import { openMock, staleMock } from './mock';
import { DAILY_GOAL_KEY, readDailyGoal } from './plan';
import { applyVote, fixModality, rankModalities, recomputeEffective, resetFormats } from './profile';
import { CheckSession, PlacementSession } from './quiz';
import { ReviewSessionImpl } from './review';
import { dueReviews, getSnapshot, goalHintOf, topicInfo } from './snapshot';
import { emptyAdapt, emptyPlacement, type EngineState } from './state';
import { DAY_MS } from './srs';
import { TopicSessionImpl } from './topicSession';
import type {
  BackupPreview,
  BackupSummaryView,
  DailyGoal,
  Engine,
  EngineDeps,
  EngineSnapshot,
  ExamConfig,
  Feel,
  LessonPlan,
  LessonUsage,
  LogEntry,
  MockOptions,
  MockSession,
  PreferenceChange,
  QuizSession,
  ReviewSession,
  TopicInfo,
  TopicSession,
} from './types';

export class EngineError extends Error {
  constructor(
    readonly code: 'locked' | 'check-required' | 'unknown-topic' | 'no-goal' | 'unavailable',
    message: string,
  ) {
    super(message);
    this.name = 'EngineError';
  }
}

class EngineImpl implements Engine {
  constructor(private core: EngineCore) {}

  // Propiedades flecha: quedan enlazadas, así que pueden pasarse sueltas a `useSyncExternalStore`.
  subscribe = (l: () => void): (() => void) => this.core.subscribe(l);

  getSnapshot = (): EngineSnapshot => getSnapshot(this.core);

  /** Revisa si el paso del tiempo cambió algo (repasos vencidos) y avisa a los suscriptores. */
  tick(): void {
    this.core.refreshAvailability();
    const c = this.core.snapCache;
    if (!c || this.core.time() >= c.validUntil) this.core.commit();
  }

  acceptPledge(): void {
    this.core.mutate((s) => {
      s.pledgeAt ??= this.core.time();
      this.core.log('pledge');
    });
  }

  setStyleResult(r: StyleResult): void {
    this.core.mutate((s) => {
      const p = s.profile;
      p.hasStyle = true;
      p.declared = { ...r.declared };
      p.effective = { ...r.declared };
      p.approach = r.approach;
      p.pacing = r.pacing;
      p.locks = { modality: false, approach: false, pacing: false };
      const observed = p.observedTopics;
      resetFormats(p);
      p.observedTopics = observed;
      // Los avisos de formato, orden y ritmo ya no aplican; memoria y hábitos se conservan.
      s.adapt.notices = s.adapt.notices.filter((n) => !n.undoable);
      for (const k of ['modality', 'area', 'approach', 'pacing'] as const) delete s.adapt.lastNotice[k];
      p.primary = rankModalities(p.effective)[0];
      this.core.log('style-set', undefined, { primary: p.primary });
    });
  }

  setGoal(courses: CourseId[]): void {
    if (!courses.length) throw new EngineError('no-goal', 'La meta necesita al menos un curso.');
    this.core.mutate((s) => {
      const changed = !s.goal || [...s.goal].sort().join() !== [...courses].sort().join();
      this.core.setGoalState(courses);
      const pl = s.placement;
      if (changed && (pl.status === 'active' || pl.status === 'suspended')) {
        // Cambiar de meta empieza otra evaluación, pero no perdona las salidas ni la pausa.
        s.placement = { ...emptyPlacement(), status: pl.status === 'suspended' ? 'suspended' : 'none', voids: pl.voids, suspendedUntil: pl.suspendedUntil };
      }
      this.core.log('goal', undefined, { goal: courses.join(',') });
    });
  }

  startPlacement(): Promise<QuizSession> {
    return PlacementSession.open(this.core);
  }

  skipPlacement(): void {
    this.core.mutate((s) => {
      s.placement = { ...emptyPlacement(), status: 'skipped' };
      this.core.log('placement-skipped');
    });
  }

  getTopic(id: string): TopicInfo {
    if (!this.core.graph.has(id)) throw new EngineError('unknown-topic', `Tema desconocido: ${id}`);
    return topicInfo(this.core, id);
  }

  planLesson(id: string): LessonPlan {
    if (!this.core.graph.has(id)) throw new EngineError('unknown-topic', `Tema desconocido: ${id}`);
    return buildPlan(this.core, id);
  }

  reportLessonUsage(id: string, usage: LessonUsage): void {
    if (!this.core.graph.has(id)) return;
    this.core.mutate((s) => {
      const u = (s.profile.usage[id] ??= { ms: {} });
      let total = 0;
      for (const m of MODALITIES) {
        const v = usage.blocks[m];
        if (typeof v === 'number' && v > 0) {
          u.ms[m] = (u.ms[m] ?? 0) + v;
          total += v;
        }
      }
      if (usage.steps && usage.steps.total > 0) u.steps = { seen: usage.steps.seen, total: usage.steps.total };
      this.core.recordStudyMs(total + (usage.examplesMs ?? 0));
      this.core.attributeTopic(id);
    });
  }

  rateBlock(id: string, modality: Modality, helpful: boolean): void {
    if (!this.core.graph.has(id)) return;
    this.core.mutate((s) => {
      noteProfileChanges(s, this.core.time(), applyVote(s.profile, modality, helpful, areaOfTopic(id), this.core.gate));
      this.core.log('rate-block', id, { modality, helpful });
    });
  }

  async startTopic(id: string, opts: { challenge?: boolean } = {}): Promise<TopicSession> {
    const core = this.core;
    if (!core.graph.has(id)) throw new EngineError('unknown-topic', `Tema desconocido: ${id}`);
    if (!core.isAvailable(id)) throw new EngineError('unavailable', `El tema ${id} aún no tiene contenido.`);
    const status = core.statusOf(id);
    if (status === 'locked') throw new EngineError('locked', `Faltan prerrequisitos para ${id}.`);
    if ((status === 'ready' || status === 'learning') && core.knowledgeCheckStatus().mandatory) {
      throw new EngineError('check-required', 'Toca una comprobación de conocimiento antes de aprender temas nuevos.');
    }
    let content;
    try {
      content = await core.content(id);
    } catch {
      core.markUnavailable(id);
      core.commit();
      throw new EngineError('unavailable', `No se pudo cargar el contenido de ${id}.`);
    }
    core.mutate(() => {
      core.attributeAllExcept(id);
      core.beginLearning(id);
    });
    return new TopicSessionImpl(core, id, content, opts);
  }

  getDueReviews(): string[] {
    return dueReviews(this.core);
  }

  async startReview(): Promise<ReviewSession> {
    await assertFree(this.core, 'review');
    return ReviewSessionImpl.open(this.core);
  }

  async startFixMistakes(): Promise<ReviewSession> {
    await assertFree(this.core, 'fix');
    if (activeMistakes(this.core).length === 0) throw new EngineError('unavailable', 'No hay errores por corregir.');
    return ReviewSessionImpl.openFix(this.core);
  }

  setDailyGoal(goal: DailyGoal): void {
    const g = readDailyGoal(goal);
    this.core.mutate((s) => {
      s.settings[DAILY_GOAL_KEY] = g;
    });
  }

  async startKnowledgeCheck(): Promise<QuizSession> {
    // Una comprobación ya abierta siempre se puede retomar; una nueva espera a lo que va antes.
    if (!this.core.state.check.active) await assertFree(this.core, 'check');
    return CheckSession.open(this.core);
  }

  setExam(exam: ExamConfig | null): void {
    setExam(this.core, exam);
  }

  startMock(opts: MockOptions): Promise<MockSession> {
    return openMock(this.core, opts);
  }

  setPreference(c: PreferenceChange): void {
    this.core.mutate((s) => {
      const p = s.profile;
      if (c.modality) fixModality(p, c.modality);
      if (c.approach) {
        p.approach = c.approach;
        p.locks.approach = true;
      }
      if (c.pacing) {
        p.pacing = c.pacing;
        p.locks.pacing = true;
      }
      this.core.log('preference', undefined, { ...c });
    });
  }

  releasePreference(dim: 'modality' | 'approach' | 'pacing'): void {
    this.core.mutate((s) => {
      s.profile.locks[dim] = false;
      if (dim !== 'modality') return;
      s.profile.areaLocks = {};
      noteProfileChanges(s, this.core.time(), recomputeEffective(s.profile, this.core.gate));
    });
  }

  /** Solo mueve el primer repaso de un tema recién aprendido, siempre desde la base (no acumula). */
  rateTopic(id: string, feel: Feel): void {
    if (!this.core.graph.has(id) || !this.core.state.topics[id]) return;
    this.core.mutate((s) => {
      const r = s.topics[id];
      const now = this.core.time();
      s.adapt.feels = [...s.adapt.feels.filter((f) => f.topic !== id), { topic: id, feel }].slice(-8);
      this.core.log('rate-topic', id, { feel });
      const pending = r.s === 'learned' && r.firstDays > 0 && r.learnedAt !== null && r.lastReview === r.learnedAt;
      // Un repaso que ya toca no se pospone.
      if (!pending || r.due === null || r.due <= now) return;
      r.stability = feel === 'easy' ? Math.round(r.firstDays * 1.5) : feel === 'hard' ? 1 : r.firstDays;
      r.due = r.learnedAt! + r.stability * DAY_MS;
    });
  }

  seeAdaptation(id: string): void {
    this.core.mutate((s) => {
      const n = s.adapt.notices.find((x) => x.id === id);
      if (n) n.seen = true;
    });
  }

  undoAdaptation(id: string): void {
    this.core.mutate((s) => {
      undoNotice(s, id);
      this.core.log('adaptation-undone');
    });
  }

  answerGoalHint(accept: boolean): void {
    const hint = goalHintOf(this.core);
    if (!hint) return;
    this.core.mutate((s) => {
      if (accept) s.settings[DAILY_GOAL_KEY] = hint.to;
      s.adapt.goalHintAt = this.core.time();
    });
  }

  reportFocusLost(): void {
    this.core.active?.reportFocusLost();
  }

  reportMultiWindow(active: boolean): void {
    this.core.multiWindow = active;
    if (active) this.core.active?.reportFocusLost();
  }

  logError(message: string): void {
    this.core.mutate(() => this.core.log('app-error', undefined, { message: message.slice(0, 200) }));
  }

  reportAppHidden(): void {
    markAppHidden(this.core);
    staleMock(this.core);
  }

  fixClock(): Promise<void> {
    return fixClock(this.core);
  }

  undoReplace(): Promise<{ ok: true } | { ok: false; message: string }> {
    return undoReplace(this.core);
  }

  getNote(id: string): string {
    return this.core.state.notes[id] ?? '';
  }

  setNote(id: string, text: string): void {
    this.core.mutate((s) => {
      if (text) s.notes[id] = text;
      else delete s.notes[id];
    });
  }

  getSetting<T = unknown>(key: string): T | undefined {
    return this.core.state.settings[key] as T | undefined;
  }

  setSetting(key: string, value: unknown): void {
    this.core.mutate((s) => {
      if (value === undefined) delete s.settings[key];
      else s.settings[key] = value;
    });
  }

  getLog(): LogEntry[] {
    return this.core.state.log.map((e) => ({ ...e }));
  }

  resetProgress(): void {
    const core = this.core;
    void saveUndo(core, 'reset').then((ok) => {
      if (!ok) core.log('storage-error');
    });
    core.mutate((s: EngineState) => {
      // Una comprobación abandonada al reiniciar también cuenta si luego se restaura una copia anterior.
      if (s.check.active) core.noteResult();
      // Los envíos a reaprender anteriores a `ledger.review` se anotan antes de borrar los temas.
      for (const [id, r] of Object.entries(s.topics)) if (r.s === 'review') s.ledger.review[id] = true;
      s.goal = null;
      core.invalidateScope();
      s.placement = emptyPlacement();
      s.topics = {};
      s.check = { learnedSince: 0, sinceAt: null, lastAt: null, forced: false, active: null };
      s.review = { active: null, day: 0, count: 0 };
      s.mistakes = [];
      s.stats = { days: {}, totalExercises: 0, totalCorrect: 0, totalMs: 0, units: {} };
      s.learnedOrder = [];
      s.lastTopic = null;
      s.exam = null;
      s.mock = { active: null, history: [] };
      s.practice = null;
      s.adapt = emptyAdapt();
      const p = s.profile;
      resetFormats(p);
      if (!p.locks.modality) p.effective = { ...p.declared };
      p.primary = rankModalities(p.effective)[0];
      core.endSessions();
      core.log('reset-progress');
    });
    void resetClock(core);
  }

  async exportBackup(): Promise<string> {
    const at = this.core.time();
    const code = await encodeBackup(this.core.state, at);
    this.core.mutate((s) => {
      s.lastBackupAt = at;
    });
    return code;
  }

  async previewBackup(code: string): Promise<BackupPreview> {
    const r = await decodeBackup(code, this.core.deps.now());
    if (!r.ok) return { ok: false, message: r.message };
    return {
      ok: true,
      backup: r.summary as BackupSummaryView,
      current: summarizeState(this.core.state) as BackupSummaryView,
    };
  }

  importBackup(code: string): Promise<{ ok: true } | { ok: false; message: string }> {
    return importBackup(this.core, code);
  }

  flush(): Promise<void> {
    return this.core.flush();
  }
}

/** Alias conservado por compatibilidad: `tick` ya forma parte de `Engine`. */
export type EngineWithTick = Engine;

/**
 * Salida de un avance ilegible: aparta los textos dañados y empieza de nuevo, o restaura `code`. Si el código no es
 * válido no se escribe nada.
 */
export async function recoverDamaged(deps: EngineDeps, code: string | null): Promise<{ ok: true; engine: Engine } | { ok: false; message: string }> {
  if (code !== null) {
    const r = await decodeBackup(code, deps.now());
    if (!r.ok) return { ok: false, message: r.message };
  }
  await keepDamaged(deps.storage);
  const engine = new EngineImpl(await EngineCore.create(deps, { overDamaged: true }));
  if (code !== null) {
    const r = await engine.importBackup(code);
    if (!r.ok) return r;
  }
  await engine.flush();
  return { ok: true, engine };
}

/** Crea el motor: carga y verifica el estado guardado. Lanza `DamagedSaveError` si hay avance y no se puede leer. */
export async function createEngine(deps: EngineDeps): Promise<Engine> {
  const core = await EngineCore.create(deps);
  return new EngineImpl(core);
}
