/**
 * Auxiliares compartidos por «Derivación implícita» y «Tangentes a curvas implícitas».
 *
 * Una curva implícita es una suma de términos `c·t(x, y)` a cada lado del signo igual. Cada término
 * conoce su derivada respecto a x (con la regla de la cadena ya aplicada): una lista de «átomos»,
 * donde los que llevan `yp = true` se multiplican por y′. De ahí salen, sin álgebra simbólica
 * externa, la ecuación derivada, el despeje de y′ y la fracción final (reducida y con signo limpio).
 */
import { Frac, fmt, ex, r, ans, step, gcd, evaluate, diff, toExpr } from '@/content/kit';
import type { Level, Oracle, Rng, SolutionStep } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Términos y átomos                                                          */
/* -------------------------------------------------------------------------- */

/** Un sumando de la derivada de un término: `c · cuerpo [· y′]`. */
export interface Atom {
  c: number;
  tex: string;
  ex: string;
  yp: boolean;
  /** Exponentes (i, j) si el cuerpo es el monomio x^i y^j. */
  mono?: [number, number];
}

export interface Term {
  tex: string;
  ex: string;
  atoms: Atom[];
  /** Necesita la regla del producto (x y y juntos). */
  prod: boolean;
  /** Función trascendente (trigonométrica o exponencial). */
  trans: boolean;
}

export interface Item {
  c: number;
  t: Term;
}

export interface Curve {
  lhs: Item[];
  rhs: Item[];
}

export interface Piece {
  c: number;
  tex: string;
  ex: string;
  mono?: [number, number];
}

const pwT = (v: string, n: number): string => (n === 0 ? '' : n === 1 ? v : `${v}^{${n}}`);
const pwE = (v: string, n: number): string => (n === 0 ? '' : n === 1 ? v : `${v}^${n}`);

function monoParts(i: number, j: number): { tex: string; ex: string } {
  return { tex: pwT('x', i) + pwT('y', j), ex: [pwE('x', i), pwE('y', j)].filter(Boolean).join('*') || '1' };
}

/** El término x^i y^j (i = j = 0 es la constante 1). */
export function mono(i: number, j: number): Term {
  const { tex, ex } = monoParts(i, j);
  const atoms: Atom[] = [];
  if (i > 0) {
    const p = monoParts(i - 1, j);
    atoms.push({ c: i, tex: p.tex, ex: p.ex, yp: false, mono: [i - 1, j] });
  }
  if (j > 0) {
    const p = monoParts(i, j - 1);
    atoms.push({ c: j, tex: p.tex, ex: p.ex, yp: true, mono: [i, j - 1] });
  }
  return { tex, ex, atoms, prod: i > 0 && j > 0, trans: false };
}

const at = (c: number, tex: string, ex: string, yp: boolean): Atom => ({ c, tex, ex, yp });
const sp = (tex: string, ex: string, atoms: Atom[], prod = false): Term => ({ tex, ex, atoms, prod, trans: true });

/** Términos con funciones trascendentes, con su derivada ya calculada. */
export const SP = {
  senY: sp(r`\sen y`, 'sin(y)', [at(1, r`\cos y`, 'cos(y)', true)]),
  cosY: sp(r`\cos y`, 'cos(y)', [at(-1, r`\sen y`, 'sin(y)', true)]),
  expY: sp(r`e^{y}`, 'e^y', [at(1, r`e^{y}`, 'e^y', true)]),
  xExpY: sp(r`x\,e^{y}`, 'x*e^y', [at(1, r`e^{y}`, 'e^y', false), at(1, r`x\,e^{y}`, 'x*e^y', true)], true),
  yExpY: sp(r`y\,e^{y}`, 'y*e^y', [at(1, r`e^{y}`, 'e^y', true), at(1, r`y\,e^{y}`, 'y*e^y', true)], true),
  yCosX: sp(r`y\cos x`, 'y*cos(x)', [at(-1, r`y\sen x`, 'y*sin(x)', false), at(1, r`\cos x`, 'cos(x)', true)], true),
  senXY: sp(r`\sen(xy)`, 'sin(x*y)', [at(1, r`y\cos(xy)`, 'y*cos(x*y)', false), at(1, r`x\cos(xy)`, 'x*cos(x*y)', true)], true),
  cosXY: sp(r`\cos(xy)`, 'cos(x*y)', [at(-1, r`y\sen(xy)`, 'y*sin(x*y)', false), at(-1, r`x\sen(xy)`, 'x*sin(x*y)', true)], true),
  expXY: sp(r`e^{xy}`, 'e^(x*y)', [at(1, r`y\,e^{xy}`, 'y*e^(x*y)', false), at(1, r`x\,e^{xy}`, 'x*e^(x*y)', true)], true),
} as const;

