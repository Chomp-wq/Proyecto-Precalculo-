/**
 * Estado persistido del motor, valores por omisión y migraciones de esquema.
 */
import type { CourseId, ErrorKind, Level, Modality, ModalityWeights, StudentAnswer } from '@/core/types';
import type { PlacementResult } from './placement';
import type { AdaptationNotice, Approach, Area, ExamConfig, Feel, LogEntry, MockRecord, Pacing } from './types';

export const SCHEMA_VERSION = 2;
export const MODALITY_LIST: Modality[] = ['visual', 'auditory', 'reading', 'kinesthetic'];

export interface TopicRecord {
  /** Estado guardado; 'locked' y 'ready' se derivan del grafo. */
  s: 'none' | 'learning' | 'learned' | 'mastered' | 'review';
  p: number;
  streak: number;
  attempts: number;
  correct: number;
  learnedAt: number | null;
  lastPracticed: number | null;
  lastReview: number | null;
  /** Índice en la escalera de intervalos y duración actual (días). */
  stage: number;
  stability: number;
  due: number | null;
  reviews: number;
  lapses: number;
  consecLapses: number;
  suspect: boolean;
  /** El próximo dominio exige verificación de proceso. */
  verify: boolean;
  /** Veces que se cerró la sesión con 3 fallos seguidos. */
  failRounds: number;
  /** Fallos recientes (con decaimiento) para decidir el segundo ejemplo. */
  recentFails: number;
  sessions: number;
  /** Intentos y aciertos limpios por variante del ejercicio (para insistir en la que más se falla). */
  variants: Record<string, VariantStat>;
  /** Intervalo (días) del primer repaso al aprenderlo; base de «¿cómo se te hizo?». */
  firstDays: number;
  /** Última vez que se atoró (2 o más rondas de fallos): durante unas horas se propone otra cosa. */
  stuckAt: number | null;
}

export interface VariantStat {
  n: number;
  ok: number;
}

/** Variante de un tema donde se falló y que conviene corregir. */
export interface MistakeRec {
  topic: string;
  variant: string;
  /** Último fallo (ms). */
  at: number;
  fails: number;
  /** Aciertos limpios seguidos desde el último fallo; con 2 sale de la lista. */
  streak: number;
  /** Tipo de descuido del último fallo, si se reconoció. */
  kind?: ErrorKind;
}

export interface Usage {
  ms: Partial<Record<Modality, number>>;
  steps?: { seen: number; total: number };
}

export interface Outcome {
  /** 0–1: calidad del resultado de práctica. */
  score: number;
  firstOk: boolean;
  fast: boolean;
  exercises: number;
  failed: boolean;
  /** Proporción de ejercicios acertados a la primera y lo que se esperaba antes de practicar. */
  result?: number;
  expected?: number;
}

/** Suma de diferencias «resultado − esperado» (`d`) y observaciones (`n`) por formato. */
export type FormatEvidence = Record<Modality, { d: number; n: number }>;

export const emptyFormats = (): FormatEvidence => ({
  visual: { d: 0, n: 0 },
  auditory: { d: 0, n: 0 },
  reading: { d: 0, n: 0 },
  kinesthetic: { d: 0, n: 0 },
});

export interface HabitRec {
  /** Peso actual: sube con cada error y baja con los aciertos limpios. */
  w: number;
  count: number;
  topics: string[];
  /** Número de ejercicio de las últimas apariciones (tendencia). */
  seen: number[];
  active: boolean;
}

export interface NoticeRec extends AdaptationNotice {
  /** Valor anterior, para deshacer. */
  prev?: string;
  area?: Area;
}

export interface AdaptState {
  memory: { lnk: number; n: number; ok: number; noticed: boolean };
  pace: { mean: number; n: number; noticed: boolean };
  habits: Partial<Record<ErrorKind, HabitRec>>;
  notices: NoticeRec[];
  seq: number;
  lastNotice: Partial<Record<AdaptationNotice['kind'], number>>;
  /** Últimas respuestas a «¿cómo se te hizo?» (máx. 8). */
  feels: { topic: string; feel: Feel }[];
  /** Acierto reciente (media móvil), para explorar más cuando anda flojo. */
  recent: number;
  goalHintAt: number | null;
}

