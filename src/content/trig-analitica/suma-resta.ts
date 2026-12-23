/**
 * Fórmulas de suma y resta de ángulos para seno, coseno y tangente.
 */
import { defineTopic, r, ans, step, fmt, graph, table, trigExact, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  Alg,
  FN_TEX,
  QUAD_SIGNS,
  ROMAN,
  TRIPLES,
  cosDeg,
  degTex,
  fnTex,
  radEx,
  radTex,
  sinDeg,
  tanDeg,
  type Fn,
  type Quadrant,
} from './_trig-analitica-a';

const VARIANTS = ['valor-exacto', 'reconocer-formula', 'desde-datos', 'expandir-x'] as const;
type Variant = (typeof VARIANTS)[number];
type Basic = 'sin' | 'cos' | 'tan';

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const argTex = (deg: number, rad: boolean): string => (rad ? radTex(deg) : degTex(deg));
/** Paréntesis solo cuando el valor es negativo. */
const parAlg = (v: Alg): string => {
  const l = v.toLatex();
  return l.startsWith('-') ? `\\left(${l}\\right)` : l;
};
const parFrac = (v: Frac): string => (v.sign() < 0 ? `\\left(${v.toLatex()}\\right)` : v.toLatex());
const valueAlg = (f: Basic, deg: number): Alg => {
  if (f === 'sin') return sinDeg(deg);
  if (f === 'cos') return cosDeg(deg);
  const t = tanDeg(deg);
  if (!t) throw new Error(`tan ${deg}° no está definida`);
  return t;
};
const fname = (f: Basic): string => FN_TEX[f];
const sameAlg = (a: Alg, b: Alg): boolean => a.equals(b);

const FORMULA_NAME: Record<Basic, [string, string]> = {
  sin: ['seno de una suma', 'seno de una resta'],
  cos: ['coseno de una suma', 'coseno de una resta'],
  tan: ['tangente de una suma', 'tangente de una resta'],
};

/** Une `t1 op t2` sin dejar «+ (−x)»: si t2 es negativo, invierte la operación. */
const joinOp = (t1: string, op: '+' | '-', t2: string): string =>
  t2.startsWith('-') ? `${t1} ${op === '+' ? '-' : '+'} ${t2.slice(1)}` : `${t1} ${op} ${t2}`;

