/**
 * Volúmenes por arandelas (discos con hueco), incluidos los ejes de giro desplazados
 * (rectas y = k y x = k).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  VOL_UNIT, bodyTex, bracketTex, defInt, factoredTex, fnOf, intTex, rangeOn, yWindow,
} from './_aplicaciones-integral-a';

const VARIANTS = ['eje-x', 'eje-desplazado', 'eje-y', 'plantear'] as const;
type Variant = (typeof VARIANTS)[number];

const exactPi = (I: Frac) => ex.pi(I.n, I.d);
const texPi = (I: Frac) => fmt.pi(I.n, I.d);

/* -------------------------------------------------------------------------- */
/*  Pares de curvas que se cortan en v = p y v = q                             */
/* -------------------------------------------------------------------------- */

interface Pair {
  p: number;
  q: number;
  upper: Poly;
  lower: Poly;
  /** upper − lower ≥ 0 en [p, q]. */
  D: Poly;
}

/**
 * Diseño de atrás hacia adelante: upper − lower = kk (v − p)(q − v). Las curvas se desplazan
 * hacia arriba para que `lower` quede en [0, …) (eje x) o con holgura para colocar un eje desplazado.
 */
function washerPair(rng: Rng, level: Level, forAxis: boolean): Pair {
  for (let i = 0; i < 500; i++) {
    const kk = level <= 2 ? 1 : rng.pick([1, 1, 2]);
    const d = level <= 2 ? rng.int(2, 3) : rng.int(2, 4);
    const p = rng.int(-2, 1);
    const q = p + d;
    const D = Poly.fromRoots([p, q], -kk);
    const quad = level >= 3 && rng.bool(0.4);
    const m = rng.int(-2, 2);
    const b = rng.int(-2, 3);
    const base = quad ? Poly.of(rng.pick([-2, -1, 1, 2].filter((v) => Math.abs(v) !== kk)), m, b) : Poly.of(m, b);
    const flip = rng.bool();
    let upper = flip ? base : base.add(D);
    let lower = flip ? base.sub(D) : base;
    const lowMin = rangeOn(fnOf(lower), p, q).min;
    const sh = -Math.floor(lowMin + 1e-6) + rng.int(0, forAxis ? 2 : 3);
    upper = upper.add(sh);
    lower = lower.add(sh);
    if (rangeOn(fnOf(upper), p, q).max > 16) continue;
    if (forAxis && rangeOn(fnOf(lower), p, q).max < 0.5) continue; // sin hueco no hay arandela
    return { p, q, upper, lower, D: upper.sub(lower) };
  }
  return { p: 0, q: 2, upper: Poly.of(2, 0), lower: Poly.of(1, 0, 0), D: Poly.of(-1, 2, 0) };
}

/* -------------------------------------------------------------------------- */
/*  Constructor común de la solución por arandelas                             */
/* -------------------------------------------------------------------------- */

interface WasherSpec {
  /** Variable de integración. */
  v: 'x' | 'y';
  pair: Pair;
  /** Posición del eje de giro (y = k si v = 'x'; x = k si v = 'y'). */
  k: number;
  /** El eje queda por debajo (o a la izquierda) de la región. */
  below: boolean;
  /** Enunciado (ya con LaTeX) de la región y del eje. */
  statement: string;
  variant: string;
  figure: GraphSpec;
  seconds: number;
  /** Texto del paso de intersección: qué curvas se igualan (LaTeX de cada lado). */
  curveTex: [string, string];
}