const I = (c: number, t: Term): Item => ({ c, t });
const M = mono;

/* -------------------------------------------------------------------------- */
/*  Sumas en LaTeX y en sintaxis del motor                                     */
/* -------------------------------------------------------------------------- */

export function exSum(list: { c: number; ex: string }[]): string {
  const parts: string[] = [];
  for (const { c, ex } of list) {
    if (c === 0) continue;
    const m = Math.abs(c);
    const core = ex === '1' ? String(m) : m === 1 ? ex : `${m}*${ex}`;
    parts.push(parts.length === 0 ? (c < 0 ? `-${core}` : core) : `${c < 0 ? '-' : '+'} ${core}`);
  }
  return parts.length ? parts.join(' ') : '0';
}

export const texSum = (list: { c: number; tex: string }[]): string =>
  fmt.terms(list.map((p): [number, string] => [p.c, p.tex]));

/** Los mismos términos acompañados de y′ (para el lado donde se agrupan). */
export const ypSum = (list: { c: number; tex: string }[]): string =>
  fmt.terms(list.map((p): [number, string] => [p.c, p.tex ? r`${p.tex}\,y'` : `y'`]));

const neg = (list: Piece[]): Piece[] => list.map((p) => ({ ...p, c: -p.c }));

function merge(list: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of list) {
    const f = out.find((q) => q.ex === p.ex);
    if (f) f.c += p.c;
    else out.push({ ...p });
  }
  return out.filter((p) => p.c !== 0);
}

const near = (x: number): boolean => Math.abs(x - Math.round(x)) < 1e-9;

/** Valor de Σ c·ex en (a, b). */
export function valAt(list: { c: number; ex: string }[], a: number, b: number): number {
  let s = 0;
  for (const p of list) s += p.c * evaluate(p.ex, { x: a, y: b });
  return s;
}

/** Valor entero de Σ c·ex en (a, b), o null si no es entero. */
export function intAt(list: { c: number; ex: string }[], a: number, b: number): number | null {
  const s = valAt(list, a, b);
  return Number.isFinite(s) && near(s) ? Math.round(s) : null;
}

/* -------------------------------------------------------------------------- */
/*  Análisis de una curva F(x, y) = 0                                          */
/* -------------------------------------------------------------------------- */

export interface Analysis {
  /** F = lado izquierdo − lado derecho. */
  F: Item[];
  Fex: string;
  /** Términos de la derivada de F sin y′ (es F_x). */
  N: Piece[];
  /** Coeficiente de y′ (es F_y). */
  D: Piece[];
}

export function analyze(cv: Curve): Analysis {
  const F: Item[] = [...cv.lhs, ...cv.rhs.map((it) => ({ c: -it.c, t: it.t }))];
  const N: Piece[] = [];
  const D: Piece[] = [];
  for (const it of F) {
    for (const a of it.t.atoms) (a.yp ? D : N).push({ c: it.c * a.c, tex: a.tex, ex: a.ex, mono: a.mono });
  }
  return { F, Fex: exSum(F.map((i) => ({ c: i.c, ex: i.t.ex }))), N: merge(N), D: merge(D) };
}

export const curveTex = (cv: Curve): string => `${texSum(cv.lhs.map((i) => ({ c: i.c, tex: i.t.tex })))} = ${texSum(cv.rhs.map((i) => ({ c: i.c, tex: i.t.tex })))}`;

/** Derivada de un lado de la ecuación, con y′ explícita y sin simplificar. */
function sideDeriv(items: Item[]): string {
  const pieces: { c: number; tex: string }[] = [];
  for (const it of items) {
    for (const a of it.t.atoms) pieces.push({ c: it.c * a.c, tex: a.yp ? (a.tex ? r`${a.tex}\,y'` : `y'`) : a.tex });
  }
  return texSum(pieces);
}

