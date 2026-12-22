/**
 * Cambiar el orden de integración en una integral iterada.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { iteratedTex, other, type Var } from './_integrales-multiples-a';

const VARIANTS = ['nuevos-limites', 'elegir-integral', 'evaluar'] as const;
type Variant = (typeof VARIANTS)[number];

/** Un límite: LaTeX y sintaxis del motor. */
interface Side {
  tex: string;
  expr: string;
}
const n = (v: number): Side => ({ tex: `${v}`, expr: `${v}` });
const s = (tex: string, expr: string): Side => ({ tex, expr });

/** Límites de una integral iterada: exterior de `a` a `b`, interior de `lo` a `hi`. */
interface Form {
  outer: Var;
  a: Side;
  b: Side;
  lo: Side;
  hi: Side;
}

const formTex = (f: Form, integrand = 'f(x,y)'): string =>
  iteratedTex(integrand, f.outer, f.a.tex, f.b.tex, f.lo.tex, f.hi.tex);

/** Una región descrita en los dos órdenes, con los errores típicos de cada dirección. */
interface Pair {
  dydx: Form;
  dxdy: Form;
  /** Errores al escribir el orden dx dy / dy dx: la región complementaria y no despejar. */
  wrongDxdy: Form[];
  wrongDydx: Form[];
  /** Figura de la región (ejes x, y). */
  fig: GraphSpec;
  /** Fronteras como ecuaciones de y y como ecuaciones de x. */
  asY: string;
  asX: string;
}

function areaFig(lo: string, hi: string, to: number, top: number, toExpr: string | number = to): GraphSpec {
  const m = Math.max(0.4, to * 0.18);
  const my = Math.max(0.4, top * 0.15);
  return graph({
    x: [-m, to + m],
    y: [-my, top + my],
    areas: [{ expr: hi, expr2: lo, from: 0, to: toExpr, color: 'azul' }],
    fns: [
      { expr: lo, color: 'rojo', domain: [0, to] },
      { expr: hi, color: 'azul', domain: [0, to] },
    ],
    alt: 'Región sombreada de azul entre una frontera inferior roja y una frontera superior azul, que empieza en el eje y.',
  });
}

type Kind = 'sobre-recta' | 'bajo-recta' | 'sobre-parabola' | 'bajo-parabola' | 'recta-parabola' | 'exponencial';

