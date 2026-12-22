/**
 * Teoremas de Rolle y del valor medio: verificar hipótesis y hallar los valores c.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, StudentAnswer } from '@/core/types';
import { facLatex, polyFromDeriv, randomCubic } from './_analisis-funciones-a';

const VARIANTS = ['rolle', 'valor-medio', 'valor-medio-funcion', 'hipotesis'] as const;
type Variant = (typeof VARIANTS)[number];

const f1 = (n: number, d = 1): Frac => Frac.of(n, d);
const numOrFrac = (v: Frac) => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));
const exp = (v: Frac): string => `(${v.toExpr()})`;
const csv = (xs: (number | string)[]): string => xs.join(', ');
const interval = (a: number, b: number): string => fmt.interval(a, b, true, true);
const open = (a: number, b: number): string => fmt.interval(a, b);
const listC = (xs: Frac[]): string => xs.map((v) => `c = ${fmt.num(v)}`).join(r`,\ `);

/* -------------------------------------------------------------------------- */
/*  Búsqueda (determinista) de cúbicas amables                                 */
/* -------------------------------------------------------------------------- */

interface RolleCubic {
  a: number;
  b: number;
  p: number;
  q: number;
  lead: number;
}
interface MvtCubic {
  alpha: number;
  beta: number;
  a: number;
  b: number;
  roots: Frac[];
}

let ROLLE: RolleCubic[] | null = null;
let MVT: MvtCubic[] | null = null;

/** f′ = 3α(x − p)(x − q) y f(a) = f(b), con al menos un punto crítico dentro de [a, b]. */
function rolleCubics(): RolleCubic[] {
  if (ROLLE) return ROLLE;
  const out: RolleCubic[] = [];
  for (const lead of [1, 2]) {
    for (let p = -4; p <= 4; p++) {
      for (let q = p + 1; q <= 4; q++) {
        const poly = polyFromDeriv([p, q], 3 * lead, 0);
        if (!poly) continue;
        for (let a = -4; a <= 3; a++) {
          for (let b = a + 2; b <= 5; b++) {
            if (!poly.eval(a).equals(poly.eval(b))) continue;
            if (![p, q].some((c) => c > a && c < b)) continue;
            out.push({ a, b, p, q, lead });
          }
        }
      }
    }
  }
  ROLLE = out;
  return out;
}

