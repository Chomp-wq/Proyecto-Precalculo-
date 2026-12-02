/**
 * Jerarquía de operaciones: evaluar expresiones con enteros, potencias, paréntesis,
 * barras de fracción y signos respetando el orden de las operaciones.
 */
import { defineTopic, r, ans, table, graph } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { num, neg, add, sub, mul, div, pw, grp, fr, withOp, toTex, toEx, reduceAll, solutionSteps, planText, firstOp, has } from './_reales-a';
import type { N, Solved } from './_reales-a';

const VARIANTS = ['sin-parentesis', 'con-parentesis', 'signos-potencias', 'barra-fraccion'] as const;
type Variant = (typeof VARIANTS)[number];

type Maker = (rng: Rng) => N;

/* -------------------------------------------------------------------------- */
/*  Piezas para construir expresiones                                          */
/* -------------------------------------------------------------------------- */

const single: Maker = (g) => num(g.int(2, 20));
const prod: Maker = (g) => mul(num(g.int(2, 9)), num(g.int(2, 9)));
/** Cociente exacto. */
const quot: Maker = (g) => {
  const c = g.int(2, 6);
  return div(num(c * g.int(2, 9)), num(c));
};
/** a ÷ b · c con a múltiplo de b: se calcula de izquierda a derecha. */
const chain: Maker = (g) => {
  const b = g.int(2, 6);
  return mul(div(num(b * g.int(2, 6)), num(b)), num(g.int(2, 6)));
};
const sq: Maker = (g) => pw(num(g.int(2, 6)), 2);
const cube: Maker = (g) => pw(num(g.int(2, 3)), 3);
const prodSq: Maker = (g) => mul(num(g.int(2, 6)), pw(num(g.int(2, 4)), 2));

/** t1 ± t2 ± t3 … con los signos dados (asociando de izquierda a derecha). */
function sumOf(terms: N[], g: Rng): N {
  return terms.slice(1).reduce((acc, t) => withOp(g.bool() ? '+' : '-', acc, t), terms[0]);
}

/* -------------------------------------------------------------------------- */
/*  Fabricantes por variante y nivel                                           */
/* -------------------------------------------------------------------------- */

const SIN_PAREN: Record<Level, Maker[]> = {
  1: [
    (g) => sumOf([single(g), g.bool() ? prod(g) : quot(g)], g),
    (g) => sumOf([g.bool() ? prod(g) : quot(g), single(g)], g),
    (g) => sumOf([prod(g), prod(g)], g),
  ],
  2: [
    (g) => sumOf([g.pick([single, prod, chain])(g), g.pick([prod, quot, sq])(g), g.pick([single, prod, quot])(g)], g),
    (g) => sumOf([single(g), chain(g), single(g)], g),
    (g) => sumOf([single(g), sq(g), prod(g)], g),
  ],
  3: [
    (g) => sumOf([0, 1, 2, 3].map(() => g.pick([prod, quot, chain, sq, cube, prodSq, single])(g)), g),
    (g) => sumOf([chain(g), prodSq(g), single(g)], g),
    (g) => sumOf([single(g), cube(g), quot(g), prod(g)], g),
  ],
};

