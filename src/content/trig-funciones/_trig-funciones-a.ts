/**
 * Auxiliares compartidos por los temas de trig-funciones (paquete A):
 * aritmética exacta con radicales (c·√s), valores trigonométricos exactos en múltiplos de π/12,
 * ángulos como múltiplos racionales de π, cuadrantes, número de referencia y el círculo unitario como figura.
 */
import { r, ans, step, fmt, ex, Frac, simplifySqrt } from '@/content/kit';
import type { GraphSpec, SimpleAnswer, SolutionStep } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Las seis funciones                                                         */
/* -------------------------------------------------------------------------- */

export type Fn = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc';
export const FN_ALL: readonly Fn[] = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];

/** Nombre LaTeX de cada función (se muestra «sen»). */
export const FN_TEX: Record<Fn, string> = {
  sin: r`\sen`,
  cos: r`\cos`,
  tan: r`\tan`,
  cot: r`\cot`,
  sec: r`\sec`,
  csc: r`\csc`,
};

/** Nombre hablado, para textos. */
export const FN_NAME: Record<Fn, string> = {
  sin: 'seno',
  cos: 'coseno',
  tan: 'tangente',
  cot: 'cotangente',
  sec: 'secante',
  csc: 'cosecante',
};

export const ROMAN = ['I', 'II', 'III', 'IV'] as const;

/* -------------------------------------------------------------------------- */
/*  Radicales exactos c·√s (s libre de cuadrados)                              */
/* -------------------------------------------------------------------------- */

export interface Rad {
  c: Frac;
  s: number;
}

export const rad = (c: number | Frac, s = 1): Rad => {
  const f = c instanceof Frac ? c : Frac.of(c);
  return f.isZero() ? { c: Frac.ZERO, s: 1 } : { c: f, s };
};

export const rIsZero = (a: Rad): boolean => a.c.isZero();
export const rNeg = (a: Rad): Rad => ({ c: a.c.neg(), s: a.s });
export const rNum = (a: Rad): number => (a.c.isZero() ? 0 : a.c.toNumber() * Math.sqrt(a.s));
export const rSign = (a: Rad): number => a.c.sign();
export const rAbs = (a: Rad): Rad => (a.c.sign() < 0 ? rNeg(a) : a);

export function rMul(a: Rad, b: Rad): Rad {
  if (rIsZero(a) || rIsZero(b)) return rad(0);
  const q = simplifySqrt(a.s * b.s);
  return rad(a.c.mul(b.c).mul(q.coef), q.radicand);
}

/** 1/(c√s) = √s/(c·s). */
export function rInv(a: Rad): Rad {
  if (rIsZero(a)) throw new Error('rInv: división entre cero');
  return rad(a.c.mul(a.s).inv(), a.s);
}

export const rDiv = (a: Rad, b: Rad): Rad => rMul(a, rInv(b));

/** Suma si es posible escribirla como un solo término; si no, `null`. */
export function rAdd(a: Rad, b: Rad): Rad | null {
  if (rIsZero(a)) return b;
  if (rIsZero(b)) return a;
  if (a.s === b.s) {
    const c = a.c.add(b.c);
    return rad(c, a.s);
  }
  return null;
}

/** √f (f ≥ 0, racional) como c·√s. */
export function rSqrt(f: Frac): Rad {
  if (f.sign() < 0) throw new Error('rSqrt: negativo');
  if (f.isZero()) return rad(0);
  const q = simplifySqrt(f.n * f.d);
  return rad(Frac.of(q.coef, f.d), q.radicand);
}

export function rTex(a: Rad): string {
  if (rIsZero(a)) return '0';
  if (a.s === 1) return a.c.toLatex();
  const p = Math.abs(a.c.n);
  const numer = `${p === 1 ? '' : p}\\sqrt{${a.s}}`;
  const sign = a.c.n < 0 ? '-' : '';
  return a.c.d === 1 ? `${sign}${numer}` : `${sign}\\frac{${numer}}{${a.c.d}}`;
}

/** Como `rTex`, pero con paréntesis si es negativo (para sustituir en productos o potencias). */
export function rParen(a: Rad): string {
  return rSign(a) < 0 ? `\\left(${rTex(a)}\\right)` : rTex(a);
}

export function rExpr(a: Rad): string {
  if (rIsZero(a)) return '0';
  if (a.s === 1) return a.c.toExpr();
  const p = Math.abs(a.c.n);
  const numer = `${p === 1 ? '' : p}sqrt(${a.s})`;
  const sign = a.c.n < 0 ? '-' : '';
  return a.c.d === 1 ? `${sign}${numer}` : `${sign}${numer}/${a.c.d}`;
}

