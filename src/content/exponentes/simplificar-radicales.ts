/**
 * Simplificar radicales: extraer factores de un radical (numéricos y con variables), p. ej. √72 = 6√2.
 */
import { defineTopic, r, ans, step, fmt, graph, table, primeFactors, simplifySqrt, simplifyRoot, evaluate } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { monoE, monoL, sumE } from './_exponentes-b';

const VARIANTS = ['numerico', 'coeficiente', 'con-variables', 'raiz-cubica'] as const;
type Variant = (typeof VARIANTS)[number];

/** `2^{3} \cdot 3^{2}` para un entero. */
function primesL(n: number): string {
  return primeFactors(n)
    .map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`))
    .join(r` \cdot `);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: √n numérico                                                    */
/* -------------------------------------------------------------------------- */

function numerico(rng: Rng, level: Level): Problem {
  const ks = level === 1 ? [2, 3, 4] : level === 2 ? [2, 3, 4, 5, 6, 7] : [5, 6, 7, 8, 9, 10, 11, 12];
  const ss = level === 1 ? [2, 3, 5] : level === 2 ? [2, 3, 5, 6, 7, 10, 11] : [2, 3, 5, 6, 7, 10];
  let k = 2, s = 2;
  for (let i = 0; i < 100; i++) {
    k = rng.pick(ks);
    s = rng.pick(ss);
    const got = simplifySqrt(k * k * s);
    if (got.coef === k && got.radicand === s) break;
  }
  const n = k * k * s;
  const sq = k * k;

  return {
    variant: 'numerico',
    statement: r`Simplifica $\sqrt{${n}}$. Escribe el resultado con el menor número posible dentro de la raíz.`,
    answer: ans.exact(sumE([[k, s]])),
    oracle: { kind: 'value', expr: `sqrt(${n})` },
    seconds: level === 3 ? 90 : 60,
    hints: [
      r`Busca el cuadrado perfecto **más grande** que divide a $${n}$ (prueba con $4, 9, 16, 25, 36\ldots$).`,
      r`Si no lo ves, factoriza $${n}$ en primos: cada pareja de factores iguales sale de la raíz como un solo factor.`,
    ],
    solution: [
      step(
        r`Busca el cuadrado perfecto más grande que divide a $${n}$. ${level >= 2 ? r`Factorizar ayuda: $${n} = ${primesL(n)}$, y cada pareja de factores iguales forma un cuadrado perfecto. ` : ''}Aquí $${n} = ${sq}\cdot ${s}$.`,
        r`${n} = ${sq} \cdot ${s}`,
        { prompt: r`¿Cuál es el mayor cuadrado perfecto que divide a $${n}$?`, answer: ans.num(sq) },
      ),
      step(
        r`La raíz de un producto es el producto de las raíces: $\sqrt{ab} = \sqrt{a}\cdot\sqrt{b}$ (con $a, b \ge 0$).`,
        r`\sqrt{${n}} = \sqrt{${sq} \cdot ${s}} = \sqrt{${sq}} \cdot \sqrt{${s}}`,
      ),
      step(
        r`Calcula la raíz exacta del cuadrado perfecto. Lo que queda dentro, $${s}$, no tiene ningún factor cuadrado, así que ya no se puede simplificar más.`,
        r`\sqrt{${n}} = ${fmt.sqrt(n)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: a√n con coeficiente                                            */
/* -------------------------------------------------------------------------- */

function coeficiente(rng: Rng, level: Level): Problem {
  const ks = level === 2 ? [2, 3, 4, 5] : [3, 4, 5, 6, 7, 8];
  const ss = level === 2 ? [2, 3, 5, 6, 7] : [2, 3, 5, 6, 7, 10, 11];
  let k = 2, s = 2, a = 2;
  for (let i = 0; i < 100; i++) {
    k = rng.pick(ks);
    s = rng.pick(ss);
    a = rng.int(2, level === 2 ? 5 : 9);
    const got = simplifySqrt(k * k * s);
    if (got.coef === k && got.radicand === s) break;
  }
  const n = k * k * s;
  const sq = k * k;
  const total = a * k;

  return {
    variant: 'coeficiente',
    statement: r`Simplifica $${a}\sqrt{${n}}$. Escribe el resultado con el menor número posible dentro de la raíz.`,
    answer: ans.exact(sumE([[total, s]])),
    oracle: { kind: 'value', expr: `${a}*sqrt(${n})` },
    seconds: 75,
    hints: [
      r`Simplifica primero solo la raíz $\sqrt{${n}}$: busca el cuadrado perfecto más grande que la divide.`,
      r`El número que sale de la raíz se multiplica por el coeficiente que ya estaba fuera.`,
    ],
    solution: [
      step(
        r`Busca el mayor cuadrado perfecto que divide a $${n}$; el coeficiente $${a}$ se queda a un lado, sin tocar.`,
        r`${n} = ${sq} \cdot ${s}`,
        { prompt: r`¿Cuál es el mayor cuadrado perfecto que divide a $${n}$?`, answer: ans.num(sq) },
      ),
      step(
        r`Extrae la raíz del cuadrado perfecto.`,
        r`${a}\sqrt{${n}} = ${a}\sqrt{${sq} \cdot ${s}} = ${a}\cdot ${k}\sqrt{${s}}`,
      ),
      step(
        r`Multiplica los números que quedaron fuera de la raíz: el $${a}$ de antes y el $${k}$ que salió.`,
        r`${a}\cdot ${k}\sqrt{${s}} = ${total}\sqrt{${s}}`,
        { prompt: r`¿Cuánto vale $${a}\cdot ${k}$?`, answer: ans.num(total) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: con variables                                                  */
/* -------------------------------------------------------------------------- */

function conVariables(rng: Rng, level: Level): Problem {
  const names = ['x', 'y'];
  const nVars = level === 3 ? 2 : 1;
  let k = 1, s = 2, exps: number[] = [3];
  for (let i = 0; i < 200; i++) {
    k = rng.pick(level === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5]);
    s = rng.pick(level === 1 ? [1, 2, 3, 5] : [1, 2, 3, 5, 6, 7]);
    exps = Array.from({ length: nVars }, () => rng.int(level === 1 ? 2 : 3, level === 1 ? 5 : 7));
    const insideTrivial = s === 1 && exps.every((e) => e % 2 === 0);
    if (!insideTrivial) break;
  }
  const n = k * k * s;
  const outs = exps.map((e) => Math.floor(e / 2));
  const ins = exps.map((e) => e % 2);
  const vars = (list: number[]): [string, number][] => list.map((e, i) => [names[i]!, e] as [string, number]);

  const radTex = monoL(n, vars(exps));
  const outTex = monoL(k, vars(outs));
  const inTex = monoL(s, vars(ins));
  const outEx = monoE(k, vars(outs));
  const inEx = monoE(s, vars(ins));

  // Comprobación interna: fuera·√dentro = √radicando para valores positivos.
  const scope = { x: 2.3, y: 1.7 };
  const orig = evaluate(`sqrt(${monoE(n, vars(exps))})`, scope);
  const simp = evaluate(`(${outEx})*sqrt(${inEx})`, scope);
  if (Math.abs(orig - simp) > 1e-9 * Math.max(1, Math.abs(orig))) {
    throw new Error(`simplificar-radicales/con-variables: ${radTex} no coincide con ${outTex}√(${inTex})`);
  }

  const pos = nVars === 1 ? r`$x > 0$` : r`$x > 0$ y $y > 0$`;
  // Factorización del radicando en cuadrados perfectos y resto.
  const pieces: string[] = [];
  if (k > 1) pieces.push(`${k * k}`);
  if (s > 1) pieces.push(`${s}`);
  exps.forEach((e, i) => {
    const nm = names[i]!;
    if (outs[i]! > 0) pieces.push(`${nm}^{${2 * outs[i]!}}`);
    if (ins[i]! === 1) pieces.push(nm);
  });
  const outFirst = outs[0]!;

  return {
    variant: 'con-variables',
    statement: r`Simplifica $\sqrt{${radTex}}$ suponiendo que ${pos}. Escribe el resultado como (lo que queda fuera)$\cdot\sqrt{\text{lo que queda dentro}}$.`,
    answer: ans.multi([
      [r`Fuera de la raíz`, ans.expr(outEx)],
      [r`Dentro de la raíz`, ans.expr(inEx)],
    ]),
    seconds: level === 3 ? 120 : 80,
    hints: [
      r`Para cada variable divide el exponente entre $2$: el cociente es el exponente con el que sale de la raíz y el residuo ($0$ o $1$) es el exponente que se queda dentro.`,
      r`El número se trata igual que antes: busca el cuadrado perfecto más grande que lo divide.`,
    ],
    solution: [
      step(
        r`Descompón el radicando en cuadrados perfectos (potencias con exponente par y números como $4, 9, 16\ldots$) y lo que sobra.`,
        r`\sqrt{${radTex}} = \sqrt{${pieces.join(r` \cdot `)}}`,
      ),
      step(
        r`Con ${pos}, $\sqrt{x^{2m}} = x^{m}$: cada cuadrado perfecto sale de la raíz con la mitad de su exponente. Para $${names[0]}$ sale el exponente $${outFirst}$.`,
        undefined,
        { prompt: r`¿Con qué exponente sale $${names[0]}$ de la raíz?`, answer: ans.num(outFirst) },
      ),
      step(
        r`Escribe lo que salió multiplicado por la raíz de lo que se quedó dentro.`,
        r`\sqrt{${radTex}} = ${outTex === '1' ? '' : outTex}\sqrt{${inTex}}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: raíces cúbicas                                                 */
/* -------------------------------------------------------------------------- */

function raizCubica(rng: Rng, level: Level): Problem {
  const ks = level === 1 ? [2, 3] : level === 2 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6];
  const ss = [2, 3, 4, 5, 6, 7, 9, 10, 11, 12];
  let k = 2, s = 2, a = 1;
  for (let i = 0; i < 100; i++) {
    k = rng.pick(ks);
    s = rng.pick(level === 1 ? [2, 3, 4, 5, 6, 7] : ss);
    const got = simplifyRoot(k ** 3 * s, 3);
    if (got.coef === k && got.radicand === s) break;
  }
  const neg = level === 3 && rng.bool(0.5);
  a = level === 3 && rng.bool(0.5) ? rng.int(2, 4) : 1;
  const cube = k ** 3;
  const n = (neg ? -1 : 1) * cube * s;
  const A = (neg ? -1 : 1) * a * k;
  const lead = a === 1 ? '' : `${a}`;
  const leadDot = a === 1 ? '' : r`${a}\cdot `;
  const outside = neg ? `(-${k})` : `${k}`;
  const finalChain =
    a === 1 && !neg
      ? r`${k}\sqrt[3]{${s}}`
      : r`${leadDot}${outside}\sqrt[3]{${s}} = ${A}\sqrt[3]{${s}}`;

  const steps = [
    step(
      r`Para una raíz **cúbica** busca el mayor **cubo perfecto** ($8, 27, 64, 125\ldots$) que divide a $${Math.abs(n)}$${neg ? r` (el signo negativo no estorba: $\sqrt[3]{-m} = -\sqrt[3]{m}$)` : ''}.`,
      r`${Math.abs(n)} = ${cube} \cdot ${s}`,
      { prompt: r`¿Cuál es el mayor cubo perfecto que divide a $${Math.abs(n)}$?`, answer: ans.num(cube) },
    ),
    step(
      r`Separa la raíz en un producto de dos raíces cúbicas.`,
      r`${lead}\sqrt[3]{${n}} = ${leadDot}\sqrt[3]{${neg ? '-' : ''}${cube}}\cdot\sqrt[3]{${s}}`,
    ),
    step(
      r`Calcula la raíz cúbica exacta del cubo perfecto y multiplica los números que quedan fuera. Dentro, $${s}$ ya no tiene ningún factor que sea cubo perfecto.`,
      r`${lead}\sqrt[3]{${n}} = ${finalChain}`,
    ),
  ];

  return {
    variant: 'raiz-cubica',
    statement: r`Simplifica $${lead}\sqrt[3]{${n}}$. Escribe el resultado con el menor número posible dentro de la raíz.`,
    answer: ans.exact(sumE([[A, s]], 3)),
    oracle: { kind: 'value', expr: `${a}*root(3, ${n})` },
    seconds: 90,
    hints: [
      r`En una raíz cúbica sacas un factor cuando aparece **tres veces**: busca un cubo perfecto dentro del número.`,
      r`Los cubos perfectos son $1, 8, 27, 64, 125, 216\ldots$`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/simplificar-radicales',

  lesson: {
    intro: r`Un radical como $\sqrt{72}$ se puede escribir de forma más sencilla si dentro de la raíz hay un factor que es **cuadrado perfecto**: ese factor sale de la raíz convertido en su raíz. Así, $\sqrt{72} = 6\sqrt{2}$. Simplificar radicales te permite comparar, sumar y operar raíces sin calculadora, y aparece una y otra vez al resolver ecuaciones cuadráticas y al calcular distancias.`,

    visual: {
      text: r`Observa el triángulo de la primera figura: es la mitad de un cuadrado de lado $6$. Por el teorema de Pitágoras su hipotenusa mide $\sqrt{6^2 + 6^2} = \sqrt{72}$. Pero también es la diagonal de un cuadrado, que mide el lado por $\sqrt{2}$: $\verde{6}\sqrt{\rojo{2}}$. Las dos formas son el mismo número.

$$\sqrt{72} = \sqrt{\azul{36}\cdot\rojo{2}} = \sqrt{\azul{36}}\cdot\sqrt{\rojo{2}} = \verde{6}\sqrt{\rojo{2}}$$

El factor \azul{azul} (cuadrado perfecto) sale de la raíz y se convierte en el número \verde{verde}; el factor \rojo{rojo} se queda dentro. En la segunda figura ves por qué conviene el cuadrado perfecto **más grande**: con $4$ o con $9$ todavía queda algo por sacar.`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 8],
            y: [-1.5, 8],
            equalAspect: true,
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: [6, 0], color: 'verde', label: r`6` },
              { from: [0, 0], to: [0, 6], color: 'verde', label: r`6` },
              { from: [6, 0], to: [0, 6], color: 'naranja', label: r`\sqrt{72} = 6\sqrt{2}` },
            ],
            points: [
              { x: 0, y: 0, color: 'azul' },
              { x: 6, y: 0, color: 'azul' },
              { x: 0, y: 6, color: 'azul' },
            ],
            alt: `Triángulo rectángulo con los dos catetos verdes de longitud seis y la hipotenusa naranja, cuya longitud es raíz de setenta y dos, igual a seis por raíz de dos.`,
          }),
          caption: r`Catetos \verde{6} y \verde{6}: la hipotenusa es $\sqrt{72}$, que vale $\verde{6}\sqrt{\rojo{2}}$.`,
        },
        {
          figure: table({
            headers: [r`Cuadrado perfecto que sacas`, r`Cómo queda $\sqrt{72}$`, r`¿Terminaste?`],
            rows: [
              [r`$4$`, r`$\sqrt{4\cdot 18} = 2\sqrt{18}$`, r`No: $18 = 9\cdot 2$ todavía tiene un cuadrado`],
              [r`$9$`, r`$\sqrt{9\cdot 8} = 3\sqrt{8}$`, r`No: $8 = 4\cdot 2$ todavía tiene un cuadrado`],
              [r`$36$`, r`$\sqrt{36\cdot 2} = 6\sqrt{2}$`, r`Sí: $2$ no tiene factores cuadrados`],
            ],
            alt: `Tabla con tres formas de empezar a simplificar raíz de setenta y dos; solo sacar treinta y seis llega a seis por raíz de dos sin nada más por simplificar.`,
          }),
          caption: r`Todos los caminos llevan al mismo resultado, pero solo el cuadrado perfecto más grande termina de una vez.`,
        },
      ],
    },

    auditory: {
      script:
        'Una raíz cuadrada pregunta: ¿qué número, multiplicado por sí mismo, da lo que hay dentro? Cuando dentro de la raíz hay un factor que es cuadrado perfecto, ese factor puede salir convertido en su raíz. ' +
        'Piensa en la raíz de setenta y dos. Setenta y dos es treinta y seis por dos, y treinta y seis es un cuadrado perfecto, porque seis por seis es treinta y seis. ' +
        'La raíz de un producto es el producto de las raíces, así que la raíz de treinta y seis por dos es la raíz de treinta y seis por la raíz de dos, o sea, seis por raíz de dos. El seis sale; el dos se queda adentro. ' +
        'Lo importante es buscar el cuadrado perfecto más grande. Si sacas solo el cuatro, te queda un dos afuera y raíz de dieciocho adentro, y todavía se puede seguir. ' +
        'Con letras funciona igual: equis a la quinta es equis a la cuarta por equis. La raíz de equis a la cuarta es equis al cuadrado. Cada pareja sale; lo que sobra se queda dentro.',
      mnemonic: 'Las parejas salen, los solitarios se quedan.',
      selfTalk: 'Explica en voz alta cómo simplificarías la raíz de cincuenta, y cómo sabes que ya no se puede simplificar más.',
    },

    reading: {
      text: r`**Definición.** Un radical $\sqrt{n}$, con $n$ entero positivo, está **simplificado** cuando ningún cuadrado perfecto mayor que $1$ divide al radicando. Todo radical se puede llevar a la forma $k\sqrt{s}$, con $k$ y $s$ enteros positivos y $s$ sin factores cuadrados.

**Propiedad fundamental.** Si $a \ge 0$ y $b \ge 0$, entonces $\sqrt{ab} = \sqrt{a}\,\sqrt{b}$. En particular, $\sqrt{k^{2}s} = k\sqrt{s}$ para $k \ge 0$.

**Procedimiento.**

1. Busca el mayor cuadrado perfecto $k^{2}$ que divide al radicando (o factoriza en primos y agrupa parejas).
2. Escribe el radicando como $k^{2}\cdot s$ y separa: $\sqrt{k^{2}}\cdot\sqrt{s}$.
3. Sustituye $\sqrt{k^{2}} = k$. Si había un coeficiente fuera, multiplícalo por $k$.
4. Comprueba que $s$ no tiene factores cuadrados.

**Variables.** Para $x \ge 0$, $\sqrt{x^{2m}} = x^{m}$; por lo tanto $\sqrt{x^{n}} = x^{\lfloor n/2 \rfloor}\sqrt{x^{\,n \bmod 2}}$. Sin la hipótesis $x \ge 0$ hay que escribir $\sqrt{x^{2}} = |x|$.

**Raíces cúbicas.** Se procede igual con cubos perfectos: $\sqrt[3]{k^{3}s} = k\sqrt[3]{s}$. Como la raíz cúbica sí existe para números negativos, $\sqrt[3]{-m} = -\sqrt[3]{m}$.

**Notas.**

- La propiedad del producto **no** vale para sumas: $\sqrt{a + b} \neq \sqrt{a} + \sqrt{b}$ en general.
- Simplificar no cambia el valor, solo la forma: $\sqrt{72}$ y $6\sqrt{2}$ son el mismo número ($\approx 8.485$).`,
      terms: [
        { term: 'Cuadrado perfecto', def: r`Entero que es el cuadrado de otro entero: $1, 4, 9, 16, 25, 36\ldots$` },
        { term: 'Radicando', def: r`Expresión que está dentro del símbolo de raíz.` },
        { term: 'Radical simplificado', def: r`Radical cuyo radicando no tiene ningún factor que sea potencia perfecta del índice.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $k$: es el cateto de un triángulo rectángulo isósceles. Anota en una tabla $k$, la hipotenusa $\sqrt{k^2 + k^2}$ y $k\sqrt{2}$ para $k = 1, 2, 3, 4, 5, 6$. **Predice** antes de mirar: ¿qué debe pasar con las dos lecturas? Luego, sin calculadora, escribe $\sqrt{50}$, $\sqrt{98}$ y $\sqrt{200}$ en la forma $k\sqrt{2}$ (¿cuánto debe valer $k$ en cada caso?) y comprueba tus tres respuestas moviendo $k$ hasta que la hipotenusa coincida con el valor de la raíz.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: 1, max: 10, step: 1, value: 3 }],
        graph: graph({
          x: [-1, 11],
          y: [-1, 11],
          equalAspect: true,
          axes: false,
          grid: false,
          segments: [
            { from: [0, 0], to: ['k', 0], color: 'verde', label: r`k` },
            { from: [0, 0], to: [0, 'k'], color: 'verde', label: r`k` },
            { from: ['k', 0], to: [0, 'k'], color: 'naranja', label: r`k\sqrt{2}` },
          ],
          points: [
            { x: 0, y: 0, color: 'azul' },
            { x: 'k', y: 0, color: 'azul' },
            { x: 0, y: 'k', color: 'azul' },
          ],
          alt: `Triángulo rectángulo isósceles con catetos verdes de longitud k e hipotenusa naranja de longitud k por raíz de dos.`,
        }),
        readouts: [
          { label: r`Hipotenusa: $\sqrt{k^2 + k^2}$`, expr: 'sqrt(k^2 + k^2)', decimals: 3 },
          { label: r`$k\sqrt{2}$`, expr: 'k*sqrt(2)', decimals: 3 },
        ],
        prompt: r`Los catetos \verde{verdes} miden $k$. Compara las dos lecturas: la hipotenusa \naranja{naranja} siempre vale $k\sqrt{2}$.`,
      },
    },

    formulas: [
      r`\sqrt{ab} = \sqrt{a}\,\sqrt{b} \qquad (a, b \ge 0)`,
      r`\sqrt{k^{2}s} = k\sqrt{s} \qquad (k \ge 0)`,
      r`\sqrt{x^{2m}} = x^{m} \qquad (x \ge 0)`,
      r`\sqrt[3]{k^{3}s} = k\sqrt[3]{s}`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{50} = 25\sqrt{2}$`,
        right: r`$\sqrt{50} = \sqrt{25\cdot 2} = 5\sqrt{2}$`,
        why: r`Lo que sale de la raíz es la **raíz** del cuadrado perfecto, no el cuadrado mismo. Comprueba: $25\sqrt{2} \approx 35.4$ pero $\sqrt{50} \approx 7.07$.`,
      },
      {
        wrong: r`$\sqrt{72} = 2\sqrt{18}$ y listo`,
        right: r`$\sqrt{72} = 6\sqrt{2}$`,
        why: r`Sacaste un cuadrado perfecto, pero no el más grande: $18 = 9\cdot 2$ todavía tiene uno. Antes de terminar, revisa si dentro de la raíz queda algún factor repetido.`,
      },
      {
        wrong: r`$\sqrt{9 + 16} = \sqrt{9} + \sqrt{16} = 7$`,
        right: r`$\sqrt{9 + 16} = \sqrt{25} = 5$`,
        why: r`La raíz se reparte sobre un **producto**, no sobre una suma. Solo puedes sacar factores, nunca sumandos.`,
      },
    ],

    realWorld: r`La diagonal de un cuadrado de lado $L$ mide $L\sqrt{2}$, y la distancia entre dos puntos del plano siempre es una raíz que conviene simplificar para dar la medida exacta (en carpintería, arquitectura o diseño gráfico).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] =
      level === 1 ? ['numerico', 'con-variables', 'raiz-cubica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'coeficiente':
        return coeficiente(rng, level === 1 ? 2 : level);
      case 'con-variables':
        return conVariables(rng, level);
      case 'raiz-cubica':
        return raizCubica(rng, level);
      default:
        return numerico(rng, level);
    }
  },
});
