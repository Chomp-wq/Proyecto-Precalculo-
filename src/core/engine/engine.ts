/** Fachada del motor de aprendizaje: `createEngine`. */
import type { CourseId, Modality } from '@/core/types';
import { MODALITIES, type StyleResult } from '@/curriculum/styleTest';
import { EngineCore } from './core';
import { decodeBackup, encodeBackup, summarizeState } from './backup';
import { buildPlan } from './lesson';
import { activeMistakes } from './mistakes';
import { DAILY_GOAL_KEY, readDailyGoal } from './plan';
import { applyVote, fixModality, rankModalities, recomputeEffective } from './profile';
import { CheckSession, PlacementSession } from './quiz';
import { ReviewSessionImpl } from './review';
import { dueReviews, getSnapshot, topicInfo } from './snapshot';
import { emptyPlacement, emptyProfile, type EngineState } from './state';
import { TopicSessionImpl } from './topicSession';
import type {
  BackupPreview,
  BackupSummaryView,
  DailyGoal,
  Engine,
  EngineDeps,
  EngineSnapshot,
  LessonPlan,
  LessonUsage,
  LogEntry,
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
      p.arms = emptyProfile().arms;
      p.locks = { modality: false, approach: false, pacing: false };
      p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
      p.usage = {};
      p.outcomes = {};
      p.primary = rankModalities(p.effective)[0];
      this.core.log('style-set', undefined, { primary: p.primary });
    });
  }

  setGoal(courses: CourseId[]): void {
    if (!courses.length) throw new EngineError('no-goal', 'La meta necesita al menos un curso.');
    this.core.mutate((s) => {
      const changed = !s.goal || [...s.goal].sort().join() !== [...courses].sort().join();
      this.core.setGoalState(courses);
      if (changed && (s.placement.status === 'active' || s.placement.status === 'suspended')) s.placement = emptyPlacement();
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
    return buildPlan(id, this.core.state.profile, this.core.rec(id));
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
      this.core.recordStudyMs(total + (usage.examplesMs ?? 0));
      this.core.attributeTopic(id);
    });
  }

  rateBlock(id: string, modality: Modality, helpful: boolean): void {
    if (!this.core.graph.has(id)) return;
    this.core.mutate((s) => {
      applyVote(s.profile, modality, helpful);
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

  startReview(): Promise<ReviewSession> {
    return ReviewSessionImpl.open(this.core);
  }

  async startFixMistakes(): Promise<ReviewSession> {
    if (activeMistakes(this.core).length === 0) throw new EngineError('unavailable', 'No hay errores por corregir.');
    return ReviewSessionImpl.openFix(this.core);
  }

  setDailyGoal(goal: DailyGoal): void {
    const g = readDailyGoal(goal);
    this.core.mutate((s) => {
      s.settings[DAILY_GOAL_KEY] = g;
    });
  }

  startKnowledgeCheck(): Promise<QuizSession> {
    return CheckSession.open(this.core);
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
      if (dim === 'modality') recomputeEffective(s.profile);
    });
  }

  // PROVISIONAL: los implementa el agente del motor (docs/ADAPTACION.md).
  rateTopic(): void {}
  seeAdaptation(): void {}
  undoAdaptation(): void {}
  answerGoalHint(): void {}

  reportFocusLost(): void {
    this.core.active?.reportFocusLost();
  }

  reportMultiWindow(active: boolean): void {
    this.core.multiWindow = active;
    if (active) this.core.active?.reportFocusLost();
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
    core.mutate((s: EngineState) => {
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
      const p = s.profile;
      p.arms = emptyProfile().arms;
      p.usage = {};
      p.outcomes = {};
      p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
      p.observedTopics = 0;
      if (!p.locks.modality) p.effective = { ...p.declared };
      p.primary = rankModalities(p.effective)[0];
      core.active = null;
      core.log('reset-progress');
    });
  }

  exportBackup(): Promise<string> {
    return encodeBackup(this.core.state, this.core.deps.now());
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

  async importBackup(code: string): Promise<{ ok: true } | { ok: false; message: string }> {
    const r = await decodeBackup(code, this.core.deps.now());
    if (!r.ok) return { ok: false, message: r.message };
    this.core.replaceProgress(r.state);
    this.core.refreshAvailability();
    await this.core.flush();
    return { ok: true };
  }

  flush(): Promise<void> {
    return this.core.flush();
  }
}

/** Alias conservado por compatibilidad: `tick` ya forma parte de `Engine`. */
export type EngineWithTick = Engine;

/** Crea el motor: carga y verifica el estado guardado. */
export async function createEngine(deps: EngineDeps): Promise<Engine> {
  const core = await EngineCore.create(deps);
  return new EngineImpl(core);
}