function makePair(kind: Kind, a: number, m: number): Pair {
  const y: Var = 'y';
  const x: Var = 'x';
  const f = (outer: Var, lo: Side, hi: Side, from: Side, to: Side): Form => ({ outer, a: from, b: to, lo, hi });
  if (kind === 'sobre-recta' || kind === 'bajo-recta') {
    const top = m * a;
    const mx = s(fmt.coef(m, 'x'), ex.coef(m, 'x'));
    const ym = m === 1 ? s('y', 'y') : s(r`\frac{y}{${m}}`, `y/${m}`);
    const my = s(fmt.coef(m, 'y'), ex.coef(m, 'y'));
    if (kind === 'sobre-recta') {
      return {
        dydx: f(x, mx, n(top), n(0), n(a)),
        dxdy: f(y, n(0), ym, n(0), n(top)),
        wrongDxdy: [f(y, ym, n(a), n(0), n(top)), f(y, n(0), my, n(0), n(top))],
        wrongDydx: [f(x, n(0), mx, n(0), n(a)), f(x, ym.expr === 'y' ? n(0) : s(r`\frac{x}{${m}}`, `x/${m}`), n(top), n(0), n(a))],
        fig: areaFig(mx.expr, `${top}`, a, top),
        asY: r`y = ${mx.tex},\ y = ${top},\ x = 0`,
        asX: r`x = ${ym.tex},\ x = 0,\ y = ${top}`,
      };
    }
    return {
      dydx: f(x, n(0), mx, n(0), n(a)),
      dxdy: f(y, ym, n(a), n(0), n(top)),
      wrongDxdy: [f(y, n(0), ym, n(0), n(top)), f(y, my, n(a), n(0), n(top))],
      wrongDydx: [f(x, mx, n(top), n(0), n(a)), f(x, n(0), m === 1 ? mx : s(r`\frac{x}{${m}}`, `x/${m}`), n(0), n(a))],
      fig: areaFig('0', mx.expr, a, top),
      asY: r`y = 0,\ y = ${mx.tex},\ x = ${a}`,
      asX: r`x = ${ym.tex},\ x = ${a},\ y = 0`,
    };
  }
  if (kind === 'sobre-parabola' || kind === 'bajo-parabola') {
    const top = a * a;
    const sq = s(r`x^{2}`, 'x^2');
    const root = s(r`\sqrt{y}`, 'sqrt(y)');
    const ysq = s(r`y^{2}`, 'y^2');
    const rootX = s(r`\sqrt{x}`, 'sqrt(x)');
    if (kind === 'sobre-parabola') {
      return {
        dydx: f(x, sq, n(top), n(0), n(a)),
        dxdy: f(y, n(0), root, n(0), n(top)),
        wrongDxdy: [f(y, root, n(a), n(0), n(top)), f(y, n(0), ysq, n(0), n(top))],
        wrongDydx: [f(x, n(0), sq, n(0), n(a)), f(x, rootX, n(top), n(0), n(a))],
        fig: areaFig('x^2', `${top}`, a, top),
        asY: r`y = x^{2},\ y = ${top},\ x = 0`,
        asX: r`x = \sqrt{y},\ x = 0,\ y = ${top}`,
      };
    }
    return {
      dydx: f(x, n(0), sq, n(0), n(a)),
      dxdy: f(y, root, n(a), n(0), n(top)),
      wrongDxdy: [f(y, n(0), root, n(0), n(top)), f(y, ysq, n(a), n(0), n(top))],
      wrongDydx: [f(x, sq, n(top), n(0), n(a)), f(x, n(0), rootX, n(0), n(a))],
      fig: areaFig('0', 'x^2', a, top),
      asY: r`y = 0,\ y = x^{2},\ x = ${a}`,
      asX: r`x = \sqrt{y},\ x = ${a},\ y = 0`,
    };
  }
  if (kind === 'recta-parabola') {
    // x² ≤ y ≤ a x
    const top = a * a;
    const sq = s(r`x^{2}`, 'x^2');
    const line = s(fmt.coef(a, 'x'), ex.coef(a, 'x'));
    const root = s(r`\sqrt{y}`, 'sqrt(y)');
    const ya = a === 1 ? s('y', 'y') : s(r`\frac{y}{${a}}`, `y/${a}`);
    return {
      dydx: f(x, sq, line, n(0), n(a)),
      dxdy: f(y, ya, root, n(0), n(top)),
      wrongDxdy: [f(y, root, ya, n(0), n(top)), f(y, s(fmt.coef(a, 'y'), ex.coef(a, 'y')), s(r`y^{2}`, 'y^2'), n(0), n(top))],
      wrongDydx: [f(x, line, sq, n(0), n(a)), f(x, a === 1 ? sq : s(r`\frac{x}{${a}}`, `x/${a}`), s(r`\sqrt{x}`, 'sqrt(x)'), n(0), n(a))],
      fig: areaFig('x^2', line.expr, a, top),
      asY: r`y = x^{2},\ y = ${line.tex}`,
      asX: r`x = \sqrt{y},\ x = ${ya.tex}`,
    };
  }
  // e^x ≤ y ≤ a, 0 ≤ x ≤ ln a
  const ln = s(r`\ln ${a}`, `ln(${a})`);
  const exp = s('e^{x}', 'e^x');
  const lny = s(r`\ln y`, 'ln(y)');
  return {
    dydx: f(x, exp, n(a), n(0), ln),
    dxdy: f(y, n(0), lny, n(1), n(a)),
    wrongDxdy: [f(y, lny, ln, n(1), n(a)), f(y, n(0), s('e^{y}', 'e^y'), n(1), n(a))],
    wrongDydx: [f(x, n(0), exp, n(0), ln), f(x, lny.expr === 'ln(y)' ? s(r`\ln x`, 'ln(x)') : exp, n(a), n(0), ln)],
    fig: areaFig('e^x', `${a}`, Math.log(a), a, `ln(${a})`),
    asY: r`y = e^{x},\ y = ${a},\ x = 0`,
    asX: r`x = \ln y,\ x = 0,\ y = ${a}`,
  };
}

