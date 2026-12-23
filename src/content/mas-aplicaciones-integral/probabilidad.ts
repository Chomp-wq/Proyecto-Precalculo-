/**
 * Probabilidad con funciones de densidad: hallar la constante que normaliza, calcular
 * probabilidades y medias con integrales (incluidas las impropias) y el modelo exponencial.
 * No usa integración por partes: las medias se resuelven con potencias y la del modelo exponencial se da como dato.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, nIntegrate, evaluate, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { defInt, fr, numStr } from './_mas-aplicaciones-integral';

const VARIANTS = ['constante', 'probabilidad', 'media', 'exponencial'] as const;
type Variant = (typeof VARIANTS)[number];

const X = Poly.x();

/* -------------------------------------------------------------------------- */
/*  Densidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Densidad polinomial en [0, b] o de potencia (p - 1)/x^p en [1, inf). */
interface Pdf {
  kind: 'poly' | 'pot';
  /** Solo `poly`: el polinomio completo f(x). */
  p: Poly;
  /** Solo `poly`: el extremo derecho del soporte. */
  b: number;
  /** Solo `pot`: el exponente. */
  pw: number;
  expr: string;
  tex: string;
  support: string;
}

function polyPdf(rng: Rng, shape: 'lin' | 'cuad' | 'parab', b: number): Pdf {
  let p: Poly;
  if (shape === 'lin') p = Poly.of(0, 0).add(X.scale(fr(2, b * b)));
  else if (shape === 'cuad') p = X.pow(2).scale(fr(3, b ** 3));
  else p = X.mul(Poly.of(-1, b)).scale(fr(6, b ** 3));
  void rng;
  return { kind: 'poly', p, b, pw: 0, expr: p.toExpr('x'), tex: p.toLatex('x'), support: r`0 \le x \le ${b}` };
}

function potPdf(pw: number): Pdf {
  return { kind: 'pot', p: Poly.constant(0), b: 0, pw, expr: `${pw - 1}/x^${pw}`, tex: r`\frac{${pw - 1}}{x^{${pw}}}`, support: r`x \ge 1` };
}

const INF = Infinity;

function prob(d: Pdf, c: number, e: number): Frac {
  if (d.kind === 'poly') return defInt(d.p, c, e);
  const tail = (t: number): Frac => (t === INF ? fr(0) : fr(1, t ** (d.pw - 1)));
  return tail(c).sub(tail(e));
}

function meanOf(d: Pdf): Frac {
  return d.kind === 'poly' ? defInt(X.mul(d.p), 0, d.b) : fr(d.pw - 1, d.pw - 2);
}

