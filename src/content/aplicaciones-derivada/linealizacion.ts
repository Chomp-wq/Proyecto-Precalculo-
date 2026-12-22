/**
 * Aproximación lineal: linealización L(x) = f(a) + f′(a)(x − a) y su uso para aproximar valores.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { substTex } from './_aplicaciones-derivada';

const VARIANTS = ['hallar-linealizacion', 'funciones-trascendentes', 'aproximar-valor', 'desde-datos'] as const;
type Variant = (typeof VARIANTS)[number];

const dec = (x: number, d: number): number => Math.round(x * 10 ** d) / 10 ** d;
const cf = (k: number): string => (k === 1 ? '' : k === -1 ? '-' : String(k));
const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** `x - a` (con el signo correcto) en LaTeX. */
const xMinus = (a: number | string): string => {
  const s = String(a);
  return s.startsWith('-') ? `x + ${s.slice(1)}` : `x - ${s}`;
};

/** Recta m·x + c en LaTeX y en sintaxis del motor. */
function line(m: Frac, c: Frac): { tex: string; ex: string } {
  return { tex: fmt.terms([[m, 'x'], [c, '']]), ex: ex.terms([[m, 'x'], [c, '']]) };
}

/* -------------------------------------------------------------------------- */
/*  Funciones algebraicas con linealización racional                           */
/* -------------------------------------------------------------------------- */

interface Alg {
  fTex: string;
  fEx: string;
  dfTex: string;
  a: number;
  fa: Frac;
  fpa: Frac;
  faCalc: string;
  fpaCalc: string;
}

function algQuad(rng: Rng, level: Level): Alg {
  const cubic = level === 3;
  for (let i = 0; i < 100; i++) {
    const co = cubic
      ? [rng.pick([1, 2, -1]), rng.int(-4, 4), rng.int(-5, 5), rng.int(-6, 6)]
      : [rng.intNZ(-3, 3), rng.int(-5, 5), rng.int(-6, 6)];
    const p = Poly.of(...co);
    const a = rng.intNZ(level === 1 ? 1 : -3, level === 1 ? 4 : 3);
    const fa = p.eval(a);
    const fpa = p.deriv().eval(a);
    if (fpa.isZero()) continue;
    return {
      fTex: p.toLatex('x'),
      fEx: p.toExpr('x'),
      dfTex: p.deriv().toLatex('x'),
      a,
      fa,
      fpa,
      faCalc: r`f(${a}) = ${substTex(p, a)} = ${fmt.num(fa)}`,
      fpaCalc: r`f'(${a}) = ${substTex(p.deriv(), a)} = ${fmt.num(fpa)}`,
    };
  }
  throw new Error('algQuad: sin candidato');
}

function algSqrt(rng: Rng): Alg {
  const s = rng.int(2, 10);
  const a = s * s;
  return {
    fTex: r`\sqrt{x}`,
    fEx: 'sqrt(x)',
    dfTex: r`\frac{1}{2\sqrt{x}}`,
    a,
    fa: F(s),
    fpa: F(1, 2 * s),
    faCalc: r`f(${a}) = \sqrt{${a}} = ${s}`,
    fpaCalc: r`f'(${a}) = \frac{1}{2\sqrt{${a}}} = \frac{1}{2\cdot ${s}} = \frac{1}{${2 * s}}`,
  };
}

function algCbrt(rng: Rng): Alg {
  const c = rng.int(1, 5);
  const a = c ** 3;
  return {
    fTex: r`\sqrt[3]{x}`,
    fEx: 'root(3, x)',
    dfTex: r`\frac{1}{3\sqrt[3]{x^{2}}}`,
    a,
    fa: F(c),
    fpa: F(1, 3 * c * c),
    faCalc: r`f(${a}) = \sqrt[3]{${a}} = ${c}`,
    fpaCalc: r`f'(${a}) = \frac{1}{3\sqrt[3]{${a}^{2}}} = \frac{1}{3\cdot ${c}^{2}} = \frac{1}{${3 * c * c}}`,
  };
}

function algInv(rng: Rng): Alg {
  const a = rng.pick([2, 3, 4, 5, -2, -3, -4]);
  return {
    fTex: r`\frac{1}{x}`,
    fEx: '1/x',
    dfTex: r`-\frac{1}{x^{2}}`,
    a,
    fa: F(1, a),
    fpa: F(-1, a * a),
    faCalc: r`f(${a}) = \frac{1}{${fmt.paren(a)}} = ${fmt.frac(1, a)}`,
    fpaCalc: r`f'(${a}) = -\frac{1}{${fmt.paren(a)}^{2}} = -\frac{1}{${a * a}}`,
  };
}

function algRatio(rng: Rng): Alg {
  const k = rng.int(1, 5);
  const a = rng.int(0, 4);
  const fa = F(a, a + k);
  const fpa = F(k, (a + k) * (a + k));
  return {
    fTex: r`\frac{x}{x + ${k}}`,
    fEx: `x/(x + ${k})`,
    dfTex: r`\frac{${k}}{(x + ${k})^{2}}`,
    a,
    fa,
    fpa,
    faCalc: r`f(${a}) = \frac{${a}}{${a} + ${k}} = ${fmt.num(fa)}`,
    fpaCalc: r`f'(${a}) = \frac{${k}}{(${a} + ${k})^{2}} = ${fmt.num(fpa)}`,
  };
}