/** Respuesta abierta adecuada: entero, fracción o valor exacto con radical. */
export function rAnswer(a: Rad): SimpleAnswer {
  if (a.s === 1) return a.c.isInt() ? ans.num(a.c.toNumber()) : ans.frac(a.c.n, a.c.d);
  return ans.exact(rExpr(a));
}

/* -------------------------------------------------------------------------- */
/*  Ángulos t = (n/d)·π                                                        */
/* -------------------------------------------------------------------------- */

/** Un ángulo se representa por el `Frac` que multiplica a π. */
export const piTex = (t: Frac): string => fmt.pi(t.n, t.d);
export const piEx = (t: Frac): string => ex.pi(t.n, t.d);

/** Argumento en LaTeX con el espacio o paréntesis que corresponda: `\sen \frac{\pi}{3}`, `\sen\left(-\frac{\pi}{6}\right)`. */
export function fnTex(fn: Fn, t: Frac, power?: number): string {
  const pw = power ? `^{${power}}` : '';
  return t.sign() < 0 ? `${FN_TEX[fn]}${pw}\\left(${piTex(t)}\\right)` : `${FN_TEX[fn]}${pw} ${piTex(t)}`;
}

/** Misma expresión en sintaxis del motor: `sin(5pi/6)`. */
export const fnEx = (fn: Fn, t: Frac): string => `${fn}(${piEx(t)})`;

/** t reducido a [0, 2) (en unidades de π). */
export function reduce2(t: Frac): Frac {
  const k = Math.floor(t.n / t.d / 2);
  return t.sub(Frac.of(2 * k));
}

/** Cuadrante (1–4) de un ángulo en [0, 2); 0 si cae sobre un eje. */
export function quadrant(t0: Frac): 0 | 1 | 2 | 3 | 4 {
  const h = t0.mul(2); // en cuartos de vuelta
  if (h.isInt()) return 0;
  return (Math.floor(h.n / h.d) + 1) as 1 | 2 | 3 | 4;
}

/** Número de referencia (distancia sobre el círculo al eje x), en unidades de π. */
export function refNumber(t0: Frac): Frac {
  const m = t0.sub(Frac.of(Math.floor(t0.n / t0.d)));
  return m.cmp(Frac.of(1, 2)) <= 0 ? m : Frac.of(1).sub(m);
}

/** Signos (x, y) del punto del círculo unitario por cuadrante. */
export const QUAD_SIGNS: Record<1 | 2 | 3 | 4, [1 | -1, 1 | -1]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};

/* -------------------------------------------------------------------------- */
/*  Valores exactos de seno y coseno (múltiplos de π/12 que son especiales)    */
/* -------------------------------------------------------------------------- */

const HALF = Frac.of(1, 2);

function refSinCos(m: number): { sin: Rad; cos: Rad } {
  switch (m) {
    case 0:
      return { sin: rad(0), cos: rad(1) };
    case 2:
      return { sin: rad(HALF), cos: rad(HALF, 3) };
    case 3:
      return { sin: rad(HALF, 2), cos: rad(HALF, 2) };
    case 4:
      return { sin: rad(HALF, 3), cos: rad(HALF) };
    case 6:
      return { sin: rad(1), cos: rad(0) };
    default:
      throw new Error(`Ángulo no especial (${m}π/12)`);
  }
}

/** sen y cos de t·π para t múltiplo de 1/6 o de 1/4. */
export function sinCos(t: Frac): { sin: Rad; cos: Rad } {
  const m = ((t.mul(12).n % 24) + 24) % 24;
  let ref: number;
  let sNeg: boolean;
  let cNeg: boolean;
  if (m <= 6) [ref, sNeg, cNeg] = [m, false, false];
  else if (m <= 12) [ref, sNeg, cNeg] = [12 - m, false, true];
  else if (m <= 18) [ref, sNeg, cNeg] = [m - 12, true, true];
  else [ref, sNeg, cNeg] = [24 - m, true, false];
  const v = refSinCos(ref);
  return { sin: sNeg ? rNeg(v.sin) : v.sin, cos: cNeg ? rNeg(v.cos) : v.cos };
}

/** Las seis funciones a partir del punto (x, y) = (cos, sen); `null` si no está definida. */
export function fnFromPoint(fn: Fn, x: Rad, y: Rad): Rad | null {
  switch (fn) {
    case 'sin':
      return y;
    case 'cos':
      return x;
    case 'tan':
      return rIsZero(x) ? null : rDiv(y, x);
    case 'cot':
      return rIsZero(y) ? null : rDiv(x, y);
    case 'sec':
      return rIsZero(x) ? null : rInv(x);
    case 'csc':
      return rIsZero(y) ? null : rInv(y);
  }
}

