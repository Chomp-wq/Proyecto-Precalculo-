/**
 * Racionalizar denominadores: eliminar radicales del denominador con un monomio o con el conjugado de un binomio.
 */
import { defineTopic, r, ans, step, graph, table, numberline, gcd, simplifySqrt } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  SQFREE,
  fracSumE,
  fracSumL,
  mulSum,
  reduceSumFrac,
  sumE,
  sumFrom,
  sumL,
  termsOf,
  type Term,
} from './_exponentes-b';

const VARIANTS = ['monomio', 'con-variables', 'conjugado', 'multiplicador'] as const;
type Variant = (typeof VARIANTS)[number];

const SQUARES = new Set([4, 9, 16, 25, 36, 49, 64, 81, 100]);
const isSquare = (n: number): boolean => SQUARES.has(n) || n === 1;

/** Coeficiente delante de algo: 1 → '' */
const lead = (c: number): string => (c === 1 ? '' : `${c}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: denominador monomio                                            */
/* -------------------------------------------------------------------------- */

function monomio(rng: Rng, level: Level): Problem {
  // Raíz cúbica (solo nivel 3, a veces): a / ∛s
  if (level === 3 && rng.bool(0.3)) return cubica(rng);

  let a = 3, m = 1, b = 1, n = 5;
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      a = rng.int(2, 9);
      m = 1;
      b = 1;
      n = rng.pick([2, 3, 5, 6, 7, 10, 11]);
    } else if (level === 2) {
      a = rng.int(1, 9);
      b = rng.int(1, 5);
      n = rng.pick([2, 3, 5, 6, 7, 10]);
      m = rng.bool(0.5) ? 1 : rng.pick([2, 3, 5, 6, 7]);
      if (m === 1 && b === 1) b = rng.int(2, 5);
      if (m > 1 && gcd(m, n) !== 1) continue;
    } else {
      a = rng.int(1, 9);
      b = rng.int(1, 3);
      n = rng.pick([8, 12, 18, 20, 24, 27, 28, 32, 45, 48, 50, 72]);
      m = rng.bool(0.3) ? rng.pick([2, 3, 5, 7]) : 1;
    }
    const { radicand: T } = simplifySqrt(n);
    if (isSquare(n) || T === 1) continue;
    if (m > 1 && gcd(m, T) !== 1) continue;
    break;
  }
  const { coef: c, radicand: T } = simplifySqrt(n);
  const B = b * c; // coeficiente del denominador tras simplificar
  const rad = m * T;
  const denBefore = B * T;
  const g = gcd(a, denBefore);
  const qn = a / g;
  const qd = denBefore / g;
  const numL = m === 1 ? `${a}` : r`${lead(a)}\sqrt{${m}}`;
  const denL = r`${lead(b)}\sqrt{${n}}`;
  const shown = r`\frac{${numL}}{${denL}}`;
  const result: Term[] = [[qn, rad]];
  const answerE = fracSumE(result, qd);
  const answerL = fracSumL(result, qd);
  const needSimplify = c > 1;

  const solution: SolutionStep[] = [];
  if (needSimplify) {
    solution.push(
      step(
        r`Antes de racionalizar, simplifica el radical del denominador: $${n} = ${c * c}\cdot ${T}$. Así el número por el que multiplicarás será más pequeño.`,
        r`\frac{${numL}}{${denL}} = \frac{${numL}}{${lead(b)}\sqrt{${c * c}\cdot ${T}}} = \frac{${numL}}{${lead(B)}\sqrt{${T}}}`,
        { prompt: r`Ya simplificada la raíz, ¿qué coeficiente queda delante de ella en el denominador?`, answer: ans.num(B) },
      ),
    );
  }
  const denNow = r`${lead(B)}\sqrt{${T}}`;
  solution.push(
    step(
      r`Para eliminar $\sqrt{${T}}$ del denominador, multiplica numerador y denominador por $\sqrt{${T}}$. Es multiplicar por $1$, así que el valor no cambia.`,
      r`\frac{${numL}}{${denNow}}\cdot\frac{\sqrt{${T}}}{\sqrt{${T}}}`,
    ),
    step(
      r`Multiplica. Abajo, $\sqrt{${T}}\cdot\sqrt{${T}} = ${T}$: la raíz desaparece.`,
      m === 1
        ? r`\frac{${lead(a)}\sqrt{${T}}}{${lead(B)}\cdot ${T}} = \frac{${lead(a)}\sqrt{${T}}}{${denBefore}}`
        : r`\frac{${lead(a)}\sqrt{${m}}\cdot\sqrt{${T}}}{${lead(B)}\cdot ${T}} = \frac{${lead(a)}\sqrt{${rad}}}{${denBefore}}`,
      { prompt: r`¿Cuánto vale el denominador, $${B}\cdot ${T}$?`, answer: ans.num(denBefore) },
    ),
  );
  if (g > 1) {
    solution.push(
      step(
        r`Simplifica la fracción: el número de arriba y el de abajo tienen el factor común $${g}$.`,
        r`\frac{${lead(a)}\sqrt{${rad}}}{${denBefore}} = ${answerL}`,
      ),
    );
  } else {
    solution.push(
      step(
        r`El número de arriba y el de abajo no tienen factores comunes, así que la fracción ya está simplificada y no quedan radicales en el denominador.`,
        answerL,
      ),
    );
  }

  return {
    variant: 'monomio',
    statement: r`Racionaliza el denominador y simplifica: $${shown}$.`,
    answer: ans.expr(answerE, { form: 'rationalized' }),
    oracle: { kind: 'equiv', expr: `(${m === 1 ? a : `${a}*sqrt(${m})`})/(${b}*sqrt(${n}))` },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: [
      r`Multiplica arriba y abajo por el radical del denominador: $\sqrt{k}\cdot\sqrt{k} = k$.`,
      needSimplify
        ? r`Simplifica primero la raíz del denominador; el factor por el que multiplicas será menor.`
        : r`Al final, simplifica la fracción dividiendo entre factores comunes.`,
    ],
    solution,
  };
}

/** a / ∛s */
function cubica(rng: Rng): Problem {
  const s = rng.pick([2, 3, 5, 6, 7]);
  const a = rng.int(1, 9);
  const g = gcd(a, s);
  const qn = a / g;
  const qd = s / g;
  const rad = s * s;
  const answer: Term[] = [[qn, rad]];
  return {
    variant: 'monomio',
    statement: r`Racionaliza el denominador y simplifica: $\dfrac{${a}}{\sqrt[3]{${s}}}$.`,
    answer: ans.expr(fracSumE(answer, qd, 3), { form: 'rationalized' }),
    oracle: { kind: 'equiv', expr: `${a}/root(3, ${s})` },
    seconds: 120,
    hints: [
      r`Con una raíz cúbica no basta multiplicar por la misma raíz: necesitas que dentro del radicando aparezca un cubo perfecto, $\sqrt[3]{${s}^{3}} = ${s}$.`,
      r`¿Cuántos factores de $${s}$ te faltan para llegar a $${s}^{3}$?`,
    ],
    solution: [
      step(
        r`Para que el radicando del denominador sea un cubo perfecto, multiplica numerador y denominador por $\sqrt[3]{${s}^{2}} = \sqrt[3]{${rad}}$: así abajo queda $\sqrt[3]{${s}}\cdot\sqrt[3]{${s}^{2}} = \sqrt[3]{${s}^{3}} = ${s}$.`,
        r`\frac{${a}}{\sqrt[3]{${s}}}\cdot\frac{\sqrt[3]{${rad}}}{\sqrt[3]{${rad}}}`,
        { prompt: r`¿Cuánto vale $${s}^{2}$?`, answer: ans.num(rad) },
      ),
      step(
        r`Multiplica. Abajo la raíz cúbica de $${s}^{3}$ es $${s}$.`,
        r`\frac{${lead(a)}\sqrt[3]{${rad}}}{\sqrt[3]{${s * rad}}} = \frac{${lead(a)}\sqrt[3]{${rad}}}{${s}}`,
      ),
      g > 1
        ? step(r`Simplifica: el número de arriba y el de abajo tienen el factor común $${g}$.`, fracSumL(answer, qd, 3))
        : step(r`No hay factores comunes entre $${a}$ y $${s}$: ya está simplificado.`, fracSumL(answer, qd, 3)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: con variables                                                  */
/* -------------------------------------------------------------------------- */

function conVariables(rng: Rng, level: Level): Problem {
  type Kind = 'simple' | 'coef' | 'dos' | 'cociente';
  const kind: Kind = level === 1 ? 'simple' : level === 2 ? 'coef' : rng.pick<Kind>(['dos', 'cociente']);
  let a = 3, b = 1, s = 2;
  for (let i = 0; i < 100; i++) {
    a = rng.int(level === 1 ? 2 : 1, 9);
    b = rng.int(1, 4);
    s = rng.pick([2, 3, 5, 6, 7]);
    if (kind === 'coef' && b === 1 && a === 1) continue;
    break;
  }
  // Denominador numérico antes de simplificar y coeficiente final (fracción reducida).
  const rawDen = kind === 'simple' ? 1 : kind === 'cociente' ? b : b * s;
  const g = gcd(a, rawDen);
  const qn = a / g;
  const qd = rawDen / g;

  let shown = '';
  let origE = '';
  let numRad = '';
  let numRadE = '';
  let denL = '';
  let denE = '';
  let multL = '';
  let rawResult = '';
  let denExplain = '';
  const vars: string[] = ['x'];
  if (kind === 'simple') {
    shown = r`\frac{${a}}{\sqrt{x}}`;
    origE = `${a}/sqrt(x)`;
    numRad = r`\sqrt{x}`;
    numRadE = 'sqrt(x)';
    denL = 'x';
    denE = 'x';
    multL = r`\sqrt{x}`;
    rawResult = r`\frac{${lead(a)}\sqrt{x}}{x}`;
    denExplain = r`\sqrt{x}\cdot\sqrt{x} = x`;
  } else if (kind === 'coef') {
    shown = r`\frac{${a}}{${lead(b)}\sqrt{${s}x}}`;
    origE = `${a}/(${b}*sqrt(${s}*x))`;
    numRad = r`\sqrt{${s}x}`;
    numRadE = `sqrt(${s}*x)`;
    denL = 'x';
    denE = 'x';
    multL = r`\sqrt{${s}x}`;
    rawResult = r`\frac{${lead(a)}\sqrt{${s}x}}{${b === 1 ? '' : r`${b}\cdot `}${s}x}`;
    denExplain = r`\sqrt{${s}x}\cdot\sqrt{${s}x} = ${s}x`;
  } else if (kind === 'dos') {
    vars.push('y');
    shown = r`\frac{${a}}{${lead(b)}\sqrt{${s}xy}}`;
    origE = `${a}/(${b}*sqrt(${s}*x*y))`;
    numRad = r`\sqrt{${s}xy}`;
    numRadE = `sqrt(${s}*x*y)`;
    denL = 'xy';
    denE = 'x*y';
    multL = r`\sqrt{${s}xy}`;
    rawResult = r`\frac{${lead(a)}\sqrt{${s}xy}}{${b === 1 ? '' : r`${b}\cdot `}${s}xy}`;
    denExplain = r`\sqrt{${s}xy}\cdot\sqrt{${s}xy} = ${s}xy`;
  } else {
    vars.push('y');
    shown = r`\frac{${lead(a)}\sqrt{x}}{${lead(b)}\sqrt{y}}`;
    origE = `${a}*sqrt(x)/(${b}*sqrt(y))`;
    numRad = r`\sqrt{xy}`;
    numRadE = 'sqrt(x*y)';
    denL = 'y';
    denE = 'y';
    multL = r`\sqrt{y}`;
    rawResult = r`\frac{${lead(a)}\sqrt{x}\cdot\sqrt{y}}{${b === 1 ? '' : r`${b}\cdot `}y} = \frac{${lead(a)}\sqrt{xy}}{${lead(b)}y}`;
    denExplain = r`\sqrt{y}\cdot\sqrt{y} = y`;
  }
  const answerL = r`\frac{${lead(qn)}${numRad}}{${lead(qd)}${denL}}`;
  const answerE = `(${qn === 1 ? '' : `${qn}*`}${numRadE})/(${qd === 1 ? '' : `${qd}*`}${denE})`;
  const domain: Record<string, [number, number]> = {};
  for (const v of vars) domain[v] = [0.5, 5];
  const pos = vars.length === 1 ? r`$x > 0$` : r`$x > 0$ e $y > 0$`;

  const solution: SolutionStep[] = [
    step(
      r`El denominador tiene una raíz con variable. Multiplica numerador y denominador por $${multL}$ (es multiplicar por $1$; con ${pos} la raíz existe).`,
      r`${shown}\cdot\frac{${multL}}{${multL}}`,
    ),
    step(
      r`Multiplica. Abajo, $${denExplain}$: la raíz desaparece (aquí se usa que ${pos}).`,
      rawResult,
      { prompt: r`¿Qué letras quedan multiplicando en el denominador (sin contar el coeficiente numérico)?`, answer: ans.expr(denE) },
    ),
    g > 1
      ? step(r`Simplifica los números: divide numerador y denominador entre su factor común $${g}$.`, answerL)
      : step(r`Escribe el resultado: ya no hay radicales en el denominador y los números no tienen factor común.`, answerL),
  ];

  return {
    variant: 'con-variables',
    statement: r`Racionaliza el denominador y simplifica, suponiendo ${pos}: $${shown}$.`,
    answer: ans.expr(answerE, { form: 'rationalized', domain }),
    oracle: { kind: 'equiv', expr: origE, vars },
    seconds: level === 3 ? 130 : 90,
    hints: [
      r`Multiplica arriba y abajo por el mismo radical que está en el denominador (si hay un coeficiente, déjalo afuera).`,
      r`Con las variables positivas, $\sqrt{x}\cdot\sqrt{x} = x$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: conjugado                                                      */
/* -------------------------------------------------------------------------- */

function conjugado(rng: Rng, level: Level): Problem {
  type Kind = 'simple' | 'general' | 'dos-radicales' | 'binomio-sobre-binomio' | 'radicales-binomio';
  const kind: Kind =
    level === 1 ? 'simple' : level === 2 ? rng.pick<Kind>(['general', 'dos-radicales']) : rng.pick<Kind>(['binomio-sobre-binomio', 'radicales-binomio']);
  let num: Term[] = [[1, 1]];
  let den: Term[] = [[1, 1], [1, 2]];
  let D = 1;
  let N: Term[] = [];
  for (let i = 0; i < 500; i++) {
    const sg = rng.sign();
    if (kind === 'simple') {
      const c = rng.int(2, 6);
      const n = rng.pick([2, 3, 5, 6, 7, 10, 11]);
      const Dv = c * c - n;
      if (Dv === 0 || Math.abs(Dv) > 10) continue;
      num = [[Math.abs(Dv) * rng.int(1, 3), 1]];
      den = [[c, 1], [sg, n]];
    } else if (kind === 'general') {
      const c = rng.int(2, 7);
      const d = rng.int(1, 3);
      const n = rng.pick([2, 3, 5, 6, 7]);
      if (c * c - d * d * n === 0 || Math.abs(c * c - d * d * n) > 40) continue;
      num = [[rng.int(2, 9), 1]];
      den = [[c, 1], [sg * d, n]];
    } else if (kind === 'dos-radicales') {
      const [m, n] = rng.pickN([2, 3, 5, 6, 7, 10], 2);
      num = [[rng.int(1, 9), 1]];
      den = [[1, m!], [sg, n!]];
    } else if (kind === 'binomio-sobre-binomio') {
      const c = rng.int(1, 5);
      const d = rng.int(1, 3);
      const n = rng.pick([2, 3, 5]);
      if (c * c - d * d * n === 0) continue;
      num = [[rng.intNZ(-5, 5), 1], [rng.intNZ(-3, 3), n]];
      den = [[c, 1], [sg * d, n]];
    } else {
      const [m, n] = rng.pickN([2, 3, 5, 6, 7], 2);
      num = [[1, m!], [rng.sign() * rng.int(1, 2), n!]];
      den = [[1, m!], [sg, n!]];
    }
    const den2: Term[] = [den[0]!, [-den[1]![0], den[1]![1]]];
    const dRes = termsOf(mulSum(sumFrom(den), sumFrom(den2)));
    if (dRes.length !== 1 || dRes[0]![1] !== 1 || dRes[0]![0] === 0) continue;
    D = dRes[0]![0];
    N = termsOf(mulSum(sumFrom(num), sumFrom(den2)));
    if (N.length === 0) continue;
    if (kind === 'binomio-sobre-binomio' && N.length < 2) continue;
    if (kind === 'radicales-binomio' && N.length < 2) continue;
    break;
  }
  const den2: Term[] = [den[0]!, [-den[1]![0], den[1]![1]]];
  const numL = sumL(num);
  const denL = sumL(den);
  const den2L = sumL(den2);
  const reduced = reduceSumFrac(N, D);
  const answerE = fracSumE(reduced.terms, reduced.den);
  const answerL = fracSumL(reduced.terms, reduced.den);
  const rawNL = sumL(N);
  const A = den[0]!;
  const Bterm = den[1]!;
  const sqA = A[0] * A[0] * A[1];
  const sqB = Bterm[0] * Bterm[0] * Bterm[1];
  const Aabs = sumL([A]);
  const Babs = sumL([[Math.abs(Bterm[0]), Bterm[1]]]);
  const needsReduce = reduced.den !== D || reduced.terms.some(([c], i) => c !== N[i]![0]);

  const solution: SolutionStep[] = [
    step(
      r`El conjugado del denominador $${denL}$ es el mismo binomio con el signo central cambiado: $${den2L}$.`,
      r`\text{conjugado de } ${denL} \;\longrightarrow\; ${den2L}`,
    ),
    step(
      r`Multiplica numerador y denominador por el conjugado (es multiplicar por $1$).`,
      r`\frac{${numL}}{${denL}}\cdot\frac{${den2L}}{${den2L}}`,
    ),
    step(
      r`Abajo usa $(A + B)(A - B) = A^{2} - B^{2}$ con $A = ${Aabs}$ y $B = ${Babs}$: los términos con raíz se cancelan.`,
      r`\left(${denL}\right)\left(${den2L}\right) = \left(${Aabs}\right)^{2} - \left(${Babs}\right)^{2} = ${sqA} - ${sqB} = ${D}`,
      { prompt: r`¿Cuánto vale el denominador después de multiplicar por el conjugado?`, answer: ans.num(D) },
    ),
    step(
      r`Arriba, reparte el producto y simplifica los radicales.`,
      r`\left(${numL}\right)\left(${den2L}\right) = ${rawNL}`,
    ),
    D === 1
      ? step(r`Como el denominador vale $1$, el resultado es simplemente el numerador. Ya no hay radicales abajo.`, answerL)
      : D === -1
        ? step(r`Dividir entre $-1$ cambia el signo de cada término del numerador.`, r`\frac{${rawNL}}{-1} = ${answerL}`)
        : needsReduce
          ? step(
              r`Escribe la fracción y simplifica: divide numerador y denominador entre su factor común${D < 0 ? ' y deja el signo en el numerador' : ''}.`,
              r`\frac{${rawNL}}{${D}} = ${answerL}`,
            )
          : step(r`Escribe la fracción. Ya no hay radicales en el denominador y no se puede simplificar más.`, answerL),
  ];

  return {
    variant: 'conjugado',
    statement: r`Racionaliza el denominador y simplifica: $\dfrac{${numL}}{${denL}}$.`,
    answer: ans.expr(answerE, { form: 'rationalized' }),
    oracle: { kind: 'equiv', expr: `(${sumE(num)})/(${sumE(den)})` },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 180,
    hints: [
      r`Multiplica arriba y abajo por el conjugado del denominador: el mismo binomio con el signo de en medio cambiado.`,
      r`Abajo, $(A + B)(A - B) = A^{2} - B^{2}$ elimina las raíces; arriba, reparte con cuidado y simplifica.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿por qué fracción se multiplica?                                */
/* -------------------------------------------------------------------------- */

function multiplicador(rng: Rng, level: Level): Problem {
  type Kind = 'monomio' | 'binomio' | 'dos-radicales' | 'cubica';
  const kind: Kind = level === 1 ? 'monomio' : level === 2 ? 'binomio' : rng.pick<Kind>(['dos-radicales', 'cubica']);
  const fr = (x: string): string => r`\dfrac{${x}}{${x}}`;
  let denL = '';
  let correct = '';
  let wrong: string[] = [];
  let why: SolutionStep[] = [];

  if (kind === 'monomio') {
    let b = 2, n = 3;
    for (let i = 0; i < 50; i++) {
      b = rng.int(2, 5);
      n = rng.pick([2, 3, 5, 6, 7]);
      if (b !== n) break;
    }
    denL = r`${b}\sqrt{${n}}`;
    correct = fr(r`\sqrt{${n}}`);
    wrong = [fr(`${b}`), fr(`${n}`), fr(r`\sqrt{${n}} + 1`)];
    why = [
      step(
        r`Para que el radical desaparezca, el denominador debe quedar con $\sqrt{${n}}\cdot\sqrt{${n}} = ${n}$. Entonces hay que multiplicar por $\sqrt{${n}}$ arriba y abajo.`,
        r`${b}\sqrt{${n}}\cdot\sqrt{${n}} = ${b}\cdot ${n} = ${b * n}`,
      ),
      step(r`Las fracciones $\frac{${b}}{${b}}$ y $\frac{${n}}{${n}}$ valen $1$, pero no quitan la raíz: abajo seguiría apareciendo $\sqrt{${n}}$.`),
    ];
  } else if (kind === 'binomio') {
    let c = 2, d = 1, n = 3;
    for (let i = 0; i < 50; i++) {
      c = rng.int(2, 6);
      d = rng.int(1, 4);
      n = rng.pick([2, 3, 5, 6, 7]);
      if (c !== d) break;
    }
    const plus = rng.bool();
    denL = plus ? r`${c} + ${lead(d)}\sqrt{${n}}` : r`${c} - ${lead(d)}\sqrt{${n}}`;
    const conj = plus ? r`${c} - ${lead(d)}\sqrt{${n}}` : r`${c} + ${lead(d)}\sqrt{${n}}`;
    correct = fr(conj);
    wrong = [fr(denL), fr(r`\sqrt{${n}}`), fr(plus ? r`${d} - ${lead(c)}\sqrt{${n}}` : r`${d} + ${lead(c)}\sqrt{${n}}`)];
    why = [
      step(
        r`Con un binomio $A + B$ se multiplica por su **conjugado** $A - B$ (mismo binomio, signo central opuesto), porque $(A + B)(A - B) = A^{2} - B^{2}$ y las raíces desaparecen.`,
        r`\left(${denL}\right)\left(${conj}\right) = ${c * c} - ${d * d * n} = ${c * c - d * d * n}`,
      ),
      step(r`Multiplicar por el mismo binomio, o solo por $\sqrt{${n}}$, deja radicales abajo.`),
    ];
  } else if (kind === 'dos-radicales') {
    const [m, n] = rng.pickN([2, 3, 5, 6, 7], 2);
    denL = r`\sqrt{${m}} + \sqrt{${n}}`;
    const conj = r`\sqrt{${m}} - \sqrt{${n}}`;
    correct = fr(conj);
    wrong = [fr(denL), fr(r`\sqrt{${m}}`), fr(r`\sqrt{${m * n}}`)];
    why = [
      step(
        r`El conjugado de $\sqrt{${m}} + \sqrt{${n}}$ es $\sqrt{${m}} - \sqrt{${n}}$: al multiplicarlos, $(\sqrt{${m}})^{2} - (\sqrt{${n}})^{2} = ${m} - ${n} = ${m - n}$.`,
        r`\left(${denL}\right)\left(${conj}\right) = ${m} - ${n} = ${m - n}`,
      ),
      step(r`Multiplicar por una sola raíz no basta: seguiría quedando un radical abajo.`),
    ];
  } else {
    const s = rng.pick([2, 3, 5, 6, 7]);
    denL = r`\sqrt[3]{${s}}`;
    correct = fr(r`\sqrt[3]{${s * s}}`);
    wrong = [fr(r`\sqrt[3]{${s}}`), fr(r`\sqrt{${s}}`), fr(`${s}`)];
    why = [
      step(
        r`Con una raíz cúbica necesitas que el radicando se complete a un cubo perfecto: $\sqrt[3]{${s}}\cdot\sqrt[3]{${s * s}} = \sqrt[3]{${s ** 3}} = ${s}$.`,
        r`\sqrt[3]{${s}}\cdot\sqrt[3]{${s * s}} = \sqrt[3]{${s}\cdot ${s * s}} = \sqrt[3]{${s ** 3}} = ${s}`,
      ),
      step(r`Multiplicar por $\sqrt[3]{${s}}$ daría $\sqrt[3]{${s * s}}$, que sigue siendo un radical.`),
    ];
  }
  const numerator = rng.int(2, 9);

  return {
    variant: 'multiplicador',
    statement: r`Para racionalizar $\dfrac{${numerator}}{${denL}}$ se multiplica el numerador y el denominador por el mismo número. ¿Por cuál de estas fracciones (todas iguales a $1$) conviene multiplicar para que el denominador **no tenga radicales**?`,
    answer: ans.choice([correct, ...wrong].map((x) => `$${x}$`), 0),
    seconds: 40,
    hints: [r`Piensa qué debe quedar en el denominador: un producto que no tenga raíces.`],
    solution: why,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/racionalizar',

  lesson: {
    intro: r`Racionalizar un denominador es reescribir una fracción para que el denominador no tenga radicales, sin cambiar su valor: se multiplica el numerador y el denominador por la misma expresión (es multiplicar por $1$). Con un monomio como $\sqrt{2}$ se multiplica por él mismo; con un binomio como $3 + \sqrt{2}$ se multiplica por su **conjugado**, $3 - \sqrt{2}$. Se usa para dar respuestas en forma estándar y para poder sumar fracciones con radicales.`,

    visual: {
      text: r`En la primera figura, $\dfrac{1}{\sqrt{2}}$ y $\dfrac{\sqrt{2}}{2}$ ocupan **el mismo punto** de la recta numérica: racionalizar cambia la forma, no el valor.

La segunda figura explica por qué funciona el conjugado. Del cuadrado grande de lado \azul{$a = 3$} se recorta un cuadrado de lado \rojo{$b = \sqrt{5}$} (su área es exactamente $5$). Lo que queda se puede acomodar como un rectángulo de lados $(\azul{3} + \rojo{\sqrt{5}})$ y $(\azul{3} - \rojo{\sqrt{5}})$, y su área es

$$(\azul{a} + \rojo{b})(\azul{a} - \rojo{b}) = \azul{a}^{2} - \rojo{b}^{2} = \azul{9} - \rojo{5} = 4,$$

un número **sin radicales**. Esa es la razón de multiplicar por el conjugado: al elevar al cuadrado, la raíz desaparece. La tabla resume por qué se multiplica en cada caso.`,
      figures: [
        {
          figure: numberline({
            range: [0, 2],
            points: [{ x: Math.SQRT1_2, label: r`\dfrac{1}{\sqrt{2}} = \dfrac{\sqrt{2}}{2} \approx 0.707`, color: 'azul' }],
            alt: `Recta numérica de cero a dos con un punto marcado en aproximadamente cero punto siete cero siete, que representa tanto uno entre raíz de dos como raíz de dos entre dos.`,
          }),
          caption: r`Las dos expresiones valen lo mismo; solo cambia la forma.`,
        },
        {
          figure: graph({
            x: [-2, 8],
            y: [-3.4, 4.4],
            equalAspect: true,
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: [3, 0], color: 'azul' },
              { from: [3, 0], to: [3, 3], color: 'azul' },
              { from: [3, 3], to: [0, 3], color: 'azul' },
              { from: [0, 3], to: [0, 0], color: 'azul' },
              { from: ['3-sqrt(5)', '3-sqrt(5)'], to: [3, '3-sqrt(5)'], color: 'rojo' },
              { from: ['3-sqrt(5)', '3-sqrt(5)'], to: ['3-sqrt(5)', 3], color: 'rojo' },
              { from: [0, -2.2], to: ['3+sqrt(5)', -2.2], color: 'verde' },
              { from: ['3+sqrt(5)', -2.2], to: ['3+sqrt(5)', '-2.2+3-sqrt(5)'], color: 'verde' },
              { from: ['3+sqrt(5)', '-2.2+3-sqrt(5)'], to: [0, '-2.2+3-sqrt(5)'], color: 'verde' },
              { from: [0, '-2.2+3-sqrt(5)'], to: [0, -2.2], color: 'verde' },
            ],
            labels: [
              { x: -0.9, y: 1.5, text: r`a = 3`, color: 'azul' },
              { x: 1.9, y: 1.9, text: r`b = \sqrt{5}`, color: 'rojo' },
              { x: 1.5, y: 3.7, text: r`3^{2} - (\sqrt{5})^{2} = 4`, color: 'azul' },
              { x: 2.6, y: -0.7, text: r`(3 + \sqrt{5})(3 - \sqrt{5}) = 4`, color: 'verde' },
              { x: 2.6, y: -2.8, text: r`3 + \sqrt{5}`, color: 'verde' },
              { x: 6.6, y: -1.82, text: r`3 - \sqrt{5}`, color: 'verde' },
            ],
            alt: `Arriba, un cuadrado azul de lado tres al que se le recorta en una esquina un cuadrado rojo de lado raíz de cinco. Abajo, un rectángulo verde muy alargado de lados tres más raíz de cinco y tres menos raíz de cinco, con la misma área, cuatro.`,
          }),
          caption: r`\azul{Cuadrado} menos \rojo{cuadrado recortado} = rectángulo $(a + b)(a - b)$, de área $4$: sin radicales.`,
        },
        {
          figure: table({
            headers: [r`Denominador`, r`Multiplicas por`, r`Abajo queda`],
            rows: [
              [r`$\sqrt{5}$`, r`$\dfrac{\sqrt{5}}{\sqrt{5}}$`, r`$5$`],
              [r`$3\sqrt{2}$`, r`$\dfrac{\sqrt{2}}{\sqrt{2}}$`, r`$3\cdot 2 = 6$`],
              [r`$2 + \sqrt{3}$`, r`$\dfrac{2 - \sqrt{3}}{2 - \sqrt{3}}$`, r`$2^{2} - 3 = 1$`],
              [r`$\sqrt{7} - \sqrt{2}$`, r`$\dfrac{\sqrt{7} + \sqrt{2}}{\sqrt{7} + \sqrt{2}}$`, r`$7 - 2 = 5$`],
              [r`$\sqrt[3]{2}$`, r`$\dfrac{\sqrt[3]{4}}{\sqrt[3]{4}}$`, r`$\sqrt[3]{8} = 2$`],
            ],
            alt: `Tabla con cinco denominadores con radicales, la fracción igual a uno por la que se multiplica en cada caso y lo que queda abajo, que ya no tiene radicales.`,
          }),
          caption: r`Siempre se multiplica por $\dfrac{k}{k}$, que vale $1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Racionalizar es limpiar el denominador: que no quede ninguna raíz abajo de la fracción. El valor no cambia, solo la forma. El truco es multiplicar arriba y abajo por lo mismo, o sea, multiplicar por uno disfrazado. ' +
        'Si abajo hay una sola raíz, por ejemplo, cinco entre raíz de tres, multiplicas arriba y abajo por raíz de tres. Abajo, raíz de tres por raíz de tres es tres, y la raíz desaparece. Queda cinco raíz de tres sobre tres. ' +
        'Si abajo hay una suma o una resta con raíz, como dos más raíz de tres, no basta con una raíz. Se multiplica por el conjugado, que es el mismo binomio con el signo del medio cambiado: dos menos raíz de tres. ' +
        'Al multiplicar un binomio por su conjugado, el término del medio se cancela y queda el cuadrado del primero menos el cuadrado del segundo. Cuatro menos tres, uno. Sin raíces. ' +
        'Recuerda siempre multiplicar el numerador también, y al final simplificar la fracción.',
      mnemonic: 'Arriba y abajo lo mismo; con suma o resta, el conjugado.',
      selfTalk: 'Explica en voz alta por qué multiplicar por el conjugado hace desaparecer las raíces del denominador.',
    },

    reading: {
      text: r`**Definición.** Racionalizar el denominador de una fracción es escribir una expresión equivalente cuyo denominador no contiene radicales. Para ello se multiplica numerador y denominador por una misma expresión no nula, lo que equivale a multiplicar por $1$.

**Denominador monomio.** Si el denominador es $b\sqrt{n}$, se multiplica por $\dfrac{\sqrt{n}}{\sqrt{n}}$:

$$\frac{a}{b\sqrt{n}} = \frac{a}{b\sqrt{n}}\cdot\frac{\sqrt{n}}{\sqrt{n}} = \frac{a\sqrt{n}}{bn}.$$

Con raíz cúbica, $\dfrac{a}{\sqrt[3]{s}} = \dfrac{a\sqrt[3]{s^{2}}}{\sqrt[3]{s}\,\sqrt[3]{s^{2}}} = \dfrac{a\sqrt[3]{s^{2}}}{s}$.

**Denominador binomio.** El **conjugado** de $A + B$ es $A - B$ (y viceversa). Como

$$(A + B)(A - B) = A^{2} - B^{2},$$

si $A$ o $B$ contienen una raíz cuadrada, el resultado no tiene radicales:

$$\frac{k}{c + d\sqrt{n}} = \frac{k\left(c - d\sqrt{n}\right)}{c^{2} - d^{2}n}, \qquad c^{2} - d^{2}n \neq 0.$$

**Procedimiento.**

1. Si hay radicales que se pueden simplificar en el denominador, simplifícalos primero.
2. Elige el multiplicador: la misma raíz (monomio) o el conjugado (binomio).
3. Multiplica numerador y denominador; en el denominador desarrolla con $\left(\sqrt{n}\right)^{2} = n$.
4. Simplifica la fracción resultante (factores comunes, radicales y signo).

**Notas.**

- Con variables se supone positividad: $\dfrac{a}{\sqrt{x}} = \dfrac{a\sqrt{x}}{x}$ para $x > 0$.
- El conjugado de un binomio con signo menos cambia a signo más y viceversa; el primer término no cambia.
- Racionalizar no cambia el valor, solo la forma: $\dfrac{1}{\sqrt{2}} = \dfrac{\sqrt{2}}{2} \approx 0.707$.`,
      terms: [
        { term: 'Racionalizar', def: r`Reescribir una fracción para que su denominador no tenga radicales.` },
        { term: 'Conjugado', def: r`De $A + B$ es $A - B$; su producto es $A^{2} - B^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ (el lado del cuadrado grande, mayor que $\sqrt{5}$) y observa las lecturas. **Predice** antes de mirar: ¿qué valor tendrá $a^{2} - 5$ cuando $a = 4$? Comprueba que $\dfrac{1}{a + \sqrt{5}}$ y $\dfrac{a - \sqrt{5}}{a^{2} - 5}$ **siempre dan el mismo número**: la segunda es la forma racionalizada. Después, racionaliza a mano $\dfrac{1}{4 + \sqrt{5}}$ y $\dfrac{6}{3 - \sqrt{5}}$ y verifica con una calculadora que tus resultados coinciden con las expresiones originales.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 3, max: 6, step: 1, value: 3 }],
        graph: graph({
          x: [-1, 7],
          y: [-1, 7],
          equalAspect: true,
          axes: false,
          grid: false,
          segments: [
            { from: [0, 0], to: ['a', 0], color: 'azul', label: r`a` },
            { from: ['a', 0], to: ['a', 'a'], color: 'azul' },
            { from: ['a', 'a'], to: [0, 'a'], color: 'azul' },
            { from: [0, 'a'], to: [0, 0], color: 'azul' },
            { from: ['a-sqrt(5)', 'a-sqrt(5)'], to: ['a', 'a-sqrt(5)'], color: 'rojo' },
            { from: ['a-sqrt(5)', 'a-sqrt(5)'], to: ['a-sqrt(5)', 'a'], color: 'rojo', label: r`\sqrt{5}` },
          ],
          alt: `Cuadrado azul de lado a con un cuadrado rojo de lado raíz de cinco recortado en la esquina superior derecha.`,
        }),
        readouts: [
          { label: r`$a^{2} - 5$ (área que queda)`, expr: 'a^2 - 5', decimals: 3 },
          { label: r`$\dfrac{1}{a + \sqrt{5}}$`, expr: '1/(a + sqrt(5))', decimals: 4 },
          { label: r`$\dfrac{a - \sqrt{5}}{a^{2} - 5}$`, expr: '(a - sqrt(5))/(a^2 - 5)', decimals: 4 },
        ],
        prompt: r`El \azul{cuadrado azul} tiene lado $a$ y el \rojo{rojo} tiene lado $\sqrt{5}$. Compara las dos últimas lecturas.`,
      },
    },

    formulas: [
      r`\frac{a}{b\sqrt{n}} = \frac{a\sqrt{n}}{bn}`,
      r`(A + B)(A - B) = A^{2} - B^{2}`,
      r`\frac{k}{c + d\sqrt{n}} = \frac{k\left(c - d\sqrt{n}\right)}{c^{2} - d^{2}n}`,
      r`\frac{a}{\sqrt[3]{s}} = \frac{a\sqrt[3]{s^{2}}}{s}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{3}{\sqrt{5}}\cdot\sqrt{5} = \dfrac{3}{5}$`,
        right: r`$\dfrac{3}{\sqrt{5}}\cdot\dfrac{\sqrt{5}}{\sqrt{5}} = \dfrac{3\sqrt{5}}{5}$`,
        why: r`Si multiplicas solo el denominador, cambias el valor de la fracción. Hay que multiplicar **numerador y denominador** por lo mismo.`,
      },
      {
        wrong: r`$\dfrac{1}{2 + \sqrt{3}}\cdot\dfrac{2 + \sqrt{3}}{2 + \sqrt{3}} = \dfrac{2 + \sqrt{3}}{7 + 4\sqrt{3}}$`,
        right: r`$\dfrac{1}{2 + \sqrt{3}}\cdot\dfrac{2 - \sqrt{3}}{2 - \sqrt{3}} = \dfrac{2 - \sqrt{3}}{1}$`,
        why: r`Se multiplicó por el mismo binomio y no por su conjugado: $(2 + \sqrt{3})^{2}$ conserva el radical. Cambia el signo del medio.`,
      },
      {
        wrong: r`$\dfrac{6}{2 + \sqrt{3}} = \dfrac{6}{2} + \dfrac{6}{\sqrt{3}}$`,
        right: r`$\dfrac{6}{2 + \sqrt{3}} = \dfrac{6\left(2 - \sqrt{3}\right)}{1} = 12 - 6\sqrt{3}$`,
        why: r`Un denominador con suma no se puede repartir: $\dfrac{a}{b + c} \neq \dfrac{a}{b} + \dfrac{a}{c}$. Hay que usar el conjugado.`,
      },
    ],

    realWorld: r`Las calculadoras y los programas de álgebra dan respuestas exactas como $\dfrac{\sqrt{2}}{2}$ (y no $\dfrac{1}{\sqrt{2}}$), y la forma racionalizada permite sumar fracciones con radicales y comparar valores sin calculadora, como en las razones trigonométricas exactas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'con-variables':
        return conVariables(rng, level);
      case 'conjugado':
        return conjugado(rng, level);
      case 'multiplicador':
        return multiplicador(rng, level);
      default:
        return monomio(rng, level);
    }
  },
});
