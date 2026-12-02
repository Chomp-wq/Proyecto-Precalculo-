/**
 * Conjugado, módulo y división de números complejos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, simplifySqrt } from '@/content/kit';
import type { AnswerSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { Cx, mulSteps, plane } from './_complejos';

const VARIANTS = ['conjugado-producto', 'modulo', 'division', 'denominador-especial'] as const;
type Variant = (typeof VARIANTS)[number];

const num = (f: Frac): number => f.toNumber();
const nz = (rng: Rng, lim: number): number => rng.intNZ(-lim, lim);

/** Cuadrado de un número para mostrar: `(-3)^{2}`, `4^{2}`, `\left(\frac{1}{2}\right)^{2}`. */
function sq(x: Frac): string {
  if (x.isInt()) return `${fmt.paren(x)}^{2}`;
  return `\\left(${fmt.num(x)}\\right)^{2}`;
}

/** √(n/d) como respuesta (racional → fracción; si no, valor exacto) y su LaTeX. */
function sqrtAnswer(f: Frac): { answer: AnswerSpec; tex: string; expr: string } {
  const prod = f.n * f.d;
  const { coef, radicand } = simplifySqrt(prod);
  const exprTxt = ex.sqrtFrac(f.n, f.d);
  if (radicand === 1) {
    const v = Frac.of(coef, f.d);
    return { answer: ans.frac(v), tex: fmt.num(v), expr: exprTxt };
  }
  return { answer: ans.exact(exprTxt), tex: fmt.sqrtFrac(f.n, f.d), expr: exprTxt };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: conjugado y producto z·z̄                                       */
/* -------------------------------------------------------------------------- */

function conjugadoProducto(rng: Rng, level: Level): Problem {
  let z: Cx;
  if (level === 1) z = Cx.of(nz(rng, 6), nz(rng, 6));
  else if (level === 2) {
    z = rng.bool(0.25) ? (rng.bool() ? Cx.of(nz(rng, 9), 0) : Cx.of(0, nz(rng, 9))) : Cx.of(nz(rng, 9), nz(rng, 9));
  } else {
    const d = rng.pick([2, 3, 4, 5]);
    z = Cx.of(Frac.of(nz(rng, 9), d), Frac.of(nz(rng, 9), d));
  }
  const zc = z.conj();
  const n2 = z.norm2();
  const showSum = r`${sq(z.re)} + ${sq(z.im)}`;

  return {
    variant: 'conjugado-producto',
    statement: r`Sea $z = ${z.latex()}$. Halla su conjugado $\bar{z}$ y el producto $z\,\bar{z}$. Escribe $\bar{z}$ en la forma $a + bi$.`,
    answer: ans.multi([
      [r`$\bar{z} =$`, zc.answer()],
      [r`$z\,\bar{z} =$`, ans.frac(n2)],
    ]),
    answerLatex: r`\bar{z} = ${zc.latex()}, \quad z\bar{z} = ${fmt.num(n2)}`,
    oracle: { kind: 'value', expr: `(${z.re.toExpr()})^2 + (${z.im.toExpr()})^2`, part: 1 },
    seconds: level === 3 ? 110 : 60,
    hints: [
      r`El conjugado de $a + bi$ es $a - bi$: solo cambia el signo de la parte imaginaria.`,
      r`El producto de un complejo por su conjugado es siempre un número real: $(a + bi)(a - bi) = a^2 + b^2$.`,
    ],
    solution: [
      step(
        r`Para hallar el conjugado, cambia el signo de la parte imaginaria y deja igual la parte real.`,
        r`\bar{z} = ${zc.latex()}`,
        { prompt: r`¿Cuál es la parte imaginaria de $\bar{z}$?`, answer: ans.frac(zc.im) },
      ),
      step(
        r`Multiplica $z$ por $\bar{z}$. Los términos con $i$ se cancelan y queda $a^2 + b^2$ (no hace falta distribuir).`,
        r`z\,\bar{z} = ${showSum}`,
      ),
      step(r`Calcula las potencias y suma.`, r`z\,\bar{z} = ${fmt.num(z.re.mul(z.re))} + ${fmt.num(z.im.mul(z.im))} = ${fmt.num(n2)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: módulo                                                         */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number][] = [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [7, 24], [12, 16], [9, 40]];

function modulo(rng: Rng, level: Level): Problem {
  let z: Cx;
  if (level === 1) {
    const [p, q] = rng.pick(TRIPLES.slice(0, 5));
    const [a, b] = rng.bool() ? [p, q] : [q, p];
    z = Cx.of(a * rng.sign(), b * rng.sign());
  } else if (level === 2) {
    let a = 2;
    let b = 3;
    for (let i = 0; i < 100; i++) {
      a = nz(rng, 9);
      b = nz(rng, 9);
      const s = simplifySqrt(a * a + b * b);
      if (s.radicand !== 1 && Math.abs(a) !== Math.abs(b)) break;
    }
    z = Cx.of(a, b);
  } else {
    let z3 = Cx.of(1, 1);
    for (let i = 0; i < 100; i++) {
      const d = rng.pick([2, 3, 4, 5, 6]);
      z3 = Cx.of(Frac.of(nz(rng, 9), d), Frac.of(nz(rng, 9), d));
      if (!z3.re.isInt() || !z3.im.isInt()) break;
    }
    z = z3;
  }
  const n2 = z.norm2();
  const res = sqrtAnswer(n2);
  const m = Math.ceil(Math.max(Math.abs(num(z.re)), Math.abs(num(z.im)))) + 1;

  return {
    variant: 'modulo',
    statement: r`Calcula el módulo de $z = ${z.latex()}$. Si no es un entero o una fracción, déjalo con radical simplificado.`,
    figure: plane({
      x: [-m, m],
      y: [-m, m],
      points: [{ x: num(z.re), y: num(z.im), color: 'azul', label: r`z` }],
      segments: [{ from: [0, 0], to: [num(z.re), num(z.im)], color: 'azul' }],
      alt: `Plano complejo con el punto z marcado y un segmento que lo une con el origen.`,
    }),
    answer: res.answer,
    answerLatex: res.tex,
    oracle: { kind: 'value', expr: `sqrt((${z.re.toExpr()})^2 + (${z.im.toExpr()})^2)` },
    seconds: level === 3 ? 100 : 60,
    hints: [
      r`El módulo es la distancia del punto al origen: $|a + bi| = \sqrt{a^2 + b^2}$.`,
      r`Usa solo los números $a$ y $b$ (sin la $i$) dentro de la raíz.`,
    ],
    solution: [
      step(
        r`El módulo es la longitud del segmento desde el origen hasta $z$; por el teorema de Pitágoras, $|z| = \sqrt{a^2 + b^2}$, donde $a$ y $b$ son las partes real e imaginaria (sin la $i$).`,
        r`|z| = \sqrt{${sq(z.re)} + ${sq(z.im)}}`,
      ),
      step(
        r`Calcula las potencias y suma lo que queda dentro de la raíz.`,
        r`|z| = \sqrt{${fmt.num(z.re.mul(z.re))} + ${fmt.num(z.im.mul(z.im))}} = \sqrt{${fmt.num(n2)}}`,
        { prompt: r`¿Cuánto vale $a^2 + b^2$?`, answer: ans.frac(n2) },
      ),
      step(r`Simplifica la raíz.`, r`|z| = ${res.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  División                                                                   */
/* -------------------------------------------------------------------------- */

/** Pasos para z / w con el conjugado del denominador (partes enteras). */
function divSteps(z: Cx, w: Cx): SolutionStep[] {
  const wc = w.conj();
  const N = w.norm2();
  const [c, d] = [num(w.re), num(w.im)];
  const prod = z.mul(wc);
  const res = z.div(w);
  const zTex = z.im.isZero() ? z.latex() : z.paren();
  const denMath =
    c === 0
      ? r`${w.paren()}${wc.paren()} = ${-d * d}\,i^{2} = ${num(N)}`
      : r`${w.paren()}${wc.paren()} = ${fmt.paren(c)}^{2} + ${fmt.paren(d)}^{2} = ${c * c} + ${d * d} = ${num(N)}`;
  return [
    step(
      r`Multiplica el numerador y el denominador por el **conjugado del denominador**, $${wc.latex()}$. No cambia el valor (es multiplicar por $1$) y el denominador se volverá un número real.`,
      r`\frac{${z.latex()}}{${w.latex()}} = \frac{${zTex}\cdot ${wc.paren()}}{${w.paren()}\cdot ${wc.paren()}}`,
    ),
    step(
      r`Calcula el denominador: un complejo por su conjugado da $c^2 + d^2$, un número real.`,
      denMath,
      { prompt: r`¿Cuánto vale el denominador $${w.paren()}${wc.paren()}$?`, answer: ans.num(num(N)) },
    ),
    ...mulSteps(z, wc, r`Calcula el numerador. `),
    step(
      r`Divide la parte real y la parte imaginaria del numerador entre el denominador $${num(N)}$, y simplifica cada fracción.`,
      r`\frac{${prod.latex()}}{${num(N)}} = ${res.latex()}`,
    ),
  ];
}

function division(rng: Rng, level: Level): Problem {
  let z = Cx.of(1, 1);
  let w = Cx.of(1, 1);
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      w = Cx.of(nz(rng, 3), nz(rng, 3));
      const q = Cx.of(nz(rng, 3), nz(rng, 3));
      z = q.mul(w);
      break;
    }
    const lz = level === 2 ? 7 : 9;
    const lw = level === 2 ? 5 : 8;
    z = Cx.of(nz(rng, lz), nz(rng, lz));
    w = Cx.of(nz(rng, lw), nz(rng, lw));
    const res = z.div(w);
    const N = num(w.norm2());
    if (res.re.isInt() && res.im.isInt()) continue;
    if (level === 2 && N > 40) continue;
    if (level === 3 && N < 20) continue;
    break;
  }
  const res = z.div(w);
  return {
    variant: 'division',
    statement: r`Calcula $\dfrac{${z.latex()}}{${w.latex()}}$ y escribe el resultado en la forma $a + bi$, con las fracciones simplificadas.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: level === 1 ? 70 : level === 2 ? 120 : 160,
    hints: [
      r`Multiplica arriba y abajo por el conjugado del denominador: si el denominador es $c + di$, multiplica por $c - di$.`,
      r`El denominador queda $c^2 + d^2$. Después divide por separado la parte real y la imaginaria.`,
    ],
    solution: divSteps(z, w),
  };
}

function inverso(rng: Rng, level: Level): Problem {
  let z = Cx.of(1, 0);
  let w = Cx.of(1, 1);
  if (level === 1) {
    const [c, d] = rng.pick<[number, number]>([[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [1, 3]]);
    w = Cx.of(c * rng.sign(), d * rng.sign());
    const N = c * c + d * d;
    z = Cx.of(N * rng.int(1, 3) * rng.sign(), 0);
  } else if (level === 2) {
    for (let i = 0; i < 100; i++) {
      w = Cx.of(nz(rng, 5), nz(rng, 5));
      z = Cx.of(nz(rng, 12), 0);
      const res = z.div(w);
      if (!res.re.isInt() || !res.im.isInt()) break;
    }
  } else {
    const d = rng.intNZ(-7, 7, [1, -1]);
    w = Cx.of(0, d);
    z = Cx.of(nz(rng, 9), nz(rng, 9));
  }
  const res = z.div(w);
  const top = z.latex();
  return {
    variant: 'denominador-especial',
    statement: r`Calcula $\dfrac{${top}}{${w.latex()}}$ y escribe el resultado en la forma $a + bi$, con las fracciones simplificadas.`,
    answer: res.answer(),
    answerLatex: res.latex(),
    seconds: level === 1 ? 60 : level === 2 ? 100 : 100,
    hints: [
      level === 3
        ? r`El denominador es imaginario puro: su conjugado es el mismo número con el signo contrario.`
        : r`El numerador es un número real. Aun así, multiplica arriba y abajo por el conjugado del denominador.`,
      r`Recuerda que $(c + di)(c - di) = c^2 + d^2$.`,
    ],
    solution: divSteps(z, w),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/conjugado-division',

  lesson: {
    intro: r`El **conjugado** de $a + bi$ es $a - bi$: el reflejo del número respecto al eje real. Al multiplicar un complejo por su conjugado se obtiene un número real, $a^2 + b^2$, y su raíz es el **módulo** $|z|$, la distancia de $z$ al origen. Esa propiedad permite dividir complejos: se multiplica arriba y abajo por el conjugado del denominador para dejarlo real.`,

    visual: {
      text: r`En la primera figura, \azul{$z = 3 + 4i$} y su conjugado \rojo{$\bar{z} = 3 - 4i$} son reflejos uno del otro respecto al eje horizontal: misma parte real, parte imaginaria con signo contrario. El segmento \verde{verde} desde el origen hasta $z$ mide el módulo. Es la hipotenusa de un triángulo de catetos $3$ y $4$:

$$|z| = \sqrt{3^2 + 4^2} = \verde{5}$$

En la tabla de la segunda figura se divide $\dfrac{2 + i}{1 - i}$: se multiplica numerador y denominador por el conjugado \rojo{$1 + i$}. El denominador pasa a ser el número real $2$, y solo queda dividir la parte real y la imaginaria del numerador entre ese número.`,
      figures: [
        {
          figure: plane({
            x: [-1, 6],
            y: [-5.5, 5.5],
            points: [
              { x: 3, y: 4, color: 'azul', label: r`z = 3 + 4i` },
              { x: 3, y: -4, color: 'rojo', label: r`\bar{z} = 3 - 4i` },
            ],
            segments: [
              { from: [0, 0], to: [3, 4], color: 'verde', label: r`|z| = 5` },
              { from: [0, 0], to: [3, -4], color: 'verde', dashed: true },
              { from: [3, 4], to: [3, -4], color: 'gris', dashed: true },
            ],
            alt: `Plano complejo: el punto azul tres coma cuatro y el punto rojo tres coma menos cuatro, simétricos respecto al eje horizontal, cada uno unido al origen por un segmento verde de longitud cinco.`,
          }),
          caption: r`El conjugado es el reflejo respecto al eje real; ambos tienen el mismo módulo, $5$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Numerador`, r`Denominador`],
            rows: [
              [r`Original`, r`$2 + i$`, r`$1 - i$`],
              [r`Multiplica por \rojo{$1 + i$}`, r`$(2 + i)(1 + i) = 1 + 3i$`, r`$(1 - i)(1 + i) = 2$`],
              [r`Divide`, r`$\dfrac{1 + 3i}{2}$`, r`$= \dfrac{1}{2} + \dfrac{3}{2}\,i$`],
            ],
            alt: 'Tabla con los pasos de dividir dos más i entre uno menos i: se multiplica por uno más i, el denominador queda dos y el resultado es un medio más tres medios de i.',
          }),
          caption: r`Multiplicar por el conjugado vuelve real el denominador.`,
        },
      ],
    },

    auditory: {
      script:
        'Todo número complejo tiene un gemelo especial, su conjugado. Se forma cambiando solo el signo de la parte imaginaria. El conjugado de tres más cuatro i es tres menos cuatro i. ' +
        'Lo curioso es que, al multiplicar un complejo por su conjugado, desaparecen las i y queda un número real: la parte real al cuadrado más la parte imaginaria al cuadrado. Con tres y cuatro, nueve más dieciséis, veinticinco. ' +
        'La raíz cuadrada de ese número es el módulo, que mide qué tan lejos está el complejo del origen. Aquí, la raíz de veinticinco es cinco. ' +
        'Esa propiedad sirve para dividir. Si el denominador tiene i, multiplicas el numerador y el denominador por el conjugado del denominador. Es como multiplicar por uno, así que no cambia el valor. ' +
        'El denominador se vuelve un número real y ya solo queda repartirlo entre la parte real y la parte imaginaria del numerador. ' +
        'Dos pasos para recordar: conjugado abajo y arriba, y simplificar al final.',
      mnemonic: 'Para dividir: el conjugado del denominador va arriba y abajo.',
      selfTalk: '¿Por qué multiplicar numerador y denominador por el mismo número no cambia el resultado, y qué ganamos al elegir justo el conjugado?',
    },

    reading: {
      text: r`**Definiciones.** Para $z = a + bi$ con $a, b \in \R$:

- **Conjugado:** $\bar{z} = a - bi$.
- **Módulo:** $|z| = \sqrt{a^2 + b^2}$, la distancia de $z$ al origen en el plano complejo.

**Propiedad fundamental.**
$$z\,\bar{z} = (a + bi)(a - bi) = a^2 + b^2 = |z|^2 \in \R.$$

**División.** Si $w = c + di \neq 0$, se multiplica numerador y denominador por $\bar{w}$:
$$\frac{a + bi}{c + di} = \frac{(a + bi)(c - di)}{(c + di)(c - di)} = \frac{(ac + bd) + (bc - ad)\,i}{c^2 + d^2}.$$

**Procedimiento.**

1. Escribe el conjugado del denominador.
2. Multiplica numerador y denominador por ese conjugado.
3. Calcula el denominador: $c^2 + d^2$ (un número real).
4. Calcula el numerador y sustituye $i^2 = -1$.
5. Divide la parte real y la imaginaria entre el denominador y simplifica; escribe $a + bi$.

**Notas.**

- No se puede dividir entre el complejo cero.
- Dentro de la raíz del módulo van $a$ y $b$ **sin** la $i$.
- Si el numerador es real, $\dfrac{k}{c + di} = \dfrac{k(c - di)}{c^2 + d^2}$. Si el denominador es $di$, su conjugado es $-di$.`,
      terms: [
        { term: 'Conjugado', def: r`El complejo $\bar{z} = a - bi$ que se obtiene de $z = a + bi$ cambiando el signo de la parte imaginaria.` },
        { term: 'Módulo', def: r`Número real no negativo $|z| = \sqrt{a^2 + b^2}$: la distancia de $z$ al origen.` },
        { term: 'Racionalizar el denominador complejo', def: r`Multiplicar por el conjugado del denominador para dejarlo real.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ para colocar $z = a + bi$. Antes de mover, **predice** dónde quedará el conjugado y comprueba. Luego busca tres números distintos con módulo exactamente $5$ (pista: $3$ y $4$ ya funcionan; prueba también con $a = 0$) y verifica en la lectura de $z\bar{z}$ que sale $25$. Por último, elige $z = 1 + i$: ¿cuánto vale $z\bar{z}$? ¿Y el módulo? Compara con la distancia que ves en la figura.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -6, max: 6, step: 1, value: 3 },
          { name: 'b', label: 'b', min: -6, max: 6, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          xLabel: 'Re',
          yLabel: 'Im',
          points: [
            { x: 'a', y: 'b', color: 'azul', label: r`z` },
            { x: 'a', y: '-b', color: 'rojo', label: r`\bar{z}` },
          ],
          segments: [
            { from: [0, 0], to: ['a', 'b'], color: 'verde' },
            { from: [0, 0], to: ['a', '-b'], color: 'verde', dashed: true },
            { from: ['a', 'b'], to: ['a', '-b'], color: 'gris', dashed: true },
          ],
          alt: `Plano complejo con el punto azul z, su reflejo rojo respecto al eje horizontal y los segmentos verdes que miden el módulo.`,
        }),
        readouts: [
          { label: r`Módulo $|z|$`, expr: 'sqrt(a^2 + b^2)', decimals: 2 },
          { label: r`Producto $z\bar{z} = a^2 + b^2$`, expr: 'a^2 + b^2', decimals: 0 },
        ],
        prompt: r`El punto \azul{azul} es $z$ y el \rojo{rojo} es $\bar{z}$. Observa que los segmentos \verde{verdes} miden lo mismo: $z$ y $\bar{z}$ tienen el mismo módulo.`,
      },
    },

    formulas: [
      r`\overline{a + bi} = a - bi`,
      r`(a + bi)(a - bi) = a^2 + b^2`,
      r`|a + bi| = \sqrt{a^2 + b^2}`,
      r`\frac{a + bi}{c + di} = \frac{(a + bi)(c - di)}{c^2 + d^2}`,
    ],

    mistakes: [
      {
        wrong: r`El conjugado de $3 + 4i$ es $-3 - 4i$`,
        right: r`El conjugado de $3 + 4i$ es $3 - 4i$`,
        why: r`Solo cambia el signo de la parte imaginaria. La parte real se queda igual: el conjugado es el reflejo respecto al eje horizontal, no respecto al origen.`,
      },
      {
        wrong: r`$|3 + 4i| = \sqrt{3^2 + (4i)^2} = \sqrt{9 - 16}$`,
        right: r`$|3 + 4i| = \sqrt{3^2 + 4^2} = 5$`,
        why: r`En el módulo se elevan al cuadrado los números $a$ y $b$, sin la $i$. Con $(4i)^2$ aparecería $i^2 = -1$ y la raíz quedaría negativa.`,
      },
      {
        wrong: r`$\dfrac{1 + 2i}{3 - i} = \dfrac{1 + 2i}{(3 - i)(3 + i)}$`,
        right: r`$\dfrac{1 + 2i}{3 - i} = \dfrac{(1 + 2i)(3 + i)}{(3 - i)(3 + i)}$`,
        why: r`Hay que multiplicar el numerador **y** el denominador por el conjugado. Si solo multiplicas abajo, cambias el valor de la fracción.`,
      },
    ],

    realWorld: r`En ingeniería eléctrica, dividir complejos permite calcular la corriente a partir de la tensión y la impedancia de un circuito, y el módulo da la amplitud de la señal.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['conjugado-producto', 'modulo', 'division', 'denominador-especial'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'modulo':
        return modulo(rng, level);
      case 'division':
        return division(rng, level);
      case 'denominador-especial':
        return inverso(rng, level);
      default:
        return conjugadoProducto(rng, level);
    }
  },
});

