/** Simulacro de examen con reloj. Contrato en `types.ts` (`MockSession`) y reglas en docs/PLAN_2_2.md. */
import type { CheckResult, Level, Problem, StudentAnswer, TopicContent } from '@/core/types';
import { UNIT_BY_ID } from '@/curriculum/curriculum';
import type { EngineCore } from './core';
import { EngineError } from './engine';
import { TRUST_DELTA } from './integrity';
import { addMistake } from './mistakes';
import type { MockState } from './state';
import type { MockOptions, MockRecord, MockSession, MockView, ReviewedQuestion } from './types';

export const MOCK_MIN = 5;
export const MOCK_MAX = 30;
export const MOCK_HISTORY = 10;
/** Dos avisos de salida tan seguidos son la misma salida. */
const SAME_EXIT_MS = 1000;

type Item = MockState['items'][number];
type Summary = NonNullable<MockView['summary']>;

/** Resultado de cada simulacro terminado, para todas las sesiones que lo tengan abierto. */
const summaries = new WeakMap<MockState, { summary: Summary; timeUp: boolean }>();

const expired = (core: EngineCore, m: MockState) => m.endsAt !== null && core.time() >= m.endsAt;

/** Última salida atendida: al salir pueden llegar `staleMock` y `reportFocusLost`, y es una sola salida. */
const renewed = new WeakMap<MockState, { item: Item; uptime: number }>();

export const LOCKED_MESSAGE = 'Esta respuesta se cerró porque saliste de la app.';

/** Salida de la app: lo contestado queda cerrado y las preguntas vistas sin contestar cambian de números. */
function leave(core: EngineCore, m: MockState): void {
  const it = m.items[m.cur];
  let changed = false;
  for (const x of m.items) {
    if (x.answer === null || x.locked) continue;
    x.locked = true;
    changed = true;
  }
  const uptime = core.deps.uptime();
  const last = renewed.get(m);
  // El segundo aviso de la misma salida no vuelve a cambiar números.
  if (!last || last.item !== it || uptime - last.uptime >= SAME_EXIT_MS) {
    for (const x of m.items) {
      if (x.answer !== null || (x !== it && !x.seen)) continue;
      const old = x.seed;
      x.seed = core.seed();
      if (x.seed === old) x.seed = old + 1;
      x.seen = x === it;
      changed = true;
    }
    renewed.set(m, { item: it, uptime });
  }
  if (changed) m.voids += 1;
}

/**
 * Simulacro que vuelve de una copia guardada: mientras no estuvo en el avance nadie anotó si se salió de la app,
 * así que se trata como una salida (lo contestado se cierra y lo visto sin contestar cambia).
 */
export function sealMock(core: EngineCore, m: MockState): void {
  for (const x of m.items) {
    if (x.answer !== null) x.locked = true;
    else if (x.seen || x === m.items[m.cur]) {
      const old = x.seed;
      x.seed = core.seed();
      if (x.seed === old) x.seed = old + 1;
      x.seen = false;
    }
  }
}

/** La app se ocultó: se cierra lo contestado y cambia lo visto sin contestar. Sin efecto si no hay simulacro. */
export function staleMock(core: EngineCore): void {
  const m = core.state.mock.active;
  // Con el tiempo agotado ya no hay nada que proteger y se conserva lo contestado.
  if (!m || !m.items[m.cur] || expired(core, m)) return;
  leave(core, m);
  core.log('mock-stale', m.items[m.cur].topic);
  core.commit();
}

/** Un «casi» cuenta como fallo, salvo que solo falte la constante o sea de redondeo. */
const passes = (c: CheckResult) => c.verdict === 'correct' || (c.verdict === 'almost' && (c.kind === 'missing-c' || c.kind === 'rounding'));

class MockSessionImpl implements MockSession {
  private cache = new Map<Item, { seed: number; problem: Problem }>();
  /** Hora vista por esta sesión, para que atrasar el reloj no detenga el del simulacro. */
  private seen: { at: number; uptime: number; fixes: number };
  private lastExit = -Infinity;

