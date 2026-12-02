/**
 * Temas fabricados en memoria para probar el propio arnés: un tema «bueno» y
 * formas sencillas de estropearlo de una sola manera.
 */
import { ans, defineTopic, fmt, graph, r, step } from '@/content/kit';
import type { Lesson, Problem, Rng, TopicContent } from '@/core/types';

const SCRIPT =
  'Para derivar una potencia de equis, piensa en dos movimientos muy sencillos. Primero, el exponente baja y se convierte en un coeficiente que multiplica a todo lo demás. ' +
  'Segundo, al exponente que quedó arriba le restas uno. Por ejemplo, si tienes equis a la cuarta, el cuatro baja al frente y el exponente nuevo es tres, así que obtienes cuatro equis al cubo. ' +
  'Si ya había un número delante, lo multiplicas por el exponente que bajó. Tres equis a la quinta se vuelve tres por cinco, o sea quince, por equis a la cuarta. ' +
  'Y si solo hay un número solo, sin equis, su derivada es cero, porque no cambia nunca. Repite conmigo el truco: baja el exponente, resta uno, y listo. Practica con varios ejemplos hasta que salga sin pensar.';

export function goodLesson(): Lesson {
  return {
    intro: r`La **derivada** de una potencia se obtiene bajando el exponente como coeficiente y restándole uno al exponente. Con esta regla puedes derivar en segundos expresiones como $x^{4}$ o $3x^{5}$ sin acudir a la definición con límites, y es la base de casi todo lo que sigue en cálculo diferencial.`,
    visual: {
      text: r`Observa la curva \azul{azul} y la recta \rojo{roja} que la toca en un punto. La pendiente de la recta roja es la derivada de la función azul en ese punto, y cambia de un punto a otro.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-2, 10],
            fns: [
              { expr: 'x^2', color: 'azul', label: r`f(x) = x^2` },
              { expr: '2x - 1', color: 'rojo' },
            ],
            points: [{ x: 1, y: 1, color: 'rojo', label: r`(1, 1)` }],
            alt: 'Parábola azul que abre hacia arriba y una recta roja que la toca en el punto uno coma uno.',
          }),
          caption: r`La recta roja toca a la parábola en $(1, 1)$ y su pendiente es $2$.`,
        },
      ],
    },
    auditory: {
      script: SCRIPT,
      selfTalk: '¿Cómo le explicarías a alguien la regla de la potencia sin escribir nada?',
    },
    reading: {
      text: r`**Definición.** Si $f(x) = x^{n}$ con $n$ entero positivo, entonces $f'(x) = n x^{n-1}$.

**Procedimiento.**

1. Identifica el coeficiente y el exponente.
2. Multiplica el coeficiente por el exponente.
3. Resta uno al exponente.

**Notas.** La derivada de una constante es cero. La regla también funciona con exponentes negativos o fraccionarios, aunque entonces hay que cuidar el dominio de la función derivada y verificar que el resultado tenga sentido.`,
    },
    kinesthetic: {
      activity: r`Elige un exponente entre 2 y 5 y un coeficiente entre 1 y 4. Escribe la derivada que predices con la regla, y luego compárala con la pendiente que mides en la gráfica en tres puntos distintos. ¿Qué pasa cuando el exponente aumenta?`,
    },
    formulas: [r`\frac{d}{dx}\left(x^{n}\right) = n x^{n-1}`],
    mistakes: [
      {
        wrong: r`$\frac{d}{dx} x^{3} = x^{2}$`,
        right: r`$\frac{d}{dx} x^{3} = 3x^{2}$`,
        why: r`Se olvida bajar el exponente como coeficiente.`,
      },
    ],
  };
}

type Opts = { level: 1 | 2 | 3; variant?: string };

/** Generador bueno: dos variantes, con ask, oráculo y números variados. */
export function goodGenerate(rng: Rng, { level, variant }: Opts): Problem {
  const v = variant ?? rng.pick(['derivar', 'evaluar']);
  if (v === 'evaluar') {
    const a = rng.intNZ(-5, 5);
    const x0 = rng.int(-3, 3);
    const c = rng.int(1, 9) + level;
    return {
      variant: 'evaluar',
      statement: r`Si $f(x) = ${fmt.terms([[a, 'x^{2}'], [c, '']])}$, calcula $f(${x0})$.`,
      answer: ans.num(a * x0 * x0 + c),
      seconds: 40,
      hints: [r`Sustituye $x$ por $${x0}$.`],
      solution: [
        step(r`Sustituye el valor de $x$.`, r`f(${x0}) = ${a} \cdot ${fmt.paren(x0)}^{2} + ${c}`, {
          prompt: r`¿Cuánto vale $${fmt.paren(x0)}^{2}$?`,
          answer: ans.num(x0 * x0),
        }),
        step(r`Calcula la potencia y multiplica.`, r`f(${x0}) = ${a * x0 * x0} + ${c}`),
        step(r`Suma.`, r`f(${x0}) = ${a * x0 * x0 + c}`),
      ],
      oracle: { kind: 'value', expr: `${a}*x^2 + ${c}`, at: { x: x0 } },
    };
  }
  const a = rng.intNZ(-5, 5);
  const n = rng.int(3, 5) + (level - 1);
  return {
    variant: 'derivar',
    statement: r`Deriva $f(x) = ${fmt.terms([[a, `x^{${n}}`]])}$.`,
    answer: ans.expr(`${a * n}*x^${n - 1}`),
    seconds: 60,
    hints: [r`Baja el exponente como coeficiente y réstale uno.`],
    solution: [
      step(r`Identifica el coeficiente $${a}$ y el exponente $${n}$.`),
      step(r`Multiplica el coeficiente por el exponente.`, r`${a} \cdot ${n} = ${a * n}`, {
        prompt: r`¿Cuánto vale $${a} \cdot ${n}$?`,
        answer: ans.num(a * n),
      }),
      step(r`Resta uno al exponente.`, r`f'(x) = ${fmt.terms([[a * n, `x^{${n - 1}}`]])}`),
    ],
    oracle: { kind: 'derivative', f: `${a}*x^${n}` },
  };
}

export function goodTopic(id = 'demo/tema'): TopicContent {
  return defineTopic({ id, lesson: goodLesson(), variants: ['derivar', 'evaluar'], generate: goodGenerate });
}

/** Copia del tema bueno con un generador que retoca el problema ya generado. */
export function withProblem(edit: (p: Problem, rng: Rng, opts: Opts) => Problem | void): TopicContent {
  const base = goodTopic();
  return {
    ...base,
    generate(rng, opts) {
      const p = goodGenerate(rng, opts);
      return edit(p, rng, opts) ?? p;
    },
  };
}

/** Copia del tema bueno con la lección retocada. */
export function withLesson(edit: (l: Lesson) => void): TopicContent {
  const t = goodTopic();
  edit(t.lesson);
  return t;
}
