/**
 * Expresiones racionales — sumar y restar con el mínimo común denominador.
 * La respuesta se da como numerador y denominador de la fracción simplificada.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  type Prod,
  FORMAT_NOTE,
  distinctLins,
  fractionAnswer,
  fractionOracles,
  fracTex,
  factorPoly,
  isReduced,
  lcmProd,
  missingProd,
  prod,
  prodExpr,
  prodPoly,
  prodTex,
} from './_racionales-alg';

const VARIANTS = ['monomios', 'mismo-denominador', 'denominadores-distintos', 'factor-comun'] as const;
type Variant = (typeof VARIANTS)[number];

interface Term {
  N: Poly;
  D: Prod;
  sign: 1 | -1;
}

const X: Lin = { a: 1, b: 0 };

/* -------------------------------------------------------------------------- */
/*  Numeradores                                                                */
/* -------------------------------------------------------------------------- */

function constNum(rng: Rng, hi: number, signed: boolean): Poly {
  const c = rng.int(1, hi);
  return Poly.constant(signed && rng.bool(0.4) ? -c : c);
}

function linNum(rng: Rng, aMax: number, bMax: number, signed: boolean): Poly {
  const a = rng.int(1, aMax) * (signed && rng.bool(0.3) ? -1 : 1);
  const b = rng.intNZ(-bMax, bMax);
  return Poly.of(a, b);
}

/* -------------------------------------------------------------------------- */
/*  Variantes: construcción de los términos                                    */
/* -------------------------------------------------------------------------- */

function monomios(rng: Rng, level: Level): Term[] {
  const ks = level === 1 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 8, 9, 10, 12];
  const pairs: [number, number][] = level === 1 ? [[1, 1], [1, 2], [2, 1]] : [[1, 1], [1, 2], [2, 1], [2, 2], [1, 3], [3, 1]];
  for (let i = 0; i < 200; i++) {
    const [e1, e2] = rng.pick(pairs);
    const k1 = rng.pick(ks);
    const k2 = rng.pick(ks);
    if (k1 === k2 && e1 === e2) continue;
    if (k1 === 1 && k2 === 1 && Math.abs(e1 - e2) === 0) continue;
    const D1 = prod(k1, Array(e1).fill(X));
    const D2 = prod(k2, Array(e2).fill(X));
    let N1: Poly;
    let N2: Poly;
    if (level === 1) {
      N1 = constNum(rng, 9, false);
      N2 = constNum(rng, 9, false);
    } else if (level === 2) {
      const lin = rng.bool();
      N1 = lin ? linNum(rng, 2, 6, false) : constNum(rng, 9, false);
      N2 = lin ? constNum(rng, 9, false) : linNum(rng, 2, 6, false);
    } else {
      N1 = linNum(rng, 4, 7, true);
      N2 = rng.bool(0.7) ? linNum(rng, 4, 7, true) : constNum(rng, 9, true);
    }
    return [
      { N: N1, D: D1, sign: 1 },
      { N: N2, D: D2, sign: rng.sign() },
    ];
  }
  throw new Error('sumar-restar: monomios no generó un caso');
}

function mismoDenominador(rng: Rng, level: Level): { terms: Term[]; expanded: boolean } {
  const s: 1 | -1 = rng.sign();
  let D: Prod;
  if (level === 1) D = prod(1, distinctLins(rng, 1, { aMax: 2, bMax: 7 }));
  else D = prod(1, distinctLins(rng, 2, { aMax: level === 2 ? 1 : 2, bMax: 6, zero: level >= 2 }));
  const expanded = level === 3 && D.fs.length === 2;

  let A: Poly = Poly.of(1, 1);
  let B: Poly = Poly.of(1, 1);
  for (let i = 0; i < 100; i++) {
    A = level === 1 ? (rng.bool(0.5) ? constNum(rng, 8, false) : linNum(rng, 1, 7, false)) : linNum(rng, level === 2 ? 3 : 4, 7, level === 3);
    if (level >= 2 && rng.bool(level === 2 ? 0.5 : 0.65)) {
      // El numerador resultante comparte un factor con el denominador, así que el resultado se simplifica.
      const f = rng.pick(D.fs);
      const c = rng.pick([1, 1, 2, 3, -1, -2]);
      const N = Poly.constant(c).mul(Poly.of(f.a, f.b));
      B = s === 1 ? N.sub(A) : A.sub(N);
    } else {
      B = level === 1 ? (rng.bool(0.5) ? constNum(rng, 8, false) : linNum(rng, 1, 7, false)) : linNum(rng, level === 2 ? 3 : 4, 7, level === 3);
    }
    const comb = s === 1 ? A.add(B) : A.sub(B);
    if (!B.isZero() && !comb.isZero() && !A.equals(B)) break;
  }
  return { terms: [{ N: A, D, sign: 1 }, { N: B, D, sign: s }], expanded };
}

