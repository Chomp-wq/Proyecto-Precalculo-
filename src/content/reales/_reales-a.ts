/**
 * Utilidades compartidas por los temas «orden-operaciones» y «fracciones» (no es un tema).
 *
 * Motor de expresiones numéricas con evaluación paso a paso: se construye un árbol
 * (números, signo menos, operaciones, potencias, paréntesis y barras de fracción),
 * se muestra en LaTeX, se escribe en sintaxis del motor (para el oráculo) y se reduce
 * por «rondas» siguiendo exactamente el orden de las operaciones. Cada ronda se convierte
 * en un paso de la solución.
 */
import { Frac, fmt, lcm, gcd, r, step, ans, primeFactors } from '@/content/kit';
import type { SimpleAnswer, SolutionStep } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Árbol                                                                      */
/* -------------------------------------------------------------------------- */

export type Op = '+' | '-' | '*' | '/';

export type N =
  | { k: 'n'; v: Frac } // literal NO negativo
  | { k: 'u'; x: N } // signo menos
  | { k: 'b'; op: Op; l: N; r: N }
  | { k: 'p'; b: N; e: N } // potencia
  | { k: 'g'; x: N } // paréntesis
  | { k: 'f'; a: N; d: N }; // barra de fracción

/** Literal (con signo) a partir de un racional. */
export const lit = (v: Frac): N => (v.sign() < 0 ? { k: 'u', x: { k: 'n', v: v.neg() } } : { k: 'n', v });
export const num = (v: number | Frac): N => lit(v instanceof Frac ? v : Frac.of(v));
export const neg = (x: N): N => ({ k: 'u', x });
const bin = (op: Op, l: N, rr: N): N => ({ k: 'b', op, l, r: rr });
export const add = (l: N, rr: N): N => bin('+', l, rr);
export const sub = (l: N, rr: N): N => bin('-', l, rr);
export const mul = (l: N, rr: N): N => bin('*', l, rr);
export const div = (l: N, rr: N): N => bin('/', l, rr);
export const pw = (b: N, e: number): N => ({ k: 'p', b, e: num(e) });
export const grp = (x: N): N => ({ k: 'g', x });
export const fr = (a: N, d: N): N => ({ k: 'f', a, d });
export const withOp = (op: Op, l: N, rr: N): N => bin(op, l, rr);

export const isLit = (n: N): boolean => n.k === 'n' || (n.k === 'u' && n.x.k === 'n');
const litVal = (n: N): Frac => (n.k === 'n' ? n.v : n.k === 'u' && n.x.k === 'n' ? n.x.v.neg() : Frac.ZERO);

