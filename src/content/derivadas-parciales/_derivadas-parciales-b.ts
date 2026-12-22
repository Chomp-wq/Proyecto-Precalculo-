/**
 * Utilidades compartidas: funciones de varias variables como sumas de términos
 * c·(monomio)·g(u), con g exponencial, seno o coseno. Permiten derivar parcialmente
 * y escribir el resultado limpio en LaTeX y en sintaxis del motor.
 */
import { fmt, gcd } from '@/content/kit';

export type Fn = 'exp' | 'sin' | 'cos';
export type Mono = Record<string, number>;

export interface Term {
  c: number;
  m: Mono;
  g?: Fn;
  /** Argumento de g: suma de monomios. */
  u?: Term[];
}

const ORDER = ['x', 'y', 'z', 's', 't'];

const names = (m: Mono): string[] =>
  Object.keys(m).filter((k) => m[k] !== 0).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

/** Monomio c·x^a·y^b·z^d. */
export function mono(c: number, x = 0, y = 0, z = 0): Term {
  return { c, m: { x, y, z } };
}

/** c·(monomio)·g(u). */
export function wave(c: number, g: Fn, u: Term[], x = 0, y = 0, z = 0): Term {
  return { c, m: { x, y, z }, g, u };
}

const monoKey = (m: Mono): string => names(m).map((k) => `${k}${m[k]}`).join('.');
const termKey = (t: Term): string => `${monoKey(t.m)}|${t.g ?? ''}|${t.u ? toEx(t.u) : ''}`;

/** Reduce términos semejantes (conserva el orden de aparición) y quita los nulos. */
export function combine(list: Term[]): Term[] {
  const map = new Map<string, Term>();
  for (const t of list) {
    const k = termKey(t);
    const prev = map.get(k);
    map.set(k, prev ? { ...prev, c: prev.c + t.c } : { ...t });
  }
  return [...map.values()].filter((t) => t.c !== 0);
}

function times(a: Mono, b: Mono): Mono {
  const out: Mono = { ...a };
  for (const k of Object.keys(b)) out[k] = (out[k] ?? 0) + b[k]!;
  return out;
}

/** Derivada parcial respecto a `v` (las demás variables son constantes). */
export function d(list: Term[], v: string): Term[] {
  const out: Term[] = [];
  for (const t of list) {
    const k = t.m[v] ?? 0;
    if (k !== 0) out.push({ ...t, c: t.c * k, m: { ...t.m, [v]: k - 1 } });
    if (t.g && t.u) {
      const sign = t.g === 'cos' ? -1 : 1;
      const g: Fn = t.g === 'exp' ? 'exp' : t.g === 'sin' ? 'cos' : 'sin';
      for (const du of d(t.u, v)) {
        out.push({ c: sign * t.c * du.c, m: times(t.m, du.m), g, u: t.u });
      }
    }
  }
  return combine(out);
}

function body(t: Term, tex: boolean, sub: Record<string, string>): string {
  const vars = names(t.m).map((k) => {
    const name = sub[k] ?? k;
    const p = t.m[k]!;
    if (p === 1) return name;
    return tex ? `${name}^{${p}}` : `${name}^${p}`;
  });
  let fn = '';
  if (t.g && t.u) {
    const arg = tex ? toTex(t.u, sub) : toEx(t.u, sub);
    if (t.g === 'exp') fn = tex ? `e^{${arg}}` : `exp(${arg})`;
    else if (t.g === 'sin') fn = tex ? `\\sen(${arg})` : `sin(${arg})`;
    else fn = tex ? `\\cos(${arg})` : `cos(${arg})`;
  }
  if (tex) return `${vars.join('')}${fn && vars.length ? ' ' : ''}${fn}`;
  return [...vars, ...(fn ? [fn] : [])].join('*');
}

function join(list: Term[], tex: boolean, sub: Record<string, string>): string {
  let out = '';
  list.forEach((t, i) => {
    const b = body(t, tex, sub);
    const abs = Math.abs(t.c);
    let piece = b === '' ? `${abs}` : abs === 1 ? b : `${abs}${b}`;
    // Con sustituciones, un coeficiente delante de un número o paréntesis se separa.
    if (!tex && abs !== 1 && b !== '' && /^[0-9]/.test(b)) piece = `${abs}*${b}`;
    if (i === 0) out = t.c < 0 ? `-${piece}` : piece;
    else out += t.c < 0 ? ` - ${piece}` : ` + ${piece}`;
  });
  return out || '0';
}

/** LaTeX para mostrar. */
export function toTex(list: Term[], sub: Record<string, string> = {}): string {
  return join(list, true, sub);
}

/** Sintaxis del motor; `sub` sustituye variables por expresiones (entre paréntesis). */
export function toEx(list: Term[], sub: Record<string, string> = {}): string {
  return join(list, false, sub);
}

/** Valor numérico en un punto. */
export function value(list: Term[], at: Record<string, number>): number {
  let s = 0;
  for (const t of list) {
    let p = t.c;
    for (const k of names(t.m)) p *= (at[k] ?? 0) ** t.m[k]!;
    if (t.g && t.u) {
      const a = value(t.u, at);
      p *= t.g === 'exp' ? Math.exp(a) : t.g === 'sin' ? Math.sin(a) : Math.cos(a);
    }
    s += p;
  }
  return s + 0;
}

/** Entero redondeado si el valor es entero salvo error de punto flotante. */
export function asInt(x: number): number | null {
  const n = Math.round(x);
  return Math.abs(x - n) < 1e-9 ? n + 0 : null;
}

/** `∂f/∂x` en LaTeX. */
export const pd = (f: string, v: string): string => String.raw`\frac{\partial ${f}}{\partial ${v}}`;

/** `(a, b)` para sustituir en una fórmula. */
export const at2 = (a: number, b: number): string => fmt.point(a, b);

export interface Ratio {
  tex: string;
  ex: string;
}

/**
 * El cociente −num/den ya simplificado: saca el factor numérico común y deja
 * el denominador con el primer término positivo.
 */
export function negRatio(num: Term[], den: Term[]): Ratio {
  let g = 0;
  for (const t of [...num, ...den]) g = gcd(g, Math.abs(t.c));
  const flip = den[0]!.c < 0 ? -1 : 1;
  let n = num.map((t) => ({ ...t, c: (-t.c * flip) / g }));
  const q = den.map((t) => ({ ...t, c: (t.c * flip) / g }));
  const neg = n.every((t) => t.c < 0);
  if (neg) n = n.map((t) => ({ ...t, c: -t.c }));
  const s = neg ? '-' : '';
  const denIsOne = q.length === 1 && q[0]!.c === 1 && names(q[0]!.m).length === 0 && !q[0]!.g;
  if (denIsOne) {
    const single = n.length === 1;
    return {
      tex: neg && !single ? `-\\left(${toTex(n)}\\right)` : `${s}${toTex(n)}`,
      ex: neg && !single ? `-(${toEx(n)})` : `${s}${toEx(n)}`,
    };
  }
  return { tex: `${s}\\frac{${toTex(n)}}{${toTex(q)}}`, ex: `${s}(${toEx(n)})/(${toEx(q)})` };
}
