/**
 * Núcleo compartido del motor: estado, persistencia, reloj, confianza y transiciones
 * de estado de los temas. Las sesiones y la fachada se apoyan en esta clase.
 */
import type { CheckResult, ErrorKind, Level, Problem, StudentAnswer, TopicContent } from '@/core/types';
import { UNIT_BY_ID, TOPIC_BY_ID } from '@/curriculum/curriculum';
import { curriculumGraph, type KnowledgeGraph } from './graph';
import { DAY_MS, scheduleFirst } from './srs';
import { areaOfTopic } from './areas';
import { memoryFactor } from './memory';
import { canNotify, noteFactors, noteHabit, noteProfileChanges } from './notices';
import { notePace } from './pace';
import { isDamaged, SignedStore } from './persistence';
import { checkThresholds, clampTrust, trustLevel, TRUST_DELTA } from './integrity';
import { normalizeState, initialState, emptyTopic, type EngineState, type Outcome, type TopicRecord } from './state';
import { attributeOutcome, type ChangeGate } from './profile';
import { parseUndo, UNDO_KEY, type UndoRecord } from './safety';
import type { EngineDeps, EngineSnapshot, KnowledgeCheckStatus, LogEntry, TopicStatus, TrustLevel } from './types';
import type { CourseId } from '@/core/types';

/** Retroceso del reloj tolerado (ajustes automáticos de hora). */
const CLOCK_TOLERANCE_MS = 5 * 60_000;
const LOG_LIMIT = 500;
const MAX_EXERCISE_MS = 10 * 60_000;
const DEVICE_SETTINGS = ['a11y', 'reminder'];

/** Hay avance escrito pero no se puede leer: el motor no arranca ni escribe (ver `recoverDamaged`). */
export class DamagedSaveError extends Error {
  constructor() {
    super('No pudimos leer el avance guardado.');
    this.name = 'DamagedSaveError';
  }
}

export interface ActiveRun {
  reportFocusLost(): void;
}

export class EngineCore {
  readonly graph: KnowledgeGraph = curriculumGraph();
  state!: EngineState;
  version = 0;
  clockAnomaly = false;
  multiWindow = false;
  active: ActiveRun | null = null;
  /** Cambia al restaurar o reiniciar: las sesiones abiertas antes ya no escriben nada. */
  epoch = 0;
  /** Sesión de práctica que se está guardando en `state.practice`. */
  practice: { readonly topicId: string } | null = null;
  /** Se está corrigiendo el reloj: durante ese rato un «retroceso» es lo esperado. */
  fixingClock = false;
  /** Cuántas veces se corrigió: lo que una sesión recuerde de la hora anterior ya no vale. */
  clockFixes = 0;
  undo: UndoRecord | null = null;
  undoWrite: Promise<unknown> = Promise.resolve();
  snapCache: { snap: EngineSnapshot; validUntil: number } | null = null;
  private listeners = new Set<() => void>();
  private contentCache = new Map<string, Promise<TopicContent>>();
  private store!: SignedStore;
  /** Disponibilidad por índice y grafo efectivo (los temas sin contenido son transparentes). */
  avail: boolean[] = [];
  effPrereqs: number[][] = [];
  effDependents: number[][] = [];
  private failed = new Set<string>();
  private scopeCache: { key: string; scope: Set<number>; dist: Map<number, number> } | null = null;

  constructor(readonly deps: EngineDeps) {}

  /** Carga el estado guardado, verifica la firma y aplica las reglas de recuperación. */
  static async create(deps: EngineDeps, opts: { overDamaged?: boolean } = {}): Promise<EngineCore> {
    if (!opts.overDamaged && (await isDamaged(deps.storage))) throw new DamagedSaveError();
    const core = new EngineCore(deps);
    const makeSalt = () => {
      let s = '';
      for (let i = 0; i < 16; i++) s += Math.floor(deps.entropy() * 256).toString(16).padStart(2, '0');
      return s;
    };
    const { salt } = await SignedStore.loadSalt(deps.storage, makeSalt);
    core.store = new SignedStore(deps.storage, salt);
    const loaded = await core.store.load();
    const now = deps.now();
    core.state = loaded.data ? normalizeState(loaded.data, now) : initialState(now);
    core.state.seq = Math.max(core.state.seq, loaded.gen);
    core.store.onError = () => {
      core.log('storage-error');
      core.notify();
    };
    core.store.onRecover = () => core.notify();
    core.undo = parseUndo(await deps.storage.get(UNDO_KEY));
    if (loaded.status === 'restored') {
      core.log('tamper-restored');
      core.addTrust(TRUST_DELTA.tamper, 'tamper');
    } else if (loaded.status === 'unsigned') {
      // Sin ninguna generación válida: se conserva el progreso pero se exige comprobar lo dominado.
      core.log('tamper-unsigned');
      core.addTrust(TRUST_DELTA.tamper, 'tamper');
      for (const r of Object.values(core.state.topics)) if (r.s === 'learned' || r.s === 'mastered') r.suspect = true;
      core.state.check.forced = true;
    }
    core.refreshAvailability();
    core.time(); // detecta retroceso del reloj desde el último valor guardado
    if (loaded.status !== 'ok') core.commit();
    return core;
  }

