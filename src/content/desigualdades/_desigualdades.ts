/**
 * Utilidades compartidas por los temas de la unidad «desigualdades» (no es un tema).
 *  - Relaciones (<, ≤, >, ≥) y su inversión.
 *  - Conjuntos de la recta real como uniones de intervalos exactos (con `Frac`): unión,
 *    intersección, LaTeX, sintaxis del motor y recta numérica.
 *  - Tabla de signos para productos y cocientes de factores lineales.
 */
import { Frac, ans, ex, fmt, numberline, step, table, r } from '@/content/kit';
import type { ColorName, NumberLineSpec, Numeric, Rng, SolutionStep, TableSpec } from '@/content/kit';

/* -------------------------------------------------------------------------- */
/*  Relaciones                                                                 */
/* -------------------------------------------------------------------------- */

export type Rel = 'lt' | 'le' | 'gt' | 'ge';

export const ALL_RELS: Rel[] = ['lt', 'le', 'gt', 'ge'];

/** Símbolo en LaTeX. */
export const REL_TEX: Record<Rel, string> = { lt: '<', le: r`\le`, gt: '>', ge: r`\ge` };

/** Sentido contrario: lo que ocurre al multiplicar o dividir por un número negativo. */
export function flipRel(rel: Rel): Rel {
  return rel === 'lt' ? 'gt' : rel === 'le' ? 'ge' : rel === 'gt' ? 'lt' : 'le';
}

export const isStrict = (rel: Rel): boolean => rel === 'lt' || rel === 'gt';
export const isLess = (rel: Rel): boolean => rel === 'lt' || rel === 'le';

export const randRel = (rng: Rng): Rel => rng.pick(ALL_RELS);

/** `lhs ⋚ rhs` en LaTeX. */
export const ineq = (lhs: string, rel: Rel, rhs: string): string => `${lhs} ${REL_TEX[rel]} ${rhs}`;

/** Cadena `x ⋚ y ⋚ z` en LaTeX. */
export const chain3 = (x: string, ra: Rel, y: string, rb: Rel, z: string): string =>
  `${x} ${REL_TEX[ra]} ${y} ${REL_TEX[rb]} ${z}`;

/** «resta» / «suma» según el signo del término que se quiere eliminar. */
export const undoWord = (v: Numeric): string => (Frac.from(v).sign() > 0 ? 'resta' : 'suma');

/**
 * Cadena de resolución de `a x + b ⋚ d` (a, b enteros): la desigualdad, el paso de la constante y
 * la división final (con inversión si a < 0). `text` describe las operaciones en minúscula.
 */
export function linChain(a: number, b: number, rel: Rel, d: Numeric): { math: string; text: string; x0: Frac; rel: Rel } {
  const sol = solveLinear(a, b, rel, d);
  const parts = [ineq(fmt.linear(a, b), rel, fmt.num(d))];
  if (b !== 0) parts.push(ineq(fmt.coef(a, 'x'), rel, fmt.num(sol.rhs)));
  if (a !== 1) parts.push(ineq('x', sol.rel, fmt.num(sol.x0)));
  const bits: string[] = [];
  if (b !== 0) bits.push(`${undoWord(b)} $${Math.abs(b)}$`);
  if (a !== 1) {
    bits.push(a > 0 ? `divide entre $${a}$` : `divide entre $${a}$ e **invierte el sentido** (es negativo)`);
  }
  return { math: parts.join(r` \;\Rightarrow\; `), text: bits.join(' y luego '), x0: sol.x0, rel: sol.rel };
}

/** Resuelve `A x + B ⋚ D`: devuelve `x ⋚' x0` (el sentido cambia si A < 0). */
export function solveLinear(A: Numeric, B: Numeric, rel: Rel, D: Numeric): { x0: Frac; rel: Rel; flipped: boolean; rhs: Frac } {
  const a = Frac.from(A);
  const rhs = Frac.from(D).sub(B);
  const flipped = a.sign() < 0;
  return { x0: rhs.div(a), rel: flipped ? flipRel(rel) : rel, flipped, rhs };
}

/* -------------------------------------------------------------------------- */
/*  Conjuntos de la recta real                                                 */
/* -------------------------------------------------------------------------- */

export type End = Frac | '-inf' | 'inf';

/** Un trozo: `lo`..`hi`; un punto suelto es `lo = hi` con ambos extremos incluidos. */
export interface Piece {
  lo: End;
  hi: End;
  loC: boolean;
  hiC: boolean;
}

