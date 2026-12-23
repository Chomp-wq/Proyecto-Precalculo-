/**
 * TIPOS PÚBLICOS DEL MOTOR DE APRENDIZAJE
 * ---------------------------------------------------------------------------
 * Contrato entre el motor (`core/engine`) y la interfaz. Lo externo (almacenamiento,
 * contenido, verificación de respuestas, RNG, relojes) se inyecta con `EngineDeps`.
 */
import type {
  AnswerSpec,
  CheckResult,
  CourseId,
  ErrorKind,
  Level,
  Modality,
  ModalityWeights,
  Problem,
  Rng,
  SimpleAnswer,
  SolutionStep,
  StudentAnswer,
  TopicContent,
  LearningProfile,
  ChoiceOption,
  Figure,
} from '@/core/types';
import type { StyleResult } from '@/curriculum/styleTest';

/* ------------------------------ dependencias ------------------------------ */

export interface StorageAdapter {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface ContentProvider {
  loadTopic(id: string): Promise<TopicContent>;
  /**
   * Opcional y síncrono: ¿existe el contenido del tema? Si no se define, todos los temas se consideran
   * disponibles. Un tema no disponible es «transparente» para el grafo y nunca se pregunta.
   */
  hasTopic?(id: string): boolean;
}

export interface EngineDeps {
  storage: StorageAdapter;
  content: ContentProvider;
  /** Verificador de respuestas (motor matemático). */
  check: (spec: AnswerSpec, answer: StudentAnswer) => CheckResult;
  /**
   * Opcional: como `check`, pero con diagnóstico del error (`message` específico en 'incorrect'). Se usa solo en
   * práctica y repaso; las evaluaciones nunca muestran mensajes. Sin él se usa `check(problem.answer, answer)`.
   */
  checkProblem?: (problem: Problem, answer: StudentAnswer) => CheckResult;
  /** Generador con semilla (kit de generadores). */
  createRng: (seed: number) => Rng;
  /** Reloj de pared (ms). */
  now: () => number;
  /** Reloj monótono (ms) para medir duraciones. */
  uptime: () => number;
  /** [0,1) para sembrar semillas nuevas. */
  entropy: () => number;
  /**
   * Opcional: cuánto va adelantada (ms) la hora de confianza respecto a la fecha del teléfono. Un valor grande y positivo
   * significa que la app se abrió alguna vez con la fecha adelantada. `resync` vuelve a tomar la fecha del teléfono.
   */
  clockSkew?: () => number;
  resync?: () => Promise<void>;
}

/* --------------------------------- estados -------------------------------- */

export type TopicStatus = 'locked' | 'ready' | 'learning' | 'learned' | 'mastered' | 'review';
export type TrustLevel = 'normal' | 'watch' | 'strict';
export type Approach = LearningProfile['approach'];
export type Pacing = LearningProfile['pacing'];

export interface TopicInfo {
  id: string;
  status: TopicStatus;
  /** Probabilidad de conocimiento estimada (0–1). */
  p: number;
  streak: number;
  attempts: number;
  correct: number;
  learnedAt: number | null;
  lastPracticed: number | null;
  /** Fecha (ms) del próximo repaso; null si aún no aplica. */
  due: number | null;
  /** Intervalo actual de repaso, en días. */
  stability: number;
  reviews: number;
  lapses: number;
  /** Hay dudas sobre este tema: la próxima comprobación lo incluirá. */
  suspect: boolean;
  /** Pertenece a la meta (o es prerrequisito de ella). */
  inGoal: boolean;
  /** false = sin contenido todavía («Próximamente»). */
  available: boolean;
}

export interface StatusCounts {
  locked: number;
  ready: number;
  learning: number;
  learned: number;
  mastered: number;
  review: number;
  /** Temas sin contenido (no cuentan en `total` ni en `pct`). */
  unavailable: number;
  total: number;
  /** % de avance: (aprendidos + dominados) / total, 0–100. */
  pct: number;
}

export interface UnitSummary {
  unit: string;
  counts: StatusCounts;
}

export interface CourseSummary {
  course: CourseId;
  counts: StatusCounts;
  units: UnitSummary[];
}

export interface IntegrityView {
  /** 0–100. La interfaz no debería mostrarlo como acusación. */
  trust: number;
  level: TrustLevel;
  /** El reloj del dispositivo retrocedió: no se concede crédito de repaso. */
  clockAnomaly: boolean;
}

export interface KnowledgeCheckStatus {
  due: boolean;
  /** Mientras sea true no se pueden empezar temas nuevos. */
  mandatory: boolean;
  reason: 'learned-count' | 'days' | 'tamper' | null;
  learnedSince: number;
  daysSince: number;
  inProgress: boolean;
}

export interface ModalityExplanation {
  modality: Modality;
  weight: number;
  rank: number;
  declared: number;
  /** Veces que se probó (fracciones de tema) y eficacia observada (0–1) o null si no hay datos. */
  observations: number;
  efficacy: number | null;
  /** Explicación en español de por qué se recomienda (o no) esta modalidad. */
  reason: string;
}

export interface ProfileView {
  hasStyle: boolean;
  declared: ModalityWeights;
  effective: ModalityWeights;
  approach: Approach;
  pacing: Pacing;
  primary: Modality;
  secondary: Modality;
  /** Dimensiones que el estudiante fijó a mano (la adaptación no las toca). */
  locked: { modality: boolean; approach: boolean; pacing: boolean };
  explanations: ModalityExplanation[];
}

export interface DayStat {
  /** Día local como entero (días desde 1970), y su fecha 'AAAA-MM-DD'. */
  day: number;
  date: string;
  minutes: number;
  exercises: number;
  correct: number;
}

export interface WeekStat {
  /** Último día de la semana (días desde 1970) y su fecha. */
  endDay: number;
  date: string;
  minutes: number;
  exercises: number;
  accuracy: number;
  activeDays: number;
}

export interface UnitStat {
  unit: string;
  n: number;
  /** 0–1. */
  accuracy: number;
}

export interface PaceView {
  /** Temas nuevos por semana según los últimos días (0 si aún no hay ritmo). */
  learnedPerWeek: number;
  /** Temas que faltan para completar la meta. */
  remaining: number;
  /** Días estimados para terminarla con ese ritmo; null si todavía no hay ritmo. */
  etaDays: number | null;
  windowDays: number;
}

export interface DailyGoal {
  kind: 'minutes' | 'exercises';
  n: number;
}

export interface DailyProgress {
  goal: DailyGoal;
  done: number;
  /** 0–1. */
  pct: number;
  reached: boolean;
}

/** Elemento de la lista «Hoy toca». */
export type PlanItem =
  | { kind: 'placement'; started: boolean }
  | { kind: 'check'; mandatory: boolean }
  /** `count`: repasos que tocan hoy (con tope diario); `total`: vencidos en total. */
  | { kind: 'review'; count: number; total: number; minutes: number }
  | { kind: 'fix'; count: number; minutes: number }
  /** `minutes`: duración estimada con el ritmo de la persona. */
  | { kind: 'topic'; topicId: string; resume: boolean; minutes: number }
  /** Conviene hacer un simulacro del examen que se acerca. */
  | { kind: 'mock'; name: string; daysLeft: number; minutes: number };

export interface MistakeItem {
  topic: string;
  variant: string;
  fails: number;
}

export interface StatsView {
  /** Días consecutivos con práctica (termina hoy o ayer), perdonando un día de gracia por semana. */
  streakDays: number;
  /** Día (desde 1970) perdonado dentro de la racha actual, si lo hay. */
  graceDay: number | null;
  /** Últimas 8 semanas, de la más antigua a la más reciente. */
  weeks: WeekStat[];
  /** Unidades con mejor desempeño y por reforzar (con suficientes ejercicios). */
  strongUnits: UnitStat[];
  weakUnits: UnitStat[];
  today: DayStat;
  /** Últimos 14 días, del más antiguo al más reciente. */
  days: DayStat[];
  totalExercises: number;
  totalCorrect: number;
  /** Precisión global 0–1 (0 si no hay ejercicios). */
  accuracy: number;
  totalMinutes: number;
}

export interface PlacementStatus {
  state: 'none' | 'active' | 'suspended' | 'done' | 'skipped';
  asked: number;
  max: number;
}

export interface EngineSnapshot {
  /** Aumenta con cada cambio; la identidad del objeto es estable entre cambios. */
  version: number;
  needsPledge: boolean;
  needsStyleTest: boolean;
  needsGoal: boolean;
  needsPlacement: boolean;
  goal: CourseId[];
  placement: PlacementStatus;
  courses: CourseSummary[];
  /** Avance sobre el alcance de la meta (cursos elegidos + prerrequisitos). */
  goalProgress: StatusCounts;
  /** Estado de cada tema del currículo. */
  status: Record<string, TopicStatus>;
  /** `available[id] === false`: el tema no tiene contenido («Próximamente»); su `status` es 'locked'. */
  available: Record<string, boolean>;
  /** Temas en curso, el más reciente primero (para «Continuar donde te quedaste»). */
  continueLearning: { id: string; lastActivity: number }[];
  /** Temas para trabajar, mejor primero: en curso, por reaprender y listos (dentro del alcance de la meta). */
  recommended: string[];
  next: string | null;
  /** Razón de `next` (null si no hay). */
  nextReason: NextReason | null;
  /** Lo que el sistema sabe de la persona y los cambios que hizo. */
  adapt: AdaptView;
  goalHint: GoalHint | null;
  /** Repasos que tocan hoy: los más urgentes, con tope diario. */
  dueReviews: string[];
  /** Vencidos en total (incluye los que pasan a otro día por el tope). */
  dueTotal: number;
  /** Hay una sesión de repaso empezada sin terminar (el Laboratorio se bloquea mientras tanto). */
  reviewInProgress: boolean;
  /** Temas que faltan en la sesión de repaso a medias (null si no hay). */
  reviewQueue: string[] | null;
  /** Errores por corregir (variantes falladas); `engine.startFixMistakes()` abre la sesión. */
  mistakes: { count: number; items: MistakeItem[] };
  daily: DailyProgress;
  /** «Hoy toca»: lista corta y ordenada de lo que conviene hacer. */
  plan: PlanItem[];
  pace: PaceView;
  knowledgeCheck: KnowledgeCheckStatus;
  profile: ProfileView;
  stats: StatsView;
  integrity: IntegrityView;
  /** Ids de los temas aprendidos o dominados, en el orden en que se aprendieron. */
  formulary: string[];
  pledgeAccepted: boolean;
  /** Examen que se está preparando (null si no hay). */
  exam: ExamView | null;
  /** Hay un simulacro empezado sin terminar (se bloquea la consulta mientras tanto). */
  mockInProgress: boolean;
  /** El simulacro a medias ya no tiene tiempo: se califica al abrirlo y no deja nada en pausa. */
  mockTimeUp?: boolean;
  /** Resultados de los últimos simulacros, el más reciente primero (máx. 10). */
  mocks: MockRecord[];
  /** Estado del guardado y del respaldo. */
  safety: SafetyView;
  /** Días que faltan para ponerse al corriente con los repasos vencidos (0 si caben hoy). */
  catchUpDays: number;
}

/* -------------------------------- seguridad ------------------------------- */

export interface SafetyView {
  /** La última escritura falló: lo que se haga ahora podría perderse. Vuelve a false con la siguiente escritura correcta. */
  storageFailing: boolean;
  /** Días que la app va adelantada respecto a la fecha del teléfono (0 si no hay problema). Ver `engine.fixClock()`. */
  clockAheadDays: number;
  /** Último respaldo exportado (ms), o null. */
  lastBackupAt: number | null;
  /** Conviene respaldar: hay avance que perder y han pasado más de 30 días (o nunca se hizo). */
  backupDue: boolean;
  /** Copia automática previa a restaurar o reiniciar: se puede deshacer con `engine.undoReplace()` (7 días). */
  undo: { kind: 'import' | 'reset'; at: number; learned: number } | null;
}

/* --------------------------------- examen --------------------------------- */

export interface ExamConfig {
  name: string;
  /** Día del examen: entero de días locales desde 1970 (como `DayStat.day`). */
  day: number;
  /** Ids de unidades que entran. */
  units: string[];
}

export interface ExamView extends ExamConfig {
  /** 'AAAA-MM-DD'. */
  date: string;
  /** 0 = hoy; negativo = ya pasó. */
  daysLeft: number;
  /** Temas disponibles de las unidades elegidas. */
  topics: string[];
  /** De esos, cuántos están aprendidos o dominados. */
  ready: number;
  /** Lo que falta aprender, en orden de estudio; incluye prerrequisitos de fuera de esas unidades. */
  pending: string[];
  /** Cuántos de `pending` son prerrequisitos que no están en las unidades. */
  extra: number;
  /** Temas nuevos por día para llegar a tiempo, dejando libres los últimos `reviewDays` para repasar. */
  perDay: number;
  reviewDays: number;
  /** 'ready': ya no falta nada; 'late': ni con mucho ritmo alcanza (se sugiere qué priorizar). */
  status: 'ready' | 'on-track' | 'tight' | 'late' | 'past';
  /** Temas aprendidos hoy que cuentan para el examen, y cuántos convienen hoy. */
  today: { done: number; target: number };
  byUnit: { unit: string; ready: number; total: number; recall: number }[];
  /** 0–1: temas aprendidos ponderados por lo que se recuerda de ellos. */
  readiness: number;
}

export interface MockOptions {
  units: string[];
  /** Número de preguntas (5–30). */
  count: number;
  /** Minutos disponibles, o null para hacerlo sin reloj. */
  minutes: number | null;
  /** Incluir también temas que todavía no se han aprendido en la app. */
  includeNew?: boolean;
}

/** Pregunta ya contestada, para revisarla al final con su solución. */
export interface ReviewedQuestion {
  topicId: string;
  problem: Problem;
  result: 'correct' | 'wrong' | 'skip';
  /** Lo que se contestó, si se guardó. */
  answer: StudentAnswer | null;
}

export interface MockRecord {
  at: number;
  units: string[];
  total: number;
  correct: number;
  /** Minutos usados y disponibles. */
  minutes: number;
  limit: number | null;
  byUnit: { unit: string; correct: number; total: number }[];
}

export interface MockView {
  total: number;
  /** Pregunta en pantalla (0-based). */
  current: number;
  /** `locked`: se cerró al salir de la app; ya no se puede cambiar. */
  items: { topicId: string; answered: boolean; locked: boolean }[];
  /** La pregunta en pantalla está cerrada (solo lectura). */
  locked: boolean;
  topicId: string | null;
  problem: Problem | null;
  /** Respuesta guardada de la pregunta en pantalla (se puede cambiar hasta terminar, salvo que esté cerrada). */
  answer: StudentAnswer | null;
  /** Milisegundos que quedan, o null sin reloj. */
  leftMs: number | null;
  /** Salidas de la app que cerraron respuestas o cambiaron preguntas. */
  voided: number;
  done: boolean;
  /** true si terminó porque se acabó el tiempo. */
  timeUp: boolean;
  summary: (MockRecord & { questions: ReviewedQuestion[] }) | null;
}

/** Simulacro de examen: preguntas mezcladas, con reloj y sin retroalimentación hasta el final. */
export interface MockSession {
  /** Al consultar la vista se revisa el reloj: si se acabó el tiempo, el simulacro termina y se califica. */
  getView(): MockView;
  /** Guarda la respuesta de la pregunta actual y pasa a la siguiente sin contestar. `invalid`: no se guardó (ilegible o cerrada). */
  answer(answer: StudentAnswer): { invalid: boolean; message?: string; view: MockView };
  goTo(index: number): MockView;
  /** Termina y califica; lo que quedó sin contestar cuenta como «skip». */
  finish(): MockView;
  reportFocusLost(): void;
}

/** Identifica un ejercicio: con esto se vuelve a generar exactamente igual (para reportar un error). */
export interface ProblemRef {
  topic: string;
  level: Level;
  seed: number;
  variant?: string;
}

/* ------------------------------- adaptación ------------------------------- */

/** Áreas para medir por separado qué le sirve al estudiante (ver `areas.ts`). */
export type Area = 'numeros' | 'algebra' | 'funciones' | 'trigonometria' | 'geometria' | 'discreta' | 'calculo';

/** Por qué se propone el siguiente tema. `why` es la frase para la pantalla. */
export interface NextReason {
  kind: 'continue' | 'relearn' | 'start' | 'near-goal' | 'unlocks' | 'same-unit' | 'good-fit' | 'change-of-air' | 'reinforce' | 'exam';
  why: string;
}

/** Hábito de error detectado en varios temas. */
export interface HabitView {
  kind: ErrorKind;
  /** «Pierdes el signo». */
  label: string;
  /** Consejo breve para anticiparse. */
  tip: string;
  /** Veces que se vio y en cuántos temas distintos. */
  count: number;
  topics: number;
  trend: 'improving' | 'steady' | 'worse';
}

/** Cambio que hizo la app por su cuenta. Se avisa y se puede deshacer. */
export interface AdaptationNotice {
  id: string;
  at: number;
  kind: 'modality' | 'area' | 'approach' | 'pacing' | 'memory' | 'pace' | 'habit' | 'habit-solved';
  /** Qué cambió y por qué, en una o dos frases (español, tuteo). */
  text: string;
  /** Si es false, el botón «Prefiero como antes» no aplica. */
  undoable: boolean;
  seen: boolean;
}

export interface AreaView {
  area: Area;
  /** Nombre para mostrar. */
  title: string;
  /** Modalidad que se usa primero en esta área. */
  primary: Modality;
  /** true si es distinta de la general. */
  differs: boolean;
  /** Temas con datos en el área. */
  topics: number;
  /** 0–1; null con menos de 6 ejercicios. */
  accuracy: number | null;
}

/** Todo lo que el sistema ha aprendido sobre la persona (pantalla «Cómo me adapto a ti»). */
export interface AdaptView {
  /** Tiempo propio respecto al estimado (1 = igual, 0.8 = 20 % más rápido). null hasta tener datos. */
  pace: { factor: number; samples: number } | null;
  /** Cuánto se estiran (>1) o se acortan (<1) los repasos. null hasta tener datos. */
  memory: { factor: number; samples: number; successRate: number } | null;
  areas: AreaView[];
  habits: HabitView[];
  /** Los más recientes primero (máx. 12). */
  notices: AdaptationNotice[];
  /** El aviso sin ver más reciente, para Inicio. */
  unseen: AdaptationNotice | null;
}

/** Propuesta de cambiar la meta diaria según lo que de verdad se practica. */
export interface GoalHint {
  from: DailyGoal;
  to: DailyGoal;
  why: string;
}

export type Feel = 'easy' | 'ok' | 'hard';

/* --------------------------------- lección -------------------------------- */

export type Stage =
  | { kind: 'intro' }
  | { kind: 'why' }
  | { kind: 'block'; modality: Modality; open: boolean; explore?: boolean }
  | { kind: 'example'; mode: 'read' | 'guided' | 'narrated'; index?: number }
  | { kind: 'formulas' }
  | { kind: 'mistakes' }
  | { kind: 'practice' };

export interface LessonPlan {
  topicId: string;
  approach: Approach;
  pacing: Pacing;
  /** 'steps' revela por pasos (ritmo secuencial); 'overview' muestra primero el panorama. */
  reveal: 'steps' | 'overview';
  primary: Modality;
  secondary: Modality;
  stages: Stage[];
  /** Etapas que se agregan tras el primer fallo en la práctica (enfoque equilibrado). */
  afterFirstFailure: Stage[];
  /** Bloques disponibles como «verlo de otra forma» (las dos modalidades restantes + las no abiertas). */
  alternatives: Modality[];
  /** Un bloque poco probado que conviene sugerir (aprox. 1 de cada 6 temas). */
  explore: Modality | null;
  /** Con enfoque 'practice-first', la teoría queda a un toque: estos bloques, en orden. */
  theoryOnTap: Modality[];
  shortPath: boolean;
  /** Área del tema y si el orden de los formatos salió de los resultados en esa área (no del perfil general). */
  area: Area;
  areaBased: boolean;
  /** Prerrequisitos que conviene recordar antes de empezar (máx. 2), con el motivo. */
  refresh: { topicId: string; reason: 'forgotten' | 'weak' | 'mistakes' }[];
  /** Hábito de error que suele aparecer en esta área: se avisa antes de practicar. */
  watchFor: HabitView | null;
}

export interface LessonUsage {
  /** Milisegundos dedicados a cada bloque de modalidad. */
  blocks: Partial<Record<Modality, number>>;
  /** Milisegundos viendo ejemplos (opcional; solo estadística). */
  examplesMs?: number;
  /** Lección por pasos: cuántos se vieron de cuántos había al pasar a practicar. Sirve para ajustar el ritmo. */
  steps?: { seen: number; total: number };
}

/* --------------------------------- sesiones ------------------------------- */

export type Suggestion = { kind: 'reread' } | { kind: 'prereq'; topicId: string };

export type SubmitOutcome =
  /** Acierto. `credited` indica si cuenta para el dominio. */
  | 'correct'
  /** Casi: se permite un reintento sobre el mismo ejercicio. */
  | 'almost'
  /** No se pudo interpretar: corregir la entrada. */
  | 'invalid'
  | 'incorrect'
  /** El ejercicio se anuló (salida de la app); hay uno nuevo. */
  | 'voided'
  /** La sesión no espera una respuesta en este momento. */
  | 'ignored';

export interface SubmitResult {
  outcome: SubmitOutcome;
  check?: CheckResult;
  message?: string;
  credited: boolean;
  /** El acierto quedó en espera hasta superar la verificación de proceso. */
  verificationRequired: boolean;
  /** Solución paso a paso (se ofrece tras un fallo). */
  solution?: SolutionStep[];
  /** El tema quedó aprendido con esta respuesta. */
  learned: boolean;
  fastTrack: boolean;
  suggestion?: Suggestion;
  /** El fallo fue un descuido (no falta de comprensión): se conserva parte de la racha. */
  slip?: boolean;
  /** El siguiente ejercicio será guiado, paso a paso (`next()` lo prepara). */
  guidedNext?: boolean;
}

export interface VerificationStep {
  prompt: string;
  answer: SimpleAnswer;
  /** Pasos de la solución entre la pregunta anterior y esta (con la ya contestada): se muestran resueltos. */
  before: SolutionStep[];
}

export interface VerificationView {
  /** Ejercicio guiado (enunciado) sobre el que se piden los pasos. */
  statement: string;
  /** Figura del ejercicio: sin ella no se contestan las preguntas sobre la gráfica. */
  figure?: Figure;
  /** Opciones del ejercicio (de opción), ya revueltas y solo para leer; no dicen cuál es la correcta. */
  options?: ChoiceOption[];
  steps: VerificationStep[];
  /** Paso actual (0-based). */
  current: number;
  /** Por qué se pide (sin acusar). */
  reason: 'fast' | 'random' | 'mastery';
}

export interface VerifyStepResult {
  outcome: 'correct' | 'incorrect' | 'invalid';
  message?: string;
  done: boolean;
  passed?: boolean;
  learned?: boolean;
}

export interface TopicSessionView {
  topicId: string;
  /** 'guided': ejercicio paso a paso que no suma ni resta; al terminar, `finishGuided()`. */
  phase: 'answering' | 'feedback' | 'verifying' | 'guided';
  /** Se puede pedir un ejercicio guiado ahora (`startGuided()`). */
  canGuide: boolean;
  /** Ejercicio actual (1 = primero), sin contar los anulados. */
  exerciseNumber: number;
  level: Level;
  problem: Problem;
  attempt: 1 | 2;
  hintsUsed: number;
  hintsTotal: number;
  solutionShown: boolean;
  /** Aciertos con crédito seguidos. */
  streak: number;
  /** Aciertos seguidos necesarios para aprender el tema en esta sesión. */
  target: number;
  mastered: boolean;
  fastTrack: boolean;
  challenge: boolean;
  voided: number;
  lastResult: SubmitResult | null;
  suggestion: Suggestion | null;
  verification: VerificationView | null;
  /** Se retomó una práctica a medias (p. ej. Android cerró la app): la racha sigue, con un ejercicio nuevo. */
  resumed: boolean;
  /** Ejercicio en pantalla, para reportarlo. */
  ref: ProblemRef;
  /** Cuenta de la sesión, para el resumen al salir. */
  tally: { done: number; firstTry: number; minutes: number };
}

export interface TopicSession {
  readonly topicId: string;
  getView(): TopicSessionView;
  submit(answer: StudentAnswer, opts?: { elapsedMs?: number }): SubmitResult;
  /** Siguiente pista (quita el crédito de este ejercicio). null si no hay más. */
  hint(): string | null;
  /** Muestra la solución completa; cuenta como fallo. */
  showSolution(): SolutionStep[];
  /** Pasa al siguiente ejercicio (siempre nuevo). */
  next(): TopicSessionView;
  /** Responde un paso de la verificación de proceso. */
  submitVerificationStep(answer: StudentAnswer): VerifyStepResult;
  /** Pide un ejercicio guiado (tras un fallo). Sin efecto si `canGuide` es false. */
  startGuided(): TopicSessionView;
  /** Termina el ejercicio guiado y pasa a uno normal de la misma variante. */
  finishGuided(): TopicSessionView;
  /** Modo reto (nivel 3) opcional. */
  setChallenge(on: boolean): void;
  /** La interfaz perdió el foco durante el ejercicio. */
  reportFocusLost(): void;
  /** Cierra la sesión: registra el resultado para adaptar el perfil. */
  finish(): void;
}

/** Evaluaciones sin retroalimentación por pregunta: colocación y comprobación. */
export interface QuizView {
  kind: 'placement' | 'check';
  /** Preguntas ya respondidas. */
  answered: number;
  /** Total previsto (en la colocación es el máximo). */
  total: number;
  topicId: string | null;
  problem: Problem | null;
  done: boolean;
  suspended: boolean;
  resumeAfter: number | null;
  voided: number;
  summary: PlacementSummary | CheckSummary | null;
}

export interface PlacementSummary {
  asked: number;
  mastered: number;
  scope: number;
  /** Probabilidad final por tema del alcance. */
  p: Record<string, number>;
  /** Preguntas contestadas en esta evaluación, para revisarlas con su solución. */
  questions: ReviewedQuestion[];
}

export interface CheckSummary {
  asked: number;
  confirmed: number;
  toReview: number;
  discovered: number;
  /** Ids por resultado. */
  byTopic: Record<string, 'confirmed' | 'review' | 'discovered' | 'unchanged'>;
  /** Preguntas contestadas, para revisarlas con su solución. */
  questions: ReviewedQuestion[];
}

export interface AnswerOpts {
  elapsedMs?: number;
}

export interface QuizSession {
  getView(): QuizView;
  /** Responde la pregunta actual (sin decir si fue correcta). `invalid` pide corregir la entrada. */
  answer(answer: StudentAnswer, opts?: AnswerOpts): Promise<{ invalid: boolean; message?: string; view: QuizView }>;
  /** «No lo sé todavía». */
  skip(): Promise<QuizView>;
  reportFocusLost(): void;
  /** Reanuda una sesión suspendida (si ya pasó la espera). */
  resume(): Promise<QuizView>;
}

export interface ReviewView {
  /** 'fix' = sesión «Corrige tus errores» (ejercicios nuevos de la variante que se falló). */
  mode: 'review' | 'fix';
  answered: number;
  total: number;
  topicId: string | null;
  problem: Problem | null;
  phase: 'answering' | 'feedback' | 'done' | 'suspended';
  attempt: 1 | 2;
  lastResult: SubmitResult | null;
  voided: number;
  summary: ReviewSummary | null;
  /** Ejercicio en pantalla, para reportarlo. */
  ref: ProblemRef | null;
}

export interface ReviewSummary {
  correct: number;
  lapsed: number;
  toReview: string[];
  promoted: string[];
  /** Prerrequisitos que recibieron crédito parcial (repaso implícito) por los aciertos de esta sesión. */
  implicit: number;
  /** Temas cuyo error quedó corregido (2 aciertos seguidos) en una sesión 'fix'. */
  fixed: string[];
  /** Aciertos que no sumaron (contestados demasiado rápido o con el reloj alterado): siguen pendientes. */
  uncredited: number;
}

export interface ReviewSession {
  getView(): ReviewView;
  submit(answer: StudentAnswer, opts?: AnswerOpts): SubmitResult;
  showSolution(): SolutionStep[];
  next(): ReviewView;
  reportFocusLost(): void;
}

/* --------------------------------- respaldo -------------------------------- */

export interface BackupSummaryView {
  exportedAt: number;
  learned: number;
  topicsTouched: number;
  goal: CourseId[];
  daysStudied: number;
  totalExercises: number;
  notes: number;
}

export type BackupPreview =
  | { ok: true; backup: BackupSummaryView; current: BackupSummaryView }
  | { ok: false; message: string };

/* ---------------------------------- motor --------------------------------- */

export interface LogEntry {
  t: number;
  type: string;
  topicId?: string;
  data?: Record<string, string | number | boolean>;
}

export interface PreferenceChange {
  modality?: Modality;
  approach?: Approach;
  pacing?: Pacing;
}

export interface Engine {
  /** Para `useSyncExternalStore`. */
  subscribe(listener: () => void): () => void;
  getSnapshot(): EngineSnapshot;
  /** Revisa el paso del tiempo (repasos vencidos, cambio de día) y avisa a los suscriptores si algo cambió. Llamar al reanudar la app. */
  tick(): void;

