/**
 * Integración por partes repetida (método tabular), integrales cíclicas (e^{ax}·sen bx, e^{ax}·cos bx)
 * y por partes en integrales definidas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, LEAD_INT, antiTraps, expEx, expTex, fnEx, fnTex, sumEx, sumTex, type Term } from './_tecnicas-integracion-a';

const VARIANTS = ['repetida', 'ciclica', 'definida-exp-trig', 'definida-log-inversa'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'exp' | 'sen' | 'cos';

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                  */
/* -------------------------------------------------------------------------- */

/** j-ésima antiderivada (sin constantes) de F(kx): coeficiente y función. */
function wSeq(kind: Kind, k: number, j: number): { c: Frac; fn: Kind; tex: string; ex: string } {
  if (kind === 'exp') return { c: F(1, k ** j), fn: 'exp', tex: expTex(k), ex: expEx(k) };
  const cyc: [Kind, number][] = kind === 'sen' ? [['sen', 1], ['cos', -1], ['sen', -1], ['cos', 1]] : [['cos', 1], ['sen', 1], ['cos', -1], ['sen', -1]];
  const [fn, sg] = cyc[j % 4]!;
  return { c: F(sg, k ** j), fn, tex: fnTex(fn as 'sen' | 'cos', k), ex: fnEx(fn as 'sen' | 'cos', k) };
}

const wTex = (w: { c: Frac; tex: string }): string => fmt.coef(w.c, w.tex);

/** Un polinomio como factor: sin paréntesis si es un solo término. */
function polyFactor(p: Poly): string {
  const nz = p.coefs().filter((c) => !c.isZero()).length;
  const t = p.toLatex('x');
  return nz <= 1 ? t : `\\left(${t}\\right)`;
}

/** ∫ p(x)·F(kx) dx = Σ (−1)^j p^{(j)} W_{j+1}, en sumandos; `alt = false` quita la alternancia de signos (error típico). */
function buildAnti(p: Poly, kind: Kind, k: number, alt = true): Term[] {
  const acc = new Map<Kind, Poly>();
  let pj = p;
  for (let j = 0; pj.degree >= 0 && !(pj.degree === 0 && pj.lead.isZero()); j++) {
    const w = wSeq(kind, k, j + 1);
    const sign = alt && j % 2 === 1 ? -1 : 1;
    const add = pj.scale(w.c.mul(sign));
    acc.set(w.fn, (acc.get(w.fn) ?? Poly.constant(0)).add(add));
    if (pj.degree === 0) break;
    pj = pj.deriv();
  }
  const out: Term[] = [];
  const maxDeg = Math.max(...[...acc.values()].map((q) => q.degree));
  for (let d = maxDeg; d >= 0; d--) {
    for (const fn of ['exp', 'sen', 'cos'] as Kind[]) {
      const q = acc.get(fn);
      if (!q) continue;
      const c = q.coef(d);
      if (c.isZero()) continue;
      const fT = fn === 'exp' ? expTex(k) : fnTex(fn, k);
      const fE = fn === 'exp' ? expEx(k) : fnEx(fn, k);
      out.push({ c, tex: d === 0 ? fT : `${d === 1 ? 'x' : `x^{${d}}`}${fT}`, ex: d === 0 ? fE : `${d === 1 ? 'x' : `x^${d}`}*${fE}` });
    }
  }
  return out;
}

