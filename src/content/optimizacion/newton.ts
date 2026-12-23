/**
 * Método de Newton: aproximar raíces con iteraciones x_{n+1} = x_n − f(x_n)/f′(x_n).
 * (Optimización es el tema anterior; las antiderivadas son el siguiente.)
 */
import { defineTopic, r, ans, step, fmt, graph, diff, toExpr, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';
import { linFactor, num } from './_optimizacion';

const VARIANTS = ['datos', 'una-iteracion', 'iteraciones', 'formula', 'derivada-cero'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const fracAns = (v: Frac) => (v.d === 1 ? ans.num(v.n) : ans.frac(v.n, v.d));
const round6 = (v: number): string => fmt.num(Math.round(v * 1e6) / 1e6);
const sub = (k: number): string => `x_{${k}}`;
const par = (v: Frac): string => (v.sign() < 0 ? r`\left(${num(v)}\right)` : num(v));

/** Cociente f/f′ en LaTeX: fracción si ambos son enteros, división con paréntesis si no. */
function quot(a: Frac, b: Frac): string {
  return a.d === 1 && b.d === 1 ? r`\frac{${num(a)}}{${num(b)}}` : r`\left(${num(a)}\right) \div \left(${num(b)}\right)`;
}

/** Polinomio evaluado en la expresión `s` (sintaxis del motor), sin sustituir a ciegas la variable. */
function polyStr(P: Poly, s: string): string {
  const parts: string[] = [];
  for (let k = P.degree; k >= 0; k--) {
    const c = P.coef(k);
    if (!c.isZero()) parts.push(`(${c.toExpr()})*(${s})^${k}`);
  }
  return parts.length ? parts.join(' + ') : '0';
}

/** Expresión de N(s) = s − f(s)/f′(s) con funciones dadas como constructores de cadenas. */
const newtonStr = (fS: (s: string) => string, fpS: (s: string) => string) => (s: string): string => `(${s}) - (${fS(s)})/(${fpS(s)})`;

/** Figura: curva, tangente en x0 y puntos x0 y x1 sobre el eje. */
function tangentFigure(P: Poly, x0: Frac, x1: Frac): GraphSpec {
  const a = x0.toNumber();
  const b = x1.toNumber();
  const lo = Math.min(a, b, 0) - 1.5;
  const hi = Math.max(a, b) + 1.5;
  const f0 = P.evalNum(a);
  const m = P.deriv().evalNum(a);
  const top = Math.max(0, f0);
  const bot = Math.min(0, f0);
  const pad = 0.35 * (top - bot) + 1;
  return graph({
    x: [lo, hi],
    y: [bot - pad, top + pad],
    fns: [
      { expr: P.toExpr('x'), color: 'azul' },
      { expr: `(${m})*(x - (${a})) + (${f0})`, color: 'naranja' },
    ],
    segments: [{ from: [a, 0], to: [a, f0], color: 'gris', dashed: true }],
    points: [
      { x: a, y: f0, color: 'rojo' },
      { x: a, y: 0, color: 'azul', label: r`x_0` },
      { x: b, y: 0, color: 'verde', label: r`x_1` },
    ],
    alt: 'Curva azul y su recta tangente naranja en el punto rojo, sobre la curva. Un segmento punteado baja del punto rojo hasta el eje horizontal, donde está la estimación inicial. La tangente corta el eje un poco más cerca de la raíz, en el punto verde, que es la nueva estimación.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante: datos (se dan f(x0) y f′(x0))                                    */
/* -------------------------------------------------------------------------- */

function datos(rng: Rng, level: Level): Problem {
  const a = rng.int(-3, 5);
  const B = rng.pick(level === 1 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, -2, -3, -4, -5]);
  const A = rng.intNZ(-8, 8);
  const x1 = Frac.of(a).sub(Frac.of(A, B));
  const fn = 'f';
  const second = level === 3;
  if (!second) {
    const sentence =
      level === 1
        ? r`Para una función $${fn}$ se sabe que $${fn}(${a}) = ${A}$ y $${fn}'(${a}) = ${B}$.`
        : r`La gráfica de una función $${fn}$ pasa por el punto $${fmt.point(a, A)}$ y su recta tangente en ese punto tiene pendiente $${B}$.`;
    return {
      variant: 'datos',
      statement: r`${sentence} Con el método de Newton y la estimación inicial $x_0 = ${a}$, halla $x_1$ (como fracción irreducible o entero).`,
      answer: fracAns(x1),
      oracle: [{ kind: 'value', expr: `${a} - (${A})/(${B})` }],
      seconds: level === 1 ? 60 : 90,
      hints: [
        r`La fórmula es $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$: arriba el valor de la función, abajo la pendiente.`,
        r`Sustituye $x_0 = ${a}$, $f(x_0) = ${A}$ y $f'(x_0) = ${B}$ con sus signos.`,
      ],
      solution: [
        step(r`Identifica los datos que pide la fórmula de Newton: la estimación inicial, el valor de la función y el de su derivada (la pendiente de la tangente).`, r`x_0 = ${a}, \qquad f(x_0) = ${A}, \qquad f'(x_0) = ${B}`),
        step(
          r`Sustituye en $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$ y simplifica la fracción. El resultado es el punto donde la tangente corta el eje horizontal.`,
          r`x_1 = ${a} - \frac{${A}}{${B}} = ${num(x1)}`,
          { prompt: r`¿Cuánto vale $x_1$?`, answer: fracAns(x1) },
        ),
      ],
    };
  }
  // Dos iteraciones: se dan los datos en x0 y en x1.
  let A2 = 0;
  let B2 = 0;
  let x2 = x1;
  for (let i = 0; i < 100; i++) {
    A2 = rng.intNZ(-6, 6);
    B2 = rng.pick([2, 3, 4, 5, 6, 8, -2, -3, -4, -5]);
    x2 = x1.sub(Frac.of(A2, B2));
    if (x2.d <= 60) break;
  }
  return {
    variant: 'datos',
    statement: r`Para una función $${fn}$ se sabe que $${fn}(${a}) = ${A}$ y $${fn}'(${a}) = ${B}$. Con el método de Newton y $x_0 = ${a}$ se obtiene $x_1$; en ese valor de $x_1$ se sabe además que $${fn}(x_1) = ${A2}$ y $${fn}'(x_1) = ${B2}$. Halla $x_2$ (como fracción irreducible o entero).`,
    answer: fracAns(x2),
    oracle: [{ kind: 'value', expr: `(${a} - (${A})/(${B})) - (${A2})/(${B2})` }],
    seconds: 130,
    hints: [
      r`Primero obtén $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$ con los datos en $x_0$.`,
      r`Después repite la fórmula con $x_1$: $x_2 = x_1 - \dfrac{f(x_1)}{f'(x_1)}$.`,
    ],
    solution: [
      step(r`Primera iteración, con los datos en $x_0 = ${a}$.`, r`x_1 = ${a} - \frac{${A}}{${B}} = ${num(x1)}`, { prompt: r`¿Cuánto vale $x_1$?`, answer: fracAns(x1) }),
      step(
        r`Segunda iteración: la misma fórmula, ahora con $x_1$ y los datos que se dan en $x_1$.`,
        r`x_2 = x_1 - \frac{f(x_1)}{f'(x_1)} = ${num(x1)} - \frac{${A2}}{${B2}}`,
      ),
      step(r`Resta las fracciones con denominador común.`, r`x_2 = ${num(x2)}`, { prompt: r`¿Cuánto vale $x_2$?`, answer: fracAns(x2) }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: una (o dos) iteraciones exactas con un polinomio                 */
/* -------------------------------------------------------------------------- */

function unaIteracion(rng: Rng, level: Level): Problem {
  let P = Poly.of(1, 0, -2);
  let x0 = 1;
  let iters = level === 3 ? 2 : 1;
  let xs: Frac[] = [];
  const limit = level === 1 ? 40 : level === 2 ? 80 : 400;
  for (let t = 0; t < 400; t++) {
    if (level === 1) {
      P = Poly.of(1, 0, -rng.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15]));
      x0 = rng.int(1, 4);
    } else if (level === 2) {
      const kind = rng.pick(['cubo', 'cuad']);
      if (kind === 'cubo') {
        P = Poly.of(1, 0, 0, -rng.int(2, 12));
        x0 = rng.int(1, 3);
      } else {
        const A2 = rng.pick([1, 2, 3]);
        const b2 = rng.intNZ(-6, 6);
        const c2 = rng.intNZ(-9, 9);
        // Solo cuadráticas con raíces reales: Newton busca una raíz de verdad.
        if (b2 * b2 - 4 * A2 * c2 < 0) continue;
        P = Poly.of(A2, b2, c2);
        x0 = rng.intNZ(-4, 4);
      }
    } else {
      const kind = rng.pick(['raiz', 'cubo']);
      iters = 2;
      if (kind === 'raiz') {
        P = Poly.of(1, 0, -rng.pick([2, 3, 5, 6, 7, 10]));
        x0 = rng.int(1, 3);
      } else {
        P = Poly.of(1, 0, rng.int(1, 3), -rng.int(2, 9));
        x0 = rng.int(1, 2);
      }
    }
    const Pd = P.deriv();
    xs = [Frac.of(x0)];
    let ok = true;
    for (let k = 0; k < iters; k++) {
      const cur = xs[k];
      const d = Pd.eval(cur);
      const fv = P.eval(cur);
      if (d.isZero() || fv.isZero()) {
        ok = false;
        break;
      }
      xs.push(cur.sub(fv.div(d)));
    }
    if (ok && xs.every((v) => Math.abs(v.n) <= 4000 && v.d <= limit)) break;
  }
  const Pd = P.deriv();
  const last = xs[xs.length - 1];
  const prev = xs[iters - 1].toNumber();
  const expr = `x - (${P.toExpr('x')})/(${Pd.toExpr('x')})`;
  const solution: SolutionStep[] = [
    step(r`La fórmula de Newton necesita $f'$: deriva $f$ con las reglas de potencias.`, r`f(x) = ${P.toLatex('x')}, \qquad f'(x) = ${Pd.toLatex('x')}`, {
      prompt: r`¿Cuánto vale $f'(x)$?`,
      answer: ans.expr(Pd.toExpr('x'), { form: 'expanded' }),
    }),
  ];
  for (let k = 0; k < iters; k++) {
    const cur = xs[k];
    const fv = P.eval(cur);
    const dv = Pd.eval(cur);
    const nxt = xs[k + 1];
    const q = fv.div(dv);
    const evalLine = r`f\left(${num(cur)}\right) = ${num(fv)}, \qquad f'\left(${num(cur)}\right) = ${num(dv)}`;
    solution.push(
      step(
        k === 0
          ? r`Evalúa $f$ y $f'$ en la estimación inicial $x_0 = ${x0}$ y sustituye en $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$. Cuida los signos: se resta el cociente.`
          : r`Repite el proceso con la nueva estimación $${sub(k)}$: evalúa $f$ y $f'$ en ella y sustituye en la fórmula.`,
        r`${evalLine} \;\Rightarrow\; ${sub(k + 1)} = ${num(cur)} - ${quot(fv, dv)} = ${num(cur)} - ${par(q)} = ${num(nxt)}`,
        { prompt: r`¿Cuánto vale $${sub(k + 1)}$?`, answer: fracAns(nxt) },
        k === 0 ? tangentFigure(P, xs[0], xs[1]) : undefined,
      ),
    );
  }
  if (iters === 2 && level === 3) {
    solution.push(step(r`Como comprobación, en decimales las estimaciones se van acercando a una raíz de $f$.`, r`${sub(0)} = ${x0}, \quad ${sub(1)} \approx ${round6(xs[1].toNumber())}, \quad ${sub(2)} \approx ${round6(last.toNumber())}`));
  }
  const word = iters === 1 ? r`$x_1$` : r`$x_2$`;
  return {
    variant: 'una-iteracion',
    statement: r`Aplica el método de Newton a $f(x) = ${P.toLatex('x')}$ con la estimación inicial $x_0 = ${x0}$. Halla ${word}${iters === 2 ? ' (dos iteraciones)' : ''} como fracción irreducible o entero.`,
    answer: fracAns(last),
    oracle: [{ kind: 'value', expr, at: { x: prev } }],
    seconds: level === 1 ? 100 : level === 2 ? 150 : 220,
    hints: [
      r`Deriva $f$ y arma $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$. Evalúa con cuidado: $f(${x0}) = ${num(P.eval(Frac.of(x0)))}$.`,
      iters === 2 ? r`Para $x_2$ repite la fórmula sustituyendo $x_1$ (no $x_0$).` : r`Si el cociente da una fracción, deja el resultado final reducido.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: varias iteraciones con calculadora (decimales)                   */
/* -------------------------------------------------------------------------- */

interface Fn {
  tex: string;
  fpTex: string;
  fpExpr: string;
  f: (x: number) => number;
  fp: (x: number) => number;
  fS: (s: string) => string;
  fpS: (s: string) => string;
  trig?: boolean;
  x0s: number[];
}

function polyFn(P: Poly, x0s: number[]): Fn {
  const Pd = P.deriv();
  return {
    tex: P.toLatex('x'),
    fpTex: Pd.toLatex('x'),
    fpExpr: Pd.toExpr('x'),
    f: (x) => P.evalNum(x),
    fp: (x) => Pd.evalNum(x),
    fS: (s) => polyStr(P, s),
    fpS: (s) => polyStr(Pd, s),
    x0s,
  };
}

function fnFor(rng: Rng, level: Level): Fn {
  if (level === 1) {
    const a = rng.pick([2, 3, 5, 6, 7, 10, 11]);
    return polyFn(Poly.of(1, 0, -a), [Math.round(Math.sqrt(a)), Math.round(Math.sqrt(a)) + 1]);
  }
  if (level === 2) {
    if (rng.bool(0.5)) {
      const a = rng.pick([2, 3, 5, 7, 9, 10]);
      return polyFn(Poly.of(1, 0, 0, -a), [Math.ceil(Math.cbrt(a)), Math.ceil(Math.cbrt(a)) + 1]);
    }
    const p = rng.int(1, 3);
    const q = rng.pick([3, 5, 7, 9]);
    return polyFn(Poly.of(1, 0, p, -q), [1, 2]);
  }
  const k = rng.int(0, 3);
  switch (k) {
    case 0:
      return {
        tex: r`\cos x - x`,
        fpTex: r`-\sen x - 1`,
        fpExpr: '-sin(x) - 1',
        f: (x) => Math.cos(x) - x,
        fp: (x) => -Math.sin(x) - 1,
        fS: (s) => `cos(${s}) - (${s})`,
        fpS: (s) => `-sin(${s}) - 1`,
        trig: true,
        x0s: [1, 0.5],
      };
    case 1:
      return {
        tex: r`e^{x} - 3x`,
        fpTex: r`e^{x} - 3`,
        fpExpr: 'e^x - 3',
        f: (x) => Math.exp(x) - 3 * x,
        fp: (x) => Math.exp(x) - 3,
        fS: (s) => `exp(${s}) - 3*(${s})`,
        fpS: (s) => `exp(${s}) - 3`,
        x0s: [0],
      };
    case 2:
      return polyFn(Poly.of(1, 0, -2, -5), [2]);
    default:
      return {
        tex: r`\ln x + x - 2`,
        fpTex: r`\frac{1}{x} + 1`,
        fpExpr: '1/x + 1',
        f: (x) => Math.log(x) + x - 2,
        fp: (x) => 1 / x + 1,
        fS: (s) => `ln(${s}) + (${s}) - 2`,
        fpS: (s) => `1/(${s}) + 1`,
        x0s: [1, 2],
      };
  }
}

function iteraciones(rng: Rng, level: Level): Problem {
  const n = level === 1 ? rng.int(1, 2) : level === 2 ? rng.int(2, 3) : 3;
  let fn = fnFor(rng, level);
  let x0 = rng.pick(fn.x0s);
  let xs: number[] = [];
  for (let t = 0; t < 100; t++) {
    fn = fnFor(rng, level);
    x0 = rng.pick(fn.x0s);
    xs = [x0];
    let ok = true;
    for (let k = 0; k < n; k++) {
      const cur = xs[k];
      const d = fn.fp(cur);
      if (!Number.isFinite(d) || Math.abs(d) < 0.4) {
        ok = false;
        break;
      }
      xs.push(cur - fn.f(cur) / d);
    }
    if (!ok || !xs.every((v) => Number.isFinite(v) && Math.abs(v) < 20)) continue;
    // Debe converger de forma visible: el último paso es pequeño y la raíz no está lejos.
    if (n >= 2 && Math.abs(xs[n] - xs[n - 1]) > 0.08) continue;
    if (Math.abs(xs[n]) < 0.05) continue;
    break;
  }
  const expr = newtonStr(fn.fS, fn.fpS)('x');
  const last = xs[n];
  const solution: SolutionStep[] = [
    step(r`Deriva $f$ para tener la fórmula de Newton completa: $${sub(1)} = ${sub(0)} - \dfrac{f(${sub(0)})}{f'(${sub(0)})}$ (y así sucesivamente).`, r`f(x) = ${fn.tex}, \qquad f'(x) = ${fn.fpTex}`, {
      prompt: r`¿Cuánto vale $f'(x)$?`,
      answer: ans.expr(fn.fpExpr, { domain: { x: [0.5, 4] } }),
    }),
  ];
  for (let k = 0; k < n; k++) {
    const cur = xs[k];
    const fv = fn.f(cur);
    const dv = fn.fp(cur);
    solution.push(
      step(
        k === 0
          ? r`Evalúa $f$ y $f'$ en $x_0 = ${x0}$ con la calculadora${fn.trig ? ' (en radianes)' : ''} y sustituye. Guarda el resultado completo en la memoria de la calculadora.`
          : r`Repite con $${sub(k)}$, usando todos los decimales que guarda la calculadora (no el valor redondeado).`,
        r`f(${sub(k)}) \approx ${round6(fv)}, \quad f'(${sub(k)}) \approx ${round6(dv)} \;\Rightarrow\; ${sub(k + 1)} \approx ${round6(cur)} - \frac{${round6(fv)}}{${round6(dv)}} \approx ${round6(xs[k + 1])}`,
        k < n - 1 || n === 1 ? { prompt: r`¿Cuánto vale $${sub(k + 1)}$ (4 decimales)?`, answer: ans.rounded(xs[k + 1], 4) } : undefined,
      ),
    );
  }
  solution.push(
    step(
      r`Redondea el último valor a 4 decimales. Como comprobación, $f(${sub(n)})$ debe quedar muy cerca de cero.`,
      r`${sub(n)} \approx ${fmt.num(Math.round(last * 1e4) / 1e4)}, \qquad f(${sub(n)}) \approx ${fn.f(last).toExponential(1).replace(/e([+-]?)(\d+)/, (_m, s, d) => r`\times 10^{${s === '-' ? '-' : ''}${d}}`)}`,
    ),
  );
  return {
    variant: 'iteraciones',
    statement: r`Aplica el método de Newton a $f(x) = ${fn.tex}$ con $x_0 = ${x0}$. Calcula $${sub(n)}$ (${n === 1 ? 'una iteración' : `${n} iteraciones`}) y redondea a 4 decimales. No redondees los valores intermedios${fn.trig ? '; usa radianes' : ''}.`,
    answer: ans.rounded(last, 4),
    oracle: [{ kind: 'value', expr, at: { x: xs[n - 1] } }],
    calc: true,
    seconds: level === 1 ? 120 : level === 2 ? 180 : 240,
    hints: [
      r`Calcula $f'(x)$ y usa $${sub(1)} = ${sub(0)} - \dfrac{f(${sub(0)})}{f'(${sub(0)})}$. Guarda cada resultado en la memoria de la calculadora.`,
      r`Cada iteración usa el valor completo de la anterior; redondea solo al final.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: fórmula de iteración N(x) como una sola fracción                 */
/* -------------------------------------------------------------------------- */

function formula(rng: Rng, level: Level): Problem {
  let P = Poly.of(1, 0, -2);
  let nTex = '';
  let nExpr = '';
  const t = level === 1 ? 'raiz' : level === 2 ? rng.pick(['cubo', 'cubo-lineal', 'cuad']) : rng.pick(['cuad', 'cubo-lineal', 'cuad-lider']);
  if (t === 'raiz') {
    const a = rng.int(2, 15);
    P = Poly.of(1, 0, -a);
    nTex = r`\frac{x^{2} + ${a}}{2x}`;
    nExpr = `(x^2 + ${a})/(2*x)`;
  } else if (t === 'cubo') {
    const a = rng.int(2, 12);
    P = Poly.of(1, 0, 0, -a);
    nTex = r`\frac{2x^{3} + ${a}}{3x^{2}}`;
    nExpr = `(2*x^3 + ${a})/(3*x^2)`;
  } else if (t === 'cubo-lineal') {
    const p = rng.int(1, 5);
    const q = rng.intNZ(-8, 8);
    P = Poly.of(1, 0, p, q);
    nTex = r`\frac{${Poly.of(2, 0, 0, -q).toLatex('x')}}{${Poly.of(3, 0, p).toLatex('x')}}`;
    nExpr = `(${Poly.of(2, 0, 0, -q).toExpr('x')})/(${Poly.of(3, 0, p).toExpr('x')})`;
  } else {
    let A = 1;
    let b = 0;
    let c = 0;
    for (let i = 0; i < 100; i++) {
      A = t === 'cuad' ? 1 : rng.pick([2, 3]);
      b = rng.intNZ(-6, 6);
      c = rng.intNZ(-9, 9);
      const g = (u: number, v: number): number => (v === 0 ? Math.abs(u) : g(v, u % v));
      // Sin discriminante cero ni factor numérico común (la fracción debe quedar ya simplificada).
      if (b * b !== 4 * A * c && g(g(A, b), c) === 1) break;
    }
    P = Poly.of(A, b, c);
    const nu = Poly.of(A, 0, -c);
    const de = Poly.of(2 * A, b);
    nTex = r`\frac{${nu.toLatex('x')}}{${de.toLatex('x')}}`;
    nExpr = `(${nu.toExpr('x')})/(${de.toExpr('x')})`;
  }
  const Pd = P.deriv();
  const fexpr = P.toExpr('x');
  const equiv = `x - (${fexpr})/(${toExpr(diff(fexpr, 'x'))})`;
  return {
    variant: 'formula',
    statement: r`Para aplicar el método de Newton a $f(x) = ${P.toLatex('x')}$ se usa la función de iteración $N(x) = x - \dfrac{f(x)}{f'(x)}$, de modo que $x_{n+1} = N(x_n)$. Escribe $N(x)$ como una sola fracción, con el numerador y el denominador desarrollados y simplificados.`,
    answer: ans.expr(nExpr, { form: 'single-fraction-expanded', domain: { x: [0.5, 5] } }),
    oracle: [{ kind: 'equiv', expr: equiv, vars: ['x'] }],
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Deriva $f$: $f'(x) = ${Pd.toLatex('x')}$. Después escribe $x - \dfrac{${P.toLatex('x')}}{${Pd.toLatex('x')}}$.`,
      r`Escribe $x$ como $\dfrac{x\cdot f'(x)}{f'(x)}$ para restar las fracciones, y combina los términos del numerador.`,
    ],
    solution: [
      step(r`Deriva $f$ para tener $f'(x)$ en la fórmula.`, r`f'(x) = ${Pd.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$?`, answer: ans.expr(Pd.toExpr('x'), { form: 'expanded' }) }),
      step(
        r`Sustituye en $N(x) = x - \dfrac{f(x)}{f'(x)}$ y pon $x$ sobre el denominador común $f'(x)$ para restar las fracciones.`,
        r`N(x) = \frac{x\left(${Pd.toLatex('x')}\right) - \left(${P.toLatex('x')}\right)}{${Pd.toLatex('x')}}`,
      ),
      step(
        r`Desarrolla el numerador y combina los términos semejantes; algunos se cancelan. Revisa que no queden factores comunes arriba y abajo.`,
        r`N(x) = ${nTex}`,
        { prompt: r`¿Cuál es $N(x)$ como una sola fracción?`, answer: ans.expr(nExpr, { form: 'single-fraction-expanded', domain: { x: [0.5, 5] } }) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: dónde NO se puede aplicar (f′(x0) = 0)                           */
/* -------------------------------------------------------------------------- */

function derivadaCero(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const a = rng.pick([1, 1, 2, 3]);
    const h = rng.intNZ(-5, 5);
    const c = rng.int(1, 9) * (rng.bool() ? 1 : -1);
    // f(x) = a x² − 2 a h x + c  → f′ = 2a(x − h)
    const P = Poly.of(a, -2 * a * h, c);
    const Pd = P.deriv();
    return {
      variant: 'derivada-cero',
      statement: r`Al aplicar el método de Newton a $f(x) = ${P.toLatex('x')}$, ¿con qué estimación inicial $x_0$ la fórmula $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$ no se puede calcular?`,
      answer: ans.num(h),
      oracle: [{ kind: 'roots', lhs: toExpr(diff(P.toExpr('x'), 'x')), rhs: '0', var: 'x' }],
      seconds: 90,
      hints: [r`La fórmula se rompe cuando el denominador, $f'(x_0)$, vale cero.`, r`Deriva $f$, iguala a cero y despeja.`],
      solution: [
        step(r`La fórmula divide entre $f'(x_0)$, así que no existe cuando $f'(x_0) = 0$ (la tangente es horizontal y nunca corta el eje). Deriva $f$.`, r`f'(x) = ${Pd.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$?`, answer: ans.expr(Pd.toExpr('x'), { form: 'expanded' }) }),
        step(r`Resuelve $f'(x_0) = 0$.`, r`${Pd.toLatex('x')} = 0 \;\Rightarrow\; x_0 = ${h}`, { prompt: r`¿Cuánto vale $x_0$?`, answer: ans.num(h) }),
        step(r`Con $x_0 = ${h}$ la tangente a la gráfica es horizontal. Hay que elegir otra estimación inicial.`),
      ],
    };
  }
  let r1 = 0;
  let r2 = 0;
  for (let i = 0; i < 100; i++) {
    r1 = rng.int(-4, 3);
    r2 = rng.int(r1 + 1, 4);
    if ((r1 + r2) % 2 === 0) break;
  }
  const c = rng.intNZ(-9, 9);
  const P = Poly.of(1, (-3 * (r1 + r2)) / 2, 3 * r1 * r2, c);
  const Pd = P.deriv();
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);
  return {
    variant: 'derivada-cero',
    statement: r`Al aplicar el método de Newton a $f(x) = ${P.toLatex('x')}$, ¿con qué estimaciones iniciales $x_0$ la fórmula $x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$ no se puede calcular?`,
    answer: ans.set([String(lo), String(hi)], { label: r`x_0` }),
    oracle: [{ kind: 'roots', lhs: toExpr(diff(P.toExpr('x'), 'x')), rhs: '0', var: 'x' }],
    seconds: 150,
    hints: [r`La fórmula se rompe cuando $f'(x_0) = 0$.`, r`Deriva, iguala a cero y resuelve la ecuación cuadrática (factoriza o usa la fórmula general).`],
    solution: [
      step(r`La fórmula divide entre $f'(x_0)$: falla cuando la derivada vale cero, es decir, cuando la tangente es horizontal. Deriva $f$.`, r`f'(x) = ${Pd.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$?`, answer: ans.expr(Pd.toExpr('x'), { form: 'expanded' }) }),
      step(
        r`Factoriza $f'$ (primero saca el factor común $3$) e iguala cada factor a cero.`,
        r`f'(x) = 3\left(${linFactor(Frac.of(lo))}\right)\left(${linFactor(Frac.of(hi))}\right) = 0 \;\Rightarrow\; x_0 = ${lo} \ \text{o} \ x_0 = ${hi}`,
        { prompt: r`¿Cuáles son los valores de $x_0$?`, answer: ans.set([String(lo), String(hi)], { label: r`x_0` }) },
      ),
      step(r`Con cualquiera de esos dos valores la tangente es horizontal y no hay $x_1$. Hay que elegir otra estimación inicial.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'optimizacion/newton',

  lesson: {
    intro: r`Muchas ecuaciones, como $\cos x = x$ o $x^{3} - 2x - 5 = 0$, no se pueden resolver despejando. El método de Newton las resuelve de forma aproximada: parte de una estimación, traza la recta tangente a la gráfica y toma el punto donde esa recta corta el eje horizontal como nueva estimación. Repetido unas cuantas veces, el resultado suele ser muy preciso. Así calculan raíces las calculadoras y los programas de cómputo.`,

    visual: {
      text: r`Observa la figura 1. La curva \azul{azul} es $f(x) = x^{2} - 2$ y la estimación inicial es \azul{$x_0 = 2$}. Sobre la curva está el punto \rojo{rojo} $\left(x_0, f(x_0)\right)$ y por él pasa la recta \naranja{tangente}. Donde la \naranja{tangente} corta el eje se obtiene la nueva estimación \verde{$x_1 = 1.5$}, que ya está más cerca de la raíz.

La fórmula dice cuánto retroceder: \verde{$x_1$} = $x_0 - \dfrac{f(x_0)}{f'(x_0)}$. En la figura 2 el proceso se repite: cada tangente nueva corta el eje más cerca de $\sqrt{2}$. La figura 3 muestra el caso que falla: si la \naranja{tangente} es horizontal, nunca corta el eje.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 3],
            y: [-3, 4.5],
            fns: [
              { expr: 'x^2 - 2', color: 'azul', label: r`f` },
              { expr: '4*x - 6', color: 'naranja' },
            ],
            segments: [{ from: [2, 0], to: [2, 2], color: 'gris', dashed: true }],
            points: [
              { x: 2, y: 2, color: 'rojo' },
              { x: 2, y: 0, color: 'azul', label: r`x_0` },
              { x: 1.5, y: 0, color: 'verde', label: r`x_1` },
            ],
            alt: 'Parábola azul que corta el eje horizontal cerca de uno punto cuatro. En el punto rojo, sobre la parábola, arriba de equis cero igual a dos, se dibuja una recta tangente naranja que baja y corta el eje en uno punto cinco, el punto verde equis uno.',
          }),
          caption: r`La \naranja{tangente} en $x_0 = 2$ corta el eje en \verde{$x_1 = 2 - \frac{2}{4} = 1.5$}.`,
        },
        {
          figure: graph({
            x: [1.35, 2.1],
            y: [-0.5, 2.4],
            fns: [
              { expr: 'x^2 - 2', color: 'azul' },
              { expr: '4*x - 6', color: 'naranja' },
              { expr: '3*x - 4.25', color: 'rojo' },
            ],
            points: [
              { x: 2, y: 0, color: 'azul', label: r`x_0` },
              { x: 1.5, y: 0, color: 'verde', label: r`x_1` },
              { x: 1.416667, y: 0, color: 'gris', label: r`x_2` },
            ],
            alt: 'La misma parábola azul con dos tangentes. La naranja, en equis cero igual a dos, corta el eje en uno punto cinco. La roja, en equis sub uno, corta el eje en uno punto cuatro uno seis, muy cerca de la raíz.',
          }),
          caption: r`Segunda vuelta: la tangente \rojo{roja} en $x_1$ corta el eje en $x_2 \approx 1.4167$, casi en $\sqrt{2} \approx 1.4142$.`,
        },
        {
          figure: graph({
            x: [-2.4, 2.4],
            y: [-4.5, 4.5],
            fns: [
              { expr: 'x^3 - 3*x', color: 'azul' },
              { expr: '-2', color: 'naranja' },
            ],
            points: [{ x: 1, y: -2, color: 'rojo', label: r`x_0 = 1` }],
            alt: 'Curva azul cúbica con un mínimo local en equis igual a uno. En ese punto rojo la recta tangente naranja es horizontal, a la altura menos dos, y no corta el eje horizontal.',
          }),
          caption: r`Con $f(x) = x^{3} - 3x$ y $x_0 = 1$ la \naranja{tangente} es horizontal: $f'(1) = 0$ y no hay $x_1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres encontrar dónde una curva cruza el eje horizontal, pero no sabes despejar. El método de Newton te permite acercarte paso a paso. Empiezas con una primera estimación, que llamamos equis cero. En ese punto de la curva dibujas la recta tangente. Esa recta se parece mucho a la curva cerca del punto, y sí sabemos dónde corta el eje. Ahí queda tu nueva estimación, equis uno. Para calcularla, a la estimación anterior le restas el valor de la función dividido entre el valor de la derivada. Cuida el orden: la función va arriba, la derivada va abajo, y la operación siempre es una resta. Después repites todo con la nueva estimación. En cada vuelta te acercas más a la raíz, y muchas veces los decimales correctos se duplican. Si la derivada vale cero en tu estimación, la tangente es horizontal, nunca corta el eje y el método no puede continuar. En ese caso, elige otro punto de partida.',
      mnemonic: 'Nueva estimación igual a la anterior menos función sobre derivada.',
      selfTalk: '¿Puse la función arriba y la derivada abajo? ¿Estoy usando la estimación más reciente y no la inicial? ¿Mi nuevo valor está más cerca de donde la curva cruza el eje?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ derivable y $x_0$ una estimación inicial de una raíz de $f$. La recta tangente en $\left(x_0, f(x_0)\right)$ es $y = f(x_0) + f'(x_0)(x - x_0)$. Si $f'(x_0) \ne 0$, corta el eje $x$ en
$$x_1 = x_0 - \frac{f(x_0)}{f'(x_0)}.$$
**Procedimiento.**

1. Deriva $f$ y elige $x_0$ cerca de la raíz (una gráfica o un cambio de signo de $f$ ayudan).
2. Calcula $x_{n+1} = x_n - \dfrac{f(x_n)}{f'(x_n)}$ para $n = 0, 1, 2, \dots$ usando siempre el valor más reciente.
3. Detente cuando dos estimaciones consecutivas coincidan hasta la precisión deseada y comprueba que $f(x_n) \approx 0$.

**Notas.** (1) Si $f'(x_n) = 0$, la fórmula no está definida. (2) Si $x_0$ está lejos de la raíz o cerca de un punto de tangente casi horizontal, las estimaciones pueden alejarse o saltar a otra raíz. (3) Con funciones trigonométricas, trabaja en radianes. (4) En cálculos con decimales, no redondees los valores intermedios.`,
      terms: [
        { term: 'Estimación inicial', def: r`El primer valor $x_0$ con el que se arranca el método.` },
        { term: 'Iteración', def: r`Cada aplicación de la fórmula, que produce $x_{n+1}$ a partir de $x_n$.` },
        { term: 'Función de iteración', def: r`$N(x) = x - \dfrac{f(x)}{f'(x)}$; cada paso es $x_{n+1} = N(x_n)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con $f(x) = x^{2} - 2$ mueve $a$, la estimación, y observa dónde la tangente corta el eje (punto verde). **Predice** antes de mover: si $a = 2$, ¿el punto verde quedará a la izquierda o a la derecha de $2$? Después pon $a = 2$ y anota $x_1$; pon $a$ en ese $x_1$ (aproxímalo con el control) y anota el nuevo valor; repite una vez más. ¿A qué número te vas acercando? Por último, baja $a$ hasta $0.5$: ¿qué le pasa al punto verde cuando la tangente se vuelve casi horizontal?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 4, step: 0.05, value: 3 }],
        graph: graph({
          x: [-0.5, 5],
          y: [-4, 16],
          fns: [
            { expr: 'x^2 - 2', color: 'azul' },
            { expr: '2*a*(x - a) + a^2 - 2', color: 'naranja' },
          ],
          points: [
            { x: 'a', y: 'a^2 - 2', color: 'rojo' },
            { x: 'a - (a^2 - 2)/(2*a)', y: 0, color: 'verde' },
          ],
          alt: 'Parábola azul, una recta tangente naranja en el punto rojo cuya posición controla el deslizador, y un punto verde en el eje horizontal donde la tangente corta el eje.',
        }),
        readouts: [
          { label: r`$f(a)$`, expr: 'a^2 - 2', decimals: 4 },
          { label: r`$f'(a)$`, expr: '2*a', decimals: 4 },
          { label: r`Nueva estimación $x_1$`, expr: 'a - (a^2 - 2)/(2*a)', decimals: 4 },
        ],
        prompt: r`Mueve $a$ hasta que $x_1$ casi coincida con $a$: eso ocurre cuando $f(a) \approx 0$, en la raíz.`,
      },
    },

    formulas: [
      r`y = f(x_0) + f'(x_0)\,(x - x_0)`,
      r`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}, \qquad f'(x_n) \ne 0`,
      r`N(x) = x - \frac{f(x)}{f'(x)}`,
    ],

    mistakes: [
      {
        wrong: r`$x_1 = x_0 + \dfrac{f(x_0)}{f'(x_0)}$`,
        right: r`$x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$`,
        why: r`La tangente corta el eje restando el cociente. Con el signo más, la estimación se aleja de la raíz en lugar de acercarse.`,
      },
      {
        wrong: r`$x_1 = x_0 - \dfrac{f'(x_0)}{f(x_0)}$`,
        right: r`$x_1 = x_0 - \dfrac{f(x_0)}{f'(x_0)}$`,
        why: r`Arriba va el valor de la función y abajo la pendiente de la tangente (la derivada). Al revés, las unidades y el resultado no tienen sentido.`,
      },
      {
        wrong: r`Usar siempre $x_0$ en cada iteración, o redondear a 2 decimales cada $x_n$`,
        right: r`$x_{n+1}$ se calcula con $x_n$, guardando todos los decimales`,
        why: r`Cada iteración parte de la estimación más reciente. Redondear antes del final acumula error y puede cambiar los últimos decimales.`,
      },
    ],

    realWorld: r`Las calculadoras y los programas calculan raíces cuadradas, logaritmos y soluciones de ecuaciones con esta misma idea: unas pocas iteraciones bastan para precisión de muchos decimales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'datos':
        return datos(rng, level);
      case 'iteraciones':
        return iteraciones(rng, level);
      case 'formula':
        return formula(rng, level);
      case 'derivada-cero':
        return derivadaCero(rng, level);
      default:
        return unaIteracion(rng, level);
    }
  },
});
