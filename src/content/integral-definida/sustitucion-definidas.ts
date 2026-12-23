/**
 * Sustitución en integrales definidas (cambiando los límites) y simetría de funciones pares e impares.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, evaluate, nIntegrate } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  Inn, P, PI, T, antiTex, barTex, cAnswer, cEx, cIsRational, cParen, cTex, cValue, definite, evalAnti, fr, indefTex, integrand, intTex,
  ptEx, ptNum, ptTex, termsEx, termsTex, type Const, type Inner, type Outer, type Pt, type Term,
} from './_integral-definida-b';

const VARIANTS = ['potencia', 'funciones', 'simetria', 'reconocer-simetria'] as const;
type Variant = (typeof VARIANTS)[number];

const powO = (n: number | Frac): Outer => ({ kind: 'pow', n: n instanceof Frac ? n : fr(n) });

/* -------------------------------------------------------------------------- */
/*  Sustitución con cambio de límites                                          */
/* -------------------------------------------------------------------------- */

interface SubCase {
  inner: Inner;
  outer: Outer;
  A: number;
  a: Pt;
  b: Pt;
}

/** Término de f en u con coeficiente k, para evaluar con `definite`. */
function outerTerm(o: Outer, k: Frac): Term {
  if (o.kind === 'pow') return T.pow(k, o.n);
  return T.of(o.kind, k);
}

/** Texto de f(u) como integrando (sin coeficiente). */
function fOfU(o: Outer): string {
  switch (o.kind) {
    case 'pow':
      return termsTex([T.pow(1, o.n)], 'u');
    case 'sin':
      return r`\sen u`;
    case 'cos':
      return r`\cos u`;
    case 'exp':
      return 'e^{u}';
    case 'sec2':
      return r`\sec^{2} u`;
  }
}

function buildSub(rng: Rng, c: SubCase, variant: Variant, level: Level): Problem | null {
  const { inner, outer, A, a, b } = c;
  const k = fr(A).div(inner.lambda);
  let uA: Pt;
  let uB: Pt;
  let val: Const;
  try {
    uA = inner.map!(a);
    uB = inner.map!(b);
    val = definite([outerTerm(outer, k)], uA, uB);
  } catch {
    return null;
  }
  if (cValue(val) === 0 || Math.abs(cValue(val)) > 400) return null;
  if (Math.abs(ptNum(uA) - ptNum(uB)) < 1e-9) return null;
  const f = integrand(inner, outer, A);
  const aT = ptTex(a);
  const bT = ptTex(b);
  const uAT = ptTex(uA);
  const uBT = ptTex(uB);
  const I = intTex(aT, bT, f.tex);
  const fu = fOfU(outer);
  const term = outerTerm(outer, k);
  const Fu = antiTex([term], 'u');
  const Fa = evalAnti([term], uA);
  const Fb = evalAnti([term], uB);
  const inURhs = fmt.coef(k, r`\int_{${uAT}}^{${uBT}} ${fu}\,\dd u`);
  const dxLhs = inner.hNum ? r`${inner.hNum}\,\dd x` : inner.hDen ? r`\frac{\dd x}{${inner.hDen}}` : r`\dd x`;
  const invLam = Frac.ONE.div(inner.lambda);
  const uBAsk = ptTex(uB);
  const solution = [
    step(r`Elige $u$ como la función «de adentro» y calcula su diferencial.`, r`u = ${inner.tex}, \qquad \dd u = ${inner.dTex}\,\dd x`, {
      prompt: r`Si $u = ${inner.tex}$, ¿cuánto vale $\dfrac{\dd u}{\dd x}$?`,
      answer: inner.id === 'lin' ? ans.num(inner.lambda.toNumber()) : ans.expr(inner.dEx),
    }),
    step(
      r`Cambia los límites: evalúa $u = ${inner.tex}$ en cada límite de $x$. Así ya no tendrás que regresar a $x$.`,
      r`x = ${aT} \Rightarrow u = ${uAT}, \qquad x = ${bT} \Rightarrow u = ${uBT}`,
      { prompt: r`¿A qué valor de $u$ corresponde $x = ${bT}$?`, answer: uB.pi ? ans.exact(ptEx(uB)) : ans.frac(uB.v, 1) },
    ),
    step(
      r`Reescribe toda la integral en $u$, con los límites nuevos: $${dxLhs} = ${fmt.coef(invLam, r`\dd u`)}$.`,
      r`${I} = ${inURhs}`,
      { prompt: r`¿Qué número multiplica a la integral en $u$?`, answer: ans.frac(k, 1) },
    ),
    step(
      r`Integra en $u$ y evalúa en los límites nuevos: superior menos inferior.`,
      r`${inURhs} = ${barTex(Fu.startsWith('-') || /[+-]/.test(Fu) ? Fu : Fu, uAT, uBT)} = ${cTex(Fb)} - ${cParen(Fa)} = ${cTex(val)}`,
    ),
  ];

  const traps: { answer: string; message: string }[] = [];
  if (!a.pi) {
    try {
      const wrong = definite([outerTerm(outer, k)], a, b);
      if (Math.abs(cValue(wrong) - cValue(val)) > 1e-9) {
        traps.push({
          answer: cIsRational(wrong) ? wrong.rat.toExpr() : cEx(wrong),
          message: r`Parece que evaluaste la integral en $u$ con los límites de $x$. Al sustituir debes cambiar los límites: $u = ${inner.tex}$ en cada extremo.`,
        });
      }
    } catch {
      /* sin trampa */
    }
  }
  return {
    variant,
    statement: rng.pick([
      r`Evalúa $${I}$ con una sustitución, cambiando los límites de integración.`,
      r`Calcula $${I}$.`,
      r`Usa el cambio de variable adecuado para evaluar $${I}$.`,
    ]),
    answer: cAnswer(val),
    oracle: { kind: 'integral', f: f.ex, a: a.pi ? ptEx(a) : ptNum(a), b: b.pi ? ptEx(b) : ptNum(b) },
    seconds: level === 1 ? 100 : level === 2 ? 150 : 200,
    hints: [
      r`Prueba con $u = ${inner.tex}$, cuyo diferencial es $\dd u = ${inner.dTex}\,\dd x$. Al cambiar de variable cambian también los límites: calcula $u$ en $x = ${aT}$ y en $x = ${bT}$.`,
      r`Con los límites nuevos no regreses a $x$: evalúa directamente la antiderivada en $u$ (superior menos inferior).`,
    ],
    solution,
    traps,
  };
}