  /* ------------------------------ disponibilidad --------------------------- */

  /** Recalcula qué temas tienen contenido y el grafo efectivo; devuelve true si algo cambió. */
  refreshAvailability(): boolean {
    const g = this.graph;
    const has = this.deps.content.hasTopic?.bind(this.deps.content);
    const next = g.ids.map((id) => !this.failed.has(id) && (has ? has(id) : true));
    const changed = next.length !== this.avail.length || next.some((v, i) => v !== this.avail[i]);
    if (!changed) return false;
    this.avail = next;
    const eff: number[][] = new Array(g.size);
    for (const i of g.topo) {
      const set = new Set<number>();
      for (const p of g.prereqs[i]) {
        if (next[p]) set.add(p);
        else for (const q of eff[p]) set.add(q);
      }
      eff[i] = [...set];
    }
    this.effPrereqs = eff;
    this.effDependents = g.ids.map(() => [] as number[]);
    eff.forEach((ps, i) => ps.forEach((p) => this.effDependents[p].push(i)));
    this.scopeCache = null;
    this.snapCache = null;
    this.version++;
    return true;
  }

  isAvailable(id: string): boolean {
    return this.avail[this.graph.idx(id)];
  }

  /** Un tema que se creía disponible falló al cargar: se trata como no disponible. */
  markUnavailable(id: string): void {
    this.failed.add(id);
    this.log('content-unavailable', id);
    this.refreshAvailability();
  }

  /* --------------------------------- tiempo -------------------------------- */

  /** Hora efectiva: nunca retrocede. Si el reloj de pared va atrás se marca la anomalía. */
  time(): number {
    const clock = this.state.clock;
    if (this.fixingClock) return clock.lastNow;
    const wall = this.deps.now();
    if (wall + CLOCK_TOLERANCE_MS < clock.lastNow) {
      this.clockAnomaly = true;
      if (!clock.anomalyLogged) {
        clock.anomalyLogged = true;
        this.log('clock-back', undefined, { wall, last: clock.lastNow });
        this.state.integrity.trust = clampTrust(this.state.integrity.trust + TRUST_DELTA.clockBack);
      }
      return clock.lastNow;
    }
    this.clockAnomaly = false;
    clock.anomalyLogged = false;
    if (wall > clock.lastNow) clock.lastNow = wall;
    return Math.max(wall, clock.lastNow);
  }

  /** Cuánto va adelantada la app respecto a la fecha del teléfono (ms). */
  aheadMs(): number {
    return this.time() - (this.deps.now() - (this.deps.clockSkew?.() ?? 0));
  }

  get storageFailing(): boolean {
    return this.store.failing;
  }

  /** Día local (entero de días desde 1970). */
  dayKey(t: number): number {
    const off = new Date(t).getTimezoneOffset() * 60_000;
    return Math.floor((t - off) / DAY_MS);
  }

  /** Sustituye el avance por el de un respaldo; conserva lo propio del dispositivo (reloj, registro, generación y confianza). */
  replaceProgress(next: EngineState, opts: { exactSettings?: boolean } = {}): void {
    const cur = this.state;
    const keepTrust = Math.min(cur.integrity.trust, next.integrity.trust);
    next.seq = cur.seq;
    next.clock = cur.clock;
    next.log = cur.log;
    next.ledger = cur.ledger;
    next.lastBackupAt = cur.lastBackupAt;
    next.installedAt = cur.installedAt;
    next.pledgeAt = cur.pledgeAt ?? next.pledgeAt;
    next.integrity = { ...next.integrity, trust: keepTrust };
    next.clock.lastNow = Math.max(cur.clock.lastNow, this.deps.now());
    // Ajustes del aparato: si el respaldo no los trae, se quedan los que hay (al deshacer vuelven tal como estaban).
    if (!opts.exactSettings) for (const k of DEVICE_SETTINGS) if (next.settings[k] === undefined && cur.settings[k] !== undefined) next.settings[k] = cur.settings[k];
    this.state = next;
    this.endSessions();
    this.log('backup-imported', undefined, { learned: Object.values(next.topics).filter((r) => r.s === 'learned' || r.s === 'mastered').length });
    this.commit();
  }

