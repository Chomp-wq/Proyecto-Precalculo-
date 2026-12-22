/**
 * Área integrando respecto a y: elegir la variable de integración y manejar regiones
 * cuyas curvas se cruzan dentro del intervalo.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { GraphArea, GraphSpec, Level, Problem, Rng } from '@/core/types';
import {
  AREA_UNIT, bodyTex, bracketTex, defInt, factoredTex, fnOf, intTex, yWindow,
} from './_aplicaciones-integral-a';

const VARIANTS = ['parabola-lateral', 'reescribir', 'cruce', 'elegir-variable'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Parábola de eje horizontal y su cuerda                                     */
/* -------------------------------------------------------------------------- */

/**
 * Parábola x = s·y² + t y recta x = m·y + β que se cortan en y = p y y = q (p < 0 < q).
 * Diseño: m = s(p + q) y β = t − s·p·q, de modo que parábola − recta = s (y − p)(y − q).
 */
interface Side {
  s: number;
  t: number;
  m: number;
  beta: number;
  p: number;
  q: number;
}

type SideMode = 'any' | 'rewrite' | 'nonvertical';

function sideData(rng: Rng, level: Level, mode: SideMode): Side {
  for (let i = 0; i < 400; i++) {
    let s: number;
    let m: number;
    let p: number;
    let q: number;
    let t = rng.int(-3, 3);
    if (mode === 'rewrite') {
      // Recta dada como y = (x − β)/m con pendiente (respecto a y) m = ±1 o ±2 y β múltiplo de m.
      const combos: [number, number][] = level >= 3 ? [[1, 1], [1, 2], [2, 2]] : [[1, 1]];
      const [sa, ma] = rng.pick(combos);
      s = sa * rng.sign();
      m = ma * rng.sign();
      const sum = m / s; // p + q
      const ds = [3, 4, 5, 6, 7].filter((d) => (d - sum) % 2 === 0 && d <= (ma === 2 && sa === 1 ? 6 : 5));
      const d = rng.pick(ds);
      p = (sum - d) / 2;
      q = (sum + d) / 2;
      if (!(p < 0 && q > 0)) continue;
      t = rng.int(-3, 3);
      if ((t - s * p * q) % m !== 0) continue;
    } else {
      s = level === 1 ? rng.sign() : level === 2 ? rng.pick([-2, -1, 1, 2]) : rng.pick([-3, -2, -1, 1, 2, 3]);
      const d = level === 1 ? rng.int(2, 4) : level === 2 ? rng.int(2, 5) : rng.int(3, 6);
      p = -rng.int(1, d - 1);
      q = p + d;
      m = s * (p + q);
      if (mode === 'nonvertical' && m === 0) continue;
    }
    const beta = t - s * p * q;
    const sd = { s, t, m, beta, p, q };
    const [lo, hi] = yWindow(
      [(y) => s * y * y + t, (y) => m * y + beta],
      Math.min(p, 0) - 1,
      Math.max(q, 0) + 1,
    );
    if (hi - lo > 80) continue;
    return sd;
  }
  return { s: 1, t: 0, m: 1, beta: 2, p: -1, q: 2 };
}

const parY = (sd: Side) => Poly.of(sd.s, 0, sd.t);
const chordY = (sd: Side) => Poly.of(sd.m, sd.beta);

/** Punto de corte más cercano al vértice (menor |coordenada|) y el más lejano. */
function nearFar(sd: Side) {
  const [yn, yf] = Math.abs(sd.p) <= Math.abs(sd.q) ? [sd.p, sd.q] : [sd.q, sd.p];
  return { yn, yf, xn: sd.s * yn * yn + sd.t, xf: sd.s * yf * yf + sd.t };
}

/** Región entre la parábola horizontal y la recta, como piezas entre funciones de x. */
function sideAreas(sd: Side): GraphArea[] {
  const { s, t, m, beta } = sd;
  const { yf, xn, xf } = nearFar(sd);
  const root = `sqrt((x - (${t}))/(${s}))`;
  const out: GraphArea[] = [{ expr: root, expr2: `-${root}`, from: Math.min(t, xn), to: Math.max(t, xn), color: 'verde' }];
  if (m !== 0) {
    const chord = `(x - (${beta}))/(${m})`;
    const piece: GraphArea =
      yf > 0
        ? { expr: root, expr2: chord, from: Math.min(xn, xf), to: Math.max(xn, xf), color: 'verde' }
        : { expr: chord, expr2: `-${root}`, from: Math.min(xn, xf), to: Math.max(xn, xf), color: 'verde' };
    out.push(piece);
  }
  return out;
}

