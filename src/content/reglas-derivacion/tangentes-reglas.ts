/**
 * Rectas tangentes con reglas de derivación: tangente y normal en un punto, puntos con tangente
 * horizontal y puntos donde la tangente es paralela (o perpendicular) a una recta dada.
 * (Funciones: polinomios y sumas de potencias; sin producto, cociente ni cadena.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { POS_DOMAIN, alignedRows, dList, evalList, needsPositive, needsRad, randTerms, sumEx, sumRadTex, sumTex, type PT } from './_reglas-a';

const VARIANTS = ['tangente', 'normal', 'horizontal', 'paralela'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Sustituye x por (a) en una fórmula en LaTeX hecha solo de potencias de x. */
const sub = (s: string, a: number | Frac): string => s.replace(/x/g, String.raw`\left(${a instanceof Frac ? fmt.num(a) : a}\right)`);

/** Recta y = mx + b en LaTeX y en sintaxis del motor. */
const lineTex = (m: Frac, b: Frac): string => fmt.terms([[m, 'x'], [b, '']]);
const lineEx = (m: Frac, b: Frac): string => ex.terms([[m, 'x'], [b, '']]);

/** Factor (x - p) en LaTeX. */
const factor = (p: number): string => (p === 0 ? 'x' : `\\left(${fmt.terms([[1, 'x'], [-p, '']])}\\right)`);

/** Lado derecho de la forma punto-pendiente: m(x - a). */
function slopeTimes(m: Frac, a: number): string {
  const body = a === 0 ? 'x' : String.raw`\left(${fmt.terms([[1, 'x'], [-a, '']])}\right)`;
  return fmt.coef(m, body);
}

/** y - y0 = m(x - a) */
const pointSlope = (y0: Frac, m: Frac, a: number): string => String.raw`${fmt.terms([[1, 'y'], [y0.neg(), '']])} = ${slopeTimes(m, a)}`;

/* -------------------------------------------------------------------------- */
/*  Curvas para tangente y normal                                              */
/* -------------------------------------------------------------------------- */

interface Curve {
  ts: PT[];
  a: number;
  y0: Frac;
  m: Frac;
}

const SETS_1 = [[2, 1, 0], [2, 0], [2, 1], [3, 1], [3, 2, 0], [3, 0], [3, 2], [3, 1, 0]];
const SETS_2 = [[3, 2, 1], [3, 2, 0], [4, 2, 0], [4, 3, 1], [3, 2, 1, 0], [4, 1, 0], [3, 1, 0]];
const SETS_3 = [[2, f(1, 2)], [1, f(1, 2)], [3, f(1, 2), 0], [f(3, 2), 1], [f(1, 2), 0], [2, -1], [1, -1], [3, -1, 0], [f(3, 2), -1], [f(-1, 2), 1]];