export function cmpEnd(a: End, b: End): number {
  if (a === b) return 0;
  if (a === '-inf') return -1;
  if (b === '-inf') return 1;
  if (a === 'inf') return 1;
  if (b === 'inf') return -1;
  return a.cmp(b);
}

const isPoint = (p: Piece): boolean => p.lo !== '-inf' && p.lo !== 'inf' && cmpEnd(p.lo, p.hi) === 0;

/** Semirrecta de las soluciones de `x ⋚ x0`. */
export function rayFor(rel: Rel, x0: Frac): Piece {
  switch (rel) {
    case 'lt':
      return { lo: '-inf', hi: x0, loC: false, hiC: false };
    case 'le':
      return { lo: '-inf', hi: x0, loC: false, hiC: true };
    case 'gt':
      return { lo: x0, hi: 'inf', loC: false, hiC: false };
    default:
      return { lo: x0, hi: 'inf', loC: true, hiC: false };
  }
}

const nonEmpty = (p: Piece): boolean => {
  const c = cmpEnd(p.lo, p.hi);
  return c < 0 || (c === 0 && p.loC && p.hiC && p.lo !== '-inf' && p.lo !== 'inf');
};

/** Ordena, descarta trozos vacíos y fusiona los que se solapan o se tocan en un extremo incluido. */
export function norm(pieces: Piece[]): Piece[] {
  const sorted = pieces
    .filter(nonEmpty)
    .map((p) => ({ ...p }))
    .sort((a, b) => {
      const c = cmpEnd(a.lo, b.lo);
      if (c !== 0) return c;
      return a.loC === b.loC ? 0 : a.loC ? -1 : 1;
    });
  const out: Piece[] = [];
  for (const p of sorted) {
    const cur = out[out.length - 1];
    if (!cur) {
      out.push(p);
      continue;
    }
    const c = cmpEnd(p.lo, cur.hi);
    if (c < 0 || (c === 0 && (cur.hiC || p.loC))) {
      const h = cmpEnd(p.hi, cur.hi);
      if (h > 0) {
        cur.hi = p.hi;
        cur.hiC = p.hiC;
      } else if (h === 0) cur.hiC = cur.hiC || p.hiC;
    } else out.push(p);
  }
  return out;
}

export const unionSets = (a: Piece[], b: Piece[]): Piece[] => norm([...a, ...b]);

export function intersectSets(a: Piece[], b: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of a) {
    for (const q of b) {
      const cl = cmpEnd(p.lo, q.lo);
      const lo = cl >= 0 ? p.lo : q.lo;
      const loC = cl === 0 ? p.loC && q.loC : cl > 0 ? p.loC : q.loC;
      const ch = cmpEnd(p.hi, q.hi);
      const hi = ch <= 0 ? p.hi : q.hi;
      const hiC = ch === 0 ? p.hiC && q.hiC : ch < 0 ? p.hiC : q.hiC;
      out.push({ lo, hi, loC, hiC });
    }
  }
  return norm(out);
}

export const isAllReals = (ps: Piece[]): boolean => ps.length === 1 && ps[0]!.lo === '-inf' && ps[0]!.hi === 'inf';

/** ¿Pertenece el número `x` al conjunto? (para comprobaciones numéricas) */
export function contains(ps: Piece[], x: number): boolean {
  return ps.some((p) => {
    const lo = p.lo === '-inf' ? -Infinity : p.lo === 'inf' ? Infinity : p.lo.toNumber();
    const hi = p.hi === 'inf' ? Infinity : p.hi === '-inf' ? -Infinity : p.hi.toNumber();
    return (x > lo || (p.loC && x === lo)) && (x < hi || (p.hiC && x === hi));
  });
}

/** LaTeX del conjunto: `(-\infty, 2] \cup (3, \infty)`; vacío = `\varnothing`; todo = `(-\infty, \infty)`. */
export function setTex(ps: Piece[], decimal = false): string {
  if (ps.length === 0) return r`\varnothing`;
  const e = (x: End): Numeric | '-inf' | 'inf' => (decimal && x !== '-inf' && x !== 'inf' ? x.toNumber() : x);
  return fmt.union(
    ...ps.map((p) => (isPoint(p) ? fmt.set([e(p.lo) as Numeric]) : fmt.interval(e(p.lo), e(p.hi), p.loC, p.hiC))),
  );
}

