/**
 * Elipses centradas en el origen: vértices, focos, excentricidad y ecuación.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, gcd, lcm, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { TRIPLES } from './_conicas-a';

const VARIANTS = ['elementos', 'excentricidad', 'escribir-ecuacion', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** 'h': eje mayor horizontal (a² bajo x²).  'v': eje mayor vertical (a² bajo y²). */
type Orient = 'h' | 'v';

/** Elipse x²/… + y²/… = 1 con semieje mayor a (entero), b² entero y a² > b². */
interface Ell {
  o: Orient;
  a: number;
  b2: number;
}

const a2Of = (e: Ell): number => e.a * e.a;
const c2Of = (e: Ell): number => e.a * e.a - e.b2;
const cIsInt = (e: Ell): boolean => isPerfectSquare(c2Of(e));
const cInt = (e: Ell): number => Math.round(Math.sqrt(c2Of(e)));
const denX = (e: Ell): number => (e.o === 'h' ? a2Of(e) : e.b2);
const denY = (e: Ell): number => (e.o === 'h' ? e.b2 : a2Of(e));

/** Ecuación estándar en LaTeX. */
const stdTex = (e: Ell): string => `\\frac{x^{2}}{${denX(e)}} + \\frac{y^{2}}{${denY(e)}} = 1`;
/** Ecuación como respuesta. */
const eqAns = (e: Ell) => ans.eq(`x^2/${denX(e)} + y^2/${denY(e)}`, '1');
/** Valor de c en LaTeX y en sintaxis del motor. */
const cTex = (e: Ell): string => fmt.sqrt(c2Of(e));
const cEx = (e: Ell): string => ex.sqrt(c2Of(e));


/** Ternas (a, b, c) con a² = b² + c² donde a es la hipotenusa. */
const PT: { a: number; b2: number; c: number }[] = TRIPLES.flatMap(([u, v, h]) => [
  { a: h, b2: u * u, c: v },
  { a: h, b2: v * v, c: u },
]);

function pickPT(rng: Rng, maxA: number): Ell {
  const t = rng.pick(PT.filter((p) => p.a <= maxA));
  return { o: rng.pick(['h', 'v'] as const), a: t.a, b2: t.b2 };
}

/** Elipse con c irracional: a en 3..7 y b² que no deja a² − b² como cuadrado perfecto. */
function pickIrrational(rng: Rng): Ell {
  for (let i = 0; i < 200; i++) {
    const a = rng.int(3, 7);
    const b2 = rng.int(4, a * a - 2);
    if (isPerfectSquare(a * a - b2)) continue;
    return { o: rng.pick(['h', 'v'] as const), a, b2 };
  }
  return { o: 'h', a: 3, b2: 4 };
}

/** Elipse con a y c enteros (b² libre). */
function pickIntC(rng: Rng, aMin: number, aMax: number): Ell {
  const a = rng.int(aMin, aMax);
  const c = rng.int(1, a - 1);
  return { o: rng.pick(['h', 'v'] as const), a, b2: a * a - c * c };
}

const axisWord = (o: Orient): string => (o === 'h' ? 'horizontal' : 'vertical');

/** Ecuación general P x² + Q y² = L equivalente a la estándar (enteros). */
function generalForm(e: Ell): { P: number; Q: number; L: number } {
  const dx = denX(e);
  const dy = denY(e);
  const L = lcm(dx, dy);
  return { P: L / dx, Q: L / dy, L };
}

