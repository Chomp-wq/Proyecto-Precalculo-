/**
 * Fracciones parciales con factores lineales distintos o repetidos.
 * Funciones racionales propias P(x)/D(x) con D producto de factores (cx − r), posiblemente repetidos.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, LEAD_INT, antiTraps, sumEx, sumTex, type Term } from './_tecnicas-integracion-a';

const VARIANTS = ['distintos', 'repetidos', 'denominador-expandido', 'definida'] as const;
type Variant = (typeof VARIANTS)[number];

/** Factor lineal c·x − r. */
interface Lin {
  c: number;
  r: number;
}

const linPoly = (l: Lin): Poly => Poly.of(l.c, -l.r);
const linBare = (l: Lin): string => linPoly(l).toLatex('x');
/** Factor entre paréntesis (sin paréntesis si es solo x). */
const linTex = (l: Lin): string => (l.c === 1 && l.r === 0 ? 'x' : r`\left(${linBare(l)}\right)`);
const linEx = (l: Lin): string => (l.c === 1 && l.r === 0 ? 'x' : `(${linPoly(l).toExpr('x')})`);
const absLinTex = (l: Lin): string => r`\ln\left|${linBare(l)}\right|`;
const absLinEx = (l: Lin): string => `ln(abs(${linPoly(l).toExpr('x')}))`;
const root = (l: Lin): Frac => F(l.r, l.c);
const rootTex = (l: Lin): string => fmt.num(root(l));

function nonZero(rng: Rng, lo: number, hi: number): number {
  let v = 0;
  while (v === 0) v = rng.int(lo, hi);
  return v;
}

/** Elige `k` factores de raíces distintas; `nonMonic` pone un factor con coeficiente 2 o 3. */
function pickFactors(rng: Rng, k: number, nonMonic: boolean, maxRoot = 5): Lin[] {
  for (;;) {
    const out: Lin[] = [];
    for (let i = 0; i < k; i++) out.push({ c: 1, r: rng.int(-maxRoot, maxRoot) });
    if (nonMonic) {
      const c = rng.pick([2, 3]);
      const rr = rng.pick([-5, -4, -2, -1, 1, 2, 4, 5].filter((v) => v % c !== 0));
      out[0] = { c, r: rr };
    }
    const roots = out.map((l) => root(l));
    const distinct = roots.every((x, i) => roots.every((y, j) => i === j || x.n !== y.n || x.d !== y.d));
    if (distinct) return out;
  }
}

/** Término −B/(x − a) con el numerador dentro de la fracción (evita «4\frac{1}{x-4}»). */
function invTerm(B: number, l: Lin): Term {
  const m = Math.abs(B);
  return { c: B > 0 ? -1 : 1, tex: r`\frac{${m}}{${linBare(l)}}`, ex: `${m}/${linEx(l)}` };
}

const sortRoots = (fs: Lin[]): Lin[] => [...fs].sort((p, q) => root(p).toNumber() - root(q).toNumber());

/* -------------------------------------------------------------------------- */
/*  Factores distintos                                                          */
/* -------------------------------------------------------------------------- */

interface DistinctSpec {
  factors: Lin[];
  coefs: number[]; // A_i
}

const LETTERS = ['A', 'B', 'C', 'D'];

function numeratorOf(spec: DistinctSpec): Poly {
  let p = Poly.constant(0);
  spec.factors.forEach((_, i) => {
    let prod = Poly.constant(spec.coefs[i]);
    spec.factors.forEach((f, j) => {
      if (j !== i) prod = prod.mul(linPoly(f));
    });
    p = p.add(prod);
  });
  return p;
}

const denominatorOf = (fs: Lin[]): Poly => fs.reduce((acc, f) => acc.mul(linPoly(f)), Poly.constant(1));

function antiTermsDistinct(spec: DistinctSpec, divide = true): Term[] {
  return spec.factors.map((f, i) => ({ c: divide ? F(spec.coefs[i], f.c) : F(spec.coefs[i]), tex: absLinTex(f), ex: absLinEx(f) }));
}

