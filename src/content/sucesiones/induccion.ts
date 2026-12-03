/**
 * Inducción matemática: identificar y ordenar los pasos de una demostración por inducción
 * (caso base, hipótesis de inducción, paso inductivo y conclusión).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, gcd, lcm } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['ordenar-pasos', 'caso-base', 'hipotesis', 'paso-inductivo'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Familias de fórmulas de sumas: Σ_{j=1}^{n} aⱼ = R(n)                       */
/* -------------------------------------------------------------------------- */

interface Fam {
  /** ¿El resultado del paso inductivo se puede pedir factorizado? */
  poly: boolean;
  /** Término general (cuerpo de la suma) en LaTeX, en la variable j. */
  body: string;
  /** Término a_{k+1} simplificado, en LaTeX. */
  termK1: string;
  /** Lado derecho R(v) en LaTeX con la variable v (una letra). */
  rhs: (v: string) => string;
  /** Lado derecho para k + 1, factorizado, en LaTeX. */
  rhsK1: string;
  /** Lo mismo en sintaxis del motor. */
  rhsK1Expr: string;
  /** Valor del término j y de R(n). */
  termVal: (j: number) => number;
  val: (n: number) => number;
  /** Cadena de simplificación R(k) + a_{k+1} = … = R(k+1), en LaTeX. */
  chain: string;
  /** S(k) + a_{k+1} como polinomio en k (solo familias polinómicas). */
  total?: Poly;
}

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Numerador entero y denominador común de un polinomio con coeficientes racionales. */
function overCommon(p: Poly): { numer: Poly; d: number } {
  const d = p.coefs().reduce((acc, c) => lcm(acc, c.d), 1);
  return { numer: p.scale(d), d };
}

function polyChain(rhsK: string, termK1: string, total: Poly, rhsK1: string): string {
  const { numer, d } = overCommon(total);
  const mid = d === 1 ? numer.toLatex('k') : r`\frac{${numer.toLatex('k')}}{${d}}`;
  return r`${rhsK} + ${termK1} = ${mid} = ${rhsK1}`;
}

function lineal(a: number, b: number): Fam {
  const even = a % 2 === 0;
  const c = a / 2;
  const S = Poly.of(F(a, 2), F(a + 2 * b, 2), 0);
  const term = Poly.of(a, b);
  const body = a === 1 && b === 0 ? 'j' : r`\left(${fmt.linear(a, b, 'j')}\right)`;
  const termK1 = r`\left(${fmt.linear(a, a + b, 'k')}\right)`;
  const rhs = (v: string): string =>
    even ? r`${v}\left(${fmt.linear(c, c + b, v)}\right)` : r`\frac{${v}\left(${fmt.linear(a, a + 2 * b, v)}\right)}{2}`;
  const rhsK1 = even
    ? r`(k+1)\left(${fmt.linear(c, 2 * c + b, 'k')}\right)`
    : r`\frac{(k+1)\left(${fmt.linear(a, 2 * a + 2 * b, 'k')}\right)}{2}`;
  const rhsK1Expr = even
    ? `(k+1)(${ex.linear(c, 2 * c + b, 'k')})`
    : `(k+1)(${ex.linear(a, 2 * a + 2 * b, 'k')})/2`;
  const total = S.add(term.compose(Poly.of(1, 1)));
  return {
    poly: true,
    body,
    termK1,
    rhs,
    rhsK1,
    rhsK1Expr,
    termVal: (j) => a * j + b,
    val: (n) => (n * (a * n + a + 2 * b)) / 2,
    chain: polyChain(rhs('k'), termK1, total, rhsK1),
    total,
  };
}

function cuadrados(): Fam {
  const S = Poly.of(F(1, 3), F(1, 2), F(1, 6), 0);
  const total = S.add(Poly.of(1, 0, 0).compose(Poly.of(1, 1)));
  const rhs = (v: string): string => r`\frac{${v}(${v}+1)(${fmt.coef(2, v)}+1)}{6}`;
  const termK1 = r`(k+1)^{2}`;
  const rhsK1 = r`\frac{(k+1)(k+2)(2k+3)}{6}`;
  return {
    poly: true,
    body: r`j^{2}`,
    termK1,
    rhs,
    rhsK1,
    rhsK1Expr: '(k+1)(k+2)(2k+3)/6',
    termVal: (j) => j * j,
    val: (n) => (n * (n + 1) * (2 * n + 1)) / 6,
    chain: polyChain(rhs('k'), termK1, total, rhsK1),
    total,
  };
}

function productos(): Fam {
  const S = Poly.of(F(1, 3), 1, F(2, 3), 0);
  const total = S.add(Poly.of(1, 1, 0).compose(Poly.of(1, 1)));
  const rhs = (v: string): string => r`\frac{${v}(${v}+1)(${v}+2)}{3}`;
  const termK1 = r`(k+1)(k+2)`;
  const rhsK1 = r`\frac{(k+1)(k+2)(k+3)}{3}`;
  return {
    poly: true,
    body: r`j(j+1)`,
    termK1,
    rhs,
    rhsK1,
    rhsK1Expr: '(k+1)(k+2)(k+3)/3',
    termVal: (j) => j * (j + 1),
    val: (n) => (n * (n + 1) * (n + 2)) / 3,
    chain: polyChain(rhs('k'), termK1, total, rhsK1),
    total,
  };
}