  /** Deja sin efecto las sesiones abiertas. */
  endSessions(): void {
    this.epoch += 1;
    this.active = null;
    this.practice = null;
    this.scopeCache = null;
    this.snapCache = null;
  }

  /** Anota un resultado (ver `EngineState.ledger`); `failed`: tema que se falló. */
  noteResult(failed?: string): void {
    const l = this.state.ledger;
    l.n += 1;
    if (failed) l.failed[failed] = l.n;
  }

  /* ------------------------------ observabilidad --------------------------- */

  subscribe(l: () => void): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** Avisa a los suscriptores sin guardar (p. ej. cambió el estado del guardado). */
  notify(): void {
    this.version++;
    this.snapCache = null;
    for (const l of [...this.listeners]) l();
  }

  /** Marca el estado como cambiado: invalida la instantánea, guarda y avisa. */
  commit(): void {
    this.version++;
    this.snapCache = null;
    this.store.save(() => {
      this.state.seq += 1;
      return { gen: this.state.seq, data: JSON.stringify(this.state) };
    });
    for (const l of [...this.listeners]) l();
  }

  mutate<T>(fn: (s: EngineState) => T): T {
    const r = fn(this.state);
    this.commit();
    return r;
  }

  async flush(): Promise<void> {
    await this.undoWrite;
    await this.store.flush();
  }

  async wipeStorage(): Promise<void> {
    await this.store.wipe();
  }

  log(type: string, topicId?: string, data?: LogEntry['data']): void {
    const e: LogEntry = { t: this.deps.now(), type };
    if (topicId) e.topicId = topicId;
    if (data) e.data = data;
    const log = this.state.log;
    log.push(e);
    if (log.length > LOG_LIMIT) log.splice(0, log.length - LOG_LIMIT);
  }

  /* --------------------------------- contenido ----------------------------- */

  content(id: string): Promise<TopicContent> {
    let p = this.contentCache.get(id);
    if (!p) {
      p = this.deps.content.loadTopic(id);
      this.contentCache.set(id, p);
      p.catch(() => this.contentCache.delete(id));
    }
    return p;
  }

  seed(): number {
    return Math.floor(this.deps.entropy() * 0x7fffffff);
  }

  generate(c: TopicContent, seed: number, level: Level, variant?: string): Problem {
    return c.generate(this.deps.createRng(seed), variant ? { level, variant } : { level });
  }

  /**
   * Verifica una respuesta con `checkProblem` (con diagnóstico del error) si se inyectó. Las evaluaciones usan el
   * mismo criterio, pero nunca muestran el diagnóstico (ver `gradeSilently`).
   */
  checkProblem(problem: Problem, answer: StudentAnswer): CheckResult {
    return this.deps.checkProblem ? this.deps.checkProblem(problem, answer) : this.deps.check(problem.answer, answer);
  }

  /* ---------------------------------- temas -------------------------------- */

  /** Registro de solo lectura (valores por omisión si el tema no se ha tocado). */
  rec(id: string): TopicRecord {
    return this.state.topics[id] ?? emptyTopic();
  }

  /** Registro para escribir (se crea si no existe). */
  recW(id: string): TopicRecord {
    if (!this.graph.has(id)) throw new Error(`Tema desconocido: ${id}`);
    return (this.state.topics[id] ??= emptyTopic());
  }

  prereqsOk(i: number): boolean {
    const t = this.state.topics;
    for (const p of this.effPrereqs[i]) {
      const s = t[this.graph.ids[p]]?.s;
      if (s !== 'learned' && s !== 'mastered') return false;
    }
    return true;
  }

  statusOfIdx(i: number): TopicStatus {
    if (!this.avail[i]) return 'locked';
    const s = this.state.topics[this.graph.ids[i]]?.s ?? 'none';
    if (s === 'learned' || s === 'mastered' || s === 'review') return s;
    if (!this.prereqsOk(i)) return 'locked';
    return s === 'learning' ? 'learning' : 'ready';
  }

  statusOf(id: string): TopicStatus {
    return this.statusOfIdx(this.graph.idx(id));
  }