  constructor(
    private core: EngineCore,
    private m: MockState,
    private contents: Map<string, TopicContent>,
  ) {
    this.seen = { at: core.time(), uptime: core.deps.uptime(), fixes: core.clockFixes };
    core.active = this;
  }

  private problem(it: Item): Problem {
    let c = this.cache.get(it);
    if (!c || c.seed !== it.seed) {
      c = { seed: it.seed, problem: this.core.generate(this.contents.get(it.topic)!, it.seed, it.level, it.variant) };
      this.cache.set(it, c);
    }
    return c.problem;
  }

  private get open(): boolean {
    return this.core.state.mock.active === this.m;
  }

  private now(): number {
    const t = this.core.time();
    const u = this.core.deps.uptime();
    const fixes = this.core.clockFixes;
    // Corregir la fecha ya recorrió `endsAt`: la hora vista antes no cuenta como reloj atrasado.
    const at = fixes === this.seen.fixes ? Math.max(t, this.seen.at + (u - this.seen.uptime)) : t;
    this.seen = { at, uptime: u, fixes };
    if (at - t > 1000 && this.m.endsAt !== null) {
      // El reloj del teléfono se atrasó: se descuenta lo que sí ha pasado.
      this.m.endsAt -= at - t;
      this.seen.at = t;
      this.core.commit();
    }
    return t;
  }

  /** Si se acabó el tiempo, califica. */
  private checkClock(): void {
    if (!this.open) return;
    const t = this.now();
    if (this.m.endsAt !== null && t >= this.m.endsAt) this.grade(true);
  }

  getView(): MockView {
    this.checkClock();
    const m = this.m;
    const done = !this.open;
    const it = m.items[m.cur];
    if (!done) it.seen = true;
    const end = summaries.get(m);
    return {
      total: m.items.length,
      current: m.cur,
      items: m.items.map((x) => ({ topicId: x.topic, answered: x.answer !== null, locked: !!x.locked })),
      locked: !done && !!it.locked,
      topicId: done ? null : it.topic,
      problem: done ? null : this.problem(it),
      answer: done ? null : it.answer,
      leftMs: done || m.endsAt === null ? null : Math.max(0, m.endsAt - this.core.time()),
      voided: m.voids,
      done,
      timeUp: end?.timeUp ?? false,
      summary: end?.summary ?? null,
    };
  }

  answer(answer: StudentAnswer): { invalid: boolean; message?: string; view: MockView } {
    this.checkClock();
    if (!this.open) return { invalid: false, view: this.getView() };
    // El candado está en lo guardado: vale para todas las sesiones abiertas.
    if (this.m.items[this.m.cur].locked) return { invalid: true, message: LOCKED_MESSAGE, view: this.getView() };
    if (this.core.multiWindow) {
      return { invalid: true, message: 'Cierra la pantalla dividida para contestar.', view: this.getView() };
    }
    const m = this.m;
    const check = this.core.checkProblem(this.problem(m.items[m.cur]), answer);
    // Solo se avisa si no se pudo leer; nunca si está bien.
    if (check.verdict === 'invalid') {
      return { invalid: true, message: check.message ?? 'No pudimos leer tu respuesta; revísala.', view: this.getView() };
    }
    m.items[m.cur].answer = JSON.parse(JSON.stringify(answer)) as StudentAnswer;
    for (let k = 1; k < m.items.length; k++) {
      const j = (m.cur + k) % m.items.length;
      if (m.items[j].answer === null) {
        m.cur = j;
        break;
      }
    }
    this.core.commit();
    return { invalid: false, view: this.getView() };
  }

  goTo(index: number): MockView {
    this.checkClock();
    if (this.open && Number.isInteger(index)) {
      const next = Math.min(this.m.items.length - 1, Math.max(0, index));
      if (next !== this.m.cur) {
        this.m.cur = next;
        this.core.commit();
      }
    }
    return this.getView();
  }

  finish(): MockView {
    this.checkClock();
    if (this.open) this.grade(false);
    return this.getView();
  }

