/**
 * Teorema del binomio: desarrollar (a + b)ⁿ con el triángulo de Pascal y coeficientes binomiales,
 * y hallar un término específico.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Poly, comb } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['fila-pascal', 'coeficiente-binomial', 'desarrollar', 'termino'] as const;
type Variant = (typeof VARIANTS)[number];

const ORDINAL: Record<number, string> = {
  2: 'segundo',
  3: 'tercer',
  4: 'cuarto',
  5: 'quinto',
  6: 'sexto',
  7: 'séptimo',
  8: 'octavo',
  9: 'noveno',
};

/** Potencia sin exponente 1 explícito. */
const pw = (base: string, e: number): string => (e === 1 ? base : `${base}^{${e}}`);
/** Monomio `cx^e` limpio. */
const mono = (c: number, e: number): string => fmt.terms([[c, e === 1 ? 'x' : `x^{${e}}`]]);

/** Fila n del triángulo de Pascal. */
const pascalRow = (n: number): number[] => Array.from({ length: n + 1 }, (_, k) => comb(n, k));

const listTex = (xs: readonly number[]): string => xs.map((x) => fmt.num(x)).join(r`,\ `);

/** Producto n·(n−1)·…·(n−j+1) en LaTeX con puntos de multiplicación. */
const fallingTex = (n: number, j: number): string =>
  Array.from({ length: j }, (_, i) => String(n - i)).join(r` \cdot `);

/* -------------------------------------------------------------------------- */
/*  Binomio (a x^m + b)^n                                                      */
/* -------------------------------------------------------------------------- */

interface Bin {
  a: number;
  b: number;
  m: number;
  n: number;
}

/** Base `ax^m + b` en LaTeX. */
function baseTex({ a, b, m }: Bin): string {
  return fmt.terms([
    [a, m === 1 ? 'x' : `x^{${m}}`],
    [b, ''],
  ]);
}

/** Base en sintaxis del motor. */
function baseExpr({ a, b, m }: Bin): string {
  return ex.terms([
    [a, m === 1 ? 'x' : `x^${m}`],
    [b, ''],
  ]);
}

/** Potencia del binomio como polinomio. */
const expansion = ({ a, b, m, n }: Bin): Poly => Poly.of(a, b).compose(Poly.monomial(1, m)).pow(n);

/** Término k (0-indexado) como polinomio (un monomio). */
const termPoly = ({ a, b, m, n }: Bin, k: number): Poly =>
  Poly.monomial(comb(n, k) * a ** (n - k) * b ** k, m * (n - k));

