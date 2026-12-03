/**
 * Sucesiones: términos de una sucesión dada por fórmula explícita o recursiva,
 * y término general de un patrón.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { F, numAns, listTex, irreducible } from './_sucesiones-a';

/** Potencia en LaTeX sin exponente 1 explícito. */
const pw = (base: string, e: string): string => (e === '1' ? base : `${base}^{${e}}`);

const VARIANTS = ['termino-explicito', 'primeros-terminos', 'recursiva', 'termino-general'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Familias de fórmulas explícitas                                            */
/* -------------------------------------------------------------------------- */

interface Fam {
  /** LaTeX de la fórmula con la variable sustituida por `v` (`n` o un número). */
  tex: (v: string) => string;
  /** Fórmula en sintaxis del motor, en `n`. */
  expr: string;
  at: (n: number) => Frac;
  /** Mayor posición razonable (evita números enormes). */
  maxK: number;
  /** Consejo para evaluar. */
  note: (k: number) => string;
}

function explicitFamily(rng: Rng, level: Level): Fam {
  const kind = rng.pick(
    level === 1
      ? ['lineal', 'cuadrado']
      : level === 2
        ? ['cuadratica', 'exponencial', 'alterna', 'racional']
        : ['alterna-lineal', 'racional-lineal', 'cuadrada-sobre', 'cuadratica'],
  );
  switch (kind) {
    case 'lineal': {
      const p = rng.int(2, 6);
      const q = rng.intNZ(-6, 6);
      return {
        tex: (v) => fmt.terms([[p, v], [q, '']]),
        expr: ex.linear(p, q, 'n'),
        at: (n) => F(p * n + q),
        maxK: 12,
        note: () => 'Multiplica primero y suma o resta después.',
      };
    }
    case 'cuadrado': {
      const c = rng.intNZ(-5, 5);
      return {
        tex: (v) => fmt.terms([[1, `${v}^{2}`], [c, '']]),
        expr: ex.terms([[1, 'n^2'], [c, '']]),
        at: (n) => F(n * n + c),
        maxK: 12,
        note: () => 'Primero la potencia y después la suma o resta.',
      };
    }
    case 'cuadratica': {
      const a = level === 2 ? rng.pick([1, 2, -1]) : rng.intNZ(-3, 3);
      const b = rng.intNZ(-4, 4);
      const c = rng.intNZ(-5, 5);
      return {
        tex: (v) => fmt.terms([[a, `${v}^{2}`], [b, v], [c, '']]),
        expr: ex.terms([[a, 'n^2'], [b, 'n'], [c, '']]),
        at: (n) => F(a * n * n + b * n + c),
        maxK: 10,
        note: () => 'Orden de las operaciones: primero la potencia, luego los productos y al final las sumas y restas.',
      };
    }
    case 'exponencial': {
      const b = rng.pick([2, 3]);
      const c = rng.intNZ(-5, 5);
      return {
        tex: (v) => fmt.terms([[1, pw(String(b), v)], [c, '']]),
        expr: ex.terms([[1, `${b}^n`], [c, '']]),
        at: (n) => F(b ** n + c),
        maxK: b === 2 ? 9 : 6,
        note: () => 'Calcula la potencia antes de sumar o restar.',
      };
    }
    case 'alterna': {
      const p = rng.int(1, 3);
      return {
        tex: (v) => r`${pw('(-1)', v)} \cdot ${fmt.coef(p, v)}`,
        expr: `(-1)^n*(${ex.coef(p, 'n')})`,
        at: (n) => F((-1) ** n * p * n),
        maxK: 10,
        note: (k) =>
          `El factor $${pw('(-1)', String(k))}$ vale $${(-1) ** k}$ porque el exponente ${k % 2 === 0 ? 'es par' : 'es impar'}.`,
      };
    }
    case 'racional': {
      const c = rng.int(1, 4);
      return {
        tex: (v) => r`\frac{${v}}{${v} + ${c}}`,
        expr: `n/(n+${c})`,
        at: (n) => F(n, n + c),
        maxK: 9,
        note: () => 'Calcula el numerador y el denominador por separado y simplifica la fracción.',
      };
    }
    case 'alterna-lineal': {
      const p = rng.int(2, 4);
      const q = rng.intNZ(-3, 3);
      return {
        tex: (v) => r`${pw('(-1)', v)}\left(${fmt.terms([[p, v], [q, '']])}\right)`,
        expr: `(-1)^n*(${ex.linear(p, q, 'n')})`,
        at: (n) => F((-1) ** n * (p * n + q)),
        maxK: 10,
        note: (k) =>
          `Calcula el signo $${pw('(-1)', String(k))} =${(-1) ** k}$ (el exponente ${k % 2 === 0 ? 'es par' : 'es impar'}) y multiplícalo por el valor del paréntesis.`,
      };
    }
    case 'racional-lineal': {
      const p = rng.int(2, 4);
      const q = rng.intNZ(-3, 3);
      const c = rng.int(1, 5);
      return {
        tex: (v) => r`\frac{${fmt.terms([[p, v], [q, '']])}}{${v} + ${c}}`,
        expr: `(${ex.linear(p, q, 'n')})/(n+${c})`,
        at: (n) => F(p * n + q, n + c),
        maxK: 9,
        note: () => 'Calcula el numerador y el denominador por separado y reduce la fracción.',
      };
    }
    default: {
      const c = rng.int(1, 3);
      return {
        tex: (v) => r`\frac{${v}^{2}}{${v} + ${c}}`,
        expr: `n^2/(n+${c})`,
        at: (n) => F(n * n, n + c),
        maxK: 9,
        note: () => 'Eleva al cuadrado arriba, suma abajo y reduce la fracción.',
      };
    }
  }
}

/** Elige una familia y una posición que den un resultado no nulo. */
function pickFamily(rng: Rng, level: Level): { fam: Fam; k: number } {
  let fam = explicitFamily(rng, level);
  let k = 3;
  for (let i = 0; i < 60; i++) {
    fam = explicitFamily(rng, level);
    const lo = level === 1 ? 3 : level === 2 ? 4 : 5;
    const hi = Math.min(level === 1 ? 6 : level === 2 ? 8 : 10, fam.maxK);
    k = rng.int(lo, Math.max(lo, hi));
    if (!fam.at(k).isZero() && Math.abs(fam.at(k).toNumber()) < 400) break;
  }
  return { fam, k };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: un término de una fórmula explícita                            */
/* -------------------------------------------------------------------------- */

function terminoExplicito(rng: Rng, level: Level): Problem {
  const { fam, k } = pickFamily(rng, level);
  const val = fam.at(k);
  return {
    variant: 'termino-explicito',
    statement: r`Una sucesión está dada por $a_n = ${fam.tex('n')}$. Calcula $a_{${k}}$.${val.isInt() ? '' : ' Escribe la respuesta como fracción simplificada.'}`,
    answer: numAns(val),
    oracle: { kind: 'value', expr: fam.expr, at: { n: k } },
    seconds: level === 1 ? 35 : 60,
    hints: [
      r`El subíndice indica la posición: para $a_{${k}}$ reemplaza $n$ por $${k}$ en toda la fórmula.`,
      fam.note(k),
    ],
    solution: [
      step(
        r`El subíndice de $a_{${k}}$ dice qué posición se pide, así que reemplaza cada $n$ de la fórmula por $${k}$.`,
        r`a_{${k}} = ${fam.tex(String(k))}`,
      ),
      step(`${fam.note(k)}`, r`a_{${k}} = ${fmt.num(val)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: los primeros términos                                          */
/* -------------------------------------------------------------------------- */

function primerosTerminos(rng: Rng, level: Level): Problem {
  let fam = explicitFamily(rng, level);
  let count = level === 3 ? 5 : level === 2 ? rng.int(4, 5) : 4;
  for (let i = 0; i < 60; i++) {
    fam = explicitFamily(rng, level);
    if (fam.maxK < count) continue;
    const vals = Array.from({ length: count }, (_, j) => fam.at(j + 1));
    if (vals.every((v) => !v.isZero() || level === 3)) break;
  }
  count = Math.min(count, fam.maxK);
  const vals = Array.from({ length: count }, (_, j) => fam.at(j + 1));
  const rest = Array.from({ length: count - 1 }, (_, j) => j + 2);
  const lines = rest
    .map((n) => r`a_{${n}} &= ${fam.tex(String(n))} = ${fmt.num(vals[n - 1])}`)
    .join(r` \\ `);

  return {
    variant: 'primeros-terminos',
    statement: r`Escribe los primeros $${count}$ términos de la sucesión $a_n = ${fam.tex('n')}$, en orden y separados por comas.`,
    answer: ans.set(
      vals.map((v) => v.toExpr()),
      { ordered: true },
    ),
    seconds: 20 * count,
    hints: [
      r`Los términos se numeran desde $n = 1$: calcula $a_1$, luego $a_2$, y así hasta $a_{${count}}$.`,
      fam.note(2),
    ],
    solution: [
      step(
        r`El primer término se obtiene con $n = 1$: sustituye $n$ por $1$ y calcula.`,
        r`a_{1} = ${fam.tex('1')} = ${fmt.num(vals[0])}`,
        { prompt: r`¿Cuánto vale $a_1$?`, answer: numAns(vals[0]) },
      ),
      step(
        r`Repite con $n = 2, 3, \ldots, ${count}$. Cada posición produce un término.`,
        r`\begin{aligned} ${lines} \end{aligned}`,
      ),
      step(r`Escribe los términos en orden, del primero al último.`, listTex(vals)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: sucesión recursiva                                             */
/* -------------------------------------------------------------------------- */

interface RecStep {
  val: Frac;
  math: string;
  expr: string;
}

function recursiva(rng: Rng, level: Level): Problem {
  const kind = rng.pick(
    level === 1 ? ['lineal1'] : level === 2 ? ['lineal', 'indice'] : ['cuadrado', 'dos-pasos', 'lineal'],
  );
  let start = '';
  let relation = '';
  let vals: Frac[] = [];
  let exprs: string[] = [];
  let k = 4;
  let next: (i: number) => RecStep = () => {
    throw new Error('sin definir');
  };

  const build = (): void => {
    vals = [];
    exprs = [];
    if (kind === 'lineal1' || kind === 'lineal') {
      const p = kind === 'lineal1' ? rng.pick([1, 2, 3]) : rng.pick([2, 3, -2]);
      const q = rng.intNZ(-5, 5);
      const a1 = kind === 'lineal1' ? rng.int(1, 5) : rng.intNZ(-3, 4);
      k = level === 1 ? 4 : 5;
      vals = [F(a1)];
      exprs = [`(${a1})`];
      start = r`a_{1} = ${a1}`;
      relation = r`a_{n+1} = ${fmt.terms([[p, 'a_{n}'], [q, '']])}`;
      next = (i) => {
        const prev = vals[i - 2];
        const val = prev.mul(p).add(q);
        return {
          val,
          math: r`a_{${i}} = ${fmt.terms([[p, fmt.paren(prev)], [q, '']])} = ${fmt.num(val)}`,
          expr: `(${p})*${exprs[i - 2]}+(${q})`,
        };
      };
    } else if (kind === 'indice') {
      const c = rng.int(1, 3);
      const a1 = rng.intNZ(-3, 5);
      k = 5;
      vals = [F(a1)];
      exprs = [`(${a1})`];
      start = r`a_{1} = ${a1}`;
      relation = r`a_{n+1} = ${fmt.terms([[1, 'a_{n}'], [c, 'n']])}`;
      next = (i) => {
        const prev = vals[i - 2];
        const val = prev.add(c * (i - 1));
        return {
          val,
          math: r`a_{${i}} = ${fmt.terms([[1, fmt.paren(prev)], [c, String(i - 1)]])} = ${fmt.num(val)}`,
          expr: `${exprs[i - 2]}+${c}*${i - 1}`,
        };
      };
    } else if (kind === 'cuadrado') {
      const a1 = rng.pick([-2, -1, 2, 3]);
      const c = rng.int(1, 3);
      k = 4;
      vals = [F(a1)];
      exprs = [`(${a1})`];
      start = r`a_{1} = ${a1}`;
      relation = r`a_{n+1} = ${fmt.terms([[1, 'a_{n}^{2}'], [-c, '']])}`;
      next = (i) => {
        const prev = vals[i - 2];
        const val = prev.mul(prev).sub(c);
        return {
          val,
          math: r`a_{${i}} = ${fmt.paren(prev)}^{2} - ${c} = ${fmt.num(val)}`,
          expr: `${exprs[i - 2]}^2-${c}`,
        };
      };
    } else {
      const [p, q] = rng.pick([[1, 1], [1, 2], [2, 1], [3, -2]] as const);
      const [a1, a2] = rng.distinctInts(2, 1, 4);
      k = 6;
      vals = [F(a1), F(a2)];
      exprs = [`(${a1})`, `(${a2})`];
      start = r`a_{1} = ${a1},\ a_{2} = ${a2}`;
      relation = r`a_{n+2} = ${fmt.terms([[p, 'a_{n+1}'], [q, 'a_{n}']])}`;
      next = (i) => {
        const x = vals[i - 2];
        const y = vals[i - 3];
        const val = x.mul(p).add(y.mul(q));
        return {
          val,
          math: r`a_{${i}} = ${fmt.terms([[p, fmt.paren(x)], [q, fmt.paren(y)]])} = ${fmt.num(val)}`,
          expr: `(${p})*${exprs[i - 2]}+(${q})*${exprs[i - 3]}`,
        };
      };
    }
  };

  // Genera hasta que los valores sean razonables.
  let steps: SolutionStep[] = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    build();
    steps = [];
    let ok = true;
    const first = kind === 'dos-pasos' ? 3 : 2;
    for (let i = first; i <= k; i++) {
      const s = next(i);
      vals[i - 1] = s.val;
      exprs[i - 1] = `(${s.expr})`;
      if (Math.abs(s.val.toNumber()) > 600) ok = false;
      steps.push(step(r`Calcula $a_{${i}}$ usando el término anterior: sustituye ${kind === 'dos-pasos' ? 'los dos anteriores' : `$a_{${i - 1}}$`} en la regla.`, s.math));
    }
    if (kind === 'cuadrado' && vals[1].equals(vals[0])) ok = false;
    if (ok) break;
  }

  // Pregunta intermedia en el penúltimo cálculo.
  const idx = steps.length - 2 >= 0 ? steps.length - 2 : 0;
  const askPos = (kind === 'dos-pasos' ? 3 : 2) + idx;
  if (steps.length >= 3) {
    steps[idx] = {
      ...steps[idx],
      ask: { prompt: r`¿Cuánto vale $a_{${askPos}}$?`, answer: numAns(vals[askPos - 1]) },
    };
  }
  const answerVal = vals[k - 1];

  return {
    variant: 'recursiva',
    statement: r`Una sucesión cumple $${start}$ y $${relation}$ para todo $n \geq 1$. Calcula $a_{${k}}$.`,
    answer: numAns(answerVal),
    oracle: { kind: 'value', expr: exprs[k - 1] },
    seconds: 25 * k,
    hints: [
      r`La regla te da cada término a partir del anterior: empieza en el dato inicial y avanza un término a la vez hasta llegar a $a_{${k}}$.`,
      r`No hay atajo: para obtener $a_{${k}}$ necesitas calcular todos los términos intermedios.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: término general de un patrón                                   */
/* -------------------------------------------------------------------------- */

const FRACTION_PATTERNS: [number, number, number, number][] = [
  [1, 0, 1, 1],
  [1, 0, 2, 1],
  [1, 1, 1, 2],
  [0, 1, 2, 1],
  [2, -1, 2, 1],
];

function terminoGeneral(rng: Rng, level: Level): Problem {
  const kind = rng.pick(
    level === 1
      ? ['lineal', 'lineal', 'cuadrados']
      : level === 2
        ? ['geometrica', 'potencias', 'alterna', 'lineal']
        : ['racional', 'geometrica-neg', 'alterna-lineal'],
  );
  const count = 4;
  let terms: Frac[] = [];
  let expr = '';
  let steps: SolutionStep[] = [];
  const gen = (f: (n: number) => Frac): void => {
    terms = Array.from({ length: count }, (_, j) => f(j + 1));
  };

  if (kind === 'lineal') {
    const p = level === 1 ? rng.int(2, 6) : rng.intNZ(-6, 6, [1, -1]);
    const q = rng.intNZ(-5, 7);
    gen((n) => F(p * n + q));
    expr = ex.linear(p, q, 'n');
    steps = [
      step(
        r`Resta cada término del anterior. Si la diferencia es siempre la misma, la fórmula es de la forma $a_n = pn + q$, donde $p$ es esa diferencia.`,
        r`${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${p}`,
        { prompt: r`¿Cuánto cambia el término cada vez que avanzas una posición?`, answer: ans.num(p) },
      ),
      step(
        r`Usa el primer término para hallar $q$: sustituye $n = 1$ y $a_1 = ${fmt.num(terms[0])}$ en $a_n = ${fmt.num(p)}n + q$.`,
        r`${fmt.num(terms[0])} = ${fmt.num(p)}(1) + q \;\Rightarrow\; q = ${fmt.num(terms[0])} - ${fmt.paren(p)} = ${q}`,
        { prompt: r`¿Cuánto vale $q$?`, answer: ans.num(q) },
      ),
      step(
        r`La fórmula es $a_n = ${fmt.linear(p, q, 'n')}$. Compruébala con otro término: para $n = 3$ da $${fmt.terms([[p, '3'], [q, '']])} = ${fmt.num(terms[2])}$, que coincide con el tercero.`,
        r`a_{n} = ${fmt.linear(p, q, 'n')}`,
      ),
    ];
  } else if (kind === 'cuadrados') {
    const c = rng.intNZ(-3, 6);
    gen((n) => F(n * n + c));
    expr = ex.terms([[1, 'n^2'], [c, '']]);
    steps = [
      step(
        r`Los términos crecen cada vez más rápido, así que no es una fórmula lineal. Compara con los cuadrados perfectos $1, 4, 9, 16, \ldots$ restando posición por posición.`,
        r`${fmt.num(terms[0])} - 1 = ${c},\quad ${fmt.num(terms[1])} - 4 = ${c},\quad ${fmt.num(terms[2])} - 9 = ${c}`,
        { prompt: r`¿Cuánto hay que sumarle a $n^2$ para obtener cada término?`, answer: ans.num(c) },
      ),
      step(
        r`La diferencia es siempre la misma, así que cada término es el cuadrado de su posición más ese valor.`,
        r`a_{n} = ${fmt.terms([[1, 'n^{2}'], [c, '']])}`,
      ),
    ];
  } else if (kind === 'geometrica' || kind === 'geometrica-neg') {
    const b = kind === 'geometrica' ? rng.pick([2, 3, 4, 5]) : rng.pick([-2, -3, -4]);
    const c = rng.int(1, 5);
    gen((n) => F(c * b ** (n - 1)));
    const base = b < 0 ? `(${b})` : `${b}`;
    expr = c === 1 ? `${base}^(n-1)` : `${c}*${base}^(n-1)`;
    const coefPre = c === 1 ? '' : r`${c} \cdot `;
    const geo = c === 1 ? r`${fmt.paren(b)}^{n-1}` : r`${c} \cdot ${fmt.paren(b)}^{n-1}`;
    steps = [
      step(
        r`Divide cada término entre el anterior. Si el cociente siempre es el mismo, cada término se obtiene multiplicando por ese número.`,
        r`${fmt.num(terms[1])} \div ${fmt.paren(terms[0])} = ${b},\quad ${fmt.num(terms[2])} \div ${fmt.paren(terms[1])} = ${b}`,
        { prompt: r`¿Por cuánto se multiplica cada término para obtener el siguiente?`, answer: ans.num(b) },
      ),
      step(
        r`Empiezas en $${c}$ y multiplicas por $${b}$ una vez para llegar al segundo término, dos veces para el tercero, y así: el término $n$ lleva $n - 1$ multiplicaciones.`,
        r`a_{n} = ${geo}`,
      ),
      step(
        r`Compruébalo: para $n = 2$ da $${coefPre}${fmt.paren(b)} = ${fmt.num(terms[1])}$ y para $n = 3$ da $${coefPre}${fmt.paren(b)}^{2} = ${fmt.num(terms[2])}$.`,
      ),
    ];
  } else if (kind === 'potencias') {
    const b = rng.pick([2, 3]);
    const c = rng.intNZ(-4, 4);
    gen((n) => F(b ** n + c));
    expr = ex.terms([[1, `${b}^n`], [c, '']]);
    const pows = [1, 2, 3, 4].map((n) => b ** n).join(', ');
    steps = [
      step(
        r`Los términos se disparan, como en las potencias de $${b}$: $${pows}, \ldots$ Resta cada una de su término para ver si la diferencia es constante.`,
        r`${fmt.num(terms[0])} - ${b} = ${c},\quad ${fmt.num(terms[1])} - ${b ** 2} = ${c}`,
        { prompt: r`¿Cuánto hay que sumarle a ${`$${b}^n$`} para obtener cada término?`, answer: ans.num(c) },
      ),
      step(r`Como la diferencia es constante, la fórmula es la potencia más esa cantidad.`, r`a_{n} = ${fmt.terms([[1, `${b}^{n}`], [c, '']])}`),
    ];
  } else if (kind === 'alterna') {
    const p = rng.int(1, 4);
    const firstNeg = rng.bool();
    gen((n) => F((firstNeg ? (-1) ** n : (-1) ** (n + 1)) * p * n));
    const sg = firstNeg ? 'n' : 'n+1';
    expr = `(-1)^(${sg})*(${ex.coef(p, 'n')})`;
    steps = [
      step(
        r`Los signos se alternan, así que habrá un factor $(-1)$ elevado a una potencia que cambie de paridad. Ignora los signos y mira el tamaño de los términos.`,
        r`|a_{n}| = ${[1, 2, 3, 4].map((n) => p * n).join(', ')}, \ldots = ${fmt.coef(p, 'n')}`,
        { prompt: r`¿Cuánto vale el valor absoluto del quinto término?`, answer: ans.num(5 * p) },
      ),
      step(
        firstNeg
          ? r`El primer término es negativo y $(-1)^{n}$ vale $-1$ cuando $n$ es impar, así que sirve el exponente $n$.`
          : r`El primer término es positivo, pero $(-1)^{n}$ vale $-1$ cuando $n$ es impar; por eso conviene el exponente $n + 1$, que da $+1$ para $n = 1$.`,
        r`a_{n} = (-1)^{${sg}} \cdot ${fmt.coef(p, 'n')}`,
      ),
    ];
  } else if (kind === 'alterna-lineal') {
    const p = rng.int(2, 3);
    const q = rng.int(1, 3);
    gen((n) => F((-1) ** (n + 1) * (p * n + q)));
    expr = `(-1)^(n+1)*(${ex.linear(p, q, 'n')})`;
    steps = [
      step(
        r`Los signos se alternan. Quita los signos y busca el patrón de los tamaños: crecen siempre lo mismo.`,
        r`|a_{n}| = ${terms.map((t) => t.abs().toNumber()).join(', ')}, \ldots = ${fmt.linear(p, q, 'n')}`,
        { prompt: r`¿Cuánto vale el valor absoluto del quinto término?`, answer: ans.num(5 * p + q) },
      ),
      step(
        r`El primer término es positivo, y $(-1)^{n}$ vale $-1$ cuando $n$ es impar; por eso se usa el exponente $n + 1$, que da $+1$ cuando $n = 1$.`,
        r`a_{n} = (-1)^{n+1}\left(${fmt.linear(p, q, 'n')}\right)`,
      ),
    ];
  } else {
    // racional
    let pat = FRACTION_PATTERNS[0];
    for (let i = 0; i < 40; i++) {
      pat = rng.pick(FRACTION_PATTERNS);
      if ([1, 2, 3, 4, 5].every((n) => irreducible(pat[0] * n + pat[1], pat[2] * n + pat[3]))) break;
    }
    const [p1, q1, p2, q2] = pat;
    gen((n) => F(p1 * n + q1, p2 * n + q2));
    expr = `(${ex.linear(p1, q1, 'n')})/(${ex.linear(p2, q2, 'n')})`;
    const nums = [1, 2, 3, 4].map((n) => p1 * n + q1).join(', ');
    const dens = [1, 2, 3, 4].map((n) => p2 * n + q2).join(', ');
    steps = [
      step(
        r`Mira por separado los numeradores: $${nums}, \ldots$ Siguen un patrón lineal: el numerador del término $n$ es $${fmt.linear(p1, q1, 'n')}$.`,
      ),
      step(
        r`Ahora los denominadores: $${dens}, \ldots$ También son lineales: aumentan $${p2}$ en cada paso y el del término $n$ es $${fmt.linear(p2, q2, 'n')}$.`,
        undefined,
        { prompt: r`¿Qué denominador tendría el quinto término?`, answer: ans.num(5 * p2 + q2) },
      ),
      step(r`Junta ambos patrones en una fracción.`, r`a_{n} = ${fmt.fracRaw(fmt.linear(p1, q1, 'n'), fmt.linear(p2, q2, 'n'))}`),
    ];
  }

  return {
    variant: 'termino-general',
    statement: r`Halla una fórmula para el término general $a_n$ de la sucesión $${listTex(terms)}, \ldots$ (el patrón continúa igual). Escribe $a_n$ en términos de $n$.`,
    answer: ans.expr(expr),
    oracle: { kind: 'equiv', expr },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Fíjate en cómo pasa cada término al siguiente: ¿se les suma siempre lo mismo, se multiplica por lo mismo, se alternan los signos?`,
      r`Propón una fórmula y compruébala con $n = 1$, $n = 2$ y $n = 3$ antes de contestar.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/sucesiones',

  lesson: {
    intro: r`Una **sucesión** es una lista de números en un orden definido: primer término, segundo término, tercero, y así sucesivamente. Se describe con una regla, ya sea una fórmula que da cada término a partir de su posición $n$ (forma explícita) o una que lo obtiene a partir de los términos anteriores (forma recursiva). Saber leer y escribir esas reglas es la base de las series, del interés compuesto y, más adelante, de los límites.`,

    visual: {
      text: r`Cada punto de la primera figura es un término de la sucesión $a_n = 2n - 1$: su posición \azul{$n$} está en el eje horizontal y su valor \rojo{$a_n$} en el vertical. Observa que no hay línea continua, porque solo existen posiciones enteras $1, 2, 3, \ldots$ Los puntos suben de dos en dos: ese patrón se llama \verde{diferencia constante}.

La tabla compara las dos formas de describir otra sucesión. La fórmula explícita $a_n = 3n - 1$ permite saltar directo a cualquier posición; la regla recursiva exige pasar por cada término, sumando \verde{3} cada vez.`,
      figures: [
        {
          figure: graph({
            x: [0, 7],
            y: [0, 13],
            points: [1, 2, 3, 4, 5, 6].map((n) => ({ x: n, y: 2 * n - 1, color: 'rojo' as const, label: String(2 * n - 1) })),
            segments: [1, 2, 3, 4, 5, 6].map((n) => ({ from: [n, 0] as [number, number], to: [n, 2 * n - 1] as [number, number], color: 'azul' as const, dashed: true })),
            xLabel: 'n',
            yLabel: 'a_n',
            alt: 'Seis puntos rojos que representan los términos uno, tres, cinco, siete, nueve y once de la sucesión a de n igual a dos n menos uno, sobre las posiciones uno a seis. Los puntos suben de dos en dos.',
          }),
          caption: r`Posición \azul{$n$} (eje horizontal) y valor \rojo{$a_n$} (eje vertical): $a_n = 2n - 1$ da $1, 3, 5, 7, 9, 11, \ldots$`,
        },
        {
          figure: table({
            headers: [r`Posición $n$`, r`$1$`, r`$2$`, r`$3$`, r`$4$`, r`$5$`],
            rows: [
              [r`Explícita: $a_n = 3n - 1$`, r`$2$`, r`$5$`, r`$8$`, r`$11$`, r`$14$`],
              [r`Recursiva: $a_1 = 2,\ a_{n+1} = a_n + 3$`, r`$2$`, r`$2 + 3 = 5$`, r`$5 + 3 = 8$`, r`$8 + 3 = 11$`, r`$11 + 3 = 14$`],
            ],
            alt: 'Tabla con las posiciones uno a cinco. La fila explícita da dos, cinco, ocho, once y catorce directamente. La fila recursiva llega a los mismos valores sumando tres al término anterior.',
          }),
          caption: r`Las dos reglas generan la misma lista $2, 5, 8, 11, 14, \ldots$ por caminos distintos.`,
        },
      ],
    },

    auditory: {
      script:
        'Una sucesión es una lista ordenada de números, como las casas de una calle: cada casa tiene su número de puerta y algo adentro. ' +
        'El número de puerta es la posición: primero, segundo, tercero. Lo que hay adentro es el término. ' +
        'Para describir toda la lista hay dos caminos. El primero es una fórmula directa: tú le dices la posición, por ejemplo la diez, y la fórmula te entrega el término sin pasar por los anteriores. ' +
        'El segundo camino es una regla de recurrencia: te dice con qué término empiezas y cómo pasar de uno al siguiente, por ejemplo, empieza en dos y suma tres cada vez. Con esa regla tienes que ir paso a paso. ' +
        'Para encontrar la fórmula de un patrón, primero observa cómo cambian los números. ¿Se suma siempre lo mismo? ¿Se multiplica siempre por lo mismo? ¿Se alternan los signos? ' +
        'Y al final, prueba tu fórmula con los primeros términos: si no los reproduce, vuelve a mirar el patrón.',
      mnemonic: 'Explícita: voy directo a la posición. Recursiva: camino de término en término.',
      selfTalk: '¿Qué ventaja tiene una fórmula explícita sobre una regla recursiva cuando quieres el término número cien?',
    },

    reading: {
      text: r`**Definición.** Una sucesión es una función cuyo dominio es el conjunto de los enteros positivos $\{1, 2, 3, \ldots\}$. Su valor en $n$ se escribe $a_n$ y se llama **término $n$-ésimo**; la sucesión completa se denota $a_1, a_2, a_3, \ldots$ o $\{a_n\}$.

**Formas de definirla.**

- *Explícita*: una fórmula $a_n = f(n)$. Para obtener $a_k$ se sustituye $n = k$.
- *Recursiva*: se dan el o los primeros términos y una regla que expresa $a_{n+1}$ (o $a_{n+2}$) con los anteriores. Para llegar a $a_k$ hay que calcular todos los términos intermedios.

**Procedimiento para hallar el término general de un patrón.**

1. Calcula las diferencias entre términos consecutivos y sus cocientes.
2. Si la diferencia es constante $d$, la fórmula es lineal: $a_n = dn + q$.
3. Si el cociente es constante $r$, la fórmula es $a_n = a_1 \cdot r^{n-1}$.
4. Si los signos se alternan, multiplica por $(-1)^n$ o por $(-1)^{n+1}$, según el signo del primer término.
5. Comprueba la fórmula con los primeros términos.

**Notas.**

- Los términos se numeran desde $n = 1$ (salvo que se indique otro inicio).
- $(-1)^n = 1$ si $n$ es par y $-1$ si $n$ es impar.
- Un número finito de términos no determina de forma única la sucesión; por convención se elige el patrón más sencillo.`,
      terms: [
        { term: 'Sucesión', def: r`Lista ordenada de números $a_1, a_2, a_3, \ldots$ indexada por los enteros positivos.` },
        { term: 'Término general', def: r`Fórmula $a_n$ que da cualquier término en función de su posición $n$.` },
        { term: 'Recurrencia', def: r`Regla que obtiene un término a partir de los anteriores, junto con los términos iniciales.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa el deslizador para fijar $a$ y $b$ en la sucesión $a_n = an^2 + b$ y **predice** antes de mirar: ¿qué forma tendrán los cinco puntos? Luego haz estas tres pruebas: 1) deja $a = 0$ y observa qué le pasa a la lista, 2) busca valores de $a$ y $b$ para que $a_1 = 4$ y $a_3 = 12$, 3) pon $a$ negativo y describe qué pasa con los términos al avanzar. Después escribe en papel los cinco términos de una sucesión que tú inventes con una fórmula explícita y comprueba cada uno.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -1, max: 1, step: 0.5, value: 0.5 },
          { name: 'b', label: 'b', min: -5, max: 5, step: 1, value: 1 },
        ],
        graph: graph({
          x: [0, 6],
          y: [-32, 32],
          points: [1, 2, 3, 4, 5].map((n) => ({ x: n, y: `a*${n * n}+b`, color: 'rojo' as const })),
          segments: [1, 2, 3, 4, 5].map((n) => ({ from: [n, 0] as [number, string | number], to: [n, `a*${n * n}+b`] as [number, string | number], color: 'azul' as const, dashed: true })),
          xLabel: 'n',
          yLabel: 'a_n',
          alt: 'Cinco puntos rojos sobre las posiciones uno a cinco, cuya altura es a por n al cuadrado más b; cada punto tiene un segmento punteado azul hasta el eje horizontal.',
        }),
        readouts: [
          { label: r`$a_1$`, expr: 'a+b', decimals: 1 },
          { label: r`$a_3$`, expr: '9a+b', decimals: 1 },
          { label: r`$a_5$`, expr: '25a+b', decimals: 1 },
        ],
        prompt: r`Cada punto \rojo{rojo} es un término $a_n = an^2 + b$. Mueve $a$ y $b$ y observa cómo cambian los cinco primeros términos.`,
      },
    },

    formulas: [
      r`a_n = f(n) \quad (\text{forma explícita})`,
      r`a_1 = c,\quad a_{n+1} = g(a_n) \quad (\text{forma recursiva})`,
      r`(-1)^n = \begin{cases} 1 & n \text{ par} \\ -1 & n \text{ impar} \end{cases}`,
    ],

    mistakes: [
      {
        wrong: r`Con $a_n = (-1)^n n$: $a_1 = 1$`,
        right: r`$a_1 = (-1)^1 \cdot 1 = -1$`,
        why: r`El signo de $(-1)^n$ depende de la paridad del exponente: negativo si $n$ es impar. Calcula siempre el signo con el valor de $n$ antes de multiplicar.`,
      },
      {
        wrong: r`Con $a_1 = 2$ y $a_{n+1} = 3a_n - 1$: $a_3 = 3 \cdot 3 - 1 = 8$`,
        right: r`$a_2 = 3 \cdot 2 - 1 = 5$ y $a_3 = 3 \cdot 5 - 1 = 14$`,
        why: r`En una recurrencia la regla usa el valor del término anterior, no su posición. Calcula los términos en orden y sustituye el valor que acabas de obtener.`,
      },
      {
        wrong: r`Para $5, 8, 11, 14$ escribir $a_n = 3n$`,
        right: r`$a_n = 3n + 2$`,
        why: r`Se vio que los términos suben de $3$ en $3$, pero no se comprobó la fórmula. Con $a_n = 3n$ el primer término sería $3$, no $5$. Siempre verifica con $n = 1$.`,
      },
    ],

    realWorld: r`El saldo de una cuenta con interés, la cantidad de personas con un virus semana tras semana y las cuotas de un préstamo son sucesiones: cada valor depende del anterior o de la posición en el tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'primeros-terminos':
        return primerosTerminos(rng, level);
      case 'recursiva':
        return recursiva(rng, level);
      case 'termino-general':
        return terminoGeneral(rng, level);
      default:
        return terminoExplicito(rng, level);
    }
  },
});
