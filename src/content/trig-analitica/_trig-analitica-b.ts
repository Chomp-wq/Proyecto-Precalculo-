/**
 * Utilidades compartidas por los temas de ecuaciones trigonométricas (paquete B de «Trigonometría analítica»):
 * tabla de valores exactos, soluciones en [0, 2π), pasos de solución reutilizables y el círculo unitario.
 */
import { r, ans, step, graph, fmt, ex, Frac, SPECIAL_ANGLES } from '@/content/kit';
import type { GraphSpec, SetAnswer, SolutionStep } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Las seis funciones                                                         */
/* -------------------------------------------------------------------------- */

export type TFn = 'sen' | 'cos' | 'tan' | 'csc' | 'sec' | 'cot';

export const FN_TEX: Record<TFn, string> = {
  sen: r`\sen`,
  cos: r`\cos`,
  tan: r`\tan`,
  csc: r`\csc`,
  sec: r`\sec`,
  cot: r`\cot`,
};

/** «el seno», «la tangente»… (para frases). */
export const FN_ART: Record<TFn, string> = {
  sen: 'el seno',
  cos: 'el coseno',
  tan: 'la tangente',
  csc: 'la cosecante',
  sec: 'la secante',
  cot: 'la cotangente',
};

/** Recíproca de cada función. */
export const RECIP: Record<TFn, TFn> = { sen: 'csc', cos: 'sec', tan: 'cot', csc: 'sen', sec: 'cos', cot: 'tan' };

/** Valor numérico de la función en `a` radianes. */
export function fnNum(fn: TFn, a: number): number {
  switch (fn) {
    case 'sen':
      return Math.sin(a);
    case 'cos':
      return Math.cos(a);
    case 'tan':
      return Math.tan(a);
    case 'csc':
      return 1 / Math.sin(a);
    case 'sec':
      return 1 / Math.cos(a);
    default:
      return Math.cos(a) / Math.sin(a);
  }
}

/** La función en sintaxis del motor, ya entre paréntesis si hace falta. */
export function fnEx(fn: TFn, arg: string): string {
  switch (fn) {
    case 'sen':
      return `sin(${arg})`;
    case 'cos':
      return `cos(${arg})`;
    case 'tan':
      return `tan(${arg})`;
    case 'csc':
      return `(1/sin(${arg}))`;
    case 'sec':
      return `(1/cos(${arg}))`;
    default:
      return `(cos(${arg})/sin(${arg}))`;
  }
}

/** `\sen x`, `\tan\theta`: la función aplicada a una variable. */
export function fnOf(fn: TFn, arg = 'x'): string {
  return `${FN_TEX[fn]} ${arg}`;
}

/* -------------------------------------------------------------------------- */
/*  Valores exactos                                                            */
/* -------------------------------------------------------------------------- */

export interface TVal {
  /** Valor decimal. */
  num: number;
  /** LaTeX del valor. */
  tex: string;
  /** Sintaxis del motor. */
  expr: string;
  /** ¿Es racional? */
  rat: boolean;
  /** Valor racional (si lo es). */
  frac: Frac | null;
  /** Para valores con radical s·c·√m/d: el numerador s·c·√m en LaTeX (lo que queda al multiplicar por d). */
  clearTex: string;
  /** Denominador d del valor (1 si es entero). */
  den: number;
  /** Signo, coeficiente y radicando de un valor irracional (s·c·√m/d). */
  parts?: { s: 1 | -1; c: number; m: number; d: number };
}

/** Valor racional n/d. */
export function rv(n: number, d = 1): TVal {
  const f = Frac.of(n, d);
  return { num: f.toNumber(), tex: fmt.frac(n, d), expr: ex.frac(n, d), rat: true, frac: f, clearTex: '', den: f.d };
}

