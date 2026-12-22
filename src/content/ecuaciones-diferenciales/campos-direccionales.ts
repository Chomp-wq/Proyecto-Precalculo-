/**
 * Campos direccionales (campos de pendientes): leer y construir la pendiente en cada punto,
 * reconocer el campo de una ecuación, soluciones constantes y curvas solución.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr, evaluate, simplify, tex } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { expTex, pickRhs, solves, toWork } from './_ecuaciones-diferenciales-a';

const VARIANTS = ['pendiente-en-punto', 'reconocer-campo', 'soluciones-constantes', 'curva-solucion'] as const;
type Variant = (typeof VARIANTS)[number];

const round3 = (v: number): number => Math.round(v * 1000) / 1000;
const num = (v: number): string => fmt.num(round3(v));

/** Frase que dice qué hace la solución según el signo de la pendiente. */
function behaviour(m: Frac): string {
  if (m.isZero()) return 'la tangente a la solución es horizontal en ese punto';
  return m.sign() > 0 ? 'la solución que pasa por ese punto está subiendo' : 'la solución que pasa por ese punto está bajando';
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: pendiente del campo en un punto                                */
/* -------------------------------------------------------------------------- */

function pendienteEnPunto(rng: Rng, level: Level): Problem {
  let rhs = pickRhs(rng, level);
  let X = Frac.of(1);
  let Y = Frac.of(1);
  let m = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    rhs = pickRhs(rng, level);
    if (level === 3) {
      // Una de las coordenadas es un medio impar: aparecen fracciones.
      const halfX = rng.bool();
      X = halfX ? Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2) : Frac.of(rng.int(-4, 4));
      Y = halfX ? Frac.of(rng.int(-4, 4)) : Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2);
    } else {
      const lim = level === 1 ? 3 : 4;
      X = Frac.of(rng.int(-lim, lim));
      Y = Frac.of(rng.int(-lim, lim));
    }
    if (X.isZero() && Y.isZero()) continue;
    m = rhs.f(X, Y);
    if (m.isZero() && !rng.bool(0.1)) continue;
    if (Math.abs(m.toNumber()) > 40) continue;
    break;
  }
  const xs = fmt.paren(X);
  const ys = fmt.paren(Y);
  const P = fmt.point(X, Y);
  const mTex = fmt.num(m);
  return {
    variant: 'pendiente-en-punto',
    statement: r`El campo direccional de la ecuación diferencial $y' = ${rhs.tex}$ dibuja en cada punto un segmento con la pendiente que la ecuación indica. ¿Qué pendiente tiene el segmento en el punto $${P}$?${m.isInt() ? '' : ' Escribe la respuesta como fracción simplificada.'}`,
    answer: ans.frac(m.n, m.d),
    oracle: { kind: 'value', expr: rhs.expr, at: { x: X.toNumber(), y: Y.toNumber() } },
    seconds: level === 1 ? 35 : level === 2 ? 55 : 80,
    hints: [
      r`La pendiente del segmento en $(x, y)$ es el valor de $y'$ ahí: sustituye las coordenadas del punto en el lado derecho de la ecuación.`,
      r`Pon las coordenadas negativas entre paréntesis al sustituir, sobre todo si hay potencias.`,
    ],
    solution: [
      step(
        r`La ecuación dice cuánto vale $y'$ en cada punto: ese valor es la pendiente del segmento del campo. Sustituye $x = ${fmt.num(X)}$ y $y = ${fmt.num(Y)}$ en $y' = ${rhs.tex}$.`,
        r`m = ${rhs.at(xs, ys)}`,
      ),
      step(r`Calcula con cuidado los signos.`, r`m = ${mTex}`, { prompt: r`¿Cuánto vale $y'$ en $${P}$?`, answer: ans.frac(m.n, m.d) }),
      step(r`Como $m = ${mTex}$, ${behaviour(m)}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer el campo de una ecuación                             */
/* -------------------------------------------------------------------------- */

interface Field {
  tex: string;
  expr: string;
  f: (x: number, y: number) => number;
}

const fld = (texS: string, expr: string, f: (x: number, y: number) => number): Field => ({ tex: texS, expr, f });

const FIELDS: Record<1 | 2 | 3, Field[]> = {
  1: [
    fld('x', 'x', (x) => x),
    fld('-x', '-x', (x) => -x),
    fld('y', 'y', (_x, y) => y),
    fld('-y', '-y', (_x, y) => -y),
    fld('x + y', 'x + y', (x, y) => x + y),
    fld('x - y', 'x - y', (x, y) => x - y),
  ],
  2: [
    fld('x + y', 'x + y', (x, y) => x + y),
    fld('x - y', 'x - y', (x, y) => x - y),
    fld('y - x', 'y - x', (x, y) => y - x),
    fld('-x - y', '-x - y', (x, y) => -x - y),
    fld('xy', 'x*y', (x, y) => x * y),
    fld('-xy', '-x*y', (x, y) => -x * y),
    fld('x', 'x', (x) => x),
    fld('y', 'y', (_x, y) => y),
  ],
  3: [
    fld('x^{2} - y', 'x^2 - y', (x, y) => x * x - y),
    fld('y - x^{2}', 'y - x^2', (x, y) => y - x * x),
    fld('xy', 'x*y', (x, y) => x * y),
    fld('x + y^{2}', 'x + y^2', (x, y) => x + y * y),
    fld('y^{2} - x', 'y^2 - x', (x, y) => y * y - x),
    fld('x - y', 'x - y', (x, y) => x - y),
    fld('x^{2} - 1', 'x^2 - 1', (x) => x * x - 1),
    fld('y^{2} - 1', 'y^2 - 1', (_x, y) => y * y - 1),
    fld('x + y', 'x + y', (x, y) => x + y),
  ],
};

const cat = (v: number): -1 | 0 | 1 => (Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : -1);
const catWord = (c: number): string => (c === 0 ? 'horizontal' : c > 0 ? 'sube' : 'baja');

function reconocerCampo(rng: Rng, level: Level): Problem {
  const pool = FIELDS[level];
  const grid: [number, number][] = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) grid.push([a, b]);
  // Puntos de prueba: coordenadas pares, donde el campo dibujado tiene un segmento centrado.
  const testGrid = grid.filter(([a, b]) => a % 2 === 0 && b % 2 === 0 && !(a === 0 && b === 0));

  let correct = pool[0];
  let wrong: Field[] = [];
  let pts: [number, number][] = [];
  let covered = false;
  for (let i = 0; i < 200; i++) {
    correct = rng.pick(pool);
    const others = pool.filter((f) => f !== correct);
    // Cada distractor debe distinguirse del correcto en al menos 6 puntos de la cuadrícula.
    const ok = others.filter((f) => grid.filter(([a, b]) => cat(f.f(a, b)) !== cat(correct.f(a, b))).length >= 6);
    if (ok.length < 3) continue;
    wrong = rng.pickN(ok, 3);
    // Puntos de prueba: los menos posibles para descartar a todos (con signo distinto).
    const left = new Set(wrong);
    pts = [];
    while (left.size > 0 && pts.length < 3) {
      let best: [number, number] | undefined;
      let bestN = 0;
      for (const [a, b] of rng.shuffle(testGrid)) {
        const n = [...left].filter((f) => cat(f.f(a, b)) !== cat(correct.f(a, b))).length;
        // Se prefieren puntos donde el campo correcto no sea horizontal (se lee mejor).
        const bonus = cat(correct.f(a, b)) !== 0 ? 0.5 : 0;
        if (n + bonus > bestN && n > 0) {
          bestN = n + bonus;
          best = [a, b];
        }
      }
      if (!best) break;
      pts.push(best);
      for (const f of [...left]) if (cat(f.f(best[0], best[1])) !== cat(correct.f(best[0], best[1]))) left.delete(f);
    }
    if (left.size === 0) {
      covered = true;
      break;
    }
  }
  if (!covered) throw new Error('reconocer-campo: no se hallaron puntos de prueba que distingan las opciones');

  const options = [correct, ...wrong].map((f) => r`$y' = ${f.tex}$`);
  const headers = [r`Ecuación`, ...pts.map(([a, b]) => r`En $${fmt.point(a, b)}$`)];
  const rows = [
    [r`Lo que se ve en el campo`, ...pts.map(([a, b]) => catWord(cat(correct.f(a, b))))],
    ...[correct, ...wrong].map((f) => [r`$y' = ${f.tex}$`, ...pts.map(([a, b]) => `${fmt.num(f.f(a, b))}`)]),
  ];
  const d0 = wrong.find((f) => cat(f.f(pts[0][0], pts[0][1])) !== cat(correct.f(pts[0][0], pts[0][1]))) ?? wrong[0];

  return {
    variant: 'reconocer-campo',
    statement: r`La figura muestra el campo direccional de una de estas ecuaciones diferenciales. ¿Cuál es?`,
    figure: graph({
      x: [-3, 3],
      y: [-3, 3],
      equalAspect: true,
      slopeField: { expr: correct.expr, color: 'gris' },
      alt: `Campo de pendientes en el plano de menos tres a tres en cada eje: una cuadrícula de segmentos cortos con distintas inclinaciones.`,
    }),
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 45 : level === 2 ? 70 : 90,
    hints: [
      r`Elige un par de puntos y mira si el segmento sube, baja o es horizontal ahí. Luego calcula el signo de cada ecuación en esos puntos.`,
      r`Un segmento horizontal significa pendiente $0$; si todos los segmentos de una columna se parecen, la pendiente no depende de $y$.`,
    ],
    solution: [
      step(
        r`Elige puntos fáciles y lee el campo: en cada uno, mira si el segmento sube, baja o es horizontal.`,
        pts.map(([a, b]) => r`${fmt.point(a, b)}: \text{${catWord(cat(correct.f(a, b)))}}`).join(r`, \qquad `),
      ),
      step(
        r`Calcula $y'$ en esos mismos puntos para cada opción y quédate con la que coincida en todos. Por ejemplo, en $${fmt.point(pts[0][0], pts[0][1])}$ la ecuación $y' = ${d0.tex}$ da un valor que no coincide con lo que se ve.`,
        undefined,
        { prompt: r`¿Cuánto vale $${d0.tex}$ en $${fmt.point(pts[0][0], pts[0][1])}$?`, answer: ans.num(d0.f(pts[0][0], pts[0][1])) },
        table({ headers, rows, alt: `Tabla con el valor de la pendiente de cada ecuación en los puntos de prueba y lo que se ve en el campo.` }),
      ),
      step(r`Solo la ecuación $y' = ${correct.tex}$ coincide (en signo) con el campo en todos los puntos de prueba: es la respuesta.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: soluciones constantes (segmentos horizontales)                 */
/* -------------------------------------------------------------------------- */

function solucionesConstantes(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const k = rng.pick([2, 3, -1, -2, -3]);
    const a = rng.intNZ(-5, 5);
    const body = fmt.terms([[k, 'y'], [-k * a, '']]);
    return {
      variant: 'soluciones-constantes',
      statement: r`Los segmentos del campo direccional de $y' = ${body}$ son horizontales a lo largo de una recta $y = c$, y esa recta es una solución constante. Halla $c$.`,
      answer: ans.set([a], { label: 'c' }),
      oracle: { kind: 'roots', lhs: ex.terms([[k, 'y'], [-k * a, '']]), rhs: '0', var: 'y' },
      seconds: 45,
      hints: [r`Una solución constante $y = c$ tiene $y' = 0$. Iguala a $0$ el lado derecho de la ecuación.`],
      solution: [
        step(r`Una solución constante $y = c$ no cambia, así que $y' = 0$. Para que el campo tenga pendiente $0$, el lado derecho debe valer $0$.`, r`${body} = 0`),
        step(r`Despeja $y$.`, r`${fmt.coef(k, 'y')} = ${k * a} \;\Rightarrow\; y = ${a}`, { prompt: r`¿Cuánto vale $${k * a}$ dividido entre $${k}$?`, answer: ans.num(a) }),
        step(r`La única solución constante es $y = ${a}$: a lo largo de esa recta horizontal todos los segmentos son horizontales.`),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = rng.distinctInts(2, -4, 4);
    const fa = fmt.linear(1, -a, 'y');
    const fb = fmt.linear(1, -b, 'y');
    return {
      variant: 'soluciones-constantes',
      statement: r`Halla todas las soluciones constantes de la ecuación diferencial $y' = (${fa})(${fb})$. Es decir, los valores $c$ para los que $y = c$ la cumple.`,
      answer: ans.set([a, b], { label: 'y' }),
      oracle: { kind: 'roots', lhs: `(${ex.linear(1, -a, 'y')})*(${ex.linear(1, -b, 'y')})`, rhs: '0', var: 'y' },
      seconds: 60,
      hints: [r`Si $y = c$ es constante, entonces $y' = 0$. Iguala a $0$ el lado derecho.`, r`Un producto vale $0$ cuando alguno de sus factores vale $0$.`],
      solution: [
        step(r`Una solución constante $y = c$ tiene $y' = 0$. Hay que resolver:`, r`(${fa})(${fb}) = 0`),
        step(r`Un producto es $0$ solo si algún factor es $0$: iguala cada uno a $0$.`, r`${fa} = 0 \quad\text{o}\quad ${fb} = 0`, { prompt: r`¿Qué valor de $y$ anula el primer factor?`, answer: ans.num(a) }),
        step(r`Despeja cada una.`, r`y = ${a} \quad\text{o}\quad y = ${b}`),
        step(r`Las soluciones constantes son $y = ${a}$ y $y = ${b}$: en esas rectas horizontales los segmentos del campo también son horizontales.`),
      ],
    };
  }
  // Nivel 3: cuadrática desarrollada con coeficiente principal c.
  const [a, b] = rng.distinctInts(2, -4, 4);
  const c = rng.pick([1, 1, 2, -1]);
  const expanded = fmt.terms([[c, 'y^{2}'], [-c * (a + b), 'y'], [c * a * b, '']]);
  const expandedEx = ex.terms([[c, 'y^2'], [-c * (a + b), 'y'], [c * a * b, '']]);
  const lead = c === 1 ? '' : c === -1 ? '-' : `${c}`;
  return {
    variant: 'soluciones-constantes',
    statement: r`Halla todas las soluciones constantes de $y' = ${expanded}$.`,
    answer: ans.set([a, b], { label: 'y' }),
    oracle: { kind: 'roots', lhs: expandedEx, rhs: '0', var: 'y' },
    seconds: 100,
    hints: [r`Una solución constante tiene $y' = 0$: iguala a $0$ el lado derecho y resuelve la ecuación cuadrática.`, r`Intenta factorizar: busca dos números que multiplicados den $${a * b}$ y sumados den $${a + b}$.`],
    solution: [
      step(r`Una solución constante $y = c$ tiene $y' = 0$. Iguala a $0$ el lado derecho.`, r`${expanded} = 0`),
      step(
        r`Factoriza${c === 1 ? '' : r`: primero saca el factor $${c}$`}. Busca dos números con producto $${a * b}$ y suma $${a + b}$.`,
        r`${lead}(${fmt.linear(1, -a, 'y')})(${fmt.linear(1, -b, 'y')}) = 0`,
        { prompt: r`¿Cuánto suman las dos raíces?`, answer: ans.num(a + b) },
      ),
      step(r`Iguala cada factor a $0$.`, r`y = ${a} \quad\text{o}\quad y = ${b}`),
      step(r`Las soluciones constantes son $y = ${a}$ y $y = ${b}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la curva solución que pasa por un punto                 */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  ex: string;
}

interface CurveFam {
  odeTex: string;
  /** f(x, y) en sintaxis del motor. */
  fEx: string;
  /** LaTeX de f evaluada en el punto inicial. */
  atTex: string;
  f: (x: Frac, y: Frac) => Frac;
  x0: number;
  y0: number;
  correct: Cand;
  wrongs: Cand[];
  yWin: [number, number];
}

const C = (t: string, e: string): Cand => ({ tex: t, ex: e });

function famExp(rng: Rng): CurveFam {
  const k = rng.pick([1, 2, -1, -2]);
  const y0 = rng.pick([1, 2, -1, -2]);
  return {
    odeTex: `y' = ${fmt.coef(k, 'y')}`,
    fEx: `(${k})*y`,
    atTex: r`${k} \cdot ${fmt.paren(y0)}`,
    f: (_x, y) => y.mul(k),
    x0: 0,
    y0,
    correct: C(fmt.coef(y0, expTex(k)), ex.coef(y0, `e^(${k}x)`)),
    wrongs: [
      C(fmt.coef(y0, expTex(-k)), ex.coef(y0, `e^(${-k}x)`)),
      C(fmt.terms([[y0, ''], [k, 'x']]), ex.terms([[y0, ''], [k, 'x']])),
      C(fmt.coef(2 * y0, expTex(k)), ex.coef(2 * y0, `e^(${k}x)`)),
      C(fmt.coef(y0, `e^{${k * 2}x}`), ex.coef(y0, `e^(${2 * k}x)`)),
    ],
    yWin: [-4, 4],
  };
}

function famPoly(rng: Rng): CurveFam {
  const a = rng.pick([2, -2, 4, -4]);
  const x0 = rng.pick([1, 2, -1, -2]);
  const y0 = rng.int(-3, 3);
  const h = a / 2;
  const C0 = y0 - h * x0 * x0;
  return {
    odeTex: `y' = ${fmt.coef(a, 'x')}`,
    fEx: `(${a})*x`,
    atTex: r`${a} \cdot ${fmt.paren(x0)}`,
    f: (x) => x.mul(a),
    x0,
    y0,
    correct: C(fmt.terms([[h, 'x^{2}'], [C0, '']]), ex.terms([[h, 'x^2'], [C0, '']])),
    wrongs: [
      C(fmt.terms([[a, 'x^{2}'], [y0 - a * x0 * x0, '']]), ex.terms([[a, 'x^2'], [y0 - a * x0 * x0, '']])),
      C(fmt.terms([[h, 'x^{2}'], [y0, '']]), ex.terms([[h, 'x^2'], [y0, '']])),
      C(fmt.terms([[-h, 'x^{2}'], [y0 + h * x0 * x0, '']]), ex.terms([[-h, 'x^2'], [y0 + h * x0 * x0, '']])),
      C(fmt.terms([[a, 'x'], [y0 - a * x0, '']]), ex.terms([[a, 'x'], [y0 - a * x0, '']])),
    ],
    yWin: [-6, 6],
  };
}

function famLin(rng: Rng): CurveFam {
  const y0 = rng.pick([-3, -2, 0, 1, 2, 3]);
  const c = y0 + 1;
  return {
    odeTex: `y' = x - y`,
    fEx: 'x - y',
    atTex: r`0 - ${fmt.paren(y0)}`,
    f: (x, y) => x.sub(y),
    x0: 0,
    y0,
    correct: C(fmt.terms([[1, 'x'], [-1, ''], [c, 'e^{-x}']]), ex.terms([[1, 'x'], [-1, ''], [c, 'e^(-x)']])),
    wrongs: [
      C(fmt.terms([[1, 'x'], [1, ''], [y0 - 1, 'e^{-x}']]), ex.terms([[1, 'x'], [1, ''], [y0 - 1, 'e^(-x)']])),
      C(fmt.terms([[1, 'x'], [-1, ''], [y0, 'e^{-x}']]), ex.terms([[1, 'x'], [-1, ''], [y0, 'e^(-x)']])),
      C(fmt.terms([[1, 'x'], [-1, ''], [c, 'e^{x}']]), ex.terms([[1, 'x'], [-1, ''], [c, 'e^x']])),
      C(fmt.terms([[1, 'x'], [y0, '']]), ex.terms([[1, 'x'], [y0, '']])),
    ],
    yWin: [-4, 4],
  };
}

function curvaSolucion(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? [famExp] : level === 2 ? [famExp, famPoly] : [famLin, famPoly];
  let fam: CurveFam | undefined;
  let wrong: Cand[] = [];
  for (let i = 0; i < 60; i++) {
    const cand = rng.pick(pool)(rng);
    const res = `y1 - (${cand.fEx})`;
    const ivOk = (c: Cand): boolean => Math.abs(evaluate(c.ex, { x: cand.x0 }) - cand.y0) < 1e-9;
    if (!solves(res, cand.correct.ex, [-1, 0.5, 1, 2]) || !ivOk(cand.correct)) continue;
    const bad = cand.wrongs.filter((w) => w.tex !== cand.correct.tex && (!solves(res, w.ex, [-1, 0.5, 1, 2]) || !ivOk(w)));
    const uniq: Cand[] = [];
    for (const w of bad) if (!uniq.some((u) => u.tex === w.tex)) uniq.push(w);
    if (uniq.length < 3) continue;
    fam = cand;
    wrong = rng.pickN(uniq, 3);
    break;
  }
  if (!fam) throw new Error('curva-solucion: no se pudo generar');

  const { x0, y0 } = fam;
  const res = `y1 - (${fam.fEx})`;
  const m = fam.f(Frac.of(x0), Frac.of(y0));
  const at = (e: string, x: number): number => evaluate(e, { x });
  const d1 = (e: string): string => toExpr(diff(e, 'x'));
  const f = (x: number, y: number): number => evaluate(toWork(fam.fEx), { x, u: y });
  const lines: string[] = [];
  const failsIv = wrong.filter((w) => Math.abs(at(w.ex, x0) - y0) > 1e-9);
  const failsOde = wrong.filter((w) => !failsIv.includes(w));
  for (const w of failsIv) lines.push(r`- $y = ${w.tex}$: en $x = ${x0}$ vale $${num(at(w.ex, x0))}$, no $${y0}$.`);
  const odeLines: string[] = [];
  for (const w of failsOde) {
    let x1 = x0 + 1;
    for (const t of [x0 + 1, x0 - 1, x0 + 2, x0 - 2, 0.5]) {
      const dv = at(d1(w.ex), t);
      if (Math.abs(dv - f(t, at(w.ex, t))) > 0.05) {
        x1 = t;
        break;
      }
    }
    odeLines.push(r`- $y = ${w.tex}$: en $x = ${fmt.num(x1)}$ su pendiente es $${num(at(d1(w.ex), x1))}$, pero la ecuación exige $${num(f(x1, at(w.ex, x1)))}$.`);
  }
  const d1c = tex(simplify(d1(fam.correct.ex)));

  return {
    variant: 'curva-solucion',
    statement: r`La figura muestra el campo direccional de $${fam.odeTex}$. ¿Cuál de las funciones tiene como gráfica la curva solución que pasa por el punto rojo $${fmt.point(x0, y0)}$?`,
    figure: graph({
      x: [-3, 3],
      y: fam.yWin,
      slopeField: { expr: fam.fEx, color: 'gris' },
      points: [{ x: x0, y: y0, color: 'rojo', label: fmt.point(x0, y0) }],
      alt: `Campo de pendientes de la ecuación del enunciado, con un punto rojo marcado en el plano.`,
    }),
    answer: ans.choice([r`$y = ${fam.correct.tex}$`, ...wrong.map((w) => r`$y = ${w.tex}$`)], 0),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Una curva solución cumple dos cosas: pasa por el punto dado **y** en cada punto su pendiente es la que dice la ecuación.`,
      r`Descarta primero las funciones que no valen $${y0}$ cuando $x = ${x0}$; con las demás, compara $y'$ con el lado derecho de la ecuación.`,
    ],
    solution: [
      step(
        r`La ecuación indica la pendiente que debe tener la curva en el punto $${fmt.point(x0, y0)}$: sustituye $x = ${x0}$ y $y = ${y0}$.`,
        r`m = ${fam.atTex} = ${fmt.num(m)}`,
        { prompt: r`¿Qué pendiente exige la ecuación en $${fmt.point(x0, y0)}$?`, answer: ans.frac(m.n, m.d) },
      ),
      step(r`Descarta las funciones que no pasan por el punto: deben valer $${y0}$ en $x = ${x0}$.${lines.length ? `\n\n${lines.join('\n')}` : ' Todas pasan por el punto, así que hay que mirar la ecuación.'}`),
      step(r`Con las que quedan, comprueba que la pendiente coincida con la ecuación en **todos** los puntos, no solo en uno.${odeLines.length ? `\n\n${odeLines.join('\n')}` : ''}`),
      step(r`En cambio, $y = ${fam.correct.tex}$ tiene $y' = ${d1c}$, que coincide con el lado derecho de $${fam.odeTex}$ en todo $x$, y además pasa por $${fmt.point(x0, y0)}$. Es la curva solución.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/campos-direccionales',

  lesson: {
    intro: r`Muchas ecuaciones diferenciales no se pueden resolver con una fórmula, pero sí se pueden **ver**. Un campo direccional dibuja, en muchos puntos del plano, un segmento corto con la pendiente que la ecuación $y' = f(x, y)$ asigna a ese punto. Las curvas solución son las que van «siguiendo» los segmentos, siempre tangentes a ellos.`,

    visual: {
      text: r`Cada segmento gris es una pendiente que sale de la ecuación $y' = x - y$: en cada punto $(x, y)$ se calcula $x - y$ y se dibuja un segmento con esa inclinación. Fíjate en el punto \rojo{rojo} $(0, 1)$: ahí $\rojo{y'} = 0 - 1 = -1$, por eso el segmento baja. La curva \azul{azul} es la solución que pasa por ese punto: va siempre tangente a los segmentos, como una canoa que sigue la corriente.

En la segunda figura, la ecuación $y' = y^{2} - 1$ vale $0$ en $y = 1$ y en $y = -1$: allí los segmentos son horizontales y las rectas \verde{verde} y \naranja{naranja} son **soluciones constantes**.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            slopeField: { expr: 'x - y', color: 'gris' },
            fns: [{ expr: 'x - 1 + 2e^(-x)', color: 'azul', domain: [-0.8, 3] }],
            points: [{ x: 0, y: 1, color: 'rojo', label: r`(0, 1)` }],
            alt: `Campo de pendientes de y prima igual a x menos y, con una curva azul que pasa por el punto rojo cero coma uno, baja un poco y luego sube siguiendo los segmentos.`,
          }),
          caption: r`Campo de $y' = x - y$. La curva \azul{azul} pasa por \rojo{$(0, 1)$} y sigue la dirección de los segmentos.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            slopeField: { expr: 'y^2 - 1', color: 'gris' },
            hlines: [
              { at: 1, color: 'verde', label: r`y = 1` },
              { at: -1, color: 'naranja', label: r`y = -1` },
            ],
            alt: `Campo de pendientes de y prima igual a y al cuadrado menos uno. Los segmentos son horizontales sobre las rectas y igual a uno, en verde, y y igual a menos uno, en naranja.`,
          }),
          caption: r`Donde $y' = 0$ los segmentos son horizontales: las rectas \verde{$y = 1$} y \naranja{$y = -1$} son soluciones.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un campo lleno de pequeñas veletas, una en cada punto. Cada veleta señala hacia dónde irías si estuvieras parado ahí. Eso es un campo direccional. ' +
        'La ecuación diferencial te dice, para cada punto, qué tan inclinada debe estar la veleta: es la pendiente. Para saberla, solo sustituyes las coordenadas del punto en la ecuación. No hay que resolver nada. ' +
        'Una solución de la ecuación es un camino que siempre sigue las veletas, tocándolas con la tangente, como una hoja que flota sobre una corriente. ' +
        'Si pones la hoja en otro punto de partida, seguirá otro camino. Por eso una ecuación tiene muchas soluciones. ' +
        'Un detalle útil: si en una recta horizontal todas las veletas apuntan de lado, con pendiente cero, esa recta es en sí misma una solución, una solución constante. ' +
        'Para leer un campo, fíjate si las veletas suben, bajan o están planas, y si cambian al moverte a la derecha o hacia arriba.',
      mnemonic: 'La ecuación da la pendiente; la solución sigue la pendiente.',
      selfTalk: '¿Cómo explicarías con tus palabras qué significa un segmento del campo y cómo sabrías si una curva es solución o no?',
    },

    reading: {
      text: r`**Definición.** Dada la ecuación diferencial $y' = f(x, y)$, su *campo direccional* (o campo de pendientes) es el conjunto de segmentos que, en cada punto $(x_0, y_0)$ de una rejilla, tienen pendiente $m = f(x_0, y_0)$.

Una función derivable $y = \varphi(x)$ es solución si en cada punto de su gráfica la recta tangente tiene la pendiente del campo en ese punto: $\varphi'(x) = f(x, \varphi(x))$. Su gráfica se llama *curva solución*.

**Procedimiento para construir el campo.**

1. Elige una rejilla de puntos $(x_i, y_j)$.
2. En cada uno calcula $m = f(x_i, y_j)$.
3. Dibuja un segmento corto con pendiente $m$ centrado en el punto.
4. Para trazar una curva solución desde un punto inicial, avanza siguiendo los segmentos.

**Notas.**

- Si $f$ solo depende de $x$, los segmentos de una misma vertical son paralelos; si solo depende de $y$ (ecuación *autónoma*), los de una misma horizontal son paralelos.
- Si $f(x, c) = 0$ para todo $x$, la recta horizontal $y = c$ es una **solución constante** (de equilibrio). En una ecuación autónoma $y' = g(y)$ se hallan resolviendo $g(y) = 0$.
- Una pendiente $0$ en un punto solo dice que la tangente es horizontal ahí; no implica que la solución sea constante.
- El campo se construye sustituyendo, sin resolver la ecuación.`,
      terms: [
        { term: 'Campo direccional', def: r`Dibujo de segmentos con la pendiente $f(x, y)$ en muchos puntos del plano.` },
        { term: 'Curva solución', def: r`Gráfica de una solución: es tangente a los segmentos del campo en cada punto.` },
        { term: 'Solución constante', def: r`Solución de la forma $y = c$; ocurre donde $f(x, c) = 0$ para todo $x$.` },
        { term: 'Ecuación autónoma', def: r`Ecuación $y' = f(y)$ cuyo lado derecho no depende de $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ para cambiar el campo de $y' = ax + by$. El segmento \verde{verde} está en el punto \rojo{rojo} $(1, 1)$; su pendiente es $a + b$. **Predice** antes de mover. 1) Haz que el segmento del punto rojo suba con pendiente $3$. 2) Haz $b = 0$: ¿qué pasa con los segmentos en una misma vertical? 3) Haz $a = 0$: ¿y ahora en una misma horizontal? 4) Con $a = 0$ y $b = 1$, ¿qué recta horizontal es solución? Escribe lo que descubriste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          equalAspect: true,
          slopeField: { expr: 'a*x + b*y', color: 'gris' },
          segments: [{ from: [0.6, '1 - 0.4*(a + b)'], to: [1.4, '1 + 0.4*(a + b)'], color: 'verde' }],
          points: [{ x: 1, y: 1, color: 'rojo' }],
          alt: `Campo de pendientes de y prima igual a a por x más b por y, con un punto rojo en uno coma uno y un segmento verde sobre él que muestra la pendiente en ese punto.`,
        }),
        readouts: [
          { label: r`Pendiente en $(1, 1)$`, expr: 'a + b', decimals: 0 },
          { label: r`Pendiente en $(2, 0)$`, expr: '2*a', decimals: 0 },
        ],
        prompt: r`La pendiente en cada punto es $ax + by$. El segmento \verde{verde} muestra la del punto \rojo{rojo} $(1, 1)$.`,
      },
    },

    formulas: [
      r`m = f(x_0, y_0)`,
      r`y = \varphi(x) \text{ es solución} \iff \varphi'(x) = f(x, \varphi(x))`,
      r`y' = g(y),\ g(c) = 0 \;\Rightarrow\; y = c \text{ es solución constante}`,
    ],

    mistakes: [
      {
        wrong: r`En $(-2, 1)$ con $y' = x^{2} - y$: $m = -2^{2} - 1 = -5$.`,
        right: r`$m = (-2)^{2} - 1 = 3$.`,
        why: r`Al sustituir un valor negativo en una potencia hay que usar paréntesis: $(-2)^{2} = 4$, mientras que $-2^{2} = -4$.`,
      },
      {
        wrong: r`«Para dibujar el campo primero tengo que resolver la ecuación.»`,
        right: r`El campo solo necesita sustituir puntos en $f(x, y)$.`,
        why: r`Esa es justamente su utilidad: da una imagen de las soluciones sin hallar una fórmula. La pendiente en $(x_0, y_0)$ es $f(x_0, y_0)$, nada más.`,
      },
      {
        wrong: r`«Si la pendiente en un punto es $0$, la solución que pasa por ahí es una recta horizontal.»`,
        right: r`Solo es horizontal la tangente en ese punto.`,
        why: r`Para que $y = c$ sea solución, $f(x, c)$ debe ser $0$ para todo $x$, no en un solo punto. Con $y' = x$, por ejemplo, la pendiente es $0$ en $x = 0$, pero las soluciones son parábolas.`,
      },
    ],

    realWorld: r`Cuando un modelo (la temperatura de un horno, la población de un lago) no tiene solución con fórmula, el campo direccional muestra hacia dónde evolucionan las soluciones. Es también la idea con que funcionan los métodos numéricos que usan los programas de simulación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'reconocer-campo':
        return reconocerCampo(rng, level);
      case 'soluciones-constantes':
        return solucionesConstantes(rng, level);
      case 'curva-solucion':
        return curvaSolucion(rng, level);
      default:
        return pendienteEnPunto(rng, level);
    }
  },
});