const generalTex = (e: Ell): string => {
  const { P, Q, L } = generalForm(e);
  return `${fmt.terms([[P, 'x^{2}'], [Q, 'y^{2}']])} = ${L}`;
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: vértice y foco a partir de la ecuación                         */
/* -------------------------------------------------------------------------- */

function elementos(rng: Rng, level: Level): Problem {
  let e: Ell;
  let general = false;
  if (level === 1) e = pickPT(rng, 13);
  else if (level === 2) e = pickPT(rng, 17);
  else if (rng.bool()) {
    e = pickPT(rng, 17);
    general = true;
  } else e = pickIrrational(rng);

  const a = e.a;
  const o = e.o;
  const intC = cIsInt(e);
  const vertex: [number, number] = o === 'h' ? [a, 0] : [0, a];
  const focusT: [string, string] = o === 'h' ? [cEx(e), '0'] : ['0', cEx(e)];
  const focusL = o === 'h' ? fmt.point(cTex(e), 0) : fmt.point(0, cTex(e));
  const bigVar = o === 'h' ? 'x' : 'y';

  const solution = [
    ...(general
      ? [
          step(
            r`Divide ambos lados entre $${generalForm(e).L}$ para que el lado derecho sea $1$ y simplifica cada fracción.`,
            r`${stdTex(e)}`,
          ),
        ]
      : []),
    step(
      r`En la forma estándar, el denominador **mayor** es $a^2$ y su variable indica el eje mayor. Aquí $a^2 = ${a2Of(e)}$ está debajo de $${bigVar}^2$, así que el eje mayor es ${axisWord(o)}; el otro denominador es $b^2 = ${e.b2}$.`,
      r`a^{2} = ${a2Of(e)} \quad\Rightarrow\quad a = ${a}`,
      { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(a) },
    ),
    step(
      r`Los vértices están sobre el eje mayor, a $a$ unidades del centro. El de coordenada positiva es:`,
      r`V = ${fmt.point(vertex[0], vertex[1])}`,
    ),
    step(
      r`Calcula $c$ con $c^2 = a^2 - b^2$.`,
      r`c^{2} = ${a2Of(e)} - ${e.b2} = ${c2Of(e)} \quad\Rightarrow\quad c = ${cTex(e)}`,
      { prompt: r`¿Cuánto vale $c$?`, answer: intC ? ans.num(cInt(e)) : ans.exact(cEx(e)) },
    ),
    step(
      r`Los focos también están sobre el eje mayor, a $c$ unidades del centro. El de coordenada positiva es:`,
      r`F = ${focusL}`,
    ),
  ];

  return {
    variant: 'elementos',
    statement: r`Considera la elipse $${general ? generalTex(e) : stdTex(e)}$. Halla su vértice y su foco que tienen coordenada positiva (los otros dos son sus simétricos).`,
    answer: ans.multi([
      [r`Vértice`, ans.tuple([...vertex])],
      [r`Foco`, ans.tuple([...focusT])],
    ]),
    answerLatex: r`V = ${fmt.point(vertex[0], vertex[1])}, \quad F = ${focusL}`,
    seconds: level === 3 ? 130 : 90,
    hints: [
      general
        ? r`Divide entre el número de la derecha para obtener una ecuación con $1$ a la derecha; los denominadores son $a^2$ y $b^2$.`
        : r`Los denominadores son $a^2$ y $b^2$, y el mayor es $a^2$. Su variable te dice si el eje mayor es horizontal o vertical.`,
      r`Los vértices están a $a$ unidades del centro y los focos a $c$ unidades, ambos sobre el eje mayor, con $c^2 = a^2 - b^2$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: excentricidad                                                  */
/* -------------------------------------------------------------------------- */

function excentricidad(rng: Rng, level: Level): Problem {
  type Src = 'ecuacion' | 'vertices-focos' | 'ejes';
  const src: Src = level === 1 ? 'ecuacion' : level === 2 ? rng.pick(['ecuacion', 'vertices-focos', 'ejes'] as Src[]) : 'ecuacion';

  const eAnswer = (e: Ell) => (cIsInt(e) ? ans.frac(cInt(e), e.a) : ans.exact(ex.sqrtFrac(c2Of(e), a2Of(e))));
  const eTex = (e: Ell) => (cIsInt(e) ? fmt.frac(cInt(e), e.a) : fmt.sqrtFrac(c2Of(e), a2Of(e)));

  if (src === 'vertices-focos') {
    const e = pickIntC(rng, 3, 9);
    const c = cInt(e);
    const o = e.o;
    const ptV = o === 'h' ? r`(\pm ${e.a}, 0)` : r`(0, \pm ${e.a})`;
    const ptF = o === 'h' ? r`(\pm ${c}, 0)` : r`(0, \pm ${c})`;
    const g = gcd(c, e.a);
    return {
      variant: 'excentricidad',
      statement: r`Una elipse centrada en el origen tiene vértices en $${ptV}$ y focos en $${ptF}$. Calcula su excentricidad. Escribe la respuesta como fracción simplificada.`,
      answer: ans.frac(c, e.a),
      oracle: { kind: 'value', expr: `${c}/${e.a}` },
      seconds: 60,
      hints: [r`La excentricidad es $e = \frac{c}{a}$: la distancia del centro a un foco entre la distancia del centro a un vértice.`],
      solution: [
        step(
          r`El vértice está a $a = ${e.a}$ unidades del centro y el foco a $c = ${c}$ unidades.`,
          r`a = ${e.a}, \qquad c = ${c}`,
          { prompt: r`¿Cuánto vale $c$ (la distancia del centro a un foco)?`, answer: ans.num(c) },
        ),
        step(r`Divide $c$ entre $a$${g > 1 ? ' y simplifica' : ''}.`, g > 1 ? r`e = \frac{${c}}{${e.a}} = ${fmt.frac(c, e.a)}` : r`e = \frac{${c}}{${e.a}}`),
        step(r`Como $0 < e < 1$, el resultado es razonable: una elipse siempre tiene excentricidad entre $0$ y $1$.`),
      ],
    };
  }

  if (src === 'ejes') {
    const e = pickPT(rng, 17);
    const c = cInt(e);
    const b = Math.round(Math.sqrt(e.b2));
    const g = gcd(c, e.a);
    return {
      variant: 'excentricidad',
      statement: r`Una elipse tiene un eje mayor de longitud $${2 * e.a}$ y un eje menor de longitud $${2 * b}$. Calcula su excentricidad. Escribe la respuesta como fracción simplificada.`,
      answer: ans.frac(c, e.a),
      oracle: { kind: 'value', expr: `sqrt(1 - ${e.b2}/${a2Of(e)})` },
      seconds: 90,
      hints: [
        r`Las longitudes de los ejes son $2a$ y $2b$, no $a$ y $b$.`,
        r`Calcula $c = \sqrt{a^2 - b^2}$ y luego $e = \frac{c}{a}$.`,
      ],
      solution: [
        step(
          r`Los ejes miden $2a$ y $2b$, así que divide entre $2$ las longitudes.`,
          r`a = \frac{${2 * e.a}}{2} = ${e.a}, \qquad b = \frac{${2 * b}}{2} = ${b}`,
          { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(e.a) },
        ),
        step(
          r`Calcula $c$ con $c^2 = a^2 - b^2$.`,
          r`c^{2} = ${a2Of(e)} - ${e.b2} = ${c * c} \quad\Rightarrow\quad c = ${c}`,
          { prompt: r`¿Cuánto vale $c$?`, answer: ans.num(c) },
        ),
        step(r`Divide $c$ entre $a$${g > 1 ? ' y simplifica' : ''}.`, g > 1 ? r`e = \frac{${c}}{${e.a}} = ${fmt.frac(c, e.a)}` : r`e = \frac{${c}}{${e.a}}`),
      ],
    };
  }

  // Desde la ecuación (nivel 3: c irracional y a veces en forma general).
  const e = level === 3 ? pickIrrational(rng) : level === 1 ? pickPT(rng, 13) : pickPT(rng, 17);
  const general = level === 3 && rng.bool(0.4);
  const intC = cIsInt(e);
  const eT = eTex(e);
  const chainEnd = intC && gcd(cInt(e), e.a) === 1 ? '' : r` = ${eT}`;
  return {
    variant: 'excentricidad',
    statement: r`Calcula la excentricidad de la elipse $${general ? generalTex(e) : stdTex(e)}$. ${intC ? 'Escribe la respuesta como fracción simplificada.' : 'Escribe la respuesta en forma exacta.'}`,
    answer: eAnswer(e),
    oracle: { kind: 'value', expr: `sqrt(1 - ${e.b2}/${a2Of(e)})` },
    seconds: level === 3 ? 120 : 80,
    hints: [
      general
        ? r`Divide entre el número de la derecha para llegar a la forma estándar; el mayor denominador es $a^2$.`
        : r`El mayor denominador es $a^2$ y el menor es $b^2$ (sin importar si está debajo de $x^2$ o de $y^2$).`,
      r`Calcula $c = \sqrt{a^2 - b^2}$ y luego $e = \frac{c}{a}$.`,
    ],
    solution: [
      ...(general
        ? [step(r`Divide ambos lados entre $${generalForm(e).L}$ para que el lado derecho sea $1$.`, r`${stdTex(e)}`)]
        : []),
      step(
        r`El mayor denominador es $a^2 = ${a2Of(e)}$ y el menor es $b^2 = ${e.b2}$.`,
        r`a = ${e.a}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(e.a) },
      ),
      step(
        r`Calcula $c$ con $c^2 = a^2 - b^2$.`,
        r`c^{2} = ${a2Of(e)} - ${e.b2} = ${c2Of(e)} \quad\Rightarrow\quad c = ${cTex(e)}`,
        { prompt: r`¿Cuánto vale $c$?`, answer: intC ? ans.num(cInt(e)) : ans.exact(cEx(e)) },
      ),
      step(
        r`Divide $c$ entre $a$.`,
        intC ? r`e = \frac{${cInt(e)}}{${e.a}}${chainEnd}` : r`e = \frac{${cTex(e)}}{${e.a}}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: escribir la ecuación                                           */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['h', 'v']);
  const pair = (d: number, s = '\\pm'): string => (o === 'h' ? `(${s} ${d}, 0)` : `(0, ${s} ${d})`);
  const pairMinor = (d: number): string => (o === 'h' ? `(0, \\pm ${d})` : `(\\pm ${d}, 0)`);
  const bigVar = o === 'h' ? 'x' : 'y';

  // Nivel 1: vértices y extremos del eje menor.
  if (level === 1) {
    const a = rng.int(3, 8);
    const b = rng.int(2, a - 1);
    const e: Ell = { o, a, b2: b * b };
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la elipse con centro en el origen, vértices en $${pair(a)}$ y extremos del eje menor en $${pairMinor(b)}$.`,
      answer: eqAns(e),
      answerLatex: stdTex(e),
      seconds: 70,
      hints: [
        r`Los vértices están a $a$ unidades del centro y los extremos del eje menor a $b$ unidades. El eje mayor es ${axisWord(o)}.`,
        r`Coloca $a^2$ debajo de $${bigVar}^2$ (la variable del eje mayor) y $b^2$ debajo de la otra.`,
      ],
      solution: [
        step(
          r`Lee $a$ y $b$: los vértices están a ${a} unidades del centro y los extremos del eje menor a ${b}.`,
          r`a = ${a}, \qquad b = ${b}`,
          { prompt: r`¿Cuánto vale $a^2$?`, answer: ans.num(a * a) },
        ),
        step(r`Los vértices están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, así que el eje mayor es ${axisWord(o)}: $a^2$ va debajo de $${bigVar}^2$.`, r`a^{2} = ${a * a}, \qquad b^{2} = ${b * b}`),
        step(r`Sustituye en la ecuación estándar.`, stdTex(e)),
      ],
    };
  }

  // Nivel 2: vértices y focos.
  if (level === 2) {
    const e = { ...pickIntC(rng, 3, 9), o };
    const c = cInt(e);
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la elipse con centro en el origen, vértices en $${pair(e.a)}$ y focos en $${pair(c)}$.`,
      answer: eqAns(e),
      answerLatex: stdTex(e),
      seconds: 90,
      hints: [
        r`Los vértices te dan $a$ y los focos te dan $c$. Para obtener $b^2$ usa $c^2 = a^2 - b^2$, es decir, $b^2 = a^2 - c^2$.`,
        r`El eje mayor es ${axisWord(o)}: $a^2$ va debajo de $${bigVar}^2$.`,
      ],
      solution: [
        step(r`Los vértices dan $a$ y los focos dan $c$. El eje mayor es ${axisWord(o)}.`, r`a = ${e.a}, \qquad c = ${c}`),
        step(
          r`Despeja $b^2$ de $c^2 = a^2 - b^2$.`,
          r`b^{2} = a^{2} - c^{2} = ${a2Of(e)} - ${c * c} = ${e.b2}`,
          { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(e.b2) },
        ),
        step(r`Coloca $a^2 = ${a2Of(e)}$ debajo de $${bigVar}^2$ y $b^2 = ${e.b2}$ debajo de la otra variable.`, stdTex(e)),
      ],
    };
  }

  // Nivel 3: excentricidad o suma constante de distancias.
  if (rng.bool()) {
    const q = rng.int(2, 5);
    const p = rng.pick(Array.from({ length: q - 1 }, (_, i) => i + 1).filter((v) => gcd(v, q) === 1));
    const m = rng.int(1, Math.floor(12 / q));
    const a = q * m;
    const c = p * m;
    const e: Ell = { o, a, b2: a * a - c * c };
    return {
      variant: 'escribir-ecuacion',
      statement: r`Una elipse con centro en el origen tiene vértices en $${pair(a)}$ y excentricidad $e = ${fmt.frac(p, q)}$. Escribe su ecuación.`,
      answer: eqAns(e),
      answerLatex: stdTex(e),
      seconds: 130,
      hints: [
        r`Como $e = \frac{c}{a}$, puedes despejar $c = e \cdot a$.`,
        r`Después usa $b^2 = a^2 - c^2$ y coloca $a^2$ debajo de la variable del eje mayor.`,
      ],
      solution: [
        step(r`Los vértices dan $a = ${a}$ y el eje mayor es ${axisWord(o)}.`, r`a = ${a}`),
        step(
          r`Despeja $c$ de $e = \frac{c}{a}$.`,
          r`c = e \cdot a = ${fmt.frac(p, q)} \cdot ${a} = ${c}`,
          { prompt: r`¿Cuánto vale $c$?`, answer: ans.num(c) },
        ),
        step(r`Calcula $b^2 = a^2 - c^2$.`, r`b^{2} = ${a * a} - ${c * c} = ${e.b2}`, { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(e.b2) }),
        step(r`Coloca $a^2 = ${a * a}$ debajo de $${bigVar}^2$ y $b^2 = ${e.b2}$ debajo de la otra variable.`, stdTex(e)),
      ],
    };
  }

  const a = rng.int(4, 10);
  const c = rng.int(1, a - 1);
  const e: Ell = { o, a, b2: a * a - c * c };
  return {
    variant: 'escribir-ecuacion',
    statement: r`Una elipse tiene sus focos en $${pair(c)}$, y la suma de las distancias de cualquiera de sus puntos a los dos focos es $${2 * a}$. Escribe la ecuación de la elipse, con centro en el origen.`,
    answer: eqAns(e),
    answerLatex: stdTex(e),
    seconds: 130,
    hints: [
      r`En una elipse esa suma constante de distancias vale $2a$.`,
      r`Los focos están sobre el eje mayor, a $c$ unidades del centro. Usa $b^2 = a^2 - c^2$.`,
    ],
    solution: [
      step(
        r`La suma constante de las distancias a los focos es $2a$. Despeja $a$.`,
        r`2a = ${2 * a} \quad\Rightarrow\quad a = ${a}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(a) },
      ),
      step(r`Los focos están en $${pair(c)}$, así que $c = ${c}$ y el eje mayor es ${axisWord(o)}.`, r`c = ${c}`),
      step(r`Calcula $b^2 = a^2 - c^2$.`, r`b^{2} = ${a * a} - ${c * c} = ${e.b2}`, { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(e.b2) }),
      step(r`Coloca $a^2 = ${a * a}$ debajo de $${bigVar}^2$ y $b^2 = ${e.b2}$ debajo de la otra variable.`, stdTex(e)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ecuación a partir de la gráfica                                */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['h', 'v']);
  const base = { x: [-8, 8] as [number, number], y: [-8, 8] as [number, number], equalAspect: true };
  const bigVar = o === 'h' ? 'x' : 'y';
  const pt = (m: number, n: number): [number, number] => (o === 'h' ? [m, n] : [n, m]); // m sobre el eje mayor

  if (level === 3) {
    // Se muestran los focos y un vértice; hay que hallar b² = a² − c².
    const a = rng.int(3, 7);
    const c = rng.int(1, a - 1);
    const e: Ell = { o, a, b2: a * a - c * c };
    const [fx, fy] = pt(c, 0);
    const [gx, gy] = pt(-c, 0);
    const [vx, vy] = pt(a, 0);
    return {
      variant: 'desde-grafica',
      statement: r`La figura muestra una elipse con centro en el origen, sus dos focos (en rojo) y uno de sus vértices (en verde). Cada cuadro mide una unidad. Escribe su ecuación.`,
      figure: graph({
        ...base,
        implicit: [{ expr: `x^2/${denX(e)} + y^2/${denY(e)} - 1`, color: 'azul' }],
        points: [
          { x: fx, y: fy, color: 'rojo' },
          { x: gx, y: gy, color: 'rojo' },
          { x: vx, y: vy, color: 'verde' },
        ],
        alt: `Una elipse azul centrada en el origen, alargada en el sentido ${axisWord(o)}, con dos focos marcados con puntos rojos sobre su eje mayor y un vértice marcado con un punto verde.`,
      }),
      answer: eqAns(e),
      answerLatex: stdTex(e),
      seconds: 130,
      hints: [
        r`La elipse es más larga en el sentido ${axisWord(o)}: ahí están los focos y los vértices. El vértice verde te da $a$ y los focos rojos te dan $c$.`,
        r`Usa $b^2 = a^2 - c^2$ y coloca $a^2$ debajo de $${bigVar}^2$.`,
      ],
      solution: [
        step(
          r`Lee el vértice, $${fmt.point(vx, vy)}$, y los focos, $${fmt.point(fx, fy)}$ y $${fmt.point(gx, gy)}$.`,
          r`a = ${a}, \qquad c = ${c}`,
          { prompt: r`¿Cuánto vale $c$?`, answer: ans.num(c) },
        ),
        step(r`Despeja $b^2$ de $c^2 = a^2 - b^2$.`, r`b^{2} = ${a * a} - ${c * c} = ${e.b2}`, { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(e.b2) }),
        step(r`El eje mayor es ${axisWord(o)}: $a^2 = ${a * a}$ va debajo de $${bigVar}^2$.`, stdTex(e)),
      ],
    };
  }

  // Niveles 1 y 2: se leen a y b en la cuadrícula.
  const a = rng.int(3, 7);
  const b = rng.int(2, a - 1);
  const e: Ell = { o, a, b2: b * b };
  const [vx, vy] = pt(a, 0);
  const [wx, wy] = pt(-a, 0);
  const [px, py] = pt(0, b);
  const [qx, qy] = pt(0, -b);
  const labelled = level === 1;
  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra una elipse con centro en el origen y los puntos donde corta a los ejes. Cada cuadro mide una unidad. Escribe su ecuación.`,
    figure: graph({
      ...base,
      implicit: [{ expr: `x^2/${denX(e)} + y^2/${denY(e)} - 1`, color: 'azul' }],
      points: [
        { x: vx, y: vy, color: 'rojo', label: labelled ? fmt.point(vx, vy) : undefined },
        { x: wx, y: wy, color: 'rojo' },
        { x: px, y: py, color: 'rojo', label: labelled ? fmt.point(px, py) : undefined },
        { x: qx, y: qy, color: 'rojo' },
      ],
      alt: `Una elipse azul centrada en el origen, alargada en el sentido ${axisWord(o)}, con cuatro puntos rojos donde corta a los ejes${labelled ? ', dos de ellos rotulados con sus coordenadas' : ''}.`,
    }),
    answer: eqAns(e),
    answerLatex: stdTex(e),
    seconds: 80,
    hints: [
      r`La elipse es más larga en el sentido ${axisWord(o)}: la distancia del centro a los puntos de ese eje es $a$, y al otro eje, $b$.`,
      r`Coloca $a^2$ debajo de $${bigVar}^2$ y $b^2$ debajo de la otra variable.`,
    ],
    solution: [
      step(
        r`Lee en la cuadrícula: la elipse corta al eje $${bigVar}$ (el eje mayor) en $${bigVar} = \pm ${a}$ y al otro eje en $${o === 'h' ? 'y' : 'x'} = \pm ${b}$.`,
        r`a = ${a}, \qquad b = ${b}`,
        { prompt: r`¿Cuánto vale $b$, el semieje menor?`, answer: ans.num(b) },
      ),
      step(r`Eleva al cuadrado.`, r`a^{2} = ${a * a}, \qquad b^{2} = ${b * b}`),
      step(r`El eje mayor es ${axisWord(o)}, así que $a^2$ va debajo de $${bigVar}^2$.`, stdTex(e)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/elipses',

  lesson: {
    intro: r`Una **elipse** es el conjunto de puntos cuya suma de distancias a dos puntos fijos, los **focos**, es constante. Centrada en el origen se escribe $\frac{x^2}{a^2} + \frac{y^2}{b^2} = 1$, y de los números $a$ y $b$ salen sus vértices, sus focos y su excentricidad, que mide qué tan alargada está. Las órbitas de los planetas son elipses, y por eso se estudian desde los tiempos de Kepler.`,

    visual: {
      text: r`La \azul{elipse azul} es $\azul{\dfrac{x^2}{25} + \dfrac{y^2}{9} = 1}$. Sus \verde{vértices} están en $(\pm\verde{5}, 0)$: $\verde{a} = 5$ es la mitad del eje mayor. Los puntos \naranja{naranjas}, $(0, \pm\naranja{3})$, marcan la mitad del eje menor: $\naranja{b} = 3$. Los \rojo{focos} están sobre el eje mayor, a \rojo{c} unidades del centro.