/** Cúbicas αx³ + βx² + γx + δ cuyas soluciones de f′(c) = m son racionales sencillas. */
function mvtCubics(): MvtCubic[] {
  if (MVT) return MVT;
  const out: MvtCubic[] = [];
  for (const alpha of [1, 2, -1, -2]) {
    for (let beta = -6; beta <= 6; beta++) {
      for (let a = -3; a <= 3; a++) {
        for (let b = a + 2; b <= 4; b++) {
          const K = alpha * (a * a + a * b + b * b) + beta * (a + b);
          const D = 4 * beta * beta + 12 * alpha * K;
          if (D <= 0) continue;
          const s = Math.round(Math.sqrt(D));
          if (s * s !== D) continue;
          const roots = [f1(-2 * beta - s, 6 * alpha), f1(-2 * beta + s, 6 * alpha)].sort((u, v) => u.cmp(v));
          if (roots.some((c) => c.d > 3)) continue;
          if (!roots.some((c) => c.toNumber() > a && c.toNumber() < b)) continue;
          out.push({ alpha, beta, a, b, roots });
        }
      }
    }
  }
  MVT = out;
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: Rolle                                                          */
/* -------------------------------------------------------------------------- */

function rolle(rng: Rng, level: Level): Problem {
  let p: Poly;
  let a: number;
  let b: number;
  let crit: number[];
  let lead: number;
  if (level === 1) {
    // parábola con vértice en el centro del intervalo
    const h = rng.int(-3, 3);
    const s = rng.int(1, 4);
    const k = rng.pick([1, 2, 3, -1, -2]);
    p = polyFromDeriv([h], 2 * k, rng.int(-5, 5))!;
    a = h - s;
    b = h + s;
    crit = [h];
    lead = 2 * k;
  } else {
    const list = rolleCubics();
    const c = rng.pick(list);
    const sign = rng.pick(level === 2 ? [1, 1, -1] : [1, -1]);
    lead = 3 * c.lead * sign;
    p = polyFromDeriv([c.p, c.q], lead, rng.int(-6, 6))!;
    a = c.a;
    b = c.b;
    crit = [c.p, c.q];
  }
  const dp = p.deriv();
  const inside = crit.filter((x) => x > a && x < b);
  const outside = crit.filter((x) => !(x > a && x < b));
  const fa = p.eval(a);
  const fb = p.eval(b);
  const iv = interval(a, b);
  const traps: { answer: StudentAnswer; message: string }[] = [];
  if (outside.length) {
    traps.push({
      answer: csv(crit),
      message: r`Solo valen los valores $c$ que están en el intervalo **abierto** $${open(a, b)}$. Descarta ${outside.length === 1 ? 'el que queda' : 'los que quedan'} fuera o en un extremo.`,
    });
  }
  const noteOut = outside.length
    ? r` ${outside.length === 1 ? 'El valor' : 'Los valores'} $${outside.map((x) => fmt.num(x)).join(',\\ ')}$ ${outside.length === 1 ? 'no está' : 'no están'} en $${open(a, b)}$ ${outside.some((x) => x === a || x === b) ? '(es un extremo del intervalo, que no cuenta)' : ''}, así que se descarta${outside.length === 1 ? '' : 'n'}.`
    : '';
  return {
    variant: 'rolle',
    statement: r`Sea $f(x) = ${p.toLatex('x')}$ en el intervalo $${iv}$. Comprueba que $f$ cumple las hipótesis del teorema de Rolle y halla todos los valores $c$ en $${open(a, b)}$ que garantiza el teorema. Escribe los valores separados por comas.`,
    answer: ans.set(inside, { label: 'c' }),
    oracle: [{ kind: 'roots', lhs: dp.toExpr() }],
    traps,
    seconds: level === 1 ? 100 : level === 2 ? 150 : 170,
    hints: [
      r`El teorema de Rolle pide tres cosas: $f$ continua en $${iv}$, derivable en $${open(a, b)}$ y $f(${a}) = f(${b})$. Si se cumplen, existe $c$ con $f'(c) = 0$.`,
      r`Resuelve $f'(c) = 0$ y quédate solo con las soluciones que estén **dentro** del intervalo abierto $${open(a, b)}$.`,
    ],
    solution: [
      step(r`Verifica las hipótesis. $f$ es un polinomio, así que es continua en $${iv}$ y derivable en $${open(a, b)}$.`),
      step(r`Comprueba que $f$ toma el mismo valor en los extremos.`, r`f(${a}) = ${fmt.num(fa)}, \qquad f(${b}) = ${fmt.num(fb)}`, {
        prompt: r`¿Cuánto vale $f(${b})$?`,
        answer: numOrFrac(fb),
      }),
      step(r`Las tres hipótesis se cumplen: el teorema garantiza algún $c \in ${open(a, b)}$ con $f'(c) = 0$. Deriva e iguala a cero.`, r`f'(x) = ${dp.toLatex('x')} = ${facLatex(lead, crit)} = 0 \;\Rightarrow\; ${crit.map((x) => `x = ${fmt.num(x)}`).join(r`,\ `)}`, {
        prompt: r`¿Cuál es $f'(x)$?`,
        answer: ans.expr(dp.toExpr()),
      }),
      step(r`Conserva solo los valores que están dentro del intervalo abierto $${open(a, b)}$.${noteOut}`, r`${listC(inside.map((x) => f1(x)))}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor medio con polinomios                                     */
/* -------------------------------------------------------------------------- */

function valorMedio(rng: Rng, level: Level): Problem {
  let p: Poly;
  let a: number;
  let b: number;
  let roots: Frac[];
  if (level === 1) {
    // parábola αx² + βx + γ: c es el punto medio (a + b par)
    const alpha = rng.pick([1, 2, 3, -1, -2]);
    const beta = rng.int(-6, 6);
    a = rng.int(-4, 1);
    b = a + 2 * rng.int(1, 3);
    p = Poly.of(alpha, beta, rng.int(-5, 5));
    roots = [f1(a + b, 2)];
  } else {
    const c = rng.pick(mvtCubics());
    a = c.a;
    b = c.b;
    p = Poly.of(c.alpha, c.beta, rng.int(-6, 6), rng.int(-5, 5));
    roots = c.roots;
  }
  const dp = p.deriv();
  const fa = p.eval(a);
  const fb = p.eval(b);
  const m = fb.sub(fa).div(b - a);
  const inside = roots.filter((c) => c.toNumber() > a && c.toNumber() < b);
  const outside = roots.filter((c) => !(c.toNumber() > a && c.toNumber() < b));
  const iv = interval(a, b);
  const eq = dp.sub(m); // f′(x) − m
  const traps: { answer: StudentAnswer; message: string }[] = inside.some((c) => c.equals(m))
    ? []
    : [{ answer: csv([m.toExpr()]), message: r`Esa es la pendiente de la secante, $m = \frac{f(b) - f(a)}{b - a}$. El teorema pide el valor $c$ donde $f'(c) = m$.` }];
  if (outside.length) {
    traps.push({
      answer: csv(roots.map((c) => c.toExpr())),
      message: r`Solo valen los valores $c$ que están en el intervalo **abierto** $${open(a, b)}$: descarta los que quedan fuera.`,
    });
  }
  const linear = level === 1;
  const steps: SolutionStep[] = [
    step(r`Verifica las hipótesis: $f$ es un polinomio, así que es continua en $${iv}$ y derivable en $${open(a, b)}$. El teorema del valor medio garantiza algún $c \in ${open(a, b)}$ con $f'(c) = \frac{f(b) - f(a)}{b - a}$.`),
    step(r`Calcula $f(${a})$ y $f(${b})$ y la pendiente de la secante.`, r`f(${a}) = ${fmt.num(fa)}, \quad f(${b}) = ${fmt.num(fb)} \;\Rightarrow\; m = \frac{${fmt.num(fb)} - ${fmt.paren(fa)}}{${b} - ${fmt.paren(a)}} = ${fmt.num(m)}`, {
      prompt: r`¿Cuánto vale la pendiente $m = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}$?`,
      answer: numOrFrac(m),
    }),
    step(r`Deriva y plantea $f'(c) = m$.`, r`f'(x) = ${dp.toLatex('x')}, \qquad ${dp.toLatex('x')} = ${fmt.num(m)} \;\Rightarrow\; ${eq.toLatex('x')} = 0`, {
      prompt: r`¿Cuál es $f'(x)$?`,
      answer: ans.expr(dp.toExpr()),
    }),
    step(
      linear ? r`Resuelve la ecuación lineal.` : r`Factoriza y resuelve la ecuación.`,
      linear ? r`${eq.toLatex('x')} = 0 \;\Rightarrow\; ${listC(roots)}` : r`${eq.toLatex('x')} = ${facLatex(eq.lead, roots)} = 0 \;\Rightarrow\; ${roots.map((c) => `x = ${fmt.num(c)}`).join(r`,\ `)}`,
    ),
    step(
      r`Conserva los valores que están dentro de $${open(a, b)}$.${outside.length ? r` El valor $${outside.map((c) => fmt.num(c)).join(',\\ ')}$ queda fuera y se descarta.` : ' Todos están dentro.'}`,
      r`${listC(inside)}`,
    ),
  ];
  return {
    variant: 'valor-medio',
    statement: r`Sea $f(x) = ${p.toLatex('x')}$ en el intervalo $${iv}$. Verifica que se cumplen las hipótesis del teorema del valor medio y halla todos los valores $c$ en $${open(a, b)}$ tales que $f'(c) = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}$. Escribe los valores separados por comas (usa fracciones simplificadas).`,
    answer: ans.set(inside, { label: 'c' }),
    oracle: [{ kind: 'roots', lhs: dp.toExpr(), rhs: exp(m) }],
    traps,
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Calcula primero la pendiente de la recta secante, $m = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}$.`,
      r`Después resuelve $f'(c) = m$ y revisa que cada solución esté en el intervalo abierto $${open(a, b)}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor medio con k/(x − h) y k√(x − h)                          */
/* -------------------------------------------------------------------------- */

function valorMedioFuncion(rng: Rng, level: Level): Problem {
  const useInv = rng.bool(0.5);
  const h = level === 1 ? 0 : rng.pick([0, 0, -2, -1, 1, 2]);
  const k = level === 1 ? 1 : rng.pick([1, 2, 3, -1, -2]);
  const kTex = k === 1 ? '' : k === -1 ? '-' : String(k);
  const base = h === 0 ? 'x' : fmt.linear(1, -h, 'x');
  const baseEx = h === 0 ? 'x' : `(x - (${h}))`;
  const kEx = k === 1 ? '' : k === -1 ? '-' : `${k}*`;
  const cb = h === 0 ? 'c' : `c ${fmt.signed(-h)}`;
  if (useInv) {
    // f = k/(x − h) en [h + s·u², h + s·v²]; c = h + s·u·v
    const s = level === 1 ? 1 : rng.int(1, level === 2 ? 2 : 3);
    const u = 1;
    const v = rng.int(2, level === 1 ? 3 : 4);
    const a = h + s * u * u;
    const b = h + s * v * v;
    const c = h + s * u * v;
    const fa = f1(k, s * u * u);
    const fb = f1(k, s * v * v);
    const m = fb.sub(fa).div(b - a);
    const prod = s * s * u * u * v * v; // (a − h)(b − h)
    const w = s * u * v;
    const cb2 = h === 0 ? 'c^{2}' : `\\left(${cb}\\right)^{2}`;
    const sq = h === 0 ? 'x^{2}' : `\\left(${base}\\right)^{2}`;
    return {
      variant: 'valor-medio-funcion',
      statement: r`Sea $f(x) = ${k < 0 ? '-' : ''}\frac{${Math.abs(k)}}{${base}}$ en el intervalo $${interval(a, b)}$. Verifica las hipótesis del teorema del valor medio y halla el valor $c$ en $${open(a, b)}$ tal que $f'(c) = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}$.`,
      answer: ans.set([c], { label: 'c' }),
      oracle: [{ kind: 'roots', lhs: `(-${k})/${baseEx}^2`, rhs: exp(m) }],
      traps: [{ answer: csv([h - w, h + w]), message: r`La ecuación da dos soluciones, pero solo una está dentro de $${open(a, b)}$: descarta la otra.` }],
      seconds: 180,
      hints: [
        r`$f$ no está definida en $x = ${h}$, que no está en $${interval(a, b)}$: por eso es continua en el intervalo. Calcula $f'(x)$ con $f(x) = ${kTex}${h === 0 ? 'x^{-1}' : `\\left(${base}\\right)^{-1}`}$.`,
        r`Calcula la pendiente de la secante y resuelve $f'(c) = m$: aparece $${cb2}$, así que hay dos soluciones; elige la que está dentro de $${open(a, b)}$.`,
      ],
      solution: [
        step(
          r`Hipótesis: $f$ es continua donde su denominador no se anula, y $x = ${h}$ no está en $${interval(a, b)}$. También es derivable en $${open(a, b)}$.`,
        ),
        step(r`Calcula la pendiente de la secante.`, r`m = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}} = ${b - a === 1 ? '' : r`\frac{${fmt.num(fb)} - ${fmt.paren(fa)}}{${b - a}} = `}${b - a === 1 ? `${fmt.num(fb)} - ${fmt.paren(fa)} = ` : ''}${fmt.num(m)}`, {
          prompt: r`¿Cuánto vale $f(${b})$?`,
          answer: numOrFrac(fb),
        }),
        step(r`Deriva con la regla de la potencia, escribiendo $f(x) = ${kTex}${h === 0 ? 'x^{-1}' : `\\left(${base}\\right)^{-1}`}$.`, r`f'(x) = \frac{${-k}}{${sq}}`),
        step(r`Plantea $f'(c) = m$ y despeja el cuadrado de $${cb}$.`, r`\frac{${-k}}{${cb2}} = ${fmt.num(m)} \;\Rightarrow\; ${cb2} = ${prod}`, {
          prompt: r`¿Cuánto vale $${cb2}$?`,
          answer: ans.num(prod),
        }),
        step(
          r`Saca raíz: $${cb} = \pm ${w}$. Solo $c = ${c}$ está dentro de $${open(a, b)}$ (la otra, $c = ${h - w}$, queda fuera).`,
          r`c = ${c}`,
        ),
      ],
    };
  }
  // f = k√(x − h) en [h + u², h + v²]; c = h + (u + v)²/4
  const u = level === 1 ? 0 : rng.int(0, 2);
  const v = u + rng.int(1, level === 3 ? 4 : 3);
  const a = h + u * u;
  const b = h + v * v;
  const c = f1(4 * h + (u + v) * (u + v), 4);
  const fa = f1(k * u);
  const fb = f1(k * v);
  const m = fb.sub(fa).div(b - a);
  const root = h === 0 ? r`\sqrt{x}` : r`\sqrt{${base}}`;
  const rootEx = h === 0 ? 'sqrt(x)' : `sqrt(x - (${h}))`;
  return {
    variant: 'valor-medio-funcion',
    statement: r`Sea $f(x) = ${kTex}${root}$ en el intervalo $${interval(a, b)}$. Verifica las hipótesis del teorema del valor medio y halla el valor $c$ en $${open(a, b)}$ tal que $f'(c) = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}$. ${c.isInt() ? '' : 'Escribe la respuesta como fracción simplificada.'}`,
    answer: ans.set([c], { label: 'c' }),
    oracle: [{ kind: 'roots', lhs: `${kEx}1/(2*${rootEx})`, rhs: exp(m) }],
    traps: c.equals(m) ? [] : [{ answer: csv([m.toExpr()]), message: r`Esa es la pendiente de la secante. El teorema pide el valor $c$ donde la derivada $f'(c)$ vale esa pendiente.` }],
    seconds: 180,
    hints: [
      r`$f$ es continua en $${interval(a, b)}$ (incluso en el extremo ${a === 0 && h === 0 ? '$0$, ' : ''}porque ahí la raíz está definida) y derivable en $${open(a, b)}$. Escribe $f(x) = ${kTex}\left(${base}\right)^{1/2}$ para derivar.`,
      r`Calcula la pendiente de la secante y resuelve $f'(c) = m$ despejando la raíz $\sqrt{${cb}}$; luego eleva al cuadrado.`,
    ],
    solution: [
      step(
        r`Hipótesis: $\sqrt{${base}}$ está definida y es continua para $x \ge ${h}$, así que $f$ es continua en $${interval(a, b)}$; y es derivable en $${open(a, b)}$ (donde $x > ${h}$).`,
      ),
      step(r`Calcula la pendiente de la secante.`, r`m = \frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}} = ${b - a === 1 ? '' : r`\frac{${fmt.num(fb)} - ${fmt.paren(fa)}}{${b - a}} = `}${b - a === 1 ? `${fmt.num(fb)} - ${fmt.paren(fa)} = ` : ''}${fmt.num(m)}`, {
        prompt: r`¿Cuánto vale $f(${b})$?`,
        answer: numOrFrac(fb),
      }),
      step(r`Deriva con la regla de la potencia.`, r`f'(x) = ${k === 1 ? '' : k === -1 ? '-' : `${k}\\cdot `}\frac{1}{2\sqrt{${base}}}`),
      step(
        r`Plantea $f'(c) = m$ y despeja la raíz.`,
        r`${k === 1 ? '' : k === -1 ? '-' : `${k}\\cdot `}\frac{1}{2\sqrt{${cb}}} = ${fmt.num(m)} \;\Rightarrow\; \sqrt{${cb}} = ${fmt.frac(u + v, 2)}`,
        { prompt: r`¿Cuánto vale $\sqrt{${cb}}$?`, answer: ans.frac(u + v, 2) },
      ),
      step(r`Eleva al cuadrado y despeja $c$. Comprueba que está en $${open(a, b)}$.`, r`${cb} = \left(${fmt.frac(u + v, 2)}\right)^{2} = ${fmt.frac((u + v) * (u + v), 4)} \;\Rightarrow\; c = ${fmt.num(c)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿qué hipótesis de Rolle se cumplen?                            */
/* -------------------------------------------------------------------------- */

interface HypCase {
  fTex: string;
  a: number;
  b: number;
  cont: boolean;
  deriv: boolean;
  equal: boolean;
  /** Explicación de la continuidad y de la derivabilidad. */
  why: [string, string];
  /** Valores de f en los extremos, en LaTeX. */
  values: string;
}

const POLY_WHY: [string, string] = [r`Es un polinomio: continua en todo $\mathbb{R}$.`, r`Es un polinomio: derivable en todo $\mathbb{R}$.`];

function hipotesisCase(rng: Rng, level: Level): HypCase {
  const kind = rng.pick(level === 1 ? ['igual', 'distinto', 'abs'] : level === 2 ? ['igual', 'distinto', 'abs', 'recip', 'cuspide'] : ['igual', 'distinto', 'abs', 'recip', 'cuspide', 'recip', 'cuspide']);
  if (kind === 'igual') {
    const c = rng.pick(rolleCubics());
    const p = polyFromDeriv([c.p, c.q], 3 * c.lead, rng.int(-5, 5))!;
    return { fTex: p.toLatex('x'), a: c.a, b: c.b, cont: true, deriv: true, equal: true, why: POLY_WHY, values: r`f(${c.a}) = ${fmt.num(p.eval(c.a))}$ y $f(${c.b}) = ${fmt.num(p.eval(c.b))}` };
  }
  if (kind === 'distinto') {
    for (let i = 0; i < 100; i++) {
      const pc = randomCubic(rng, level === 1 ? 1 : 2);
      const a = rng.int(-3, 1);
      const b = a + rng.int(2, 4);
      if (!pc.p.eval(a).equals(pc.p.eval(b))) {
        return { fTex: pc.p.toLatex('x'), a, b, cont: true, deriv: true, equal: false, why: POLY_WHY, values: r`f(${a}) = ${fmt.num(pc.p.eval(a))}$ y $f(${b}) = ${fmt.num(pc.p.eval(b))}` };
      }
    }
  }
  const d = rng.int(-2, 2);
  const m = rng.int(1, 3);
  const a = d - m;
  const b = d + m;
  const base = d === 0 ? 'x' : fmt.linear(1, -d, 'x');
  const sq = d === 0 ? 'x^{2}' : `\\left(${base}\\right)^{2}`;
  if (kind === 'abs') {
    const e = rng.int(-3, 3);
    const val = fmt.num(m + e);
    return {
      fTex: r`\left|${base}\right|${e === 0 ? '' : ` ${fmt.signed(e)}`}`,
      a,
      b,
      cont: true,
      deriv: false,
      equal: true,
      why: [r`El valor absoluto es continuo en todo $\mathbb{R}$.`, r`Tiene una esquina en $x = ${d}$, que está en $${open(a, b)}$: ahí $f'(${d})$ no existe.`],
      values: r`f(${a}) = ${val}$ y $f(${b}) = ${val}`,
    };
  }
  if (kind === 'recip') {
    const val = fmt.frac(1, m * m);
    return {
      fTex: r`\frac{1}{${sq}}`,
      a,
      b,
      cont: false,
      deriv: false,
      equal: true,
      why: [
        r`$f$ no está definida en $x = ${d}$, que está dentro de $${interval(a, b)}$: hay una asíntota vertical ahí, así que no es continua en el intervalo.`,
        r`Como $f$ ni siquiera existe en $x = ${d}$, tampoco es derivable en ese punto de $${open(a, b)}$.`,
      ],
      values: r`f(${a}) = ${val}$ y $f(${b}) = ${val}`,
    };
  }
  const val = m === 1 ? '1' : r`\sqrt[3]{${m * m}}`;
  return {
    fTex: r`\sqrt[3]{${sq}}`,
    a,
    b,
    cont: true,
    deriv: false,
    equal: true,
    why: [
      r`La raíz cúbica existe y es continua para todo número, así que $f$ es continua en $${interval(a, b)}$.`,
      r`$f'(x) = \frac{2}{3\sqrt[3]{${base}}}$ no existe en $x = ${d}$, que está en $${open(a, b)}$ (la gráfica tiene una cúspide).`,
    ],
    values: r`f(${a}) = ${val}$ y $f(${b}) = ${val}`,
  };
}

function hipotesis(rng: Rng, level: Level): Problem {
  const c = hipotesisCase(rng, level);
  const { a, b } = c;
  const iv = interval(a, b);
  const opts = [
    r`$f$ es continua en $${iv}$`,
    r`$f$ es derivable en $${open(a, b)}$`,
    r`$f(${a}) = f(${b})$`,
  ];
  const correct: number[] = [];
  if (c.cont) correct.push(0);
  if (c.deriv) correct.push(1);
  if (c.equal) correct.push(2);
  const eqText = c.equal ? r`Se cumple: $${c.values}$, son iguales.` : r`No se cumple: $${c.values}$, son distintos.`;
  const verdict = correct.length === 3
    ? r`Se cumplen las tres hipótesis: el teorema de Rolle sí aplica.`
    : r`No se cumplen las tres: el teorema de Rolle **no** aplica (aunque pudiera existir algún $c$ con $f'(c) = 0$, el teorema no lo garantiza).`;
  return {
    variant: 'hipotesis',
    statement: r`Considera $f(x) = ${c.fTex}$ en el intervalo $${iv}$. Marca **todas** las hipótesis del teorema de Rolle que $f$ cumple en ese intervalo.`,
    answer: ans.multichoice(opts, correct),
    seconds: 80,
    hints: [
      r`Revisa las tres hipótesis una por una: continuidad en el intervalo cerrado, derivabilidad en el abierto e igualdad de $f$ en los extremos.`,
      r`Una esquina, una cúspide o un punto donde $f$ no está definida dentro del intervalo rompen la derivabilidad (y, si $f$ no existe ahí, también la continuidad).`,
    ],
    solution: [
      step(r`**Continuidad en $${iv}$.** ${c.why[0]}`, c.cont ? r`\text{se cumple}` : r`\text{no se cumple}`),
      step(r`**Derivabilidad en $${open(a, b)}$.** ${c.why[1]}`, c.deriv ? r`\text{se cumple}` : r`\text{no se cumple}`),
      step(r`**Igualdad en los extremos.** ${eqText}`, c.equal ? r`f(${a}) = f(${b}) \;\text{ se cumple}` : r`f(${a}) \neq f(${b})`),
      step(verdict),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/rolle-valor-medio',

  lesson: {
    intro: r`Los teoremas de **Rolle** y del **valor medio** aseguran que, si una función es suave en un intervalo, existe un punto $c$ entre $a$ y $b$ donde la tangente es horizontal (Rolle) o paralela a la recta secante (valor medio). Primero se verifican las hipótesis; después se plantea $f'(c) = 0$ o $f'(c) = \frac{f(b) - f(a)}{b - a}$ y se resuelve para $c$.`,

    visual: {
      text: r`En la primera gráfica, $f(x) = x^{3} - 3x^{2}$ vale $0$ en los dos \naranja{extremos} del intervalo $[0, 3]$. Entre ellos la curva baja y vuelve a subir, y en algún punto \rojo{$c$} la tangente \verde{verde} es **horizontal**: eso es Rolle. En la segunda gráfica, la recta \naranja{secante} une los extremos de $f(x) = \sqrt{x}$ en $[1, 9]$; existe un punto \rojo{$c$} donde la tangente \verde{verde} tiene **la misma inclinación** que la secante: eso es el teorema del valor medio.`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-5, 3],
            fns: [{ expr: 'x^3 - 3x^2', color: 'azul', domain: [0, 3] }],
            segments: [{ from: [0.8, -4], to: [3.2, -4], color: 'verde' }],
            points: [
              { x: 0, y: 0, color: 'naranja', label: r`a = 0` },
              { x: 3, y: 0, color: 'naranja', label: r`b = 3` },
              { x: 2, y: -4, color: 'rojo', label: r`c = 2` },
            ],
            alt: 'Gráfica de una cúbica entre equis igual a cero y equis igual a tres. Empieza en el origen, baja hasta un mínimo en el punto dos coma menos cuatro, donde hay una tangente horizontal verde, y sube hasta el punto tres coma cero.',
          }),
          caption: r`Rolle: $f(0) = f(3) = 0$, y la tangente es horizontal en $c = 2$ (donde $f'(c) = 0$).`,
        },
        {
          figure: graph({
            x: [0, 10],
            y: [0, 4],
            fns: [
              { expr: 'sqrt(x)', color: 'azul' },
              { expr: '1 + (x - 1)/4', color: 'naranja', domain: [1, 9] },
              { expr: '2 + (x - 4)/4', color: 'verde', domain: [2, 6] },
            ],
            points: [
              { x: 1, y: 1, color: 'naranja', label: r`a = 1` },
              { x: 9, y: 3, color: 'naranja', label: r`b = 9` },
              { x: 4, y: 2, color: 'rojo', label: r`c = 4` },
            ],
            alt: 'Gráfica de la raíz cuadrada de equis en azul, con una recta secante naranja entre los puntos uno coma uno y nueve coma tres, y una tangente verde, paralela a la secante, en el punto cuatro coma dos.',
          }),
          caption: r`Valor medio: la secante tiene pendiente $\frac{3 - 1}{9 - 1} = \frac{1}{4}$, y en $c = 4$ la tangente también tiene pendiente $\frac{1}{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que haces un viaje de ida y vuelta y regresas exactamente a la altura de la que saliste. En algún momento del camino tuviste que dejar de subir y empezar a bajar, o al revés, y justo en ese instante tu pendiente fue cero. Eso dice el teorema de Rolle. ' +
        'Pero hay condiciones: la función debe ser continua en el intervalo cerrado, derivable en el intervalo abierto, y valer lo mismo en los dos extremos. ' +
        'El teorema del valor medio es la versión general. Si un auto recorre ciento cincuenta kilómetros en dos horas, su velocidad promedio fue de setenta y cinco. El teorema asegura que, en algún instante, el velocímetro marcó exactamente setenta y cinco. ' +
        'Para encontrar ese punto, calculas la pendiente de la secante, igualas la derivada a esa pendiente y resuelves. ' +
        'Y al final revisas que la solución esté dentro del intervalo abierto.',
      mnemonic: 'En algún momento, la velocidad del instante fue igual a la velocidad promedio.',
      selfTalk: '¿Qué tres cosas debes revisar antes de usar el teorema de Rolle, y qué cambia cuando solo se cumplen las dos primeras?',
    },

    reading: {
      text: r`**Teorema de Rolle.** Si $f$ es continua en $[a, b]$, derivable en $(a, b)$ y $f(a) = f(b)$, entonces existe al menos un $c \in (a, b)$ tal que $f'(c) = 0$.

**Teorema del valor medio.** Si $f$ es continua en $[a, b]$ y derivable en $(a, b)$, entonces existe al menos un $c \in (a, b)$ tal que
$$f'(c) = \frac{f(b) - f(a)}{b - a}.$$

**Procedimiento para hallar $c$.**

1. Verifica las hipótesis (continuidad en $[a, b]$, derivabilidad en $(a, b)$ y, para Rolle, $f(a) = f(b)$).
2. Calcula $f'(x)$ y, en el valor medio, la pendiente $m = \frac{f(b) - f(a)}{b - a}$.
3. Resuelve $f'(c) = 0$ (Rolle) o $f'(c) = m$ (valor medio).
4. Conserva solo las soluciones que estén en el intervalo **abierto** $(a, b)$.

**Notas.**

- Los teoremas aseguran que $c$ **existe**; puede haber más de uno.
- Si falta una hipótesis no hay garantía: $f(x) = |x|$ en $[-1, 1]$ cumple $f(-1) = f(1)$, pero no es derivable en $0$ y ningún $c$ cumple $f'(c) = 0$.
- Rolle es el caso particular del valor medio con $f(a) = f(b)$.`,
      terms: [
        { term: 'Recta secante', def: r`Recta que pasa por dos puntos de la gráfica, $(a, f(a))$ y $(b, f(b))$; su pendiente es $\frac{f(b) - f(a)}{b - a}$.` },
        { term: 'Intervalo abierto', def: r`Intervalo $(a, b)$ sin sus extremos; el valor $c$ siempre se busca ahí.` },
      ],
    },

    kinesthetic: {
      activity: r`En la parábola $f(x) = \frac{x^{2}}{4}$, mueve los deslizadores $p$ y $q$ para elegir los extremos del intervalo. La recta \naranja{naranja} es la secante y la \verde{verde} es la tangente en el punto $c$ medio entre $p$ y $q$. **Predice** antes de mover: ¿cómo serán las pendientes de las dos rectas? Prueba con varios pares y compara las lecturas. Luego pon $q = -p$ (así $f(p) = f(q)$, como pide Rolle): ¿cómo queda la tangente? ¿Dónde está $c$ en ese caso?`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -4, max: 2, step: 0.5, value: -3 },
          { name: 'q', label: 'q', min: -2, max: 4, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-1, 5],
          fns: [
            { expr: 'x^2/4', color: 'azul' },
            { expr: 'p^2/4 + ((p + q)/4)*(x - p)', color: 'naranja' },
            { expr: '((p + q)/2)^2/4 + ((p + q)/4)*(x - (p + q)/2)', color: 'verde' },
          ],
          points: [
            { x: 'p', y: 'p^2/4', color: 'rojo' },
            { x: 'q', y: 'q^2/4', color: 'rojo' },
            { x: '(p + q)/2', y: '((p + q)/2)^2/4', color: 'verde' },
          ],
          alt: 'Parábola azul con una recta secante naranja entre los puntos de abscisas p y q, y una tangente verde en el punto medio, con la misma inclinación que la secante.',
        }),
        readouts: [
          { label: r`Pendiente de la secante $\frac{f(q) - f(p)}{q - p}$`, expr: '(p + q)/4', decimals: 2 },
          { label: r`Pendiente de la tangente en $c = \frac{p + q}{2}$`, expr: '(p + q)/4', decimals: 2 },
          { label: r`Valor de $c$`, expr: '(p + q)/2', decimals: 2 },
        ],
        prompt: r`Las pendientes de la \naranja{secante} y de la \verde{tangente} son siempre iguales: es el teorema del valor medio. Con $q = -p$ la secante es horizontal y $c = 0$: es Rolle.`,
      },
    },

    formulas: [
      r`\text{Rolle: } f(a) = f(b) \;\Rightarrow\; \exists\, c \in (a, b),\ f'(c) = 0`,
      r`\text{Valor medio: } f'(c) = \frac{f(b) - f(a)}{b - a}, \quad c \in (a, b)`,
      r`f \text{ continua en } [a, b] \quad \text{y} \quad f \text{ derivable en } (a, b)`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = \frac{1}{x^{2}}$ en $[-1, 1]$: «$f(-1) = f(1) = 1$, así que hay un $c$ con $f'(c) = 0$»`,
        right: r`No se puede aplicar Rolle: $f$ no está definida en $0$, así que no es continua en $[-1, 1]$.`,
        why: r`Hay que verificar **todas** las hipótesis, no solo $f(a) = f(b)$. Aquí $f'(c) = -\frac{2}{c^{3}}$ nunca vale $0$.`,
      },
      {
        wrong: r`Con $f(x) = x^{3} - 3x^{2}$ en $[0, 3]$ y $f'(x) = 3x(x - 2)$: «$c = 0$ y $c = 2$»`,
        right: r`Solo $c = 2$.`,
        why: r`El valor $c$ debe estar en el intervalo **abierto** $(0, 3)$; $x = 0$ es un extremo y no cuenta.`,
      },
      {
        wrong: r`Valor medio con $f(x) = x^{2}$ en $[1, 3]$: «$f'(c) = f(3) - f(1) = 8$»`,
        right: r`$f'(c) = \frac{9 - 1}{3 - 1} = 4 \;\Rightarrow\; c = 2$`,
        why: r`Se olvidó dividir entre $b - a$. La pendiente de la secante es el cambio en $y$ **entre** el cambio en $x$.`,
      },
    ],

    realWorld: r`Si un auto recorre 150 km en 2 horas, en algún instante su velocímetro marcó exactamente 75 km/h. Los radares de tramo usan esta idea: comparan la velocidad promedio entre dos puntos para detectar excesos aunque no midan cada instante.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'valor-medio':
        return valorMedio(rng, level);
      case 'valor-medio-funcion':
        return valorMedioFuncion(rng, level);
      case 'hipotesis':
        return hipotesis(rng, level);
      default:
        return rolle(rng, level);
    }
  },
});
