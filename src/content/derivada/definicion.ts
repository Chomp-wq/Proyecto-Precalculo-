/**
 * Derivada en un punto por definición: f′(a) = lím_{h→0} [f(a + h) − f(a)]/h.
 * Polinomios, funciones racionales y con raíz; también la forma lím_{x→a}.
 */
import { defineTopic, r, ans, graph, table, fmt } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  dAt, fnEx, fnTex, pickPoint, polyFn, randPoly, randRat, randSqrt, stepsPointH, stepsPointXA, type Fn,
} from './_derivada-a';

const VARIANTS = ['polinomio', 'racional', 'raiz', 'forma-alterna'] as const;
type Variant = (typeof VARIANTS)[number];

const TAIL = 'Escribe tu respuesta como entero o como fracción simplificada.';

/** Elige a de modo que f′(a) ≠ 0 (el ejercicio no sea un caso trivial). */
function point(rng: Rng, fn: Fn, level: Level, opts: { nonzero?: boolean } = {}): number {
  for (let i = 0; i < 60; i++) {
    const a = pickPoint(rng, fn, { range: level === 1 ? [1, 3] : [-4, 4], nonzero: opts.nonzero, nonzeroDeriv: true });
    if (!dAt(fn, a).isZero()) return a;
  }
  return 1;
}

function build(fn: Fn, a: number, variant: Variant, hints: string[], seconds: number, h = true): Problem {
  const m = dAt(fn, a);
  return {
    variant,
    statement: h
      ? r`Usa la definición de la derivada, $f'(a) = \lim_{h \to 0} \dfrac{f(a + h) - f(a)}{h}$, para calcular $f'(${a})$ si $f(x) = ${fnTex(fn)}$. ${TAIL}`
      : r`Usa la definición $f'(a) = \lim_{x \to a} \dfrac{f(x) - f(a)}{x - a}$ para calcular $f'(${a})$ si $f(x) = ${fnTex(fn)}$. ${TAIL}`,
    answer: ans.frac(m),
    oracle: { kind: 'derivative', f: fnEx(fn), at: a },
    seconds,
    hints,
    solution: h ? stepsPointH(fn, a) : stepsPointXA(fn, a),
  };
}

function polinomio(rng: Rng, level: Level): Problem {
  const p = randPoly(rng, level);
  const fn = polyFn(p);
  const a = point(rng, fn, level, { nonzero: level > 1 });
  return build(
    fn, a, 'polinomio',
    [
      r`Calcula $f(${a})$ y $f(${a} + h)$ (desarrolla las potencias con cuidado), resta y saca $h$ como factor común.`,
      r`Después de cancelar $h$ ya puedes sustituir $h = 0$.`,
    ],
    level === 1 ? 100 : level === 2 ? 140 : 190,
  );
}

function racional(rng: Rng, level: Level): Problem {
  const fn = randRat(rng, level);
  const a = point(rng, fn, level);
  return build(
    fn, a, 'racional',
    [
      r`Escribe $f(${a} + h) - f(${a})$ como resta de fracciones y búscales un denominador común.`,
      r`En el numerador se cancelan todos los términos sin $h$; saca $h$ como factor común y cancélalo con el $h$ de la división.`,
    ],
    level === 1 ? 140 : level === 2 ? 170 : 220,
  );
}

function raiz(rng: Rng, level: Level): Problem {
  const fn = randSqrt(rng, level);
  const a = point(rng, fn, level);
  return build(
    fn, a, 'raiz',
    [
      r`Al sustituir $h = 0$ queda $\frac{0}{0}$. Multiplica numerador y denominador por el conjugado de la resta de raíces.`,
      r`Con el conjugado, el numerador se vuelve una diferencia de cuadrados y desaparecen las raíces de ese lado; después se cancela $h$.`,
    ],
    level === 1 ? 140 : 190,
  );
}

function formaAlterna(rng: Rng, level: Level): Problem {
  const useRat = level === 3 && rng.bool(0.4);
  const fn: Fn = useRat ? randRat(rng, 2) : polyFn(randPoly(rng, level));
  const a = point(rng, fn, level, { nonzero: true });
  return build(
    fn, a, 'forma-alterna',
    [
      r`Si sustituyes $x = ${a}$ directamente obtienes $\frac{0}{0}$: simplifica antes.`,
      useRat
        ? r`Resta las fracciones del numerador con denominador común; aparecerá el factor $(${fmt.linear(1, -a, 'x')})$ que se cancela con el denominador.`
        : r`El numerador $f(x) - f(${a})$ se anula en $x = ${a}$, así que $(${fmt.linear(1, -a, 'x')})$ es un factor: divídelo entre $(${fmt.linear(1, -a, 'x')})$ y cancela.`,
    ],
    level === 1 ? 100 : 150,
    false,
  );
}

