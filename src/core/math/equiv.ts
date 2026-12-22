import { type Node, walk } from './ast';
import { compile, variables } from './evaluate';
import { toNode } from './parser';

export interface EquivOpts {
  /** Variables libres permitidas (además de las de la expresión esperada). */
  vars?: string[];
  /** Intervalo de muestreo por variable. */
  domain?: Record<string, [number, number]>;
  /** Variables que solo toman enteros 1…12 (por omisión `n`, `k`, `m`). */
  integerVars?: string[];
}

export interface EquivDetail {
  /** Equivalentes: coinciden en todos los puntos comunes y el estudiante está definido en casi todos. */
  equal: boolean;
  /** Coinciden en todos los puntos donde ambas están definidas (y hay suficientes). */
  agreeWhereBothDefined: boolean;
  /** Fracción de puntos válidos de la esperada donde la del estudiante no es finita. */
  studentUndefinedShare: number;
  /** Variables que usa el estudiante y no están en la esperada ni en `vars`. */
  unknownVars: string[];
}

/** PRNG determinista (mulberry32). */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEFAULT_RANGES: [number, number][] = [
  [-4, 4],
  [0.2, 3],
  [-1.5, 1.5],
  [3, 12],
  [-3, -0.2],
];

/** `n` cuenta términos; `k` y `m` suelen ser parámetros, así que alternan enteros y reales (también negativos). */
export const INTEGER_VARS = ['n'];
const OFTEN_INTEGER = ['k', 'm'];

/** Puntos lejanos: ahí se distinguen |x + 5| de x + 5, o √(x−2)·√(x+2) de √(x²−4). */
const FAR_RANGES: [number, number][] = [[-60, -6], [6, 60]];

/** Puntos de muestreo deterministas (una fila por punto, una columna por variable). */
export function samplePoints(vars: string[], opts: EquivOpts = {}, count?: number): number[][] {
  const rng = makeRng(20240229);
  const ints = new Set(opts.integerVars ?? INTEGER_VARS);
  const total = count ?? Math.min(240, 60 * Math.max(1, vars.length));
  const pts: number[][] = [];
  for (let i = 0; i < total; i++) {
    const row: number[] = [];
    for (let j = 0; j < vars.length; j++) {
      const name = vars[j]!;
      const dom = opts.domain?.[name];
      if (dom) {
        row.push(dom[0] + rng() * (dom[1] - dom[0]));
      } else if (ints.has(name) || (!opts.integerVars && OFTEN_INTEGER.includes(name) && i % 2 === 0)) {
        row.push(1 + Math.floor(rng() * 12));
      } else {
        const r = DEFAULT_RANGES[(i + Math.floor(rng() * DEFAULT_RANGES.length)) % DEFAULT_RANGES.length]!;
        row.push(r[0] + rng() * (r[1] - r[0]));
      }
    }
    pts.push(row);
  }
  return pts;
}

export const closeEnough = (a: number, b: number): boolean =>
  Math.abs(a - b) <= 1e-9 + 1e-6 * Math.max(Math.abs(a), Math.abs(b));

/**
 * Compara la expresión del estudiante con la esperada por muestreo numérico determinista.
 * Puede lanzar `MathSyntaxError` si alguna no se puede interpretar.
 */
export function compareExpr(student: string | Node, expected: string | Node, opts: EquivOpts = {}): EquivDetail {
  const sNode = toNode(student);
  const eNode = toNode(expected);
  const eVars = variables(eNode);
  const sVars = variables(sNode);
  const allowed = [...new Set([...eVars, ...(opts.vars ?? [])])].sort();
  const unknownVars = sVars.filter((v) => !allowed.includes(v));
  if (unknownVars.length > 0) {
    return { equal: false, agreeWhereBothDefined: false, studentUndefinedShare: 1, unknownVars };
  }
  const fs = compile(sNode, allowed);
  const fe = compile(eNode, allowed);
  const pts = allowed.length === 0 ? [[]] : samplePoints(allowed, opts);
  let valid = 0;
  let both = 0;
  let undef = 0;
  let mismatch = false;
  for (const p of pts) {
    const e = fe(...p);
    if (!Number.isFinite(e)) continue;
    valid++;
    const s = fs(...p);
    if (!Number.isFinite(s)) { undef++; continue; }
    both++;
    if (!closeEnough(s, e)) mismatch = true;
  }
  const minPoints = allowed.length === 0 ? 1 : 6;
  const agree = both >= minPoints && !mismatch;
  const share = valid === 0 ? 1 : undef / valid;
  const far = agree ? farCheck(sNode, eNode, fs, fe, allowed, opts) : 'ok';
  return {
    equal: agree && share <= 0.3 && far === 'ok',
    agreeWhereBothDefined: agree && far !== 'differ',
    studentUndefinedShare: share,
    unknownVars: [],
  };
}

/** Con exponenciales, restar dos valores enormes pierde todas las cifras (cosh²x − sinh²x): lejos no se prueba. */
function growsFast(node: Node): boolean {
  let r = false;
  walk(node, (n) => {
    if (n.k === 'call' && (n.fn === 'exp' || n.fn === 'sinh' || n.fn === 'cosh' || n.fn === 'tanh')) r = true;
    if (n.k === 'bin' && n.op === '^' && variables(n.b).length > 0) r = true;
  });
  return r;
}

/**
 * Comparación lejos del origen, para las variables sin dominio declarado. 'differ': valen distinto en algún punto;
 * 'undefined': de un lado (con una sola variable) la del estudiante no existe donde la esperada sí.
 */
function farCheck(
  sNode: Node,
  eNode: Node,
  fs: (...v: number[]) => number,
  fe: (...v: number[]) => number,
  vars: string[],
  opts: EquivOpts,
): 'ok' | 'differ' | 'undefined' {
  const free = (v: string): boolean => !opts.domain?.[v] && !(opts.integerVars ?? INTEGER_VARS).includes(v);
  if (!vars.some(free) || growsFast(sNode) || growsFast(eNode)) return 'ok';
  const near = samplePoints(vars, opts, 40);
  const rng = makeRng(19680812);
  let result: 'ok' | 'undefined' = 'ok';
  for (const [lo, hi] of FAR_RANGES) {
    let defined = 0;
    let missing = 0;
    for (const row of near) {
      const p = row.map((x, j) => (free(vars[j]!) ? lo + rng() * (hi - lo) : x));
      const e = fe(...p);
      if (!Number.isFinite(e) || Math.abs(e) > 1e12) continue;
      defined++;
      const s = fs(...p);
      if (!Number.isFinite(s)) missing++;
      else if (!closeEnough(s, e)) return 'differ';
    }
    if (vars.length === 1 && defined >= 8 && missing >= 0.9 * defined) result = 'undefined';
  }
  return result;
}

/** ¿Son equivalentes las dos expresiones? (falso si alguna no se puede interpretar). */
export function equivalent(a: string | Node, b: string | Node, opts: EquivOpts = {}): boolean {
  try {
    return compareExpr(a, b, opts).equal;
  } catch {
    return false;
  }
}
