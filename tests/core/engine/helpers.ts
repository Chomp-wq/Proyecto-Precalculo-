/** Dobles de prueba para el motor: almacenamiento, reloj, contenido sintético y verificador. */
import type { AnswerSpec, CheckResult, Level, NumberAnswer, Problem, Rng, StudentAnswer, TopicContent } from '@/core/types';
import { TOPICS } from '@/curriculum/curriculum';
import { scoreStyleTest, STYLE_QUESTIONS } from '@/curriculum/styleTest';
import { createEngine, type EngineDeps, type EngineWithTick, type StorageAdapter, type TopicSession } from '@/core/engine';

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed: number): Rng {
  const n = mulberry32(seed);
  const int = (min: number, max: number) => min + Math.floor(n() * (max - min + 1));
  const rng: Rng = {
    next: n,
    int,
    intNZ: (min, max, exclude = []) => {
      for (;;) {
        const v = int(min, max);
        if (v !== 0 && !exclude.includes(v)) return v;
      }
    },
    pick: (items) => items[int(0, items.length - 1)],
    pickN: (items, k) => rng.shuffle(items).slice(0, k),
    shuffle: (items) => {
      const a = [...items];
      for (let i = a.length - 1; i > 0; i--) {
        const j = int(0, i);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    bool: (p = 0.5) => n() < p,
    sign: () => (n() < 0.5 ? 1 : -1),
    distinctInts: (k, min, max, exclude = []) => {
      const pool: number[] = [];
      for (let v = min; v <= max; v++) if (!exclude.includes(v)) pool.push(v);
      return rng.shuffle(pool).slice(0, k);
    },
    decimal: (min, max, d) => Number((min + n() * (max - min)).toFixed(d)),
  };
  return rng;
}

export class MemoryStorage implements StorageAdapter {
  data = new Map<string, string>();
  writes = 0;
  failWrites = false;
  async get(k: string) {
    return this.data.get(k) ?? null;
  }
  async set(k: string, v: string) {
    if (this.failWrites) throw new Error('disco lleno');
    this.writes++;
    this.data.set(k, v);
  }
  async remove(k: string) {
    this.data.delete(k);
  }
}

export class ManualClock {
  constructor(public wall = Date.UTC(2026, 0, 5, 12, 0, 0)) {}
  mono = 1000;
  now = () => this.wall;
  uptime = () => this.mono;
  advance(ms: number) {
    this.wall += ms;
    this.mono += ms;
  }
  days(d: number) {
    this.advance(d * 86_400_000);
  }
}

export interface FakeContentOpts {
  /** Segundos esperados de cada problema (por omisión 60). */
  seconds?: number;
  /** Número de pasos con `ask` en la solución. */
  askSteps?: number;
  hints?: number;
}

/** Convención del verificador falso: la respuesta es el valor; 'CASI' → almost; 'ILEGIBLE' → invalid. */
export const ALMOST = 'CASI';
export const INVALID = 'ILEGIBLE';

export function fakeCheck(spec: AnswerSpec, answer: StudentAnswer): CheckResult {
  if (answer === INVALID) return { verdict: 'invalid', message: 'No se entiende' };
  if (answer === ALMOST) return { verdict: 'almost', message: 'Casi: simplifica' };
  if (spec.kind === 'number') {
    return String(answer) === String(spec.value) ? { verdict: 'correct' } : { verdict: 'incorrect', message: 'Revisa tu resultado' };
  }
  return { verdict: 'incorrect', message: 'No coincide' };
}

export function makeProblem(rng: Rng, level: Level, o: FakeContentOpts = {}, variant?: string): Problem {
  const value = rng.int(1000, 99999) * 10 + level;
  const askSteps = o.askSteps ?? 2;
  const steps = [
    ...Array.from({ length: askSteps }, (_, k) => {
      const v = rng.int(1, 99) + k;
      return {
        text: `Paso ${k + 1}`,
        math: String(v),
        ask: { prompt: `¿Cuánto vale el paso ${k + 1}?`, answer: { kind: 'number', value: v } as NumberAnswer },
      };
    }),
    { text: 'Resultado', math: String(value) },
  ];
  return {
    statement: `Calcula el valor (nivel ${level})`,
    answer: { kind: 'number', value },
    solution: steps,
    hints: Array.from({ length: o.hints ?? 2 }, (_, k) => `Pista ${k + 1}`),
    variant: variant ?? (rng.bool() ? 'a' : 'b'),
    seconds: o.seconds ?? 60,
  };
}

export function fakeTopic(id: string, o: FakeContentOpts = {}): TopicContent {
  const blocks = {
    intro: `Idea clave de ${id}`,
    visual: { text: 'v', figures: [] },
    auditory: { script: 'a', selfTalk: 's' },
    reading: { text: 'r' },
    kinesthetic: { activity: 'k' },
    formulas: ['x'],
    mistakes: [],
  };
  return {
    id,
    lesson: blocks as unknown as TopicContent['lesson'],
    variants: ['a', 'b'],
    generate: (rng, opts) => makeProblem(rng, opts.level, o, opts.variant),
  };
}

export function correctAnswer(p: Problem): string {
  return String((p.answer as NumberAnswer).value);
}

export function wrongAnswer(p: Problem): string {
  return String((p.answer as NumberAnswer).value + 1);
}

export interface Rig {
  deps: EngineDeps;
  storage: MemoryStorage;
  clock: ManualClock;
  engine: EngineWithTick;
  /** Reinicia el motor sobre el mismo almacenamiento (simula cerrar y abrir la app). */
  reopen(): Promise<EngineWithTick>;
}

export async function makeRig(
  opts: {
    storage?: MemoryStorage;
    clock?: ManualClock;
    content?: FakeContentOpts;
    seed?: number;
    /** Temas con contenido (hasTopic); por omisión, todos. */
    available?: (id: string) => boolean;
    /** Temas «disponibles» cuyo `loadTopic` rechaza en ejecución. */
    failLoad?: Set<string>;
    /** Registro de los temas que se pidieron cargar. */
    loaded?: string[];
  } = {},
): Promise<Rig> {
  const storage = opts.storage ?? new MemoryStorage();
  const clock = opts.clock ?? new ManualClock();
  const ent = mulberry32(opts.seed ?? 4242);
  const deps: EngineDeps = {
    storage,
    content: {
      loadTopic: async (id) => {
        opts.loaded?.push(id);
        if (opts.failLoad?.has(id) || (opts.available && !opts.available(id))) throw new Error('sin contenido');
        return fakeTopic(id, opts.content);
      },
      ...(opts.available ? { hasTopic: opts.available } : {}),
    },
    check: fakeCheck,
    createRng: makeRng,
    now: clock.now,
    uptime: clock.uptime,
    entropy: ent,
  };
  const rig: Rig = {
    deps,
    storage,
    clock,
    engine: await createEngine(deps),
    reopen: async () => {
      await rig.engine.flush();
      rig.engine = await createEngine(deps);
      return rig.engine;
    },
  };
  return rig;
}

/** Resultado del cuestionario de estilo con las respuestas dadas por modalidad preferida. */
export function styleResult(pref: 'visual' | 'auditory' | 'reading' | 'kinesthetic', approach?: string, pacing?: string) {
  const answers: Record<string, string> = {};
  for (const q of STYLE_QUESTIONS) {
    if (q.kind === 'modality') answers[q.id] = pref;
    else if (q.kind === 'approach') answers[q.id] = approach ?? 'balanced';
    else answers[q.id] = pacing ?? 'sequential';
  }
  return scoreStyleTest(answers);
}

/** Prepara un motor listo para practicar (compromiso, estilo, meta, sin colocación). */
export async function onboarded(
  opts: Parameters<typeof makeRig>[0] & { pref?: 'visual' | 'auditory' | 'reading' | 'kinesthetic' } = {},
): Promise<Rig> {
  const rig = await makeRig(opts);
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleResult(opts.pref ?? 'reading'));
  rig.engine.setGoal(['precalculo']);
  rig.engine.skipPlacement();
  return rig;
}

/** Resuelve ejercicios de una sesión con el resultado indicado. */
export function solveOk(s: TopicSession, elapsedMs = 30_000) {
  return s.submit(correctAnswer(s.getView().problem), { elapsedMs });
}

export function solveBad(s: TopicSession, elapsedMs = 30_000) {
  return s.submit(wrongAnswer(s.getView().problem), { elapsedMs });
}

/** Siguiente ejercicio normal: si toca uno guiado, se da por visto. */
export function nextNormal(s: TopicSession) {
  s.next();
  return s.finishGuided();
}

/** Primer tema raíz (sin prerrequisitos) del currículo. */
export const ROOT = TOPICS.find((t) => t.prereqs.length === 0)!.id;

/** Aprende un tema por la vía rápida (dos aciertos limpios). Devuelve la sesión ya cerrada. */
export async function learnFast(rig: Rig, id: string): Promise<void> {
  const s = await rig.engine.startTopic(id);
  solveOk(s);
  s.next();
  const r = solveOk(s);
  if (!r.learned) throw new Error(`No se aprendió ${id} por vía rápida`);
  s.finish();
}

/** Responde una evaluación completa (colocación o comprobación) con aciertos o fallos según `known`. */
export async function runQuiz(
  quiz: import('@/core/engine').QuizSession,
  known: (topicId: string) => boolean | 'skip',
  elapsedMs = 30_000,
): Promise<void> {
  for (let guard = 0; guard < 80; guard++) {
    const v = quiz.getView();
    if (v.done || !v.problem) return;
    const k = known(v.topicId!);
    if (k === 'skip') await quiz.skip();
    else await quiz.answer(k ? correctAnswer(v.problem) : wrongAnswer(v.problem), { elapsedMs });
  }
  throw new Error('La evaluación no terminó');
}

/** Si hay comprobación obligatoria, la contesta toda bien. */
export async function passCheckIfDue(rig: Rig): Promise<void> {
  if (!rig.engine.getSnapshot().knowledgeCheck.mandatory) return;
  const q = await rig.engine.startKnowledgeCheck();
  await runQuiz(q, () => true);
}

import { curriculumGraph } from '@/core/engine/graph';

/** Primeros `n` temas de la meta en orden topológico (sus prerrequisitos siempre van antes). */
export function topoOrder(goal: import('@/core/types').CourseId[] = ['precalculo']): string[] {
  const g = curriculumGraph();
  const scope = g.scopeOf(goal);
  return g.topo.filter((i) => scope.has(i)).map((i) => g.ids[i]);
}

/** Aprende `n` temas en orden topológico; contesta las comprobaciones obligatorias que vayan saliendo. */
export async function learnTopo(rig: Rig, n: number, from = 0): Promise<string[]> {
  const ids = topoOrder().slice(from, from + n);
  for (const id of ids) {
    await passCheckIfDue(rig);
    await learnFast(rig, id);
  }
  return ids;
}

import type { Modality } from '@/core/types';

/** Resultado del cuestionario con una mezcla de modalidades (p. ej. 6 lectura, 3 visual…). */
export function styleMix(counts: Partial<Record<Modality, number>>, approach = 'balanced', pacing = 'sequential') {
  const queue: Modality[] = [];
  for (const [m, n] of Object.entries(counts)) for (let i = 0; i < (n ?? 0); i++) queue.push(m as Modality);
  const answers: Record<string, string> = {};
  let k = 0;
  for (const q of STYLE_QUESTIONS) {
    if (q.kind === 'modality') answers[q.id] = queue[k++ % Math.max(1, queue.length)] ?? 'reading';
    else if (q.kind === 'approach') answers[q.id] = approach;
    else answers[q.id] = pacing;
  }
  return scoreStyleTest(answers);
}
