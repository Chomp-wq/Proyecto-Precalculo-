/**
 * Volúmenes de sólidos de revolución por el método de discos (eje x y eje y).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import {
  VOL_UNIT, bodyTex, bracketTex, defInt, factoredTex, intTex, yWindow,
} from './_aplicaciones-integral-a';

const VARIANTS = ['eje-x', 'eje-y', 'solidos-conocidos', 'plantear'] as const;
type Variant = (typeof VARIANTS)[number];

/** Volumen exacto: V = π · I con I racional. */
const exactPi = (I: Frac) => ex.pi(I.n, I.d);
const texPi = (I: Frac) => fmt.pi(I.n, I.d);

/* -------------------------------------------------------------------------- */
/*  Regiones para girar alrededor del eje x                                    */
/* -------------------------------------------------------------------------- */

interface XSpec {
  /** Radio r(x) en LaTeX y en sintaxis del motor. */
  Rtex: string;
  Rexpr: string;
  /** r(x)² ya desarrollado. */
  R2: Poly;
  a: number;
  b: number;
  /** Frontera de la región, para el enunciado (LaTeX). */
  boundary: string;
  /** Si los límites salen de resolver r(x) = 0 (parábola con el eje x). */
  rootsOf?: { poly: Poly; roots: number[] };
  f: (x: number) => number;
}

function xSpec(rng: Rng, level: Level): XSpec {
  const kinds =
    level === 1 ? ['potencia'] : level === 2 ? ['lineal', 'raiz', 'cuadratica'] : ['raices', 'raiz-corrida', 'desplazada', 'raices'];
  const kind = rng.pick(kinds);
  if (kind === 'potencia') {
    const n = rng.pick([1, 1, 2]);
    const c = n === 1 ? rng.pick([1, 2, 3]) : rng.pick([1, 2]);
    const b = rng.int(1, 3);
    const R = Poly.monomial(c, n);
    return {
      Rtex: R.toLatex(),
      Rexpr: R.toExpr(),
      R2: R.mul(R),
      a: 0,
      b,
      boundary: r`$y = ${R.toLatex()}$, el eje $x$ y la recta $x = ${b}$`,
      f: (x) => R.evalNum(x),
    };
  }
  if (kind === 'lineal') {
    const al = rng.pick([1, 2, 3]);
    const be = rng.pick([1, 2]);
    const a = rng.int(0, 1);
    const b = a + rng.int(1, 3);
    const R = Poly.of(al, be);
    return {
      Rtex: R.toLatex(),
      Rexpr: R.toExpr(),
      R2: R.mul(R),
      a,
      b,
      boundary: r`$y = ${R.toLatex()}$, el eje $x$ y las rectas $x = ${a}$ y $x = ${b}$`,
      f: (x) => R.evalNum(x),
    };
  }
  if (kind === 'raiz') {
    const a = rng.int(0, 1);
    const b = a + rng.int(2, 4);
    return {
      Rtex: r`\sqrt{x}`,
      Rexpr: 'sqrt(x)',
      R2: Poly.x(),
      a,
      b,
      boundary: r`$y = \sqrt{x}$, el eje $x$ y las rectas $x = ${a}$ y $x = ${b}$`,
      f: (x) => Math.sqrt(x),
    };
  }
  if (kind === 'cuadratica') {
    const g = rng.pick([1, 2]);
    const b = rng.int(1, 2);
    const R = Poly.of(1, 0, g);
    return {
      Rtex: R.toLatex(),
      Rexpr: R.toExpr(),
      R2: R.mul(R),
      a: 0,
      b,
      boundary: r`$y = ${R.toLatex()}$, el eje $x$ y las rectas $x = 0$ y $x = ${b}$`,
      f: (x) => R.evalNum(x),
    };
  }
  if (kind === 'raices') {
    const c = rng.pick([2, 3, 4]);
    const R = Poly.of(-1, c, 0);
    return {
      Rtex: R.toLatex(),
      Rexpr: R.toExpr(),
      R2: R.mul(R),
      a: 0,
      b: c,
      boundary: r`$y = ${R.toLatex()}$ y el eje $x$`,
      rootsOf: { poly: R, roots: [0, c] },
      f: (x) => R.evalNum(x),
    };
  }
  if (kind === 'raiz-corrida') {
    const c = rng.pick([1, 2, 3]);
    const a = rng.int(-c, 0);
    const b = a + rng.int(2, 4);
    return {
      Rtex: r`\sqrt{x ${fmt.signed(c)}}`,
      Rexpr: `sqrt(x + ${c})`,
      R2: Poly.of(1, c),
      a,
      b,
      boundary: r`$y = \sqrt{x ${fmt.signed(c)}}$, el eje $x$ y las rectas $x = ${a}$ y $x = ${b}$`,
      f: (x) => Math.sqrt(Math.max(0, x + c)),
    };
  }
  // desplazada: ((x − h)² + 1)
  const h = rng.pick([1, 2]);
  const b = rng.int(1, 3);
  const R = Poly.of(1, -2 * h, h * h + 1);
  return {
    Rtex: R.toLatex(),
    Rexpr: R.toExpr(),
    R2: R.mul(R),
    a: 0,
    b,
    boundary: r`$y = ${R.toLatex()}$, el eje $x$ y las rectas $x = 0$ y $x = ${b}$`,
    f: (x) => R.evalNum(x),
  };
}

