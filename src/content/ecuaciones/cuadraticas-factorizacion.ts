/**
 * Ecuaciones cuadráticas por factorización y propiedad del producto cero.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['trinomio-monico', 'trinomio-general', 'forma-no-estandar', 'casos-especiales'] as const;
type Variant = (typeof VARIANTS)[number];

/** `(px + q)` en LaTeX. */
const fac = (p: number, q: number): string => `(${fmt.linear(p, q)})`;
/** `px + q` en sintaxis del motor. */
const lin = (p: number, q: number): string => ex.linear(p, q);

const note = r`Escribe las soluciones separadas por comas.`;

function rootsOf(p: number, q: number, r_: number, s: number): Frac[] {
  const a = Frac.of(-q, p);
  const b = Frac.of(-s, r_);
  return a.equals(b) ? [a] : [a, b];
}

/**
 * Pasos que resuelven (px + q)(rx + s) = 0 desde la forma estándar Ax² + Bx + C = 0.
 * Si `p = r = 1` es el caso mónico; en otro caso, factoriza por agrupación.
 */
function factorSteps(p: number, q: number, r_: number, s: number): SolutionStep[] {
  const A = p * r_;
  const B = p * s + q * r_;
  const C = q * s;
  const steps: SolutionStep[] = [];
  if (A === 1) {
    steps.push(
      step(
        r`Busca dos números $m$ y $n$ cuyo **producto** sea $${C}$ (el término independiente) y cuya **suma** sea $${B}$ (el coeficiente de $x$).`,
        r`m \cdot n = ${C} \qquad m + n = ${B}`,
        { prompt: r`¿Qué dos números multiplicados dan $${C}$ y sumados dan $${B}$? Escríbelos separados por comas.`, answer: ans.set([q, s]) },
      ),
      step(r`Con esos números, el trinomio se factoriza como $(x + m)(x + n)$.`, `${fac(1, q)}${fac(1, s)} = 0`),
    );
  } else {
    steps.push(
      step(
        r`Multiplica $a \cdot c = ${A} \cdot ${fmt.paren(C)} = ${A * C}$ y busca dos números cuyo **producto** sea $${A * C}$ y cuya **suma** sea $${B}$ (el coeficiente de $x$).`,
        r`m \cdot n = ${A * C} \qquad m + n = ${B}`,
        { prompt: r`¿Qué dos números multiplicados dan $${A * C}$ y sumados dan $${B}$? Escríbelos separados por comas.`, answer: ans.set([p * s, q * r_]) },
      ),
      step(
        r`Descompón el término de $x$ en esos dos números ($${fmt.coef(B, 'x')} = ${fmt.terms([[p * s, 'x'], [q * r_, 'x']])}$).`,
        `${fmt.terms([[A, 'x^{2}'], [p * s, 'x'], [q * r_, 'x'], [C, '']])} = 0`,
      ),
      step(
        r`Factoriza por agrupación: saca el factor común de cada pareja de términos; el paréntesis resultante es el mismo.`,
        `${fmt.coef(p, 'x')}${fac(r_, s)} ${q > 0 ? '+' : '-'} ${fmt.coef(Math.abs(q), `${fac(r_, s)}`)} = ${fac(p, q)}${fac(r_, s)} = 0`,
      ),
    );
  }
  steps.push(
    step(
      r`Propiedad del producto cero: si $a \cdot b = 0$, entonces $a = 0$ o $b = 0$. Iguala a cero cada factor.`,
      r`${fmt.linear(p, q)} = 0 \quad \text{o} \quad ${fmt.linear(r_, s)} = 0`,
    ),
    step(
      r`Resuelve cada ecuación lineal.`,
      r`x = ${fmt.frac(-q, p)} \quad \text{o} \quad x = ${fmt.frac(-s, r_)}`,
      { prompt: r`¿Cuál es la solución de $${fmt.linear(p, q)} = 0$?`, answer: ans.frac(-q, p) },
    ),
  );
  return steps;
}