function denominadoresDistintos(rng: Rng, level: Level): Term[] {
  const [f1, f2] = distinctLins(rng, 2, { aMax: level === 1 ? 1 : level === 2 ? 2 : 3, bMax: 6, zero: level >= 2 });
  let N1: Poly;
  let N2: Poly;
  if (level === 1) {
    N1 = constNum(rng, 6, false);
    N2 = constNum(rng, 6, false);
  } else if (level === 2) {
    const lin = rng.bool(0.5);
    N1 = lin ? linNum(rng, 2, 6, false) : constNum(rng, 7, false);
    N2 = lin ? constNum(rng, 7, false) : linNum(rng, 2, 6, false);
  } else {
    N1 = linNum(rng, 3, 6, true);
    N2 = rng.bool(0.6) ? linNum(rng, 3, 6, true) : constNum(rng, 8, true);
  }
  return [
    { N: N1, D: prod(1, [f1]), sign: 1 },
    { N: N2, D: prod(1, [f2]), sign: rng.sign() },
  ];
}

function factorComun(rng: Rng, level: Level): { terms: Term[]; expanded: boolean } {
  const [s, t1, t2] = distinctLins(rng, 3, { aMax: level === 3 ? 2 : 1, bMax: 6, zero: level >= 2 });
  const mode = level === 2 ? rng.pick(['ambos', 'contiene']) : rng.pick(['ambos', 'contiene', 'cuadrado']);
  let D1: Prod;
  let D2: Prod;
  if (mode === 'ambos') {
    D1 = prod(1, [s, t1]);
    D2 = prod(1, [s, t2]);
  } else if (mode === 'contiene') {
    D1 = prod(1, [s]);
    D2 = prod(1, [s, t1]);
  } else {
    D1 = prod(1, [s, s]);
    D2 = prod(1, [s, t1]);
  }
  const num = (): Poly => (level === 2 ? (rng.bool(0.5) ? constNum(rng, 7, false) : linNum(rng, 2, 6, false)) : rng.bool(0.6) ? linNum(rng, 3, 6, true) : constNum(rng, 8, true));
  const terms: Term[] = [
    { N: num(), D: D1, sign: 1 },
    { N: num(), D: D2, sign: rng.sign() },
  ];
  // En el nivel 3 los denominadores se muestran desarrollados: hay que factorizarlos.
  return { terms: rng.bool(0.5) ? terms : [{ ...terms[1], sign: 1 }, { ...terms[0], sign: terms[1].sign }], expanded: level === 3 };
}

/* -------------------------------------------------------------------------- */
/*  Resolución y solución paso a paso                                          */
/* -------------------------------------------------------------------------- */

const wrapN = (N: Poly): string => (N.degree === 0 ? fmt.paren(N.coef(0).toNumber()) : `(${N.toLatex("x")})`);

/** Multiplicador mostrado entre paréntesis cuando es un solo factor lineal (o como número). */
function wrapM(m: Prod): string {
  const single = m.k === 1 && m.fs.length === 1 && !(m.fs[0].a === 1 && m.fs[0].b === 0);
  return single ? `(${prodTex(m)})` : prodTex(m);
}

const isOne = (m: Prod): boolean => m.k === 1 && m.fs.length === 0;

