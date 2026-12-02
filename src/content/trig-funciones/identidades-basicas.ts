/**
 * Identidades fundamentales: recíprocas, de cociente y pitagóricas.
 * Hallar las seis funciones a partir de una y del cuadrante.
 */
import { defineTopic, r, ans, step, fmt, table, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import {
  FN_ALL,
  FN_TEX,
  ROMAN,
  QUAD_SIGNS,
  type Fn,
  type Rad,
  rad,
  rInv,
  rMul,
  rNeg,
  rNum,
  rSqrt,
  rTex,
  rAnswer,
  fnFromPoint,
  fnNumeric,
  fracAnswer,
  divTex,
} from './_trig-funciones-a';

const VARIANTS = ['una-funcion', 'varias-funciones', 'completar-identidad'] as const;
type Variant = (typeof VARIANTS)[number];
type Quad = 1 | 2 | 3 | 4;

const F = (fn: Fn): string => `${FN_TEX[fn]}\\theta`;
const F2 = (fn: Fn): string => `${FN_TEX[fn]}^{2}\\theta`;
const sqTex = (a: Rad): string => r`\left(${rTex(a)}\right)^{2}`;
const quadName = (q: Quad): string => `cuadrante ${ROMAN[q - 1]}`;
const signWord = (s: number): string => (s > 0 ? 'positivo' : 'negativo');

/* -------------------------------------------------------------------------- */
/*  Construcción del punto (cos θ, sen θ) a partir de la función dada          */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];

/** Valores absolutos (racionales) de cada función para el nivel 3: dan puntos con radicales. */
const IRRATIONAL_GIVEN: Record<Fn, [number, number][]> = {
  sin: [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [5, 6], [2, 7]],
  cos: [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [5, 6], [2, 7]],
  tan: [[2, 1], [3, 1], [4, 1], [1, 2], [1, 3], [2, 3], [3, 2]],
  cot: [[2, 1], [3, 1], [4, 1], [1, 2], [1, 3], [2, 3], [3, 2]],
  sec: [[2, 1], [3, 1], [4, 1], [5, 1], [3, 2], [5, 2]],
  csc: [[2, 1], [3, 1], [4, 1], [5, 1], [3, 2], [5, 2]],
};

/** Punto (x, y) = (cos θ, sen θ) con |función dada| = vAbs, en el cuadrante q. */
function pointFrom(given: Fn, vAbs: Frac, q: Quad): { x: Rad; y: Rad } {
  const [sx, sy] = QUAD_SIGNS[q];
  const sgn = (a: Rad, s: number): Rad => (s < 0 ? rNeg(a) : a);
  const comp = (f: Frac): Rad => rSqrt(Frac.ONE.sub(f.mul(f)));
  const hyp = (): Rad => rInv(rSqrt(Frac.ONE.add(vAbs.mul(vAbs))));
  switch (given) {
    case 'sin':
      return { x: sgn(comp(vAbs), sx), y: sgn(rad(vAbs), sy) };
    case 'cos':
      return { x: sgn(rad(vAbs), sx), y: sgn(comp(vAbs), sy) };
    case 'tan': {
      const x = sgn(hyp(), sx);
      return { x, y: sgn(rMul(rad(vAbs), hyp()), sy) };
    }
    case 'cot': {
      const y = sgn(hyp(), sy);
      return { x: sgn(rMul(rad(vAbs), hyp()), sx), y };
    }
    case 'sec': {
      const inv = Frac.ONE.div(vAbs);
      return { x: sgn(rad(inv), sx), y: sgn(comp(inv), sy) };
    }
    default: {
      const inv = Frac.ONE.div(vAbs);
      return { x: sgn(comp(inv), sx), y: sgn(rad(inv), sy) };
    }
  }
}

interface Setup {
  given: Fn;
  v: Rad;
  q: Quad;
  x: Rad;
  y: Rad;
  theta: number;
}

function makeSetup(rng: Rng, level: Level, givens: readonly Fn[]): Setup {
  for (let i = 0; i < 300; i++) {
    const given = rng.pick(givens);
    const q = rng.pick([1, 2, 3, 4] as const);
    let x: Rad;
    let y: Rad;
    if (level < 3) {
      const [a, b, c] = rng.pick(level === 1 ? TRIPLES.slice(0, 3) : TRIPLES);
      const [p, s] = rng.bool() ? [a, b] : [b, a];
      const [sx, sy] = QUAD_SIGNS[q];
      x = rad(Frac.of(sx * p, c));
      y = rad(Frac.of(sy * s, c));
    } else {
      const [n, d] = rng.pick(IRRATIONAL_GIVEN[given]);
      ({ x, y } = pointFrom(given, Frac.of(n, d), q));
    }
    const v = fnFromPoint(given, x, y);
    if (!v || v.s !== 1) continue;
    // Autocomprobación numérica: el punto es del círculo y la función dada coincide.
    const theta = Math.atan2(rNum(y), rNum(x));
    if (Math.abs(rNum(x) ** 2 + rNum(y) ** 2 - 1) > 1e-9) throw new Error('identidades: punto fuera del círculo');
    if (Math.abs(fnNumeric(given, theta) - rNum(v)) > 1e-9) throw new Error('identidades: función dada inconsistente');
    return { given, v, q, x, y, theta };
  }
  throw new Error('identidades: no se pudo construir el punto');
}