/** Sintaxis del motor del conjunto: `(-inf, 2] U (3, inf)`, `vacio`, `R`, `{2}`. */
export function setEx(ps: Piece[]): string {
  if (ps.length === 0) return 'vacio';
  if (isAllReals(ps)) return 'R';
  return ex.union(...ps.map((p) => (isPoint(p) ? ex.set([p.lo as Frac]) : ex.interval(p.lo, p.hi, p.loC, p.hiC))));
}

export const numWord = (f: Frac): string => fmt.num(f).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, '$1/$2');

/** Descripción en palabras (para el texto alternativo de las figuras). */
export function describeSet(ps: Piece[]): string {
  if (ps.length === 0) return 'ningún número';
  if (isAllReals(ps)) return 'todos los números reales';
  return ps
    .map((p) => {
      if (isPoint(p)) return `solo el número ${numWord(p.lo as Frac)}`;
      if (p.lo === '-inf') return `los números menores ${p.hiC ? 'o iguales ' : ''}que ${numWord(p.hi as Frac)}`;
      if (p.hi === 'inf') return `los números mayores ${p.loC ? 'o iguales ' : ''}que ${numWord(p.lo as Frac)}`;
      return `los números entre ${numWord(p.lo as Frac)} (${p.loC ? 'incluido' : 'sin incluir'}) y ${numWord(p.hi as Frac)} (${p.hiC ? 'incluido' : 'sin incluir'})`;
    })
    .join(', y también ');
}

/**
 * Recta numérica con el conjunto resaltado. Rotula los extremos finitos.
 * `extra`: números que deben caber en la ventana aunque no sean extremos.
 */
