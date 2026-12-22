/**
 * Momentos y centros de masa: sistemas de partículas (en la recta y en el plano) y
 * centroides de regiones planas de densidad uniforme.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, nIntegrate, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { defInt, fr } from './_mas-aplicaciones-integral';

const VARIANTS = ['particulas-recta', 'particulas-plano', 'region-bajo-curva', 'region-entre-curvas'] as const;
type Variant = (typeof VARIANTS)[number];

const X = Poly.x();
const coordTex = (a: Frac, b: Frac): string => r`\left(${fmt.num(a)},\ ${fmt.num(b)}\right)`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: partículas sobre una recta                                     */
/* -------------------------------------------------------------------------- */

function particulasRecta(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : level === 2 ? 3 : 4;
  let ms: number[] = [];
  let xs: number[] = [];
  let cm = fr(0);
  let M = 0;
  let My = 0;
  for (let i = 0; i < 400; i++) {
    ms = Array.from({ length: n }, () => rng.int(1, level === 1 ? 5 : 8));
    xs = rng.distinctInts(n, level === 1 ? 0 : -6, level === 1 ? 10 : 9);
    M = ms.reduce((s, v) => s + v, 0);
    My = ms.reduce((s, v, k) => s + v * xs[k]!, 0);
    cm = fr(My, M);
    const okDen = level === 1 ? cm.d === 1 : level === 2 ? cm.d <= 6 : cm.d <= 12;
    if (okDen && !cm.isZero() && (level > 1 || cm.d === 1)) break;
  }
  const order = xs.map((_, k) => k).sort((a, b) => xs[a]! - xs[b]!);
  const sm = order.map((k) => ms[k]!);
  const sx = order.map((k) => xs[k]!);
  const lo = Math.min(...sx) - 1;
  const hi = Math.max(...sx) + 1;
  const list = sx.map((x, k) => r`$${sm[k]}\ \text{kg}$ en $x = ${x}$`);
  const prodTerms = sm.map((mv, k) => r`${mv}\cdot ${fmt.paren(sx[k]!)}`).join(' + ');
  const prodVals = sm.map((mv, k) => mv * sx[k]!);
  const prodSum = prodVals.reduce((a, b) => a + b, 0);
  const mean = fr(sx.reduce((a, b) => a + b, 0), n);
  const traps: { answer: string; message: string }[] = [];
  if (!mean.equals(cm)) traps.push({ answer: ex.frac(mean.n, mean.d), message: r`Promediaste las posiciones sin tomar en cuenta las masas. Las partículas más pesadas «jalan» más: usa un promedio **ponderado** por la masa.` });
  if (!fr(My).equals(cm)) traps.push({ answer: String(My), message: r`Ese número es el momento $M = \sum m_{i}x_{i}$. Falta dividir entre la masa total $m = \sum m_{i}$.` });
  return {
    variant: 'particulas-recta',
    statement: r`Sobre una barra ligera (de masa despreciable) que se mide en metros están colocadas ${n} partículas: ${list.length > 2 ? list.slice(0, -1).join('; ') + ' y ' + list[list.length - 1] : list.join(' y ')}. Halla la posición del centro de masa. Escribe tu respuesta en metros, como entero o fracción simplificada.`,
    figure: numberline({
      range: [lo, hi],
      points: sx.map((x, k) => ({ x, label: r`${sm[k]}\ \text{kg}`, color: 'azul' as const })),
      alt: `Recta numérica con ${n} partículas marcadas en azul, cada una con su masa en kilogramos.`,
    }),
    answer: ans.frac(cm, 1, { unit: 'm' }),
    oracle: { kind: 'value', expr: `(${ms.map((mv, k) => `${mv}*(${xs[k]})`).join(' + ')})/(${ms.join(' + ')})` },
    traps,
    seconds: level === 1 ? 50 : level === 2 ? 75 : 100,
    hints: [
      r`El centro de masa es el promedio de las posiciones **ponderado** por las masas: $\bar{x} = \dfrac{\sum m_{i}x_{i}}{\sum m_{i}}$.`,
      r`Calcula por separado la masa total $m$ y el momento $M = \sum m_{i}x_{i}$ (cuida los signos de las posiciones negativas); al final divide.`,
    ],
    solution: [
      step(r`Suma las masas para obtener la masa total.`, r`m = ${sm.join(' + ')} = ${M}\ \text{kg}`, { prompt: r`¿Cuánto vale la masa total, en kg?`, answer: ans.num(M) }),
      step(r`Calcula el momento respecto al origen: cada masa por su posición, sumadas.`, r`M = ${prodTerms} = ${prodSum}`, { prompt: r`¿Cuánto vale $M = \sum m_{i}x_{i}$?`, answer: ans.num(My) }),
      step(r`El centro de masa es el momento entre la masa total.`, r`\bar{x} = \frac{M}{m} = \frac{${prodSum}}{${M}} = ${fmt.num(cm)}\ \text{m}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: partículas en el plano                                         */
/* -------------------------------------------------------------------------- */

function particulasPlano(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : level === 2 ? 3 : 4;
  let ms: number[] = [];
  let xs: number[] = [];
  let ys: number[] = [];
  let M = 0;
  let Mx = 0;
  let My = 0;
  let cx = fr(0);
  let cy = fr(0);
  for (let i = 0; i < 600; i++) {
    ms = Array.from({ length: n }, () => rng.int(1, level === 1 ? 5 : 8));
    const pts: [number, number][] = [];
    while (pts.length < n) {
      const p: [number, number] = [rng.int(level === 1 ? 0 : -5, 7), rng.int(level === 1 ? 0 : -5, 7)];
      if (!pts.some((q) => q[0] === p[0] && q[1] === p[1])) pts.push(p);
    }
    xs = pts.map((p) => p[0]);
    ys = pts.map((p) => p[1]);
    M = ms.reduce((s, v) => s + v, 0);
    My = ms.reduce((s, v, k) => s + v * xs[k]!, 0);
    Mx = ms.reduce((s, v, k) => s + v * ys[k]!, 0);
    cx = fr(My, M);
    cy = fr(Mx, M);
    const okDen = level === 1 ? cx.d === 1 && cy.d === 1 : level === 2 ? cx.d <= 4 && cy.d <= 4 : cx.d <= 8 && cy.d <= 8;
    if (okDen && !(cx.isZero() && cy.isZero()) && !cx.equals(cy)) break;
  }
  const list = xs.map((x, k) => r`$${ms[k]}\ \text{kg}$ en $(${x}, ${ys[k]})$`);
  const sumTex = (vals: number[]): string => vals.map((v, k) => r`${ms[k]}\cdot ${fmt.paren(v)}`).join(' + ');
  const traps: { answer: StudentAnswerT; message: string }[] = [];
  if (!cx.equals(cy)) traps.push({ answer: [ex.frac(cy.n, cy.d), ex.frac(cx.n, cx.d)], message: r`Intercambiaste las coordenadas: la primera componente del centro de masa es $\bar{x} = M_{y}/m$ (el momento con las posiciones $x$), y la segunda es $\bar{y} = M_{x}/m$.` });
  const xMin = Math.min(...xs, 0) - 1;
  const xMax = Math.max(...xs) + 1;
  const yMin = Math.min(...ys, 0) - 1;
  const yMax = Math.max(...ys) + 1;
  return {
    variant: 'particulas-plano',
    statement: r`Un sistema tiene ${n} partículas: ${list.length > 2 ? list.slice(0, -1).join('; ') + ' y ' + list[list.length - 1] : list.join(' y ')} (las coordenadas están en metros). Halla las coordenadas $(\bar{x}, \bar{y})$ de su centro de masa, como enteros o fracciones simplificadas.`,
    figure: graph({
      x: [xMin, xMax],
      y: [yMin, yMax],
      points: xs.map((x, k) => ({ x, y: ys[k]!, color: 'azul' as const, label: r`${ms[k]}\ \text{kg}` })),
      alt: `Plano cartesiano con ${n} puntos azules; junto a cada uno está su masa en kilogramos.`,
    }),
    answer: ans.multi([
      [r`$\bar{x} =$`, ans.frac(cx, 1, { unit: 'm' })],
      [r`$\bar{y} =$`, ans.frac(cy, 1, { unit: 'm' })],
    ]),
    oracle: [
      { kind: 'value', expr: `(${ms.map((mv, k) => `${mv}*(${xs[k]})`).join(' + ')})/(${ms.join(' + ')})`, part: 0 },
      { kind: 'value', expr: `(${ms.map((mv, k) => `${mv}*(${ys[k]})`).join(' + ')})/(${ms.join(' + ')})`, part: 1 },
    ],
    seconds: level === 1 ? 80 : level === 2 ? 120 : 160,
    hints: [
      r`Cada coordenada del centro de masa es un promedio ponderado por las masas: $\bar{x} = \dfrac{\sum m_{i}x_{i}}{m}$ y $\bar{y} = \dfrac{\sum m_{i}y_{i}}{m}$, con $m = \sum m_{i}$.`,
      r`Calcula $m$, luego $M_{y} = \sum m_{i}x_{i}$ (con las $x$) y después $M_{x} = \sum m_{i}y_{i}$ (con las $y$).`,
    ],
    solution: [
      step(r`Suma las masas.`, r`m = ${ms.join(' + ')} = ${M}\ \text{kg}`, { prompt: r`¿Cuánto vale la masa total, en kg?`, answer: ans.num(M) }),
      step(r`Momento respecto al eje $y$: cada masa por su coordenada $x$.`, r`M_{y} = ${sumTex(xs)} = ${My}`, { prompt: r`¿Cuánto vale $M_{y} = \sum m_{i}x_{i}$?`, answer: ans.num(My) }),
      step(r`Momento respecto al eje $x$: cada masa por su coordenada $y$.`, r`M_{x} = ${sumTex(ys)} = ${Mx}`),
      step(r`Divide cada momento entre la masa total.`, r`\bar{x} = \frac{${My}}{${M}} = ${fmt.num(cx)}, \qquad \bar{y} = \frac{${Mx}}{${M}} = ${fmt.num(cy)}`),
      step(r`El centro de masa es el punto:`, r`\left(\bar{x}, \bar{y}\right) = ${coordTex(cx, cy)}`),
    ],
    traps,
  };
}

type StudentAnswerT = string[];

/* -------------------------------------------------------------------------- */
/*  Regiones planas (centroide)                                                */
/* -------------------------------------------------------------------------- */

interface Region {
  top: Poly;
  bot: Poly;
  a: number;
  b: number;
}

interface Centroid {
  A: Frac;
  My: Frac;
  Mx: Frac;
  xbar: Frac;
  ybar: Frac;
  dA: Poly;
  dMy: Poly;
  dMx: Poly;
}

function centroidOf(reg: Region): Centroid {
  const dA = reg.top.sub(reg.bot);
  const dMy = X.mul(dA);
  const dMx = reg.top.pow(2).sub(reg.bot.pow(2)).scale(fr(1, 2));
  const A = defInt(dA, reg.a, reg.b);
  const My = defInt(dMy, reg.a, reg.b);
  const Mx = defInt(dMx, reg.a, reg.b);
  return { A, My, Mx, xbar: My.div(A), ybar: Mx.div(A), dA, dMy, dMx };
}

/** Comprobación independiente: centroide por integración numérica. */
function numericCentroid(reg: Region): { x: number; y: number } {
  const f = (x: number): number => reg.top.evalNum(x);
  const g = (x: number): number => reg.bot.evalNum(x);
  const A = nIntegrate((x) => f(x) - g(x), reg.a, reg.b);
  const My = nIntegrate((x) => x * (f(x) - g(x)), reg.a, reg.b);
  const Mx = nIntegrate((x) => 0.5 * (f(x) ** 2 - g(x) ** 2), reg.a, reg.b);
  return { x: My / A, y: Mx / A };
}

function regionFigure(reg: Region, alt: string): GraphSpec {
  const vals: number[] = [0];
  for (let i = 0; i <= 60; i++) {
    const x = reg.a + ((reg.b - reg.a) * i) / 60;
    vals.push(reg.top.evalNum(x), reg.bot.evalNum(x));
  }
  const lo = Math.floor(Math.min(...vals)) - 1;
  const hi = Math.ceil(Math.max(...vals)) + 1;
  const padX = Math.max(1, Math.round((reg.b - reg.a) * 0.2));
  const hasBot = !reg.bot.equals(Poly.constant(0));
  return graph({
    x: [Math.min(reg.a, 0) - padX, reg.b + padX],
    y: [lo, hi],
    fns: [
      { expr: reg.top.toExpr('x'), color: 'azul', domain: [reg.a, reg.b] },
      ...(hasBot ? [{ expr: reg.bot.toExpr('x'), color: 'verde' as const, domain: [reg.a, reg.b] as [number, number] }] : []),
    ],
    areas: [{ expr: reg.top.toExpr('x'), expr2: reg.bot.toExpr('x'), from: reg.a, to: reg.b, color: 'azul' }],
    vlines: hasBot ? [] : [{ at: reg.b, dashed: true, color: 'gris' }],
    alt,
  });
}

function regionSolution(reg: Region, c: Centroid, label: string): Problem['solution'] {
  const dAt = c.dA.toLatex('x');
  const lim = (a: number, b: number): string => r`\int_{${a}}^{${b}}`;
  return [
    step(
      r`Para una región de densidad uniforme, el centroide $(\bar{x}, \bar{y})$ sale de tres integrales: el área $A$ y los momentos $M_{y}$ y $M_{x}$. Llama $f$ a la curva de arriba y $g$ a la de abajo. ${label}`,
      r`A = ${lim(reg.a, reg.b)} \left[f(x) - g(x)\right]\dd x`,
    ),
    step(
      r`Calcula el área: integra la diferencia entre la curva de arriba y la de abajo.`,
      r`A = ${lim(reg.a, reg.b)} \left(${dAt}\right)\dd x = ${fmt.num(c.A)}`,
      { prompt: r`¿Cuánto vale el área $A$ de la región? (entero o fracción simplificada)`, answer: ans.frac(c.A) },
    ),
    step(
      r`Momento respecto al eje $y$: cada tira vertical aporta $x$ por su área.`,
      r`M_{y} = ${lim(reg.a, reg.b)} x\left[f(x) - g(x)\right]\dd x = ${lim(reg.a, reg.b)} \left(${c.dMy.toLatex('x')}\right)\dd x = ${fmt.num(c.My)}`,
      { prompt: r`¿Cuánto vale $M_{y}$?`, answer: ans.frac(c.My) },
    ),
    step(
      r`Momento respecto al eje $x$: el centro de cada tira está a la altura $\frac{f + g}{2}$, y el área de la tira es $(f - g)\,\dd x$; el producto es $\frac{1}{2}(f^{2} - g^{2})\,\dd x$.`,
      r`M_{x} = ${lim(reg.a, reg.b)} \frac{1}{2}\left[f(x)^{2} - g(x)^{2}\right]\dd x = ${lim(reg.a, reg.b)} \left(${c.dMx.toLatex('x')}\right)\dd x = ${fmt.num(c.Mx)}`,
    ),
    step(
      r`Divide cada momento entre el área: $\bar{x} = \frac{M_{y}}{A}$ y $\bar{y} = \frac{M_{x}}{A}$.`,
      r`\bar{x} = \frac{${fmt.num(c.My)}}{${fmt.num(c.A)}} = ${fmt.num(c.xbar)}, \qquad \bar{y} = \frac{${fmt.num(c.Mx)}}{${fmt.num(c.A)}} = ${fmt.num(c.ybar)}`,
    ),
    step(r`El centroide es:`, r`\left(\bar{x}, \bar{y}\right) = ${coordTex(c.xbar, c.ybar)}`),
  ];
}

function regionProblem(reg: Region, c: Centroid, variant: string, statement: string, alt: string, seconds: number, label: string): Problem {
  const num = numericCentroid(reg);
  const traps: { answer: string[]; message: string }[] = [];
  if (!c.ybar.isZero()) traps.push({ answer: [ex.frac(c.xbar.n, c.xbar.d), ex.frac(c.ybar.mul(2).n, c.ybar.mul(2).d)], message: r`Para $\bar{y}$ olvidaste el factor $\frac{1}{2}$: $M_{x} = \frac{1}{2}\int (f^{2} - g^{2})\,\dd x$ (el centro de cada tira está a media altura).` });
  if (!c.xbar.equals(c.ybar)) traps.push({ answer: [ex.frac(c.ybar.n, c.ybar.d), ex.frac(c.xbar.n, c.xbar.d)], message: r`Intercambiaste las coordenadas: $\bar{x} = M_{y}/A$ y $\bar{y} = M_{x}/A$.` });
  return {
    variant,
    statement,
    figure: regionFigure(reg, alt),
    answer: ans.multi([
      [r`$\bar{x} =$`, ans.frac(c.xbar)],
      [r`$\bar{y} =$`, ans.frac(c.ybar)],
    ]),
    oracle: [
      { kind: 'value', expr: String(num.x), part: 0 },
      { kind: 'value', expr: String(num.y), part: 1 },
    ],
    traps,
    seconds,
    hints: [
      r`Calcula tres integrales sobre los límites de la región: $A = \int (f - g)\,\dd x$, $M_{y} = \int x\,(f - g)\,\dd x$ y $M_{x} = \int \frac{1}{2}(f^{2} - g^{2})\,\dd x$.`,
      r`Luego $\bar{x} = \frac{M_{y}}{A}$ y $\bar{y} = \frac{M_{x}}{A}$. Cuida las fracciones al evaluar en los límites.`,
    ],
    solution: regionSolution(reg, c, label),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: región bajo una curva                                          */
/* -------------------------------------------------------------------------- */

function regionBajoCurva(rng: Rng, level: Level): Problem {
  let top = Poly.monomial(1, 2);
  let b = 3;
  let stmt = '';
  let label = '';
  let alt = '';
  if (level === 3 && rng.bool(0.5)) {
    const s = rng.pick([2, 3, 4]);
    top = Poly.of(-1, 0, s * s);
    b = s;
    stmt = r`Halla el centroide de la región del primer cuadrante limitada por la parábola $y = ${top.toLatex('x')}$ y los ejes coordenados.`;
    label = r`La región llega hasta $x = ${s}$, donde la parábola corta al eje $x$.`;
    alt = `Región azul del primer cuadrante limitada por una parábola que baja desde el eje vertical hasta cortar al eje horizontal en equis igual a ${s}.`;
  } else {
    const nExp = level === 1 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
    const k = level === 3 ? rng.pick([2, 3]) : 1;
    b = rng.int(2, level === 1 ? 4 : 5);
    top = Poly.monomial(k, nExp);
    stmt = r`Halla el centroide de la región limitada por la curva $y = ${top.toLatex('x')}$, el eje $x$ y la recta $x = ${b}$.`;
    label = r`La región va de $x = 0$ a $x = ${b}$ y $g(x) = 0$.`;
    alt = `Región azul bajo una curva que sube desde el origen, limitada por el eje horizontal y la recta vertical equis igual a ${b}.`;
  }
  const reg: Region = { top, bot: Poly.constant(0), a: 0, b };
  const c = centroidOf(reg);
  return regionProblem(reg, c, 'region-bajo-curva', stmt + r` Escribe cada coordenada como entero o fracción simplificada.`, alt, level === 1 ? 140 : level === 2 ? 170 : 210, label);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: región entre dos curvas                                        */
/* -------------------------------------------------------------------------- */

function regionEntreCurvas(rng: Rng, level: Level): Problem {
  const t = level === 2 ? rng.pick(['recta', 'tapa']) : rng.pick(['recta', 'tapa', 'raices', 'raices']);
  let reg: Region;
  let stmt: string;
  let label: string;
  if (t === 'recta') {
    const a = rng.int(2, level === 2 ? 5 : 6);
    reg = { top: Poly.of(a, 0), bot: Poly.of(1, 0, 0), a: 0, b: a };
    stmt = r`Halla el centroide de la región acotada por la recta $y = ${reg.top.toLatex('x')}$ y la parábola $y = x^{2}$.`;
    label = r`Las curvas se cortan donde $${reg.top.toLatex('x')} = x^{2}$: en $x = 0$ y $x = ${a}$. La recta queda arriba.`;
  } else if (t === 'tapa') {
    const s = rng.int(2, 4);
    reg = { top: Poly.constant(s * s), bot: Poly.of(1, 0, 0), a: -s, b: s };
    stmt = r`Halla el centroide de la región acotada por la parábola $y = x^{2}$ y la recta horizontal $y = ${s * s}$.`;
    label = r`Las curvas se cortan donde $x^{2} = ${s * s}$: en $x = -${s}$ y $x = ${s}$. La recta queda arriba.`;
  } else {
    let r1 = -1;
    let r2 = 3;
    for (let i = 0; i < 50; i++) {
      r1 = rng.int(-3, 1);
      r2 = r1 + rng.int(2, 4);
      if (r1 + r2 !== 0 && r1 * r2 !== 0) break;
    }
    reg = { top: Poly.of(r1 + r2, -r1 * r2), bot: Poly.of(1, 0, 0), a: r1, b: r2 };
    stmt = r`Halla el centroide de la región acotada por la parábola $y = x^{2}$ y la recta $y = ${reg.top.toLatex('x')}$.`;
    label = r`Las curvas se cortan donde $x^{2} = ${reg.top.toLatex('x')}$, es decir, $(x - ${fmt.paren(r1)})(x - ${fmt.paren(r2)}) = 0$: en $x = ${r1}$ y $x = ${r2}$. La recta queda arriba.`;
  }
  const c = centroidOf(reg);
  return regionProblem(reg, c, 'region-entre-curvas', stmt + r` Escribe cada coordenada como entero o fracción simplificada.`, `Región azul entre una parábola y una recta, que se cortan en equis igual a ${reg.a} y en equis igual a ${reg.b}.`, level === 2 ? 190 : 240, label);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/centros-masa',

  lesson: {
    intro: r`El **centro de masa** de un objeto es el punto donde se equilibra: si lo apoyas ahí, no se inclina. Para unas cuantas partículas es un promedio de sus posiciones **ponderado por las masas**; para una región plana de densidad uniforme (su **centroide**) el promedio se hace con integrales. La idea: $\bar{x} = \frac{\text{momento}}{\text{masa}}$.`,

    visual: {
      text: r`En la primera figura hay una barra con dos masas: \azul{2 kg} en $x = 1$ y \naranja{3 kg} en $x = 6$. El punto \rojo{rojo} es el centro de masa $\bar{x}$: el punto de apoyo donde la barra queda en equilibrio. Está más cerca de la masa más grande, porque «jala» más:

$$\bar{x} = \frac{\azul{2}\cdot 1 + \naranja{3}\cdot 6}{\azul{2} + \naranja{3}} = \frac{20}{5} = 4$$

En la segunda figura la región \azul{azul} se corta en tiras verticales. Cada tira tiene área $f(x)\,\dd x$ y se comporta como una partícula ubicada en $x$, pero su centro está a **media altura**, $\frac{f(x)}{2}$. Por eso los momentos son:

$$M_{y} = \int x\,f(x)\,\dd x, \qquad M_{x} = \int \frac{1}{2}f(x)^{2}\,\dd x$$`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 7.5],
            y: [-1.5, 2.5],
            axes: false,
            grid: false,
            segments: [{ from: [0, 0], to: [7, 0], color: 'gris' }],
            points: [
              { x: 1, y: 0, color: 'azul', label: r`2\ \text{kg}` },
              { x: 6, y: 0, color: 'naranja', label: r`3\ \text{kg}` },
              { x: 4, y: -0.6, color: 'rojo', label: r`\bar{x} = 4` },
            ],
            alt: 'Una barra horizontal con una masa de dos kilogramos cerca del extremo izquierdo, una de tres kilogramos cerca del derecho, y un punto rojo de apoyo debajo de la barra, más cerca de la masa mayor.',
          }),
          caption: r`La barra se equilibra en $\rojo{\bar{x} = 4}$, más cerca de la masa de $\naranja{3\ \text{kg}}$.`,
        },
        {
          figure: graph({
            x: [-0.5, 3],
            y: [-0.5, 4.5],
            fns: [{ expr: 'x^2', color: 'azul', domain: [0, 2] }],
            areas: [{ expr: 'x^2', from: 0, to: 2, color: 'azul' }],
            segments: [{ from: [1.2, 0], to: [1.2, 1.44], color: 'naranja', label: r`f(x)` }],
            points: [
              { x: 1.2, y: 0.72, color: 'verde', label: r`\left(x, \tfrac{f}{2}\right)` },
              { x: 1.5, y: 1.2, color: 'rojo', label: r`(\bar{x}, \bar{y})` },
            ],
            alt: 'Región bajo la parábola equis al cuadrado entre cero y dos, con una tira vertical naranja marcada con su altura efe de equis, un punto verde a la mitad de esa tira y un punto rojo que es el centroide de toda la región.',
          }),
          caption: r`Cada tira \naranja{vertical} actúa como una partícula en \verde{su punto medio}. El centroide \rojo{rojo} es el promedio de todas ellas: aquí $(\bar{x}, \bar{y}) = \left(\frac{3}{2}, \frac{6}{5}\right)$.`,
        },
      ],
    },

    auditory: {
      script:
        'El centro de masa es el punto de equilibrio. Imagina una tabla con dos pesas: una chica y otra grande. Si la apoyas justo en medio, se inclina hacia la pesa grande. Para equilibrarla tienes que mover el apoyo hacia la pesa grande. ' +
        'La regla es un promedio ponderado: multiplicas cada masa por su posición, sumas todo, y divides entre la masa total. A lo que sumas, cada masa por su posición, se le llama momento. Entonces: la posición del centro de masa es el momento entre la masa total. ' +
        'En el plano haces lo mismo dos veces: una con las posiciones horizontales y otra con las verticales. ' +
        'Para una región, la cortas en tiras muy delgadas y cada tira se comporta como una partícula. Entonces las sumas se vuelven integrales. El momento es la integral de la posición por el área de la tira, y la masa es la integral del área. ' +
        'Un detalle importante: en la coordenada vertical, cada tira cuenta con su punto medio, o sea, a la mitad de su altura. Por eso aparece un medio.',
      mnemonic: 'Centro de masa: momento entre masa. Y en la altura de una tira, usa la mitad.',
      selfTalk: '¿Cómo le explicarías a alguien por qué el punto de equilibrio de una tabla con dos pesas está más cerca de la pesa más pesada, y cómo lo calculas?',
    },

    reading: {
      text: r`**Partículas.** Si las masas $m_{1}, \dots, m_{n}$ están en los puntos $(x_{i}, y_{i})$, la masa total es $m = \sum m_{i}$, y los **momentos** son $M_{y} = \sum m_{i}x_{i}$ (respecto al eje $y$) y $M_{x} = \sum m_{i}y_{i}$ (respecto al eje $x$). El **centro de masa** es

$$\bar{x} = \frac{M_{y}}{m}, \qquad \bar{y} = \frac{M_{x}}{m}.$$

En una recta basta $\bar{x} = \frac{\sum m_{i}x_{i}}{\sum m_{i}}$.

**Región plana (densidad uniforme).** Si $f(x) \ge g(x)$ en $[a, b]$, la región entre las curvas tiene área $A = \int_{a}^{b} \left[f(x) - g(x)\right]\dd x$ y su **centroide** $(\bar{x}, \bar{y})$ es

$$\bar{x} = \frac{1}{A}\int_{a}^{b} x\left[f(x) - g(x)\right]\dd x, \qquad \bar{y} = \frac{1}{A}\int_{a}^{b} \frac{1}{2}\left[f(x)^{2} - g(x)^{2}\right]\dd x.$$

**Procedimiento.**

1. Haz un dibujo y encuentra los límites $a$ y $b$ (intersecciones).
2. Calcula $A$, $M_{y}$ y $M_{x}$.
3. Divide: $\bar{x} = M_{y}/A$ y $\bar{y} = M_{x}/A$.
4. Comprueba que el punto cae dentro de la región (si es convexa) y revisa la simetría.

**Notas.**

- **Simetría:** si la región es simétrica respecto a una recta, el centroide está sobre esa recta (por ejemplo, simétrica respecto al eje $y$ implica $\bar{x} = 0$).
- Con densidad uniforme, el centroide solo depende de la forma.
- El centroide no siempre queda dentro de la región (por ejemplo, en una media luna).`,
      terms: [
        { term: 'Momento', def: r`Suma (o integral) de la masa por la distancia a un eje: $M_{y} = \sum m_{i}x_{i}$.` },
        { term: 'Centro de masa', def: r`Punto de equilibrio de un sistema: $\bar{x} = M_{y}/m$, $\bar{y} = M_{x}/m$.` },
        { term: 'Centroide', def: r`Centro de masa de una región de densidad uniforme.` },
      ],
    },

    kinesthetic: {
      activity: r`**Con las manos:** recorta una figura de cartón (un triángulo, una media luna, una figura irregular) y encuentra su punto de equilibrio sosteniéndola con la punta de un lápiz; márcalo. **En pantalla:** mueve $n$ en la región bajo $y = x^{n}$ entre $x = 0$ y $x = 2$ y observa el punto rojo (el centroide). **Predice** antes de mover: al subir $n$, la curva se pega al eje y sube mucho al final; ¿hacia dónde se mueve el centroide, a la izquierda o a la derecha, arriba o abajo? Después compara con las lecturas $\bar{x} = \frac{(n + 1)\cdot 2}{n + 2}$ y $\bar{y} = \frac{(n + 1)\,2^{n}}{2(2n + 1)}$.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-0.5, 3],
          y: [-1, 17],
          fns: [{ expr: 'x^n', color: 'azul', domain: [0, 2] }],
          areas: [{ expr: 'x^n', from: 0, to: 2, color: 'azul' }],
          points: [{ x: '2*(n + 1)/(n + 2)', y: '(n + 1)*2^n/(2*(2*n + 1))', color: 'rojo' }],
          vlines: [{ at: 2, dashed: true, color: 'gris' }],
          alt: 'Región azul bajo la curva equis a la ene, entre cero y dos, con un punto rojo que marca su centroide; el deslizador cambia el exponente.',
        }),
        readouts: [
          { label: r`$\bar{x} = \dfrac{2(n + 1)}{n + 2}$`, expr: '2*(n + 1)/(n + 2)', decimals: 3 },
          { label: r`$\bar{y} = \dfrac{(n + 1)\,2^{n}}{2(2n + 1)}$`, expr: '(n + 1)*2^n/(2*(2*n + 1))', decimals: 3 },
          { label: r`Área $A = \dfrac{2^{n + 1}}{n + 1}$`, expr: '2^(n + 1)/(n + 1)', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} es el centroide de la región \azul{azul}. Observa cómo se mueve al cambiar el exponente $n$.`,
      },
    },

    formulas: [
      r`\bar{x} = \frac{\sum m_{i}x_{i}}{\sum m_{i}}`,
      r`M_{y} = \sum m_{i}x_{i}, \quad M_{x} = \sum m_{i}y_{i}`,
      r`\bar{x} = \frac{1}{A}\int_{a}^{b} x\left[f(x) - g(x)\right]\dd x`,
      r`\bar{y} = \frac{1}{A}\int_{a}^{b} \frac{1}{2}\left[f(x)^{2} - g(x)^{2}\right]\dd x`,
    ],

    mistakes: [
      {
        wrong: r`$\bar{x} = \dfrac{x_{1} + x_{2} + x_{3}}{3}$`,
        right: r`$\bar{x} = \dfrac{m_{1}x_{1} + m_{2}x_{2} + m_{3}x_{3}}{m_{1} + m_{2} + m_{3}}$`,
        why: r`Un promedio simple trata a todas las partículas como si pesaran lo mismo. Las más masivas deben contar más: pondera cada posición por su masa.`,
      },
      {
        wrong: r`$\bar{y} = \dfrac{1}{A}\int_{a}^{b} f(x)\,\dd x$`,
        right: r`$\bar{y} = \dfrac{1}{A}\int_{a}^{b} \dfrac{1}{2}f(x)^{2}\,\dd x$`,
        why: r`Eso es el valor promedio de $f$, no la altura del centroide. Cada tira vertical se concentra a **media altura** y pesa $f(x)\,\dd x$, así que su aporte es $\frac{f}{2}\cdot f\,\dd x$.`,
      },
      {
        wrong: r`Quedarse en $M_{y}$ y dar $\bar{x} = \int x\,f(x)\,\dd x$`,
        right: r`$\bar{x} = \dfrac{\int x\,f(x)\,\dd x}{\int f(x)\,\dd x}$`,
        why: r`El momento no es una posición: hay que dividirlo entre la masa (o el área). Revisa que $\bar{x}$ quede dentro del intervalo $[a, b]$.`,
      },
    ],

    realWorld: r`Los ingenieros usan centroides y centros de masa para decidir dónde apoyar una viga, dónde colocar la carga de un avión o un barco para que no vuelque, y para diseñar piezas que se mantengan en equilibrio.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const opts: Variant[] = level === 1 ? ['particulas-recta', 'particulas-plano', 'region-bajo-curva'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(opts);
    switch (v) {
      case 'particulas-plano':
        return particulasPlano(rng, level);
      case 'region-bajo-curva':
        return regionBajoCurva(rng, level);
      case 'region-entre-curvas':
        return regionEntreCurvas(rng, level);
      default:
        return particulasRecta(rng, level);
    }
  },
});