  /** Alcance de la meta (todo el currículo si aún no hay meta). */
  scope(): { scope: Set<number>; dist: Map<number, number> } {
    const goal = this.state.goal;
    const key = goal ? [...goal].sort().join(',') : '*';
    if (this.scopeCache?.key === key) return this.scopeCache;
    const full = goal ? this.graph.scopeOf(goal) : new Set(this.graph.ids.map((_, i) => i));
    const dist = goal ? this.graph.goalDistance(goal, full) : new Map([...full].map((i) => [i, 0]));
    const scope = new Set([...full].filter((i) => this.avail[i]));
    this.scopeCache = { key, scope, dist };
    return this.scopeCache;
  }

  invalidateScope(): void {
    this.scopeCache = null;
  }

  setGoalState(goal: CourseId[]): void {
    this.state.goal = [...goal];
    this.scopeCache = null;
  }

  unitOf(id: string): string {
    return TOPIC_BY_ID.get(id)!.unit;
  }

  courseOfUnit(unit: string): CourseId {
    return UNIT_BY_ID.get(unit)!.course;
  }

  /** Transición a 'aprendido' (tema nuevo o reaprendido). */
  learn(id: string, opts: { fast?: boolean; discovered?: boolean; smooth?: boolean } = {}): void {
    const r = this.recW(id);
    const t = this.time();
    const fresh = r.s !== 'review' && r.s !== 'learned' && r.s !== 'mastered';
    const wasReview = r.s === 'review';
    r.s = 'learned';
    r.p = Math.max(r.p, 0.85);
    r.suspect = false;
    r.failRounds = 0;
    r.recentFails = 0;
    r.streak = 0;
    if (fresh) {
      r.learnedAt = t;
      this.state.learnedOrder.push(id);
      const day = (this.state.stats.days[String(this.dayKey(t))] ??= { minutes: 0, exercises: 0, correct: 0 });
      day.learned = (day.learned ?? 0) + 1;
      if (!opts.discovered) {
        const c = this.state.check;
        c.learnedSince += 1;
        c.sinceAt ??= t;
      }
    }
    if (wasReview) {
      r.stage = 0;
      r.stability = 1;
      r.consecLapses = 0;
    }
    r.stuckAt = null;
    delete this.state.ledger.review[id];
    // Primer repaso: 3 días si salió con soltura, 1 si costó.
    scheduleFirst(r, t, 0, memoryFactor(this.state), opts.smooth && !wasReview ? 3 : 1);
    r.firstDays = r.stability;
    this.log('learned', id, { fast: !!opts.fast, relearn: wasReview });
  }

  toReview(id: string, why: string): void {
    const r = this.recW(id);
    r.s = 'review';
    r.streak = 0;
    r.consecLapses = 0;
    r.p = Math.min(r.p, 0.4);
    r.due = null;
    this.state.ledger.review[id] = true;
    this.log('to-review', id, { why });
  }

  /* --------------------------------- confianza ----------------------------- */

  trust(): number {
    return this.state.integrity.trust;
  }

  level(): TrustLevel {
    return trustLevel(this.state.integrity.trust);
  }

  addTrust(delta: number, reason: string, topicId?: string): void {
    const i = this.state.integrity;
    const before = i.trust;
    i.trust = clampTrust(i.trust + delta);
    if (Math.abs(delta) >= 1 && i.trust !== before) this.log('trust', topicId, { reason, delta, trust: i.trust });
  }

  /* ---------------------------- comprobación de conocimiento --------------- */

  knowledgeCheckStatus(): KnowledgeCheckStatus {
    const c = this.state.check;
    const th = checkThresholds(this.level());
    const t = this.time();
    const daysSince = c.sinceAt !== null && !this.clockAnomaly ? Math.floor((t - c.sinceAt) / DAY_MS) : 0;
    let reason: KnowledgeCheckStatus['reason'] = null;
    // Sin nada que preguntar no se pide (ni se pierde la cuenta): quedaría una puerta imposible de abrir.
    if (!c.active && !this.hasCheckable()) reason = null;
    else if (c.forced) reason = 'tamper';
    else if (c.learnedSince >= th.learned) reason = 'learned-count';
    else if (c.learnedSince >= th.minForDays && daysSince >= th.days) reason = 'days';
    return {
      due: reason !== null,
      mandatory: reason !== null,
      reason,
      learnedSince: c.learnedSince,
      daysSince,
      inProgress: !!c.active,
    };
  }

  /** Hay algún tema aprendido o listo sobre el cual preguntar. */
  private hasCheckable(): boolean {
    for (const [id, r] of Object.entries(this.state.topics)) if ((r.s === 'learned' || r.s === 'mastered') && this.isAvailable(id)) return true;
    for (const i of this.scope().scope) if (this.statusOfIdx(i) === 'ready') return true;
    return false;
  }

  /* ---------------------------------- estadística -------------------------- */

