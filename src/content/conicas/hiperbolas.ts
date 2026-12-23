/**
 * Hipérbolas centradas en el origen: vértices, focos, asíntotas y ecuación.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, lcm, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { TRIPLES } from './_conicas-a';

const VARIANTS = ['elementos', 'asintotas', 'escribir-ecuacion', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** 'h': abre a los lados (término positivo x²).  'v': abre arriba y abajo (término positivo y²). */
type Orient = 'h' | 'v';

/** Hipérbola con a entero (distancia del centro a un vértice) y b² entero. */
interface Hyp {
  o: Orient;
  a: number;
  b2: number;
}

const a2Of = (h: Hyp): number => h.a * h.a;
const c2Of = (h: Hyp): number => h.a * h.a + h.b2;
const cIsInt = (h: Hyp): boolean => isPerfectSquare(c2Of(h));
const cInt = (h: Hyp): number => Math.round(Math.sqrt(c2Of(h)));
const bInt = (h: Hyp): number => Math.round(Math.sqrt(h.b2));
const cTex = (h: Hyp): string => fmt.sqrt(c2Of(h));
const cEx = (h: Hyp): string => ex.sqrt(c2Of(h));

const posVar = (o: Orient): string => (o === 'h' ? 'x' : 'y');
const negVar = (o: Orient): string => (o === 'h' ? 'y' : 'x');

const stdTex = (h: Hyp): string =>
  `\\frac{${posVar(h.o)}^{2}}{${a2Of(h)}} - \\frac{${negVar(h.o)}^{2}}{${h.b2}} = 1`;
const eqAns = (h: Hyp) => ans.eq(`${posVar(h.o)}^2/${a2Of(h)} - ${negVar(h.o)}^2/${h.b2}`, '1');

/** Pendiente positiva de las asíntotas (solo si b es entero). */
const slopeOf = (h: Hyp): Frac => (h.o === 'h' ? Frac.of(bInt(h), h.a) : Frac.of(h.a, bInt(h)));

const axisWord = (o: Orient): string => (o === 'h' ? 'a los lados' : 'hacia arriba y hacia abajo');

/** Ecuación general en LaTeX: `9x^2 - 16y^2 = 144` (término positivo primero). */
function generalTex(h: Hyp): string {
  const L = lcm(a2Of(h), h.b2);
  const P = L / a2Of(h);
  const Q = L / h.b2;
  return `${fmt.terms([[P, `${posVar(h.o)}^{2}`], [-Q, `${negVar(h.o)}^{2}`]])} = ${L}`;
}
const generalL = (h: Hyp): number => lcm(a2Of(h), h.b2);

/** Ternas (a, b, c) con a² + b² = c². */
const PT: { a: number; b: number; c: number }[] = TRIPLES.flatMap(([u, v, hh]) => [
  { a: u, b: v, c: hh },
  { a: v, b: u, c: hh },
]);

function pickPT(rng: Rng, maxC: number): Hyp {
  const t = rng.pick(PT.filter((p) => p.c <= maxC));
  return { o: rng.pick(['h', 'v'] as const), a: t.a, b2: t.b * t.b };
}

/** a y b enteros con c irracional. */
function pickIrrational(rng: Rng): Hyp {
  for (let i = 0; i < 200; i++) {
    const a = rng.int(2, 5);
    const b = rng.int(2, 5);
    if (isPerfectSquare(a * a + b * b)) continue;
    return { o: rng.pick(['h', 'v'] as const), a, b2: b * b };
  }
  return { o: 'h', a: 2, b2: 9 };
}

/** a y c enteros (b² libre). */
function pickIntC(rng: Rng, aMax: number, cMax: number): Hyp {
  const a = rng.int(2, aMax);
  const c = rng.int(a + 1, cMax);
  return { o: rng.pick(['h', 'v'] as const), a, b2: c * c - a * a };
}