/** Funciones que quedan conocidas tras la derivación según la función dada. */
const KNOWN: Record<Fn, Fn[]> = {
  sin: ['sin', 'cos'],
  cos: ['sin', 'cos'],
  tan: ['tan', 'sec', 'sin', 'cos'],
  cot: ['cot', 'csc', 'sin', 'cos'],
  sec: ['sec', 'sin', 'cos'],
  csc: ['csc', 'sin', 'cos'],
};

/** Cociente o recíproca de `fn` con sen θ y cos θ sustituidos. */
function quotMath(fn: Fn, x: Rad, y: Rad, v: Rad): string {
  const X = rTex(x);
  const Y = rTex(y);
  switch (fn) {
    case 'tan':
      return r`${F('tan')} = \frac{\sen\theta}{\cos\theta} = ${divTex(Y, x)} = ${rTex(v)}`;
    case 'cot':
      return r`${F('cot')} = \frac{\cos\theta}{\sen\theta} = ${divTex(X, y)} = ${rTex(v)}`;
    case 'sec':
      return r`${F('sec')} = \frac{1}{\cos\theta} = ${divTex('1', x)} = ${rTex(v)}`;
    case 'csc':
      return r`${F('csc')} = \frac{1}{\sen\theta} = ${divTex('1', y)} = ${rTex(v)}`;
    case 'sin':
      return r`${F('sin')} = ${Y}`;
    default:
      return r`${F('cos')} = ${X}`;
  }
}