function impares(): Fam {
  const S = Poly.of(1, 0, 0);
  const total = S.add(Poly.of(2, -1).compose(Poly.of(1, 1)));
  const rhs = (v: string): string => r`${v}^{2}`;
  const termK1 = r`(2k+1)`;
  const rhsK1 = r`(k+1)^{2}`;
  return {
    poly: true,
    body: r`(2j - 1)`,
    termK1,
    rhs,
    rhsK1,
    rhsK1Expr: '(k+1)^2',
    termVal: (j) => 2 * j - 1,
    val: (n) => n * n,
    chain: polyChain(rhs('k'), termK1, total, rhsK1),
    total,
  };
}

function cubos(): Fam {
  const rhs = (v: string): string => r`\frac{${v}^{2}(${v}+1)^{2}}{4}`;
  const rhsK1 = r`\frac{(k+1)^{2}(k+2)^{2}}{4}`;
  return {
    poly: false,
    body: r`j^{3}`,
    termK1: r`(k+1)^{3}`,
    rhs,
    rhsK1,
    rhsK1Expr: '(k+1)^2(k+2)^2/4',
    termVal: (j) => j ** 3,
    val: (n) => (n * n * (n + 1) ** 2) / 4,
    chain: r`${rhs('k')} + (k+1)^{3} = \frac{(k+1)^{2}\left(k^{2} + 4(k+1)\right)}{4} = \frac{(k+1)^{2}(k+2)^{2}}{4}`,
  };
}

function potencias(): Fam {
  const rhs = (v: string): string => (v === '1' ? r`2 - 1` : r`2^{${v}} - 1`);
  return {
    poly: false,
    body: r`2^{j-1}`,
    termK1: r`2^{k}`,
    rhs,
    rhsK1: r`2^{k+1} - 1`,
    rhsK1Expr: '2^(k+1)-1',
    termVal: (j) => 2 ** (j - 1),
    val: (n) => 2 ** n - 1,
    chain: r`2^{k} - 1 + 2^{k} = 2 \cdot 2^{k} - 1 = 2^{k+1} - 1`,
  };
}

/** Pares (a, b) de una suma lineal con fórmula limpia y resultado totalmente factorizable. */
function validLinear(a: number, b: number): boolean {
  if (a + b <= 0) return false;
  if (a % 2 === 1) return (a === 1 && b === 0) || (b !== 0 && gcd(a, Math.abs(b)) === 1);
  const c = a / 2;
  return c + b !== 0 && gcd(c, Math.abs(b)) === 1;
}

function pickLinear(rng: Rng, aList: number[], bMin: number, bMax: number): Fam {
  for (let i = 0; i < 200; i++) {
    const a = rng.pick(aList);
    const b = rng.int(Math.max(bMin, 1 - a), bMax);
    if (validLinear(a, b)) return lineal(a, b);
  }
  return lineal(1, 0);
}

function pickFamily(rng: Rng, level: Level, polyOnly: boolean): Fam {
  if (level === 1) {
    return rng.bool(0.25) ? impares() : pickLinear(rng, [1], 0, 4);
  }
  if (level === 2) {
    const k = rng.int(0, 5);
    if (k === 0) return cuadrados();
    if (k === 1) return productos();
    if (k === 2) return impares();
    return pickLinear(rng, [2, 3, 4, 5], -3, 5);
  }
  const pool = polyOnly ? 4 : 6;
  const k = rng.int(0, pool - 1);
  if (k === 0) return cuadrados();
  if (k === 1) return productos();
  if (k === 2) return pickLinear(rng, [3, 4, 5, 6], -4, 6);
  if (k === 3) return pickLinear(rng, [3, 5, 7], -5, 6);
  return k === 4 ? cubos() : potencias();
}

const sigma = (f: Fam, m: string): string => r`\sum_{j=1}^{${m}} ${f.body}`;
const claim = (f: Fam, n = 'n'): string => r`${sigma(f, n)} = ${f.rhs(n)}`;

/* -------------------------------------------------------------------------- */
/*  Divisibilidad: mⁿ − 1 es divisible entre m − 1                             */
/* -------------------------------------------------------------------------- */

