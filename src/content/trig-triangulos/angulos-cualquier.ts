/**
 * Funciones trigonométricas de cualquier ángulo: ángulo de referencia, signo por cuadrante,
 * valores exactos y razones a partir de un punto del lado terminal.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, trigExact, gcd, isPerfectSquare } from '@/content/kit';
import type { AnswerSpec, Level, NumberAnswer, Problem, Rng, SolutionStep } from '@/core/types';
import { norm360, quadrantOf, QUADRANT_NAME, ROMAN, signedSqrt, answerOfExpr } from './_trig-triangulos-b';

const VARIANTS = ['valor-exacto', 'angulo-referencia', 'punto-lado-terminal', 'dado-valor-cuadrante'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Las seis funciones                                                         */
/* -------------------------------------------------------------------------- */

type Fn = 'sen' | 'cos' | 'tan' | 'csc' | 'sec' | 'cot';
const FN6: readonly Fn[] = ['sen', 'cos', 'tan', 'csc', 'sec', 'cot'];
const FN3: readonly Fn[] = ['sen', 'cos', 'tan'];
const FN_TEX: Record<Fn, string> = { sen: r`\sen`, cos: r`\cos`, tan: r`\tan`, csc: r`\csc`, sec: r`\sec`, cot: r`\cot` };
const FN_ENG: Record<Fn, 'sin' | 'cos' | 'tan' | 'csc' | 'sec' | 'cot'> = { sen: 'sin', cos: 'cos', tan: 'tan', csc: 'csc', sec: 'sec', cot: 'cot' };
const RECIP: Record<Fn, Fn> = { sen: 'csc', cos: 'sec', tan: 'cot', csc: 'sen', sec: 'cos', cot: 'tan' };
/** Cuadrantes donde cada función es positiva. */
const POSITIVE_IN: Record<Fn, number[]> = { sen: [1, 2], csc: [1, 2], cos: [1, 4], sec: [1, 4], tan: [1, 3], cot: [1, 3] };
const signIn = (fn: Fn, q: number): 1 | -1 => (POSITIVE_IN[fn].includes(q) ? 1 : -1);
/** Qué funciones son positivas en cada cuadrante. */
const QUAD_RULE = [
  'las seis funciones son positivas',
  'solo el seno y la cosecante son positivos',
  'solo la tangente y la cotangente son positivas',
  'solo el coseno y la secante son positivos',
] as const;
/** Numerador y denominador de cada razón en términos de x, y, r. */
const PQ: Record<Fn, ['x' | 'y' | 'r', 'x' | 'y' | 'r']> = {
  sen: ['y', 'r'],
  cos: ['x', 'r'],
  tan: ['y', 'x'],
  csc: ['r', 'y'],
  sec: ['r', 'x'],
  cot: ['x', 'y'],
};
const DEF_TEX: Record<Fn, string> = {
  sen: r`\frac{y}{r}`,
  cos: r`\frac{x}{r}`,
  tan: r`\frac{y}{x}`,
  csc: r`\frac{r}{y}`,
  sec: r`\frac{r}{x}`,
  cot: r`\frac{x}{y}`,
};

/** Expresión del motor de fn(θ) con θ ya escrito en radianes (cadena). */
function engRad(fn: Fn, theta: string): string {
  switch (fn) {
    case 'sen':
      return `sin(${theta})`;
    case 'cos':
      return `cos(${theta})`;
    case 'tan':
      return `tan(${theta})`;
    case 'csc':
      return `1/sin(${theta})`;
    case 'sec':
      return `1/cos(${theta})`;
    default:
      return `1/tan(${theta})`;
  }
}
const engDeg = (fn: Fn, deg: number): string => engRad(fn, `(${deg})*pi/180`);

/* -------------------------------------------------------------------------- */
/*  Ángulos: formato y ángulo de referencia                                    */
/* -------------------------------------------------------------------------- */

/** LaTeX de un ángulo dado en grados, en grados o en radianes (múltiplo de π). */
const angTex = (deg: number, rad: boolean): string => (rad ? fmt.pi(Frac.of(deg, 180)) : fmt.deg(deg));

/** Respuesta numérica de un ángulo (grados o radianes exactos). */
function angAnswer(deg: number, rad: boolean): NumberAnswer {
  return rad ? ans.exact(ex.pi(Frac.of(deg, 180))) : ans.num(deg, { unit: Math.abs(deg) === 1 ? 'grado' : 'grados' });
}

/** Ángulo de referencia (en grados, agudo) de un ángulo que no es múltiplo de 90°. */
function refAngle(deg: number): number {
  const n = norm360(deg);
  switch (quadrantOf(n)) {
    case 1:
      return n;
    case 2:
      return 180 - n;
    case 3:
      return n - 180;
    default:
      return 360 - n;
  }
}

/** Fórmula del ángulo de referencia en cada cuadrante, con el ángulo θ' ya sustituido. */
function refFormula(n: number, rad: boolean): { text: string; math: string } {
  const q = quadrantOf(n);
  const t = angTex(n, rad);
  const half = rad ? fmt.pi(1) : fmt.deg(180);
  const full = rad ? fmt.pi(2) : fmt.deg(360);
  const refT = angTex(refAngle(n), rad);
  if (q === 1) return { text: 'es el propio ángulo, porque ya es agudo', math: r`\theta_R = ${t}` };
  if (q === 2) return { text: `se mide hasta el semieje negativo de las $x$: $\\theta_R = ${rad ? r`\pi` : r`180^\circ`} - \\theta$`, math: r`\theta_R = ${half} - ${t} = ${refT}` };
  if (q === 3) return { text: `se mide desde el semieje negativo de las $x$: $\\theta_R = \\theta - ${rad ? r`\pi` : r`180^\circ`}$`, math: r`\theta_R = ${t} - ${half} = ${refT}` };
  return { text: `se mide hasta el semieje positivo de las $x$: $\\theta_R = ${rad ? r`2\pi` : r`360^\circ`} - \\theta$`, math: r`\theta_R = ${full} - ${t} = ${refT}` };
}

