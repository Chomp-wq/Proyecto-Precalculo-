/**
 * Fracciones parciales: descomponer una expresión racional con denominador factorizado en factores
 * lineales (distintos o repetidos) y cuadráticos irreducibles, y el caso de fracción impropia.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, gcd, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['lineales-distintos', 'lineal-repetido', 'cuadratico', 'impropia'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Formato                                                                    */
/* -------------------------------------------------------------------------- */

/** `x - 2` (LaTeX) */
const lin = (a: number): string => fmt.terms([[1, 'x'], [-a, '']]);
/** `(x - 2)`, o `x` si la raíz es 0. */
const linW = (a: number): string => (a === 0 ? 'x' : `(${lin(a)})`);
/** `x - 2` en sintaxis del motor. */
const linE = (a: number): string => ex.terms([[1, 'x'], [-a, '']]);
const linEW = (a: number): string => (a === 0 ? 'x' : `(${linE(a)})`);
/** `(x - b)^{2}` (LaTeX), o `x^{2}` si b = 0. */
const sqW = (b: number): string => (b === 0 ? 'x^{2}' : `(${lin(b)})^{2}`);

const frac = (n: string, d: string): string => String.raw`\frac{${n}}{${d}}`;

/** Suma de fracciones con coeficientes ya resueltos: `\frac{2}{x - 1} - \frac{3}{x + 2}`. */
function sumTex(parts: { p: Poly; den: string }[], prefixed = false): string {
  return parts
    .map(({ p, den }, i) => {
      const neg = p.lead.sign() < 0;
      const abs = neg ? p.neg() : p;
      const piece = frac(abs.toLatex('x'), den);
      return i === 0 && !prefixed ? `${neg ? '-' : ''}${piece}` : `${i === 0 ? '' : ' '}${neg ? '-' : '+'} ${piece}`;
    })
    .join('');
}

/** `N(a)` como entero. */
const at = (p: Poly, x: number): number => p.eval(x).toNumber();

/** Lado derecho de «sustituir x = a»: `A(2 - (-3))(2 - 5) = 35A`. */
function coverRhs(label: string, a: number, others: { r: number; pow?: number }[], prod: number): string {
  const facs = others.map((o) => `(${a} - ${fmt.paren(o.r)})${o.pow && o.pow > 1 ? `^{${o.pow}}` : ''}`).join('');
  return facs === '' ? label : `${label}${facs} = ${fmt.coef(prod, label)}`;
}

