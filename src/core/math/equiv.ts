import { type Node } from './ast';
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

export const INTEGER_VARS = ['n', 'k', 'm'];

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
      } else if (ints.has(name)) {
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
  return {
    equal: agree && share <= 0.3,
    agreeWhereBothDefined: agree,
    studentUndefinedShare: share,
    unknownVars: [],
  };
}

/** ¿Son equivalentes las dos expresiones? (falso si alguna no se puede interpretar). */
export function equivalent(a: string | Node, b: string | Node, opts: EquivOpts = {}): boolean {
  try {
    return compareExpr(a, b, opts).equal;
  } catch {
    return false;
  }
}
