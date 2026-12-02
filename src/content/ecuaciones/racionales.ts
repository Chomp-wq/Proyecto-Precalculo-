/**
 * Ecuaciones racionales: multiplicar por el mínimo común denominador, resolver y descartar
 * las soluciones extrañas (las que anulan un denominador).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { factorTex, quadSteps, quadRoots } from './_ecuaciones-b';

const VARIANTS = ['proporcion', 'denominadores-distintos', 'cuadratica', 'misma-base'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades de formato                                                      */
/* -------------------------------------------------------------------------- */

/** `x - p` en LaTeX (`x + 3`, `x - 4`, `x`). */
const den = (p: number): string => fmt.linear(1, -p, 'x');
/** `x - p` en sintaxis del motor. */
const denEx = (p: number): string => ex.linear(1, -p, 'x');

const frac = (n: string | number, d: string): string => r`\frac{${n}}{${d}}`;

/** Suma de fracciones `c/den` en LaTeX, con los signos bien puestos. */
function sumTex(items: { c: number; d: string }[]): string {
  return items
    .map(({ c, d }, i) => {
      const body = frac(Math.abs(c), d);
      if (i === 0) return c < 0 ? `-${body}` : body;
      return `${c < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

/** Suma de fracciones `c/(den)` en sintaxis del motor. */
function sumEx(items: { c: number; d: string }[]): string {
  return items
    .map(({ c, d }, i) => {
      const body = `${Math.abs(c)}/(${d})`;
      if (i === 0) return c < 0 ? `-${body}` : body;
      return `${c < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

/** `c·factor` para sumar: `3(x - 2)`, `-(x + 1)`, `2x`. */
function cTimes(c: number, f: string): string {
  const a = Math.abs(c);
  const body = a === 1 ? f : `${a}${f}`;
  return c < 0 ? `-${body}` : body;
}

/** Suma de términos `c·factor` en LaTeX. */
function combTex(items: { c: number; f: string }[]): string {
  return items
    .map(({ c, f }, i) => {
      const body = cTimes(Math.abs(c), f);
      if (i === 0) return c < 0 ? `-${body}` : body;
      return `${c < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

const excluded = (vals: number[]): string => vals.map((p) => `x \\neq ${p}`).join(r` \quad `);
const solText = (vals: Frac[]): string =>
  vals.length === 0 ? r`\text{sin solución}` : vals.map((q) => `x = ${fmt.num(q)}`).join(r` \quad \text{o} \quad `);

/* -------------------------------------------------------------------------- */
/*  Variante 1: proporciones (multiplicación cruzada)                          */
/* -------------------------------------------------------------------------- */

function proporcion(rng: Rng, level: Level): Problem {
  const monic = level >= 2 && rng.bool(0.5);
  const wantFrac = level === 3;

  if (!monic) {
    // k1/(x + p) = k2/(x + q)
    let k1 = 2, k2 = 3, p = 1, q = -2;
    let x0 = Frac.of(0);
    for (let i = 0; i < 2000; i++) {
      const kmax = level === 1 ? 5 : 7;
      k1 = rng.int(1, kmax);
      k2 = rng.int(1, kmax);
      p = rng.intNZ(-6, 6);
      q = rng.intNZ(-6, 6);
      if (k1 === k2 || p === q) continue;
      x0 = Frac.of(k2 * p - k1 * q, k1 - k2);
      if (x0.equals(-p) || x0.equals(-q)) continue;
      if (x0.abs().cmp(10) > 0) continue;
      if (wantFrac ? x0.isInt() || x0.d > 6 : !x0.isInt()) continue;
      break;
    }
    const lhs = frac(k1, fmt.linear(1, p, 'x'));
    const rhs = frac(k2, fmt.linear(1, q, 'x'));
    const lhsEx = `${k1}/(${ex.linear(1, p, 'x')})`;
    const rhsEx = `${k2}/(${ex.linear(1, q, 'x')})`;
    const cst = k2 * p - k1 * q;
    const v = Frac.of(k1).div(x0.add(p));
    const steps: SolutionStep[] = [
      step(
        r`Antes de operar, anota los valores prohibidos: ningún denominador puede ser cero.`,
        excluded([-p, -q]),
      ),
      step(
        r`Es una proporción: multiplica en cruz (equivale a multiplicar ambos lados por $(${fmt.linear(1, p, 'x')})(${fmt.linear(1, q, 'x')})$).`,
        r`${k1}(${fmt.linear(1, q, 'x')}) = ${k2}(${fmt.linear(1, p, 'x')})`,
      ),
      step(
        r`Distribuye en cada lado.`,
        r`${fmt.terms([[k1, 'x'], [k1 * q, '']])} = ${fmt.terms([[k2, 'x'], [k2 * p, '']])}`,
      ),
      step(
        r`Junta los términos con $x$ en un lado y los números en el otro.`,
        r`${fmt.coef(k1 - k2, 'x')} = ${cst}`,
        { prompt: r`¿Cuánto vale el lado derecho, $${k2 * p} ${fmt.signed(-k1 * q)}$?`, answer: ans.num(cst) },
      ),
      step(r`Divide entre el coeficiente de $x$.`, r`x = ${fmt.frac(cst, k1 - k2)}`),
      step(
        r`Comprueba: $${fmt.num(x0)}$ no es ninguno de los valores prohibidos ($${-p}$ y $${-q}$), y al sustituir ambos lados valen lo mismo.`,
        x0.isInt()
          ? r`${frac(k1, `${fmt.num(x0)} ${fmt.signed(p)}`)} = ${fmt.num(v)} = ${frac(k2, `${fmt.num(x0)} ${fmt.signed(q)}`)}`
          : r`\text{izquierdo} = ${fmt.num(v)} = \text{derecho}`,
      ),
    ];
    return {
      variant: 'proporcion',
      statement: r`Resuelve la ecuación: $${lhs} = ${rhs}$. ${x0.isInt() ? '' : 'Escribe la solución como fracción simplificada.'}`.trim(),
      answer: ans.set([x0], { label: 'x' }),
      oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
      seconds: wantFrac ? 100 : 70,
      hints: [
        r`Como hay una fracción de cada lado, puedes multiplicar en cruz: numerador de un lado por denominador del otro.`,
        r`Después de distribuir, junta los términos con $x$ en un lado. Al final, comprueba que la solución no anule ningún denominador.`,
      ],
      solution: steps,
    };
  }

  // (x + a)/(x + p) = (x + b)/(x + q): los términos en x² se cancelan al multiplicar en cruz.
  let a = 1, b = 2, p = 3, q = -1;
  let x0 = Frac.of(0);
  for (let i = 0; i < 4000; i++) {
    a = rng.intNZ(-6, 6);
    b = rng.intNZ(-6, 6);
    p = rng.intNZ(-6, 6);
    q = rng.intNZ(-6, 6);
    if (p === q || a === p || b === q || a === b) continue;
    const dd = a + q - b - p;
    if (dd === 0) continue;
    x0 = Frac.of(b * p - a * q, dd);
    if (x0.equals(-p) || x0.equals(-q)) continue;
    if (x0.abs().cmp(10) > 0) continue;
    if (wantFrac ? x0.isInt() || x0.d > 6 : !x0.isInt()) continue;
    break;
  }
  const A = fmt.linear(1, a, 'x');
  const B = fmt.linear(1, b, 'x');
  const P = fmt.linear(1, p, 'x');
  const Q = fmt.linear(1, q, 'x');
  const coefX = a + q - b - p;
  const cst = b * p - a * q;
  const lhsEx = `(${ex.linear(1, a, 'x')})/(${ex.linear(1, p, 'x')})`;
  const rhsEx = `(${ex.linear(1, b, 'x')})/(${ex.linear(1, q, 'x')})`;
  const v = x0.add(a).div(x0.add(p));
  return {
    variant: 'proporcion',
    statement: r`Resuelve la ecuación: $${frac(A, P)} = ${frac(B, Q)}$. ${x0.isInt() ? '' : 'Escribe la solución como fracción simplificada.'}`.trim(),
    answer: ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: wantFrac ? 150 : 110,
    hints: [
      r`Multiplica en cruz y desarrolla los dos productos. Verás que aparece $x^2$ en ambos lados.`,
      r`Los términos en $x^2$ se cancelan, y queda una ecuación lineal. Al final comprueba que no anule un denominador.`,
    ],
    solution: [
      step(r`Anota los valores prohibidos: ningún denominador puede ser cero.`, excluded([-p, -q])),
      step(
        r`Multiplica en cruz: numerador de un lado por denominador del otro.`,
        r`(${A})(${Q}) = (${B})(${P})`,
      ),
      step(
        r`Desarrolla los dos productos.`,
        r`${fmt.terms([[1, 'x^{2}'], [a + q, 'x'], [a * q, '']])} = ${fmt.terms([[1, 'x^{2}'], [b + p, 'x'], [b * p, '']])}`,
      ),
      step(
        r`Los términos $x^2$ aparecen en ambos lados y se cancelan. Junta los términos con $x$ a un lado y los números al otro.`,
        r`${fmt.coef(coefX, 'x')} = ${cst}`,
        { prompt: r`¿Cuánto vale el coeficiente de $x$ (el número que multiplica a $x$ en el lado izquierdo)?`, answer: ans.num(coefX) },
      ),
      step(r`Divide entre el coeficiente de $x$.`, r`x = ${fmt.frac(cst, coefX)}`),
      step(
        r`Comprueba: ese valor no anula ningún denominador, y al sustituir ambos lados dan $${fmt.num(v)}$.`,
        x0.isInt()
          ? r`${frac(`${fmt.num(x0)} ${fmt.signed(a)}`, `${fmt.num(x0)} ${fmt.signed(p)}`)} = ${fmt.num(v)}`
          : r`\text{izquierdo} = ${fmt.num(v)} = \text{derecho}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: denominadores distintos (lineal; a veces sin solución)         */
/* -------------------------------------------------------------------------- */

function denominadoresDistintos(rng: Rng, level: Level): Problem {
  // A/(x - p) + B/(x - q) = C/((x - p)(x - q))
  let A = 2, B = 3, p = 1, q = -2, x0 = 4, C = 0;
  const wantNone = level >= 2 && rng.bool(level === 3 ? 0.4 : 0.3);
  for (let i = 0; i < 2000; i++) {
    const amax = level === 1 ? 4 : level === 2 ? 5 : 6;
    A = rng.intNZ(-amax, amax);
    B = rng.intNZ(-amax, amax);
    if (level === 1) {
      A = Math.abs(A);
      B = Math.abs(B);
    } else if (level === 2) {
      A = Math.abs(A);
    }
    p = level === 1 ? rng.intNZ(-5, 5) : rng.int(-5, 5);
    q = level === 1 ? rng.intNZ(-5, 5) : rng.int(-5, 5);
    if (p === q || A + B === 0) continue;
    if (wantNone) {
      x0 = rng.bool() ? p : q;
    } else {
      x0 = rng.int(-7, 7);
      if (x0 === p || x0 === q || x0 === 0) continue;
    }
    C = A * (x0 - q) + B * (x0 - p);
    if (C === 0 || Math.abs(C) > 40) continue;
    // Si la solución es extraña, que el coeficiente de x tampoco coincida por azar con otro caso trivial.
    break;
  }
  const items = [{ c: A, d: den(p) }, { c: B, d: den(q) }];
  const itemsEx = [{ c: A, d: denEx(p) }, { c: B, d: denEx(q) }];
  const prod = `${factorTex('x', p)}${factorTex('x', q)}`;
  const prodEx = `(${denEx(p)})*(${denEx(q)})`;
  const lhs = sumTex(items);
  const rhs = `${C < 0 ? '-' : ''}${frac(Math.abs(C), prod)}`;
  const sumCoef = A + B;
  const sumConst = A * q + B * p;
  const rhsConst = C + sumConst;
  const isNone = x0 === p || x0 === q;
  const bad = x0 === p ? p : q;

  const steps: SolutionStep[] = [
    step(r`Anota los valores prohibidos: los denominadores $${den(p)}$ y $${den(q)}$ no pueden ser cero.`, excluded([p, q])),
    step(
      r`El mínimo común denominador es $${prod}$. Multiplica **todos** los términos por él: cada fracción pierde su denominador.`,
      r`${combTex([{ c: A, f: factorTex('x', q) }, { c: B, f: factorTex('x', p) }])} = ${C}`,
    ),
    step(
      r`Distribuye y reduce términos semejantes.`,
      r`${fmt.terms([[sumCoef, 'x'], [-sumConst, '']])} = ${C}`,
      { prompt: r`¿Cuánto vale el coeficiente de $x$ después de reducir?`, answer: ans.num(sumCoef) },
    ),
    step(r`Pasa el número al lado derecho.`, r`${fmt.coef(sumCoef, 'x')} = ${rhsConst}`),
    step(r`Divide entre el coeficiente de $x$.`, r`x = ${x0}`),
  ];
  if (isNone) {
    steps.push(
      step(
        r`Comprueba con los valores prohibidos: $x = ${x0}$ anula el denominador $${den(bad)}$, así que **no es solución** (es una solución extraña). No queda ninguna otra.`,
        r`\text{La ecuación no tiene solución.}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Comprueba: $${x0}$ no es ninguno de los valores prohibidos, así que es una solución válida.`,
        r`x = ${x0}`,
      ),
    );
  }

  return {
    variant: 'denominadores-distintos',
    statement: r`Resuelve la ecuación: $${lhs} = ${rhs}$. Si no tiene solución, indícalo.`,
    answer: isNone ? ans.noSolution({ label: 'x' }) : ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: sumEx(itemsEx), rhs: `${C}/(${prodEx})`, var: 'x' },
    seconds: 110,
    hints: [
      r`Factoriza o identifica cada denominador: el mínimo común denominador es el producto de $${den(p)}$ y $${den(q)}$. Multiplica ambos lados por él.`,
      r`Cuando llegues a un valor de $x$, compara con los valores prohibidos antes de darlo por bueno.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: se reduce a una cuadrática                                     */
/* -------------------------------------------------------------------------- */

function cuadratica(rng: Rng, level: Level): Problem {
  // A/(x - p) + B/(x - q) = C  →  C x² − (C(p+q) + A + B) x + (C p q + A q + B p) = 0
  let A = 1, B = 1, p = 1, q = 2, C = 1;
  let roots: Frac[] = [];
  for (let i = 0; i < 20000; i++) {
    A = rng.intNZ(-4, 4);
    B = rng.intNZ(-4, 4);
    p = rng.int(-4, 4);
    q = rng.int(-4, 4);
    C = level === 3 ? rng.int(1, 3) : 1;
    if (p === q || (level < 3 && p === 0 && q === 0)) continue;
    if (level === 1 && (p === 0 || q === 0)) continue;
    const a2 = C;
    const b2 = -(C * (p + q) + A + B);
    const c2 = C * p * q + A * q + B * p;
    const rr = quadRoots(a2, b2, c2);
    if (!rr || rr.length !== 2) continue;
    if (rr.some((z) => z.abs().cmp(12) > 0)) continue;
    if (level < 3 && !rr.every((z) => z.isInt())) continue;
    if (level === 3 && rr.every((z) => z.isInt())) continue;
    if (rr.some((z) => z.isZero())) continue;
    roots = rr;
    break;
  }
  const a2 = C;
  const b2 = -(C * (p + q) + A + B);
  const c2 = C * p * q + A * q + B * p;
  const valid = roots;
  const items = [{ c: A, d: den(p) }, { c: B, d: den(q) }];
  const itemsEx = [{ c: A, d: denEx(p) }, { c: B, d: denEx(q) }];
  const { steps: qsteps } = quadSteps(a2, b2, c2, 'x');
  const lhs = sumTex(items);
  const rhsCombo = `${C === 1 ? '' : C}${factorTex('x', p)}${factorTex('x', q)}`;

  const steps: SolutionStep[] = [
    step(r`Anota los valores prohibidos: ningún denominador puede ser cero.`, excluded([p, q])),
    step(
      r`Multiplica todos los términos por el mínimo común denominador $${factorTex('x', p)}${factorTex('x', q)}$.`,
      r`${combTex([{ c: A, f: factorTex('x', q) }, { c: B, f: factorTex('x', p) }])} = ${rhsCombo}`,
    ),
    step(
      r`Desarrolla y pasa todo a un lado para tener una ecuación cuadrática igualada a cero.`,
      r`${fmt.quadratic(a2, b2, c2, 'x')} = 0`,
      { prompt: r`¿Cuál es el término constante de la ecuación estándar?`, answer: ans.num(c2) },
    ),
    ...qsteps,
  ];
  steps.push(
    step(r`Comprueba con los valores prohibidos: ninguna de las dos soluciones los anula, así que las dos son válidas.`, solText(valid)),
  );

  return {
    variant: 'cuadratica',
    statement: r`Resuelve la ecuación: $${lhs} = ${C}$. Escribe todas las soluciones válidas.`,
    answer: ans.set(valid, { label: 'x' }),
    oracle: { kind: 'roots', lhs: sumEx(itemsEx), rhs: String(C), var: 'x' },
    seconds: level === 3 ? 240 : 180,
    hints: [
      r`Multiplica ambos lados por $${factorTex('x', p)}${factorTex('x', q)}$, desarrolla y pasa todo a un lado: obtienes una ecuación cuadrática.`,
      r`Resuelve la cuadrática y comprueba que ninguna solución coincida con un valor prohibido.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: mismo denominador (una solución extraña segura)                */
/* -------------------------------------------------------------------------- */

function mismaBase(rng: Rng, level: Level): Problem {
  // (x² + a x + b)/(x - p) = (c x + d)/(x - p)  con  N − M = (x - p)(x - r)
  let p = 3, rr = -2, c = 1, d = 2, a = 0, b = 0;
  for (let i = 0; i < 2000; i++) {
    p = rng.intNZ(-5, 5);
    rr = rng.intNZ(-5, 5);
    if (rr === p) continue;
    c = level === 1 ? 0 : rng.int(-2, 3);
    d = rng.intNZ(-6, 6);
    a = c - (p + rr);
    b = d + p * rr;
    if (Math.abs(b) > 30 || Math.abs(a) > 10) continue;
    break;
  }
  const N = fmt.terms([[1, 'x^{2}'], [a, 'x'], [b, '']]);
  const M = fmt.linear(c, d, 'x');
  const NEx = ex.terms([[1, 'x^2'], [a, 'x'], [b, '']]);
  const MEx = ex.linear(c, d, 'x');
  const { steps: qsteps } = quadSteps(1, a - c, b - d, 'x');
  return {
    variant: 'misma-base',
    statement: r`Resuelve la ecuación: $${frac(N, den(p))} = ${frac(M, den(p))}$. Escribe solo las soluciones válidas.`,
    answer: ans.set([rr], { label: 'x' }),
    oracle: { kind: 'roots', lhs: `(${NEx})/(${denEx(p)})`, rhs: `(${MEx})/(${denEx(p)})`, var: 'x' },
    seconds: 150,
    hints: [
      r`Los dos lados tienen el mismo denominador, $${den(p)}$. Multiplica por él (sabiendo que $x \neq ${p}$) y resuelve la ecuación que queda.`,
      r`Al final, una de las soluciones puede ser justo el valor prohibido: no la incluyas.`,
    ],
    solution: [
      step(r`El denominador $${den(p)}$ no puede ser cero, así que $x \neq ${p}$.`, excluded([p])),
      step(r`Multiplica ambos lados por $${den(p)}$ para eliminar las fracciones.`, r`${N} = ${M}`),
      step(
        r`Pasa todo al lado izquierdo y reduce términos semejantes.`,
        r`${fmt.quadratic(1, a - c, b - d, 'x')} = 0`,
        { prompt: r`¿Cuál es el coeficiente de $x$ en la ecuación estándar?`, answer: ans.num(a - c) },
      ),
      ...qsteps,
      step(
        r`Comprueba con el valor prohibido: $x = ${p}$ anula el denominador, así que es una solución extraña y se descarta. Solo sirve $x = ${rr}$.`,
        r`x = ${rr}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/racionales',

  lesson: {
    intro: r`Una **ecuación racional** tiene la incógnita en algún denominador. Para resolverla se multiplican los dos lados por el mínimo común denominador, y queda una ecuación sin fracciones que ya sabes resolver. Pero hay una trampa: esa multiplicación puede producir valores que hacen cero un denominador. Por eso resolver una ecuación racional siempre termina con una **comprobación**.`,

    visual: {
      text: r`Considera la ecuación $\dfrac{\azul{x^2}}{x - 3} = \dfrac{\naranja{9}}{x - 3}$. En la gráfica, la curva \azul{azul} es el lado izquierdo y la curva \naranja{naranja} es el lado derecho. La recta punteada \rojo{roja} en $x = 3$ es donde el denominador vale cero: ahí ninguna de las dos curvas existe.

Al multiplicar por $x - 3$ queda $x^2 = 9$, que da $x = 3$ o $x = -3$. Las curvas solo se cruzan en el punto \verde{verde}, $x = -3$. El valor $x = 3$ es una **solución extraña**: el álgebra la produce, pero la gráfica muestra que no es un cruce. La tabla confirma lo mismo al sustituir.`,
      figures: [
        {
          figure: graph({
            x: [-8, 8],
            y: [-10, 20],
            fns: [
              { expr: 'x^2/(x - 3)', color: 'azul', domain: [-8, 2.85] },
              { expr: 'x^2/(x - 3)', color: 'azul', domain: [3.15, 8] },
              { expr: '9/(x - 3)', color: 'naranja', domain: [-8, 2.85] },
              { expr: '9/(x - 3)', color: 'naranja', domain: [3.15, 8] },
            ],
            vlines: [{ at: 3, color: 'rojo', dashed: true, label: r`x = 3` }],
            points: [{ x: -3, y: -1.5, color: 'verde', label: r`x = -3` }],
            alt: `Dos curvas, una azul y una naranja, con una recta vertical punteada roja en equis igual a tres. Las curvas se cruzan en un solo punto verde, en equis igual a menos tres.`,
          }),
          caption: r`Las curvas se cruzan solo en \verde{$x = -3$}. En \rojo{$x = 3$} el denominador es cero.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$\dfrac{x^2}{x-3}$`, r`$\dfrac{9}{x-3}$`, r`¿Solución?`],
            rows: [
              [r`$-3$`, r`$\dfrac{9}{-6} = -\dfrac{3}{2}$`, r`$\dfrac{9}{-6} = -\dfrac{3}{2}$`, r`Sí: coinciden`],
              [r`$3$`, r`$\dfrac{9}{0}$ (no existe)`, r`$\dfrac{9}{0}$ (no existe)`, r`No: denominador cero`],
            ],
            alt: `Tabla que sustituye equis igual a menos tres, donde ambos lados valen menos tres medios, y equis igual a tres, donde ambos lados dividen entre cero y no existen.`,
          }),
          caption: r`Sustituir cada candidato en la ecuación **original** decide cuál sirve.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación racional es una ecuación con fracciones en las que la incógnita aparece abajo, en el denominador. ' +
        'La idea es deshacerte de las fracciones. Buscas un denominador común, y multiplicas absolutamente todo, los dos lados de la ecuación, por ese denominador. ' +
        'Los denominadores desaparecen, y te queda una ecuación normal, lineal o cuadrática, que ya sabes resolver. ' +
        'Pero ten cuidado. Antes de empezar, anota qué valores de equis harían cero algún denominador, porque dividir entre cero no se puede. ' +
        'Y al final, compara tus respuestas con esa lista. Si una de tus soluciones es uno de los valores prohibidos, tírala a la basura: es una solución extraña. ' +
        'A veces eso significa que la ecuación se queda sin ninguna solución. ' +
        'Resumiendo: primero prohíbe, luego multiplica, después resuelve, y al final comprueba.',
      mnemonic: 'Prohíbe, multiplica, resuelve, comprueba.',
      selfTalk: 'Explica con tus palabras por qué, al multiplicar por el denominador común, puede aparecer una solución que no sirve en la ecuación original.',
    },

    reading: {
      text: r`**Definición.** Una ecuación racional es una ecuación en la que aparecen expresiones racionales (cocientes de polinomios) con la incógnita en algún denominador. Su dominio excluye los valores que anulan algún denominador.

**Procedimiento.**

1. Factoriza los denominadores y anota los **valores prohibidos** (los que hacen cero algún denominador).
2. Halla el mínimo común denominador (MCD) y multiplica **ambos lados completos** por él, cancelando los denominadores.
3. Resuelve la ecuación polinomial que resulta (lineal, o cuadrática por factorización o con la fórmula general).
4. **Comprueba**: descarta toda solución que sea un valor prohibido. Las demás satisfacen la ecuación original.

**Notas.**

- Una solución que resulta de resolver la ecuación sin fracciones pero anula un denominador se llama **solución extraña**.
- Puede haber una solución, varias, o ninguna si todas son extrañas.
- Una proporción $\frac{a}{b} = \frac{c}{d}$ (con $b, d \neq 0$) equivale a $ad = bc$ (multiplicación cruzada).
- No se puede «cancelar» un factor $x - p$ de ambos lados sin considerar el caso $x = p$.`,
      terms: [
        { term: 'Valor prohibido', def: r`Valor de la variable que hace cero algún denominador; no puede ser solución.` },
        { term: 'Mínimo común denominador', def: r`Expresión de menor grado que es múltiplo de todos los denominadores de la ecuación.` },
        { term: 'Solución extraña', def: r`Valor que sale de resolver la ecuación ya sin fracciones, pero no satisface la ecuación original.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ y mira cómo cambia la curva \azul{azul}, $y = \frac{a}{x - 1}$, mientras la curva \naranja{naranja}, $y = \frac{2}{x + 2}$, queda fija. El punto \verde{verde} donde se cruzan es la solución de $\frac{a}{x - 1} = \frac{2}{x + 2}$. Primero **predice**: si $a$ aumenta, ¿el cruce se mueve a la derecha o a la izquierda? Luego prueba con $a = 4$, lee el valor de $x$ y compruébalo resolviendo la ecuación con multiplicación cruzada en tu cuaderno. Por último, localiza las dos rectas punteadas: ¿qué valores de $x$ están prohibidos?`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: 3, max: 8, step: 1, value: 4 }],
        graph: graph({
          x: [-10, 8],
          y: [-6, 6],
          fns: [
            { expr: 'a/(x - 1)', color: 'azul' },
            { expr: '2/(x + 2)', color: 'naranja' },
          ],
          vlines: [
            { at: 1, color: 'rojo', dashed: true },
            { at: -2, color: 'rojo', dashed: true },
          ],
          points: [{ x: '-(2 + 2a)/(a - 2)', y: '-(a - 2)/3', color: 'verde' }],
          alt: `Dos curvas con asíntotas verticales punteadas en equis igual a uno y equis igual a menos dos. Se cruzan en un punto verde cuya posición cambia con el deslizador.`,
        }),
        readouts: [{ label: r`Solución $x$`, expr: '-(2 + 2a)/(a - 2)', decimals: 2 }],
        prompt: r`El punto \verde{verde} marca la solución de $\frac{a}{x-1} = \frac{2}{x+2}$. Las rectas punteadas son los valores prohibidos $x = 1$ y $x = -2$.`,
      },
    },

    formulas: [
      r`\frac{a}{b} = \frac{c}{d} \;\Rightarrow\; ad = bc \quad (b \neq 0,\ d \neq 0)`,
      r`\text{Multiplica ambos lados por el MCD y descarta los valores que anulan un denominador}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{x^2}{x - 3} = \frac{9}{x - 3} \;\Rightarrow\; x = 3$ o $x = -3$ (se dan las dos como solución)`,
        right: r`Solo $x = -3$; $x = 3$ se descarta.`,
        why: r`$x = 3$ anula el denominador $x - 3$. Siempre sustituye cada solución en la ecuación original (o compárala con la lista de valores prohibidos).`,
      },
      {
        wrong: r`$\frac{2}{x} + \frac{3}{x + 1} = 4 \;\Rightarrow\; 2 + 3 = 4x(x + 1)$`,
        right: r`$2(x + 1) + 3x = 4x(x + 1)$`,
        why: r`Al multiplicar por el MCD hay que multiplicar **todos** los términos, incluido el numerador de cada fracción por el factor que le falta.`,
      },
      {
        wrong: r`$\frac{3}{x - 1} = 2 \;\Rightarrow\; 3 = 2x - 1$`,
        right: r`$3 = 2(x - 1)$, de donde $x = \frac{5}{2}$`,
        why: r`Al multiplicar por $x - 1$, el factor multiplica al lado derecho completo: pon el resultado entre paréntesis.`,
      },
    ],

    realWorld: r`Aparecen cuando dos personas o máquinas trabajan juntas (rapidez de trabajo), en mezclas y en problemas de lentes y de resistencias en paralelo, donde se suman inversos como $\frac{1}{a} + \frac{1}{b}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['proporcion', 'denominadores-distintos'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'denominadores-distintos':
        return denominadoresDistintos(rng, level);
      case 'cuadratica':
        return cuadratica(rng, level);
      case 'misma-base':
        return mismaBase(rng, level);
      default:
        return proporcion(rng, level);
    }
  },
});