  /* arranque */
  acceptPledge(): void;
  setStyleResult(result: StyleResult): void;
  setGoal(courses: CourseId[]): void;
  startPlacement(): Promise<QuizSession>;
  /** «Empezar desde cero». */
  skipPlacement(): void;

  /* temas */
  getTopic(topicId: string): TopicInfo;
  planLesson(topicId: string): LessonPlan;
  reportLessonUsage(topicId: string, usage: LessonUsage): void;
  rateBlock(topicId: string, modality: Modality, helpful: boolean): void;
  startTopic(topicId: string, opts?: { challenge?: boolean }): Promise<TopicSession>;

  /* repaso y comprobaciones */
  getDueReviews(): string[];
  startReview(): Promise<ReviewSession>;
  /** Sesión corta «Corrige tus errores»: ejercicios nuevos de las variantes falladas. Lanza `EngineError('unavailable')` si no hay errores. */
  startFixMistakes(): Promise<ReviewSession>;
  /** Meta diaria (por omisión 10 minutos). */
  setDailyGoal(goal: DailyGoal): void;
  startKnowledgeCheck(): Promise<QuizSession>;

  /* examen */
  /** Guarda (o quita, con null) el examen que se prepara. Solo unidades con temas disponibles; pueden quedar fuera de la meta. */
  setExam(exam: ExamConfig | null): void;
  /** Empieza un simulacro o retoma el que quedó a medias (entonces ignora `opts`). Lanza `EngineError('unavailable')` si no hay temas suficientes. */
  startMock(opts: MockOptions): Promise<MockSession>;