/** Solución paso a paso: de la función dada a (cos θ, sen θ) y de ahí a los objetivos. */
function derive(s: Setup, targets: Fn[]): SolutionStep[] {
  const { given, v, q, x, y } = s;
  const [sx, sy] = QUAD_SIGNS[q];
  const out: SolutionStep[] = [];
  const qn = quadName(q);
  const one = Frac.ONE;

  /** Raíz con signo: `name = ±√w = ±r  ⇒  name = valor`. */
  const rootStep = (name: string, w: Frac, val: Rad, sign: number, signOf: string): SolutionStep =>
    step(
      r`Saca la raíz cuadrada: hay dos signos posibles. En el ${qn}, $${signOf}$ es ${signWord(sign)}, así que se toma el signo ${sign > 0 ? '$+$' : '$-$'}.`,
      r`${name} = \pm\sqrt{${fmt.num(w)}} = \pm ${rTex(rSqrt(w))} \;\Rightarrow\; ${name} = ${rTex(val)}`,
    );

  switch (given) {
    case 'sin':
    case 'cos': {
      const other: Fn = given === 'sin' ? 'cos' : 'sin';
      const w = one.sub(v.c.mul(v.c));
      out.push(
        step(
          r`Usa la identidad pitagórica $\sen^{2}\theta + \cos^{2}\theta = 1$ para hallar $${F2(other)}$.`,
          r`${F2(other)} = 1 - ${F2(given)} = 1 - ${sqTex(v)} = ${fmt.num(w)}`,
          { prompt: r`¿Cuánto vale $${F2(other)}$?`, answer: fracAnswer(w) },
        ),
        rootStep(F(other), w, other === 'cos' ? x : y, other === 'cos' ? sx : sy, F(other)),
      );
      break;
    }
    case 'tan':
    case 'cot': {
      const rec: Fn = given === 'tan' ? 'sec' : 'csc';
      const base: Fn = given === 'tan' ? 'cos' : 'sin';
      const w = one.add(v.c.mul(v.c));
      const recSign = given === 'tan' ? sx : sy;
      const recAbs = rSqrt(w);
      const recFull = recSign < 0 ? rNeg(recAbs) : recAbs;
      out.push(
        step(
          r`Usa la identidad pitagórica $1 + ${FN_TEX[given]}^{2}\theta = ${FN_TEX[rec]}^{2}\theta$ para hallar $${F2(rec)}$.`,
          r`${F2(rec)} = 1 + ${F2(given)} = 1 + ${sqTex(v)} = ${fmt.num(w)}`,
          { prompt: r`¿Cuánto vale $${F2(rec)}$?`, answer: fracAnswer(w) },
        ),
        rootStep(F(rec), w, recFull, recSign, F(base)),
        given === 'tan'
          ? step(
              r`La secante es el recíproco del coseno: invierte para obtener $\cos\theta$. Después, de $\tan\theta = \frac{\sen\theta}{\cos\theta}$ despeja $\sen\theta = \tan\theta\cos\theta$.`,
              r`\cos\theta = \frac{1}{\sec\theta} = ${rTex(x)}, \qquad \sen\theta = \tan\theta\cos\theta = ${rTex(y)}`,
            )
          : step(
              r`La cosecante es el recíproco del seno: invierte para obtener $\sen\theta$. Después, de $\cot\theta = \frac{\cos\theta}{\sen\theta}$ despeja $\cos\theta = \cot\theta\sen\theta$.`,
              r`\sen\theta = \frac{1}{\csc\theta} = ${rTex(y)}, \qquad \cos\theta = \cot\theta\sen\theta = ${rTex(x)}`,
            ),
      );
      break;
    }
    case 'sec':
    case 'csc': {
      const base: Fn = given === 'sec' ? 'cos' : 'sin';
      const other: Fn = given === 'sec' ? 'sin' : 'cos';
      const baseVal = given === 'sec' ? x : y;
      const otherVal = given === 'sec' ? y : x;
      const w = one.sub(baseVal.c.mul(baseVal.c));
      out.push(
        step(
          r`La ${given === 'sec' ? 'secante' : 'cosecante'} es el recíproco del ${given === 'sec' ? 'coseno' : 'seno'}: invierte para obtener $${F(base)}$.`,
          r`${F(base)} = \frac{1}{${F(given)}} = ${divTex('1', v)} = ${rTex(baseVal)}`,
          { prompt: r`¿Cuánto vale $${F(base)}$?`, answer: rAnswer(baseVal) },
        ),
        step(
          r`Usa la identidad pitagórica $\sen^{2}\theta + \cos^{2}\theta = 1$ para hallar $${F2(other)}$.`,
          r`${F2(other)} = 1 - ${F2(base)} = 1 - ${sqTex(baseVal)} = ${fmt.num(w)}`,
        ),
        rootStep(F(other), w, otherVal, given === 'sec' ? sy : sx, F(other)),
      );
      break;
    }
  }

  const missing = targets.filter((t) => !KNOWN[given].includes(t));
  if (missing.length) {
    out.push(
      step(
        r`Con $\cos\theta = ${rTex(x)}$ y $\sen\theta = ${rTex(y)}$, usa las identidades de cociente y recíprocas${missing.length > 1 ? ' para cada función pedida' : ''}.`,
        missing.map((t) => quotMath(t, x, y, fnFromPoint(t, x, y)!)).join(r`, \qquad `),
      ),
    );
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: hallar una o varias funciones                              */
/* -------------------------------------------------------------------------- */

function pickTargets(rng: Rng, level: Level, given: Fn, n: number): Fn[] {
  if (level === 1) {
    const other: Fn = given === 'sin' ? 'cos' : 'sin';
    return n === 1 ? [rng.bool() ? other : 'tan'] : [other, 'tan'];
  }
  const pool = FN_ALL.filter((f) => f !== given);
  // Evita la recíproca directa como único objetivo (demasiado trivial).
  const recip: Record<Fn, Fn> = { sin: 'csc', csc: 'sin', cos: 'sec', sec: 'cos', tan: 'cot', cot: 'tan' };
  const cands = pool.filter((f) => f !== recip[given] || n > 1);
  return rng.pickN(cands, n);
}

function hintsFor(given: Fn): string[] {
  const pyth = {
    sin: r`Usa $\sen^{2}\theta + \cos^{2}\theta = 1$ para hallar la otra coordenada.`,
    cos: r`Usa $\sen^{2}\theta + \cos^{2}\theta = 1$ para hallar la otra coordenada.`,
    tan: r`Usa $1 + \tan^{2}\theta = \sec^{2}\theta$ y recuerda que la secante tiene el signo del coseno.`,
    sec: r`Empieza con $\cos\theta = \frac{1}{\sec\theta}$ y luego usa $\sen^{2}\theta + \cos^{2}\theta = 1$.`,
    cot: r`Usa $1 + \cot^{2}\theta = \csc^{2}\theta$ y recuerda que la cosecante tiene el signo del seno.`,
    csc: r`Empieza con $\sen\theta = \frac{1}{\csc\theta}$ y luego usa $\sen^{2}\theta + \cos^{2}\theta = 1$.`,
  }[given];
  return [pyth, r`Al sacar una raíz cuadrada hay dos signos: el cuadrante te dice cuál elegir. Con $\sen\theta$ y $\cos\theta$ puedes obtener las demás funciones con cociente y recíprocas.`];
}

function formatNote(answers: Rad[]): string {
  return answers.every((a) => a.s === 1)
    ? 'Escribe cada respuesta como entero o fracción simplificada.'
    : 'Escribe valores exactos: fracciones simplificadas y denominadores racionalizados.';
}

function unaFuncion(rng: Rng, level: Level): Problem {
  const s = makeSetup(rng, level, level === 1 ? ['sin', 'cos'] : FN_ALL);
  const [target] = pickTargets(rng, level, s.given, 1) as [Fn];
  const val = fnFromPoint(target, s.x, s.y);
  if (!val) throw new Error('identidades: objetivo no definido');
  return {
    variant: 'una-funcion',
    statement: r`Sea $\theta$ un ángulo en el ${quadName(s.q)} tal que $${F(s.given)} = ${rTex(s.v)}$. Halla $${F(target)}$. ${formatNote([val])}`,
    answer: rAnswer(val),
    answerLatex: rTex(val),
    oracle: { kind: 'value', expr: `${target}(t)`, at: { t: s.theta } },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: hintsFor(s.given),
    solution: derive(s, [target]),
  };
}

function variasFunciones(rng: Rng, level: Level): Problem {
  const s = makeSetup(rng, level, level === 1 ? ['sin', 'cos'] : FN_ALL);
  const n = level === 3 ? 3 : 2;
  const targets = pickTargets(rng, level, s.given, n);
  const vals = targets.map((t) => fnFromPoint(t, s.x, s.y)!);
  const parts: [string, SimpleAnswer][] = targets.map((t, i) => [r`$${F(t)} =$`, rAnswer(vals[i]!)]);
  return {
    variant: 'varias-funciones',
    statement: r`Sea $\theta$ un ángulo en el ${quadName(s.q)} tal que $${F(s.given)} = ${rTex(s.v)}$. Halla ${fmt.list(targets.map((t) => `$${F(t)}$`))}. ${formatNote(vals)}`,
    answer: ans.multi(parts),
    answerLatex: targets.map((t, i) => `${F(t)} = ${rTex(vals[i]!)}`).join(r`,\ `),
    oracle: targets.map((t, i) => ({ kind: 'value' as const, expr: `${t}(t)`, at: { t: s.theta }, part: i })),
    seconds: level === 1 ? 80 : 130,
    hints: hintsFor(s.given),
    solution: derive(s, targets),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: completar una identidad                                         */
/* -------------------------------------------------------------------------- */

interface Family {
  lhs: string;
  correct: string;
  wrong: string[];
  steps: { text: string; math: string }[];
}

const FAMILIES: Family[] = [
  {
    lhs: r`\tan\theta`,
    correct: r`\frac{\sen\theta}{\cos\theta}`,
    wrong: [r`\frac{\cos\theta}{\sen\theta}`, r`\sen\theta\cos\theta`, r`\frac{1}{\cos\theta}`],
    steps: [
      { text: r`En el punto terminal $(x, y) = (\cos\theta, \sen\theta)$, la tangente es la coordenada vertical entre la horizontal.`, math: r`\tan\theta = \frac{y}{x}` },
      { text: r`Sustituye $y = \sen\theta$ y $x = \cos\theta$. (El cociente al revés es la cotangente.)`, math: r`\tan\theta = \frac{\sen\theta}{\cos\theta}` },
    ],
  },
  {
    lhs: r`\cot\theta`,
    correct: r`\frac{\cos\theta}{\sen\theta}`,
    wrong: [r`\frac{\sen\theta}{\cos\theta}`, r`\frac{1}{\sen\theta}`, r`\cos\theta\sen\theta`],
    steps: [
      { text: r`La cotangente es la coordenada horizontal entre la vertical: $\cot\theta = \frac{x}{y}$.`, math: r`\cot\theta = \frac{x}{y}` },
      { text: r`Sustituye $x = \cos\theta$ y $y = \sen\theta$. También es el recíproco de la tangente.`, math: r`\cot\theta = \frac{\cos\theta}{\sen\theta} = \frac{1}{\tan\theta}` },
    ],
  },
  {
    lhs: r`\sec\theta`,
    correct: r`\frac{1}{\cos\theta}`,
    wrong: [r`\frac{1}{\sen\theta}`, r`\cos\theta`, r`\frac{\sen\theta}{\cos\theta}`],
    steps: [
      { text: r`La secante es el recíproco de la coordenada horizontal: $\sec\theta = \frac{1}{x}$.`, math: r`\sec\theta = \frac{1}{x}` },
      { text: r`Como $x = \cos\theta$, la secante es el recíproco del *coseno* (no del seno: ese es el de la cosecante).`, math: r`\sec\theta = \frac{1}{\cos\theta}` },
    ],
  },
  {
    lhs: r`\csc\theta`,
    correct: r`\frac{1}{\sen\theta}`,
    wrong: [r`\frac{1}{\cos\theta}`, r`\sen\theta`, r`\frac{\cos\theta}{\sen\theta}`],
    steps: [
      { text: r`La cosecante es el recíproco de la coordenada vertical: $\csc\theta = \frac{1}{y}$.`, math: r`\csc\theta = \frac{1}{y}` },
      { text: r`Como $y = \sen\theta$, la cosecante es el recíproco del *seno* (el de la secante es el coseno).`, math: r`\csc\theta = \frac{1}{\sen\theta}` },
    ],
  },
  {
    lhs: r`\sen^{2}\theta`,
    correct: r`1 - \cos^{2}\theta`,
    wrong: [r`1 - \cos\theta`, r`\cos^{2}\theta - 1`, r`1 + \cos^{2}\theta`],
    steps: [
      { text: r`Parte de la identidad pitagórica, que viene de $x^2 + y^2 = 1$ en el círculo unitario.`, math: r`\sen^{2}\theta + \cos^{2}\theta = 1` },
      { text: r`Resta $\cos^{2}\theta$ en los dos lados. Fíjate en que se resta el cuadrado, no $\cos\theta$.`, math: r`\sen^{2}\theta = 1 - \cos^{2}\theta` },
    ],
  },
  {
    lhs: r`1 + \tan^{2}\theta`,
    correct: r`\sec^{2}\theta`,
    wrong: [r`\csc^{2}\theta`, r`\sec\theta`, r`\tan^{2}\theta - 1`],
    steps: [
      { text: r`Divide la identidad pitagórica entre $\cos^{2}\theta$ (con $\cos\theta \neq 0$).`, math: r`\frac{\sen^{2}\theta}{\cos^{2}\theta} + \frac{\cos^{2}\theta}{\cos^{2}\theta} = \frac{1}{\cos^{2}\theta}` },
      { text: r`Reconoce $\frac{\sen\theta}{\cos\theta} = \tan\theta$ y $\frac{1}{\cos\theta} = \sec\theta$.`, math: r`\tan^{2}\theta + 1 = \sec^{2}\theta` },
    ],
  },
  {
    lhs: r`1 + \cot^{2}\theta`,
    correct: r`\csc^{2}\theta`,
    wrong: [r`\sec^{2}\theta`, r`\csc\theta`, r`\cot^{2}\theta - 1`],
    steps: [
      { text: r`Divide la identidad pitagórica entre $\sen^{2}\theta$ (con $\sen\theta \neq 0$).`, math: r`\frac{\sen^{2}\theta}{\sen^{2}\theta} + \frac{\cos^{2}\theta}{\sen^{2}\theta} = \frac{1}{\sen^{2}\theta}` },
      { text: r`Reconoce $\frac{\cos\theta}{\sen\theta} = \cot\theta$ y $\frac{1}{\sen\theta} = \csc\theta$.`, math: r`1 + \cot^{2}\theta = \csc^{2}\theta` },
    ],
  },
  {
    lhs: r`\tan^{2}\theta`,
    correct: r`\sec^{2}\theta - 1`,
    wrong: [r`\sec^{2}\theta + 1`, r`1 - \sec^{2}\theta`, r`\sec\theta - 1`],
    steps: [
      { text: r`Parte de $1 + \tan^{2}\theta = \sec^{2}\theta$, que se obtiene dividiendo $\sen^{2}\theta + \cos^{2}\theta = 1$ entre $\cos^{2}\theta$.`, math: r`1 + \tan^{2}\theta = \sec^{2}\theta` },
      { text: r`Resta $1$ en los dos lados.`, math: r`\tan^{2}\theta = \sec^{2}\theta - 1` },
    ],
  },
];

function completarIdentidad(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? FAMILIES.slice(0, 6) : FAMILIES;
  const fam = rng.pick(pool);
  const opts = [fam.correct, ...fam.wrong].map((o) => `$${o}$`);
  return {
    variant: 'completar-identidad',
    statement: r`¿Con cuál expresión se completa la identidad $${fam.lhs} = \ \square$ ? (Es válida para todo $\theta$ donde ambos lados están definidos.)`,
    answer: ans.choice(opts, 0),
    seconds: 40,
    hints: [r`Piensa en el punto terminal $(x, y) = (\cos\theta, \sen\theta)$, o en la identidad pitagórica $\sen^{2}\theta + \cos^{2}\theta = 1$, y comprueba cada opción con un ángulo, por ejemplo $\theta = \frac{\pi}{4}$.`],
    solution: [
      ...fam.steps.map((s) => step(s.text, s.math)),
      step(r`La opción correcta es $${fam.correct}$. Las demás fallan: pruébalas con $\theta = \frac{\pi}{6}$ (donde $\sen\theta = \frac{1}{2}$ y $\cos\theta = \frac{\sqrt{3}}{2}$) y verás que no dan el mismo valor que $${fam.lhs}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

const exampleFigure = graph({
  x: [-1.6, 1.6],
  y: [-1.6, 1.6],
  equalAspect: true,
  implicit: [{ expr: 'x^2 + y^2 - 1', color: 'gris' }],
  segments: [
    { from: [0, 0], to: [-0.8, 0.6], color: 'rojo', label: r`1` },
    { from: [0, 0], to: [-0.8, 0], color: 'azul', label: r`\cos\theta` },
    { from: [-0.8, 0], to: [-0.8, 0.6], color: 'verde', label: r`\sen\theta` },
  ],
  points: [{ x: -0.8, y: 0.6, color: 'rojo', label: r`\left(-\frac{4}{5}, \frac{3}{5}\right)` }],
  alt: 'Círculo unitario con un punto en el segundo cuadrante. Un triángulo rectángulo tiene la hipotenusa roja de longitud uno, el cateto horizontal azul y el cateto vertical verde.',
});

export default defineTopic({
  id: 'trig-funciones/identidades-basicas',

  lesson: {
    intro: r`Las seis funciones trigonométricas no son independientes: están ligadas por **identidades**, igualdades que valen para todo ángulo donde las expresiones están definidas. Las **recíprocas** ($\csc\theta = \frac{1}{\sen\theta}$…), las de **cociente** ($\tan\theta = \frac{\sen\theta}{\cos\theta}$…) y las **pitagóricas** ($\sen^{2}\theta + \cos^{2}\theta = 1$…) permiten, a partir de una sola función y del cuadrante, hallar las otras cinco.`,

    visual: {
      text: r`El triángulo de la figura tiene la hipotenusa \rojo{roja} de longitud $1$ (el radio), el cateto \azul{horizontal} $\cos\theta$ y el cateto \verde{vertical} $\sen\theta$. Por el teorema de Pitágoras:

$$\azul{\cos^{2}\theta} + \verde{\sen^{2}\theta} = \rojo{1}$$

Esa es la identidad pitagórica. Si la divides entre $\cos^{2}\theta$ obtienes $1 + \tan^{2}\theta = \sec^{2}\theta$, y si la divides entre $\sen^{2}\theta$, $1 + \cot^{2}\theta = \csc^{2}\theta$. En la figura, el punto $\left(-\frac{4}{5}, \frac{3}{5}\right)$ cumple $\left(-\frac{4}{5}\right)^{2} + \left(\frac{3}{5}\right)^{2} = \frac{16}{25} + \frac{9}{25} = 1$: si conoces $\verde{\sen\theta = \frac{3}{5}}$ y sabes que el punto está en el cuadrante II, el \azul{coseno} es $-\frac{4}{5}$. La tabla reúne todas las identidades.`,
      figures: [
        {
          figure: exampleFigure,
          caption: r`\azul{$\cos^2\theta$} + \verde{$\sen^2\theta$} = \rojo{$1$}. Con $\sen\theta = \frac{3}{5}$ en el cuadrante II, $\cos\theta = -\frac{4}{5}$.`,
        },
        {
          figure: table({
            headers: [r`Tipo`, r`Identidades`],
            rows: [
              [r`Recíprocas`, r`$\csc\theta = \frac{1}{\sen\theta}$, $\sec\theta = \frac{1}{\cos\theta}$, $\cot\theta = \frac{1}{\tan\theta}$`],
              [r`De cociente`, r`$\tan\theta = \frac{\sen\theta}{\cos\theta}$, $\cot\theta = \frac{\cos\theta}{\sen\theta}$`],
              [r`Pitagóricas`, r`$\sen^{2}\theta + \cos^{2}\theta = 1$, $1 + \tan^{2}\theta = \sec^{2}\theta$, $1 + \cot^{2}\theta = \csc^{2}\theta$`],
            ],
            alt: 'Tabla con las identidades recíprocas, de cociente y pitagóricas.',
          }),
          caption: r`Las tres familias de identidades fundamentales.`,
        },
        {
          figure: table({
            headers: [r`$\sen\theta$`, r`$\cos\theta$`, r`$\tan\theta$`, r`$\csc\theta$`, r`$\sec\theta$`, r`$\cot\theta$`],
            rows: [[r`$\frac{3}{5}$`, r`$-\frac{4}{5}$`, r`$-\frac{3}{4}$`, r`$\frac{5}{3}$`, r`$-\frac{5}{4}$`, r`$-\frac{4}{3}$`]],
            alt: 'Valores de las seis funciones trigonométricas cuando el seno vale tres quintos y el ángulo está en el segundo cuadrante.',
          }),
          caption: r`Las seis funciones para $\sen\theta = \frac{3}{5}$ en el cuadrante II.`,
        },
      ],
    },

    auditory: {
      script:
        'Las seis funciones trigonométricas forman una familia: si conoces una y el cuadrante, puedes encontrar a las demás. Hay tres tipos de relaciones. ' +
        'Las recíprocas: la cosecante es uno entre el seno, la secante es uno entre el coseno, y la cotangente es uno entre la tangente. ' +
        'La de cociente: la tangente es el seno entre el coseno, y la cotangente es el coseno entre el seno. ' +
        'Y las pitagóricas, que salen del teorema de Pitágoras en el círculo de radio uno: el seno al cuadrado más el coseno al cuadrado es igual a uno. ' +
        'Si divides todo entre coseno al cuadrado, queda uno más tangente al cuadrado igual a secante al cuadrado. Si divides entre seno al cuadrado, queda uno más cotangente al cuadrado igual a cosecante al cuadrado. ' +
        'Para hallar las demás funciones: con la pitagórica encuentras la que falta, pero al sacar la raíz salen dos signos, y el cuadrante decide cuál. Después usas el cociente y las recíprocas.',
      mnemonic: 'Cosecante va con seno y secante con coseno: las «co» se cruzan.',
      selfTalk: 'Si sabes que el seno vale tres quintos y el ángulo está en el segundo cuadrante, ¿cómo encuentras el coseno y por qué sale negativo? Explícalo paso por paso.',
    },

    reading: {
      text: r`**Definición.** Una *identidad* es una igualdad que se cumple para todo valor de la variable para el que ambos lados están definidos. Las identidades fundamentales son:

- Recíprocas: $\csc\theta = \frac{1}{\sen\theta}$, $\sec\theta = \frac{1}{\cos\theta}$, $\cot\theta = \frac{1}{\tan\theta}$.
- De cociente: $\tan\theta = \frac{\sen\theta}{\cos\theta}$, $\cot\theta = \frac{\cos\theta}{\sen\theta}$.
- Pitagóricas: $\sen^{2}\theta + \cos^{2}\theta = 1$, $\ 1 + \tan^{2}\theta = \sec^{2}\theta$, $\ 1 + \cot^{2}\theta = \csc^{2}\theta$.

**Procedimiento** para hallar las seis funciones a partir de una y del cuadrante.

1. Si la función dada es $\sen\theta$ o $\cos\theta$, usa $\sen^{2}\theta + \cos^{2}\theta = 1$ para hallar el cuadrado de la otra. Si es $\tan\theta$ o $\cot\theta$, usa $1 + \tan^{2}\theta = \sec^{2}\theta$ o $1 + \cot^{2}\theta = \csc^{2}\theta$. Si es $\sec\theta$ o $\csc\theta$, invierte para obtener $\cos\theta$ o $\sen\theta$.
2. Saca la raíz cuadrada ($\pm$) y elige el signo con el cuadrante: $\cos\theta$ y $\sec\theta$ son positivos en los cuadrantes I y IV; $\sen\theta$ y $\csc\theta$, en I y II.
3. Con $\sen\theta$ y $\cos\theta$, obtén $\tan\theta$, $\cot\theta$, $\sec\theta$ y $\csc\theta$ con las identidades de cociente y recíprocas.

**Notas.**

- $\sen^{2}\theta$ significa $(\sen\theta)^{2}$, no $\sen(\theta^{2})$.
- Una función y su recíproca tienen siempre el mismo signo.
- $\tan\theta$ y $\sec\theta$ no están definidas si $\cos\theta = 0$; $\cot\theta$ y $\csc\theta$ no lo están si $\sen\theta = 0$.`,
      terms: [
        { term: 'Identidad', def: r`Igualdad que es verdadera para todos los valores de la variable donde ambos lados están definidos.` },
        { term: 'Identidad pitagórica', def: r`$\sen^{2}\theta + \cos^{2}\theta = 1$, consecuencia de que el punto terminal está en el círculo unitario.` },
        { term: 'Recíproca', def: r`Función que vale $1$ dividido entre otra: $\csc\theta$, $\sec\theta$ y $\cot\theta$ lo son de $\sen\theta$, $\cos\theta$ y $\tan\theta$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ (el ángulo $\theta$) y observa las dos relaciones. **Predice** primero: si el ángulo crece, ¿crece o decrece $\tan\theta$? Luego anota, para tres ángulos distintos, los valores de las tres lecturas: $\sen^{2}\theta + \cos^{2}\theta$, $1 + \tan^{2}\theta$ y $\sec^{2}\theta$. ¿Qué pasa con cada una? En la figura, el segmento \naranja{naranja} mide $\tan\theta$ y el \morado{morado} mide $\sec\theta$: comprueba con el triángulo grande que $\sec^{2}\theta = 1 + \tan^{2}\theta$ es el teorema de Pitágoras.`,
      explore: {
        params: [{ name: 'a', label: r`\theta`, min: 0.2, max: 1.2, step: 0.1, value: 0.6 }],
        graph: {
          type: 'graph',
          x: [-1.4, 1.8],
          y: [-1.4, 3],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 1', color: 'gris' }],
          segments: [
            { from: [0, 0], to: ['cos(a)', 'sin(a)'], color: 'rojo' },
            { from: [0, 0], to: ['cos(a)', 0], color: 'azul' },
            { from: ['cos(a)', 0], to: ['cos(a)', 'sin(a)'], color: 'verde' },
            { from: [1, 0], to: [1, 'tan(a)'], color: 'naranja' },
            { from: [0, 0], to: [1, 'tan(a)'], color: 'morado' },
          ],
          points: [
            { x: 'cos(a)', y: 'sin(a)', color: 'rojo' },
            { x: 1, y: 'tan(a)', color: 'naranja' },
          ],
          alt: 'Círculo unitario con un punto rojo en el primer cuadrante; un segmento naranja vertical en x igual a uno mide la tangente y un segmento morado desde el origen mide la secante.',
        },
        readouts: [
          { label: r`$\sen^{2}\theta + \cos^{2}\theta$`, expr: 'sin(a)^2 + cos(a)^2', decimals: 3 },
          { label: r`$1 + \tan^{2}\theta$`, expr: '1 + tan(a)^2', decimals: 3 },
          { label: r`$\sec^{2}\theta$`, expr: '1/cos(a)^2', decimals: 3 },
        ],
        prompt: r`El segmento \naranja{naranja} es $\tan\theta$ y el \morado{morado} es $\sec\theta$. Compara las tres lecturas.`,
      },
    },

    formulas: [
      r`\csc\theta = \frac{1}{\sen\theta}, \quad \sec\theta = \frac{1}{\cos\theta}, \quad \cot\theta = \frac{1}{\tan\theta}`,
      r`\tan\theta = \frac{\sen\theta}{\cos\theta}, \quad \cot\theta = \frac{\cos\theta}{\sen\theta}`,
      r`\sen^{2}\theta + \cos^{2}\theta = 1`,
      r`1 + \tan^{2}\theta = \sec^{2}\theta, \quad 1 + \cot^{2}\theta = \csc^{2}\theta`,
    ],

    mistakes: [
      {
        wrong: r`$\sen\theta + \cos\theta = 1$`,
        right: r`$\sen^{2}\theta + \cos^{2}\theta = 1$`,
        why: r`La identidad es con *cuadrados*. Comprueba con $\theta = \frac{\pi}{4}$: $\frac{\sqrt{2}}{2} + \frac{\sqrt{2}}{2} = \sqrt{2} \neq 1$, pero $\frac{1}{2} + \frac{1}{2} = 1$.`,
      },
      {
        wrong: r`Si $\sen\theta = \frac{3}{5}$ en el cuadrante II, $\cos\theta = \frac{4}{5}$`,
        right: r`$\cos\theta = -\frac{4}{5}$`,
        why: r`Al sacar la raíz cuadrada salen $\pm\frac{4}{5}$. El coseno es la coordenada horizontal, que en el cuadrante II es negativa: el cuadrante decide el signo.`,
      },
      {
        wrong: r`$\csc\theta = \frac{1}{\cos\theta}$`,
        right: r`$\csc\theta = \frac{1}{\sen\theta}$ y $\sec\theta = \frac{1}{\cos\theta}$`,
        why: r`Los nombres se cruzan: la *co*secante es la recíproca del seno y la secante es la recíproca del *co*seno.`,
      },
    ],

    realWorld: r`Las identidades pitagóricas se usan para pasar de una descripción de una onda a otra (por ejemplo, de la amplitud en dos fases a la energía total) y en física e ingeniería para simplificar expresiones antes de integrar o derivar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'varias-funciones':
        return variasFunciones(rng, level);
      case 'completar-identidad':
        return completarIdentidad(rng, level);
      default:
        return unaFuncion(rng, level);
    }
  },
});