export default defineTopic({
  id: 'derivada/definicion',

  lesson: {
    intro: r`La **derivada** de $f$ en un punto $a$, escrita $f'(a)$, es la pendiente de la recta tangente a la gráfica ahí y la razón de cambio instantánea de $f$. Se define como el límite del cociente de diferencias cuando $h \to 0$. Para calcularla hay que simplificar el cociente hasta cancelar $h$, y solo entonces hacer $h = 0$.`,

    visual: {
      text: r`Con la curva \azul{azul} y el punto $P = (a, f(a))$, el segundo punto $Q$ está a una distancia \naranja{$h$} hacia la derecha. Entre $P$ y $Q$ la función cambia \verde{$f(a + h) - f(a)$}. La pendiente de la secante \naranja{naranja} es ese cambio entre $h$, y la derivada es lo que ocurre con ella cuando $Q$ se pega a $P$ y la secante se vuelve la tangente \morado{morada}:

$$f'(a) = \lim_{h \to 0} \frac{\verde{f(a + h) - f(a)}}{\naranja{h}}$$

La tabla muestra el plan de álgebra que casi siempre funciona: sustituir, restar, sacar $h$ y cancelar.`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 6],
            fns: [
              { expr: 'x^2/2', color: 'azul' },
              { expr: '2x - 1.5', color: 'naranja', dashed: true },
              { expr: 'x - 0.5', color: 'morado' },
            ],
            segments: [
              { from: [1, 0.5], to: [3, 0.5], color: 'naranja', label: r`h` },
              { from: [3, 0.5], to: [3, 4.5], color: 'verde', label: r`f(a+h) - f(a)` },
            ],
            points: [
              { x: 1, y: 0.5, color: 'rojo', label: r`P` },
              { x: 3, y: 4.5, color: 'rojo', label: r`Q` },
            ],
            alt: `Parábola azul con el punto P y un punto Q a la derecha. Un segmento naranja horizontal de longitud h y uno verde vertical muestran el cambio. La secante naranja punteada pasa por P y Q; la tangente morada toca la curva solo en P.`,
          }),
          caption: r`El cociente \verde{cambio vertical} entre \naranja{$h$} es la pendiente de la secante; cuando $h \to 0$ la secante se vuelve la tangente \morado{morada}.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Con $f(x) = x^{2}$ y $a = 3$`],
            rows: [
              [r`Sustituye $a + h$`, r`$f(3 + h) = 9 + 6h + h^{2}$`],
              [r`Resta $f(3) = 9$`, r`$f(3 + h) - f(3) = 6h + h^{2}$`],
              [r`Saca $h$ y cancela`, r`$\dfrac{h(6 + h)}{h} = 6 + h$`],
              [r`Haz $h \to 0$`, r`$f'(3) = 6$`],
            ],
            alt: `Tabla con los cuatro pasos para derivar x al cuadrado en x igual a tres: sustituir, restar, sacar h y cancelar, y hacer h tender a cero para obtener seis.`,
          }),
          caption: r`Cuatro pasos: sustituir, restar, cancelar $h$, tomar el límite.`,
        },
      ],
    },

    auditory: {
      script:
        'La derivada responde una pregunta: ¿qué tan rápido está cambiando una función justo en este punto? ' +
        'Para contestarla se usa la idea de la secante. Tomas el punto donde estás y otro un poquito adelante, a una distancia que llamamos hache. ' +
        'Calculas cuánto cambió la función y lo divides entre hache: eso es la pendiente de la secante. ' +
        'Luego haces que hache se acerque a cero. El problema es que si pones cero directamente, queda cero entre cero, y eso no dice nada. ' +
        'Por eso primero se hace álgebra: sustituyes, desarrollas, restas, y sacas hache como factor común arriba. ' +
        'Al cancelarla con la hache de abajo, ya no hay división entre cero y puedes dejar que hache valga cero. ' +
        'Si hay una raíz, se multiplica por el conjugado. Si hay fracciones, se busca un denominador común. ' +
        'El plan siempre es el mismo: simplificar, cancelar hache y después tomar el límite.',
      mnemonic: 'Primero cancela la hache, después hazla cero.',
      selfTalk: 'Explica en voz alta por qué no puedes sustituir hache por cero desde el principio, y qué haces para poder hacerlo después.',
    },

    reading: {
      text: r`**Definición.** La derivada de $f$ en $a$ es

$$f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h},$$

siempre que el límite exista. En ese caso se dice que $f$ es **derivable** en $a$. Una forma equivalente (con $x = a + h$) es

$$f'(a) = \lim_{x \to a} \frac{f(x) - f(a)}{x - a}.$$

**Procedimiento.**

1. Calcula $f(a)$.
2. Calcula $f(a + h)$ sustituyendo $x$ por $a + h$ y desarrollando.
3. Forma $f(a + h) - f(a)$ y simplifica hasta que todos los términos lleven $h$.
4. Saca $h$ como factor común y cancélalo con el denominador (con $h \neq 0$).
5. Sustituye $h = 0$ en lo que quedó.

**Técnicas según la función.**

- Polinomios: desarrolla las potencias de $(a + h)$.
- Fracciones: resta con denominador común; el numerador se reduce a un múltiplo de $h$.
- Raíces: multiplica numerador y denominador por el conjugado para eliminar las raíces del numerador.

**Notas.**

- $a$ debe estar en el dominio de $f$.
- $f'(a)$ es la pendiente de la recta tangente en $(a, f(a))$ y la razón de cambio instantánea de $f$ en $a$.
- Si el límite no existe, $f$ no es derivable en $a$.`,
      terms: [
        { term: 'Derivada en un punto', def: r`El número $f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}$, si existe.` },
        { term: 'Derivable', def: r`Se dice de $f$ en $a$ cuando existe $f'(a)$.` },
        { term: 'Razón de cambio instantánea', def: r`Qué tan rápido cambia $f$ justo en $a$: es $f'(a)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con la gráfica de $f(x) = x^{2}$, elige primero $a = 2$ y mueve $h$ a $1$, $0.5$ y $0.1$: anota la lectura «cociente simplificado» de cada caso. **Antes** de mirar, calcula con lápiz $f(2 + h) - f(2)$, divídelo entre $h$ y predice la lectura. Después repite con $a = -1$ y con $a = 1.5$. Al final, cuando $h = 0$, compara lo que obtuviste con «$f'(a)$». ¿Qué relación hay entre $a$ y $f'(a)$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: -1, max: 1, step: 0.1, value: 0.8 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-1, 10],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: 'a^2 + (2a + h)*(x - a)', color: 'naranja', dashed: true },
            { expr: 'a^2 + 2a*(x - a)', color: 'morado' },
          ],
          points: [
            { x: 'a', y: 'a^2', color: 'rojo', label: r`P` },
            { x: 'a + h', y: '(a + h)^2', color: 'rojo', label: r`Q` },
          ],
          alt: `Parábola azul con un punto P en x igual a a y un punto Q en x igual a a más h. La secante naranja punteada pasa por ambos; la tangente morada pasa por P.`,
        }),
        readouts: [
          { label: r`Cociente simplificado $2a + h$`, expr: '2a + h', decimals: 2 },
          { label: r`Derivada $f'(a) = 2a$`, expr: '2a', decimals: 2 },
        ],
        prompt: r`Fija $a$ y lleva $h$ hacia $0$: la secante \naranja{naranja} se encima a la tangente \morado{morada} y el cociente se iguala a $f'(a)$.`,
      },
    },

    formulas: [
      r`f'(a) = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}`,
      r`f'(a) = \lim_{x \to a} \frac{f(x) - f(a)}{x - a}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = x^{2}$: $\ f(3 + h) = 9 + h$`,
        right: r`$f(3 + h) = (3 + h)^{2} = 9 + 6h + h^{2}$`,
        why: r`Evaluar $f$ en $a + h$ no es sumar $h$ al resultado: hay que sustituir $x$ por $3 + h$ en la fórmula completa y desarrollar el cuadrado de la suma.`,
      },
      {
        wrong: r`$\displaystyle \lim_{h \to 0} \frac{\sqrt{4 + h} - 2}{h} = \frac{0}{0} = 0$`,
        right: r`$\displaystyle \lim_{h \to 0} \frac{(4 + h) - 4}{h\left(\sqrt{4 + h} + 2\right)} = \lim_{h \to 0} \frac{1}{\sqrt{4 + h} + 2} = \frac{1}{4}$`,
        why: r`$\frac{0}{0}$ es una forma indeterminada, no es $0$. Con raíces, multiplica por el conjugado: así el numerador pierde las raíces y puedes cancelar $h$.`,
      },
      {
        wrong: r`$\dfrac{1}{3 + h} - \dfrac{1}{3} = \dfrac{1 - 1}{3 + h - 3}$`,
        right: r`$\dfrac{1}{3 + h} - \dfrac{1}{3} = \dfrac{3 - (3 + h)}{3(3 + h)} = \dfrac{-h}{3(3 + h)}$`,
        why: r`Las fracciones no se restan numerador con numerador y denominador con denominador. Búscales un denominador común, resta los numeradores y cuida el signo al quitar el paréntesis.`,
      },
    ],

    realWorld: r`La derivada en un punto es lo que marca un velocímetro (velocidad instantánea) y lo que dice qué tan rápido crece un costo, una población o una temperatura justo en este momento.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['polinomio', 'racional', 'raiz', 'forma-alterna'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'racional':
        return racional(rng, level);
      case 'raiz':
        return raiz(rng, level);
      case 'forma-alterna':
        return formaAlterna(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