/** a y b enteros distintos (para asíntotas con pendiente entera o fraccionaria). */
function pickAB(rng: Rng, lo: number, hi: number): Hyp {
  for (let i = 0; i < 200; i++) {
    const a = rng.int(lo, hi);
    const b = rng.int(lo, hi);
    if (a === b) continue;
    return { o: rng.pick(['h', 'v'] as const), a, b2: b * b };
  }
  return { o: 'h', a: 2, b2: 9 };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: vértice y foco a partir de la ecuación                         */
/* -------------------------------------------------------------------------- */

function elementos(rng: Rng, level: Level): Problem {
  let h: Hyp;
  let general = false;
  if (level === 1) h = pickPT(rng, 10);
  else if (level === 2) h = pickPT(rng, 17);
  else {
    const k = rng.int(0, 2);
    if (k === 0) {
      h = pickPT(rng, 17);
      general = true;
    } else if (k === 1) h = pickIrrational(rng);
    else h = pickIntC(rng, 6, 9);
  }
  const o = h.o;
  const a = h.a;
  const vertex: [number, number] = o === 'h' ? [a, 0] : [0, a];
  const focusT: [string, string] = o === 'h' ? [cEx(h), '0'] : ['0', cEx(h)];
  const focusL = o === 'h' ? fmt.point(cTex(h), 0) : fmt.point(0, cTex(h));
  const intC = cIsInt(h);

  return {
    variant: 'elementos',
    statement: r`Considera la hipérbola $${general ? generalTex(h) : stdTex(h)}$. Halla su vértice y su foco que tienen coordenada positiva (los otros dos son sus simétricos).`,
    answer: ans.multi([
      [r`Vértice`, ans.tuple([...vertex])],
      [r`Foco`, ans.tuple([...focusT])],
    ]),
    answerLatex: r`V = ${fmt.point(vertex[0], vertex[1])}, \quad F = ${focusL}`,
    seconds: level === 3 ? 130 : 90,
    hints: [
      general
        ? r`Divide entre el número de la derecha para obtener $1$ a la derecha. Después, el término **positivo** indica hacia dónde abre.`
        : r`El término positivo ($x^2$ o $y^2$) indica hacia dónde abre, y su denominador es $a^2$ (aunque no sea el mayor).`,
      r`Los vértices están a $a$ unidades del centro y los focos a $c$ unidades, con $c^2 = a^2 + b^2$.`,
    ],
    solution: [
      ...(general
        ? [step(r`Divide ambos lados entre $${generalL(h)}$ para que el lado derecho sea $1$ y simplifica cada fracción.`, r`${stdTex(h)}`)]
        : []),
      step(
        r`El término positivo es $${posVar(o)}^2$, así que la hipérbola abre ${axisWord(o)}. Su denominador es $a^2 = ${a2Of(h)}$ y el del otro término es $b^2 = ${h.b2}$.`,
        r`a^{2} = ${a2Of(h)} \quad\Rightarrow\quad a = ${a}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(a) },
      ),
      step(r`Los vértices están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, a $a$ unidades del centro. El de coordenada positiva es:`, r`V = ${fmt.point(vertex[0], vertex[1])}`),
      step(
        r`Calcula $c$ con $c^2 = a^2 + b^2$ (en la hipérbola se **suma**).`,
        r`c^{2} = ${a2Of(h)} + ${h.b2} = ${c2Of(h)} \quad\Rightarrow\quad c = ${cTex(h)}`,
        { prompt: r`¿Cuánto vale $c$?`, answer: intC ? ans.num(cInt(h)) : ans.exact(cEx(h)) },
      ),
      step(r`Los focos están sobre el mismo eje, a $c$ unidades del centro. El de coordenada positiva es:`, r`F = ${focusL}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: asíntotas                                                      */
/* -------------------------------------------------------------------------- */

function asintotas(rng: Rng, level: Level): Problem {
  const h = level === 1 ? { ...pickAB(rng, 2, 6), o: 'h' as Orient } : pickAB(rng, 2, level === 2 ? 8 : 9);
  const general = level === 3 && rng.bool(0.6);
  const o = h.o;
  const b = bInt(h);
  const m = slopeOf(h);
  const [num, den] = o === 'h' ? [b, h.a] : [h.a, b]; // pendiente = num/den sin reducir
  const raw = r`\frac{${num}}{${den}}`;
  const reduced = fmt.frac(num, den);
  const [sqNum, sqDen] = o === 'h' ? [h.b2, a2Of(h)] : [a2Of(h), h.b2];
  const pv = posVar(o);
  const nv = negVar(o);

  return {
    variant: 'asintotas',
    statement: r`Halla las ecuaciones de las asíntotas de la hipérbola $${general ? generalTex(h) : stdTex(h)}$.`,
    answer: ans.multi([
      [r`Asíntota con pendiente positiva: $y =$`, ans.expr(ex.coef(m, 'x'))],
      [r`Asíntota con pendiente negativa: $y =$`, ans.expr(ex.coef(m.neg(), 'x'))],
    ]),
    answerLatex: r`y = \pm ${fmt.coef(m, 'x')}`,
    seconds: level === 3 ? 120 : 80,
    hints: [
      general
        ? r`Primero divide entre el número de la derecha para llegar a la forma estándar.`
        : r`Las asíntotas salen de la ecuación con $0$ en lugar de $1$ en el lado derecho.`,
      o === 'h' ? r`Al despejar $y$ queda $y = \pm\frac{b}{a}\,x$.` : r`Como el término positivo es $y^2$, al despejar $y$ queda $y = \pm\frac{a}{b}\,x$.`,
    ],
    solution: [
      ...(general
        ? [step(r`Divide ambos lados entre $${generalL(h)}$ para que el lado derecho sea $1$.`, r`${stdTex(h)}`)]
        : []),
      step(r`El término positivo es $${pv}^2$: $a^2 = ${a2Of(h)}$ y $b^2 = ${h.b2}$. Las asíntotas son las rectas a las que se pega la curva; salen de cambiar el $1$ por un $0$.`, r`\frac{${pv}^{2}}{${a2Of(h)}} - \frac{${nv}^{2}}{${h.b2}} = 0`),
      step(
        r`Despeja $y^2$ y saca raíz cuadrada en los dos lados (hay dos signos).`,
        r`y^{2} = \frac{${sqNum}}{${sqDen}}\,x^{2} \quad\Rightarrow\quad y = \pm\frac{${num}}{${den}}\,x`,
      ),
      step(
        r`${raw === reduced ? 'La pendiente ya es una fracción simplificada.' : 'Simplifica la pendiente.'}`,
        r`m = ${raw === reduced ? raw : `${raw} = ${reduced}`}`,
        { prompt: r`Si las asíntotas son $y = \pm m\,x$ con $m > 0$, ¿cuánto vale $m$?`, answer: ans.frac(m) },
      ),
      step(r`Las dos asíntotas pasan por el origen y tienen pendientes opuestas.`, r`y = ${fmt.coef(m, 'x')} \qquad\text{y}\qquad y = ${fmt.coef(m.neg(), 'x')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: escribir la ecuación                                           */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['h', 'v']);
  const pv = posVar(o);
  const pair = (d: number | string): string => (o === 'h' ? `(\\pm ${d}, 0)` : `(0, \\pm ${d})`);

  // Nivel 1: vértices y asíntotas.
  if (level === 1) {
    const h = { ...pickAB(rng, 2, 6), o };
    const b = bInt(h);
    const m = slopeOf(h);
    const mTex = fmt.num(m);
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la hipérbola con centro en el origen, vértices en $${pair(h.a)}$ y asíntotas $y = \pm ${fmt.coef(m, 'x')}$.`,
      answer: eqAns(h),
      answerLatex: stdTex(h),
      seconds: 110,
      hints: [
        r`Los vértices te dan $a$. Las asíntotas son $y = \pm ${o === 'h' ? r`\frac{b}{a}` : r`\frac{a}{b}`}\,x$.`,
        r`Iguala esa pendiente con la dada y despeja $b$; después escribe $${pv}^2$ sobre $a^2$ menos $${negVar(o)}^2$ sobre $b^2$.`,
      ],
      solution: [
        step(r`Los vértices dan $a = ${h.a}$ y, como están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, la hipérbola abre ${axisWord(o)}: el término positivo es $${pv}^2$.`, r`a = ${h.a}`),
        step(
          o === 'h'
            ? r`Cuando abre a los lados, las asíntotas son $y = \pm\frac{b}{a}x$. Iguala la pendiente a $${mTex}$ y despeja $b$.`
            : r`Cuando abre hacia arriba y abajo, las asíntotas son $y = \pm\frac{a}{b}x$. Iguala la pendiente a $${mTex}$ y despeja $b$.`,
          o === 'h' ? r`\frac{b}{${h.a}} = ${mTex} \quad\Rightarrow\quad b = ${b}` : r`\frac{${h.a}}{b} = ${mTex} \quad\Rightarrow\quad b = ${b}`,
          { prompt: r`¿Cuánto vale $b$?`, answer: ans.num(b) },
        ),
        step(r`Eleva al cuadrado: $a^2 = ${a2Of(h)}$ y $b^2 = ${h.b2}$. Escribe la ecuación con $${pv}^2$ positivo.`, stdTex(h)),
      ],
    };
  }

  // Nivel 2: vértices y focos.
  if (level === 2) {
    const h = { ...pickIntC(rng, 8, 10), o };
    const c = cInt(h);
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la hipérbola con centro en el origen, vértices en $${pair(h.a)}$ y focos en $${pair(c)}$.`,
      answer: eqAns(h),
      answerLatex: stdTex(h),
      seconds: 90,
      hints: [
        r`Los vértices dan $a$ y los focos dan $c$. En la hipérbola $c^2 = a^2 + b^2$, así que $b^2 = c^2 - a^2$.`,
        r`Como los vértices están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, el término positivo es $${pv}^2$.`,
      ],
      solution: [
        step(r`Los vértices dan $a$ y los focos dan $c$. Están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, así que el término positivo es $${pv}^2$.`, r`a = ${h.a}, \qquad c = ${c}`),
        step(
          r`Despeja $b^2$ de $c^2 = a^2 + b^2$.`,
          r`b^{2} = c^{2} - a^{2} = ${c * c} - ${a2Of(h)} = ${h.b2}`,
          { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(h.b2) },
        ),
        step(r`Escribe $a^2 = ${a2Of(h)}$ debajo del término positivo y $b^2 = ${h.b2}$ debajo del negativo.`, stdTex(h)),
      ],
    };
  }

  // Nivel 3: focos y asíntotas, o diferencia constante de distancias.
  if (rng.bool()) {
    // Focos (±c) y asíntotas y = ±m x, con (a, b, c) pitagórica.
    const t = rng.pick(PT);
    const h: Hyp = { o, a: t.a, b2: t.b * t.b };
    const m = slopeOf(h);
    const mTex = fmt.num(m);
    const mSq = m.mul(m);
    const onePlus = mSq.add(1);
    // h: b = m·a, así u = a y w = b.  v: a = m·b, así u = b y w = a.
    const [u, w] = o === 'h' ? ['a', 'b'] : ['b', 'a'];
    const u2 = Frac.of(t.c * t.c).div(onePlus);
    const w2 = u2.mul(mSq);
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la hipérbola con centro en el origen, focos en $${pair(t.c)}$ y asíntotas $y = \pm ${fmt.coef(m, 'x')}$.`,
      answer: eqAns(h),
      answerLatex: stdTex(h),
      seconds: 180,
      hints: [
        o === 'h'
          ? r`Las asíntotas de $\frac{x^2}{a^2} - \frac{y^2}{b^2} = 1$ son $y = \pm\frac{b}{a}x$: te dan $b$ en términos de $a$. Usa $c^2 = a^2 + b^2$.`
          : r`Las asíntotas de $\frac{y^2}{a^2} - \frac{x^2}{b^2} = 1$ son $y = \pm\frac{a}{b}x$: te dan $a$ en términos de $b$. Usa $c^2 = a^2 + b^2$.`,
        r`Sustituye esa relación en $c^2 = a^2 + b^2$ y despeja el cuadrado de la letra que quedó sola.`,
      ],
      solution: [
        step(
          o === 'h'
            ? r`Los focos están sobre el eje $x$, así que la hipérbola abre a los lados y sus asíntotas son $y = \pm\frac{b}{a}x$. Iguala la pendiente a $${mTex}$ y despeja $b$.`
            : r`Los focos están sobre el eje $y$, así que la hipérbola abre hacia arriba y abajo y sus asíntotas son $y = \pm\frac{a}{b}x$. Iguala la pendiente a $${mTex}$ y despeja $a$.`,
          r`${w} = ${mTex}\,${u}`,
        ),
        step(
          r`Sustituye en $c^2 = a^2 + b^2$ con $c = ${t.c}$ y despeja $${u}^2$.`,
          r`${t.c * t.c} = ${u}^{2} + \left(${mTex}\,${u}\right)^{2} = ${fmt.num(onePlus)}\,${u}^{2} \quad\Rightarrow\quad ${u}^{2} = ${fmt.num(u2)}`,
          { prompt: r`¿Cuánto vale $${u}^2$?`, answer: ans.num(u2.toNumber()) },
        ),
        step(r`Calcula $${w}^2 = \left(${mTex}\right)^2 ${u}^2$.`, r`${w}^{2} = ${fmt.num(mSq)} \cdot ${fmt.num(u2)} = ${fmt.num(w2)}`),
        step(r`Escribe $a^2 = ${a2Of(h)}$ debajo del término positivo ($${pv}^2$) y $b^2 = ${h.b2}$ debajo del negativo.`, stdTex(h)),
      ],
    };
  }

  const h = { ...pickIntC(rng, 7, 10), o };
  const c = cInt(h);
  return {
    variant: 'escribir-ecuacion',
    statement: r`Una hipérbola con centro en el origen tiene sus focos en $${pair(c)}$ y la diferencia de las distancias de cualquiera de sus puntos a los dos focos (en valor absoluto) es $${2 * h.a}$. Escribe su ecuación.`,
    answer: eqAns(h),
    answerLatex: stdTex(h),
    seconds: 130,
    hints: [
      r`En una hipérbola esa diferencia constante vale $2a$. Los focos están a $c$ unidades del centro y $c^2 = a^2 + b^2$.`,
      r`Los focos están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, así que el término positivo es $${pv}^2$.`,
    ],
    solution: [
      step(
        r`La diferencia constante de las distancias a los focos es $2a$. Despeja $a$.`,
        r`2a = ${2 * h.a} \quad\Rightarrow\quad a = ${h.a}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(h.a) },
      ),
      step(r`Los focos dan $c = ${c}$ y están sobre el eje ${o === 'h' ? '$x$' : '$y$'}, así que el término positivo es $${pv}^2$.`, r`c = ${c}`),
      step(r`Despeja $b^2$ de $c^2 = a^2 + b^2$.`, r`b^{2} = ${c * c} - ${a2Of(h)} = ${h.b2}`, { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(h.b2) }),
      step(r`Escribe $a^2 = ${a2Of(h)}$ debajo del término positivo y $b^2 = ${h.b2}$ debajo del negativo.`, stdTex(h)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ecuación a partir de la gráfica                                */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['h', 'v']);
  const base = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number], equalAspect: true };
  const pv = posVar(o);
  // m recorre el eje transversal (el del término positivo), n el eje conjugado.
  const pt = (m: number, n: number): [number, number] => (o === 'h' ? [m, n] : [n, m]);

  if (level === 3) {
    // Vértices y focos sobre el eje transversal; hay que hallar b² = c² − a².
    const a = rng.int(2, 6);
    const c = rng.int(a + 1, 9);
    const h: Hyp = { o, a, b2: c * c - a * a };
    const [vx, vy] = pt(a, 0);
    const [ux, uy] = pt(-a, 0);
    const [fx, fy] = pt(c, 0);
    const [gx, gy] = pt(-c, 0);
    return {
      variant: 'desde-grafica',
      statement: r`La figura muestra una hipérbola con centro en el origen, sus vértices (en verde) y sus focos (en rojo). Cada cuadro mide una unidad. Escribe su ecuación.`,
      figure: graph({
        ...base,
        implicit: [{ expr: `${pv}^2/${a2Of(h)} - ${negVar(o)}^2/${h.b2} - 1`, color: 'azul' }],
        points: [
          { x: vx, y: vy, color: 'verde' },
          { x: ux, y: uy, color: 'verde' },
          { x: fx, y: fy, color: 'rojo' },
          { x: gx, y: gy, color: 'rojo' },
        ],
        alt: `Una hipérbola azul con centro en el origen cuyas dos ramas abren ${axisWord(o)}, con los dos vértices marcados con puntos verdes y los dos focos con puntos rojos, todos sobre el mismo eje.`,
      }),
      answer: eqAns(h),
      answerLatex: stdTex(h),
      seconds: 130,
      hints: [
        r`Las ramas abren ${axisWord(o)}: el término positivo es $${pv}^2$. Los vértices dan $a$ y los focos dan $c$.`,
        r`Usa $b^2 = c^2 - a^2$.`,
      ],
      solution: [
        step(
          r`Lee los vértices, $${fmt.point(vx, vy)}$ y $${fmt.point(ux, uy)}$, y los focos, $${fmt.point(fx, fy)}$ y $${fmt.point(gx, gy)}$. Las ramas abren ${axisWord(o)}, así que el término positivo es $${pv}^2$.`,
          r`a = ${a}, \qquad c = ${c}`,
          { prompt: r`¿Cuánto vale $c$?`, answer: ans.num(c) },
        ),
        step(r`Despeja $b^2$ de $c^2 = a^2 + b^2$.`, r`b^{2} = ${c * c} - ${a * a} = ${h.b2}`, { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(h.b2) }),
        step(r`Escribe $a^2 = ${a * a}$ debajo del término positivo y $b^2 = ${h.b2}$ debajo del negativo.`, stdTex(h)),
      ],
    };
  }

  // Niveles 1 y 2: se leen a y b (con ayuda de las asíntotas).
  const h = { ...pickAB(rng, 2, level === 1 ? 5 : 6), o };
  const a = h.a;
  const b = bInt(h);
  const m = slopeOf(h);
  const [vx, vy] = pt(a, 0);
  const [ux, uy] = pt(-a, 0);
  const [cx, cy] = pt(a, b);
  const slopeExpr = `(${m.n})/(${m.d})*x`;
  const labelled = level === 1;
  return {
    variant: 'desde-grafica',
    statement: labelled
      ? r`La figura muestra una hipérbola con centro en el origen, sus asíntotas (rectas punteadas) y dos puntos rotulados. Cada cuadro mide una unidad. Escribe su ecuación.`
      : r`La figura muestra una hipérbola con centro en el origen, sus vértices (puntos rojos) y sus asíntotas (rectas punteadas). Cada cuadro mide una unidad. Escribe su ecuación.`,
    figure: graph({
      ...base,
      implicit: [{ expr: `${pv}^2/${a2Of(h)} - ${negVar(o)}^2/${h.b2} - 1`, color: 'azul' }],
      fns: [
        { expr: slopeExpr, color: 'morado', dashed: true },
        { expr: `-${slopeExpr}`, color: 'morado', dashed: true },
      ],
      points: [
        { x: vx, y: vy, color: 'rojo', label: labelled ? fmt.point(vx, vy) : undefined },
        { x: ux, y: uy, color: 'rojo' },
        ...(labelled ? [{ x: cx, y: cy, color: 'naranja' as const, label: fmt.point(cx, cy) }] : []),
      ],
      alt: `Una hipérbola azul con centro en el origen cuyas dos ramas abren ${axisWord(o)}, con sus dos asíntotas como rectas moradas punteadas que se cruzan en el origen y dos vértices marcados con puntos rojos${labelled ? '; un vértice y un punto de una asíntota están rotulados con sus coordenadas' : ''}.`,
    }),
    answer: eqAns(h),
    answerLatex: stdTex(h),
    seconds: 100,
    hints: [
      r`Las ramas abren ${axisWord(o)}: el término positivo es $${pv}^2$ y los vértices dan $a$.`,
      o === 'h'
        ? r`La asíntota pasa por el punto $(a, b)$: lee ese punto en la cuadrícula para obtener $b$ (o usa la pendiente $\frac{b}{a}$).`
        : r`La asíntota pasa por el punto $(b, a)$: lee ese punto en la cuadrícula para obtener $b$ (o usa la pendiente $\frac{a}{b}$).`,
    ],
    solution: [
      step(r`Las ramas abren ${axisWord(o)}, así que el término positivo es $${pv}^2$. Los vértices están en $${fmt.point(vx, vy)}$ y $${fmt.point(ux, uy)}$.`, r`a = ${a}`),
      step(
        labelled
          ? r`El punto $${fmt.point(cx, cy)}$ está sobre una asíntota, en una esquina del rectángulo central: ${o === 'h' ? 'su abscisa es $a$ y su ordenada es $b$' : 'su ordenada es $a$ y su abscisa es $b$'}.`
          : o === 'h'
            ? r`La asíntota pasa por el punto $(a, b)$ de la cuadrícula: avanza $${a}$ a la derecha y sube hasta tocarla en $y = ${b}$. Con la pendiente: $\frac{b}{a} = ${fmt.num(m)}$, así que $b = ${b}$.`
            : r`La asíntota pasa por el punto $(b, a)$ de la cuadrícula: sube $${a}$ y avanza hasta tocarla en $x = ${b}$. Con la pendiente: $\frac{a}{b} = ${fmt.num(m)}$, así que $b = ${b}$.`,
        r`b = ${b}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: ans.num(b) },
      ),
      step(r`Escribe $a^2 = ${a2Of(h)}$ debajo del término positivo y $b^2 = ${h.b2}$ debajo del negativo.`, stdTex(h)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/hiperbolas',

  lesson: {
    intro: r`Una **hipérbola** es el conjunto de puntos cuya diferencia de distancias a dos puntos fijos, los **focos**, es constante. Tiene dos ramas separadas que se acercan a dos rectas, las **asíntotas**. Centrada en el origen se escribe $\frac{x^2}{a^2} - \frac{y^2}{b^2} = 1$ (o con $y^2$ primero), y de $a$ y $b$ salen vértices, focos y asíntotas. Se usa, por ejemplo, para ubicar el origen de un sonido con varios micrófonos.`,

    visual: {
      text: r`La \azul{curva azul} es $\azul{\dfrac{x^2}{9} - \dfrac{y^2}{16} = 1}$: dos ramas que abren a los lados. Los \verde{vértices} están en $(\pm\verde{3}, 0)$, así que $\verde{a} = 3$. El rectángulo punteado tiene \verde{a} de semiancho y \naranja{b = 4} de semialto. Sus diagonales, prolongadas, son las \morado{asíntotas} $y = \pm\frac{4}{3}x$: la curva se pega a ellas sin tocarlas.

Mira la diagonal roja, del centro a una esquina del rectángulo: mide $\rojo{c} = 5$, y es justo la distancia del centro a cada \rojo{foco}. Es Pitágoras, pero con una suma: $\rojo{c}^2 = \verde{a}^2 + \naranja{b}^2 = 9 + 16 = 25$.

En la segunda figura, la azul abre a los lados porque su término positivo es $x^2$; la roja abre hacia arriba y abajo porque su término positivo es $y^2$.`,
      figures: [
        {
          figure: graph({
            x: [-9, 9],
            y: [-7, 7],
            equalAspect: true,
            implicit: [{ expr: 'x^2/9 - y^2/16 - 1', color: 'azul' }],
            fns: [
              { expr: '4x/3', color: 'morado', dashed: true },
              { expr: '-4x/3', color: 'morado', dashed: true },
            ],
            segments: [
              { from: [3, 4], to: [3, -4], color: 'naranja', dashed: true },
              { from: [-3, 4], to: [-3, -4], color: 'naranja', dashed: true },
              { from: [-3, 4], to: [3, 4], color: 'naranja', dashed: true },
              { from: [-3, -4], to: [3, -4], color: 'naranja', dashed: true },
              { from: [0, 0], to: [3, 0], color: 'verde', label: r`a = 3` },
              { from: [3, 0], to: [3, 4], color: 'naranja', label: r`b = 4` },
              { from: [0, 0], to: [3, 4], color: 'rojo', label: r`c = 5` },
            ],
            points: [
              { x: 3, y: 0, color: 'verde' },
              { x: -3, y: 0, color: 'verde' },
              { x: 5, y: 0, color: 'rojo', label: r`F_2` },
              { x: -5, y: 0, color: 'rojo', label: r`F_1` },
            ],
            alt: `Hipérbola azul con dos ramas que abren a los lados, vértices verdes en tres y menos tres y focos rojos en cinco y menos cinco. Un rectángulo punteado naranja de ancho seis y alto ocho tiene como diagonales las dos asíntotas moradas. Un segmento rojo del origen a una esquina del rectángulo mide cinco.`,
          }),
          caption: r`\verde{a = 3}, \naranja{b = 4} y la diagonal \rojo{c = 5}: $c^2 = a^2 + b^2$. Las \morado{asíntotas} son las diagonales del rectángulo.`,
        },
        {
          figure: graph({
            x: [-8, 8],
            y: [-8, 8],
            equalAspect: true,
            implicit: [
              { expr: 'x^2/9 - y^2/16 - 1', color: 'azul', label: r`\frac{x^2}{9} - \frac{y^2}{16} = 1` },
              { expr: 'y^2/9 - x^2/16 - 1', color: 'rojo', label: r`\frac{y^2}{9} - \frac{x^2}{16} = 1` },
            ],
            alt: `Dos hipérbolas con centro en el origen: la azul tiene dos ramas que abren a la derecha y a la izquierda y la roja tiene dos ramas que abren hacia arriba y hacia abajo.`,
          }),
          caption: r`El término positivo ($x^2$ o $y^2$) decide hacia dónde abren las ramas.`,
        },
      ],
    },

    auditory: {
      script:
        'La elipse se define con una suma de distancias a dos focos. La hipérbola, con una diferencia: todos sus puntos cumplen que la distancia a un foco menos la distancia al otro siempre vale lo mismo. El resultado son dos ramas, una frente a la otra. ' +
        'Con el centro en el origen, la ecuación tiene dos términos de cuadrados, uno con signo más y otro con signo menos, igualados a uno. El término positivo manda: si es el de equis, las ramas abren a los lados; si es el de ye, abren hacia arriba y hacia abajo. ' +
        'El denominador del término positivo es a al cuadrado, y a es la distancia del centro a cada vértice. No tiene que ser el denominador más grande. ' +
        'Los focos están a ce unidades, y aquí ce al cuadrado es a al cuadrado más be al cuadrado, porque los focos quedan más lejos que los vértices. ' +
        'Para las asíntotas, cambia el uno por un cero y despeja ye.',
      mnemonic: 'En la hipérbola, el término positivo manda, y c cuadrada es a cuadrada más b cuadrada.',
      selfTalk: '¿Cómo le explicarías a alguien cómo saber hacia dónde abre una hipérbola y por qué los focos están más lejos del centro que los vértices?',
    },

    reading: {
      text: r`**Definición.** Una hipérbola es el conjunto de puntos $P$ del plano tales que el valor absoluto de la diferencia de las distancias de $P$ a dos puntos fijos $F_1$ y $F_2$ (los **focos**) es una constante $2a$, menor que la distancia entre los focos. El punto medio de los focos es el **centro**.

Con el centro en el origen:

- Abre a los lados: $\dfrac{x^2}{a^2} - \dfrac{y^2}{b^2} = 1$, vértices $(\pm a, 0)$, focos $(\pm c, 0)$, asíntotas $y = \pm\dfrac{b}{a}x$.
- Abre hacia arriba y hacia abajo: $\dfrac{y^2}{a^2} - \dfrac{x^2}{b^2} = 1$, vértices $(0, \pm a)$, focos $(0, \pm c)$, asíntotas $y = \pm\dfrac{a}{b}x$.

En ambos casos $c^2 = a^2 + b^2$, de modo que $c > a$.

**Procedimiento.**

1. Lleva la ecuación a la forma estándar, con $1$ a la derecha.
2. Identifica el término **positivo**: su variable indica hacia dónde abre y su denominador es $a^2$. El denominador del otro término es $b^2$.
3. Calcula $c = \sqrt{a^2 + b^2}$ y ubica vértices y focos sobre el eje del término positivo.
4. Para las asíntotas, cambia el $1$ por $0$ y despeja $y$: resulta $y = \pm\frac{b}{a}x$ o $y = \pm\frac{a}{b}x$, según el caso.
5. Para escribir la ecuación, halla $a^2$ y $b^2$ (con $b^2 = c^2 - a^2$ si te dan los focos, o con la pendiente de las asíntotas) y colócalos según el eje.

**Notas.**

- A diferencia de la elipse, $a$ puede ser menor, igual o mayor que $b$: lo que decide la orientación es el signo, no el tamaño del denominador.
- El rectángulo de lados $2a$ y $2b$ centrado en el origen tiene como diagonales las asíntotas, y la mitad de su diagonal es $c$.
- Las asíntotas no forman parte de la curva: la hipérbola se acerca a ellas pero nunca las toca.
- Si $a = b$, las asíntotas son $y = \pm x$ y son perpendiculares.`,
      terms: [
        { term: 'Vértices', def: r`Puntos de la hipérbola sobre el eje que contiene a los focos; están a $a$ unidades del centro.` },
        { term: 'Focos', def: r`Los dos puntos fijos de la definición; están a $c$ unidades del centro, con $c^2 = a^2 + b^2$.` },
        { term: 'Asíntotas', def: r`Rectas que pasan por el centro y a las que se acercan las ramas sin tocarlas.` },
        { term: 'Eje transversal', def: r`Eje que contiene a los vértices y a los focos; es el del término positivo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ y observa la hipérbola, el rectángulo de lados $2a$ y $2b$, las asíntotas y los focos. **Predice antes de mirar** el valor de $c$ que aparece abajo. Luego: 1) pon $b$ muy pequeño y luego muy grande, con $a$ fijo: ¿qué pasa con la apertura de las ramas y con la pendiente de las asíntotas?; 2) busca valores con $a = b$: ¿qué ángulo forman las asíntotas?; 3) predice $c$ para $a = 3$ y $b = 4$, y compruébalo; 4) ¿puede el foco quedar entre el centro y el vértice? ¿por qué no? Anota qué relación hay entre $a$, $b$ y $c$ y compárala con la de la elipse.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 5, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          implicit: [{ expr: 'x^2/a^2 - y^2/b^2 - 1', color: 'azul' }],
          fns: [
            { expr: 'b*x/a', color: 'morado', dashed: true },
            { expr: '-b*x/a', color: 'morado', dashed: true },
          ],
          segments: [
            { from: ['-a', 'b'], to: ['a', 'b'], color: 'naranja', dashed: true },
            { from: ['-a', '-b'], to: ['a', '-b'], color: 'naranja', dashed: true },
            { from: ['a', 'b'], to: ['a', '-b'], color: 'naranja', dashed: true },
            { from: ['-a', 'b'], to: ['-a', '-b'], color: 'naranja', dashed: true },
          ],
          points: [
            { x: 'a', y: 0, color: 'verde' },
            { x: '-a', y: 0, color: 'verde' },
            { x: 'sqrt(a^2 + b^2)', y: 0, color: 'rojo' },
            { x: '-sqrt(a^2 + b^2)', y: 0, color: 'rojo' },
          ],
          alt: `Hipérbola azul con dos ramas que abren a los lados, un rectángulo naranja punteado de semiancho a y semialto b centrado en el origen, sus diagonales moradas como asíntotas, vértices verdes y focos rojos sobre el eje horizontal.`,
        }),
        readouts: [
          { label: r`Distancia al foco $c = \sqrt{a^2 + b^2}$`, expr: 'sqrt(a^2 + b^2)', decimals: 2 },
          { label: r`Pendiente de las asíntotas $\frac{b}{a}$`, expr: 'b/a', decimals: 2 },
        ],
        prompt: r`Los \verde{vértices} están en $(\pm a, 0)$, los \rojo{focos} en $(\pm c, 0)$ y las \morado{asíntotas} son las diagonales del rectángulo \naranja{naranja}.`,
      },
    },

    formulas: [
      r`\frac{x^{2}}{a^{2}} - \frac{y^{2}}{b^{2}} = 1: \quad V(\pm a, 0), \quad F(\pm c, 0), \quad y = \pm\frac{b}{a}x`,
      r`\frac{y^{2}}{a^{2}} - \frac{x^{2}}{b^{2}} = 1: \quad V(0, \pm a), \quad F(0, \pm c), \quad y = \pm\frac{a}{b}x`,
      r`c^{2} = a^{2} + b^{2}`,
    ],

    mistakes: [
      {
        wrong: r`Con $a = 3$ y $b = 4$: $c = \sqrt{3^2 - 4^2}$`,
        right: r`$c = \sqrt{3^2 + 4^2} = 5$`,
        why: r`Se confunde con la elipse. En la hipérbola los focos quedan **más lejos** del centro que los vértices, así que $c^2 = a^2 + b^2$ (se suma).`,
      },
      {
        wrong: r`En $\frac{x^2}{4} - \frac{y^2}{9} = 1$: «abre hacia arriba y abajo porque $9$ es mayor»`,
        right: r`Abre a los lados; $a^2 = 4$ y los vértices son $(\pm 2, 0)$`,
        why: r`En la hipérbola no importa cuál denominador es mayor. Manda el término positivo: aquí es $x^2$, así que las ramas abren a los lados y $a^2$ es el denominador de ese término.`,
      },
      {
        wrong: r`En $\frac{y^2}{9} - \frac{x^2}{4} = 1$: asíntotas $y = \pm\frac{2}{3}x$`,
        right: r`$y = \pm\frac{3}{2}x$`,
        why: r`Cuando el término positivo es $y^2$, la pendiente es $\frac{a}{b}$, no $\frac{b}{a}$. Para no errar, cambia el $1$ por $0$ y despeja $y$: $y^2 = \frac{9}{4}x^2$.`,
      },
    ],

    realWorld: r`Los sistemas de navegación como LORAN ubican un barco con la diferencia de tiempos entre dos señales de radio: el barco está sobre una hipérbola con focos en las dos antenas. También las torres de enfriamiento de las centrales eléctricas tienen forma de hiperboloide.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'asintotas':
        return asintotas(rng, level);
      case 'escribir-ecuacion':
        return escribirEcuacion(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return elementos(rng, level);
    }
  },
});