function sideFigure(sd: Side, alt: string): GraphSpec {
  const { p, q } = sd;
  const par = parY(sd);
  const chord = chordY(sd);
  const [lo, hi] = yWindow([fnOf(par), fnOf(chord)], Math.min(p, 0) - 1, Math.max(q, 0) + 1);
  return graph({
    x: [lo, hi],
    y: [Math.min(p, 0) - 1, Math.max(q, 0) + 1],
    implicit: [
      { expr: `x - (${par.toExpr('y')})`, color: 'azul' },
      ...(sd.m === 0 ? [] : [{ expr: `x - (${chord.toExpr('y')})`, color: 'naranja' as const }]),
    ],
    vlines: sd.m === 0 ? [{ at: sd.beta, color: 'naranja' as const }] : undefined,
    areas: sideAreas(sd),
    points: [
      { x: par.eval(p).toNumber(), y: p, color: 'rojo' },
      { x: par.eval(q).toNumber(), y: q, color: 'rojo' },
    ],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: integrar respecto a y                                     */
/* -------------------------------------------------------------------------- */

function lateral(rng: Rng, level: Level, rewrite: boolean): Problem {
  const sd = sideData(rng, level, rewrite ? 'rewrite' : 'any');
  const { s, t, m, beta, p, q } = sd;
  const par = parY(sd);
  const chord = chordY(sd);
  // Curva de la derecha y de la izquierda entre y = p y y = q.
  const right = s > 0 ? chord : par;
  const left = s > 0 ? par : chord;
  const D = right.sub(left); // = |s| (y − p)(q − y)
  const A = defInt(D, p, q);
  const F = D.integ();
  const Fq = F.eval(q);
  const Fp = F.eval(p);
  const y0 = p + 1;
  const { xn } = nearFar(sd);
  const parName = 'la parábola';
  const rightName = s > 0 ? 'la recta' : parName;

  const sa = Math.abs(s);
  const pre = sa === 1 ? '' : String(sa);
  const parTex = rewrite
    ? s > 0
      ? r`${pre}y^{2} = ${fmt.terms([[1, 'x'], [-t, '']])}`
      : r`${pre}y^{2} = ${fmt.terms([[-1, 'x'], [t, '']])}`
    : r`x = ${par.toLatex('y')}`;
  const lineTex = rewrite ? r`y = ${fmt.linear(Frac.of(1, m), Frac.of(-beta, m))}` : r`x = ${chord.toLatex('y')}`;

  const rewriteStep = rewrite
    ? [
        step(
          r`Las ecuaciones no están despejadas para $x$. Despeja $x$ en cada una para tener ambas curvas como funciones de $y$. Así cada rebanada horizontal va de la curva izquierda a la derecha y basta una sola integral; con rebanadas verticales habría que despejar $y = \pm\sqrt{\cdots}$ y partir la región en $x = ${xn}$, donde cambia la frontera de abajo.`,
          r`${parTex} \;\Rightarrow\; x = ${par.toLatex('y')} \qquad ${lineTex} \;\Rightarrow\; x = ${chord.toLatex('y')}`,
          { prompt: r`Despeja $x$ en la ecuación de la recta: $x = {}$`, answer: ans.expr(chord.toExpr('y')) },
        ),
      ]
    : [
        step(
          r`Las dos curvas están dadas como $x$ en función de $y$, así que conviene integrar respecto a $y$: cada rebanada es horizontal y su longitud es (curva de la derecha) − (curva de la izquierda).`,
        ),
      ];

  return {
    variant: rewrite ? 'reescribir' : 'parabola-lateral',
    statement: r`Calcula el área de la región limitada por la parábola $${parTex}$ y la recta $${lineTex}$. Escribe la respuesta como entero o fracción simplificada.`,
    figure: sideFigure(
      sd,
      `Una parábola azul que abre hacia ${s > 0 ? 'la derecha' : 'la izquierda'} y una recta naranja se cortan en dos puntos rojos. La región entre ellas está sombreada en verde.`,
    ),
    answer: ans.frac(A.n, A.d, { unit: AREA_UNIT }),
    oracle: { kind: 'integral', f: `(${right.toExpr('y')}) - (${left.toExpr('y')})`, var: 'y', a: p, b: q },
    seconds: level === 1 ? 130 : level === 2 ? 160 : 210,
    hints: [
      r`Escribe cada curva como $x$ en función de $y$. Los límites son los valores de $y$ donde se cortan: iguala y factoriza.`,
      r`Integra respecto a $y$: $A = \int_c^d (\text{curva derecha} - \text{curva izquierda})\,\dd y$. Para saber cuál es la de la derecha, evalúa ambas en un valor de $y$ entre los límites.`,
    ],
    traps: [
      {
        answer: ex.frac(-A.n, A.d),
        message: r`El área no puede ser negativa. Al integrar respecto a $y$ se resta «derecha menos izquierda» (no «arriba menos abajo»).`,
      },
    ],
    solution: [
      ...rewriteStep,
      step(
        r`Para hallar los límites, iguala las dos expresiones de $x$, pasa todo a un lado y factoriza. Las soluciones son valores de $y$.`,
        r`${par.toLatex('y')} = ${chord.toLatex('y')} \;\Rightarrow\; ${par.sub(chord).toLatex('y')} = ${factoredTex(par.sub(chord).lead.toNumber(), [p, q], 'y')} = 0`,
        { prompt: r`¿En qué valores de $y$ se cortan las curvas?`, answer: ans.set([p, q], { label: 'y' }) },
      ),
      step(
        r`Elige un valor de $y$ entre los límites, por ejemplo $y = ${y0}$, para ver cuál curva queda a la derecha.`,
        r`\text{parábola: } x = ${fmt.num(par.eval(y0))} \qquad \text{recta: } x = ${fmt.num(chord.eval(y0))}`,
      ),
      step(
        r`A la derecha queda ${rightName}. Plantea la integral de «derecha menos izquierda» respecto a $y$, de $y = ${p}$ a $y = ${q}$, y simplifica.`,
        r`A = ${intTex(r`\left[ \left( ${right.toLatex('y')} \right) - \left( ${left.toLatex('y')} \right) \right]`, p, q, 'y')} = ${intTex(bodyTex(D, 'y'), p, q, 'y')}`,
        { prompt: r`Simplifica el integrando: (derecha) − (izquierda).`, answer: ans.expr(D.toExpr('y'), { form: 'expanded' }) },
      ),
      step(r`Calcula una antiderivada respecto a $y$.`, r`A = ${bracketTex(F.toLatex('y'), p, q)}`),
      step(
        r`Evalúa en $y = ${q}$ y resta el valor en $y = ${p}$.`,
        r`A = ${fmt.num(Fq)} - ${fmt.paren(Fp)} = ${fmt.num(A)}`,
      ),
      step(r`El área de la región es $${fmt.num(A)}$ unidades cuadradas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: curvas que se cruzan dentro del intervalo                      */
/* -------------------------------------------------------------------------- */

function cruce(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const hard = level === 3;
    const k = rng.intNZ(hard ? -3 : -2, hard ? 3 : 2);
    const p = rng.int(-2, 2);
    const a = p - rng.int(1, hard ? 3 : 2);
    const b = p + rng.int(1, hard ? 3 : 2);
    const q = b + rng.int(1, hard ? 3 : 2);
    const g = Poly.of(rng.int(-2, 2), rng.int(-2, 3));
    if (g.isZero()) continue;
    const D = Poly.fromRoots([p, q], k); // f − g
    const f = g.add(D);
    const [lo, hi] = yWindow([fnOf(f), fnOf(g)], a - 1, b + 1);
    if (hi - lo > 40) continue;

    const sgn = k > 0 ? 1 : -1;
    const E1 = D.scale(sgn); // integrando en [a, p] (arriba − abajo)
    const E2 = D.scale(-sgn); // integrando en [p, b]
    const up1 = k > 0 ? f : g;
    const lo1 = k > 0 ? g : f;
    const up2 = k > 0 ? g : f;
    const lo2 = k > 0 ? f : g;
    const F1 = E1.integ();
    const F2 = E2.integ();
    const I1 = F1.eval(p).sub(F1.eval(a));
    const I2 = F2.eval(b).sub(F2.eval(p));
    const A = I1.add(I2);
    const net = defInt(D, a, b);
    const name1 = k > 0 ? 'f' : 'g';
    const name2 = k > 0 ? 'g' : 'f';

    const traps = [
      {
        answer: ex.frac(net.n, net.d),
        message: r`Integraste $f - g$ de $${a}$ a $${b}$ de un solo golpe. Como las curvas se cruzan en $x = ${p}$, la parte donde $f$ queda abajo resta en lugar de sumar. Divide la integral en el cruce y usa «arriba menos abajo» en cada parte.`,
      },
    ];
    if (net.n < 0) {
      traps.push({
        answer: ex.frac(-net.n, net.d),
        message: r`Tomar el valor absoluto de la integral total no basta: hay que sumar el área de cada parte por separado, cada una con «arriba menos abajo».`,
      });
    }

    return {
      variant: 'cruce',
      statement: r`Calcula el área de la región limitada por $y = ${f.toLatex()}$, $y = ${g.toLatex()}$, $x = ${a}$ y $x = ${b}$. Escribe la respuesta como entero o fracción simplificada.`,
      figure: graph({
        x: [a - 1, b + 1],
        y: [lo, hi],
        fns: [
          { expr: f.toExpr(), color: 'azul' },
          { expr: g.toExpr(), color: 'naranja' },
        ],
        areas: [
          { expr: up1.toExpr(), expr2: lo1.toExpr(), from: a, to: p, color: 'verde' },
          { expr: up2.toExpr(), expr2: lo2.toExpr(), from: p, to: b, color: 'cian' },
        ],
        vlines: [
          { at: a, color: 'gris', dashed: true },
          { at: b, color: 'gris', dashed: true },
        ],
        points: [{ x: p, y: f.eval(p).toNumber(), color: 'rojo' }],
        alt: `Una curva azul y una recta naranja se cruzan en un punto rojo entre dos rectas verticales punteadas, en x igual a ${a} y x igual a ${b}. La región a la izquierda del cruce está sombreada en verde y la de la derecha en celeste.`,
      }),
      answer: ans.frac(A.n, A.d, { unit: AREA_UNIT }),
      oracle: [{ kind: 'integral', f: `abs((${f.toExpr()}) - (${g.toExpr()}))`, a, b }],
      seconds: level === 2 ? 200 : 260,
      hints: [
        r`Antes de integrar, averigua si las curvas se cruzan entre $x = ${a}$ y $x = ${b}$: resuelve $f(x) = g(x)$.`,
        r`Si se cruzan en $x = c$, el área es la suma de dos integrales: en cada parte restas la curva de arriba menos la de abajo de ESA parte.`,
      ],
      traps,
      solution: [
        step(
          r`Las curvas pueden cruzarse dentro de la región, y entonces «arriba» y «abajo» se intercambian. Para saberlo, resuelve $f(x) = g(x)$: resta y factoriza.`,
          r`f(x) - g(x) = ${D.toLatex()} = ${factoredTex(k, [p, q])} = 0 \;\Rightarrow\; x = ${p} \text{ o } x = ${q}`,
          { prompt: r`¿En qué valor de $x$ entre $${a}$ y $${b}$ se cruzan las curvas?`, answer: ans.num(p) },
        ),
        step(
          r`Solo $x = ${p}$ está entre $${a}$ y $${b}$ ($x = ${q}$ queda fuera). Ahí las curvas cambian de lugar: el signo de $f - g = ${factoredTex(k, [p, q])}$ ${k > 0 ? 'es positivo a la izquierda de' : 'es negativo a la izquierda de'} $x = ${p}$ y ${k > 0 ? 'negativo' : 'positivo'} entre $${p}$ y $${q}$.`,
          r`\text{En } [${a}, ${p}]: \; ${name1} \text{ arriba} \qquad \text{En } [${p}, ${b}]: \; ${name2} \text{ arriba}`,
        ),
        step(
          r`Divide el área en el cruce. En cada parte resta «arriba menos abajo» de esa parte.`,
          r`A = ${intTex(bodyTex(E1), a, p)} + ${intTex(bodyTex(E2), p, b)}`,
          { prompt: r`¿Cuál es el integrando de la primera integral (de $x = ${a}$ a $x = ${p}$)?`, answer: ans.expr(E1.toExpr(), { form: 'expanded' }) },
        ),
        step(
          r`Calcula cada integral con su antiderivada y suma los resultados.`,
          r`A = ${bracketTex(F1.toLatex(), a, p)} + ${bracketTex(F2.toLatex(), p, b)} = ${fmt.num(I1)} + ${fmt.num(I2)}`,
          { prompt: r`¿Cuánto vale la primera integral?`, answer: ans.frac(I1.n, I1.d) },
        ),
        step(r`El área total es $${fmt.num(A)}$ unidades cuadradas. Ambas partes son positivas: si una te sale negativa, la restaste al revés.`),
      ],
    };
  }
  throw new Error('cruce: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la variable de integración                              */
/* -------------------------------------------------------------------------- */

const OPT_X1 = r`Respecto a $x$ (rebanadas verticales): una sola integral`;
const OPT_Y1 = r`Respecto a $y$ (rebanadas horizontales): una sola integral`;
const OPT_X2 = r`Respecto a $x$: hay que partir la región en dos integrales`;
const OPT_Y2 = r`Respecto a $y$: hay que partir la región en dos integrales`;

function elegir(rng: Rng, level: Level): Problem {
  const vertical = rng.bool(); // parábola y = s x² + t (conviene dx) o x = s y² + t (conviene dy)
  const sd = sideData(rng, level, 'nonvertical');
  const { s, t, m, beta, p, q } = sd;
  const par = parY(sd);
  const chord = chordY(sd);
  const { yn, xn } = nearFar(sd);
  // En la parábola vertical, las «y» son las alturas; en la horizontal, las «x».
  const nearCoord = yn; // coordenada de la variable de la parábola (x si vertical, y si horizontal)
  const nearOther = xn; // valor correspondiente de la otra variable
  const curves = vertical
    ? r`la parábola $y = ${par.toLatex('x')}$ y la recta $y = ${chord.toLatex('x')}$`
    : r`la parábola $x = ${par.toLatex('y')}$ y la recta $x = ${chord.toLatex('y')}$`;

  let figure: GraphSpec;
  if (vertical) {
    const upper = s > 0 ? chord : par;
    const lower = s > 0 ? par : chord;
    const [lo, hi] = yWindow([fnOf(par), fnOf(chord)], Math.min(p, 0) - 1, Math.max(q, 0) + 1);
    figure = graph({
      x: [Math.min(p, 0) - 1, Math.max(q, 0) + 1],
      y: [lo, hi],
      fns: [
        { expr: par.toExpr(), color: 'azul' },
        { expr: chord.toExpr(), color: 'naranja' },
      ],
      areas: [{ expr: upper.toExpr(), expr2: lower.toExpr(), from: p, to: q, color: 'verde' }],
      points: [
        { x: p, y: par.eval(p).toNumber(), color: 'rojo' },
        { x: q, y: par.eval(q).toNumber(), color: 'rojo' },
      ],
      alt: `Una parábola azul que abre hacia ${s > 0 ? 'arriba' : 'abajo'} y una recta naranja se cortan en dos puntos rojos. La región entre ellas está sombreada en verde.`,
    });
  } else {
    figure = sideFigure(
      sd,
      `Una parábola azul que abre hacia ${s > 0 ? 'la derecha' : 'la izquierda'} y una recta naranja se cortan en dos puntos rojos. La región entre ellas está sombreada en verde.`,
    );
  }

  const good = vertical ? 0 : 1;
  const options = [OPT_X1, OPT_Y1, OPT_X2, OPT_Y2];
  const bestVar = vertical ? 'x' : 'y';
  const otherVar = vertical ? 'y' : 'x';

  return {
    variant: 'elegir-variable',
    statement: r`Se quiere calcular el área de la región limitada por ${curves}. ¿Cuál planteamiento es el más conveniente, es decir, el que requiere menos integrales?`,
    figure,
    answer: ans.choice(options, good),
    seconds: 80,
    hints: [
      r`Imagina rebanadas delgadas: ¿en cuál dirección (vertical u horizontal) todas las rebanadas empiezan y terminan en las mismas dos curvas?`,
      r`Fíjate en el punto de corte más cercano al vértice de la parábola: ahí cambia la frontera de las rebanadas que cruzan la parábola dos veces.`,
    ],
    solution: [
      step(
        r`Las curvas se cortan en los puntos con ${vertical ? 'abscisas' : 'ordenadas'} $${bestVar} = ${p}$ y $${bestVar} = ${q}$. La parábola tiene su vértice entre ellos, y eso decide el planteamiento.`,
      ),
      step(
        r`Con rebanadas ${vertical ? 'verticales' : 'horizontales'} (integrar respecto a $${bestVar}$), cada rebanada va de una curva a la otra en todo el intervalo $${bestVar} \in [${p}, ${q}]$: una sola integral.`,
        r`A = ${intTex(r`\left( \text{curva de mayor valor} - \text{curva de menor valor} \right)`, p, q, bestVar)}`,
      ),
      step(
        r`Con rebanadas ${vertical ? 'horizontales' : 'verticales'} (respecto a $${otherVar}$) la frontera cambia en ${vertical ? 'la altura' : 'la abscisa'} $${otherVar} = ${nearOther}$ (el punto de corte más cercano al vértice, con $${bestVar} = ${nearCoord}$): entre el vértice de la parábola y ese valor las rebanadas cruzan la parábola dos veces, y más allá van de la parábola a la recta. Habría que partir la región en dos integrales.`,
        undefined,
        { prompt: r`¿En cuántas integrales hay que partir la región con el planteamiento que NO conviene?`, answer: ans.num(2) },
      ),
      step(
        r`El planteamiento más conveniente es integrar respecto a $${bestVar}$, con una sola integral.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/area-respecto-y',

  lesson: {
    intro: r`A veces conviene cortar la región en rebanadas **horizontales** en lugar de verticales: cuando las curvas se describen mejor como $x = h(y)$, o cuando integrar respecto a $x$ obligaría a partir la región en varias piezas. En ese caso el área es $\int_c^d \big( x_{\text{der}} - x_{\text{izq}} \big)\,\dd y$. Y si dos curvas se cruzan dentro de la región, hay que dividir la integral en el cruce.`,

    visual: {
      text: r`La región \verde{verde} queda entre la parábola \azul{$x = y^2$} (a la izquierda) y la recta \naranja{$x = y + 2$} (a la derecha). Una rebanada \rojo{horizontal} siempre empieza en la parábola y termina en la recta, así que basta una integral:

$$A = \int_{-1}^{2} \Big( \naranja{y + 2} - \azul{y^2} \Big)\,\dd y = \frac{9}{2}$$

En la segunda figura verás el problema de usar rebanadas verticales: la rebanada \rojo{roja} (en $x = 0.5$) cruza la parábola dos veces, pero la \naranja{naranja} (en $x = 2$) va de la recta a la parábola. La frontera de abajo cambia en $x = 1$ y se necesitarían dos integrales.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-2, 3],
            implicit: [
              { expr: 'x - y^2', color: 'azul' },
              { expr: 'x - y - 2', color: 'naranja' },
            ],
            areas: [
              { expr: 'sqrt(x)', expr2: '-sqrt(x)', from: 0, to: 1, color: 'verde' },
              { expr: 'sqrt(x)', expr2: 'x - 2', from: 1, to: 4, color: 'verde' },
            ],
            segments: [{ from: [0.25, 0.5], to: [2.5, 0.5], color: 'rojo' }],
            points: [
              { x: 1, y: -1, color: 'rojo', label: r`(1, -1)` },
              { x: 4, y: 2, color: 'rojo', label: r`(4, 2)` },
            ],
            alt: `Una parábola azul que abre hacia la derecha y una recta naranja se cortan en los puntos uno coma menos uno y cuatro coma dos. Un segmento rojo horizontal, a la altura y igual a un medio, va de la parábola a la recta.`,
          }),
          caption: r`Rebanada horizontal: va de la curva \azul{izquierda} a la \naranja{derecha}, para toda $y$ entre $-1$ y $2$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-2, 3],
            implicit: [
              { expr: 'x - y^2', color: 'azul' },
              { expr: 'x - y - 2', color: 'naranja' },
            ],
            areas: [
              { expr: 'sqrt(x)', expr2: '-sqrt(x)', from: 0, to: 1, color: 'verde' },
              { expr: 'sqrt(x)', expr2: 'x - 2', from: 1, to: 4, color: 'verde' },
            ],
            segments: [
              { from: [0.5, -0.7071], to: [0.5, 0.7071], color: 'rojo' },
              { from: [2, 0], to: [2, 1.4142], color: 'naranja' },
            ],
            vlines: [{ at: 1, color: 'gris', dashed: true }],
            alt: `La misma región con dos rebanadas verticales: una roja en x igual a un medio que va de la rama inferior a la rama superior de la parábola, y otra naranja en x igual a dos que va de la recta a la rama superior. Una recta vertical punteada en x igual a uno marca dónde cambia la frontera de abajo.`,
          }),
          caption: r`Con rebanadas verticales la frontera de abajo cambia en $x = 1$: hacen falta dos integrales.`,
        },
      ],
    },

    auditory: {
      script:
        'Hasta ahora cortabas las regiones en tiras verticales. Pero a veces es mejor cortarlas en tiras horizontales, como las capas de un pastel. ' +
        'Cuando la región está limitada por una parábola acostada, de esas que abren hacia la derecha, las tiras horizontales empiezan y terminan siempre en las mismas dos curvas, y con una sola integral resuelves todo. Con tiras verticales tendrías que partir la región en dos. ' +
        'Al cortar en horizontal, cada tira mide lo que está a la derecha menos lo que está a la izquierda, y las variables cambian de papel: ahora todo se escribe en términos de ye, y los límites son valores de ye. ' +
        'Hay otro caso: si dos curvas se cruzan dentro de la región, arriba y abajo se intercambian. Entonces encuentra el cruce, parte la región en ese punto y suma el área de cada parte. Cada parte se calcula con la curva de arriba menos la de abajo.',
      mnemonic: 'Tira horizontal: derecha menos izquierda. Tira vertical: arriba menos abajo.',
      selfTalk: '¿Cómo decides si conviene cortar la región en tiras verticales o en horizontales, y qué haces si las curvas se cruzan?',
    },

    reading: {
      text: r`**Definición.** Si $x = u(y)$ y $x = w(y)$ son continuas en $[c, d]$ y $u(y) \ge w(y)$ allí, el área de la región entre ellas y las rectas $y = c$ y $y = d$ es

$$A = \int_c^d \big( u(y) - w(y) \big)\,\dd y .$$

Se resta «derecha menos izquierda» y los límites son valores de $y$.

**Procedimiento.**

1. Dibuja la región y decide la variable: integra respecto a $y$ si las curvas se describen mejor como $x = h(y)$ o si respecto a $x$ tendrías que partir la región.
2. Escribe cada curva como función de la variable de integración (si hace falta, despeja $x$ en términos de $y$).
3. Halla los límites igualando las expresiones y resolviendo para esa variable.
4. Con un valor de prueba, decide cuál curva queda a la derecha (o arriba).
5. Integra y evalúa con el teorema fundamental del cálculo.

**Cuando las curvas se cruzan.** Si $f$ y $g$ se cruzan en $x = c$ dentro de $[a, b]$, con $f \ge g$ en $[a, c]$ y $g \ge f$ en $[c, b]$, entonces

$$A = \int_a^c \big( f - g \big)\,\dd x + \int_c^b \big( g - f \big)\,\dd x = \int_a^b |f(x) - g(x)|\,\dd x .$$

**Notas.**

- $\int_a^b (f - g)\,\dd x$ sin dividir resta las partes donde $g$ queda arriba: puede dar menos área (incluso $0$).
- Para hallar los cruces: resuelve $f(x) = g(x)$ y conserva solo los que están dentro del intervalo.`,
      terms: [
        { term: 'Rebanada horizontal', def: r`Rectángulo delgado de largo $u(y) - w(y)$ y alto $\dd y$.` },
        { term: 'Punto de cruce', def: r`Valor donde $f(x) = g(x)$; ahí las curvas intercambian los papeles de «arriba» y «abajo».` },
      ],
    },

    kinesthetic: {
      activity: r`Observa la región entre la parábola \azul{$x = y^2$} y la recta \naranja{$x = y + 2$}. Mueve el deslizador $k$ para subir y bajar la rebanada \rojo{roja} (a la altura $y = k$). **Predice** primero: ¿en qué valores de $k$ la rebanada medirá cero? Después: 1) busca la $k$ en la que la rebanada es más larga y anota su longitud; 2) fíjate en la lectura «Área acumulada»: ¿qué valor tiene en $k = 2$? 3) compara con $\int_{-1}^{2} (y + 2 - y^2)\,\dd y$. ¿Coinciden?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -1, max: 2, step: 0.25, value: 0 }],
        graph: graph({
          x: [-1, 5],
          y: [-2, 3],
          implicit: [
            { expr: 'x - y^2', color: 'azul' },
            { expr: 'x - y - 2', color: 'naranja' },
          ],
          areas: [
            { expr: 'sqrt(x)', expr2: '-sqrt(x)', from: 0, to: 1, color: 'verde' },
            { expr: 'sqrt(x)', expr2: 'x - 2', from: 1, to: 4, color: 'verde' },
          ],
          segments: [{ from: ['k^2', 'k'], to: ['k + 2', 'k'], color: 'rojo' }],
          points: [
            { x: 'k^2', y: 'k', color: 'rojo' },
            { x: 'k + 2', y: 'k', color: 'rojo' },
          ],
          alt: `La región entre una parábola azul que abre a la derecha y una recta naranja, sombreada en verde, con un segmento rojo horizontal a la altura k que va de la parábola a la recta.`,
        }),
        readouts: [
          { label: r`Longitud de la rebanada: $(k + 2) - k^2$`, expr: 'k + 2 - k^2', decimals: 2 },
          { label: r`Área acumulada desde $y = -1$`, expr: 'k^2/2 + 2k - k^3/3 + 7/6', decimals: 3 },
        ],
        prompt: r`La rebanada \rojo{roja} mide «derecha menos izquierda» a la altura $y = k$.`,
      },
    },

    formulas: [
      r`A = \int_{c}^{d} \big( x_{\text{der}}(y) - x_{\text{izq}}(y) \big)\,\dd y`,
      r`A = \int_{a}^{c} (f - g)\,\dd x + \int_{c}^{b} (g - f)\,\dd x \quad (\text{cruce en } x = c)`,
    ],

    mistakes: [
      {
        wrong: r`Las curvas $x = y^2$ y $x = y + 2$ se cortan en $(1, -1)$ y $(4, 2)$, así que $A = \int_1^4 (y + 2 - y^2)\,\dd y$`,
        right: r`$A = \int_{-1}^{2} (y + 2 - y^2)\,\dd y$`,
        why: r`Al integrar respecto a $y$ los límites son valores de $y$ ($-1$ y $2$), no de $x$. Los límites siempre son de la variable de integración.`,
      },
      {
        wrong: r`$A = \int_c^d \big( y_{\text{arriba}} - y_{\text{abajo}} \big)\,\dd y$`,
        right: r`$A = \int_c^d \big( x_{\text{derecha}} - x_{\text{izquierda}} \big)\,\dd y$`,
        why: r`Con $\dd y$ las rebanadas son horizontales: su largo es una diferencia de valores de $x$. «Arriba menos abajo» es para rebanadas verticales.`,
      },
      {
        wrong: r`$\int_{-1}^{1} (x^3 - x)\,\dd x = 0$, así que no hay área entre $y = x$ y $y = x^3$`,
        right: r`$\int_{-1}^{0} (x^3 - x)\,\dd x + \int_0^1 (x - x^3)\,\dd x = \tfrac{1}{4} + \tfrac{1}{4} = \tfrac{1}{2}$`,
        why: r`Las curvas se cruzan en $x = 0$: a un lado queda arriba una y al otro lado la otra, y la integral sin dividir resta un área de la otra. Divide en cada cruce.`,
      },
    ],

    realWorld: r`Perfiles de ríos, presas y vasijas suelen describirse a lo ancho como $x$ en función de la altura $y$: el área de la sección se calcula con rebanadas horizontales. Y al comparar dos tasas que se cruzan (por ejemplo, ingresos y costos), el área total entre ellas exige dividir en el cruce.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['parabola-lateral', 'elegir-variable'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'reescribir':
        return lateral(rng, level, true);
      case 'cruce':
        return cruce(rng, level);
      case 'elegir-variable':
        return elegir(rng, level);
      default:
        return lateral(rng, level, false);
    }
  },
});