export const emptyAdapt = (): AdaptState => ({
  memory: { lnk: 0, n: 0, ok: 0, noticed: false },
  pace: { mean: 0, n: 0, noticed: false },
  habits: {},
  notices: [],
  seq: 0,
  lastNotice: {},
  feels: [],
  recent: 0.7,
  goalHintAt: null,
});

export interface ProfileState {
  hasStyle: boolean;
  declared: ModalityWeights;
  effective: ModalityWeights;
  approach: Approach;
  pacing: Pacing;
  arms: Record<Modality, { s: number; f: number }>;
  primary: Modality;
  locks: { modality: boolean; approach: boolean; pacing: boolean };
  approachSignals: { fastNoTheory: number; failNoTheory: number };
  observedTopics: number;
  usage: Record<string, Usage>;
  outcomes: Record<string, Outcome>;
  fx: FormatEvidence;
  areaFx: Partial<Record<Area, FormatEvidence>>;
  /** Formato propio de un área cuando difiere del general. */
  areaPrimary: Partial<Record<Area, Modality>>;
  areaLocks: Partial<Record<Area, boolean>>;
  /** `observedTopics` en el último cambio de principal (periodo de calma). */
  lastSwitch: number | null;
  stepSignals: boolean[];
}

export interface QuizItem {
  topic: string;
  seed: number;
  /** Origen de la pregunta en una comprobación. */
  src: 'learned' | 'mastered' | 'ready' | 'suspect' | 'due' | 'fix';
  /** Variante forzada (sesión «Corrige tus errores»). */
  variant?: string;
  result: 'pending' | 'correct' | 'wrong' | 'skip' | 'held';
}

export interface QuizState {
  items: QuizItem[];
  cur: number;
  voids: number;
  suspendedUntil: number | null;
  startedAt: number;
  /** El «casi» del ejercicio actual ya se gastó. */
  retried: boolean;
  /** La app se ocultó con la pregunta pendiente: al reabrir sale con otros números. */
  reseed?: boolean;
  /** Cuenta acumulada de un repaso (sobrevive a salir y volver). */
  tally?: ReviewTally;
}

export interface ReviewTally {
  correct: number;
  lapsed: number;
  toReview: string[];
  promoted: string[];
  /** Prerrequisitos reforzados, sin repetir. */
  implicit: string[];
  fixed: string[];
  uncredited: number;
}

export interface PlacementPersist {
  status: 'none' | 'active' | 'suspended' | 'done' | 'skipped';
  asked: number[];
  results: PlacementResult[];
  cur: { topic: number; seed: number } | null;
  voids: number;
  suspendedUntil: number | null;
  /** Semilla de cada pregunta contestada (para revisarlas al final). Las evaluaciones viejas no la traen. */
  seeds?: number[];
  /** Ver `QuizState`. */
  retried?: boolean;
  reseed?: boolean;
}

/** Simulacro a medias: se guarda completo para poder retomarlo. */
export interface MockState {
  units: string[];
  /**
   * `seen`: ya se mostró con esos números; si queda sin contestar y se sale de la app, cambia.
   * `locked`: se salió de la app ya contestada: la respuesta no se cambia (los simulacros anteriores no lo traen).
   */
  items: { topic: string; seed: number; level: Level; variant?: string; answer: StudentAnswer | null; seen?: boolean; locked?: boolean }[];
  cur: number;
  startedAt: number;
  /** Hora límite (hora de confianza), o null sin reloj. */
  endsAt: number | null;
  minutes: number | null;
  voids: number;
}

/** Práctica de un tema a medias: sobrevive a que Android cierre la app. El ejercicio abierto se cambia por uno de la misma variante. */
export interface PracticePersist {
  topic: string;
  at: number;
  /** Lo que la sesión necesita para continuar; lo define `topicSession.ts`. */
  data: Record<string, unknown>;
}

