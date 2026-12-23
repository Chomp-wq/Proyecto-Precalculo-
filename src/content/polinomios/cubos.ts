/**
 * Suma y diferencia de cubos: a³ + b³ = (a + b)(a² − ab + b²) y a³ − b³ = (a − b)(a² + ab + b²).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { bin, pickDistractors, pickVar, type Cand } from './_polinomios-b';

const VARIANTS = ['factorizar', 'identificar', 'completar', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

interface Cubes {
  p: number;
  q: number;
  /** +1 suma de cubos, −1 diferencia. */
  sg: 1 | -1;
  /** Si es true el término constante va primero (a es el número, b lleva la variable). */
  reversed: boolean;
}

function pickCubes(rng: Rng, level: Level, allowReversed = true): Cubes {
  for (let i = 0; i < 200; i++) {
    const p = level === 1 ? 1 : level === 2 ? rng.int(1, 4) : rng.int(2, 5);
    const q = level === 1 ? rng.int(2, 6) : level === 2 ? rng.int(1, 6) : rng.int(1, 7);
    if (gcd(p, q) !== 1) continue;
    if (level === 2 && p === 1 && q === 1) continue;
    return {
      p,
      q,
      sg: rng.sign(),
      reversed: allowReversed && level === 3 && rng.bool(0.4),
    };
  }
  return { p: 2, q: 3, sg: 1, reversed: false };
}

/** a y b como polinomios (a es el primer término del enunciado). */
function roots(c: Cubes): { a: Poly; b: Poly } {
  const vp = Poly.of(c.p, 0);
  const kq = Poly.constant(c.q);
  return c.reversed ? { a: kq, b: vp } : { a: vp, b: kq };
}

interface Parts {
  a: Poly;
  b: Poly;
  /** a³ + sg·b³ */
  poly: Poly;
  /** a + sg·b */
  f1: Poly;
  /** a² − sg·ab + b² */
  f2: Poly;
}

function parts(c: Cubes): Parts {
  const { a, b } = roots(c);
  const poly = a.pow(3).add(b.pow(3).scale(c.sg));
  const f1 = a.add(b.scale(c.sg));
  const f2 = a.pow(2).sub(a.mul(b).scale(c.sg)).add(b.pow(2));
  if (!f1.mul(f2).equals(poly)) throw new Error('cubos: la factorización no coincide con el polinomio');
  return { a, b, poly, f1, f2 };
}

/** Texto de un polinomio de un solo término (a o b) como «2x», «x» o «3». */
const atom = (t: Poly, v: string): string => t.toLatex(v);
/** Potencia de un átomo: `(2x)^{3}`, `x^{3}`, `3^{3}`. */
const pw = (t: Poly, v: string, n: number): string => {
  const s = atom(t, v);
  return /^[0-9]+$/.test(s) || s === v ? `${s}^{${n}}` : `(${s})^{${n}}`;
};

const asc = (c: Cubes): { ascending: boolean } => ({ ascending: c.reversed });

/* -------------------------------------------------------------------------- */
/*  Variante 1: factorizar                                                     */
/* -------------------------------------------------------------------------- */