/** Valor exacto de fn(t·π), o `null` si no está definida. */
export function trigRad(fn: Fn, t: Frac): Rad | null {
  const { sin, cos } = sinCos(t);
  return fnFromPoint(fn, cos, sin);
}

/** Valor numérico de fn en el ángulo `theta` (radianes). */
export function fnNumeric(fn: Fn, theta: number): number {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  switch (fn) {
    case 'sin':
      return s;
    case 'cos':
      return c;
    case 'tan':
      return s / c;
    case 'cot':
      return c / s;
    case 'sec':
      return 1 / c;
    case 'csc':
      return 1 / s;
  }
}

/* -------------------------------------------------------------------------- */
/*  Círculo unitario como figura                                               */
/* -------------------------------------------------------------------------- */

export interface CircleOpts {
  /** Ángulo (en π) cuyo punto terminal se dibuja; debe ser especial. */
  t?: Frac;
  /** Muestra las proyecciones: cos (azul) y sen (verde). */
  legs?: boolean;
  /** Dibuja el arco del ángulo (naranja) desde el eje x positivo. */
  arc?: boolean;
  /** Dibuja el arco del número de referencia (morado), hasta el eje x. */
  ref?: boolean;
  /** Etiqueta LaTeX del punto. */
  label?: string;
  /** Puntos adicionales ya calculados (marcados en gris). */
  extra?: { t: Frac; label?: string }[];
  alt: string;
}

export function unitCircle(o: CircleOpts): GraphSpec {
  const segments: NonNullable<GraphSpec['segments']> = [];
  const points: NonNullable<GraphSpec['points']> = [];
  const arcs: NonNullable<GraphSpec['arcs']> = [];
  if (o.t) {
    const { sin, cos } = sinCos(o.t);
    const px = rNum(cos);
    const py = rNum(sin);
    const theta = Math.PI * reduce2(o.t).toNumber();
    segments.push({ from: [0, 0], to: [px, py], color: 'rojo' });
    if (o.legs) {
      if (Math.abs(px) > 1e-9) segments.push({ from: [0, 0], to: [px, 0], color: 'azul' });
      if (Math.abs(py) > 1e-9) segments.push({ from: [px, 0], to: [px, py], color: 'verde' });
    }
    points.push({ x: px, y: py, color: 'rojo', label: o.label });
    if (o.arc) arcs.push({ cx: 0, cy: 0, r: 0.28, from: 0, to: theta, color: 'naranja' });
    if (o.ref) {
      const t0 = reduce2(o.t);
      const q = quadrant(t0);
      const a = q === 2 ? theta : q === 3 ? Math.PI : q === 4 ? theta : 0;
      const b = q === 2 ? Math.PI : q === 3 ? theta : q === 4 ? 2 * Math.PI : theta;
      if (q !== 0) arcs.push({ cx: 0, cy: 0, r: 0.42, from: a, to: b, color: 'morado' });
    }
  }
  for (const e of o.extra ?? []) {
    const { sin, cos } = sinCos(e.t);
    points.push({ x: rNum(cos), y: rNum(sin), color: 'gris', label: e.label });
  }
  return {
    type: 'graph',
    x: [-1.6, 1.6],
    y: [-1.6, 1.6],
    equalAspect: true,
    implicit: [{ expr: 'x^2 + y^2 - 1', color: 'gris' }],
    segments,
    points,
    arcs,
    alt: o.alt,
  };
}

/* -------------------------------------------------------------------------- */
/*  Texto hablado (para `alt` y guiones)                                       */
/* -------------------------------------------------------------------------- */

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce',
  'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno',
  'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho',
  'veintinueve', 'treinta',
];

/** Número entero 0–30 en palabras. */
export const words = (n: number): string => UNITS[n] ?? String(n);

/** Múltiplo de π en palabras: «cinco sextos de pi», «menos pi sobre dos»… sin símbolos. */
export function piWords(t: Frac): string {
  if (t.isZero()) return 'cero';
  const neg = t.sign() < 0 ? 'menos ' : '';
  const n = Math.abs(t.n);
  const d = t.d;
  if (d === 1) return `${neg}${n === 1 ? '' : words(n) + ' '}pi`;
  if (n === 1) return `${neg}pi sobre ${words(d)}`;
  return `${neg}${words(n)} pi sobre ${words(d)}`;
}