/** Valor irracional s·c·√m / d. */
export function iv(s: 1 | -1, c: number, m: number, d: number): TVal {
  const body = `${c === 1 ? '' : c}\\sqrt{${m}}`;
  const sign = s < 0 ? '-' : '';
  const eb = `${c === 1 ? '' : c}sqrt(${m})`;
  return {
    num: (s * c * Math.sqrt(m)) / d,
    tex: d === 1 ? `${sign}${body}` : `${sign}\\frac{${body}}{${d}}`,
    expr: `${sign}${eb}${d === 1 ? '' : `/${d}`}`,
    rat: false,
    frac: null,
    clearTex: `${sign}${body}`,
    den: d,
    parts: { s, c, m, d },
  };
}

const SC_VALS = (): TVal[] => [rv(1, 2), rv(-1, 2), iv(1, 1, 2, 2), iv(-1, 1, 2, 2), iv(1, 1, 3, 2), iv(-1, 1, 3, 2), rv(1), rv(-1), rv(0)];
const TAN_VALS = (): TVal[] => [rv(1), rv(-1), iv(1, 1, 3, 1), iv(-1, 1, 3, 1), iv(1, 1, 3, 3), iv(-1, 1, 3, 3), rv(0)];
const CSC_VALS = (): TVal[] => [rv(2), rv(-2), iv(1, 1, 2, 1), iv(-1, 1, 2, 1), iv(1, 2, 3, 3), iv(-1, 2, 3, 3), rv(1), rv(-1)];

/** Valores exactos que toma cada función en los ángulos especiales. */
export const VALS: Record<TFn, TVal[]> = {
  sen: SC_VALS(),
  cos: SC_VALS(),
  tan: TAN_VALS(),
  cot: TAN_VALS(),
  csc: CSC_VALS(),
  sec: CSC_VALS(),
};

/** Valor de `VALS[fn]` que coincide numéricamente con `num` (o `undefined`). */
export function findVal(fn: TFn, num: number): TVal | undefined {
  return VALS[fn].find((v) => Math.abs(v.num - num) < 1e-9);
}

/** Valor sin signo, en LaTeX. */
export const absTex = (v: TVal): string => (v.tex.startsWith('-') ? v.tex.slice(1) : v.tex);

/** Respuesta numérica exacta para un valor (fracción si es racional). */
export function valAnswer(v: TVal) {
  return v.frac ? ans.frac(v.frac) : ans.exact(v.expr);
}

/* -------------------------------------------------------------------------- */
/*  Soluciones en [0, 2π)                                                      */
/* -------------------------------------------------------------------------- */

/** Ordena de menor a mayor y quita repetidos. */
export function uniqSorted(list: Frac[]): Frac[] {
  const out: Frac[] = [];
  for (const f of [...list].sort((a, b) => a.cmp(b))) if (!out.some((o) => o.equals(f))) out.push(f);
  return out;
}

/** Todos los x de [0, 2π) (múltiplos de π/6 y π/4, como fracciones de π) con fn(x) = v. */
export function solveBase(fn: TFn, v: TVal): Frac[] {
  const out: Frac[] = [];
  for (const a of SPECIAL_ANGLES) {
    const val = fnNum(fn, (Math.PI * a.n) / a.d);
    if (Number.isFinite(val) && Math.abs(val - v.num) < 1e-9) out.push(Frac.of(a.n, a.d));
  }
  return uniqSorted(out);
}

/** Ángulo de referencia: el ángulo del primer cuadrante (en π) con |fn| = |v|; `null` si no existe (casos sobre los ejes). */
export function refAngle(fn: TFn, v: TVal): Frac | null {
  for (const a of SPECIAL_ANGLES) {
    if (a.deg <= 0 || a.deg >= 90) continue;
    const val = fnNum(fn, (Math.PI * a.n) / a.d);
    if (Number.isFinite(val) && Math.abs(Math.abs(val) - Math.abs(v.num)) < 1e-9) return Frac.of(a.n, a.d);
  }
  return null;
}

/** Cuadrantes donde la función es positiva (o negativa). */
export function quadrantsOf(fn: TFn, positive: boolean): number[] {
  const pos = fn === 'sen' || fn === 'csc' ? [1, 2] : fn === 'cos' || fn === 'sec' ? [1, 4] : [1, 3];
  return positive ? pos : [1, 2, 3, 4].filter((q) => !pos.includes(q));
}