function pdfFigure(d: Pdf, c: number, e: number, alt: string): ReturnType<typeof graph> {
  const xMax = d.kind === 'poly' ? d.b + 1 : 8;
  const x0 = d.kind === 'poly' ? 0 : 1;
  let ymax = 0;
  for (let i = 0; i <= 80; i++) {
    const x = x0 + ((xMax - x0) * i) / 80;
    const v = evaluate(d.expr, { x });
    if (Number.isFinite(v)) ymax = Math.max(ymax, v);
  }
  const yTop = Math.ceil(ymax * 10 * 1.2) / 10;
  const hi = e === INF ? xMax : Math.min(e, xMax);
  const domEnd = d.kind === 'poly' ? d.b : xMax;
  return graph({
    x: [0, xMax],
    y: [0, yTop],
    fns: [{ expr: d.expr, color: 'azul', domain: [x0, domEnd] }],
    areas: [{ expr: d.expr, from: c, to: hi, color: 'azul' }],
    vlines: [{ at: c, dashed: true, color: 'rojo' }, ...(e === INF ? [] : [{ at: e, dashed: true, color: 'rojo' as const }])],
    xLabel: r`x`,
    yLabel: r`f`,
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Contextos                                                                  */
/* -------------------------------------------------------------------------- */

const CTX_POLY = [
  { v: 'el tiempo de espera de un cliente', unit: 'minutos' },
  { v: 'la concentración de un contaminante en una muestra', unit: 'mg/L' },
  { v: 'la distancia entre un punto de caída y el centro de un blanco', unit: 'metros' },
];
const CTX_POT = [
  { v: 'el tamaño de un archivo descargado', unit: 'MB' },
  { v: 'la cantidad de datos que consume una sesión', unit: 'GB' },
  { v: 'el tiempo de reparación de un equipo', unit: 'horas' },
];

/* -------------------------------------------------------------------------- */
/*  Variante: constante (hallar k)                                             */
/* -------------------------------------------------------------------------- */

function constante(rng: Rng, level: Level): Problem {
  type K = 'lin' | 'cuad' | 'parab' | 'pot' | 'exp';
  const kinds: K[] = level === 1 ? ['lin', 'cuad'] : level === 2 ? ['cuad', 'parab', 'pot'] : ['parab', 'pot', 'exp'];
  const t = rng.pick(kinds);
  const ctx = t === 'pot' || t === 'exp' ? rng.pick(CTX_POT) : rng.pick(CTX_POLY);
  const common = {
    variant: 'constante',
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Una densidad de probabilidad cumple $\int f(x)\,\dd x = 1$ sobre todo su dominio. Plantea esa condición con $k$ sin determinar.`,
      r`Saca $k$ de la integral (es una constante), calcula la integral que queda y despeja $k$.`,
    ],
  };
  if (t === 'exp') {
    const m = rng.int(2, 5);
    const k = fr(1, m);
    return {
      ...common,
      statement: r`Sea $X$ ${ctx.v} (en ${ctx.unit}), con densidad $f(x) = k\,e^{-x/${m}}$ para $x \ge 0$ y $f(x) = 0$ en otro caso. Halla el valor de la constante $k$ para que $f$ sea una densidad de probabilidad. Escribe $k$ como fracción simplificada.`,
      figure: graph({
        x: [0, m * 5],
        y: [0, 1],
        fns: [{ expr: `e^(-x/${m})`, color: 'azul', domain: [0, m * 5] }],
        areas: [{ expr: `e^(-x/${m})`, from: 0, to: m * 5, color: 'azul' }],
        xLabel: r`x`,
        yLabel: r`f/k`,
        alt: 'Curva azul que decrece rápidamente desde su valor máximo en cero y se acerca al eje horizontal; el área bajo ella debe ser uno.',
      }),
      answer: ans.frac(k),
      oracle: { kind: 'value', expr: String(1 / nIntegrate((x) => Math.exp(-x / m), 0, 60 * m)) },
      traps: [{ answer: String(m), message: r`Ese es el valor de la integral $\int_{0}^{\infty} e^{-x/${m}}\,\dd x = ${m}$. Como $k\cdot ${m} = 1$, $k$ es su **recíproco**.` }],
      solution: [
        step(r`Una densidad debe tener área total $1$. El dominio llega hasta infinito, así que la integral es impropia.`, r`\int_{0}^{\infty} k\,e^{-x/${m}}\,\dd x = 1`),
        step(
          r`Calcula la integral sin $k$ usando un límite: $\int e^{-x/${m}}\,\dd x = -${m}\,e^{-x/${m}}$.`,
          r`\int_{0}^{\infty} e^{-x/${m}}\,\dd x = \lim_{t\to\infty}\left[-${m}\,e^{-x/${m}}\right]_{0}^{t} = \lim_{t\to\infty}\left(-${m}\,e^{-t/${m}} + ${m}\right) = ${m}`,
          { prompt: r`¿Cuánto vale $\int_{0}^{\infty} e^{-x/${m}}\,\dd x$?`, answer: ans.num(m) },
        ),
        step(r`La condición queda $k\cdot ${m} = 1$; despeja.`, r`k = \frac{1}{${m}}`),
      ],
    };
  }
  if (t === 'pot') {
    const pw = level === 2 ? rng.pick([3, 4]) : rng.pick([4, 5]);
    const k = pw - 1;
    return {
      ...common,
      statement: r`Sea $X$ ${ctx.v} (en ${ctx.unit}), con densidad $f(x) = \dfrac{k}{x^{${pw}}}$ para $x \ge 1$ y $f(x) = 0$ para $x < 1$. Halla el valor de la constante $k$ para que $f$ sea una densidad de probabilidad.`,
      figure: pdfFigure(potPdf(pw), 1, INF, 'Curva azul que decrece desde su valor máximo en equis igual a uno y se acerca al eje horizontal; el área bajo ella, hacia la derecha, debe ser uno.'),
      answer: ans.num(k),
      oracle: { kind: 'value', expr: String(1 / nIntegrate((x) => 1 / x ** pw, 1, 1e6 ** (1 / (pw - 1)) * 1e3)) },
      traps: [{ answer: String(fr(1, pw - 1).toNumber()), message: r`Ese es el valor de $\int_{1}^{\infty} x^{-${pw}}\,\dd x$. La condición es $k$ **por** esa integral igual a $1$; hay que despejar $k$.` }],
      solution: [
        step(r`El área total bajo una densidad es $1$. Aquí la integral es impropia (hasta infinito).`, r`\int_{1}^{\infty} \frac{k}{x^{${pw}}}\,\dd x = 1`),
        step(
          r`Calcula $\int_{1}^{\infty} x^{-${pw}}\,\dd x$ con un límite. La antiderivada de $x^{-${pw}}$ es $\frac{x^{${1 - pw}}}{${1 - pw}}$.`,
          r`\int_{1}^{\infty} x^{-${pw}}\,\dd x = \lim_{t\to\infty}\left[-\frac{1}{${pw - 1}\,x^{${pw - 1}}}\right]_{1}^{t} = 0 + \frac{1}{${pw - 1}} = \frac{1}{${pw - 1}}`,
          { prompt: r`¿Cuánto vale $\int_{1}^{\infty} x^{-${pw}}\,\dd x$? (fracción simplificada)`, answer: ans.frac(fr(1, pw - 1)) },
        ),
        step(r`La condición queda $\frac{k}{${pw - 1}} = 1$; despeja.`, r`k = ${k}`),
      ],
    };
  }
  const b = rng.int(2, level === 1 ? 4 : 5);
  const shape = t as 'lin' | 'cuad' | 'parab';
  const g = shape === 'lin' ? X : shape === 'cuad' ? X.pow(2) : X.mul(Poly.of(-1, b));
  const gTex = shape === 'lin' ? 'x' : shape === 'cuad' ? 'x^{2}' : `x\\left(${b} - x\\right)`;
  const gExpr = g.toExpr('x');
  const I = defInt(g, 0, b);
  const k = fr(1).div(I);
  const kPoly = g.scale(k);
  const gAnti = g.integ().toLatex('x');
  return {
    ...common,
    statement: r`Sea $X$ ${ctx.v} (en ${ctx.unit}), con densidad $f(x) = k\,${gTex}$ para $0 \le x \le ${b}$ y $f(x) = 0$ fuera de ese intervalo. Halla el valor de la constante $k$ para que $f$ sea una densidad de probabilidad. Escribe $k$ como entero o fracción simplificada.`,
    figure: graph({
      x: [0, b + 1],
      y: [0, Math.ceil(Math.max(...Array.from({ length: 41 }, (_, i) => evaluate(kPoly.toExpr('x'), { x: (b * i) / 40 }))) * 12) / 10],
      fns: [{ expr: kPoly.toExpr('x'), color: 'azul', domain: [0, b] }],
      areas: [{ expr: kPoly.toExpr('x'), from: 0, to: b, color: 'azul' }],
      xLabel: r`x`,
      yLabel: r`f`,
      alt: `Curva azul definida entre cero y ${b}, con el área bajo ella sombreada; esa área debe ser igual a uno.`,
    }),
    answer: ans.frac(k),
    oracle: { kind: 'value', expr: String(1 / nIntegrate((x) => evaluate(gExpr, { x }), 0, b)) },
    traps: [{ answer: ex.frac(I.n, I.d), message: r`Ese es el valor de $\int_{0}^{${b}} ${gTex}\,\dd x$. La condición es $k$ **por** esa integral igual a $1$; despeja $k$.` }],
    solution: [
      step(r`En una densidad, el área total vale $1$ en todo su dominio, que aquí es $[0, ${b}]$.`, r`\int_{0}^{${b}} k\,${gTex}\,\dd x = 1`),
      step(
        r`Saca $k$ de la integral y calcula la integral que queda.`,
        r`\int_{0}^{${b}} ${gTex}\,\dd x = \left[${gAnti}\right]_{0}^{${b}} = ${fmt.num(I)}`,
        { prompt: r`¿Cuánto vale $\int_{0}^{${b}} ${gTex}\,\dd x$? (entero o fracción simplificada)`, answer: ans.frac(I) },
      ),
      step(r`La condición queda $k\cdot ${fmt.num(I)} = 1$; despeja $k$.`, r`k = \frac{1}{${fmt.num(I)}} = ${fmt.num(k)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: probabilidad                                                     */
/* -------------------------------------------------------------------------- */

function probabilidad(rng: Rng, level: Level): Problem {
  const usePot = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.5);
  let d: Pdf;
  let c: number;
  let e: number;
  let kind: 'intervalo' | 'cola' | 'inicio';
  const ctx = usePot ? rng.pick(CTX_POT) : rng.pick(CTX_POLY);
  if (usePot) {
    d = potPdf(level === 2 ? rng.pick([2, 3]) : rng.pick([3, 4, 5]));
    kind = rng.pick(['cola', 'intervalo']);
    c = rng.int(2, 4);
    e = kind === 'cola' ? INF : c + rng.int(1, 3);
  } else {
    const b = rng.int(2, level === 1 ? 4 : 6) * (level === 3 ? 1 : 1);
    d = polyPdf(rng, level === 1 ? rng.pick(['lin', 'cuad']) : rng.pick(['cuad', 'parab', 'lin']), b);
    kind = level === 1 ? rng.pick(['intervalo', 'inicio']) : rng.pick(['intervalo', 'inicio', 'cola']);
    if (kind === 'intervalo') {
      c = rng.int(0, b - 2);
      e = c + rng.int(1, b - c - 1 || 1);
      if (e > b) e = b;
      if (e <= c) {
        c = 0;
        e = 1;
      }
    } else if (kind === 'inicio') {
      c = 0;
      e = rng.int(1, b - 1);
    } else {
      c = rng.int(1, b - 1);
      e = b;
    }
  }
  const P = prob(d, c, e);
  const sym = kind === 'cola' ? r`P(X \ge ${c})` : kind === 'inicio' ? r`P(X \le ${e})` : r`P(${c} \le X \le ${e})`;
  const intTex = e === INF ? r`\int_{${c}}^{\infty}` : r`\int_{${c}}^{${e}}`;
  const lim = e === INF ? 'inf' : e;
  const traps: { answer: string; message: string }[] = [];
  const comp = fr(1).sub(P);
  if (!comp.isZero() && !comp.equals(P)) traps.push({ answer: ex.frac(comp.n, comp.d), message: r`Ese número es el complemento, $1 - P$. Revisa qué región pide el enunciado y qué región integraste.` });
  const antiLine = d.kind === 'poly' ? r`${intTex} \left(${d.tex}\right)\dd x = \left[${d.p.integ().toLatex('x')}\right]_{${c}}^{${e}} = ${fmt.num(P)}` : e === INF
    ? r`\int_{${c}}^{\infty} \frac{${d.pw - 1}}{x^{${d.pw}}}\,\dd x = \lim_{t\to\infty}\left[-x^{${1 - d.pw}}\right]_{${c}}^{t} = 0 + \frac{1}{${c ** (d.pw - 1)}} = ${fmt.num(P)}`
    : r`\int_{${c}}^{${e}} \frac{${d.pw - 1}}{x^{${d.pw}}}\,\dd x = \left[-x^{${1 - d.pw}}\right]_{${c}}^{${e}} = \frac{1}{${c ** (d.pw - 1)}} - \frac{1}{${e ** (d.pw - 1)}} = ${fmt.num(P)}`;
  const antiTex = d.kind === 'poly' ? d.p.integ().toLatex('x') : r`-x^{${1 - d.pw}}`;
  const numAt = (t: number): Frac => (d.kind === 'poly' ? d.p.integ().eval(t) : fr(-1, t ** (d.pw - 1)));
  const probSteps: Problem['solution'] = [
    step(
      r`La probabilidad es el área bajo la densidad en la región pedida: se integra $f$ entre los límites correspondientes${e === INF ? ' (impropia, porque no hay cota superior)' : ''}.`,
      r`${sym} = ${intTex} f(x)\,\dd x`,
    ),
    step(
      r`Busca una antiderivada de $f(x)$ (sin constante).`,
      r`\int f(x)\,\dd x = ${antiTex}`,
      d.kind === 'poly' && c === 0
        ? undefined
        : { prompt: r`¿Cuánto vale la antiderivada $${antiTex}$ en $x = ${c}$? (entero o fracción simplificada)`, answer: ans.frac(numAt(c)) },
    ),
    step(r`Evalúa en los límites${e === INF ? ' (el límite en infinito vale $0$)' : ''} y resta.`, antiLine),
  ];
  return {
    variant: 'probabilidad',
    statement: r`Sea $X$ ${ctx.v} (en ${ctx.unit}), con densidad $f(x) = ${d.tex}$ para $${d.support}$ y $f(x) = 0$ en otro caso. Calcula $${sym}$. Escribe el resultado como fracción simplificada.`,
    figure: pdfFigure(d, c, e, `Curva azul de densidad de probabilidad; el área sombreada entre las rectas rojas punteadas es la probabilidad pedida.`),
    answer: ans.frac(P),
    oracle: { kind: 'integral', f: d.expr, a: c, b: lim },
    traps,
    seconds: level === 1 ? 90 : level === 2 ? 120 : 150,
    hints: [
      r`La probabilidad de que $X$ caiga en una región es el área bajo $f$ en esa región: $P = \int f(x)\,\dd x$ con los límites de la región.`,
      r`Integra $f(x)$ término a término, evalúa en los límites y resta${e === INF ? '; en el límite superior infinito el valor tiende a $0$' : ''}.`,
    ],
    solution: probSteps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: media                                                            */
/* -------------------------------------------------------------------------- */

function media(rng: Rng, level: Level): Problem {
  let d: Pdf;
  let unit: string;
  let ctxV: string;
  if (level >= 2 && rng.bool(0.5)) {
    d = potPdf(rng.pick(level === 2 ? [3, 4] : [3, 4, 5, 6]));
    const c = rng.pick(CTX_POT);
    unit = c.unit;
    ctxV = c.v;
  } else {
    const b = rng.pick(level === 1 ? [2, 3, 4, 6] : [2, 3, 4, 5, 6]);
    d = polyPdf(rng, level === 1 ? rng.pick(['lin', 'cuad']) : rng.pick(['lin', 'cuad', 'cuad']), b);
    const c = rng.pick(CTX_POLY);
    unit = c.unit;
    ctxV = c.v;
  }
  const mu = meanOf(d);
  const xf = d.kind === 'poly' ? X.mul(d.p) : null;
  const traps: { answer: string; message: string }[] = [];
  if (d.kind === 'poly') {
    const mid = fr(d.b, 2);
    if (!mid.equals(mu)) traps.push({ answer: ex.frac(mid.n, mid.d), message: r`Ese es el punto medio del intervalo. La media sería ese valor solo si la densidad fuera uniforme; aquí hay que integrar $x\,f(x)$.` });
  } else {
    traps.push({ answer: '1', message: r`Ese es el $\int f(x)\,\dd x$ (el área total, siempre $1$). La media es $\int x\,f(x)\,\dd x$: falta el factor $x$ en el integrando.` });
  }
  const solution: Problem['solution'] =
    d.kind === 'poly'
      ? [
          step(r`La media (valor esperado) de una variable con densidad $f$ es $\mu = \int x\,f(x)\,\dd x$ sobre el dominio. Aquí el dominio es $[0, ${d.b}]$.`, r`\mu = \int_{0}^{${d.b}} x\,f(x)\,\dd x`),
          step(r`Multiplica por $x$ dentro de la integral para tener un solo polinomio.`, r`x\,f(x) = x\left(${d.tex}\right) = ${xf!.toLatex('x')}`, { prompt: r`¿Cuál es el exponente de $x$ en el término principal de $x\,f(x)$?`, answer: ans.num(xf!.degree) }),
          step(r`Integra y evalúa de $0$ a $${d.b}$.`, r`\mu = \int_{0}^{${d.b}} \left(${xf!.toLatex('x')}\right)\dd x = \left[${xf!.integ().toLatex('x')}\right]_{0}^{${d.b}} = ${fmt.num(mu)}\ \text{${unit}}`),
        ]
      : [
          step(r`La media es $\mu = \int x\,f(x)\,\dd x$ sobre el dominio $[1, \infty)$: integral impropia.`, r`\mu = \int_{1}^{\infty} x\cdot\frac{${d.pw - 1}}{x^{${d.pw}}}\,\dd x`),
          step(r`Simplifica el integrando con leyes de exponentes.`, r`x\cdot\frac{${d.pw - 1}}{x^{${d.pw}}} = \frac{${d.pw - 1}}{x^{${d.pw - 1}}}`, { prompt: r`¿Con qué exponente queda $x$ en el denominador?`, answer: ans.num(d.pw - 1) }),
          step(
            r`Calcula la integral impropia con un límite; el término en infinito vale $0$ porque el exponente es mayor que $1$.`,
            r`\mu = \lim_{t\to\infty}\left[-\frac{${d.pw - 1}}{${d.pw - 2 === 1 ? 'x' : `${d.pw - 2}\\,x^{${d.pw - 2}}`}}\right]_{1}^{t} = 0 + ${fmt.num(mu)} = ${fmt.num(mu)}\ \text{${unit}}`,
          ),
        ];
  return {
    variant: 'media',
    statement: r`Sea $X$ ${ctxV} (en ${unit}), con densidad $f(x) = ${d.tex}$ para $${d.support}$ y $f(x) = 0$ en otro caso. Calcula la media $\mu = \int x\,f(x)\,\dd x$. Escribe el resultado como entero o fracción simplificada.`,
    figure: pdfFigure(d, d.kind === 'poly' ? 0 : 1, d.kind === 'poly' ? d.b : INF, 'Curva azul de densidad de probabilidad con su región bajo la curva sombreada; la media es el punto de equilibrio de esa región sobre el eje horizontal.'),
    answer: ans.frac(mu, 1, { unit }),
    oracle: { kind: 'integral', f: `x*(${d.expr})`, a: d.kind === 'poly' ? 0 : 1, b: d.kind === 'poly' ? d.b : 'inf' },
    traps,
    seconds: level === 1 ? 90 : level === 2 ? 120 : 150,
    hints: [
      r`Forma el integrando $x\,f(x)$ y simplifica antes de integrar.`,
      d.kind === 'poly' ? r`Integra término a término y evalúa de $0$ a $${d.b}$.` : r`Integra con la regla de la potencia y toma el límite cuando $t \to \infty$ (el término con $t$ tiende a $0$).`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: exponencial                                                      */
/* -------------------------------------------------------------------------- */

const expE = (e: Frac): string => (e.d === 1 ? `e^(-${e.n})` : `e^(-${e.n}/${e.d})`);
const expTex = (e: Frac): string => (e.d === 1 ? r`e^{-${e.n}}` : r`e^{-\frac{${e.n}}{${e.d}}}`);

function exponencial(rng: Rng, level: Level): Problem {
  const CTX = [
    { v: 'la duración de una llamada de atención al cliente', unit: 'minutos', t: 'minutos' },
    { v: 'la vida útil de un componente electrónico', unit: 'años', t: 'años' },
    { v: 'el tiempo entre la llegada de dos autobuses a una estación', unit: 'minutos', t: 'minutos' },
  ];
  const ctx = rng.pick(CTX);
  const mu = rng.pick([2, 4, 5, 10]);
  const kind = level === 1 ? 'cola' : level === 2 ? rng.pick(['cola', 'intervalo']) : rng.pick(['mediana', 'intervalo']);
  const dens = r`f(t) = \frac{1}{${mu}}\,e^{-t/${mu}}`;
  const head = r`Sea $T$ ${ctx.v} (en ${ctx.unit}), con densidad $${dens}$ para $t \ge 0$ (media de ${mu} ${ctx.unit}; en otro caso $f(t) = 0$).`;
  const base = { variant: 'exponencial', calc: true as const };
  const fig = (from: number, to: number | typeof INF) =>
    graph({
      x: [0, mu * 4],
      y: [0, Math.ceil(10 / mu) / 10 + 0.05],
      fns: [{ expr: `e^(-x/${mu})/${mu}`, color: 'azul', domain: [0, mu * 4] }],
      areas: [{ expr: `e^(-x/${mu})/${mu}`, from, to: to === INF ? mu * 4 : to, color: 'azul' }],
      vlines: [{ at: from, dashed: true, color: 'rojo' }, ...(to === INF ? [] : [{ at: to, dashed: true, color: 'rojo' as const }])],
      xLabel: r`t`,
      yLabel: r`f`,
      alt: 'Curva azul que decrece desde el valor máximo en cero hacia el eje horizontal; el área sombreada es la probabilidad pedida.',
    });
  if (kind === 'cola') {
    const bb = mu * rng.pick([1, 2, 3]) + rng.pick([0, mu / 2 === Math.floor(mu / 2) ? mu / 2 : 0]);
    const e1 = fr(bb, mu);
    return {
      ...base,
      statement: r`${head} Calcula la probabilidad de que $T$ sea mayor que ${bb} ${ctx.unit}, $P(T > ${bb})$. Escribe el valor exacto.`,
      figure: fig(bb, INF),
      answer: ans.exact(expE(e1)),
      oracle: { kind: 'integral', f: `e^(-x/${mu})/${mu}`, a: bb, b: 'inf' },
      traps: [{ answer: `1 - ${expE(e1)}`, message: r`Ese es $P(T \le ${bb})$, la región de la izquierda. El enunciado pide la **cola** derecha, $P(T > ${bb})$.` }],
      seconds: 100,
      hints: [
        r`$P(T > ${bb}) = \int_{${bb}}^{\infty} f(t)\,\dd t$, una integral impropia.`,
        r`Una antiderivada de $\frac{1}{${mu}}e^{-t/${mu}}$ es $-e^{-t/${mu}}$ (compruébalo derivando). El término en infinito vale $0$.`,
      ],
      solution: [
        step(r`La probabilidad es el área bajo la densidad desde ${bb} hasta infinito.`, r`P(T > ${bb}) = \int_{${bb}}^{\infty} \frac{1}{${mu}}\,e^{-t/${mu}}\,\dd t`),
        step(r`Una antiderivada es $-e^{-t/${mu}}$ (al derivar, el factor $-\frac{1}{${mu}}$ de la cadena cancela el signo menos y deja $\frac{1}{${mu}}e^{-t/${mu}}$).`, r`\int \frac{1}{${mu}}\,e^{-t/${mu}}\,\dd t = -e^{-t/${mu}}`, { prompt: r`¿A qué tiende $-e^{-t/${mu}}$ cuando $t \to \infty$?`, answer: ans.num(0) }),
        step(r`Evalúa con un límite en el extremo superior.`, r`\lim_{s\to\infty}\left[-e^{-t/${mu}}\right]_{${bb}}^{s} = 0 + ${expTex(e1)} = ${expTex(e1)}`),
      ],
    };
  }
  if (kind === 'intervalo') {
    const c = mu * rng.int(0, 1);
    const d2 = c + mu * rng.int(1, 2);
    const ea = fr(c, mu);
    const eb = fr(d2, mu);
    const first = c === 0 ? '1' : expE(ea);
    const firstTex = c === 0 ? '1' : expTex(ea);
    return {
      ...base,
      statement: r`${head} Calcula la probabilidad de que $T$ esté entre ${c} y ${d2} ${ctx.unit}, $P(${c} \le T \le ${d2})$. Escribe el valor exacto.`,
      figure: fig(c, d2),
      answer: ans.exact(`${first} - ${expE(eb)}`),
      oracle: { kind: 'integral', f: `e^(-x/${mu})/${mu}`, a: c, b: d2 },
      traps: [{ answer: `1 - ${expE(eb)}`, message: c === 0 ? '' : r`Ese es $P(T \le ${d2})$: falta restar la parte de $0$ a ${c}.` }].filter((tr) => tr.message !== ''),
      seconds: 120,
      hints: [
        r`$P(${c} \le T \le ${d2}) = \int_{${c}}^{${d2}} f(t)\,\dd t$.`,
        r`Una antiderivada de $\frac{1}{${mu}}e^{-t/${mu}}$ es $-e^{-t/${mu}}$. Evalúa en los dos límites y resta.`,
      ],
      solution: [
        step(r`La probabilidad es el área bajo la densidad entre ${c} y ${d2}.`, r`P(${c} \le T \le ${d2}) = \int_{${c}}^{${d2}} \frac{1}{${mu}}\,e^{-t/${mu}}\,\dd t`),
        step(r`Una antiderivada es $-e^{-t/${mu}}$ (el factor $-\frac{1}{${mu}}$ de la regla de la cadena cancela el signo menos).`, r`\int \frac{1}{${mu}}\,e^{-t/${mu}}\,\dd t = -e^{-t/${mu}}`),
        step(r`Evalúa en los límites: arriba menos abajo.`, r`\left[-e^{-t/${mu}}\right]_{${c}}^{${d2}} = -${expTex(eb)} + ${c === 0 ? 'e^{0}' : expTex(ea)} = ${firstTex} - ${expTex(eb)}`, { prompt: r`¿Cuánto vale $e^{0}$?`, answer: ans.num(1) }),
      ],
    };
  }
  // Mediana: P(T > m) = 1/2.
  const mval = fr(mu);
  return {
    ...base,
    statement: r`${head} La **mediana** $m$ es el tiempo tal que $P(T \le m) = \frac{1}{2}$. Calcula $m$ de forma exacta, en ${ctx.unit}.`,
    figure: fig(0, mu * Math.LN2),
    answer: ans.exact(ex.terms([[mval, 'ln(2)']]), { unit: ctx.unit }),
    oracle: { kind: 'value', expr: `${mu}*ln(2)` },
    traps: [{ answer: String(mu), message: r`Ese es el valor de la **media**. En esta distribución la mediana es menor que la media porque la cola derecha es larga; plantea $P(T \le m) = \frac{1}{2}$.` }],
    seconds: 150,
    hints: [
      r`Primero encuentra $P(T \le m) = \int_{0}^{m} f(t)\,\dd t$ en términos de $m$.`,
      r`Iguala ese resultado a $\frac{1}{2}$ y despeja $m$ usando logaritmo natural.`,
    ],
    solution: [
      step(r`Calcula la probabilidad acumulada hasta $m$.`, r`P(T \le m) = \int_{0}^{m} \frac{1}{${mu}}\,e^{-t/${mu}}\,\dd t = \left[-e^{-t/${mu}}\right]_{0}^{m} = 1 - e^{-m/${mu}}`, { prompt: r`¿Cuánto vale $-e^{-t/${mu}}$ en $t = 0$?`, answer: ans.num(-1) }),
      step(r`Iguala a $\frac{1}{2}$ y aísla la exponencial.`, r`1 - e^{-m/${mu}} = \frac{1}{2} \;\Rightarrow\; e^{-m/${mu}} = \frac{1}{2}`),
      step(r`Aplica $\ln$ a ambos lados y despeja $m$ (recuerda que $\ln\frac{1}{2} = -\ln 2$).`, r`-\frac{m}{${mu}} = -\ln 2 \;\Rightarrow\; m = ${fmt.terms([[mval, r`\ln 2`]])}\ \text{${ctx.unit}}`),
    ],
  };
}

void numStr;

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/probabilidad',

  lesson: {
    intro: r`Una **función de densidad de probabilidad** $f$ describe una cantidad aleatoria $X$ que puede tomar cualquier valor de un intervalo: la probabilidad de que $X$ caiga en una región es el **área** bajo $f$ en esa región. Por eso las integrales (a veces impropias) calculan probabilidades, y $\int x\,f(x)\,\dd x$ da la media.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es la densidad $f(x) = \frac{3}{64}x^{2}$ en $[0, 4]$. El área \azul{sombreada} entre las rectas \rojo{rojas} es la probabilidad de que $X$ esté entre $c = 1$ y $d = 3$:

$$P(\rojo{1} \le X \le \rojo{3}) = \int_{\rojo{1}}^{\rojo{3}} f(x)\,\dd x = \left[\frac{x^{3}}{64}\right]_{1}^{3} = \frac{27 - 1}{64} = \frac{13}{32}$$

El área **total** bajo la curva siempre es $1$; el punto \verde{verde} es la media $\mu = \frac{3}{4}\cdot 4 = 3$, donde la región se equilibra.

En la segunda figura la densidad $f(t) = \frac{1}{4}e^{-t/4}$ no termina nunca: la cola se extiende hasta infinito. Aun así el área \azul{azul} desde $\rojo{t = 4}$ es finita, una integral **impropia**:

$$P(T > \rojo{4}) = \int_{\rojo{4}}^{\infty} \frac{1}{4}e^{-t/4}\,\dd t = e^{-1}$$`,
      figures: [
        {
          figure: graph({
            x: [0, 5],
            y: [0, 0.9],
            fns: [{ expr: '(3/64)*x^2', color: 'azul', domain: [0, 4] }],
            areas: [{ expr: '(3/64)*x^2', from: 1, to: 3, color: 'azul' }],
            vlines: [{ at: 1, dashed: true, color: 'rojo' }, { at: 3, dashed: true, color: 'rojo' }],
            points: [{ x: 3, y: 0, color: 'verde', label: r`\mu = 3` }],
            xLabel: r`x`,
            yLabel: r`f`,
            alt: 'Curva azul creciente entre cero y cuatro. El área bajo ella entre las rectas rojas punteadas en uno y en tres está sombreada. Un punto verde sobre el eje marca la media en tres.',
          }),
          caption: r`El área \azul{azul} entre \rojo{1} y \rojo{3} es $\frac{13}{32}$ y el área total bajo la curva es $1$.`,
        },
        {
          figure: graph({
            x: [0, 16],
            y: [0, 0.3],
            fns: [{ expr: 'e^(-x/4)/4', color: 'azul', domain: [0, 16] }],
            areas: [{ expr: 'e^(-x/4)/4', from: 4, to: 16, color: 'azul' }],
            vlines: [{ at: 4, dashed: true, color: 'rojo' }],
            xLabel: r`t`,
            yLabel: r`f`,
            alt: 'Curva azul que decrece desde cero hacia el eje horizontal; el área a la derecha de la recta roja punteada en cuatro está sombreada y se extiende hacia infinito.',
          }),
          caption: r`La cola \azul{azul} a partir de \rojo{4} es infinita en longitud pero su área es finita: $e^{-1} \approx 0.368$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una densidad de probabilidad es una curva que nunca baja de cero, y el área total debajo de ella vale exactamente uno. Es como repartir una unidad de pintura sobre el eje horizontal. ' +
        'Para saber la probabilidad de que la cantidad aleatoria caiga entre dos valores, miras el área debajo de la curva entre esos dos valores. Entonces, la probabilidad es una integral. ' +
        'Si la curva tiene una constante desconocida, la encuentras usando la condición de que el área total es uno. Integras, igualas a uno, y despejas. ' +
        'Hay densidades que se extienden sin fin hacia la derecha. Su área total sigue siendo uno, porque la cola se hace tan delgada que el área restante es finita. Para calcularla usas una integral impropia: integras hasta un valor, y después ves a dónde tiende el resultado cuando ese valor crece sin límite. ' +
        'Por último, la media es el punto de equilibrio. Se obtiene integrando cada valor multiplicado por su densidad.',
      mnemonic: 'Probabilidad es área. El área total es uno. La media es la integral de x por la densidad.',
      selfTalk: '¿Cómo le explicarías a alguien por qué el área total debajo de una densidad tiene que ser uno, y cómo usas eso para encontrar una constante desconocida?',
    },

    reading: {
      text: r`**Densidad de probabilidad.** Una función $f$ es una **densidad** de probabilidad si $f(x) \ge 0$ y $\int_{-\infty}^{\infty} f(x)\,\dd x = 1$. Si $X$ es la variable aleatoria, entonces

$$P(a \le X \le b) = \int_{a}^{b} f(x)\,\dd x.$$

Si $f(x) = 0$ fuera de un intervalo, solo se integra en él. Para variables continuas $P(X = a) = 0$, así que $\le$ y $<$ dan la misma probabilidad.

**Media.** El valor esperado (o media) de $X$ es

$$\mu = \int_{-\infty}^{\infty} x\,f(x)\,\dd x.$$

**Colas infinitas.** Si el dominio no está acotado, la integral es impropia: $\int_{a}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{a}^{t} f(x)\,\dd x$.

**Distribución exponencial.** Con media $\mu > 0$, la densidad $f(t) = \frac{1}{\mu}e^{-t/\mu}$ para $t \ge 0$ cumple $P(T > b) = e^{-b/\mu}$ y su media es $\mu$. Su **mediana** $m$ cumple $P(T \le m) = \frac{1}{2}$, es decir $m = \mu\ln 2$.

**Procedimiento.**

1. Identifica el dominio y la región pedida en el enunciado.
2. Si hay una constante $k$, usa $\int f = 1$ para determinarla.
3. Integra $f$ (o $x\,f$) con los límites de la región; si un límite es infinito, usa un límite.
4. Revisa el resultado: una probabilidad está entre $0$ y $1$, y la media debe quedar dentro del dominio.

**Notas.**

- $\int_{1}^{\infty} \frac{1}{x^{p}}\,\dd x = \frac{1}{p - 1}$ si $p > 1$ (converge).
- Para la media de $f(x) = \frac{p-1}{x^{p}}$ con $x \ge 1$ se necesita $p > 2$; si $1 < p \le 2$, la densidad existe pero su media es infinita.`,
      terms: [
        { term: 'Función de densidad', def: r`Función $f \ge 0$ con área total $1$; el área bajo ella en una región es la probabilidad de esa región.` },
        { term: 'Media', def: r`$\mu = \int x\,f(x)\,\dd x$: el punto de equilibrio de la distribución.` },
        { term: 'Distribución exponencial', def: r`Densidad $\frac{1}{\mu}e^{-t/\mu}$ para $t \ge 0$; modela tiempos de espera.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la densidad exponencial $f(t) = \frac{1}{\mu}e^{-t/\mu}$ y la cola $P(T > b)$. **Predice** antes de mover: si aumentas la media $\mu$ con $b$ fijo, ¿la probabilidad de esperar más de $b$ sube o baja? Haz esto: 1) con $\mu = 4$ y $b = 4$, anota $P(T > b)$; 2) duplica $\mu$ y vuelve a anotar; 3) busca el valor de $b$ donde la probabilidad queda más cerca de $0.5$ (compáralo con $\mu\ln 2 \approx 0.69\,\mu$); 4) comprueba tu hallazgo con la lectura.`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 1, max: 8, step: 0.5, value: 4 },
          { name: 'b', label: 'b', min: 0, max: 12, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [0, 16],
          y: [0, 1.05],
          fns: [{ expr: 'e^(-x/m)/m', color: 'azul', domain: [0, 16] }],
          areas: [{ expr: 'e^(-x/m)/m', from: 'b', to: 16, color: 'azul' }],
          vlines: [{ at: 'b', dashed: true, color: 'rojo' }],
          xLabel: r`t`,
          yLabel: r`f`,
          alt: 'Curva azul de densidad exponencial; el área a la derecha de la recta roja punteada, que se puede mover, es la probabilidad de la cola.',
        }),
        readouts: [
          { label: r`$P(T > b) = e^{-b/\mu}$`, expr: 'e^(-b/m)', decimals: 4 },
          { label: r`Mediana $\mu\ln 2$`, expr: 'm*ln(2)', decimals: 3 },
        ],
        prompt: r`El área \azul{azul} a la derecha de la recta \rojo{roja} es $P(T > b)$. Cambia $\mu$ y $b$ y observa cómo cambia.`,
      },
    },

    formulas: [
      r`P(a \le X \le b) = \int_{a}^{b} f(x)\,\dd x, \qquad \int_{-\infty}^{\infty} f(x)\,\dd x = 1`,
      r`\mu = \int_{-\infty}^{\infty} x\,f(x)\,\dd x`,
      r`\int_{a}^{\infty} f(x)\,\dd x = \lim_{t\to\infty}\int_{a}^{t} f(x)\,\dd x`,
      r`P(T > b) = e^{-b/\mu}, \qquad \text{mediana } m = \mu\ln 2`,
    ],

    mistakes: [
      {
        wrong: r`Si $\int g(x)\,\dd x = I$ y $f = k\,g$, tomar $k = I$`,
        right: r`Hallar $k$ de $k\cdot\int g = 1$, es decir $k = \dfrac{1}{\int g}$`,
        why: r`La integral total debe valer $1$. Si $\int g(x)\,\dd x = I$, entonces $k\cdot I = 1$ y $k$ es el **recíproco** de $I$.`,
      },
      {
        wrong: r`$\mu = \int f(x)\,\dd x$`,
        right: r`$\mu = \int x\,f(x)\,\dd x$`,
        why: r`$\int f(x)\,\dd x$ siempre es $1$. La media pesa cada valor $x$ por su densidad: falta el factor $x$.`,
      },
      {
        wrong: r`$P(T > b) = 1 - e^{-b/\mu}$`,
        right: r`$P(T > b) = e^{-b/\mu}$ y $P(T \le b) = 1 - e^{-b/\mu}$`,
        why: r`Confundir la cola derecha con la acumulada. Dibuja la región pedida: «mayor que» es el área a la **derecha** de $b$.`,
      },
    ],

    realWorld: r`Las aseguradoras, las empresas de telefonía y los hospitales modelan tiempos de espera, duraciones y vidas útiles con densidades; la integral les dice qué fracción de clientes espera más de cierto tiempo o cuánto dura en promedio un componente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['constante', 'probabilidad', 'media'] : [...VARIANTS]);
    switch (v) {
      case 'probabilidad':
        return probabilidad(rng, level);
      case 'media':
        return media(rng, level);
      case 'exponencial':
        return exponencial(rng, level);
      default:
        return constante(rng, level);
    }
  },
});
