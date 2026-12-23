/**
 * Valor promedio de una función en [a, b]: f_prom = (1/(b − a)) ∫ f, y el teorema del valor medio
 * para integrales (existe c con f(c) = f_prom).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { bodyTex, bracketTex, defInt, fr, windowOf } from './_aplicaciones-integral-b';

const VARIANTS = ['promedio', 'teorema', 'datos', 'aplicado'] as const;
type Variant = (typeof VARIANTS)[number];

type Trap = { answer: string; message: string };

const OR_C = r`\ \text{ o }\ c = `;
const COMMA_C = r`,\ c = `;

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Raíz cuadrada exacta de una fracción no negativa, o null si no es un cuadrado racional. */
function sqrtFrac(x: Frac): Frac | null {
  if (x.n < 0) return null;
  const a = Math.round(Math.sqrt(x.n));
  const b = Math.round(Math.sqrt(x.d));
  return a * a === x.n && b * b === x.d ? Frac.of(a, b) : null;
}

function sampleVals(p: Poly, a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= 80; i++) out.push(p.evalNum(a + ((b - a) * i) / 80));
  return out;
}

/** Figura de una función polinomial con el área bajo la curva (no revela el promedio). */
function polyFigure(f: Poly, a: number, b: number, alt: string): Figure {
  const vals = sampleVals(f, a, b);
  const [lo, hi] = windowOf(vals);
  return graph({
    x: [Math.min(a, 0) - 1, b + 1],
    y: [lo, hi],
    fns: [{ expr: f.toExpr('x'), color: 'azul', domain: [a, b] }],
    areas: [{ expr: f.toExpr('x'), from: a, to: b, color: 'azul' }],
    alt,
  });
}

/** Cadena de LaTeX para `\frac{1}{b - a}` con paréntesis en a negativo. */
const lenTex = (a: number, b: number): string => (a === 0 ? `${b}` : r`${b} - ${fmt.paren(a)}`);

/* -------------------------------------------------------------------------- */
/*  Núcleo: promedio de un polinomio                                           */
/* -------------------------------------------------------------------------- */

interface AvgCore {
  I: Frac;
  len: number;
  avg: Frac;
  steps: ReturnType<typeof step>[];
  traps: Trap[];
}