  /* perfil */
  setPreference(change: PreferenceChange): void;
  releasePreference(dimension: 'modality' | 'approach' | 'pacing'): void;
  /** ¿Cómo se te hizo el tema? Ajusta su primer repaso y la dificultad de los que siguen. Se puede cambiar de opinión. */
  rateTopic(topicId: string, feel: Feel): void;
  /** El aviso de un cambio ya se vio. */
  seeAdaptation(id: string): void;
  /** «Prefiero como antes»: deshace el cambio y fija la preferencia anterior. */
  undoAdaptation(id: string): void;
  /** Acepta (o descarta) la propuesta de meta diaria; no se repite en 14 días. */
  answerGoalHint(accept: boolean): void;

  /** Anota en la bitácora una falla de la app (sin datos personales). */
  logError(message: string): void;

  /* integridad */
  reportFocusLost(): void;
  reportMultiWindow(active: boolean): void;
  /** La app pasó a segundo plano sin un ejercicio en pantalla: la pregunta pendiente de cualquier sesión a medias cambiará al volver. */
  reportAppHidden(): void;
  /** La app quedó adelantada (`safety.clockAheadDays` > 0): toma la fecha del teléfono y recorre todas las fechas guardadas. */
  fixClock(): Promise<void>;

  /* datos del estudiante */
  getNote(topicId: string): string;
  setNote(topicId: string, text: string): void;
  getSetting<T = unknown>(key: string): T | undefined;
  setSetting(key: string, value: unknown): void;
  getLog(): LogEntry[];
  resetProgress(): void;
  /** Código de texto con el avance (copiar y pegar). Firmado: si se edita, se rechaza al importar. */
  exportBackup(): Promise<string>;
  /** Valida un código y dice qué se reemplazaría (no cambia nada). */
  previewBackup(code: string): Promise<BackupPreview>;
  /** Reemplaza el avance, los apuntes y los ajustes por los del código. Conserva el compromiso de honestidad. */
  importBackup(code: string): Promise<{ ok: true } | { ok: false; message: string }>;
  /** Regresa a como estaba antes de restaurar un respaldo o reiniciar (`safety.undo`). */
  undoReplace(): Promise<{ ok: true } | { ok: false; message: string }>;
  /** Espera a que terminen las escrituras pendientes. */
  flush(): Promise<void>;
}
