/**
 * Operaciones con radicales: sumar, restar y multiplicar expresiones con radicales, simplificando el resultado.
 */
import { defineTopic, r, ans, step, fmt, graph, table, simplifySqrt, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { SQFREE, mulSum, sumE, sumFrom, sumL, termsOf, type Term } from './_exponentes-b';

const VARIANTS = ['suma-resta', 'producto', 'distributiva', 'binomios'] as const;
type Variant = (typeof VARIANTS)[number];

/** Coeficiente como texto delante de un radical: 1 → '', -1 → '-'. */
function lead(c: number): string {
  return c === 1 ? '' : c === -1 ? '-' : `${c}`;
}

/** Suma de coeficientes enteros, p. ej. `6 - 4 + 1`. */
function coefSum(cs: number[]): string {
  return fmt.terms(cs.map((c) => [c, ''] as [number, string]));
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: sumas y restas                                                 */
/* -------------------------------------------------------------------------- */

interface Raw {
  a: number; // coeficiente original
  k: number; // lo que sale de la raíz
  s: number; // radicando libre de cuadrados
}

function sumaResta(rng: Rng, level: Level): Problem {
  let items: Raw[] = [];
  let result: Term[] = [];
  for (let i = 0; i < 400; i++) {
    const nRads = level === 3 ? 2 : 1;
    const nTerms = level === 1 ? 2 : level === 2 ? rng.int(2, 3) : rng.int(3, 4);
    const rads = rng.pickN(SQFREE.filter((x) => x <= 7), nRads);
    const maxK = level === 1 ? 1 : level === 2 ? 4 : 5;
    const maxA = level === 1 ? 9 : 5;
    items = [];
    for (let j = 0; j < nTerms; j++) {
      const s = j < nRads ? rads[j]! : rng.pick(rads);
      const k = rng.int(1, maxK);
      const a = (j === 0 ? 1 : rng.sign()) * rng.int(1, maxA);
      items.push({ a, k, s });
    }
    if (items.some((it) => it.k * it.k * it.s > 200)) continue;
    if (level >= 2 && !items.some((it) => it.k > 1)) continue;
    if (level >= 2 && items.every((it) => it.k > 1)) continue;
    items = rng.shuffle(items);
    // Que el primer término sea positivo para que el enunciado empiece sin signo.
    if (items[0]!.a < 0) {
      const pos = items.findIndex((it) => it.a > 0);
      if (pos < 0) continue;
      [items[0], items[pos]] = [items[pos]!, items[0]!];
    }
    result = termsOf(sumFrom(items.map((it) => [it.a * it.k, it.s * 1] as Term)));
    if (result.length !== nRads) continue;
    break;
  }

  const shown: Term[] = items.map((it) => [it.a, it.k * it.k * it.s]);
  const expr = sumL(shown);
  const radsInPlay = [...new Set(items.map((it) => it.s))].sort((x, y) => x - y);
  const needSimplify = items.some((it) => it.k > 1);

  const solution: SolutionStep[] = [];
  if (needSimplify) {
    const lines = items.map((it) => {
      const n = it.k * it.k * it.s;
      return it.k === 1
        ? r`${lead(it.a)}\sqrt{${n}} &= ${lead(it.a)}\sqrt{${n}}`
        : r`${lead(it.a)}\sqrt{${n}} &= ${lead(it.a)}\sqrt{${it.k * it.k}\cdot ${it.s}} = ${lead(it.a * it.k)}\sqrt{${it.s}}`;
    });
    const first = items.find((it) => it.k > 1)!;
    solution.push(
      step(
        r`Antes de combinar, simplifica cada radical: así descubrirás cuáles son **semejantes** (tienen el mismo radicando).`,
        r`\begin{aligned} ${lines.join(r` \\ `)} \end{aligned}`,
        {
          prompt: r`Al simplificar $${lead(first.a)}\sqrt{${first.k * first.k * first.s}}$, ¿qué coeficiente queda delante de $\sqrt{${first.s}}$?`,
          answer: ans.num(first.a * first.k),
        },
      ),
    );
  }
  const groups = radsInPlay.map((s) => ({ s, cs: items.filter((it) => it.s === s).map((it) => it.a * it.k) }));
  const groupMath = groups
    .map((g, i) => {
      const single = g.cs.length === 1;
      const c0 = g.cs[0]!;
      const body = single ? r`${lead(Math.abs(c0))}\sqrt{${g.s}}` : r`(${coefSum(g.cs)})\sqrt{${g.s}}`;
      if (i === 0) return single && c0 < 0 ? `-${body}` : body;
      return single && c0 < 0 ? ` - ${body}` : ` + ${body}`;
    })
    .join('');
  const g0 = groups[0]!;
  solution.push(
    step(
      groups.length === 1
        ? r`${needSimplify ? 'Ahora todos' : 'Todos'} los radicales tienen el mismo radicando, $\sqrt{${g0.s}}$. Se combinan como términos semejantes: se suman los coeficientes y el radical se queda igual.`
        : r`Agrupa los radicales semejantes (mismo radicando) y suma sus coeficientes; los radicales con radicando distinto no se pueden combinar.`,
      groupMath,
      {
        prompt: r`¿Cuánto da la suma de los coeficientes de $\sqrt{${g0.s}}$?`,
        answer: ans.num(g0.cs.reduce((x, y) => x + y, 0)),
      },
    ),
  );
  solution.push(step(r`Efectúa las operaciones con los coeficientes. Este es el resultado final.`, sumL(result)));

  return {
    variant: 'suma-resta',
    statement: r`Simplifica y combina: $${expr}$.`,
    answer: ans.exact(sumE(result)),
    oracle: { kind: 'value', expr: sumE(shown) },
    seconds: level === 1 ? 45 : level === 2 ? 90 : 150,
    hints: [
      needSimplify
        ? r`Simplifica primero cada raíz: busca el cuadrado perfecto más grande dentro de cada radicando.`
        : r`Los dos radicales tienen el mismo radicando: trátalos como términos semejantes.`,
      r`Solo se pueden sumar o restar los radicales con el **mismo radicando**; se suman los coeficientes y el radical no cambia.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: productos de radicales                                         */
/* -------------------------------------------------------------------------- */

function producto(rng: Rng, level: Level): Problem {
  let a = 1, b = 1, m = 2, n = 3;
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      m = rng.int(2, 9);
      n = rng.int(2, 9);
    } else if (level === 2) {
      a = rng.int(2, 5);
      b = rng.int(2, 5);
      m = rng.pick([2, 3, 5, 6, 7, 10]);
      n = rng.pick([2, 3, 5, 6, 7, 10]);
    } else {
      a = rng.intNZ(-6, 6, [1, -1]);
      b = rng.intNZ(-6, 6, [1, -1]);
      m = rng.int(2, 18);
      n = rng.int(2, 18);
    }
    const sq = (x: number) => Number.isInteger(Math.sqrt(x));
    if (m === n || sq(m) || sq(n)) continue;
    if (level === 3 && a * b < 0 && rng.bool(0.4)) continue;
    break;
  }
  const { coef, radicand } = simplifySqrt(m * n);
  const total = a * b * coef;
  const answerExpr = sumE([[total, radicand]]);
  const f1 = level === 1 ? r`\sqrt{${m}}` : sumL([[a, m]]);
  const f2 = level === 1 ? r`\sqrt{${n}}` : sumL([[b, n]]);
  const statement =
    level === 1
      ? r`Multiplica y simplifica: $${f1}\cdot ${f2}$.`
      : r`Multiplica y simplifica: $(${f1})(${f2})$.`;
  const ab = a * b;

  const solution: SolutionStep[] = [
    step(
      level === 1
        ? r`Multiplica los radicandos bajo una sola raíz: $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$.`
        : r`Multiplica coeficientes con coeficientes y radicandos con radicandos: $(a\sqrt{m})(b\sqrt{n}) = ab\sqrt{mn}$.`,
      level === 1
        ? r`\sqrt{${m}}\cdot\sqrt{${n}} = \sqrt{${m}\cdot ${n}} = \sqrt{${m * n}}`
        : r`(${f1})(${f2}) = (${fmt.paren(a)}\cdot ${fmt.paren(b)})\sqrt{${m}\cdot ${n}} = ${lead(ab)}\sqrt{${m * n}}`,
      { prompt: r`¿Cuánto vale $${m}\cdot ${n}$?`, answer: ans.num(m * n) },
    ),
  ];
  if (coef > 1) {
    solution.push(
      step(
        r`Simplifica el radical: el mayor cuadrado perfecto que divide a $${m * n}$ es $${coef * coef}$.`,
        radicand === 1
          ? r`\sqrt{${m * n}} = ${coef}`
          : r`\sqrt{${m * n}} = \sqrt{${coef * coef}\cdot ${(m * n) / (coef * coef)}} = ${coef}\sqrt{${radicand}}`,
      ),
    );
  } else {
    solution.push(step(r`Revisa si el radical se puede simplificar: $${m * n}$ no tiene ningún factor que sea cuadrado perfecto, así que ya está simplificado.`));
  }
  if (ab !== 1) {
    solution.push(
      step(
        coef === 1
          ? r`Escribe el coeficiente $${ab}$ delante del radical.`
          : r`Multiplica el número que quedó fuera de la raíz por el coeficiente $${ab}$.`,
        coef === 1
          ? r`${sumL([[total, radicand]])}`
          : r`${fmt.paren(ab)}\cdot ${coef}${radicand === 1 ? '' : r`\sqrt{${radicand}}`} = ${sumL([[total, radicand]])}`,
      ),
    );
  }

  return {
    variant: 'producto',
    statement,
    answer: ans.exact(answerExpr),
    oracle: { kind: 'value', expr: `(${sumE([[a, m]])})*(${sumE([[b, n]])})` },
    seconds: level === 3 ? 100 : 60,
    hints: [
      r`Usa $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$ y multiplica por separado los números que están fuera de las raíces.`,
      r`Después de multiplicar, revisa si dentro de la raíz hay un cuadrado perfecto que puedas sacar.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: propiedad distributiva                                         */
/* -------------------------------------------------------------------------- */

function distributiva(rng: Rng, level: Level): Problem {
  let f1: Term = [1, 2];
  let f2: Term[] = [[1, 1], [1, 2]];
  let result: Term[] = [];
  for (let i = 0; i < 300; i++) {
    const m = rng.pick([2, 3, 5, 6, 7]);
    if (level === 1) {
      f1 = [1, m];
      const t2: Term = rng.bool(0.5) ? [rng.sign(), m] : [rng.sign(), rng.pick([2, 3, 5, 7].filter((x) => x !== m))];
      f2 = [[rng.intNZ(-6, 6, [1, -1]), 1], t2];
    } else if (level === 2) {
      f1 = [rng.int(2, 4), m];
      const n = rng.pick(SQFREE.filter((x) => x !== m && x <= 10));
      f2 = [[rng.intNZ(-6, 6), 1], [rng.intNZ(-3, 3), n]];
    } else {
      f1 = [rng.int(1, 4), m];
      const [r1, r2] = rng.pickN(SQFREE.filter((x) => x <= 10), 2);
      f2 = [[rng.intNZ(-4, 4), r1!], [rng.intNZ(-4, 4), r2!]];
    }
    const prod = mulSum(sumFrom([f1]), sumFrom(f2));
    result = termsOf(prod);
    if (result.length === 0) continue;
    // Debe haber al menos un radical que simplificar o combinar, salvo en el nivel 1.
    break;
  }
  const out = sumL([f1]);
  const inner = sumL(f2);
  const raw: Term[] = f2.map(([c, s]) => [f1[0] * c, f1[1] * s] as Term);
  const rawL = sumL(raw);
  const distribL = f2.map(([c, s]) => r`(${out})(${sumL([[c, s]])})`).join(' + ');
  const finalL = sumL(result);

  const solution: SolutionStep[] = [
    step(r`Reparte el radical de fuera sobre cada término del paréntesis (propiedad distributiva).`, distribL),
    step(
      r`Multiplica en cada término los coeficientes entre sí y los radicandos entre sí: $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$. Un radical por un número entero se queda como está.`,
      rawL,
      {
        prompt:
          f1[0] === 1
            ? r`¿Qué coeficiente queda delante del radical en el primer término?`
            : r`¿Cuánto vale $${f1[0]}\cdot ${fmt.paren(f2[0]![0])}$, el coeficiente del primer término?`,
        answer: ans.num(f1[0] * f2[0]![0]),
      },
    ),
  ];
  if (rawL !== finalL) {
    solution.push(
      step(
        r`Simplifica cada radical (saca los cuadrados perfectos) y combina los que sean semejantes.`,
        r`${rawL} = ${finalL}`,
      ),
    );
  }

  return {
    variant: 'distributiva',
    statement: r`Multiplica y simplifica: $${out}\left(${inner}\right)$.`,
    answer: ans.exact(sumE(result)),
    oracle: { kind: 'value', expr: `(${sumE([f1])})*(${sumE(f2)})` },
    seconds: level === 3 ? 150 : 90,
    hints: [
      r`Multiplica el radical de fuera por **cada** término del paréntesis.`,
      r`Recuerda que $\sqrt{a}\cdot\sqrt{a} = a$ y que $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$; al final simplifica.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: productos de binomios con radicales                            */
/* -------------------------------------------------------------------------- */

function binomios(rng: Rng, level: Level): Problem {
  type Kind = 'conjugados' | 'cuadrado' | 'general' | 'dos-radicales';
  const kind: Kind =
    level === 1 ? rng.pick<Kind>(['conjugados', 'cuadrado']) : level === 2 ? 'general' : rng.pick<Kind>(['dos-radicales', 'general']);
  let a = 2, b = 1, c = 1, d = 1, m = 2, n = 3;
  let result: Term[] = [];
  let f1: Term[] = [];
  let f2: Term[] = [];
  for (let i = 0; i < 400; i++) {
    m = rng.pick([2, 3, 5, 6, 7]);
    n = rng.pick([2, 3, 5, 7].filter((x) => x !== m && gcd(x, m) === 1));
    a = rng.intNZ(-6, 6);
    c = rng.intNZ(-6, 6);
    b = rng.intNZ(level === 1 ? 1 : -3, 3);
    d = rng.intNZ(-3, 3);
    if (level === 1) {
      b = 1;
      a = rng.int(2, 7);
    }
    if (kind === 'conjugados') {
      f1 = [[a, 1], [b, m]];
      f2 = [[a, 1], [-b, m]];
    } else if (kind === 'cuadrado') {
      f1 = [[a, 1], [b, m]];
      f2 = [[a, 1], [b, m]];
    } else if (kind === 'general') {
      f1 = [[a, 1], [b, m]];
      f2 = level === 2 ? [[c, 1], [d, m]] : [[c, 1], [d, n]];
    } else {
      f1 = [[b, m], [d, n]];
      f2 = [[rng.intNZ(-3, 3), m], [rng.intNZ(-3, 3), n]];
    }
    result = termsOf(mulSum(sumFrom(f1), sumFrom(f2)));
    const want = kind === 'conjugados' ? 1 : kind === 'cuadrado' ? 2 : kind === 'general' && level === 2 ? 2 : kind === 'general' ? 4 : 3;
    if (result.length < want) continue;
    if (kind === 'general' && level === 2 && f1[1]![0] === 0) continue;
    break;
  }
  const L1 = sumL(f1);
  const L2 = sumL(f2);
  const statement =
    kind === 'cuadrado'
      ? r`Desarrolla y simplifica: $\left(${L1}\right)^{2}$.`
      : r`Desarrolla y simplifica: $\left(${L1}\right)\left(${L2}\right)$.`;
  const finalL = sumL(result);
  const solution: SolutionStep[] = [];

  if (kind === 'conjugados' || kind === 'cuadrado') {
    const A = f1[0]![0];
    const B = f1[1]!;
    const Bsq = B[0] * B[0] * B[1];
    const bL = sumL([[B[0], B[1]]]);
    if (kind === 'conjugados') {
      solution.push(
        step(
          r`Son dos binomios **conjugados** (los mismos términos, con signo distinto en el medio), así que se aplica $(A + B)(A - B) = A^{2} - B^{2}$ con $A = ${A}$ y $B = ${bL}$.`,
          r`\left(${L1}\right)\left(${L2}\right) = ${A}^{2} - \left(${bL}\right)^{2}`,
        ),
        step(
          r`Eleva al cuadrado. Al elevar un radical al cuadrado desaparece la raíz: $\left(\sqrt{m}\right)^{2} = m$.`,
          r`${A * A} - ${Bsq}`,
          { prompt: r`¿Cuánto vale $\left(${bL}\right)^{2}$?`, answer: ans.num(Bsq) },
        ),
        step(r`Resta. El resultado es un número entero: los radicales se cancelaron.`, r`${A * A} - ${fmt.paren(Bsq)} = ${A * A - Bsq}`),
      );
    } else {
      const cross = 2 * A * B[0];
      solution.push(
        step(
          r`Usa el cuadrado de un binomio: $(A + B)^{2} = A^{2} + 2AB + B^{2}$, con $A = ${A}$ y $B = ${bL}$.`,
          r`\left(${L1}\right)^{2} = ${A}^{2} + 2\cdot ${A}\cdot\left(${bL}\right) + \left(${bL}\right)^{2}`,
        ),
        step(
          r`Calcula cada término. El último desaparece la raíz porque $\left(\sqrt{m}\right)^{2} = m$.`,
          sumL([[A * A, 1], [cross, B[1]], [Bsq, 1]]),
          { prompt: r`¿Cuánto vale $\left(${bL}\right)^{2}$?`, answer: ans.num(Bsq) },
        ),
        step(r`Suma los términos sin radical; el término con raíz se queda aparte porque no es semejante a un número.`, finalL),
      );
    }
  } else {
    // Distribución completa (PEIU / FOIL)
    const raw: Term[] = [];
    for (const [c1, s1] of f1) for (const [c2, s2] of f2) raw.push([c1 * c2, s1 * s2]);
    const rawL = sumL(raw);
    const first = f1[0]!;
    const second = f2[0]!;
    solution.push(
      step(
        r`Multiplica cada término del primer paréntesis por cada término del segundo (los cuatro productos).`,
        f1.flatMap((t1) => f2.map((t2) => r`(${sumL([t1])})(${sumL([t2])})`)).join(' + '),
      ),
      step(
        r`Efectúa cada producto: coeficientes con coeficientes y radicandos con radicandos. Cuando un radical se multiplica por sí mismo, desaparece: $\sqrt{m}\cdot\sqrt{m} = m$.`,
        rawL,
        {
          prompt: r`¿Cuánto vale el primer producto, $(${sumL([first])})(${sumL([second])})$?`,
          answer: ans.exact(sumE([[first[0] * second[0], first[1] * second[1]]])),
        },
      ),
      raw.every(([, q]) => simplifySqrt(q).coef === 1) && raw.length === result.length
        ? step(
            r`Ningún radical se puede simplificar ni combinar con otro (los radicandos son distintos y no tienen cuadrados perfectos). Escribe el resultado ordenado: primero el número y luego los radicales.`,
            finalL,
          )
        : step(
            r`Simplifica los radicales (saca los cuadrados perfectos) y combina los términos semejantes.`,
            r`${rawL} = ${finalL}`,
          ),
    );
  }

  return {
    variant: 'binomios',
    statement,
    answer: ans.exact(sumE(result)),
    oracle: {
      kind: 'value',
      expr: kind === 'cuadrado' ? `(${sumE(f1)})^2` : `(${sumE(f1)})*(${sumE(f2)})`,
    },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 170,
    hints: [
      kind === 'conjugados'
        ? r`Fíjate en la forma $(A + B)(A - B)$: hay un atajo que elimina el término del medio.`
        : kind === 'cuadrado'
          ? r`Recuerda que $(A + B)^{2} = A^{2} + 2AB + B^{2}$. No es solo $A^{2} + B^{2}$.`
          : r`Multiplica cada término del primer paréntesis por cada uno del segundo; son cuatro productos.`,
      r`Al multiplicar un radical por sí mismo la raíz desaparece: $\sqrt{m}\cdot\sqrt{m} = m$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/operaciones-radicales',

  lesson: {
    intro: r`Los radicales se combinan con reglas parecidas a las del álgebra. **Sumar y restar** solo es posible entre radicales semejantes (con el mismo radicando), igual que $3x + 2x = 5x$; **multiplicar** es más libre, porque $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$. En ambos casos conviene simplificar al final, y muchas veces antes, para descubrir qué radicales son semejantes.`,

    visual: {
      text: r`En la primera figura, la «regla» es $\sqrt{2}$. El segmento \azul{azul} mide $3$ reglas y el \naranja{naranja} mide $2$ reglas; puestos uno tras otro miden \verde{$5$ reglas}, es decir $3\sqrt{2} + 2\sqrt{2} = 5\sqrt{2}$. Se suman los coeficientes y la regla (el radical) no cambia. Eso solo funciona cuando ambos usan la **misma** regla: no se puede medir con una sola regla un segmento de $\sqrt{2}$ y otro de $\sqrt{3}$.

En la segunda figura aparece la multiplicación: un rectángulo de lados \azul{$\sqrt{2}$} y \verde{$\sqrt{3}$} tiene área \rojo{$\sqrt{2}\cdot\sqrt{3} = \sqrt{6}$}. Al multiplicar, los radicandos se multiplican. La tabla resume cuándo se puede combinar: a veces hay que simplificar primero para descubrir que dos radicales son semejantes.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [0, 4],
            axes: false,
            grid: false,
            segments: [
              { from: [0, 3], to: ['3*sqrt(2)', 3], color: 'azul', label: r`3\sqrt{2}` },
              { from: ['3*sqrt(2)', 3], to: ['5*sqrt(2)', 3], color: 'naranja', label: r`2\sqrt{2}` },
              { from: [0, 1], to: ['5*sqrt(2)', 1], color: 'verde', label: r`5\sqrt{2}` },
            ],
            points: [
              { x: 0, y: 3, color: 'azul' },
              { x: '3*sqrt(2)', y: 3, color: 'naranja' },
              { x: '5*sqrt(2)', y: 3, color: 'naranja' },
              { x: 0, y: 1, color: 'verde' },
              { x: '5*sqrt(2)', y: 1, color: 'verde' },
            ],
            alt: `Arriba, un segmento azul de longitud tres veces raíz de dos seguido de uno naranja de dos veces raíz de dos. Abajo, un solo segmento verde de longitud cinco veces raíz de dos, igual a la suma de los dos de arriba.`,
          }),
          caption: r`\azul{$3\sqrt{2}$} + \naranja{$2\sqrt{2}$} = \verde{$5\sqrt{2}$}: se suman los coeficientes, el radical se queda.`,
        },
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 3],
            equalAspect: true,
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: ['sqrt(2)', 0], color: 'azul', label: r`\sqrt{2}` },
              { from: ['sqrt(2)', 0], to: ['sqrt(2)', 'sqrt(3)'], color: 'gris' },
              { from: ['sqrt(2)', 'sqrt(3)'], to: [0, 'sqrt(3)'], color: 'gris' },
              { from: [0, 'sqrt(3)'], to: [0, 0], color: 'verde', label: r`\sqrt{3}` },
            ],
            labels: [{ x: 0.7, y: 0.87, text: r`\sqrt{2}\cdot\sqrt{3} = \sqrt{6}`, color: 'rojo' }],
            alt: `Rectángulo cuyo lado horizontal azul mide raíz de dos y cuyo lado vertical verde mide raíz de tres; dentro se lee que su área es raíz de dos por raíz de tres, igual a raíz de seis.`,
          }),
          caption: r`El área de un rectángulo \azul{$\sqrt{2}$} por \verde{$\sqrt{3}$} es \rojo{$\sqrt{6}$}.`,
        },
        {
          figure: table({
            headers: [r`Expresión`, r`¿Se combina?`, r`Resultado`],
            rows: [
              [r`$3\sqrt{2} + 5\sqrt{2}$`, r`Sí: mismo radicando`, r`$8\sqrt{2}$`],
              [r`$\sqrt{12} + \sqrt{27}$`, r`Sí, tras simplificar: $2\sqrt{3} + 3\sqrt{3}$`, r`$5\sqrt{3}$`],
              [r`$\sqrt{2} + \sqrt{3}$`, r`No: radicandos distintos`, r`Se queda $\sqrt{2} + \sqrt{3}$`],
            ],
            alt: `Tabla con tres sumas de radicales: la primera ya tiene el mismo radicando, la segunda se combina después de simplificar y la tercera no se puede combinar.`,
          }),
          caption: r`Primero simplifica; después, combina solo los radicales con el mismo radicando.`,
        },
      ],
    },

    auditory: {
      script:
        'Sumar radicales se parece a sumar objetos del mismo tipo. Tres raíces de dos más dos raíces de dos son cinco raíces de dos, igual que tres manzanas más dos manzanas son cinco manzanas. ' +
        'Pero una raíz de dos más una raíz de tres no se puede juntar, igual que una manzana y una naranja no forman un solo tipo de fruta. Hay que tener el mismo radicando. ' +
        'A veces parece que no se puede, pero sí: la raíz de doce y la raíz de veintisiete se ven distintas. Si las simplificas, la primera es dos raíces de tres y la segunda es tres raíces de tres. Ahora sí son del mismo tipo, y suman cinco raíces de tres. ' +
        'Multiplicar es más fácil: raíz de a por raíz de b es raíz de a por b. Por ejemplo, raíz de seis por raíz de tres es raíz de dieciocho, que se simplifica a tres raíces de dos. ' +
        'Y una raíz multiplicada por sí misma pierde la raíz: raíz de cinco por raíz de cinco es cinco.',
      mnemonic: 'Para sumar, mismo radicando; para multiplicar, junta los radicandos.',
      selfTalk: 'Explica con tus palabras por qué raíz de doce más raíz de tres sí se puede sumar, pero raíz de dos más raíz de tres no.',
    },

    reading: {
      text: r`**Radicales semejantes.** Dos radicales $a\sqrt{s}$ y $b\sqrt{s}$ son semejantes si tienen el mismo índice y el mismo radicando. Se suman y restan como términos semejantes:

$$a\sqrt{s} \pm b\sqrt{s} = (a \pm b)\sqrt{s}.$$

**Procedimiento para sumar o restar.**

1. Simplifica cada radical (saca los cuadrados perfectos del radicando).
2. Agrupa los radicales semejantes.
3. Suma o resta los coeficientes de cada grupo; el radical no cambia.
4. Los radicales con radicando distinto se dejan indicados.

**Multiplicación.** Para $a, b \ge 0$: $\sqrt{a}\cdot\sqrt{b} = \sqrt{ab}$ y $\left(\sqrt{a}\right)^{2} = a$. Con coeficientes: $(p\sqrt{m})(q\sqrt{n}) = pq\sqrt{mn}$, y después se simplifica $\sqrt{mn}$.

**Binomios.** Se multiplica cada término del primero por cada término del segundo y se combinan los términos semejantes. Las identidades usuales siguen valiendo:

$$(A + B)(A - B) = A^{2} - B^{2}, \qquad (A + B)^{2} = A^{2} + 2AB + B^{2}.$$

En particular, $\left(a + b\sqrt{m}\right)\left(a - b\sqrt{m}\right) = a^{2} - b^{2}m$ es un número entero.

**Notas.**

- $\sqrt{a + b} \neq \sqrt{a} + \sqrt{b}$ en general, y $\sqrt{a} + \sqrt{b}$ no se puede reducir a un solo radical.
- Un resultado está simplificado cuando no hay radicandos con factores cuadrados ni radicales semejantes sin combinar.`,
      terms: [
        { term: 'Radicales semejantes', def: r`Radicales con el mismo índice y el mismo radicando, como $3\sqrt{5}$ y $-\sqrt{5}$.` },
        { term: 'Conjugados', def: r`Binomios que solo difieren en el signo del término central: $A + B$ y $A - B$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$: son cuántas «reglas» $\sqrt{2}$ mide cada segmento. **Predice** la longitud del segmento verde antes de mirar la lectura. Después, con una calculadora, comprueba que $\sqrt{8} + \sqrt{18}$ vale lo mismo que $5\sqrt{2}$ (primero simplifica $\sqrt{8}$ y $\sqrt{18}$ para ver cuántas reglas son cada una) y que, en cambio, $\sqrt{2} + \sqrt{3}$ **no** vale $\sqrt{5}$. Anota un caso en que la suma de dos radicales distintos no sea un solo radical.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 5, step: 1, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 5, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-1, 15],
          y: [0, 4],
          axes: false,
          grid: false,
          segments: [
            { from: [0, 3], to: ['a*sqrt(2)', 3], color: 'azul', label: r`a\sqrt{2}` },
            { from: ['a*sqrt(2)', 3], to: ['(a+b)*sqrt(2)', 3], color: 'naranja', label: r`b\sqrt{2}` },
            { from: [0, 1], to: ['(a+b)*sqrt(2)', 1], color: 'verde', label: r`(a+b)\sqrt{2}` },
          ],
          points: [
            { x: 0, y: 3, color: 'azul' },
            { x: 'a*sqrt(2)', y: 3, color: 'naranja' },
            { x: '(a+b)*sqrt(2)', y: 3, color: 'naranja' },
            { x: 0, y: 1, color: 'verde' },
            { x: '(a+b)*sqrt(2)', y: 1, color: 'verde' },
          ],
          alt: `Dos segmentos consecutivos, azul de longitud a por raíz de dos y naranja de longitud b por raíz de dos, y debajo un segmento verde de longitud a más b por raíz de dos.`,
        }),
        readouts: [
          { label: r`$a\sqrt{2} + b\sqrt{2}$`, expr: 'a*sqrt(2) + b*sqrt(2)', decimals: 3 },
          { label: r`$(a + b)\sqrt{2}$`, expr: '(a+b)*sqrt(2)', decimals: 3 },
        ],
        prompt: r`El segmento \azul{azul} mide $a$ reglas y el \naranja{naranja} mide $b$ reglas. ¿Cuántas reglas mide el \verde{verde}?`,
      },
    },

    formulas: [
      r`a\sqrt{s} \pm b\sqrt{s} = (a \pm b)\sqrt{s}`,
      r`\sqrt{a}\cdot\sqrt{b} = \sqrt{ab} \qquad (a, b \ge 0)`,
      r`\left(\sqrt{a}\right)^{2} = a`,
      r`(A + B)(A - B) = A^{2} - B^{2}`,
      r`(A + B)^{2} = A^{2} + 2AB + B^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{2} + \sqrt{3} = \sqrt{5}$`,
        right: r`$\sqrt{2} + \sqrt{3}$ se queda así`,
        why: r`Solo se suman radicales semejantes. Comprueba con calculadora: $\sqrt{2} + \sqrt{3} \approx 3.15$ y $\sqrt{5} \approx 2.24$.`,
      },
      {
        wrong: r`$\left(3 + \sqrt{2}\right)^{2} = 9 + 2 = 11$`,
        right: r`$\left(3 + \sqrt{2}\right)^{2} = 9 + 6\sqrt{2} + 2 = 11 + 6\sqrt{2}$`,
        why: r`Un binomio al cuadrado no es la suma de los cuadrados: falta el doble producto $2AB$. Escribe siempre los tres términos.`,
      },
      {
        wrong: r`$5\sqrt{3}\cdot 2\sqrt{3} = 10\sqrt{3}$`,
        right: r`$5\sqrt{3}\cdot 2\sqrt{3} = 10\cdot 3 = 30$`,
        why: r`Al multiplicar un radical por sí mismo la raíz desaparece: $\sqrt{3}\cdot\sqrt{3} = 3$. No se «arrastra» el radical.`,
      },
    ],

    realWorld: r`Al medir con exactitud longitudes que vienen de diagonales (marcos, pantallas, vigas) aparecen sumas como $3\sqrt{2} + 2\sqrt{2}$, y conviene darlas simplificadas antes de aproximar con una calculadora.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'producto':
        return producto(rng, level);
      case 'distributiva':
        return distributiva(rng, level);
      case 'binomios':
        return binomios(rng, level);
      default:
        return sumaResta(rng, level);
    }
  },
});