export interface Slope {
  /** y′ = u / v, con u y v enteros, v con primer coeficiente positivo y sin factor numérico común. */
  u: Piece[];
  v: Piece[];
  minus: boolean;
  numTex: string;
  denTex: string;
  /** y′ en LaTeX: `-\frac{…}{…}` o `\frac{…}{…}`. */
  tex: string;
  /** y′ en sintaxis del motor. */
  ex: string;
  /** −F_x / F_y sin reducir (como sale del despeje). */
  rawTex: string;
}

/** y′ = −F_x / F_y reducido; null si es degenerado (sin y′, sin x, o denominador constante). */
export function slopeOf(an: Analysis): Slope | null {
  if (an.N.length === 0 || an.D.length === 0) return null;
  if (an.D.every((p) => p.ex === '1')) return null;
  const nn = neg(an.N);
  let g = 0;
  for (const p of [...nn, ...an.D]) g = gcd(g, Math.abs(p.c));
  if (g === 0) return null;
  const sgn = an.D[0]!.c < 0 ? -1 : 1;
  const u = nn.map((p) => ({ ...p, c: (sgn * p.c) / g }));
  const v = an.D.map((p) => ({ ...p, c: (sgn * p.c) / g }));
  const minus = u.every((p) => p.c < 0);
  const numP = minus ? neg(u) : u;
  const numTex = texSum(numP);
  const denTex = texSum(v);
  return {
    u,
    v,
    minus,
    numTex,
    denTex,
    tex: `${minus ? '-' : ''}\\frac{${numTex}}{${denTex}}`,
    ex: `${minus ? '-' : ''}(${exSum(numP)})/(${exSum(v)})`,
    rawTex: `\\frac{${texSum(nn)}}{${texSum(an.D)}}`,
  };
}

/* -------------------------------------------------------------------------- */
/*  Generación de curvas                                                       */
/* -------------------------------------------------------------------------- */

export interface Sample {
  curve: Curve;
  an: Analysis;
  sl: Slope;
  a: number;
  b: number;
  /** Pendiente exacta en (a, b) (solo con `needPoint`). */
  m: Frac | null;
  hasProd: boolean;
  hasTrans: boolean;
}

interface Tpl {
  lhs: Item[];
  rhs: Item[];
  a: number;
  b: number;
  /** Si la plantilla puede dar y′ no definida en el punto (solo importa con `needPoint`). */
  skipPoint?: boolean;
}

/** Añade al lado derecho la constante que hace pasar la curva por (a, b); null si resulta 0. */
function close(lhs: Item[], rhs: Item[], a: number, b: number): Curve | null {
  const f = (items: Item[]): number => items.reduce((s, it) => s + it.c * evaluate(it.t.ex, { x: a, y: b }), 0);
  const k = f(lhs) - f(rhs);
  if (!Number.isFinite(k) || !near(k) || Math.round(k) === 0) return null;
  return { lhs, rhs: [...rhs, I(Math.round(k), M(0, 0))] };
}

const cf = (rng: Rng, max: number): number => rng.intNZ(-max, max);

function polyL1(rng: Rng): Tpl {
  const [m, n] = rng.pick([[2, 2], [2, 3], [3, 2], [3, 3]] as const);
  const s = rng.pick([1, 1, -1]);
  return { lhs: [I(1, M(m, 0)), I(s, M(0, n))], rhs: [], a: rng.intNZ(-4, 4), b: rng.intNZ(-4, 4) };
}

function polyL2(rng: Rng): Tpl {
  const a = rng.intNZ(-4, 4);
  const b = rng.intNZ(-4, 4);
  switch (rng.pick(['A', 'B', 'C', 'D', 'A', 'C'] as const)) {
    case 'A': {
      const [m, n] = rng.pick([[2, 2], [2, 3], [3, 2]] as const);
      return { lhs: [I(cf(rng, 4), M(m, 0)), I(cf(rng, 4), M(0, n))], rhs: [], a, b };
    }
    case 'B':
      return { lhs: [I(1, M(0, 2))], rhs: [I(1, M(3, 0)), I(cf(rng, 3), M(1, 0))], a, b };
    case 'C':
      return { lhs: [I(1, M(2, 0)), I(cf(rng, 3), M(1, 1)), I(rng.int(1, 3), M(0, 2))], rhs: [], a, b };
    default: {
      const c = cf(rng, 4);
      const shape = rng.pick([0, 1, 2]);
      const lhs = shape === 0 ? [I(1, M(2, 0)), I(c, M(1, 1))] : shape === 1 ? [I(c, M(1, 1)), I(1, M(0, 2))] : [I(1, M(3, 0)), I(c, M(1, 1))];
      return { lhs, rhs: [], a, b };
    }
  }
}