export function setLine(
  ps: Piece[],
  opts: { color?: ColorName; extra?: number[]; labels?: boolean; decimal?: boolean; alt?: string } = {},
): NumberLineSpec {
  const color = opts.color ?? 'azul';
  const lab = (f: Frac): string => (opts.decimal ? fmt.num(f.toNumber()) : fmt.num(f));
  const finite: number[] = [...(opts.extra ?? [])];
  for (const p of ps) {
    if (p.lo !== '-inf' && p.lo !== 'inf') finite.push(p.lo.toNumber());
    if (p.hi !== '-inf' && p.hi !== 'inf') finite.push(p.hi.toNumber());
  }
  let lo = -5;
  let hi = 5;
  if (finite.length) {
    lo = Math.floor(Math.min(...finite)) - 3;
    hi = Math.ceil(Math.max(...finite)) + 3;
    if (hi - lo < 8) {
      const pad = Math.ceil((8 - (hi - lo)) / 2);
      lo -= pad;
      hi += pad;
    }
  }
  const intervals: NonNullable<NumberLineSpec['intervals']> = [];
  const points: NonNullable<NumberLineSpec['points']> = [];
  const showLabels = opts.labels ?? true;
  for (const p of ps) {
    if (isPoint(p)) {
      const x = (p.lo as Frac).toNumber();
      points.push({ x, color, label: showLabels ? lab(p.lo as Frac) : undefined });
      continue;
    }
    intervals.push({
      from: p.lo === '-inf' ? '-inf' : (p.lo as Frac).toNumber(),
      to: p.hi === 'inf' ? 'inf' : (p.hi as Frac).toNumber(),
      fromClosed: p.loC,
      toClosed: p.hiC,
      color,
    });
    if (showLabels) {
      if (p.lo !== '-inf') points.push({ x: (p.lo as Frac).toNumber(), open: !p.loC, color, label: lab(p.lo as Frac) });
      if (p.hi !== 'inf') points.push({ x: (p.hi as Frac).toNumber(), open: !p.hiC, color, label: lab(p.hi as Frac) });
    }
  }
  return numberline({
    range: [lo, hi],
    intervals,
    points,
    alt:
      opts.alt ??
      `Recta numérica con resaltado ${describeSet(ps)}. Un círculo lleno indica que el extremo está incluido y uno vacío, que no.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Factores lineales y tabla de signos                                        */
/* -------------------------------------------------------------------------- */

/** El factor `(a x + b)^e` con a y b enteros, a ≠ 0, e ≥ 1. */
export interface Factor {
  a: number;
  b: number;
  e: number;
}

export const rootOf = (f: Factor): Frac => Frac.of(-f.b, f.a);

/** Texto del factor: `x`, `(x + 2)`, `(4 - x)`, `(2x - 1)^{2}`. */
export function factorTex(f: Factor, bare = false): string {
  const lin = f.a < 0 ? fmt.terms([[f.b, ''], [f.a, 'x']]) : fmt.linear(f.a, f.b);
  if (f.a === 1 && f.b === 0) return f.e === 1 ? 'x' : `x^{${f.e}}`;
  if (f.e === 1) return bare ? lin : `(${lin})`;
  return `(${lin})^{${f.e}}`;
}

/** Producto de factores en LaTeX. */
export const productTex = (fs: Factor[]): string => fs.map((f) => factorTex(f)).join('');

/** Producto sin paréntesis externos si hay un solo factor (para numeradores y denominadores). */
const partTex = (fs: Factor[]): string => (fs.length === 1 ? factorTex(fs[0]!, true) : productTex(fs));

/** `N/D` en LaTeX (solo el numerador si no hay denominador). */
export function ratioTex(num: Factor[], den: Factor[]): string {
  const n = num.length ? partTex(num) : '1';
  return den.length ? r`\frac{${n}}{${partTex(den)}}` : n;
}

/** Valor de `Π num / Π den` en `t`. */
export function evalFactors(num: Factor[], den: Factor[], t: Numeric): Frac {
  let v = Frac.of(1);
  const x = Frac.from(t);
  for (const f of num) v = v.mul(Frac.of(f.a).mul(x).add(f.b).pow(f.e));
  for (const f of den) v = v.div(Frac.of(f.a).mul(x).add(f.b).pow(f.e));
  return v;
}

const signStr = (s: number): string => (s > 0 ? '$+$' : s < 0 ? '$-$' : '$0$');

export interface Col {
  lo: End;
  hi: End;
  t: Frac;
  /** Signo (±1) de cada factor, numerador primero y luego denominador. */
  signs: number[];
  sign: number;
}

export interface Chart {
  /** Puntos críticos distintos, de menor a mayor. */
  crit: Frac[];
  /** Raíces del numerador que no anulan el denominador. */
  zeros: Frac[];
  /** Raíces del denominador (siempre excluidas). */
  holes: Frac[];
  cols: Col[];
  solution: Piece[];
  table: TableSpec;
}

function testPoint(lo: End, hi: End): Frac {
  if (lo === '-inf') {
    const h = (hi as Frac).toNumber();
    return Frac.of(h > 0 ? 0 : Math.ceil(h) - 1);
  }
  if (hi === 'inf') {
    const l = (lo as Frac).toNumber();
    return Frac.of(l < 0 ? 0 : Math.floor(l) + 1);
  }
  const l = (lo as Frac).toNumber();
  const h = (hi as Frac).toNumber();
  let best: number | null = null;
  for (let k = Math.floor(l) + 1; k < h; k++) {
    if (best === null || Math.abs(k) < Math.abs(best)) best = k;
  }
  return best !== null ? Frac.of(best) : (lo as Frac).add(hi as Frac).div(2);
}

/**
 * Tabla de signos de `Π num / Π den ⋚ 0` (el cociente es un producto si `den` está vacío).
 * `resultLabel`: nombre de la última fila.
 */
export function signChart(num: Factor[], den: Factor[], rel: Rel, resultLabel?: string): Chart {
  const holes: Frac[] = [];
  for (const f of den) {
    const z = rootOf(f);
    if (!holes.some((h) => h.equals(z))) holes.push(z);
  }
  const zeros: Frac[] = [];
  const crit: Frac[] = [];
  for (const f of [...num, ...den]) {
    const z = rootOf(f);
    if (!crit.some((c) => c.equals(z))) crit.push(z);
  }
  for (const f of num) {
    const z = rootOf(f);
    if (!holes.some((h) => h.equals(z)) && !zeros.some((c) => c.equals(z))) zeros.push(z);
  }
  crit.sort((a, b) => a.cmp(b));
  zeros.sort((a, b) => a.cmp(b));
  holes.sort((a, b) => a.cmp(b));

  const all = [...num, ...den];
  const bounds: End[] = ['-inf', ...crit, 'inf'];
  const cols: Col[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const lo = bounds[i]!;
    const hi = bounds[i + 1]!;
    const t = testPoint(lo, hi);
    const signs: number[] = all.map((f): number => {
      const s = Frac.of(f.a).mul(t).add(f.b).sign();
      return f.e % 2 === 0 ? 1 : s;
    });
    cols.push({ lo, hi, t, signs, sign: signs.reduce<number>((acc, s) => acc * s, 1) });
  }

  const wantPositive = rel === 'gt' || rel === 'ge';
  const pieces: Piece[] = [];
  for (const c of cols) {
    if (wantPositive ? c.sign > 0 : c.sign < 0) pieces.push({ lo: c.lo, hi: c.hi, loC: false, hiC: false });
  }
  if (!isStrict(rel)) for (const z of zeros) pieces.push({ lo: z, hi: z, loC: true, hiC: true });
  const solution = norm(pieces);

  const colTex = (c: Col) => `$${fmt.interval(c.lo, c.hi)}$`;
  const rows: string[][] = [[r`Punto de prueba`, ...cols.map((c) => `$${fmt.num(c.t)}$`)]];
  all.forEach((f, i) => rows.push([`$${factorTex(f)}$`, ...cols.map((c) => signStr(c.signs[i]!))]));
  rows.push([`**${resultLabel ?? (den.length ? 'Cociente' : 'Producto')}**`, ...cols.map((c) => signStr(c.sign))]);

  const alt =
    'Tabla de signos. ' +
    cols
      .map(
        (c) =>
          `En el intervalo de ${c.lo === '-inf' ? 'menos infinito' : numWord(c.lo as Frac)} a ${c.hi === 'inf' ? 'más infinito' : numWord(c.hi as Frac)} el resultado es ${c.sign > 0 ? 'positivo' : 'negativo'}.`,
      )
      .join(' ');

  return {
    crit,
    zeros,
    holes,
    cols,
    solution,
    table: table({ headers: [r`Intervalo`, ...cols.map(colTex)], rows, alt }),
  };
}

/** `-3, 2 y 5` para listar puntos críticos en LaTeX. */
export const listTex = (xs: Frac[]): string => fmt.list(xs.map((x) => fmt.num(x)));

/**
 * Pasos comunes de la solución con tabla de signos: puntos críticos, tabla con puntos de prueba y
 * lectura de los intervalos que cumplen la desigualdad. `exprTex` es la expresión en LaTeX.
 */
export function signSteps(ch: Chart, num: Factor[], den: Factor[], rel: Rel, exprTex: string): SolutionStep[] {
  const isRatio = den.length > 0;
  const noun = isRatio ? 'el cociente' : 'el producto';
  const hasEven = [...num, ...den].some((f) => f.e % 2 === 0);
  const mid = ch.cols[Math.floor(ch.cols.length / 2)]!;
  const val = evalFactors(num, den, mid.t);
  const positive = rel === 'gt' || rel === 'ge';
  const strict = isStrict(rel);

  const closing = strict
    ? 'Los puntos críticos no se incluyen (paréntesis).'
    : isRatio
      ? 'Se incluyen los ceros del numerador (corchetes); los del denominador nunca, porque ahí el cociente no existe.'
      : 'Se incluyen los puntos críticos (corchetes), porque ahí el producto vale $0$.';

  return [
    step(
      isRatio
        ? r`Los **puntos críticos** son los números donde un factor del numerador o del denominador vale cero: solo ahí el cociente puede cambiar de signo.`
        : r`Los **puntos críticos** son los números donde un factor vale cero: solo ahí el producto puede cambiar de signo.`,
      ch.crit.map((z) => `x = ${fmt.num(z)}`).join(r`, \quad `),
      { prompt: r`¿Cuáles son los puntos críticos?`, answer: ans.set(ch.crit, { label: 'x' }) },
    ),
    step(
      r`Los puntos críticos dividen la recta en ${ch.cols.length} intervalos y en cada uno ${noun} conserva su signo. Elige un **punto de prueba** por intervalo, mira el signo de cada factor y multiplica los signos.${hasEven ? ' Un factor con exponente par nunca es negativo: no cambia de signo al pasar por su raíz.' : ''}`,
      undefined,
      { prompt: r`¿Cuánto vale $${exprTex}$ en $x = ${fmt.num(mid.t)}$?`, answer: ans.frac(val) },
      ch.table,
    ),
    step(
      `La desigualdad pide ${noun} ${positive ? 'positivo' : 'negativo'}${strict ? '' : ' o cero'}: toma los intervalos con signo ${positive ? '$+$' : '$-$'}. ${closing}${ch.solution.length === 0 ? ' Ningún intervalo cumple, así que no hay solución.' : ''}`,
      r`x \in ${setTex(ch.solution)}`,
      undefined,
      setLine(ch.solution, { extra: ch.crit.map((z) => z.toNumber()) }),
    ),
  ];
}
