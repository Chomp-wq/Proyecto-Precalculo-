/**
 * Unidad imaginaria: escribir raíces de números negativos con i y simplificar potencias de i.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { Cx, iPower, plane } from './_complejos';

const VARIANTS = ['raiz-negativa', 'forma-a-bi', 'producto-raices', 'potencia-i'] as const;
type Variant = (typeof VARIANTS)[number];

/** Parte imaginaria `±√n` simplificada: expresión del motor y LaTeX del término con i. */
function radI(n: number, sign: 1 | -1 = 1): { im: string; tex: string } {
  const { coef, radicand } = simplifySqrt(n);
  const body = radicand === 1 ? `${coef}` : `${coef === 1 ? '' : coef}sqrt(${radicand})`;
  const texBody = radicand === 1 ? (coef === 1 ? '' : `${coef}`) : `${coef === 1 ? '' : coef}\\sqrt{${radicand}}`;
  return { im: `${sign < 0 ? '-' : ''}${body}`, tex: `${sign < 0 ? '-' : ''}${texBody}i` };
}

/** Cuadrados perfectos entre 4 y 144, y valores sin cuadrado perfecto. */
const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];

/* -------------------------------------------------------------------------- */
/*  Variante 1: √(-n) en términos de i                                         */
/* -------------------------------------------------------------------------- */