/** Elige (p, q, r, s) con factores primitivos y raíces distintas. */
function pickFactors(rng: Rng, opts: { maxLead: number; maxConst: number; monic: boolean; sameSign?: boolean }): [number, number, number, number] {
  for (let i = 0; i < 500; i++) {
    const p = opts.monic ? 1 : rng.int(1, opts.maxLead);
    const r_ = opts.monic ? 1 : rng.int(1, opts.maxLead);
    if (!opts.monic && p === 1 && r_ === 1) continue;
    let q = rng.intNZ(-opts.maxConst, opts.maxConst);
    let s = rng.intNZ(-opts.maxConst, opts.maxConst);
    if (opts.sameSign) s = Math.sign(q) * Math.abs(s);
    if (gcd(Math.abs(q), p) !== 1 || gcd(Math.abs(s), r_) !== 1) continue;
    if (q * r_ === s * p) continue; // raíces iguales
    if (p * s + q * r_ === 0) continue; // sin término lineal
    if (!opts.monic && Math.abs(p * s + q * r_) > 30) continue;
    return rng.bool() ? [p, q, r_, s] : [r_, s, p, q];
  }
  return opts.monic ? [1, 2, 1, 3] : [2, 1, 1, 3];
}

function standardProblem(variant: Variant, p: number, q: number, r_: number, s: number, level: Level): Problem {
  const A = p * r_;
  const B = p * s + q * r_;
  const C = q * s;
  const roots = rootsOf(p, q, r_, s);
  return {
    variant,
    statement: r`Resuelve por factorización la ecuación $${fmt.quadratic(A, B, C)} = 0$. ${note}`,
    answer: ans.set(roots, { label: 'x' }),
    oracle: { kind: 'roots', lhs: ex.quadratic(A, B, C), rhs: '0', var: 'x' },
    seconds: A === 1 ? 70 : 110,
    hints:
      A === 1
        ? [
            r`Busca dos números que multiplicados den $${C}$ y sumados den $${B}$. Prueba con las parejas de factores de $${Math.abs(C)}$ y revisa los signos.`,
            r`Si los números son $m$ y $n$, el trinomio es $(x + m)(x + n)$; las soluciones son $-m$ y $-n$.`,
          ]
        : [
            r`Como el coeficiente de $x^2$ no es $1$, multiplica $a \cdot c$ y busca dos números con ese producto y con suma $${B}$.`,
            r`Usa esos números para partir el término de $x$ y factoriza por agrupación.`,
          ],
    solution: [
      step(r`La ecuación ya está igualada a cero, así que podemos factorizar el lado izquierdo.`, `${fmt.quadratic(A, B, C)} = 0`),
      ...factorSteps(p, q, r_, s),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: trinomios                                                 */
/* -------------------------------------------------------------------------- */

function trinomioMonico(rng: Rng, level: Level): Problem {
  const [p, q, r_, s] = pickFactors(rng, { maxLead: 1, maxConst: level === 1 ? 8 : level === 2 ? 10 : 14, monic: true, sameSign: level === 1 });
  return standardProblem('trinomio-monico', p, q, r_, s, level);
}

function trinomioGeneral(rng: Rng, level: Level): Problem {
  const [p, q, r_, s] = pickFactors(rng, { maxLead: level === 2 ? 3 : 4, maxConst: level === 2 ? 6 : 9, monic: false });
  return standardProblem('trinomio-general', p, q, r_, s, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuaciones que no están en forma estándar                      */
/* -------------------------------------------------------------------------- */

function formaNoEstandar(rng: Rng, level: Level): Problem {
  const kinds = level === 2 ? ['lados', 'producto', 'parentesis'] : ['lados', 'x-por', 'parentesis'];
  const kind = rng.pick(kinds);
  const generalCase = level === 3 && kind !== 'parentesis';
  const [p, q, r_, s] = pickFactors(rng, { maxLead: generalCase ? 3 : 1, maxConst: 8, monic: !generalCase });
  const A = p * r_;
  const B = p * s + q * r_;
  const C = q * s;
  const roots = rootsOf(p, q, r_, s);
  const std = `${fmt.quadratic(A, B, C)} = 0`;
  const steps: SolutionStep[] = [];
  let lhsTex = '';
  let rhsTex = '';
  let lhsEx = '';
  let rhsEx = '';

  if (kind === 'lados') {
    // A x² + α x = β x + γ
    const alpha = rng.int(-5, 5);
    const beta = alpha - B;
    const gamma = -C;
    lhsTex = fmt.terms([[A, 'x^{2}'], [alpha, 'x']]);
    rhsTex = fmt.terms([[beta, 'x'], [gamma, '']]);
    lhsEx = ex.terms([[A, 'x^2'], [alpha, 'x']]);
    rhsEx = ex.terms([[beta, 'x'], [gamma, '']]);
    steps.push(
      step(
        r`Lleva todos los términos al lado izquierdo para que el derecho quede en $0$: ${beta !== 0 ? r`${beta > 0 ? 'resta' : 'suma'} $${fmt.coef(Math.abs(beta), 'x')}$` : ''}${beta !== 0 && gamma !== 0 ? ' y ' : ''}${gamma !== 0 ? r`${gamma > 0 ? 'resta' : 'suma'} $${Math.abs(gamma)}$` : ''} en ambos lados, y reduce.`,
        std,
        { prompt: r`¿Cuál es el coeficiente de $x$ en la forma estándar?`, answer: ans.num(B) },
      ),
    );
  } else if (kind === 'producto') {
    // (x + a)(x + b) = k
    let a = 1, b = 2;
    for (let i = 0; i < 100; i++) {
      a = rng.intNZ(-7, 7);
      b = B - a;
      if (b !== 0 && !(a === q && b === s) && !(a === s && b === q) && a * b - C !== 0) break;
    }
    const k = a * b - C;
    lhsTex = `${fac(1, a)}${fac(1, b)}`;
    rhsTex = `${k}`;
    lhsEx = `(${lin(1, a)})*(${lin(1, b)})`;
    rhsEx = `${k}`;
    steps.push(
      step(r`Multiplica los dos binomios en el lado izquierdo (distribuye y reduce).`, `${fmt.quadratic(1, a + b, a * b)} = ${k}`, {
        prompt: r`¿Cuánto vale el producto de los términos independientes, $${fmt.paren(a)} \cdot ${fmt.paren(b)}$?`,
        answer: ans.num(a * b),
      }),
      step(r`Un producto igual a $${k}$ **no** permite usar el producto cero. Lleva todo a un lado para que el otro sea $0$: ${k > 0 ? 'resta' : 'suma'} $${Math.abs(k)}$ en ambos lados.`, std),
    );
  } else if (kind === 'x-por') {
    // x(Ax + B) = -C
    lhsTex = r`x(${fmt.linear(A, B)})`;
    rhsTex = `${-C}`;
    lhsEx = `x*(${lin(A, B)})`;
    rhsEx = `${-C}`;
    steps.push(
      step(r`Distribuye $x$ en el paréntesis.`, `${fmt.terms([[A, 'x^{2}'], [B, 'x']])} = ${-C}`),
      step(r`Lleva el número del lado derecho al izquierdo para que el derecho sea $0$: ${-C > 0 ? 'resta' : 'suma'} $${Math.abs(C)}$ en ambos lados.`, std, {
        prompt: r`¿Cuál es el término independiente en la forma estándar?`,
        answer: ans.num(C),
      }),
    );
  } else {
    // (x + a)² = ... : x² = b x + c con paréntesis a un lado → usar x(x + a) con k negativo ya cubierto; aquí (x + a)(x + b) = x + k
    // A x² + ... : lado izquierdo con un paréntesis y lado derecho lineal.
    const m = rng.intNZ(-5, 5);
    const c1 = rng.intNZ(-6, 6);
    // m(x + c1)·x? Mantenemos monic: x(x + c1) = m x + d  →  x² + (c1 - m) x - d = 0
    // Se construye a partir de B y C: c1 = B + m, d = -C.
    const cc = B + m;
    lhsTex = r`x(${fmt.linear(1, cc)})`;
    rhsTex = fmt.terms([[m, 'x'], [-C, '']]);
    lhsEx = `x*(${lin(1, cc)})`;
    rhsEx = ex.terms([[m, 'x'], [-C, '']]);
    steps.push(
      step(r`Distribuye $x$ en el paréntesis.`, `${fmt.terms([[1, 'x^{2}'], [cc, 'x']])} = ${rhsTex}`),
      step(
        r`Lleva todos los términos al lado izquierdo para que el derecho quede en $0$ y reduce.`,
        std,
        { prompt: r`¿Cuál es el coeficiente de $x$ en la forma estándar?`, answer: ans.num(B) },
      ),
    );
  }

  steps.push(...factorSteps(p, q, r_, s));
  return {
    variant: 'forma-no-estandar',
    statement: r`Resuelve la ecuación $${lhsTex} = ${rhsTex}$. ${note}`,
    answer: ans.set(roots, { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: A === 1 ? 110 : 150,
    hints: [
      r`Antes de factorizar, escribe la ecuación en la forma $ax^2 + bx + c = 0$: el lado derecho debe ser $0$.`,
      r`Con la ecuación en forma estándar, factoriza y usa el producto cero.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: factor común, diferencia de cuadrados y cuadrado perfecto      */
/* -------------------------------------------------------------------------- */

function casosEspeciales(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['comun', 'diferencia'] : ['comun', 'diferencia', 'cuadrado'];
  const kind = rng.pick(kinds);
  const dobleNote = r`Si una solución se repite, escríbela una sola vez. ${note}`;

  if (kind === 'comun') {
    let k = 1, p = 1, q = 3;
    for (let i = 0; i < 200; i++) {
      k = level === 1 ? 1 : rng.int(1, 4);
      p = level === 1 ? 1 : rng.int(1, 3);
      q = rng.intNZ(-8, 8);
      if (gcd(Math.abs(q), p) === 1 && !(k === 1 && p === 1 && level > 1 && rng.bool(0.5))) break;
    }
    const A = k * p;
    const B = k * q;
    const alt = level > 1 && B < 0 && rng.bool(0.6);
    const stmt = alt ? r`${fmt.coef(A, 'x^{2}')} = ${fmt.coef(-B, 'x')}` : r`${fmt.quadratic(A, B, 0)} = 0`;
    const steps: SolutionStep[] = [];
    if (alt) {
      steps.push(step(r`Lleva todos los términos al lado izquierdo (resta $${fmt.coef(-B, 'x')}$ en ambos lados). **No** dividas entre $x$: perderías la solución $x = 0$.`, `${fmt.quadratic(A, B, 0)} = 0`));
    }
    steps.push(
      step(
        r`Los dos términos tienen un factor común: el máximo común divisor de los coeficientes por la menor potencia de $x$. Sácalo.`,
        r`${fmt.coef(k, 'x')}${fac(p, q)} = 0`,
        { prompt: r`¿Cuál es el máximo factor común de $${fmt.quadratic(A, B, 0)}$?`, answer: ans.expr(ex.coef(k, 'x')) },
      ),
      step(
        r`Propiedad del producto cero: iguala a cero cada factor. (El factor $${fmt.coef(k, 'x')}$ da $x = 0$.)`,
        r`${fmt.coef(k, 'x')} = 0 \quad \text{o} \quad ${fmt.linear(p, q)} = 0`,
      ),
      step(r`Resuelve cada ecuación.`, r`x = 0 \quad \text{o} \quad x = ${fmt.frac(-q, p)}`, { prompt: r`¿Cuál es la solución de $${fmt.linear(p, q)} = 0$?`, answer: ans.frac(-q, p) }),
    );
    return {
      variant: 'casos-especiales',
      statement: r`Resuelve la ecuación $${stmt}$. ${dobleNote}`,
      answer: ans.set([Frac.of(0), Frac.of(-q, p)], { label: 'x' }),
      oracle: alt
        ? { kind: 'roots', lhs: ex.coef(A, 'x^2'), rhs: ex.coef(-B, 'x'), var: 'x' }
        : { kind: 'roots', lhs: ex.quadratic(A, B, 0), rhs: '0', var: 'x' },
      seconds: 70,
      hints: [r`Los dos términos comparten un factor: busca el mayor número que divide a los coeficientes y la $x$.`, r`Después de factorizar, iguala cada factor a cero. No dividas entre $x$.`],
      solution: steps,
    };
  }

  if (kind === 'diferencia') {
    let m = 1, n = 5;
    for (let i = 0; i < 200; i++) {
      m = level === 1 ? 1 : rng.int(1, 5);
      n = rng.int(2, 12);
      if (gcd(m, n) === 1 && (level === 1 || m > 1 || rng.bool(0.4))) break;
    }
    const alt = level >= 2 && rng.bool(0.5);
    const mx = m === 1 ? 'x' : `${m}x`;
    const stmt = alt ? r`${fmt.coef(m * m, 'x^{2}')} = ${n * n}` : r`${fmt.quadratic(m * m, 0, -n * n)} = 0`;
    const steps: SolutionStep[] = [];
    if (alt) steps.push(step(r`Lleva todo al lado izquierdo para que el derecho sea $0$: resta $${n * n}$ en ambos lados.`, `${fmt.quadratic(m * m, 0, -n * n)} = 0`));
    steps.push(
      step(
        r`Reconoce una **diferencia de cuadrados**: $a^2 - b^2 = (a - b)(a + b)$. Aquí $a = ${mx}$ y $b = ${n}$.`,
        m === 1 ? r`x^{2} - ${n}^{2} = 0` : r`(${mx})^{2} - ${n}^{2} = 0`,
        { prompt: r`¿Cuál es la raíz cuadrada de $${n * n}$?`, answer: ans.num(n) },
      ),
      step(r`Factoriza como producto de la suma y la diferencia.`, r`${fac(m, -n)}${fac(m, n)} = 0`),
      step(r`Propiedad del producto cero: iguala a cero cada factor.`, r`${fmt.linear(m, -n)} = 0 \quad \text{o} \quad ${fmt.linear(m, n)} = 0`),
      step(r`Resuelve cada ecuación. Las soluciones son opuestas.`, r`x = ${fmt.frac(n, m)} \quad \text{o} \quad x = ${fmt.frac(-n, m)}`, {
        prompt: r`¿Cuál es la solución de $${fmt.linear(m, -n)} = 0$?`,
        answer: ans.frac(n, m),
      }),
    );
    return {
      variant: 'casos-especiales',
      statement: r`Resuelve la ecuación $${stmt}$. ${dobleNote}`,
      answer: ans.set([Frac.of(n, m), Frac.of(-n, m)], { label: 'x' }),
      oracle: alt
        ? { kind: 'roots', lhs: ex.coef(m * m, 'x^2'), rhs: `${n * n}`, var: 'x' }
        : { kind: 'roots', lhs: ex.quadratic(m * m, 0, -n * n), rhs: '0', var: 'x' },
      seconds: 60,
      hints: [r`Los dos términos son cuadrados perfectos separados por un signo menos: $a^2 - b^2$.`, r`$a^2 - b^2 = (a - b)(a + b)$.`],
      solution: steps,
    };
  }

  // cuadrado perfecto
  let p = 1, q = 3;
  for (let i = 0; i < 100; i++) {
    p = level === 2 ? 1 : rng.int(1, 3);
    q = rng.intNZ(-7, 7);
    if (gcd(Math.abs(q), p) === 1) break;
  }
  const A = p * p;
  const B = 2 * p * q;
  const C = q * q;
  const px = p === 1 ? 'x' : `${p}x`;
  return {
    variant: 'casos-especiales',
    statement: r`Resuelve la ecuación $${fmt.quadratic(A, B, C)} = 0$. ${dobleNote}`,
    answer: ans.set([Frac.of(-q, p)], { label: 'x' }),
    oracle: { kind: 'roots', lhs: ex.quadratic(A, B, C), rhs: '0', var: 'x' },
    seconds: 80,
    hints: [r`Fíjate si el primer y el último término son cuadrados perfectos y si el término de $x$ es el doble producto de sus raíces.`, r`Un trinomio cuadrado perfecto es $(a + b)^2$ o $(a - b)^2$.`],
    solution: [
      step(
        r`Observa que el primer término es un cuadrado perfecto ($${fmt.coef(A, 'x^{2}')} = (${px})^{2}$), el último también ($${C} = ${Math.abs(q)}^2$) y el término de $x$ es el doble producto $2 \cdot ${px} \cdot ${q}$. Es un **trinomio cuadrado perfecto**.`,
        r`(${px})^{2} ${q > 0 ? '+' : '-'} 2 \cdot (${px}) \cdot ${Math.abs(q)} + ${Math.abs(q)}^{2}`,
        { prompt: r`¿Cuánto vale $2 \cdot ${p} \cdot ${fmt.paren(q)}$, el coeficiente de $x$?`, answer: ans.num(B) },
      ),
      step(r`Factoriza como el cuadrado de un binomio.`, r`(${fmt.linear(p, q)})^{2} = 0`),
      step(r`Un número elevado al cuadrado es $0$ solo si el número es $0$. Iguala el binomio a cero.`, r`${fmt.linear(p, q)} = 0`),
      step(r`Resuelve. Los dos factores son iguales, así que hay una sola solución (se dice que es una raíz doble).`, r`x = ${fmt.frac(-q, p)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/cuadraticas-factorizacion',

  lesson: {
    intro: r`Una ecuación cuadrática puede resolverse sin fórmulas si logras escribirla como un producto igual a cero. La **propiedad del producto cero** dice que si dos números multiplicados dan $0$, alguno de ellos es $0$. Entonces factorizas el lado izquierdo, igualas cada factor a cero y resuelves dos ecuaciones lineales sencillas. Siempre hay que dejar primero la ecuación igualada a cero.`,

    visual: {
      text: r`La ecuación $x^2 - x - 6 = 0$ pregunta dónde la parábola \azul{$y = x^2 - x - 6$} vale cero, es decir, dónde cruza el eje horizontal. Al factorizar, $\azul{x^2 - x - 6} = (\naranja{x - 3})(\verde{x + 2})$: el factor \naranja{naranja} se anula en $x = 3$ y el \verde{verde} en $x = -2$. Esos son exactamente los dos puntos \rojo{rojos} donde la curva toca el eje: las soluciones de la ecuación son las **intersecciones con el eje $x$**.

La segunda figura te ayuda a encontrar los números del trinomio $x^2 + bx + c$: buscas la pareja de factores de $c$ cuya suma sea $b$. Aquí $c = -6$ y $b = -1$: de todas las parejas, solo $2$ y $-3$ suman $-1$.`,
      figures: [
        {
          figure: graph({
            x: [-5, 6],
            y: [-9, 12],
            fns: [{ expr: 'x^2 - x - 6', color: 'azul', label: r`y = x^2 - x - 6` }],
            points: [
              { x: -2, y: 0, color: 'rojo', label: r`(-2, 0)` },
              { x: 3, y: 0, color: 'rojo', label: r`(3, 0)` },
            ],
            alt: `Parábola azul que abre hacia arriba y cruza el eje horizontal en dos puntos rojos: menos dos y tres.`,
          }),
          caption: r`$(\naranja{x - 3})(\verde{x + 2}) = 0$ se cumple en $x = 3$ y en $x = -2$: los puntos rojos.`,
        },
        {
          figure: table({
            headers: [r`Pareja con producto $-6$`, r`Suma`, r`¿Suma $-1$?`],
            rows: [
              [r`$1$ y $-6$`, r`$-5$`, r`No`],
              [r`$-1$ y $6$`, r`$5$`, r`No`],
              [r`$2$ y $-3$`, r`$-1$`, r`**Sí**`],
              [r`$-2$ y $3$`, r`$1$`, r`No`],
            ],
            alt: `Tabla con cuatro parejas de números cuyo producto es menos seis y sus sumas: menos cinco, cinco, menos uno y uno. Solo la pareja dos y menos tres suma menos uno.`,
          }),
          caption: r`Con $2$ y $-3$: $x^2 - x - 6 = (x + 2)(x - 3)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay una idea muy poderosa que se llama la propiedad del producto cero. Dice que si multiplicas dos números y el resultado es cero, entonces al menos uno de esos números tenía que ser cero. Piénsalo: ningún par de números distintos de cero puede dar cero al multiplicarse. ' +
        'Eso convierte una ecuación cuadrática difícil en dos ecuaciones lineales fáciles. El procedimiento tiene cuatro pasos. Primero, deja todo de un lado y cero del otro. Segundo, factoriza lo que quedó. Tercero, iguala cada factor a cero. Cuarto, resuelve cada una. ' +
        'Para factorizar un trinomio con coeficiente uno en la equis cuadrada, busca dos números que multiplicados den el término de número solo, y sumados den el coeficiente de la equis. Si hay un factor común, sácalo primero. Y si hay una diferencia de cuadrados, se factoriza como suma por diferencia. ' +
        'Cuidado con una trampa: nunca dividas entre equis, porque pierdes una solución. Al terminar, sustituye tus respuestas para comprobarlas.',
      mnemonic: 'Cero de un lado, factoriza, cada factor a cero.',
      selfTalk: '¿Por qué la propiedad del producto cero solo funciona cuando el producto es igual a cero y no cuando es igual a otro número como seis?',
    },

    reading: {
      text: r`**Propiedad del producto cero.** Si $a \cdot b = 0$, entonces $a = 0$ o $b = 0$ (o ambos). Se cumple solo cuando el producto es $0$.

**Procedimiento.**

1. Escribe la ecuación en la forma estándar $ax^2 + bx + c = 0$ (lleva todos los términos a un lado y reduce).
2. Factoriza el lado izquierdo. Si hay factor común, sácalo primero.
3. Iguala a cero cada factor.
4. Resuelve cada ecuación lineal.
5. Comprueba sustituyendo las soluciones en la ecuación original.

**Cómo factorizar $ax^2 + bx + c$.**

- Si $a = 1$: busca dos números $m$ y $n$ con $mn = c$ y $m + n = b$; entonces $x^2 + bx + c = (x + m)(x + n)$.
- Si $a \neq 1$: busca dos números $m$ y $n$ con $mn = ac$ y $m + n = b$; reescribe $bx = mx + nx$ y factoriza por agrupación.
- Diferencia de cuadrados: $a^2 - b^2 = (a - b)(a + b)$.
- Trinomio cuadrado perfecto: $a^2 \pm 2ab + b^2 = (a \pm b)^2$.

**Notas.**

- Una cuadrática tiene a lo más dos soluciones reales. Si los dos factores son iguales hay una sola solución (**raíz doble**).
- Si $c = 0$, una de las soluciones es $x = 0$. **No** dividas entre $x$: perderías esa solución.
- Una ecuación como $(x - 2)(x + 3) = 6$ **no** se resuelve igualando cada factor a $6$: primero hay que llevarla a la forma estándar.`,
      terms: [
        { term: 'Propiedad del producto cero', def: r`Si $ab = 0$, entonces $a = 0$ o $b = 0$.` },
        { term: 'Factorizar', def: r`Escribir una expresión como producto de expresiones más simples.` },
        { term: 'Raíz doble', def: r`Solución que se repite porque los dos factores son iguales, como $x = 3$ en $(x - 3)^2 = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Construye la parábola a partir de sus soluciones. Con los deslizadores $a$ y $b$ eliges dónde quieres que la parábola cruce el eje horizontal; la ecuación asociada es $(x - a)(x - b) = 0$. **Antes de mover nada**, predice: si $a = 2$ y $b = -3$, ¿qué trinomio $x^2 + bx + c$ obtienes al multiplicar? Compruébalo desarrollando a mano y luego mira dónde cruza la curva. Después haz el camino inverso: elige un trinomio, por ejemplo $x^2 + 2x - 8$, y encuentra con la figura los valores de $a$ y $b$ que hacen que la curva coincida con sus ceros; verifica que $a \cdot b = -8$ y $a + b = -2$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -5, max: 5, step: 1, value: 3 },
          { name: 'b', label: 'b', min: -5, max: 5, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-14, 30],
          fns: [{ expr: '(x - a)*(x - b)', color: 'azul' }],
          points: [
            { x: 'a', y: 0, color: 'rojo' },
            { x: 'b', y: 0, color: 'rojo' },
          ],
          alt: `Parábola azul que abre hacia arriba y cruza el eje horizontal en los puntos rojos a y b, que dependen de los deslizadores.`,
        }),
        readouts: [
          { label: r`Suma $a + b$ (menos el coeficiente de $x$)`, expr: 'a + b', decimals: 0 },
          { label: r`Producto $a \cdot b$ (el término independiente)`, expr: 'a*b', decimals: 0 },
        ],
        prompt: r`La curva \azul{$y = (x - a)(x - b)$} cruza el eje en los puntos \rojo{$a$ y $b$}. Observa cómo se relacionan la suma y el producto con los coeficientes del trinomio desarrollado.`,
      },
    },

    formulas: [
      r`ab = 0 \;\Longrightarrow\; a = 0 \ \text{o}\ b = 0`,
      r`x^2 + bx + c = (x + m)(x + n), \quad mn = c,\ m + n = b`,
      r`a^2 - b^2 = (a - b)(a + b)`,
      r`a^2 \pm 2ab + b^2 = (a \pm b)^2`,
    ],

    mistakes: [
      {
        wrong: r`$(x - 2)(x + 3) = 6 \;\Rightarrow\; x - 2 = 6$ o $x + 3 = 6$`,
        right: r`$x^2 + x - 6 = 6 \;\Rightarrow\; x^2 + x - 12 = 0 \;\Rightarrow\; (x + 4)(x - 3) = 0$`,
        why: r`La propiedad del producto cero solo vale cuando el producto es **cero**. Si es igual a otro número, desarrolla y lleva todo a un lado primero.`,
      },
      {
        wrong: r`$x^2 = 5x \;\Rightarrow\; x = 5$`,
        right: r`$x^2 - 5x = 0 \;\Rightarrow\; x(x - 5) = 0 \;\Rightarrow\; x = 0$ o $x = 5$`,
        why: r`Al dividir ambos lados entre $x$ se pierde la solución $x = 0$. En lugar de dividir, pasa todo a un lado y factoriza.`,
      },
      {
        wrong: r`$x^2 + 5x + 6 = (x - 2)(x - 3)$`,
        right: r`$x^2 + 5x + 6 = (x + 2)(x + 3)$`,
        why: r`Los números del factor son los que **suman** $b = 5$ y multiplican $c = 6$: son $2$ y $3$, no $-2$ y $-3$. Después, las soluciones son los opuestos: $x = -2$ y $x = -3$.`,
      },
    ],

    realWorld: r`Factorizar sirve para saber cuándo una pelota lanzada al aire vuelve al suelo, qué dimensiones debe tener un terreno de área dada o cuándo un negocio llega a su punto de equilibrio: en todos los casos aparece una cuadrática igualada a cero cuyas soluciones son los momentos o las medidas buscadas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['trinomio-monico', 'casos-especiales'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'trinomio-general':
        return trinomioGeneral(rng, level === 1 ? 2 : level);
      case 'forma-no-estandar':
        return formaNoEstandar(rng, level === 1 ? 2 : level);
      case 'casos-especiales':
        return casosEspeciales(rng, level);
      default:
        return trinomioMonico(rng, level);
    }
  },
});