export interface DayRecord {
  minutes: number;
  exercises: number;
  correct: number;
  /** Temas nuevos aprendidos ese día (no cuenta los dominados por la evaluación inicial). */
  learned?: number;
}

export interface EngineState {
  v: number;
  /** Contador de generaciones guardadas. */
  seq: number;
  installedAt: number;
  pledgeAt: number | null;
  goal: CourseId[] | null;
  placement: PlacementPersist;
  topics: Record<string, TopicRecord>;
  profile: ProfileState;
  integrity: { trust: number; voids: number; fastFlags: number; verifyPassed: number; verifyFailed: number };
  check: {
    learnedSince: number;
    sinceAt: number | null;
    lastAt: number | null;
    forced: boolean;
    active: QuizState | null;
  };
  /** `day`/`count`: repasos hechos hoy (tope diario). */
  review: { active: QuizState | null; day: number; count: number };
  /** Variantes falladas pendientes de corregir (tope y caducidad). */
  mistakes: MistakeRec[];
  stats: {
    days: Record<string, DayRecord>;
    totalExercises: number;
    totalCorrect: number;
    totalMs: number;
    /** Ejercicios y aciertos acumulados por unidad (para puntos fuertes y por reforzar). */
    units: Record<string, { n: number; ok: number }>;
  };
  notes: Record<string, string>;
  settings: Record<string, unknown>;
  clock: { lastNow: number; anomalyLogged: boolean };
  lastTopic: string | null;
  /** Orden en que se aprendieron los temas (para el formulario). */
  learnedOrder: string[];
  log: LogEntry[];
  adapt: AdaptState;
  exam: (ExamConfig & { createdAt: number }) | null;
  mock: { active: MockState | null; history: MockRecord[] };
  practice: PracticePersist | null;
  lastBackupAt: number | null;
  /**
   * Cuenta de resultados de este dispositivo (fallos, comprobaciones, repasos). Un respaldo guarda el número que llevaba:
   * si al restaurarlo aquí la cuenta es mayor, hubo resultados posteriores. No depende del reloj y no viaja como avance.
   * `review`: temas mandados a reaprender que no se han recuperado (sobrevive a un reinicio).
   */
  ledger: { n: number; failed: Record<string, number>; review: Record<string, true> };
}

export const EMPTY_WEIGHTS = (): ModalityWeights => ({ visual: 0.25, auditory: 0.25, reading: 0.25, kinesthetic: 0.25 });

export function emptyTopic(): TopicRecord {
  return {
    s: 'none',
    p: 0.3,
    streak: 0,
    attempts: 0,
    correct: 0,
    learnedAt: null,
    lastPracticed: null,
    lastReview: null,
    stage: 0,
    stability: 0,
    due: null,
    reviews: 0,
    lapses: 0,
    consecLapses: 0,
    suspect: false,
    verify: false,
    failRounds: 0,
    recentFails: 0,
    sessions: 0,
    variants: {},
    firstDays: 0,
    stuckAt: null,
  };
}

export function emptyProfile(): ProfileState {
  return {
    hasStyle: false,
    declared: EMPTY_WEIGHTS(),
    effective: EMPTY_WEIGHTS(),
    approach: 'balanced',
    pacing: 'sequential',
    arms: { visual: { s: 0, f: 0 }, auditory: { s: 0, f: 0 }, reading: { s: 0, f: 0 }, kinesthetic: { s: 0, f: 0 } },
    primary: 'visual',
    locks: { modality: false, approach: false, pacing: false },
    approachSignals: { fastNoTheory: 0, failNoTheory: 0 },
    observedTopics: 0,
    usage: {},
    outcomes: {},
    fx: emptyFormats(),
    areaFx: {},
    areaPrimary: {},
    areaLocks: {},
    lastSwitch: null,
    stepSignals: [],
  };
}

export function emptyPlacement(): PlacementPersist {
  return { status: 'none', asked: [], results: [], cur: null, voids: 0, suspendedUntil: null };
}