function distinctProblem(rng: Rng, level: Level, expanded: boolean, variant: string): Problem {
  const k = expanded ? (level === 3 ? 3 : 2) : level === 1 ? 2 : level === 2 ? rng.pick([2, 3, 2]) : rng.pick([2, 3]);
  const nonMonic = !expanded && level === 3;
  const factors = sortRoots(pickFactors(rng, k, nonMonic));
  const maxA = level === 1 ? 4 : 6;
  const coefs = factors.map(() => nonZero(rng, -maxA, maxA));
  const spec: DistinctSpec = { factors, coefs };
  const P = numeratorOf(spec);
  const D = denominatorOf(factors);
  const factoredTex = factors.map(linTex).join('');
  const factoredEx = factors.map(linEx).join('*');
  const denTex = expanded ? D.toLatex('x') : factoredTex;
  const integrand = r`\frac{${P.toLatex('x')}}{${denTex}}`;
  const f = `(${P.toExpr('x')})/(${expanded ? D.toExpr('x') : factoredEx})`;
  const terms = antiTermsDistinct(spec);
  const answerEx = sumEx(terms);

  const partial = factors.map((l, i) => r`\frac{${LETTERS[i]}}{${linBare(l)}}`).join(' + ');
  const cleared = factors
    .map((l, i) => {
      const others = factors.filter((_, j) => j !== i).map(linTex).join('');
      return `${LETTERS[i]}${others}`;
    })
    .join(' + ');
  const monic = factors.every((l) => l.c === 1);
  const coverUpTex = !monic ? factors.map((_, i) => `${LETTERS[i]} = ${coefs[i]}`).join(r`,\qquad `) : factors
    .map((l, i) => {
      const rt = root(l);
      const num = P.eval(rt);
      const den = factors.reduce((acc, g, j) => (j === i ? acc : acc.mul(F(g.c).mul(rt).sub(g.r))), F(1));
      return den.n === 1 && den.d === 1 ? r`${LETTERS[i]} = ${coefs[i]}` : r`${LETTERS[i]} = \frac{${fmt.num(num)}}{${fmt.num(den)}} = ${coefs[i]}`;
    })
    .join(r`,\qquad `);
  const evalPoints = factors.map((l) => `x = ${rootTex(l)}`).join(r`\ \text{y}\ `);

  const solution = [
    ...(expanded
      ? [
          step(
            r`El denominador está expandido: **factorízalo primero**, porque las fracciones parciales necesitan los factores lineales.`,
            r`${D.toLatex('x')} = ${factoredTex}`,
            { prompt: r`¿Cuáles son las raíces de $${D.toLatex('x')}$?`, answer: ans.set(factors.map((l) => root(l).toNumber()), { label: 'x' }) },
          ),
        ]
      : []),
    step(
      r`Los factores del denominador son lineales y distintos: propón una fracción simple por cada uno, con una constante por determinar.`,
      r`${integrand} = ${partial}`,
    ),
    step(
      r`Multiplica por el denominador común. Para hallar cada constante, evalúa en la raíz del factor correspondiente: ahí se anulan los demás sumandos.`,
      r`${P.toLatex('x')} = ${cleared}\ \Rightarrow\ ${coverUpTex}`,
      { prompt: r`Evaluando en $${evalPoints.split(r`\ \text{y}\ `)[0]}$, ¿cuánto vale $${LETTERS[0]}$?`, answer: ans.num(coefs[0]) },
    ),
    step(
      r`Integra término a término: $\int \frac{1}{cx - r}\,\dd x = \frac{1}{c}\ln\left|cx - r\right|$.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];
  const swapped = [...coefs];
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  const swappedTerms = antiTermsDistinct({ factors, coefs: swapped });
  const noDiv = antiTermsDistinct(spec, false);
  return {
    variant,
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 120 : level === 2 ? 160 : 220,
    hints: [
      r`Escribe $${integrand} = ${partial}$ y encuentra las constantes.`,
      r`Para hallar cada constante, multiplica por el denominador y evalúa en la raíz del factor: ahí los otros sumandos valen $0$.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      ...(coefs[0] !== coefs[1] ? [{ expr: sumEx(swappedTerms), message: r`Cuidado al asignar las constantes: cada una acompaña a su propio factor (la que sale al evaluar en la raíz de ese factor).` }] : []),
      ...(nonMonic ? [{ expr: sumEx(noDiv), message: r`Al integrar $\frac{A}{cx - r}$ aparece el factor $\frac{1}{c}$: $\int \frac{A}{cx - r}\,\dd x = \frac{A}{c}\ln\left|cx - r\right|$.` }] : []),
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Factores repetidos                                                          */
/* -------------------------------------------------------------------------- */

function repetidos(rng: Rng, level: Level, variant: string): Problem {
  const rep2 = level === 3 || (level === 2 && rng.bool(0.6));
  const a = rng.int(-4, 4);
  const lA: Lin = { c: 1, r: a };
  const maxC = level === 1 ? 4 : 6;
  const A = nonZero(rng, -maxC, maxC);
  const B = nonZero(rng, -maxC, maxC);
  const xa = linBare(lA);
  const xaT = linTex(lA);
  if (!rep2) {
    // (A(x − a) + B)/(x − a)²
    const P = Poly.of(A, B - A * a);
    const integrand = r`\frac{${P.toLatex('x')}}{${xaT}^{2}}`;
    const terms: Term[] = [
      { c: A, tex: absLinTex(lA), ex: absLinEx(lA) },
      invTerm(B, lA),
    ];
    const answerEx = sumEx(terms);
    const solution = [
      step(
        r`El factor $${xa}$ está repetido (aparece al cuadrado): se necesita una fracción simple por cada potencia, de la 1 a la 2.`,
        r`${integrand} = \frac{A}{${xa}} + \frac{B}{${xaT}^{2}}`,
      ),
      step(
        r`Multiplica por $${xaT}^{2}$ y compara: al evaluar en $x = ${a}$ se anula el término con $A$ y queda $B$; los coeficientes de $x$ dan $A$.`,
        r`${P.toLatex('x')} = A${xaT} + B\ \Rightarrow\ B = ${fmt.num(P.eval(a))},\quad A = ${A}`,
        { prompt: r`Evaluando en $x = ${a}$, ¿cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`Integra: $\int \frac{A}{x - a}\,\dd x = A\ln\left|x - a\right|$ y $\int \frac{B}{(x - a)^{2}}\,\dd x = -\frac{B}{x - a}$ (regla de la potencia con exponente $-2$).`,
        r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
      ),
    ];
    const wrongLn: Term[] = [
      { c: A, tex: '', ex: absLinEx(lA) },
      { c: B, tex: '', ex: `ln(abs(${linPoly(lA).toExpr('x')}))` },
    ];
    return {
      variant,
      statement: rng.pick(LEAD_INT)(integrand),
      answer: ans.antiderivative(answerEx),
      oracle: { kind: 'antiderivative', f: `(${P.toExpr('x')})/${linEx(lA)}^2` },
      seconds: 130,
      hints: [
        r`Como $${xa}$ aparece al cuadrado, propón $\frac{A}{${xa}} + \frac{B}{${xaT}^{2}}$.`,
        r`Evaluando en $x = ${a}$ obtienes $B$. Luego integra: $\frac{1}{(x - a)^{2}}$ no da un logaritmo.`,
      ],
      solution,
      traps: antiTraps(answerEx, [
        { expr: sumEx(wrongLn), message: r`$\frac{B}{(x - a)^{2}}$ no se integra como logaritmo: es una potencia, $\int (x - a)^{-2}\,\dd x = -(x - a)^{-1}$.` },
        { expr: sumEx([terms[0], { c: B, tex: '', ex: `1/${linEx(lA)}` }]), message: r`Revisa el signo: al integrar $(x - a)^{-2}$ se obtiene $-\frac{1}{x - a}$.` },
      ]),
    };
  }
  // (x − a)²(x − b): A/(x−a) + B/(x−a)² + C/(x−b)
  let b = rng.int(-4, 4);
  while (b === a) b = rng.int(-4, 4);
  const lB: Lin = { c: 1, r: b };
  const C = nonZero(rng, -maxC, maxC);
  const xb = linBare(lB);
  const xbT = linTex(lB);
  const P = Poly.constant(A)
    .mul(linPoly(lA))
    .mul(linPoly(lB))
    .add(Poly.constant(B).mul(linPoly(lB)))
    .add(Poly.constant(C).mul(linPoly(lA)).mul(linPoly(lA)));
  const expanded = level === 3 && rng.bool(0.5);
  const D = linPoly(lA).mul(linPoly(lA)).mul(linPoly(lB));
  const den = expanded ? D.toLatex('x') : r`${xaT}^{2}${xbT}`;
  const integrand = r`\frac{${P.toLatex('x')}}{${den}}`;
  const terms: Term[] = [
    { c: A, tex: absLinTex(lA), ex: absLinEx(lA) },
    invTerm(B, lA),
    { c: C, tex: absLinTex(lB), ex: absLinEx(lB) },
  ];
  const answerEx = sumEx(terms);
  const bVal = P.eval(a).div(F(a - b));
  const cVal = P.eval(b).div(F((b - a) * (b - a)));
  const solution = [
    ...(expanded
      ? [
          step(
            r`El denominador está expandido: factorízalo para ver el factor repetido.`,
            r`${D.toLatex('x')} = ${xaT}^{2}${xbT}`,
            { prompt: r`¿Cuáles son las raíces de $${D.toLatex('x')}$?`, answer: ans.set([a, b], { label: 'x' }) },
          ),
        ]
      : []),
    step(
      r`$${xa}$ está repetido (al cuadrado) y $${xb}$ aparece una vez: propón una fracción por cada potencia de $${xa}$ y una para $${xb}$.`,
      r`${integrand} = \frac{A}{${xa}} + \frac{B}{${xaT}^{2}} + \frac{C}{${xb}}`,
    ),
    step(
      r`Multiplica por el denominador común: $${P.toLatex('x')} = A${xaT}${xbT} + B${xbT} + C${xaT}^{2}$. Al evaluar en $x = ${a}$ queda solo $B$; en $x = ${b}$ queda solo $C$.`,
      r`B = ${fmt.num(bVal)},\qquad C = ${fmt.num(cVal)}`,
      { prompt: r`Evaluando en $x = ${a}$, ¿cuánto vale $B$?`, answer: ans.num(B) },
    ),
    step(
      r`Para $A$, compara los coeficientes de $x^{2}$: a la izquierda es ${fmt.num(P.coef(2))} y a la derecha $A + C$, así que $A = ${fmt.num(P.coef(2))} - ${fmt.paren(F(C))} = ${A}$.`,
      r`${integrand} = \frac{${A}}{${xa}} + \frac{${B}}{${xaT}^{2}} + \frac{${C}}{${xb}}`,
      { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
    ),
    step(
      r`Integra término a término: logaritmos para las potencias 1 y regla de la potencia para $(x - a)^{-2}$.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];
  const wrongLn: Term[] = [
    { c: A, tex: '', ex: absLinEx(lA) },
    { c: B, tex: '', ex: absLinEx(lA) },
    { c: C, tex: '', ex: absLinEx(lB) },
  ];
  return {
    variant,
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f: `(${P.toExpr('x')})/(${linEx(lA)}^2*${linEx(lB)})` },
    seconds: 240,
    hints: [
      r`El factor $${xa}$ aparece al cuadrado: propón $\frac{A}{${xa}} + \frac{B}{${xaT}^{2}} + \frac{C}{${xb}}$.`,
      r`Evaluando en $x = ${a}$ obtienes $B$; en $x = ${b}$, $C$; y $A$ sale de comparar los coeficientes de $x^{2}$.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      { expr: sumEx(wrongLn), message: r`El término $\frac{B}{(x - a)^{2}}$ no es un logaritmo: se integra con la regla de la potencia y da $-\frac{B}{x - a}$.` },
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Integrales definidas                                                        */
/* -------------------------------------------------------------------------- */

/** Escribe `n` como `base^exponente` con el mayor exponente posible. */
function asPower(n: number): [number, number] {
  for (let base = 2; base * base <= n; base++) {
    let p = base;
    let exp = 1;
    while (p < n) {
      p *= base;
      exp += 1;
    }
    if (p === n) return [base, exp];
  }
  return [n, 1];
}

function definida(rng: Rng, level: Level): Problem {
  const useRep = level >= 2 && rng.bool(0.4);
  if (useRep) return definidaRep(rng, level);
  const k = level === 1 ? 2 : rng.pick([2, 2, 3]);
  const factors = sortRoots(pickFactors(rng, k, level === 3, 3));
  const coefs = factors.map(() => nonZero(rng, -4, 4));
  const spec: DistinctSpec = { factors, coefs };
  const P = numeratorOf(spec);
  const maxRoot = Math.max(...factors.map((l) => root(l).toNumber()));
  const m = Math.floor(maxRoot) + 1;
  const n = m + rng.int(1, level === 1 ? 3 : 4);
  const denTex = factors.map(linTex).join('');
  const integrand = r`\frac{${P.toLatex('x')}}{${denTex}}`;
  const fEx = `(${P.toExpr('x')})/(${factors.map(linEx).join('*')})`;
  const lnMap = new Map<number, Frac>();
  const powers: string[] = [];
  const add = (kk: number, c: Frac): void => {
    // ln 8 = 3 ln 2: con las potencias reducidas se juntan los logaritmos semejantes.
    const [base, exp] = asPower(kk);
    const rule = r`\ln ${kk} = ${exp}\ln ${base}`;
    if (exp > 1 && !powers.includes(rule)) powers.push(rule);
    lnMap.set(base, (lnMap.get(base) ?? F(0)).add(c.mul(exp)));
  };
  factors.forEach((l, i) => {
    const c = F(coefs[i], l.c);
    add(l.c * n - l.r, c);
    add(l.c * m - l.r, c.neg());
  });
  const final: Term[] = [...lnMap.entries()]
    .filter(([kk, c]) => kk !== 1 && !c.isZero())
    .sort((p, q) => p[0] - q[0])
    .map(([kk, c]) => ({ c, tex: r`\ln ${kk}`, ex: `ln(${kk})` }));
  if (final.length === 0 || Math.abs(final.reduce((acc, tt) => acc + Frac.from(tt.c).toNumber() * Math.log(Number(tt.ex.slice(3, -1))), 0)) < 1e-9) return definida(rng, level);
  const valueEx = sumEx(final);
  const antiTerms = antiTermsDistinct(spec);
  const partial = factors.map((l, i) => r`\frac{${LETTERS[i]}}{${linBare(l)}}`).join(' + ');
  const solution = [
    step(
      r`Descompón en fracciones parciales y encuentra las constantes (evaluando en las raíces del denominador).`,
      r`${integrand} = ${partial},\qquad ${factors.map((_, i) => `${LETTERS[i]} = ${coefs[i]}`).join(r`,\quad `)}`,
      { prompt: r`Si $${integrand} = ${partial}$, ¿cuánto vale $${LETTERS[0]}$?`, answer: ans.num(coefs[0]) },
    ),
    step(
      r`Integra término a término: la antiderivada es una suma de logaritmos.`,
      r`\int ${integrand}\,\dd x = ${sumTex(antiTerms)} + C`,
    ),
    step(
      r`Evalúa entre $${m}$ y $${n}$ (los dos límites son mayores que las raíces, así que los valores dentro del logaritmo son positivos).${powers.length ? ` Usa $${powers.join(r`,\ `)}$ y junta los términos semejantes.` : ''}`,
      r`\int_{${m}}^{${n}} ${integrand}\,\dd x = \left[${sumTex(antiTerms)}\right]_{${m}}^{${n}} = ${sumTex(final)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{${m}}^{${n}} ${integrand}\,\dd x$.`,
    answer: ans.exact(valueEx),
    oracle: { kind: 'integral', f: fEx, a: m, b: n },
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`Descompón en fracciones parciales y evalúa los logaritmos en $${n}$ y en $${m}$.`,
      r`Recuerda que $\ln a - \ln b$ se puede dejar así; el valor exacto es una suma de múltiplos de logaritmos.`,
    ],
    solution,
    traps: [{ answer: sumEx(final.map((tt) => ({ ...tt, c: Frac.from(tt.c).neg() }))), message: r`Evalúa la antiderivada en el límite superior y réstale su valor en el límite inferior (no al revés).` }],
  };
}

function definidaRep(rng: Rng, level: Level): Problem {
  const a = rng.int(-3, 2);
  const lA: Lin = { c: 1, r: a };
  const A = nonZero(rng, -4, 4);
  const B = nonZero(rng, -4, 4);
  const m = a + 1;
  const n = a + rng.pick([2, 3, 4, 5]);
  const P = Poly.of(A, B - A * a);
  const xa = linBare(lA);
  const xaT = linTex(lA);
  const integrand = r`\frac{${P.toLatex('x')}}{${xaT}^{2}}`;
  const lnNum = F(A);
  const rat = F(B).mul(F(1, m - a).sub(F(1, n - a))); // −B/(x−a) evaluado entre m y n
  const lnArgN = n - a;
  const lnArgM = m - a;
  const final: Term[] = [];
  // A·ln(n−a) − A·ln(m−a), con m − a = 1 → ln(1) = 0
  if (lnArgN !== 1) final.push({ c: lnNum, tex: r`\ln ${lnArgN}`, ex: `ln(${lnArgN})` });
  if (!rat.isZero()) final.push({ c: rat, tex: '', ex: '' });
  const valueEx = sumEx(final);
  const antiTerms: Term[] = [
    { c: A, tex: absLinTex(lA), ex: absLinEx(lA) },
    invTerm(B, lA),
  ];
  const solution = [
    step(
      r`El factor $${xa}$ está al cuadrado: propón $\frac{A}{${xa}} + \frac{B}{${xaT}^{2}}$. Al evaluar en $x = ${a}$ obtienes $B$ y comparando coeficientes de $x$, $A$.`,
      r`${integrand} = \frac{${A}}{${xa}} + \frac{${B}}{${xaT}^{2}}`,
      { prompt: r`Si $${integrand} = \frac{A}{${xa}} + \frac{B}{${xaT}^{2}}$, al evaluar en $x = ${a}$, ¿cuánto vale $B$?`, answer: ans.num(B) },
    ),
    step(
      r`Integra: logaritmo para $\frac{A}{x - a}$ y potencia para $\frac{B}{(x - a)^{2}}$.`,
      r`\int ${integrand}\,\dd x = ${sumTex(antiTerms)} + C`,
    ),
    step(
      r`Evalúa entre $${m}$ y $${n}$ ($${m} - ${fmt.paren(F(a))} = ${lnArgM}$ y $${n} - ${fmt.paren(F(a))} = ${lnArgN}$)${lnArgM === 1 ? r`, y $\ln 1 = 0$` : ''}.`,
      r`\int_{${m}}^{${n}} ${integrand}\,\dd x = \left[${sumTex(antiTerms)}\right]_{${m}}^{${n}} = ${sumTex(final)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{${m}}^{${n}} ${integrand}\,\dd x$.`,
    answer: ans.exact(valueEx),
    oracle: { kind: 'integral', f: `(${P.toExpr('x')})/${linEx(lA)}^2`, a: m, b: n },
    seconds: 200,
    hints: [
      r`Descompón en $\frac{A}{${xa}} + \frac{B}{${xaT}^{2}}$ y encuentra $A$ y $B$.`,
      r`La antiderivada es $A\ln\left|${xa}\right| - \frac{B}{${xa}}$; evalúala en $${n}$ y en $${m}$.`,
    ],
    solution,
    traps: [{ answer: sumEx(final.map((tt) => ({ ...tt, c: Frac.from(tt.c).neg() }))), message: r`Evalúa la antiderivada en el límite superior y réstale su valor en el límite inferior (no al revés).` }],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/fracciones-parciales-lineales',

  lesson: {
    intro: r`Una función racional $\frac{P(x)}{Q(x)}$ cuyo denominador se factoriza en términos lineales se puede escribir como una **suma de fracciones simples**, y cada una se integra con un logaritmo (o con la regla de la potencia si el factor se repite). Es el método de **fracciones parciales**: descomponer primero, integrar después.`,

    visual: {
      text: r`La gráfica muestra por qué funciona: la curva \rojo{roja} es la suma de \azul{$\frac{2}{x-1}$} y \verde{$\frac{1}{x+2}$}. Cada fracción simple tiene su propia asíntota vertical (líneas punteadas), y la suma las hereda todas. Al revés, una función con denominador $(x-1)(x+2)$ se puede ver como la suma de dos piezas más sencillas, cada una de las cuales se integra a un logaritmo: $2\ln\left|x-1\right| + \ln\left|x+2\right|$.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-6, 6],
            fns: [
              { expr: '2/(x-1)', color: 'azul', label: r`\frac{2}{x-1}` },
              { expr: '1/(x+2)', color: 'verde', label: r`\frac{1}{x+2}` },
              { expr: '2/(x-1)+1/(x+2)', color: 'rojo', label: r`\frac{3x+3}{(x-1)(x+2)}` },
            ],
            vlines: [{ at: 1, color: 'azul', dashed: true }, { at: -2, color: 'verde', dashed: true }],
            alt: 'Gráficas de dos fracciones simples, una azul con asíntota en equis igual a uno y otra verde con asíntota en menos dos, y de su suma en rojo, que tiene ambas asíntotas.',
          }),
          caption: r`La suma \rojo{roja} hereda las asíntotas de \azul{$x = 1$} y \verde{$x = -2$}.`,
        },
        {
          figure: table({
            headers: [r`Denominador`, r`Fracciones simples`, r`Se integra a`],
            rows: [
              [r`Factores lineales distintos: $(x-a)(x-b)$`, r`$\frac{A}{x-a} + \frac{B}{x-b}$`, r`$A\ln\left|x-a\right| + B\ln\left|x-b\right|$`],
              [r`Factor repetido: $(x-a)^{2}$`, r`$\frac{A}{x-a} + \frac{B}{(x-a)^{2}}$`, r`$A\ln\left|x-a\right| - \frac{B}{x-a}$`],
              [r`Factor no mónico: $(cx - r)$`, r`$\frac{A}{cx-r}$`, r`$\frac{A}{c}\ln\left|cx-r\right|$`],
            ],
            alt: 'Tabla con tres tipos de denominador, la forma de las fracciones simples y su integral.',
          }),
          caption: r`Un término por cada factor, y uno por cada potencia de un factor repetido.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando tienes una fracción con un polinomio arriba y un denominador que se factoriza en términos lineales, no la integras de golpe: primero la partes en fracciones simples. ' +
        'Si los factores del denominador son distintos, escribes una fracción por cada factor, con una constante desconocida en el numerador. ' +
        'Para encontrar cada constante, multiplicas todo por el denominador y evalúas en la raíz del factor: ahí los demás sumandos desaparecen y la constante queda sola. ' +
        'Si un factor se repite, por ejemplo equis menos a al cuadrado, necesitas una fracción por cada potencia: una con equis menos a, y otra con equis menos a al cuadrado. ' +
        'Al integrar, cada fracción de primera potencia da un logaritmo del valor absoluto del factor, y la de segunda potencia se integra con la regla de la potencia, así que da menos la constante entre el factor. ' +
        'Si el denominador viene desarrollado, lo primero es factorizarlo.',
      mnemonic: 'Un término por cada factor, y uno por cada potencia repetida.',
      selfTalk: '¿Cómo le explicarías en voz alta por qué, para hallar una constante, conviene evaluar justo en la raíz de su factor?',
    },

    reading: {
      text: r`**Objetivo.** Integrar $\int \frac{P(x)}{Q(x)}\,\dd x$ cuando $\operatorname{grado} P < \operatorname{grado} Q$ y $Q$ es producto de factores lineales.

**Procedimiento.**

1. **Factoriza** $Q(x)$ en factores lineales.
2. **Propón la descomposición.** Factor lineal $(cx - r)$ que aparece una vez: un término $\frac{A}{cx - r}$. Factor $(cx - r)^{m}$: $m$ términos $\frac{A_{1}}{cx - r} + \frac{A_{2}}{(cx - r)^{2}} + \cdots + \frac{A_{m}}{(cx - r)^{m}}$.
3. **Encuentra las constantes.** Multiplica por $Q(x)$ y (a) evalúa en las raíces, o (b) compara coeficientes de potencias iguales de $x$.
4. **Integra** cada término.

**Integrales básicas.**

$$\int \frac{A}{cx - r}\,\dd x = \frac{A}{c}\ln\left|cx - r\right| + C,\qquad \int \frac{B}{(x - a)^{2}}\,\dd x = -\frac{B}{x - a} + C .$$

**Notas.**

- Si el grado del numerador es mayor o igual que el del denominador, primero divide.
- Evaluar en la raíz solo anula los demás términos cuando los factores son distintos; con factores repetidos, combina con la comparación de coeficientes.
- En integrales definidas con límites mayores que las raíces, el valor absoluto es innecesario, pero en la antiderivada general debe llevarse.`,
      terms: [
        { term: 'Fracciones parciales', def: r`Descomposición de una función racional en una suma de fracciones con denominadores más simples.` },
        { term: 'Factor repetido', def: r`Factor lineal que aparece elevado a una potencia mayor que 1 en el denominador; exige un término por cada potencia.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $A$ y $B$ y observa la suma \rojo{$\frac{A}{x-1} + \frac{B}{x+2}$}: sus asíntotas siguen en $x = 1$ y $x = -2$ y solo cambia su tamaño y su signo. **Predice** antes de moverlos: si $A$ y $B$ valen $3$ y $-1$, ¿cuánto valen el coeficiente de $x$ y el término constante del numerador $(A + B)x + (2A - B)$? Compruébalo con los indicadores. Luego, en papel, parte $\frac{5x + 4}{(x-1)(x+2)}$ en fracciones simples.`,
      explore: {
        params: [
          { name: 'A', label: 'A', min: -4, max: 4, step: 1, value: 2 },
          { name: 'B', label: 'B', min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-8, 8],
          fns: [
            { expr: 'A/(x-1)', color: 'azul', label: r`\frac{A}{x-1}` },
            { expr: 'B/(x+2)', color: 'verde', label: r`\frac{B}{x+2}` },
            { expr: 'A/(x-1)+B/(x+2)', color: 'rojo', label: r`\frac{A}{x-1}+\frac{B}{x+2}` },
          ],
          vlines: [{ at: 1, color: 'azul', dashed: true }, { at: -2, color: 'verde', dashed: true }],
          alt: 'Dos fracciones simples con asíntotas en equis igual a uno y menos dos, y su suma en rojo; las curvas cambian de tamaño con los controles A y B.',
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en el numerador: $A + B$`, expr: 'A+B', decimals: 0 },
          { label: r`Término constante: $2A - B$`, expr: '2*A-B', decimals: 0 },
        ],
        prompt: r`El numerador de la suma es $(A + B)x + (2A - B)$; el denominador es siempre $(x-1)(x+2)$.`,
      },
    },

    formulas: [
      r`\frac{P(x)}{(x-a)(x-b)} = \frac{A}{x-a} + \frac{B}{x-b}`,
      r`\frac{P(x)}{(x-a)^{2}(x-b)} = \frac{A}{x-a} + \frac{B}{(x-a)^{2}} + \frac{C}{x-b}`,
      r`\int \frac{A}{cx - r}\,\dd x = \frac{A}{c}\ln\left|cx - r\right| + C`,
      r`\int \frac{B}{(x-a)^{2}}\,\dd x = -\frac{B}{x-a} + C`,
    ],

    mistakes: [
      {
        wrong: r`$\int \frac{3}{(x-1)^{2}}\,\dd x = 3\ln\left|x-1\right| + C$`,
        right: r`$\int \frac{3}{(x-1)^{2}}\,\dd x = -\frac{3}{x-1} + C$`,
        why: r`Solo la primera potencia, $\frac{1}{x-1}$, da logaritmo. Para $(x-1)^{-2}$ usa la regla de la potencia.`,
      },
      {
        wrong: r`$\frac{1}{(x-1)(x+2)} = \frac{1}{x-1} + \frac{1}{x+2}$`,
        right: r`$\frac{1}{(x-1)(x+2)} = \frac{\frac{1}{3}}{x-1} - \frac{\frac{1}{3}}{x+2}$`,
        why: r`Las constantes se calculan, no se suponen. Comprueba sumando: $\frac{1}{x-1} + \frac{1}{x+2}$ tiene numerador $2x + 1$, no $1$.`,
      },
      {
        wrong: r`$\int \frac{A}{2x - 1}\,\dd x = A\ln\left|2x - 1\right| + C$`,
        right: r`$\int \frac{A}{2x - 1}\,\dd x = \frac{A}{2}\ln\left|2x - 1\right| + C$`,
        why: r`La derivada de $2x - 1$ es $2$: al integrar aparece el factor $\frac{1}{2}$ de la regla de la cadena.`,
      },
    ],

    realWorld: r`Las fracciones parciales aparecen al resolver el modelo logístico de crecimiento poblacional y en la transformada de Laplace de circuitos y sistemas de control.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'repetidos':
        return repetidos(rng, level, v);
      case 'denominador-expandido':
        return distinctProblem(rng, level, true, v);
      case 'definida':
        return definida(rng, level);
      default:
        return distinctProblem(rng, level, false, 'distintos');
    }
  },
});