const ROMAN = ['', 'I', 'II', 'III', 'IV'];
export const roman = (q: number): string => ROMAN[q] ?? String(q);

/** Ángulo del cuadrante q con ángulo de referencia α (en π). */
export function angleInQuadrant(q: number, alpha: Frac): Frac {
  switch (q) {
    case 1:
      return alpha;
    case 2:
      return Frac.ONE.sub(alpha);
    case 3:
      return Frac.ONE.add(alpha);
    default:
      return Frac.of(2).sub(alpha);
  }
}

/** Lista LaTeX «\frac{\pi}{6}, \frac{5\pi}{6}». */
export const piList = (list: Frac[]): string => list.map((f) => fmt.pi(f)).join(', ');

/** Conjunto de soluciones en [0, 2π) como respuesta («x = …» o «no tiene solución»). */
export function setAnswer(angles: Frac[], label = 'x'): SetAnswer {
  return angles.length ? ans.set(angles.map((a) => ex.pi(a)), { label }) : ans.noSolution({ label });
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Círculo unitario con las soluciones marcadas. */
export function unitCircle(angles: Frac[]): GraphSpec {
  const n = angles.length;
  return graph({
    x: [-1.7, 1.7],
    y: [-1.5, 1.5],
    equalAspect: true,
    parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 6.2832], color: 'azul' }],
    points: angles.map((a) => ({
      x: Math.cos(Math.PI * a.toNumber()),
      y: Math.sin(Math.PI * a.toNumber()),
      color: 'rojo' as const,
      label: fmt.pi(a),
    })),
    alt: `Círculo unitario con ${n === 1 ? 'un punto rojo que marca' : `${n} puntos rojos que marcan`} ${n === 1 ? 'la solución' : 'las soluciones'} de la ecuación.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Pasos de solución reutilizables                                            */
/* -------------------------------------------------------------------------- */

/** Texto de los puntos del círculo unitario para los casos sobre los ejes. */
function axisReason(fn: TFn, v: TVal, angles: Frac[], varTex: string): string {
  let intro = '';
  let bFn: 'sen' | 'cos' = 'sen';
  let bv = 0;
  switch (fn) {
    case 'tan':
      intro = r`Como $\tan x = \dfrac{\sen x}{\cos x}$, vale $0$ cuando $\sen x = 0$ (y $\cos x \neq 0$).`;
      break;
    case 'cot':
      intro = r`Como $\cot x = \dfrac{\cos x}{\sen x}$, vale $0$ cuando $\cos x = 0$ (y $\sen x \neq 0$).`;
      bFn = 'cos';
      break;
    case 'csc':
      bv = Math.round(1 / v.num);
      intro = r`Como la cosecante es el inverso del seno, aquí $\sen x = ${bv}$.`;
      break;
    case 'sec':
      bv = Math.round(1 / v.num);
      bFn = 'cos';
      intro = r`Como la secante es el inverso del coseno, aquí $\cos x = ${bv}$.`;
      break;
    case 'cos':
      bFn = 'cos';
      bv = Math.round(v.num);
      break;
    default:
      bv = Math.round(v.num);
  }
  const pts: Record<string, string> = {
    sen0: r`$(1, 0)$ y $(-1, 0)$`,
    sen1: r`$(0, 1)$`,
    'sen-1': r`$(0, -1)$`,
    cos0: r`$(0, 1)$ y $(0, -1)$`,
    cos1: r`$(1, 0)$`,
    'cos-1': r`$(-1, 0)$`,
  };
  const coord = bFn === 'sen' ? 'el seno es la altura del punto (su coordenada $y$)' : 'el coseno es la coordenada $x$ del punto';
  const only = angles.length === 1 ? 'en el punto' : 'en los puntos';
  return `${intro ? `${intro} ` : ''}En el círculo unitario ${coord}. Vale $${bv}$ solo ${only} ${pts[`${bFn}${bv}`] ?? ''}, ${angles.length === 1 ? 'que corresponde' : 'que corresponden'} a $${varTex} = ${piList(angles)}$.`;
}

/**
 * Pasos para resolver fn(var) = v en [0, 2π): ángulo de referencia y cuadrantes
 * (o una explicación con el círculo unitario si el valor está sobre los ejes; o el descarte si es imposible).
 */
export function caseSteps(fn: TFn, v: TVal, varTex = 'x', reuseAlpha = false): { steps: SolutionStep[]; angles: Frac[] } {
  const eq = `${fnOf(fn, varTex)} = ${v.tex}`;
  // Valor imposible: el seno y el coseno solo toman valores entre −1 y 1.
  if ((fn === 'sen' || fn === 'cos') && Math.abs(v.num) > 1 + 1e-9) {
    return {
      steps: [
        step(
          r`${FN_ART[fn][0].toUpperCase()}${FN_ART[fn].slice(1)} solo toma valores entre $-1$ y $1$, y $${v.tex}$ está fuera de ese rango: $${eq}$ no tiene solución y se descarta.`,
          r`${eq} \;\Rightarrow\; \text{sin solución}`,
        ),
      ],
      angles: [],
    };
  }
  const angles = solveBase(fn, v);
  const alpha = refAngle(fn, v);
  if (alpha === null) {
    return { steps: [step(axisReason(fn, v, angles, varTex), r`${varTex} = ${piList(angles)}`)], angles };
  }
  const positive = v.num > 0;
  const quads = quadrantsOf(fn, positive);
  const P = fmt.pi(alpha);
  const lines = quads.map((q) => {
    const val = fmt.pi(angleInQuadrant(q, alpha));
    switch (q) {
      case 1:
        return `${varTex} = ${P}`;
      case 2:
        return `${varTex} = \\pi - ${P} = ${val}`;
      case 3:
        return `${varTex} = \\pi + ${P} = ${val}`;
      default:
        return `${varTex} = 2\\pi - ${P} = ${val}`;
    }
  });
  const art = FN_ART[fn];
  const adj = fn === 'tan' || fn === 'csc' || fn === 'sec' || fn === 'cot' ? (positive ? 'positiva' : 'negativa') : positive ? 'positivo' : 'negativo';
  const quadStep = step(
    reuseAlpha
      ? r`Con el mismo ángulo de referencia $\alpha = ${P}$, ${art} es ${adj} en los cuadrantes ${quads.map(roman).join(' y ')}: hay una solución en cada uno.`
      : r`${art[0].toUpperCase()}${art.slice(1)} es ${adj} en los cuadrantes ${quads.map(roman).join(' y ')}, así que hay una solución en cada uno. Colócalas a partir del ángulo de referencia.`,
    lines.join(r` \qquad `),
  );
  if (reuseAlpha) return { steps: [quadStep], angles };
  return {
    steps: [
      step(
        r`Busca el ángulo de referencia $\alpha$: el ángulo del primer cuadrante para el que $${FN_TEX[fn]} \alpha$ vale $${absTex(v)}$ (el valor sin signo).`,
        r`${FN_TEX[fn]} \alpha = ${absTex(v)} \;\Rightarrow\; \alpha = ${P}`,
        {
          prompt: r`¿Qué ángulo $\alpha$ del primer cuadrante (en radianes) cumple $${FN_TEX[fn]} \alpha = ${absTex(v)}$?`,
          answer: ans.exact(ex.pi(alpha)),
        },
      ),
      quadStep,
    ],
    angles,
  };
}

/** Último paso: reúne las soluciones de todos los casos (ordenadas, sin repetir) y las dibuja en el círculo unitario. */
export function mergeStep(angles: Frac[]): SolutionStep {
  const all = uniqSorted(angles);
  return step(
    r`Reúne las soluciones de todos los casos, ordénalas de menor a mayor y comprueba que están en $[0, 2\pi)$.`,
    r`x = ${piList(all)}`,
    undefined,
    unitCircle(all),
  );
}