const CON_PAREN: Record<Level, Maker[]> = {
  1: [
    (g) => mul(grp(add(num(g.int(2, 9)), num(g.int(2, 9)))), num(g.int(2, 6))),
    (g) => {
      const c = g.int(2, 6);
      return mul(num(g.int(2, 9)), grp(sub(num(c + g.int(2, 6)), num(c))));
    },
    (g) => {
      const c = g.int(2, 6);
      const b = g.int(2, 10);
      return div(grp(sub(num(b + c * g.int(2, 8)), num(b))), num(c));
    },
    (g) => {
      const b = g.int(2, 5);
      const c = g.int(2, 5);
      return div(num((b + c) * g.int(2, 8)), grp(add(num(b), num(c))));
    },
    (g) => sub(num(g.int(20, 40)), grp(add(num(g.int(2, 9)), num(g.int(2, 9))))),
  ],
  2: [
    (g) => sub(mul(grp(add(num(g.int(2, 9)), num(g.int(2, 9)))), num(g.int(2, 6))), num(g.int(2, 20))),
    (g) => {
      const c = g.int(2, 6);
      return add(mul(num(g.int(2, 9)), grp(sub(num(c + g.int(2, 6)), num(c)))), num(g.int(2, 20)));
    },
    (g) => sub(num(g.int(30, 60)), mul(grp(add(num(g.int(2, 9)), num(g.int(2, 9)))), num(g.int(2, 4)))),
    (g) => {
      const c = g.int(2, 6);
      const b = g.int(2, 9);
      return add(div(grp(add(num(c * g.int(3, 9) - b), num(b))), num(c)), num(g.int(2, 20)));
    },
    (g) => {
      const b = g.int(2, 8);
      return add(pw(grp(sub(num(b + g.int(2, 5)), num(b))), 2), num(g.int(2, 20)));
    },
    (g) => {
      const m = g.int(2, 5);
      const b = g.int(3, 10);
      return mul(div(num(m * g.int(2, 6)), grp(sub(num(b + m), num(b)))), num(g.int(2, 6)));
    },
  ],
  3: [
    (g) => sub(num(g.int(30, 70)), grp(sub(num(g.int(10, 30)), mul(grp(add(num(g.int(2, 6)), num(g.int(2, 6)))), num(g.int(2, 3)))))),
    (g) => div(grp(add(num(g.int(2, 30)), pw(grp(sub(num(g.int(6, 12)), num(g.int(2, 5)))), 2))), num(g.int(2, 7))),
    (g) => mul(num(g.int(2, 6)), grp(sub(num(g.int(8, 20)), grp(sub(num(g.int(5, 12)), num(g.int(1, 4))))))),
    (g) => sub(mul(grp(add(num(g.int(2, 9)), num(g.int(2, 9)))), grp(sub(num(g.int(8, 15)), num(g.int(2, 7))))), num(g.int(2, 30))),
    (g) => sub(pw(grp(sub(num(g.int(8, 14)), num(g.int(2, 6)))), 2), mul(grp(add(num(g.int(2, 6)), num(g.int(2, 6)))), num(g.int(2, 6)))),
    (g) => sub(num(g.int(30, 60)), div(pw(grp(add(num(g.int(2, 6)), num(g.int(2, 6)))), 2), num(g.int(2, 8)))),
  ],
};

const SIGNOS: Record<Level, Maker[]> = {
  1: [
    (g) => add(neg(pw(num(g.int(2, 6)), 2)), num(g.int(10, 50))),
    (g) => sub(pw(num(-g.int(2, 6)), 2), num(g.int(2, 15))),
    (g) => sub(num(g.int(20, 60)), pw(num(g.int(2, 6)), 2)),
    (g) => add(num(g.int(2, 15)), pw(num(-g.int(2, 5)), 2)),
    (g) => add(neg(num(g.int(2, 9))), num(g.int(2, 20))),
  ],
  2: [
    (g) => add(neg(pw(num(g.int(2, 6)), 2)), mul(num(g.int(2, 9)), num(g.int(2, 9)))),
    (g) => sub(pw(num(-g.int(2, 6)), 2), mul(num(g.int(2, 9)), num(g.int(2, 6)))),
    (g) => sub(num(g.int(2, 15)), pw(num(-g.int(2, 3)), 3)),
    (g) => sub(neg(pw(num(g.int(2, 6)), 2)), pw(num(-g.int(2, 6)), 2)),
    (g) => add(pw(num(-g.int(2, 3)), 3), pw(num(g.int(2, 6)), 2)),
    (g) => sub(mul(num(g.int(2, 9)), num(-g.int(2, 9))), num(g.int(2, 20))),
    (g) => sub(neg(num(g.int(2, 12))), mul(num(-g.int(2, 6)), num(g.int(2, 6)))),
    (g) => add(div(num(-g.int(2, 6) * g.int(2, 6)), num(g.int(2, 6))), num(g.int(2, 20))),
  ],
  3: [
    (g) => add(sub(neg(pw(num(g.int(2, 6)), 2)), pw(num(-g.int(2, 6)), 2)), mul(num(g.int(2, 6)), num(-g.int(2, 6)))),
    (g) => sub(div(pw(num(-g.int(2, 9)), 2), num(g.int(2, 9))), pw(num(-g.int(2, 3)), 3)),
    (g) => add(sub(num(g.int(2, 20)), mul(num(g.int(2, 6)), pw(num(-g.int(2, 5)), 2))), pw(num(-g.int(2, 3)), 3)),
    (g) => add(div(neg(pw(num(g.int(2, 9)), 2)), num(g.int(2, 9))), mul(num(-g.int(2, 6)), num(g.int(2, 9)))),
    (g) => sub(div(pw(num(-g.int(2, 3)), 3), num(g.int(2, 8))), pw(num(g.int(2, 6)), 2)),
  ],
};