  recordExercise(correct: boolean, ms: number, topicId?: string): void {
    const t = this.time();
    const key = String(this.dayKey(t));
    const d = (this.state.stats.days[key] ??= { minutes: 0, exercises: 0, correct: 0 });
    const m = Math.min(Math.max(ms, 0), MAX_EXERCISE_MS);
    d.exercises += 1;
    this.state.adapt.recent += 0.1 * ((correct ? 1 : 0) - this.state.adapt.recent);
    if (correct) d.correct += 1;
    d.minutes += m / 60_000;
    const s = this.state.stats;
    s.totalExercises += 1;
    if (correct) s.totalCorrect += 1;
    s.totalMs += m;
    if (topicId && this.graph.has(topicId)) {
      const u = (s.units[this.unitOf(topicId)] ??= { n: 0, ok: 0 });
      u.n += 1;
      if (correct) u.ok += 1;
    }
    this.pruneDays();
  }

  recordStudyMs(ms: number): void {
    const key = String(this.dayKey(this.time()));
    const d = (this.state.stats.days[key] ??= { minutes: 0, exercises: 0, correct: 0 });
    d.minutes += Math.min(Math.max(ms, 0), MAX_EXERCISE_MS) / 60_000;
    this.state.stats.totalMs += Math.min(Math.max(ms, 0), MAX_EXERCISE_MS);
  }

  private pruneDays(): void {
    const days = this.state.stats.days;
    const keys = Object.keys(days);
    if (keys.length <= 120) return;
    keys.map(Number).sort((a, b) => a - b).slice(0, keys.length - 120).forEach((k) => delete days[String(k)]);
  }

  /** Inicializa 'learning' al empezar a practicar un tema disponible. */
  beginLearning(id: string): void {
    const r = this.recW(id);
    if (r.s === 'none') {
      r.s = 'learning';
      this.log('learning-start', id);
    }
    r.sessions += 1;
    r.lastPracticed ??= this.time();
    this.state.lastTopic = id;
  }

  /* ------------------------------ repasos del día --------------------------- */

  /** Repasos hechos hoy (el contador se reinicia al cambiar de día). */
  reviewedToday(): number {
    const rv = this.state.review;
    return rv.day === this.dayKey(this.time()) ? rv.count : 0;
  }

  countReview(): void {
    const rv = this.state.review;
    const d = this.dayKey(this.time());
    if (rv.day !== d) {
      rv.day = d;
      rv.count = 0;
    }
    rv.count += 1;
  }

  /** Anota un intento por variante del ejercicio (`ok`: acierto limpio, sin ayudas). */
  noteVariant(id: string, variant: string, ok: boolean): void {
    const r = this.recW(id);
    const v = (r.variants[variant] ??= { n: 0, ok: 0 });
    v.n += 1;
    if (ok) v.ok += 1;
  }

  /* ------------------------- adaptación del perfil -------------------------- */

  /** Registra el resultado de práctica de un tema; se atribuye cuando haya (o no) uso de bloques. */
  setOutcome(id: string, o: Outcome): void {
    this.state.profile.outcomes[id] = o;
  }

  /** Atribuye el resultado pendiente de un tema a los bloques que se usaron. */
  attributeTopic(id: string): void {
    const p = this.state.profile;
    const o = p.outcomes[id];
    if (!o) return;
    noteProfileChanges(this.state, this.time(), attributeOutcome(p, p.usage[id], o, areaOfTopic(id), this.gate));
    this.log('profile-update', id, { primary: p.primary, observed: p.observedTopics });
    delete p.outcomes[id];
    delete p.usage[id];
  }

  /** Un cambio se pospone si hace poco se avisó otro del mismo tipo: así no queda ninguno oculto. */
  gate: ChangeGate = (kind) => canNotify(this.state, kind, this.time());

  /**
   * Alimenta lo que se aprende de cada respuesta. `clean`: a la primera, sin pistas y no sospechosa
   * (cuenta para el ritmo y desgasta hábitos); `kind`: diagnóstico de un fallo o «casi».
   */
  noteAnswer(id: string, a: { clean?: boolean; kind?: ErrorKind; elapsed?: number; expected?: number }): void {
    const t = this.time();
    if (a.kind) noteHabit(this.state, t, id, a.kind);
    if (a.clean) {
      noteHabit(this.state, t, id, 'clean');
      notePace(this.state, a.elapsed ?? 0, a.expected ?? 0);
    }
    noteFactors(this.state, t);
  }

  attributeAllExcept(except?: string): void {
    for (const id of Object.keys(this.state.profile.outcomes)) if (id !== except) this.attributeTopic(id);
  }
}