function polyL3(rng: Rng): Tpl {
  const a = rng.intNZ(-3, 3);
  const b = rng.intNZ(-3, 3);
  switch (rng.pick(['E', 'F', 'G', 'E', 'F'] as const)) {
    case 'E': {
      const shapes: [[number, number], [number, number]][] = [
        [[2, 1], [1, 2]],
        [[2, 2], [1, 1]],
        [[3, 1], [1, 3]],
        [[2, 1], [0, 3]],
        [[1, 2], [3, 0]],
        [[2, 3], [1, 1]],
      ];
      const [p, q] = rng.pick(shapes);
      return { lhs: [I(cf(rng, 3), M(p[0], p[1])), I(cf(rng, 3), M(q[0], q[1]))], rhs: [], a, b };
    }
    case 'F':
      return {
        lhs: [I(rng.int(1, 3), M(2, 0)), I(rng.int(1, 3), M(0, 2)), I(cf(rng, 5), M(1, 0)), I(cf(rng, 5), M(0, 1))],
        rhs: [],
        a,
        b,
      };
    default:
      return { lhs: [I(1, M(3, 0)), I(1, M(0, 3)), I(cf(rng, 4), M(1, 1))], rhs: [], a, b };
  }
}

/** Trascendentes con la y en un eje (b = 0 o a = 0) para que las constantes salgan enteras. */
function transL1(rng: Rng, needPoint: boolean): Tpl {
  const pool = needPoint ? [SP.senY, SP.expY] : [SP.senY, SP.expY, SP.cosY];
  const tr = rng.pick(pool);
  return { lhs: [I(cf(rng, 3), M(rng.int(1, 3), 0)), I(rng.pick([1, 1, 2, -1]), tr)], rhs: [], a: rng.intNZ(-3, 3), b: 0 };
}

function transL2(rng: Rng): Tpl {
  switch (rng.pick(['a', 'b', 'c', 'd'] as const)) {
    case 'a':
      return { lhs: [I(cf(rng, 3), SP.xExpY), I(cf(rng, 3), M(0, 1))], rhs: [], a: rng.intNZ(-3, 3), b: 0 };
    case 'b':
      return { lhs: [I(1, M(rng.int(1, 3), 0)), I(cf(rng, 3), SP.yExpY)], rhs: [], a: rng.intNZ(-3, 3), b: 0 };
    case 'c':
      return { lhs: [I(cf(rng, 3), SP.yCosX), I(cf(rng, 4), M(1, 0)), I(rng.pick([0, 1, -1, 2]), M(2, 0))].filter((i) => i.c !== 0), rhs: [], a: 0, b: rng.intNZ(-4, 4) };
    default:
      return { lhs: [I(cf(rng, 3), SP.senY), I(cf(rng, 3), M(1, 1)), I(cf(rng, 3), M(2, 0))], rhs: [], a: rng.intNZ(-3, 3), b: 0 };
  }
}

function transL3(rng: Rng): Tpl {
  const a = rng.intNZ(-3, 3);
  switch (rng.pick(['a', 'b', 'c'] as const)) {
    case 'a':
      return { lhs: [I(1, SP.expXY), I(cf(rng, 3), M(2, 0)), I(cf(rng, 3), M(0, 1))], rhs: [], a, b: 0 };
    case 'b':
      return { lhs: [I(1, SP.senXY), I(cf(rng, 3), M(1, 0)), I(cf(rng, 3), M(0, 1))], rhs: [], a, b: 0 };
    default:
      return { lhs: [I(1, SP.cosXY), I(cf(rng, 3), M(2, 0)), I(cf(rng, 3), M(0, 1))], rhs: [], a, b: 0 };
  }
}

export type CurveKind = 'poly' | 'trans' | 'mix';