function pickCurve(rng: Rng, level: Level, needNonZeroSlope = true, avoidUnit = false): Curve {
  for (let i = 0; i < 400; i++) {
    let ts: PT[];
    let a: number;
    if (level === 1) {
      ts = randTerms(rng, rng.pick(SETS_1), 4);
      a = rng.pick([1, 2, 3, -1, -2]);
    } else if (level === 2) {
      ts = randTerms(rng, rng.pick(SETS_2), 5);
      a = rng.pick([-3, -2, -1, 1, 2, 3]);
    } else {
      ts = randTerms(rng, rng.pick(SETS_3), 5, 0.25);
      a = ts.some((t) => !t.p.isInt()) ? rng.pick([1, 4, 9]) : rng.pick([-2, -1, 1, 2, 3]);
    }
    const A = f(a);
    const y0 = evalList(ts, A);
    const m = evalList(dList(ts), A);
    if (needNonZeroSlope && m.isZero()) continue;
    if (avoidUnit && (m.abs().equals(1) || Math.abs(m.n) > 9)) continue;
    if (level === 1 && (Math.abs(m.toNumber()) > 20 || Math.abs(y0.toNumber()) > 40)) continue;
    if (y0.d > 8 || m.d > 8 || Math.abs(m.toNumber()) > 80 || Math.abs(y0.toNumber()) > 100) continue;
    return { ts, a, y0, m };
  }
  return { ts: randTerms(rng, [2, 1, 0], 4), a: 1, y0: f(0), m: f(1) };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: tangente y normal                                         */
/* -------------------------------------------------------------------------- */

function tangenteNormal(rng: Rng, level: Level, kind: 'tangente' | 'normal'): Problem {
  const { ts, a, y0, m } = pickCurve(rng, level, true, kind === 'normal');
  const d1 = dList(ts);
  const rad = ts.some((t) => needsRad(t));
  const showRad = rad && rng.bool(0.7);
  const fx = showRad ? sumRadTex(ts) : sumTex(ts);
  const pos = needsPositive(ts);
  const ms = kind === 'tangente' ? m : f(1).div(m).neg();
  const b = y0.sub(ms.mul(a));
  const line = lineTex(ms, b);
  const recta = kind === 'tangente' ? 'tangente' : 'normal';
  const statement =
    kind === 'tangente'
      ? rng.bool()
        ? r`Halla la ecuación de la recta tangente a la curva $y = ${fx}$ en el punto donde $x = ${a}$. Escribe la respuesta en la forma $y = mx + b$.`
        : r`Sea $f(x) = ${fx}$. Escribe la ecuación de la recta tangente a la gráfica de $f$ en $x = ${a}$, en la forma $y = mx + b$.`
      : rng.bool()
        ? r`Halla la ecuación de la recta normal a la curva $y = ${fx}$ en el punto donde $x = ${a}$. Escribe la respuesta en la forma $y = mx + b$.`
        : r`Sea $f(x) = ${fx}$. La recta normal en un punto es la perpendicular a la tangente en ese punto. Halla la normal a la gráfica de $f$ en $x = ${a}$, en la forma $y = mx + b$.`;

  const steps = [
    step(
      rad && showRad
        ? r`Escribe cada término como potencia de $x$ y deriva con la regla de la potencia: la derivada de $f$ da la pendiente de la tangente en cualquier punto.`
        : r`Deriva con la regla de la potencia: $f'(x)$ da la pendiente de la tangente en cualquier punto.`,
      rad && showRad ? alignedRows([['f(x)', sumTex(ts)], ["f'(x)", sumTex(d1)]]) : r`f'(x) = ${sumTex(d1)}`,
      { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(sumEx(d1), { domain: pos ? POS_DOMAIN : undefined }) },
    ),
    step(r`La pendiente de la tangente en $x = ${a}$ es $f'(${a})$.`, r`m_{\text{tang}} = f'(${a}) = ${sub(sumTex(d1), a)} = ${fmt.num(m)}`, {
      prompt: r`¿Cuánto vale la pendiente de la tangente, $f'(${a})$?`,
      answer: ans.frac(m),
    }),
    step(r`Calcula la altura del punto de tangencia sustituyendo $x = ${a}$ en $f$.`, r`f(${a}) = ${sub(sumTex(ts), a)} = ${fmt.num(y0)}, \qquad \text{punto } ${fmt.point(a, fmt.num(y0))}`, {
      prompt: r`¿Cuánto vale $f(${a})$, la altura de la curva en $x = ${a}$?`,
      answer: ans.frac(y0),
    }),
  ];
  if (kind === 'normal') {
    steps.push(
      step(
        r`La normal es perpendicular a la tangente, así que su pendiente es el recíproco con signo contrario: $-\dfrac{1}{m}$.`,
        r`m_{\text{norm}} = -\frac{1}{${fmt.paren(m)}} = ${fmt.num(ms)}`,
        { prompt: r`¿Cuánto vale la pendiente de la normal?`, answer: ans.frac(ms) },
      ),
    );
  }
  steps.push(
    step(r`Usa la forma punto-pendiente con el punto $${fmt.point(a, fmt.num(y0))}$ y la pendiente de la ${recta}.`, pointSlope(y0, ms, a)),
    step(r`Despeja $y$ para dejar la ecuación en la forma $y = mx + b$.`, r`y = ${line}`),
  );

  return {
    variant: kind,
    statement,
    // La normal avanza (m, -1) desde el punto: es perpendicular a (1, m).
    oracle:
      kind === 'tangente'
        ? { kind: 'tangent', f: sumEx(ts), at: { x: a } }
        : { kind: 'through', points: [{ x: a, y: y0.toNumber() }, { x: a + m.toNumber(), y: y0.toNumber() - 1 }] },
    answer: ans.eq('y', lineEx(ms, b), 'explicit'),
    seconds: level === 1 ? 120 : level === 2 ? 150 : 200,
    hints: [
      kind === 'tangente'
        ? r`La pendiente de la tangente en $x = ${a}$ es $f'(${a})$ (no $f(${a})$). El punto de tangencia es $(${a}, f(${a}))$.`
        : r`Primero calcula la pendiente de la tangente, $f'(${a})$. La normal tiene la pendiente recíproca con el signo cambiado, $-1/m$, y pasa por el mismo punto de la curva.`,
      rad && showRad
        ? r`Para derivar, escribe $\sqrt{x} = x^{1/2}$ y $\frac{1}{x} = x^{-1}$. Después usa la forma punto-pendiente $y - y_0 = m\left(${fmt.terms([[1, 'x'], [-a, '']])}\right)$.`
        : r`Con el punto $(${a}, f(${a}))$ y la pendiente, usa $y - y_0 = m\left(${fmt.terms([[1, 'x'], [-a, '']])}\right)$ y despeja $y$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tangente horizontal                                            */
/* -------------------------------------------------------------------------- */

const polyD = (p: Poly): string => p.toExpr('x');

function horizontal(rng: Rng, level: Level): Problem {
  if (level === 1) {
    for (let i = 0; i < 100; i++) {
      const x0 = rng.intNZ(-4, 4);
      const a = rng.pick([1, 2, 3, -1, -2]);
      const b = -2 * a * x0;
      const c = rng.intNZ(-8, 8);
      const p = Poly.of(a, b, c);
      const d = p.deriv();
      const y0 = p.eval(x0);
      if (y0.isZero()) continue;
      const y = y0.toNumber();
      return {
        variant: 'horizontal',
        statement: r`Halla el punto de la parábola $y = ${p.toLatex('x')}$ en el que la recta tangente es horizontal. Escribe el punto como $(x, y)$.`,
        answer: ans.tuple([x0, y]),
        seconds: 90,
        hints: [
          r`Una recta horizontal tiene pendiente $0$. La pendiente de la tangente es $f'(x)$: resuelve $f'(x) = 0$.`,
          r`Cuando tengas el valor de $x$, sustitúyelo en la función original (no en la derivada) para obtener la $y$ del punto.`,
        ],
        solution: [
          step(r`La pendiente de la tangente es la derivada. Derivamos con la regla de la potencia.`, r`f'(x) = ${d.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(polyD(d)) }),
          step(r`Una tangente horizontal tiene pendiente cero: iguala $f'(x)$ a $0$ y despeja $x$.`, r`${d.toLatex('x')} = 0 \;\Rightarrow\; x = ${x0}`, { prompt: r`¿En qué valor de $x$ se cumple $f'(x) = 0$?`, answer: ans.num(x0) }),
          step(r`Calcula la coordenada $y$ sustituyendo $x = ${x0}$ en $f$ (la función original).`, r`f(${x0}) = ${sub(p.toLatex('x'), x0)} = ${y}`),
          step(r`El punto de la parábola con tangente horizontal es el vértice.`, r`${fmt.point(x0, y)}`),
        ],
      };
    }
  }

  if (level === 2) {
    for (let i = 0; i < 200; i++) {
      const a = rng.pick([1, 2, 3]);
      const [p, q] = rng.distinctInts(2, -4, 4).sort((u, w) => u - w);
      if ((3 * a * (p + q)) % 2 !== 0) continue;
      const poly = Poly.of(a, (-3 * a * (p + q)) / 2, 3 * a * p * q, rng.intNZ(-9, 9));
      const d = poly.deriv();
      const g = Poly.fromRoots([p, q]);
      const k = 3 * a;
      return {
        variant: 'horizontal',
        statement: r`Halla los valores de $x$ en los que la recta tangente a la curva $y = ${poly.toLatex('x')}$ es horizontal.`,
        answer: ans.set([p, q], { label: 'x' }),
        oracle: { kind: 'roots', lhs: polyD(d), rhs: '0' },
        seconds: 120,
        hints: [
          r`Tangente horizontal significa pendiente $0$, es decir, $f'(x) = 0$. Deriva primero.`,
          r`La ecuación $f'(x) = 0$ es cuadrática: saca el factor común y factoriza.`,
        ],
        solution: [
          step(r`La pendiente de la tangente es la derivada: derívala con la regla de la potencia.`, r`f'(x) = ${d.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(polyD(d)) }),
          step(r`Una tangente horizontal tiene pendiente cero: plantea $f'(x) = 0$ y factoriza (primero saca $${k}$ como factor común).`, r`${k}\left(${g.toLatex('x')}\right) = ${k}${factor(p)}${factor(q)} = 0`),
          step(r`Cada factor igual a cero da una solución.`, r`x = ${p} \quad \text{o} \quad x = ${q}`),
          step(
            r`Las alturas de esos puntos salen de la función original.`,
            r`${fmt.point(p, fmt.num(poly.eval(p)))} \quad \text{y} \quad ${fmt.point(q, fmt.num(poly.eval(q)))}`,
          ),
        ],
      };
    }
  }

  // Nivel 3: cuatro familias.
  const kind = rng.pick(['inversa', 'cuartica', 'cuadratica-inversa', 'radical'] as const);
  if (kind === 'inversa') {
    const a = rng.pick([1, 2, 3]);
    const k = rng.int(1, 4);
    const bq = a * k * k;
    return {
      variant: 'horizontal',
      statement: r`Halla los valores de $x$ en los que la recta tangente a la curva $y = ${fmt.coef(a, 'x')} + \dfrac{${bq}}{x}$ es horizontal.`,
      answer: ans.set([k, -k], { label: 'x' }),
      oracle: { kind: 'roots', lhs: `${a} - ${bq}/x^2`, rhs: '0' },
      seconds: 150,
      hints: [
        r`Escribe $\frac{${bq}}{x} = ${bq}x^{-1}$, deriva y resuelve $f'(x) = 0$.`,
        r`Si $${a} - \frac{${bq}}{x^{2}} = 0$, pasa la fracción al otro lado y recuerda que $x^{2} = c$ tiene dos soluciones, $\pm\sqrt{c}$.`,
      ],
      solution: [
        step(r`Escribe el cociente como potencia, $\frac{${bq}}{x} = ${bq}x^{-1}$, y deriva.`, r`f(x) = ${fmt.coef(a, 'x')} + ${bq}x^{-1}, \qquad f'(x) = ${a} - ${bq}x^{-2} = ${a} - \frac{${bq}}{x^{2}}`, {
          prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
          answer: ans.expr(`${a} - ${bq}/x^2`),
        }),
        step(r`Tangente horizontal: $f'(x) = 0$. Pasa la fracción al otro lado y despeja $x^{2}$ (con $x \neq 0$).`, r`${a} = \frac{${bq}}{x^{2}} \;\Rightarrow\; x^{2} = ${bq / a}`),
        step(r`Extrae la raíz: hay dos soluciones, una positiva y otra negativa.`, r`x = ${k} \quad \text{o} \quad x = ${-k}`),
        step(r`Las dos están en el dominio de $f$ ($x \neq 0$), así que ambas sirven. Los puntos son:`, r`${fmt.point(k, fmt.num(f(a * k + bq / k)))} \quad \text{y} \quad ${fmt.point(-k, fmt.num(f(-a * k - bq / k)))}`),
      ],
    };
  }
  if (kind === 'cuartica') {
    const m = rng.pick([1, 2, 3]);
    const k = rng.int(1, 3);
    const c = rng.intNZ(-6, 6);
    const poly = Poly.of(m, 0, -2 * m * k * k, 0, c);
    const d = poly.deriv();
    const lead = 4 * m;
    return {
      variant: 'horizontal',
      statement: r`Halla los valores de $x$ en los que la recta tangente a la curva $y = ${poly.toLatex('x')}$ es horizontal.`,
      answer: ans.set([0, k, -k], { label: 'x' }),
      oracle: { kind: 'roots', lhs: polyD(d), rhs: '0' },
      seconds: 150,
      hints: [
        r`Deriva y resuelve $f'(x) = 0$. La derivada es un polinomio de grado $3$ sin término constante: saca factor común.`,
        r`Después de sacar el factor común queda una diferencia de cuadrados.`,
      ],
      solution: [
        step(r`Deriva con la regla de la potencia.`, r`f'(x) = ${d.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(polyD(d)) }),
        step(r`Tangente horizontal: $f'(x) = 0$. Saca factor común $${fmt.coef(lead, 'x')}$.`, r`${fmt.coef(lead, 'x')}\left(x^{2} - ${k * k}\right) = 0`),
        step(r`Factoriza la diferencia de cuadrados.`, r`${fmt.coef(lead, 'x')}\left(x - ${k}\right)\left(x + ${k}\right) = 0`),
        step(r`Cada factor igual a cero da una solución.`, r`x = 0, \qquad x = ${k}, \qquad x = ${-k}`),
      ],
    };
  }
  if (kind === 'cuadratica-inversa') {
    const c = rng.pick([1, 2, 3]);
    const k = rng.int(1, 3);
    const w = 2 * c * k ** 3;
    const y0 = 3 * c * k * k;
    return {
      variant: 'horizontal',
      statement: r`Halla el punto de la curva $y = ${fmt.coef(c, 'x^{2}')} + \dfrac{${w}}{x}$ en el que la recta tangente es horizontal. Escribe el punto como $(x, y)$.`,
      answer: ans.tuple([k, y0]),
      seconds: 170,
      hints: [
        r`Escribe $\frac{${w}}{x} = ${w}x^{-1}$ y deriva. Después resuelve $f'(x) = 0$.`,
        r`Multiplica la ecuación por $x^{2}$ para quitar el denominador y obtén una ecuación del tipo $x^{3} = \text{número}$.`,
      ],
      solution: [
        step(r`Escribe el cociente como potencia, $\frac{${w}}{x} = ${w}x^{-1}$, y deriva.`, r`f'(x) = ${2 * c}x - ${w}x^{-2} = ${2 * c}x - \frac{${w}}{x^{2}}`, {
          prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
          answer: ans.expr(`${2 * c}x - ${w}/x^2`),
        }),
        step(r`Tangente horizontal: $f'(x) = 0$. Multiplica por $x^{2}$ (con $x \neq 0$) y despeja $x^{3}$.`, r`${2 * c}x^{3} = ${w} \;\Rightarrow\; x^{3} = ${k ** 3} \;\Rightarrow\; x = ${k}`),
        step(r`Sustituye en la función original para hallar la altura del punto.`, r`f(${k}) = ${sub(String.raw`${fmt.coef(c, 'x^{2}')} + \frac{${w}}{x}`, k)} = ${c * k * k} + ${2 * c * k * k} = ${y0}`),
        step(r`El punto con tangente horizontal es:`, r`${fmt.point(k, y0)}`),
      ],
    };
  }
  const m = rng.pick([1, 2]);
  const k = rng.int(1, 4);
  const x0 = k * k;
  const y0 = -m * k ** 3;
  return {
    variant: 'horizontal',
    statement: r`Halla el punto de la curva $y = ${fmt.coef(2 * m, r`x\sqrt{x}`)} - ${3 * m * k}x$, con $x > 0$, en el que la recta tangente es horizontal. Escribe el punto como $(x, y)$.`,
    answer: ans.tuple([x0, y0]),
    seconds: 170,
    hints: [
      r`Escribe $x\sqrt{x} = x^{3/2}$ y deriva con la regla de la potencia. Después resuelve $f'(x) = 0$.`,
      r`La ecuación que sale tiene $\sqrt{x}$: despeja la raíz y luego eleva al cuadrado.`,
    ],
    solution: [
      step(r`Escribe $x\sqrt{x} = x^{3/2}$ y deriva con la regla de la potencia.`, r`f(x) = ${2 * m}x^{3/2} - ${3 * m * k}x, \qquad f'(x) = ${3 * m}x^{1/2} - ${3 * m * k}`, {
        prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
        answer: ans.expr(`${3 * m}x^(1/2) - ${3 * m * k}`, { domain: POS_DOMAIN }),
      }),
      step(r`Tangente horizontal: $f'(x) = 0$. Despeja $\sqrt{x}$ y luego eleva al cuadrado.`, r`${3 * m}\sqrt{x} = ${3 * m * k} \;\Rightarrow\; \sqrt{x} = ${k} \;\Rightarrow\; x = ${x0}`),
      step(r`Sustituye $x = ${x0}$ en la función original (con $\sqrt{${x0}} = ${k}$).`, r`f(${x0}) = ${2 * m}\cdot ${x0}\cdot ${k} - ${3 * m * k}\cdot ${x0} = ${2 * m * k ** 3} - ${3 * m * k ** 3} = ${y0}`),
      step(r`El punto con tangente horizontal es:`, r`${fmt.point(x0, y0)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tangente paralela (o perpendicular) a una recta dada           */
/* -------------------------------------------------------------------------- */

function paralela(rng: Rng, level: Level): Problem {
  if (level === 1) {
    for (let i = 0; i < 100; i++) {
      const a = rng.pick([1, 2, 3, -1, -2]);
      const x0 = rng.intNZ(-4, 4);
      const b = rng.intNZ(-6, 6);
      const p = Poly.of(a, b, rng.intNZ(-8, 8));
      const m = 2 * a * x0 + b;
      if (m === 0) continue;
      const kk = rng.intNZ(-9, 9);
      const y0 = p.eval(x0).toNumber();
      // La recta dada no debe ser la propia tangente (paralela, no coincidente).
      if (kk === y0 - m * x0) continue;
      const d = p.deriv();
      return {
        variant: 'paralela',
        statement: r`¿En qué punto de la parábola $y = ${p.toLatex('x')}$ la recta tangente es paralela a la recta $y = ${lineTex(f(m), f(kk))}$? Escribe el punto como $(x, y)$.`,
        answer: ans.tuple([x0, y0]),
        seconds: 110,
        hints: [
          r`Rectas paralelas tienen la misma pendiente. Lee la pendiente de la recta dada e iguala $f'(x)$ a ese valor.`,
          r`Despeja $x$ de la ecuación y sustitúyelo en la función original para hallar la $y$.`,
        ],
        solution: [
          step(r`La recta $y = ${lineTex(f(m), f(kk))}$ tiene pendiente $${m}$, y una tangente paralela a ella debe tener la misma pendiente.`, r`f'(x) = ${m}`),
          step(r`Deriva $f$ con la regla de la potencia.`, r`f'(x) = ${d.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(polyD(d)) }),
          step(r`Iguala la derivada a la pendiente y despeja $x$.`, r`${d.toLatex('x')} = ${m} \;\Rightarrow\; x = ${x0}`, { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(x0) }),
          step(r`Sustituye en la función original para hallar la altura del punto.`, r`f(${x0}) = ${sub(p.toLatex('x'), x0)} = ${y0} \;\Rightarrow\; ${fmt.point(x0, y0)}`),
        ],
      };
    }
  }

  // Niveles 2 y 3: cúbica con dos puntos.
  for (let i = 0; i < 300; i++) {
    const a = rng.pick([1, 2, 3]);
    const [p, q] = rng.distinctInts(2, -3, 4).sort((u, w) => u - w);
    if ((3 * a * (p + q)) % 2 !== 0) continue;
    let slope: number;
    let lineText: string;
    let first: ReturnType<typeof step>;
    let relation: string;
    let hint: string;
    let lineIntercept: Frac | null = null;
    if (level === 2) {
      slope = rng.intNZ(-6, 6);
      const kk = rng.intNZ(-9, 9);
      lineText = r`y = ${lineTex(f(slope), f(kk))}`;
      lineIntercept = f(kk);
      relation = 'paralela';
      first = step(r`Rectas paralelas tienen la misma pendiente. La recta dada tiene pendiente $${slope}$.`, r`f'(x) = ${slope}`);
      hint = r`Rectas paralelas tienen la misma pendiente: iguala $f'(x)$ a la pendiente de la recta dada.`;
    } else if (rng.bool()) {
      const B = rng.pick([2, 3]);
      slope = rng.intNZ(-4, 4);
      const A = slope * B;
      const C = rng.intNZ(-9, 9);
      lineText = r`${fmt.terms([[A, 'x'], [-B, 'y']])} = ${C}`;
      lineIntercept = f(-C, B);
      relation = 'paralela';
      first = step(
        r`Despeja $y$ en la recta dada para leer su pendiente: una tangente paralela debe tener esa misma pendiente.`,
        r`${fmt.terms([[A, 'x'], [-B, 'y']])} = ${C} \;\Rightarrow\; y = ${fmt.terms([[f(A, B), 'x'], [f(-C, B), '']])} \;\Rightarrow\; m = ${slope}`,
        { prompt: r`¿Cuál es la pendiente de la recta dada?`, answer: ans.num(slope) },
      );
      hint = r`Despeja $y$ en la ecuación de la recta dada para leer su pendiente. Una recta paralela tiene la misma pendiente.`;
    } else {
      const kk = rng.intNZ(-4, 4);
      const C = rng.intNZ(-9, 9);
      slope = kk;
      lineText = r`${fmt.terms([[1, 'x'], [kk, 'y']])} = ${C}`;
      relation = 'perpendicular';
      first = step(
        r`Despeja $y$ para leer la pendiente de la recta dada. Una recta perpendicular tiene como pendiente el recíproco con signo contrario.`,
        r`${fmt.terms([[1, 'x'], [kk, 'y']])} = ${C} \;\Rightarrow\; y = ${fmt.terms([[f(-1, kk), 'x'], [f(C, kk), '']])}, \quad m_{\perp} = ${slope}`,
        { prompt: r`¿Cuál es la pendiente de la recta perpendicular?`, answer: ans.num(slope) },
      );
      hint = r`Despeja $y$ para ver la pendiente $m$ de la recta dada. La tangente buscada tiene pendiente $-1/m$.`;
    }
    const poly = Poly.of(a, (-3 * a * (p + q)) / 2, 3 * a * p * q + slope, rng.intNZ(-9, 9));
    // Ninguna tangente debe coincidir con la recta dada.
    if (lineIntercept && [p, q].some((x0) => poly.eval(x0).sub(f(slope * x0)).equals(lineIntercept as Frac))) continue;
    const d = poly.deriv();
    const eq = d.sub(slope);
    const g = Poly.fromRoots([p, q]);
    const k3 = 3 * a;
    return {
      variant: 'paralela',
      statement: r`Halla los valores de $x$ en los que la recta tangente a la curva $y = ${poly.toLatex('x')}$ es ${relation} a la recta $${lineText}$.`,
      answer: ans.set([p, q], { label: 'x' }),
      oracle: { kind: 'roots', lhs: polyD(d), rhs: String(slope) },
      seconds: level === 2 ? 150 : 200,
      hints: [
        hint,
        r`Resuelve $f'(x) = ${slope}$: pasa todo al mismo lado y factoriza la cuadrática.`,
      ],
      solution: [
        first,
        step(r`Deriva $f$ con la regla de la potencia.`, r`f'(x) = ${d.toLatex('x')}`, { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(polyD(d)) }),
        step(r`Iguala $f'(x)$ a la pendiente $${slope}$, pasa todo a un lado y factoriza.`, r`${d.toLatex('x')} = ${slope} \;\Rightarrow\; ${eq.toLatex('x')} = 0 \;\Rightarrow\; ${k3}\left(${g.toLatex('x')}\right) = ${k3}${factor(p)}${factor(q)} = 0`),
        step(r`Cada factor igual a cero da una solución.`, r`x = ${p} \quad \text{o} \quad x = ${q}`),
      ],
    };
  }
  throw new Error('tangentes-reglas: no se pudo generar paralela');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/tangentes-reglas',

  lesson: {
    intro: r`La derivada $f'(a)$ es la pendiente de la recta tangente a la gráfica en $x = a$, y ahora puedes calcularla con las reglas de derivación en lugar de usar límites. Con esa pendiente y el punto $(a, f(a))$ escribes la recta **tangente**; con el recíproco negativo, la **normal** (perpendicular). Y donde $f'(x) = 0$ la tangente es **horizontal**.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = x^{3} - 3x$, con $f'(x) = 3x^{2} - 3$. En el origen la pendiente vale $f'(0) = -3$, así que la tangente es la recta \rojo{$y = -3x$}. La recta \verde{verde}, $y = \frac{1}{3}x$, es la normal: pasa por el mismo punto y forma un ángulo recto con la roja (su pendiente es $-\frac{1}{-3} = \frac{1}{3}$).

Las dos rayas \naranja{naranja} son tangentes horizontales: aparecen donde $f'(x) = 3x^{2} - 3 = 0$, es decir, en $x = -1$ y en $x = 1$, justo en la cima y en el valle de la curva.

La tabla resume qué pendiente usar en cada caso.`,
      figures: [
        {
          figure: graph({
            x: [-2.2, 2.2],
            y: [-4.4, 4.4],
            equalAspect: true,
            fns: [
              { expr: 'x^3 - 3x', color: 'azul' },
              { expr: '-3x', color: 'rojo', dashed: true },
              { expr: 'x/3', color: 'verde', dashed: true },
            ],
            segments: [
              { from: [-1.7, 2], to: [-0.3, 2], color: 'naranja' },
              { from: [0.3, -2], to: [1.7, -2], color: 'naranja' },
            ],
            points: [
              { x: 0, y: 0, color: 'azul' },
              { x: -1, y: 2, color: 'naranja' },
              { x: 1, y: -2, color: 'naranja' },
            ],
            alt: 'Una curva cúbica azul con una recta tangente roja de pendiente negativa y una recta normal verde perpendicular a ella, ambas por el origen, y dos tangentes horizontales naranjas en la cima y en el valle de la curva.',
          }),
          caption: r`En el origen: tangente \rojo{$y = -3x$} y normal \verde{$y = \frac{x}{3}$}. En $x = \pm 1$ la tangente es horizontal (\naranja{naranja}).`,
        },
        {
          figure: table({
            headers: [r`Recta`, r`Pendiente`, r`Ecuación en $(a, f(a))$`],
            rows: [
              [r`Tangente`, r`$f'(a)$`, r`$y - f(a) = f'(a)\,(x - a)$`],
              [r`Normal`, r`$-\dfrac{1}{f'(a)}$, si $f'(a) \neq 0$`, r`$y - f(a) = -\dfrac{1}{f'(a)}\,(x - a)$`],
              [r`Tangente horizontal`, r`$0$`, r`se busca con $f'(x) = 0$`],
            ],
            alt: 'Tabla con las pendientes y las ecuaciones de la recta tangente, de la normal y de la tangente horizontal en un punto de la gráfica.',
          }),
          caption: r`Misma recta punto-pendiente; solo cambia la pendiente que usas.`,
        },
      ],
    },

    auditory: {
      script:
        'La derivada en un punto te dice qué tan inclinada está la curva justo ahí. Esa inclinación es la pendiente de la recta tangente, la recta que apenas toca la curva. ' +
        'Para escribir la tangente necesitas dos cosas: un punto y una pendiente. El punto lo sacas sustituyendo el valor de equis en la función. La pendiente la sacas sustituyendo ese mismo valor en la derivada. ' +
        'Ojo con esto: la pendiente es la derivada, no la función. Luego usas la forma punto pendiente, y despejas la i griega. ' +
        'La recta normal es la perpendicular. Pasa por el mismo punto, pero su pendiente es el inverso, con el signo cambiado. Si la tangente sube dos a uno, la normal baja uno a dos. ' +
        'Y un caso especial: una tangente horizontal tiene pendiente cero. Entonces, para encontrar dónde ocurre, iguala la derivada a cero y resuelve. ' +
        'Por último, si te piden una tangente paralela a otra recta, usa la misma pendiente, e iguala la derivada a ese número.',
      mnemonic: 'Punto con la función, pendiente con la derivada.',
      selfTalk: 'Explica en voz alta qué dos datos necesitas para escribir una recta tangente, de dónde sale cada uno y cómo cambia la pendiente si quieres la recta normal.',
    },

    reading: {
      text: r`**Definición.** La recta tangente a la gráfica de $f$ en el punto $(a, f(a))$ es la recta que pasa por ese punto con pendiente $m = f'(a)$. La recta **normal** pasa por el mismo punto y es perpendicular a la tangente; si $f'(a) \neq 0$, su pendiente es $-\dfrac{1}{f'(a)}$.

**Procedimiento (tangente o normal).**

1. Calcula $f'(x)$ con las reglas de derivación (reescribe radicales y fracciones como potencias).
2. Calcula la pendiente $m = f'(a)$; para la normal usa $-1/m$.
3. Calcula $y_0 = f(a)$: el punto de tangencia es $(a, y_0)$.
4. Escribe $y - y_0 = m\,(x - a)$ y despeja $y$.

**Tangente horizontal.** Ocurre en los $x$ donde $f'(x) = 0$. Resuelve esa ecuación y sustituye cada solución en $f$ para obtener los puntos.

**Tangente paralela o perpendicular a una recta dada.** Dos rectas son paralelas si tienen la misma pendiente y perpendiculares si el producto de sus pendientes es $-1$. Se iguala $f'(x)$ a la pendiente que corresponda y se resuelve para $x$.

**Notas.**

- Si $f'(a) = 0$, la tangente es $y = f(a)$ y la normal es la vertical $x = a$ (no tiene pendiente).
- Solo se puede derivar donde $f$ está definida: revisa que cada solución pertenezca al dominio.`,
      terms: [
        { term: 'Recta tangente', def: r`Recta que pasa por $(a, f(a))$ con pendiente $f'(a)$.` },
        { term: 'Recta normal', def: r`Recta perpendicular a la tangente en el punto de tangencia; su pendiente es $-1/f'(a)$.` },
        { term: 'Tangente horizontal', def: r`Tangente de pendiente $0$; se presenta donde $f'(x) = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para recorrer la curva $f(x) = x^{3} - 3x$ con su recta tangente. **Predice** antes de mover: ¿en qué valores de $a$ la recta se pondrá horizontal? Compruébalo mirando la lectura de $f'(a)$: busca los dos valores de $a$ donde vale $0$. Luego busca dos valores de $a$ donde la pendiente sea $9$ y verifica que coinciden con resolver $3a^{2} - 3 = 9$. Anota qué ecuación habrías resuelto para predecirlo sin la gráfica.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 0.5 }],
        graph: graph({
          x: [-2.5, 2.5],
          y: [-6, 6],
          fns: [
            { expr: 'x^3 - 3x', color: 'azul' },
            { expr: '(3*a^2 - 3)*(x - a) + a^3 - 3*a', color: 'rojo' },
          ],
          points: [{ x: 'a', y: 'a^3 - 3*a', color: 'rojo' }],
          alt: 'Una curva cúbica azul y su recta tangente roja en el punto de abscisa a, que se desplaza al mover el deslizador.',
        }),
        readouts: [
          { label: r`Punto de tangencia $f(a)$`, expr: 'a^3 - 3*a', decimals: 2 },
          { label: r`Pendiente de la tangente $f'(a)$`, expr: '3*a^2 - 3', decimals: 2 },
        ],
        prompt: r`Mueve $a$ y observa la recta \rojo{roja}: es horizontal cuando $f'(a) = 0$. ¿Qué otros valores de $a$ dan la misma pendiente?`,
      },
    },

    formulas: [
      r`y - f(a) = f'(a)\,(x - a)`,
      r`m_{\text{normal}} = -\frac{1}{f'(a)} \quad (f'(a) \neq 0)`,
      r`\text{Tangente horizontal: } f'(x) = 0`,
      r`m_1 = m_2 \;(\text{paralelas}), \qquad m_1 m_2 = -1 \;(\text{perpendiculares})`,
    ],

    mistakes: [
      {
        wrong: r`Tangente a $y = x^{2}$ en $x = 3$: la pendiente es $f(3) = 9$.`,
        right: r`La pendiente es $f'(3) = 2\cdot 3 = 6$, y la tangente es $y - 9 = 6(x - 3)$, o sea $y = 6x - 9$`,
        why: r`El valor de la función da la **altura** del punto; la **pendiente** sale de la derivada. Usa $f(a)$ para el punto y $f'(a)$ para la pendiente.`,
      },
      {
        wrong: r`Si la tangente tiene pendiente $2$, la normal tiene pendiente $-2$ (o $\frac{1}{2}$).`,
        right: r`La normal tiene pendiente $-\frac{1}{2}$`,
        why: r`Perpendicular exige las dos cosas a la vez: recíproco **y** signo contrario. Comprueba que el producto de las pendientes sea $2\cdot\left(-\frac{1}{2}\right) = -1$.`,
      },
      {
        wrong: r`Para hallar las tangentes horizontales de $f(x) = x^{3} - 3x$ resuelvo $x^{3} - 3x = 0$.`,
        right: r`Resuelvo $f'(x) = 3x^{2} - 3 = 0$, que da $x = \pm 1$`,
        why: r`Igualar $f$ a cero busca dónde la curva corta el eje $x$. La tangente es horizontal donde la **derivada** vale cero.`,
      },
    ],

    realWorld: r`La recta tangente es la mejor aproximación lineal de una curva cerca de un punto: se usa para diseñar trayectos suaves de carreteras y vías, y para estimar valores sin calcular la función completa. Los puntos con tangente horizontal son los candidatos a máximos y mínimos de una cantidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'normal':
        return tangenteNormal(rng, level, 'normal');
      case 'horizontal':
        return horizontal(rng, level);
      case 'paralela':
        return paralela(rng, level);
      default:
        return tangenteNormal(rng, level, 'tangente');
    }
  },
});