const BARRA: Record<Level, Maker[]> = {
  1: [
    (g) => {
      const c = g.int(2, 6);
      const t = c * g.int(3, 8);
      const a = g.int(2, t - 2);
      return fr(add(num(a), num(t - a)), num(c));
    },
    (g) => {
      const c = g.int(2, 6);
      return fr(mul(num(c * g.int(2, 5)), num(g.int(2, 6))), num(c));
    },
    (g) => {
      const c = g.int(2, 6);
      return add(num(g.int(2, 20)), fr(num(c * g.int(2, 8)), num(c)));
    },
    (g) => {
      const c = g.int(2, 6);
      const b = g.int(2, 10);
      return fr(sub(num(b + c * g.int(2, 8)), num(b)), num(c));
    },
  ],
  2: [
    (g) => fr(add(num(g.int(2, 20)), mul(num(g.int(2, 8)), num(g.int(2, 8)))), num(g.int(2, 7))),
    (g) => fr(sub(mul(num(g.int(2, 9)), num(g.int(2, 9))), num(g.int(2, 20))), num(g.int(2, 7))),
    (g) => fr(add(num(g.int(2, 20)), num(g.int(2, 20))), sub(num(g.int(8, 15)), num(g.int(2, 7)))),
    (g) => fr(sub(num(g.int(20, 60)), pw(num(g.int(2, 6)), 2)), num(g.int(2, 7))),
    (g) => add(fr(add(num(g.int(2, 20)), num(g.int(2, 20))), num(g.int(2, 7))), fr(num(g.int(2, 6) * g.int(2, 6)), num(g.int(2, 6)))),
  ],
  3: [
    (g) => fr(add(num(g.int(2, 30)), pw(num(g.int(2, 6)), 2)), sub(num(g.int(8, 15)), num(g.int(2, 7)))),
    (g) => sub(fr(sub(mul(num(g.int(2, 9)), num(g.int(2, 9))), num(g.int(2, 20))), add(num(g.int(2, 6)), num(g.int(2, 6)))), num(g.int(2, 12))),
    (g) => add(fr(sub(num(g.int(20, 60)), mul(num(g.int(2, 6)), num(g.int(2, 6)))), num(g.int(2, 8))), fr(num(g.int(2, 6) * g.int(2, 7)), num(g.int(2, 7)))),
    (g) => sub(num(g.int(20, 50)), fr(add(num(g.int(2, 20)), pw(num(g.int(2, 6)), 2)), num(g.int(2, 9)))),
    (g) => mul(fr(sub(num(g.int(20, 60)), pw(num(g.int(2, 6)), 2)), add(num(g.int(2, 6)), num(g.int(2, 6)))), num(g.int(2, 6))),
  ],
};

const MAKERS: Record<Variant, Record<Level, Maker[]>> = {
  'sin-parentesis': SIN_PAREN,
  'con-parentesis': CON_PAREN,
  'signos-potencias': SIGNOS,
  'barra-fraccion': BARRA,
};

const LIMITS: Record<Level, { rounds: number; mag: number }> = {
  1: { rounds: 3, mag: 80 },
  2: { rounds: 5, mag: 140 },
  3: { rounds: 6, mag: 220 },
};

const FALLBACK: N = add(num(5), mul(num(3), num(4)));

