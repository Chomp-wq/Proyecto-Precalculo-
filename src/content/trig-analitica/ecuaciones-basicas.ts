/**
 * Ecuaciones trigonométricas básicas: resolver ecuaciones lineales en una función trigonométrica en [0, 2π).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  FN_ART,
  FN_TEX,
  RECIP,
  VALS,
  absTex,
  caseSteps,
  findVal,
  fnEx,
  fnOf,
  mergeStep,
  quadrantsOf,
  refAngle,
  roman,
  rv,
  setAnswer,
  solveBase,
  valAnswer,
  type TFn,
  type TVal,
} from './_trig-analitica-b';

const VARIANTS = ['directa', 'reciproca', 'ambos-lados', 'cuadrantes'] as const;
type Variant = (typeof VARIANTS)[number];

const FORMAT = r`Escribe las soluciones exactas, en radianes y separadas por comas.`;

/* -------------------------------------------------------------------------- */
/*  Ecuación lineal en una función: a·F + b = c  (con posible √m a la derecha) */
/* -------------------------------------------------------------------------- */

interface Lin {
  form: 'plain' | 'zero' | 'dist';
  /** Coeficiente de F en A·F + B = Crat + Crad·√m. */
  A: number;
  B: number;
  Crat: Frac;
  Crad: number;
  m: number;
  /** Solo en la forma «dist»: A(F + Bd) = Cd. */
  Bd: number;
  Cd: Frac;
  lhs: string;
  rhs: string;
  lhsEx: string;
  rhsEx: string;
}

const radTex = (m: number): string => `\\sqrt{${m}}`;

/** Construye una ecuación cuya solución para F es `v`; `null` si no cierra con enteros. */
function buildLin(rng: Rng, fn: TFn, v: TVal, level: Level, simple = false): Lin | null {
  const F = fnOf(fn);
  const Fe = fnEx(fn, 'x');
  let form: Lin['form'] = 'plain';
  let A = 1;
  let B = 0;
  let Crat = Frac.ZERO;
  let Crad = 0;
  let m = 1;
  let Bd = 0;
  let Cd = Frac.ZERO;
  const axis = refAngle(fn, v) === null;

  if (v.rat) {
    const vf = v.frac!;
    if (level === 1 || simple) {
      A = rng.pick([1, 2, 2, 3, 4]);
      if (A === 1 && axis) A = 2;
      Crat = vf.mul(A);
      if (!Crat.isInt()) return null;
    } else if (level === 2) {
      A = rng.pick([2, 3, 4, 5, -2, -3, -4]);
      B = rng.intNZ(-5, 5);
      Crat = vf.mul(A).add(B);
      if (!Crat.isInt()) return null;
      form = rng.bool() ? 'plain' : 'zero';
    } else if (rng.bool(0.55)) {
      form = 'dist';
      A = rng.pick([2, 3, 4, -2, -3, -4]);
      Bd = rng.intNZ(-3, 3);
      Cd = vf.add(Bd).mul(A);
      if (!Cd.isInt()) return null;
      B = A * Bd;
      Crat = Cd;
    } else {
      A = rng.pick([2, 3, 4, 5, 6, -2, -3, -4, -5]);
      B = rng.intNZ(-6, 6);
      Crat = vf.mul(A).add(B);
    }
  } else {
    const p = v.parts!;
    m = p.m;
    if (level === 1 || simple) {
      A = p.d;
      Crad = p.s * p.c;
    } else if (level === 2) {
      A = p.d;
      Crad = p.s * p.c;
      if (rng.bool()) {
        form = 'zero';
      } else {
        B = rng.intNZ(-4, 4);
        Crat = Frac.of(B);
      }
    } else {
      const k = rng.pick([2, 3, -2, -3]);
      A = p.d * k;
      Crad = k * p.s * p.c;
      B = rng.intNZ(-4, 4);
      Crat = Frac.of(B);
    }
  }

  // Texto a mostrar.
  const radBody = radTex(m);
  let lhs: string;
  let rhs: string;
  if (form === 'dist') {
    lhs = r`${A}\left(${fmt.terms([[1, F], [Bd, '']])}\right)`;
    rhs = fmt.num(Cd);
  } else if (form === 'zero') {
    const K = B - Crat.toNumber();
    lhs = fmt.terms([[A, F], [K, ''], [-Crad, radBody]]);
    rhs = '0';
  } else {
    lhs = fmt.terms([[A, F], [B, '']]);
    rhs = fmt.terms([[Crat, ''], [Crad, radBody]]);
  }
  const lhsEx = `(${A})*${Fe}+(${B})`;
  const rhsEx = `(${ex.num(Crat)})+(${Crad})*sqrt(${m})`;
  return { form, A, B, Crat, Crad, m, Bd, Cd, lhs, rhs, lhsEx, rhsEx };
}

