/**
 * Ecuaciones cuadráticas con discriminante negativo: soluciones complejas conjugadas.
 */
import { defineTopic, r, ans, step, fmt, graph, simplifySqrt, Frac } from '@/content/kit';
import type { AnswerSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { plane, solveNeg, sqrtNegTex } from './_complejos';

const VARIANTS = ['despeje', 'formula', 'forma-no-estandar', 'discriminante'] as const;
type Variant = (typeof VARIANTS)[number];

interface Solved {
  D: number;
  m: number;
  re: Frac;
  /** Texto de cada solución en la forma a + bi (parte imaginaria negativa primero). */
  tex: [string, string];
  answer: AnswerSpec;
  /** `a ± bi` compacto. */
  pm: string;
}

/** Soluciones de ax² + bx + c = 0 con D < 0. */
function solve(a: number, b: number, c: number): Solved {
  const n = solveNeg(a, b, c);
  return {
    D: n.D,
    m: n.m,
    re: n.re,
    tex: [n.lo.tex, n.hi.tex],
    answer: ans.multi([
      [r`Parte imaginaria negativa: $x_1 =$`, n.lo.answer],
      [r`Parte imaginaria positiva: $x_2 =$`, n.hi.answer],
    ]),
    pm: n.pm,
  };
}

const answerLatexOf = (s: Solved): string => r`x_1 = ${s.tex[0]}, \quad x_2 = ${s.tex[1]}`;

/** Pasos de la fórmula general para a, b, c con D < 0. */
function formulaSteps(a: number, b: number, c: number, s: Solved): SolutionStep[] {
  const { coef: k, radicand: rad } = simplifySqrt(s.m);
  const root = sqrtNegTex(s.m);
  return [
    step(
      r`Identifica los coeficientes de $ax^2 + bx + c = 0$.`,
      r`a = ${a}, \quad b = ${b}, \quad c = ${c}`,
    ),
    step(
      r`Calcula el discriminante $b^2 - 4ac$. Si es negativo, la ecuación no tiene soluciones reales: sus soluciones serán dos números complejos.`,
      r`b^2 - 4ac = ${fmt.paren(b)}^{2} - 4(${a})(${fmt.paren(c)}) = ${s.D}`,
      { prompt: r`¿Cuánto vale el discriminante $b^2 - 4ac$?`, answer: ans.num(s.D) },
    ),
    step(
      r`Sustituye en la fórmula general.`,
      r`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a} = \frac{${-b} \pm \sqrt{${s.D}}}{${2 * a}}`,
    ),
    step(
      rad === 1
        ? r`La raíz de un negativo se escribe con $i$: $\sqrt{-${s.m}} = i\sqrt{${s.m}} = ${k}i$.`
        : k === 1
          ? r`La raíz de un negativo se escribe con $i$: $\sqrt{-${s.m}} = i\sqrt{${s.m}}$. El radical ya está simplificado.`
          : r`La raíz de un negativo se escribe con $i$: $\sqrt{-${s.m}} = i\sqrt{${s.m}}$, y se simplifica $\sqrt{${s.m}} = ${k}\sqrt{${rad}}$.`,
      r`\sqrt{${s.D}} = ${root}`,
      rad === 1
        ? { prompt: r`¿Cuánto vale $\sqrt{${s.m}}$?`, answer: ans.num(k) }
        : k === 1
          ? undefined
          : { prompt: r`¿Cuál es el mayor cuadrado perfecto que divide a $${s.m}$?`, answer: ans.num(k * k) },
    ),
    step(
      r`Divide cada término del numerador entre $${2 * a}$ y simplifica. Las dos soluciones son conjugadas una de la otra.`,
      r`x = \frac{${-b} \pm ${root}}{${2 * a}} = ${s.pm}`,
    ),
  ];
}

/** Ecuación como «a x² + b x + c = 0» en LaTeX. */
const standardEq = (a: number, b: number, c: number): string => `${fmt.quadratic(a, b, c)} = 0`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: despeje con raíz cuadrada                                      */
/* -------------------------------------------------------------------------- */

function despeje(rng: Rng, level: Level): Problem {
  if (level < 3) {
    // a x² + c = 0, con x² = −m
    let a = 1;
    let m: number;
    if (level === 1) {
      m = rng.pick([1, 4, 9, 16, 25, 36, 49]);
      if (m === 1) m = 4;
    } else {
      a = rng.pick([1, 1, 2, 3, 4, 5]);
      m = rng.pick([2, 3, 5, 6, 7, 8, 9, 12, 16, 18, 20, 25, 27, 32]);
    }
    const c = a * m;
    const s = solve(a, 0, c);
    const root = sqrtNegTex(m);
    return {
      variant: 'despeje',
      statement: r`Resuelve $${fmt.quadratic(a, 0, c)} = 0$ en los números complejos. Escribe cada solución en la forma $a + bi$.`,
      answer: s.answer,
      answerLatex: answerLatexOf(s),
      seconds: level === 1 ? 50 : 80,
      hints: [
        r`Despeja $x^2$: pasa el término constante al otro lado y divide entre el coeficiente de $x^2$.`,
        r`Al sacar raíz cuadrada hay dos soluciones ($\pm$). La raíz de un negativo es $\sqrt{-n} = i\sqrt{n}$.`,
      ],
      solution: [
        step(
          a === 1 ? r`Pasa el término constante al otro lado.` : r`Pasa el término constante al otro lado y divide entre $${a}$.`,
          a === 1 ? r`x^{2} = ${-c}` : r`${a}x^{2} = ${-c} \quad\Rightarrow\quad x^{2} = ${-m}`,
          { prompt: r`¿Cuánto vale $x^2$?`, answer: ans.num(-m) },
        ),
        step(
          r`Saca raíz cuadrada en los dos lados; no olvides el $\pm$. Como $-${m}$ es negativo, la raíz es imaginaria: $\sqrt{-${m}} = i\sqrt{${m}}$.`,
          r`x = \pm\sqrt{${-m}} = \pm ${root}`,
        ),
        step(r`Las dos soluciones son opuestas (y conjugadas).`, r`x_1 = ${s.tex[0]}, \quad x_2 = ${s.tex[1]}`),
      ],
    };
  }
  // (x − h)² = −k
  const h = rng.intNZ(-7, 7);
  const k = rng.pick([2, 3, 5, 6, 7, 8, 9, 12, 16, 20, 27]);
  const s = solve(1, -2 * h, h * h + k);
  const root = sqrtNegTex(k);
  return {
    variant: 'despeje',
    statement: r`Resuelve $(${fmt.linear(1, -h)})^{2} = ${-k}$ en los números complejos. Escribe cada solución en la forma $a + bi$.`,
    answer: s.answer,
    answerLatex: answerLatexOf(s),
    seconds: 100,
    hints: [
      r`El cuadrado ya está aislado: saca raíz cuadrada en los dos lados (con $\pm$).`,
      r`Después despeja $x$ sumando o restando el número que acompaña a $x$ dentro del paréntesis.`,
    ],
    solution: [
      step(
        r`Saca raíz cuadrada en ambos lados, con $\pm$. Como $-${k}$ es negativo, usa $\sqrt{-${k}} = i\sqrt{${k}}$ y simplifica.`,
        r`${fmt.linear(1, -h)} = \pm\sqrt{${-k}} = \pm ${root}`,
      ),
      step(
        r`Despeja $x$ pasando ${h > 0 ? `$${h}$ sumando` : `$${-h}$ restando`} al otro lado.`,
        r`x = ${h} \pm ${root}`,
        { prompt: r`¿Cuál es la parte real de las soluciones?`, answer: ans.num(h) },
      ),
      step(r`Escribe las dos soluciones en la forma $a + bi$.`, r`x_1 = ${s.tex[0]}, \quad x_2 = ${s.tex[1]}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Coeficientes con D < 0                                                     */
/* -------------------------------------------------------------------------- */

function negCoefs(rng: Rng, level: Level): [number, number, number] {
  if (level === 1) {
    const h = rng.intNZ(-4, 4);
    const n = rng.int(1, 4);
    return [1, -2 * h, h * h + n * n];
  }
  if (level === 2) {
    const b = rng.intNZ(-9, 9);
    const c = Math.floor((b * b) / 4) + rng.int(1, 6);
    return [1, b, c];
  }
  const a = rng.int(2, 5);
  const b = rng.intNZ(-9, 9);
  const c = Math.floor((b * b) / (4 * a)) + rng.int(1, 5);
  return [a, b, c];
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: fórmula general                                                */
/* -------------------------------------------------------------------------- */

function formula(rng: Rng, level: Level): Problem {
  const [a, b, c] = negCoefs(rng, level);
  const s = solve(a, b, c);
  return {
    variant: 'formula',
    statement: r`Resuelve $${standardEq(a, b, c)}$ en los números complejos. Escribe cada solución en la forma $a + bi$.`,
    answer: s.answer,
    answerLatex: answerLatexOf(s),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Usa la fórmula general $x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$. El discriminante te saldrá negativo.`,
      r`Escribe $\sqrt{-n}$ como $i\sqrt{n}$ (simplificando el radical) y divide **cada** término del numerador entre $2a$.`,
    ],
    solution: formulaSteps(a, b, c, s),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuación que hay que ordenar primero                           */
/* -------------------------------------------------------------------------- */

function formaNoEstandar(rng: Rng, level: Level): Problem {
  const [a, b, c] = negCoefs(rng, level === 2 ? 2 : 3);
  const b2 = rng.intNZ(-6, 6);
  const c2 = rng.intNZ(-8, 8);
  const b1 = b + b2;
  const c1 = c + c2;
  const s = solve(a, b, c);
  const lhs = fmt.quadratic(a, b1, c1);
  const rhs = fmt.linear(b2, c2);
  return {
    variant: 'forma-no-estandar',
    statement: r`Resuelve $${lhs} = ${rhs}$ en los números complejos. Escribe cada solución en la forma $a + bi$.`,
    answer: s.answer,
    answerLatex: answerLatexOf(s),
    seconds: 150,
    hints: [
      r`Primero pasa todo al lado izquierdo para que la ecuación quede igualada a $0$ y con los términos ordenados.`,
      r`Después identifica $a$, $b$ y $c$ y usa la fórmula general.`,
    ],
    solution: [
      step(
        r`Pasa todos los términos al lado izquierdo (resta $${rhs}$ en ambos lados) y junta los términos semejantes para obtener la forma $ax^2 + bx + c = 0$.`,
        standardEq(a, b, c),
        { prompt: r`¿Cuál es el coeficiente de $x$ en la ecuación ya ordenada?`, answer: ans.num(b) },
      ),
      ...formulaSteps(a, b, c, s),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: discriminante y número de soluciones reales                    */
/* -------------------------------------------------------------------------- */

function discriminante(rng: Rng, level: Level): Problem {
  const kind: 'neg' | 'zero' | 'pos' =
    level === 1 ? rng.pick(['neg', 'neg', 'pos']) : rng.pick(['neg', 'neg', 'neg', 'zero', 'pos', 'pos']);
  let a = 1;
  let b = 0;
  let c = 0;
  const amax = level === 1 ? 1 : level === 2 ? 3 : 5;
  for (let i = 0; i < 300; i++) {
    a = rng.int(1, amax);
    if (kind === 'zero') {
      const t = rng.intNZ(-5, 5);
      a = rng.int(1, Math.min(amax, 3));
      b = -2 * a * t;
      c = a * t * t;
      break;
    }
    b = rng.intNZ(-9, 9);
    c = rng.intNZ(-9, 9);
    const D = b * b - 4 * a * c;
    if (kind === 'neg' && D < 0) break;
    if (kind === 'pos' && D > 0) break;
  }
  const D = b * b - 4 * a * c;
  const count = D > 0 ? 2 : D === 0 ? 1 : 0;
  const verdict =
    D > 0
      ? r`Como $D > 0$, hay **dos** soluciones reales distintas.`
      : D === 0
        ? r`Como $D = 0$, hay **una** solución real (repetida).`
        : r`Como $D < 0$, **no hay** soluciones reales: las dos soluciones son números complejos conjugados.`;
  return {
    variant: 'discriminante',
    statement: r`Para la ecuación $${standardEq(a, b, c)}$, calcula el discriminante $D = b^2 - 4ac$ y di cuántas soluciones **reales** tiene.`,
    answer: ans.multi([
      [r`Discriminante $D =$`, ans.num(D)],
      [r`Número de soluciones reales`, ans.num(count)],
    ]),
    answerLatex: r`D = ${D}, \quad ${count}\ \text{${count === 1 ? 'solución real' : 'soluciones reales'}}`,
    oracle: { kind: 'value', expr: `(${b})^2 - 4*(${a})*(${c})`, part: 0 },
    seconds: 60,
    hints: [
      r`Identifica $a$, $b$ y $c$ (con su signo) y sustituye en $b^2 - 4ac$.`,
      r`Cuidado con $b^2$ cuando $b$ es negativo: $(-3)^2 = 9$, no $-9$.`,
    ],
    solution: [
      step(r`Identifica los coeficientes con su signo.`, r`a = ${a}, \quad b = ${b}, \quad c = ${c}`),
      step(
        r`Sustituye en el discriminante.`,
        r`D = ${fmt.paren(b)}^{2} - 4(${a})(${fmt.paren(c)}) = ${b * b} ${fmt.signed(-4 * a * c)} = ${D}`,
        { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(b * b) },
      ),
      step(verdict, r`D = ${D} \quad\Rightarrow\quad ${count} \text{ ${count === 1 ? 'solución real' : 'soluciones reales'}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/soluciones-complejas',

  lesson: {
    intro: r`Cuando el discriminante $b^2 - 4ac$ de una ecuación cuadrática es negativo, la fórmula general lleva la raíz cuadrada de un número negativo: no hay soluciones reales, pero sí **dos soluciones complejas conjugadas**. Se obtienen con la misma fórmula escribiendo $\sqrt{-n} = i\sqrt{n}$.`,

    visual: {
      text: r`La parábola \azul{$y = x^2 - 2x + 5$} está completamente por encima del eje horizontal: su vértice \verde{$(1, 4)$} está arriba y nunca toca el eje, así que $x^2 - 2x + 5 = 0$ no tiene soluciones reales. Sin embargo, la fórmula sí da dos números:

$$x = \frac{2 \pm \sqrt{-16}}{2} = \frac{2 \pm 4i}{2} = 1 \pm 2i$$

Esos números viven en el plano complejo (segunda figura): \rojo{$1 + 2i$} y \naranja{$1 - 2i$} son reflejos uno del otro respecto al eje real. Fíjate en la relación con la parábola: la parte real, $1$, es la coordenada $x$ del vértice, y como $y = (x-1)^2 + 4$, la parte imaginaria sale de $\sqrt{4} = 2$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 5],
            y: [-1, 10],
            fns: [{ expr: 'x^2 - 2x + 5', color: 'azul' }],
            points: [{ x: 1, y: 4, color: 'verde', label: r`(1, 4)` }],
            alt: `Parábola azul que abre hacia arriba con vértice en uno coma cuatro; no corta el eje horizontal.`,
          }),
          caption: r`La parábola no toca el eje $x$: no hay soluciones reales.`,
        },
        {
          figure: plane({
            x: [-1, 4],
            y: [-3, 3],
            points: [
              { x: 1, y: 2, color: 'rojo', label: r`1 + 2i` },
              { x: 1, y: -2, color: 'naranja', label: r`1 - 2i` },
            ],
            segments: [{ from: [1, 2], to: [1, -2], color: 'gris', dashed: true }],
            alt: `Plano complejo con dos puntos: uno rojo en uno coma dos y uno naranja en uno coma menos dos, reflejados respecto al eje horizontal.`,
          }),
          caption: r`Las soluciones complejas aparecen en pares conjugados.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que resuelves una ecuación cuadrática y, al calcular el discriminante, te sale un número negativo. Con los números reales, ahí te detienes: no hay solución. ' +
        'Pero con los números complejos puedes seguir. Recuerda que la raíz cuadrada de un número negativo es i por la raíz del número positivo. ' +
        'Así que el procedimiento es el de siempre. Primero identificas los coeficientes. Después calculas el discriminante, que es be al cuadrado menos cuatro a ce. Si es negativo, sabes que las soluciones serán complejas. ' +
        'Usas la fórmula general, escribes la raíz con i y simplificas. Y ahora un cuidado muy importante: divide los dos términos del numerador entre dos a, no solo uno. ' +
        'El resultado son dos soluciones con la misma parte real y partes imaginarias opuestas. Por ejemplo, uno más dos i, y uno menos dos i. A esas parejas se les llama conjugadas.',
      mnemonic: 'Discriminante negativo: dos soluciones conjugadas, nunca una sola.',
      selfTalk: '¿Qué te dice el signo del discriminante sobre la parábola y sobre las soluciones? Explícalo con tus palabras.',
    },

    reading: {
      text: r`**Definición.** Sea $ax^2 + bx + c = 0$ con $a, b, c \in \R$ y $a \neq 0$. Su **discriminante** es $D = b^2 - 4ac$. Si $D < 0$, la ecuación no tiene soluciones reales y tiene exactamente dos soluciones complejas no reales:
$$x = \frac{-b \pm i\sqrt{-D}}{2a} = -\frac{b}{2a} \pm \frac{\sqrt{-D}}{2a}\,i .$$
Son números **conjugados** entre sí.

**Procedimiento.**

1. Escribe la ecuación como $ax^2 + bx + c = 0$ e identifica $a$, $b$ y $c$ con su signo.
2. Calcula $D = b^2 - 4ac$ y confirma que $D < 0$.
3. Escribe $\sqrt{D} = \sqrt{-D}\,i$ y simplifica el radical.
4. Sustituye en la fórmula general y divide **cada** término del numerador entre $2a$.
5. Escribe las dos soluciones en la forma $a + bi$.

**Atajos y notas.**

- Si $b = 0$, se despeja $x^2 = -\dfrac{c}{a}$ y se saca raíz: $x = \pm i\sqrt{c/a}$.
- Si la ecuación es $(x - h)^2 = -k$ con $k > 0$, entonces $x = h \pm i\sqrt{k}$.
- Con $D > 0$ hay dos soluciones reales distintas y con $D = 0$ hay una real repetida; solo con $D < 0$ aparecen soluciones complejas.
- Antes de usar la fórmula, ordena la ecuación para que quede igualada a $0$.`,
      terms: [
        { term: 'Discriminante', def: r`El número $D = b^2 - 4ac$; su signo indica el tipo de soluciones.` },
        { term: 'Soluciones complejas conjugadas', def: r`Par $p + qi$ y $p - qi$ que resuelven una ecuación con coeficientes reales y $D < 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`La parábola es $y = (x - p)^2 + q$. Mueve $q$ y fíjate en cuándo la parábola toca o cruza el eje $x$. **Predice** primero: si $q = 3$, ¿hay soluciones reales? Luego elige $p = 2$ y $q = 4$: escribe la ecuación $(x - 2)^2 + 4 = 0$, despeja $x$ y obtén las soluciones $2 \pm 2i$. Comprueba que la lectura del discriminante coincide con tu cálculo. Repite con otros valores de $p$ y $q$ positivos y busca cómo se relacionan $p$ y $q$ con la parte real y la parte imaginaria.`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -3, max: 3, step: 1, value: 1 },
          { name: 'q', label: 'q', min: -4, max: 4, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-6, 10],
          fns: [{ expr: '(x - p)^2 + q', color: 'azul' }],
          points: [{ x: 'p', y: 'q', color: 'verde' }],
          alt: `Parábola azul con vértice verde en p coma q, que se mueve con los deslizadores.`,
        }),
        readouts: [
          { label: r`Discriminante $D$ de $x^2 - 2px + p^2 + q$`, expr: '-4*q', decimals: 0 },
          { label: r`Parte real de las soluciones ($p$)`, expr: 'p', decimals: 0 },
        ],
        prompt: r`Cuando el vértice \verde{verde} está por encima del eje (con $q > 0$), la ecuación $(x-p)^2 + q = 0$ no tiene soluciones reales. ¿Qué signo tiene $D$ entonces?`,
      },
    },

    formulas: [
      r`D = b^2 - 4ac`,
      r`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      r`D < 0 \;\Rightarrow\; x = -\frac{b}{2a} \pm \frac{\sqrt{-D}}{2a}\,i`,
      r`\sqrt{-n} = i\sqrt{n} \quad (n > 0)`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 + 9 = 0 \;\Rightarrow\; x = \pm 3$`,
        right: r`$x^2 + 9 = 0 \;\Rightarrow\; x = \pm 3i$`,
        why: r`$x^2 = -9$ no tiene solución real: $(\pm 3)^2 = 9$, no $-9$. La raíz de $-9$ es $3i$ (porque $(3i)^2 = -9$).`,
      },
      {
        wrong: r`$x = \dfrac{2 \pm 4i}{2} = 2 \pm 2i$`,
        right: r`$x = \dfrac{2 \pm 4i}{2} = 1 \pm 2i$`,
        why: r`El denominador divide a **todo** el numerador, no solo al término con $i$. Divide por separado la parte real y la imaginaria.`,
      },
      {
        wrong: r`Con $b = -3$: $b^2 = -3^2 = -9$`,
        right: r`Con $b = -3$: $b^2 = (-3)^2 = 9$`,
        why: r`Al sustituir un número negativo, escríbelo entre paréntesis. Un error aquí cambia el signo del discriminante y con él todo el problema.`,
      },
    ],

    realWorld: r`Las oscilaciones amortiguadas (un resorte con fricción, un circuito con resistencia) se describen con ecuaciones cuadráticas cuyas soluciones son complejas: la parte imaginaria da la frecuencia de oscilación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['despeje', 'formula', 'discriminante'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'formula':
        return formula(rng, level);
      case 'forma-no-estandar':
        return formaNoEstandar(rng, level);
      case 'discriminante':
        return discriminante(rng, level);
      default:
        return despeje(rng, level);
    }
  },
});