function build(rng: Rng, level: Level, v: Variant): { tree: N; solved: Solved } {
  const makers = MAKERS[v][level];
  const lim = LIMITS[level];
  for (let i = 0; i < 400; i++) {
    const tree = rng.pick(makers)(rng);
    try {
      const solved = reduceAll(tree, { int: true });
      const okSign = v === 'signos-potencias' || solved.value.sign() > 0;
      // Nunca una barra de fracción con denominador 1.
      const unitDen = solved.rounds.some((rd) => has(rd.from, (x) => x.k === 'f' && x.d.k === 'n' && x.d.v.n === 1));
      if (okSign && !unitDen && !solved.value.isZero() && solved.rounds.length >= 2 && solved.rounds.length <= lim.rounds && solved.maxMag <= lim.mag) {
        return { tree, solved };
      }
    } catch {
      /* se descarta y se vuelve a intentar */
    }
  }
  return { tree: FALLBACK, solved: reduceAll(FALLBACK, { int: true }) };
}

/** Pista sobre signos si la expresión tiene −a² o (−a)². */
function signHint(tree: N): string {
  const found: { neg2?: string; negBase?: string } = {};
  has(tree, (n) => {
    if (n.k === 'u' && n.x.k === 'p' && n.x.b.k === 'n' && n.x.e.k === 'n') found.neg2 = `-${n.x.b.v.n}^{${n.x.e.v.n}}`;
    if (n.k === 'p' && n.b.k === 'u' && n.b.x.k === 'n' && n.e.k === 'n') found.negBase = `(-${n.b.x.v.n})^{${n.e.v.n}}`;
    return false;
  });
  if (found.neg2) return r` Cuidado: $${found.neg2}$ significa «el opuesto de la potencia», no «la potencia del opuesto».`;
  if (found.negBase) return r` Cuidado: en $${found.negBase}$ el signo menos también se eleva.`;
  return '';
}