/** Pasos de álgebra hasta dejar F = v. Devuelve también si hubo alguno. */
function algebraSteps(lin: Lin, fn: TFn, v: TVal): SolutionStep[] {
  const F = fnOf(fn);
  const out: SolutionStep[] = [];
  const askIsolated = {
    prompt: r`¿Cuánto vale $${F}$ una vez despejada?`,
    answer: valAnswer(v),
  };
  const rad = radTex(lin.m);

  if (lin.form === 'dist') {
    out.push(
      step(
        r`Divide ambos lados entre $${lin.A}$ para quitar el factor que multiplica al paréntesis.`,
        r`${fmt.terms([[1, F], [lin.Bd, '']])} = ${fmt.num(lin.Cd.div(lin.A))}`,
      ),
      step(
        lin.Bd > 0 ? r`Resta $${lin.Bd}$ en ambos lados para dejar sola la función.` : r`Suma $${-lin.Bd}$ en ambos lados para dejar sola la función.`,
        r`${F} = ${v.tex}`,
        askIsolated,
      ),
    );
    return out;
  }

  let Rrat: Frac;
  let moved: boolean;
  if (lin.form === 'zero') {
    const K = lin.B - lin.Crat.toNumber();
    Rrat = Frac.of(-K);
    moved = K !== 0 || lin.Crad !== 0;
  } else {
    Rrat = lin.Crat.sub(lin.B);
    moved = lin.B !== 0;
  }
  const R = fmt.terms([[Rrat, ''], [lin.Crad, rad]]);
  const dividing = Math.abs(lin.A) !== 1;
  if (moved) {
    const text =
      lin.form === 'zero'
        ? r`Pasa al lado derecho los términos que no llevan $${F}$.`
        : lin.B > 0
          ? r`Resta $${lin.B}$ en ambos lados para dejar sola la parte con $${F}$.`
          : r`Suma $${-lin.B}$ en ambos lados para dejar sola la parte con $${F}$.`;
    out.push(step(text, `${fmt.terms([[lin.A, F]])} = ${R}`, dividing ? undefined : askIsolated));
  }
  if (dividing) {
    const simpleR = Rrat.isInt() && (lin.Crad === 0 || Rrat.isZero());
    const chain = r`\dfrac{${R}}{${lin.A}}`;
    out.push(
      step(
        r`Divide ambos lados entre $${lin.A}$ para despejar $${F}$.`,
        simpleR && chain.replace('dfrac', 'frac') !== v.tex ? r`${F} = ${chain} = ${v.tex}` : r`${F} = ${v.tex}`,
        askIsolated,
      ),
    );
  }
  return out;
}

/** Paso que pasa de la recíproca a seno, coseno o tangente. */
function reciprocalStep(fn: TFn, v: TVal): { step: SolutionStep; baseFn: TFn; baseVal: TVal } {
  if (fn === 'cot' && Math.abs(v.num) < 1e-9) {
    const bv = rv(0);
    return {
      baseFn: 'cos',
      baseVal: bv,
      step: step(
        r`Como $\cot x = \dfrac{\cos x}{\sen x}$, una fracción vale $0$ cuando su numerador es $0$ (y el denominador no): la ecuación equivale a $\cos x = 0$.`,
        r`\cos x = 0`,
      ),
    };
  }
  const baseFn = RECIP[fn];
  const bv = findVal(baseFn, 1 / v.num)!;
  const BF = fnOf(baseFn);
  const inv = r`\dfrac{1}{${v.tex}}`;
  return {
    baseFn,
    baseVal: bv,
    step: step(
      r`Como $${fnOf(fn)} = \dfrac{1}{${BF}}$, al invertir ambos lados la ecuación pasa a ser una con $${FN_TEX[baseFn]}$.`,
      Math.abs(Math.abs(v.num) - 1) < 1e-9 || inv.replace('dfrac', 'frac') === bv.tex ? r`${BF} = ${bv.tex}` : r`${BF} = ${inv} = ${bv.tex}`,
      { prompt: r`¿Cuánto vale $${BF}$?`, answer: valAnswer(bv) },
    ),
  };
}