function algSqrtLin(rng: Rng): Alg {
  const s = rng.int(2, 6);
  const m = rng.pick([2, 3, 4, -1, -2, -3]);
  const a = rng.int(1, 6);
  const n = s * s - m * a;
  const lin = fmt.linear(m, n, 'x');
  const linA = r`${m}(${a}) ${fmt.signed(n)}`;
  return {
    fTex: r`\sqrt{${lin}}`,
    fEx: `sqrt(${ex.linear(m, n, 'x')})`,
    dfTex: r`\frac{${m}}{2\sqrt{${lin}}}`,
    a,
    fa: F(s),
    fpa: F(m, 2 * s),
    faCalc: r`f(${a}) = \sqrt{${linA}} = \sqrt{${s * s}} = ${s}`,
    fpaCalc: r`f'(${a}) = \frac{${m}}{2\sqrt{${s * s}}} = \frac{${m}}{${2 * s}} = ${fmt.frac(m, 2 * s)}`,
  };
}

function algInvSqrt(rng: Rng): Alg {
  const s = rng.int(2, 5);
  const a = s * s;
  return {
    fTex: r`\frac{1}{\sqrt{x}}`,
    fEx: '1/sqrt(x)',
    dfTex: r`-\frac{1}{2\sqrt{x^{3}}}`,
    a,
    fa: F(1, s),
    fpa: F(-1, 2 * s ** 3),
    faCalc: r`f(${a}) = \frac{1}{\sqrt{${a}}} = \frac{1}{${s}}`,
    fpaCalc: r`f'(${a}) = -\frac{1}{2\sqrt{${a}^{3}}} = -\frac{1}{2\cdot ${s ** 3}} = -\frac{1}{${2 * s ** 3}}`,
  };
}