function solve(level: Level, variant: Variant, terms: Term[], expandedDen: boolean): Problem | null {
  const dens = terms.map((t) => t.D);
  const L = lcmProd(dens);
  const Lp = prodPoly(L);
  const sameDen = dens.every((d) => prodPoly(d).equals(prodPoly(dens[0])));
  const mults = terms.map((t) => missingProd(L, t.D));
  let Ncomb = Poly.constant(0);
  terms.forEach((t, i) => {
    Ncomb = Ncomb.add(t.N.mul(prodPoly(mults[i])).scale(t.sign));
  });
  if (Ncomb.isZero()) return null;
  const fa = fractionAnswer(Ncomb, Lp);
  // Sin resultados degenerados: ni «algo sobre 1» ni un número sobre un número.
  if (fa.d.degree === 0 && Math.abs(fa.d.coef(0).toNumber()) === 1) return null;
  if (fa.n.degree === 0 && fa.d.degree === 0) return null;
  const reduced = isReduced(Ncomb, Lp);

  const showD = (d: Prod): string => (expandedDen ? prodPoly(d).toLatex('x') : prodTex(d));
  const termTex = terms
    .map((t, i) => {
      const f = fracTex(t.N.toLatex('x'), showD(t.D));
      return i === 0 ? f : r` ${t.sign === 1 ? '+' : '-'} ${f}`;
    })
    .join('');
  const orig = terms.map((t, i) => `${i === 0 ? '' : t.sign === 1 ? '+' : '-'}((${t.N.toExpr('x')})/(${prodExpr(t.D)}))`).join('');
  const word = terms.length === 2 && terms[1].sign === -1 ? 'Resta' : 'Suma';

  const steps: SolutionStep[] = [];

  if (expandedDen) {
    const distinct = terms.filter((t, i) => terms.findIndex((u) => prodPoly(u.D).equals(prodPoly(t.D))) === i);
    const lines = distinct.map((t) => r`${prodPoly(t.D).toLatex('x')} = ${prodTex(t.D)}`).join(r` \qquad `);
    const hardest = distinct.reduce((p, q) => (prodPoly(q.D).degree > prodPoly(p.D).degree ? q : p));
    steps.push(
      step(
        r`Factoriza cada denominador para ver qué factores tiene.`,
        lines,
        { prompt: r`Factoriza por completo $${prodPoly(hardest.D).toLatex('x')}$.`, answer: ans.expr(prodExpr(hardest.D), { form: 'factored' }) },
      ),
    );
  }

  if (sameDen) {
    steps.push(
      step(
        r`Las fracciones ya tienen el mismo denominador, así que se opera solo con los numeradores y el denominador se conserva.`,
        r`${fracTex(`${wrapN(terms[0].N)} ${terms[1].sign === 1 ? '+' : '-'} ${wrapN(terms[1].N)}`, showD(terms[0].D))}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Busca el **mínimo común denominador** (MCD): cada factor distinto, con su mayor exponente, y el mínimo común múltiplo de los coeficientes numéricos.`,
        r`\text{MCD} = ${prodTex(L)}`,
        { prompt: r`Escribe el mínimo común denominador.`, answer: ans.expr(prodExpr(L)) },
      ),
    );
    const colors = ['verde', 'naranja'];
    const parts = terms.map((t, i) => {
      const m = mults[i];
      const top = isOne(m) ? wrapN(t.N) : `${wrapN(t.N)} \\cdot \\${colors[i]}{${wrapM(m)}}`;
      return fracTex(top, prodTex(L));
    });
    steps.push(
      step(
        r`Reescribe cada fracción con el MCD: multiplica numerador y denominador por lo que le falta a su denominador (en color).`,
        parts.map((p, i) => (i === 0 ? p : `${terms[i].sign === 1 ? '+' : '-'} ${p}`)).join(' '),
      ),
    );
  }

  // Combinar numeradores.
  const pieces = terms.map((t, i) => {
    const m = mults[i];
    const base = sameDen || isOne(m) ? wrapN(t.N) : `${wrapN(t.N)} \\cdot ${wrapM(m)}`;
    return base;
  });
  const combined = pieces
    .map((p, i) => (i === 0 ? p : terms[i].sign === 1 ? `+ ${p}` : p.includes("\\cdot") ? `- (${p})` : `- ${p}`))
    .join(' ');
  const Ltex = sameDen ? showD(terms[0].D) : prodTex(L);
  steps.push(
    step(
      terms.some((t) => t.sign === -1)
        ? r`Combina los numeradores sobre el denominador común. Al restar, el signo afecta a **todo** el numerador: escríbelo entre paréntesis y desarróllalo con cuidado.`
        : r`Combina los numeradores sobre el denominador común y desarrolla.`,
      r`${fracTex(combined, Ltex)} = ${fracTex(Ncomb.toLatex('x'), Ltex)}`,
      { prompt: r`¿Cuál es el numerador ya desarrollado y con los términos semejantes reducidos?`, answer: ans.expr(Ncomb.toExpr('x'), { form: 'expanded' }) },
    ),
  );

  if (!reduced) {
    const fn = factorPoly(Ncomb);
    steps.push(
      step(
        r`Revisa si se puede simplificar: factoriza el numerador y cancela los factores que comparte con el denominador (y reduce los números).`,
        r`${fracTex(prodTex(fn), Ltex)} = ${fa.latex}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Revisa si se puede simplificar: el numerador no comparte factores con el denominador, así que el resultado ya está simplificado.`,
        fa.latex,
      ),
    );
  }

  return {
    variant,
    statement: r`${word} y simplifica: $${termTex}$. ${FORMAT_NOTE}`,
    answer: fa.answer,
    answerLatex: fa.latex,
    oracle: fractionOracles(orig, fa.nExpr, fa.dExpr),
    seconds: 70 + 35 * (level - 1) + (expandedDen ? 30 : 0),
    hints: [
      sameDen
        ? r`Con el mismo denominador, opera los numeradores. Si restas, usa paréntesis para el segundo numerador completo.`
        : r`Primero halla el MCD de los denominadores y reescribe cada fracción con él.`,
      r`Después de combinar, factoriza el numerador por si algún factor se cancela con el denominador.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'racionales-alg/sumar-restar',

  lesson: {
    intro: r`Dos fracciones, numéricas o algebraicas, solo se pueden sumar o restar cuando tienen el mismo denominador. Si no lo tienen, se reescribe cada una con el **mínimo común denominador** (MCD): el producto de cada factor distinto, con su mayor exponente. Entonces se operan los numeradores, se desarrolla y se simplifica. Este paso es la base para resolver ecuaciones racionales.`,

    visual: {
      text: r`Sigue el ejemplo $\frac{3}{x+1} + \frac{2}{x-2}$. Los denominadores no comparten factores, así que el MCD es $(x+1)(x-2)$. A la primera fracción le falta el factor \verde{$(x-2)$} y a la segunda le falta \naranja{$(x+1)$}: multiplicando arriba y abajo por lo que falta, las dos quedan con el mismo denominador. Entonces los numeradores se suman: $3\verde{(x-2)} + 2\naranja{(x+1)} = 5x - 4$.

La segunda tabla muestra el mismo método con números: $\frac{1}{2} + \frac{1}{3}$ se reescribe con denominador $6$ antes de sumar. Es exactamente la misma idea.`,
      figures: [
        {
          figure: table({
            headers: ['Paso', 'Expresión'],
            rows: [
              ['Original', r`$\frac{3}{x+1} + \frac{2}{x-2}$`],
              ['MCD', r`$(x+1)(x-2)$`],
              ['Mismo denominador', r`$\frac{3\verde{(x-2)}}{(x+1)\verde{(x-2)}} + \frac{2\naranja{(x+1)}}{(x-2)\naranja{(x+1)}}$`],
              ['Suma de numeradores', r`$\frac{3\verde{(x-2)} + 2\naranja{(x+1)}}{(x+1)(x-2)} = \frac{5x - 4}{(x+1)(x-2)}$`],
            ],
            alt: 'Tabla con los pasos del ejemplo: la suma original, el mínimo común denominador, cada fracción reescrita con ese denominador (con los factores que faltan en verde y naranja) y el resultado.',
          }),
          caption: r`Lo que le faltaba a cada fracción está en \verde{verde} y \naranja{naranja}.`,
        },
        {
          figure: table({
            headers: ['Con números', 'Con expresiones'],
            rows: [
              [r`$\frac{1}{2} + \frac{1}{3}$`, r`$\frac{1}{x} + \frac{1}{x+1}$`],
              [r`MCD $= 2 \cdot 3 = 6$`, r`MCD $= x(x+1)$`],
              [r`$\frac{3}{6} + \frac{2}{6}$`, r`$\frac{x+1}{x(x+1)} + \frac{x}{x(x+1)}$`],
              [r`$\frac{5}{6}$`, r`$\frac{2x+1}{x(x+1)}$`],
            ],
            alt: 'Tabla de dos columnas que compara sumar un medio más un tercio con sumar uno entre equis más uno entre equis más uno: el método es el mismo.',
          }),
          caption: r`Mismo método: mismo denominador, suma de numeradores.`,
        },
      ],
    },

    auditory: {
      script:
        'Para sumar o restar fracciones, los denominadores tienen que ser iguales. Con números lo haces sin pensar: un medio más un tercio, los pasas a sextos. Con expresiones algebraicas es lo mismo. ' +
        'Primero factoriza los denominadores. Luego arma el mínimo común denominador: toma cada factor distinto, una sola vez, con el mayor exponente que aparezca. Si hay números, usa el mínimo común múltiplo. ' +
        'Después, a cada fracción multiplícale arriba y abajo lo que le falta para llegar a ese denominador. Ahora sí, escribe un solo denominador y combina los numeradores. ' +
        'Atención con la resta: el signo menos afecta a todo el numerador de la segunda fracción, así que ponlo entre paréntesis y distribuye el signo. ' +
        'Por último, desarrolla, reduce términos semejantes y revisa si el numerador se factoriza y comparte algún factor con el denominador. Si es así, cancélalo.',
      mnemonic: 'Mismo denominador primero; la resta cambia el signo a todo el numerador.',
      selfTalk: 'Explica con tus palabras cómo armas el mínimo común denominador y por qué al restar hay que usar paréntesis.',
    },

    reading: {
      text: r`**Definición.** Para $B \neq 0$:
$$\frac{A}{B} + \frac{C}{B} = \frac{A + C}{B}, \qquad \frac{A}{B} - \frac{C}{B} = \frac{A - C}{B}.$$
Con denominadores distintos, se reescriben con un denominador común. El **mínimo común denominador** (MCD) es el polinomio de menor grado (con coeficientes enteros más pequeños) que es múltiplo de todos los denominadores.

**Procedimiento.**

1. Factoriza por completo cada denominador.
2. Forma el MCD: cada factor distinto una vez, con su mayor exponente, y el mínimo común múltiplo de los coeficientes numéricos.
3. Multiplica numerador y denominador de cada fracción por los factores que le faltan para llegar al MCD.
4. Combina los numeradores sobre el MCD; al restar, usa paréntesis para el numerador completo que se resta.
5. Desarrolla, reduce términos semejantes, factoriza el numerador y cancela los factores comunes con el denominador.

**Notas.**

- El MCD no es siempre el producto de los denominadores: si comparten factores, ese factor aparece una sola vez (por ejemplo, el MCD de $x^2 - 1$ y $x - 1$ es $x^2 - 1$).
- Los valores excluidos son los que anulan algún denominador original, aunque luego se cancele un factor.`,
      terms: [
        { term: 'Mínimo común denominador', def: r`Menor expresión que es múltiplo de todos los denominadores: contiene cada factor distinto con su mayor exponente.` },
        { term: 'Fracciones equivalentes', def: r`Fracciones que valen lo mismo; se obtienen multiplicando numerador y denominador por el mismo factor no nulo.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, la curva \azul{azul} es $\frac{a}{x+1} + \frac{b}{x-2}$ y la curva \naranja{naranja} punteada es la fracción única $\frac{(a+b)x + (b - 2a)}{(x+1)(x-2)}$. **Predice** primero qué verás. Después prueba tres cosas: 1) mueve $a$ y $b$ y comprueba que las curvas coinciden y que las lecturas dan los coeficientes del numerador; 2) busca valores de $a$ y $b$ para que el numerador sea una constante; 3) pon $b = 0$: ¿qué pasa con la asíntota en $x = 2$? Explica por qué.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 3 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-10, 10],
          fns: [
            { expr: 'a/(x+1)+b/(x-2)', color: 'azul' },
            { expr: '((a+b)*x+(b-2*a))/((x+1)*(x-2))', color: 'naranja', dashed: true },
          ],
          vlines: [
            { at: -1, color: 'gris', dashed: true },
            { at: 2, color: 'gris', dashed: true },
          ],
          alt: 'Dos curvas superpuestas, la suma de dos fracciones y la fracción única equivalente, con asíntotas verticales punteadas en equis igual a menos uno y equis igual a dos.',
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en el numerador, $a + b$`, expr: 'a+b', decimals: 0 },
          { label: r`Término constante del numerador, $b - 2a$`, expr: 'b-2*a', decimals: 0 },
        ],
        prompt: r`Las dos curvas deben coincidir: sumar fracciones con el MCD no cambia su valor. Las rectas punteadas son $x = -1$ y $x = 2$, valores excluidos.`,
      },
    },

    formulas: [
      r`\frac{A}{D} \pm \frac{B}{D} = \frac{A \pm B}{D}`,
      r`\text{MCD: cada factor distinto, con su mayor exponente}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{2}{x} + \frac{3}{x+1} = \frac{5}{2x+1}$`,
        right: r`$\frac{2}{x} + \frac{3}{x+1} = \frac{2(x+1) + 3x}{x(x+1)} = \frac{5x+2}{x(x+1)}$`,
        why: r`No se suman numeradores con numeradores y denominadores con denominadores: eso solo se hace al multiplicar. Para sumar hace falta un denominador común.`,
      },
      {
        wrong: r`$\frac{x}{x+1} - \frac{x-3}{x+1} = \frac{x - x - 3}{x+1}$`,
        right: r`$\frac{x}{x+1} - \frac{x-3}{x+1} = \frac{x - (x-3)}{x+1} = \frac{3}{x+1}$`,
        why: r`El signo menos afecta a todo el numerador que se resta, no solo al primer término. Usa paréntesis y distribuye el signo.`,
      },
      {
        wrong: r`$\frac{3}{x+1} + \frac{2}{x-2} = \frac{3 + 2}{(x+1)(x-2)}$`,
        right: r`$\frac{3(x-2) + 2(x+1)}{(x+1)(x-2)}$`,
        why: r`Al llevar cada fracción al denominador común también hay que multiplicar su numerador por lo que le falta al denominador.`,
      },
    ],

    realWorld: r`Si una llave llena un tanque en $a$ horas y otra en $b$ horas, juntas llenan $\frac{1}{a} + \frac{1}{b}$ del tanque por hora. La misma suma aparece con resistencias en paralelo y con distancias focales de lentes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['monomios', 'mismo-denominador', 'denominadores-distintos'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    // Cada fracción de partida debe estar ya simplificada (si no, el ejercicio sería otro).
    const ok = (ts: Term[]): boolean => ts.every((t) => isReduced(t.N, prodPoly(t.D)));
    for (let i = 0; i < 80; i++) {
      let built: { terms: Term[]; expanded: boolean };
      if (v === 'monomios') built = { terms: monomios(rng, level), expanded: false };
      else if (v === 'mismo-denominador') built = mismoDenominador(rng, level);
      else if (v === 'factor-comun') built = factorComun(rng, level);
      else built = { terms: denominadoresDistintos(rng, level), expanded: false };
      const p = solve(level, v, built.terms, built.expanded);
      if (p && ok(built.terms)) return p;
    }
    throw new Error('sumar-restar: no se generó un caso');
  },
});
