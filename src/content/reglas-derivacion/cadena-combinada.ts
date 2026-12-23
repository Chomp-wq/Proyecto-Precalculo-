/**
 * Reglas combinadas: cadena + producto + cociente en una misma función.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  facChain, facPoly, joinPieces, layerTex, mulPiece, rawProductTex, squareOf, windowFor,
  type Chain, type Fac, type Layer, type Piece, type TrigName,
} from './_reglas-derivacion';

const VARIANTS = ['producto', 'cociente', 'fraccion-potencia', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);
const EXP: Layer = { kind: 'exp' };
const trig = (t: TrigName): Layer => ({ kind: 'trig', t });
const pow = (n: number): Layer => ({ kind: 'pow', n });

const chain = (layers: Layer[], g: Poly): Fac => facChain({ c: f(1), layers, g });
const lin = (rng: Rng, withB = true): Poly => Poly.of(rng.pick([1, 2, 3, -1, -2]), withB ? rng.intNZ(-4, 4) : 0);
const sc = (rng: Rng): TrigName => rng.pick<TrigName>(['sin', 'cos']);
const ax = (rng: Rng): Poly => Poly.of(rng.pick([2, 3, -1, -2]), 0);
const quadPos = (rng: Rng): Poly => Poly.of(1, 0, rng.pick([1, 2, 3, 4]));

/* -------------------------------------------------------------------------- */
/*  Factores                                                                   */
/* -------------------------------------------------------------------------- */

/** Un factor de cadena de una sola capa, según el nivel. */
function chainFactor(rng: Rng, level: Level, kinds: ('exp' | 'trig' | 'pow')[] = ['exp', 'trig', 'pow']): Fac {
  const k = rng.pick(kinds);
  if (k === 'exp') return chain([EXP], level === 1 ? ax(rng) : rng.pick([ax(rng), Poly.of(1, 0, 0), lin(rng), Poly.of(-1, 0, 0)]));
  if (k === 'trig') return chain([trig(sc(rng))], level === 1 ? ax(rng) : rng.pick([ax(rng), lin(rng), Poly.of(1, 0, 0)]));
  return chain([pow(rng.int(2, level === 3 ? 4 : 3))], level === 1 ? lin(rng) : rng.pick([lin(rng), quadPos(rng), Poly.of(1, 0, -rng.int(1, 3))]));
}

const polyFactor = (rng: Rng, level: Level): Fac =>
  facPoly(level === 1 ? rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0)]) : rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0), lin(rng), Poly.of(1, 0, 1), Poly.of(1, 0, 0, 0)]));

const sameType = (a: Fac, b: Fac): boolean => !!a.ch && !!b.ch && JSON.stringify(a.ch.layers) === JSON.stringify(b.ch.layers);

/* -------------------------------------------------------------------------- */
/*  Piezas de la solución                                                      */
/* -------------------------------------------------------------------------- */

const signed = (p: Piece, kind: 'tex' | 'ex' = 'tex'): string => `${p.neg ? '-' : ''}${p[kind]}`;

function derivStep(name: string, fac: Fac, dom: Record<string, [number, number]> | undefined, ask: boolean): SolutionStep {
  const prime = `${name}'`;
  if (fac.ch) {
    const ch = fac.ch as Chain;
    const outer = layerTex(ch.layers[0], 'u');
    return step(
      r`${name} es una composición: la **exterior** es $${outer}$ y la **interior** es $u = ${ch.g.toLatex('x')}$, con $u' = ${ch.g.deriv().toLatex('x')}$. Deriva la exterior, deja la interior intacta y multiplica por $u'$.`,
      r`${prime} = ${rawProductTex(ch)} = ${signed(fac.d)}`,
      ask ? { prompt: r`¿Cuánto vale la derivada de la capa interior de $${name} = ${fac.fn.tex}$?`, answer: ans.expr(ch.g.deriv().toExpr('x'), { domain: dom }) } : undefined,
    );
  }
  return step(r`Deriva ${name} con la regla de la potencia.`, r`${prime} = ${signed(fac.d)}`);
}