/** Fórmula general con los ángulos A y B dados (LaTeX), p. ej. `\sen(A + B) = …`. */
function formulaTex(f: Basic, sub: boolean, A: string, B: string): string {
  const op = sub ? '-' : '+';
  const inv = sub ? '+' : '-';
  const s = (x: string): string => fnTex('sin', x);
  const c = (x: string): string => fnTex('cos', x);
  const t = (x: string): string => fnTex('tan', x);
  const inner = `${A} ${op} ${B}`;
  const lhs = inner.includes('\\frac') ? `${fname(f)}\\left(${inner}\\right)` : `${fname(f)}(${inner})`;
  if (f === 'sin') return `${lhs} = ${s(A)}${c(B)} ${op} ${c(A)}${s(B)}`;
  if (f === 'cos') return `${lhs} = ${c(A)}${c(B)} ${inv} ${s(A)}${s(B)}`;
  return `${lhs} = \\frac{${t(A)} ${op} ${t(B)}}{1 ${inv} ${t(A)}${t(B)}}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: valor exacto de un ángulo no notable                           */
/* -------------------------------------------------------------------------- */

const SPEC_ALL = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
const L2_POOL = [30, 45, 60, 90, 120, 135, 150, 180];

interface Dec {
  a: number;
  b: number;
  sub: boolean;
}

function decompositions(target: number, pool: number[], tanOk: boolean): Dec[] {
  const ok = (d: number): boolean => !tanOk || (d % 180 !== 90 && d % 180 !== 270 % 180);
  const out: Dec[] = [];
  for (const a of pool) {
    for (const b of pool) {
      if (!ok(a) || !ok(b)) continue;
      if (a >= b && a + b === target) out.push({ a, b, sub: false });
      if (a - b === target) out.push({ a, b, sub: true });
    }
  }
  return out;
}

function valorExacto(rng: Rng, level: Level): Problem {
  const fn: Basic = level === 1 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan'] as const);
  const rad = level === 1 ? false : rng.bool(level === 2 ? 0.35 : 0.5);
  const targets = level === 1 ? [15, 75, 105] : level === 2 ? [15, 75, 105, 165] : [15, 75, 105, 165, 195, 255, 285, 345];
  const pool = level === 1 ? [30, 45, 60] : level === 2 ? L2_POOL : SPEC_ALL;

  let target = 0;
  let dec: Dec = { a: 0, b: 0, sub: false };
  for (let i = 0; i < 100; i++) {
    target = rng.pick(targets);
    const list = decompositions(target, pool, fn === 'tan');
    if (list.length === 0) continue;
    list.sort((p, q) => Math.max(p.a, p.b) - Math.max(q.a, q.b));
    dec = rng.pick(list.slice(0, 3));
    break;
  }
  if (dec.a === 0) throw new Error('suma-resta: sin descomposición');
  let { a, b } = dec;
  const { sub } = dec;
  if (!sub && rng.bool()) [a, b] = [b, a];

  const A = argTex(a, rad);
  const B = argTex(b, rad);
  const T = argTex(target, rad);
  const op: '+' | '-' = sub ? '-' : '+';
  const inv: '+' | '-' = sub ? '+' : '-';
  const sA = sinDeg(a);
  const cA = cosDeg(a);
  const sB = sinDeg(b);
  const cB = cosDeg(b);

  let res: Alg;
  let substituted: string;
  let middle: string;
  let t1: Alg | undefined;
  let tNum: Alg | undefined;
  let tDen: Alg | undefined;
  let askStep: { prompt: string; answer: ReturnType<typeof ans.exact> };

  if (fn === 'sin') {
    t1 = sA.mul(cB);
    const t2 = cA.mul(sB);
    res = sub ? t1.sub(t2) : t1.add(t2);
    substituted = `${parAlg(sA)}\\cdot ${parAlg(cB)} ${op} ${parAlg(cA)}\\cdot ${parAlg(sB)}`;
    middle = joinOp(t1.toLatex(), op, t2.toLatex());
    askStep = { prompt: r`¿Cuánto vale $${fnTex('cos', B)}$?`, answer: ans.exact(cB.toExpr()) };
  } else if (fn === 'cos') {
    t1 = cA.mul(cB);
    const t2 = sA.mul(sB);
    res = sub ? t1.add(t2) : t1.sub(t2);
    substituted = `${parAlg(cA)}\\cdot ${parAlg(cB)} ${inv} ${parAlg(sA)}\\cdot ${parAlg(sB)}`;
    middle = joinOp(t1.toLatex(), inv, t2.toLatex());
    askStep = { prompt: r`¿Cuánto vale $${fnTex('sin', A)}$?`, answer: ans.exact(sA.toExpr()) };
  } else {
    const tA = valueAlg('tan', a);
    const tB = valueAlg('tan', b);
    tNum = sub ? tA.sub(tB) : tA.add(tB);
    tDen = sub ? Alg.ONE.add(tA.mul(tB)) : Alg.ONE.sub(tA.mul(tB));
    res = tNum.div(tDen);
    substituted = `\\frac{${parAlg(tA)} ${op} ${parAlg(tB)}}{1 ${inv} ${parAlg(tA)}\\cdot ${parAlg(tB)}}`;
    middle = `\\frac{${tNum.toLatex()}}{${tDen.toLatex()}}`;
    askStep = { prompt: r`¿Cuánto vale $${fnTex('tan', B)}$?`, answer: ans.exact(tB.toExpr()) };
  }
  if (!sameAlg(res, valueAlg(fn, target))) throw new Error(`suma-resta: ${fn} ${target}° no coincide`);

  const solution = [
    step(
      r`Busca dos ángulos con valores exactos conocidos que sumen o resten $${T}$.`,
      `${T} = ${A} ${op} ${B}`,
    ),
    step(
      r`Escribe la fórmula de ${FORMULA_NAME[fn][sub ? 1 : 0]} y reemplaza $A = ${A}$ y $B = ${B}$.`,
      formulaTex(fn, sub, A, B),
    ),
    step(r`Sustituye los valores exactos de la tabla de ángulos notables.`, `${fnTex(fn as Fn, T)} = ${substituted}`, askStep),
    fn === 'tan'
      ? step(
          r`Opera el numerador y el denominador por separado.`,
          `= ${middle}`,
        )
      : step(r`Multiplica cada par de valores.`, `= ${middle}`),
    step(
      fn === 'tan'
        ? r`Divide y racionaliza para llegar a una sola expresión.`
        : r`Suma (o resta) los dos términos con denominador común.`,
      `= ${res.toLatex()}`,
    ),
  ];

  return {
    statement: r`Usa una fórmula de suma o de resta para hallar el valor exacto de $${fnTex(fn as Fn, T)}$.`,
    answer: ans.exact(res.toExpr()),
    solution,
    hints: [
      r`Elige dos ángulos de la tabla (múltiplos de $30^\circ$ y $45^\circ$) cuya ${sub ? 'resta' : 'suma'} sea $${T}$.`,
      r`Fórmula: $${formulaTex(fn, sub, 'A', 'B')}$.`,
    ],
    answerLatex: res.toLatex(),
    variant: 'valor-exacto',
    seconds: fn === 'tan' ? 180 : 120,
    oracle: { kind: 'value', expr: `${fn}(${radEx(target)})` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer el lado derecho de una fórmula                        */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const fn: Basic = level === 1 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan'] as const);
  const sub = rng.bool();
  const rad = level === 3;
  const targets =
    level === 1 ? [30, 45, 60] : fn === 'tan' ? [30, 60, 120, 150] : [30, 45, 60, 120, 135, 150];
  const poolDeg = [10, 15, 20, 25, 35, 40, 50, 55, 65, 70, 75, 80, 100, 110, 115, 125];
  const pool15 = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165];

  let T = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < 300; i++) {
    T = rng.pick(targets);
    const p = rad ? pool15 : poolDeg;
    if (sub) {
      b = rng.pick(p);
      a = T + b;
    } else {
      a = rng.pick(p);
      b = T - a;
    }
    if (a <= 0 || b <= 0 || a >= 180 || a === b) continue;
    if (fn === 'tan' && (a % 90 === 0 || b % 90 === 0)) continue;
    if (rad && (a % 15 !== 0 || b % 15 !== 0)) continue;
    break;
  }
  if (a <= 0 || b <= 0 || a >= 180 || a === b) throw new Error('reconocer: sin ángulos válidos');

  const A = argTex(a, rad);
  const B = argTex(b, rad);
  const TT = argTex(T, rad);
  const op = sub ? '-' : '+';
  const inv = sub ? '+' : '-';
  const s = (x: string): string => fnTex('sin', x);
  const c = (x: string): string => fnTex('cos', x);
  const tn = (x: string): string => fnTex('tan', x);

  let expr: string;
  if (fn === 'sin') expr = `${s(A)}${c(B)} ${op} ${c(A)}${s(B)}`;
  else if (fn === 'cos') expr = `${c(A)}${c(B)} ${inv} ${s(A)}${s(B)}`;
  else expr = `\\frac{${tn(A)} ${op} ${tn(B)}}{1 ${inv} ${tn(A)}${tn(B)}}`;

  const value = valueAlg(fn, T);
  const angleAsk = rad
    ? { prompt: r`¿Cuánto vale $A ${op} B$? Escribe el ángulo en radianes (por ejemplo, 5pi/12).`, answer: ans.exact(radEx(T)) }
    : { prompt: r`¿Cuánto vale $A ${op} B$, en grados?`, answer: ans.num(T) };

  return {
    statement: r`Halla el valor exacto de la expresión (sin calculadora):

$$${expr}$$`,
    answer: ans.exact(value.toExpr()),
    solution: [
      step(
        r`La expresión tiene la forma del lado derecho de la fórmula de ${FORMULA_NAME[fn][sub ? 1 : 0]}. Úsala al revés para condensarla en una sola función.`,
        formulaTex(fn, sub, 'A', 'B'),
      ),
      step(
        r`Con $A = ${A}$ y $B = ${B}$, calcula el ángulo del lado izquierdo.`,
        `A ${op} B = ${A} ${op} ${B} = ${TT}`,
        angleAsk,
      ),
      step(
        r`Evalúa la función en ese ángulo notable.`,
        `${fnTex(fn as Fn, TT)} = ${value.toLatex()}`,
      ),
    ],
    hints: [
      r`Compara la expresión con la fórmula de ${FORMULA_NAME[fn][sub ? 1 : 0]}: ¿qué ángulos hacen el papel de $A$ y $B$?`,
      r`La expresión completa equivale a ${fn === 'sin' ? 'un seno' : fn === 'cos' ? 'un coseno' : 'una tangente'} de $A ${op} B$.`,
    ],
    answerLatex: value.toLatex(),
    variant: 'reconocer-formula',
    seconds: 90,
    oracle: { kind: 'value', expr: `${fn}(${radEx(T)})` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a partir de datos (seno de uno, coseno del otro)                */
/* -------------------------------------------------------------------------- */

const asinOf = (s: Frac): string => `asin((${s.toExpr()}))`;
const acosOf = (c: Frac): string => `acos((${c.toExpr()}))`;

function desdeDatos(rng: Rng, level: Level): Problem {
  const fn: Basic = level === 1 ? rng.pick(['sin', 'cos'] as const) : level === 2 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan', 'tan'] as const);
  const sub = level === 1 ? false : rng.bool();
  const quads: Quadrant[] = level === 1 ? [1] : [1, 2, 3, 4];

  for (let i = 0; i < 400; i++) {
    const qa = rng.pick(quads);
    const qb = rng.pick(quads);
    const ta = rng.pick(TRIPLES);
    const tb = rng.pick(TRIPLES);
    const sa = Frac.of(QUAD_SIGNS[qa].sin * ta[0], ta[2]); // sen α (dato)
    const ca = Frac.of(QUAD_SIGNS[qa].cos * ta[1], ta[2]);
    const cb = Frac.of(QUAD_SIGNS[qb].cos * tb[1], tb[2]); // cos β (dato)
    const sb = Frac.of(QUAD_SIGNS[qb].sin * tb[0], tb[2]);

    const sinRes = sub ? sa.mul(cb).sub(ca.mul(sb)) : sa.mul(cb).add(ca.mul(sb));
    const cosRes = sub ? ca.mul(cb).add(sa.mul(sb)) : ca.mul(cb).sub(sa.mul(sb));
    let value: Frac;
    let tA: Frac | null = null;
    let tB: Frac | null = null;
    let num: Frac | null = null;
    let den: Frac | null = null;
    if (fn === 'sin') value = sinRes;
    else if (fn === 'cos') value = cosRes;
    else {
      if (cosRes.isZero()) continue;
      tA = sa.div(ca);
      tB = sb.div(cb);
      num = sub ? tA.sub(tB) : tA.add(tB);
      den = sub ? Frac.of(1).add(tA.mul(tB)) : Frac.of(1).sub(tA.mul(tB));
      if (den.isZero()) continue;
      value = num.div(den);
      if (!value.equals(sinRes.div(cosRes))) throw new Error('desdeDatos: tan no coincide');
    }
    if (value.isZero() || value.abs().equals(Frac.of(1))) continue;
    if (fn !== 'tan' && value.d > 1000) continue;
    if (fn === 'tan' && (value.d > 200 || value.n > 400 || value.n < -400)) continue;
    // Para distinguir los casos: evita que ambos ángulos sean el mismo dato.
    if (sa.equals(cb)) continue;

    const op: '+' | '-' = sub ? '-' : '+';
    const inv: '+' | '-' = sub ? '+' : '-';
    const fnT = FN_TEX[fn];
    const signWord = (q: Quadrant, f: 'sen' | 'cos'): string => {
      const v = f === 'sen' ? QUAD_SIGNS[q].sin : QUAD_SIGNS[q].cos;
      return v > 0 ? 'positivo' : 'negativo';
    };
    const statement = r`Sea $\alpha$ un ángulo del cuadrante ${ROMAN[qa]} con $\sen\alpha = ${sa.toLatex()}$, y sea $\beta$ un ángulo del cuadrante ${ROMAN[qb]} con $\cos\beta = ${cb.toLatex()}$. Halla $${fnT}(\alpha ${op} \beta)$ como fracción reducida.`;

    const aDist = Frac.of(ta[1], ta[2]);
    const bDist = Frac.of(tb[0], tb[2]);
    const cosStep = step(
      r`Con la identidad pitagórica, $\cos^2\alpha = 1 - \sen^2\alpha = 1 - \left(${sa.toLatex()}\right)^{2} = ${aDist.mul(aDist).toLatex()}$, así que $\cos\alpha = \pm ${aDist.toLatex()}$. En el cuadrante ${ROMAN[qa]} el coseno es ${signWord(qa, 'cos')}.`,
      `\\cos\\alpha = ${ca.toLatex()}`,
      { prompt: r`¿Cuánto vale $\cos\alpha$?`, answer: ans.frac(ca) },
    );
    const sinStep = step(
      r`Igual: $\sen^2\beta = 1 - \cos^2\beta = ${bDist.mul(bDist).toLatex()}$, así que $\sen\beta = \pm ${bDist.toLatex()}$. En el cuadrante ${ROMAN[qb]} el seno es ${signWord(qb, 'sen')}.`,
      `\\sen\\beta = ${sb.toLatex()}`,
      { prompt: r`¿Cuánto vale $\sen\beta$?`, answer: ans.frac(sb) },
    );

    const solution = [cosStep, sinStep];
    const divTex = (n: Frac, d: Frac): string => (d.equals(Frac.of(1)) ? n.toLatex() : `\\frac{${n.toLatex()}}{${d.toLatex()}}`);
    if (fn === 'sin') {
      const t1 = sa.mul(cb);
      const t2 = ca.mul(sb);
      solution.push(
        step(
          r`Escribe la fórmula del seno de una ${sub ? 'resta' : 'suma'} y sustituye los cuatro valores.`,
          `\\sen(\\alpha ${op} \\beta) = \\sen\\alpha\\cos\\beta ${op} \\cos\\alpha\\sen\\beta = ${parFrac(sa)}\\cdot ${parFrac(cb)} ${op} ${parFrac(ca)}\\cdot ${parFrac(sb)}`,
        ),
        step(r`Multiplica y combina.`, `= ${joinOp(t1.toLatex(), op, t2.toLatex())} = ${value.toLatex()}`),
      );
    } else if (fn === 'cos') {
      const t1 = ca.mul(cb);
      const t2 = sa.mul(sb);
      solution.push(
        step(
          r`Escribe la fórmula del coseno de una ${sub ? 'resta' : 'suma'} (ojo con el signo) y sustituye.`,
          `\\cos(\\alpha ${op} \\beta) = \\cos\\alpha\\cos\\beta ${inv} \\sen\\alpha\\sen\\beta = ${parFrac(ca)}\\cdot ${parFrac(cb)} ${inv} ${parFrac(sa)}\\cdot ${parFrac(sb)}`,
        ),
        step(r`Multiplica y combina.`, `= ${joinOp(t1.toLatex(), inv, t2.toLatex())} = ${value.toLatex()}`),
      );
    } else {
      solution.push(
        step(
          r`Calcula las tangentes con $\tan = \frac{\sen}{\cos}$.`,
          `\\tan\\alpha = ${tA!.toLatex()}, \\quad \\tan\\beta = ${tB!.toLatex()}`,
          { prompt: r`¿Cuánto vale $\tan\alpha$?`, answer: ans.frac(tA!) },
        ),
        step(
          r`Escribe la fórmula de la tangente de una ${sub ? 'resta' : 'suma'} y sustituye.`,
          `\\tan(\\alpha ${op} \\beta) = \\frac{\\tan\\alpha ${op} \\tan\\beta}{1 ${inv} \\tan\\alpha\\tan\\beta} = \\frac{${parFrac(tA!)} ${op} ${parFrac(tB!)}}{1 ${inv} ${parFrac(tA!)}${parFrac(tB!)}}`,
        ),
        step(
          r`Opera numerador y denominador, y divide.`,
          `= ${divTex(num!, den!)} = ${value.toLatex()}`,
        ),
      );
    }

    const A = `${asinOf(sa)}`;
    const alpha = QUAD_SIGNS[qa].cos > 0 ? A : `(pi - ${A})`;
    const B = acosOf(cb);
    const beta = QUAD_SIGNS[qb].sin > 0 ? B : `(2pi - ${B})`;
    return {
      statement,
      answer: ans.frac(value),
      solution,
      hints: [
        r`Te falta $\cos\alpha$ y $\sen\beta$: encuéntralos con $\sen^2 + \cos^2 = 1$ y el signo que corresponde a cada cuadrante.`,
        r`Recuerda la fórmula: $${formulaTex(fn, sub, '\\alpha', '\\beta')}$.`,
      ],
      variant: 'desde-datos',
      seconds: fn === 'tan' ? 240 : 180,
      oracle: { kind: 'value', expr: `${fn}(${alpha} ${op} ${beta})` },
    };
  }
  throw new Error('desdeDatos: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: expandir con una variable                                      */
/* -------------------------------------------------------------------------- */

const THETA_1: [number, number][] = [[1, 6], [1, 4], [1, 3]];
const THETA_2: [number, number][] = [...THETA_1, [2, 3], [3, 4], [5, 6]];
const THETA_3: [number, number][] = [...THETA_2, [7, 6], [5, 4], [4, 3], [5, 3], [7, 4], [11, 6]];

function expandirX(rng: Rng, level: Level): Problem {
  const fn: 'sin' | 'cos' = rng.pick(['sin', 'cos'] as const);
  const sub = level === 1 ? false : rng.bool();
  const [n, d] = rng.pick(level === 1 ? THETA_1 : level === 2 ? THETA_2 : THETA_3);
  const th = fmt.pi(n, d);
  const op = sub ? '-' : '+';
  const cosT = trigExact('cos', n, d);
  const sgn = fn === 'sin' ? (sub ? -1 : 1) : sub ? 1 : -1;
  const sinT = trigExact('sin', sgn * n, d);
  const sinPos = trigExact('sin', n, d);

  const first = fn === 'sin' ? r`\sen x` : r`\cos x`;
  const second = fn === 'sin' ? r`\cos x` : r`\sen x`;
  const lhs = `${fn === 'sin' ? r`\sen` : r`\cos`}\\left(x ${op} ${th}\\right)`;
  const formula = fn === 'sin'
    ? `${r`\sen`}(x ${op} \\theta) = ${r`\sen x`}\\cos\\theta ${op} ${r`\cos x`}${r`\sen`}\\theta`
    : `\\cos(x ${op} \\theta) = \\cos x\\cos\\theta ${sub ? '+' : '-'} ${r`\sen x`}${r`\sen`}\\theta`;

  return {
    statement: r`Con una fórmula de ${fn === 'sin' ? 'seno' : 'coseno'} de ${sub ? 'una resta' : 'una suma'}, escribe $$${lhs} = A\,${first} + B\,${second}$$ y halla los valores exactos de $A$ y $B$.`,
    answer: ans.multi([
      [r`$A =$`, ans.exact(cosT.expr)],
      [r`$B =$`, ans.exact(sinT.expr)],
    ]),
    solution: [
      step(
        r`Aplica la fórmula con el ángulo variable $x$ y el ángulo fijo $\theta = ${th}$.`,
        formula,
      ),
      step(
        r`Calcula los valores exactos de $\cos ${th}$ y $\sen ${th}$.`,
        `\\cos ${th} = ${cosT.latex}, \\quad ${r`\sen`} ${th} = ${sinPos.latex}`,
        { prompt: r`¿Cuánto vale $\sen ${th}$?`, answer: ans.exact(sinPos.expr) },
      ),
      step(
        r`Sustituye y agrupa: el coeficiente de $${first}$ es $A$ y el de $${second}$ es $B$ (con su signo).`,
        `${lhs} = ${cosT.latex}\\,${first} ${sinT.latex.startsWith('-') ? '-' : '+'} ${sinT.latex.replace(/^-/, '')}\\,${second}`,
      ),
    ],
    hints: [
      r`Fórmula: $${formula}$.`,
      r`$A$ es el valor de coseno de $\theta$; $B$ lleva el signo que pone la fórmula.`,
    ],
    variant: 'expandir-x',
    seconds: 100,
    oracle: [
      { kind: 'value', expr: `cos(${ex_pi(n, d)})`, part: 0 },
      { kind: 'value', expr: `sin(${ex_pi(sgn * n, d)})`, part: 1 },
    ],
  };
}

const ex_pi = (n: number, d: number): string => radEx(Math.round((n * 180) / d));

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/suma-resta',

  lesson: {
    intro: r`El seno, el coseno y la tangente de una suma de ángulos **no** son la suma de sus valores: $\sen(A + B) \neq \sen A + \sen B$. Existen fórmulas exactas que lo resuelven, y con ellas puedes hallar valores como $\sen 75^\circ$ a partir de los ángulos notables que ya conoces ($30^\circ$, $45^\circ$, $60^\circ$) y simplificar expresiones que tienen esa forma.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sen(x + 0.8)$. La curva \rojo{roja} punteada es $\sen x\cos 0.8 + \cos x\sen 0.8$, la fórmula de suma: coincide con la azul en todo punto. La curva gris es el error clásico, $\sen x + \sen 0.8$, que solo sube la gráfica y no la desplaza: es otra curva. En la segunda figura, el rayo \naranja{naranja} marca $30^\circ$, el \azul{azul} marca $45^\circ$ y el \verde{verde} marca $75^\circ = 45^\circ + 30^\circ$; sus coordenadas en el círculo unitario son (coseno, seno), y las fórmulas de suma calculan las coordenadas del rayo verde a partir de las de los otros dos.`,
      figures: [
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-2.3, 2.3],
            piTicks: true,
            fns: [
              { expr: 'sin(x + 0.8)', color: 'azul' },
              { expr: 'sin(x)*cos(0.8) + cos(x)*sin(0.8)', color: 'rojo', dashed: true },
              { expr: 'sin(x) + sin(0.8)', color: 'gris' },
            ],
            alt: `Tres curvas: la gráfica de seno de x más 0.8 en azul y la fórmula de suma en rojo punteado, que coinciden exactamente, y la gráfica de seno de x más seno de 0.8 en gris, que es una curva distinta.`,
          }),
          caption: r`\azul{$\sen(x+0.8)$} y \rojo{la fórmula de suma} coinciden; $\sen x + \sen 0.8$ (gris) no.`,
        },
        {
          figure: graph({
            x: [-0.2, 1.3],
            y: [-0.2, 1.2],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 1.5708], color: 'gris' }],
            segments: [
              { from: [0, 0], to: ['cos(pi/6)', 'sin(pi/6)'], color: 'naranja', label: r`30^\circ` },
              { from: [0, 0], to: ['cos(pi/4)', 'sin(pi/4)'], color: 'azul', label: r`45^\circ` },
              { from: [0, 0], to: ['cos(5pi/12)', 'sin(5pi/12)'], color: 'verde', label: r`75^\circ` },
            ],
            points: [
              { x: 'cos(pi/6)', y: 'sin(pi/6)', color: 'naranja' },
              { x: 'cos(pi/4)', y: 'sin(pi/4)', color: 'azul' },
              { x: 'cos(5pi/12)', y: 'sin(5pi/12)', color: 'verde' },
            ],
            alt: `Cuarto de círculo unitario con tres rayos desde el origen: uno naranja a treinta grados, uno azul a cuarenta y cinco grados y uno verde a setenta y cinco grados.`,
          }),
          caption: r`\verde{$75^\circ$} $=$ \azul{$45^\circ$} $+$ \naranja{$30^\circ$}: sus coordenadas salen de las fórmulas de suma.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Suma`, r`Resta`],
            rows: [
              [r`Seno`, r`$\sen A\cos B + \cos A\sen B$`, r`$\sen A\cos B - \cos A\sen B$`],
              [r`Coseno`, r`$\cos A\cos B - \sen A\sen B$`, r`$\cos A\cos B + \sen A\sen B$`],
              [r`Tangente`, r`$\frac{\tan A + \tan B}{1 - \tan A\tan B}$`, r`$\frac{\tan A - \tan B}{1 + \tan A\tan B}$`],
            ],
            alt: `Tabla con las fórmulas de seno, coseno y tangente de una suma y de una resta de ángulos.`,
          }),
          caption: r`Fíjate: en el seno los signos se conservan; en el coseno y en el denominador de la tangente se invierten.`,
        },
      ],
    },

    auditory: {
      script:
        'Una trampa muy común es creer que el seno de una suma es la suma de los senos. No lo es. Prueba con treinta grados más treinta grados: el seno de sesenta grados es raíz de tres entre dos, pero seno de treinta más seno de treinta da uno. Distinto. ' +
        'Lo correcto es esto. El seno de una suma es seno del primero por coseno del segundo, más coseno del primero por seno del segundo. En el seno, el signo se conserva: suma con suma, resta con resta. ' +
        'El coseno de una suma es coseno por coseno, menos seno por seno. Aquí el signo se invierte: si sumas los ángulos, restas los productos. ' +
        'La tangente de una suma es tangente más tangente, entre uno menos el producto de las tangentes. Otra vez se invierte el signo abajo. ' +
        'Para un ángulo como setenta y cinco grados, escríbelo como cuarenta y cinco más treinta, usa los valores exactos que ya conoces, multiplica y suma.',
      mnemonic: 'Seno conserva el signo; coseno lo invierte; la tangente conserva arriba e invierte abajo.',
      selfTalk: 'Con tus palabras: ¿por qué el seno de una suma no es la suma de los senos? Dame un ejemplo con números.',
    },

    reading: {
      text: r`**Definición.** Para cualesquiera ángulos $A$ y $B$:

$$\sen(A \pm B) = \sen A\cos B \pm \cos A\sen B$$
$$\cos(A \pm B) = \cos A\cos B \mp \sen A\sen B$$
$$\tan(A \pm B) = \frac{\tan A \pm \tan B}{1 \mp \tan A\tan B}$$

(en cada fórmula se toman los signos de arriba para la suma y los de abajo para la resta). La de la tangente vale cuando $\tan A$, $\tan B$ y $\tan(A \pm B)$ están definidas.

**Procedimiento para un valor exacto.**

1. Escribe el ángulo como suma o resta de dos ángulos notables (múltiplos de $30^\circ$ o $45^\circ$), por ejemplo $75^\circ = 45^\circ + 30^\circ$.
2. Elige la fórmula de la función pedida.
3. Sustituye los valores exactos de cada ángulo.
4. Multiplica, combina y simplifica (en la tangente, racionaliza si hace falta).

**Para reconocer una fórmula.** Si una expresión tiene la forma del lado derecho, se condensa en una sola función de $A \pm B$.

**Notas.**

- En general $\sen(A + B) \neq \sen A + \sen B$ (por ejemplo, con $A = B = 30^\circ$).
- Si conoces $\sen\alpha$ y el cuadrante, obtienes $\cos\alpha = \pm\sqrt{1 - \sen^2\alpha}$ con el signo del cuadrante.`,
      terms: [
        { term: 'Ángulo notable', def: r`Ángulo cuyo seno y coseno se conocen con exactitud: múltiplos de $30^\circ$ y de $45^\circ$.` },
        { term: 'Fórmula de suma y resta', def: r`Igualdad que expresa $\sen$, $\cos$ o $\tan$ de $A \pm B$ en términos de las funciones de $A$ y de $B$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ y mira tres curvas: \azul{$\sen(x + a)$}, la \rojo{fórmula de suma} (con el mismo $a$) y $\sen x + \sen a$ en gris. **Predice**: ¿para qué valores de $a$ crees que la gris coincidiría con la azul? Recorre todo el deslizador y comprueba. Luego mira las lecturas de abajo: la primera y la segunda siempre valen lo mismo, la tercera no. Busca un valor de $a$ donde las tres coincidan y explica por qué ocurre. Por último, escribe a mano $\sen 75^\circ$ como $\sen(45^\circ + 30^\circ)$ y compáralo con una calculadora.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [-6.6, 6.6],
          y: [-2.3, 2.3],
          piTicks: true,
          fns: [
            { expr: 'sin(x + a)', color: 'azul' },
            { expr: 'sin(x)*cos(a) + cos(x)*sin(a)', color: 'rojo', dashed: true },
            { expr: 'sin(x) + sin(a)', color: 'gris' },
          ],
          alt: `Tres curvas que dependen de a: seno de x más a, la fórmula de suma que coincide con ella, y seno de x más seno de a, que es distinta salvo cuando a vale cero.`,
        }),
        readouts: [
          { label: r`$\sen(a + 1)$`, expr: 'sin(a + 1)', decimals: 3 },
          { label: r`$\sen a\cos 1 + \cos a\sen 1$`, expr: 'sin(a)*cos(1) + cos(a)*sin(1)', decimals: 3 },
          { label: r`$\sen a + \sen 1$`, expr: 'sin(a) + sin(1)', decimals: 3 },
        ],
        prompt: r`La \azul{azul} y la \rojo{roja} nunca se separan; la gris solo coincide por completo con ellas cuando $a = 0$; con otros valores solo las cruza en algunos puntos.`,
      },
    },

    formulas: [
      r`\sen(A \pm B) = \sen A\cos B \pm \cos A\sen B`,
      r`\cos(A \pm B) = \cos A\cos B \mp \sen A\sen B`,
      r`\tan(A \pm B) = \frac{\tan A \pm \tan B}{1 \mp \tan A\tan B}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen(A + B) = \sen A + \sen B$`,
        right: r`$\sen(A + B) = \sen A\cos B + \cos A\sen B$`,
        why: r`Las funciones trigonométricas no son lineales. Comprueba con $A = B = 30^\circ$: $\sen 60^\circ = \frac{\sqrt{3}}{2}$, pero $\sen 30^\circ + \sen 30^\circ = 1$.`,
      },
      {
        wrong: r`$\cos(A + B) = \cos A\cos B + \sen A\sen B$`,
        right: r`$\cos(A + B) = \cos A\cos B - \sen A\sen B$`,
        why: r`En el coseno el signo se invierte respecto al de los ángulos. Comprueba con $A = B = 45^\circ$: $\cos 90^\circ = 0$ y la fórmula correcta da $\frac{1}{2} - \frac{1}{2} = 0$, pero con el signo cambiado daría $1$.`,
      },
      {
        wrong: r`$\tan(A + B) = \frac{\tan A + \tan B}{1 + \tan A\tan B}$`,
        right: r`$\tan(A + B) = \frac{\tan A + \tan B}{1 - \tan A\tan B}$`,
        why: r`El denominador invierte el signo, igual que el coseno. Si dudas, deduce la fórmula de $\frac{\sen(A+B)}{\cos(A+B)}$.`,
      },
    ],

    realWorld: r`Las fórmulas de suma explican por qué dos ondas del mismo tamaño y distinta fase se combinan en una sola onda (señales de radio, sonido, corriente alterna), y son la base de las fórmulas de ángulo doble y mitad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'reconocer-formula':
        return reconocer(rng, level);
      case 'desde-datos':
        return desdeDatos(rng, level);
      case 'expandir-x':
        return expandirX(rng, level);
      default:
        return valorExacto(rng, level);
    }
  },
});