function potencia(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    let inner: Inner;
    let outer: Outer;
    let a: Pt;
    let b: Pt;
    const lo = rng.int(0, 1);
    if (level === 1) {
      const kind = rng.pick(['sq', 'cu', 'lin']);
      inner = kind === 'sq' ? Inn.sq(rng.int(1, 5)) : kind === 'cu' ? Inn.cu(rng.int(1, 4)) : Inn.lin(rng.pick([2, 3, 4]), rng.int(1, 3));
      outer = powO(rng.pick([2, 3]));
      a = P(0);
      b = P(rng.int(1, 2));
    } else if (level === 2) {
      const kind = rng.pick(['sq', 'cu', 'lin', 'negsq', 'trig', 'trig', 'raiz']);
      if (kind === 'trig') {
        inner = rng.bool() ? Inn.sinx() : Inn.cosx();
        outer = powO(rng.pick([2, 3, 4]));
        [a, b] = rng.pick([[PI(0), PI(1, 2)], [PI(0), PI(1)], [PI(1, 2), PI(1)]]) as [Pt, Pt];
      } else if (kind === 'raiz') {
        // u = ax + b entre cuadrados perfectos
        const ux = rng.pickN([1, 4, 9, 16, 25], 2).sort((x, y) => x - y);
        const slope = rng.pick([2, 3, 4, 5]);
        const x0 = rng.int(0, 2);
        const x1 = x0 + rng.int(1, 3);
        inner = Inn.lin(slope, ux[0]! - slope * x0);
        if (inner.map!(P(x1)).v.toNumber() !== ux[1]) continue;
        outer = powO(fr(1, 2));
        [a, b] = [P(x0), P(x1)];
      } else {
        inner = kind === 'sq' ? Inn.sq(rng.intNZ(-3, 5)) : kind === 'cu' ? Inn.cu(rng.intNZ(-3, 4)) : kind === 'negsq' ? Inn.negsq(rng.int(5, 12)) : Inn.lin(rng.pick([-3, -2, 2, 3, 4, 5]), rng.intNZ(-5, 5));
        outer = powO(rng.pick([2, 3, 4]));
        a = P(lo);
        b = P(lo + rng.int(1, 2));
        if (kind === 'lin') a = P(rng.int(-2, 1));
        if (kind === 'lin') b = P((a.v.n as number) + rng.int(1, 3));
      }
    } else {
      const kind = rng.pick(['neg', 'raiz-sq', 'raiz-lin', 'qu', 'neg-lin', 'trig-neg']);
      if (kind === 'neg') {
        inner = Inn.sq(rng.int(1, 4));
        outer = powO(rng.pick([-2, -3]));
        a = P(0);
        b = P(rng.int(1, 3));
      } else if (kind === 'raiz-sq') {
        const triple = rng.pick([[0, 3, 16], [0, 4, 9], [3, 5, -9], [4, 5, -16]]) as [number, number, number];
        inner = Inn.sq(triple[2]);
        outer = powO(rng.pick([fr(1, 2), fr(3, 2)]));
        [a, b] = [P(triple[0]), P(triple[1])];
      } else if (kind === 'raiz-lin') {
        const ux = rng.pickN([1, 4, 9, 16, 25], 2).sort((x, y) => x - y);
        const slope = rng.pick([-3, -2, 2, 3, 4]);
        const x0 = rng.int(-1, 2);
        const x1 = x0 + rng.int(1, 3);
        const u0 = slope > 0 ? ux[0]! : ux[1]!;
        inner = Inn.lin(slope, u0 - slope * x0);
        const got = inner.map!(P(x1)).v.toNumber();
        if (got !== (slope > 0 ? ux[1] : ux[0])) continue;
        outer = powO(rng.pick([fr(1, 2), fr(3, 2)]));
        [a, b] = [P(x0), P(x1)];
      } else if (kind === 'qu') {
        inner = Inn.qu(rng.intNZ(-3, 4));
        outer = powO(rng.pick([2, 3]));
        a = P(0);
        b = P(rng.int(1, 2));
      } else if (kind === 'neg-lin') {
        const slope = rng.pick([2, 3, 4, 5]);
        const x0 = rng.int(0, 2);
        const x1 = x0 + rng.int(1, 3);
        inner = Inn.lin(slope, rng.int(1, 4));
        outer = powO(rng.pick([-2, -3]));
        [a, b] = [P(x0), P(x1)];
      } else {
        inner = Inn.cosx();
        outer = powO(rng.pick([2, 3, 4]));
        [a, b] = rng.pick([[PI(0), PI(1, 2)], [PI(0), PI(1)], [PI(1, 2), PI(1)]]) as [Pt, Pt];
        inner = rng.bool() ? inner : Inn.sinx();
      }
    }
    const A = level === 1 ? rng.pick([1, 2, 3]) : rng.pick([1, 2, 3, 4, 5, 6]);
    const Afin = inner.lambda.isInt() && Math.abs(inner.lambda.n) > 1 && rng.bool(0.6) ? Math.abs(inner.lambda.n) * rng.int(1, 2) : A;
    const p = buildSub(rng, { inner, outer, A: Afin * (level === 3 && rng.bool(0.25) ? -1 : 1), a, b }, 'potencia', level);
    if (p) return p;
  }
  throw new Error('potencia: sin ejercicio válido');
}