function hintsFor(...facs: Fac[]): string[] {
  const hasChain = facs.some((x) => x.ch);
  return [
    hasChain
      ? r`Empieza por la regla "grande": decide si es un producto o un cociente. Luego, al derivar cada factor, revisa si tiene una capa interior.`
      : r`Decide si es un producto o un cociente y escribe la fórmula antes de sustituir.`,
    r`Producto: $\left(AB\right)' = A'B + AB'$. Cociente: $\left(\dfrac{A}{B}\right)' = \dfrac{A'B - AB'}{B^{2}}$. Cada derivada que tenga una función adentro lleva el factor de la regla de la cadena.`,
  ];
}

/* -------------------------------------------------------------------------- */
/*  Producto                                                                   */
/* -------------------------------------------------------------------------- */

function producto(rng: Rng, level: Level): Problem {
  let A: Fac;
  let B: Fac;
  for (let i = 0; ; i++) {
    if (level < 3) {
      A = polyFactor(rng, level);
      B = chainFactor(rng, level);
    } else {
      const m = rng.int(0, 2);
      if (m === 0) {
        A = chainFactor(rng, 3, ['exp', 'pow']);
        B = chainFactor(rng, 3, ['trig']);
      } else if (m === 1) {
        A = chainFactor(rng, 3, ['pow']);
        B = chainFactor(rng, 3, ['exp', 'trig']);
      } else {
        A = chain([trig('sin')], ax(rng));
        B = chain([trig('cos')], Poly.of(rng.pick([2, 3]), 0));
      }
    }
    if (!sameType(A, B) || i > 20) break;
  }
  if (level === 3 && rng.bool()) [A, B] = [B, A];
  const win = windowFor([...A.preds, ...B.preds]);
  const t1 = mulPiece(A.d, B.fn);
  const t2 = mulPiece(A.fn, B.d);
  const dTex = joinPieces([t1, t2], 'tex');
  const dEx = joinPieces([t1, t2], 'ex');
  const fTex = `${A.fn.sum ? String.raw`\left(${A.fn.tex}\right)` : A.fn.tex} ${B.fn.sum ? String.raw`\left(${B.fn.tex}\right)` : B.fn.tex}`;
  const fEx = `(${A.fn.ex})*(${B.fn.ex})`;
  const statement = rng.pick([r`Deriva $f(x) = ${fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fTex}$.`, r`Usa las reglas de derivación para hallar $f'(x)$, con $f(x) = ${fTex}$.`]);
  return {
    variant: 'producto',
    statement,
    answer: ans.expr(dEx, { domain: win.domain }),
    oracle: { kind: 'derivative', f: fEx },
    seconds: level === 1 ? 100 : level === 2 ? 140 : 200,
    hints: hintsFor(A, B),
    solution: [
      step(r`La función es un **producto** $A\,B$ de dos factores: $A = ${A.fn.tex}$ y $B = ${B.fn.tex}$. Se usa $\left(AB\right)' = A'B + AB'$.`, r`f'(x) = A'B + AB'`),
      derivStep('A', A, win.domain, false),
      derivStep('B', B, win.domain, true),
      step(r`Sustituye $A$, $B$ y sus derivadas en la fórmula del producto.`, r`f'(x) = ${dTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Cociente                                                                   */
/* -------------------------------------------------------------------------- */

function polyDen(rng: Rng, level: Level): Fac {
  return facPoly(level === 1 ? rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0), Poly.of(1, 0, 1)]) : rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0), lin(rng), Poly.of(1, 0, rng.pick([1, 2, 3])), Poly.of(1, 0, 0, 0)]));
}

function cociente(rng: Rng, level: Level): Problem {
  let N: Fac;
  let D: Fac;
  const preds: ((x: number) => boolean)[] = [];
  for (let i = 0; ; i++) {
    preds.length = 0;
    if (level === 1) {
      if (rng.bool()) {
        N = chainFactor(rng, 1, ['exp', 'trig']);
        D = polyDen(rng, 1);
      } else {
        N = facPoly(rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0)]));
        D = chain([EXP], ax(rng));
      }
    } else if (level === 2) {
      const m = rng.int(0, 2);
      if (m === 0) {
        N = chainFactor(rng, 2);
        D = polyDen(rng, 2);
      } else if (m === 1) {
        N = polyFactor(rng, 2);
        D = chain([EXP], rng.pick([Poly.of(1, 0, 0), ax(rng), lin(rng)]));
      } else {
        N = polyFactor(rng, 2);
        D = chain([pow(rng.int(2, 3))], quadPos(rng));
      }
    } else {
      const m = rng.int(0, 2);
      if (m === 0) {
        N = chainFactor(rng, 3, ['exp', 'trig', 'pow']);
        D = chain([pow(rng.int(2, 3))], quadPos(rng));
      } else if (m === 1) {
        N = chain([trig(sc(rng))], ax(rng));
        D = chain([EXP], rng.pick([Poly.of(1, 0, 0), ax(rng), lin(rng)]));
      } else {
        N = chainFactor(rng, 3, ['pow', 'trig']);
        D = polyDen(rng, 3);
      }
    }
    if (D.poly) {
      const dp = D.poly;
      preds.push((x) => Math.abs(dp.evalNum(x)) > 0.3);
    }
    if (!sameType(N, D) || i > 20) break;
  }
  const win = windowFor([...N.preds, ...D.preds, ...preds]);
  const t1 = mulPiece(N.d, D.fn);
  const t2 = { ...mulPiece(N.fn, D.d) };
  t2.neg = !t2.neg;
  const sq = squareOf(D);
  const numTex = joinPieces([t1, t2], 'tex');
  const numEx = joinPieces([t1, t2], 'ex');
  const fTex = String.raw`\dfrac{${N.fn.tex}}{${D.fn.tex}}`;
  const statement = rng.pick([r`Deriva $f(x) = ${fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fTex}$.`]);
  return {
    variant: 'cociente',
    statement,
    answer: ans.expr(`(${numEx})/(${sq.ex})`, { domain: win.domain }),
    oracle: { kind: 'derivative', f: `(${N.fn.ex})/(${D.fn.ex})` },
    seconds: level === 1 ? 110 : level === 2 ? 150 : 210,
    hints: hintsFor(N, D),
    solution: [
      step(r`La función es un **cociente** $\dfrac{A}{B}$ con $A = ${N.fn.tex}$ y $B = ${D.fn.tex}$. Se usa $\left(\dfrac{A}{B}\right)' = \dfrac{A'B - AB'}{B^{2}}$.`, r`f'(x) = \frac{A'B - AB'}{B^{2}}`),
      derivStep('A', N, win.domain, false),
      derivStep('B', D, win.domain, true),
      step(r`Sustituye en la fórmula del cociente: el denominador se eleva al cuadrado y el numerador es $A'B - AB'$.`, r`f'(x) = \frac{${numTex}}{${sq.tex}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Potencia de un cociente                                                    */
/* -------------------------------------------------------------------------- */

function fraccionPotencia(rng: Rng, level: Level): Problem {
  let Np: Poly;
  let Dp: Poly;
  let n: number;
  for (;;) {
    if (level === 1) {
      Np = rng.pick([Poly.of(1, 0), Poly.of(1, rng.intNZ(-3, 3))]);
      Dp = Poly.of(1, rng.intNZ(-3, 3));
      n = 2;
    } else if (level === 2) {
      Np = Poly.of(rng.pick([1, 2, 3]), rng.int(-3, 3));
      Dp = Poly.of(rng.pick([1, 2, -1]), rng.intNZ(-3, 3));
      n = rng.int(2, 3);
    } else {
      const m = rng.int(0, 1);
      if (m === 0) {
        Np = Poly.of(rng.pick([1, 2, 3]), rng.int(-2, 2));
        Dp = quadPos(rng);
      } else {
        Np = rng.pick([Poly.of(1, 0, 0), Poly.of(1, 0, rng.pick([1, -1]))]);
        Dp = Poly.of(rng.pick([1, 2]), rng.intNZ(-2, 2));
      }
      n = rng.int(2, 4);
    }
    // Sin simplificación trivial: el cociente N/D no es constante.
    const num = Np.deriv().mul(Dp).sub(Np.mul(Dp.deriv()));
    // Sin raíz común (si no, la fracción se simplifica y el ejercicio pierde sentido).
    const commonRoot = Dp.degree === 1 && Np.eval(Frac.of(-Dp.coef(0).n * Dp.lead.d, Dp.coef(0).d * Dp.lead.n)).isZero();
    if (!num.isZero() && !commonRoot && Np.degree <= 2 && Dp.degree <= 2) break;
  }
  const num = Np.deriv().mul(Dp).sub(Np.mul(Dp.deriv()));
  const dpC = Dp;
  const win = windowFor([(x) => Math.abs(dpC.evalNum(x)) > 0.3]);
  const quotTex = String.raw`\dfrac{${Np.toLatex('x')}}{${Dp.toLatex('x')}}`;
  const fTex = String.raw`\left(${quotTex}\right)^{${n}}`;
  const uP = n - 1 === 1 ? 'u' : `u^{${n - 1}}`;
  const rest = n - 1 === 1 ? String.raw`\dfrac{${Np.toLatex('x')}}{${Dp.toLatex('x')}}` : String.raw`\left(\dfrac{${Np.toLatex('x')}}{${Dp.toLatex('x')}}\right)^{${n - 1}}`;
  const restEx = `((${Np.toExpr('x')})/(${Dp.toExpr('x')}))${n - 1 === 1 ? '' : `^${n - 1}`}`;
  const derivTexAns = String.raw`${n}\,${rest}\cdot\frac{${num.toLatex('x')}}{\left(${Dp.toLatex('x')}\right)^{2}}`;
  const derivExAns = `${n}*${restEx}*(${num.toExpr('x')})/(${Dp.toExpr('x')})^2`;
  const mid = String.raw`\frac{${Np.deriv().toLatex('x')}\cdot\left(${Dp.toLatex('x')}\right) - \left(${Np.toLatex('x')}\right)\cdot\left(${Dp.deriv().toLatex('x')}\right)}{\left(${Dp.toLatex('x')}\right)^{2}}`;
  return {
    variant: 'fraccion-potencia',
    statement: rng.pick([r`Deriva $f(x) = ${fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fTex}$.`]),
    answer: ans.expr(derivExAns, { domain: win.domain }),
    oracle: { kind: 'derivative', f: `((${Np.toExpr('x')})/(${Dp.toExpr('x')}))^${n}` },
    seconds: level === 1 ? 130 : level === 2 ? 170 : 230,
    hints: [
      r`La capa exterior es una potencia y la interior es el cociente. Deriva la potencia dejando el cociente intacto y multiplica por la derivada del cociente.`,
      r`La derivada del cociente $\dfrac{A}{B}$ es $\dfrac{A'B - AB'}{B^{2}}$.`,
    ],
    solution: [
      step(r`Reconoce las capas: la **exterior** es $u^{${n}}$ y la **interior** es el cociente $u = ${quotTex}$.`, r`f(x) = u^{${n}}, \qquad u = ${quotTex}`),
      step(
        r`Deriva la exterior, dejando $u$ intacta: la regla de la potencia da $${n}\,${uP}$.`,
        r`\frac{df}{du} = ${n}\,${uP}`,
      ),
      step(r`Deriva la interior $u$ con la regla del cociente: $\dfrac{A'B - AB'}{B^{2}}$ con $A = ${Np.toLatex('x')}$ y $B = ${Dp.toLatex('x')}$.`, r`u' = ${mid} = \frac{${num.toLatex('x')}}{\left(${Dp.toLatex('x')}\right)^{2}}`, {
        prompt: r`Si $u = \dfrac{A}{B}$ con $A = ${Np.toLatex('x')}$ y $B = ${Dp.toLatex('x')}$, ¿cuánto vale el numerador $A'B - AB'$ de $u'$?`,
        answer: ans.expr(num.toExpr('x')),
      }),
      step(r`Multiplica: derivada de la exterior (con $u$ sustituida) por la derivada de la interior.`, r`f'(x) = ${derivTexAns}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Valor de la derivada en un punto (exacto)                                  */
/* -------------------------------------------------------------------------- */

interface PowF {
  g: Poly;
  n: number;
}

const powTex = (p: PowF, bare = false): string => {
  const gt = p.g.toLatex('x');
  const single = /^x(\^\{\d+\})?$/.test(gt) && (p.n === 1 || gt === 'x');
  if (p.n === 1) return single || bare ? gt : String.raw`\left(${gt}\right)`;
  return single ? `x^{${p.n}}` : String.raw`\left(${gt}\right)^{${p.n}}`;
};
const powEx = (p: PowF): string => (p.n === 1 ? `(${p.g.toExpr('x')})` : `(${p.g.toExpr('x')})^${p.n}`);
const pv = (p: PowF, a: number): Frac => p.g.eval(a).pow(p.n);
const pd = (p: PowF, a: number): Frac => (p.n === 1 ? p.g.deriv().eval(a) : f(p.n).mul(p.g.eval(a).pow(p.n - 1)).mul(p.g.deriv().eval(a)));

function enUnPunto(rng: Rng, level: Level): Problem {
  for (;;) {
    const quotient = level === 3 ? true : level === 2 ? rng.bool() : false;
    const A: PowF = { g: level === 1 ? rng.pick([Poly.of(1, 0), Poly.of(1, 0, 0)]) : Poly.of(rng.pick([1, 2, 3]), rng.int(-3, 3)), n: level === 1 ? 1 : rng.int(1, 3) };
    const B: PowF = { g: Poly.of(rng.pick([1, 2, 3, 1, 2, -1]), rng.intNZ(-4, 4)), n: rng.int(2, level === 3 ? 3 : 4) };
    if (A.g.degree === 0) continue;
    // Bases lineales con la misma raíz (p. ej. (x-2)²(-x+2)³) se reducen a una sola potencia.
    if (A.g.degree === 1 && B.g.degree === 1 && A.g.coef(0).mul(B.g.lead).equals(B.g.coef(0).mul(A.g.lead))) continue;
    const a = level === 1 ? rng.pick([-2, -1, 1, 2, 3]) : rng.int(-2, 3);
    if (quotient) {
      if (pv(B, a).isZero() || A.g.equals(B.g)) continue;
      const num = pd(A, a).mul(pv(B, a)).sub(pv(A, a).mul(pd(B, a)));
      const val = num.div(pv(B, a).pow(2));
      if (val.d > 12 || Math.abs(val.n) > 400 || val.isZero()) continue;
      return build(A, B, true, a, val, rng);
    }
    const val = pd(A, a).mul(pv(B, a)).add(pv(A, a).mul(pd(B, a)));
    if (val.d !== 1 || Math.abs(val.n) > 400 || val.isZero() || A.g.equals(B.g)) continue;
    return build(A, B, false, a, val, rng);
  }

  function build(A: PowF, B: PowF, quot: boolean, a: number, val: Frac, rg: Rng): Problem {
    const fTex = quot ? String.raw`\dfrac{${powTex(A, true)}}{${powTex(B, true)}}` : `${powTex(A)}${powTex(B)}`.replace(/^x(\\left)/, 'x $1');
    const fEx = quot ? `${powEx(A)}/${powEx(B)}` : `${powEx(A)}*${powEx(B)}`;
    const A0 = pv(A, a);
    const A1 = pd(A, a);
    const B0 = pv(B, a);
    const B1 = pd(B, a);
    const t = (q: Frac): string => q.toLatex();
    const aDeriv =
      A.n === 1
        ? A.g.deriv().toLatex('x')
        : A.g.toLatex('x') === 'x'
          ? A.n === 2 ? '2x' : `${A.n}x^{${A.n - 1}}`
          : String.raw`${A.n}\left(${A.g.toLatex('x')}\right)^{${A.n - 1}}\cdot\left(${A.g.deriv().toLatex('x')}\right)`.replace('^{1}', '');
    const answer = val.isInt() ? ans.num(val.n) : ans.frac(val);
    const formula = quot ? String.raw`f'(x) = \frac{A'(x)\,B(x) - A(x)\,B'(x)}{\left[B(x)\right]^{2}}` : String.raw`f'(x) = A'(x)\,B(x) + A(x)\,B'(x)`;
    const sub = quot
      ? String.raw`f'(${a}) = \frac{\left(${t(A1)}\right)\left(${t(B0)}\right) - \left(${t(A0)}\right)\left(${t(B1)}\right)}{\left(${t(B0)}\right)^{2}} = ${t(val)}`
      : String.raw`f'(${a}) = \left(${t(A1)}\right)\left(${t(B0)}\right) + \left(${t(A0)}\right)\left(${t(B1)}\right) = ${t(val)}`;
    return {
      variant: 'en-un-punto',
      statement: rg.pick([
        r`Si $f(x) = ${fTex}$, calcula $f'(${a})$.`,
        r`Calcula la pendiente de la tangente a $f(x) = ${fTex}$ en $x = ${a}$.`,
      ]),
      answer,
      oracle: { kind: 'derivative', f: fEx, at: a },
      seconds: level === 1 ? 110 : level === 2 ? 160 : 220,
      hints: [
        r`Calcula por separado $A(${a})$, $A'(${a})$, $B(${a})$ y $B'(${a})$ y luego sustituye en la fórmula.`,
        r`Cada factor que sea una potencia de una expresión necesita la regla de la cadena: $\left[g^{n}\right]' = n\,g^{n-1}\,g'$.`,
      ],
      solution: [
        step(r`Llama $A = ${powTex(A)}$ y $B = ${powTex(B)}$. La función es un ${quot ? '**cociente**' : '**producto**'} $${quot ? String.raw`\dfrac{A}{B}` : 'A\\,B'}$.`, formula),
        step(
          r`Deriva ${A.n === 1 ? '$A$ con la regla de la potencia' : '$A$ con la regla de la cadena'} y evalúa en $x = ${a}$.`,
          r`A'(x) = ${aDeriv}, \qquad A(${a}) = ${t(A0)}, \quad A'(${a}) = ${t(A1)}`,
        ),
        step(
          r`Deriva $B$ con la regla de la cadena: la exterior es la potencia ${B.n}, la interior es $${B.g.toLatex('x')}$. Evalúa en $x = ${a}$.`,
          r`B'(x) = ${B.n}\left(${B.g.toLatex('x')}\right)^{${B.n - 1}}\cdot\left(${B.g.deriv().toLatex('x')}\right), \qquad B(${a}) = ${t(B0)}, \quad B'(${a}) = ${t(B1)}`.replace('^{1}', ''),
          { prompt: r`¿Cuánto vale $B'(${a})$?`, answer: ans.num(B1.n / B1.d) },
        ),
        step(r`Sustituye los cuatro valores en la fórmula.`, sub),
      ],
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/cadena-combinada',

  lesson: {
    intro: r`Muchas funciones necesitan **varias reglas a la vez**: un producto cuyo factor es una cadena, un cociente con una exponencial, una potencia de una fracción. La estrategia es siempre la misma: mira primero la **última operación** que se hace (suma, producto, cociente o potencia) y aplica su regla; cuando necesites derivar un factor que tiene una función adentro, usa la regla de la cadena en ese factor.`,

    visual: {
      text: r`Piensa en $f(x) = x\,e^{2x}$ como un producto de dos piezas: \azul{$A = x$} y \naranja{$B = e^{2x}$}. La gráfica muestra $f$ en \azul{azul}, su derivada correcta en \naranja{naranja}, $f'(x) = e^{2x} + 2x\,e^{2x} = (1+2x)\,e^{2x}$, y en \rojo{rojo} punteada lo que sale si derivas $B$ **sin** la regla de la cadena: $e^{2x} + x\,e^{2x}$. Esa curva se separa de la correcta en cuanto $x$ se aleja de $0$ (por debajo de ella cuando $x > 0$).

En la tabla, cada color es una pieza: la regla del producto aporta la estructura $A'B + AB'$ y la regla de la cadena entra solo para derivar \naranja{$B$}.`,
      figures: [
        {
          figure: graph({
            x: [-2.2, 1.4],
            y: [-1.2, 4.5],
            fns: [
              { expr: 'x*e^(2x)', color: 'azul' },
              { expr: '(1+2x)*e^(2x)', color: 'naranja' },
              { expr: '(1+x)*e^(2x)', color: 'rojo', dashed: true },
            ],
            alt: 'La curva x por e a la dos equis en azul, su derivada uno más dos equis por e a la dos equis en naranja, y la curva uno más equis por e a la dos equis en rojo punteada, que queda por debajo de la naranja cuando equis es positiva.',
          }),
          caption: r`La derivada correcta, \naranja{$(1+2x)e^{2x}$}, y la errónea, \rojo{$(1+x)e^{2x}$}, que olvida el $2$ de la cadena.`,
        },
        {
          figure: table({
            headers: [r`Pieza`, r`Función`, r`Derivada`, r`Regla usada`],
            rows: [
              [r`\azul{$A$}`, r`\azul{$x$}`, r`\azul{$1$}`, r`Potencia`],
              [r`\naranja{$B$}`, r`\naranja{$e^{2x}$}`, r`\naranja{$2e^{2x}$}`, r`Cadena`],
              [r`$f = AB$`, r`$x\,e^{2x}$`, r`$\azul{1}\cdot\naranja{e^{2x}} + \azul{x}\cdot\naranja{2e^{2x}}$`, r`Producto`],
            ],
            alt: 'Tabla con las piezas A igual a x y B igual a e a la dos equis, sus derivadas uno y dos e a la dos equis, y la regla que se usa en cada una: potencia, cadena y producto.',
          }),
          caption: r`Producto por fuera, cadena por dentro.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una función mezcla varias operaciones, se deriva por pasos, de afuera hacia adentro. ' +
        'Primero pregúntate cuál es la última operación al evaluarla. Si es una multiplicación, usas la regla del producto: derivada del primero por el segundo, más el primero por la derivada del segundo. ' +
        'Si es una división, usas la del cociente: derivada de arriba por abajo, menos arriba por derivada de abajo, todo entre abajo al cuadrado. ' +
        'Si es una potencia de algo, usas la cadena: la potencia baja, el algo queda intacto, y multiplicas por la derivada de ese algo. ' +
        'Después, cada vez que una pieza lleve otra función adentro, como una exponencial de dos equis, aplicas la cadena solo a esa pieza. ' +
        'Por ejemplo, equis por e elevado a dos equis es un producto. La derivada del primero es uno. La del segundo es dos por e elevado a dos equis. Sumas todo, y listo.',
      mnemonic: 'Primero la regla grande de afuera, después la cadena en cada pieza que tenga algo adentro.',
      selfTalk: 'Antes de derivar, di en voz alta: la última operación es un producto, un cociente o una potencia, y estas son sus piezas.',
    },

    reading: {
      text: r`**Estrategia.** Para derivar una función construida con varias operaciones:

1. Identifica la **última operación** que se realiza al evaluar $f(x)$ (de afuera hacia adentro): suma, producto, cociente o potencia.
2. Aplica la regla correspondiente a esa operación.
3. Para cada pieza que haya que derivar, repite el análisis: si tiene una función adentro, usa la regla de la cadena.
4. Si es necesario, simplifica al final.

**Reglas que se combinan.**

$$\left(AB\right)' = A'B + AB', \qquad \left(\frac{A}{B}\right)' = \frac{A'B - AB'}{B^{2}} \quad (B \neq 0), \qquad \left[F(g(x))\right]' = F'(g(x))\,g'(x)$$

**Ejemplos.**

- $\left(x^{2}\,e^{3x}\right)' = 2x\,e^{3x} + x^{2}\cdot 3e^{3x} = x\left(2+3x\right)e^{3x}$.
- $\left(\dfrac{\sen 2x}{x}\right)' = \dfrac{2\cos(2x)\cdot x - \sen(2x)\cdot 1}{x^{2}}$ para $x\neq 0$.
- $\left[\left(\dfrac{x}{x+1}\right)^{2}\right]' = 2\,\dfrac{x}{x+1}\cdot\dfrac{(x+1) - x}{(x+1)^{2}} = \dfrac{2x}{(x+1)^{3}}$ para $x\neq -1$.

La respuesta se acepta en cualquier forma equivalente; simplificar ayuda a revisar, pero no es obligatorio a menos que el enunciado lo pida.`,
      terms: [
        { term: 'Última operación', def: r`La que se realiza al final al evaluar la función; decide qué regla se aplica primero.` },
        { term: 'Pieza', def: r`Cada factor, numerador o denominador que se deriva por separado dentro de la regla del producto o del cociente.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = x\,e^{ax}$ en la gráfica: \azul{azul} es $f$, \naranja{naranja} es la derivada correcta $e^{ax} + a\,x\,e^{ax}$ y \rojo{roja} punteada es la errónea que olvida la cadena, $e^{ax} + x\,e^{ax}$. **Predice**: con $a = 2$, ¿en qué valor de $x$ la derivada correcta vale $0$? Compruébalo moviendo $h$ hasta que la lectura se acerque a $0$. Después cambia $a$ y descubre cómo depende de $a$ el punto donde la tangente es horizontal.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 2, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: -2, max: 0.3, step: 0.1, value: 0 },
        ],
        graph: graph({
          x: [-2.5, 1.5],
          y: [-1.5, 4.5],
          fns: [
            { expr: 'x*e^(a*x)', color: 'azul' },
            { expr: 'e^(a*x)+a*x*e^(a*x)', color: 'naranja' },
            { expr: 'e^(a*x)+x*e^(a*x)', color: 'rojo', dashed: true },
          ],
          points: [
            { x: 'h', y: 'h*e^(a*h)', color: 'azul' },
            { x: 'h', y: 'e^(a*h)+a*h*e^(a*h)', color: 'naranja' },
          ],
          alt: 'La curva x por e a la a equis en azul, su derivada correcta en naranja y la derivada errónea en rojo punteada, con un punto azul y uno naranja sobre la misma posición horizontal.',
        }),
        readouts: [
          { label: r`Pendiente correcta $f'(h)$`, expr: 'e^(a*h)+a*h*e^(a*h)', decimals: 2 },
          { label: r`Sin la cadena`, expr: 'e^(a*h)+h*e^(a*h)', decimals: 2 },
        ],
        prompt: r`La pendiente es cero cuando $1 + ax = 0$, es decir, en $x = -\dfrac{1}{a}$. Verifica con $a = 2$ y $h = -0.5$.`,
      },
    },

    formulas: [
      r`\left(AB\right)' = A'B + AB'`,
      r`\left(\frac{A}{B}\right)' = \frac{A'B - AB'}{B^{2}}`,
      r`\left[F(g(x))\right]' = F'(g(x))\cdot g'(x)`,
      r`\left[\left(\frac{A}{B}\right)^{n}\right]' = n\left(\frac{A}{B}\right)^{n-1}\cdot\frac{A'B - AB'}{B^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`$\left(x\,e^{2x}\right)' = e^{2x} + x\,e^{2x}$`,
        right: r`$\left(x\,e^{2x}\right)' = e^{2x} + x\cdot 2e^{2x} = (1+2x)\,e^{2x}$`,
        why: r`Al derivar $e^{2x}$ se olvidó el factor $2$ de la cadena. En cada pieza que tenga una función adentro, multiplica por la derivada de lo de adentro.`,
      },
      {
        wrong: r`$\left(\dfrac{\sen x}{x}\right)' = \dfrac{\cos x}{1}$`,
        right: r`$\left(\dfrac{\sen x}{x}\right)' = \dfrac{x\cos x - \sen x}{x^{2}}$`,
        why: r`La derivada de un cociente **no** es el cociente de las derivadas. Usa $\dfrac{A'B - AB'}{B^{2}}$.`,
      },
      {
        wrong: r`$\left[\left(\dfrac{x}{x+1}\right)^{2}\right]' = 2\,\dfrac{x}{x+1}$`,
        right: r`$\left[\left(\dfrac{x}{x+1}\right)^{2}\right]' = 2\,\dfrac{x}{x+1}\cdot\dfrac{1}{(x+1)^{2}}$`,
        why: r`Falta multiplicar por la derivada de lo de adentro. Aquí lo de adentro es un cociente, así que su derivada se obtiene con la regla del cociente.`,
      },
    ],

    realWorld: r`En una reacción química, la cantidad de producto puede ser un producto de un polinomio por una exponencial decreciente, como $t\,e^{-kt}$; su derivada, que usa producto y cadena, indica cuándo la reacción es más rápida. Las fórmulas de rendimiento de un motor o de dosis de un medicamento combinan fracciones y exponenciales de la misma forma.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'cociente':
        return cociente(rng, level);
      case 'fraccion-potencia':
        return fraccionPotencia(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return producto(rng, level);
    }
  },
});