function avgCore(f: Poly, a: number, b: number, v: string, name: string, unit = ''): AvgCore {
  const len = b - a;
  const I = defInt(f, a, b);
  const avg = I.div(len);
  const H = f.integ();
  const Hb = H.eval(b);
  const Ha = H.eval(a);
  const fb = bodyTex(f, v);
  const sub = `${name}_{\\text{prom}}`;
  const u = unit ? r`\ \text{${unit}}` : '';
  const steps = [
    step(
      r`El valor promedio es la altura del rectángulo con la misma área que la región bajo la curva: la integral dividida entre la longitud del intervalo.`,
      r`${sub} = \frac{1}{${lenTex(a, b)}}\int_{${a}}^{${b}} ${fb}\,\dd ${v}`,
      { prompt: r`¿Cuánto mide el intervalo, $b - a$?`, answer: ans.num(len) },
    ),
    step(
      r`Calcula la integral con una antiderivada y evalúa en los límites.`,
      Ha.isZero()
        ? r`\int_{${a}}^{${b}} ${fb}\,\dd ${v} = ${bracketTex(H.toLatex(v), a, b)} = ${fmt.num(I)}`
        : r`\int_{${a}}^{${b}} ${fb}\,\dd ${v} = ${bracketTex(H.toLatex(v), a, b)} = ${fmt.num(Hb)} - ${fmt.paren(Ha)} = ${fmt.num(I)}`,
      { prompt: r`¿Cuánto vale la integral $\int_{${a}}^{${b}} ${fb}\,\dd ${v}$?`, answer: ans.frac(I) },
    ),
    step(
      r`Divide entre la longitud del intervalo.`,
      r`${sub} = \frac{${fmt.num(I)}}{${len}} = ${fmt.num(avg)}${u}`,
    ),
  ];
  const traps: Trap[] = [];
  const push = (val: Frac, message: string): void => {
    if (!val.equals(avg)) traps.push({ answer: val.toExpr(), message });
  };
  if (len !== 1) push(I, r`Esa es la integral (el área), no el valor promedio. Falta dividir entre la longitud del intervalo, $b - a = ${len}$.`);
  if (f.degree >= 2) push(f.eval(a).add(f.eval(b)).div(2), r`Promediaste solo los valores en los extremos. Eso no es el valor promedio (con una recta coinciden, pero en general no): hay que integrar.`);
  if (a !== 0 && b !== 0) push(I.div(b), r`Dividiste entre $b$ en lugar de entre la longitud del intervalo $b - a = ${len}$.`);
  return { I, len, avg, steps, traps };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: promedio                                                       */
/* -------------------------------------------------------------------------- */

function randomPoly(rng: Rng, level: Level): { f: Poly; a: number; b: number } {
  for (let i = 0; i < 400; i++) {
    let f: Poly;
    let a: number;
    let b: number;
    if (level === 1) {
      f = rng.bool(0.5) ? Poly.of(rng.int(1, 5), rng.int(0, 6)) : Poly.monomial(rng.int(1, 4), 2);
      a = rng.int(0, 2);
      b = a + rng.pick([2, 3, 4, 6]);
    } else if (level === 2) {
      f = Poly.of(rng.pick([-1, 1, 2, 3]), rng.int(-4, 6), rng.int(0, 8));
      a = rng.int(0, 2);
      b = a + rng.int(2, 4);
    } else {
      f = rng.bool(0.5)
        ? Poly.of(rng.pick([1, 2]), rng.int(-3, 3), rng.int(-4, 4), rng.int(1, 8))
        : Poly.of(rng.pick([-2, -1, 1, 2]), rng.int(-4, 6), rng.int(0, 8));
      a = rng.int(-2, 2);
      b = a + rng.int(2, 4);
    }
    if (Math.min(...sampleVals(f, a, b)) < 0 || b <= a) continue;
    const avg = defInt(f, a, b).div(b - a);
    if (avg.isZero()) continue;
    if (level === 1 ? !avg.isInt() : avg.d > (level === 2 ? 4 : 6)) continue;
    return { f, a, b };
  }
  return { f: Poly.of(1, 0, 1), a: 0, b: 3 };
}

interface NonPoly {
  fTex: string;
  fExpr: string;
  FTex: string;
  aTex: string;
  bTex: string;
  aExpr: string;
  bExpr: string;
  evalTex: string;
  I: { tex: string; ans: ReturnType<typeof ans.frac> | ReturnType<typeof ans.exact> };
  lenTex: string;
  avgTex: string;
  avgExpr: string;
  avgFrac?: Frac;
  window: [number, number, number, number];
  trap?: Trap;
}

function nonPoly(rng: Rng): NonPoly {
  const kind = rng.pick(['raiz', 'seno', 'coseno', 'exp', 'inverso']);
  if (kind === 'raiz') {
    const [p, q] = rng.pick([[0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [0, 3]]);
    const a = p * p;
    const b = q * q;
    const I = fr(2, 3).mul(q ** 3 - p ** 3);
    const avg = I.div(b - a);
    return {
      fTex: r`\sqrt{x}`,
      fExpr: 'sqrt(x)',
      FTex: r`\frac{2}{3}x^{3/2}`,
      aTex: `${a}`,
      bTex: `${b}`,
      aExpr: `${a}`,
      bExpr: `${b}`,
      evalTex:
        a === 0
          ? r`\frac{2}{3}\cdot ${b}^{3/2} = \frac{2}{3}\cdot ${q ** 3} = ${fmt.num(I)}`
          : r`\frac{2}{3}\left( ${b}^{3/2} - ${a}^{3/2} \right) = \frac{2}{3}\left( ${q ** 3} - ${p ** 3} \right) = ${fmt.num(I)}`,
      I: { tex: fmt.num(I), ans: ans.frac(I) },
      lenTex: `${b - a}`,
      avgTex: fmt.num(avg),
      avgExpr: avg.toExpr(),
      avgFrac: avg,
      window: [-1, b + 1, -1, q + 1],
    };
  }
  if (kind === 'seno' || kind === 'coseno') {
    const A = rng.int(1, 4);
    const sin = kind === 'seno';
    const [n, d] = sin ? rng.pick([[1, 1], [1, 2], [1, 3]]) : rng.pick([[1, 2], [1, 6]]);
    const cosV = n === 1 && d === 1 ? fr(-1) : d === 2 ? fr(0) : fr(1, 2);
    const sinV = d === 2 ? fr(1) : fr(1, 2);
    const unit = sin ? fr(1).sub(cosV) : sinV;
    const I = unit.mul(A);
    const c = I.mul(d).div(n);
    const thTex = fmt.pi(n, d);
    const thExpr = d === 1 ? 'pi' : `pi/${d}`;
    const coefTex = A === 1 ? '' : `${A}`;
    const fnTex = sin ? r`\sen x` : r`\cos x`;
    const avgExpr = c.d === 1 ? `${c.n}/pi` : `${c.n}/(${c.d}pi)`;
    return {
      fTex: `${coefTex}${fnTex}`,
      fExpr: `${A === 1 ? '' : `${A}*`}${sin ? 'sin' : 'cos'}(x)`,
      FTex: sin ? fmt.coef(-A, r`\cos x`) : `${coefTex}\\sen x`,
      aTex: '0',
      bTex: thTex,
      aExpr: '0',
      bExpr: thExpr,
      evalTex: sin
        ? r`${coefTex}\left( -\cos ${thTex} + \cos 0 \right) = ${coefTex}\left( ${fmt.paren(cosV.neg())} + 1 \right) = ${fmt.num(I)}`
        : r`${coefTex}\left( \sen ${thTex} - \sen 0 \right) = ${coefTex}\left( ${fmt.num(sinV)} - 0 \right) = ${fmt.num(I)}`,
      I: { tex: fmt.num(I), ans: ans.frac(I) },
      lenTex: thTex,
      avgTex: c.d === 1 ? r`\frac{${c.n}}{\pi}` : r`\frac{${c.n}}{${c.d}\pi}`,
      avgExpr,
      window: [-0.5, (Math.PI * n) / d + 0.5, -A - 1, A + 1],
      trap: { answer: I.toExpr(), message: r`Esa es la integral, no el valor promedio. Falta dividir entre la longitud del intervalo, $${thTex}$.` },
    };
  }
  if (kind === 'exp') {
    const A = rng.pick([1, 2, 3]);
    const [k, b] = rng.pick([[1, 2], [1, 3], [2, 2]]);
    const m = k * b;
    const E = m === 1 ? 'e' : `e^${m}`;
    const ETex = m === 1 ? 'e' : `e^{${m}}`;
    const coefA = A === 1 ? '' : `${A}`;
    const expTex = `e^{${k === 1 ? '' : k}x}`;
    const Ik = fr(A, k);
    const cA = fr(A, m);
    const bracket = r`\left( ${ETex} - 1 \right)`;
    return {
      fTex: `${coefA}${expTex}`,
      fExpr: `${A === 1 ? '' : `${A}*`}e^(${k === 1 ? '' : `${k}*`}x)`,
      FTex: fmt.coef(Ik, expTex),
      aTex: '0',
      bTex: `${b}`,
      aExpr: '0',
      bExpr: `${b}`,
      evalTex: r`${fmt.coef(Ik, expTex)}\Big|_{0}^{${b}} = ${fmt.coef(Ik, bracket)}`,
      I: { tex: fmt.coef(Ik, bracket), ans: ans.exact(Ik.equals(1) ? `(${E} - 1)` : `(${Ik.toExpr()})*(${E} - 1)`) },
      lenTex: `${b}`,
      avgTex: fmt.coef(cA, bracket),
      avgExpr: cA.equals(1) ? `(${E} - 1)` : cA.d === 1 ? `${cA.n}(${E} - 1)` : cA.n === 1 ? `(${E} - 1)/${cA.d}` : `${cA.n}(${E} - 1)/${cA.d}`,
      window: [-0.5, b + 0.5, -1, Math.round(A * Math.exp(m)) + 2],
    };
  }
  // inverso: A/x en [1, e^t]
  const A = rng.int(1, 4);
  const t = rng.pick([1, 2]);
  const top = t === 1 ? 'e' : 'e^2';
  const topTex = t === 1 ? 'e' : 'e^{2}';
  const I = fr(A * t);
  return {
    fTex: r`\frac{${A}}{x}`,
    fExpr: `${A}/x`,
    FTex: A === 1 ? r`\ln x` : r`${A}\ln x`,
    aTex: '1',
    bTex: topTex,
    aExpr: '1',
    bExpr: top,
    evalTex: A === 1 ? r`\ln ${topTex} - \ln 1 = ${t} - 0 = ${t}` : r`${A}\left( \ln ${topTex} - \ln 1 \right) = ${A}\left( ${t} - 0 \right) = ${A * t}`,
    I: { tex: `${A * t}`, ans: ans.frac(I) },
    lenTex: `${topTex} - 1`,
    avgTex: r`\frac{${A * t}}{${topTex} - 1}`,
    avgExpr: `${A * t}/(${top} - 1)`,
    window: [0, t === 1 ? 3.2 : 8.2, 0, A + 1],
  };
}

function promedio(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) {
    const np = nonPoly(rng);
    const [x0, x1, y0, y1] = np.window;
    const traps: Trap[] = np.trap ? [np.trap] : [];
    return {
      variant: 'promedio',
      statement: r`Calcula el valor promedio de $f(x) = ${np.fTex}$ en el intervalo $\left[ ${np.aTex},\ ${np.bTex} \right]$. Da el valor exacto${np.avgFrac ? ', como entero o fracción simplificada' : ''}.`,
      figure: graph({
        x: [x0, x1],
        y: [y0, y1],
        fns: [{ expr: np.fExpr, color: 'azul', domain: [Math.max(x0, 0.001), x1] }],
        alt: 'Gráfica de la función con el intervalo de interés sobre el eje horizontal.',
      }),
      answer: np.avgFrac ? ans.frac(np.avgFrac) : ans.exact(np.avgExpr),
      oracle: { kind: 'integral', f: `(${np.fExpr})/(${np.bExpr} - ${np.aExpr})`, a: np.aExpr, b: np.bExpr },
      traps,
      seconds: 150,
      hints: [
        r`$f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$. Primero calcula la integral con una antiderivada conocida.`,
        r`Una antiderivada de $f(x) = ${np.fTex}$ es $${np.FTex}$.`,
      ],
      solution: [
        step(
          r`El valor promedio es la integral dividida entre la longitud del intervalo.`,
          r`f_{\text{prom}} = \frac{1}{${np.lenTex}}\int_{${np.aTex}}^{${np.bTex}} ${np.fTex}\,\dd x`,
        ),
        step(r`Busca una antiderivada de $f$.`, r`\int ${np.fTex}\,\dd x = ${np.FTex}`),
        step(
          r`Evalúa en los límites.`,
          r`\int_{${np.aTex}}^{${np.bTex}} ${np.fTex}\,\dd x = ${np.evalTex}`,
          { prompt: r`¿Cuánto vale la integral $\int_{${np.aTex}}^{${np.bTex}} ${np.fTex}\,\dd x$?`, answer: np.I.ans },
        ),
        step(
          r`Divide entre la longitud del intervalo, $${np.lenTex}$.`,
          r`f_{\text{prom}} = \frac{${np.I.tex}}{${np.lenTex}} = ${np.avgTex}`,
        ),
      ],
    };
  }
  const { f, a, b } = randomPoly(rng, level);
  const core = avgCore(f, a, b, 'x', 'f');
  return {
    variant: 'promedio',
    statement: r`Calcula el valor promedio de $f(x) = ${f.toLatex('x')}$ en el intervalo $\left[ ${a},\ ${b} \right]$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: polyFigure(f, a, b, `Gráfica de la función f en el intervalo de ${a} a ${b}, con el área bajo la curva sombreada.`),
    answer: ans.frac(core.avg),
    oracle: { kind: 'integral', f: `(${f.toExpr('x')})/${b - a}`, a, b },
    traps: core.traps,
    seconds: 70 + 25 * level,
    hints: [
      r`El valor promedio es $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$.`,
      r`Integra $f$ término a término, evalúa entre $${a}$ y $${b}$ y divide entre $${b - a}$.`,
    ],
    solution: core.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: teorema del valor medio para integrales                        */
/* -------------------------------------------------------------------------- */

function sqrt3Expr(c: Frac): string {
  const n = c.n === 1 ? '' : String(c.n);
  return c.d === 1 ? `${n}sqrt(3)` : `${n}sqrt(3)/${c.d}`;
}
function sqrt3Tex(c: Frac): string {
  const n = c.n === 1 ? '' : String(c.n);
  return c.d === 1 ? r`${n}\sqrt{3}` : r`\frac{${n}\sqrt{3}}{${c.d}}`;
}

function teorema(rng: Rng, level: Level): Problem {
  const intro = (f: Poly, a: number, b: number, tail: string): string =>
    r`La función $f(x) = ${f.toLatex('x')}$ es continua en $\left[ ${a},\ ${b} \right]$. Según el teorema del valor medio para integrales, existe $c$ en ese intervalo tal que $f(c)$ es igual al valor promedio de $f$. ${tail}`;

  if (level === 1) {
    let f = Poly.of(2, 1);
    let a = 0;
    let b = 4;
    for (let i = 0; i < 100; i++) {
      f = Poly.of(rng.intNZ(-5, 5), rng.int(-3, 6));
      a = rng.int(-2, 2);
      b = a + rng.int(2, 6);
      if (Math.min(...sampleVals(f, a, b)) >= 0 || true) break;
    }
    const core = avgCore(f, a, b, 'x', 'f');
    const m = f.coef(1);
    const n0 = f.coef(0);
    const c = core.avg.sub(n0).div(m);
    const traps: Trap[] = [];
    if (!c.equals(core.avg)) traps.push({ answer: core.avg.toExpr(), message: r`El número $${fmt.num(core.avg)}$ es el valor promedio, es decir, $f(c)$. Lo que se pide es $c$, la posición donde $f$ toma ese valor.` });
    return {
      variant: 'teorema',
      statement: intro(f, a, b, 'Halla ese valor de $c$. Escribe tu respuesta como entero o como fracción simplificada.'),
      figure: polyFigure(f, a, b, `Gráfica de una recta entre x igual a ${a} y x igual a ${b}.`),
      answer: ans.frac(c),
      oracle: { kind: 'roots', lhs: f.toExpr('c'), rhs: core.avg.toExpr(), var: 'c' },
      traps,
      seconds: 100,
      hints: [
        r`Calcula primero el valor promedio $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$.`,
        r`Después resuelve la ecuación $f(c) = f_{\text{prom}}$ para $c$.`,
      ],
      solution: [
        core.steps[0],
        core.steps[1],
        step(r`Divide entre la longitud del intervalo: ese es el valor que debe tomar $f(c)$.`, r`f_{\text{prom}} = \frac{${fmt.num(core.I)}}{${core.len}} = ${fmt.num(core.avg)}`),
        step(
          r`Resuelve $f(c) = f_{\text{prom}}$ y despeja $c$.`,
          r`${f.toLatex('c')} = ${fmt.num(core.avg)} \;\Rightarrow\; c = ${fmt.num(c)}`,
        ),
        step(r`Comprueba que $c$ está en el intervalo $\left[ ${a},\ ${b} \right]$ (es el punto medio, como siempre ocurre con una recta).`),
      ],
    };
  }

  if (level === 2) {
    const k = rng.int(1, 3);
    const b = rng.int(2, 6);
    const f = Poly.monomial(k, 2);
    const core = avgCore(f, 0, b, 'x', 'f');
    const cv = fr(b, 3);
    return {
      variant: 'teorema',
      statement: intro(f, 0, b, 'Halla ese valor de $c$. Da el valor exacto, sin radicales en el denominador.'),
      figure: polyFigure(f, 0, b, `Parábola que sube desde el origen entre x igual a cero y x igual a ${b}.`),
      answer: ans.exact(sqrt3Expr(cv)),
      oracle: { kind: 'roots', lhs: `${k}*c^2`, rhs: core.avg.toExpr(), var: 'c' },
      traps: [],
      seconds: 140,
      hints: [
        r`Calcula $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$ y resuelve $f(c) = f_{\text{prom}}$.`,
        r`Al resolver $c^{2} = \text{número}$ aparecen dos raíces; solo una está en $\left[ 0,\ ${b} \right]$.`,
      ],
      solution: [
        core.steps[0],
        core.steps[1],
        step(r`Divide entre la longitud del intervalo.`, r`f_{\text{prom}} = \frac{${fmt.num(core.I)}}{${b}} = ${fmt.num(core.avg)}`, { prompt: r`¿Cuánto vale el valor promedio de $f$?`, answer: ans.frac(core.avg) }),
        step(
          r`Resuelve $f(c) = f_{\text{prom}}$ y racionaliza.`,
          r`${f.toLatex('c')} = ${fmt.num(core.avg)} \;\Rightarrow\; c^{2} = ${fmt.num(fr(b * b, 3))} \;\Rightarrow\; c = \pm\frac{${b}}{\sqrt{3}} = \pm ${sqrt3Tex(cv)}`,
        ),
        step(
          r`Elige la raíz que está en el intervalo $\left[ 0,\ ${b} \right]$: la negativa queda fuera.`,
          r`c = ${sqrt3Tex(cv)} \approx ${fmt.dec(cv.toNumber() * Math.sqrt(3), 2)}`,
        ),
      ],
    };
  }

  // Nivel 3: parábola general con raíces racionales
  let f = Poly.of(1, 0, 0);
  let a = -1;
  let b = 2;
  let avg = fr(1);
  let roots: Frac[] = [];
  let inside: Frac[] = [];
  for (let i = 0; i < 1500; i++) {
    const p = rng.pick([1, 1, 1, 2, 3]);
    const q = rng.int(-6, 6);
    const rr = rng.int(0, 6);
    a = rng.int(-3, 2);
    b = a + rng.int(2, 4);
    const g = Poly.of(p, q, rr);
    const A = defInt(g, a, b).div(b - a);
    const D = fr(q * q).sub(fr(4 * p).mul(fr(rr).sub(A)));
    const s = sqrtFrac(D);
    if (!s || s.isZero()) continue;
    const rts = [fr(-q).add(s).div(2 * p), fr(-q).sub(s).div(2 * p)];
    const ins = rts.filter((x) => x.toNumber() >= a && x.toNumber() <= b);
    if (ins.length === 0) continue;
    if (Math.min(...sampleVals(g, a, b)) < 0) continue;
    f = g;
    avg = A;
    roots = rts;
    inside = ins;
    break;
  }
  if (inside.length === 0) {
    f = Poly.of(1, 0, 0);
    a = -1;
    b = 2;
    avg = fr(1);
    roots = [fr(1), fr(-1)];
    inside = roots;
  }
  const core = avgCore(f, a, b, 'x', 'f');
  const traps: Trap[] = [];
  if (inside.length === 1) {
    traps.push({ answer: roots.map((x) => x.toExpr()).join(', '), message: r`Una de las soluciones no está en el intervalo $\left[ ${a},\ ${b} \right]$. El teorema pide un $c$ **dentro** del intervalo: descarta la que queda fuera.` });
  }
  const fac = f.sub(Poly.constant(avg));
  return {
    variant: 'teorema',
    statement: intro(f, a, b, 'Halla **todos** los valores de $c$ en el intervalo que cumplen esa igualdad.'),
    figure: polyFigure(f, a, b, `Parábola entre x igual a ${a} y x igual a ${b}, con el área bajo la curva sombreada.`),
    answer: ans.set(inside, { label: 'c' }),
    oracle: { kind: 'roots', lhs: f.toExpr('c'), rhs: avg.toExpr(), var: 'c' },
    traps,
    seconds: 180,
    hints: [
      r`Calcula $f_{\text{prom}}$ y resuelve la ecuación cuadrática $f(c) = f_{\text{prom}}$; después revisa qué soluciones están en $\left[ ${a},\ ${b} \right]$.`,
      r`Pasa todo a un lado: $${fac.toLatex('c')} = 0$. Factoriza o usa la fórmula general.`,
    ],
    solution: [
      core.steps[0],
      core.steps[1],
      step(r`Divide entre la longitud del intervalo.`, r`f_{\text{prom}} = \frac{${fmt.num(core.I)}}{${core.len}} = ${fmt.num(avg)}`, { prompt: r`¿Cuánto vale el valor promedio de $f$?`, answer: ans.frac(avg) }),
      step(
        r`Resuelve $f(c) = f_{\text{prom}}$: pasa todo a un lado y encuentra las raíces.`,
        r`${f.toLatex('c')} = ${fmt.num(avg)} \;\Rightarrow\; ${fac.toLatex('c')} = 0 \;\Rightarrow\; c = ${roots.map((x) => fmt.num(x)).join(OR_C)}`,
      ),
      step(
        inside.length === 2
          ? r`Las dos raíces están en $\left[ ${a},\ ${b} \right]$: las dos sirven.`
          : r`Solo $c = ${fmt.num(inside[0])}$ está en $\left[ ${a},\ ${b} \right]$; la otra raíz queda fuera y se descarta.`,
        r`c = ${inside.map((x) => fmt.num(x)).join(COMMA_C)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a partir de datos                                              */
/* -------------------------------------------------------------------------- */

function datos(rng: Rng, level: Level): Problem {
  const types = level === 1 ? ['promedio-de-integral', 'integral-de-promedio'] : level === 2 ? ['promedio-de-integral', 'integral-de-promedio', 'dos-tramos', 'lineal'] : ['dos-tramos', 'resto', 'lineal'];
  const t = rng.pick(types);

  if (t === 'promedio-de-integral') {
    const a = rng.int(-3, 3);
    const L = rng.pick(level === 1 ? [2, 3, 4, 5] : [3, 4, 5, 6, 8]);
    const b = a + L;
    const avg = level === 1 ? fr(rng.int(2, 9)) : fr(rng.int(3, 25), rng.pick([1, 2, 3]));
    const I = avg.mul(L);
    if (!I.isInt()) return datos(rng, level);
    return {
      variant: 'datos',
      statement: r`Una función continua $f$ cumple $\displaystyle\int_{${a}}^{${b}} f(x)\,\dd x = ${fmt.num(I)}$. ¿Cuál es el valor promedio de $f$ en el intervalo $\left[ ${a},\ ${b} \right]$? Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(avg),
      oracle: { kind: 'value', expr: `(${I.toExpr()})/(${b} - (${a}))` },
      traps: [],
      seconds: 50,
      hints: [r`No necesitas saber quién es $f$: $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$.`],
      solution: [
        step(r`Usa la definición de valor promedio; la integral ya está dada.`, r`f_{\text{prom}} = \frac{1}{b - a}\int_{${a}}^{${b}} f(x)\,\dd x`),
        step(r`Calcula la longitud del intervalo.`, r`b - a = ${lenTex(a, b)} = ${L}`, { prompt: r`¿Cuánto mide el intervalo?`, answer: ans.num(L) }),
        step(r`Sustituye y simplifica.`, r`f_{\text{prom}} = \frac{${fmt.num(I)}}{${L}} = ${fmt.num(avg)}`),
      ],
    };
  }

  if (t === 'integral-de-promedio') {
    const a = rng.int(-3, 3);
    const L = rng.int(2, 7);
    const b = a + L;
    const m = level === 1 ? fr(rng.int(2, 9)) : fr(rng.int(3, 19), rng.pick([2, 1]));
    const I = m.mul(L);
    return {
      variant: 'datos',
      statement: r`El valor promedio de una función continua $f$ en el intervalo $\left[ ${a},\ ${b} \right]$ es $${fmt.num(m)}$. ¿Cuánto vale $\displaystyle\int_{${a}}^{${b}} f(x)\,\dd x$? Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(I),
      oracle: { kind: 'value', expr: `(${m.toExpr()})*(${b} - (${a}))` },
      traps: [{ answer: m.toExpr(), message: r`Ese es el valor promedio, que ya te dan. La integral es el área: valor promedio **por** la longitud del intervalo.` }],
      seconds: 50,
      hints: [r`Despeja la integral en $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$.`],
      solution: [
        step(r`Despeja la integral en la definición: $\int_a^b f(x)\,\dd x = f_{\text{prom}}\,(b - a)$.`, r`\int_{${a}}^{${b}} f(x)\,\dd x = ${fmt.num(m)}\cdot (${lenTex(a, b)})`),
        step(r`Calcula la longitud del intervalo.`, r`b - a = ${lenTex(a, b)} = ${L}`, { prompt: r`¿Cuánto mide el intervalo?`, answer: ans.num(L) }),
        step(r`Multiplica.`, r`\int_{${a}}^{${b}} f(x)\,\dd x = ${fmt.num(m)}\cdot ${L} = ${fmt.num(I)}`),
      ],
    };
  }

  if (t === 'dos-tramos') {
    const a = rng.int(-2, 1);
    const L1 = rng.int(1, 4);
    const L2 = rng.int(2, 5);
    const c = a + L1;
    const b = c + L2;
    const m1 = rng.int(1, 9);
    const m2 = rng.int(1, 9);
    const avg = fr(m1 * L1 + m2 * L2, L1 + L2);
    if (m1 === m2) return datos(rng, level);
    return {
      variant: 'datos',
      statement: r`Una función continua $f$ tiene valor promedio $${m1}$ en $\left[ ${a},\ ${c} \right]$ y valor promedio $${m2}$ en $\left[ ${c},\ ${b} \right]$. ¿Cuál es su valor promedio en todo el intervalo $\left[ ${a},\ ${b} \right]$? Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(avg),
      oracle: { kind: 'value', expr: `((${m1})*(${L1}) + (${m2})*(${L2}))/(${L1 + L2})` },
      traps: [{ answer: fr(m1 + m2, 2).toExpr(), message: r`Promediaste los dos promedios como si los intervalos midieran lo mismo. Pero un intervalo es más largo que el otro: cada promedio pesa según la longitud de su tramo.` }].filter((tr) => tr.answer !== avg.toExpr()),
      seconds: 90,
      hints: [r`Convierte cada promedio en una integral: $\int f = (\text{promedio})\cdot(\text{longitud})$. Luego suma las dos integrales.`],
      solution: [
        step(r`En cada tramo, la integral es el promedio por la longitud.`, r`\int_{${a}}^{${c}} f = ${m1}\cdot ${L1} = ${m1 * L1}, \qquad \int_{${c}}^{${b}} f = ${m2}\cdot ${L2} = ${m2 * L2}`, { prompt: r`¿Cuánto vale $\int_{${a}}^{${c}} f(x)\,\dd x$?`, answer: ans.num(m1 * L1) }),
        step(r`Suma las integrales para tener la de todo el intervalo.`, r`\int_{${a}}^{${b}} f = ${m1 * L1} + ${m2 * L2} = ${m1 * L1 + m2 * L2}`),
        step(r`Divide entre la longitud total, $${b} - ${fmt.paren(a)} = ${L1 + L2}$.`, r`f_{\text{prom}} = \frac{${m1 * L1 + m2 * L2}}{${L1 + L2}} = ${fmt.num(avg)}`),
      ],
    };
  }

  if (t === 'resto') {
    const a = rng.int(-2, 2);
    const L1 = rng.int(1, 3);
    const L2 = rng.int(2, 5);
    const c = a + L1;
    const b = c + L2;
    const I2 = rng.int(2, 12);
    const I = I2 + rng.int(3, 15);
    const rest = I - I2;
    const avg = fr(rest, L2);
    return {
      variant: 'datos',
      statement: r`De una función continua $f$ se sabe que $\displaystyle\int_{${a}}^{${b}} f(x)\,\dd x = ${I}$ y que $\displaystyle\int_{${a}}^{${c}} f(x)\,\dd x = ${I2}$. ¿Cuál es el valor promedio de $f$ en $\left[ ${c},\ ${b} \right]$? Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(avg),
      oracle: { kind: 'value', expr: `((${I}) - (${I2}))/((${b}) - (${c}))` },
      traps: [{ answer: fr(I, b - a).toExpr(), message: r`Ese es el promedio en todo $\left[ ${a},\ ${b} \right]$. Lo que se pide es el promedio solo en $\left[ ${c},\ ${b} \right]$.` }].filter((tr) => tr.answer !== avg.toExpr()),
      seconds: 90,
      hints: [r`La integral sobre $\left[ ${c},\ ${b} \right]$ es la total menos la del primer tramo.`],
      solution: [
        step(r`Resta: la integral en $\left[ ${c},\ ${b} \right]$ es la total menos la de $\left[ ${a},\ ${c} \right]$.`, r`\int_{${c}}^{${b}} f = ${I} - ${I2} = ${rest}`, { prompt: r`¿Cuánto vale $\int_{${c}}^{${b}} f(x)\,\dd x$?`, answer: ans.num(rest) }),
        step(r`La longitud de ese tramo es $${b} - ${fmt.paren(c)} = ${L2}$.`),
        step(r`Divide la integral entre la longitud.`, r`f_{\text{prom}} = \frac{${rest}}{${L2}} = ${fmt.num(avg)}`),
      ],
    };
  }

  // lineal: promedio de k f + n
  const a = rng.int(-2, 2);
  const b = a + rng.int(2, 5);
  const m = rng.int(2, 9);
  const k = rng.intNZ(-4, 5, [1, -1]);
  const n0 = rng.intNZ(-6, 8);
  const res = m * k + n0;
  return {
    variant: 'datos',
    statement: r`El valor promedio de una función continua $f$ en $\left[ ${a},\ ${b} \right]$ es $${m}$. ¿Cuál es el valor promedio de $g(x) = ${fmt.terms([[k, 'f(x)'], [n0, '']])}$ en ese mismo intervalo?`,
    answer: ans.num(res),
    oracle: { kind: 'value', expr: `(${k})*(${m}) + (${n0})` },
    traps: [{ answer: String(m), message: r`Ese es el promedio de $f$. Al multiplicar por ${k} y sumar ${n0}, el promedio de $g$ también se multiplica y se suma: $\left( kf + n \right)_{\text{prom}} = k\,f_{\text{prom}} + n$.` }],
    seconds: 70,
    hints: [r`Escribe $\int g = k\int f + n\,(b - a)$ y divide entre $b - a$.`],
    solution: [
      step(r`Escribe el promedio de $g$ con la definición y separa la integral (la integral es lineal).`, r`g_{\text{prom}} = \frac{1}{b - a}\int_{${a}}^{${b}} \left( ${fmt.terms([[k, 'f(x)'], [n0, '']])} \right) \dd x = ${fmt.coef(k, r`\frac{1}{b - a}\int_{${a}}^{${b}} f(x)\,\dd x`)} ${fmt.signed(n0)}`),
      step(r`La fracción que queda es justo el promedio de $f$, que vale $${m}$.`, r`g_{\text{prom}} = ${fmt.paren(k)}\cdot ${m} ${fmt.signed(n0)}`),
      step(r`Calcula.`, r`g_{\text{prom}} = ${res}`, { prompt: r`¿Cuánto vale $${fmt.paren(k)}\cdot ${m} ${fmt.signed(n0)}$?`, answer: ans.num(res) }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: aplicado                                                       */
/* -------------------------------------------------------------------------- */

function aplicado(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(['velocidad', 'temperatura', 'caudal'] as const);
  let f = Poly.of(2, 1);
  let a = 0;
  let b = 4;
  for (let i = 0; i < 400; i++) {
    if (level === 1) {
      f = Poly.of(rng.int(1, 5), rng.int(1, 8));
      a = 0;
      b = rng.pick([2, 4, 6, 8]);
    } else if (level === 2) {
      f = Poly.of(rng.pick([-1, 1, 2, 3]), rng.int(0, 6), rng.int(1, 9));
      a = 0;
      b = rng.int(2, 6);
    } else {
      f = rng.bool(0.5) ? Poly.of(rng.pick([1, 2]), rng.int(-2, 3), rng.int(0, 4), rng.int(1, 9)) : Poly.of(rng.pick([-2, -1, 1, 2, 3]), rng.int(-2, 8), rng.int(1, 9));
      a = rng.int(0, 2);
      b = a + rng.int(2, 5);
    }
    if (Math.min(...sampleVals(f, a, b)) <= 0) continue;
    const avg = defInt(f, a, b).div(b - a);
    if (level === 1 ? !avg.isInt() : avg.d > (level === 2 ? 4 : 6)) continue;
    break;
  }
  const spec = {
    velocidad: { name: 'v', unit: 'm/s', tail: 'metros por segundo' },
    temperatura: { name: 'T', unit: '°C', tail: 'grados Celsius' },
    caudal: { name: 'r', unit: 'L/min', tail: 'litros por minuto' },
  }[ctx];
  const core = avgCore(f, a, b, 't', spec.name, spec.unit);
  const fn = `${spec.name}(t) = ${f.toLatex('t')}`;
  const range = `${a} \\le t \\le ${b}`;
  const statement =
    ctx === 'velocidad'
      ? r`La velocidad (en m/s) de un ciclista entre los segundos $${a}$ y $${b}$ de un entrenamiento es $${fn}$, para $${range}$. ¿Cuál es su velocidad promedio en ese lapso? Responde en m/s${core.avg.isInt() ? '' : ', como fracción simplificada'}.`
      : ctx === 'temperatura'
        ? r`La temperatura (en °C) de un invernadero $t$ horas después de la salida del sol se modela con $${fn}$, para $${range}$. ¿Cuál es la temperatura promedio durante ese lapso? Responde en °C${core.avg.isInt() ? '' : ', como fracción simplificada'}.`
        : r`El caudal de agua que entra a un depósito (en litros por minuto) es $${fn}$, donde $t$ es el tiempo en minutos, para $${range}$. ¿Cuál es el caudal promedio en ese lapso? Responde en L/min${core.avg.isInt() ? '' : ', como fracción simplificada'}.`;
  return {
    variant: 'aplicado',
    statement,
    figure: polyFigure(f, a, b, `Gráfica de ${spec.name} en función de t, entre t igual a ${a} y t igual a ${b}, con el área bajo la curva sombreada.`),
    answer: ans.frac(core.avg, 1, { unit: spec.unit }),
    oracle: { kind: 'integral', f: `(${f.toExpr('t')})/${b - a}`, var: 't', a, b },
    traps: core.traps,
    seconds: 90 + 25 * level,
    hints: [
      r`El valor promedio de una cantidad que varía con el tiempo es $\frac{1}{b - a}\int_a^b ${spec.name}(t)\,\dd t$.`,
      r`Integra $${spec.name}(t)$ entre $t = ${a}$ y $t = ${b}$ y divide entre la duración, $${b - a}$.`,
    ],
    solution: core.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/valor-promedio',

  lesson: {
    intro: r`El **valor promedio** de una función $f$ en $[a, b]$ es el promedio de todos sus valores, que son infinitos: se suman con una integral y se divide entre la longitud del intervalo, $f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$. Geométricamente es la altura de un rectángulo de base $b - a$ con la misma área que la región bajo la curva. El teorema del valor medio para integrales dice que, si $f$ es continua, la función toma ese valor al menos una vez.`,

    visual: {
      text: r`En la primera figura, la región \azul{azul} es el área bajo $f(x) = 4x - x^{2}$ en $[0, 4]$. En la segunda, el rectángulo \naranja{naranja} tiene la misma área: su altura es el \naranja{valor promedio} $f_{\text{prom}} = \frac{8}{3}$. Observa que lo que el rectángulo «le quita» a la curva donde sobresale lo compensa donde queda por debajo.

La recta horizontal del promedio corta a la curva en los dos puntos \verde{verdes}: ahí $f(c) = f_{\text{prom}}$. Eso es el teorema del valor medio para integrales.

$$\naranja{f_{\text{prom}}} = \frac{1}{b - a}\int_a^b \azul{f(x)}\,\dd x \qquad\Longleftrightarrow\qquad \naranja{f_{\text{prom}}}\,(b - a) = \azul{\int_a^b f(x)\,\dd x}$$`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-0.5, 4.8],
            fns: [{ expr: '4*x - x^2', color: 'azul', domain: [0, 4] }],
            areas: [{ expr: '4*x - x^2', from: 0, to: 4, color: 'azul' }],
            alt: 'Región azul bajo la parábola cuatro equis menos equis al cuadrado, entre cero y cuatro.',
          }),
          caption: r`El área bajo $f$ en $[0, 4]$ es $\int_0^4 f(x)\,\dd x = \frac{32}{3}$.`,
        },
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-0.5, 4.8],
            fns: [{ expr: '4*x - x^2', color: 'azul', domain: [0, 4] }],
            areas: [{ expr: '8/3', from: 0, to: 4, color: 'naranja' }],
            hlines: [{ at: '8/3', color: 'naranja', dashed: true, label: r`f_{\text{prom}}` }],
            points: [
              { x: '2 - 2/sqrt(3)', y: '8/3', color: 'verde', label: r`c_1` },
              { x: '2 + 2/sqrt(3)', y: '8/3', color: 'verde', label: r`c_2` },
            ],
            alt: 'La misma parábola con un rectángulo naranja de base cuatro y altura ocho tercios, el valor promedio. La recta horizontal punteada corta la parábola en dos puntos verdes.',
          }),
          caption: r`El rectángulo de altura $\frac{8}{3}$ tiene área $\frac{8}{3}\cdot 4 = \frac{32}{3}$, igual que la región bajo la curva. En $c_1$ y $c_2$, $f(c) = \frac{8}{3}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para promediar tus calificaciones, las sumas y las divides entre cuántas son. Una función tiene infinitos valores, así que no se pueden sumar uno por uno. Pero una integral es justamente una suma continua. ' +
        'Entonces el valor promedio de una función en un intervalo es la integral de la función, dividida entre la longitud del intervalo. Es decir, entre el extremo derecho menos el izquierdo. ' +
        'Hay una forma de verlo con la imaginación. Piensa en el área bajo la curva como arena. Si la nivelas hasta quedar plana, queda un rectángulo. La altura de ese rectángulo es el valor promedio. ' +
        'Y ahora lo importante: si la función es continua, en algún punto del intervalo la curva vale exactamente su promedio. Si la temperatura cambió suavemente durante el día, hubo al menos un momento en que marcó justo la temperatura promedio. ' +
        'Eso es el teorema del valor medio para integrales.',
      mnemonic: 'Promedio: la integral entre la longitud. Y en algún punto, la función vale justo su promedio.',
      selfTalk: '¿Cómo le explicarías en voz alta a alguien por qué el valor promedio de una función es la altura de un rectángulo con la misma área que la región bajo la curva?',
    },

    reading: {
      text: r`**Definición.** Si $f$ es continua (o integrable) en $[a, b]$, su **valor promedio** en ese intervalo es

$$f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x .$$

**Teorema del valor medio para integrales.** Si $f$ es continua en $[a, b]$, existe al menos un número $c$ en $[a, b]$ tal que

$$f(c) = f_{\text{prom}}, \qquad\text{es decir,}\qquad \int_a^b f(x)\,\dd x = f(c)\,(b - a).$$

**Procedimiento (calcular el promedio).**

1. Calcula la longitud del intervalo, $b - a$.
2. Calcula la integral definida $\int_a^b f(x)\,\dd x$ con una antiderivada.
3. Divide la integral entre $b - a$.

**Procedimiento (hallar $c$).**

1. Calcula $f_{\text{prom}}$.
2. Resuelve la ecuación $f(c) = f_{\text{prom}}$.
3. Quédate solo con las soluciones que están en $[a, b]$.

**Notas.**

- El promedio de los valores en los extremos, $\frac{f(a) + f(b)}{2}$, siempre coincide con $f_{\text{prom}}$ cuando $f$ es lineal, pero en general no.
- El número $c$ del teorema puede no ser único; para una recta no horizontal es el punto medio $\frac{a + b}{2}$.
- Es lineal: $\left( kf + n \right)_{\text{prom}} = k\,f_{\text{prom}} + n$, y si $[a, b]$ se parte en $[a, m]$ y $[m, b]$, el promedio total es el promedio de los dos promedios **ponderado por la longitud** de cada tramo.`,
      terms: [
        { term: 'Valor promedio', def: r`$f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x$: altura del rectángulo de base $b - a$ con la misma área que la región bajo $f$.` },
        { term: 'Teorema del valor medio para integrales', def: r`Si $f$ es continua en $[a, b]$, existe $c \in [a, b]$ con $f(c) = f_{\text{prom}}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí $f(x) = 4x - x^{2}$ y el intervalo es $[0, b]$. Mueve el deslizador $b$ y observa el rectángulo \naranja{naranja} de altura igual al valor promedio. **Predice** antes de mover: ¿el promedio será mayor con $b = 1$ o con $b = 4$? Anota el promedio para $b = 1$, $2$, $3$ y $4$. ¿Para qué $b$ es mayor? Comprueba que siempre el área del rectángulo coincide con el área bajo la curva, y descubre dónde corta la recta del promedio a la curva cuando $b = 3$.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 1, max: 4, step: 0.5, value: 3 }],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-0.5, 4.8],
          fns: [{ expr: '4*x - x^2', color: 'azul', domain: [0, 4.5] }],
          areas: [{ expr: '4*x - x^2', from: 0, to: 'b', color: 'azul' }],
          hlines: [{ at: '2*b - b^2/3', color: 'naranja', dashed: true }],
          segments: [
            { from: [0, 0], to: [0, '2*b - b^2/3'], color: 'naranja' },
            { from: ['b', 0], to: ['b', '2*b - b^2/3'], color: 'naranja' },
          ],
          alt: 'Parábola de ecuación y igual a cuatro equis menos equis al cuadrado con el área bajo ella hasta equis igual a b sombreada, y un rectángulo naranja de base b cuya altura es el valor promedio.',
        }),
        readouts: [
          { label: r`Área bajo la curva $\int_0^b f$`, expr: '2*b^2 - b^3/3', decimals: 2 },
          { label: r`Valor promedio $f_{\text{prom}}$`, expr: '2*b - b^2/3', decimals: 2 },
          { label: r`Área del rectángulo $f_{\text{prom}}\cdot b$`, expr: '(2*b - b^2/3)*b', decimals: 2 },
        ],
        prompt: r`El \naranja{rectángulo} de altura $f_{\text{prom}}$ y base $b$ tiene siempre la misma área que la región \azul{azul}. Busca el $b$ con mayor promedio.`,
      },
    },

    formulas: [
      r`f_{\text{prom}} = \frac{1}{b - a}\int_a^b f(x)\,\dd x`,
      r`\int_a^b f(x)\,\dd x = f(c)\,(b - a), \quad c \in [a, b]`,
      r`\left( kf + n \right)_{\text{prom}} = k\,f_{\text{prom}} + n`,
    ],

    mistakes: [
      {
        wrong: r`Promedio de $f(x) = x^{2}$ en $[0, 3]$: $\frac{f(0) + f(3)}{2} = \frac{9}{2}$`,
        right: r`$\frac{1}{3}\int_0^3 x^{2}\,\dd x = \frac{1}{3}\cdot 9 = 3$`,
        why: r`Promediar solo los extremos ignora todos los valores intermedios. Con una recta siempre acierta, pero en general no: el promedio requiere la integral.`,
      },
      {
        wrong: r`$f_{\text{prom}} = \int_1^4 f(x)\,\dd x$ (olvidar dividir) o $\frac{1}{4}\int_1^4 f(x)\,\dd x$ (dividir entre $b$)`,
        right: r`$f_{\text{prom}} = \frac{1}{4 - 1}\int_1^4 f(x)\,\dd x = \frac{1}{3}\int_1^4 f(x)\,\dd x$`,
        why: r`Se divide entre la **longitud** del intervalo, $b - a$, no entre $b$ ni se omite. La integral es el área; el promedio es esa área repartida a lo largo del intervalo.`,
      },
      {
        wrong: r`$f(x) = x^{2}$ en $[0, 3]$: $f(c) = 3 \Rightarrow c = \pm\sqrt{3}$`,
        right: r`$c = \sqrt{3}$`,
        why: r`El teorema garantiza un $c$ **dentro del intervalo** $[a, b]$. Las soluciones de $f(c) = f_{\text{prom}}$ que quedan fuera, como $-\sqrt{3} \notin [0, 3]$, se descartan.`,
      },
    ],

    realWorld: r`Es la temperatura media de un día, la velocidad media de un viaje, el caudal promedio de un río o la corriente eficaz en electricidad: cualquier magnitud que varía con el tiempo se resume con su valor promedio.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'teorema':
        return teorema(rng, level);
      case 'datos':
        return datos(rng, level);
      case 'aplicado':
        return aplicado(rng, level);
      default:
        return promedio(rng, level);
    }
  },
});