function generateOne(rng: Rng, level: Level, v: Variant): Problem {
  const { tree, solved } = build(rng, level, v);
  const opsCount = solved.rounds.reduce((s, rd) => s + rd.notes.length, 0);
  const verb = rng.pick(['Evalúa', 'Calcula']);
  return {
    variant: v,
    statement: r`${verb} la expresión: $${toTex(tree)}$`,
    answer: ans.num(solved.value.n),
    oracle: { kind: 'value', expr: toEx(tree) },
    seconds: 25 + 12 * opsCount,
    hints: [planText(tree), r`Empieza por $${firstOp(solved)}$.${signHint(tree)}`],
    solution: solutionSteps(tree, solved),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/orden-operaciones',

  lesson: {
    intro: r`La expresión $2 + 3 \cdot 4$ podría dar $20$ o $14$ según por dónde empieces. Para que todos lleguen al mismo resultado, las matemáticas fijan un **orden de las operaciones**: primero lo que está agrupado, luego las potencias, después multiplicar y dividir, y al final sumar y restar. Todo lo que sigue en el curso, del álgebra al cálculo, se apoya en esta regla.`,

    visual: {
      text: r`La primera tabla ordena las operaciones por prioridad y cada nivel tiene su color: \azul{paréntesis y barra de fracción}, \rojo{potencias}, \naranja{multiplicación y división} y \verde{suma y resta}. En la segunda tabla resolvemos una expresión siguiendo esos mismos colores de arriba abajo: la parte que se calcula en cada paso es la que lleva el color de su nivel.

$$3 + 2 \cdot \rojo{4^{2}} \;\to\; 3 + \naranja{2 \cdot 16} \;\to\; \verde{3 + 32} \;\to\; 35$$

Fíjate en que en cada paso se reescribe la expresión completa, solo con el nivel más alto ya calculado.`,
      figures: [
        {
          figure: table({
            headers: [r`Prioridad`, r`Qué se calcula`, r`Ejemplo`],
            rows: [
              [r`$\azul{1.^{\circ}}$`, r`Paréntesis, corchetes y barra de fracción`, r`$\azul{(2 + 3)} \cdot 4$`],
              [r`$\rojo{2.^{\circ}}$`, r`Potencias`, r`$\rojo{3^{2}}$`],
              [r`$\naranja{3.^{\circ}}$`, r`Multiplicar y dividir, de izquierda a derecha`, r`$\naranja{6 \div 3 \cdot 2}$`],
              [r`$\verde{4.^{\circ}}$`, r`Sumar y restar, de izquierda a derecha`, r`$\verde{8 - 5 + 1}$`],
            ],
            alt: `Tabla con cuatro niveles de prioridad: primero paréntesis y barra de fracción, luego potencias, después multiplicación y división, y por último suma y resta.`,
          }),
          caption: r`De arriba abajo: lo que está más arriba se calcula antes. Las operaciones del mismo nivel se hacen de izquierda a derecha.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Expresión`, r`Qué se calcula`],
            rows: [
              [r`1`, r`$3 + 2 \cdot \rojo{4^{2}}$`, r`Primero la potencia: $\rojo{4^{2} = 16}$`],
              [r`2`, r`$3 + \naranja{2 \cdot 16}$`, r`Después el producto: $\naranja{2 \cdot 16 = 32}$`],
              [r`3`, r`$\verde{3 + 32}$`, r`Al final la suma: $\verde{3 + 32 = 35}$`],
              [r`4`, r`$35$`, r`Resultado`],
            ],
            alt: `Tabla con los pasos para calcular tres más dos por cuatro al cuadrado: primero la potencia, luego el producto y al final la suma, con resultado treinta y cinco.`,
          }),
          caption: r`Cada color marca lo que se calcula en ese paso: rojo la potencia, naranja el producto y verde la suma.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una receta: no pones el glaseado antes de hornear el pastel. Con las operaciones también hay un orden, y todos lo respetamos para llegar al mismo resultado. ' +
        'Cuando ves dos más tres por cuatro, no vas de izquierda a derecha sin pensar. Primero se resuelve lo que está entre paréntesis; la raya de una fracción también agrupa. Segundo, las potencias. Tercero, multiplicaciones y divisiones, las dos al mismo nivel, de izquierda a derecha. Cuarto, sumas y restas, también al mismo nivel y también de izquierda a derecha. ' +
        'Entonces dos más tres por cuatro es dos más doce, que da catorce, y no veinte. ' +
        'Pon atención a los signos. Menos tres al cuadrado, sin paréntesis, eleva solo el tres y después pone el signo: da menos nueve. En cambio, menos tres entre paréntesis y al cuadrado da nueve. Los paréntesis lo cambian todo.',
      mnemonic: 'Agrupa, potencia, multiplica o divide, suma o resta; y si hay empate, de izquierda a derecha.',
      selfTalk: '¿Cómo le explicarías a alguien por qué dos más tres por cuatro vale catorce y no veinte, y por qué menos tres al cuadrado no es lo mismo que menos tres entre paréntesis al cuadrado?',
    },

    reading: {
      text: r`**Definición.** Una expresión numérica puede combinar paréntesis, potencias, productos, cocientes, sumas y restas. Para que su valor sea único, las operaciones se efectúan en este orden de prioridad:

1. **Agrupación:** paréntesis, corchetes y barra de fracción (numerador y denominador se calculan por separado antes de dividir). Con agrupaciones anidadas se empieza por la más interna.
2. **Potencias.**
3. **Multiplicaciones y divisiones**, con la misma prioridad, de izquierda a derecha.
4. **Sumas y restas**, con la misma prioridad, de izquierda a derecha.

**Procedimiento.**

1. Localiza el nivel de mayor prioridad que aparece en la expresión.
2. Calcula solo esas operaciones y reescribe la expresión completa con los resultados.
3. Repite hasta que quede un único número.

**Notas.**

- Una potencia se aplica solo a lo que tiene inmediatamente a su izquierda: $-3^{2} = -(3^{2}) = -9$, mientras que $(-3)^{2} = 9$.
- Multiplicar y dividir tienen la misma prioridad: $12 \div 3 \cdot 2 = 4 \cdot 2 = 8$ (y no $12 \div 6 = 2$).
- Restar un número negativo equivale a sumar su opuesto: $5 - (-3) = 5 + 3 = 8$.
- Nunca se divide entre cero: una expresión con denominador $0$ no está definida.`,
      terms: [
        { term: 'Jerarquía de operaciones', def: r`Orden de prioridad que se sigue para evaluar una expresión: agrupación, potencias, multiplicación y división, suma y resta.` },
        { term: 'Agrupación', def: r`Símbolo que encierra una parte de la expresión para calcularla primero: paréntesis $(\ )$, corchetes $[\ ]$ o la barra de fracción.` },
        { term: 'Opuesto', def: r`El opuesto de $a$ es $-a$; el opuesto de $-3$ es $3$.` },
      ],
    },

    kinesthetic: {
      activity: r`Trabaja con papel y una calculadora sencilla. 1) **Predice** el resultado de $2 + 3 \cdot 4$ y luego calcúlalo de dos formas: de izquierda a derecha sin pensar, y respetando la jerarquía. ¿Coinciden? 2) Con los números $2$, $3$ y $4$ y los símbolos $+$ y $\cdot$, escribe tres expresiones con paréntesis distintos y anota qué resultado da cada una. 3) Mueve los deslizadores de la exploración y busca cuándo $a + b \cdot c$ y $(a + b) \cdot c$ dan lo mismo. ¿Qué valor tiene que tener $c$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 6, step: 1, value: 2 },
          { name: 'b', label: 'b', min: 1, max: 6, step: 1, value: 3 },
          { name: 'c', label: 'c', min: 1, max: 6, step: 1, value: 4 },
        ],
        graph: graph({
          x: [0, 80],
          y: [0, 3],
          segments: [
            { from: [0, 2], to: ['a + b*c', 2], color: 'azul' },
            { from: [0, 1], to: ['(a + b)*c', 1], color: 'naranja' },
          ],
          points: [
            { x: 'a + b*c', y: 2, color: 'azul' },
            { x: '(a + b)*c', y: 1, color: 'naranja' },
          ],
          alt: `Dos barras horizontales: la azul mide a más b por c y la naranja mide a más b, todo por c.`,
        }),
        readouts: [
          { label: r`\azul{$a + b \cdot c$}`, expr: 'a + b*c', decimals: 0 },
          { label: r`\naranja{$(a + b) \cdot c$}`, expr: '(a + b)*c', decimals: 0 },
        ],
        prompt: r`La barra \azul{azul} mide $a + b \cdot c$ y la barra \naranja{naranja} mide $(a + b) \cdot c$. Cambia $a$, $b$ y $c$: ¿en qué casos tienen la misma longitud?`,
      },
    },

    formulas: [
      r`\text{agrupación} \;\to\; \text{potencias} \;\to\; \cdot,\ \div \;\to\; +,\ -`,
      r`-3^{2} = -9 \qquad (-3)^{2} = 9`,
      r`a \div b \cdot c = (a \div b) \cdot c`,
    ],

    mistakes: [
      {
        wrong: r`$2 + 3 \cdot 4 = 5 \cdot 4 = 20$`,
        right: r`$2 + 3 \cdot 4 = 2 + 12 = 14$`,
        why: r`Se sumó antes de multiplicar. La multiplicación tiene mayor prioridad que la suma, sin importar cuál aparece primero.`,
      },
      {
        wrong: r`$-5^{2} = 25$`,
        right: r`$-5^{2} = -25$ y $(-5)^{2} = 25$`,
        why: r`El exponente solo afecta al $5$. Si quieres elevar el $-5$ completo, escríbelo entre paréntesis.`,
      },
      {
        wrong: r`$24 \div 4 \cdot 3 = 24 \div 12 = 2$`,
        right: r`$24 \div 4 \cdot 3 = 6 \cdot 3 = 18$`,
        why: r`Multiplicar y dividir están al mismo nivel y se hacen de izquierda a derecha; el producto no va «primero» solo por ser producto.`,
      },
    ],

    realWorld: r`Las calculadoras y las hojas de cálculo evalúan las fórmulas con esta jerarquía: si olvidas un paréntesis, calculan otra cosa distinta de la que querías.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    return generateOne(rng, level, v);
  },
});