/**
 * Curva aleatoria que pasa por un punto entero (a, b). `kind` elige la familia; el nivel, la estructura.
 * Con `needPoint`, y′ queda definida y es distinta de 0 en (a, b).
 */
export function sampleCurve(rng: Rng, level: Level, kind: CurveKind, needPoint: boolean): Sample {
  for (let i = 0; i < 400; i++) {
    const useTrans = kind === 'trans' || (kind === 'mix' && level >= 2 && rng.bool(level === 2 ? 0.4 : 0.5));
    let tpl: Tpl;
    if (useTrans) tpl = level === 1 ? transL1(rng, needPoint) : level === 2 ? transL2(rng) : transL3(rng);
    else tpl = level === 1 ? polyL1(rng) : level === 2 ? polyL2(rng) : polyL3(rng);
    const curve = close(tpl.lhs, tpl.rhs, tpl.a, tpl.b);
    if (!curve) continue;
    const an = analyze(curve);
    const sl = slopeOf(an);
    if (!sl) continue;
    let m: Frac | null = null;
    if (needPoint) {
      const nv = intAt(an.N, tpl.a, tpl.b);
      const dv = intAt(an.D, tpl.a, tpl.b);
      if (nv === null || dv === null || nv === 0 || dv === 0) continue;
      m = Frac.of(-nv, dv);
    }
    const items = [...curve.lhs, ...curve.rhs];
    return {
      curve,
      an,
      sl,
      a: tpl.a,
      b: tpl.b,
      m,
      hasProd: items.some((it) => it.t.prod),
      hasTrans: items.some((it) => it.t.trans),
    };
  }
  throw new Error('sampleCurve: no se encontró una curva válida');
}

/** Dominio de muestreo para las respuestas con funciones trascendentes (evita desbordes de e^{xy}). */
export const transDomain = (s: Sample): Record<string, [number, number]> | undefined =>
  s.hasTrans ? { x: [-2, 2], y: [-2, 2] } : undefined;

/* -------------------------------------------------------------------------- */
/*  Oráculos independientes (derivadas parciales del motor)                    */
/* -------------------------------------------------------------------------- */

function partials(an: Analysis): { fx: string; fy: string } {
  return { fx: toExpr(diff(an.Fex, 'x')), fy: toExpr(diff(an.Fex, 'y')) };
}

/** La respuesta (expr en x, y) es −F_x/F_y. */
export function slopeOracle(an: Analysis): Oracle {
  const { fx, fy } = partials(an);
  return { kind: 'equiv', expr: `-(${fx})/(${fy})`, vars: ['x', 'y'] };
}

/** La respuesta (número) es −F_x/F_y en (a, b). */
export function slopeValueOracle(an: Analysis, a: number, b: number): Oracle {
  const { fx, fy } = partials(an);
  return { kind: 'value', expr: `-(${fx})/(${fy})`, at: { x: a, y: b } };
}

/** La respuesta (número) es y″ en (a, b): y″ = −(F_xx + 2F_xy y′ + F_yy y′²)/F_y. */
export function secondValueOracle(an: Analysis, a: number, b: number): Oracle {
  const { fx, fy } = partials(an);
  const fxx = toExpr(diff(fx, 'x'));
  const fxy = toExpr(diff(fx, 'y'));
  const fyy = toExpr(diff(fy, 'y'));
  const m = `(-(${fx})/(${fy}))`;
  return { kind: 'value', expr: `-((${fxx}) + 2*(${fxy})*${m} + (${fyy})*${m}^2)/(${fy})`, at: { x: a, y: b } };
}

/* -------------------------------------------------------------------------- */
/*  Pasos de solución                                                          */
/* -------------------------------------------------------------------------- */

const nz = (n: number): string => fmt.num(n);

/**
 * Los pasos de «derivar implícitamente y despejar y′». Con `compact`, dos pasos (para temas que ya
 * dan por sabida la técnica); sin él, tres o cuatro.
 */