function raizNegativa(rng: Rng, level: Level): Problem {
  let n = 16;
  let c = 1; // coeficiente fuera de la raíz (nivel 3)
  if (level === 1) {
    n = rng.pick(SQUARES.slice(0, 8));
  } else if (level === 2) {
    n = rng.pick([2, 3, 5, 6, 7, 8, 12, 18, 20, 24, 27, 28, 32, 45, 48, 50, 72, 75]);
  } else {
    n = rng.pick([2, 3, 5, 6, 7, 8, 12, 18, 20, 24, 27, 45, 50]);
    c = rng.intNZ(-5, 5, [1, -1]);
  }
  const total = c * c * n; // (c√n)² = c²·n
  const sign: 1 | -1 = c < 0 ? -1 : 1;
  const out = radI(total, sign);
  const { coef: k, radicand: s } = simplifySqrt(n);
  const stmt = c === 1 ? r`\sqrt{-${n}}` : r`${fmt.coef(c, `\\sqrt{-${n}}`)}`;
  const perfect = s === 1;

  const steps = [
    step(
      r`Una raíz cuadrada real de un negativo no existe, así que sacamos el signo: $-${n} = (-1)\cdot ${n}$ y usamos que $\sqrt{-1} = i$.`,
      r`\sqrt{-${n}} = \sqrt{-1}\cdot\sqrt{${n}} = i\sqrt{${n}}`,
    ),
    perfect
      ? step(
          r`Calcula la raíz del número positivo.`,
          r`\sqrt{${n}} = ${k}`,
          { prompt: r`¿Cuánto vale $\sqrt{${n}}$?`, answer: ans.num(k) },
        )
      : step(
          r`Simplifica $\sqrt{${n}}$ sacando el mayor cuadrado perfecto que divide a ${n}, que es $${k * k}$.`,
          r`\sqrt{${n}} = \sqrt{${k * k}\cdot ${s}} = ${fmt.sqrt(n)}`,
          { prompt: r`¿Cuál es el mayor cuadrado perfecto que divide a $${n}$?`, answer: ans.num(k * k) },
        ),
  ];
  if (c !== 1) {
    steps.push(
      step(
        r`Multiplica por el coeficiente que estaba fuera de la raíz.`,
        r`${fmt.paren(c)}\cdot ${fmt.sqrt(n)}\, i = ${out.tex}`,
      ),
    );
  } else {
    steps.push(step(r`Escribe el resultado con $i$ al final, para que no se confunda con parte del radical.`, r`\sqrt{-${n}} = ${out.tex}`));
  }
  steps.push(step(r`Comprobación rápida: $(${out.tex})^2$ debe dar $-${total}$, porque $i^2 = -1$.`));

  return {
    variant: 'raiz-negativa',
    statement: r`Escribe $${stmt}$ usando la unidad imaginaria $i$, con el radical simplificado.`,
    answer: ans.complex(0, out.im),
    answerLatex: out.tex,
    seconds: level === 1 ? 30 : 60,
    hints: [
      r`Separa el $-1$ dentro de la raíz: $\sqrt{-n} = \sqrt{-1}\cdot\sqrt{n}$, y $\sqrt{-1} = i$.`,
      perfect ? r`Calcula $\sqrt{${n}}$ como una raíz común.` : r`Simplifica $\sqrt{${n}}$ buscando un cuadrado perfecto que lo divida.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: expresión con raíz negativa → a + bi                           */
/* -------------------------------------------------------------------------- */

function formaABi(rng: Rng, level: Level): Problem {
  let p = 0;
  let sgn: 1 | -1 = 1;
  let c = 1; // √(-n) = c√s · i
  let s = 1;
  let d = 1;
  if (level === 1) {
    p = rng.intNZ(-9, 9);
    sgn = rng.sign();
    c = rng.int(2, 9);
  } else if (level === 2) {
    p = rng.intNZ(-9, 9);
    sgn = rng.sign();
    c = rng.int(1, 5);
    s = rng.pick([2, 3, 5, 6, 7]);
  } else {
    d = rng.pick([2, 3, 4, 6]);
    p = rng.intNZ(-9, 9);
    sgn = rng.sign();
    c = rng.int(1, 7);
    s = rng.pick([1, 2, 3, 5, 6, 7]);
  }
  const n = c * c * s; // radicando
  const inner = fmt.terms([[p, ''], [sgn, r`\sqrt{-${n}}`]]);
  const stmtTex = d === 1 ? inner : r`\frac{${inner}}{${d}}`;

  // Resultado: re = p/d, im = sgn·c√s/d (con la fracción reducida).
  const re = Cx.of(p, 0).scale(1 / d).re;
  const reFrac = re;
  const f = Cx.of(sgn * c, 0).scale(1 / d).re; // coeficiente racional de √s
  const fn = Math.abs(f.n);
  const fd = f.d;
  const neg = f.n < 0;
  const radTex = s === 1 ? '' : r`\sqrt{${s}}`;
  const coefTex = fn === 1 && s !== 1 ? '' : `${fn}`;
  const numTex = s === 1 ? `${fn}` : `${coefTex}${radTex}`;
  const imTexCore = fd === 1 ? (s === 1 && fn === 1 ? '' : numTex) : r`\frac{${numTex}}{${fd}}`;
  const imTex = `${neg ? '-' : ''}${imTexCore}i`;
  const imExpr = `${neg ? '-' : ''}${s === 1 ? `${fn}` : `${fn === 1 ? '' : fn}sqrt(${s})`}${fd === 1 ? '' : `/${fd}`}`;
  const imExprFix = s === 1 && fd !== 1 ? `${neg ? '-' : ''}${fn}/${fd}` : imExpr;
  const reTex = fmt.num(reFrac);
  const answerLatex = reFrac.isZero() ? imTex : `${reTex} ${neg ? '-' : '+'} ${imTex.replace(/^-/, '')}`;

  const radN = radI(n);
  const steps = [
    step(
      r`Reescribe la raíz del negativo con $i$: $\sqrt{-${n}} = i\sqrt{${n}}$, y simplifica el radical.`,
      r`\sqrt{-${n}} = ${radN.tex}`,
      { prompt: r`Escribe $\sqrt{-${n}}$ con $i$ y el radical simplificado.`, answer: ans.complex(0, radN.im) },
    ),
    step(
      r`Sustituye en la expresión.`,
      d === 1
        ? r`${fmt.terms([[p, ''], [sgn, radN.tex]])}`
        : r`\frac{${fmt.terms([[p, ''], [sgn, radN.tex]])}}{${d}}`,
    ),
  ];
  if (d !== 1) {
    steps.push(
      step(
        r`Divide cada término del numerador entre $${d}$ y simplifica las fracciones: así queda en la forma $a + bi$.`,
        r`${fmt.frac(p, d)} ${neg ? '-' : '+'} ${imTex.replace(/^-/, '')}`,
      ),
    );
  }
  steps.push(step(r`La parte real es $${reTex}$ y la parte imaginaria es el coeficiente de $i$.`, answerLatex));

  return {
    variant: 'forma-a-bi',
    statement: r`Escribe $${stmtTex}$ en la forma $a + bi$, con las fracciones y los radicales simplificados.`,
    answer: ans.complex(reFrac, s === 1 && fd === 1 ? `${neg ? '-' : ''}${fn}` : imExprFix),
    answerLatex,
    seconds: level === 1 ? 40 : level === 2 ? 70 : 110,
    hints: [
      r`Primero convierte la raíz del negativo: $\sqrt{-n} = i\sqrt{n}$, y simplifica el radical.`,
      d === 1 ? r`La parte real y la parte imaginaria no se mezclan: deja el número real solo y el término con $i$ aparte.` : r`El denominador divide a todo el numerador: divide por separado la parte real y la parte con $i$.`,
    ],
  solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: producto de raíces de negativos                                */
/* -------------------------------------------------------------------------- */

function productoRaices(rng: Rng, level: Level): Problem {
  let a = 4;
  let b = 9;
  if (level === 1) {
    [a, b] = rng.pickN(SQUARES.slice(0, 7), 2);
  } else if (level === 2) {
    for (let i = 0; i < 100; i++) {
      [a, b] = rng.pickN([2, 3, 5, 6, 7, 10, 11, 13, 14, 15], 2);
      break;
    }
  } else {
    const s = rng.pick([2, 3, 5, 6, 7]);
    const [p, q] = rng.pickN([1, 2, 3, 4], 2);
    a = s * p * p;
    b = s * q * q;
  }
  const prod = a * b;
  const { coef: k, radicand: s2 } = simplifySqrt(prod);
  const answer = s2 === 1 ? ans.num(-k) : ans.exact(`-${ex.sqrt(prod)}`);
  const resTex = s2 === 1 ? `${-k}` : `-${fmt.sqrt(prod)}`;
  const A = radI(a);
  const B = radI(b);
  const pA = A.tex;
  const pB = B.tex;
  const coefProd = simplifySqrt(a).coef * simplifySqrt(b).coef;
  const radProd = simplifySqrt(a).radicand * simplifySqrt(b).radicand;
  void coefProd;
  void radProd;

  return {
    variant: 'producto-raices',
    statement: r`Calcula $\sqrt{-${a}}\cdot\sqrt{-${b}}$ y escribe el resultado simplificado.`,
    answer,
    answerLatex: resTex,
    oracle: { kind: 'value', expr: `-sqrt(${prod})` },
    seconds: level === 1 ? 40 : 80,
    hints: [
      r`No uses $\sqrt{x}\cdot\sqrt{y} = \sqrt{xy}$ con números negativos: primero escribe cada raíz con $i$.`,
      r`Al multiplicar aparece $i\cdot i = i^2 = -1$.`,
    ],
    solution: [
      step(
        r`Pasa cada raíz a la forma con $i$ **antes** de multiplicar. (La regla $\sqrt{x}\sqrt{y} = \sqrt{xy}$ solo vale si $x$ y $y$ no son negativos.)`,
        r`\sqrt{-${a}} = ${pA}, \qquad \sqrt{-${b}} = ${pB}`,
        { prompt: r`Escribe $\sqrt{-${a}}$ con $i$ y simplificado.`, answer: ans.complex(0, A.im) },
      ),
      step(
        r`Multiplica los números reales entre sí y las $i$ entre sí.`,
        r`(${pA})(${pB}) = ${fmt.sqrt(a)}\cdot ${fmt.sqrt(b)}\cdot i^2`,
      ),
      step(
        r`Sustituye $i^2 = -1$ y simplifica la raíz del producto.`,
        r`= -\sqrt{${a}\cdot ${b}} = -\sqrt{${prod}} = ${resTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: potencias de i                                                 */
/* -------------------------------------------------------------------------- */

function potenciaI(rng: Rng, level: Level): Problem {
  type Kind = 'directa' | 'negativa' | 'menos-i';
  let kind: Kind = 'directa';
  let n = 7;
  if (level === 1) {
    n = rng.int(4, 15);
  } else if (level === 2) {
    n = rng.int(16, 150);
  } else {
    kind = rng.pick<Kind>(['negativa', 'negativa', 'menos-i']);
    n = kind === 'negativa' ? rng.int(3, 90) : rng.int(5, 60);
  }
  // Exponente efectivo de i: i^e
  const e = kind === 'directa' ? n : kind === 'negativa' ? -n : 3 * n;
  const m = ((e % 4) + 4) % 4;
  const q = (e - m) / 4;
  const z = iPower(e);
  const expTex = kind === 'negativa' ? `-${n}` : `${n}`;
  const base = kind === 'menos-i' ? r`(-i)` : 'i';
  const stmt = r`${base}^{${expTex}}`;
  const m4 = [r`1`, r`i`, r`-1`, r`-i`][m]!;

  const steps =
    kind === 'menos-i'
      ? [
          step(
            r`Observa que $-i = i^3$, porque $i^3 = i^2\cdot i = -i$. Entonces $(-i)^{${n}} = (i^{3})^{${n}} = i^{${e}}$.`,
            r`(-i)^{${n}} = i^{${e}}`,
            { prompt: r`¿A qué exponente queda elevada $i$? (multiplica $3\cdot ${n}$)`, answer: ans.num(e) },
          ),
          step(
            r`Divide el exponente entre $4$ y quédate con el residuo, porque $i^4 = 1$ y las potencias se repiten de cuatro en cuatro: $${e} = 4\cdot ${q} + ${m}$.`,
            r`${e} = 4\cdot ${q} + ${m}`,
            { prompt: r`¿Cuál es el residuo de dividir $${e}$ entre $4$?`, answer: ans.num(m) },
          ),
          step(r`Quita las vueltas completas: $i^{${e}} = (i^4)^{${q}}\cdot i^{${m}} = 1\cdot i^{${m}}$.`, r`i^{${m}} = ${m4}`),
        ]
      : [
          step(
            r`Las potencias de $i$ se repiten cada cuatro, porque $i^4 = 1$. Divide el exponente entre $4$ y quédate con el residuo (entre $0$ y $3$): $${e} = 4\cdot ${q}${m === 0 ? '' : ` + ${m}`}$.`,
            r`${e} = 4\cdot (${q}) + ${m}`,
            { prompt: r`¿Cuál es el residuo de dividir $${e}$ entre $4$ (entre $0$ y $3$)?`, answer: ans.num(m) },
          ),
          step(
            r`Separa las vueltas completas: $(i^4)^{${q}} = 1^{${q}} = 1$, así que solo cuenta $i^{${m}}$.`,
            r`i^{${e}} = (i^4)^{${q}}\cdot i^{${m}} = 1\cdot i^{${m}}`,
          ),
          step(r`Recuerda el ciclo: $i^0 = 1$, $i^1 = i$, $i^2 = -1$, $i^3 = -i$.`, r`i^{${m}} = ${m4}`),
        ];

  return {
    variant: 'potencia-i',
    statement: r`Simplifica $${stmt}$. Escribe el resultado como $1$, $-1$, $i$ o $-i$.`,
    answer: z.answer(),
    answerLatex: z.latex(),
    seconds: level === 1 ? 30 : 60,
    hints: [
      r`Usa que $i^4 = 1$: las potencias de $i$ se repiten en un ciclo de cuatro.`,
      kind === 'menos-i'
        ? r`Escribe $-i$ como una potencia de $i$ y luego trabaja con el residuo del exponente entre $4$.`
        : r`Divide el exponente entre $4$: solo importa el residuo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/unidad-imaginaria',

  lesson: {
    intro: r`En los números reales ningún cuadrado es negativo, así que $\sqrt{-9}$ no existe. Para resolver esto se define un número nuevo, la **unidad imaginaria** $i$, con la propiedad $i^2 = -1$. Con ella, la raíz de cualquier número negativo se escribe como $\sqrt{-n} = i\sqrt{n}$, y las potencias de $i$ se repiten en un ciclo de cuatro valores.`,

    visual: {
      text: r`Mira el plano de la primera figura: el eje horizontal es el de los reales y el vertical, el de los múltiplos de $i$. Cada vez que multiplicas por $i$, el punto da **un cuarto de vuelta** contra las manecillas del reloj. Empiezas en \azul{$i^0 = 1$} (derecha), pasas a \rojo{$i^1 = i$} (arriba), luego a \verde{$i^2 = -1$} (izquierda) y a \naranja{$i^3 = -i$} (abajo). Con \azul{$i^4 = 1$} regresas al inicio.

$$\azul{i^0 = 1}, \quad \rojo{i^1 = i}, \quad \verde{i^2 = -1}, \quad \naranja{i^3 = -i}, \quad \azul{i^4 = 1}, \ \dots$$

La tabla de la segunda figura agrupa los exponentes por su residuo al dividir entre $4$: todos los que dejan el mismo residuo caen en el mismo punto.`,
      figures: [
        {
          figure: plane({
            x: [-2.2, 2.2],
            y: [-2.2, 2.2],
            points: [
              { x: 1, y: 0, color: 'azul', label: r`i^0 = 1` },
              { x: 0, y: 1, color: 'rojo', label: r`i^1 = i` },
              { x: -1, y: 0, color: 'verde', label: r`i^2 = -1` },
              { x: 0, y: -1, color: 'naranja', label: r`i^3 = -i` },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 0.6, from: 0, to: Math.PI / 2, color: 'rojo' },
              { cx: 0, cy: 0, r: 0.6, from: Math.PI / 2, to: Math.PI, color: 'verde' },
              { cx: 0, cy: 0, r: 0.6, from: Math.PI, to: (3 * Math.PI) / 2, color: 'naranja' },
              { cx: 0, cy: 0, r: 0.6, from: (3 * Math.PI) / 2, to: 2 * Math.PI, color: 'azul' },
            ],
            alt: `Plano con cuatro puntos a distancia uno del origen: uno a la derecha, uno arriba, uno a la izquierda y uno abajo, unidos por cuatro arcos de un cuarto de vuelta contra las manecillas del reloj.`,
          }),
          caption: r`Multiplicar por $i$ gira un cuarto de vuelta: \azul{$1$} → \rojo{$i$} → \verde{$-1$} → \naranja{$-i$} → \azul{$1$}.`,
        },
        {
          figure: table({
            headers: [r`Residuo de $n \div 4$`, r`Potencias`, r`Valor`],
            rows: [
              [r`$1$`, r`$i^{1},\ i^{5},\ i^{9},\ i^{13}$`, r`$i$`],
              [r`$2$`, r`$i^{2},\ i^{6},\ i^{10},\ i^{14}$`, r`$-1$`],
              [r`$3$`, r`$i^{3},\ i^{7},\ i^{11},\ i^{15}$`, r`$-i$`],
              [r`$0$`, r`$i^{4},\ i^{8},\ i^{12},\ i^{16}$`, r`$1$`],
            ],
            alt: 'Tabla que relaciona el residuo del exponente entre cuatro con el valor de la potencia de i: residuo uno da i, dos da menos uno, tres da menos i y cero da uno.',
          }),
          caption: r`Solo importa el residuo del exponente entre $4$.`,
        },
      ],
    },

    auditory: {
      script:
        'Los números de siempre tienen un problema: ningún número multiplicado por sí mismo da un resultado negativo. Entonces la raíz cuadrada de menos nueve no existe. ' +
        'Para arreglarlo, los matemáticos inventaron un número nuevo y lo llamaron i, la unidad imaginaria. Su regla es una sola: i al cuadrado vale menos uno. ' +
        'Con eso, la raíz de un negativo es fácil. Sacas el menos uno, que se convierte en i, y calculas la raíz del número positivo. La raíz de menos nueve es tres i. ' +
        'Ahora las potencias. i a la uno es i. i al cuadrado es menos uno. i al cubo es menos i. Y i a la cuarta vuelve a ser uno. Después todo se repite, como un reloj de cuatro horas. ' +
        'Por eso, para una potencia grande, divides el exponente entre cuatro y solo te importa el residuo. ' +
        'Y un aviso: antes de multiplicar dos raíces de negativos, escribe cada una con i. Si no, el signo te sale al revés.',
      mnemonic: 'Cuatro vueltas y regresas: el residuo del exponente entre cuatro manda.',
      selfTalk: '¿Cómo explicarías con tus palabras por qué i elevada a la cuarta vale uno y por qué solo importa el residuo del exponente?',
    },

    reading: {
      text: r`**Definición.** La **unidad imaginaria** es el número $i$ que cumple
$$i^2 = -1, \qquad \text{es decir,} \qquad i = \sqrt{-1}.$$

Para todo número real $n > 0$ se define $\sqrt{-n} = i\sqrt{n}$. Un número de la forma $bi$ con $b$ real se llama **imaginario puro**.

**Procedimiento para $\sqrt{-n}$.**

1. Escribe $\sqrt{-n} = i\sqrt{n}$.
2. Simplifica $\sqrt{n}$ sacando el mayor cuadrado perfecto: $\sqrt{n} = k\sqrt{s}$.
3. Escribe el resultado como $k\sqrt{s}\,i$ (con $i$ al final).

**Potencias de $i$.** Como $i^4 = 1$, las potencias se repiten con periodo $4$:
$$i^0 = 1, \quad i^1 = i, \quad i^2 = -1, \quad i^3 = -i.$$
Para cualquier entero $n$ (positivo o negativo), si $n = 4q + m$ con $m \in \{0, 1, 2, 3\}$, entonces $i^n = (i^4)^q\, i^m = i^m$.

**Notas.**

- La regla $\sqrt{x}\,\sqrt{y} = \sqrt{xy}$ **no** vale cuando $x$ y $y$ son negativos. Primero convierte cada raíz con $i$ y luego multiplica: $\sqrt{-a}\,\sqrt{-b} = (i\sqrt{a})(i\sqrt{b}) = -\sqrt{ab}$ para $a, b > 0$.
- Se escribe $\sqrt{7}\,i$ (con $i$ al final) para no confundirlo con $\sqrt{7i}$.
- Para un residuo negativo se usa el residuo entre $0$ y $3$: $-7 = 4\cdot(-2) + 1$, así que $i^{-7} = i$.`,
      terms: [
        { term: 'Unidad imaginaria', def: r`El número $i$ tal que $i^2 = -1$.` },
        { term: 'Imaginario puro', def: r`Número de la forma $bi$, con $b$ real.` },
        { term: 'Ciclo de potencias', def: r`Las potencias de $i$ se repiten cada cuatro: $i, -1, -i, 1, \dots$` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $n$ y observa a dónde llega el punto de $i^n$. **Predice antes de mover**: ¿dónde caerá $i^{6}$? Luego comprueba. Anota en papel los valores de $i^n$ para $n = 0, 1, 2, \dots, 8$ y busca el patrón. Después, antes de mover el deslizador, predice $i^{14}$ y $i^{15}$ dividiendo el exponente entre $4$ y mirando solo el residuo. ¿Qué exponentes terminan siempre en el mismo punto que $i^{2}$?`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 0, max: 16, step: 1, value: 1 }],
        graph: graph({
          x: [-2, 2],
          y: [-2, 2],
          equalAspect: true,
          xLabel: 'Re',
          yLabel: 'Im',
          points: [
            { x: 1, y: 0, color: 'gris' },
            { x: 0, y: 1, color: 'gris' },
            { x: -1, y: 0, color: 'gris' },
            { x: 0, y: -1, color: 'gris' },
            { x: 'cos(n*pi/2)', y: 'sin(n*pi/2)', color: 'rojo' },
          ],
          segments: [{ from: [0, 0], to: ['cos(n*pi/2)', 'sin(n*pi/2)'], color: 'rojo', arrow: true }],
          alt: `Plano con los cuatro puntos posibles de las potencias de i en gris y un punto rojo que indica la potencia elegida con el deslizador.`,
        }),
        readouts: [{ label: r`Exponente $n$`, expr: 'n', decimals: 0 }],
        prompt: r`El punto \rojo{rojo} es $i^n$. ¿Cuántos cuartos de vuelta da al subir $n$ de uno en uno? ¿Dónde está cuando $n$ es múltiplo de $4$?`,
      },
    },

    formulas: [r`i^2 = -1`, r`\sqrt{-n} = i\sqrt{n} \quad (n > 0)`, r`i^{4q + m} = i^{m}`, r`\sqrt{-a}\,\sqrt{-b} = -\sqrt{ab} \quad (a, b > 0)`],

    mistakes: [
      {
        wrong: r`$\sqrt{-4}\cdot\sqrt{-9} = \sqrt{36} = 6$`,
        right: r`$\sqrt{-4}\cdot\sqrt{-9} = (2i)(3i) = 6i^2 = -6$`,
        why: r`La propiedad $\sqrt{x}\sqrt{y} = \sqrt{xy}$ exige $x, y \ge 0$. Con negativos, pasa primero cada raíz a la forma con $i$ y recuerda que $i\cdot i = -1$.`,
      },
      {
        wrong: r`$i^{13} = i^{3} = -i$ (porque $13 = 4\cdot 3 + 1$ y usé el $3$)`,
        right: r`$i^{13} = i^{1} = i$`,
        why: r`De la división $13 = 4\cdot 3 + 1$ el que manda es el **residuo** ($1$), no el cociente ($3$). El cociente cuenta las vueltas completas, que valen $1$.`,
      },
      {
        wrong: r`$i^2 = 1$`,
        right: r`$i^2 = -1$`,
        why: r`Esa es justo la definición de $i$. Si $i^2$ valiera $1$, $i$ sería $1$ o $-1$, que ya son números reales.`,
      },
    ],

    realWorld: r`La ingeniería eléctrica usa números complejos para describir corrientes alternas, y el procesamiento de señales y la mecánica cuántica los necesitan para describir ondas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'forma-a-bi':
        return formaABi(rng, level);
      case 'producto-raices':
        return productoRaices(rng, level);
      case 'potencia-i':
        return potenciaI(rng, level);
      default:
        return raizNegativa(rng, level);
    }
  },
});