function pickVal(rng: Rng, fn: TFn, level: Level): TVal {
  const all = VALS[fn];
  const noAxis = all.filter((v) => refAngle(fn, v) !== null);
  if (level === 1) return rng.bool(0.15) ? rng.pick(all) : rng.pick(noAxis);
  return rng.pick(all);
}

function hintsFor(fn: TFn, v: TVal, recip: boolean): string[] {
  const F = fnOf(fn);
  const first = recip
    ? r`Despeja $${F}$ como en una ecuación lineal y luego invierte ambos lados: ${fn === 'cot' ? 'la cotangente es' : fn === 'csc' ? 'la cosecante es' : 'la secante es'} el inverso ${fn === 'cot' ? 'de la tangente' : fn === 'csc' ? 'del seno' : 'del coseno'}.`
    : r`Despeja $${F}$ como en una ecuación lineal: primero suma o resta, después divide.`;
  const axis = refAngle(fn, v) === null;
  const second = axis
    ? r`El valor cae sobre un eje: piensa en qué puntos del círculo unitario ocurre.`
    : r`Con la función ya despejada, halla el ángulo de referencia y pregúntate en qué cuadrantes tiene ese signo.`;
  return [first, second];
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: directa y recíproca                                       */
/* -------------------------------------------------------------------------- */

function lineal(rng: Rng, level: Level, recip: boolean): Problem {
  const fns: TFn[] = recip ? ['csc', 'sec', 'cot'] : ['sen', 'cos', 'tan'];
  let fn: TFn = fns[0]!;
  let v: TVal = VALS[fn][0]!;
  let lin: Lin | null = null;
  // Con poca frecuencia, un valor imposible para seno o coseno (sin solución).
  const impossible = !recip && level >= 2 && rng.bool(level === 2 ? 0.12 : 0.2);
  for (let i = 0; i < 200 && lin === null; i++) {
    if (impossible) {
      fn = rng.pick(['sen', 'cos'] as const);
      v = rng.pick([rv(2), rv(-2), rv(3, 2), rv(-3, 2), rv(3), rv(-3)]);
      lin = buildLin(rng, fn, v, 2);
      if (lin && lin.Crat.isInt() === false) lin = null;
      if (lin && lin.form === 'plain' && lin.A === 1 && lin.B === 0) lin = null;
    } else {
      fn = rng.pick(fns);
      v = pickVal(rng, fn, level);
      lin = buildLin(rng, fn, v, level);
    }
  }
  if (lin === null) {
    fn = recip ? 'csc' : 'sen';
    v = rv(recip ? 2 : 1, recip ? 1 : 2);
    lin = buildLin(rng, fn, v, 1, true)!;
  }
  const angles = solveBase(fn, v);
  const steps: SolutionStep[] = algebraSteps(lin, fn, v);
  if (impossible) {
    steps.push(...caseSteps(fn, v).steps);
  } else if (recip) {
    const rs = reciprocalStep(fn, v);
    steps.push(rs.step, ...caseSteps(rs.baseFn, rs.baseVal).steps, mergeStep(angles));
  } else {
    steps.push(...caseSteps(fn, v).steps, mergeStep(angles));
  }
  if (steps.length < 2) steps.unshift(step(r`La función ya está despejada: $${fnOf(fn)} = ${v.tex}$.`));
  return {
    variant: recip ? 'reciproca' : 'directa',
    statement: r`Resuelve la ecuación en el intervalo $[0, 2\pi)$: $${lin.lhs} = ${lin.rhs}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: impossible ? undefined : { kind: 'roots', lhs: lin.lhsEx, rhs: lin.rhsEx, var: 'x' },
    seconds: impossible ? 70 : recip ? 100 : 80,
    hints: impossible
      ? [r`Despeja $${fnOf(fn)}$ y compara el valor con el rango ${`de ${FN_ART[fn]}`.replace('de el ', 'del ')}.`]
      : hintsFor(fn, v, recip),
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la función en ambos lados                                      */
/* -------------------------------------------------------------------------- */

function ambosLados(rng: Rng, level: Level): Problem {
  let fn: TFn = 'sen';
  let v: TVal = rv(1, 2);
  let a = 3, b = 1, c = 1, d = 2, e = 2;
  for (let i = 0; i < 300; i++) {
    fn = rng.pick(['sen', 'cos', 'tan'] as const);
    v = rng.pick(VALS[fn].filter((x) => x.rat && Math.abs(x.num) > 0));
    e = rng.intNZ(-3, 3);
    const rhsConst = v.frac!.mul(e);
    if (!rhsConst.isInt()) continue;
    const top = level === 1 ? 3 : level === 2 ? 5 : 8;
    b = rng.intNZ(-top, top);
    d = b + rhsConst.toNumber();
    c = rng.intNZ(-4, 4);
    a = c + e;
    if (a === 0 || d === 0 || d === b) continue;
    break;
  }
  const F = fnOf(fn);
  const Fe = fnEx(fn, 'x');
  const rhsVal = d - b;
  const angles = solveBase(fn, v);
  const collect = step(
    r`Reúne en el lado izquierdo los términos con $${F}$ y en el derecho los números: pasa $${fmt.terms([[c, F]])}$ y $${b}$ al otro lado, cambiándoles el signo.`,
    r`${fmt.terms([[e, F]])} = ${rhsVal}`,
    { prompt: r`¿Cuánto vale el coeficiente de $${F}$ al reunir los términos?`, answer: ans.num(e) },
  );
  const steps: SolutionStep[] = [collect];
  if (e === 1) {
    collect.ask = { prompt: r`¿Cuánto vale $${F}$?`, answer: valAnswer(v) };
  } else {
    steps.push(
      step(
        e === -1 ? r`Multiplica ambos lados por $-1$ para despejar $${F}$.` : r`Divide ambos lados entre $${e}$ para despejar $${F}$.`,
        e === -1 ? r`${F} = ${v.tex}` : r`${F} = \dfrac{${rhsVal}}{${e}} = ${v.tex}`,
        { prompt: r`¿Cuánto vale $${F}$?`, answer: valAnswer(v) },
      ),
    );
  }
  steps.push(
    ...caseSteps(fn, v).steps,
    mergeStep(angles),
  );
  return {
    variant: 'ambos-lados',
    statement: r`Resuelve la ecuación en el intervalo $[0, 2\pi)$: $${fmt.terms([[a, F], [b, '']])} = ${fmt.terms([[c, F], [d, '']])}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `(${a})*${Fe}+(${b})`, rhs: `(${c})*${Fe}+(${d})`, var: 'x' },
    seconds: 100,
    hints: [
      r`Trata a $${F}$ como una incógnita: junta en un lado todos los términos que la llevan.`,
      refAngle(fn, v) === null
        ? r`Cuando tengas el valor de $${F}$, piensa en qué puntos del círculo unitario lo producen.`
        : r`Cuando tengas el valor de $${F}$, halla el ángulo de referencia y los cuadrantes que corresponden al signo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿en qué cuadrantes están las soluciones?                       */
/* -------------------------------------------------------------------------- */

function cuadrantes(rng: Rng, level: Level): Problem {
  const fns: TFn[] = level === 1 ? ['sen', 'cos', 'tan'] : ['sen', 'cos', 'tan', 'csc', 'sec', 'cot'];
  let fn: TFn = 'sen';
  let v: TVal = rv(1, 2);
  let lin: Lin | null = null;
  for (let i = 0; i < 200 && lin === null; i++) {
    fn = rng.pick(fns);
    v = rng.pick(VALS[fn].filter((x) => refAngle(fn, x) !== null));
    lin = level === 1 ? buildLin(rng, fn, v, 1, true) : buildLin(rng, fn, v, 2);
    if (lin && lin.form === 'zero' && lin.B - lin.Crat.toNumber() === 0 && lin.Crad === 0) lin = null;
  }
  if (lin === null) {
    fn = 'sen';
    v = rv(1, 2);
    lin = buildLin(rng, fn, v, 1, true)!;
  }
  const F = fnOf(fn);
  const positive = v.num > 0;
  const quads = quadrantsOf(fn, positive);
  const adjF = fn === 'sen' || fn === 'cos' ? (positive ? 'positivo' : 'negativo') : positive ? 'positiva' : 'negativa';
  const art = FN_ART[fn];
  const steps: SolutionStep[] = [...algebraSteps(lin, fn, v)];
  steps.push(
    step(
      r`Con la función despejada, el signo del valor decide los cuadrantes: $${F} = ${v.tex}$ es un número ${positive ? 'positivo' : 'negativo'}.`,
      r`${F} = ${v.tex} ${positive ? '> 0' : '< 0'}`,
    ),
    step(
      r`${art[0]!.toUpperCase()}${art.slice(1)} es ${adjF} en los cuadrantes ${quads.map(roman).join(' y ')}; ahí, y solo ahí, están las soluciones (una en cada uno).`,
      `\\text{Cuadrantes ${quads.map(roman).join(' y ')}}`,
    ),
  );
  return {
    variant: 'cuadrantes',
    statement: r`La ecuación $${lin.lhs} = ${lin.rhs}$ tiene soluciones en $[0, 2\pi)$. ¿En qué cuadrantes están? Selecciona todos los que apliquen.`,
    answer: ans.multichoice(
      [r`Cuadrante I`, r`Cuadrante II`, r`Cuadrante III`, r`Cuadrante IV`],
      quads.map((q) => q - 1),
    ),
    seconds: 55,
    hints: [
      r`Despeja $${F}$ y fíjate solo en el signo del resultado.`,
      r`Recuerda: $\sen$ y $\csc$ son positivas en I y II; $\cos$ y $\sec$ en I y IV; $\tan$ y $\cot$ en I y III.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/ecuaciones-basicas',

  lesson: {
    intro: r`Una ecuación trigonométrica pregunta **en qué ángulos** una función vale cierto número. Si es lineal en la función (como $2\sen x - 1 = 0$), primero la despejas igual que una incógnita y después buscas los ángulos de $[0, 2\pi)$ con ayuda del círculo unitario: casi siempre hay dos, uno en cada cuadrante donde la función tiene ese signo.`,

    visual: {
      text: r`Resolver $\azul{\sen x} = \naranja{\tfrac{1}{2}}$ es preguntar dónde la curva \azul{azul} $y = \sen x$ toca la recta \naranja{naranja} $y = \tfrac12$. Cada punto \rojo{rojo} de contacto es una solución: $\rojo{x = \tfrac{\pi}{6}}$ y $\rojo{x = \tfrac{5\pi}{6}}$.

En el círculo unitario la recta naranja es la altura $\tfrac12$. Corta al círculo en dos puntos rojos, uno en el cuadrante I y otro en el II, y el ángulo \verde{$\alpha = \tfrac{\pi}{6}$} que forma el primero con el eje horizontal es el **ángulo de referencia**: el segundo punto es su reflejo, $\pi - \alpha$.`,
      figures: [
        {
          figure: graph({
            x: [0, 6.2832],
            y: [-1.5, 1.5],
            piTicks: true,
            fns: [{ expr: 'sin(x)', color: 'azul', label: r`y = \sen x` }],
            hlines: [{ at: 0.5, color: 'naranja', label: r`y = \tfrac{1}{2}` }],
            points: [
              { x: 'pi/6', y: 0.5, color: 'rojo', label: r`\frac{\pi}{6}` },
              { x: '5pi/6', y: 0.5, color: 'rojo', label: r`\frac{5\pi}{6}` },
            ],
            alt: `Curva del seno entre cero y dos pi, cortada por la recta horizontal a altura un medio en dos puntos rojos, en pi sextos y en cinco pi sextos.`,
          }),
          caption: r`La recta \naranja{$y = \tfrac12$} corta a la curva \azul{$y = \sen x$} dos veces en $[0, 2\pi)$: en $\frac{\pi}{6}$ y en $\frac{5\pi}{6}$.`,
        },
        {
          figure: graph({
            x: [-1.7, 1.7],
            y: [-1.5, 1.5],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 6.2832], color: 'azul' }],
            segments: [
              { from: [-1.3, 0.5], to: [1.3, 0.5], color: 'naranja', dashed: true },
              { from: [0, 0], to: ['cos(pi/6)', 0.5], color: 'rojo' },
              { from: [0, 0], to: ['cos(5pi/6)', 0.5], color: 'rojo' },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.35, from: 0, to: 'pi/6', color: 'verde', label: r`\alpha` }],
            points: [
              { x: 'cos(pi/6)', y: 0.5, color: 'rojo', label: r`\frac{\pi}{6}` },
              { x: 'cos(5pi/6)', y: 0.5, color: 'rojo', label: r`\frac{5\pi}{6}` },
            ],
            alt: `Círculo unitario con una recta horizontal punteada a altura un medio que lo corta en dos puntos rojos, en los cuadrantes uno y dos. Un arco verde marca el ángulo de referencia de pi sextos.`,
          }),
          caption: r`Los dos puntos \rojo{rojos} tienen altura $\tfrac12$. El arco \verde{$\alpha$} es el ángulo de referencia; el otro punto está en $\pi - \alpha$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación trigonométrica te pregunta en qué ángulos una función vale cierto número. ' +
        'Piensa en el círculo unitario como un reloj: el seno es la altura del punto, el coseno es qué tan a la derecha está. ' +
        'Primero despejas la función, igual que en una ecuación lineal: pasas lo que suma o resta al otro lado y divides. ' +
        'Por ejemplo, dos veces seno de equis menos uno igual a cero se vuelve seno de equis igual a un medio. ' +
        'Después buscas el ángulo de referencia, el del primer cuadrante que da ese valor: aquí, pi sextos. ' +
        'Luego te preguntas en qué cuadrantes el seno es positivo: el primero y el segundo. ' +
        'En el primero está pi sextos; en el segundo, pi menos pi sextos, o sea cinco pi sextos. ' +
        'Casi siempre salen dos soluciones entre cero y dos pi. ' +
        'Si el valor está sobre un eje, como seno igual a uno, solo hay una.',
      mnemonic: 'Despeja, refiere y reparte: despeja la función, halla el ángulo de referencia y repártelo en los cuadrantes con el signo correcto.',
      selfTalk: 'Explica en voz alta cómo resolverías tres veces tangente de equis igual a raíz de tres, sin mirar los pasos.',
    },

    reading: {
      text: r`**Definición.** Una ecuación trigonométrica *lineal en una función* $f$ (una de $\sen$, $\cos$, $\tan$, $\csc$, $\sec$, $\cot$) tiene la forma $a\,f(x) + b = c$ con $a \neq 0$. Resolverla en $[0, 2\pi)$ es hallar todos los $x$ de ese intervalo que la cumplen.

**Procedimiento.**

1. Despeja la función: $f(x) = \dfrac{c - b}{a}$. Si $f$ es $\csc$, $\sec$ o $\cot$, invierte ambos lados para trabajar con $\sen$, $\cos$ o $\tan$.
2. Si el valor queda fuera del rango (por ejemplo $\sen x = \tfrac32$), no hay solución.
3. Halla el **ángulo de referencia** $\alpha$ del primer cuadrante con $f(\alpha) = |\text{valor}|$.
4. Identifica los cuadrantes donde $f$ tiene el signo del valor: $\sen$ y $\csc$ son positivas en I y II; $\cos$ y $\sec$, en I y IV; $\tan$ y $\cot$, en I y III.
5. Los ángulos son $\alpha$ (I), $\pi - \alpha$ (II), $\pi + \alpha$ (III) y $2\pi - \alpha$ (IV), según el cuadrante.

**Notas.**

- Si el valor de $\sen x$ o $\cos x$ es $0$ o $\pm 1$, los puntos caen sobre los ejes y no hay ángulo de referencia: se leen del círculo unitario (por ejemplo, $\sen x = 1$ solo en $x = \tfrac{\pi}{2}$).
- En $[0, 2\pi)$, $\tan x = c$ y $\cot x = c$ siempre tienen dos soluciones, separadas por $\pi$.
- Fuera de $[0, 2\pi)$ las soluciones se repiten cada $2\pi$ (seno y coseno) o cada $\pi$ (tangente).`,
      terms: [
        { term: 'Ángulo de referencia', def: r`Ángulo $\alpha$ del primer cuadrante cuya función vale el valor absoluto del número buscado.` },
        { term: 'Ecuación trigonométrica', def: r`Ecuación en la que la incógnita aparece dentro de una función trigonométrica; se resuelve en un intervalo dado, aquí $[0, 2\pi)$.` },
        { term: 'Cuadrante', def: r`Cada una de las cuatro regiones del plano; en el círculo unitario corresponden a los ángulos de $0$ a $\tfrac{\pi}{2}$, de $\tfrac{\pi}{2}$ a $\pi$, de $\pi$ a $\tfrac{3\pi}{2}$ y de $\tfrac{3\pi}{2}$ a $2\pi$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: la curva $y = \sen x$ y una recta horizontal $y = c$ que tú controlas con el deslizador. **Antes de mover nada, predice** cuántas veces cortará la recta a la curva si $c = \tfrac12$. Luego haz esto: 1) pon $c = 0.5$ y estima en qué valores de $x$ cruza (compara con $\tfrac{\pi}{6} \approx 0.52$ y $\tfrac{5\pi}{6} \approx 2.62$); 2) baja $c$ hasta valores negativos y observa en qué mitad de la gráfica ocurren los cruces; 3) lleva $c$ hasta $1$ y hasta $-1$; 4) intenta encontrar un valor de $c$ sin ningún cruce. Anota cuántas soluciones ves en cada caso.`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -1.5, max: 1.5, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [0, 6.2832],
          y: [-1.8, 1.8],
          piTicks: true,
          fns: [{ expr: 'sin(x)', color: 'azul' }],
          hlines: [{ at: 'c', color: 'naranja' }],
          alt: `Curva del seno entre cero y dos pi con una recta horizontal naranja cuya altura c se controla con un deslizador.`,
        }),
        readouts: [
          { label: r`Altura $c$ de la recta`, expr: 'c', decimals: 2 },
          { label: r`Distancia de la recta a la cresta ($1 - c$)`, expr: '1 - c', decimals: 2 },
        ],
        prompt: r`Los cruces de la recta \naranja{naranja} con la curva \azul{azul} son las soluciones de $\sen x = c$. ¿Cuántos hay cuando $|c| < 1$? ¿Y cuando $c = \pm 1$? ¿Y cuando $|c| > 1$?`,
      },
    },

    formulas: [
      r`a\,f(x) + b = c \;\Rightarrow\; f(x) = \frac{c - b}{a}`,
      r`x = \alpha,\quad \pi - \alpha,\quad \pi + \alpha,\quad 2\pi - \alpha \qquad (\text{cuadrantes I, II, III, IV})`,
      r`\sen,\ \csc > 0 \text{ en I y II} \qquad \cos,\ \sec > 0 \text{ en I y IV} \qquad \tan,\ \cot > 0 \text{ en I y III}`,
      r`\csc x = \frac{1}{\sen x} \qquad \sec x = \frac{1}{\cos x} \qquad \cot x = \frac{1}{\tan x}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen x = \dfrac12 \Rightarrow x = \dfrac{\pi}{6}$`,
        right: r`$x = \dfrac{\pi}{6}$ y $x = \dfrac{5\pi}{6}$`,
        why: r`La calculadora o el primer cuadrante solo dan una solución. En $[0, 2\pi)$ casi siempre hay otra en el cuadrante donde la función tiene el mismo signo: pregunta siempre «¿y en qué otro cuadrante?».`,
      },
      {
        wrong: r`$\sen x = -\dfrac12 \Rightarrow x = \dfrac{\pi}{6},\ \dfrac{5\pi}{6}$`,
        right: r`$x = \dfrac{7\pi}{6},\ \dfrac{11\pi}{6}$`,
        why: r`Se ignoró el signo. El ángulo de referencia usa el valor sin signo ($\tfrac12$), pero los cuadrantes se eligen con el signo del valor: el seno es negativo en III y IV.`,
      },
      {
        wrong: r`$2\sen x - 1 = 0 \Rightarrow \sen x = 1$`,
        right: r`$\sen x = \dfrac12$`,
        why: r`Al despejar se olvidó dividir entre el $2$. Despeja la función como en cualquier ecuación lineal antes de buscar ángulos.`,
      },
    ],

    realWorld: r`Cuando el nivel de una marea, o las horas de luz de un día, siguen una curva senoidal, preguntar «¿cuándo alcanza cierto valor?» es resolver $\sen x = c$: el valor se alcanza dos veces por ciclo, una subiendo y otra bajando.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['directa', 'directa', 'reciproca', 'cuadrantes'] : ['directa', 'directa', 'reciproca', 'ambos-lados', 'cuadrantes'];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'reciproca':
        return lineal(rng, level, true);
      case 'ambos-lados':
        return ambosLados(rng, level);
      case 'cuadrantes':
        return cuadrantes(rng, level);
      default:
        return lineal(rng, level, false);
    }
  },
});