function nonzero(rng: Rng, lim: number): number {
  return rng.intNZ(-lim, lim);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: factores lineales distintos                                    */
/* -------------------------------------------------------------------------- */

function lineales(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return linealNoMonico(rng);
  const n = level === 3 ? 3 : 2;
  const lim = level === 1 ? 4 : 5;
  let roots: number[] = [];
  let C: number[] = [];
  for (let t = 0; t < 300; t++) {
    roots = rng.distinctInts(n, level === 1 ? -4 : -5, level === 1 ? 4 : 5, level === 1 ? [0] : []);
    C = Array.from({ length: n }, () => nonzero(rng, level === 3 ? 4 : lim));
    if (n === 2 && C[0] + C[1] === 0) continue;
    break;
  }
  const letters = ['A', 'B', 'C'].slice(0, n);
  const others = (i: number): number[] => roots.filter((_, j) => j !== i);
  let N = Poly.constant(0);
  for (let i = 0; i < n; i++) N = N.add(Poly.fromRoots(others(i), C[i]));
  const D = roots.map(linW).join('');
  const blank = letters.map((L, i) => frac(L, lin(roots[i]))).join(' + ');
  const solved = sumTex(roots.map((rt, i) => ({ p: Poly.constant(C[i]), den: lin(rt) })));
  const Nex = N.toExpr('x');

  const steps = [
    step(
      r`Cada factor lineal distinto del denominador aporta una fracción con una **constante** en el numerador. Escribe la forma de la descomposición.`,
      `${frac(N.toLatex('x'), D)} = ${blank}`,
    ),
    step(
      r`Multiplica los dos lados por el denominador común $${D}$ para eliminar las fracciones. En cada término, el factor que estaba abajo desaparece.`,
      `${N.toLatex('x')} = ${letters.map((L, i) => `${L}${others(i).map(linW).join('')}`).join(' + ')}`,
    ),
    ...roots.map((rt, i) => {
      const prod = others(i).reduce((p, o) => p * (rt - o), 1);
      const nv = at(N, rt);
      return step(
        r`Sustituye $x = ${rt}$, la raíz de $${linW(rt)}$: los demás términos se anulan porque tienen ese factor, y queda una ecuación solo con $${letters[i]}$.`,
        `${nv} = ${coverRhs(letters[i], rt, others(i).map((o) => ({ r: o })), prod)} \\;\\Rightarrow\\; ${letters[i]} = ${C[i]}`,
        { prompt: r`¿Cuánto vale $${letters[i]}$?`, answer: ans.num(C[i]) },
      );
    }),
    step(r`Sustituye las constantes en la forma planteada.`, `${frac(N.toLatex('x'), D)} = ${solved}`),
  ];

  return {
    variant: 'lineales-distintos',
    statement: r`Descompón en fracciones parciales y halla las constantes ${letters.join(', ').replace(/, ([^,]*)$/, ' y $1')}:

$$${frac(N.toLatex('x'), D)} = ${blank}$$`,
    answer: ans.multi(letters.map((L, i) => [r`$${L}$`, ans.num(C[i])] as [string, SimpleAnswer])),
    answerLatex: letters.map((L, i) => `${L} = ${C[i]}`).join(String.raw`, \; `),
    oracle: roots.map((rt, i) => ({
      kind: 'value' as const,
      expr: `(${Nex})/(${others(i).map(linEW).join('*')})`,
      at: { x: rt },
      part: i,
    })),
    seconds: n === 3 ? 240 : 150,
    hints: [
      r`Multiplica ambos lados por el denominador. Luego sustituye en $x$ la raíz de cada factor: así queda una sola constante a la vez.`,
      r`Al sustituir $x = ${roots[0]}$ se anulan todos los términos que contienen el factor $${linW(roots[0])}$, salvo uno.`,
    ],
    solution: steps,
  };
}

/** Un factor lineal con coeficiente principal distinto de 1: (kx + d)(x − b). */
function linealNoMonico(rng: Rng): Problem {
  let k = 2, d = 1, b = 1, A = 1, B = 1;
  for (let t = 0; t < 300; t++) {
    k = rng.pick([2, 3]);
    d = nonzero(rng, 5);
    b = rng.int(-4, 4);
    A = nonzero(rng, 5);
    B = nonzero(rng, 5);
    if (gcd(k, Math.abs(d)) !== 1 || k * b + d === 0) continue;
    break;
  }
  const kd = fmt.terms([[k, 'x'], [d, '']]);
  const kdE = ex.terms([[k, 'x'], [d, '']]);
  const N = Poly.fromRoots([b], A).add(Poly.of(k, d).scale(B));
  const D = `(${kd})${linW(b)}`;
  const Nex = N.toExpr('x');
  const nb = at(N, b);
  const n1 = N.coef(1).toNumber();

  return {
    variant: 'lineales-distintos',
    statement: r`Descompón en fracciones parciales y halla las constantes $A$ y $B$:

$$${frac(N.toLatex('x'), D)} = ${frac('A', kd)} + ${frac('B', lin(b))}$$`,
    answer: ans.multi([
      [r`$A$`, ans.num(A)],
      [r`$B$`, ans.num(B)],
    ]),
    answerLatex: `A = ${A}, \\; B = ${B}`,
    oracle: [
      { kind: 'value', expr: `(${Nex})/(${linE(b)})`, at: { x: -d / k }, part: 0 },
      { kind: 'value', expr: `(${Nex})/(${kdE})`, at: { x: b }, part: 1 },
    ],
    seconds: 200,
    hints: [
      r`Multiplica por el denominador. Sustituir $x = ${b}$ anula el término de $A$ y deja $B$ sola.`,
      r`Para $A$, compara los coeficientes de $x$ en los dos lados (o sustituye $x = -\frac{${d}}{${k}}$, que anula el factor $${kd}$).`,
    ],
    solution: [
      step(r`Cada factor lineal aporta una fracción con una constante arriba.`, `${frac(N.toLatex('x'), D)} = ${frac('A', kd)} + ${frac('B', lin(b))}`),
      step(
        r`Multiplica ambos lados por el denominador $${D}$.`,
        `${N.toLatex('x')} = A${linW(b)} + B(${kd})`,
      ),
      step(
        r`Sustituye $x = ${b}$ para anular el término de $A$.`,
        `${nb} = B(${k}\\cdot ${fmt.paren(b)} ${fmt.signed(d)}) = ${fmt.coef(k * b + d, 'B')} \\;\\Rightarrow\\; B = ${B}`,
        { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`Para $A$, compara los coeficientes de $x$ en los dos lados: a la izquierda es $${n1}$ y a la derecha es $A + ${k}B$.`,
        `${n1} = A + ${k}(${B}) \\;\\Rightarrow\\; A = ${A}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(r`Sustituye las constantes.`, `${frac(N.toLatex('x'), D)} = ${sumTex([{ p: Poly.constant(A), den: kd }, { p: Poly.constant(B), den: lin(b) }])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: factor lineal repetido                                         */
/* -------------------------------------------------------------------------- */

function linealRepetido(rng: Rng, level: Level): Problem {
  if (level === 1) {
    let a = 1, A = 1, B = 1;
    for (let t = 0; t < 100; t++) {
      a = nonzero(rng, 5);
      A = nonzero(rng, 5);
      B = nonzero(rng, 6);
      if (A * a !== B) break; // evita un término constante cero en el numerador
    }
    const N = Poly.fromRoots([a], A).add(B);
    const Nex = N.toExpr('x');
    const D = sqW(a);
    const n1 = N.coef(1).toNumber();
    return {
      variant: 'lineal-repetido',
      statement: r`Descompón en fracciones parciales y halla $A$ y $B$:

$$${frac(N.toLatex('x'), D)} = ${frac('A', lin(a))} + ${frac('B', sqW(a))}$$`,
      answer: ans.multi([
        [r`$A$`, ans.num(A)],
        [r`$B$`, ans.num(B)],
      ]),
      answerLatex: `A = ${A}, \\; B = ${B}`,
      oracle: [
        { kind: 'derivative', f: Nex, at: a, part: 0 },
        { kind: 'value', expr: Nex, at: { x: a }, part: 1 },
      ],
      seconds: 120,
      hints: [
        r`Un factor repetido $${sqW(a)}$ pide **dos** fracciones: una con denominador $${lin(a)}$ y otra con $${sqW(a)}$.`,
        r`Multiplica por el denominador y sustituye $x = ${a}$: el término de $A$ desaparece.`,
      ],
      solution: [
        step(
          r`El factor $${lin(a)}$ aparece dos veces, así que hace falta un término por cada potencia: la primera y la segunda.`,
          `${frac(N.toLatex('x'), D)} = ${frac('A', lin(a))} + ${frac('B', sqW(a))}`,
        ),
        step(r`Multiplica por $${D}$.`, `${N.toLatex('x')} = A${linW(a)} + B`),
        step(
          r`Sustituye $x = ${a}$: el término de $A$ se anula.`,
          `${at(N, a)} = A(0) + B \\;\\Rightarrow\\; B = ${B}`,
          { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
        ),
        step(
          r`Compara los coeficientes de $x$: a la izquierda es $${n1}$ y a la derecha es $A$.`,
          `A = ${A}`,
          { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
        ),
        step(r`Resultado:`, `${frac(N.toLatex('x'), D)} = ${sumTex([{ p: Poly.constant(A), den: lin(a) }, { p: Poly.constant(B), den: sqW(a) }])}`),
      ],
    };
  }

  // (x − a)(x − b)²
  let a = 1, b = 2, A = 1, B = 1, C = 1;
  for (let t = 0; t < 300; t++) {
    a = rng.int(-4, 4);
    b = level === 3 ? rng.int(-4, 4) : rng.int(-4, 4);
    if (a === b) continue;
    if (level === 2 && (a === 0 || b === 0)) continue;
    if (level === 3 && b !== 0 && rng.bool(0.5)) continue; // con frecuencia, el factor repetido es x²
    A = nonzero(rng, level === 3 ? 6 : 5);
    B = nonzero(rng, level === 3 ? 6 : 5);
    C = nonzero(rng, level === 3 ? 6 : 5);
    if (A + B === 0) continue;
    break;
  }
  const N = Poly.fromRoots([b, b], A).add(Poly.fromRoots([a, b], B)).add(Poly.fromRoots([a], C));
  const D = `${linW(a)}${sqW(b)}`;
  const Nex = N.toExpr('x');
  const sqE = b === 0 ? 'x^2' : `(${linE(b)})^2`;
  const na = at(N, a);
  const nb = at(N, b);
  const prodA = (a - b) ** 2;
  const n2 = N.coef(2).toNumber();
  const blank = `${frac('A', lin(a))} + ${frac('B', lin(b))} + ${frac('C', sqW(b))}`;

  return {
    variant: 'lineal-repetido',
    statement: r`Descompón en fracciones parciales y halla $A$, $B$ y $C$:

$$${frac(N.toLatex('x'), D)} = ${blank}$$`,
    answer: ans.multi([
      [r`$A$`, ans.num(A)],
      [r`$B$`, ans.num(B)],
      [r`$C$`, ans.num(C)],
    ]),
    answerLatex: `A = ${A}, \\; B = ${B}, \\; C = ${C}`,
    oracle: [
      { kind: 'value', expr: `(${Nex})/${sqE}`, at: { x: a }, part: 0 },
      { kind: 'derivative', f: `(${Nex})/(${linE(a)})`, at: b, part: 1 },
      { kind: 'value', expr: `(${Nex})/(${linE(a)})`, at: { x: b }, part: 2 },
    ],
    seconds: 260,
    hints: [
      r`El factor repetido $${sqW(b)}$ pide una fracción por cada potencia, desde la primera hasta la segunda.`,
      r`Sustituye $x = ${a}$ para hallar $A$ y $x = ${b}$ para hallar $C$. Para $B$, compara los coeficientes de $x^2$.`,
    ],
    solution: [
      step(
        r`El factor $${linW(a)}$ aparece una vez y el factor $${linW(b)}$ aparece dos veces: este último necesita un término por cada potencia ($1$ y $2$).`,
        `${frac(N.toLatex('x'), D)} = ${blank}`,
      ),
      step(
        r`Multiplica por el denominador $${D}$.`,
        `${N.toLatex('x')} = A${sqW(b)} + B${linW(a)}${linW(b)} + C${linW(a)}`,
      ),
      step(
        r`Sustituye $x = ${a}$: se anulan los términos de $B$ y $C$.`,
        `${na} = A(${a} - ${fmt.paren(b)})^{2} = ${fmt.coef(prodA, 'A')} \\;\\Rightarrow\\; A = ${A}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Sustituye $x = ${b}$: se anulan los términos de $A$ y $B$.`,
        `${nb} = C(${b} - ${fmt.paren(a)}) = ${fmt.coef(b - a, 'C')} \\;\\Rightarrow\\; C = ${C}`,
        { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(C) },
      ),
      step(
        r`Para $B$, compara los coeficientes de $x^2$: a la izquierda es $${n2}$ y a la derecha es $A + B$.`,
        `${n2} = ${A} + B \\;\\Rightarrow\\; B = ${B}`,
        { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`Resultado:`,
        `${frac(N.toLatex('x'), D)} = ${sumTex([
          { p: Poly.constant(A), den: lin(a) },
          { p: Poly.constant(B), den: lin(b) },
          { p: Poly.constant(C), den: sqW(b) },
        ])}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: factor cuadrático irreducible                                  */
/* -------------------------------------------------------------------------- */

function cuadratico(rng: Rng, level: Level): Problem {
  let a = 1, p = 0, q = 1, A = 1, B = 1, C = 1;
  for (let t = 0; t < 400; t++) {
    a = level === 1 ? nonzero(rng, 4) : rng.int(-4, 4);
    if (level === 3) {
      p = nonzero(rng, 4);
      q = Math.floor((p * p) / 4) + rng.int(1, 5); // p² − 4q < 0
    } else {
      p = 0;
      q = rng.int(1, level === 1 ? 4 : 9);
    }
    A = nonzero(rng, level === 3 ? 4 : 5);
    B = nonzero(rng, level === 3 ? 4 : 5);
    C = nonzero(rng, level === 3 ? 5 : 5);
    if (A + B === 0) continue;
    break;
  }
  const quad = fmt.quadratic(1, p, q);
  const quadE = ex.quadratic(1, p, q);
  const N = Poly.of(1, p, q).scale(A).add(Poly.of(B, C).mul(Poly.of(1, -a)));
  const D = `${linW(a)}(${quad})`;
  const Nex = N.toExpr('x');
  const na = at(N, a);
  const prodA = a * a + p * a + q;
  const n2 = N.coef(2).toNumber();
  const n1 = N.coef(1).toNumber();
  const blank = `${frac('A', lin(a))} + ${frac('Bx + C', quad)}`;
  const xCoefRhs = p === 0 ? `${fmt.terms([[1, 'C'], [-a, 'B']])}` : `${fmt.terms([[p, 'A'], [1, 'C'], [-a, 'B']])}`;

  return {
    variant: 'cuadratico',
    statement: r`Descompón en fracciones parciales y halla $A$, $B$ y $C$ ($${quad}$ no se factoriza en los reales):

$$${frac(N.toLatex('x'), D)} = ${blank}$$`,
    answer: ans.multi([
      [r`$A$`, ans.num(A)],
      [r`$B$`, ans.num(B)],
      [r`$C$`, ans.num(C)],
    ]),
    answerLatex: `A = ${A}, \\; B = ${B}, \\; C = ${C}`,
    oracle: [
      { kind: 'value', expr: `(${Nex})/(${quadE})`, at: { x: a }, part: 0 },
      { kind: 'value', expr: `${n2} - (${A})`, part: 1 },
      { kind: 'value', expr: `${n1} - (${p})*(${A}) + (${a})*(${B})`, part: 2 },
    ],
    seconds: 280,
    hints: [
      r`Como $${quad}$ es cuadrático, su numerador es lineal: $Bx + C$.`,
      r`Sustituye $x = ${a}$ para hallar $A$. Después compara los coeficientes de $x^2$ (te da $B$) y de $x$ (te da $C$).`,
    ],
    solution: [
      step(
        r`El factor lineal aporta una constante, pero el factor cuadrático $${quad}$ aporta un numerador **lineal** $Bx + C$ (necesita dos constantes porque su grado es 2).`,
        `${frac(N.toLatex('x'), D)} = ${blank}`,
      ),
      step(
        r`Multiplica por el denominador $${D}$.`,
        `${N.toLatex('x')} = A(${quad}) + (Bx + C)${linW(a)}`,
      ),
      step(
        r`Sustituye $x = ${a}$: se anula el término con $${linW(a)}$.`,
        `${na} = A(${fmt.terms([[1, `${fmt.paren(a)}^{2}`], [p, `(${a})`], [q, '']])}) =${fmt.coef(prodA, 'A')} \\;\\Rightarrow\\; A = ${A}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Desarrolla el lado derecho y reúne por potencias de $x$: $x^2$ tiene coeficiente $A + B$, y $x$ tiene $${p === 0 ? '' : 'pA + '}C - ${a === 0 ? '0' : `(${a})B`}$.`,
        `${n2} = A + B \\;\\Rightarrow\\; B = ${B}`,
        { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`Con el coeficiente de $x$: a la izquierda es $${n1}$.`,
        `${n1} = ${xCoefRhs} \\;\\Rightarrow\\; C = ${C}`,
        { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(C) },
      ),
      step(
        r`Resultado:`,
        `${frac(N.toLatex('x'), D)} = ${sumTex([
          { p: Poly.constant(A), den: lin(a) },
          { p: Poly.of(B, C), den: quad },
        ])}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: fracción impropia                                              */
/* -------------------------------------------------------------------------- */

function impropia(rng: Rng, level: Level): Problem {
  let a = 1, b = 2, A = 1, B = 1;
  let Q = Poly.constant(1);
  for (let t = 0; t < 300; t++) {
    [a, b] = rng.distinctInts(2, -4, 4, level === 1 ? [0] : []);
    A = nonzero(rng, 5);
    B = nonzero(rng, 5);
    if (A + B === 0) continue;
    if (level === 1) Q = Poly.constant(rng.pick([1, 2, 3, -1, -2]));
    else if (level === 2) Q = Poly.of(rng.pick([1, 2, -1]), rng.int(-4, 4));
    else Q = Poly.of(rng.pick([1, 2]), rng.int(-3, 3), rng.int(-4, 4));
    break;
  }
  const Dp = Poly.fromRoots([a, b]);
  const R = Poly.fromRoots([b], A).add(Poly.fromRoots([a], B));
  const N = Q.mul(Dp).add(R);
  const D = `${linW(a)}${linW(b)}`;
  const Nex = N.toExpr('x');
  const Rl = R.toLatex('x');
  const blank = `${frac('A', lin(a))} + ${frac('B', lin(b))}`;

  return {
    variant: 'impropia',
    statement: r`El grado del numerador no es menor que el del denominador. Escribe la expresión como un polinomio $Q(x)$ más fracciones parciales, y halla $Q(x)$, $A$ y $B$:

$$${frac(N.toLatex('x'), D)} = Q(x) + ${blank}$$`,
    answer: ans.multi([
      [r`$Q(x)$`, ans.expr(Q.toExpr('x'), { form: 'expanded' })],
      [r`$A$`, ans.num(A)],
      [r`$B$`, ans.num(B)],
    ]),
    answerLatex: `Q(x) = ${Q.toLatex('x')}, \\; A = ${A}, \\; B = ${B}`,
    oracle: [
      { kind: 'value', expr: `(${Nex})/(${linE(b)})`, at: { x: a }, part: 1 },
      { kind: 'value', expr: `(${Nex})/(${linE(a)})`, at: { x: b }, part: 2 },
    ],
    seconds: 300,
    hints: [
      r`Primero divide el numerador entre el denominador desarrollado $${Dp.toLatex('x')}$: el cociente es $Q(x)$ y el residuo tiene grado menor que 2.`,
      r`Descompón la fracción propia (residuo sobre denominador) con el método de siempre: multiplica y sustituye las raíces. También puedes sustituir $x = ${a}$ y $x = ${b}$ directamente en el numerador original.`,
    ],
    solution: [
      step(
        r`Las fracciones parciales solo se aplican a fracciones **propias** (grado del numerador menor que el del denominador). Aquí no lo es, así que divide primero. Desarrolla el denominador, $${D} = ${Dp.toLatex('x')}$, y haz la división larga.`,
        `${frac(N.toLatex('x'), D)} = ${Q.toLatex('x')} + ${frac(Rl, D)}`,
        { prompt: r`¿Cuál es el cociente $Q(x)$ de la división?`, answer: ans.expr(Q.toExpr('x'), { form: 'expanded' }) },
      ),
      step(
        r`Ahora descompón la fracción propia que sobró: cada factor lineal aporta una constante.`,
        `${frac(Rl, D)} = ${blank}`,
      ),
      step(
        r`Multiplica por $${D}$ y sustituye $x = ${a}$ (se anula el término de $B$).`,
        `${at(R, a)} = A(${a} - ${fmt.paren(b)}) = ${fmt.coef(a - b, 'A')} \\;\\Rightarrow\\; A = ${A}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Sustituye $x = ${b}$ (se anula el término de $A$).`,
        `${at(R, b)} = B(${b} - ${fmt.paren(a)}) = ${fmt.coef(b - a, 'B')} \\;\\Rightarrow\\; B = ${B}`,
        { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`Reúne el polinomio y las fracciones parciales:`,
        `${frac(N.toLatex('x'), D)} = ${Q.toLatex('x')} ${sumTex([{ p: Poly.constant(A), den: lin(a) }, { p: Poly.constant(B), den: lin(b) }], true)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/fracciones-parciales',

  lesson: {
    intro: r`Sumar fracciones algebraicas produce una sola fracción con un denominador grande. Las **fracciones parciales** son el camino de regreso: descomponer una fracción racional complicada en una suma de fracciones más sencillas, una por cada factor del denominador. Esto es clave más adelante, porque cada fracción simple se integra o se opera con facilidad.`,

    visual: {
      text: r`La fracción $\dfrac{3x + 3}{(x-1)(x+2)}$ es la suma de dos fracciones más simples:
$$\dfrac{3x+3}{(x-1)(x+2)} = \azul{\dfrac{2}{x-1}} + \verde{\dfrac{1}{x+2}}$$
En la primera figura, la curva \rojo{roja} es la fracción completa y las curvas \azul{azul} y \verde{verde} son sus dos piezas. Cada pieza tiene su propia **asíntota vertical** (línea punteada) en un factor del denominador: $x = 1$ para la azul y $x = -2$ para la verde. La roja hereda las dos asíntotas, y en cada punto su altura es la suma de las alturas de las otras dos.

La segunda figura resume qué tipo de término aporta cada tipo de factor del denominador.`,
      figures: [
        {
          figure: graph({
            x: [-6, 5],
            y: [-8, 8],
            fns: [
              { expr: '2/(x - 1)', color: 'azul' },
              { expr: '1/(x + 2)', color: 'verde' },
              { expr: '(3x + 3)/((x - 1)(x + 2))', color: 'rojo' },
            ],
            vlines: [
              { at: 1, color: 'azul', dashed: true },
              { at: -2, color: 'verde', dashed: true },
            ],
            alt: `Tres curvas: dos hipérbolas, una azul con asíntota vertical en uno y una verde con asíntota vertical en menos dos, y una curva roja con las dos asíntotas, que es la suma de las otras dos.`,
          }),
          caption: r`La curva \rojo{roja} es la suma de la \azul{azul} y la \verde{verde}.`,
        },
        {
          figure: table({
            headers: [r`Factor del denominador`, r`Término(s) en la descomposición`],
            rows: [
              [r`$(x - a)$`, r`$\dfrac{A}{x - a}$`],
              [r`$(x - a)^2$`, r`$\dfrac{A}{x - a} + \dfrac{B}{(x - a)^2}$`],
              [r`$(x^2 + px + q)$ irreducible`, r`$\dfrac{Bx + C}{x^2 + px + q}$`],
            ],
            alt: `Tabla: un factor lineal da una constante sobre ese factor; un factor lineal repetido da un término por cada potencia; un factor cuadrático irreducible da un numerador lineal, de la forma B x más C.`,
          }),
          caption: r`Un término por cada factor y por cada potencia. Si el factor es cuadrático, el numerador es lineal.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando sumas fracciones, les buscas un denominador común y obtienes una sola fracción grande. Descomponer en fracciones parciales es deshacer eso: partir una fracción grande en pedazos simples. ' +
        'El primer paso es factorizar el denominador. Cada factor te dice qué pedazo necesitas. Un factor lineal da una constante sobre ese factor. Si un factor lineal se repite, necesitas un pedazo por cada potencia, desde la primera hasta la última. Y si hay un factor cuadrático que no se puede factorizar, su pedazo lleva arriba una expresión lineal, no una constante. ' +
        'Luego multiplicas todo por el denominador, para quitar las fracciones, y encuentras las constantes. El truco más rápido es sustituir un valor que anule casi todos los términos: la raíz de cada factor. Si todavía faltan constantes, igualas los coeficientes de las mismas potencias. ' +
        'Una advertencia: si el numerador es de igual o mayor grado que el denominador, primero divides.',
      mnemonic: 'Factoriza, plantea, multiplica y sustituye las raíces.',
      selfTalk: '¿Por qué un factor cuadrático que no se puede factorizar necesita un numerador lineal, y qué haces primero cuando la fracción es impropia?',
    },

    reading: {
      text: r`**Definición.** Descomponer en fracciones parciales una expresión racional $\dfrac{N(x)}{D(x)}$ es escribirla como suma de fracciones cuyos denominadores son los factores de $D(x)$.

**Forma de la descomposición** (cuando $\operatorname{grado} N < \operatorname{grado} D$ y $D$ está factorizado en lineales y cuadráticos irreducibles).

- Por cada factor lineal $(x - a)^m$: $\dfrac{A_1}{x - a} + \dfrac{A_2}{(x - a)^2} + \cdots + \dfrac{A_m}{(x - a)^m}$.
- Por cada factor cuadrático irreducible $(x^2 + px + q)^m$: $\dfrac{B_1 x + C_1}{x^2 + px + q} + \cdots + \dfrac{B_m x + C_m}{(x^2 + px + q)^m}$.

**Procedimiento.**

1. Si el grado de $N$ es mayor o igual que el de $D$, divide: $\dfrac{N}{D} = Q + \dfrac{R}{D}$, y descompón $\dfrac{R}{D}$.
2. Factoriza $D$ por completo.
3. Plantea la forma con constantes desconocidas.
4. Multiplica ambos lados por $D$ para eliminar denominadores.
5. Halla las constantes: **sustituye** las raíces de los factores lineales (anulan casi todos los términos) y/o **compara los coeficientes** de las mismas potencias de $x$ para formar un sistema de ecuaciones.
6. Escribe el resultado.

**Notas.**

- Un cuadrático $x^2 + px + q$ es irreducible en los reales cuando $p^2 - 4q < 0$.
- La igualdad es válida para los $x$ que no anulan el denominador; por eso se puede sustituir una raíz al final de multiplicar, ya que la identidad polinomial resultante se cumple para todo $x$.
- Las constantes son únicas: no hay dos descomposiciones distintas con la misma forma.`,
      terms: [
        { term: 'Fracción propia', def: r`Fracción racional cuyo numerador tiene grado menor que el denominador.` },
        { term: 'Factor irreducible', def: r`Factor que no se puede descomponer en factores de menor grado con coeficientes reales, como $x^2 + 4$.` },
        { term: 'Fracciones parciales', def: r`Fracciones sencillas cuya suma es la fracción original.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz el camino de ida y vuelta. **Primero la suma:** en la exploración, mueve los deslizadores $a$ y $b$ para ver cómo cambia la curva roja, que es $\frac{a}{x-1} + \frac{b}{x+2}$. La lectura muestra el numerador que resulta al combinar las dos fracciones: $(a+b)x + (2a - b)$. **Luego la descomposición:** busca los valores de $a$ y $b$ que hagan el numerador igual a $3x + 3$. Compruébalo a mano resolviendo $a + b = 3$ y $2a - b = 3$. ¿Qué pasa con la gráfica si $a = 0$? ¿Y si $b = 0$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-6, 5],
          y: [-8, 8],
          fns: [
            { expr: 'a/(x - 1)', color: 'azul' },
            { expr: 'b/(x + 2)', color: 'verde' },
            { expr: 'a/(x - 1) + b/(x + 2)', color: 'rojo' },
          ],
          vlines: [
            { at: 1, color: 'azul', dashed: true },
            { at: -2, color: 'verde', dashed: true },
          ],
          alt: `Dos curvas, una azul de la forma a sobre x menos uno y una verde de la forma b sobre x más dos, y la curva roja que es su suma, con asíntotas verticales en uno y en menos dos.`,
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en el numerador: $a + b$`, expr: 'a + b', decimals: 0 },
          { label: r`Término constante del numerador: $2a - b$`, expr: '2*a - b', decimals: 0 },
        ],
        prompt: r`Meta: numerador $3x + 3$, es decir, las dos lecturas valen **3**. La curva \rojo{roja} es la fracción completa.`,
      },
    },

    formulas: [
      r`\frac{N}{(x-a)(x-b)} = \frac{A}{x-a} + \frac{B}{x-b}`,
      r`\frac{N}{(x-a)^2} = \frac{A}{x-a} + \frac{B}{(x-a)^2}`,
      r`\frac{N}{(x^2+px+q)(x-a)} = \frac{Bx + C}{x^2+px+q} + \frac{A}{x-a}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{1}{(x-1)(x+2)} = \dfrac{1}{x-1} + \dfrac{1}{x+2}$`,
        right: r`$\dfrac{1}{(x-1)(x+2)} = \dfrac{1/3}{x-1} - \dfrac{1/3}{x+2}$`,
        why: r`Los numeradores son constantes por determinar, no se pueden suponer iguales a 1. Comprueba sumando: $\frac{1}{x-1} + \frac{1}{x+2} = \frac{2x+1}{(x-1)(x+2)}$, que no es la fracción original.`,
      },
      {
        wrong: r`$\dfrac{x + 3}{x(x^2+4)} = \dfrac{A}{x} + \dfrac{B}{x^2+4}$`,
        right: r`$\dfrac{x + 3}{x(x^2+4)} = \dfrac{A}{x} + \dfrac{Bx + C}{x^2+4}$`,
        why: r`Un factor cuadrático irreducible necesita un numerador **lineal** $Bx + C$. Con una sola constante no hay suficientes parámetros para igualar cualquier numerador.`,
      },
      {
        wrong: r`$\dfrac{N}{(x-1)^2} = \dfrac{A}{(x-1)^2}$`,
        right: r`$\dfrac{N}{(x-1)^2} = \dfrac{A}{x-1} + \dfrac{B}{(x-1)^2}$`,
        why: r`Un factor repetido necesita un término por **cada** potencia, desde la primera hasta la más alta. Si omites la primera, no puedes representar numeradores de grado 1.`,
      },
    ],

    realWorld: r`En cálculo integral, una fracción racional se integra descomponiéndola en fracciones parciales, porque cada pieza se integra con un logaritmo o una arcotangente. También se usa para resolver ecuaciones diferenciales y en el análisis de circuitos y sistemas de control.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'lineal-repetido':
        return linealRepetido(rng, level);
      case 'cuadratico':
        return cuadratico(rng, level);
      case 'impropia':
        return impropia(rng, level);
      default:
        return lineales(rng, level);
    }
  },
});