/** Término k sin evaluar: `4\,(2x)^{3}\,(-3)`. */
function termUnevaluated(bin: Bin, k: number): string {
  const { a, b, m, n } = bin;
  const e = n - k;
  const parts: string[] = [];
  const c = comb(n, k);
  if (c !== 1) parts.push(String(c));
  if (e > 0) {
    const bare = fmt.terms([[a, m === 1 ? 'x' : `x^{${m}}`]]);
    if (a === 1 && m === 1) parts.push(e === 1 ? 'x' : `x^{${e}}`);
    else parts.push(e === 1 ? `(${bare})` : `(${bare})^{${e}}`);
  }
  if (k > 0) parts.push(k === 1 ? fmt.paren(b) : `${fmt.paren(b)}^{${k}}`);
  return parts.length > 0 ? parts.join(r`\,`) : '1';
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: fila del triángulo de Pascal                                   */
/* -------------------------------------------------------------------------- */

function filaPascal(rng: Rng, level: Level): Problem {
  const n = level === 1 ? rng.int(4, 5) : level === 2 ? rng.int(6, 7) : rng.int(6, 8);
  const row = pascalRow(n);
  const prev = pascalRow(n - 1);
  const signed = level === 3;
  const answerRow = signed ? row.map((c, k) => (k % 2 === 0 ? c : -c)) : row;
  const sums = row
    .slice(1, -1)
    .map((_, i) => `${prev[i]} + ${prev[i + 1]}`)
    .join(r`,\ `);
  const rowsTex = (from: number, to: number): string =>
    r`\begin{array}{c} ${Array.from({ length: to - from + 1 }, (_, i) => listTex(pascalRow(from + i))).join(r` \\ `)} \end{array}`;

  const statement =
    level === 1
      ? r`La fila del triángulo de Pascal para $(a + b)^{${n - 1}}$ es $${listTex(prev)}$. Escribe la fila para $(a + b)^{${n}}$, es decir, los coeficientes de su desarrollo, en orden y separados por comas.`
      : level === 2
        ? r`Con el triángulo de Pascal, escribe los coeficientes del desarrollo de $(a + b)^{${n}}$, en orden y separados por comas.`
        : r`Escribe los coeficientes del desarrollo de $(x - y)^{${n}}$ en orden descendente de potencias de $x$ y separados por comas, **con su signo**.`;

  return {
    variant: 'fila-pascal',
    statement,
    answer: ans.set(answerRow, { ordered: true }),
    seconds: level === 1 ? 45 : 80,
    hints: [
      r`Cada fila empieza y termina en $1$; cada número interior es la suma de los dos que tiene arriba, a la izquierda y a la derecha.`,
      signed
        ? r`En $(x - y)^{n}$ los signos se alternan: $+, -, +, -, \ldots$ empezando con $+$.`
        : r`La fila es simétrica: se lee igual de izquierda a derecha que al revés.`,
    ],
    solution: [
      step(
        level === 1
          ? r`Cada número interior de la fila es la suma de los dos números que tiene arriba. Los extremos siempre son $1$.`
          : r`Construye el triángulo fila por fila, empezando en $1$ y $1$. Cada número interior es la suma de los dos que tiene arriba y los extremos son $1$. Estas son las filas $2$ a $${n}$.`,
        level === 1 ? `1,\\ ${sums},\\ 1` : rowsTex(2, n),
        {
          prompt: r`En la fila $${n}$, ¿cuánto vale el segundo número después del $1$ inicial?`,
          answer: ans.num(row[1]),
        },
      ),
      step(
        r`La fila $${n}$ da los coeficientes de $(a + b)^{${n}}$, de la primera potencia de $a$ (la mayor) a la última.`,
        listTex(row),
      ),
      ...(signed
        ? [
            step(
              r`En $(x - y)^{${n}}$ el segundo término es negativo, así que los signos se alternan: cada coeficiente con $y$ elevada a una potencia impar se vuelve negativo.`,
              listTex(answerRow),
            ),
          ]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: coeficiente binomial                                           */
/* -------------------------------------------------------------------------- */

function coeficienteBinomial(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const n = rng.int(8, 13);
    const k = rng.int(2, n - 3);
    const value = comb(n + 1, k + 1);
    const c1 = comb(n, k);
    const c2 = comb(n, k + 1);
    return {
      variant: 'coeficiente-binomial',
      statement: r`Calcula $\dbinom{${n}}{${k}} + \dbinom{${n}}{${k + 1}}$.`,
      answer: ans.num(value),
      oracle: {
        kind: 'value',
        expr: `${n}!/(${k}!*${n - k}!) + ${n}!/(${k + 1}!*${n - k - 1}!)`,
      },
      seconds: 100,
      hints: [
        r`Puedes calcular cada coeficiente por separado con $\dbinom{n}{k} = \dfrac{n!}{k!\,(n-k)!}$ y sumar.`,
        r`Atajo: en el triángulo de Pascal, la suma de dos coeficientes vecinos de una fila es el coeficiente de la fila siguiente, justo debajo de ellos.`,
      ],
      solution: [
        step(
          r`Cada número del triángulo de Pascal es la suma de los dos que tiene arriba. Los dos coeficientes son vecinos en la fila $${n}$, así que su suma es el coeficiente de la fila $${n + 1}$ que queda debajo de ambos (regla de Pascal).`,
          r`\dbinom{n}{k} + \dbinom{n}{k+1} = \dbinom{n+1}{k+1}`,
        ),
        step(
          r`Aplica la regla con $n = ${n}$ y $k = ${k}$.`,
          r`\dbinom{${n}}{${k}} + \dbinom{${n}}{${k + 1}} = \dbinom{${n + 1}}{${k + 1}}`,
        ),
        step(
          r`Calcula el coeficiente. Comprobación: $\dbinom{${n}}{${k}} = ${c1}$ y $\dbinom{${n}}{${k + 1}} = ${c2}$, y $${c1} + ${c2} = ${value}$.`,
          r`\dbinom{${n + 1}}{${k + 1}} = ${value}`,
          { prompt: r`¿Cuánto vale $\dbinom{${n}}{${k}}$?`, answer: ans.num(c1) },
        ),
      ],
    };
  }

  const n = level === 1 ? rng.int(5, 7) : rng.int(8, 11);
  const high = level === 2 && rng.bool(0.4);
  const small = level === 1 ? rng.int(2, 3) : rng.int(3, high ? Math.floor((n - 1) / 2) : 5);
  const k = high ? n - small : small; // k grande: se usa la simetría
  const value = comb(n, k);
  const s = Math.min(k, n - k);
  const num = Array.from({ length: s }, (_, i) => n - i).reduce((acc, x) => acc * x, 1);
  const den = Array.from({ length: s }, (_, i) => s - i).reduce((acc, x) => acc * x, 1);
  return {
    variant: 'coeficiente-binomial',
    statement: r`Calcula $\dbinom{${n}}{${k}}$.`,
    answer: ans.num(value),
    oracle: { kind: 'value', expr: `${n}!/(${k}!*${n - k}!)` },
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Usa $\dbinom{n}{k} = \dfrac{n!}{k!\,(n-k)!}$ y cancela antes de multiplicar.`,
      high ? r`Como $${k}$ es grande, $\dbinom{${n}}{${k}} = \dbinom{${n}}{${n - k}}$ y el cálculo se reduce.` : r`Del factorial de arriba solo hace falta multiplicar los primeros ${s} factores; el resto se cancela con $${n - k}!$.`,
    ],
    solution: [
      step(
        r`Escribe la definición del coeficiente binomial con $n = ${n}$ y $k = ${k}$.`,
        r`\dbinom{${n}}{${k}} = \frac{${n}!}{${k}!\,${n - k}!}`,
      ),
      ...(k > n - k
        ? [
            step(
              r`Como $${k}$ es mayor que $${n - k}$, conviene usar la simetría $\dbinom{n}{k} = \dbinom{n}{n-k}$: se cancela más.`,
              r`\dbinom{${n}}{${k}} = \dbinom{${n}}{${n - k}}`,
            ),
          ]
        : []),
      step(
        r`Cancela el factorial más grande del denominador con los factores de $${n}!$; quedan $${s}$ factores arriba y $${s}!$ abajo.`,
        r`\frac{${fallingTex(n, s)}}{${Array.from({ length: s }, (_, i) => String(s - i)).join(r` \cdot `)}} = \frac{${num}}{${den}}`,
        { prompt: r`¿Cuánto vale el numerador $${fallingTex(n, s)}$?`, answer: ans.num(num) },
      ),
      step(r`Divide.`, r`\dbinom{${n}}{${k}} = ${value}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: desarrollar (a x^m + b)^n                                      */
/* -------------------------------------------------------------------------- */

function pickBin(rng: Rng, level: Level): Bin {
  if (level === 1) {
    return { a: 1, b: rng.pick([1, 2, 3, -1, -2]), m: 1, n: rng.int(3, 4) };
  }
  if (level === 2) {
    return rng.bool(0.5)
      ? { a: 1, b: rng.pick([-1, -2, -3, 2, 3]), m: 1, n: rng.int(4, 5) }
      : { a: rng.pick([2, 3]), b: rng.pick([1, 2, -1, -2]), m: 1, n: rng.int(3, 4) };
  }
  return {
    a: rng.pick([2, 3]),
    b: rng.pick([1, 2, 3, -1, -2, -3]),
    m: rng.pick([1, 2, 2]),
    n: rng.int(4, 5),
  };
}

function desarrollar(rng: Rng, level: Level): Problem {
  const bin = pickBin(rng, level);
  const { a, b, m, n } = bin;
  const poly = expansion(bin);
  const row = pascalRow(n);
  const second = termPoly(bin, 1);
  const terms = Array.from({ length: n + 1 }, (_, k) => termUnevaluated(bin, k)).join(' + ');
  return {
    variant: 'desarrollar',
    statement: r`Desarrolla $\left(${baseTex(bin)}\right)^{${n}}$ y escribe el resultado como una suma de términos, sin paréntesis.`,
    answer: ans.expr(poly.toExpr('x'), { form: 'expanded' }),
    oracle: { kind: 'equiv', expr: `(${baseExpr(bin)})^${n}` },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 180,
    hints: [
      r`Los coeficientes vienen de la fila $${n}$ del triángulo de Pascal: $${listTex(row)}$. Los exponentes del primer término bajan de $${n}$ a $0$ y los del segundo suben de $0$ a $${n}$.`,
      b < 0
        ? r`Como el segundo término es negativo, $(${b})^{k}$ cambia de signo según $k$ sea par o impar: los signos del resultado se alternan.`
        : r`Cuida las potencias del primer término: $(${fmt.terms([[a, m === 1 ? 'x' : `x^{${m}}`]])})^{e}$ eleva también el coeficiente.`,
    ],
    solution: [
      step(
        r`Los coeficientes del desarrollo de una potencia $${n}$ son la fila $${n}$ del triángulo de Pascal (los coeficientes binomiales $\dbinom{${n}}{k}$).`,
        listTex(row),
        { prompt: r`¿Cuánto vale $\dbinom{${n}}{2}$?`, answer: ans.num(comb(n, 2)) },
      ),
      step(
        r`Con $a = ${fmt.terms([[a, m === 1 ? 'x' : `x^{${m}}`]])}$ y $b = ${b}$, cada término es (coeficiente)$\cdot a^{${n}-k}\, b^{k}$: la potencia de $a$ baja y la de $b$ sube.`,
        terms,
      ),
      step(
        r`Calcula cada término. Por ejemplo, el segundo término vale:`,
        r`${termUnevaluated(bin, 1)} = ${second.toLatex('x')}`,
        { prompt: r`¿Cuál es el coeficiente del segundo término?`, answer: ans.num(second.coef(m * (n - 1)).toNumber()) },
      ),
      step(r`Reúne todos los términos en orden descendente de potencias.`, poly.toLatex('x')),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: un término específico                                          */
/* -------------------------------------------------------------------------- */

function termino(rng: Rng, level: Level): Problem {
  const enesimo = level === 1 ? true : level === 2 ? rng.bool(0.5) : false;

  if (enesimo) {
    const n = level === 1 ? rng.int(5, 6) : rng.int(6, 8);
    const bin: Bin =
      level === 1
        ? { a: 1, b: rng.pick([2, 3, -1, -2]), m: 1, n }
        : { a: rng.pick([2, 3]), b: rng.pick([1, 2, -1, -2, -3]), m: 1, n };
    const rr = rng.int(3, Math.min(n, 5));
    const k = rr - 1;
    const t = termPoly(bin, k);
    const c = comb(n, k);
    const e = n - k;
    return {
      variant: 'termino',
      statement: r`Halla el ${ORDINAL[rr]} término del desarrollo de $\left(${baseTex(bin)}\right)^{${n}}$, en orden descendente de potencias de $x$. Escríbelo simplificado, con su coeficiente.`,
      answer: ans.expr(t.toExpr('x'), { form: 'simplified' }),
      oracle: { kind: 'equiv', expr: `${n}!/(${k}!*${n - k}!)*(${bin.a}*x)^${n - k}*(${bin.b})^${k}` },
      seconds: level === 1 ? 90 : 120,
      hints: [
        r`El término número $r$ lleva $\dbinom{n}{r-1}$: el ${ORDINAL[rr]} término usa $k = ${k}$.`,
        r`La potencia del primer término baja desde $${n}$: en el término con $k = ${k}$ vale $${e}$, y la del segundo término vale $${k}$.`,
      ],
      solution: [
        step(
          r`El término general del desarrollo de $(a + b)^{n}$ es $T_{k+1} = \dbinom{n}{k}\,a^{n-k}\,b^{k}$. El ${ORDINAL[rr]} término corresponde a $k = ${rr} - 1$.`,
          r`k = ${k}`,
          { prompt: r`Con el término general $\dbinom{${n}}{k}\,a^{${n}-k}\,b^{k}$, ¿qué valor de $k$ corresponde al ${ORDINAL[rr]} término?`, answer: ans.num(k) },
        ),
        step(
          r`Sustituye $a = ${fmt.terms([[bin.a, 'x']])}$, $b = ${bin.b}$, $n = ${n}$ y $k = ${k}$.`,
          r`T_{${rr}} = \dbinom{${n}}{${k}}\,${pw('a', e)}\,${pw('b', k)} = ${termUnevaluated(bin, k)}`,
        ),
        step(
          r`Calcula el coeficiente binomial y las potencias, y multiplica.`,
          r`T_{${rr}} = ${c} \cdot ${mono(bin.a ** e, e)} \cdot ${fmt.paren(bin.b ** k)} = ${t.toLatex('x')}`,
          { prompt: r`¿Cuánto vale $\dbinom{${n}}{${k}}$?`, answer: ans.num(c) },
        ),
      ],
    };
  }

  // Coeficiente de x^p en el desarrollo.
  if (level === 3) {
    const n = rng.int(4, 7);
    const a = rng.pick([1, 2]);
    const b = rng.pick([1, 2, -1, -2]);
    const k = rng.int(1, n - 1);
    const p = 2 * n - 3 * k;
    const c = comb(n, k) * a ** (n - k) * b ** k;
    const first = fmt.coef(a, 'x^{2}');
    const second = b < 0 ? r`- \frac{${Math.abs(b)}}{x}` : r`+ \frac{${b}}{x}`;
    const target = p === 0 ? r`el término independiente de $x$` : p === 1 ? r`el coeficiente de $x$` : r`el coeficiente de $x^{${p}}$`;
    return {
      variant: 'termino',
      statement: r`Halla ${target} en el desarrollo de $\left(${first} ${second}\right)^{${n}}$.`,
      answer: ans.num(c),
      oracle: { kind: 'value', expr: `${n}!/(${k}!*${n - k}!)*${a}^${n - k}*(${b})^${k}` },
      seconds: 180,
      calc: true,
      hints: [
        r`El término general es $\dbinom{${n}}{k}\,(${first})^{${n}-k}\left(\dfrac{${b}}{x}\right)^{k}$. Junta las potencias de $x$ y calcula el exponente total en términos de $k$.`,
        r`El exponente de $x$ es $2(${n} - k) - k$. Iguala ese exponente a $${p}$ y despeja $k$.`,
      ],
      solution: [
        step(
          r`Escribe el término general, con $a = ${first}$ y $b = \dfrac{${b}}{x}$.`,
          r`T_{k+1} = \dbinom{${n}}{k}\,(${first})^{${n}-k}\left(\frac{${b}}{x}\right)^{k}`,
        ),
        step(
          r`Reúne las potencias de $x$: $(x^{2})^{${n}-k}$ da $x^{2(${n}-k)}$ y $\left(\frac{1}{x}\right)^{k}$ da $x^{-k}$. El exponente total es $2(${n}-k) - k = ${2 * n} - 3k$.`,
          r`x^{${2 * n} - 3k}`,
        ),
        step(
          r`Se busca el exponente $${p}$: iguala y despeja $k$.`,
          r`${2 * n} - 3k = ${p} \;\Longrightarrow\; k = ${k}`,
          { prompt: r`¿Cuánto vale $k$?`, answer: ans.num(k) },
        ),
        step(
          r`Calcula el coeficiente con $k = ${k}$: coeficiente binomial por las potencias de los números.`,
          r`\dbinom{${n}}{${k}}\,${pw(fmt.num(a), n - k)}\,${pw(fmt.paren(b), k)} = ${comb(n, k)} \cdot ${fmt.num(a ** (n - k))} \cdot ${fmt.paren(b ** k)} = ${c}`,
        ),
      ],
    };
  }

  const n = rng.int(5, 8);
  const bin: Bin = { a: rng.pick([1, 2, 3]), b: rng.pick([1, 2, -1, -2, -3]), m: 1, n };
  const k = rng.int(2, n - 2);
  const p = n - k;
  const c = comb(n, k) * bin.a ** (n - k) * bin.b ** k;
  return {
    variant: 'termino',
    statement: r`Halla el coeficiente de $x^{${p}}$ en el desarrollo de $\left(${baseTex(bin)}\right)^{${n}}$.`,
    answer: ans.num(c),
    oracle: { kind: 'value', expr: `${n}!/(${k}!*${n - k}!)*${bin.a}^${n - k}*(${bin.b})^${k}` },
    seconds: 130,
    calc: true,
    hints: [
      r`El término general es $\dbinom{${n}}{k}\,(${fmt.terms([[bin.a, 'x']])})^{${n}-k}\,(${bin.b})^{k}$. Su potencia de $x$ es $${n} - k$.`,
      r`Iguala $${n} - k = ${p}$ para hallar $k$ y luego calcula el coeficiente binomial y las potencias de los números.`,
    ],
    solution: [
      step(
        r`El término general de $(a + b)^{n}$ es $\dbinom{n}{k}\,a^{n-k}\,b^{k}$. Aquí $a = ${fmt.terms([[bin.a, 'x']])}$ y $b = ${bin.b}$, así que la potencia de $x$ es $${n} - k$.`,
        r`\dbinom{${n}}{k}\,(${fmt.terms([[bin.a, 'x']])})^{${n}-k}\,(${bin.b})^{k}`,
      ),
      step(
        r`El exponente de $x$ debe ser $${p}$: despeja $k$.`,
        r`${n} - k = ${p} \;\Longrightarrow\; k = ${k}`,
        { prompt: r`¿Cuánto vale $k$?`, answer: ans.num(k) },
      ),
      step(
        r`Calcula el coeficiente: el binomial y las potencias de los números (la $x$ no entra).`,
        r`\dbinom{${n}}{${k}}\cdot ${bin.a}^{${n - k}}\cdot ${fmt.paren(bin.b)}^{${k}} = ${comb(n, k)} \cdot ${bin.a ** (n - k)} \cdot ${fmt.paren(bin.b ** k)} = ${c}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/binomio',

  lesson: {
    intro: r`El **teorema del binomio** da el desarrollo de $(a + b)^{n}$ sin multiplicar $n$ veces el binomio por sí mismo. Los coeficientes de los términos son los números del **triángulo de Pascal**, que también se calculan con los **coeficientes binomiales** $\dbinom{n}{k}$. Con él puedes desarrollar potencias grandes y también hallar un término específico sin escribir todo el desarrollo.`,

    visual: {
      text: r`En el triángulo de Pascal cada número es la suma de los dos que tiene arriba: en la tabla, \azul{$3 + 3$} da \naranja{$6$}. La fila $n$ del triángulo son los coeficientes de $(a + b)^{n}$: por ejemplo, la fila $4$ es $1, 4, 6, 4, 1$.

La segunda tabla muestra el patrón completo para $(a + b)^{4}$: los exponentes de \azul{$a$} bajan de $4$ a $0$, los de \verde{$b$} suben de $0$ a $4$, y cada coeficiente \naranja{$\dbinom{4}{k}$} viene de la fila $4$. En general:

$$(a + b)^{n} = \sum_{k=0}^{n} \naranja{\dbinom{n}{k}}\,\azul{a^{\,n-k}}\,\verde{b^{\,k}}$$

Observa que en cada término los dos exponentes suman $n$.`,
      figures: [
        {
          figure: table({
            headers: [r`$n$`, r`Fila del triángulo de Pascal`, r`Desarrollo de $(a+b)^{n}$`],
            rows: [
              [r`$0$`, r`$1$`, r`$1$`],
              [r`$1$`, r`$1\quad 1$`, r`$a + b$`],
              [r`$2$`, r`$1\quad 2\quad 1$`, r`$a^{2} + 2ab + b^{2}$`],
              [r`$3$`, r`$1\quad \azul{3}\quad \azul{3}\quad 1$`, r`$a^{3} + 3a^{2}b + 3ab^{2} + b^{3}$`],
              [r`$4$`, r`$1\quad 4\quad \naranja{6}\quad 4\quad 1$`, r`$a^{4} + 4a^{3}b + 6a^{2}b^{2} + 4ab^{3} + b^{4}$`],
            ],
            alt: 'Tabla con las filas cero a cuatro del triángulo de Pascal y el desarrollo de a más b elevado a cada una de esas potencias. En la fila tres, los dos treses azules suman el seis naranja de la fila cuatro.',
          }),
          caption: r`Cada número es la suma de los dos de arriba: \azul{$3 + 3$} $= \naranja{6}$.`,
        },
        {
          figure: table({
            headers: [r`Término`, r`Coeficiente $\dbinom{4}{k}$`, r`Potencia de $a$`, r`Potencia de $b$`],
            rows: [
              [r`$k = 0$`, r`$\naranja{1}$`, r`$\azul{a^{4}}$`, r`$\verde{b^{0}}$`],
              [r`$k = 1$`, r`$\naranja{4}$`, r`$\azul{a^{3}}$`, r`$\verde{b}$`],
              [r`$k = 2$`, r`$\naranja{6}$`, r`$\azul{a^{2}}$`, r`$\verde{b^{2}}$`],
              [r`$k = 3$`, r`$\naranja{4}$`, r`$\azul{a}$`, r`$\verde{b^{3}}$`],
              [r`$k = 4$`, r`$\naranja{1}$`, r`$\azul{a^{0}}$`, r`$\verde{b^{4}}$`],
            ],
            alt: 'Tabla con los cinco términos del desarrollo de a más b a la cuarta. Los coeficientes en naranja son uno, cuatro, seis, cuatro y uno. Las potencias de a en azul bajan de cuatro a cero y las de b en verde suben de cero a cuatro.',
          }),
          caption: r`Los exponentes de \azul{$a$} bajan, los de \verde{$b$} suben y los coeficientes \naranja{naranjas} son simétricos.`,
        },
      ],
    },

    auditory: {
      script:
        'Elevar un binomio a una potencia grande multiplicando a mano es muy largo. El teorema del binomio te da el resultado directo. ' +
        'Piensa en tres ingredientes. Primero, el número de términos: siempre es uno más que la potencia. Segundo, los exponentes: el del primer término empieza en la potencia y va bajando de uno en uno hasta cero, mientras el del segundo empieza en cero y va subiendo. En cada término, los dos exponentes suman la potencia. ' +
        'Tercero, los coeficientes. Salen del triángulo de Pascal: cada fila empieza y termina en uno, y cada número del medio es la suma de los dos que tiene arriba. La fila que corresponde a la potencia cuatro es uno, cuatro, seis, cuatro, uno. ' +
        'Si el segundo término es negativo, los signos del desarrollo se alternan. ' +
        'Y para un término suelto, usa el coeficiente binomial: ene sobre ka, con ka igual al lugar del término menos uno.',
      mnemonic: 'Un término más que la potencia; exponentes que bajan y suben; coeficientes de Pascal.',
      selfTalk: 'Explica con tus palabras cómo se construye una fila del triángulo de Pascal y por qué esa fila da los coeficientes del desarrollo.',
    },

    reading: {
      text: r`**Coeficiente binomial.** Para enteros $0 \leq k \leq n$,

$$\dbinom{n}{k} = \frac{n!}{k!\,(n-k)!}, \qquad n! = n(n-1)\cdots 2 \cdot 1, \quad 0! = 1.$$

Cumple $\dbinom{n}{0} = \dbinom{n}{n} = 1$, la simetría $\dbinom{n}{k} = \dbinom{n}{n-k}$ y la regla de Pascal $\dbinom{n}{k} + \dbinom{n}{k+1} = \dbinom{n+1}{k+1}$, que genera el triángulo de Pascal: la fila $n$ es $\dbinom{n}{0}, \dbinom{n}{1}, \ldots, \dbinom{n}{n}$.

**Teorema del binomio.** Para todo entero $n \geq 0$,

$$(a + b)^{n} = \sum_{k=0}^{n} \dbinom{n}{k}\,a^{n-k}\,b^{k}.$$

El desarrollo tiene $n + 1$ términos; el término número $k+1$ es $T_{k+1} = \dbinom{n}{k}\,a^{n-k}\,b^{k}$.

**Procedimiento para desarrollar.**

1. Identifica $a$, $b$ y $n$ (incluye el signo de $b$).
2. Escribe la fila $n$ del triángulo de Pascal o calcula $\dbinom{n}{k}$.
3. Para cada $k = 0, 1, \ldots, n$ forma $\dbinom{n}{k}\,a^{n-k}\,b^{k}$, elevando cada factor completo (coeficiente incluido).
4. Simplifica y ordena.

**Para un término específico.** Fija $k$ (el término $r$ tiene $k = r - 1$), o, si se pide una potencia de $x$, iguala el exponente total de $x$ en $T_{k+1}$ con la potencia pedida y despeja $k$.

**Notas.**

- Si $b$ es negativo, los signos de los términos se alternan.
- Los coeficientes son simétricos: el primero y el último valen $1$.
- $(a - b)^{n}$ se obtiene tomando $b$ como $-b$.`,
      terms: [
        { term: 'Coeficiente binomial', def: r`Número $\dbinom{n}{k} = \dfrac{n!}{k!\,(n-k)!}$: la cantidad de formas de elegir $k$ elementos entre $n$.` },
        { term: 'Triángulo de Pascal', def: r`Arreglo triangular donde cada número es la suma de los dos que tiene arriba; la fila $n$ contiene los $\dbinom{n}{k}$.` },
        { term: 'Término general', def: r`El término número $k+1$ del desarrollo de $(a+b)^{n}$: $\dbinom{n}{k}\,a^{n-k}\,b^{k}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: la curva \verde{verde} es $(1 + x)^{n}$ y la \azul{azul} punteada usa solo los primeros cuatro términos del desarrollo, $1 + nx + \dbinom{n}{2}x^{2} + \dbinom{n}{3}x^{3}$. **Predice** antes de mover $n$. 1) Pon $n = 2$ y luego $n = 3$: ¿qué pasa con las dos curvas? ¿por qué? 2) Pon $n = 5$: ¿dónde se separan más las curvas, cerca de $x = 0$ o lejos? 3) En papel, desarrolla $(1 + x)^{4}$ con el triángulo de Pascal y compara con las lecturas de los coeficientes que muestra la exploración. 4) Cambia de $x$ a $-x$ y escribe qué ocurre con los signos de $(1 - x)^{4}$.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 6, step: 1, value: 4 }],
        graph: graph({
          x: [-1.5, 1.5],
          y: [-8, 30],
          fns: [
            { expr: '(1+x)^n', color: 'verde' },
            { expr: '1+n*x+n*(n-1)/2*x^2+n*(n-1)*(n-2)/6*x^3', color: 'azul', dashed: true },
          ],
          xLabel: r`x`,
          yLabel: r`y`,
          alt: 'Dos curvas: una verde que es uno más equis elevado a la potencia n y otra azul punteada que solo usa los primeros cuatro términos de su desarrollo. Para n menor o igual que tres coinciden.',
        }),
        readouts: [
          { label: r`$\dbinom{n}{1}$`, expr: 'n', decimals: 0 },
          { label: r`$\dbinom{n}{2}$`, expr: 'n*(n-1)/2', decimals: 0 },
          { label: r`$\dbinom{n}{3}$`, expr: 'n*(n-1)*(n-2)/6', decimals: 0 },
        ],
        prompt: r`Mueve $n$. Compara \verde{$(1+x)^{n}$} con la \azul{aproximación} de cuatro términos: ¿para qué valores de $n$ coinciden por completo?`,
      },
    },

    formulas: [
      r`\dbinom{n}{k} = \frac{n!}{k!\,(n-k)!}`,
      r`\dbinom{n}{k} + \dbinom{n}{k+1} = \dbinom{n+1}{k+1}`,
      r`(a + b)^{n} = \sum_{k=0}^{n} \dbinom{n}{k}\,a^{n-k}\,b^{k}`,
      r`T_{k+1} = \dbinom{n}{k}\,a^{n-k}\,b^{k}`,
    ],

    mistakes: [
      {
        wrong: r`$(a + b)^{2} = a^{2} + b^{2}$`,
        right: r`$(a + b)^{2} = a^{2} + 2ab + b^{2}$`,
        why: r`La potencia no se reparte sobre una suma. El teorema del binomio incluye los términos «mixtos»: los coeficientes de la fila de Pascal los dan.`,
      },
      {
        wrong: r`$(2x + 1)^{3} = 2x^{3} + 3\cdot 2x^{2} + 3\cdot 2x + 1$`,
        right: r`$(2x + 1)^{3} = 8x^{3} + 12x^{2} + 6x + 1$`,
        why: r`La potencia afecta al término completo: $(2x)^{3} = 8x^{3}$ y $(2x)^{2} = 4x^{2}$. Escribe cada término entre paréntesis antes de elevarlo.`,
      },
      {
        wrong: r`El cuarto término de $(a + b)^{6}$ es $\dbinom{6}{4}\,a^{2}b^{4}$`,
        right: r`El cuarto término es $\dbinom{6}{3}\,a^{3}b^{3}$`,
        why: r`El término número $r$ usa $k = r - 1$, porque el primer término corresponde a $k = 0$. Ese desfase de uno es el error más común.`,
      },
    ],

    realWorld: r`El teorema del binomio aparece en probabilidad (distribución binomial), en la aproximación de potencias cuando $x$ es pequeño y en el cálculo de la derivada de $x^{n}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'coeficiente-binomial':
        return coeficienteBinomial(rng, level);
      case 'desarrollar':
        return desarrollar(rng, level);
      case 'termino':
        return termino(rng, level);
      default:
        return filaPascal(rng, level);
    }
  },
});