function divisibilityItems(m: number): string[] {
  const d = m - 1;
  return [
    r`**Caso base.** Para $n = 1$: $${m} - 1 = ${d}$, que es divisible entre $${d}$.`,
    r`**Hipótesis de inducción.** Supón que $${m}^{k} - 1$ es divisible entre $${d}$ para un entero $k \geq 1$, es decir, $${m}^{k} - 1 = ${d}q$ con $q$ entero.`,
    r`**Qué hay que probar.** Que $${m}^{k+1} - 1$ también es divisible entre $${d}$.`,
    r`**Reescribir con la hipótesis a la vista.** Como $${m}^{k+1} = ${m}\cdot ${m}^{k}$, se tiene $${m}^{k+1} - 1 = ${m}\left(${m}^{k} - 1\right) + ${d}$.`,
    r`**Sustituir y factorizar.** Con la hipótesis: $${m}\left(${m}^{k} - 1\right) + ${d} = ${m}\cdot ${d}q + ${d} = ${d}\left(${m}q + 1\right)$, un múltiplo de $${d}$.`,
    r`**Conclusión.** Por el principio de inducción matemática, $${m}^{n} - 1$ es divisible entre $${d}$ para todo entero $n \geq 1$.`,
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ordenar los pasos                                              */
/* -------------------------------------------------------------------------- */

function ordenarPasos(rng: Rng, level: Level): Problem {
  if (level === 3 || (level === 2 && rng.bool(0.25))) {
    const m = rng.int(3, 9);
    const d = m - 1;
    const items = divisibilityItems(m);
    return {
      variant: 'ordenar-pasos',
      statement: r`Se quiere demostrar por inducción que $${m}^{n} - 1$ es divisible entre $${d}$ para todo entero $n \geq 1$. Ordena los pasos de la demostración, del primero al último.`,
      answer: ans.order(items),
      seconds: 120,
      hints: [
        r`Una demostración por inducción siempre empieza comprobando el primer valor y termina con la conclusión; en medio va el paso inductivo.`,
        r`Antes de manipular $${m}^{k+1} - 1$ necesitas saber qué se supone y qué se quiere probar. La hipótesis se usa justo después de reescribir.`,
      ],
      solution: [
        step(
          r`Empieza por el **caso base**: el primer entero, $n = 1$.`,
          r`${m} - 1 = ${d} = ${d} \cdot 1`,
          { prompt: r`¿Cuánto vale $${m} - 1$?`, answer: ans.num(d) },
        ),
        step(
          r`En el **paso inductivo** primero se fija qué se supone (la hipótesis para $k$) y qué se quiere probar (lo mismo para $k+1$).`,
          r`${m}^{k} - 1 = ${d}q \;\Longrightarrow\; ${m}^{k+1} - 1 \text{ es múltiplo de } ${d}`,
        ),
        step(
          r`Para usar la hipótesis hay que ver $${m}^{k} - 1$ dentro de $${m}^{k+1} - 1$: se reescribe y luego se sustituye y factoriza.`,
          r`${m}^{k+1} - 1 = ${m}\left(${m}^{k} - 1\right) + ${d} = ${m}\cdot ${d}q + ${d} = ${d}\left(${m}q + 1\right)`,
        ),
        step(
          r`Con el caso base y el paso inductivo probados, se concluye para todo $n \geq 1$. El orden correcto es: caso base, hipótesis, meta, reescribir, sustituir y factorizar, conclusión.`,
        ),
      ],
    };
  }

  const f = pickFamily(rng, level, false);
  const t1 = f.termVal(1);
  const base = r`**Caso base.** Comprueba la fórmula para $n = 1$: ambos lados valen $${t1}$.`;
  const hyp = r`**Hipótesis de inducción.** Supón que la fórmula se cumple para un entero $k \geq 1$: $${claim(f, 'k')}$.`;
  const goal = r`**Qué hay que probar.** Escribe la fórmula para $k + 1$: $${sigma(f, 'k+1')} = ${f.rhsK1}$.`;
  const add = r`**Separar el último término.** Escribe $${sigma(f, 'k+1')} = ${sigma(f, 'k')} + ${f.termK1}$ y sustituye la hipótesis: queda $${f.rhs('k')} + ${f.termK1}$.`;
  const simp = r`**Simplificar.** Reduce y factoriza $${f.rhs('k')} + ${f.termK1}$ hasta obtener $${f.rhsK1}$, el lado derecho para $k + 1$.`;
  const concl = r`**Conclusión.** Por el principio de inducción matemática, la fórmula se cumple para todo entero $n \geq 1$.`;
  const items = level === 1 ? [base, hyp, add, simp, concl] : [base, hyp, goal, add, simp, concl];
  return {
    variant: 'ordenar-pasos',
    statement: r`Se quiere demostrar por inducción que $${claim(f)}$ para todo entero $n \geq 1$. Ordena los pasos de la demostración, del primero al último.`,
    answer: ans.order(items),
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Toda demostración por inducción empieza comprobando el primer valor, $n = 1$, y termina con la conclusión para todo $n$.`,
      r`El paso inductivo tiene su propio orden: primero se supone la fórmula para $k$, después se trabaja con $k+1$ usando esa suposición.`,
    ],
    solution: [
      step(
        r`Empieza por el **caso base**: se comprueba la fórmula en el primer entero, $n = 1$.`,
        r`${sigma(f, '1')} = ${t1}, \qquad ${f.rhs('1')} = ${f.val(1)}`,
        { prompt: r`¿Cuánto vale el lado izquierdo cuando $n = 1$?`, answer: ans.num(t1) },
      ),
      step(
        r`El **paso inductivo** supone la fórmula para un $k$ cualquiera (hipótesis) y ${level === 1 ? 'busca' : 'escribe primero'} lo que se quiere probar para $k+1$.`,
        r`${claim(f, 'k')} \;\Longrightarrow\; ${sigma(f, 'k+1')} = ${f.rhsK1}`,
      ),
      step(
        r`Se separa el último término de la suma, se sustituye la hipótesis y se simplifica hasta llegar al lado derecho para $k+1$.`,
        f.chain,
      ),
      step(
        r`Con el caso base y el paso inductivo probados, se concluye que la fórmula vale para todo $n \geq 1$. El orden es: caso base, hipótesis, ${level === 1 ? '' : 'meta, '}separar el último término, simplificar y conclusión.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: caso base                                                      */
/* -------------------------------------------------------------------------- */

interface Ineq {
  lhs: string;
  rhs: string;
  /** Sintaxis del motor con la variable n. */
  lhsExpr: (n: number) => string;
  rhsExpr: (n: number) => string;
  lhsF: (n: number) => number;
  rhsF: (n: number) => number;
}

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));

const INEQS: Ineq[] = [
  { lhs: r`2^{n}`, rhs: r`2n + 1`, lhsExpr: (n) => `2^${n}`, rhsExpr: (n) => `2*${n}+1`, lhsF: (n) => 2 ** n, rhsF: (n) => 2 * n + 1 },
  { lhs: r`2^{n}`, rhs: r`n^{2}`, lhsExpr: (n) => `2^${n}`, rhsExpr: (n) => `${n}^2`, lhsF: (n) => 2 ** n, rhsF: (n) => n * n },
  { lhs: r`n!`, rhs: r`2^{n}`, lhsExpr: (n) => `${n}!`, rhsExpr: (n) => `2^${n}`, lhsF: fact, rhsF: (n) => 2 ** n },
  { lhs: r`3^{n}`, rhs: r`n^{3}`, lhsExpr: (n) => `3^${n}`, rhsExpr: (n) => `${n}^3`, lhsF: (n) => 3 ** n, rhsF: (n) => n ** 3 },
  { lhs: r`4^{n}`, rhs: r`n^{4}`, lhsExpr: (n) => `4^${n}`, rhsExpr: (n) => `${n}^4`, lhsF: (n) => 4 ** n, rhsF: (n) => n ** 4 },
  { lhs: r`n!`, rhs: r`3^{n}`, lhsExpr: (n) => `${n}!`, rhsExpr: (n) => `3^${n}`, lhsF: fact, rhsF: (n) => 3 ** n },
  { lhs: r`2^{n}`, rhs: r`n^{3}`, lhsExpr: (n) => `2^${n}`, rhsExpr: (n) => `${n}^3`, lhsF: (n) => 2 ** n, rhsF: (n) => n ** 3 },
  { lhs: r`n!`, rhs: r`4^{n}`, lhsExpr: (n) => `${n}!`, rhsExpr: (n) => `4^${n}`, lhsF: fact, rhsF: (n) => 4 ** n },
];

/** Menor n₀ tal que lhs > rhs para todo n desde n₀ (hasta 40). */
function firstValid(q: Ineq): number {
  let n0 = 41;
  for (let n = 40; n >= 1; n--) {
    if (q.lhsF(n) > q.rhsF(n)) n0 = n;
    else break;
  }
  return n0;
}

function casoBase(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const q = rng.pick(INEQS);
    const n0 = firstValid(q);
    const L = q.lhsF(n0);
    const Rv = q.rhsF(n0);
    return {
      variant: 'caso-base',
      statement: r`Se quiere demostrar por inducción que $${q.lhs} > ${q.rhs}$ para todos los enteros $n \geq n_0$. Prueba $n = 1, 2, 3, \ldots$ y halla el menor $n_0$ a partir del cual la desigualdad se cumple para **todos** los enteros siguientes: ese es el caso base. Da $n_0$ y el valor de cada lado en $n_0$.`,
      answer: ans.multi([
        [r`$n_0 =$`, ans.num(n0)],
        [r`Valor de $${q.lhs}$ en $n_0$`, ans.num(L)],
        [r`Valor de $${q.rhs}$ en $n_0$`, ans.num(Rv)],
      ]),
      oracle: [
        { kind: 'value', expr: q.lhsExpr(n0), part: 1 },
        { kind: 'value', expr: q.rhsExpr(n0), part: 2 },
      ],
      seconds: 150,
      calc: true,
      hints: [
        r`Calcula los dos lados para $n = 1, 2, 3, \ldots$ en una tabla y fíjate desde qué valor la desigualdad deja de fallar.`,
        r`Que se cumpla para algún $n$ pequeño no basta: busca el valor desde el cual se cumple **siempre**.`,
      ],
      solution: [
        step(
          r`Calcula ambos lados para $n = 1, 2, 3, \ldots$ hasta que la desigualdad se cumpla y se mantenga.`,
          r`\text{(izquierdo, derecho): } ${Array.from({ length: n0 }, (_, i) => `(${q.lhsF(i + 1)}, ${q.rhsF(i + 1)})`).join(r`,\ `)}`,
        ),
        step(
          r`Para $n = ${n0 - 1}$ la desigualdad no se cumple, y desde $n_0 = ${n0}$ en adelante sí. Ese es el caso base.`,
          r`n_0 = ${n0}`,
          { prompt: r`¿Cuál es el menor $n_0$ desde el cual se cumple siempre?`, answer: ans.num(n0) },
        ),
        step(
          r`Evalúa cada lado en $n_0 = ${n0}$ para confirmar el caso base.`,
          r`n = ${n0}: \quad ${L} > ${Rv}`,
        ),
      ],
    };
  }

  const f = pickFamily(rng, level, false);
  const t1 = f.termVal(1);
  return {
    variant: 'caso-base',
    statement: r`Para demostrar por inducción que $${claim(f)}$ para todo entero $n \geq 1$, el primer paso es el **caso base**, $n = 1$. Calcula el valor de cada lado de la fórmula cuando $n = 1$.`,
    answer: ans.multi([
      [r`Lado izquierdo: $${sigma(f, '1')}$ $=$`, ans.num(t1)],
      [r`Lado derecho: $${f.rhs('1')}$ $=$`, ans.num(f.val(1))],
    ]),
    oracle: [
      { kind: 'value', expr: String(t1), part: 0 },
      { kind: 'value', expr: f.rhsK1Expr, at: { k: 0 }, part: 1 },
    ],
    seconds: level === 1 ? 45 : 60,
    hints: [
      r`Con $n = 1$ la suma tiene un solo término: el de $j = 1$.`,
      r`Sustituye $n = 1$ en el lado derecho y calcula con cuidado el orden de las operaciones.`,
    ],
    solution: [
      step(
        r`En el lado izquierdo, la suma va de $j = 1$ hasta $1$: tiene un solo término, el que corresponde a $j = 1$.`,
        r`${sigma(f, '1')} = ${t1}`,
        { prompt: r`¿Cuánto vale el lado izquierdo?`, answer: ans.num(t1) },
      ),
      step(
        r`En el lado derecho, sustituye $n = 1$.`,
        r`${f.rhs('1')} = ${f.val(1)}`,
      ),
      step(
        r`Los dos lados valen lo mismo, $${t1}$, así que la fórmula es verdadera para $n = 1$: el caso base está probado.`,
        r`${t1} = ${f.val(1)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la hipótesis de inducción                                      */
/* -------------------------------------------------------------------------- */

function hipotesis(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) {
    const m = rng.int(3, 9);
    const d = m - 1;
    const correct = r`Se supone que $${m}^{k} - 1$ es divisible entre $${d}$, es decir, $${m}^{k} - 1 = ${d}q$ con $q$ entero, para un entero $k \geq 1$.`;
    const distractors = [
      r`Se supone que $${m}^{k+1} - 1$ es divisible entre $${d}$ para un entero $k \geq 1$.`,
      r`Se comprueba que $${m} - 1 = ${d}$ es divisible entre $${d}$.`,
      r`Se supone que $${m}^{n} - 1$ es divisible entre $${d}$ para todo entero $n \geq 1$.`,
    ];
    return {
      variant: 'hipotesis',
      statement: r`Se demuestra por inducción que $${m}^{n} - 1$ es divisible entre $${d}$ para todo entero $n \geq 1$. ¿Cuál es la **hipótesis de inducción**?`,
      answer: ans.choice([correct, ...distractors], 0),
      seconds: 60,
      hints: [
        r`La hipótesis es la afirmación para un valor $k$ fijo, no para $k+1$ ni para todos los valores a la vez.`,
        r`No se comprueba: se **supone** cierta para poder deducir de ella el siguiente caso.`,
      ],
      solution: [
        step(
          r`La hipótesis de inducción es la propia afirmación aplicada a un entero $k$ fijo, pero cualquiera, que se **supone** cierta. Aquí la afirmación es «$${m}^{n} - 1$ es divisible entre $${d}$».`,
          r`${m}^{k} - 1 = ${d}q`,
        ),
        step(
          r`Las demás opciones no son: la de $k+1$ es lo que se quiere demostrar; comprobar $n = 1$ es el caso base; y suponerla para todo $n$ sería razonamiento circular, porque eso es justo lo que se quiere probar.`,
        ),
      ],
    };
  }

  const f = pickFamily(rng, level, false);
  const t1 = f.termVal(1);
  const correct = r`Se supone que la fórmula se cumple para un entero $k \geq 1$: $${claim(f, 'k')}$.`;
  const distractors = [
    r`Se supone que $${sigma(f, 'k+1')} = ${f.rhsK1}$ para un entero $k \geq 1$.`,
    r`Se comprueba que ambos lados valen $${t1}$ cuando $n = 1$.`,
    r`Se supone que la fórmula se cumple para todo entero $n \geq 1$.`,
  ];
  return {
    variant: 'hipotesis',
    statement: r`Se demuestra por inducción que $${claim(f)}$ para todo entero $n \geq 1$. En el paso inductivo, ¿cuál es la **hipótesis de inducción**?`,
    answer: ans.choice([correct, ...distractors], 0),
    seconds: 50,
    hints: [
      r`La hipótesis es la fórmula para un valor $k$ fijo; la fórmula para $k+1$ es lo que se quiere llegar a probar.`,
      r`No se comprueba, se **supone**: sirve de punto de apoyo para probar el siguiente caso.`,
    ],
    solution: [
      step(
        r`La hipótesis de inducción es la propia fórmula para un entero $k$ fijo, pero cualquiera, que se **supone** cierta.`,
        claim(f, 'k'),
        { prompt: r`Si $k = 2$, ¿cuánto vale el lado derecho de la hipótesis?`, answer: ans.num(f.val(2)) },
      ),
      step(
        r`La fórmula para $k+1$ es lo que se quiere demostrar, no lo que se supone; comprobar $n = 1$ es el caso base; y suponer la fórmula para todo $n$ sería razonamiento circular.`,
        r`${sigma(f, 'k+1')} = ${f.rhsK1} \quad \text{(esto se demuestra)}`,
      ),
      step(r`Por eso la hipótesis es la primera opción: la fórmula para $k$, supuesta cierta.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: el paso inductivo                                              */
/* -------------------------------------------------------------------------- */

function pasoInductivo(rng: Rng, level: Level): Problem {
  const f = pickFamily(rng, level, true);
  const total = f.total as Poly;
  const { numer, d } = overCommon(total);
  const numerTex = numer.toLatex('k');
  const rhsK = f.rhs('k');
  return {
    variant: 'paso-inductivo',
    statement: r`Se demuestra por inducción que $${claim(f)}$ para todo entero $n \geq 1$. En el paso inductivo se supone la fórmula para $n = k$ y se suma el término $a_{k+1}$ a ambos lados, así que el lado derecho para $k + 1$ queda $${rhsK} + ${f.termK1}$. Simplifica y factoriza esa expresión: el resultado debe ser el lado derecho de la fórmula para $n = k + 1$.`,
    answer: ans.expr(f.rhsK1Expr, { form: 'factored' }),
    oracle: { kind: 'equiv', expr: total.toExpr('k') },
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`Desarrolla $${rhsK} + ${f.termK1}$ y reduce términos semejantes${d > 1 ? `; usa $${d}$ como denominador común` : ''}.`,
      r`Después de desarrollar, factoriza. Busca que aparezca el factor $(k+1)$, que también está en el lado derecho para $k+1$.`,
    ],
    solution: [
      step(
        r`El lado izquierdo para $k+1$ es $${sigma(f, 'k')}$ más el término nuevo $${f.termK1}$. Por la hipótesis, la suma hasta $k$ vale $${rhsK}$, así que se parte de esta expresión.`,
        r`${rhsK} + ${f.termK1}`,
      ),
      step(
        r`Desarrolla${d > 1 ? ` con denominador común $${d}$` : ''} y reduce términos semejantes.`,
        d === 1 ? numerTex : r`\frac{${numerTex}}{${d}}`,
        {
          prompt: r`¿Qué polinomio queda ${d > 1 ? 'en el numerador' : 'al desarrollar y reducir'}?`,
          answer: ans.expr(numer.toExpr('k'), { form: 'expanded' }),
        },
      ),
      step(
        r`Factoriza. Debe aparecer $(k+1)$, que es el factor que coincide con el lado derecho de la fórmula para $k + 1$.`,
        f.chain,
      ),
      step(
        r`Este resultado es exactamente el lado derecho de la fórmula con $n = k + 1$, así que el paso inductivo queda probado.`,
        r`${sigma(f, 'k+1')} = ${f.rhsK1}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/induccion',

  lesson: {
    intro: r`La **inducción matemática** demuestra que una afirmación $P(n)$ es verdadera para todos los enteros desde un primer valor, sin revisarlos uno por uno. Funciona como una fila de fichas de dominó: si la primera cae (**caso base**) y cada ficha que cae derriba a la siguiente (**paso inductivo**), entonces caen todas. Es la herramienta estándar para probar fórmulas de sumas y propiedades de divisibilidad.`,

    visual: {
      text: r`En la primera figura, cada punto es una afirmación: $P(1)$, $P(2)$, $P(3)$, … El punto \azul{azul} es el **caso base**: se comprueba directamente. Las flechas \naranja{naranjas} son el **paso inductivo**: si un punto es verdadero, el siguiente también. Si el punto azul cae y cada flecha funciona, la verdad se transmite de uno en uno por toda la fila.

$$\azul{P(1)\ \text{es verdadera}} \qquad \text{y} \qquad \naranja{P(k) \Rightarrow P(k+1)}\ \text{para todo}\ k \geq 1$$

La tabla muestra un ejemplo: la suma de los primeros $n$ impares es $n^{2}$. Los casos de $n = 1$ a $4$ se cumplen, pero eso no es una demostración. La última fila es el paso inductivo: si se supone $\verde{k^{2}}$, al sumar el siguiente impar \naranja{$2k + 1$} sale $(k+1)^{2}$.`,
      figures: [
        {
          figure: graph({
            x: [0, 9],
            y: [-1, 1.6],
            axes: false,
            grid: false,
            points: [
              { x: 1, y: 0, label: r`P(1)`, color: 'azul' },
              ...[2, 3, 4, 5, 6, 7].map((k) => ({ x: k, y: 0, label: `P(${k})`, color: 'verde' as const })),
            ],
            segments: [1, 2, 3, 4, 5, 6].map((k) => ({
              from: [k + 0.2, 0.5] as [number, number],
              to: [k + 0.8, 0.5] as [number, number],
              color: 'naranja' as const,
              arrow: true,
            })),
            labels: [
              { x: 1, y: -0.6, text: r`\azul{\text{caso base}}` },
              { x: 4, y: 1.1, text: r`\naranja{\text{paso inductivo}}` },
              { x: 8.2, y: 0, text: r`\cdots` },
            ],
            alt: 'Una fila de puntos que representan las afirmaciones uno, dos, tres y así sucesivamente. El primero es azul y es el caso base. Entre cada punto y el siguiente hay una flecha naranja que representa el paso inductivo.',
          }),
          caption: r`El punto \azul{azul} es el caso base; cada flecha \naranja{naranja} lleva de $P(k)$ a $P(k+1)$.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`Suma de los primeros $n$ impares`, r`$n^{2}$`],
            rows: [
              [r`$1$`, r`$1$`, r`$1$`],
              [r`$2$`, r`$1 + 3 = 4$`, r`$4$`],
              [r`$3$`, r`$1 + 3 + 5 = 9$`, r`$9$`],
              [r`$4$`, r`$1 + 3 + 5 + 7 = 16$`, r`$16$`],
              [r`$k + 1$`, r`$\verde{k^{2}} + \naranja{(2k + 1)}$`, r`$(k+1)^{2}$`],
            ],
            alt: 'Tabla con n, la suma de los primeros n números impares y n al cuadrado. Para n de uno a cuatro, las dos columnas coinciden. La última fila muestra el paso inductivo: k al cuadrado más dos k más uno es igual a k más uno al cuadrado.',
          }),
          caption: r`Verificar casos no demuestra nada; la última fila sí: $\verde{k^{2}} + \naranja{(2k+1)} = (k+1)^{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una fila muy larga de fichas de dominó. Quieres asegurar que todas van a caer, y no puedes revisar una por una porque son infinitas. Basta con dos cosas. Primera: que caiga la primera ficha. A eso se le llama el caso base. Segunda: que cada ficha, al caer, derribe a la siguiente. A eso se le llama el paso inductivo. ' +
        'En el paso inductivo se hace algo muy particular: se supone que la afirmación es cierta para un número cualquiera, al que llamamos ka. Eso se llama la hipótesis de inducción, y no se demuestra, se usa. Con ella, se intenta probar que la afirmación también es cierta para ka más uno. ' +
        'En una suma, el truco es separar el último término, aplicar la hipótesis al resto y simplificar hasta llegar a la fórmula que buscabas. ' +
        'Al final, se concluye: como la primera cae y cada una derriba a la siguiente, la afirmación es verdadera para todos los números.',
      mnemonic: 'Primera ficha, cada ficha derriba a la siguiente, y caen todas.',
      selfTalk: 'Explica con tus palabras por qué comprobar muchos casos no demuestra una afirmación, pero el caso base junto con el paso inductivo sí.',
    },

    reading: {
      text: r`**Principio de inducción matemática.** Sea $P(n)$ una afirmación sobre el entero $n$ y sea $n_0$ un entero. Si

1. $P(n_0)$ es verdadera (**caso base**), y
2. para todo entero $k \geq n_0$, de $P(k)$ se deduce $P(k+1)$ (**paso inductivo**),

entonces $P(n)$ es verdadera para todo entero $n \geq n_0$.

**Procedimiento.**

1. **Caso base.** Verifica $P(n_0)$, casi siempre con $n_0 = 1$, sustituyendo el valor.
2. **Hipótesis de inducción.** Supón que $P(k)$ es verdadera para un entero $k \geq n_0$ fijo pero arbitrario.
3. **Meta.** Escribe lo que hay que probar: $P(k+1)$, sustituyendo $n$ por $k+1$.
4. **Paso inductivo.** Parte de un lado de $P(k+1)$ y usa la hipótesis hasta llegar al otro lado. En una suma: $\sum_{j=1}^{k+1} a_j = \sum_{j=1}^{k} a_j + a_{k+1}$. En divisibilidad: reescribe la expresión de modo que aparezca la de $k$.
5. **Conclusión.** Por el principio de inducción, $P(n)$ es verdadera para todo $n \geq n_0$.

**Ejemplo.** Para $\sum_{j=1}^{n}(2j - 1) = n^{2}$: con $n = 1$ ambos lados valen $1$. Si $\sum_{j=1}^{k}(2j-1) = k^{2}$, entonces $\sum_{j=1}^{k+1}(2j-1) = k^{2} + (2k+1) = (k+1)^{2}$.

**Notas.**

- La hipótesis no es circular: se supone $P(k)$ para un $k$ concreto, no $P(n)$ para todo $n$.
- Sin caso base la demostración no vale, aunque el paso inductivo sea correcto.
- Para desigualdades, el caso base puede empezar en $n_0 > 1$ (por ejemplo, $2^{n} > n^{2}$ para $n \geq 5$).`,
      terms: [
        { term: 'Caso base', def: r`Verificación directa de la afirmación en el primer valor $n_0$.` },
        { term: 'Hipótesis de inducción', def: r`Suposición de que la afirmación es verdadera para un entero $k$ fijo pero cualquiera.` },
        { term: 'Paso inductivo', def: r`Demostración de que, si $P(k)$ es verdadera, entonces $P(k+1)$ también lo es.` },
      ],
    },

    kinesthetic: {
      activity: r`**Parte 1.** Calcula $n^{2} + n + 41$ para $n = 1, 2, 3, 4, 5$: salen números primos ($43$, $47$, $53$, $61$, $71$). Predice: ¿será primo para todo $n$? Ahora prueba $n = 40$ (te ayuda la calculadora: $1681 = 41^{2}$). Verificar casos no demuestra nada. **Parte 2.** Con la exploración, mueve $n$ y comprueba que la suma de los primeros $n$ impares coincide con $n^{2}$. Después, en papel, haz el paso inductivo: escribe $k^{2} + (2k+1)$ y factorízalo. **Parte 3.** Para $4^{n} - 1$ (divisible entre $3$), escribe $4^{k+1} - 1 = 4(4^{k} - 1) + 3$ y explica por qué eso permite usar la hipótesis.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 10, step: 1, value: 4 }],
        graph: graph({
          x: [0, 11],
          y: [0, 105],
          fns: [{ expr: 'x^2', color: 'azul', domain: [0, 10] }],
          points: [
            ...Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: (i + 1) ** 2, color: 'gris' as const })),
            { x: 'n', y: 'n^2', color: 'naranja' },
          ],
          vlines: [{ at: 'n', color: 'naranja', dashed: true }],
          xLabel: r`n`,
          yLabel: r`n^{2}`,
          alt: 'Una parábola azul con diez puntos grises sobre ella y un punto naranja, en el valor de n elegido con el deslizador, con una línea vertical punteada.',
        }),
        readouts: [
          { label: r`Último impar $2n - 1$`, expr: '2*n-1', decimals: 0 },
          { label: r`Suma de los primeros $n$ impares`, expr: 'n^2', decimals: 0 },
          { label: r`Siguiente impar $2n + 1$`, expr: '2*n+1', decimals: 0 },
        ],
        prompt: r`Mueve \naranja{$n$}. Suma mentalmente los primeros $n$ impares y compara con el valor de $n^{2}$. ¿Qué número se suma para pasar de $n^{2}$ a $(n+1)^{2}$?`,
      },
    },

    formulas: [
      r`P(n_0) \text{ es verdadera}`,
      r`P(k) \Rightarrow P(k+1) \quad \text{para todo } k \geq n_0`,
      r`\sum_{j=1}^{k+1} a_j = \sum_{j=1}^{k} a_j + a_{k+1}`,
      r`m^{k+1} - 1 = m\,(m^{k} - 1) + (m - 1)`,
    ],

    mistakes: [
      {
        wrong: r`«Ya probé que $P(k) \Rightarrow P(k+1)$, así que $P(n)$ vale para todo $n$.»`,
        right: r`Además hay que probar el caso base $P(n_0)$.`,
        why: r`Sin el primer eslabón no hay de dónde partir: «$n = n + 1$» cumple el paso inductivo pero es falsa siempre. Revisa que tu demostración tenga caso base y paso inductivo.`,
      },
      {
        wrong: r`Hipótesis: «supongo que la fórmula vale para todo $n$».`,
        right: r`Hipótesis: «supongo que vale para un entero $k$ fijo».`,
        why: r`Suponer la fórmula para todo $n$ es suponer lo que se quiere demostrar (razonamiento circular). Se supone solo para $k$ y se deduce $k+1$.`,
      },
      {
        wrong: r`$\displaystyle\sum_{j=1}^{k+1} a_j = \sum_{j=1}^{k} a_j + a_{k}$`,
        right: r`$\displaystyle\sum_{j=1}^{k+1} a_j = \sum_{j=1}^{k} a_j + a_{k+1}$`,
        why: r`Al pasar de $k$ a $k+1$ se agrega el término número $k+1$, no el $k$. Escribe primero cuánto vale $a_{k+1}$ sustituyendo $j = k+1$.`,
      },
    ],

    realWorld: r`La inducción garantiza que un algoritmo recursivo funciona para entradas de cualquier tamaño y permite demostrar las fórmulas de sumas que se usan en cálculo, estadística y ciencias de la computación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'caso-base':
        return casoBase(rng, level);
      case 'hipotesis':
        return hipotesis(rng, level);
      case 'paso-inductivo':
        return pasoInductivo(rng, level);
      default:
        return ordenarPasos(rng, level);
    }
  },
});
