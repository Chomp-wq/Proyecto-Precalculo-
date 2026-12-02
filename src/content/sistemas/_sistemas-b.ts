/**
 * Utilidades compartidas por los temas de «sistemas» del paquete B (no es un tema):
 * desigualdades lineales con dos variables, regiones sombreadas y sistemas 2×2 con coeficientes enteros.
 */
import { Frac, ex, fmt, gcd } from '@/content/kit';
import type { GraphArea } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Sistemas 2×2                                                               */
/* -------------------------------------------------------------------------- */

/** Solución única de a1·x + b1·y = c1, a2·x + b2·y = c2 (null si no es única). */
export function solve2(a1: number, b1: number, c1: number, a2: number, b2: number, c2: number): [Frac, Frac] | null {
  const det = a1 * b2 - a2 * b1;
  if (det === 0) return null;
  return [Frac.of(c1 * b2 - c2 * b1, det), Frac.of(a1 * c2 - a2 * c1, det)];
}

/** `ax + by = c` en LaTeX. */
export function lineEqTex(a: number, b: number, c: number): string {
  return `${fmt.terms([[a, 'x'], [b, 'y']])} = ${fmt.num(c)}`;
}

/* -------------------------------------------------------------------------- */
/*  Desigualdades ax + by (op) c                                               */
/* -------------------------------------------------------------------------- */

export type Op = '<' | '<=' | '>' | '>=';

export interface Ineq {
  a: number;
  b: number;
  c: number;
  op: Op;
}

export const OP_TEX: Record<Op, string> = { '<': '<', '<=': r_le(), '>': '>', '>=': r_ge() };
function r_le(): string {
  return String.raw`\leq`;
}
function r_ge(): string {
  return String.raw`\geq`;
}

export const isStrict = (op: Op): boolean => op === '<' || op === '>';

/** Invierte el sentido (< ↔ >, ≤ ↔ ≥) conservando si es estricta. */
export function flipOp(op: Op): Op {
  return op === '<' ? '>' : op === '>' ? '<' : op === '<=' ? '>=' : '<=';
}

/** `ax + by ≤ c` en LaTeX. */
export function ineqTex(i: Ineq): string {
  return `${fmt.terms([[i.a, 'x'], [i.b, 'y']])} ${OP_TEX[i.op]} ${fmt.num(i.c)}`;
}

/** ¿El punto cumple la desigualdad? (con enteros o racionales exactos) */
export function holds(i: Ineq, x: number | Frac, y: number | Frac): boolean {
  const v = Frac.from(x).mul(i.a).add(Frac.from(y).mul(i.b));
  const c = v.cmp(i.c);
  switch (i.op) {
    case '<':
      return c < 0;
    case '<=':
      return c <= 0;
    case '>':
      return c > 0;
    default:
      return c >= 0;
  }
}

/** Para b ≠ 0: la región queda por encima (true) o por debajo (false) de la recta y = (c − ax)/b. */
export function isAbove(i: Ineq): boolean {
  const geq = i.op === '>' || i.op === '>=';
  return i.b > 0 ? geq : !geq;
}

/** Recta frontera y = (c − ax)/b en sintaxis del motor (b ≠ 0). */
export function boundaryExpr(i: Ineq): string {
  return ex.terms([[Frac.of(-i.a, i.b), 'x'], [Frac.of(i.c, i.b), '']]);
}

/** Despeja y (b ≠ 0): `y > mx + k` en LaTeX, con el sentido ya corregido. */
export function solvedForYTex(i: Ineq): string {
  const sym = OP_TEX[isAbove(i) ? (isStrict(i.op) ? '>' : '>=') : isStrict(i.op) ? '<' : '<='];
  return `y ${sym} ${fmt.terms([[Frac.of(-i.a, i.b), 'x'], [Frac.of(i.c, i.b), '']])}`;
}

/* -------------------------------------------------------------------------- */
/*  Regiones sombreadas                                                        */
/* -------------------------------------------------------------------------- */

interface LineC {
  m: number;
  k: number;
  above: boolean;
  expr: string;
}
interface VertC {
  c: number;
  right: boolean;
}

/**
 * Áreas (`GraphArea[]`) que sombrean la región donde se cumplen todas las desigualdades,
 * recortada a la ventana. Admite rectas verticales (b = 0).
 */