  reportFocusLost(): void {
    this.checkClock();
    if (!this.open) return;
    const u = this.core.deps.uptime();
    if (u - this.lastExit < SAME_EXIT_MS) return;
    this.lastExit = u;
    const core = this.core;
    leave(core, this.m);
    core.state.integrity.voids += 1;
    core.addTrust(TRUST_DELTA.focusLost, 'focus-lost');
    core.log('voided', this.m.items[this.m.cur].topic, { why: 'focus-lost', where: 'mock' });
    core.commit();
  }

  /** Califica y guarda el resultado. Ningún tema sube de estado ni cambia su calendario. */
  private grade(timeUp: boolean): void {
    const core = this.core;
    const m = this.m;
    const at = m.endsAt === null ? core.time() : Math.min(core.time(), m.endsAt);
    // Con el tiempo agotado se usó todo (aunque se haya atrasado el reloj y la hora límite se haya recorrido).
    const used = timeUp && m.minutes !== null ? m.minutes * 60_000 : Math.max(0, at - m.startedAt);
    const answered = m.items.filter((x) => x.answer !== null).length;
    const byUnit = new Map<string, { unit: string; correct: number; total: number }>();
    const questions: ReviewedQuestion[] = [];
    let correct = 0;
    for (const it of m.items) {
      const problem = this.problem(it);
      const unit = core.unitOf(it.topic);
      const u = byUnit.get(unit) ?? { unit, correct: 0, total: 0 };
      byUnit.set(unit, u);
      u.total += 1;
      let result: ReviewedQuestion['result'] = 'skip';
      if (it.answer !== null) {
        const check = core.checkProblem(problem, it.answer);
        const ok = passes(check);
        result = ok ? 'correct' : 'wrong';
        core.recordExercise(ok, used / answered, it.topic);
        core.noteVariant(it.topic, problem.variant, ok);
        const r = core.recW(it.topic);
        r.attempts += 1;
        if (ok) {
          r.correct += 1;
          u.correct += 1;
          correct += 1;
        } else {
          core.noteResult(it.topic);
          addMistake(core, it.topic, problem.variant, check.kind);
          if (r.s === 'learned' || r.s === 'mastered') r.suspect = true;
        }
      }
      questions.push({ topicId: it.topic, problem, result, answer: it.answer });
    }
    const record: MockRecord = {
      at,
      units: [...m.units],
      total: m.items.length,
      correct,
      minutes: Math.round(used / 6000) / 10,
      limit: m.minutes,
      byUnit: [...byUnit.values()],
    };
    summaries.set(m, { summary: { ...record, questions }, timeUp });
    core.state.mock.history = [record, ...core.state.mock.history].slice(0, MOCK_HISTORY);
    core.state.mock.active = null;
    if (core.active instanceof MockSessionImpl) core.active = null;
    core.log('mock-done', undefined, { correct, total: record.total, timeUp });
    core.commit();
  }
}

/** Contenido de un tema; null si no existe o no carga. */
async function load(core: EngineCore, id: string): Promise<TopicContent | null> {
  if (!core.graph.has(id) || !core.isAvailable(id)) return null;
  try {
    return await core.content(id);
  } catch {
    core.markUnavailable(id);
    return null;
  }
}

/** Retoma el simulacro guardado, sin las preguntas de temas que ya no cargan (null si no queda ninguna). */
async function resume(core: EngineCore, m: MockState): Promise<MockSession | null> {
  const contents = new Map<string, TopicContent>();
  for (const it of m.items) {
    const c = await load(core, it.topic);
    if (c) contents.set(it.topic, c);
  }
  // Mientras cargaba pudo terminar (otra pantalla) o sustituirse el avance.
  if (core.state.mock.active !== m) return null;
  if (m.items.some((it) => !contents.has(it.topic))) {
    const before = m.items.slice(0, m.cur).filter((it) => contents.has(it.topic)).length;
    m.items = m.items.filter((it) => contents.has(it.topic));
    m.cur = Math.min(before, Math.max(0, m.items.length - 1));
    if (!m.items.length) core.state.mock.active = null;
    core.commit();
    if (!m.items.length) return null;
  }
  const s = new MockSessionImpl(core, m, contents);
  s.getView(); // si el tiempo ya se agotó, se califica al reabrir
  return s;
}