El triángulo rectángulo del dibujo lo explica todo. Del extremo del eje menor a cada foco hay exactamente \verde{a}, porque ese punto está a la misma distancia de los dos focos y la suma de las dos distancias es $2a$. Por Pitágoras, $\rojo{c}^2 = \verde{a}^2 - \naranja{b}^2$, es decir, $\rojo{c} = \sqrt{25 - 9} = 4$.

En la segunda figura todas las elipses tienen el mismo $a$, pero distinto $b$. Cuanto más se acerca $c$ a $a$, más alargada es la elipse y más se acerca $e = \frac{c}{a}$ a $1$.`,
      figures: [
        {
          figure: graph({
            x: [-7, 7],
            y: [-5, 5],
            equalAspect: true,
            implicit: [{ expr: 'x^2/25 + y^2/9 - 1', color: 'azul' }],
            segments: [
              { from: [0, 0], to: [0, 3], color: 'naranja', label: r`b = 3` },
              { from: [0, 0], to: [4, 0], color: 'rojo', label: r`c = 4` },
              { from: [0, 3], to: [4, 0], color: 'verde', label: r`a = 5` },
            ],
            points: [
              { x: 5, y: 0, color: 'verde', label: r`(5, 0)` },
              { x: -5, y: 0, color: 'verde', label: r`(-5, 0)` },
              { x: 4, y: 0, color: 'rojo' },
              { x: -4, y: 0, color: 'rojo', label: r`F_1` },
              { x: 0, y: 3, color: 'naranja' },
              { x: 0, y: -3, color: 'naranja' },
            ],
            alt: `Elipse azul centrada en el origen, ancha, con vértices verdes en cinco y menos cinco sobre el eje horizontal, extremos del eje menor naranjas en tres y menos tres, y focos rojos en cuatro y menos cuatro. Un triángulo rectángulo une el centro, el foco de la derecha y el extremo superior del eje menor: sus lados miden tres, cuatro y cinco.`,
          }),
          caption: r`Triángulo rectángulo con catetos \naranja{b = 3} y \rojo{c = 4}, e hipotenusa \verde{a = 5}: $c^2 = a^2 - b^2$.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-6, 6],
            equalAspect: true,
            implicit: [
              { expr: 'x^2/25 + y^2/16 - 1', color: 'azul', label: r`e = 0.6` },
              { expr: 'x^2/25 + y^2/9 - 1', color: 'verde', label: r`e = 0.8` },
              { expr: 'x^2/25 + y^2/4 - 1', color: 'rojo', label: r`e \approx 0.92` },
            ],
            alt: `Tres elipses concéntricas con el mismo semieje horizontal igual a cinco: la azul es la más redonda, la verde es intermedia y la roja es la más aplastada.`,
          }),
          caption: r`Con $a = 5$: $c = 3$ (\azul{$e = 0.6$}), $c = 4$ (\verde{$e = 0.8$}) y $c = \sqrt{21}$ (\rojo{$e \approx 0.92$}). Con $c = 0$ sería una circunferencia.`,
        },
      ],
    },

    auditory: {
      script:
        'Clava dos alfileres en un cartón, ata un hilo flojo entre ellos y tensa el hilo con un lápiz. Si mueves el lápiz sin aflojarlo, dibujas una elipse. Los alfileres son los focos y el largo del hilo es la suma de distancias, que siempre es la misma. ' +
        'Centrada en el origen, la elipse tiene dos números clave. A es la mitad del eje largo y be es la mitad del eje corto. ' +
        'En la ecuación aparecen a al cuadrado y be al cuadrado como denominadores, y el más grande te dice hacia dónde se estira: si está debajo de equis, la elipse es ancha; si está debajo de ye, es alta. ' +
        'Los vértices están a unidades del centro, sobre el eje largo. Los focos están a ce unidades, y ce sale de Pitágoras: ce al cuadrado es a al cuadrado menos be al cuadrado. ' +
        'La excentricidad es ce entre a, siempre entre cero y uno. Cerca de uno, la elipse es muy aplastada.',
      mnemonic: 'En la elipse, el mayor es a y c se obtiene restando: a al cuadrado menos b al cuadrado.',
      selfTalk: '¿Cómo le explicarías a un amigo dónde van los focos de una elipse y por qué siempre están en el eje más largo?',
    },

    reading: {
      text: r`**Definición.** Una elipse es el conjunto de puntos $P$ del plano tales que la suma de las distancias de $P$ a dos puntos fijos $F_1$ y $F_2$ (los **focos**) es una constante $2a$, mayor que la distancia entre los focos. El punto medio de los focos es el **centro**.

Con el centro en el origen y $a > b > 0$:

- Eje mayor horizontal: $\dfrac{x^2}{a^2} + \dfrac{y^2}{b^2} = 1$, vértices $(\pm a, 0)$, extremos del eje menor $(0, \pm b)$, focos $(\pm c, 0)$.
- Eje mayor vertical: $\dfrac{x^2}{b^2} + \dfrac{y^2}{a^2} = 1$, vértices $(0, \pm a)$, extremos del eje menor $(\pm b, 0)$, focos $(0, \pm c)$.

En ambos casos $c^2 = a^2 - b^2$ y la **excentricidad** es $e = \dfrac{c}{a}$, con $0 < e < 1$.

**Procedimiento.**

1. Lleva la ecuación a la forma $\frac{x^2}{\square} + \frac{y^2}{\square} = 1$ (si hace falta, divide entre el término independiente).
2. El denominador **mayor** es $a^2$; su variable ($x$ o $y$) indica el eje mayor. El otro denominador es $b^2$.
3. Calcula $a$, $b$ y $c = \sqrt{a^2 - b^2}$.
4. Ubica los vértices y los focos sobre el eje mayor, y calcula $e = \frac{c}{a}$.
5. Para escribir la ecuación a partir de datos, halla $a^2$ y $b^2$ (usa $b^2 = a^2 - c^2$ si conoces los focos) y colócalos según el eje mayor.

**Notas.**

- Los focos están siempre sobre el eje mayor, nunca sobre el menor.
- Si $a = b$ no hay focos distintos: $c = 0$, $e = 0$ y la figura es una circunferencia.
- Un extremo del eje menor está a distancia $a$ de cada foco, y de ahí sale $a^2 = b^2 + c^2$.
- Las longitudes de los ejes son $2a$ (mayor) y $2b$ (menor).`,
      terms: [
        { term: 'Focos', def: r`Los dos puntos fijos de la elipse; están sobre el eje mayor, a $c$ unidades del centro.` },
        { term: 'Vértices', def: r`Extremos del eje mayor; están a $a$ unidades del centro.` },
        { term: 'Excentricidad', def: r`Cociente $e = \frac{c}{a}$, entre $0$ y $1$; mide qué tan alargada es la elipse.` },
        { term: 'Eje mayor y eje menor', def: r`Segmentos de longitud $2a$ y $2b$ que pasan por el centro; el mayor contiene a los focos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $c$ y observa la elipse, sus focos rojos y el segmento morado. **Predice antes de mirar** el valor de $b$ que aparece en la lectura. Luego: 1) deja $a = 5$ y lleva $c$ a $0$: ¿qué figura queda? ¿cuánto vale $e$?; 2) con $a = 5$ sube $c$ poco a poco hasta $3.5$: ¿qué pasa con $b$ y con la forma de la elipse?; 3) predice $b$ para $a = 5$ y $c = 3$, y compruébalo; 4) encuentra otra pareja $(a, c)$ en la que $b$ salga entero. Escribe qué relación entre $a$, $b$ y $c$ descubriste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 4, max: 7, step: 0.5, value: 5 },
          { name: 'c', label: 'c', min: 0, max: 3.5, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          implicit: [{ expr: 'x^2/a^2 + y^2/(a^2 - c^2) - 1', color: 'azul' }],
          segments: [{ from: [0, 'sqrt(a^2 - c^2)'], to: ['c', 0], color: 'morado' }],
          points: [
            { x: 'c', y: 0, color: 'rojo' },
            { x: '-c', y: 0, color: 'rojo' },
            { x: 'a', y: 0, color: 'verde' },
            { x: '-a', y: 0, color: 'verde' },
          ],
          alt: `Elipse azul centrada en el origen con semieje horizontal a. Dos puntos rojos marcan los focos, dos puntos verdes los vértices y un segmento morado une un foco con el extremo superior del eje menor.`,
        }),
        readouts: [
          { label: r`Semieje menor $b = \sqrt{a^2 - c^2}$`, expr: 'sqrt(a^2 - c^2)', decimals: 2 },
          { label: r`Excentricidad $e = \frac{c}{a}$`, expr: 'c/a', decimals: 2 },
        ],
        prompt: r`Los \rojo{focos} están en $(\pm c, 0)$ y los \verde{vértices} en $(\pm a, 0)$. El segmento \morado{morado} mide siempre $a$.`,
      },
    },

    formulas: [
      r`\frac{x^{2}}{a^{2}} + \frac{y^{2}}{b^{2}} = 1 \quad (a > b > 0)`,
      r`c^{2} = a^{2} - b^{2}`,
      r`e = \frac{c}{a}, \qquad 0 < e < 1`,
      r`V(\pm a, 0), \quad F(\pm c, 0) \quad \text{(eje mayor horizontal)}`,
    ],

    mistakes: [
      {
        wrong: r`En $\frac{x^2}{25} + \frac{y^2}{9} = 1$: vértices en $(\pm 25, 0)$`,
        right: r`$a^2 = 25 \Rightarrow a = 5$: vértices en $(\pm 5, 0)$`,
        why: r`El denominador es $a^2$, no $a$. Saca la raíz cuadrada antes de ubicar los vértices.`,
      },
      {
        wrong: r`Con $a = 5$ y $b = 3$: $c = 5 - 3 = 2$`,
        right: r`$c = \sqrt{5^2 - 3^2} = \sqrt{16} = 4$`,
        why: r`La relación es $c^2 = a^2 - b^2$: se restan los **cuadrados** y después se saca la raíz. Restar $a - b$ no da $c$.`,
      },
      {
        wrong: r`En $\frac{x^2}{9} + \frac{y^2}{25} = 1$: focos en $(\pm 4, 0)$`,
        right: r`focos en $(0, \pm 4)$`,
        why: r`Los focos van sobre el eje mayor, y el eje mayor lo marca el denominador más grande. Aquí $25$ está debajo de $y^2$, así que la elipse es alta y los focos están en el eje $y$.`,
      },
    ],

    realWorld: r`Los planetas y los cometas recorren elipses con el Sol en uno de los focos. También hay galerías de susurros con techo elíptico: lo que dices en un foco se oye con claridad en el otro.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'excentricidad':
        return excentricidad(rng, level);
      case 'escribir-ecuacion':
        return escribirEcuacion(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return elementos(rng, level);
    }
  },
});