/** Valor exacto de la expresión (lanza si divide entre cero). */
export function val(n: N): Frac {
  switch (n.k) {
    case 'n':
      return n.v;
    case 'u':
      return val(n.x).neg();
    case 'g':
      return val(n.x);
    case 'f': {
      const d = val(n.d);
      if (d.isZero()) throw new Error('división entre cero');
      return val(n.a).div(d);
    }
    case 'p': {
      const e = val(n.e);
      if (!e.isInt() || e.n < 0) throw new Error('exponente no válido');
      return val(n.b).pow(e.n);
    }
    case 'b': {
      const a = val(n.l);
      const b = val(n.r);
      if (n.op === '+') return a.add(b);
      if (n.op === '-') return a.sub(b);
      if (n.op === '*') return a.mul(b);
      if (b.isZero()) throw new Error('división entre cero');
      return a.div(b);
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Presentación                                                               */
/* -------------------------------------------------------------------------- */

const par = (s: string): string => (s.includes('\\frac') ? `\\left(${s}\\right)` : `(${s})`);
const brk = (s: string): string => (s.includes('\\frac') ? `\\left[${s}\\right]` : `[${s}]`);

function hasGroup(n: N): boolean {
  switch (n.k) {
    case 'n':
      return false;
    case 'u':
    case 'g':
      return n.k === 'g' || hasGroup(n.x);
    case 'b':
      return hasGroup(n.l) || hasGroup(n.r);
    case 'p':
      return hasGroup(n.b);
    case 'f':
      return hasGroup(n.a) || hasGroup(n.d);
  }
}

interface Rendered {
  s: string;
  /** Precedencia: 1 suma/resta, 2 producto/cociente, 3 signo menos, 4 potencia, 5 átomo. */
  p: number;
}

function render(n: N): Rendered {
  switch (n.k) {
    case 'n':
      return { s: n.v.toLatex(), p: 5 };
    case 'u': {
      const c = render(n.x);
      return { s: `-${c.p >= 4 ? c.s : par(c.s)}`, p: 3 };
    }
    case 'b': {
      const P = n.op === '+' || n.op === '-' ? 1 : 2;
      const l = render(n.l);
      const rr = render(n.r);
      // Un número negativo que se multiplica o divide va entre paréntesis: (-6) · 8.
      const ls = l.p >= P && !(P === 2 && n.l.k === 'u' && n.l.x.k === 'n') ? l.s : par(l.s);
      const rs = rr.p >= P + 1 && !rr.s.startsWith('-') ? rr.s : par(rr.s);
      const sym = n.op === '+' ? ' + ' : n.op === '-' ? ' - ' : n.op === '*' ? ' \\cdot ' : ' \\div ';
      return { s: `${ls}${sym}${rs}`, p: P };
    }
    case 'p': {
      const b = render(n.b);
      const base = (n.b.k === 'n' && n.b.v.isInt()) || n.b.k === 'g' ? b.s : par(b.s);
      return { s: `${base}^{${render(n.e).s}}`, p: 4 };
    }
    case 'g': {
      const c = render(n.x);
      return { s: hasGroup(n.x) ? brk(c.s) : par(c.s), p: 5 };
    }
    case 'f':
      return { s: `\\frac{${render(n.a).s}}{${render(n.d).s}}`, p: 5 };
  }
}

/** LaTeX de la expresión. */
export const toTex = (n: N): string => render(n).s;

/** Sintaxis del motor (totalmente parentizada). */
export function toEx(n: N): string {
  switch (n.k) {
    case 'n':
      return n.v.isInt() ? String(n.v.n) : `(${n.v.n}/${n.v.d})`;
    case 'u':
      return `-(${toEx(n.x)})`;
    case 'b':
      return `(${toEx(n.l)})${n.op}(${toEx(n.r)})`;
    case 'p':
      return `(${toEx(n.b)})^(${toEx(n.e)})`;
    case 'g':
      return `(${toEx(n.x)})`;
    case 'f':
      return `((${toEx(n.a)})/(${toEx(n.d)}))`;
  }
}

/* -------------------------------------------------------------------------- */
/*  Reducción por rondas                                                       */
/* -------------------------------------------------------------------------- */

type Phase = 0 | 1 | 2; // 0 potencias, 1 × ÷ (y barra de fracción), 2 + −
type Scope = 'top' | 'g' | 'f';

export interface Note {
  /** Subexpresión que se calcula (LaTeX). */
  before: string;
  /** Cadena de igualdades completa «antes = … = resultado». */
  chain: string;
  value: Frac;
  kind: Op | '^' | 'f';
  scope: Scope;
}

export interface Round {
  phase: Phase;
  depth: number;
  notes: Note[];
  from: N;
  to: N;
}

function readyPhase(n: N): Phase | null {
  switch (n.k) {
    case 'p':
      return isLit(n.b) && isLit(n.e) ? 0 : null;
    case 'b':
      if (!isLit(n.l) || !isLit(n.r)) return null;
      return n.op === '+' || n.op === '-' ? 2 : 1;
    case 'f':
      return isLit(n.a) && isLit(n.d) ? 1 : null;
    default:
      return null;
  }
}

function collect(n: N, d: number, out: { depth: number; phase: Phase }[]): void {
  const p = readyPhase(n);
  if (p !== null) out.push({ depth: d, phase: p });
  switch (n.k) {
    case 'u':
      collect(n.x, d, out);
      break;
    case 'b':
      collect(n.l, d, out);
      collect(n.r, d, out);
      break;
    case 'p':
      collect(n.b, d, out);
      break;
    case 'g':
      collect(n.x, d + 1, out);
      break;
    case 'f':
      collect(n.a, d + 1, out);
      collect(n.d, d + 1, out);
      break;
    default:
      break;
  }
}

/** Quita los paréntesis cuyo contenido ya es un número. */
function normalize(n: N): N {
  switch (n.k) {
    case 'n':
      return n;
    case 'u':
      return { k: 'u', x: normalize(n.x) };
    case 'b':
      return { ...n, l: normalize(n.l), r: normalize(n.r) };
    case 'p':
      return { ...n, b: normalize(n.b) };
    case 'g': {
      const x = normalize(n.x);
      return isLit(x) ? x : { k: 'g', x };
    }
    case 'f':
      return { k: 'f', a: normalize(n.a), d: normalize(n.d) };
  }
}

/* --- cadenas de igualdades de una operación --- */

const rawF = (num: number, den: number): string => `${num < 0 ? '-' : ''}${den === 1 ? Math.abs(num) : `\\frac{${Math.abs(num)}}{${den}}`}`;
const rawFP = (num: number, den: number): string => (num < 0 ? `\\left(${rawF(num, den)}\\right)` : rawF(num, den));

function dedupe(parts: string[]): string[] {
  const out: string[] = [];
  for (const p of parts) if (out.length === 0 || out[out.length - 1] !== p) out.push(p);
  return out;
}

function chainOf(n: N, v: Frac, detail: boolean): string {
  const before = toTex(n);
  const after = toTex(lit(v));
  if (!detail) return `${before} = ${after}`;
  const mids: string[] = [];
  if (n.k === 'b') {
    const a = litVal(n.l);
    const b = litVal(n.r);
    if (n.op === '+' || n.op === '-') {
      if (!(a.d === 1 && b.d === 1)) {
        const L = lcm(a.d, b.d);
        const an = a.n * (L / a.d);
        const bn = b.n * (L / b.d);
        if (a.d !== b.d) mids.push(`${rawF(an, L)} ${n.op === '+' ? '+' : '-'} ${rawFP(bn, L)}`);
        const s = n.op === '+' ? an + bn : an - bn;
        mids.push(`\\frac{${fmt.terms([[an, ''], [n.op === '+' ? bn : -bn, '']])}}{${L}}`);
        mids.push(rawF(s, L));
      }
    } else if (n.op === '*') {
      if (!(a.d === 1 && b.d === 1)) mids.push(...mulMids(a, b));
    } else if (!(a.d === 1 && b.d === 1)) {
      const inv = lit(b.inv());
      const prod: N = mul(lit(a), inv);
      mids.push(toTex(prod));
      mids.push(...mulMids(a, b.inv()));
    }
  }
  return dedupe([before, ...mids, after]).join(' = ');
}

function mulMids(a: Frac, b: Frac): string[] {
  const sg = a.sign() * b.sign() < 0 ? '-' : '';
  const A = Math.abs(a.n);
  const B = Math.abs(b.n);
  const C = a.d;
  const D = b.d;
  const numr = `${A} \\cdot ${B}`;
  const den = C === 1 ? `${D}` : D === 1 ? `${C}` : `${C} \\cdot ${D}`;
  return [`${sg}\\frac{${numr}}{${den}}`, rawF(a.mul(b).sign() < 0 ? -(A * B) : A * B, C * D)];
}

/* --- aplicar una ronda --- */

interface Ctx {
  phase: Phase;
  depth: number;
  notes: Note[];
  detail: boolean;
  int: boolean;
}

function evalNode(n: N, c: Ctx, scope: Scope): N {
  const v = val(n);
  if (c.int && !v.isInt()) throw new Error('resultado no entero');
  const kind: Note['kind'] = n.k === 'p' ? '^' : n.k === 'f' ? 'f' : (n as { op: Op }).op;
  c.notes.push({ before: toTex(n), chain: chainOf(n, v, c.detail), value: v, kind, scope });
  return lit(v);
}

function apply(n: N, d: number, scope: Scope, c: Ctx): N {
  switch (n.k) {
    case 'n':
      return n;
    case 'u':
      return { k: 'u', x: apply(n.x, d, scope, c) };
    case 'b': {
      if (readyPhase(n) === c.phase && d === c.depth) return evalNode(n, c, scope);
      return { ...n, l: apply(n.l, d, scope, c), r: apply(n.r, d, scope, c) };
    }
    case 'p': {
      if (readyPhase(n) === c.phase && d === c.depth) return evalNode(n, c, scope);
      return { ...n, b: apply(n.b, d, scope, c) };
    }
    case 'g':
      return { k: 'g', x: apply(n.x, d + 1, 'g', c) };
    case 'f': {
      if (readyPhase(n) === c.phase && d === c.depth) return evalNode(n, c, scope);
      return { k: 'f', a: apply(n.a, d + 1, 'f', c), d: apply(n.d, d + 1, 'f', c) };
    }
  }
}

function maxMag(n: N): number {
  switch (n.k) {
    case 'n':
      return Math.max(Math.abs(n.v.n), n.v.d);
    case 'u':
    case 'g':
      return maxMag(n.x);
    case 'b':
      return Math.max(maxMag(n.l), maxMag(n.r));
    case 'p':
      return maxMag(n.b);
    case 'f':
      return Math.max(maxMag(n.a), maxMag(n.d));
  }
}

export interface SolveOpts {
  /** Exige que toda operación dé un entero (divisiones exactas). */
  int?: boolean;
  /** Muestra el detalle de las operaciones con fracciones. */
  detail?: boolean;
}

export interface Solved {
  rounds: Round[];
  value: Frac;
  /** Mayor valor absoluto (o numerador/denominador) que aparece en cualquier paso. */
  maxMag: number;
}

/** Reduce la expresión ronda por ronda. Lanza si algo no es válido. */
export function reduceAll(root: N, opts: SolveOpts = {}): Solved {
  let cur = normalize(root);
  const rounds: Round[] = [];
  let mag = maxMag(cur);
  for (let guard = 0; guard < 14 && !isLit(cur); guard++) {
    const ready: { depth: number; phase: Phase }[] = [];
    collect(cur, 0, ready);
    if (ready.length === 0) throw new Error('expresión atascada');
    const depth = Math.max(...ready.map((x) => x.depth));
    const phase = Math.min(...ready.filter((x) => x.depth === depth).map((x) => x.phase)) as Phase;
    const ctx: Ctx = { phase, depth, notes: [], detail: !!opts.detail, int: !!opts.int };
    const next = normalize(apply(cur, 0, 'top', ctx));
    rounds.push({ phase, depth, notes: ctx.notes, from: cur, to: next });
    mag = Math.max(mag, maxMag(next));
    cur = next;
  }
  if (!isLit(cur)) throw new Error('demasiadas rondas');
  return { rounds, value: litVal(cur), maxMag: mag };
}

/* -------------------------------------------------------------------------- */
/*  Solución paso a paso                                                       */
/* -------------------------------------------------------------------------- */

export function has(n: N, f: (x: N) => boolean): boolean {
  if (f(n)) return true;
  switch (n.k) {
    case 'u':
    case 'g':
      return has(n.x, f);
    case 'b':
      return has(n.l, f) || has(n.r, f);
    case 'p':
      return has(n.b, f);
    case 'f':
      return has(n.a, f) || has(n.d, f);
    default:
      return false;
  }
}

/** Respuesta numérica de un valor racional. */
export const ansOf = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.n) : ans.frac(v));

export function planText(root: N): string {
  const items: string[] = [];
  if (has(root, (x) => x.k === 'g')) items.push('lo que está dentro de los paréntesis');
  if (has(root, (x) => x.k === 'f')) items.push('el numerador y el denominador (la barra de fracción agrupa)');
  if (has(root, (x) => x.k === 'p')) items.push('las potencias');
  if (has(root, (x) => x.k === 'b' && (x.op === '*' || x.op === '/'))) items.push('las multiplicaciones y divisiones, de izquierda a derecha');
  if (has(root, (x) => x.k === 'b' && (x.op === '+' || x.op === '-'))) items.push('las sumas y restas, de izquierda a derecha');
  if (items.length < 2) return 'Calcula las operaciones en orden, de izquierda a derecha.';
  const head = items.slice(0, -1).join(', luego ');
  return `En esta expresión hay varias operaciones, así que respeta el orden: primero ${head}, y al final ${items[items.length - 1]}.`;
}

function roundText(rd: Round, first: boolean, detail: boolean): string {
  const kinds = new Set(rd.notes.map((x) => x.kind));
  const scopes = new Set(rd.notes.map((x) => x.scope));
  let prefix = '';
  if (rd.depth > 0) {
    prefix = scopes.has('g') && scopes.has('f') ? 'En los paréntesis y en la barra de fracción, ' : scopes.has('f') ? 'En el numerador y el denominador, ' : 'Dentro del paréntesis, ';
  }
  let body: string;
  let why = '';
  if (rd.phase === 0) {
    body = 'calcula las potencias.';
    why = ' Una potencia se calcula antes que cualquier multiplicación, suma o resta.';
  } else if (rd.phase === 1) {
    if (kinds.size === 1 && kinds.has('f')) body = 'divide el numerador entre el denominador.';
    else if (kinds.size === 1 && kinds.has('*')) body = detail ? 'multiplica los numeradores entre sí y los denominadores entre sí.' : 'multiplica.';
    else if (kinds.size === 1 && kinds.has('/')) body = detail ? 'divide: multiplica por el recíproco de la segunda fracción.' : 'divide.';
    else body = 'multiplica y divide de izquierda a derecha.';
    if (has(rd.to, (x) => x.k === 'b' && (x.op === '+' || x.op === '-'))) why = ' Multiplicar y dividir va antes que sumar y restar.';
  } else {
    if (kinds.size === 1 && kinds.has('+')) body = detail ? 'suma (con denominador común si hace falta).' : 'suma.';
    else if (kinds.size === 1 && kinds.has('-')) body = detail ? 'resta (con denominador común si hace falta).' : 'resta.';
    else body = 'suma y resta de izquierda a derecha.';
  }
  if (rd.depth > 0 && first) why = ' Lo que está agrupado se resuelve primero.' + why;
  const head = prefix ? prefix + body : body.charAt(0).toUpperCase() + body.slice(1);
  const shown = rd.notes.slice(0, 4).map((x) => `$${x.chain}$`);
  const tail = shown.length === 1 ? ` Aquí: ${shown[0]}.` : ` Aquí: ${shown.join('; ')}.`;
  return head + why + tail;
}

/** Pasos de solución a partir de las rondas (el primero explica el orden a seguir). */
export function solutionSteps(root: N, solved: Solved, detail = false): SolutionStep[] {
  const steps: SolutionStep[] = [step(planText(root))];
  let seenGroup = false;
  solved.rounds.forEach((rd, i) => {
    const text = roundText(rd, rd.depth > 0 && !seenGroup, detail);
    if (rd.depth > 0) seenGroup = true;
    const math = `${toTex(rd.from)} = ${toTex(rd.to)}`;
    const ask =
      i === 0 && solved.rounds.length >= 2
        ? { prompt: `¿Cuánto vale $${rd.notes[0].before}$?`, answer: ansOf(rd.notes[0].value) }
        : undefined;
    steps.push(step(text, math, ask));
  });
  return steps;
}

/** Primera subexpresión que se calcula (para las pistas). */
export const firstOp = (solved: Solved): string => solved.rounds[0].notes[0].before;

/* -------------------------------------------------------------------------- */
/*  Pequeñas ayudas de texto                                                   */
/* -------------------------------------------------------------------------- */

/** Factorización en primos en LaTeX: `2^{2} \cdot 3 \cdot 7`. */
export function factorTex(n: number): string {
  const f = primeFactors(Math.abs(n));
  return f.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join(' \\cdot ');
}

export { gcd, lcm, r };