/** No se empieza con una evaluación a medias: el simulacro no debe servir para adelantar nada. */
function assertFree(core: EngineCore): void {
  const st = core.state;
  const what =
    st.placement.status === 'active' || st.placement.status === 'suspended'
      ? 'tu evaluación inicial'
      : st.check.active
        ? 'tu comprobación'
        : st.review.active
          ? 'tu repaso'
          : null;
  if (what) throw new EngineError('unavailable', `Primero termina ${what} y luego haz el simulacro.`);
}

/** Elige las preguntas: repartidas entre unidades, sin repetir tema hasta agotarlos y con variantes distintas. */
async function build(core: EngineCore, opts: MockOptions): Promise<{ state: MockState; contents: Map<string, TopicContent> }> {
  const count = Math.min(MOCK_MAX, Math.max(MOCK_MIN, Math.round(opts.count) || 10));
  const minutes = opts.minutes === null || !Number.isFinite(opts.minutes) ? null : Math.min(240, Math.max(1, Math.round(opts.minutes)));
  const rng = core.deps.createRng(core.seed());
  const units = [...new Set(opts.units)].filter((u) => UNIT_BY_ID.has(u));
  const lists = rng.shuffle(units).map((u) =>
    rng.shuffle(
      UNIT_BY_ID.get(u)!
        .topics.map((t) => t.id)
        .filter((id) => {
          const s = core.state.topics[id]?.s;
          return core.isAvailable(id) && (opts.includeNew || s === 'learned' || s === 'mastered');
        }),
    ),
  );
  const queue: string[] = [];
  for (let k = 0; lists.some((l) => k < l.length); k++) for (const l of lists) if (k < l.length) queue.push(l[k]);

  const contents = new Map<string, TopicContent>();
  const left = new Map<string, string[]>();
  const picked: { topic: string; variant: string }[] = [];
  for (let added = true; added && picked.length < count; ) {
    added = false;
    for (const id of queue) {
      if (picked.length >= count) break;
      let variants = left.get(id);
      if (!variants) {
        const c = await load(core, id);
        if (c) contents.set(id, c);
        variants = c ? rng.shuffle(c.variants) : [];
        left.set(id, variants);
      }
      const variant = variants.pop();
      if (variant === undefined) continue;
      picked.push({ topic: id, variant });
      added = true;
    }
  }
  if (picked.length < MOCK_MIN) {
    throw new EngineError(
      'unavailable',
      opts.includeNew
        ? 'Con esas unidades no hay suficientes preguntas. Elige más unidades.'
        : 'Todavía no hay suficientes temas aprendidos en esas unidades. Elige más unidades o incluye temas nuevos.',
    );
  }
  const startedAt = core.time();
  const state: MockState = {
    units: units.filter((u) => picked.some((p) => core.unitOf(p.topic) === u)),
    // Una de cada cuatro, de nivel 3.
    items: picked.map((p, k) => ({ ...p, seed: core.seed(), level: (k % 4 === 3 ? 3 : 2) as Level, answer: null })),
    cur: 0,
    startedAt,
    endsAt: minutes === null ? null : startedAt + minutes * 60_000,
    minutes,
    voids: 0,
  };
  return { state, contents };
}

/** Si el simulacro guardado ya no tiene tiempo, lo califica. */
export async function closeExpiredMock(core: EngineCore): Promise<void> {
  const m = core.state.mock.active;
  if (m && expired(core, m)) await resume(core, m);
}

export async function openMock(core: EngineCore, opts: MockOptions): Promise<MockSession> {
  const saved = core.state.mock.active;
  if (saved) {
    const s = await resume(core, saved);
    if (s) return s;
  }
  assertFree(core);
  const { state, contents } = await build(core, opts);
  // Mientras cargaba pudo empezar otra cosa (o el mismo simulacro, con un doble toque).
  const other = core.state.mock.active;
  if (other) {
    const s = await resume(core, other);
    if (s) return s;
  }
  assertFree(core);
  core.state.mock.active = state;
  const s = new MockSessionImpl(core, state, contents);
  core.log('mock-start', undefined, { n: state.items.length, minutes: state.minutes ?? 0 });
  core.commit();
  return s;
}