export function implicitSteps(s: Sample, compact = false): SolutionStep[] {
  const { curve, an, sl } = s;
  const dom = transDomain(s);
  const dEq = `${sideDeriv(curve.lhs)} = ${sideDeriv(curve.rhs)}`;
  const rhsPieces = neg(an.N);
  const solve = `\\frac{dy}{dx} = ${sl.rawTex}${sl.rawTex === sl.tex ? '' : ` = ${sl.tex}`}`;
  const extra = [
    s.hasProd ? r` Donde $x$ y $y$ aparecen multiplicadas se usa además la regla del producto.` : '',
    s.hasTrans ? r` Usa las derivadas de las funciones trigonométricas y de $e^{u}$; si dependen de $y$, llevan además la regla de la cadena.` : '',
  ].join('');
  const s1 = step(
    r`Deriva **ambos lados** respecto a $x$. Como $y$ depende de $x$, cada término con $y$ lleva la regla de la cadena y deja un factor $y' = \frac{dy}{dx}$.${extra}`,
    dEq,
  );
  if (compact) {
    return [
      s1,
      step(
        r`Pasa a un lado los términos con $y'$, factoriza $y'$ y divide entre lo que lo multiplica (que debe ser distinto de $0$).`,
        solve,
        { prompt: r`¿Qué expresión multiplica a $y'$ al factorizar?`, answer: ans.expr(exSum(an.D), { vars: ['x', 'y'], domain: dom }) },
      ),
    ];
  }
  const out: SolutionStep[] = [s1];
  out.push(
    step(
      r`Reúne en el lado izquierdo todos los términos que llevan $y'$ y pasa los demás al derecho (cambian de signo).`,
      `${ypSum(an.D)} = ${texSum(rhsPieces)}`,
      { prompt: r`¿Cuánto vale el lado derecho (todo lo que no lleva $y'$)?`, answer: ans.expr(exSum(rhsPieces), { vars: ['x', 'y'], domain: dom }) },
    ),
  );
  if (an.D.length > 1) {
    out.push(
      step(
        r`Factoriza $y'$ en el lado izquierdo.`,
        `\\left(${texSum(an.D)}\\right)y' = ${texSum(rhsPieces)}`,
        { prompt: r`¿Qué expresión multiplica a $y'$?`, answer: ans.expr(exSum(an.D), { vars: ['x', 'y'], domain: dom }) },
      ),
    );
  }
  out.push(
    step(
      r`Divide entre lo que multiplica a $y'$ (siempre que $${sl.denTex} \neq 0$)${sl.rawTex === sl.tex ? '' : ' y simplifica'}.`,
      solve,
    ),
  );
  return out;
}

/** Un solo paso: derivar implícitamente y despejar y′ (para temas que ya dan por sabida la técnica). */
export function implicitOneStep(s: Sample): SolutionStep {
  const { curve, sl, an } = s;
  const dEq = `${sideDeriv(curve.lhs)} = ${sideDeriv(curve.rhs)}`;
  return step(
    r`Halla $\frac{dy}{dx}$ con derivación implícita: deriva ambos lados respecto a $x$ (cada $y$ deja un factor $y'$), reúne los términos con $y'$, factoriza y despeja.`,
    `${dEq} \\quad\\Longrightarrow\\quad \\frac{dy}{dx} = ${sl.tex}`,
    { prompt: r`¿Cuánto vale $\frac{dy}{dx}$ en términos de $x$ y $y$?`, answer: ans.implicit(sl.ex, an.Fex, { vars: ['x', 'y'], domain: transDomain(s) }) },
  );
}

/** Valor de y′ en (a, b) mostrado como sustitución en el numerador y el denominador. */
export function slopeAtStep(s: Sample): SolutionStep {
  const { sl, a, b, m } = s;
  const numP = sl.minus ? neg(sl.u) : sl.u;
  const nv = intAt(numP, a, b)!;
  const dv = intAt(sl.v, a, b)!;
  const fracStr = `${sl.minus ? '-' : ''}\\frac{${nv}}{${nz(dv)}}`;
  const mathFrac = Math.abs(dv) === 1 || fracStr === fmt.num(m!) ? '' : `${fracStr} = `;
  return step(
    r`Sustituye $x = ${a}$ y $y = ${b}$: el numerador $${sl.numTex}$ vale $${nv}$ y el denominador $${sl.denTex}$ vale $${dv}$.`,
    `\\left.\\frac{dy}{dx}\\right|_{(${a},\\,${b})} = ${mathFrac}${fmt.num(m!)}`,
    { prompt: r`¿Cuánto vale el denominador $${sl.denTex}$ en el punto?`, answer: ans.num(dv) },
  );
}