function factorizar(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const c = pickCubes(rng, level);
  const { a, b, poly, f1, f2 } = parts(c);
  const o = asc(c);
  const word = c.sg > 0 ? 'suma' : 'diferencia';
  const bSign = c.sg > 0 ? '+' : '-';
  const midSign = c.sg > 0 ? '-' : '+';
  const aT = atom(a, v);
  const bT = atom(b, v);
  const ab = a.mul(b);
  const polyTex = poly.toLatex(v, o);
  const ansTex = r`\left(${f1.toLatex(v, o)}\right)\left(${f2.toLatex(v, o)}\right)`;
  const [A2, B2, C2] = f2.coefNums();
  const disc = B2 * B2 - 4 * A2 * C2;
  const nA = c.reversed ? c.q : c.p;
  const nB = c.reversed ? c.p : c.q;
  /** «8x³ = (2x)³», «27 = 3³» o «x³ es el cubo de x». */
  const describe = (t: Poly, n: number): string =>
    t.degree === 0
      ? r`$${n ** 3} = ${n}^{3}$`
      : n === 1
        ? r`$${v}^{3}$ es el cubo de $${v}$`
        : r`$${fmt.coef(n ** 3, `${v}^{3}`)} = ${pw(t, v, 3)}$`;

  return {
    variant: 'factorizar',
    statement: r`Factoriza por completo $${polyTex}$.`,
    answer: ans.expr(`(${f1.toExpr(v)})(${f2.toExpr(v)})`, { form: 'factored' }),
    answerLatex: ansTex,
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Es una ${word} de cubos. Busca la raíz cúbica de cada término: serán $a$ y $b$ en $a^3 ${bSign} b^3$.`,
      r`El primer factor es $(a ${bSign} b)$; el segundo es $a^2 ${midSign} ab + b^2$: el signo del término de en medio es el contrario, y el último término siempre es positivo.`,
    ],
    solution: [
      step(
        r`Reconoce los dos cubos perfectos: ${describe(a, nA)} y ${describe(b, nB)}. Entonces $a = ${aT}$ y $b = ${bT}$.`,
        r`${polyTex} = ${pw(a, v, 3)} ${bSign} ${pw(b, v, 3)}`,
        { prompt: r`¿Qué número elevado al cubo da $${c.q ** 3}$?`, answer: ans.num(c.q) },
      ),
      step(
        r`Aplica la fórmula de la ${word} de cubos: $a^3 ${bSign} b^3 = (a ${bSign} b)(a^2 ${midSign} ab + b^2)$. El binomio lleva el mismo signo que la expresión; en el trinomio, el término de en medio lleva el signo contrario y el último es siempre positivo.`,
        r`${pw(a, v, 3)} ${bSign} ${pw(b, v, 3)} = \left(${aT} ${bSign} ${bT}\right)\left(${pw(a, v, 2)} ${midSign} ${aT} \cdot ${bT} + ${pw(b, v, 2)}\right)`,
      ),
      step(
        r`Calcula el trinomio: eleva al cuadrado cada raíz y multiplica $ab$.`,
        r`${pw(a, v, 2)} ${midSign} ${aT} \cdot ${bT} + ${pw(b, v, 2)} = ${f2.toLatex(v, o)}`,
        { prompt: r`¿Cuánto vale el producto $ab$?`, answer: ans.expr(ab.toExpr(v), { form: 'simplified' }) },
      ),
      step(
        r`Escribe la factorización. El trinomio ya no se puede factorizar más: su discriminante, $${fmt.paren(B2)}^{2} - 4(${A2})(${C2}) = ${disc}$, es negativo.`,
        r`${polyTex} = ${ansTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: identificar a y b                                              */
/* -------------------------------------------------------------------------- */

function identificar(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const c = pickCubes(rng, level);
  const { a, b, poly } = parts(c);
  const o = asc(c);
  const word = c.sg > 0 ? 'suma' : 'diferencia';
  const bSign = c.sg > 0 ? '+' : '-';
  const spec = (t: Poly, n: number) => (t.degree === 0 ? ans.num(n) : ans.expr(t.toExpr(v), { form: 'simplified' }));
  const aN = c.reversed ? c.q : c.p;
  const bN = c.reversed ? c.p : c.q;
  const cubeTerm = (t: Poly, n: number) => (t.degree === 0 ? `${n ** 3}` : fmt.coef(n ** 3, `${v}^{3}`));

  return {
    variant: 'identificar',
    statement: r`Escribe $${poly.toLatex(v, o)}$ en la forma $a^3 ${bSign} b^3$, tomando $a^3$ como el primer término. Halla $a$ y $b$.`,
    answer: ans.multi([
      [r`$a =$`, spec(a, aN)],
      [r`$b =$`, spec(b, bN)],
    ]),
    seconds: 45,
    hints: [
      r`Busca la raíz cúbica de cada término: $a$ es el número, o la expresión, que elevado al cubo da el primer término.`,
      r`Para un término con variable, saca la raíz cúbica del coeficiente y divide el exponente entre $3$.`,
    ],
    solution: [
      step(
        r`Es una ${word} de cubos. Saca la raíz cúbica de cada término: la del coeficiente y la de la variable por separado.`,
        r`\sqrt[3]{${cubeTerm(a, aN)}} = ${atom(a, v)}, \qquad \sqrt[3]{${cubeTerm(b, bN)}} = ${atom(b, v)}`,
        { prompt: r`¿Qué número elevado al cubo da $${bN ** 3}$?`, answer: ans.num(bN) },
      ),
      step(
        c.sg < 0
          ? r`Comprueba elevando al cubo. El signo menos ya está en la fórmula $a^3 - b^3$, así que $b^3$ es positivo.`
          : r`Comprueba elevando al cubo: obtienes los dos términos de la expresión.`,
        r`${pw(a, v, 3)} ${bSign} ${pw(b, v, 3)} = ${poly.toLatex(v, o)}, \qquad a = ${atom(a, v)},\ b = ${atom(b, v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: completar el trinomio                                          */
/* -------------------------------------------------------------------------- */

function completar(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const c = pickCubes(rng, level, false);
  const { a, b, poly, f1, f2 } = parts(c);
  const word = c.sg > 0 ? 'suma' : 'diferencia';
  const bSign = c.sg > 0 ? '+' : '-';
  const midSign = c.sg > 0 ? '-' : '+';
  const [A, B, C] = f2.coefNums();
  const v2 = `${v}^{2}`;

  return {
    variant: 'completar',
    statement: r`Completa la factorización: $${poly.toLatex(v)} = \left(${f1.toLatex(v)}\right)\left(A${v2} + B${v} + C\right)$. Halla $A$, $B$ y $C$.`,
    answer: ans.multi([
      [r`$A =$`, ans.num(A)],
      [r`$B =$`, ans.num(B)],
      [r`$C =$`, ans.num(C)],
    ]),
    seconds: 70,
    hints: [
      r`El trinomio de la fórmula es $a^2 ${midSign} ab + b^2$, con $a = ${atom(a, v)}$ y $b = ${atom(b, v)}$ (el binomio ya te dice quiénes son).`,
      r`Fíjate en el signo del término de en medio: es el contrario al del binomio.`,
    ],
    solution: [
      step(
        r`El binomio es $a ${bSign} b$ con $a = ${atom(a, v)}$ y $b = ${atom(b, v)}$, y el trinomio es $a^2 ${midSign} ab + b^2$. El primer término es $a^2$.`,
        r`a^{2} = ${pw(a, v, 2)} = ${fmt.coef(A, v2)}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`El término de en medio es $${c.sg > 0 ? '-' : ''}ab$, con el signo contrario al del binomio.`,
        r`${c.sg > 0 ? '-' : ''}ab = ${c.sg > 0 ? '-' : ''}${atom(a, v)} \cdot ${atom(b, v)} = ${fmt.coef(B, v)}`,
        { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) },
      ),
      step(
        r`El último término es $b^2$, siempre positivo. Así, $C = ${C}$. Comprueba: al multiplicar, los términos de $${v2}$ y de $${v}$ intermedios se cancelan y queda la ${word} de cubos.`,
        r`\left(${f1.toLatex(v)}\right)\left(${f2.toLatex(v)}\right) = ${poly.toLatex(v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la factorización correcta                            */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const c = pickCubes(rng, level, false);
  const { a, b, poly, f1, f2 } = parts(c);
  const word = c.sg > 0 ? 'suma' : 'diferencia';
  const bSign = c.sg > 0 ? '+' : '-';
  const midSign = c.sg > 0 ? '-' : '+';
  const sb = b.scale(c.sg);
  const other = a.sub(sb); // el binomio con el signo contrario
  const mk = (x: Poly, y: Poly) => ({
    tex: r`\left(${x.toLatex(v)}\right)\left(${y.toLatex(v)}\right)`,
    poly: x.mul(y),
  });
  const ab = a.mul(b);
  const cands: Cand[] = [
    { ...mk(f1, a.pow(2).add(ab.scale(c.sg)).add(b.pow(2))), why: r`el término de en medio del trinomio debe tener el signo contrario al del binomio` },
    { ...mk(other, a.pow(2).add(ab.scale(c.sg)).add(b.pow(2))), why: r`es la factorización de la ${c.sg > 0 ? 'diferencia' : 'suma'} de cubos, no de la ${word}` },
    { ...mk(other, f2), why: r`el binomio debe llevar el mismo signo que la expresión original` },
    { ...mk(f1, a.pow(2).add(b.pow(2))), why: r`falta el término de en medio, $${midSign}ab$, del trinomio` },
    { tex: r`\left(${f1.toLatex(v)}\right)^{3}`, poly: f1.pow(3), why: r`el cubo de un binomio tiene cuatro términos; no es lo mismo que la ${word} de cubos` },
  ];
  const correct = r`\left(${f1.toLatex(v)}\right)\left(${f2.toLatex(v)}\right)`;
  const ds = pickDistractors(rng, poly, correct, cands);
  const options = [r`$${correct}$`, ...ds.map((d) => r`$${d.tex}$`)];

  return {
    variant: 'reconocer',
    statement: r`¿Cuál es la factorización de $${poly.toLatex(v)}$?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Es una ${word} de cubos. Recuerda los signos: el binomio igual que la expresión, el término de en medio del trinomio opuesto y el último positivo.`,
    ],
    solution: [
      step(
        r`Identifica las raíces cúbicas: $a = ${atom(a, v)}$ y $b = ${atom(b, v)}$, así que la expresión es $a^3 ${bSign} b^3$.`,
        r`${poly.toLatex(v)} = ${pw(a, v, 3)} ${bSign} ${pw(b, v, 3)}`,
        { prompt: r`¿Qué número elevado al cubo da $${c.q ** 3}$?`, answer: ans.num(c.q) },
      ),
      step(
        r`Usa $a^3 ${bSign} b^3 = (a ${bSign} b)(a^2 ${midSign} ab + b^2)$ y calcula cada factor.`,
        r`\left(${f1.toLatex(v)}\right)\left(${f2.toLatex(v)}\right)`,
      ),
      step(
        r`Las demás opciones no dan $${poly.toLatex(v)}$ al multiplicarlas:`,
        r`\begin{aligned} ${ds.map((d) => r`${d.tex} &= ${d.poly.toLatex(v)}`).join(r` \\ `)} \end{aligned}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/cubos',

  lesson: {
    intro: r`Una **suma** o una **diferencia de cubos** siempre se factoriza: $a^3 + b^3 = (a + b)(a^2 - ab + b^2)$ y $a^3 - b^3 = (a - b)(a^2 + ab + b^2)$. A diferencia de la suma de cuadrados, aquí sí hay factorización. El segundo factor es un trinomio que ya no se descompone con números reales, así que el resultado queda completo con solo aplicar la fórmula.`,

    visual: {
      text: r`La tabla resume el patrón de signos. El binomio lleva el \azul{mismo signo} que la expresión original; en el trinomio, el término de en medio lleva el \rojo{signo contrario} y el último término es siempre \verde{positivo}.

La gráfica muestra $\azul{y = x^3 + 8}$, que se factoriza como $(x + 2)(x^2 - 2x + 4)$. La curva azul cruza el eje horizontal una sola vez, en $x = -2$, justo donde se anula el binomio $x + 2$. La curva \naranja{naranja} es el trinomio $x^2 - 2x + 4$: nunca toca el eje, es decir, no tiene ceros reales y por eso ya no se puede factorizar más.`,
      figures: [
        {
          figure: table({
            headers: [r`Expresión`, r`Binomio`, r`Trinomio`],
            rows: [
              [
                r`$a^{3} \azul{+} b^{3}$`,
                r`$(a \azul{+} b)$`,
                r`$a^{2} \rojo{-} ab \verde{+} b^{2}$`,
              ],
              [
                r`$a^{3} \azul{-} b^{3}$`,
                r`$(a \azul{-} b)$`,
                r`$a^{2} \rojo{+} ab \verde{+} b^{2}$`,
              ],
            ],
            alt: 'Tabla de dos filas. Suma de cubos: binomio con más, trinomio con menos en el término central y más al final. Diferencia de cubos: binomio con menos, trinomio con más en el término central y más al final.',
          }),
          caption: r`Mismo signo en el binomio, signo contrario en el centro del trinomio, y siempre $+$ al final.`,
        },
        {
          figure: graph({
            x: [-5, 4],
            y: [-10, 30],
            fns: [
              { expr: 'x^3 + 8', color: 'azul', label: r`x^{3} + 8` },
              { expr: 'x^2 - 2x + 4', color: 'naranja', label: r`x^{2} - 2x + 4` },
            ],
            points: [{ x: -2, y: 0, color: 'rojo', label: r`(-2, 0)` }],
            alt: 'Gráfica de una curva cúbica azul que cruza el eje horizontal en menos dos, y de una parábola naranja que abre hacia arriba y queda siempre por encima del eje horizontal.',
          }),
          caption: r`La cúbica \azul{azul} corta el eje en $x = -2$ (factor $x + 2$). La parábola \naranja{naranja} no lo toca nunca.`,
        },
      ],
    },

    auditory: {
      script:
        'Ya conoces la diferencia de cuadrados. Con los cubos también hay atajo, pero la receta es un poco más larga. ' +
        'Supón que tienes equis al cubo más ocho. Primero busca la raíz cúbica de cada término: equis, y dos. ' +
        'El primer factor es un binomio con esas dos raíces y el mismo signo de la expresión: equis más dos. ' +
        'El segundo factor es un trinomio: la primera raíz al cuadrado, equis cuadrada; menos el producto de las dos raíces, menos dos equis; más la segunda raíz al cuadrado, más cuatro. ' +
        'Fíjate en los signos. El binomio conserva el signo de la expresión; en el trinomio, el término de en medio lleva el signo contrario, y el último siempre es positivo. ' +
        'Con una diferencia, equis al cubo menos ocho, el binomio lleva menos, y el trinomio lleva más: equis cuadrada, más dos equis, más cuatro. ' +
        'Y ese trinomio ya no se puede factorizar más. Para comprobar, multiplica: los términos de en medio se cancelan.',
      mnemonic: 'Igual, opuesto, siempre positivo: el binomio igual, el centro del trinomio opuesto y el último siempre más.',
      selfTalk:
        'Explícalo en voz alta: dada una suma de cubos, ¿cómo decides el signo de cada término de los dos factores, y cómo compruebas tu respuesta?',
    },

    reading: {
      text: r`**Definición.** Para cualesquiera expresiones $a$ y $b$:

$$a^3 + b^3 = (a + b)(a^2 - ab + b^2), \qquad a^3 - b^3 = (a - b)(a^2 + ab + b^2).$$

**Procedimiento.**

1. Extrae primero el factor común, si lo hay.
2. Comprueba que cada término es un cubo perfecto y halla las raíces cúbicas $a$ y $b$ (por ejemplo, $8x^3 = (2x)^3$ y $27 = 3^3$).
3. Escribe el binomio $(a + b)$ o $(a - b)$, con el mismo signo que la expresión original.
4. Escribe el trinomio $a^2 \mp ab + b^2$: el término central lleva el signo contrario al del binomio y el último término es siempre positivo.
5. Simplifica el trinomio y comprueba multiplicando.

**Notas.**

- Cubos perfectos útiles: $1, 8, 27, 64, 125, 216, 343, 512, 729, 1000$.
- El trinomio $a^2 \mp ab + b^2$ tiene discriminante $-3b^2 < 0$ (si $b \neq 0$), así que no se factoriza más con números reales.
- No confundas $a^3 + b^3$ con $(a + b)^3 = a^3 + 3a^2b + 3ab^2 + b^3$, que tiene cuatro términos.
- Un término como $8x^3$ es el cubo de $2x$: se eleva al cubo el coeficiente y también la variable.`,
      terms: [
        { term: 'Cubo perfecto', def: r`Expresión que es el cubo de otra: $8$, $27$, $x^3$, $64x^3$.` },
        { term: 'Suma de cubos', def: r`Expresión $a^3 + b^3$, que factoriza como $(a + b)(a^2 - ab + b^2)$.` },
        { term: 'Diferencia de cubos', def: r`Expresión $a^3 - b^3$, que factoriza como $(a - b)(a^2 + ab + b^2)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $k$ y observa la curva $y = x^3 + k^3$ junto con el trinomio $x^2 - kx + k^2$. 1) Con $k = 2$, comprueba que la cúbica cruza el eje en $x = -2$. 2) Antes de mover el deslizador, **predice** dónde cruzará con $k = 3$ y con $k = -3$ (¿qué tipo de expresión es $x^3 + k^3$ cuando $k$ es negativo?); luego compruébalo. 3) Mira la lectura del discriminante del trinomio: ¿puede ser positivo? ¿Qué te dice eso sobre si el trinomio se puede factorizar? Después, en papel, multiplica $(x + 3)(x^2 - 3x + 9)$ y observa qué pasa con los términos intermedios.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 2 }],
        graph: graph({
          x: [-5, 5],
          y: [-30, 30],
          fns: [
            { expr: 'x^3 + k^3', color: 'azul' },
            { expr: 'x^2 - k*x + k^2', color: 'naranja' },
          ],
          points: [{ x: '-k', y: 0, color: 'rojo' }],
          alt: 'Una curva cúbica azul que cruza el eje horizontal en menos k, marcado con un punto rojo, y una parábola naranja que no toca el eje.',
        }),
        readouts: [
          { label: r`Cubo $k^3$`, expr: 'k^3', decimals: 0 },
          { label: r`Cero del binomio $x + k$`, expr: '-k', decimals: 0 },
          { label: r`Discriminante de $x^2 - kx + k^2$`, expr: '-3*k^2', decimals: 0 },
        ],
        prompt: r`La cúbica \azul{azul} vale $(x + k)(x^2 - kx + k^2)$. Si $k \ne 0$, el único cruce con el eje viene del binomio y la parábola \naranja{naranja} no lo toca.`,
      },
    },

    formulas: [
      r`a^{3} + b^{3} = (a + b)(a^{2} - ab + b^{2})`,
      r`a^{3} - b^{3} = (a - b)(a^{2} + ab + b^{2})`,
    ],

    mistakes: [
      {
        wrong: r`$x^3 + 8 = (x + 2)^3$`,
        right: r`$x^3 + 8 = (x + 2)(x^2 - 2x + 4)$`,
        why: r`$(x + 2)^3 = x^3 + 6x^2 + 12x + 8$ tiene cuatro términos. La suma de cubos se factoriza con un binomio y un trinomio, no con el cubo del binomio.`,
      },
      {
        wrong: r`$x^3 - 27 = (x - 3)(x^2 - 3x + 9)$`,
        right: r`$x^3 - 27 = (x - 3)(x^2 + 3x + 9)$`,
        why: r`En la diferencia de cubos el término central del trinomio lleva el signo contrario al del binomio, es decir, $+$. Si los términos intermedios no se cancelan al multiplicar, hay un signo mal.`,
      },
      {
        wrong: r`$8x^3 + 1 = (2x + 1)(2x^2 - 2x + 1)$`,
        right: r`$8x^3 + 1 = (2x + 1)(4x^2 - 2x + 1)$`,
        why: r`Al elevar $2x$ al cuadrado se eleva también el coeficiente: $(2x)^2 = 4x^2$, no $2x^2$.`,
      },
    ],

    realWorld: r`La diferencia de cubos aparece al comparar volúmenes de cubos y, en cálculo, al simplificar límites con raíces cúbicas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'identificar':
        return identificar(rng, level);
      case 'completar':
        return completar(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return factorizar(rng, level);
    }
  },
});