function pickAlg(rng: Rng, level: Level): Alg {
  if (level === 1) return rng.bool(0.6) ? algQuad(rng, 1) : algSqrt(rng);
  if (level === 2) return rng.pick([algSqrt, algCbrt, algInv, algRatio].map((f) => () => f(rng)))();
  return rng.pick([() => algSqrtLin(rng), () => algInvSqrt(rng), () => algRatio(rng), () => algQuad(rng, 3)])();
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar L(x)                                                    */
/* -------------------------------------------------------------------------- */

function hallarL(rng: Rng, level: Level): Problem {
  const g = pickAlg(rng, level);
  const m = g.fpa;
  const c = g.fa.sub(m.mul(g.a));
  const L = line(m, c);
  const wrongNoFa = ex.terms([[m, 'x'], [m.mul(-g.a), '']]);
  const wrongNoShift = ex.terms([[m, 'x'], [g.fa, '']]);
  const traps = [];
  if (!g.fa.isZero()) traps.push({ answer: wrongNoFa, message: r`Falta sumar $f(a)$: la linealización es $L(x) = \mathbf{f(a)} + f'(a)(x - a)$, no solo $f'(a)(x - a)$.` });
  if (g.a !== 0 && wrongNoShift !== L.ex) traps.push({ answer: wrongNoShift, message: r`Falta restar $a$ dentro del paréntesis: es $f'(a)\,(x - a)$, no $f'(a)\,x$.` });
  return {
    variant: 'hallar-linealizacion',
    statement: r`Halla la linealización $L(x)$ de $f(x) = ${g.fTex}$ en $a = ${g.a}$.`,
    answer: ans.expr(L.ex),
    oracle: { kind: 'tangent', f: g.fEx, at: { x: g.a } },
    traps: traps.filter((t) => t.answer !== L.ex),
    seconds: level === 1 ? 100 : level === 2 ? 130 : 170,
    hints: [r`La linealización en $a$ es $L(x) = f(a) + f'(a)(x - a)$. Necesitas $f(a)$ y $f'(a)$.`, r`Deriva $f$ primero y sustituye $x = ${g.a}$ en $f$ y en $f'$.`],
    solution: [
      step(r`La linealización de $f$ en $a = ${g.a}$ es la recta tangente a la gráfica en ese punto. Escribe su fórmula.`, r`L(x) = f(${g.a}) + f'(${g.a})\,(${xMinus(g.a)})`),
      step(r`Calcula $f(${g.a})$.`, g.faCalc, { prompt: r`¿Cuánto vale $f(${g.a})$?`, answer: ans.frac(g.fa) }),
      step(r`Deriva $f$ (con las reglas de derivación).`, r`f'(x) = ${g.dfTex}`),
      step(r`Evalúa la derivada en $a = ${g.a}$.`, g.fpaCalc, { prompt: r`¿Cuánto vale $f'(${g.a})$?`, answer: ans.frac(g.fpa) }),
      step(r`Sustituye en la fórmula y simplifica.`, r`L(x) = ${fmt.num(g.fa)} + ${fmt.paren(g.fpa)}\,(${xMinus(g.a)}) = ${L.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: funciones trascendentes y radicales cerca de 0                 */
/* -------------------------------------------------------------------------- */

function trascendentes(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // Ángulos especiales: la linealización lleva π y radicales.
    const kind = rng.pick(['sen', 'cos', 'tan'] as const);
    const data = {
      sen: { fTex: r`\sen x`, fEx: 'sin(x)', aTex: r`\frac{\pi}{6}`, aEx: 'pi/6', faTex: r`\frac{1}{2}`, fpaTex: r`\frac{\sqrt{3}}{2}`, fa: '1/2', fpa: 'sqrt(3)/2', dfTex: r`\cos x`, L: '1/2 + sqrt(3)/2*(x - pi/6)', LTex: r`\frac{1}{2} + \frac{\sqrt{3}}{2}\left(x - \frac{\pi}{6}\right)`, calc: r`f\!\left(\frac{\pi}{6}\right) = \sen\frac{\pi}{6} = \frac{1}{2}`, calc2: r`f'\!\left(\frac{\pi}{6}\right) = \cos\frac{\pi}{6} = \frac{\sqrt{3}}{2}` },
      cos: { fTex: r`\cos x`, fEx: 'cos(x)', aTex: r`\frac{\pi}{3}`, aEx: 'pi/3', faTex: r`\frac{1}{2}`, fpaTex: r`-\frac{\sqrt{3}}{2}`, fa: '1/2', fpa: '-sqrt(3)/2', dfTex: r`-\sen x`, L: '1/2 - sqrt(3)/2*(x - pi/3)', LTex: r`\frac{1}{2} - \frac{\sqrt{3}}{2}\left(x - \frac{\pi}{3}\right)`, calc: r`f\!\left(\frac{\pi}{3}\right) = \cos\frac{\pi}{3} = \frac{1}{2}`, calc2: r`f'\!\left(\frac{\pi}{3}\right) = -\sen\frac{\pi}{3} = -\frac{\sqrt{3}}{2}` },
      tan: { fTex: r`\tan x`, fEx: 'tan(x)', aTex: r`\frac{\pi}{4}`, aEx: 'pi/4', faTex: r`1`, fpaTex: r`2`, fa: '1', fpa: '2', dfTex: r`\sec^{2} x`, L: '1 + 2*(x - pi/4)', LTex: r`1 + 2\left(x - \frac{\pi}{4}\right)`, calc: r`f\!\left(\frac{\pi}{4}\right) = \tan\frac{\pi}{4} = 1`, calc2: r`f'\!\left(\frac{\pi}{4}\right) = \sec^{2}\frac{\pi}{4} = \left(\sqrt{2}\right)^{2} = 2` },
    }[kind];
    return {
      variant: 'funciones-trascendentes',
      statement: r`Halla la linealización $L(x)$ de $f(x) = ${data.fTex}$ en $a = ${data.aTex}$. Escribe tu respuesta con valores exactos.`,
      answer: ans.expr(data.L),
      oracle: { kind: 'tangent', f: data.fEx, at: { x: data.aEx } },
      seconds: 150,
      hints: [r`Usa $L(x) = f(a) + f'(a)(x - a)$ con los valores exactos de seno, coseno y tangente del ángulo.`, r`Recuerda las derivadas: $(\sen x)' = \cos x$, $(\cos x)' = -\sen x$, $(\tan x)' = \sec^{2} x$.`],
      solution: [
        step(r`La linealización es $L(x) = f(a) + f'(a)(x - a)$ con $a = ${data.aTex}$.`),
        step(r`Calcula $f(a)$ con el valor exacto.`, data.calc),
        step(r`Deriva $f$.`, r`f'(x) = ${data.dfTex}`),
        step(r`Evalúa la derivada en $a$.`, data.calc2, { prompt: r`¿Cuánto vale $f'(a)$?`, answer: ans.exact(data.fpa) }),
        step(r`Sustituye en la fórmula.`, r`L(x) = ${data.LTex}`),
      ],
    };
  }

  // Niveles 1 y 2: a = 0 (o a = 1/k) con argumentos lineales.
  const k = rng.pick([2, 3, 4, 5, -1, -2, -3]);
  const kx = fmt.coef(k, 'x');
  const kxEx = ex.coef(k, 'x');
  const kinds =
    level === 1
      ? (['exp', 'sen', 'ln2'] as const)
      : (['ln', 'tan', 'raiz', 'pot'] as const);
  const kind = rng.pick(kinds);
  const n = rng.pick([3, 4, 5, -1, -2]);
  type T = { fTex: string; fEx: string; a: number; aTex: string; faTex: string; fpaTex: string; dfTex: string; L: Frac[]; calc: string; calc2: string; fa: number; fpa: number };
  let t: T;
  if (kind === 'exp') {
    t = { fTex: r`e^{${kx}}`, fEx: `e^(${kxEx})`, a: 0, aTex: '0', faTex: '1', fpaTex: `${k}`, dfTex: r`${cf(k)}e^{${kx}}`, L: [F(k), F(1)], calc: r`f(0) = e^{0} = 1`, calc2: r`f'(0) = ${cf(k)}e^{0} = ${k}`, fa: 1, fpa: k };
  } else if (kind === 'sen') {
    t = { fTex: r`\sen\left(${kx}\right)`, fEx: `sin(${kxEx})`, a: 0, aTex: '0', faTex: '0', fpaTex: `${k}`, dfTex: r`${cf(k)}\cos\left(${kx}\right)`, L: [F(k), F(0)], calc: r`f(0) = \sen 0 = 0`, calc2: r`f'(0) = ${cf(k)}\cos 0 = ${k}`, fa: 0, fpa: k };
  } else if (kind === 'ln2') {
    // ln(kx) en a = 1/k  (k > 0)
    const kk = rng.pick([2, 3, 4, 5]);
    t = { fTex: r`\ln\left(${kk}x\right)`, fEx: `ln(${kk}x)`, a: 1 / kk, aTex: fmt.frac(1, kk), faTex: '0', fpaTex: `${kk}`, dfTex: r`\frac{1}{x}`, L: [F(kk), F(-1)], calc: r`f\!\left(${fmt.frac(1, kk)}\right) = \ln\left(${kk}\cdot ${fmt.frac(1, kk)}\right) = \ln 1 = 0`, calc2: r`f'\!\left(${fmt.frac(1, kk)}\right) = \frac{1}{1/${kk}} = ${kk}`, fa: 0, fpa: kk };
  } else if (kind === 'ln') {
    t = { fTex: r`\ln\left(${fmt.terms([[1, ''], [k, 'x']])}\right)`, fEx: `ln(${ex.terms([[1, ''], [k, 'x']])})`, a: 0, aTex: '0', faTex: '0', fpaTex: `${k}`, dfTex: r`\frac{${k}}{${fmt.terms([[1, ''], [k, 'x']])}}`, L: [F(k), F(0)], calc: r`f(0) = \ln 1 = 0`, calc2: r`f'(0) = \frac{${k}}{1 + 0} = ${k}`, fa: 0, fpa: k };
  } else if (kind === 'tan') {
    t = { fTex: r`\tan\left(${kx}\right)`, fEx: `tan(${kxEx})`, a: 0, aTex: '0', faTex: '0', fpaTex: `${k}`, dfTex: r`${cf(k)}\sec^{2}\left(${kx}\right)`, L: [F(k), F(0)], calc: r`f(0) = \tan 0 = 0`, calc2: r`f'(0) = ${cf(k)}\sec^{2} 0 = ${k}`, fa: 0, fpa: k };
  } else if (kind === 'raiz') {
    t = { fTex: r`\sqrt{${fmt.terms([[1, ''], [k, 'x']])}}`, fEx: `sqrt(${ex.terms([[1, ''], [k, 'x']])})`, a: 0, aTex: '0', faTex: '1', fpaTex: fmt.frac(k, 2), dfTex: r`\frac{${k}}{2\sqrt{${fmt.terms([[1, ''], [k, 'x']])}}}`, L: [F(k, 2), F(1)], calc: r`f(0) = \sqrt{1} = 1`, calc2: r`f'(0) = \frac{${k}}{2\sqrt{1}} = ${fmt.frac(k, 2)}`, fa: 1, fpa: k / 2 };
  } else {
    const base = fmt.terms([[1, ''], [k, 'x']]);
    t = { fTex: r`(${base})^{${n}}`, fEx: `(${ex.terms([[1, ''], [k, 'x']])})^(${n})`, a: 0, aTex: '0', faTex: '1', fpaTex: `${n * k}`, dfTex: r`${n * k}(${base})^{${n - 1}}`, L: [F(n * k), F(1)], calc: r`f(0) = 1^{${n}} = 1`, calc2: r`f'(0) = ${n * k}(1)^{${n - 1}} = ${n * k}`, fa: 1, fpa: n * k };
  }
  const Lx = line(t.L[0], t.L[1]);
  const aShow = t.aTex;
  const oracleAt = { x: t.a };
  return {
    variant: 'funciones-trascendentes',
    statement: r`Halla la linealización $L(x)$ de $f(x) = ${t.fTex}$ en $a = ${aShow}$.`,
    answer: ans.expr(Lx.ex),
    oracle: { kind: 'tangent', f: t.fEx, at: oracleAt },
    seconds: level === 1 ? 80 : 110,
    hints: [r`Usa $L(x) = f(a) + f'(a)(x - a)$ con $a = ${aShow}$.`, r`Para derivar usa la regla de la cadena: la derivada de la función exterior (evaluada en lo de adentro) por la derivada de lo de adentro.`],
    solution: [
      step(r`La linealización es $L(x) = f(a) + f'(a)(x - a)$ con $a = ${aShow}$.`),
      step(r`Calcula $f(a)$.`, t.calc, { prompt: r`¿Cuánto vale $f(a)$?`, answer: ans.num(t.fa) }),
      step(r`Deriva $f$ con la regla de la cadena.`, r`f'(x) = ${t.dfTex}`),
      step(r`Evalúa la derivada en $a$.`, t.calc2, { prompt: r`¿Cuánto vale $f'(a)$?`, answer: ans.frac(F(Math.round(t.fpa * 2), 2)) }),
      step(r`Sustituye y simplifica.`, kind === 'ln2' ? r`L(x) = 0 + ${t.fpaTex}\left(x - ${t.aTex}\right) = ${Lx.tex}` : r`L(x) = ${t.faTex} + ${t.fpaTex.startsWith("-") ? `(${t.fpaTex})` : t.fpaTex}\,(x - 0) = ${Lx.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: aproximar un valor                                             */
/* -------------------------------------------------------------------------- */

function aproximarValor(rng: Rng, level: Level): Problem {
  type K = { fTex: string; fEx: string; a: Frac; N: Frac; fa: Frac; fpa: Frac; target: string; dfTex: string; faCalc: string; fpaCalc: string };
  const mk = (rngK: Rng): K => {
    const choices = level === 1 ? ['raiz'] : level === 2 ? ['raiz', 'cubica', 'inverso'] : ['raiz-dec', 'cubo', 'pot', 'exp'];
    const kind = rngK.pick(choices);
    if (kind === 'raiz') {
      const s = rngK.int(level === 1 ? 2 : 3, 12); // con s ≥ 3 el valor a aproximar nunca es un cuadrado perfecto
      const a = s * s;
      const d = rngK.pick(level === 1 ? [-1, 1, 2] : [-3, -2, -1, 1, 2, 3]);
      return {
        fTex: r`\sqrt{x}`, fEx: 'sqrt(x)', a: F(a), N: F(a + d), fa: F(s), fpa: F(1, 2 * s), target: r`\sqrt{${a + d}}`,
        dfTex: r`\frac{1}{2\sqrt{x}}`,
        faCalc: r`f(${a}) = \sqrt{${a}} = ${s}`, fpaCalc: r`f'(${a}) = \frac{1}{2\sqrt{${a}}} = \frac{1}{${2 * s}}`,
      };
    }
    if (kind === 'cubica') {
      const c = rngK.int(2, 5);
      const a = c ** 3;
      const d = rngK.pick([-2, -1, 1, 2]);
      return {
        fTex: r`\sqrt[3]{x}`, fEx: 'root(3, x)', a: F(a), N: F(a + d), fa: F(c), fpa: F(1, 3 * c * c), target: r`\sqrt[3]{${a + d}}`,
        dfTex: r`\frac{1}{3\sqrt[3]{x^{2}}}`,
        faCalc: r`f(${a}) = \sqrt[3]{${a}} = ${c}`, fpaCalc: r`f'(${a}) = \frac{1}{3\sqrt[3]{${a}^{2}}} = \frac{1}{${3 * c * c}}`,
      };
    }
    if (kind === 'inverso') {
      const a = rngK.int(2, 10);
      const d = rngK.pick([-0.2, -0.1, 0.1, 0.2]);
      return {
        fTex: r`\frac{1}{x}`, fEx: '1/x', a: F(a), N: Frac.from(a + d), fa: F(1, a), fpa: F(-1, a * a), target: r`\frac{1}{${fmt.num(a + d)}}`,
        dfTex: r`-\frac{1}{x^{2}}`,
        faCalc: r`f(${a}) = \frac{1}{${a}}`, fpaCalc: r`f'(${a}) = -\frac{1}{${a}^{2}} = -\frac{1}{${a * a}}`,
      };
    }
    if (kind === 'raiz-dec') {
      const s = rngK.pick([4, 5, 6, 7, 8, 10]);
      const a = s * s;
      const d = rngK.pick([-0.4, -0.2, 0.2, 0.4, 0.6]);
      return {
        fTex: r`\sqrt{x}`, fEx: 'sqrt(x)', a: F(a), N: Frac.from(a + d), fa: F(s), fpa: F(1, 2 * s), target: r`\sqrt{${fmt.num(a + d)}}`,
        dfTex: r`\frac{1}{2\sqrt{x}}`,
        faCalc: r`f(${a}) = \sqrt{${a}} = ${s}`, fpaCalc: r`f'(${a}) = \frac{1}{2\sqrt{${a}}} = \frac{1}{${2 * s}}`,
      };
    }
    if (kind === 'cubo') {
      const a = rngK.pick([2, 3, 4, 5, 10]);
      const d = rngK.pick([-0.1, -0.05, 0.05, 0.1, 0.2]);
      return {
        fTex: r`x^{3}`, fEx: 'x^3', a: F(a), N: Frac.from(a + d), fa: F(a ** 3), fpa: F(3 * a * a), target: r`(${fmt.num(a + d)})^{3}`,
        dfTex: r`3x^{2}`,
        faCalc: r`f(${a}) = ${a}^{3} = ${a ** 3}`, fpaCalc: r`f'(${a}) = 3(${a})^{2} = ${3 * a * a}`,
      };
    }
    if (kind === 'pot') {
      const n = rngK.int(4, 10);
      const d = rngK.pick([-0.03, -0.02, -0.01, 0.01, 0.02, 0.03]);
      return {
        fTex: r`x^{${n}}`, fEx: `x^${n}`, a: F(1), N: Frac.from(1 + d), fa: F(1), fpa: F(n), target: r`(${fmt.num(1 + d)})^{${n}}`,
        dfTex: r`${n}x^{${n - 1}}`,
        faCalc: r`f(1) = 1^{${n}} = 1`, fpaCalc: r`f'(1) = ${n}(1)^{${n - 1}} = ${n}`,
      };
    }
    const d = rngK.pick([-0.1, -0.05, 0.05, 0.1, 0.2]);
    return {
      fTex: r`e^{x}`, fEx: 'e^x', a: F(0), N: Frac.from(d), fa: F(1), fpa: F(1), target: r`e^{${fmt.num(d)}}`,
      dfTex: r`e^{x}`,
      faCalc: r`f(0) = e^{0} = 1`, fpaCalc: r`f'(0) = e^{0} = 1`,
    };
  };
  const g = mk(rng);
  const dx = g.N.sub(g.a);
  const val = g.fa.add(g.fpa.mul(dx));
  const aNum = g.a.toNumber();
  const Nnum = g.N.toNumber();
  const dp = 4;
  const rounded = dec(val.toNumber(), dp);
  const frontNote = r`Usa la linealización de $f(x) = ${g.fTex}$ en $a = ${fmt.num(g.a)}$ para aproximar $${g.target}$. Redondea a ${dp === 4 ? 'cuatro' : 'tres'} decimales.`;
  return {
    variant: 'aproximar-valor',
    statement: frontNote,
    answer: ans.rounded(val.toNumber(), dp),
    oracle: { kind: 'value', expr: `(${g.fa.toExpr()}) + (${g.fpa.toExpr()})*((${Nnum}) - (${aNum}))` },
    calc: true,
    seconds: level === 1 ? 100 : level === 2 ? 130 : 160,
    hints: [r`Con $L(x) = f(a) + f'(a)(x - a)$ y $x = ${fmt.num(g.N)}$, calcula $L(${fmt.num(g.N)})$.`, r`No uses la calculadora para la raíz, la potencia o la exponencial original: usa la fórmula de la linealización.`],
    solution: [
      step(r`Identifica la función $f(x) = ${g.fTex}$, el punto $a = ${fmt.num(g.a)}$ y el valor que quieres aproximar: $x = ${fmt.num(g.N)}$.`),
      step(r`Calcula $f(a)$ y $f'(a)$.`, `${g.faCalc}, \\qquad ${g.fpaCalc}`, { prompt: r`¿Cuánto vale $f'(${fmt.num(g.a)})$?`, answer: ans.rounded(g.fpa.toNumber(), 6) }),
      step(r`Escribe la linealización con esos valores.`, r`L(x) = ${fmt.num(g.fa)} + ${fmt.paren(g.fpa)}\,(${xMinus(fmt.num(g.a))})`),
      step(r`Evalúa $L$ en $x = ${fmt.num(g.N)}$: aproxima $${g.target}$.`, r`${g.target} \approx L(${fmt.num(g.N)}) = ${fmt.num(g.fa)} + ${fmt.paren(g.fpa)}\,(${fmt.num(dx)}) \approx ${fmt.dec(rounded, dp)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: aproximar a partir de datos (valor y derivada, o tangente)     */
/* -------------------------------------------------------------------------- */

const CONTEXTOS = [
  { f: 'C', who: 'El costo, en miles de pesos, de producir $x$ toneladas de un producto es $C(x)$', u: 'miles de pesos', pre: 'estima el costo de producir', unit: 't' },
  { f: 'T', who: 'La temperatura, en °C, de un horno $x$ minutos después de encenderlo es $T(x)$', u: '°C', pre: 'estima la temperatura a los', unit: 'min' },
  { f: 'N', who: 'El número de bacterias (en miles) de un cultivo $x$ horas después de iniciado es $N(x)$', u: 'miles de bacterias', pre: 'estima el número de bacterias a las', unit: 'h' },
  { f: 'P', who: 'La presión, en kPa, de un gas a $x$ litros es $P(x)$', u: 'kPa', pre: 'estima la presión con', unit: 'L' },
] as const;

function desdeDatos(rng: Rng, level: Level): Problem {
  const mode: 'puntual' | 'tangente' | 'contexto' = level === 1 ? 'puntual' : level === 2 ? rng.pick(['puntual', 'tangente']) : rng.pick(['contexto', 'tangente', 'contexto']);

  if (mode === 'tangente') {
    const m = rng.pick([2, 3, 4, 5, -2, -3, 0.5, -0.5, 1.5]);
    const b = rng.int(-9, 9);
    const a = rng.int(1, 6);
    const d = rng.pick([0.1, 0.2, -0.1, -0.2, 0.05, -0.05]);
    const x = dec(a + d, 2);
    const val = dec(m * x + b, 4);
    const lineTex = fmt.terms([[m, 'x'], [b, '']]);
    return {
      variant: 'desde-datos',
      statement: r`La recta tangente a la gráfica de una función derivable $f$ en $x = ${a}$ es $y = ${lineTex}$. Usa la linealización de $f$ en $a = ${a}$ para aproximar $f(${fmt.num(x)})$.`,
      answer: ans.num(val),
      oracle: { kind: 'value', expr: `${m}*${x} + ${b}` },
      calc: true,
      seconds: 90,
      hints: [r`La linealización de $f$ en $a$ **es** la recta tangente en $a$: $L(x) = ${lineTex}$.`, r`Evalúa esa recta en $x = ${fmt.num(x)}$.`],
      solution: [
        step(r`La linealización de $f$ en $a = ${a}$ es la ecuación de la recta tangente en ese punto.`, r`L(x) = ${lineTex}`),
        step(r`Como $${fmt.num(x)}$ está cerca de $${a}$, $f(${fmt.num(x)}) \approx L(${fmt.num(x)})$. Sustituye $x = ${fmt.num(x)}$.`, r`L(${fmt.num(x)}) = ${fmt.num(m)}(${fmt.num(x)}) ${fmt.signed(b)}`, {
          prompt: r`¿Cuánto vale $${fmt.num(m)}\cdot ${fmt.paren(x)}$?`,
          answer: ans.num(dec(m * x, 4)),
        }),
        step(r`Suma y obtén la aproximación.`, r`f(${fmt.num(x)}) \approx ${fmt.num(val)}`),
      ],
    };
  }

  if (mode === 'contexto') {
    const c = rng.pick(CONTEXTOS);
    const a = rng.pick([10, 20, 25, 40, 50, 100]);
    const A = rng.int(20, 200);
    const B = rng.pick([-3, -2, 1.5, 2, 2.5, 3, 4, 0.8, -0.5]);
    const d = rng.pick([1, 2, 3, -1, -2, 0.5, -0.5]);
    const x = a + d;
    const val = dec(A + B * d, 4);
    return {
      variant: 'desde-datos',
      statement: r`${c.who}. Se sabe que $${c.f}(${a}) = ${A}$ y que $${c.f}'(${a}) = ${fmt.num(B)}$ (en ${c.u} por ${c.unit}). Usa la linealización para estimar $${c.f}(${fmt.num(x)})$. Da el resultado en ${c.u}.`,
      answer: ans.num(val, { unit: c.u }),
      oracle: { kind: 'value', expr: `${A} + (${B})*(${x} - ${a})` },
      calc: true,
      seconds: 110,
      hints: [r`La linealización es $L(x) = ${c.f}(${a}) + ${c.f}'(${a})(x - ${a})$.`, r`Evalúa $L(${fmt.num(x)})$: el cambio en $x$ es $${fmt.num(d)}$.`],
      solution: [
        step(r`Escribe la linealización de $${c.f}$ en $a = ${a}$ con los datos del enunciado.`, r`L(x) = ${A} + ${fmt.paren(B)}\,(x - ${a})`),
        step(r`Calcula el cambio en $x$: de $${a}$ a $${fmt.num(x)}$.`, r`\Delta x = ${fmt.num(x)} - ${a} = ${fmt.num(d)}`, { prompt: r`¿Cuánto vale $x - a$?`, answer: ans.num(d) }),
        step(r`Evalúa $L(${fmt.num(x)})$: el valor inicial más la derivada por el cambio.`, r`L(${fmt.num(x)}) = ${A} + ${fmt.paren(B)}\,(${fmt.paren(d)}) = ${fmt.num(val)}`),
        step(r`Estimación: $${c.f}(${fmt.num(x)}) \approx ${fmt.num(val)}$ ${c.u}. Es una aproximación, válida porque el cambio en $x$ es pequeño.`),
      ],
    };
  }

  // 'puntual': f(a) y f'(a) dados.
  const a = rng.int(1, 8);
  const A = rng.int(-8, 12);
  const B = level === 1 ? rng.pick([2, 3, 4, 5, -2, -3]) : rng.pick([2, 3, -4, 5, -3, 1.5, -2.5]);
  const d = rng.pick([0.1, 0.2, 0.5, -0.1, -0.2, -0.5, 0.01, -0.02].filter((q) => (level === 1 ? q > 0 && q >= 0.1 : true)));
  const x = dec(a + d, 2);
  const val = dec(A + B * d, 4);
  return {
    variant: 'desde-datos',
    statement: r`Una función derivable $f$ cumple $f(${a}) = ${A}$ y $f'(${a}) = ${fmt.num(B)}$. Usa la linealización de $f$ en $a = ${a}$ para aproximar $f(${fmt.num(x)})$.`,
    answer: ans.num(val),
    oracle: { kind: 'value', expr: `${A} + (${B})*(${x} - ${a})` },
    seconds: 70,
    hints: [r`La linealización es $L(x) = f(${a}) + f'(${a})(x - ${a})$.`, r`Evalúa $L(${fmt.num(x)})$.`],
    solution: [
      step(r`Escribe la linealización de $f$ en $a = ${a}$ con los datos.`, r`L(x) = ${A} + ${fmt.paren(B)}\,(x - ${a})`),
      step(r`Como $${fmt.num(x)}$ está cerca de $${a}$, $f(${fmt.num(x)}) \approx L(${fmt.num(x)})$. Calcula $x - a$.`, r`x - a = ${fmt.num(x)} - ${a} = ${fmt.num(d)}`, { prompt: r`¿Cuánto vale $x - a$?`, answer: ans.num(d) }),
      step(r`Sustituye en $L$.`, r`L(${fmt.num(x)}) = ${A} + ${fmt.paren(B)}\,(${fmt.paren(d)}) = ${fmt.num(val)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/linealizacion',

  lesson: {
    intro: r`Si haces zoom sobre la gráfica de una función derivable, cerca de un punto se ve casi como una recta: su recta tangente. La **linealización** de $f$ en $a$ es esa recta, $L(x) = f(a) + f'(a)(x - a)$, y sirve para **aproximar** valores difíciles de calcular a mano, como $\sqrt{26}$, usando valores fáciles como $\sqrt{25}$. Funciona bien cuando $x$ está cerca de $a$.`,

    visual: {
      text: r`La curva \azul{azul} es $\azul{f(x) = \sqrt{x}}$ y la recta \rojo{roja} es su tangente en el punto \verde{$(4, 2)$}: $\rojo{L(x) = 2 + \frac{1}{4}(x - 4)}$. Cerca de $x = 4$ las dos casi se confunden: en $x = 5$ la curva vale $\sqrt{5} \approx 2.236$ y la recta $2.25$. Al alejarte, la recta se separa de la curva (la tabla lo muestra): la aproximación es buena solo cerca de $a$. Por eso se elige $a$ donde $f(a)$ y $f'(a)$ son fáciles de calcular.`,
      figures: [
        {
          figure: graph({
            x: [0, 9],
            y: [0, 4],
            fns: [
              { expr: 'sqrt(x)', color: 'azul', label: r`f(x) = \sqrt{x}` },
              { expr: '2 + (x - 4)/4', color: 'rojo', label: r`L(x)` },
            ],
            points: [
              { x: 4, y: 2, color: 'verde', label: r`(4, 2)` },
              { x: 5, y: '2.25', color: 'rojo' },
              { x: 5, y: 'sqrt(5)', color: 'azul' },
            ],
            alt: `Curva azul de la raíz cuadrada y su recta tangente roja en el punto cuatro coma dos. Cerca de ese punto la recta y la curva casi coinciden y lejos de él se separan.`,
          }),
          caption: r`La recta \rojo{roja} es la tangente de \azul{$\sqrt{x}$} en \verde{$(4, 2)$}.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$\sqrt{x}$ (real)`, r`$L(x)$ (aprox.)`],
            rows: [
              ['3.9', '1.975', '1.975'],
              ['4.1', '2.025', '2.025'],
              ['5', '2.236', '2.250'],
              ['6', '2.449', '2.500'],
              ['9', '3.000', '3.250'],
            ],
            alt: 'Tabla que compara la raíz cuadrada real con la aproximación lineal en cinco valores; los dos números coinciden cerca de cuatro y se separan al alejarse.',
          }),
          caption: r`Cerca de $a = 4$ el error es mínimo; en $x = 9$ ya es de $0.25$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que te acercas muchísimo a una curva suave, como cuando haces zoom en un mapa. Verás que se parece cada vez más a una línea recta. Esa recta es la tangente, y a la fórmula que la describe se le llama linealización. ' +
        'La receta es esta: toma el valor de la función en el punto de partida, y súmale la derivada en ese punto multiplicada por lo que te alejaste. Es decir: efe de a, más efe prima de a, por equis menos a. ' +
        'Sirve para estimar. Por ejemplo, para la raíz de veintiséis: usas la función raíz cuadrada y el punto veinticinco, donde todo es fácil. La raíz de veinticinco es cinco, la derivada ahí es uno entre diez, y como te alejas una unidad, sumas un décimo. Resultado: cinco punto uno. ' +
        'Recuerda dos cosas. Elige un punto cercano y fácil. Y la aproximación se pierde si te alejas demasiado.',
      mnemonic: 'Empiezo en f de a, avanzo con la pendiente por lo que me alejé.',
      selfTalk: 'Explica en voz alta cómo estimarías la raíz cúbica de veintiocho con una linealización, y por qué elegirías el punto veintisiete.',
    },

    reading: {
      text: r`**Definición.** Si $f$ es derivable en $a$, su **linealización** (o aproximación lineal) en $a$ es la función

$$L(x) = f(a) + f'(a)\,(x - a).$$

Su gráfica es la recta tangente a $y = f(x)$ en $(a, f(a))$. Para $x$ cerca de $a$ se cumple $f(x) \approx L(x)$.

**Procedimiento.**

1. Identifica $f$ y elige $a$ cerca del valor que quieres aproximar y tal que $f(a)$ y $f'(a)$ sean fáciles de calcular.
2. Calcula $f(a)$, deriva $f$ y calcula $f'(a)$.
3. Escribe $L(x) = f(a) + f'(a)(x - a)$ y simplifica.
4. Para aproximar $f(x_0)$, evalúa $L(x_0)$.

**Linealizaciones útiles en $a = 0$.**

- $e^{x} \approx 1 + x$ &nbsp; · &nbsp; $\sen x \approx x$ &nbsp; · &nbsp; $\tan x \approx x$ &nbsp; · &nbsp; $\ln(1 + x) \approx x$
- $(1 + x)^{n} \approx 1 + nx$ &nbsp; · &nbsp; $\sqrt{1 + x} \approx 1 + \frac{x}{2}$

**Notas.**

- La aproximación mejora cuanto más cerca esté $x$ de $a$. No hay garantía lejos de $a$.
- En $\sen x \approx x$ el ángulo debe estar en **radianes**.
- Debe existir $f'(a)$: la linealización no está definida donde $f$ no es derivable.`,
      terms: [
        { term: 'Linealización', def: r`La función lineal $L(x) = f(a) + f'(a)(x - a)$, cuya gráfica es la recta tangente en $a$.` },
        { term: 'Aproximación lineal', def: r`Usar $L(x)$ en lugar de $f(x)$ para $x$ cerca de $a$.` },
        { term: 'Recta tangente', def: r`Recta que toca la gráfica en $(a, f(a))$ con pendiente $f'(a)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Aproximarás $\sqrt{a + 1}$ con la linealización de $\sqrt{x}$ en $a$. Mueve el deslizador $a$ y observa la tangente (roja) y las lecturas. 1) **Predice**: ¿con $a = 1$ o con $a = 9$ será mejor la aproximación de $\sqrt{a + 1}$? 2) Comprueba tu predicción comparando el **error** en cada caso. 3) Encuentra el valor de $a$ en que el error es menor que $0.005$. ¿Qué tiene en común con la curva en ese punto? (Pista: qué tan curvada está.)`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 1, max: 9, step: 1, value: 4 }],
        graph: graph({
          x: [0, 12],
          y: [0, 4.5],
          fns: [
            { expr: 'sqrt(x)', color: 'azul' },
            { expr: 'sqrt(a) + (x - a)/(2*sqrt(a))', color: 'rojo' },
          ],
          points: [
            { x: 'a', y: 'sqrt(a)', color: 'verde' },
            { x: 'a + 1', y: 'sqrt(a + 1)', color: 'azul' },
          ],
          alt: `Curva azul de la raíz cuadrada y su recta tangente roja en el punto verde de abscisa a; el deslizador mueve ese punto de tangencia.`,
        }),
        readouts: [
          { label: r`Valor real $\sqrt{a + 1}$`, expr: 'sqrt(a + 1)', decimals: 4 },
          { label: r`Aproximación $L(a + 1)$`, expr: 'sqrt(a) + 1/(2*sqrt(a))', decimals: 4 },
          { label: r`Error (aprox. − real)`, expr: 'sqrt(a) + 1/(2*sqrt(a)) - sqrt(a + 1)', decimals: 4 },
        ],
        prompt: r`La recta \rojo{roja} siempre toca a la curva \azul{azul} en el punto \verde{verde}. Mira cómo cambia el error al mover $a$.`,
      },
    },

    formulas: [
      r`L(x) = f(a) + f'(a)\,(x - a)`,
      r`f(x) \approx L(x) \quad (x \text{ cerca de } a)`,
      r`e^{x} \approx 1 + x,\quad \sen x \approx x,\quad \ln(1 + x) \approx x`,
      r`(1 + x)^{n} \approx 1 + nx`,
    ],

    mistakes: [
      {
        wrong: r`$L(x) = f'(a)\,(x - a)$`,
        right: r`$L(x) = f(a) + f'(a)\,(x - a)$`,
        why: r`Falta el punto de partida $f(a)$. Sin él obtienes una recta que pasa por $(a, 0)$, no por $(a, f(a))$. Piensa: en $x = a$ la linealización debe valer $f(a)$.`,
      },
      {
        wrong: r`$L(x) = f(a) + f'(x)\,(x - a)$`,
        right: r`$L(x) = f(a) + f'(a)\,(x - a)$`,
        why: r`La pendiente de la recta tangente es un **número**, $f'(a)$, no una función de $x$. Evalúa la derivada en $a$ antes de armar la fórmula.`,
      },
      {
        wrong: r`Aproximar $\sqrt{50}$ con la linealización de $\sqrt{x}$ en $a = 4$ porque $\sqrt{4} = 2$ es fácil.`,
        right: r`Usar $a = 49$, que está cerca de $50$.`,
        why: r`La aproximación solo es buena cerca de $a$. Elige el punto más cercano en el que $f(a)$ y $f'(a)$ se calculen sin calculadora.`,
      },
    ],

    realWorld: r`Los físicos usan $\sen\theta \approx \theta$ para estudiar el péndulo con ángulos pequeños, y los ingenieros reemplazan funciones complicadas por rectas para que sus cálculos y simulaciones sean rápidos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'funciones-trascendentes':
        return trascendentes(rng, level);
      case 'aproximar-valor':
        return aproximarValor(rng, level);
      case 'desde-datos':
        return desdeDatos(rng, level);
      default:
        return hallarL(rng, level);
    }
  },
});