/* -------------------------------------------------------------------------- */
/*  Pasos de solución compartidos                                              */
/* -------------------------------------------------------------------------- */

/** Cotas del cuadrante de t₀ ∈ (0, 2π), en LaTeX. */
export const QUAD_BOUNDS = [
  r`0 < t_0 < \frac{\pi}{2}`,
  r`\frac{\pi}{2} < t_0 < \pi`,
  r`\pi < t_0 < \frac{3\pi}{2}`,
  r`\frac{3\pi}{2} < t_0 < 2\pi`,
];

/** Número de vueltas completas: t = t₀ + 2k·π  (devuelve k). */
export const turns = (t: Frac, t0: Frac): number => t.sub(t0).div(2).toNumber();

/** Paso «reduce t a [0, 2π)». */
export function reduceStep(t: Frac, t0: Frac): SolutionStep {
  const k = turns(t, t0);
  const sign = k > 0 ? '-' : '+';
  const shift = fmt.pi(2 * Math.abs(k));
  return step(
    r`El punto terminal se repite cada vuelta completa ($2\pi$), así que suma o resta vueltas hasta que el número quede entre $0$ y $2\pi$. Aquí ${k > 0 ? 'resta' : 'suma'} ${Math.abs(k) === 1 ? 'una vuelta' : 'dos vueltas'}.`,
    r`t_0 = ${piTex(t)} ${sign} ${shift} = ${piTex(t0)}`,
    { prompt: r`¿Cuánto vale $t_0$, el número equivalente entre $0$ y $2\pi$?`, answer: ans.exact(piEx(t0)) },
  );
}

/** Regla del número de referencia según el cuadrante de t₀, con la sustitución. */
export function refMath(t0: Frac, ref: Frac): string {
  const q = quadrant(t0);
  const t0t = piTex(t0);
  const rt = piTex(ref);
  switch (q) {
    case 1:
      return r`\bar t = t_0 = ${rt}`;
    case 2:
      return r`\bar t = \pi - t_0 = \pi - ${t0t} = ${rt}`;
    case 3:
      return r`\bar t = t_0 - \pi = ${t0t} - \pi = ${rt}`;
    default:
      return r`\bar t = 2\pi - t_0 = 2\pi - ${t0t} = ${rt}`;
  }
}

/** Cociente a/b en LaTeX; si b = 1 devuelve solo a (evita «\frac{a}{1}»). */
export function divTex(a: string, b: Rad): string {
  return b.s === 1 && b.c.equals(1) ? a : r`\frac{${a}}{${rTex(b)}}`;
}

/** Respuesta abierta para un racional (entero o fracción). */
export function fracAnswer(f: Frac): SimpleAnswer {
  return f.isInt() ? ans.num(f.toNumber()) : ans.frac(f.n, f.d);
}

/* -------------------------------------------------------------------------- */
/*  Sinusoides y = a·f(bx)                                                     */
/* -------------------------------------------------------------------------- */

/** `b·x` en LaTeX: `x`, `2x`, `-x`, `\frac{x}{2}`, `\frac{3x}{4}`. */
export function bxTex(b: Frac): string {
  const neg = b.sign() < 0 ? '-' : '';
  const p = Math.abs(b.n);
  const q = b.d;
  if (q === 1) return `${neg}${p === 1 ? '' : p}x`;
  return `${neg}\\frac{${p === 1 ? '' : p}x}{${q}}`;
}

/** `b·x` en sintaxis del motor. */
export function bxEx(b: Frac): string {
  if (b.equals(1)) return 'x';
  if (b.equals(-1)) return '-x';
  return ex.coef(b, 'x');
}

/** `\sen x`, `\cos\left(2x\right)`… con el argumento ya escrito. */
export function applyTex(fn: 'sin' | 'cos', arg: string): string {
  return arg === 'x' ? `${FN_TEX[fn]} x` : `${FN_TEX[fn]}\\left(${arg}\\right)`;
}

/** `a·f(bx)` en LaTeX. */
export function sinusoidTex(fn: 'sin' | 'cos', a: Frac, b: Frac): string {
  return fmt.coef(a, applyTex(fn, bxTex(b)));
}

/** `a·f(bx)` en sintaxis del motor. */
export function sinusoidEx(fn: 'sin' | 'cos', a: Frac, b: Frac): string {
  return ex.coef(a, `${fn}(${bxEx(b)})`);
}

/** Periodo 2π/|b| como `Frac` (en unidades de π). */
export const periodOf = (b: Frac): Frac => Frac.of(2).div(b.abs());
