/**
 * Productos notables: binomio al cuadrado, binomios conjugados y binomio al cubo.
 */
import { defineTopic, r, ans, step, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { box, mono, monoTex } from './_polinomios-a';

const VARIANTS = ['cuadrado', 'conjugados', 'cubo', 'elegir-desarrollo'] as const;
type Variant = (typeof VARIANTS)[number];

interface Binomial {
  c1: number;
  m: number;
  d: number;
  n: number;
  /** +1 si es a + b, -1 si es a - b. */
  s: 1 | -1;
}

/** Binomio a ± b con a = c1·x^m y b = d·x^n, ambos con coeficiente positivo. */
function genBinomial(rng: Rng, level: Level, cube: boolean): Binomial {
  const s = rng.sign();
  if (level === 1) return { c1: 1, m: 1, d: rng.int(1, cube ? 3 : 6), n: 0, s };
  if (level === 2) return { c1: rng.int(1, cube ? 3 : 4), m: 1, d: rng.int(1, cube ? 4 : 7), n: 0, s };
  // Nivel 3: exponentes mayores y/o términos con x en los dos lugares.
  const m = cube ? 1 : rng.pick([1, 2, 2]);
  const n = m === 2 ? rng.pick([0, 1]) : 0;
  const c1 = rng.int(1, cube ? 4 : 5);
  const d = rng.int(1, cube ? 4 : 7);
  return { c1, m, d, n, s };
}

const aTex = (b: Binomial): string => monoTex(b.c1, b.m);
const bTex = (b: Binomial): string => monoTex(b.d, b.n);
const aPoly = (b: Binomial): Poly => mono(b.c1, b.m);
const bPoly = (b: Binomial): Poly => mono(b.d, b.n);
const base = (b: Binomial): Poly => aPoly(b).add(bPoly(b).scale(b.s));
const baseTex = (b: Binomial): string => `${aTex(b)} ${b.s > 0 ? '+' : '-'} ${bTex(b)}`;

/** Envuelve en paréntesis salvo si es un número solo o la variable sola. */
const w = (latex: string): string => (/^[0-9]+$/.test(latex) || latex === 'x' ? latex : `(${latex})`);

/* -------------------------------------------------------------------------- */
/*  Binomio al cuadrado                                                        */
/* -------------------------------------------------------------------------- */

function cuadrado(rng: Rng, level: Level): Problem {
  const b = genBinomial(rng, level, false);
  const P = base(b);
  const R = P.pow(2);
  const a = aTex(b);
  const bb = bTex(b);
  const mid = 2 * b.c1 * b.d * b.s;
  const sg = b.s > 0 ? '+' : '-';
  return {
    variant: 'cuadrado',
    statement: r`Desarrolla el binomio al cuadrado:

$$(${baseTex(b)})^{2}$$`,
    answer: ans.expr(R.toExpr(), { form: 'expanded' }),
    answerLatex: R.toLatex(),
    oracle: { kind: 'equiv', expr: `(${P.toExpr()})^2` },
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints: [
      r`Usa $(a ${sg} b)^2 = a^2 ${sg} 2ab + b^2$: el cuadrado del primero, ${b.s > 0 ? 'más' : 'menos'} el doble producto, más el cuadrado del segundo.`,
      r`No elimines el doble producto: $(a ${sg} b)^2$ **no** es $a^2 ${sg} b^2$.`,
    ],
    solution: [
      step(
        r`Identifica el primer término $a$ y el segundo término $b$ del binomio.`,
        r`a = ${a}, \qquad b = ${bb}`,
      ),
      step(
        r`Sustituye en la fórmula $(a ${sg} b)^2 = a^2 ${sg} 2ab + b^2$.`,
        r`${w(a)}^{2} ${sg} 2 \cdot ${w(a)} \cdot ${w(bb)} + ${w(bb)}^{2}`,
        {
          prompt: r`¿Cuál es el coeficiente (con su signo) del término del medio una vez calculado?`,
          answer: ans.num(mid),
        },
      ),
      step(r`Calcula las potencias y el producto, y escribe el resultado ordenado.`, R.toLatex()),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Binomios conjugados                                                        */
/* -------------------------------------------------------------------------- */

function conjugados(rng: Rng, level: Level): Problem {
  const b = genBinomial(rng, level, false);
  if (b.d === 1) b.d = rng.int(2, 7); // evita b² = 1 (pregunta trivial)
  const plusFirst = rng.bool();
  const f1 = `${aTex(b)} + ${bTex(b)}`;
  const f2 = `${aTex(b)} - ${bTex(b)}`;
  const R = aPoly(b).pow(2).sub(bPoly(b).pow(2));
  const a = aTex(b);
  const bb = bTex(b);
  const b2 = bPoly(b).pow(2);
  return {
    variant: 'conjugados',
    statement: r`Desarrolla el producto:

$$(${plusFirst ? f1 : f2})(${plusFirst ? f2 : f1})$$`,
    answer: ans.expr(R.toExpr(), { form: 'expanded' }),
    answerLatex: R.toLatex(),
    oracle: { kind: 'equiv', expr: `(${aPoly(b).add(bPoly(b)).toExpr()})*(${aPoly(b).sub(bPoly(b)).toExpr()})` },
    seconds: level === 1 ? 35 : level === 2 ? 50 : 75,
    hints: [
      r`Los dos factores solo difieren en el signo del segundo término: son **binomios conjugados**.`,
      r`El producto de conjugados es una diferencia de cuadrados: $(a + b)(a - b) = a^2 - b^2$. Los términos cruzados se cancelan.`,
    ],
    solution: [
      step(
        r`Reconoce que son binomios conjugados, con $a$ y $b$ iguales en los dos factores.`,
        r`a = ${a}, \qquad b = ${bb}`,
      ),
      step(
        r`Aplica $(a + b)(a - b) = a^2 - b^2$: el cuadrado del primero menos el cuadrado del segundo. No hay término medio porque $+ab$ y $-ab$ se cancelan.`,
        r`${w(a)}^{2} - ${w(bb)}^{2}`,
        { prompt: r`¿Cuánto vale $b^2$? Escribe solo su coeficiente numérico.`, answer: ans.num(b2.lead.toNumber()) },
      ),
      step(r`Calcula los cuadrados.`, R.toLatex()),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Binomio al cubo                                                            */
/* -------------------------------------------------------------------------- */

function cubo(rng: Rng, level: Level): Problem {
  const b = genBinomial(rng, level, true);
  const P = base(b);
  const R = P.pow(3);
  const a = aTex(b);
  const bb = bTex(b);
  const sg = b.s > 0 ? '+' : '-';
  const A2 = aPoly(b).pow(2);
  const B2 = bPoly(b).pow(2);
  const B3 = bPoly(b).pow(3);
  const A3 = aPoly(b).pow(3);
  const midCoef = 3 * b.c1 * b.c1 * b.d * b.s; // 3a²b con signo
  const sub = (x: string, e: number): string => `${w(x)}^{${e}}`;
  // El término en x^k con coeficiente 3a²b: su exponente es 2m + n.
  const kMid = 2 * b.m + b.n;
  return {
    variant: 'cubo',
    statement: r`Desarrolla el binomio al cubo:

$$(${baseTex(b)})^{3}$$`,
    answer: ans.expr(R.toExpr(), { form: 'expanded' }),
    answerLatex: R.toLatex(),
    oracle: { kind: 'equiv', expr: `(${P.toExpr()})^3` },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
    hints: [
      r`Usa $(a ${sg} b)^3 = a^3 ${sg} 3a^2 b + 3ab^2 ${sg} b^3$. Los coeficientes $1,\ 3,\ 3,\ 1$ no cambian.`,
      r`${b.s > 0 ? 'Todos los signos son positivos.' : 'Los signos se alternan: $+,\\ -,\\ +,\\ -$.'} Calcula cada uno de los cuatro términos por separado.`,
    ],
    solution: [
      step(
        r`Identifica el primer término $a$ y el segundo término $b$.`,
        r`a = ${a}, \qquad b = ${bb}`,
      ),
      step(
        r`Sustituye en $(a ${sg} b)^3 = a^3 ${sg} 3a^2 b + 3ab^2 ${sg} b^3$.`,
        r`${sub(a, 3)} ${sg} 3 \cdot ${sub(a, 2)} \cdot ${w(bb)} + 3 \cdot ${w(a)} \cdot ${sub(bb, 2)} ${sg} ${sub(bb, 3)}`,
      ),
      step(
        r`Calcula primero las potencias que aparecen.`,
        r`a^{2} = ${A2.toLatex()}, \quad a^{3} = ${A3.toLatex()}, \quad b^{2} = ${B2.toLatex()}, \quad b^{3} = ${B3.toLatex()}`,
      ),
      step(
        r`Multiplica por los coeficientes y escribe el resultado ordenado.`,
        R.toLatex(),
        {
          prompt: r`¿Cuál es el coeficiente (con signo) del término en $x^{${kMid}}$ del resultado?`,
          answer: ans.num(midCoef),
        },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Reconocer el desarrollo correcto                                           */
/* -------------------------------------------------------------------------- */

function elegirDesarrollo(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['cuadrado', 'conjugados', 'cubo'] as const);
  const b = genBinomial(rng, Math.max(level, 2) as Level, kind === 'cubo');
  const A = aPoly(b);
  const B = bPoly(b);
  const Bs = B.scale(b.s);
  let statementExpr: string;
  let correct: Poly;
  let wrong: Poly[];
  let why: string;
  if (kind === 'cuadrado') {
    statementExpr = `(${baseTex(b)})^{2}`;
    correct = A.add(Bs).pow(2);
    wrong = [
      A.pow(2).add(B.pow(2)),
      A.pow(2).sub(A.mul(Bs).scale(2)).add(Bs.pow(2)),
      A.pow(2).add(A.mul(Bs)).add(Bs.pow(2)),
      A.pow(2).sub(B.pow(2)),
    ];
    why = r`Es el cuadrado del primero, más el **doble producto** (con el signo del binomio), más el cuadrado del segundo. Las opciones sin término medio o con el signo del medio invertido son los errores típicos.`;
  } else if (kind === 'conjugados') {
    statementExpr = `(${aTex(b)} + ${bTex(b)})(${aTex(b)} - ${bTex(b)})`;
    correct = A.pow(2).sub(B.pow(2));
    wrong = [
      A.pow(2).add(B.pow(2)),
      A.pow(2).sub(A.mul(B).scale(2)).add(B.pow(2)),
      A.pow(2).add(A.mul(B).scale(2)).add(B.pow(2)),
      A.pow(2).sub(A.mul(B)).sub(B.pow(2)),
    ];
    why = r`Los términos cruzados $+ab$ y $-ab$ se cancelan, así que no hay término medio, y el segundo cuadrado **resta**: $a^2 - b^2$.`;
  } else {
    statementExpr = `(${baseTex(b)})^{3}`;
    correct = A.add(Bs).pow(3);
    wrong = [
      A.pow(3).add(Bs.pow(3)),
      A.pow(3).add(A.pow(2).mul(Bs).scale(3)).add(Bs.pow(3)),
      A.pow(3).add(A.pow(2).mul(Bs)).add(A.mul(Bs.pow(2))).add(Bs.pow(3)),
      A.pow(3).add(A.pow(2).mul(B).scale(3)).add(A.mul(B.pow(2)).scale(3)).add(B.pow(3)),
      A.pow(3).sub(A.pow(2).mul(Bs).scale(3)).add(A.mul(Bs.pow(2)).scale(3)).sub(Bs.pow(3)),
    ];
    why = r`Es $a^3 \pm 3a^2 b + 3ab^2 \pm b^3$: hay cuatro términos, con coeficientes $1,\ 3,\ 3,\ 1$, y los signos de $b$ y $b^3$ son los del binomio.`;
  }
  const seen = new Set<string>([correct.toLatex()]);
  const distractors: string[] = [];
  for (const wr of rng.shuffle(wrong)) {
    if (wr.equals(correct)) continue;
    const t = wr.toLatex();
    if (seen.has(t)) continue;
    seen.add(t);
    distractors.push(r`$${t}$`);
  }
  const options = [r`$${correct.toLatex()}$`, ...distractors.slice(0, 3)];
  return {
    variant: 'elegir-desarrollo',
    statement: r`¿Cuál es el desarrollo correcto de $${statementExpr}$?`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      r`Escribe la fórmula del producto notable antes de mirar las opciones, e identifica cuánto valen $a$ y $b$.`,
      r`Comprueba con un valor: sustituye $x = 1$ en el binomio original y en cada opción; la correcta debe dar lo mismo.`,
    ],
    solution: [
      step(
        r`Reconoce el producto notable y sus partes: $a = ${aTex(b)}$ y $b = ${bTex(b)}$.`,
        statementExpr,
      ),
      step(r`Aplica la fórmula y obtén el desarrollo.`, correct.toLatex()),
      step(r`Descarta las demás opciones. ${why}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/productos-notables',

  lesson: {
    intro: r`Algunos productos aparecen tanto que conviene aprender su resultado de memoria: el **binomio al cuadrado**, los **binomios conjugados** y el **binomio al cubo**. Con las fórmulas desarrollas en un solo paso lo que de otra forma exigiría cuatro u ocho productos, y reconoces la estructura del resultado. La idea clave: $(a + b)^2$ **no** es $a^2 + b^2$; falta el doble producto.`,

    visual: {
      text: r`Un cuadrado de lado $\azul{a} + \rojo{b}$ tiene área $(a + b)^2$. Míralo partido en cuatro piezas: un cuadrado azul de área \azul{$a^2$}, uno rojo de área \rojo{$b^2$} y **dos** rectángulos naranja, cada uno de área \naranja{$ab$}. Por eso:

$$(\azul{a} + \rojo{b})^2 = \azul{a^2} + \naranja{2ab} + \rojo{b^2}$$

Si solo sumaras los cuadrados azul y rojo te faltarían los dos rectángulos naranja. En la segunda figura, los términos cruzados de un producto de conjugados tienen signos opuestos y se anulan. La tercera figura resume los coeficientes de las potencias del binomio.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 8],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              ...box(0, 3, 4, 4, 'azul'),
              ...box(4, 3, 3, 4, 'naranja'),
              ...box(0, 0, 4, 3, 'naranja'),
              ...box(4, 0, 3, 3, 'rojo'),
            ],
            labels: [
              { x: 2, y: 5, text: r`a^2`, color: 'azul' },
              { x: 5.5, y: 5, text: r`ab`, color: 'naranja' },
              { x: 2, y: 1.5, text: r`ab`, color: 'naranja' },
              { x: 5.5, y: 1.5, text: r`b^2`, color: 'rojo' },
              { x: 2, y: 7.6, text: r`a`, color: 'azul' },
              { x: 5.5, y: 7.6, text: r`b`, color: 'rojo' },
              { x: -0.6, y: 5, text: r`a`, color: 'azul' },
              { x: -0.6, y: 1.5, text: r`b`, color: 'rojo' },
            ],
            alt: 'Un cuadrado grande de lado a más b dividido en cuatro piezas: un cuadrado azul a cuadrada arriba a la izquierda, un cuadrado rojo b cuadrada abajo a la derecha, y dos rectángulos naranja de área a b en las otras dos esquinas.',
          }),
          caption: r`El área del cuadrado grande es $(a + b)^2 = \azul{a^2} + \naranja{ab} + \naranja{ab} + \rojo{b^2}$.`,
        },
        {
          figure: table({
            headers: [r`$\times$`, r`$x$`, r`$+\,3$`],
            rows: [
              [r`$x$`, r`$\azul{x^2}$`, r`$\naranja{3x}$`],
              [r`$-\,3$`, r`$\naranja{-3x}$`, r`$\rojo{-9}$`],
            ],
            alt: 'Tabla de multiplicación de equis más tres por equis menos tres. Casillas: equis cuadrada, tres equis, menos tres equis y menos nueve. Los dos términos con equis se cancelan.',
          }),
          caption: r`$(x + 3)(x - 3) = x^2 \,\naranja{+ 3x - 3x}\, \rojo{- 9} = x^2 - 9$: el término medio se anula.`,
        },
        {
          figure: table({
            headers: [r`Producto notable`, r`Desarrollo`],
            rows: [
              [r`$(a + b)^2$`, r`$a^2 + 2ab + b^2$`],
              [r`$(a - b)^2$`, r`$a^2 - 2ab + b^2$`],
              [r`$(a + b)(a - b)$`, r`$a^2 - b^2$`],
              [r`$(a + b)^3$`, r`$a^3 + 3a^2b + 3ab^2 + b^3$`],
              [r`$(a - b)^3$`, r`$a^3 - 3a^2b + 3ab^2 - b^3$`],
            ],
            alt: 'Tabla con cinco productos notables y su desarrollo: binomio al cuadrado con suma y con resta, conjugados, y binomio al cubo con suma y con resta.',
          }),
          caption: r`En el cubo los coeficientes son $1,\ 3,\ 3,\ 1$; con $a - b$, los signos de $b$ y $b^3$ son negativos.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay tres productos tan comunes que vale la pena reconocerlos de inmediato. ' +
        'El primero es un binomio al cuadrado. Elevar a más be al cuadrado no es sumar los cuadrados. Es el cuadrado del primero, más el doble del primero por el segundo, más el cuadrado del segundo. Tres términos, y el del medio es el que más se olvida. ' +
        'Si el binomio es una resta, lo único que cambia es el signo del término del medio, que se vuelve negativo. ' +
        'El segundo producto son los binomios conjugados: a más be por a menos be. Son iguales, salvo por un signo. Al multiplicarlos, los términos del medio se cancelan, y queda el cuadrado del primero menos el cuadrado del segundo. ' +
        'El tercero es el binomio al cubo. Tiene cuatro términos, con coeficientes uno, tres, tres, uno. Los exponentes de a bajan, los de be suben. ' +
        'Antes de usar cualquier fórmula, nombra con claridad quién es a y quién es be.',
      mnemonic: 'Cuadrado del primero, doble producto, cuadrado del segundo. Y en el cubo: uno, tres, tres, uno.',
      selfTalk: 'Explica en voz alta por qué a más be al cuadrado no es a cuadrada más be cuadrada, y por qué en los conjugados desaparece el término del medio.',
    },

    reading: {
      text: r`**Definición.** Un *producto notable* es un producto de polinomios cuyo desarrollo sigue una regla fija. Para cualesquiera expresiones $a$ y $b$:

- Binomio al cuadrado: $(a + b)^2 = a^2 + 2ab + b^2$ y $(a - b)^2 = a^2 - 2ab + b^2$.
- Binomios conjugados: $(a + b)(a - b) = a^2 - b^2$.
- Binomio al cubo: $(a + b)^3 = a^3 + 3a^2b + 3ab^2 + b^3$ y $(a - b)^3 = a^3 - 3a^2b + 3ab^2 - b^3$.

**Procedimiento.**

1. Identifica el producto notable y escribe cuánto valen $a$ y $b$ (pueden ser monomios completos, como $3x$ o $x^2$).
2. Sustituye en la fórmula, poniendo entre paréntesis cada monomio antes de elevarlo.
3. Calcula las potencias y los productos, y ordena de mayor a menor grado.

**Notas.**

- $(a + b)^2 \neq a^2 + b^2$ y $(a + b)^3 \neq a^3 + b^3$ en general: faltan los términos con $ab$.
- En $(a - b)^2$ el término medio es negativo, pero $b^2$ es siempre positivo.
- En $(a - b)^3$ los signos se alternan: $+,\ -,\ +,\ -$.
- Cada fórmula se deduce multiplicando término a término; por ejemplo, $(a+b)^3 = (a+b)^2(a+b)$.`,
      terms: [
        { term: 'Binomio', def: r`Polinomio con dos términos, como $2x + 5$.` },
        { term: 'Binomios conjugados', def: r`Dos binomios que solo difieren en el signo de uno de sus términos: $a + b$ y $a - b$.` },
        { term: 'Doble producto', def: r`El término $2ab$ del desarrollo de $(a \pm b)^2$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y compara tres curvas: la azul es $(x + a)^2$, la roja punteada es el «atajo» equivocado $x^2 + a^2$ y la verde punteada es $x^2 + 2ax + a^2$. **Predice** antes de mover: ¿cuál de las dos punteadas coincidirá con la azul? Luego: 1) con $a = 2$, comprueba en los datos cuánto «falta» en $x = 1$ para pasar de $1 + a^2$ a $(1 + a)^2$; 2) pon $a$ negativa y observa hacia dónde se desplaza la parábola; 3) busca un valor de $a$ en el que el atajo equivocado **sí** coincida con la azul. ¿Qué te dice eso del doble producto?`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: -4, max: 4, step: 1, value: 2 }],
        graph: graph({
          x: [-8, 8],
          y: [-5, 60],
          fns: [
            { expr: '(x + a)^2', color: 'azul' },
            { expr: 'x^2 + a^2', color: 'rojo', dashed: true },
            { expr: 'x^2 + 2*a*x + a^2', color: 'verde', dashed: true },
          ],
          alt: 'Tres parábolas: la azul es equis más a al cuadrado; la roja punteada es equis cuadrada más a cuadrada; la verde punteada es equis cuadrada más dos a equis más a cuadrada, que se encima sobre la azul.',
        }),
        readouts: [
          { label: r`Término medio: $2a$ (el que multiplica a $x$)`, expr: '2*a', decimals: 0 },
          { label: r`$(1 + a)^2$`, expr: '(1 + a)^2', decimals: 0 },
          { label: r`$1 + a^2$ (el atajo equivocado)`, expr: '1 + a^2', decimals: 0 },
        ],
        prompt: r`\azul{$(x + a)^2$} coincide con \verde{$x^2 + 2ax + a^2$}, pero no con \rojo{$x^2 + a^2$}. Compara las dos lecturas de abajo.`,
      },
    },

    formulas: [
      r`(a \pm b)^2 = a^2 \pm 2ab + b^2`,
      r`(a + b)(a - b) = a^2 - b^2`,
      r`(a + b)^3 = a^3 + 3a^2 b + 3a b^2 + b^3`,
      r`(a - b)^3 = a^3 - 3a^2 b + 3a b^2 - b^3`,
    ],

    mistakes: [
      {
        wrong: r`$(x + 3)^2 = x^2 + 9$`,
        right: r`$(x + 3)^2 = x^2 + 6x + 9$`,
        why: r`Se elevó cada término al cuadrado y se olvidó el doble producto $2 \cdot x \cdot 3 = 6x$. Recuerda que el cuadrado es $(x + 3)(x + 3)$, y cuatro productos dan tres términos.`,
      },
      {
        wrong: r`$(2x - 5)^2 = 4x^2 - 25$`,
        right: r`$(2x - 5)^2 = 4x^2 - 20x + 25$`,
        why: r`Se confundió con el producto de conjugados. Un binomio al cuadrado siempre tiene tres términos, y $(-5)^2 = +25$, no $-25$.`,
      },
      {
        wrong: r`$(x + 2)^3 = x^3 + 8$`,
        right: r`$(x + 2)^3 = x^3 + 6x^2 + 12x + 8$`,
        why: r`Elevar al cubo cada término no basta: faltan $3a^2b = 6x^2$ y $3ab^2 = 12x$. El binomio al cubo siempre tiene cuatro términos.`,
      },
    ],

    realWorld: r`Si un cuadrado de lado $x$ crece $3$ unidades por lado, su área nueva es $(x + 3)^2$: ganó $6x + 9$, no solo $9$. La misma idea sirve para variaciones de volumen en un cubo y, en cálculo, para desarrollar $(x + h)^2$ y $(x + h)^3$ al derivar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['cuadrado', 'conjugados', 'cubo'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'conjugados':
        return conjugados(rng, level);
      case 'cubo':
        return cubo(rng, level);
      case 'elegir-desarrollo':
        return elegirDesarrollo(rng, level);
      default:
        return cuadrado(rng, level);
    }
  },
});
