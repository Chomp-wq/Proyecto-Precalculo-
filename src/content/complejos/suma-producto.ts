/**
 * Suma, resta y multiplicación de números complejos; resultado en la forma a + bi.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { Cx, mulSteps, par, plane } from './_complejos';

const VARIANTS = ['suma-resta', 'producto', 'cuadrado-conjugado', 'combinada'] as const;
type Variant = (typeof VARIANTS)[number];

/** Complejo con partes enteras distintas de cero en [-lim, lim]. */
function randCx(rng: Rng, lim: number): Cx {
  return Cx.of(rng.intNZ(-lim, lim), rng.intNZ(-lim, lim));
}

/** Fracción no entera con denominador pequeño. */
function randFrac(rng: Rng): Frac {
  for (let i = 0; i < 50; i++) {
    const f = Frac.of(rng.intNZ(-9, 9), rng.pick([2, 3, 4, 5, 6]));
    if (!f.isInt()) return f;
  }
  return Frac.of(1, 2);
}

const num = (f: Frac): number => f.toNumber();

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma y resta                                                   */
/* -------------------------------------------------------------------------- */

function sumaResta(rng: Rng, level: Level): Problem {
  const count = level === 2 ? 3 : 2;
  const ops: Cx[] = [];
  for (let k = 0; k < count; k++) {
    ops.push(level === 3 ? Cx.of(randFrac(rng), randFrac(rng)) : randCx(rng, level === 1 ? 8 : 12));
  }
  const signs: (1 | -1)[] = [1];
  for (let k = 1; k < count; k++) signs.push(rng.sign());
  if (!signs.includes(-1)) signs[count - 1] = -1; // siempre hay una resta: es donde más se falla

  let res = Cx.of(0, 0);
  ops.forEach((o, k) => {
    res = signs[k]! === 1 ? res.add(o) : res.sub(o);
  });

  const expr = ops.map((o, k) => (k === 0 ? par(o) : `${signs[k] === 1 ? '+' : '-'} ${par(o)}`)).join(' ');
  const opened = fmt.terms(ops.flatMap((o, k) => [[o.re.mul(signs[k]!), ''] as [Frac, string], [o.im.mul(signs[k]!), 'i'] as [Frac, string]]));
  const reParts = ops.map((o, k) => [o.re.mul(signs[k]!), ''] as [Frac, string]);
  const imParts = ops.map((o, k) => [o.im.mul(signs[k]!), ''] as [Frac, string]);
  const reTex = fmt.terms(reParts);
  const imTex = fmt.terms(imParts);

  return {
    variant: 'suma-resta',
    statement: r`Calcula $${expr}$ y escribe el resultado en la forma $a + bi$${level === 3 ? ', con las fracciones simplificadas' : ''}.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: level === 1 ? 30 : level === 2 ? 60 : 90,
    hints: [
      r`Suma o resta por separado las partes reales y las partes imaginarias, como si fueran términos semejantes.`,
      r`Al restar un paréntesis, cambia el signo de **cada** término que hay dentro.`,
    ],
    solution: [
      step(r`Quita los paréntesis. Donde hay una resta, cambia el signo de los dos términos del paréntesis.`, opened),
      step(
        r`Agrupa los términos reales y, aparte, los que llevan $i$ (son términos semejantes).`,
        r`(${reTex}) + (${imTex})\,i`,
        { prompt: r`¿Cuál es la parte real del resultado?`, answer: ans.frac(res.re) },
      ),
      step(r`Calcula cada grupo. La parte real es $${fmt.num(res.re)}$ y la parte imaginaria es $${fmt.num(res.im)}$.`, res.latex()),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: producto                                                       */
/* -------------------------------------------------------------------------- */

function producto(rng: Rng, level: Level): Problem {
  const lim = level === 1 ? 4 : level === 2 ? 9 : 3;
  let z = randCx(rng, lim);
  let w = randCx(rng, lim);
  let u = randCx(rng, lim);
  for (let i = 0; i < 80; i++) {
    z = randCx(rng, lim);
    w = randCx(rng, lim);
    u = randCx(rng, lim);
    const res = level === 3 ? z.mul(w).mul(u) : z.mul(w);
    if (!res.re.isZero() && !res.im.isZero() && !(z.equals(w.conj()) && level < 3)) break;
  }
  const first = z.mul(w);
  const res = level === 3 ? first.mul(u) : first;
  const expr = level === 3 ? `${z.paren()}${w.paren()}${u.paren()}` : `${z.paren()}${w.paren()}`;

  const steps = mulSteps(z, w, level === 3 ? r`Multiplica primero los dos primeros factores. ` : '');
  if (level === 3) {
    steps.push(...mulSteps(first, u, r`Ahora multiplica ese resultado por el tercer factor. `));
  }
  return {
    variant: 'producto',
    statement: r`Calcula $${expr}$ y escribe el resultado en la forma $a + bi$.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: level === 1 ? 50 : level === 2 ? 80 : 130,
    hints: [
      r`Multiplica como binomios (cada término del primero por cada término del segundo) y recuerda que $i^2 = -1$.`,
      r`El término con $i^2$ se vuelve un número real: junta ese número con la parte real.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cuadrado, cubo y producto por el conjugado                     */
/* -------------------------------------------------------------------------- */

function cuadradoConjugado(rng: Rng, level: Level): Problem {
  const kind: 'conjugado' | 'cuadrado' | 'cubo' = level === 1 ? 'conjugado' : level === 2 ? 'cuadrado' : 'cubo';
  const lim = kind === 'conjugado' ? 6 : kind === 'cuadrado' ? 7 : 3;
  const z = randCx(rng, lim);

  if (kind === 'conjugado') {
    const w = z.conj();
    const res = z.mul(w);
    const [a, b] = [num(z.re), num(z.im)];
    return {
      variant: 'cuadrado-conjugado',
      statement: r`Calcula $${z.paren()}${w.paren()}$ y escribe el resultado en la forma $a + bi$.`,
      answer: res.answer(),
      answerLatex: res.latex(),
      seconds: 50,
      hints: [
        r`Multiplica como binomios y recuerda que $i^2 = -1$.`,
        r`Mira los términos con $i$: ¿qué les pasa al sumarlos?`,
      ],
      solution: [
        ...mulSteps(z, w),
        step(
          r`Fíjate: los términos con $i$ se cancelaron y quedó un número real. Siempre pasa con un complejo y su conjugado: $(a+bi)(a-bi) = a^2 + b^2$.`,
          r`${fmt.paren(a)}^{2} + ${fmt.paren(b)}^{2} = ${a * a} + ${b * b} = ${a * a + b * b}`,
        ),
      ],
    };
  }

  if (kind === 'cuadrado') {
    const res = z.mul(z);
    return {
      variant: 'cuadrado-conjugado',
      statement: r`Calcula $${z.paren()}^{2}$ y escribe el resultado en la forma $a + bi$.`,
      answer: res.answer(),
      answerLatex: res.latex(),
      seconds: 70,
      hints: [
        r`Elevar al cuadrado es multiplicar el número por sí mismo: $z^2 = z\cdot z$.`,
        r`No olvides el término del medio: $(a+bi)^2$ **no** es $a^2 + b^2i^2$.`,
      ],
      solution: [step(r`Escribe el cuadrado como un producto.`, r`${z.paren()}^{2} = ${z.paren()}${z.paren()}`), ...mulSteps(z, z)],
    };
  }

  const sq = z.mul(z);
  const res = sq.mul(z);
  return {
    variant: 'cuadrado-conjugado',
    statement: r`Calcula $${z.paren()}^{3}$ y escribe el resultado en la forma $a + bi$.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: 120,
    hints: [
      r`Primero eleva al cuadrado y luego multiplica el resultado por el número original: $z^3 = z^2\cdot z$.`,
      r`En cada producto, el término con $i^2$ se vuelve real.`,
    ],
    solution: [
      step(r`Descompón la potencia: $z^3 = z^2\cdot z$. Empieza calculando $z^2$.`, r`${z.paren()}^{3} = ${z.paren()}^{2}\cdot ${z.paren()}`),
      ...mulSteps(z, z, r`Cálculo de $z^2$. `),
      ...mulSteps(sq, z, r`Ahora $z^2\cdot z$, con $z^2 = ${sq.latex()}$. `),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: expresión combinada                                            */
/* -------------------------------------------------------------------------- */

function combinada(rng: Rng, level: Level): Problem {
  const lim = level === 3 ? 4 : 5;
  let z = randCx(rng, lim);
  let w = randCx(rng, lim);
  let u = randCx(rng, level === 3 ? 4 : 9);
  let v = randCx(rng, 4);
  let res = Cx.of(1, 1);
  const sgn = rng.sign();
  for (let i = 0; i < 80; i++) {
    z = randCx(rng, lim);
    w = randCx(rng, lim);
    u = randCx(rng, level === 3 ? 4 : 9);
    v = randCx(rng, 4);
    const second = level === 3 ? u.mul(v) : u;
    res = sgn === 1 ? z.mul(w).add(second) : z.mul(w).sub(second);
    if (!res.re.isZero() && !res.im.isZero()) break;
  }
  const second = level === 3 ? u.mul(v) : u;
  const op = sgn === 1 ? '+' : '-';
  const expr =
    level === 3
      ? r`${z.paren()}${w.paren()} ${op} ${u.paren()}${v.paren()}`
      : sgn === 1
        ? r`${z.paren()}${w.paren()} + ${u.paren()}`
        : r`${z.paren()}${w.paren()} - ${u.paren()}`;
  const zw = z.mul(w);

  const steps = [...mulSteps(z, w, level === 3 ? r`Calcula el primer producto. ` : r`Primero el producto. `)];
  if (level === 3) steps.push(...mulSteps(u, v, r`Calcula el segundo producto. `));
  steps.push(
    step(
      sgn === 1 ? r`Suma los dos resultados: reales con reales, imaginarios con imaginarios.` : r`Resta los dos resultados: reales con reales, imaginarios con imaginarios (cuidado con los signos).`,
      r`${par(zw)} ${op} ${par(second)} = ${res.latex()}`,
      { prompt: r`¿Cuál es la parte imaginaria del resultado final?`, answer: ans.num(num(res.im)) },
    ),
  );
  return {
    variant: 'combinada',
    statement: r`Calcula $${expr}$ y escribe el resultado en la forma $a + bi$.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: level === 3 ? 160 : 100,
    hints: [
      r`Respeta el orden de las operaciones: primero los productos, después la suma o la resta.`,
      r`Cada producto se hace como un producto de binomios, con $i^2 = -1$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/suma-producto',

  lesson: {
    intro: r`Un número complejo tiene la forma $a + bi$, con $a$ (parte real) y $b$ (parte imaginaria) reales. Se suman y se restan como términos semejantes: las partes reales entre sí y las imaginarias entre sí. Se multiplican como binomios, con una sola regla extra: $i^2 = -1$. El resultado siempre vuelve a tener la forma $a + bi$.`,

    visual: {
      text: r`En el plano complejo, cada número $a + bi$ es el punto (o la flecha) con \azul{$a$ en el eje horizontal} y \rojo{$b$ en el eje vertical}. En la primera figura, la flecha \azul{azul} es $3 + i$ y la flecha \rojo{roja} es $1 + 2i$. Al sumarlas, la flecha \morado{morada} llega a $4 + 3i$: se suma lo horizontal con lo horizontal ($3 + 1$) y lo vertical con lo vertical ($1 + 2$). Es la regla del paralelogramo.

La tabla de la segunda figura reparte el producto $(2 + 3i)(4 + 5i)$ como un área: cada casilla es un producto parcial. Las casillas \naranja{con $i$} se suman entre sí, y la casilla con $i^2$ se vuelve \azul{un número real}:

$$(2+3i)(4+5i) = \azul{8 - 15} + \naranja{(10 + 12)\,i} = -7 + 22i$$`,
      figures: [
        {
          figure: plane({
            x: [-1, 6],
            y: [-1, 5],
            segments: [
              { from: [0, 0], to: [3, 1], color: 'azul', arrow: true },
              { from: [0, 0], to: [1, 2], color: 'rojo', arrow: true },
              { from: [0, 0], to: [4, 3], color: 'morado', arrow: true },
              { from: [3, 1], to: [4, 3], color: 'rojo', dashed: true },
              { from: [1, 2], to: [4, 3], color: 'azul', dashed: true },
            ],
            points: [
              { x: 3, y: 1, color: 'azul', label: r`3 + i` },
              { x: 1, y: 2, color: 'rojo', label: r`1 + 2i` },
              { x: 4, y: 3, color: 'morado', label: r`4 + 3i` },
            ],
            alt: `Plano complejo con tres flechas desde el origen: una azul hacia tres coma uno, una roja hacia uno coma dos y una morada hacia cuatro coma tres, que cierra un paralelogramo con líneas punteadas.`,
          }),
          caption: r`Suma de complejos = suma de flechas: $(3 + i) + (1 + 2i) = 4 + 3i$.`,
        },
        {
          figure: table({
            headers: [r`$\times$`, r`$4$`, r`$5i$`],
            rows: [
              [r`$2$`, r`$\azul{8}$`, r`$\naranja{10i}$`],
              [r`$3i$`, r`$\naranja{12i}$`, r`$\azul{15i^2 = -15}$`],
            ],
            alt: 'Tabla de multiplicación de dos más tres i por cuatro más cinco i: ocho, diez i, doce i y quince i al cuadrado, que vale menos quince.',
          }),
          caption: r`Reales: $8 - 15 = -7$. Imaginarios: $10i + 12i = 22i$.`,
        },
      ],
    },

    auditory: {
      script:
        'Un número complejo tiene dos partes: una real y una imaginaria. Por ejemplo, tres más cuatro i. El tres es la parte real y el cuatro acompaña a la i. ' +
        'Para sumar o restar complejos, piensa en dos cajones. En un cajón van los números sin i, y en el otro los que tienen i. Sumas cajón con cajón. ' +
        'Tres más dos i, más cinco menos i, da ocho más i. Si hay una resta, ten cuidado: el signo cambia en los dos términos del paréntesis. ' +
        'Para multiplicar haces lo mismo que con dos binomios: cada término del primero por cada término del segundo. Solo hay un detalle especial. ' +
        'Cuando aparece i por i, el resultado es menos uno. Ese término se vuelve un número normal y se junta con los reales. ' +
        'Por ejemplo, dos más i por tres más i. Seis, más dos i, más tres i, más i al cuadrado. Como i al cuadrado es menos uno, queda cinco más cinco i.',
      mnemonic: 'Dos cajones para sumar; para multiplicar, todos con todos y i por i vale menos uno.',
      selfTalk: '¿Por qué al multiplicar dos complejos aparece un número real extra, y de dónde sale?',
    },

    reading: {
      text: r`**Definición.** Un número complejo es $z = a + bi$ con $a, b \in \R$ e $i^2 = -1$. Dos complejos son iguales si y solo si tienen la misma parte real y la misma parte imaginaria.

**Suma y resta.**
$$(a + bi) + (c + di) = (a + c) + (b + d)\,i, \qquad (a + bi) - (c + di) = (a - c) + (b - d)\,i.$$

**Producto.** Se aplica la propiedad distributiva y se sustituye $i^2 = -1$:
$$(a + bi)(c + di) = ac + adi + bci + bd\,i^2 = (ac - bd) + (ad + bc)\,i.$$

**Procedimiento.**

1. Suma y resta: quita los paréntesis (cambia todos los signos del paréntesis que se resta) y agrupa partes reales e imaginarias.
2. Producto: multiplica cada término del primer factor por cada término del segundo.
3. Sustituye $i^2 = -1$ y junta los términos reales y los imaginarios.
4. Escribe el resultado en la forma $a + bi$.

**Notas.**

- Al multiplicar un complejo por su conjugado se obtiene un real: $(a + bi)(a - bi) = a^2 + b^2$.
- $(a + bi)^2 = a^2 - b^2 + 2abi$: el término central $2abi$ no desaparece.
- Para potencias mayores, multiplica paso a paso: $z^3 = z^2\cdot z$.`,
      terms: [
        { term: 'Parte real', def: r`El número $a$ en $a + bi$.` },
        { term: 'Parte imaginaria', def: r`El número real $b$ que multiplica a $i$ en $a + bi$ (no incluye la $i$).` },
        { term: 'Forma estándar', def: r`La escritura $a + bi$ con $a$ y $b$ reales.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores para fijar $z = a + bi$ y $w = c + di$. Primero **predice** la suma $z + w$ con tus manos y comprueba con la flecha morada. Después elige $z = 1 + i$ y $w = 1 - i$ y calcula a mano el producto: ¿qué le pasa a la parte imaginaria? Repite con $z = 2 + i$ y $w = 2 - i$. Anota qué observas cuando $w$ es el reflejo de $z$ respecto al eje horizontal.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 3 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 1 },
          { name: 'c', label: 'c', min: -4, max: 4, step: 1, value: 1 },
          { name: 'd', label: 'd', min: -4, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-9, 9],
          equalAspect: true,
          xLabel: 'Re',
          yLabel: 'Im',
          segments: [
            { from: [0, 0], to: ['a', 'b'], color: 'azul', arrow: true },
            { from: [0, 0], to: ['c', 'd'], color: 'rojo', arrow: true },
            { from: [0, 0], to: ['a + c', 'b + d'], color: 'morado', arrow: true },
            { from: ['a', 'b'], to: ['a + c', 'b + d'], color: 'rojo', dashed: true },
            { from: ['c', 'd'], to: ['a + c', 'b + d'], color: 'azul', dashed: true },
          ],
          points: [{ x: 'a + c', y: 'b + d', color: 'morado' }],
          alt: `Plano complejo con las flechas de z en azul y de w en rojo, y la flecha de la suma en morado cerrando un paralelogramo punteado.`,
        }),
        readouts: [
          { label: r`Parte real de $z + w$`, expr: 'a + c', decimals: 0 },
          { label: r`Parte imaginaria de $z + w$`, expr: 'b + d', decimals: 0 },
          { label: r`Parte real de $zw$`, expr: 'a*c - b*d', decimals: 0 },
          { label: r`Parte imaginaria de $zw$`, expr: 'a*d + b*c', decimals: 0 },
        ],
        prompt: r`La flecha \azul{azul} es $z$, la \rojo{roja} es $w$ y la \morado{morada} es $z + w$. Busca valores donde $zw$ sea un número real (parte imaginaria $0$) sin que $z$ ni $w$ sean reales.`,
      },
    },

    formulas: [
      r`(a + bi) \pm (c + di) = (a \pm c) + (b \pm d)\,i`,
      r`(a + bi)(c + di) = (ac - bd) + (ad + bc)\,i`,
      r`(a + bi)(a - bi) = a^2 + b^2`,
      r`i^2 = -1`,
    ],

    mistakes: [
      {
        wrong: r`$(2 + 3i)(4 + 5i) = 8 + 15i$`,
        right: r`$(2 + 3i)(4 + 5i) = 8 + 10i + 12i + 15i^2 = -7 + 22i$`,
        why: r`Multiplicar «real por real» e «imaginario por imaginario» no basta: hay cuatro productos. Además $15i^2$ vale $-15$ y se junta con la parte real.`,
      },
      {
        wrong: r`$(3i)(2i) = 6i$`,
        right: r`$(3i)(2i) = 6i^2 = -6$`,
        why: r`Al multiplicar $i\cdot i$ no queda $i$: queda $i^2 = -1$. El resultado de este producto es un número real.`,
      },
      {
        wrong: r`$(3 + 2i)^2 = 9 + 4i^2 = 5$`,
        right: r`$(3 + 2i)^2 = 9 + 12i + 4i^2 = 5 + 12i$`,
        why: r`Se olvidó el término del medio. El cuadrado de un binomio siempre tiene tres términos, también con números complejos.`,
      },
    ],

    realWorld: r`En electricidad, la tensión y la corriente alterna se representan con números complejos; sumarlos y multiplicarlos permite analizar circuitos con bobinas y capacitores.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['suma-resta', 'producto', 'cuadrado-conjugado'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'producto':
        return producto(rng, level);
      case 'cuadrado-conjugado':
        return cuadradoConjugado(rng, level);
      case 'combinada':
        return combinada(rng, level);
      default:
        return sumaResta(rng, level);
    }
  },
});