/* -------------------------------------------------------------------------- */
/*  Segunda derivada (solo curvas polinomiales)                                */
/* -------------------------------------------------------------------------- */

interface DPieces {
  non: Piece[];
  yp: Piece[];
}

/** Derivada total respecto a x de una suma de monomios x^i y^j (y′ aparece al derivar y). */
function totalDeriv(list: Piece[]): DPieces {
  const non: Piece[] = [];
  const yp: Piece[] = [];
  for (const p of list) {
    const [i, j] = p.mono ?? [0, 0];
    for (const at of mono(i, j).atoms) (at.yp ? yp : non).push({ c: p.c * at.c, tex: at.tex, ex: at.ex, mono: at.mono });
  }
  return { non: merge(non), yp: merge(yp) };
}

const dTex = (d: DPieces): string =>
  fmt.terms([
    ...d.non.map((p): [number, string] => [p.c, p.tex]),
    ...d.yp.map((p): [number, string] => [p.c, p.tex ? r`${p.tex}\,y'` : `y'`]),
  ]);

export interface Second {
  value: Frac;
  steps: SolutionStep[];
}

/** y″ en (a, b) para una curva polinomial: regla del cociente sobre y′ = u/v. */
export function secondDerivative(s: Sample): Second {
  const { sl, a, b } = s;
  const m = s.m!;
  const u = sl.u;
  const v = sl.v;
  const du = totalDeriv(u);
  const dv = totalDeriv(v);
  const uv = intAt(u, a, b)!;
  const vv = intAt(v, a, b)!;
  const val = (d: DPieces): Frac => {
    const non = intAt(d.non, a, b);
    const yp = intAt(d.yp, a, b);
    if (non === null || yp === null) throw new Error('secondDerivative: valor no entero');
    return Frac.of(non).add(m.mul(yp));
  };
  const duv = val(du);
  const dvv = val(dv);
  const value = duv.mul(vv).sub(Frac.of(uv).mul(dvv)).div(Frac.of(vv).mul(vv));
  const uT = texSum(u);
  const vT = texSum(v);
  const rows = (l: [string, string][]): string => `\\begin{aligned} ${l.map(([p, q]) => `${p} &= ${q}`).join(' \\\\ ')} \\end{aligned}`;
  const steps: SolutionStep[] = [
    step(
      r`Para derivar de nuevo, escribe $y'$ como cociente $\frac{u}{v}$ y usa la regla del cociente. Recuerda que $y$ sigue dependiendo de $x$, así que al derivar $y$ aparece otra vez $y'$.`,
      rows([
        [`u`, uT],
        [`v`, vT],
        [`y''`, r`\frac{u'\,v - u\,v'}{v^{2}}`],
      ]),
    ),
    step(
      r`Deriva $u$ y $v$ respecto a $x$.`,
      rows([
        [`u'`, dTex(du)],
        [`v'`, dTex(dv)],
      ]),
    ),
    step(
      r`Evalúa en el punto $${fmt.point(a, b)}$, usando $y' = ${fmt.num(m)}$ donde aparezca $y'$.`,
      rows([
        [`u`, nz(uv)],
        [`u'`, fmt.num(duv)],
        [`v`, nz(vv)],
        [`v'`, fmt.num(dvv)],
      ]),
      { prompt: r`¿Cuánto vale $v'$ en el punto?`, answer: ans.frac(dvv) },
    ),
    step(
      r`Sustituye en la regla del cociente y calcula.`,
      r`y'' = \frac{${fmt.paren(duv)}\cdot ${fmt.paren(vv)} - ${fmt.paren(uv)}\cdot ${fmt.paren(dvv)}}{${fmt.paren(vv)}^{2}} = ${fmt.num(value)}`,
    ),
  ];
  return { value, steps };
}

/* -------------------------------------------------------------------------- */
/*  Rectas                                                                     */
/* -------------------------------------------------------------------------- */

/** Recta y = m x + k con pendiente y ordenada racionales: LaTeX y motor. */
export function lineForms(m: Frac, a: number, b: number): { tex: string; ex: string; k: Frac } {
  const k = Frac.of(b).sub(m.mul(a));
  return { tex: fmt.terms([[m, 'x'], [k, '']]), ex: ex.terms([[m, 'x'], [k, '']]), k };
}