export function initialState(now: number): EngineState {
  return {
    v: SCHEMA_VERSION,
    seq: 0,
    installedAt: now,
    pledgeAt: null,
    goal: null,
    placement: emptyPlacement(),
    topics: {},
    profile: emptyProfile(),
    integrity: { trust: 100, voids: 0, fastFlags: 0, verifyPassed: 0, verifyFailed: 0 },
    check: { learnedSince: 0, sinceAt: null, lastAt: null, forced: false, active: null },
    review: { active: null, day: 0, count: 0 },
    mistakes: [],
    stats: { days: {}, totalExercises: 0, totalCorrect: 0, totalMs: 0, units: {} },
    notes: {},
    settings: {},
    clock: { lastNow: now, anomalyLogged: false },
    lastTopic: null,
    learnedOrder: [],
    log: [],
    adapt: emptyAdapt(),
    exam: null,
    mock: { active: null, history: [] },
    practice: null,
    lastBackupAt: null,
    ledger: { n: 0, failed: {}, review: {} },
  };
}

/** Migraciones: cada una lleva el estado de la versión `n` a `n + 1`. */
const MIGRATIONS: Record<number, (s: Record<string, unknown>) => Record<string, unknown>> = {
  // 0 → 1: versión previa a la firma; solo faltaban `learnedOrder` y `clock`.
  0: (s) => ({ ...s, v: 1, learnedOrder: s.learnedOrder ?? [], clock: s.clock ?? { lastNow: 0, anomalyLogged: false } }),
  // 1 → 2 (app 2.0): variantes por tema, errores por corregir, tope diario de repasos y fallos por unidad.
  // Los campos nuevos se completan con sus valores por omisión en `normalizeState`.
  1: (s) => ({ ...s, v: 2 }),
};

function merge<T extends object>(base: T, raw: unknown): T {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const b = out[k];
    if (b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(b).length > 0) {
      out[k] = merge(b as object, v);
    } else if (v !== undefined) out[k] = v;
  }
  return out as T;
}

/** Migra y completa un estado leído del disco (tolera campos que falten). */
export function normalizeState(raw: unknown, now: number): EngineState {
  let s = (raw && typeof raw === 'object' ? { ...(raw as Record<string, unknown>) } : {}) as Record<string, unknown>;
  let v = typeof s.v === 'number' ? s.v : 0;
  while (v < SCHEMA_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) break;
    s = m(s);
    v = typeof s.v === 'number' ? s.v : v + 1;
  }
  const base = initialState(now);
  const st = merge(base, s);
  st.v = SCHEMA_VERSION;
  // Los registros de tema se completan uno a uno.
  const topics: Record<string, TopicRecord> = {};
  for (const [id, rec] of Object.entries((s.topics ?? {}) as Record<string, unknown>)) topics[id] = merge(emptyTopic(), rec);
  st.topics = topics;
  st.profile = merge(emptyProfile(), s.profile);
  st.mistakes = Array.isArray(s.mistakes) ? (s.mistakes as MistakeRec[]).filter((m) => m && typeof m.topic === 'string' && typeof m.variant === 'string') : [];
  st.adapt = merge(emptyAdapt(), s.adapt);
  st.adapt.notices = Array.isArray(st.adapt.notices) ? st.adapt.notices.filter((n) => n && typeof n.id === 'string').slice(0, 12) : [];
  st.adapt.feels = Array.isArray(st.adapt.feels) ? st.adapt.feels.slice(-8) : [];
  st.notes = { ...((s.notes as Record<string, string>) ?? {}) };
  st.settings = { ...((s.settings as Record<string, unknown>) ?? {}) };
  st.log = Array.isArray(s.log) ? (s.log as LogEntry[]).slice(-500) : [];
  st.learnedOrder = Array.isArray(s.learnedOrder) ? (s.learnedOrder as string[]) : [];
  if (st.clock.lastNow === 0) st.clock.lastNow = now;
  return st;
}