function randomPair(rng: Rng, level: Level, minM: number): { pair: Pair; kind: Kind } {
  const kind: Kind =
    level === 1
      ? rng.pick<Kind>(['sobre-recta', 'bajo-recta'])
      : level === 2
        ? rng.pick<Kind>(['sobre-parabola', 'bajo-parabola'])
        : rng.pick<Kind>(['recta-parabola', 'exponencial']);
  const a =
    kind === 'exponencial' ? rng.int(2, 9) : kind === 'recta-parabola' ? rng.int(2, 6) : level === 1 ? rng.int(1, 5) : rng.int(2, 7);
  const m = level === 1 ? rng.int(minM, 4) : 1;
  return { pair: makePair(kind, a, m), kind };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: escribir los nuevos límites                                    */
/* -------------------------------------------------------------------------- */

const constSpec = (v: Side) => (/ln/.test(v.expr) ? ans.exact(v.expr) : ans.num(Number(v.expr)));

function exprSpec(v: Side, variable: Var) {
  const domain = /ln\(y\)|ln\(x\)/.test(v.expr)
    ? { [variable]: [1.1, 6] as [number, number] }
    : /sqrt/.test(v.expr)
      ? { [variable]: [0.2, 6] as [number, number] }
      : undefined;
  return ans.expr(v.expr, { vars: [variable], domain });
}

function nuevosLimites(rng: Rng, level: Level): Problem {
  const { pair } = randomPair(rng, level, 1);
  const toDxdy = rng.bool(0.65);
  const from = toDxdy ? pair.dydx : pair.dxdy;
  const to = toDxdy ? pair.dxdy : pair.dydx;
  const u = to.outer;
  const v = other(u);
  const order = r`d${v}\,d${u}`;
  return {
    variant: 'nuevos-limites',
    statement: r`Cambia el orden de integración: $$${formTex(from)} = \int_{A}^{B}\int_{g_1}^{g_2} f(x,y)\,${order}$$ Escribe los cuatro límites nuevos.`,
    answer: ans.multi([
      [r`$g_1$ (límite inferior interior, depende de $${u}$)`, exprSpec(to.lo, u)],
      [r`$g_2$ (límite superior interior, depende de $${u}$)`, exprSpec(to.hi, u)],
      [r`$A$ (límite inferior exterior)`, constSpec(to.a)],
      [r`$B$ (límite superior exterior)`, constSpec(to.b)],
    ]),
    traps: [
      { answer: [to.hi.expr, to.lo.expr, to.a.expr, to.b.expr], message: r`Los límites interiores quedaron al revés: primero va la frontera ${u === 'y' ? 'izquierda' : 'inferior'}.` },
    ],
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Primero dibuja la región que describen los límites originales. No basta con intercambiarlos.`,
      r`En el orden $${order}$ traza un segmento ${u === 'y' ? 'horizontal' : 'vertical'}: ¿en qué curva entra y en cuál sale? Despeja $${v}$ si hace falta.`,
    ],
    solution: [
      step(
        r`Lee la región en los límites originales: $${from.outer}$ va de $${from.a.tex}$ a $${from.b.tex}$ y $${other(from.outer)}$ va de $${from.lo.tex}$ a $${from.hi.tex}$. Dibújala.`,
        r`${from.lo.tex} \le ${other(from.outer)} \le ${from.hi.tex}, \quad ${from.a.tex} \le ${from.outer} \le ${from.b.tex}`,
        undefined,
        pair.fig,
      ),
      step(r`Escribe las mismas fronteras despejando $${v}$, porque ahora $${v}$ es la variable interior.`, u === 'y' ? pair.asX : pair.asY),
      step(
        r`Traza un segmento ${u === 'y' ? 'horizontal: entra por la izquierda y sale por la derecha' : 'vertical: entra por abajo y sale por arriba'}.`,
        r`${to.lo.tex} \le ${v} \le ${to.hi.tex}`,
        { prompt: r`¿Cuál es el límite ${u === 'y' ? 'derecho' : 'superior'} $g_2(${u})$?`, answer: exprSpec(to.hi, u) },
      ),
      step(r`Los límites exteriores son el menor y el mayor valor de $${u}$ en toda la región.`, formTex(to)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: elegir la integral con el orden cambiado                       */
/* -------------------------------------------------------------------------- */

function elegirIntegral(rng: Rng, level: Level): Problem {
  const { pair } = randomPair(rng, level, 2);
  const toDxdy = rng.bool(0.6);
  const from = toDxdy ? pair.dydx : pair.dxdy;
  const to = toDxdy ? pair.dxdy : pair.dydx;
  const wrong = toDxdy ? pair.wrongDxdy : pair.wrongDydx;
  // Error clásico: intercambiar las integrales tal cual, con límites variables afuera.
  const swapped: Form = { outer: to.outer, a: from.lo, b: from.hi, lo: from.a, hi: from.b };
  const opt = (f: Form): string => `$\\displaystyle ${formTex(f)}$`;
  return {
    variant: 'elegir-integral',
    statement: r`¿Cuál integral es igual a $\displaystyle ${formTex(from)}$ para toda función continua $f$?`,
    answer: ans.choiceFrom(opt(to), [opt(wrong[0]!), opt(swapped), opt(wrong[1]!)]),
    seconds: level === 1 ? 60 : level === 2 ? 80 : 110,
    hints: [
      r`Dibuja la región original y descríbela otra vez con el otro tipo de segmento.`,
      r`Descarta primero las opciones cuyos límites de afuera no sean números. Luego prueba un punto de la región en las demás.`,
    ],
    solution: [
      step(r`Los límites originales dicen que $${from.lo.tex} \le ${other(from.outer)} \le ${from.hi.tex}$ con $${from.a.tex} \le ${from.outer} \le ${from.b.tex}$.`, formTex(from), undefined, pair.fig),
      step(r`Despeja las fronteras para la nueva variable interior, $${other(to.outer)}$.`, to.outer === 'y' ? pair.asX : pair.asY),
      step(r`Recorre la región con segmentos ${to.outer === 'y' ? 'horizontales' : 'verticales'}: así obtienes los límites interiores; los exteriores son constantes.`, formTex(to)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar integrales que obligan a cambiar el orden              */
/* -------------------------------------------------------------------------- */

interface Hard {
  from: Form;
  to: Form;
  integrand: string;
  expr: string;
  /** Resultado de la integral interior ya cambiada. */
  inner: { tex: string; expr: string };
  value: { tex: string; expr: string };
  /** Antiderivada exterior evaluada. */
  outerTex: string;
  sub: string;
  fig: GraphSpec;
}

/** q · cuerpo, con q fracción positiva. */
function scaled(q: Frac, tex: string, expr: string): { tex: string; expr: string } {
  if (q.equals(1)) return { tex, expr };
  return { tex: r`${fmt.num(q)}\left(${tex}\right)`, expr: `(${q.toExpr()})*(${expr})` };
}

function hard(rng: Rng, level: Level): Hard {
  const kind =
    level === 1
      ? rng.pick(['exp-cuadrado', 'sen-cuadrado'])
      : level === 2
        ? rng.pick(['exp-cuadrado', 'sen-cuadrado', 'exp-cubo', 'sen-cubo'])
        : rng.pick(['exp-cubo', 'sen-cubo', 'raiz-cubo', 'x-exp']);
  const c = rng.int(1, 8);

  if (kind === 'exp-cuadrado' || kind === 'sen-cuadrado') {
    // La variable de la exponencial es `w`; la otra es `z`.
    const w: Var = rng.bool() ? 'y' : 'x';
    const z = other(w);
    const a = rng.int(1, level === 1 ? 3 : 2);
    const isExp = kind === 'exp-cuadrado';
    const integrand = fmt.coef(c, isExp ? `e^{${w}^{2}}` : r`\sen(${w}^{2})`);
    const expr = `${c}*${isExp ? `e^(${w}^2)` : `sin(${w}^2)`}`;
    const from: Form = { outer: z, a: n(0), b: n(a), lo: s(z, z), hi: n(a) };
    const to: Form = { outer: w, a: n(0), b: n(a), lo: n(0), hi: s(w, w) };
    const N = a * a;
    const q = Frac.of(c, 2);
    const value = isExp
      ? scaled(q, `${N === 1 ? 'e' : `e^{${N}}`} - 1`, `${N === 1 ? 'e' : `e^${N}`} - 1`)
      : scaled(q, r`1 - \cos ${N}`, `1 - cos(${N})`);
    return {
      from,
      to,
      integrand,
      expr,
      inner: { tex: fmt.coef(c, isExp ? `${w}\\,e^{${w}^{2}}` : r`${w}\,\sen(${w}^{2})`), expr: `${c}*${w}*${isExp ? `e^(${w}^2)` : `sin(${w}^2)`}` },
      value,
      outerTex: r`\left[${fmt.coef(isExp ? q : q.neg(), isExp ? `e^{${w}^{2}}` : r`\cos(${w}^{2})`)}\right]_{0}^{${a}}`,
      sub: r`u = ${w}^{2},\quad du = 2${w}\,d${w}`,
      fig: w === 'y' ? areaFig('x', `${a}`, a, a) : areaFig('0', 'x', a, a),
    };
  }

  if (kind === 'x-exp') {
    // ∫₀^a ∫_{x²}^{a²} x·e^{y²} dy dx con a = 1 o √2 sería feo: se usa a = 1.
    const k = rng.int(1, 12);
    const from: Form = { outer: 'x', a: n(0), b: n(1), lo: s('x^{2}', 'x^2'), hi: n(1) };
    const to: Form = { outer: 'y', a: n(0), b: n(1), lo: n(0), hi: s(r`\sqrt{y}`, 'sqrt(y)') };
    return {
      from,
      to,
      integrand: fmt.coef(k, r`x\,e^{y^{2}}`),
      expr: `${k}*x*e^(y^2)`,
      inner: { tex: fmt.coef(Frac.of(k, 2), r`y\,e^{y^{2}}`), expr: `${Frac.of(k, 2).toExpr()}*y*e^(y^2)` },
      value: scaled(Frac.of(k, 4), 'e - 1', 'e - 1'),
      outerTex: r`\left[${fmt.coef(Frac.of(k, 4), 'e^{y^{2}}')}\right]_{0}^{1}`,
      sub: r`u = y^{2},\quad du = 2y\,dy`,
      fig: areaFig('x^2', '1', 1, 1),
    };
  }

  // Integrandos con el cubo de una variable: región limitada por una parábola.
  const w: Var = rng.bool() ? 'x' : 'y';
  const z = other(w);
  const a = kind === 'raiz-cubo' ? 2 : rng.int(1, 2);
  const from: Form = { outer: z, a: n(0), b: n(a * a), lo: s(r`\sqrt{${z}}`, `sqrt(${z})`), hi: n(a) };
  const to: Form = { outer: w, a: n(0), b: n(a), lo: n(0), hi: s(`${w}^{2}`, `${w}^2`) };
  const fig = w === 'x' ? areaFig('0', 'x^2', a, a * a) : areaFig('x^2', `${a * a}`, a, a * a);
  const N = a ** 3;
  if (kind === 'raiz-cubo') {
    // c·√(w³+1): el resultado es (2c/9)(27 − 1) = 52c/9.
    const value = Frac.of(52 * c, 9);
    return {
      from,
      to,
      integrand: fmt.coef(c, r`\sqrt{${w}^{3} + 1}`),
      expr: `${c}*sqrt(${w}^3 + 1)`,
      inner: { tex: fmt.coef(c, r`${w}^{2}\sqrt{${w}^{3} + 1}`), expr: `${c}*${w}^2*sqrt(${w}^3 + 1)` },
      value: { tex: fmt.num(value), expr: value.toExpr() },
      outerTex: r`\left[${fmt.coef(Frac.of(2 * c, 9), r`\left(${w}^{3} + 1\right)^{3/2}`)}\right]_{0}^{2}`,
      sub: r`u = ${w}^{3} + 1,\quad du = 3${w}^{2}\,d${w}`,
      fig,
    };
  }
  const isExp = kind === 'exp-cubo';
  const q = Frac.of(c, 3);
  return {
    from,
    to,
    integrand: fmt.coef(c, isExp ? `e^{${w}^{3}}` : r`\sen(${w}^{3})`),
    expr: `${c}*${isExp ? `e^(${w}^3)` : `sin(${w}^3)`}`,
    inner: { tex: fmt.coef(c, isExp ? `${w}^{2}e^{${w}^{3}}` : r`${w}^{2}\sen(${w}^{3})`), expr: `${c}*${w}^2*${isExp ? `e^(${w}^3)` : `sin(${w}^3)`}` },
    value: isExp ? scaled(q, `${N === 1 ? 'e' : `e^{${N}}`} - 1`, `${N === 1 ? 'e' : `e^${N}`} - 1`) : scaled(q, r`1 - \cos ${N}`, `1 - cos(${N})`),
    outerTex: r`\left[${fmt.coef(isExp ? q : q.neg(), isExp ? `e^{${w}^{3}}` : r`\cos(${w}^{3})`)}\right]_{0}^{${a}}`,
    sub: r`u = ${w}^{3},\quad du = 3${w}^{2}\,d${w}`,
    fig,
  };
}

function evaluar(rng: Rng, level: Level): Problem {
  const h = hard(rng, level);
  const u = h.to.outer;
  const v = other(u);
  const exact = /e|cos|sin/.test(h.value.expr);
  return {
    variant: 'evaluar',
    statement: r`Calcula $$${formTex(h.from, h.integrand)}$$ En el orden dado no se puede integrar con funciones elementales: cambia el orden. Da el valor exacto.`,
    answer: exact ? ans.exact(h.value.expr) : ans.frac(Frac.from(h.value.expr).n, Frac.from(h.value.expr).d),
    oracle: {
      kind: 'multi-integral',
      f: h.expr,
      vars: [other(h.from.outer), h.from.outer],
      limits: [[h.from.lo.expr, h.from.hi.expr], [h.from.a.expr, h.from.b.expr]],
    },
    seconds: level === 1 ? 180 : 240,
    hints: [
      r`Dibuja la región de los límites y descríbela con segmentos en la otra dirección.`,
      r`Al integrar primero respecto a $${v}$, el integrando es constante y aparece el factor en $${u}$ que permite una sustitución.`,
    ],
    solution: [
      step(r`Región original: $${h.from.lo.tex} \le ${other(h.from.outer)} \le ${h.from.hi.tex}$ con $${h.from.a.tex} \le ${h.from.outer} \le ${h.from.b.tex}$.`, formTex(h.from, h.integrand), undefined, h.fig),
      step(
        r`Descríbela con $${u}$ afuera: para cada $${u}$ entre $${h.to.a.tex}$ y $${h.to.b.tex}$, la variable $${v}$ va de $${h.to.lo.tex}$ a $${h.to.hi.tex}$.`,
        formTex(h.to, h.integrand),
        { prompt: r`En el nuevo orden, ¿cuál es el límite superior de la integral interior?`, answer: exprSpec(h.to.hi, u) },
      ),
      step(h.integrand.includes(r`x\,e`) ? r`La única parte que depende de $x$ es el factor $x$: intégralo y deja la exponencial como constante.` : r`El integrando no depende de $${v}$, así que la integral interior es el integrando por el largo del intervalo.`, r`\int_{${h.to.a.tex}}^{${h.to.b.tex}} ${h.inner.tex}\,d${u}`, {
        prompt: r`¿Qué función de $${u}$ queda para integrar?`,
        answer: ans.expr(h.inner.expr, { vars: [u] }),
      }),
      step(r`Ahora sí hay una sustitución: $${h.sub}$.`, r`${h.outerTex} = ${h.value.tex}`),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/cambio-orden',
  lesson: {
    intro: r`Una misma región se puede recorrer con segmentos verticales u horizontales, así que una integral doble se puede escribir en los dos órdenes. Cambiar el orden exige volver a describir la región, no solo intercambiar los límites. A veces es la única manera de poder calcular la integral.`,
    visual: {
      text: r`La región azul está entre la parábola $\rojo{y = x^{2}}$ y la recta $\azul{y = 4}$. El segmento **naranja** vertical va de la curva hasta el techo: eso es $dy\,dx$. El segmento **morado** horizontal va del eje $y$ hasta la curva, ahora leída como $\rojo{x = \sqrt{y}}$: eso es $dx\,dy$. La región no cambia; cambia la forma de barrerla.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 2.6],
            y: [-0.5, 4.8],
            areas: [{ expr: '4', expr2: 'x^2', from: 0, to: 2, color: 'azul' }],
            fns: [
              { expr: 'x^2', color: 'rojo', domain: [0, 2], label: 'y = x^{2}' },
              { expr: '4', color: 'azul', domain: [0, 2], label: 'y = 4' },
            ],
            segments: [
              { from: [1, 1], to: [1, 4], color: 'naranja', arrow: true },
              { from: [0, 2.5], to: [1.581, 2.5], color: 'morado', arrow: true },
            ],
            alt: 'Región arriba de la parábola y debajo de y igual a cuatro, con un segmento vertical naranja y uno horizontal morado.',
          }),
          caption: r`Naranja: $x^{2} \le y \le 4$. Morado: $0 \le x \le \sqrt{y}$.`,
        },
      ],
    },
    auditory: {
      script: 'Piensa en cortar un pedazo de tela con forma curva. Puedes hacerlo en tiras paradas o en tiras acostadas. La tela es la misma, pero las medidas de cada tira cambian. Con las integrales pasa igual. Cambiar el orden no es voltear los límites como si fueran fichas. Primero tienes que reconstruir la figura a partir de los límites que te dan. Después la recorres en la otra dirección y preguntas: dónde entra mi tira y dónde sale. Para contestar, casi siempre hay que despejar la otra variable. Al final, los límites de afuera vuelven a ser números. Vale la pena porque algunas integrales que parecen imposibles se vuelven fáciles en el otro orden, ya que aparece justo el factor que faltaba para una sustitución.',
      mnemonic: 'Dibuja, despeja y vuelve a barrer.',
      selfTalk: '¿Por qué no basta con intercambiar los límites cuando la región no es un rectángulo?',
    },
    reading: {
      text: r`**Idea.** Si $D$ es a la vez de tipo I y de tipo II y $f$ es continua en $D$, entonces
$$\int_a^b\int_{g_1(x)}^{g_2(x)} f\,dy\,dx = \int_c^d\int_{h_1(y)}^{h_2(y)} f\,dx\,dy$$

**Procedimiento.**
1. Escribe las desigualdades que dicen los límites dados.
2. Dibuja la región y marca los cortes de las fronteras.
3. Despeja las fronteras para la nueva variable interior (por ejemplo, $y = x^{2}$ con $x \ge 0$ da $x = \sqrt{y}$).
4. Lee los nuevos límites: interiores con un segmento en la nueva dirección, exteriores constantes.

**Notas.** Si al recorrer la región el segmento cambia de frontera a media región, hay que partir la integral en dos. Integrales como $\int e^{y^{2}}\,dy$ o $\int \sen(x^{3})\,dx$ no tienen antiderivada elemental; cambiar el orden puede producir el factor necesario para sustituir.`,
      terms: [{ term: 'Cambio de orden', def: r`Reescribir una integral iterada intercambiando cuál variable se integra primero, con límites nuevos para la misma región.` }],
    },
    kinesthetic: {
      activity: r`Dibuja la región de $\int_0^2\int_{x^{2}}^{4} f\,dy\,dx$. Raya cuatro segmentos horizontales y mide dónde termina cada uno. Escribe tu fórmula para el extremo derecho antes de mover el deslizador y compárala con las lecturas. Termina escribiendo la integral en el orden $dx\,dy$ y verifica con $f = 1$ que ambos órdenes dan la misma área.`,
      explore: {
        params: [{ name: 'k', min: 0.2, max: 3.8, step: 0.2, value: 1 }],
        graph: graph({
          x: [-0.5, 2.6],
          y: [-0.5, 4.8],
          areas: [{ expr: '4', expr2: 'x^2', from: 0, to: 2, color: 'azul' }],
          fns: [{ expr: 'x^2', color: 'rojo', domain: [0, 2] }],
          segments: [{ from: [0, 'k'], to: ['sqrt(k)', 'k'], color: 'morado', arrow: true }],
          alt: 'Región sobre una parábola con un segmento horizontal morado que se puede subir y bajar.',
        }),
        readouts: [
          { label: r`Altura $y$`, expr: 'k', decimals: 2 },
          { label: r`El segmento termina en $x =$`, expr: 'sqrt(k)', decimals: 3 },
        ],
        prompt: r`Sube el segmento. ¿Qué operación convierte la altura en el extremo derecho?`,
      },
    },
    formulas: [r`\int_a^b\int_{g_1(x)}^{g_2(x)} f\,dy\,dx = \int_c^d\int_{h_1(y)}^{h_2(y)} f\,dx\,dy`],
    mistakes: [
      {
        wrong: r`$\int_0^1\int_x^1 f\,dy\,dx = \int_x^1\int_0^1 f\,dx\,dy$`,
        right: r`$\int_0^1\int_x^1 f\,dy\,dx = \int_0^1\int_0^y f\,dx\,dy$`,
        why: r`Los límites de afuera nunca tienen variables. Hay que volver a leer la región.`,
      },
      {
        wrong: r`$\int_0^1\int_x^1 f\,dy\,dx = \int_0^1\int_y^1 f\,dx\,dy$`,
        right: r`$\int_0^1\int_0^y f\,dx\,dy$`,
        why: r`Esa es la región complementaria del cuadrado. Prueba un punto: $(x,y) = (0.2,\ 0.8)$ cumple $x \le y$.`,
      },
    ],
    realWorld: r`En probabilidad y en ingeniería, elegir bien el orden de integración convierte un cálculo que no tiene salida en uno de dos líneas.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'elegir-integral') return elegirIntegral(rng, level);
    if (v === 'evaluar') return evaluar(rng, level);
    return nuevosLimites(rng, level);
  },
});