function washerProblem(sp: WasherSpec): Problem {
  const { v, pair, k, below } = sp;
  const { p, q, upper, lower, D } = pair;
  const far = below ? upper : lower; // curva más lejana del eje
  const near = below ? lower : upper;
  const R = below ? upper.sub(k) : Poly.constant(k).sub(lower);
  const rr = below ? lower.sub(k) : Poly.constant(k).sub(upper);
  const S = R.add(rr);
  const W = R.mul(R).sub(rr.mul(rr)); // R² − r² = (R − r)(R + r) = D · S
  const I = defInt(W, p, q);
  const F = W.integ();
  const Fq = F.eval(q);
  const Fp = F.eval(p);
  const diff = sp.curveTex[0] + ' = ' + sp.curveTex[1];
  const E = upper.sub(lower);
  const Ex = E.lead.toNumber();
  const axisName = v === 'x' ? (k === 0 ? 'el eje $x$' : `la recta $y = ${k}$`) : k === 0 ? 'el eje $y$' : `la recta $x = ${k}$`;
  const where = v === 'x' ? (below ? 'debajo' : 'encima') : below ? 'a la izquierda' : 'a la derecha';
  const farName = v === 'x' ? (below ? 'la curva de arriba' : 'la curva de abajo') : below ? 'la curva de la derecha' : 'la curva de la izquierda';
  const nearName = v === 'x' ? (below ? 'la de abajo' : 'la de arriba') : below ? 'la de la izquierda' : 'la de la derecha';
  const kRef = below ? (k === 0 ? '' : ` - ${fmt.paren(k)}`) : '';
  const Rtex = below
    ? k === 0
      ? far.toLatex(v)
      : r`\left( ${far.toLatex(v)} \right)${kRef}`
    : k === 0
      ? r`-\left( ${far.toLatex(v)} \right)`
      : r`${k} - \left( ${far.toLatex(v)} \right)`;
  const rtex = below
    ? k === 0
      ? near.toLatex(v)
      : r`\left( ${near.toLatex(v)} \right)${kRef}`
    : k === 0
      ? r`-\left( ${near.toLatex(v)} \right)`
      : r`${k} - \left( ${near.toLatex(v)} \right)`;
  const sumNote = r`(R - r)(R + r)`;
  const unitName = 'u³';
  void unitName;

  const steps: SolutionStep[] = [
    step(
      r`Las curvas se cortan donde sus expresiones son iguales: iguala, pasa todo a un lado y factoriza. Las soluciones son los límites de integración (valores de $${v}$).`,
      r`${diff} \;\Rightarrow\; ${E.toLatex(v)} = ${factoredTex(Ex, [p, q], v)} = 0`,
      { prompt: r`¿En qué valores de $${v}$ se cortan las curvas?`, answer: ans.set([p, q], { label: v }) },
    ),
    step(
      r`Cada rebanada, perpendicular al eje de giro, es una **arandela**: un disco con un hueco. El eje queda ${where} de la región, así que ${farName} es la más lejana al eje (radio exterior $R$) y ${nearName} es la más cercana (radio interior $r$). Cada radio es la distancia del eje a la curva.`,
      r`R(${v}) = ${Rtex} \qquad r(${v}) = ${rtex}`,
      { prompt: r`¿Cuál es, ya simplificado, el radio exterior $R(${v})$: la distancia entre ${axisName} y la curva más lejana?`, answer: ans.expr(R.toExpr(v), { form: 'expanded' }) },
    ),
    step(
      r`El área de la arandela es $\pi R^2 - \pi r^2 = \pi (R^2 - r^2)$. Suma las arandelas de $${v} = ${p}$ a $${v} = ${q}$.`,
      r`V = \pi ${intTex(r`\left[ \left( ${R.toLatex(v)} \right)^{2} - \left( ${rr.toLatex(v)} \right)^{2} \right]`, p, q, v)}`,
    ),
    step(
      r`Para no desarrollar dos cuadrados, usa la diferencia de cuadrados: $R^2 - r^2 = ${sumNote}$. Nota que $R - r$ es la diferencia entre las curvas (no depende del eje) y $R + r$ sí depende del eje.`,
      r`R - r = ${D.toLatex(v)}, \qquad R + r = ${S.toLatex(v)} \;\Rightarrow\; R^{2} - r^{2} = ${W.toLatex(v)}`,
      { prompt: r`Desarrolla $R^2 - r^2$ (el integrando, sin $\pi$).`, answer: ans.expr(W.toExpr(v), { form: 'expanded' }) },
    ),
    step(
      r`Integra término por término, evalúa en los límites y multiplica por $\pi$.`,
      r`V = \pi ${bracketTex(F.toLatex(v), p, q)} = \pi \left( ${fmt.num(Fq)} - ${fmt.paren(Fp)} \right) = ${texPi(I)}`,
    ),
    step(r`El volumen del sólido es $${texPi(I)}$ unidades cúbicas.`),
  ];

  return {
    variant: sp.variant,
    statement: sp.statement,
    figure: sp.figure,
    answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
    oracle: {
      kind: 'integral',
      f: `pi*((${R.toExpr(v)})^2 - (${rr.toExpr(v)})^2)`,
      var: v,
      a: p,
      b: q,
    },
    seconds: sp.seconds,
    hints: [
      r`Dibuja una rebanada perpendicular al eje: es un disco con hueco. El radio exterior $R$ y el interior $r$ se miden DESDE EL EJE DE GIRO hasta cada curva.`,
      r`$V = \pi \int_a^b \big( R^2 - r^2 \big)\,\dd ${v}$. Con $R^2 - r^2 = (R - r)(R + r)$ te ahorras desarrollar dos cuadrados.`,
    ],
    solution: steps,
  };
  void I;
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Región entre y = upper y y = lower con eje horizontal y = k. */
function horizontalFigure(pair: Pair, k: number, alt: string, labels = false): GraphSpec {
  const { p, q, upper, lower } = pair;
  const [lo, hi] = yWindow([fnOf(upper), fnOf(lower), () => k], p - 1, q + 1);
  return graph({
    x: [p - 1, q + 1],
    y: [lo, hi],
    fns: [
      { expr: upper.toExpr(), color: 'azul', label: labels ? 'f' : undefined, domain: [p, q] },
      { expr: lower.toExpr(), color: 'naranja', label: labels ? 'g' : undefined, domain: [p, q] },
    ],
    areas: [{ expr: upper.toExpr(), expr2: lower.toExpr(), from: p, to: q, color: 'verde' }],
    hlines: k === 0 ? undefined : [{ at: k, color: 'morado', label: r`y = ${k}` }],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: eje horizontal                                            */
/* -------------------------------------------------------------------------- */

/** Texto «las curvas y = A y y = B» con la mención de parábola/recta. */
function curvesText(c1: Poly, c2: Poly): string {
  const kind = (c: Poly) => (c.degree === 2 ? 'parábola' : 'recta');
  const k1 = kind(c1);
  const k2 = kind(c2);
  if (k1 === k2) {
    return k1 === 'parábola'
      ? r`las parábolas $y = ${c1.toLatex()}$ y $y = ${c2.toLatex()}$`
      : r`las rectas $y = ${c1.toLatex()}$ y $y = ${c2.toLatex()}$`;
  }
  const par = k1 === 'parábola' ? c1 : c2;
  const rec = k1 === 'parábola' ? c2 : c1;
  return r`la parábola $y = ${par.toLatex()}$ y la recta $y = ${rec.toLatex()}$`;
}

function ejeHorizontal(rng: Rng, level: Level, shifted: boolean): Problem {
  let pair: Pair;
  let k = 0;
  let below = true;
  if (!shifted && level === 1) {
    // Nivel 1: y = c x (arriba) y y = x² (abajo), de 0 a c.
    const c = rng.pick([1, 2, 3]);
    pair = { p: 0, q: c, upper: Poly.of(c, 0), lower: Poly.of(1, 0, 0), D: Poly.of(-1, c, 0) };
  } else {
    pair = washerPair(rng, level, !shifted);
    if (shifted) {
      below = rng.bool(0.65);
      const lm = Math.floor(rangeOn(fnOf(pair.lower), pair.p, pair.q).min + 1e-6);
      const um = Math.ceil(rangeOn(fnOf(pair.upper), pair.p, pair.q).max - 1e-6);
      for (let i = 0; i < 50; i++) {
        k = below ? lm - rng.int(1, 3) : um + rng.int(1, 3);
        if (k !== 0) break;
      }
      if (k === 0) k = below ? lm - 4 : um + 1;
    }
  }
  const { upper, lower } = pair;
  const upperFirst = rng.bool();
  const c1 = upperFirst ? upper : lower;
  const c2 = upperFirst ? lower : upper;
  const axis = k === 0 ? r`del eje $x$` : r`de la recta $y = ${k}$`;
  return washerProblem({
    v: 'x',
    pair,
    k,
    below,
    variant: shifted ? 'eje-desplazado' : 'eje-x',
    statement: r`Calcula el volumen del sólido que se genera al girar alrededor ${axis} la región limitada por ${curvesText(c1, c2)}. Escribe el valor exacto, en términos de $\pi$.`,
    figure: horizontalFigure(
      pair,
      k,
      `La región entre una curva azul y una curva naranja que se cortan en x igual a ${pair.p} y x igual a ${pair.q} está sombreada en verde.${k === 0 ? ' El eje de giro es el eje x.' : ` Una recta morada horizontal en y igual a ${k} marca el eje de giro.`}`,
    ),
    seconds: level === 1 ? 140 : level === 2 ? 200 : 260,
    curveTex: [c1.toLatex(), c2.toLatex()],
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: eje vertical                                                   */
/* -------------------------------------------------------------------------- */

/** A: y = s·x² y y = c·x alrededor del eje y; hay que despejar x en términos de y. */
function ejeYDespejando(rng: Rng, level: Level): Problem {
  const combos: [number, number][] = level === 1 ? [[1, 1], [1, 2]] : [[1, 2], [1, 3], [2, 2], [2, 4], [3, 3]];
  const [s, c] = rng.pick(combos);
  const xm = c / s; // intersección en x
  const Y = (c * c) / s; // y de la intersección
  const W = Poly.of(Frac.of(-1, c * c), Frac.of(1, s), 0); // (√(y/s))² − (y/c)² = y/s − y²/c²
  const I = defInt(W, 0, Y);
  const F = W.integ();
  const y0 = Frac.of(c * c, 4 * s); // valor de prueba
  const parX = Frac.of(c, 2 * s);
  const linX = Frac.of(c, 4 * s);
  const sx2 = s === 1 ? 'x^{2}' : `${s}x^{2}`;
  const sqrtTex = s === 1 ? r`\sqrt{y}` : r`\sqrt{\frac{y}{${s}}}`;
  const lineTex = c === 1 ? 'y' : r`\frac{y}{${c}}`;
  const sqrtExpr = s === 1 ? 'sqrt(y)' : `sqrt(y/${s})`;
  const lineExpr = c === 1 ? 'y' : `y/${c}`;
  const figure = graph({
    x: [-xm - 1, xm + 1],
    y: [-1, Y + 1],
    fns: [
      { expr: `${s}*x^2`, color: 'azul', domain: [0, xm] },
      { expr: `${c}*x`, color: 'naranja', domain: [0, xm] },
      { expr: `${s}*x^2`, color: 'azul', dashed: true, domain: [-xm, 0] },
      { expr: `${-c}*x`, color: 'naranja', dashed: true, domain: [-xm, 0] },
    ],
    areas: [{ expr: `${c}*x`, expr2: `${s}*x^2`, from: 0, to: xm, color: 'verde' }],
    alt: `La región entre una parábola azul y una recta naranja, que se cortan en el origen y en el punto ${xm} coma ${Y}, está sombreada en verde. A la izquierda del eje y se dibuja su reflejo punteado: la silueta del sólido que gira alrededor del eje y.`,
  });

  return {
    variant: 'eje-y',
    statement: r`Calcula el volumen del sólido que se genera al girar alrededor del eje $y$ la región limitada por la parábola $y = ${sx2}$ y la recta $y = ${c === 1 ? '' : c}x$. Escribe el valor exacto, en términos de $\pi$.`,
    figure,
    answer: ans.exact(exactPi(I), { unit: VOL_UNIT }),
    oracle: { kind: 'integral', f: `pi*((${sqrtExpr})^2 - (${lineExpr})^2)`, var: 'y', a: 0, b: Y },
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`Al girar alrededor del eje $y$ las rebanadas son horizontales: integra respecto a $y$ y escribe cada curva como $x$ en términos de $y$.`,
      r`Los radios se miden desde el eje $y$: el exterior $R$ es el $x$ de la curva más lejana (a la derecha) y el interior $r$ el de la más cercana. Los límites son valores de $y$.`,
    ],
    solution: [
      step(
        r`Las curvas se cortan en $x = 0$ y en $x = ${xm}$ (de $${sx2} = ${c === 1 ? '' : c}x$ sale $x(${s === 1 ? 'x' : `${s}x`} - ${c}) = 0$). Como se gira alrededor del eje $y$, las rebanadas son horizontales y los límites son valores de $y$: la recta vale $y = ${Y}$ en $x = ${xm}$.`,
        r`0 \le y \le ${Y}`,
        { prompt: r`¿Cuál es el límite superior de integración en $y$?`, answer: ans.num(Y) },
      ),
      step(
        r`Despeja $x$ en cada curva. A la altura $y = ${fmt.num(y0)}$ la parábola está en $x = ${fmt.num(parX)}$ y la recta en $x = ${fmt.num(linX)}$, así que la parábola es la más lejana del eje (radio exterior) y la recta la más cercana (radio interior).`,
        r`R(y) = ${sqrtTex} \qquad r(y) = ${lineTex}`,
        { prompt: r`Calcula $R(y)^2$ (el radio exterior al cuadrado, simplificado).`, answer: ans.expr(Poly.of(Frac.of(1, s), 0).toExpr('y')) },
      ),
      step(
        r`Plantea la suma de arandelas, $\pi (R^2 - r^2)$, de $y = 0$ a $y = ${Y}$. Al cuadrar, la raíz desaparece.`,
        r`V = \pi ${intTex(r`\left[ \left( ${sqrtTex} \right)^{2} - \left( ${lineTex} \right)^{2} \right]`, 0, Y, 'y')} = \pi ${intTex(bodyTex(W, 'y'), 0, Y, 'y')}`,
      ),
      step(
        r`Integra respecto a $y$, evalúa en los límites y multiplica por $\pi$.`,
        r`V = \pi ${bracketTex(F.toLatex('y'), 0, Y)} = ${texPi(I)}`,
      ),
      step(r`El volumen es $${texPi(I)}$ unidades cúbicas.`),
    ],
  };
}

/** B: x = y² y x = c·y alrededor del eje y o de una recta vertical x = k. */
function ejeYDesplazado(rng: Rng, level: Level): Problem {
  const c = rng.pick([1, 2, 3]);
  const left = rng.bool(0.6);
  const k = level === 2 ? 0 : left ? -rng.int(1, 3) : c * c + rng.int(1, 3);
  const below = k <= 0;
  const pair: Pair = {
    p: 0,
    q: c,
    upper: Poly.of(c, 0),
    lower: Poly.of(1, 0, 0),
    D: Poly.of(-1, c, 0),
  };
  const axis = k === 0 ? r`del eje $y$` : r`de la recta $x = ${k}$`;
  const lineX = c === 1 ? 'x' : `x/${c}`;
  const figure = graph({
    x: [Math.min(k, 0) - 1, Math.max(k, c * c) + 1],
    y: [-1, c + 1],
    fns: [
      { expr: 'sqrt(x)', color: 'azul', domain: [0, c * c] },
      { expr: lineX, color: 'naranja', domain: [0, c * c] },
    ],
    areas: [{ expr: 'sqrt(x)', expr2: lineX, from: 0, to: c * c, color: 'verde' }],
    vlines: k === 0 ? undefined : [{ at: k, color: 'morado', label: r`x = ${k}` }],
    alt: `La región entre la curva azul x igual a y al cuadrado y la recta naranja x igual a ${c === 1 ? '' : `${c} por `}y, que se cortan en el origen y en el punto ${c * c} coma ${c}, está sombreada en verde.${k === 0 ? ' El eje de giro es el eje y.' : ` Una recta morada vertical en x igual a ${k} marca el eje de giro.`}`,
  });

  return washerProblem({
    v: 'y',
    pair,
    k,
    below,
    variant: 'eje-y',
    statement: r`Calcula el volumen del sólido que se genera al girar alrededor ${axis} la región limitada por las curvas $x = y^{2}$ y $x = ${c === 1 ? '' : c}y$. Escribe el valor exacto, en términos de $\pi$.`,
    figure,
    seconds: level === 2 ? 200 : 260,
    curveTex: [r`${c === 1 ? '' : c}y`, r`y^{2}`],
  });
}

function ejeY(rng: Rng, level: Level): Problem {
  if (level === 1) return ejeYDespejando(rng, 1);
  if (level === 2) return rng.bool(0.6) ? ejeYDespejando(rng, 2) : ejeYDesplazado(rng, 2);
  return rng.bool(0.3) ? ejeYDespejando(rng, 3) : ejeYDesplazado(rng, 3);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear la integral (reconocer)                               */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const pair = washerPair(rng, level === 1 ? 2 : level, level === 1);
  const { p, q, upper, lower } = pair;
  let k = 0;
  let below = true;
  if (level >= 2) {
    below = rng.bool(0.6);
    const lm = Math.floor(rangeOn(fnOf(lower), p, q).min + 1e-6);
    const um = Math.ceil(rangeOn(fnOf(upper), p, q).max - 1e-6);
    for (let i = 0; i < 50; i++) {
      k = below ? lm - rng.int(1, 3) : um + rng.int(1, 3);
      if (k !== 0) break;
    }
    if (k === 0) k = below ? lm - 4 : um + 1;
  }
  const pre = r`\pi`;
  const body = (inner: string) => r`$\displaystyle ${pre} ${intTex(inner, p, q)}$`;
  let options: string[];
  let axisText: string;
  if (k === 0) {
    axisText = r`del eje $x$`;
    options = [
      body(r`\left( f(x)^{2} - g(x)^{2} \right)`),
      body(r`\left( f(x) - g(x) \right)^{2}`),
      body(r`\left( f(x)^{2} + g(x)^{2} \right)`),
      body(r`\left( f(x) - g(x) \right)`),
    ];
  } else if (below) {
    axisText = r`de la recta $y = ${k}$`;
    options = [
      body(r`\left[ \left( f(x) - ${fmt.paren(k)} \right)^{2} - \left( g(x) - ${fmt.paren(k)} \right)^{2} \right]`),
      body(r`\left( f(x)^{2} - g(x)^{2} \right)`),
      body(r`\left( f(x) - g(x) \right)^{2}`),
      body(r`\left[ \left( f(x) ${fmt.signed(k)} \right)^{2} - \left( g(x) ${fmt.signed(k)} \right)^{2} \right]`),
    ];
  } else {
    axisText = r`de la recta $y = ${k}$`;
    options = [
      body(r`\left[ \left( ${k} - g(x) \right)^{2} - \left( ${k} - f(x) \right)^{2} \right]`),
      body(r`\left( f(x)^{2} - g(x)^{2} \right)`),
      body(r`\left( f(x) - g(x) \right)^{2}`),
      body(r`\left[ \left( ${k} - f(x) \right)^{2} - \left( ${k} - g(x) \right)^{2} \right]`),
    ];
  }
  const explanation =
    k === 0
      ? r`Las otras opciones elevan al cuadrado la diferencia (en lugar de restar cuadrados), suman los cuadrados o no elevan al cuadrado.`
      : below
        ? r`Las otras opciones ignoran el desplazamiento del eje, elevan al cuadrado la diferencia $f - g$ o suman $k$ en lugar de restarlo (el radio es la distancia a la recta $y = ${k}$).`
        : r`Las otras opciones ignoran el desplazamiento del eje, elevan al cuadrado la diferencia $f - g$ o intercambian los radios (daría un volumen negativo).`;
  const figure = horizontalFigure(
    pair,
    k,
    `La región entre la curva azul f (arriba) y la curva naranja g (abajo), que se cortan en x igual a ${p} y x igual a ${q}, está sombreada en verde.${k === 0 ? '' : ` Una recta morada horizontal en y igual a ${k} marca el eje de giro.`}`,
    true,
  );

  return {
    variant: 'plantear',
    statement: r`La región limitada por $f(x) = ${upper.toLatex()}$ y $g(x) = ${lower.toLatex()}$ (con $f(x) \ge g(x)$ entre sus puntos de corte) gira alrededor ${axisText}. ¿Cuál integral da el volumen del sólido?`,
    figure,
    answer: ans.choice(options, 0),
    seconds: 90,
    hints: [
      r`Cada rebanada es una arandela: área $\pi R^2 - \pi r^2$. Los radios se miden desde el eje de giro hasta cada curva.`,
      k === 0
        ? r`Fíjate en que son DOS cuadrados que se restan, no el cuadrado de una resta.`
        : r`Calcula primero $R$ y $r$ como distancias a la recta del eje y luego elévalas al cuadrado.`,
    ],
    solution: [
      step(
        r`Los límites son los valores de $x$ donde se cortan las curvas: $x = ${p}$ y $x = ${q}$.`,
        r`x = ${p} \quad \text{y} \quad x = ${q}`,
        { prompt: r`¿Cuál es el límite superior de integración?`, answer: ans.num(q) },
      ),
      step(
        k === 0
          ? r`El eje de giro es el eje $x$ y queda debajo de la región: el radio exterior es $f(x)$ (la curva de arriba) y el interior es $g(x)$.`
          : below
            ? r`El eje $y = ${k}$ queda debajo de la región. El radio exterior es la distancia a la curva más lejana, $f(x)$: $R = f(x) - ${fmt.paren(k)}$; el interior es $r = g(x) - ${fmt.paren(k)}$.`
            : r`El eje $y = ${k}$ queda encima de la región. La curva más lejana del eje es la de abajo, $g(x)$: $R = ${k} - g(x)$; la más cercana es $f(x)$: $r = ${k} - f(x)$.`,
        k === 0 ? r`R = f(x), \quad r = g(x)` : below ? r`R = f(x) - ${fmt.paren(k)}, \quad r = g(x) - ${fmt.paren(k)}` : r`R = ${k} - g(x), \quad r = ${k} - f(x)`,
      ),
      step(
        r`Plantea $\pi \int (R^2 - r^2)\,\dd x$. ${explanation}`,
        r`V = ${pre} ${intTex(
          k === 0
            ? r`\left( f(x)^{2} - g(x)^{2} \right)`
            : below
              ? r`\left[ \left( f(x) - ${fmt.paren(k)} \right)^{2} - \left( g(x) - ${fmt.paren(k)} \right)^{2} \right]`
              : r`\left[ \left( ${k} - g(x) \right)^{2} - \left( ${k} - f(x) \right)^{2} \right]`,
          p,
          q,
        )}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/volumen-arandelas',

  lesson: {
    intro: r`Cuando la región que giras no toca al eje de giro, el sólido tiene un hueco y cada rebanada es una **arandela**: un disco al que le quitaste un disco interior. Su área es $\pi R^2 - \pi r^2$, con $R$ el radio exterior y $r$ el interior, y el volumen es $V = \pi \int \big( R^2 - r^2 \big)\,\dd x$. Si el eje no es uno de los ejes coordenados, los radios se miden desde la recta del eje.`,

    visual: {
      text: r`La región \verde{verde} queda entre la recta \azul{$y = 2x$} (arriba) y la parábola \naranja{$y = x^2$} (abajo), de $x = 0$ a $x = 2$. Al girarla alrededor del eje $x$, la rebanada en $x = 1$ es una arandela: el radio exterior $R = 2$ llega hasta la curva \azul{azul} y el radio interior $r = 1$ llega hasta la \naranja{naranja} (el segmento \rojo{rojo} es el hueco, de $0$ a $1$).

$$V = \pi \int_0^2 \Big( \big( \azul{2x} \big)^2 - \big( \naranja{x^2} \big)^2 \Big)\,\dd x = \pi \int_0^2 \big( 4x^2 - x^4 \big)\,\dd x = \frac{64\pi}{15}$$

En la segunda figura el eje de giro es la recta \morado{$y = -1$}. Los radios se miden desde esa recta: $R = 2x - (-1) = 2x + 1$ y $r = x^2 - (-1) = x^2 + 1$. El volumen cambia a $\frac{104\pi}{15}$, porque el sólido es más grande.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 2.5],
            y: [-0.5, 4.5],
            fns: [
              { expr: '2x', color: 'azul', domain: [0, 2] },
              { expr: 'x^2', color: 'naranja', domain: [0, 2] },
            ],
            areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'verde' }],
            segments: [
              { from: [1, 0], to: [1, 1], color: 'rojo', label: r`r = 1` },
              { from: [1, 1], to: [1, 2], color: 'verde' },
            ],
            points: [
              { x: 1, y: 1, color: 'naranja' },
              { x: 1, y: 2, color: 'azul' },
            ],
            alt: `La región verde entre la recta azul y igual a dos x y la parábola naranja y igual a x al cuadrado, de x igual a cero a dos. En x igual a uno, un segmento rojo vertical va del eje x hasta la parábola, de longitud uno, y otro verde sigue hasta la recta, hasta la altura dos.`,
          }),
          caption: r`Eje $x$: en $x = 1$, \azul{$R = 2$} (hasta la recta) y \naranja{$r = 1$} (hasta la parábola); el hueco de la arandela mide $1$.`,
        },
        {
          figure: graph({
            x: [-0.5, 2.5],
            y: [-1.5, 4.5],
            fns: [
              { expr: '2x', color: 'azul', domain: [0, 2] },
              { expr: 'x^2', color: 'naranja', domain: [0, 2] },
            ],
            areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'verde' }],
            hlines: [{ at: -1, color: 'morado', label: r`y = -1` }],
            segments: [
              { from: [1, -1], to: [1, 1], color: 'rojo', label: r`r = 2` },
              { from: [1, 1], to: [1, 2], color: 'verde' },
            ],
            alt: `La misma región verde con una recta morada horizontal en y igual a menos uno como eje de giro. En x igual a uno, un segmento rojo va de la recta morada hasta la parábola, de longitud dos, y uno verde sigue hasta la recta azul, hasta una longitud total de tres.`,
          }),
          caption: r`Eje $y = -1$: en $x = 1$, \azul{$R = 2x + 1 = 3$} y \naranja{$r = x^2 + 1 = 2$}. Cada radio se mide desde la recta del eje.`,
        },
      ],
    },

    auditory: {
      script:
        'Si giras una región que no toca el eje de giro, el sólido que se forma tiene un hueco por dentro, como una rosca o una arandela de metal. Cada rebanada ya no es un disco completo: es un disco grande al que le quitas un disco pequeño. ' +
        'El disco grande tiene el radio exterior, que llega hasta la curva más lejana del eje. El disco pequeño tiene el radio interior, que llega hasta la curva más cercana. El área de la arandela es pi por el radio exterior al cuadrado, menos pi por el radio interior al cuadrado. ' +
        'Atención: son dos cuadrados que se restan, no el cuadrado de una resta. Y si el eje de giro es una recta distinta de los ejes, como la recta ye igual a menos uno, los radios se miden desde esa recta: la distancia de la recta a la curva. ' +
        'Después integras, y listo.',
      mnemonic: 'Arandela: pi por exterior al cuadrado menos interior al cuadrado, radios medidos desde el eje.',
      selfTalk: '¿Cómo calculas el radio exterior y el interior cuando el eje de giro no es el eje equis?',
    },

    reading: {
      text: r`**Definición.** Sean $R(x) \ge r(x) \ge 0$ continuas en $[a, b]$ los radios exterior e interior, medidos desde el eje de giro. El sólido que se obtiene al girar la región entre ambas curvas tiene volumen

$$V = \pi \int_a^b \Big( \big[ R(x) \big]^2 - \big[ r(x) \big]^2 \Big)\,\dd x .$$

Si el giro es alrededor de una recta vertical y la región se describe con $x$ en términos de $y$, se usa $\dd y$ con radios $R(y)$ y $r(y)$.

**Radios con un eje desplazado.** Sea $f(x) \ge g(x)$ en $[a, b]$.

- Eje $y = k$ por debajo de la región ($k \le g$): $R = f(x) - k$ y $r = g(x) - k$.
- Eje $y = k$ por encima de la región ($k \ge f$): $R = k - g(x)$ y $r = k - f(x)$.
- Las mismas reglas valen para un eje vertical $x = k$ con $f$ y $g$ en términos de $y$ (derecha e izquierda en lugar de arriba y abajo).

**Procedimiento.**

1. Dibuja la región y el eje; halla los puntos de corte para los límites.
2. Decide qué curva queda más lejos del eje (radio exterior) y cuál más cerca (interior), y escribe $R$ y $r$ como distancias al eje.
3. Plantea $\pi \int (R^2 - r^2)$. Puedes usar $R^2 - r^2 = (R - r)(R + r)$.
4. Integra, evalúa y deja el resultado en términos de $\pi$.

**Notas.**

- $R^2 - r^2 \ne (R - r)^2$: no es el cuadrado de la diferencia.
- Si el eje pasa por dentro de la región, el método cambia (hay que reflejar una parte); aquí el eje siempre queda fuera.`,
      terms: [
        { term: 'Arandela', def: r`Disco con un hueco circular concéntrico, de área $\pi R^2 - \pi r^2$.` },
        { term: 'Radio exterior e interior', def: r`Distancias del eje de giro a la curva más lejana ($R$) y a la más cercana ($r$).` },
      ],
    },

    kinesthetic: {
      activity: r`La región entre \azul{$y = 2x$} y \naranja{$y = x^2$} (de $x = 0$ a $x = 2$) gira alrededor de la recta \morado{$y = k$}. Mueve el deslizador $k$ de $0$ hacia $-3$ (el eje se aleja de la región). **Predice** antes: ¿el volumen aumenta o disminuye? Luego: 1) anota el volumen para $k = 0$, $k = -1$ y $k = -2$; 2) ¿cuánto aumenta el volumen cada vez que bajas el eje una unidad? 3) Compara ese aumento con el área de la región, que vale $\frac{4}{3}$: ¿qué relación hay? Mira también cómo cambian $R$ y $r$ en $x = 1$ mientras el ancho del anillo, $R - r$, no cambia.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -3, max: 0, step: 0.5, value: -1 }],
        graph: graph({
          x: [-0.5, 2.5],
          y: [-3.5, 4.5],
          fns: [
            { expr: '2x', color: 'azul', domain: [0, 2] },
            { expr: 'x^2', color: 'naranja', domain: [0, 2] },
          ],
          areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'verde' }],
          hlines: [{ at: 'k', color: 'morado' }],
          segments: [
            { from: [1, 'k'], to: [1, 1], color: 'rojo' },
            { from: [1, 1], to: [1, 2], color: 'verde' },
          ],
          alt: `La región verde entre la recta azul y igual a dos x y la parábola naranja y igual a x al cuadrado, con una recta morada horizontal en y igual a k como eje de giro, y en x igual a uno un segmento rojo del eje a la parábola y uno verde de la parábola a la recta.`,
        }),
        readouts: [
          { label: r`Radio exterior en $x = 1$: $R = 2 - k$`, expr: '2 - k', decimals: 1 },
          { label: r`Radio interior en $x = 1$: $r = 1 - k$`, expr: '1 - k', decimals: 1 },
          { label: r`Volumen $V = \pi \left( \frac{64}{15} - \frac{8k}{3} \right)$`, expr: 'pi*(64/15 - 8*k/3)', decimals: 2 },
        ],
        prompt: r`El segmento \rojo{rojo} es el radio interior; sumado al verde da el radio exterior. Mueve $k$ y observa el volumen.`,
      },
    },

    formulas: [
      r`V = \pi \int_{a}^{b} \Big( R^{2} - r^{2} \Big)\,\dd x`,
      r`y = k \text{ debajo: } R = f - k,\; r = g - k \qquad y = k \text{ encima: } R = k - g,\; r = k - f`,
      r`R^{2} - r^{2} = (R - r)(R + r)`,
    ],

    mistakes: [
      {
        wrong: r`$V = \pi \int_0^2 \big( 2x - x^2 \big)^2\,\dd x$`,
        right: r`$V = \pi \int_0^2 \Big( (2x)^2 - (x^2)^2 \Big)\,\dd x$`,
        why: r`El volumen se obtiene restando los volúmenes de dos discos, no elevando al cuadrado la diferencia de las curvas. $R^2 - r^2$ no es $(R - r)^2$.`,
      },
      {
        wrong: r`Con el eje $y = -1$ usar $R = 2x$ y $r = x^2$ (sin cambiar nada)`,
        right: r`$R = 2x - (-1) = 2x + 1$ y $r = x^2 - (-1) = x^2 + 1$`,
        why: r`Los radios son distancias desde la recta del eje, no desde el eje $x$. Al restar un número negativo el signo cambia; escribe $(-1)$ entre paréntesis.`,
      },
      {
        wrong: r`Con un eje $y = 5$ por encima de la región usar $R = f(x) - 5$ y $r = g(x) - 5$`,
        right: r`$R = 5 - g(x)$ y $r = 5 - f(x)$`,
        why: r`Si el eje está arriba, la curva más lejana es la de abajo ($g$), no la de arriba. Dibuja el eje y mide cada radio desde él; así $R \ge r$ y el volumen no sale negativo.`,
      },
    ],

    realWorld: r`Las arandelas, los tubos, los anillos y las piezas torneadas huecas son sólidos de revolución con hueco: su volumen de material se calcula restando el hueco. También sirve para el volumen de un recipiente de pared gruesa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['eje-x', 'eje-y', 'plantear'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'eje-desplazado':
        return ejeHorizontal(rng, level, true);
      case 'eje-y':
        return ejeY(rng, level);
      case 'plantear':
        return plantear(rng, level);
      default:
        return ejeHorizontal(rng, level, false);
    }
  },
});