function funciones(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    let inner: Inner;
    let outer: Outer;
    let a: Pt;
    let b: Pt;
    const family = level === 1 ? 'exp-poli' : rng.pick(level === 2 ? ['exp-poli', 'trig-lin', 'trig-lin'] : ['exp-poli', 'trig-lin', 'sec-lin', 'exp-trig', 'exp-trig']);
    if (family === 'exp-poli') {
      const kind = level === 1 ? rng.pick(['sq', 'cu']) : rng.pick(['sq', 'cu', 'negsq', 'lin']);
      inner = kind === 'sq' ? Inn.sq(level === 1 ? 0 : rng.int(-2, 2)) : kind === 'cu' ? Inn.cu(0) : kind === 'negsq' ? Inn.negsq(rng.int(0, 3)) : Inn.lin(rng.pick([2, 3, -2]), rng.int(-2, 2));
      outer = { kind: 'exp' };
      a = P(kind === 'lin' ? rng.int(-1, 1) : 0);
      b = P(a.v.n + rng.int(1, 2));
      if (kind === 'negsq' && a.v.n === 0 && b.v.n > 2) continue;
    } else if (family === 'trig-lin') {
      const slope = rng.pick([2, 3, 4]);
      inner = Inn.lin(slope, 0);
      outer = { kind: rng.pick(['sin', 'cos'] as const) };
      const us = rng.pick([[0, 1, 2], [0, 1, 1], [1, 1, 2], [0, 2, 1]] as const); // (u0, u1) en múltiplos de π/2 (u0/2·π)
      const u0 = us[0];
      const u1 = u0 + (us[1] === us[2] ? us[1] : us[1] + (us[2] - 1));
      void u1;
      const pair = rng.pick([[0, 1], [0, 2], [1, 2], [0, 3], [1, 3]]) as [number, number];
      a = PI(pair[0], 2 * slope);
      b = PI(pair[1], 2 * slope);
    } else if (family === 'sec-lin') {
      const slope = rng.pick([2, 3, 4]);
      inner = Inn.lin(slope, 0);
      outer = { kind: 'sec2' };
      [a, b] = rng.pick([[PI(0), PI(1, 4 * slope)], [PI(-1, 4 * slope), PI(1, 4 * slope)]]) as [Pt, Pt];
    } else {
      inner = rng.bool() ? Inn.sinx() : Inn.cosx();
      outer = { kind: 'exp' };
      [a, b] = rng.pick([[PI(0), PI(1, 2)], [PI(0), PI(1)], [PI(1, 2), PI(1)]]) as [Pt, Pt];
    }
    const A = rng.pick(level === 1 ? [1, 2] : [1, 2, 3, 4]);
    const Afin = inner.lambda.isInt() && Math.abs(inner.lambda.n) > 1 && rng.bool(0.6) ? Math.abs(inner.lambda.n) * (level === 1 ? 1 : rng.int(1, 2)) : A;
    const p = buildSub(rng, { inner, outer, A: Afin * (level === 3 && rng.bool(0.25) ? -1 : 1), a, b }, 'funciones', level);
    if (p) return p;
  }
  throw new Error('funciones: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Simetría                                                                   */
/* -------------------------------------------------------------------------- */

function simetria(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const trig = level === 3 && rng.bool(0.4);
    let evens: Term[];
    let odds: Term[];
    let lim: Pt;
    if (trig) {
      evens = [T.of('cos', rng.pick([fr(1), fr(2), fr(3), fr(-2), fr(-1)])), ...(rng.bool() ? [T.pow(rng.intNZ(-3, 4), 0)] : [])];
      odds = [T.of('sin', rng.pick([fr(1), fr(2), fr(3), fr(-2), fr(-3), fr(4)]))];
      lim = rng.pick([PI(1, 2), PI(1)]);
    } else {
      const ce = (): Frac => (level === 3 ? rng.pick([fr(1, 2), fr(3, 2), fr(3), fr(-2), fr(5), fr(-1, 3), fr(6)]) : fr(level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5)));
      const nEven = level === 1 ? 1 : rng.pick([1, 2]);
      const nOdd = level === 1 ? 1 : rng.pick([1, 2]);
      evens = rng.pickN(level === 1 ? [0, 2] : [0, 2, 4], nEven).sort((x, y) => y - x).map((p) => T.pow(ce(), p));
      odds = rng.pickN([1, 3, 5], nOdd).sort((x, y) => y - x).map((p) => T.pow(ce(), p));
      lim = P(rng.int(1, level === 1 ? 2 : 3));
    }
    // Se muestran mezclados: términos impares y pares en orden descendente de grado (o trig primero).
    const terms = trig ? [...odds, ...evens] : [...evens, ...odds].sort((x, y) => (y.p ?? Frac.ZERO).cmp(x.p ?? Frac.ZERO));
    const negLim: Pt = { pi: lim.pi, v: lim.v.neg() };
    const val = definite(terms, negLim, lim);
    const half = definite(evens, P(0).pi === lim.pi ? { pi: lim.pi, v: Frac.ZERO } : lim, lim);
    if (cValue(val) === 0 || Math.abs(cValue(val)) > 500) continue;
    if (level === 3 && !trig && val.rat.isInt()) continue;
    const aT = ptTex({ pi: negLim.pi, v: negLim.v });
    const bT = ptTex(lim);
    const I = intTex(aT, bT, termsTex(terms), terms.length > 1);
    const oddTex = termsTex(odds);
    const evenTex = termsTex(evens);
    const halfI = definite(evens, trig ? PI(0) : P(0), lim);
    void half;
    const evenInt = intTex('0', bT, evenTex, evens.length > 1);
    const oddInt = intTex(aT, bT, oddTex, odds.length > 1);
    return {
      variant: 'simetria',
      statement: r`Evalúa $${I}$ aprovechando la simetría del intervalo.`,
      answer: cAnswer(val),
      oracle: { kind: 'integral', f: termsEx(terms), a: lim.pi ? `-${ptEx(lim)}` : -ptNum(lim), b: lim.pi ? ptEx(lim) : ptNum(lim) },
      seconds: level === 1 ? 70 : level === 2 ? 110 : 160,
      hints: [
        r`El intervalo $[${aT}, ${bT}]$ es simétrico respecto de $0$. Separa el integrando en la parte par (potencias pares, $\cos x$, constantes) y la parte impar (potencias impares, $\sen x$).`,
        r`Para una función impar, $\int_{-a}^{a} f = 0$; para una par, $\int_{-a}^{a} f = 2\int_{0}^{a} f$.`,
      ],
      solution: [
        step(
          r`Clasifica cada término: $f(-x) = f(x)$ es **par**; $f(-x) = -f(x)$ es **impar**. Aquí la parte par es $${evenTex}$ y la parte impar es $${oddTex}$.`,
          r`f(x) = \underbrace{${evenTex}}_{\text{par}} + \underbrace{${oddTex}}_{\text{impar}}`,
        ),
        step(
          r`En un intervalo simétrico $[-a, a]$, la integral de la parte impar es cero: lo que hay de un lado se cancela con lo del otro.`,
          r`${oddInt} = 0`,
          { prompt: r`¿Cuánto vale $${oddInt}$?`, answer: ans.num(0) },
        ),
        step(
          r`La parte par se duplica: $\int_{-a}^{a} f = 2\int_{0}^{a} f$. Calcula la mitad con una antiderivada.`,
          r`${evenInt} = ${barTex(antiTex(evens), '0', bT)} = ${cTex(halfI)}`,
          cIsRational(halfI) ? { prompt: r`¿Cuánto vale $${evenInt}$?`, answer: ans.frac(halfI.rat, 1) } : undefined,
        ),
        step(r`Duplica el resultado de la parte par; la parte impar no aporta nada.`, r`${I} = 2 \cdot ${cParen(halfI)} + 0 = ${cTex(val)}`),
      ],
      traps: [],
    };
  }
  throw new Error('simetria: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Reconocer simetría                                                         */
/* -------------------------------------------------------------------------- */

interface Fn {
  tex: string;
  ex: string;
}
const ODD: Fn[] = [
  { tex: 'x^{3}', ex: 'x^3' },
  { tex: 'x^{5} - 4x', ex: 'x^5 - 4x' },
  { tex: r`x\cos x`, ex: 'x*cos(x)' },
  { tex: r`\sen x + x^{3}`, ex: 'sin(x) + x^3' },
  { tex: r`\frac{x}{1 + x^{2}}`, ex: 'x/(1 + x^2)' },
  { tex: r`x^{3}\cos x`, ex: 'x^3*cos(x)' },
  { tex: r`x\,e^{x^{2}}`, ex: 'x*e^(x^2)' },
];
const EVEN: Fn[] = [
  { tex: 'x^{2}', ex: 'x^2' },
  { tex: 'x^{4} + 3', ex: 'x^4 + 3' },
  { tex: r`\cos x`, ex: 'cos(x)' },
  { tex: r`\frac{1}{1 + x^{2}}`, ex: '1/(1 + x^2)' },
  { tex: r`x\sen x`, ex: 'x*sin(x)' },
  { tex: r`x^{2}e^{x^{2}}`, ex: 'x^2*e^(x^2)' },
];
const num = (f: Fn, a: number, b: number): number => nIntegrate((x) => evaluate(f.ex, { x }), a, b);

function reconocerSimetria(rng: Rng, level: Level): Problem {
  const oddPool = level === 1 ? ODD.slice(0, 4) : ODD;
  const evenPool = level === 1 ? EVEN.slice(0, 3) : EVEN;
  for (let i = 0; i < 100; i++) {
    const a = rng.int(1, 3);
    const [fo, fo2, fo3] = rng.pickN(oddPool, 3);
    const [fe] = rng.pickN(evenPool, 1);
    const b = a + rng.int(1, 2);
    const D1 = { f: fe!, lo: -a, hi: a };
    const D2 = { f: fo2!, lo: 0, hi: a };
    const D3 = { f: fo3!, lo: -a, hi: b };
    if ([D1, D2, D3].some((d) => !(Math.abs(num(d.f, d.lo, d.hi)) > 0.05))) continue;
    if (!(Math.abs(num(fo!, -a, a)) < 1e-6)) continue;
    const show = (d: { f: Fn; lo: number; hi: number }): string => r`$\displaystyle ${intTex(String(d.lo), String(d.hi), d.f.tex, /[+-]/.test(d.f.tex.replace(/\\frac\{[^}]*\}\{[^}]*\}/g, '')))}$`;
    const options = [show({ f: fo!, lo: -a, hi: a }), show(D1), show(D2), show(D3)];
    return {
      variant: 'reconocer-simetria',
      statement: r`Sin calcular ninguna antiderivada, ¿cuál de estas integrales vale exactamente $0$?`,
      answer: ans.choice(options, 0),
      seconds: 50,
      hints: [r`Fíjate en dos cosas: si el intervalo es simétrico respecto de $0$ y si el integrando es par ($f(-x) = f(x)$) o impar ($f(-x) = -f(x)$).`],
      solution: [
        step(r`Una integral sobre $[-a, a]$ vale $0$ cuando el integrando es **impar**, porque el área de un lado se cancela con la del otro. Aquí $f(x) = ${fo!.tex}$ es impar, pues $f(-x) = -f(x)$, y el intervalo $[${-a}, ${a}]$ es simétrico.`),
        step(
          r`Las demás no son cero: $${fe!.tex}$ es **par** (sus áreas de ambos lados se suman, no se cancelan); $${fo2!.tex}$ es impar pero el intervalo $[0, ${a}]$ no es simétrico; y en $[${-a}, ${b}]$ el intervalo tampoco es simétrico, así que no se cancela todo.`,
        ),
      ],
    };
  }
  throw new Error('reconocer-simetria: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/sustitucion-definidas',

  lesson: {
    intro: r`En una integral definida, el cambio de variable $u = g(x)$ también cambia los **límites**: $\int_{a}^{b} f(g(x))\,g'(x)\,\dd x = \int_{g(a)}^{g(b)} f(u)\,\dd u$. Así evalúas directamente en $u$, sin regresar a $x$. Además, si el intervalo es simétrico, $[-a, a]$, la simetría de la función ahorra trabajo: las funciones impares dan $0$ y las pares se duplican.`,

    visual: {
      text: r`Las dos primeras figuras muestran la misma área vista con dos variables. A la izquierda, el área \azul{azul} bajo $f(x) = 2x\,e^{x^{2}}$ entre $x = 0$ y $x = 1$. A la derecha, el área \naranja{naranja} bajo $e^{u}$ entre $u = 0$ y $u = 1$, que sale de $u = x^{2}$: cuando $x$ va de $0$ a $1$, $u$ va de $0$ a $1$. Las dos áreas valen lo mismo, $e - 1$.

$$\int_{\rojo{0}}^{\rojo{1}} 2x\,e^{x^{2}}\,\dd x = \int_{\rojo{0}}^{\rojo{1}} e^{u}\,\dd u = e - 1$$

Las dos últimas figuras explican la simetría. Una función **impar** (como $x^{3}$) tiene áreas de signos opuestos a ambos lados del origen: la \rojo{roja} (negativa) cancela a la \verde{verde} (positiva). Una función **par** (como $x^{2}$) tiene áreas iguales a ambos lados, así que se suman.`,
      figures: [
        {
          figure: graph({
            x: [-0.3, 1.2],
            y: [-1, 10.5],
            fns: [{ expr: '2x*e^(x^2)', color: 'azul', label: r`f(x)` }],
            areas: [{ expr: '2x*e^(x^2)', from: 0, to: 1, color: 'azul' }],
            alt: `Curva azul 2x por e elevado a x al cuadrado, creciente, con el área bajo la curva sombreada de x igual a cero a x igual a uno.`,
          }),
          caption: r`En $x$: área bajo $2x\,e^{x^{2}}$ de $0$ a $1$.`,
        },
        {
          figure: graph({
            x: [-0.3, 1.2],
            y: [-1, 4],
            fns: [{ expr: 'e^x', color: 'naranja', label: r`e^{u}` }],
            areas: [{ expr: 'e^x', from: 0, to: 1, color: 'naranja' }],
            alt: `Curva naranja e elevado a u, con el área bajo la curva sombreada de u igual a cero a u igual a uno. Es la misma área que en la figura anterior.`,
          }),
          caption: r`En $u$: área bajo $e^{u}$ de $0$ a $1$. Es la misma: $e - 1$.`,
        },
        {
          figure: graph({
            x: [-2, 2],
            y: [-9, 9],
            fns: [{ expr: 'x^3', color: 'azul', label: r`x^{3}` }],
            areas: [
              { expr: 'x^3', from: -1.5, to: 0, color: 'rojo' },
              { expr: 'x^3', from: 0, to: 1.5, color: 'verde' },
            ],
            alt: `Curva de x al cubo, simétrica respecto del origen. El área entre menos uno y medio y cero está bajo el eje en rojo y el área entre cero y uno y medio está sobre el eje en verde; tienen el mismo tamaño.`,
          }),
          caption: r`Función impar: el área \rojo{negativa} cancela a la \verde{positiva}. $\int_{-a}^{a} x^{3}\,\dd x = 0$.`,
        },
        {
          figure: graph({
            x: [-2, 2],
            y: [-1, 5],
            fns: [{ expr: 'x^2', color: 'azul', label: r`x^{2}` }],
            areas: [
              { expr: 'x^2', from: -1.5, to: 0, color: 'azul' },
              { expr: 'x^2', from: 0, to: 1.5, color: 'azul' },
            ],
            alt: `Parábola x al cuadrado con el área bajo la curva sombreada entre menos uno y medio y uno y medio. Las dos mitades tienen el mismo tamaño.`,
          }),
          caption: r`Función par: las dos mitades son iguales. $\int_{-a}^{a} x^{2}\,\dd x = 2\int_{0}^{a} x^{2}\,\dd x$.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando haces una sustitución en una integral definida, tienes dos opciones. La primera es regresar a equis y usar los límites originales. La segunda, más limpia, es cambiar los límites desde el principio. ' +
        'Funciona así: cuando defines u como una función de equis, calculas cuánto vale u en el límite de abajo y cuánto vale en el límite de arriba. Esos son tus límites nuevos. ' +
        'Luego integras en u y evalúas arriba menos abajo: ya no regresas a equis. ' +
        'El error más común es mezclar las dos cosas: integrar en u pero usar los números de equis. Los límites siempre tienen que hablar el mismo idioma que la variable. ' +
        'La segunda idea es la simetría. Si integras de menos a a más a, y la función es impar, el área de un lado cancela exactamente la del otro, y el resultado es cero. Si la función es par, las dos mitades son iguales: calculas una y la duplicas. ' +
        'Una función es par si no cambia al sustituir equis por menos equis, e impar si solo cambia de signo.',
      mnemonic: 'Cambia la variable, cambia los límites. Impar se cancela, par se duplica.',
      selfTalk: 'Explica con tus palabras por qué, al cambiar de variable en una integral definida, hay que cambiar también los límites, y cómo reconoces una función par o impar.',
    },

    reading: {
      text: r`**Teorema (sustitución en definidas).** Si $g'$ es continua en $[a, b]$ y $f$ es continua en la imagen de $g$, entonces

$$\int_{a}^{b} f\big(g(x)\big)\,g'(x)\,\dd x = \int_{g(a)}^{g(b)} f(u)\,\dd u.$$

**Procedimiento.**

1. Elige $u = g(x)$ y calcula $\dd u = g'(x)\,\dd x$.
2. Calcula los límites nuevos: $x = a \Rightarrow u = g(a)$ y $x = b \Rightarrow u = g(b)$.
3. Reescribe la integral solo en $u$, con los límites nuevos (compensa solo factores constantes).
4. Evalúa la antiderivada en $u$ entre los límites nuevos: superior menos inferior. **No** regreses a $x$.

**Simetría.** Sea $f$ continua en $[-a, a]$.

- Si $f$ es **par** ($f(-x) = f(x)$): $\int_{-a}^{a} f(x)\,\dd x = 2\int_{0}^{a} f(x)\,\dd x$.
- Si $f$ es **impar** ($f(-x) = -f(x)$): $\int_{-a}^{a} f(x)\,\dd x = 0$.

**Notas.**

- Las potencias pares de $x$, $\cos x$ y las constantes son pares; las potencias impares de $x$ y $\sen x$ son impares. Una suma se separa en su parte par y su parte impar.
- Los límites nuevos pueden quedar «al revés» ($g(a) > g(b)$): no importa, se evalúa igual.
- La simetría exige un intervalo simétrico respecto de $0$.`,
      terms: [
        { term: 'Función par', def: r`$f(-x) = f(x)$: su gráfica es simétrica respecto del eje $y$.` },
        { term: 'Función impar', def: r`$f(-x) = -f(x)$: su gráfica es simétrica respecto del origen.` },
        { term: 'Límites nuevos', def: r`Los valores $g(a)$ y $g(b)$ de $u$ que corresponden a los límites de $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para elegir el intervalo simétrico $[-a, a]$ bajo $f(x) = x^{3} + 3x^{2}$. **Predice antes:** ¿cuánto valdrá el área si descartas la parte impar $x^{3}$? Luego: 1) compara la lectura «integral de $-a$ a $a$» con $2a^{3}$; 2) explica qué parte de $f$ aporta el área y cuál se cancela; 3) calcula a mano con los límites $-1$ y $1$, y comprueba con $a = 1$. Después, en papel, haz la sustitución $u = x^{2}$ en $\int_{0}^{2} x\,e^{x^{2}}\,\dd x$ y escribe los límites nuevos antes de integrar.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 2, step: 0.5, value: 1 }],
        graph: graph({
          x: [-2.5, 2.5],
          y: [-3, 22],
          fns: [{ expr: 'x^3 + 3x^2', color: 'azul', label: r`f(x) = x^{3} + 3x^{2}` }],
          areas: [{ expr: 'x^3 + 3x^2', from: '-a', to: 'a', color: 'naranja' }],
          points: [
            { x: '-a', y: 0, color: 'rojo' },
            { x: 'a', y: 0, color: 'rojo' },
          ],
          alt: `Curva azul x al cubo más tres equis al cuadrado, con el área bajo la curva sombreada entre menos a y a, que se eligen con el deslizador.`,
        }),
        readouts: [
          { label: r`$\int_{-a}^{a} f(x)\,\dd x$`, expr: '2*a^3', decimals: 2 },
          { label: r`Aporte de la parte impar $x^{3}$`, expr: '0', decimals: 0 },
        ],
        prompt: r`El área \naranja{sombreada} es $2a^{3}$: solo cuenta la parte par $3x^{2}$, porque la parte impar $x^{3}$ se cancela.`,
      },
    },

    formulas: [
      r`\int_{a}^{b} f\big(g(x)\big)\,g'(x)\,\dd x = \int_{g(a)}^{g(b)} f(u)\,\dd u`,
      r`f \text{ par: } \int_{-a}^{a} f(x)\,\dd x = 2\int_{0}^{a} f(x)\,\dd x`,
      r`f \text{ impar: } \int_{-a}^{a} f(x)\,\dd x = 0`,
    ],

    mistakes: [
      {
        wrong: r`$\int_{0}^{1} 2x\left(x^{2} + 1\right)^{3}\dd x = \int_{0}^{1} u^{3}\,\dd u = \frac{1}{4}$ (con $u = x^{2} + 1$)`,
        right: r`$x = 0 \Rightarrow u = 1$ y $x = 1 \Rightarrow u = 2$, así que $\int_{0}^{1} 2x\left(x^{2} + 1\right)^{3}\dd x = \int_{1}^{2} u^{3}\,\dd u = \frac{16 - 1}{4} = \frac{15}{4}$`,
        why: r`Hay que calcular $u$ en **los dos** límites. Aquí los límites nuevos ($1$ y $2$) no coinciden con los de $x$ ($0$ y $1$); copiar los de $x$ da una respuesta equivocada.`,
      },
      {
        wrong: r`$\int_{0}^{2} x\,e^{x^{2}}\,\dd x = \frac{1}{2}\int_{0}^{2} e^{u}\,\dd u = \frac{1}{2}\left(e^{2} - 1\right)$`,
        right: r`$\int_{0}^{2} x\,e^{x^{2}}\,\dd x = \frac{1}{2}\int_{0}^{4} e^{u}\,\dd u = \frac{1}{2}\left(e^{4} - 1\right)$`,
        why: r`Se dejaron los límites de $x$ en una integral que ya está en $u$. Con $u = x^{2}$, $x = 2$ corresponde a $u = 4$.`,
      },
      {
        wrong: r`$\int_{-1}^{2} x^{3}\,\dd x = 0$ porque $x^{3}$ es impar`,
        right: r`$\int_{-1}^{2} x^{3}\,\dd x = \left[\frac{x^{4}}{4}\right]_{-1}^{2} = 4 - \frac{1}{4} = \frac{15}{4}$`,
        why: r`La cancelación de una función impar requiere un intervalo **simétrico** $[-a, a]$. Con $[-1, 2]$ solo se cancela la parte de $-1$ a $1$ y queda el área de $1$ a $2$.`,
      },
    ],

    realWorld: r`Las señales eléctricas y los campos físicos suelen ser simétricos: saber que una función impar integra a cero en un intervalo simétrico evita cálculos largos, y el cambio de límites es la forma estándar de evaluar integrales con exponenciales y senos en ingeniería.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'funciones':
        return funciones(rng, level);
      case 'simetria':
        return simetria(rng, level);
      case 'reconocer-simetria':
        return reconocerSimetria(rng, level);
      default:
        return potencia(rng, level);
    }
  },
});
void indefTex;