/** Figura: región entre la curva y el eje x, y su reflejo punteado (la silueta del sólido). */
function xFigure(sp: XSpec, alt: string): GraphSpec {
  const { a, b } = sp;
  const [lo, hi] = yWindow([sp.f, (x) => -sp.f(x)], a, b);
  return graph({
    x: [Math.min(a, 0) - 1, b + 1],
    y: [lo, hi],
    fns: [
      { expr: sp.Rexpr, color: 'azul', domain: [a, b] },
      { expr: `-(${sp.Rexpr})`, color: 'azul', dashed: true, domain: [a, b] },
    ],
    areas: [{ expr: sp.Rexpr, from: a, to: b, color: 'verde' }],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: giro alrededor del eje x                                       */
/* -------------------------------------------------------------------------- */

function ejeX(rng: Rng, level: Level): Problem {
  const sp = xSpec(rng, level);
  const { a, b, R2 } = sp;
  const I = defInt(R2, a, b);
  const F = R2.integ();
  const Fb = F.eval(b);
  const Fa = F.eval(a);
  const sq = sp.Rexpr.startsWith('sqrt(');
  const R2tex = R2.toLatex();

  const rootsStep = sp.rootsOf
    ? [
        step(
          r`Para hallar los límites, mira dónde la parábola toca al eje $x$: resuelve $y = 0$.`,
          r`${sp.rootsOf.poly.toLatex()} = ${factoredTex(sp.rootsOf.poly.lead.toNumber(), sp.rootsOf.roots)} = 0 \;\Rightarrow\; x = 0 \text{ o } x = ${b}`,
          { prompt: r`¿Cuál es el límite superior de integración (la raíz positiva)?`, answer: ans.num(b) },
        ),
      ]
    : [];

  return {
    variant: 'eje-x',
    statement: r`Calcula el volumen del sólido que se genera al girar alrededor del eje $x$ la región limitada por ${sp.boundary}. Escribe el valor exacto, en términos de $\pi$.`,
    figure: xFigure(
      sp,
      `La región bajo la curva azul y sobre el eje x, de x igual a ${a} a x igual a ${b}, está sombreada en verde. La curva punteada es su reflejo bajo el eje x: la silueta del sólido al girar.`,
    ),
    answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
    oracle: { kind: 'integral', f: `pi*(${sp.Rexpr})^2`, a, b },
    seconds: level === 1 ? 100 : level === 2 ? 140 : 200,
    hints: [
      r`Al girar alrededor del eje $x$, cada rebanada perpendicular al eje es un disco cuyo radio es la altura de la curva: $r(x) = ${sp.Rtex}$. Su área es $\pi\,r(x)^2$.`,
      r`El volumen es $V = \pi \int_a^b \big[ r(x) \big]^2\,\dd x$. Eleva al cuadrado TODO el radio antes de integrar.`,
    ],
    solution: [
      ...rootsStep,
      step(
        r`Al girar la región alrededor del eje $x$, cada rebanada perpendicular al eje es un **disco**. Su radio es la distancia del eje a la curva, o sea la altura de la curva.`,
        r`r(x) = ${sp.Rtex}`,
      ),
      step(
        r`El área de un disco es $\pi r^2$. Suma (integra) los discos desde $x = ${a}$ hasta $x = ${b}$.`,
        r`V = ${intTex(r`\pi \left[ ${sp.Rtex} \right]^{2}`, a, b)}`,
      ),
      step(
        sq
          ? r`Eleva el radio al cuadrado: el cuadrado deshace la raíz (en el intervalo, lo de dentro de la raíz es no negativo).`
          : r`Eleva el radio al cuadrado, desarrollando el cuadrado completo (no solo cada término).`,
        r`\left[ ${sp.Rtex} \right]^{2} = ${R2tex}`,
        { prompt: r`Desarrolla $r(x)^2$.`, answer: ans.expr(R2.toExpr(), { form: 'expanded' }) },
      ),
      step(
        r`Saca $\pi$ de la integral y busca una antiderivada de $r(x)^2$.`,
        r`V = \pi ${bracketTex(F.toLatex(), a, b)}`,
      ),
      step(
        r`Evalúa en los límites y multiplica por $\pi$.`,
        r`V = \pi \left( ${fmt.num(Fb)} - ${fmt.paren(Fa)} \right) = ${texPi(I)}`,
      ),
      step(r`El volumen del sólido es $${texPi(I)}$ unidades cúbicas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: giro alrededor del eje y                                       */
/* -------------------------------------------------------------------------- */

interface YSpec {
  /** r(y) en LaTeX y en sintaxis del motor (variable y). */
  Rtex: string;
  Rexpr: string;
  R2: Poly; // en y
  a: number;
  h: number;
  /** Enunciado de la región. */
  boundary: string;
  /** Cómo se obtiene r(y): despeje (si lo hay). */
  solveTex?: string;
  fig: GraphSpec;
  kind: string;
}

function ySpec(rng: Rng, level: Level): YSpec {
  const kinds = level === 1 ? ['x-de-y'] : level === 2 ? ['parabola', 'parabola'] : ['parabola-franja', 'raiz'];
  const kind = rng.pick(kinds);

  if (kind === 'x-de-y') {
    const n = rng.pick([1, 2]);
    const c = rng.pick([1, 2]);
    const h = rng.int(1, 3);
    const R = Poly.monomial(c, n); // en y
    const xmax = c * h ** n;
    const invAt = (arg: string) => (n === 1 ? (c === 1 ? arg : `(${arg})/${c}`) : c === 1 ? `sqrt(${arg})` : `sqrt((${arg})/${c})`);
    const inv = invAt('x');
    return {
      Rtex: R.toLatex('y'),
      Rexpr: R.toExpr('y'),
      R2: R.mul(R),
      a: 0,
      h,
      boundary: r`$x = ${R.toLatex('y')}$, el eje $y$ y la recta $y = ${h}$`,
      kind,
      fig: graph({
        x: [-xmax - 1, xmax + 1],
        y: [-1, h + 1],
        fns: [
          { expr: inv, color: 'azul', domain: [0, xmax] },
          { expr: invAt('-x'), color: 'azul', dashed: true, domain: [-xmax, 0] },
        ],
        hlines: [{ at: h, color: 'naranja' }],
        areas: [{ expr: `${h}`, expr2: inv, from: 0, to: xmax, color: 'verde' }],
        alt: `La región entre la curva azul, el eje y y la recta horizontal naranja y igual a ${h} está sombreada en verde; a la izquierda del eje y se dibuja su reflejo punteado, la silueta del sólido al girar alrededor del eje y.`,
      }),
    };
  }

  if (kind === 'raiz') {
    // y = c·√x, x = 0, y = h  ⇒  x = (y/c)²  ⇒  r(y)² = y⁴/c⁴
    const c = rng.pick([1, 2]);
    const h = rng.pick([2, 3, 4]);
    const xmax = (h / c) ** 2;
    const R2 = Poly.monomial(Frac.of(1, c ** 4), 4);
    const curve = c === 1 ? r`\sqrt{x}` : r`${c}\sqrt{x}`;
    return {
      Rtex: c === 1 ? r`y^{2}` : r`\left( \frac{y}{${c}} \right)^{2}`,
      Rexpr: c === 1 ? 'y^2' : `(y/${c})^2`,
      R2,
      a: 0,
      h,
      boundary: r`$y = ${curve}$, el eje $y$ y la recta $y = ${h}$`,
      solveTex: c === 1 ? r`y = \sqrt{x} \;\Rightarrow\; x = y^{2}` : r`y = ${curve} \;\Rightarrow\; \sqrt{x} = \frac{y}{${c}} \;\Rightarrow\; x = \left( \frac{y}{${c}} \right)^{2}`,
      kind,
      fig: graph({
        x: [-xmax - 1, xmax + 1],
        y: [-1, h + 1],
        fns: [
          { expr: `${c}*sqrt(x)`, color: 'azul', domain: [0, xmax] },
          { expr: `${c}*sqrt(-x)`, color: 'azul', dashed: true, domain: [-xmax, 0] },
        ],
        hlines: [{ at: h, color: 'naranja' }],
        areas: [{ expr: `${h}`, expr2: `${c}*sqrt(x)`, from: 0, to: xmax, color: 'verde' }],
        alt: `La región entre la curva azul raíz de x, el eje y y la recta horizontal naranja y igual a ${h} está sombreada en verde; a la izquierda del eje y se dibuja su reflejo punteado.`,
      }),
    };
  }

  // Parábola y = c x² (primer cuadrante): r(y)² = y/c. Con `franja`, la región empieza en y = a > 0.
  const c = rng.pick(level === 2 ? [1, 2, 3] : [1, 2]);
  const franja = kind === 'parabola-franja';
  const u = franja ? rng.int(1, 2) : 0;
  const b = franja ? u + rng.int(1, 2) : rng.int(1, 2);
  const a = c * u * u;
  const h = c * b * b;
  const R2 = Poly.of(Frac.of(1, c), 0);
  const Rtex = c === 1 ? r`\sqrt{y}` : r`\sqrt{\frac{y}{${c}}}`;
  const Rexpr = c === 1 ? 'sqrt(y)' : `sqrt(y/${c})`;
  const areas = franja
    ? [
        { expr: `${h}`, expr2: `${a}`, from: 0, to: u, color: 'verde' as const },
        { expr: `${h}`, expr2: `${c}*x^2`, from: u, to: b, color: 'verde' as const },
      ]
    : [{ expr: `${h}`, expr2: `${c}*x^2`, from: 0, to: b, color: 'verde' as const }];
  return {
    Rtex,
    Rexpr,
    R2,
    a,
    h,
    boundary: franja
      ? r`$y = ${c === 1 ? '' : c}x^{2}$, las rectas $y = ${a}$ y $y = ${h}$ y el eje $y$ (primer cuadrante)`
      : r`$y = ${c === 1 ? '' : c}x^{2}$, la recta $y = ${h}$ y el eje $y$ (primer cuadrante)`,
    solveTex: r`y = ${c === 1 ? '' : c}x^{2} \;\Rightarrow\; x = ${Rtex}`,
    kind,
    fig: graph({
      x: [-b - 1, b + 1],
      y: [-1, h + 1],
      fns: [
        { expr: `${c}*x^2`, color: 'azul', domain: [0, b] },
        { expr: `${c}*x^2`, color: 'azul', dashed: true, domain: [-b, 0] },
      ],
      hlines: franja ? [{ at: h, color: 'naranja' }, { at: a, color: 'naranja' }] : [{ at: h, color: 'naranja' }],
      areas,
      alt: `La región del primer cuadrante limitada por la parábola azul, el eje y y ${franja ? 'dos rectas horizontales naranjas' : 'una recta horizontal naranja'} está sombreada en verde; a la izquierda del eje y se dibuja el reflejo punteado de la parábola.`,
    }),
  };
}

function ejeY(rng: Rng, level: Level): Problem {
  const sp = ySpec(rng, level);
  const { a, h, R2 } = sp;
  const I = defInt(R2, a, h);
  const F = R2.integ();
  const Fh = F.eval(h);
  const Fa = F.eval(a);

  return {
    variant: 'eje-y',
    statement: r`Calcula el volumen del sólido que se genera al girar alrededor del eje $y$ la región limitada por ${sp.boundary}. Escribe el valor exacto, en términos de $\pi$.`,
    figure: sp.fig,
    answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
    oracle: { kind: 'integral', f: `pi*(${sp.Rexpr})^2`, var: 'y', a, b: h },
    seconds: level === 1 ? 110 : level === 2 ? 150 : 210,
    hints: [
      r`Al girar alrededor del eje $y$, las rebanadas son horizontales y su radio es la distancia del eje $y$ a la curva, o sea el valor de $x$ escrito en términos de $y$.`,
      sp.solveTex
        ? r`Despeja $x$ de la ecuación de la curva y usa $V = \pi \int_c^d \big[ r(y) \big]^2\,\dd y$, con límites en $y$.`
        : r`Usa $V = \pi \int_c^d \big[ r(y) \big]^2\,\dd y$: la variable de integración y los límites son de $y$.`,
    ],
    solution: [
      step(
        r`Al girar alrededor del eje $y$, las rebanadas perpendiculares al eje son horizontales: **discos** cuyo radio es la distancia del eje $y$ a la curva, es decir, $x$ en términos de $y$.${sp.solveTex ? ' Despeja $x$.' : ''}`,
        sp.solveTex ?? r`r(y) = ${sp.Rtex}`,
        { prompt: r`Escribe $r(y)^2$ (el radio al cuadrado, ya simplificado).`, answer: ans.expr(R2.toExpr('y'), { form: 'expanded' }) },
      ),
      step(
        r`Los límites de integración son los valores de $y$ que recorre la región: de $y = ${a}$ a $y = ${h}$.`,
      ),
      step(
        r`Plantea la suma de los discos, de área $\pi r^2$, y eleva el radio al cuadrado.`,
        r`V = ${intTex(r`\pi \left[ ${sp.Rtex} \right]^{2}`, a, h, 'y')} = \pi ${intTex(bodyTex(R2, 'y'), a, h, 'y')}`,
      ),
      step(
        r`Saca $\pi$ y busca una antiderivada respecto a $y$.`,
        r`V = \pi ${bracketTex(F.toLatex('y'), a, h)}`,
      ),
      step(
        r`Evalúa en los límites y multiplica por $\pi$.`,
        r`V = \pi \left( ${fmt.num(Fh)} - ${fmt.paren(Fa)} \right) = ${texPi(I)}`,
      ),
      step(r`El volumen es $${texPi(I)}$ unidades cúbicas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: sólidos conocidos (cono, esfera, casquete)                     */
/* -------------------------------------------------------------------------- */

function solidosConocidos(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? 'cono' : level === 2 ? rng.pick(['esfera', 'hemisferio']) : rng.pick(['casquete', 'zona', 'cono']);

  if (kind === 'cono') {
    const c = level === 3 ? rng.pick([2, 3, 4]) : rng.pick([1, 2, 3]);
    const h = level === 3 ? rng.int(3, 5) : rng.int(2, 4);
    const R = Poly.monomial(c, 1);
    const R2 = R.mul(R);
    const I = defInt(R2, 0, h);
    const F = R2.integ();
    return {
      variant: 'solidos-conocidos',
      statement: r`La región limitada por la recta $y = ${R.toLatex()}$, el eje $x$ y la recta $x = ${h}$ gira alrededor del eje $x$ y forma un cono. Calcula su volumen con el método de discos. Escribe el valor exacto, en términos de $\pi$.`,
      figure: graph({
        x: [-1, h + 1],
        y: [-c * h - 1, c * h + 1],
        fns: [
          { expr: R.toExpr(), color: 'azul', domain: [0, h] },
          { expr: `-(${R.toExpr()})`, color: 'azul', dashed: true, domain: [0, h] },
        ],
        areas: [{ expr: R.toExpr(), from: 0, to: h, color: 'verde' }],
        vlines: [{ at: h, color: 'gris', dashed: true }],
        alt: `Un triángulo verde entre la recta azul que sube desde el origen, el eje x y la recta vertical en x igual a ${h}. La recta punteada es su reflejo bajo el eje x: la silueta del cono.`,
      }),
      answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
      oracle: { kind: 'integral', f: `pi*(${R.toExpr()})^2`, a: 0, b: h },
      seconds: 90,
      hints: [
        r`El radio del disco en cada $x$ es la altura de la recta: $r(x) = ${R.toLatex()}$.`,
        r`$V = \pi \int_0^{${h}} r(x)^2\,\dd x$. Para comprobar: un cono de radio $R$ y altura $h$ tiene volumen $\frac{1}{3}\pi R^2 h$.`,
      ],
      solution: [
        step(r`Cada rebanada perpendicular al eje $x$ es un disco cuyo radio es la altura de la recta.`, r`r(x) = ${R.toLatex()}`),
        step(
          r`Plantea la suma de discos de $x = 0$ a $x = ${h}$ y eleva el radio al cuadrado.`,
          r`V = ${intTex(r`\pi \left( ${R.toLatex()} \right)^{2}`, 0, h)} = \pi ${intTex(R2.toLatex(), 0, h)}`,
          { prompt: r`Desarrolla $r(x)^2$.`, answer: ans.expr(R2.toExpr(), { form: 'expanded' }) },
        ),
        step(r`Integra y evalúa.`, r`V = \pi ${bracketTex(F.toLatex(), 0, h)} = \pi \cdot ${fmt.num(I)} = ${texPi(I)}`),
        step(
          r`Comprobación con la fórmula del cono: el radio de la base es $r = ${c * h}$ y la altura es $${h}$, así que $\frac{1}{3}\pi (${c * h})^2 (${h})$ da el mismo valor.`,
          r`\frac{1}{3}\pi (${c * h})^{2} (${h}) = ${texPi(I)}`,
        ),
      ],
    };
  }

  const rad = level === 2 ? rng.int(1, 5) : rng.int(3, 5);
  const R2 = Poly.of(-1, 0, rad * rad);
  let a = -rad;
  let b = rad;
  let nombre = 'una esfera';
  if (kind === 'hemisferio') {
    a = 0;
    nombre = 'un hemisferio (media esfera)';
  } else if (kind === 'casquete') {
    a = rng.int(1, rad - 1);
    nombre = 'un casquete esférico';
  } else if (kind === 'zona') {
    a = rng.int(-rad + 1, 0);
    b = rng.int(1, rad - 1);
    nombre = 'una zona esférica (un trozo de esfera entre dos planos)';
  }
  const I = defInt(R2, a, b);
  const F = R2.integ();
  const Fb = F.eval(b);
  const Fa = F.eval(a);
  const raiz = r`y = \sqrt{${rad * rad} - x^{2}}`;
  const lim =
    kind === 'esfera'
      ? r`la región limitada por la semicircunferencia $${raiz}$ y el eje $x$`
      : kind === 'hemisferio'
        ? r`la región del primer cuadrante limitada por $${raiz}$ y los ejes de coordenadas`
        : r`la región limitada por $${raiz}$, el eje $x$ y las rectas $x = ${a}$ y $x = ${b}$`;

  return {
    variant: 'solidos-conocidos',
    statement: r`Al girar alrededor del eje $x$ ${lim} se obtiene ${nombre}. Calcula su volumen con el método de discos. Escribe el valor exacto, en términos de $\pi$.`,
    figure: graph({
      x: [-rad - 1, rad + 1],
      y: [-rad - 1, rad + 1],
      equalAspect: true,
      fns: [
        { expr: `sqrt(${rad * rad} - x^2)`, color: 'azul', domain: [-rad, rad] },
        { expr: `-sqrt(${rad * rad} - x^2)`, color: 'azul', dashed: true, domain: [-rad, rad] },
      ],
      areas: [{ expr: `sqrt(${rad * rad} - x^2)`, from: a, to: b, color: 'verde' }],
      alt: `Una semicircunferencia azul de radio ${rad} sobre el eje x, con su reflejo punteado debajo. La parte de la región entre x igual a ${a} y x igual a ${b} está sombreada en verde.`,
    }),
    answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
    oracle: { kind: 'integral', f: `pi*(sqrt(${rad * rad} - x^2))^2`, a, b },
    seconds: level === 2 ? 130 : 190,
    hints: [
      r`El radio del disco en $x$ es la altura de la semicircunferencia: $r(x) = \sqrt{${rad * rad} - x^{2}}$.`,
      r`Al elevar al cuadrado desaparece la raíz: $\left( \sqrt{${rad * rad} - x^{2}} \right)^{2} = ${rad * rad} - x^{2}$ (para $-${rad} \le x \le ${rad}$).`,
    ],
    solution: [
      step(
        r`Cada rebanada perpendicular al eje $x$ es un disco cuyo radio es la altura de la semicircunferencia.`,
        r`r(x) = \sqrt{${rad * rad} - x^{2}}`,
      ),
      step(
        r`Plantea la suma de discos de $x = ${a}$ a $x = ${b}$. Al elevar al cuadrado, la raíz desaparece.`,
        r`V = ${intTex(r`\pi \left( \sqrt{${rad * rad} - x^{2}} \right)^{2}`, a, b)} = \pi ${intTex(bodyTex(R2), a, b)}`,
        { prompt: r`Simplifica $r(x)^2$.`, answer: ans.expr(R2.toExpr(), { form: 'expanded' }) },
      ),
      step(r`Busca una antiderivada.`, r`V = \pi ${bracketTex(F.toLatex(), a, b)}`),
      step(
        r`Evalúa en los límites y multiplica por $\pi$.`,
        r`V = \pi \left( ${fmt.num(Fb)} - ${fmt.paren(Fa)} \right) = ${texPi(I)}`,
      ),
      step(
        kind === 'esfera'
          ? r`El volumen es $${texPi(I)}$ unidades cúbicas. Coincide con la fórmula de la esfera, $\frac{4}{3}\pi r^3 = \frac{4}{3}\pi (${rad})^3$.`
          : r`El volumen es $${texPi(I)}$ unidades cúbicas.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear la integral (reconocer)                               */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const aboutY = level >= 2 && rng.bool();
  if (!aboutY) {
    const sp = xSpec(rng, level === 1 ? 1 : 2);
    const { a, b } = sp;
    const single = !/[+-]/.test(sp.Rtex.replace(/^-/, ''));
    const Rbody = single ? sp.Rtex : r`\left( ${sp.Rtex} \right)`;
    const options = [
      r`$\displaystyle \pi ${intTex(r`\left( ${sp.Rtex} \right)^{2}`, a, b)}$`,
      r`$\displaystyle ${intTex(r`\left( ${sp.Rtex} \right)^{2}`, a, b)}$`,
      r`$\displaystyle \pi ${intTex(Rbody, a, b)}$`,
      r`$\displaystyle \pi \left( ${intTex(Rbody, a, b)} \right)^{2}$`,
    ];
    return {
      variant: 'plantear',
      statement: r`La región limitada por ${sp.boundary} gira alrededor del eje $x$. ¿Cuál integral da el volumen del sólido que se genera?`,
      figure: xFigure(
        sp,
        `La región bajo la curva azul y sobre el eje x, de x igual a ${a} a x igual a ${b}, está sombreada en verde, con su reflejo punteado bajo el eje.`,
      ),
      answer: ans.choice(options, 0),
      seconds: 60,
      hints: [
        r`Cada rebanada es un disco: su área es $\pi \cdot (\text{radio})^2$, y el radio es la altura de la curva.`,
        r`Recuerda dónde va el cuadrado: se eleva al cuadrado el radio ANTES de integrar, no el resultado de la integral.`,
      ],
      solution: [
        step(
          r`El radio de cada disco es la altura de la curva, $r(x) = ${sp.Rtex}$, y los límites son $x = ${a}$ y $x = ${b}$.`,
          r`r(x) = ${sp.Rtex}`,
          { prompt: r`¿Cuál es el límite superior de integración?`, answer: ans.num(b) },
        ),
        step(
          r`El área de un disco es $\pi r^2$, así que el integrando es $\pi\,[r(x)]^2$.`,
          r`\text{área del disco} = \pi \left( ${sp.Rtex} \right)^{2}`,
        ),
        step(
          r`Súmalos con la integral. Las otras opciones olvidan el $\pi$, olvidan el cuadrado o elevan al cuadrado la integral completa en lugar del radio.`,
          r`V = \pi ${intTex(r`\left( ${sp.Rtex} \right)^{2}`, a, b)}`,
        ),
      ],
    };
  }

  const c = rng.pick([1, 2, 3]);
  const bb = rng.int(1, 2);
  const h = c * bb * bb;
  const ratio = c === 1 ? 'y' : r`\frac{y}{${c}}`;
  const root = c === 1 ? r`\sqrt{y}` : r`\sqrt{\frac{y}{${c}}}`;
  const xs = c === 1 ? 'x^{2}' : `${c}x^{2}`;
  const options = [
    r`$\displaystyle \pi ${intTex(r`\left( ${root} \right)^{2}`, 0, h, 'y')}$`,
    r`$\displaystyle \pi ${intTex(r`\left( ${xs} \right)^{2}`, 0, bb)}$`,
    r`$\displaystyle \pi ${intTex(r`\left( ${ratio} \right)^{2}`, 0, h, 'y')}$`,
    r`$\displaystyle \pi ${intTex(root, 0, h, 'y')}$`,
  ];
  return {
    variant: 'plantear',
    statement: r`La región del primer cuadrante limitada por $y = ${xs}$, la recta $y = ${h}$ y el eje $y$ gira alrededor del eje $y$. ¿Cuál integral da el volumen del sólido que se genera?`,
    figure: graph({
      x: [-bb - 1, bb + 1],
      y: [-1, h + 1],
      fns: [
        { expr: `${c}*x^2`, color: 'azul', domain: [0, bb] },
        { expr: `${c}*x^2`, color: 'azul', dashed: true, domain: [-bb, 0] },
      ],
      hlines: [{ at: h, color: 'naranja' }],
      areas: [{ expr: `${h}`, expr2: `${c}*x^2`, from: 0, to: bb, color: 'verde' }],
      alt: `La región entre la parábola azul, el eje y y la recta horizontal y igual a ${h} está sombreada en verde, con el reflejo punteado de la parábola a la izquierda del eje y.`,
    }),
    answer: ans.choice(options, 0),
    seconds: 80,
    hints: [
      r`Al girar alrededor del eje $y$ las rebanadas son horizontales: el radio y la variable de integración deben estar en términos de $y$.`,
      r`Despeja $x$ en $y = ${xs}$ para obtener el radio $r(y)$; no basta con cambiar la letra.`,
    ],
    solution: [
      step(
        r`Para girar alrededor del eje $y$ el radio es $x$ escrito en términos de $y$. Despeja $x$ (con $x \ge 0$).`,
        r`y = ${xs} \;\Rightarrow\; x = ${root}`,
      ),
      step(
        r`Las rebanadas son horizontales y $y$ va de $0$ a $${h}$: el límite superior es el valor de $y$ de la recta.`,
        r`0 \le y \le ${h}`,
        { prompt: r`¿Cuál es el límite superior de integración?`, answer: ans.num(h) },
      ),
      step(
        r`El área del disco es $\pi\,r(y)^2$. Las otras opciones giran alrededor del eje $x$, despejan mal ($x = ${c === 1 ? 'y' : `y/${c}`}$ en lugar de raíz) o no elevan el radio al cuadrado.`,
        r`V = \pi ${intTex(r`\left( ${root} \right)^{2}`, 0, h, 'y')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/volumen-discos',

  lesson: {
    intro: r`Si giras una región plana alrededor de una recta, obtienes un **sólido de revolución**. Al cortarlo en rebanadas perpendiculares al eje de giro, cada rebanada es un disco: su volumen es el área $\pi r^2$ por un grosor mínimo. Sumar todos los discos con una integral da $V = \pi \int_a^b \big[ r(x) \big]^2\,\dd x$.`,

    visual: {
      text: r`La región \verde{verde} está bajo la curva \azul{$y = \sqrt{x}$}, de $x = 0$ a $x = 4$. Al girarla alrededor del eje $x$, la curva punteada marca la silueta del sólido. En cada $x$, el segmento \rojo{rojo} es el **radio** del disco: llega desde el eje hasta la curva, así que $\rojo{r(x)} = \azul{\sqrt{x}}$.

$$V = \pi \int_0^4 \big( \azul{\sqrt{x}} \big)^2\,\dd x = \pi \int_0^4 x\,\dd x = \pi \left[ \frac{x^2}{2} \right]_0^4 = 8\pi$$

En la segunda figura se ve de frente uno de esos discos, el de $x = 2$: su radio es $\sqrt{2}$ y su área es $\pi (\sqrt{2})^2 = 2\pi$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-3, 3],
            fns: [
              { expr: 'sqrt(x)', color: 'azul', domain: [0, 4] },
              { expr: '-sqrt(x)', color: 'azul', dashed: true, domain: [0, 4] },
            ],
            areas: [{ expr: 'sqrt(x)', from: 0, to: 4, color: 'verde' }],
            segments: [{ from: [2, 0], to: [2, 1.4142], color: 'rojo', label: r`r(x)` }],
            vlines: [{ at: 4, color: 'gris', dashed: true }],
            alt: `La curva azul raíz de x de x igual a cero a cuatro, con la región bajo ella sombreada en verde y su reflejo punteado bajo el eje x. Un segmento rojo vertical en x igual a dos mide el radio de un disco.`,
          }),
          caption: r`Al girar sobre el eje $x$, la rebanada en $x$ es un disco de radio \rojo{$r(x) = \sqrt{x}$}.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 2', color: 'azul' }],
            segments: [{ from: [0, 0], to: [1.4142, 0], color: 'rojo', label: r`r` }],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            alt: `Un círculo azul de radio raíz de dos centrado en el origen, visto de frente, con un segmento rojo del centro a la orilla que mide el radio.`,
          }),
          caption: r`El disco de $x = 2$ visto de frente: área $\pi r^2 = \pi (\sqrt{2})^2 = 2\pi$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que tomas una figura plana, como una colina dibujada en una hoja, y la haces girar alrededor de una recta, igual que una vasija que da vueltas en el torno de un alfarero. Lo que se forma es un sólido de revolución. ' +
        'Para medir su volumen, córtalo en rebanadas delgadas, como monedas, perpendiculares al eje de giro. Cada moneda es un disco. El área de un disco es pi por el radio al cuadrado, y el radio es la distancia entre el eje y la curva. ' +
        'Multiplica esa área por un grosor diminuto y tendrás el volumen de una moneda. La integral suma todas las monedas. ' +
        'Dos cuidados: eleva al cuadrado el radio completo antes de integrar, no la integral; y si giras alrededor del eje de las yes, escribe el radio en términos de ye y usa límites de ye.',
      mnemonic: 'Disco: pi por radio al cuadrado, y a sumar.',
      selfTalk: '¿Por qué cada rebanada es un disco, y de dónde sale el radio de cada disco?',
    },

    reading: {
      text: r`**Definición.** Sea $r(x) \ge 0$ continua en $[a, b]$. El sólido que se obtiene al girar alrededor del eje $x$ la región entre la gráfica de $r$ y el eje $x$ tiene volumen

$$V = \int_a^b \pi \big[ r(x) \big]^2\,\dd x = \pi \int_a^b \big[ r(x) \big]^2\,\dd x .$$

Si el giro es alrededor del eje $y$ y la región se describe como $x = r(y)$ para $c \le y \le d$, entonces $V = \pi \int_c^d \big[ r(y) \big]^2\,\dd y$.

**Procedimiento.**

1. Dibuja la región y el eje de giro. Las rebanadas son perpendiculares al eje y son discos.
2. Escribe el radio $r$: la distancia del eje a la curva, en términos de la variable de integración ($x$ si el eje es horizontal, $y$ si es vertical; si hace falta, despeja).
3. Halla los límites: valores de esa variable donde empieza y termina la región (a veces son las raíces de $r$).
4. Eleva $r$ al cuadrado (desarrollando) y plantea $\pi \int r^2$.
5. Integra, evalúa y deja el resultado en términos de $\pi$.

**Notas.**

- El integrando es el cuadrado del radio completo: $(x + 1)^2 = x^2 + 2x + 1$, no $x^2 + 1$.
- La región debe tocar al eje de giro en todo el intervalo; si queda separada del eje, aparecen huecos y se usa otro método (arandelas, en el siguiente tema).`,
      terms: [
        { term: 'Sólido de revolución', def: r`Sólido que se genera al girar una región plana alrededor de una recta (el eje de giro).` },
        { term: 'Disco', def: r`Rebanada circular perpendicular al eje de giro, de área $\pi r^2$.` },
      ],
    },

    kinesthetic: {
      activity: r`Observa el sólido que se genera al girar la región bajo \azul{$y = \sqrt{x}$}, de $x = 0$ a $x = b$. Mueve el deslizador $b$. **Predice** antes de mover: si duplicas $b$, ¿el volumen se duplica? Luego: 1) pon $b = 1$ y anota el volumen; 2) pon $b = 2$ y compara; 3) pon $b = 4$. ¿Cómo cambia el volumen cada vez que $b$ se duplica? Fíjate también en el radio $r(b)$ y en el área del último disco, $\pi\,r(b)^2$: ¿por qué el volumen crece más rápido que $b$?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-1, 5],
          y: [-3, 3],
          fns: [
            { expr: 'sqrt(x)', color: 'azul', domain: [0, 4] },
            { expr: '-sqrt(x)', color: 'azul', dashed: true, domain: [0, 4] },
          ],
          areas: [{ expr: 'sqrt(x)', from: 0, to: 'b', color: 'verde' }],
          segments: [{ from: ['b', 0], to: ['b', 'sqrt(b)'], color: 'rojo' }],
          points: [{ x: 'b', y: 'sqrt(b)', color: 'rojo' }],
          alt: `La curva azul raíz de x con la región bajo ella sombreada en verde desde cero hasta b, y un segmento rojo vertical en x igual a b que mide el radio del último disco.`,
        }),
        readouts: [
          { label: r`Radio $r(b) = \sqrt{b}$`, expr: 'sqrt(b)', decimals: 2 },
          { label: r`Área del último disco $\pi\,r(b)^2$`, expr: 'pi*b', decimals: 2 },
          { label: r`Volumen $V = \pi \int_0^b x\,\dd x = \frac{\pi b^2}{2}$`, expr: 'pi*b^2/2', decimals: 2 },
        ],
        prompt: r`El segmento \rojo{rojo} es el radio del último disco. Mueve $b$ y observa el volumen.`,
      },
    },

    formulas: [
      r`V = \pi \int_{a}^{b} \big[ r(x) \big]^{2}\,\dd x \quad (\text{eje } x)`,
      r`V = \pi \int_{c}^{d} \big[ r(y) \big]^{2}\,\dd y \quad (\text{eje } y)`,
      r`\text{Área de un disco} = \pi r^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$V = \pi \left( \int_0^4 \sqrt{x}\,\dd x \right)^{2}$`,
        right: r`$V = \pi \int_0^4 \left( \sqrt{x} \right)^{2}\,\dd x = 8\pi$`,
        why: r`El cuadrado va sobre el radio dentro de la integral, no sobre la integral completa: cada disco tiene su propio radio.`,
      },
      {
        wrong: r`$V = \pi \int_a^b (x + 1)^2\,\dd x$ con $(x + 1)^2 = x^2 + 1$`,
        right: r`$(x + 1)^2 = x^2 + 2x + 1$`,
        why: r`Cuadrar una suma no es cuadrar cada término: falta el término cruzado $2x$. Desarrolla $(a + b)^2 = a^2 + 2ab + b^2$ o integra con sustitución.`,
      },
      {
        wrong: r`Al girar $y = x^2$ alrededor del eje $y$ usar $V = \pi \int_0^b (x^2)^2\,\dd x$`,
        right: r`$V = \pi \int_0^{h} \left( \sqrt{y} \right)^2\,\dd y$`,
        why: r`Con el eje $y$ las rebanadas son horizontales: el radio es $x$ en términos de $y$ (se despeja $x = \sqrt{y}$) y los límites son valores de $y$.`,
      },
    ],

    realWorld: r`Las piezas torneadas, las botellas, los depósitos y las vasijas son sólidos de revolución: su capacidad se calcula con discos. También sirve para estimar el volumen de un tanque cuya sección cambia a lo largo del eje.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'eje-y':
        return ejeY(rng, level);
      case 'solidos-conocidos':
        return solidosConocidos(rng, level);
      case 'plantear':
        return plantear(rng, level);
      default:
        return ejeX(rng, level);
    }
  },
});