/** Paso «ángulo coterminal» (solo si el ángulo se sale de [0, 360°)). */
function coterminalStep(deg: number, rad: boolean): SolutionStep | null {
  const n = norm360(deg);
  if (n === deg) return null;
  const turns = (deg - n) / 360; // vueltas completas que se quitan
  const fullTurn = rad ? r`2\pi` : r`360^\circ`;
  const op = turns > 0 ? '-' : '+';
  const k = Math.abs(turns);
  return step(
    r`Un ángulo y otro que difiere en vueltas completas ($${rad ? r`2\pi` : r`360^\circ`}$ cada una) tienen el mismo lado terminal, y por eso las mismas razones. ${turns > 0 ? 'Resta' : 'Suma'} ${k === 1 ? 'una vuelta' : `${k} vueltas`} para quedar entre $0$ y $${rad ? r`2\pi` : r`360^\circ`}$.`,
    r`\theta' = ${angTex(deg, rad)} ${op} ${k === 1 ? '' : `${k}\\cdot `}${fullTurn} = ${angTex(n, rad)}`,
    { prompt: r`¿Qué ángulo entre $0$ y $${rad ? r`2\pi` : r`360^\circ`}$ tiene el mismo lado terminal? ${rad ? '(en radianes)' : '(en grados)'}`, answer: angAnswer(n, rad) },
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: valor exacto                                                   */
/* -------------------------------------------------------------------------- */

const NON_QUADRANTAL = [120, 135, 150, 210, 225, 240, 300, 315, 330];

function valorExacto(rng: Rng, level: Level): Problem {
  const fn = rng.pick(level === 1 ? FN3 : FN6);
  let deg = rng.pick(NON_QUADRANTAL);
  let rad = false;
  if (level === 3) {
    deg += 360 * rng.pick([-2, -1, 1, 2]);
    rad = rng.bool(0.5);
  } else if (level === 2 && rng.bool(0.25)) {
    rad = true;
  }
  const n = norm360(deg);
  const q = quadrantOf(n);
  const ref = refAngle(n);
  const refFrac = Frac.of(ref, 180);
  const magnitude = trigExact(FN_ENG[fn], refFrac);
  const result = trigExact(FN_ENG[fn], Frac.of(n, 180));
  const sgn = signIn(fn, q);
  const t = angTex(deg, rad);

  const steps: SolutionStep[] = [];
  const cot = coterminalStep(deg, rad);
  if (cot) steps.push(cot);
  const rf = refFormula(n, rad);
  steps.push(
    step(
      r`${cot ? `Ahora $${angTex(n, rad)}$` : `El ángulo $${t}$`} está en el cuadrante ${ROMAN[q - 1]}, así que su ángulo de referencia ${rf.text}.`,
      rf.math,
      { prompt: r`¿Cuánto mide el ángulo de referencia ${rad ? '(en radianes)' : '(en grados)'}?`, answer: angAnswer(ref, rad) },
    ),
  );
  steps.push(
    step(
      r`Calcula la razón del ángulo de referencia, que ya conoces de los triángulos especiales (ignora el signo por ahora).`,
      r`${FN_TEX[fn]}\left(${angTex(ref, rad)}\right) = ${magnitude.latex}`,
      { prompt: r`¿Cuánto vale $${FN_TEX[fn]}\left(${angTex(ref, rad)}\right)$? Escribe el valor exacto.`, answer: answerOfExpr(magnitude.expr, magnitude.value) },
    ),
  );
  steps.push(
    step(
      r`Ponle el signo del cuadrante ${ROMAN[q - 1]}: ahí ${QUAD_RULE[q - 1]}. ${theName(fn)} es ${sgn > 0 ? 'positiv' : 'negativ'}${isFem(fn) ? 'a' : 'o'}.`,
      r`${FN_TEX[fn]}\left(${t}\right) = ${result.latex}`,
    ),
  );

  return {
    variant: 'valor-exacto',
    statement: r`Halla el valor exacto de $${FN_TEX[fn]}\left(${t}\right)$. Escríbelo sin decimales, con el denominador racionalizado.`,
    answer: answerOfExpr(result.expr, result.value),
    oracle: { kind: 'value', expr: engDeg(fn, deg) },
    seconds: level === 1 ? 45 : level === 2 ? 60 : 90,
    hints: [
      r`Primero busca el cuadrante del ángulo${deg !== n ? ' (después de quitar vueltas completas)' : ''} y su ángulo de referencia: el ángulo agudo que forma el lado terminal con el eje $x$.`,
      r`La función trigonométrica del ángulo de referencia vale lo mismo que la de $${angTex(ref, rad)}$ salvo por el signo, que depende del cuadrante ${ROMAN[q - 1]}.`,
    ],
    solution: steps,
  };
}

const isFem = (fn: Fn): boolean => fn !== 'sen' && fn !== 'cos';
const theName = (fn: Fn): string => `${isFem(fn) ? 'La' : 'El'} ${nameOf(fn)}`;

function nameOf(fn: Fn): string {
  return { sen: 'seno', cos: 'coseno', tan: 'tangente', csc: 'cosecante', sec: 'secante', cot: 'cotangente' }[fn];
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo de referencia                                           */
/* -------------------------------------------------------------------------- */

function anguloReferencia(rng: Rng, level: Level): Problem {
  let deg = 0;
  let ref = 0;
  if (level < 3) {
    for (let i = 0; i < 100; i++) {
      deg = rng.int(91, 359);
      if (deg % 90 !== 0) break;
    }
    if (level === 2) deg += 360 * rng.pick([-2, -1, 1, 2]);
    ref = refAngle(deg);
  } else {
    let t = Frac.of(5, 4);
    for (let i = 0; i < 200; i++) {
      const d = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]);
      const nn = rng.int(-2 * d, 4 * d);
      t = Frac.of(nn, d);
      if (t.mul(2).isInt()) continue; // múltiplo de π/2
      if (t.d === 1) continue;
      break;
    }
    const nT = t.sub(Frac.of(2 * Math.floor(t.toNumber() / 2)));
    const v = nT.toNumber();
    const refT = v < 0.5 ? nT : v < 1 ? Frac.of(1).sub(nT) : v < 1.5 ? nT.sub(1) : Frac.of(2).sub(nT);
    return refRad(t, nT, refT);
  }

  const n = norm360(deg);
  const q = quadrantOf(n);
  const steps: SolutionStep[] = [];
  const cot = coterminalStep(deg, false);
  if (cot) steps.push(cot);
  const rf = refFormula(n, false);
  steps.push(
    step(
      r`${cot ? `Ahora $${fmt.deg(n)}$` : `El ángulo $${fmt.deg(deg)}$`} está en el cuadrante ${ROMAN[q - 1]} (${q === 1 ? 'entre $0^\\circ$ y $90^\\circ$' : q === 2 ? 'entre $90^\\circ$ y $180^\\circ$' : q === 3 ? 'entre $180^\\circ$ y $270^\\circ$' : 'entre $270^\\circ$ y $360^\\circ$'}), así que su ángulo de referencia ${rf.text}.`,
      rf.math,
      { prompt: r`¿En qué cuadrante está el lado terminal? (escribe 1, 2, 3 o 4)`, answer: ans.num(q) },
    ),
  );
  steps.push(step(r`El ángulo de referencia es agudo y mide $${fmt.deg(ref)}$.`));

  return {
    variant: 'angulo-referencia',
    statement: r`Halla el ángulo de referencia de $\theta = ${fmt.deg(deg)}$. Responde en grados.`,
    answer: ans.num(ref, { unit: ref === 1 ? 'grado' : 'grados' }),
    oracle: { kind: 'value', expr: `asin(abs(sin((${deg})*pi/180)))*180/pi` },
    seconds: level === 1 ? 40 : 55,
    hints: [
      r`El ángulo de referencia es siempre agudo: es el que forma el lado terminal con el eje $x$ (no con el eje $y$).`,
      deg !== n
        ? r`Primero quita o agrega vueltas completas de $360^\circ$ para dejar el ángulo entre $0^\circ$ y $360^\circ$.`
        : r`Identifica el cuadrante y usa $180^\circ - \theta$, $\theta - 180^\circ$ o $360^\circ - \theta$ según corresponda.`,
    ],
    solution: steps,
  };
}

/** Variante de ángulo de referencia en radianes (nivel 3). */
function refRad(t: Frac, nT: Frac, refT: Frac): Problem {
  // Todos los ángulos están en fracciones de π.
  const q = nT.toNumber() < 0.5 ? 1 : nT.toNumber() < 1 ? 2 : nT.toNumber() < 1.5 ? 3 : 4;
  const outside = !nT.equals(t);
  const turns = t.sub(nT).div(2); // vueltas completas que se quitan
  const steps: SolutionStep[] = [];
  const piT = (f: Frac): string => fmt.pi(f);
  if (outside) {
    const k = Math.abs(turns.toNumber());
    steps.push(
      step(
        r`Los ángulos que difieren en vueltas completas ($2\pi$ cada una) tienen el mismo lado terminal. ${turns.toNumber() > 0 ? 'Resta' : 'Suma'} ${k === 1 ? 'una vuelta' : `${k} vueltas`} para quedar entre $0$ y $2\pi$.`,
        r`\theta' = ${piT(t)} ${turns.toNumber() > 0 ? '-' : '+'} ${k === 1 ? '' : `${k}\\cdot `}2\pi = ${piT(nT)}`,
        { prompt: r`¿Qué ángulo entre $0$ y $2\pi$ tiene el mismo lado terminal? (en radianes)`, answer: ans.exact(ex.pi(nT)) },
      ),
    );
  }
  const base = outside ? nT : t;
  const formula =
    q === 1
      ? { txt: 'es el propio ángulo, porque ya es agudo', m: r`\theta_R = ${piT(base)}` }
      : q === 2
        ? { txt: r`se mide hasta el semieje negativo de las $x$: $\theta_R = \pi - \theta$`, m: r`\theta_R = \pi - ${piT(base)} = ${piT(refT)}` }
        : q === 3
          ? { txt: r`se mide desde el semieje negativo de las $x$: $\theta_R = \theta - \pi$`, m: r`\theta_R = ${piT(base)} - \pi = ${piT(refT)}` }
          : { txt: r`se mide hasta el semieje positivo de las $x$: $\theta_R = 2\pi - \theta$`, m: r`\theta_R = 2\pi - ${piT(base)} = ${piT(refT)}` };
  steps.push(
    step(
      r`${outside ? `Ahora $${piT(nT)}$` : `El ángulo $${piT(t)}$`} está en el cuadrante ${ROMAN[q - 1]} (los límites entre cuadrantes son $\frac{\pi}{2}$, $\pi$ y $\frac{3\pi}{2}$), así que su ángulo de referencia ${formula.txt}.`,
      formula.m,
      { prompt: r`¿Cuánto mide el ángulo de referencia? (en radianes)`, answer: ans.exact(ex.pi(refT)) },
    ),
  );
  steps.push(step(r`El ángulo de referencia es agudo: $\theta_R = ${piT(refT)}$.`));
  return {
    variant: 'angulo-referencia',
    statement: r`Halla el ángulo de referencia de $\theta = ${piT(t)}$ radianes. Responde en radianes, como múltiplo de $\pi$.`,
    answer: ans.exact(ex.pi(refT)),
    oracle: { kind: 'value', expr: `asin(abs(sin(${ex.pi(t)})))` },
    seconds: 80,
    hints: [
      r`Si el ángulo es mayor que $2\pi$ o negativo, primero súmale o réstale vueltas de $2\pi$ hasta dejarlo entre $0$ y $2\pi$.`,
      r`Compara con $\frac{\pi}{2}$, $\pi$ y $\frac{3\pi}{2}$ para hallar el cuadrante; luego usa $\pi - \theta$, $\theta - \pi$ o $2\pi - \theta$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: punto en el lado terminal                                      */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [6, 8, 10],
];

function sideSq(k: 'x' | 'y' | 'r', X2: number, Y2: number): number {
  return k === 'x' ? X2 : k === 'y' ? Y2 : X2 + Y2;
}

/** Razón fn con signos (sx, sy) de las coordenadas y cuadrados de |x|, |y|. */
function ratio(fn: Fn, X2: number, Y2: number, sx: number, sy: number) {
  const [p, q] = PQ[fn];
  const sg = (k: 'x' | 'y' | 'r'): number => (k === 'x' ? sx : k === 'y' ? sy : 1);
  return signedSqrt(sg(p) * sg(q) < 0, sideSq(p, X2, Y2), sideSq(q, X2, Y2));
}

function puntoLadoTerminal(rng: Rng, level: Level): Problem {
  let ax = 3;
  let ay = 4;
  for (let i = 0; i < 200; i++) {
    if (level < 3) {
      const [a, b] = rng.pick(TRIPLES).slice(0, 2);
      [ax, ay] = rng.bool() ? [a, b] : [b, a];
      if (ax > 12 || ay > 12) continue;
      break;
    }
    ax = rng.int(1, 6);
    ay = rng.int(1, 6);
    if (ax === ay || isPerfectSquare(ax * ax + ay * ay)) continue;
    break;
  }
  const q = rng.pick([2, 3, 4]);
  const sx = q === 2 || q === 3 ? -1 : 1;
  const sy = q === 3 || q === 4 ? -1 : 1;
  const x = sx * ax;
  const y = sy * ay;
  const X2 = ax * ax;
  const Y2 = ay * ay;
  const S = X2 + Y2;
  const fn = rng.pick(level === 1 ? FN3 : FN6);
  const val = ratio(fn, X2, Y2, sx, sy);
  const rInt = isPerfectSquare(S);
  const rTex = fmt.sqrt(S);
  const m = Math.max(ax, ay) + 2;
  const theta = Math.atan2(y, x);
  const [pn, qn] = PQ[fn];
  const sub = (k: 'x' | 'y' | 'r'): string => (k === 'x' ? fmt.num(x) : k === 'y' ? fmt.num(y) : rTex);
  const rAsk = rInt ? ans.num(Math.sqrt(S)) : ans.exact(ex.sqrt(S));
  const needsRationalize = !val.answer.fraction && qn === 'r';

  const steps: SolutionStep[] = [
    step(
      r`Calcula la distancia $r$ del origen al punto: es la hipotenusa del triángulo que forman $x$ e $y$, y siempre es positiva.`,
      r`r = \sqrt{x^{2} + y^{2}} = \sqrt{${fmt.paren(x)}^{2} + ${fmt.paren(y)}^{2}} = \sqrt{${S}}${rTex === r`\sqrt{${S}}` ? '' : ` = ${rTex}`}`,
      { prompt: r`¿Cuánto vale $r$?`, answer: rAsk },
    ),
    step(
      r`Escribe la definición de ${nameOf(fn)} para un punto del lado terminal: $${FN_TEX[fn]}\theta = ${DEF_TEX[fn]}$. Sustituye los valores.`,
      r`${FN_TEX[fn]}\theta = \frac{${sub(pn)}}{${sub(qn)}}`,
    ),
  ];
  if (needsRationalize) {
    steps.push(
      step(
        r`Racionaliza el denominador: multiplica arriba y abajo por $${rTex}$ y simplifica.`,
        r`${FN_TEX[fn]}\theta = ${val.tex}`,
      ),
    );
  } else {
    steps.push(step(r`Simplifica la fracción.`, r`${FN_TEX[fn]}\theta = ${val.tex}`));
  }
  steps.push(
    step(
      r`Comprueba el signo: el punto está en el cuadrante ${ROMAN[q - 1]}, donde ${QUAD_RULE[q - 1]}; el resultado ${signIn(fn, q) > 0 ? 'es positivo' : 'es negativo'}, como debe ser.`,
    ),
  );

  return {
    variant: 'punto-lado-terminal',
    statement: r`El lado terminal de un ángulo $\theta$ en posición estándar pasa por el punto $P${fmt.point(x, y)}$. Halla $${FN_TEX[fn]}\theta$.${val.answer.fraction ? ' Escribe el valor como entero o fracción simplificada.' : ' Escribe el valor exacto, con el denominador racionalizado.'}`,
    figure: graph({
      x: [-m, m],
      y: [-m, m],
      equalAspect: true,
      segments: [{ from: [0, 0], to: [x, y], color: 'azul' }],
      points: [{ x, y, color: 'rojo', label: `P${fmt.point(x, y)}` }],
      alt: `Plano cartesiano con un segmento azul del origen al punto P de coordenadas ${x} y ${y}, en el ${QUADRANT_NAME[q - 1]} cuadrante.`,
    }),
    answer: val.answer,
    oracle: { kind: 'value', expr: engRad(fn, theta.toFixed(12)) },
    seconds: level === 1 ? 50 : 70,
    hints: [
      r`Calcula $r = \sqrt{x^2 + y^2}$. Las razones son cocientes entre $x$, $y$ y $r$ (con sus signos).`,
      r`Recuerda: $\sen\theta = \frac{y}{r}$, $\cos\theta = \frac{x}{r}$, $\tan\theta = \frac{y}{x}$ y las otras tres son sus recíprocas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: dado el valor de una razón y el cuadrante                      */
/* -------------------------------------------------------------------------- */

function dadoValor(rng: Rng, level: Level): Problem {
  // Dos lados enteros determinan el valor dado; el tercero puede ser irracional (nivel 3).
  type Kind = 'sr' | 'cr' | 'tt'; // pares conocidos: (y, r), (x, r), (y, x)
  let X2 = 9;
  let Y2 = 16;
  let given: Fn = 'sen';
  let target: Fn = 'cos';
  const q = rng.pick([2, 3, 4]);
  for (let i = 0; i < 300; i++) {
    const irrational = level === 3 && rng.bool(0.65);
    given = rng.pick(level < 3 ? (level === 1 ? FN3 : FN6) : FN6);
    const kind: Kind = given === 'sen' || given === 'csc' ? 'sr' : given === 'cos' || given === 'sec' ? 'cr' : 'tt';
    if (!irrational) {
      const [a, b] = rng.pick(TRIPLES.slice(0, 4)).slice(0, 2);
      [X2, Y2] = rng.bool() ? [a * a, b * b] : [b * b, a * a];
    } else {
      // Lados enteros coprimos y un tercer lado irracional.
      const a = rng.int(1, 5);
      const h = rng.int(a + 1, 8);
      if (gcd(a, h) !== 1) continue;
      if (kind === 'tt') {
        const b = rng.int(1, 6);
        if (gcd(a, b) !== 1 || a === b) continue;
        [X2, Y2] = [a * a, b * b];
        if (isPerfectSquare(X2 + Y2)) continue;
      } else {
        const miss = h * h - a * a;
        if (isPerfectSquare(miss)) continue;
        if (kind === 'sr') [X2, Y2] = [miss, a * a];
        else [X2, Y2] = [a * a, miss];
      }
    }
    const pool = (level === 1 ? FN3 : FN6).filter((f) => f !== given && f !== RECIP[given]);
    target = rng.pick(pool);
    break;
  }
  const sx = q === 2 || q === 3 ? -1 : 1;
  const sy = q === 3 || q === 4 ? -1 : 1;
  const g = ratio(given, X2, Y2, sx, sy);
  const t = ratio(target, X2, Y2, sx, sy);
  const kind: Kind = given === 'sen' || given === 'csc' ? 'sr' : given === 'cos' || given === 'sec' ? 'cr' : 'tt';
  const x = sx * Math.sqrt(X2);
  const y = sy * Math.sqrt(Y2);
  const theta = Math.atan2(y, x);

  // Lados conocidos (enteros) y lado que falta.
  const known: ('x' | 'y' | 'r')[] = kind === 'sr' ? ['y', 'r'] : kind === 'cr' ? ['x', 'r'] : ['y', 'x'];
  const missing: 'x' | 'y' | 'r' = kind === 'sr' ? 'x' : kind === 'cr' ? 'y' : 'r';
  const mag = (k: 'x' | 'y' | 'r'): number => Math.sqrt(sideSq(k, X2, Y2));
  const signed = (k: 'x' | 'y' | 'r'): number => (k === 'x' ? sx : k === 'y' ? sy : 1) * mag(k);
  const sideTex = (k: 'x' | 'y' | 'r'): string => k;
  const missSq = sideSq(missing, X2, Y2);
  const missAns: AnswerSpec = isPerfectSquare(missSq) ? ans.num(Math.sqrt(missSq)) : ans.exact(ex.sqrt(missSq));
  const missMag = fmt.sqrt(missSq);
  const missSigned = missing === 'r' ? missMag : `${(missing === 'x' ? sx : sy) < 0 ? '-' : ''}${missMag}`;

  const pythag =
    missing === 'r'
      ? r`r = \sqrt{x^{2} + y^{2}} = \sqrt{${fmt.paren(signed('x'))}^{2} + ${fmt.paren(signed('y'))}^{2}} = ${missMag}`
      : r`${missing}^{2} = r^{2} - ${missing === 'x' ? 'y' : 'x'}^{2} = ${mag('r')}^{2} - ${mag(missing === 'x' ? 'y' : 'x')}^{2} = ${missSq}\quad\Rightarrow\quad |${missing}| = ${missMag}`;

  const steps: SolutionStep[] = [
    step(
      r`Ubica el ángulo: está en el cuadrante ${ROMAN[q - 1]}, donde $x ${sx < 0 ? '<' : '>'} 0$ e $y ${sy < 0 ? '<' : '>'} 0$ ($r$ siempre es positivo). Como $${FN_TEX[given]}\theta = ${DEF_TEX[given]} = ${g.tex}$, puedes tomar ${known.map((k) => `$${sideTex(k)} = ${fmt.num(signed(k))}$`).join(' y ')}.`,
    ),
    step(
      missing === 'r'
        ? r`Halla el lado que falta con el teorema de Pitágoras: $r = \sqrt{x^2 + y^2}$.`
        : r`Halla el lado que falta con el teorema de Pitágoras: $x^2 + y^2 = r^2$. Primero su valor sin signo.`,
      pythag,
      { prompt: r`¿Cuánto vale ${missing === 'r' ? '$r$' : `$|${missing}|$ (sin signo)`}?`, answer: missAns as never },
    ),
    ...(missing === 'r'
      ? []
      : [
          step(
            r`El signo de $${missing}$ lo da el cuadrante: en el cuadrante ${ROMAN[q - 1]}, $${missing} ${(missing === 'x' ? sx : sy) < 0 ? '<' : '>'} 0$.`,
            r`${missing} = ${missSigned}`,
          ),
        ]),
    step(
      r`Ahora escribe $${FN_TEX[target]}\theta = ${DEF_TEX[target]}$ y sustituye${t.answer.fraction ? '' : '; racionaliza si queda un radical abajo'}.`,
      r`${FN_TEX[target]}\theta = ${t.tex}`,
    ),
  ];

  const qNames = ['primer', 'segundo', 'tercer', 'cuarto'];
  return {
    variant: 'dado-valor-cuadrante',
    statement: r`Si $${FN_TEX[given]}\theta = ${g.tex}$ y $\theta$ está en el ${qNames[q - 1]} cuadrante, halla $${FN_TEX[target]}\theta$.${t.answer.fraction ? ' Escribe el valor como entero o fracción simplificada.' : ' Escribe el valor exacto, con el denominador racionalizado.'}`,
    answer: t.answer,
    oracle: { kind: 'value', expr: engRad(target, theta.toFixed(12)) },
    seconds: level === 1 ? 70 : 90,
    hints: [
      r`Dibuja un punto $(x, y)$ en el lado terminal: la razón dada fija dos de los tres lados $x$, $y$, $r$. Halla el tercero con $x^2 + y^2 = r^2$.`,
      r`El cuadrante te dice los signos de $x$ e $y$: en el cuadrante ${ROMAN[q - 1]}, ${QUAD_RULE[q - 1]}.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/angulos-cualquier',

  lesson: {
    intro: r`Las razones trigonométricas no se limitan a los ángulos agudos de un triángulo rectángulo. Si colocas un ángulo $\theta$ con el vértice en el origen y un lado sobre el eje $x$ positivo, puedes medir un punto $P(x, y)$ de su lado terminal y definir $\sen\theta = \frac{y}{r}$, $\cos\theta = \frac{x}{r}$ y $\tan\theta = \frac{y}{x}$. El valor es el de su **ángulo de referencia**, con el signo que dicta el cuadrante.`,

    visual: {
      text: r`En la primera figura, el lado terminal \azul{azul} pasa por $P(-4, 3)$. El segmento \naranja{naranja} es $x = -4$, el \verde{verde} es $y = 3$ y la distancia \rojo{roja} $r = 5$ es la hipotenusa:

$$\sen\theta = \frac{\verde{y}}{\rojo{r}} = \frac{\verde{3}}{\rojo{5}} \qquad \cos\theta = \frac{\naranja{x}}{\rojo{r}} = \frac{\naranja{-4}}{\rojo{5}}$$

El arco \morado{morado} es el ángulo de referencia $\theta_R$: el ángulo agudo entre el lado terminal y el eje $x$. Mira la segunda figura: el mismo $30^\circ$ de referencia aparece en los cuatro cuadrantes, y solo cambian los signos de $x$ e $y$. La tabla resume qué funciones son positivas en cada cuadrante.`,
      figures: [
        {
          figure: graph({
            x: [-6.5, 3],
            y: [-2, 5.5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [-4, 3], color: 'azul' },
              { from: [-4, 0], to: [-4, 3], color: 'verde', label: r`y = 3` },
              { from: [0, 0], to: [-4, 0], color: 'naranja', label: r`x = -4` },
            ],
            points: [{ x: -4, y: 3, color: 'rojo', label: r`P(-4, 3)` }],
            labels: [{ x: -1.6, y: 2.2, text: r`r = 5`, color: 'rojo' }],
            arcs: [
              { cx: 0, cy: 0, r: 1.3, from: 0, to: Math.PI - Math.atan(3 / 4), color: 'azul', label: r`\theta` },
              { cx: 0, cy: 0, r: 0.8, from: Math.PI - Math.atan(3 / 4), to: Math.PI, color: 'morado', label: r`\theta_R` },
            ],
            alt: `Un ángulo en el segundo cuadrante cuyo lado terminal pasa por el punto menos cuatro, tres. Un segmento naranja horizontal de longitud cuatro, uno verde vertical de longitud tres y el lado terminal de longitud cinco forman un triángulo rectángulo; el ángulo agudo con el eje x es el ángulo de referencia.`,
          }),
          caption: r`En el cuadrante II: $x < 0$, $y > 0$. Con $r = 5$: $\sen\theta = \frac{3}{5}$ (positivo) y $\cos\theta = -\frac{4}{5}$ (negativo).`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-6, 6],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4 * Math.cos(Math.PI / 6), 4 * Math.sin(Math.PI / 6)], color: 'verde' },
              { from: [0, 0], to: [4 * Math.cos((5 * Math.PI) / 6), 4 * Math.sin((5 * Math.PI) / 6)], color: 'azul' },
              { from: [0, 0], to: [4 * Math.cos((7 * Math.PI) / 6), 4 * Math.sin((7 * Math.PI) / 6)], color: 'naranja' },
              { from: [0, 0], to: [4 * Math.cos((11 * Math.PI) / 6), 4 * Math.sin((11 * Math.PI) / 6)], color: 'morado' },
            ],
            labels: [
              { x: 4.9, y: 2.6, text: r`30^\circ`, color: 'verde' },
              { x: -4.9, y: 2.6, text: r`150^\circ`, color: 'azul' },
              { x: -4.9, y: -2.6, text: r`210^\circ`, color: 'naranja' },
              { x: 4.9, y: -2.6, text: r`330^\circ`, color: 'morado' },
            ],
            alt: `Cuatro lados terminales de longitud igual, uno en cada cuadrante, para los ángulos de treinta, ciento cincuenta, doscientos diez y trescientos treinta grados. Todos forman treinta grados con el eje horizontal.`,
          }),
          caption: r`$30^\circ$, $150^\circ$, $210^\circ$ y $330^\circ$ forman el mismo ángulo de referencia de $30^\circ$ con el eje $x$.`,
        },
        {
          figure: table({
            headers: [r`Cuadrante`, r`I`, r`II`, r`III`, r`IV`],
            rows: [
              [r`Positivas`, r`todas`, r`$\sen$, $\csc$`, r`$\tan$, $\cot$`, r`$\cos$, $\sec$`],
              [r`$x$ e $y$`, r`$+,\ +$`, r`$-,\ +$`, r`$-,\ -$`, r`$+,\ -$`],
            ],
            alt: 'Tabla de signos: en el cuadrante uno todas las funciones son positivas; en el dos, seno y cosecante; en el tres, tangente y cotangente; en el cuatro, coseno y secante.',
          }),
          caption: r`Las demás funciones del cuadrante son negativas.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un ángulo girando como la manecilla de un reloj, pero al revés, desde el lado derecho del eje horizontal. Donde se detiene, ahí queda su lado terminal. ' +
        'Para saber cuánto valen el seno, el coseno y la tangente, no necesitas un triángulo rectángulo nuevo. Solo busca el ángulo de referencia: el ángulo pequeño, siempre agudo, que ese lado forma con el eje horizontal. ' +
        'Con ese ángulo pequeño ya conoces los valores, los de treinta, cuarenta y cinco y sesenta grados. Lo único que falta es el signo, y lo decide el cuadrante. ' +
        'En el primer cuadrante todo es positivo. En el segundo, solo el seno. En el tercero, solo la tangente. En el cuarto, solo el coseno. ' +
        'Una frase para recordarlo: todos, seno, tangente, coseno, empezando por el primer cuadrante y dando la vuelta en sentido contrario al reloj. ' +
        'Si el ángulo es más grande que una vuelta, o es negativo, primero quítale o ponle vueltas completas hasta dejarlo en una sola vuelta.',
      mnemonic: 'Todos, Seno, Tangente, Coseno: los cuadrantes uno, dos, tres y cuatro dicen qué razones son positivas.',
      selfTalk: 'Explica en voz alta cómo hallarías el coseno de ciento cincuenta grados: ¿cuál es su ángulo de referencia y por qué el resultado es negativo?',
    },

    reading: {
      text: r`**Definición.** Un ángulo $\theta$ está en *posición estándar* si su vértice está en el origen y su lado inicial sobre el semieje $x$ positivo. Si $P(x, y) \neq (0, 0)$ está en su lado terminal y $r = \sqrt{x^2 + y^2}$, entonces

$$\sen\theta = \frac{y}{r},\quad \cos\theta = \frac{x}{r},\quad \tan\theta = \frac{y}{x},\quad \csc\theta = \frac{r}{y},\quad \sec\theta = \frac{r}{x},\quad \cot\theta = \frac{x}{y},$$

siempre que el denominador no sea $0$. El valor no depende del punto $P$ elegido.

El **ángulo de referencia** $\theta_R$ es el ángulo agudo entre el lado terminal y el eje $x$. Si $\theta$ está en $[0^\circ, 360^\circ)$: en el cuadrante I, $\theta_R = \theta$; en el II, $\theta_R = 180^\circ - \theta$; en el III, $\theta_R = \theta - 180^\circ$; en el IV, $\theta_R = 360^\circ - \theta$ (en radianes, $\pi$ y $2\pi$).

**Procedimiento.**

1. Si $\theta$ no está en $[0^\circ, 360^\circ)$, suma o resta vueltas completas hasta lograrlo.
2. Identifica el cuadrante y calcula $\theta_R$.
3. Calcula la razón en $\theta_R$ (por ejemplo, con los triángulos especiales).
4. Antepón el signo del cuadrante: I, todas $+$; II, $\sen$ y $\csc$ $+$; III, $\tan$ y $\cot$ $+$; IV, $\cos$ y $\sec$ $+$.

**Notas.**

- Los ángulos que son múltiplos de $90^\circ$ no tienen ángulo de referencia agudo: en ellos $x$ o $y$ valen $0$ y algunas razones no están definidas.
- Dos ángulos que difieren en un múltiplo entero de $360^\circ$ (o de $2\pi$) tienen las mismas razones.`,
      terms: [
        { term: 'Posición estándar', def: r`Ángulo con vértice en el origen y lado inicial sobre el semieje $x$ positivo.` },
        { term: 'Lado terminal', def: r`Lado donde termina el giro del ángulo; sus puntos $(x, y)$ definen las razones trigonométricas.` },
        { term: 'Ángulo de referencia', def: r`Ángulo agudo $\theta_R$ que forma el lado terminal con el eje $x$.` },
        { term: 'Ángulos coterminales', def: r`Ángulos que comparten el lado terminal; difieren en un múltiplo de $360^\circ$ o de $2\pi$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $\theta$ y observa cómo gira el punto $P$ sobre la circunferencia. Antes de mover, **predice** el signo de $\sen\theta$ y de $\cos\theta$. Luego busca: 1) tres ángulos distintos en los que $\sen\theta$ valga lo mismo en valor absoluto pero cambie de signo; 2) en qué cuadrantes $\cos\theta$ es negativo; 3) dos ángulos en cuadrantes distintos que tengan exactamente el mismo ángulo de referencia. ¿Qué relación guardan sus valores de seno y coseno?`,
      explore: {
        params: [{ name: 'a', label: r`\theta\ (\text{grados})`, min: 5, max: 355, step: 10, value: 125 }],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          parametric: [{ x: '5cos(t)', y: '5sin(t)', t: [0, 6.2832], color: 'gris', dashed: true }],
          segments: [
            { from: [0, 0], to: ['5cos(a*pi/180)', '5sin(a*pi/180)'], color: 'azul' },
            { from: ['5cos(a*pi/180)', 0], to: ['5cos(a*pi/180)', '5sin(a*pi/180)'], color: 'verde' },
            { from: [0, 0], to: ['5cos(a*pi/180)', 0], color: 'naranja' },
          ],
          points: [{ x: '5cos(a*pi/180)', y: '5sin(a*pi/180)', color: 'rojo' }],
          arcs: [{ cx: 0, cy: 0, r: 1.4, from: 0, to: 'a*pi/180', color: 'rojo', label: r`\theta` }],
          alt: `Circunferencia de radio cinco con un punto que gira según el ángulo a. Desde el punto salen un segmento verde vertical hacia el eje x, que es la coordenada y, y un segmento naranja horizontal, que es la coordenada x.`,
        }),
        readouts: [
          { label: r`$\sen\theta$`, expr: 'sin(a*pi/180)', decimals: 2 },
          { label: r`$\cos\theta$`, expr: 'cos(a*pi/180)', decimals: 2 },
          { label: r`$\tan\theta$`, expr: 'sin(a*pi/180)/cos(a*pi/180)', decimals: 2 },
          { label: r`Ángulo de referencia $\theta_R$ (grados)`, expr: 'asin(abs(sin(a*pi/180)))*180/pi', decimals: 0 },
        ],
        prompt: r`El segmento \naranja{naranja} es $x$ (cambia de signo en el eje $y$) y el \verde{verde} es $y$ (cambia de signo en el eje $x$). Observa cómo los valores de $\theta_R$ se repiten en cuadrantes distintos.`,
      },
    },

    formulas: [
      r`\sen\theta = \frac{y}{r},\quad \cos\theta = \frac{x}{r},\quad \tan\theta = \frac{y}{x},\quad r = \sqrt{x^2 + y^2}`,
      r`\theta_R = 180^\circ - \theta,\quad \theta - 180^\circ,\quad 360^\circ - \theta\ \ (\text{cuadrantes II, III, IV})`,
      r`\text{I: todas } +\ ;\ \text{II: } \sen,\csc\ ;\ \text{III: } \tan,\cot\ ;\ \text{IV: } \cos,\sec`,
    ],

    mistakes: [
      {
        wrong: r`$\cos 150^\circ = \frac{\sqrt{3}}{2}$`,
        right: r`$\cos 150^\circ = -\frac{\sqrt{3}}{2}$`,
        why: r`Se calcula bien con el ángulo de referencia ($\cos 30^\circ$) pero se olvida el signo. En el cuadrante II el coseno es negativo porque $x < 0$. Pregúntate siempre en qué cuadrante cae el ángulo.`,
      },
      {
        wrong: r`El ángulo de referencia de $210^\circ$ es $180^\circ - 210^\circ = -30^\circ$.`,
        right: r`$\theta_R = 210^\circ - 180^\circ = 30^\circ$`,
        why: r`Se usó la fórmula del cuadrante II en el cuadrante III. El ángulo de referencia siempre es agudo y positivo: si te da negativo o mayor que $90^\circ$, revisa el cuadrante y la fórmula.`,
      },
      {
        wrong: r`$\sen 405^\circ$ no se puede calcular porque $405^\circ > 360^\circ$.`,
        right: r`$\sen 405^\circ = \sen 45^\circ = \frac{\sqrt{2}}{2}$`,
        why: r`Un ángulo mayor que una vuelta da vueltas completas y termina en el mismo lado. Resta $360^\circ$ ($405^\circ - 360^\circ = 45^\circ$) y trabaja con el ángulo coterminal.`,
      },
    ],

    realWorld: r`Los ángulos que superan los $90^\circ$ aparecen al describir el giro de una rueda, la dirección de un barco o las componentes de una fuerza; saber su signo indica si algo se mueve hacia la derecha o la izquierda, hacia arriba o hacia abajo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'angulo-referencia':
        return anguloReferencia(rng, level);
      case 'punto-lado-terminal':
        return puntoLadoTerminal(rng, level);
      case 'dado-valor-cuadrante':
        return dadoValor(rng, level);
      default:
        return valorExacto(rng, level);
    }
  },
});