const eT = (m: number): string => (m === 1 ? 'e' : `e^{${m}}`);
const eE = (m: number): string => (m === 1 ? 'e' : `e^${m < 0 ? `(${m})` : m}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: partes repetida                                                */
/* -------------------------------------------------------------------------- */

function repetida(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['exp', 'sen', 'cos'] as const);
  let p: Poly;
  let k: number;
  if (level === 1) {
    p = Poly.of(1, 0, 0);
    k = kind === 'exp' ? rng.pick([1, 2, -1]) : 1;
  } else if (level === 2) {
    const a = rng.pick([1, 1, 2, 3, -1]);
    const b = rng.bool(0.5) ? rng.intNZ(-4, 4) : 0;
    p = Poly.of(a, b, 0);
    k = kind === 'exp' ? rng.pick([1, 2, 3, -1, -2]) : rng.pick([1, 2, 3]);
  } else if (rng.bool(0.45)) {
    p = rng.bool(0.5) ? Poly.of(1, 0, 0, 0) : Poly.of(rng.pick([1, 2, -1]), rng.pick([0, 3, -2]), 0, 0);
    k = kind === 'exp' ? rng.pick([1, 2, -1]) : rng.pick([1, 2]);
  } else {
    p = Poly.of(rng.pick([1, 2, 3, -1, -2]), rng.intNZ(-5, 5), rng.intNZ(-5, 5));
    k = kind === 'exp' ? rng.pick([1, 2, 3, -1, -2]) : rng.pick([1, 2, 3]);
  }
  const n = p.degree;
  const Ftex = kind === 'exp' ? expTex(k) : fnTex(kind, k);
  const Fex = kind === 'exp' ? expEx(k) : fnEx(kind, k);
  const pFac = polyFactor(p);
  const integrand = `${pFac}\\,${Ftex}`;
  const f = `(${p.toExpr('x')})*${Fex}`;
  const terms = buildAnti(p, kind, k);
  const answerEx = sumEx(terms);

  // Derivadas de p y antiderivadas sucesivas de dv
  const ders: Poly[] = [p];
  for (let j = 1; j <= n; j++) ders.push(ders[j - 1]!.deriv());
  const W = (j: number) => wSeq(kind, k, j);
  const prod = (j: number): string => `${polyFactor(ders[j]!)}\\left(${wTex(W(j + 1))}\\right)`;
  const integ = (j: number): string => `\\int ${polyFactor(ders[j]!)}\\left(${wTex(W(j))}\\right)\\dd x`;

  const solution = [
    step(
      r`El polinomio tiene grado $${n}$: hay que aplicar partes $${n}$ veces, cada vez derivando el polinomio (baja de grado) e integrando la otra parte. Primera aplicación con $u = ${p.toLatex('x')}$ y $\dd v = ${Ftex}\,\dd x$.`,
      r`\int ${integrand}\,\dd x = ${prod(0)} - ${integ(1)}`,
    ),
    step(
      r`La integral que queda sigue siendo un producto, pero con un polinomio de un grado menos. Aplica partes otra vez: $u = ${ders[1]!.toLatex('x')}$ y $\dd v = ${wTex(W(1))}\,\dd x$.`,
      r`${integ(1)} = ${prod(1)} - ${integ(2)}`,
      { prompt: r`¿Cuánto vale $v = \int ${wTex(W(1))}\,\dd x$ (sin constante)?`, answer: ans.expr(ex.coef(W(2).c, W(2).ex), { vars: ['x'] }) },
    ),
    ...(n === 3
      ? [
          step(
            r`Otra vez: ahora $u = ${ders[2]!.toLatex('x')}$ y $\dd v = ${wTex(W(2))}\,\dd x$.`,
            r`${integ(2)} = ${prod(2)} - ${integ(3)}`,
          ),
        ]
      : []),
    step(
      r`El polinomio ya es constante, así que la última integral es directa.`,
      r`${integ(n)} = ${prod(n)}`,
    ),
    step(
      r`Sustituye hacia atrás (los signos se alternan: $+,\ -,\ +,\ \ldots$) y junta todo con la constante.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];

  return {
    variant: 'repetida',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 120 : level === 2 ? 150 : 210,
    hints: [
      r`Elige $u$ como el polinomio y $\dd v = ${Ftex}\,\dd x$. Tendrás que repetir el procedimiento hasta que el polinomio se convierta en una constante.`,
      r`Los signos se alternan: $+$ el primer producto, $-$ el segundo, $+$ el tercero… Cada integración de $\dd v$ trae su factor de la regla de la cadena.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      { expr: sumEx(buildAnti(p, kind, k, false)), message: r`Los signos deben alternarse: $+,\ -,\ +,\ \ldots$ Cada aplicación de partes resta la integral siguiente.` },
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: integrales cíclicas                                            */
/* -------------------------------------------------------------------------- */

function ciclica(rng: Rng, level: Level): Problem {
  const trig = rng.pick(['sen', 'cos'] as const);
  let a = 1;
  let b = 1;
  if (level === 1) {
    a = 1;
    b = rng.pick([1, 1, 2]);
  } else if (level === 2) {
    a = rng.pick([1, 2, 3, -1]);
    b = rng.pick([1, 2, 3]);
  } else {
    a = rng.pick([2, 3, -2, -3, 4, -1, 5]);
    b = rng.pick([2, 3, 4, 1]);
  }
  const D = a * a + b * b;
  const eax = expTex(a);
  const Tb = fnTex(trig, b);
  const Ob = fnTex(trig === 'sen' ? 'cos' : 'sen', b);
  const eaxEx = expEx(a);
  const integrand = `${eax}${Tb}`;
  const f = `${eaxEx}*${fnEx(trig, b)}`;
  const own = trig === 'sen' ? F(a, D) : F(a, D); // coeficiente de e^{ax}·(misma función)
  const other = trig === 'sen' ? F(-b, D) : F(b, D); // coeficiente de e^{ax}·(la otra)
  const terms: Term[] = [
    { c: own, tex: `${eax}${Tb}`, ex: `${eaxEx}*${fnEx(trig, b)}` },
    { c: other, tex: `${eax}${Ob}`, ex: `${eaxEx}*${fnEx(trig === 'sen' ? 'cos' : 'sen', b)}` },
  ];
  const answerEx = sumEx(terms);
  const I = r`I`;
  // Primera aplicación: I = (1/a) e^{ax} T − s(b/a) ∫ e^{ax} O,  s = +1 para sen (resta) y −1 para cos (suma)
  const s1 = trig === 'sen' ? -1 : 1;
  const first = fmt.terms([[F(1, a), `${eax}${Tb}`], [F(s1 * b, a), r`\int ${eax}${Ob}\,\dd x`]]);
  const J = r`\int ${eax}${Ob}\,\dd x`;
  // Segunda aplicación sobre J (la otra función): J = (1/a) e^{ax} O + s2 (b/a) I,  s2 = +1 si O = cos (J=∫e^{ax}cos: suma), −1 si O = sen
  const s2 = trig === 'sen' ? 1 : -1;
  const second = fmt.terms([[F(1, a), `${eax}${Ob}`], [F(s2 * b, a), I]]);
  // Sustitución: I = (1/a) e^{ax}T − ... − (b²/a²) I
  const rhs = trig === 'sen'
    ? [{ c: F(1, a), tex: `${eax}${Tb}` }, { c: F(-b, a * a), tex: `${eax}${Ob}` }]
    : [{ c: F(1, a), tex: `${eax}${Tb}` }, { c: F(b, a * a), tex: `${eax}${Ob}` }];
  const coefI = F(D, a * a);
  const solution = [
    step(
      r`Llama $I$ a la integral. Aplica partes con $u = ${Tb}$ y $\dd v = ${eax}\,\dd x$ (así $v = ${fmt.coef(F(1, a), eax)}$). Aparece una integral parecida, con la otra función trigonométrica.`,
      r`I = ${first}`,
    ),
    step(
      r`Aplica partes a la nueva integral, **conservando la misma elección**: $u = ${Ob}$ y $\dd v = ${eax}\,\dd x$. Reaparece $I$.`,
      r`${J} = ${second}`,
    ),
    step(
      r`Sustituye la segunda igualdad en la primera: la integral original aparece en los dos lados, así que se trata como una incógnita.`,
      r`I = ${fmt.terms(rhs.map((t) => [t.c, t.tex] as const))} - ${fmt.coef(F(b * b, a * a), 'I')}`,
    ),
    step(
      r`Pasa el término con $I$ al lado izquierdo: queda un coeficiente ante $I$.`,
      r`${fmt.coef(coefI, 'I')} = ${fmt.terms(rhs.map((t) => [t.c, t.tex] as const))}`,
      { prompt: r`Al pasar $${fmt.coef(F(b * b, a * a), 'I')}$ al lado izquierdo se suma a $I$. ¿Qué coeficiente tiene $I$ ahora?`, answer: ans.frac(coefI) },
    ),
    step(
      r`Divide ambos lados entre el coeficiente de $I$ y agrega la constante de integración.`,
      r`I = ${sumTex(terms)} + C`,
    ),
  ];
  return {
    variant: 'ciclica',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 150 : level === 2 ? 190 : 230,
    hints: [
      r`Aplica partes dos veces, siempre con $\dd v = ${eax}\,\dd x$ y $u$ la función trigonométrica. Después de la segunda vez la integral original reaparece.`,
      r`Trata la integral original como una incógnita $I$: pasa los términos con $I$ al mismo lado y despeja dividiendo.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      {
        expr: sumEx([
          { c: F(a, 1), tex: '', ex: terms[0]!.ex },
          { c: F(trig === 'sen' ? -b : b, 1), tex: '', ex: terms[1]!.ex },
        ]),
        message: r`Falta dividir entre $a^{2} + b^{2}$ al despejar $I$: el coeficiente de $I$ en el lado izquierdo no es $1$.`,
      },
      {
        expr: sumEx([
          { c: own, tex: '', ex: terms[0]!.ex },
          { c: other.neg(), tex: '', ex: terms[1]!.ex },
        ]),
        message: r`Cuida el signo del segundo término: depende de si la integral es de seno o de coseno.`,
      },
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: definidas con exponencial o trigonométrica                     */
/* -------------------------------------------------------------------------- */

function definidaExpTrig(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['exp', 'sen', 'cos'] as const);
  let a = 1;
  let c = 0;
  let k = 1;
  let t = F(1, 2); // θ = t·π (solo trigonométricas)
  let bE = 1; // límite superior (exponencial)
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      a = 1;
      c = 0;
      k = kind === 'exp' ? rng.pick([1, 2, -1]) : 1;
      t = rng.pick([F(1, 2), F(1)]);
      bE = 1;
    } else if (level === 2) {
      a = rng.pick([1, 2, 3, -1]);
      c = 0;
      k = kind === 'exp' ? rng.pick([1, 2, -1, 3]) : rng.pick([1, 2, 3]);
      t = rng.pick([F(1, 2), F(1), F(2)]);
      bE = rng.pick([1, 1, 2]);
    } else {
      a = rng.intNZ(-4, 4);
      c = rng.intNZ(-4, 4);
      k = kind === 'exp' ? rng.pick([1, 2, -1, -2, 3]) : rng.pick([1, 2, 3]);
      t = rng.pick([F(1, 2), F(1), F(2)]);
      bE = rng.pick([1, 2]);
    }
    if (kind === 'exp') break;
    // evita el resultado 0
    const th = thetaVals(t);
    const [c1, c0] = trigValue(kind, a, c, k, t, th);
    if (!c1.isZero() || !c0.isZero()) break;
  }
  const p = Poly.of(a, c);
  const pTex = polyFactor(p);
  const Ftex = kind === 'exp' ? expTex(k) : fnTex(kind, k);
  const Fex = kind === 'exp' ? expEx(k) : fnEx(kind, k);
  const integrandBody = `${pTex}\\,${Ftex}`;
  const f = `(${p.toExpr('x')})*${Fex}`;
  const vc = kind === 'sen' ? F(-1, k) : F(1, k);
  const G = kind === 'exp' ? expTex(k) : fnTex(kind === 'sen' ? 'cos' : 'sen', k);
  const vTex = fmt.coef(vc, G);
  const vE = ex.coef(vc, kind === 'exp' ? expEx(k) : fnEx(kind === 'sen' ? 'cos' : 'sen', k));

  let bTex: string;
  let bEx: string;
  let t1: Term[]; // [uv] evaluado
  let rem: Term[]; // ∫ v du evaluada
  let fin: Term[];
  let hintLimit: string;
  let limitTip = ''; // versión para la pista, sin escribir la potencia de e (a veces es la respuesta)
  if (kind === 'exp') {
    const kb = k * bE;
    bTex = String(bE);
    bEx = String(bE);
    t1 = [
      { c: F(a * bE + c, k), tex: eT(kb), ex: eE(kb) },
      { c: F(-c, k), tex: '', ex: '' },
    ];
    rem = [
      { c: F(a, k * k), tex: eT(kb), ex: eE(kb) },
      { c: F(-a, k * k), tex: '', ex: '' },
    ];
    fin = [
      { c: F(a * bE + c, k).sub(F(a, k * k)), tex: eT(kb), ex: eE(kb) },
      { c: F(-c, k).add(F(a, k * k)), tex: '', ex: '' },
    ];
    hintLimit = r`en $x = ${bE}$ aparece $${eT(kb)}$ y en $x = 0$ aparece $e^{0} = 1$`;
    limitTip = r`sustituye $x = ${bE}$ también en el exponente; en $x = 0$ queda $e^{0} = 1$`;
  } else {
    const th = thetaVals(t);
    const [c1, c0] = trigValue(kind, a, c, k, t, th);
    const nT = t.n;
    const dT = t.d * k; // b = (nT/dT)·π
    bTex = fmt.pi(nT, dT);
    bEx = ex.pi(nT, dT);
    const sinT = th.sin;
    const cosT = th.cos;
    const bp = F(a * t.n, k * t.d); // coeficiente de π en a·b
    if (kind === 'sen') {
      // [uv] = −(ab + c) cosθ/k + c/k ;  ∫ v du = −(a/k²) sinθ
      t1 = [
        { c: bp.mul(F(-cosT, k)), tex: r`\pi`, ex: 'pi' },
        { c: F(-c * cosT + c, k), tex: '', ex: '' },
      ];
      rem = [{ c: F(-a * sinT, k * k), tex: '', ex: '' }];
    } else {
      // [uv] = (ab + c) sinθ/k ;  ∫ v du = (a/k²)(1 − cosθ)
      t1 = [
        { c: bp.mul(F(sinT, k)), tex: r`\pi`, ex: 'pi' },
        { c: F(c * sinT, k), tex: '', ex: '' },
      ];
      rem = [{ c: F(a * (1 - cosT), k * k), tex: '', ex: '' }];
    }
    fin = [
      { c: c1, tex: r`\pi`, ex: 'pi' },
      { c: c0, tex: '', ex: '' },
    ];
    hintLimit = r`en $x = ${bTex}$ el seno del ángulo vale $${th.sin}$ y el coseno $${th.cos}$; en $x = 0$ el seno vale $0$ y el coseno $1$`;
  }
  const finEx = sumEx(fin);
  const finTex = sumTex(fin);
  const allRational = fin.every((q) => q.ex === '' || Frac.from(q.c).isZero());
  const answer = allRational
    ? ans.frac(Frac.from(fin.find((q) => q.ex === '')?.c ?? 0))
    : ans.exact(finEx);
  const lim = { a: 0, b: bEx };
  const t1Tex = sumTex(t1);
  const remTex = sumTex(rem.length ? rem : [{ c: 0, tex: '', ex: '' }]);
  const t1Ex = sumEx(t1);

  const solution = [
    step(
      r`Para una integral definida por partes se usa $\int_a^b u\,\dd v = \left[uv\right]_a^b - \int_a^b v\,\dd u$. Elige $u$ como el polinomio y $\dd v = ${Ftex}\,\dd x$.`,
      r`u = ${p.toLatex('x')}, \quad \dd u = ${a === 1 ? '' : fmt.num(a) + r`\,`}\dd x, \qquad \dd v = ${Ftex}\,\dd x, \quad v = ${vTex}`,
    ),
    step(
      r`Evalúa el término $\left[uv\right]_0^{${bTex}}$ (${hintLimit}).`,
      r`\left[\left(${p.toLatex('x')}\right)\left(${vTex}\right)\right]_0^{${bTex}} = ${t1Tex}`,
      { prompt: r`¿Cuánto vale $\left[uv\right]_0^{${bTex}}$?`, answer: t1.every((q) => q.ex === '') ? ans.frac(Frac.from(t1.find((q) => q.ex === '')?.c ?? 0)) : ans.exact(t1Ex) },
    ),
    step(
      r`Calcula la integral que queda, $\int_0^{${bTex}} v\,\dd u$, con una antiderivada directa.`,
      r`\int_0^{${bTex}} \left(${vTex}\right)\left(${a}\right)\dd x = ${remTex}`,
    ),
    step(
      r`Resta: $\left[uv\right]_0^{${bTex}} - \int_0^{${bTex}} v\,\dd u$.`,
      r`\int_0^{${bTex}} ${integrandBody}\,\dd x = ${finTex}`,
    ),
  ];

  return {
    variant: 'definida-exp-trig',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{0}^{${bTex}} ${integrandBody}\,\dd x$.`,
    answer,
    oracle: { kind: 'integral', f, a: lim.a, b: lim.b },
    seconds: level === 1 ? 110 : level === 2 ? 140 : 180,
    hints: [
      r`Usa $u = ${p.toLatex('x')}$ y $\dd v = ${Ftex}\,\dd x$; evalúa $\left[uv\right]$ en los límites y resta la integral que queda.`,
      r`Cuida los valores en los límites: ${limitTip || hintLimit}.`,
    ],
    solution,
  };
}

/** sen y cos del ángulo t·π (t ∈ {1/2, 1, 2}). */
function thetaVals(t: Frac): { sin: number; cos: number } {
  if (t.n === 1 && t.d === 2) return { sin: 1, cos: 0 };
  if (t.n === 1 && t.d === 1) return { sin: 0, cos: -1 };
  return { sin: 0, cos: 1 }; // 2π
}

/** Valor de ∫_0^{tπ/k} (ax + c)·sen/cos(kx) dx = c1·π + c0. */
function trigValue(kind: Kind, a: number, c: number, k: number, t: Frac, th: { sin: number; cos: number }): [Frac, Frac] {
  const tk2 = t.div(k * k);
  if (kind === 'sen') return [tk2.mul(-a * th.cos), F(-c * th.cos + c, k).add(F(a * th.sin, k * k))];
  return [tk2.mul(a * th.sin), F(c * th.sin, k).add(F(a * (th.cos - 1), k * k))];
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: definidas con logaritmos e inversas                            */
/* -------------------------------------------------------------------------- */

function definidaLogInversa(rng: Rng, level: Level): Problem {
  type Case = 'ln-e' | 'ln-2' | 'arctan' | 'x-arctan' | 'x2-arctan' | 'arcsen-1' | 'arcsen-medio';
  const pool: Case[] = level === 1 ? ['ln-e', 'ln-2', 'arcsen-1', 'ln-e'] : level === 2 ? ['ln-e', 'ln-2', 'arctan', 'arcsen-medio', 'arcsen-1', 'x-arctan'] : ['x-arctan', 'x2-arctan', 'ln-2', 'ln-e', 'arctan', 'arcsen-medio'];
  const cs = rng.pick(pool);
  const n = cs === 'ln-e' ? (level === 1 ? rng.pick([1, 1, 2]) : rng.pick([1, 2, 3, 4])) : cs === 'ln-2' ? (level === 1 ? rng.pick([0, 1]) : rng.pick([0, 1, 2, 3])) : 0;
  let stmtInt = '';
  let f = '';
  let aE: number | string = 0;
  let bE: number | string = 1;
  let lo = '0';
  let hi = '1';
  let fin: Term[] = [];
  let sol: ReturnType<typeof step>[] = [];
  let hints: string[] = [];

  if (cs === 'ln-e' || cs === 'ln-2') {
    const isE = cs === 'ln-e';
    const m = n + 1;
    const mono = n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`;
    stmtInt = n === 0 ? r`\ln x` : r`${mono}\ln x`;
    f = `x^${n}*ln(x)`;
    lo = '1';
    hi = isE ? 'e' : '2';
    aE = 1;
    bE = isE ? 'e' : 2;
    const vTex = n === 0 ? 'x' : r`\frac{x^{${m}}}{${m}}`;
    const dvTex = n === 0 ? r`\dd x` : r`${mono}\,\dd x`;
    if (isE) {
      fin = [
        { c: F(n, m * m), tex: eT(m), ex: eE(m) },
        { c: F(1, m * m), tex: '', ex: '' },
      ];
    } else {
      fin = [
        { c: F(2 ** m, m), tex: r`\ln 2`, ex: 'ln(2)' },
        { c: F(-(2 ** m - 1), m * m), tex: '', ex: '' },
      ];
    }
    const uv = isE ? fmt.terms([[F(1, m), eT(m)]]) : fmt.terms([[F(2 ** m, m), r`\ln 2`]]);
    const remTxt = isE ? fmt.terms([[F(1, m * m), eT(m)], [F(-1, m * m), '']]) : fmt.terms([[F(2 ** m - 1, m * m), '']]);
    const bShow = isE ? 'e' : '2';
    sol = [
      step(r`Elige $u = \ln x$ (se simplifica al derivar) y $\dd v = ${dvTex}$.`, r`u = \ln x, \quad \dd u = \frac{1}{x}\,\dd x, \qquad \dd v = ${dvTex}, \quad v = ${vTex}`),
      step(
        r`Evalúa $\left[uv\right]_1^{${bShow}}$: en el límite inferior $\ln 1 = 0$${isE ? r`, y en el superior $\ln e = 1$` : ''}.`,
        r`\left[\ln x\cdot ${vTex}\right]_1^{${bShow}} = ${uv}`,
        { prompt: r`¿Cuánto vale $\left[uv\right]_1^{${bShow}}$?`, answer: ans.exact(isE ? ex.terms([[F(1, m), eE(m)]]) : ex.terms([[F(2 ** m, m), 'ln(2)']])) },
      ),
      step(r`Calcula $\int_1^{${bShow}} v\,\dd u$: al multiplicar $v$ por $\frac{1}{x}$ queda una potencia.`, r`\int_1^{${bShow}} ${n === 0 ? '1' : fmt.coef(F(1, m), mono)}\,\dd x = ${remTxt}`),
      step(r`Resta los dos resultados.`, r`\int_1^{${bShow}} ${stmtInt}\,\dd x = ${sumTex(fin)}`),
    ];
    hints = [
      r`Usa $u = \ln x$ y $\dd v = ${dvTex}$; en los límites, $\ln 1 = 0$${isE ? r` y $\ln e = 1$` : ''}.`,
      r`Fórmula definida: $\int_a^b u\,\dd v = \left[uv\right]_a^b - \int_a^b v\,\dd u$.`,
    ];
  } else if (cs === 'arctan') {
    stmtInt = r`\arctan x`;
    f = 'atan(x)';
    fin = [{ c: F(1, 4), tex: r`\pi`, ex: 'pi' }, { c: F(-1, 2), tex: r`\ln 2`, ex: 'ln(2)' }];
    sol = [
      step(r`Elige $u = \arctan x$ y $\dd v = \dd x$, así $\dd u = \frac{1}{1 + x^{2}}\,\dd x$ y $v = x$.`, r`u = \arctan x, \quad \dd v = \dd x`),
      step(r`Evalúa $\left[uv\right]_0^{1}$: $\arctan 1 = \frac{\pi}{4}$ y $\arctan 0 = 0$.`, r`\left[x\arctan x\right]_0^{1} = \frac{\pi}{4}`, { prompt: r`¿Cuánto vale $\arctan 1$?`, answer: ans.exact('pi/4') }),
      step(r`Calcula la integral que queda con la sustitución $w = 1 + x^{2}$.`, r`\int_0^{1} \frac{x}{1 + x^{2}}\,\dd x = \left[\frac{1}{2}\ln\left(1 + x^{2}\right)\right]_0^{1} = \frac{1}{2}\ln 2`),
      step(r`Resta.`, r`\int_0^{1} \arctan x\,\dd x = ${sumTex(fin)}`),
    ];
    hints = [r`Toma $u = \arctan x$ y $\dd v = \dd x$.`, r`La integral que queda es $\int_0^1\frac{x}{1+x^{2}}\,\dd x$: usa $w = 1 + x^{2}$.`];
  } else if (cs === 'x-arctan') {
    stmtInt = r`x\arctan x`;
    f = 'x*atan(x)';
    fin = [{ c: F(1, 4), tex: r`\pi`, ex: 'pi' }, { c: F(-1, 2), tex: '', ex: '' }];
    sol = [
      step(r`Elige $u = \arctan x$ y $\dd v = x\,\dd x$, así $\dd u = \frac{1}{1 + x^{2}}\,\dd x$ y $v = \frac{x^{2}}{2}$.`, r`u = \arctan x, \quad \dd v = x\,\dd x`),
      step(r`Evalúa $\left[uv\right]_0^{1}$.`, r`\left[\frac{x^{2}}{2}\arctan x\right]_0^{1} = \frac{1}{2}\cdot\frac{\pi}{4} = \frac{\pi}{8}`, { prompt: r`¿Cuánto vale $\left[uv\right]_0^{1}$?`, answer: ans.exact('pi/8') }),
      step(r`Para $\int_0^1 \frac{x^{2}}{2\left(1 + x^{2}\right)}\,\dd x$ reescribe $\frac{x^{2}}{1 + x^{2}} = 1 - \frac{1}{1 + x^{2}}$.`, r`\frac{1}{2}\int_0^{1}\left(1 - \frac{1}{1 + x^{2}}\right)\dd x = \frac{1}{2}\left(1 - \frac{\pi}{4}\right) = \frac{1}{2} - \frac{\pi}{8}`),
      step(r`Resta.`, r`\int_0^{1} x\arctan x\,\dd x = \frac{\pi}{8} - \left(\frac{1}{2} - \frac{\pi}{8}\right) = ${sumTex(fin)}`),
    ];
    hints = [r`Toma $u = \arctan x$ y $\dd v = x\,\dd x$.`, r`La integral que queda tiene $\frac{x^{2}}{1+x^{2}} = 1 - \frac{1}{1+x^{2}}$.`];
  } else if (cs === 'x2-arctan') {
    stmtInt = r`x^{2}\arctan x`;
    f = 'x^2*atan(x)';
    fin = [{ c: F(1, 12), tex: r`\pi`, ex: 'pi' }, { c: F(-1, 6), tex: '', ex: '' }, { c: F(1, 6), tex: r`\ln 2`, ex: 'ln(2)' }];
    sol = [
      step(r`Elige $u = \arctan x$ y $\dd v = x^{2}\,\dd x$, así $\dd u = \frac{1}{1 + x^{2}}\,\dd x$ y $v = \frac{x^{3}}{3}$.`, r`u = \arctan x, \quad \dd v = x^{2}\,\dd x`),
      step(r`Evalúa $\left[uv\right]_0^{1}$.`, r`\left[\frac{x^{3}}{3}\arctan x\right]_0^{1} = \frac{1}{3}\cdot\frac{\pi}{4} = \frac{\pi}{12}`, { prompt: r`¿Cuánto vale $\left[uv\right]_0^{1}$?`, answer: ans.exact('pi/12') }),
      step(r`Divide: $\frac{x^{3}}{1 + x^{2}} = x - \frac{x}{1 + x^{2}}$, e integra cada sumando.`, r`\frac{1}{3}\int_0^{1}\left(x - \frac{x}{1 + x^{2}}\right)\dd x = \frac{1}{3}\left(\frac{1}{2} - \frac{1}{2}\ln 2\right) = \frac{1}{6} - \frac{\ln 2}{6}`),
      step(r`Resta.`, r`\int_0^{1} x^{2}\arctan x\,\dd x = \frac{\pi}{12} - \left(\frac{1}{6} - \frac{\ln 2}{6}\right) = ${sumTex(fin)}`),
    ];
    hints = [r`Toma $u = \arctan x$ y $\dd v = x^{2}\,\dd x$.`, r`Para la integral que queda divide $x^{3}$ entre $1 + x^{2}$.`];
  } else if (cs === 'arcsen-1') {
    stmtInt = r`\arcsen x`;
    f = 'asin(x)';
    fin = [{ c: F(1, 2), tex: r`\pi`, ex: 'pi' }, { c: F(-1), tex: '', ex: '' }];
    sol = [
      step(r`Elige $u = \arcsen x$ y $\dd v = \dd x$, así $\dd u = \frac{1}{\sqrt{1 - x^{2}}}\,\dd x$ y $v = x$.`, r`u = \arcsen x, \quad \dd v = \dd x`),
      step(r`Evalúa $\left[uv\right]_0^{1}$: $\arcsen 1 = \frac{\pi}{2}$ y $\arcsen 0 = 0$.`, r`\left[x\arcsen x\right]_0^{1} = \frac{\pi}{2}`, { prompt: r`¿Cuánto vale $\arcsen 1$?`, answer: ans.exact('pi/2') }),
      step(r`Calcula $\int_0^1\frac{x}{\sqrt{1 - x^{2}}}\,\dd x$ con $w = 1 - x^{2}$.`, r`\int_0^{1}\frac{x}{\sqrt{1 - x^{2}}}\,\dd x = \left[-\sqrt{1 - x^{2}}\right]_0^{1} = 0 - (-1) = 1`),
      step(r`Resta.`, r`\int_0^{1} \arcsen x\,\dd x = \frac{\pi}{2} - 1`),
    ];
    hints = [r`Toma $u = \arcsen x$ y $\dd v = \dd x$.`, r`La integral que queda se resuelve con $w = 1 - x^{2}$.`];
  } else {
    stmtInt = r`\arcsen x`;
    f = 'asin(x)';
    hi = r`\frac{1}{2}`;
    bE = 0.5;
    fin = [{ c: F(1, 12), tex: r`\pi`, ex: 'pi' }, { c: F(-1), tex: '', ex: '' }, { c: F(1, 2), tex: r`\sqrt{3}`, ex: 'sqrt(3)' }];
    sol = [
      step(r`Elige $u = \arcsen x$ y $\dd v = \dd x$, así $\dd u = \frac{1}{\sqrt{1 - x^{2}}}\,\dd x$ y $v = x$.`, r`u = \arcsen x, \quad \dd v = \dd x`),
      step(r`Evalúa $\left[uv\right]_0^{1/2}$: $\arcsen\frac{1}{2} = \frac{\pi}{6}$.`, r`\left[x\arcsen x\right]_0^{1/2} = \frac{1}{2}\cdot\frac{\pi}{6} = \frac{\pi}{12}`, { prompt: r`¿Cuánto vale $\arcsen\frac{1}{2}$?`, answer: ans.exact('pi/6') }),
      step(r`Calcula $\int_0^{1/2}\frac{x}{\sqrt{1 - x^{2}}}\,\dd x$ con $w = 1 - x^{2}$.`, r`\int_0^{1/2}\frac{x}{\sqrt{1 - x^{2}}}\,\dd x = \left[-\sqrt{1 - x^{2}}\right]_0^{1/2} = -\frac{\sqrt{3}}{2} + 1`),
      step(r`Resta.`, r`\int_0^{1/2} \arcsen x\,\dd x = \frac{\pi}{12} - \left(1 - \frac{\sqrt{3}}{2}\right) = ${sumTex(fin)}`),
    ];
    hints = [r`Toma $u = \arcsen x$ y $\dd v = \dd x$.`, r`En los límites usa $\arcsen\frac{1}{2} = \frac{\pi}{6}$ y $\sqrt{1 - \frac{1}{4}} = \frac{\sqrt{3}}{2}$.`];
  }
  const finEx = sumEx(fin);
  return {
    variant: 'definida-log-inversa',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{${lo}}^{${hi}} ${stmtInt}\,\dd x$.`,
    answer: ans.exact(finEx),
    oracle: { kind: 'integral', f, a: aE, b: bE },
    seconds: level === 1 ? 120 : level === 2 ? 160 : 200,
    hints,
    solution: sol,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/por-partes-avanzada',

  lesson: {
    intro: r`A veces una sola aplicación de partes no basta: si el polinomio tiene grado $n$, hay que aplicarla $n$ veces (el método tabular ordena el trabajo). En otras, como $\int e^{x}\sen x\,\dd x$, la integral original **reaparece** tras dos aplicaciones y se despeja como una ecuación. Con límites de integración se evalúa $\left[uv\right]_a^b$ y se resta $\int_a^b v\,\dd u$.`,

    visual: {
      text: r`En el método tabular escribes en una columna las derivadas sucesivas del polinomio $u$ (hasta llegar a $0$) y en otra las integrales sucesivas de $\dd v$. Las flechas en diagonal dan los productos y los signos se alternan $+,\ -,\ +,\ -$. Cada fila de la primera figura es una aplicación de partes.

En la segunda figura, \azul{$f(x) = e^{x}\sen x$} es lo que integras y \verde{$F(x) = \tfrac{1}{2}e^{x}\left(\sen x - \cos x\right)$} es el resultado de la integral cíclica. Donde \azul{$f$} es positiva, \verde{$F$} sube; donde \azul{$f$} corta el eje, \verde{$F$} tiene un máximo o un mínimo.`,
      figures: [
        {
          figure: table({
            headers: [r`Signo`, r`Derivar $u = x^{2}$`, r`Integrar $\dd v = e^{x}\dd x$`],
            rows: [
              [r`$+$`, r`$\azul{x^{2}}$`, r`$\verde{e^{x}}$`],
              [r`$-$`, r`$\azul{2x}$`, r`$\verde{e^{x}}$`],
              [r`$+$`, r`$\azul{2}$`, r`$\verde{e^{x}}$`],
              [r``, r`$\azul{0}$`, r`$\verde{e^{x}}$`],
            ],
            alt: 'Tabla de cuatro filas: en la primera columna los signos más, menos, más; en la segunda las derivadas de equis al cuadrado, dos equis, dos y cero; en la tercera la exponencial repetida.',
          }),
          caption: r`Multiplica cada \azul{derivada} por la \verde{integral} de la fila siguiente y aplica el signo: $\int x^{2}e^{x}\,\dd x = x^{2}e^{x} - 2x\,e^{x} + 2e^{x} + C$.`,
        },
        {
          figure: graph({
            x: [-3, 2.5],
            y: [-2.5, 10],
            fns: [
              { expr: 'e^x*sin(x)', color: 'azul', label: r`f` },
              { expr: 'e^x*(sin(x) - cos(x))/2', color: 'verde', label: r`F` },
            ],
            alt: 'Dos curvas oscilantes que crecen hacia la derecha: la azul es e a la equis por seno de equis y la verde es su antiderivada. La verde alcanza un máximo o un mínimo donde la azul cruza el eje horizontal.',
          }),
          caption: r`\verde{$F$} es la antiderivada de \azul{$f$}: tiene extremos donde \azul{$f$} vale cero.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay tres situaciones donde una sola aplicación de integración por partes se queda corta. ' +
        'La primera es un polinomio de grado dos o tres multiplicado por una exponencial o una función trigonométrica. Aplicas partes, el grado baja en uno, y repites hasta que el polinomio se convierte en una constante. Los signos se alternan: más, menos, más. ' +
        'La segunda es la integral cíclica, como e a la equis por seno de equis. Aplicas partes dos veces, siempre con la misma elección, y la integral original reaparece del otro lado. ' +
        'No es un problema, es una ayuda: la llamas i, la pasas al otro lado, y despejas. Al final divides entre uno más el cuadrado del cociente de los coeficientes. ' +
        'La tercera es la integral definida. Evalúas el producto u por v en los límites, y le restas la integral de v por d u, también entre los límites. ' +
        'Y en todos los casos, la pregunta clave es la misma: cuál parte baja de grado al derivarse, y cuál se integra sin esfuerzo.',
      mnemonic: 'Polinomio: repite hasta llegar a cero. Cíclica: la integral regresa, despéjala. Definida: producto en los límites menos la integral.',
      selfTalk: '¿Cómo le explicarías a un amigo por qué, en la integral de e a la equis por seno de equis, volver a encontrar la integral original es una buena noticia?',
    },

    reading: {
      text: r`**Partes repetida.** Si $p(x)$ es un polinomio de grado $n$,

$$\int p(x)\,F(x)\,\dd x = p\,W_1 - p'\,W_2 + p''\,W_3 - \cdots + (-1)^{n}\,p^{(n)}\,W_{n+1} + C,$$

donde $W_1,\ W_2,\ \ldots$ son las antiderivadas sucesivas de $F$ (sin constantes). Es el método tabular.

**Integrales cíclicas.** En $\int e^{ax}\sen bx\,\dd x$ y $\int e^{ax}\cos bx\,\dd x$ se aplica partes dos veces con la misma elección ($u$ la trigonométrica, $\dd v = e^{ax}\dd x$). Reaparece la integral original $I$ y se despeja:

$$\int e^{ax}\sen bx\,\dd x = \frac{e^{ax}\left(a\sen bx - b\cos bx\right)}{a^{2}+b^{2}} + C, \qquad \int e^{ax}\cos bx\,\dd x = \frac{e^{ax}\left(a\cos bx + b\sen bx\right)}{a^{2}+b^{2}} + C.$$

**Integrales definidas.**

$$\int_a^b u\,\dd v = \left[uv\right]_a^b - \int_a^b v\,\dd u .$$

**Procedimiento.**

1. Identifica $u$ y $\dd v$ (lo que baja de grado o simplifica, y lo que se integra fácil).
2. Aplica la fórmula; si la integral que queda es del mismo tipo, repite.
3. En una cíclica, detén el proceso cuando reaparece $I$ y despeja.
4. En una definida, evalúa $\left[uv\right]_a^b$ y resta la integral evaluada.

**Notas.** En una cíclica no cambies la elección entre la primera y la segunda aplicación (si lo haces, regresas al punto de partida y obtienes $0 = 0$). Con $a \neq 0$ el denominador $a^{2}+b^{2}$ nunca es cero.`,
      terms: [
        { term: 'Método tabular', def: r`Forma ordenada de aplicar partes repetidas: columna de derivadas del polinomio, columna de integrales de $\dd v$ y signos alternados.` },
        { term: 'Integral cíclica', def: r`Integral que reaparece tras aplicar partes dos veces y se resuelve despejándola como una ecuación.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ y observa la curva \azul{azul} $f = e^{ax}\sen bx$ y su antiderivada \verde{verde} $F = \frac{e^{ax}\left(a\sen bx - b\cos bx\right)}{a^{2}+b^{2}}$. **Predice** primero: si aumentas $b$, ¿la curva \verde{verde} oscila más rápido o más lento? ¿y su altura? Comprueba que en cada cruce de \azul{$f$} con el eje horizontal, \verde{$F$} tiene un máximo o un mínimo. Luego, en papel, aplica partes dos veces a $\int e^{x}\sen x\,\dd x$ y comprueba que obtienes $\frac{1}{2}e^{x}\left(\sen x - \cos x\right)$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.2, max: 1, step: 0.2, value: 0.6 },
          { name: 'b', label: 'b', min: 1, max: 3, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-3, 2],
          y: [-8, 8],
          fns: [
            { expr: 'e^(a*x)*sin(b*x)', color: 'azul', label: r`f` },
            { expr: 'e^(a*x)*(a*sin(b*x) - b*cos(b*x))/(a^2 + b^2)', color: 'verde', label: r`F` },
          ],
          alt: 'Curva azul e elevada a a equis por seno de b equis y su antiderivada en verde; la verde tiene extremos donde la azul cruza el eje horizontal.',
        }),
        readouts: [
          { label: r`Factor $\frac{1}{a^{2}+b^{2}}$`, expr: '1/(a^2 + b^2)', decimals: 3 },
          { label: r`$F(0) = \frac{-b}{a^{2}+b^{2}}$`, expr: '-b/(a^2 + b^2)', decimals: 3 },
        ],
        prompt: r`Donde la curva \azul{azul} cruza el eje, la \verde{verde} tiene un máximo o un mínimo: $F' = f$.`,
      },
    },

    formulas: [
      r`\int p\,F\,\dd x = p\,W_1 - p'\,W_2 + p''\,W_3 - \cdots`,
      r`\int e^{ax}\sen bx\,\dd x = \frac{e^{ax}\left(a\sen bx - b\cos bx\right)}{a^{2}+b^{2}} + C`,
      r`\int e^{ax}\cos bx\,\dd x = \frac{e^{ax}\left(a\cos bx + b\sen bx\right)}{a^{2}+b^{2}} + C`,
      r`\int_a^b u\,\dd v = \left[uv\right]_a^b - \int_a^b v\,\dd u`,
    ],

    mistakes: [
      {
        wrong: r`$\int x^{2}e^{x}\,\dd x = x^{2}e^{x} - 2x\,e^{x} - 2e^{x} + C$`,
        right: r`$\int x^{2}e^{x}\,\dd x = x^{2}e^{x} - 2x\,e^{x} + 2e^{x} + C$`,
        why: r`Los signos se alternan $+,\ -,\ +$: el último sumando viene de restar una integral que ya traía un signo negativo. Derívalo para comprobar.`,
      },
      {
        wrong: r`En $\int e^{x}\sen x\,\dd x$: primero $u = \sen x$, luego $u = e^{x}$. Resultado: $0 = 0$.`,
        right: r`Las dos veces $u$ es la trigonométrica y $\dd v = e^{x}\dd x$.`,
        why: r`Al cambiar de elección en la segunda aplicación deshaces la primera y regresas a la integral original sin obtener información. Mantén la misma elección.`,
      },
      {
        wrong: r`$I = e^{x}\sen x - e^{x}\cos x - I \ \Rightarrow\ I = e^{x}\sen x - e^{x}\cos x$`,
        right: r`$2I = e^{x}\sen x - e^{x}\cos x \ \Rightarrow\ I = \frac{1}{2}\left(e^{x}\sen x - e^{x}\cos x\right)$`,
        why: r`Al pasar $-I$ al otro lado se suma: queda $2I$ y hay que dividir entre $2$.`,
      },
    ],

    realWorld: r`Las integrales cíclicas aparecen al calcular la respuesta de circuitos y sistemas mecánicos amortiguados, donde una exponencial que decae se multiplica por una oscilación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'ciclica':
        return ciclica(rng, level);
      case 'definida-exp-trig':
        return definidaExpTrig(rng, level);
      case 'definida-log-inversa':
        return definidaLogInversa(rng, level);
      default:
        return repetida(rng, level);
    }
  },
});