export function regionAreas(
  ineqs: Ineq[],
  win: { x: [number, number]; y: [number, number] },
  color: GraphArea['color'] = 'azul',
): GraphArea[] {
  const lines: LineC[] = [];
  const verts: VertC[] = [];
  for (const i of ineqs) {
    if (i.b === 0) {
      verts.push({ c: i.c / i.a, right: i.a > 0 ? i.op === '>' || i.op === '>=' : i.op === '<' || i.op === '<=' });
    } else {
      lines.push({ m: -i.a / i.b, k: i.c / i.b, above: isAbove(i), expr: boundaryExpr(i) });
    }
  }
  // Rectas auxiliares: los bordes de la ventana.
  const bottom: LineC = { m: 0, k: win.y[0], above: true, expr: String(win.y[0]) };
  const top: LineC = { m: 0, k: win.y[1], above: false, expr: String(win.y[1]) };
  const all = [...lines, bottom, top];

  const xs = new Set<number>([win.x[0], win.x[1]]);
  for (const v of verts) if (v.c > win.x[0] && v.c < win.x[1]) xs.add(v.c);
  for (let p = 0; p < all.length; p++) {
    for (let q = p + 1; q < all.length; q++) {
      if (Math.abs(all[p].m - all[q].m) < 1e-12) continue;
      const x = (all[q].k - all[p].k) / (all[p].m - all[q].m);
      if (x > win.x[0] + 1e-9 && x < win.x[1] - 1e-9) xs.add(Math.round(x * 1e6) / 1e6);
    }
  }
  const pts = [...xs].sort((u, v) => u - v);
  const out: GraphArea[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (b - a < 1e-6) continue;
    const mid = (a + b) / 2;
    if (!verts.every((v) => (v.right ? mid > v.c : mid < v.c))) continue;
    let lo = bottom;
    let hi = top;
    for (const l of all) {
      const val = l.m * mid + l.k;
      if (l.above && val > lo.m * mid + lo.k) lo = l;
      if (!l.above && val < hi.m * mid + hi.k) hi = l;
    }
    if (hi.m * mid + hi.k - (lo.m * mid + lo.k) > 1e-9) out.push({ expr: lo.expr, expr2: hi.expr, from: a, to: b, color });
  }
  return out;
}

/** Rectas frontera (sólidas o punteadas según la desigualdad). */
export function boundaryLines(
  ineqs: Ineq[],
  colors: ('azul' | 'rojo' | 'verde' | 'naranja' | 'morado')[] = ['rojo', 'verde', 'naranja', 'morado'],
): { fns: { expr: string; color: 'azul' | 'rojo' | 'verde' | 'naranja' | 'morado'; dashed: boolean }[]; vlines: { at: number; color: 'azul' | 'rojo' | 'verde' | 'naranja' | 'morado'; dashed: boolean }[] } {
  const fns: { expr: string; color: 'azul' | 'rojo' | 'verde' | 'naranja' | 'morado'; dashed: boolean }[] = [];
  const vlines: { at: number; color: 'azul' | 'rojo' | 'verde' | 'naranja' | 'morado'; dashed: boolean }[] = [];
  ineqs.forEach((i, idx) => {
    const color = colors[idx % colors.length];
    if (i.b === 0) vlines.push({ at: i.c / i.a, color, dashed: isStrict(i.op) });
    else fns.push({ expr: boundaryExpr(i), color, dashed: isStrict(i.op) });
  });
  return { fns, vlines };
}

/* -------------------------------------------------------------------------- */
/*  Polígonos                                                                  */
/* -------------------------------------------------------------------------- */

export type Pt = [number, number];

/** Casco convexo (sentido antihorario, sin puntos colineales). */
export function convexHull(points: Pt[]): Pt[] {
  const p = [...points].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const cross = (o: Pt, a: Pt, b: Pt): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/** Desigualdades `ax + by ≤ c` (enteras) cuya intersección es el polígono convexo dado. */
export function polygonIneqs(poly: Pt[]): Ineq[] {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const out: Ineq[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [px, py] = poly[i];
    const [qx, qy] = poly[(i + 1) % poly.length];
    const dx = qx - px;
    const dy = qy - py;
    const g = gcd(Math.abs(dx), Math.abs(dy)) || 1;
    let a = dy / g;
    let b = -dx / g;
    let c = a * px + b * py;
    if (a * cx + b * cy > c) {
      a = -a;
      b = -b;
      c = -c;
    }
    out.push({ a, b, c, op: '<=' });
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Eliminación de y en un sistema 2×2                                         */
/* -------------------------------------------------------------------------- */

export interface Elim {
  /** Multiplicadores: u·(ec. 1) + v·(ec. 2) elimina y. */
  u: number;
  v: number;
  /** Coeficiente de x y término independiente de la ecuación resultante. */
  cx: number;
  rx: number;
}

/** Multiplicadores mínimos para eliminar `y` (b1 y b2 distintos de cero). */
export function elimY(a1: number, b1: number, c1: number, a2: number, b2: number, c2: number): Elim {
  const g = gcd(Math.abs(b1), Math.abs(b2));
  const u = Math.abs(b2) / g;
  const v = (-u * b1) / b2;
  return { u, v, cx: u * a1 + v * a2, rx: u * c1 + v * c2 };
}
