/**
 * Expresiones racionales — fracciones compuestas.
 * Método: multiplicar numerador y denominador por el MCD de las fracciones pequeñas.
 */
import { defineTopic, r, ans, step, gcd, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  type Prod,
  FORMAT_NOTE,
  distinctLins,
  factorPoly,
  fractionAnswer,
  fractionOracles,
  fracTex,
  isReduced,
  lcmProd,
  missingProd,
  prod,
  prodExpr,
  prodPoly,
  prodTex,
} from './_racionales-alg';

const VARIANTS = ['monomios', 'cuadrados', 'denominador-lineal', 'diferencia-sobre-x'] as const;
type Variant = (typeof VARIANTS)[number];

interface T {
  N: Poly;
  D: Prod;
  s: 1 | -1;
}

interface Compound {
  top: T[];
  bottom: T[];
}

const X: Lin = { a: 1, b: 0 };
const ONE: Prod = prod(1);
const num = (v: number): Poly => Poly.constant(v);
const xPow = (e: number, k = 1): Prod => prod(k, Array(e).fill(X));
const isPlain = (t: T): boolean => t.D.k === 1 && t.D.fs.length === 0;

/* -------------------------------------------------------------------------- */
/*  Presentación                                                               */
/* -------------------------------------------------------------------------- */

function termTex(t: T): string {
  return isPlain(t) ? t.N.toLatex('x') : fracTex(t.N.toLatex('x'), prodTex(t.D));
}

function sumTex(ts: T[]): string {
  return ts
    .map((t, i) => {
      const body = termTex(t);
      if (i === 0) return t.s === 1 ? body : `-${isPlain(t) && t.N.degree > 0 && t.N.toLatex().includes(' ') ? `(${body})` : body}`;
      return `${t.s === 1 ? '+' : '-'} ${body}`;
    })
    .join(' ');
}

function sumExpr(ts: T[]): string {
  return ts.map((t, i) => `${i === 0 ? (t.s === 1 ? '' : '-') : t.s === 1 ? '+' : '-'}((${t.N.toExpr('x')})/(${prodExpr(t.D)}))`).join('');
}

const big = (top: string, bottom: string): string => r`\dfrac{${top}}{${bottom}}`;

/** Término multiplicado por el MCD, mostrado como producto antes de simplificar. */
function distributed(ts: T[], L: Prod): string {
  return ts
    .map((t, i) => {
      const m = missingProd(L, t.D);
      const nTex = t.N.degree === 0 ? `${t.N.coef(0).toNumber()}` : t.N.equals(Poly.of(1, 0)) ? 'x' : `(${t.N.toLatex('x')})`;
      const single = m.k === 1 && m.fs.length === 1 && !(m.fs[0].a === 1 && m.fs[0].b === 0);
      const mTex = m.k === 1 && m.fs.length === 0 ? '' : ` \\cdot ${single ? `(${prodTex(m)})` : prodTex(m)}`;
      const body = `${nTex}${mTex}`;
      return i === 0 ? (t.s === 1 ? body : `-${body}`) : `${t.s === 1 ? '+' : '-'} ${body}`;
    })
    .join(' ');
}

/* -------------------------------------------------------------------------- */
/*  Construcción de los casos                                                  */
/* -------------------------------------------------------------------------- */

function linNum(rng: Rng, bMax: number): Poly {
  return Poly.of(1, rng.intNZ(-bMax, bMax));
}

function monomios(rng: Rng, level: Level): Compound {
  const sg = (): 1 | -1 => rng.sign();
  if (level === 1) {
    const top: T[] = [
      { N: num(rng.int(1, 5)), D: ONE, s: 1 },
      { N: num(rng.int(1, 6)), D: xPow(1), s: sg() },
    ];
    const bottom: T[] = rng.bool(0.3)
      ? [{ N: num(rng.int(2, 6)), D: ONE, s: 1 }]
      : [
          { N: num(rng.int(1, 5)), D: ONE, s: 1 },
          { N: num(rng.int(1, 6)), D: xPow(1), s: sg() },
        ];
    return { top: rng.bool(0.5) ? top : [top[1], { ...top[0], s: top[0].s }], bottom };
  }
  const pairs: [number, number][] = [[1, 1], [1, 2], [2, 1], [2, 2]];
  const [e1, e2] = rng.pick(pairs);
  if (level === 2) {
    const n1 = rng.bool(0.3) ? linNum(rng, 5) : num(rng.int(1, 6));
    return {
      top: [
        { N: n1, D: xPow(e1), s: 1 },
        { N: num(rng.int(1, 5)), D: ONE, s: sg() },
      ],
      bottom: [
        { N: num(rng.int(1, 6)), D: xPow(e2), s: 1 },
        { N: num(rng.int(1, 5)), D: ONE, s: sg() },
      ],
    };
  }
  const k1 = rng.pick([1, 2, 3, 4]);
  const k2 = rng.pick([1, 2, 3, 4]);
  // Cada fracción pequeña debe venir ya simplificada: el numerador constante no comparte factor con el coeficiente del denominador.
  const coprime = (hi: number, k: number): Poly => {
    for (let i = 0; i < 100; i++) {
      const c = rng.int(1, hi);
      if (gcd(c, k) === 1) return num(c);
    }
    return num(1);
  };
  const k3 = k1 === 1 && rng.bool() ? 1 : rng.pick([2, 3, 4]);
  return {
    top: [
      { N: rng.bool(0.4) ? linNum(rng, 4) : coprime(5, k1), D: xPow(e1, k1), s: 1 },
      { N: coprime(4, k3), D: k3 === 1 ? ONE : prod(k3), s: sg() },
    ],
    bottom: [
      { N: coprime(5, k2), D: xPow(e2, k2), s: 1 },
      { N: num(rng.int(1, 4)), D: ONE, s: sg() },
    ],
  };
}

function cuadrados(rng: Rng, level: Level): Compound {
  const form = rng.pick(level === 2 ? ['F1', 'F2', 'F3'] : ['F1', 'F2', 'F3', 'F4']);
  const a = level === 2 ? rng.int(2, 6) : rng.int(2, 9);
  const x1 = xPow(1);
  const x2 = xPow(2);
  if (form === 'F1') {
    const sgn: 1 | -1 = rng.sign();
    return {
      top: [{ N: num(1), D: ONE, s: 1 }, { N: num(a), D: x1, s: sgn }],
      bottom: [{ N: num(1), D: ONE, s: 1 }, { N: num(a * a), D: x2, s: -1 }],
    };
  }
  if (form === 'F2') {
    return {
      top: [{ N: num(1), D: x1, s: 1 }, { N: num(1), D: prod(a), s: -1 }],
      bottom: [{ N: num(1), D: x2, s: 1 }, { N: num(1), D: prod(a * a), s: -1 }],
    };
  }
  if (form === 'F3') {
    return {
      top: [{ N: num(1), D: prod(a), s: 1 }, { N: num(1), D: x1, s: -1 }],
      bottom: [{ N: num(1), D: prod(a * a), s: 1 }, { N: num(1), D: x2, s: -1 }],
    };
  }
  return {
    top: [{ N: Poly.of(1, 0), D: prod(a), s: 1 }, { N: num(a), D: x1, s: 1 }],
    bottom: [{ N: num(1), D: prod(a), s: 1 }, { N: num(1), D: x1, s: 1 }],
  };
}

function denominadorLineal(rng: Rng, level: Level): Compound {
  if (level <= 2) {
    const [f] = distinctLins(rng, 1, { aMax: 1, bMax: 5 });
    const F = prod(1, [f]);
    const xN = Poly.of(1, 0);
    const n1 = level === 2 && rng.bool(0.6) ? xN : num(rng.int(1, 5));
    const n2 = level === 2 && rng.bool(0.5) ? num(rng.int(1, 5)) : num(rng.int(1, 5));
    const top: T[] = [{ N: n1, D: F, s: 1 }, { N: num(rng.int(1, 4)), D: ONE, s: rng.sign() }];
    const bottom: T[] =
      level === 1 && rng.bool(0.3)
        ? [{ N: num(rng.int(2, 5)), D: ONE, s: 1 }]
        : [{ N: n2, D: F, s: 1 }, { N: num(rng.int(1, 4)), D: ONE, s: rng.sign() }];
    return { top, bottom };
  }
  const [f1, f2] = distinctLins(rng, 2, { aMax: 2, bMax: 5 });
  const n = (): number => rng.int(1, 3);
  return {
    top: [{ N: num(n()), D: prod(1, [f1]), s: 1 }, { N: num(n()), D: prod(1, [f2]), s: rng.sign() }],
    bottom: [{ N: num(n()), D: prod(1, [f1]), s: 1 }, { N: num(n()), D: prod(1, [f2]), s: rng.sign() }],
  };
}

function diferenciaSobreX(rng: Rng, level: Level): Compound {
  const a = rng.int(2, level === 2 ? 7 : 9);
  const n = rng.int(1, level === 2 ? 2 : 4);
  if (rng.bool(0.4)) {
    // n/x - n/(x + a), dividido entre a
    return {
      top: [{ N: num(n), D: xPow(1), s: 1 }, { N: num(n), D: prod(1, [{ a: 1, b: a }]), s: -1 }],
      bottom: [{ N: num(a), D: ONE, s: 1 }],
    };
  }
  const sgn: 1 | -1 = level === 3 ? rng.sign() : 1;
  // n/(x + s·a) - n/(s·a), dividido entre x
  return {
    top: [{ N: num(n), D: prod(1, [{ a: 1, b: sgn * a }]), s: 1 }, { N: num(n), D: prod(a), s: sgn === 1 ? -1 : 1 }],
    bottom: [{ N: Poly.of(1, 0), D: ONE, s: 1 }],
  };
}

/* -------------------------------------------------------------------------- */
/*  Resolución                                                                 */
/* -------------------------------------------------------------------------- */

function combine(ts: T[], L: Prod): Poly {
  let p = Poly.constant(0);
  for (const t of ts) p = p.add(t.N.mul(prodPoly(missingProd(L, t.D))).scale(t.s));
  return p;
}

function solve(level: Level, variant: Variant, c: Compound): Problem | null {
  const all = [...c.top, ...c.bottom].filter((t) => !isPlain(t)).map((t) => t.D);
  const L = lcmProd(all);
  const topP = combine(c.top, L);
  const botP = combine(c.bottom, L);
  if (topP.isZero() || botP.isZero()) return null;
  const fa = fractionAnswer(topP, botP);
  if (Math.max(fa.n.degree, fa.d.degree) > 3) return null;
  // Sin resultados degenerados: ni «algo sobre 1» ni un número sobre un número.
  if (fa.d.degree === 0 && Math.abs(fa.d.coef(0).toNumber()) === 1) return null;
  if (fa.n.degree === 0 && fa.d.degree === 0) return null;
  if ([...fa.n.coefNums(), ...fa.d.coefNums()].some((v) => Math.abs(v) > 80)) return null;
  const reduced = isReduced(topP, botP);

  const topTex = sumTex(c.top);
  const botTex = sumTex(c.bottom);
  const orig = `(${sumExpr(c.top)})/(${sumExpr(c.bottom)})`;
  const Ltex = prodTex(L);
  const wrap = (ts: T[], s: string): string => (ts.length === 1 ? s : r`\left(${s}\right)`);

  const steps: SolutionStep[] = [];
  steps.push(
    step(
      r`Localiza las fracciones pequeñas (las de dentro del numerador y del denominador) y halla el **mínimo común denominador** (MCD) de todos sus denominadores.`,
      r`\text{MCD} = ${Ltex}`,
      { prompt: r`Escribe el MCD de todas las fracciones pequeñas.`, answer: ans.expr(prodExpr(L)) },
    ),
    step(
      r`Multiplica el numerador y el denominador de la fracción grande por \verde{ese MCD}. El valor no cambia, porque es como multiplicar por $\frac{\text{MCD}}{\text{MCD}} = 1$.`,
      big(r`\verde{${Ltex}} \cdot ${wrap(c.top, topTex)}`, r`\verde{${Ltex}} \cdot ${wrap(c.bottom, botTex)}`),
    ),
    step(
      r`Distribuye el MCD en cada término: cada fracción pequeña pierde su denominador y las demás se multiplican por el MCD. Después desarrolla y reduce.`,
      r`${big(distributed(c.top, L), distributed(c.bottom, L))} = ${big(topP.toLatex('x'), botP.toLatex('x'))}`,
      { prompt: r`Al multiplicar por el MCD y desarrollar, ¿qué queda en el numerador de la fracción grande?`, answer: ans.expr(topP.toExpr('x'), { form: 'expanded' }) },
    ),
  );
  if (!reduced) {
    steps.push(
      step(
        r`Factoriza el numerador y el denominador y cancela los factores comunes (y reduce los números).`,
        r`${big(prodTex(factorPoly(topP)), prodTex(factorPoly(botP)))} = ${fa.latex}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Revisa si hay factores comunes: no los hay, así que esta ya es la expresión simplificada.`,
        fa.latex,
      ),
    );
  }

  return {
    variant,
    statement: r`Simplifica la fracción compuesta $${big(topTex, botTex)}$. ${FORMAT_NOTE}`,
    answer: fa.answer,
    answerLatex: fa.latex,
    oracle: fractionOracles(orig, fa.nExpr, fa.dExpr),
    seconds: 80 + 35 * (level - 1),
    hints: [
      r`Multiplica arriba y abajo por el MCD de todas las fracciones pequeñas: así desaparecen las fracciones internas.`,
      r`Recuerda multiplicar **todos** los términos, también los que no son fracciones. Al final, factoriza y cancela.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'racionales-alg/fracciones-compuestas',

  lesson: {
    intro: r`Una **fracción compuesta** tiene fracciones en el numerador, en el denominador o en ambos. Para simplificarla se multiplican el numerador y el denominador de la fracción grande por el **mínimo común denominador** de todas las fracciones pequeñas: así desaparecen las fracciones internas sin cambiar el valor, y queda una expresión racional común que se factoriza y se simplifica.`,

    visual: {
      text: r`Mira el ejemplo $\dfrac{1 + \frac{1}{x}}{1 - \frac{1}{x^2}}$. Las fracciones pequeñas tienen denominadores $x$ y $x^2$, así que el MCD es \verde{$x^2$}. Multiplicar arriba y abajo por \verde{$x^2$} hace que cada fracción pequeña pierda su denominador: $\verde{x^2} \cdot 1 = x^2$, $\verde{x^2} \cdot \frac{1}{x} = x$ y $\verde{x^2} \cdot \frac{1}{x^2} = 1$. Luego se factoriza y se cancela el factor \naranja{$(x+1)$}.

La gráfica muestra el resultado: la curva \azul{azul} es $\frac{x}{x-1}$. Los huecos \rojo{rojos} en $x = 0$ y $x = -1$ y la asíntota en $x = 1$ marcan los valores donde la expresión original no existe.`,
      figures: [
        {
          figure: table({
            headers: ['Paso', 'Expresión'],
            rows: [
              ['Original', r`$\dfrac{1 + \frac{1}{x}}{1 - \frac{1}{x^2}}$`],
              ['Multiplica por el MCD', r`$\dfrac{\verde{x^2}\left(1 + \frac{1}{x}\right)}{\verde{x^2}\left(1 - \frac{1}{x^2}\right)}$`],
              ['Distribuye', r`$\dfrac{x^2 + x}{x^2 - 1}$`],
              ['Factoriza y cancela', r`$\dfrac{x\naranja{(x+1)}}{(x-1)\naranja{(x+1)}} = \dfrac{x}{x-1}$`],
            ],
            alt: 'Tabla con los pasos del ejemplo: la fracción compuesta original, la multiplicación por el MCD en verde, el resultado de distribuir, y la factorización con el factor repetido en naranja que se cancela.',
          }),
          caption: r`El MCD \verde{$x^2$} elimina las fracciones pequeñas; el factor \naranja{$(x+1)$} se cancela.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-6, 6],
            fns: [{ expr: 'x/(x-1)', color: 'azul' }],
            vlines: [{ at: 1, color: 'rojo', dashed: true, label: r`x = 1` }],
            points: [
              { x: 0, y: 0, open: true, color: 'rojo', label: r`(0, 0)` },
              { x: -1, y: '1/2', open: true, color: 'rojo', label: r`\left(-1, \tfrac{1}{2}\right)` },
            ],
            alt: 'Gráfica azul de equis entre equis menos uno, con una asíntota vertical punteada roja en equis igual a uno y dos puntos huecos rojos en el origen y en menos uno, un medio.',
          }),
          caption: r`La fracción original solo existe si $x \neq 0$, $x \neq 1$ y $x \neq -1$; por eso hay \rojo{huecos} y una asíntota.`,
        },
      ],
    },

    auditory: {
      script:
        'Una fracción compuesta es una fracción que tiene otras fracciones dentro, ya sea arriba, abajo, o en los dos lugares. Parece enredada, pero hay una receta muy simple. ' +
        'Primero, mira solo las fracciones pequeñas y busca el mínimo común denominador de todas ellas. ' +
        'Segundo, multiplica el numerador y el denominador de la fracción grande por ese mismo mínimo común denominador. No cambia su valor, porque estás multiplicando por uno. ' +
        'Tercero, reparte esa multiplicación en cada término de arriba y de abajo. Cada fracción pequeña pierde su denominador, y los términos sueltos quedan multiplicados por el denominador común. Muchos estudiantes olvidan multiplicar también los términos que no son fracciones: no lo olvides. ' +
        'Cuarto, desarrolla, factoriza y cancela los factores repetidos. Con eso terminas.',
      mnemonic: 'Una fracción grande, un solo multiplicador: el MCD de las pequeñas, arriba y abajo.',
      selfTalk: 'Explica con tus palabras por qué multiplicar arriba y abajo por el MCD no cambia el valor de la fracción compuesta.',
    },

    reading: {
      text: r`**Definición.** Una *fracción compuesta* es un cociente $\dfrac{P}{Q}$ en el que $P$, $Q$ o ambos contienen expresiones racionales. Se simplifica llevándola a un cociente de polinomios.

**Procedimiento (método del MCD).**

1. Halla el mínimo común denominador $M$ de todas las fracciones pequeñas del numerador y del denominador.
2. Multiplica el numerador y el denominador de la fracción grande por $M$:
$$\dfrac{P}{Q} = \dfrac{M \cdot P}{M \cdot Q}.$$
3. Distribuye $M$ en cada término (también en los que no son fracciones) y simplifica: cada fracción pequeña queda sin denominador.
4. Desarrolla, factoriza numerador y denominador y cancela los factores comunes.

**Notas.**

- Otro método es simplificar primero el numerador a una sola fracción, el denominador a otra, y luego dividir (multiplicar por el recíproco). El resultado es el mismo.
- Los valores excluidos incluyen los que anulan los denominadores de las fracciones pequeñas y también los que anulan el denominador completo de la fracción grande.
- Al restar fracciones pequeñas, cuida el signo de todo el numerador que se resta.`,
      terms: [
        { term: 'Fracción compuesta', def: r`Cociente en el que el numerador, el denominador o ambos contienen fracciones.` },
        { term: 'MCD', def: r`Mínimo común denominador: la menor expresión que es múltiplo de todos los denominadores.` },
      ],
    },

    kinesthetic: {
      activity: r`La gráfica muestra $\dfrac{1 + \frac{a}{x}}{1 - \frac{a^2}{x^2}}$ ya simplificada: $\frac{x}{x - a}$. **Predice** primero qué se moverá al cambiar $a$. Luego mueve el deslizador y anota: 1) dónde queda la asíntota; 2) dónde queda el hueco rojo de la izquierda y su altura (mira la lectura); 3) qué se queda siempre igual. Con esos datos, escribe una regla: ¿qué factor se cancela y por qué el hueco está en $x = -a$?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 1, max: 6, step: 1, value: 2 }],
        graph: graph({
          x: [-9, 9],
          y: [-6, 6],
          fns: [{ expr: 'x/(x-a)', color: 'azul' }],
          vlines: [{ at: 'a', color: 'rojo', dashed: true }],
          points: [
            { x: 0, y: 0, open: true, color: 'rojo' },
            { x: '-a', y: '1/2', open: true, color: 'rojo' },
          ],
          alt: 'Gráfica azul de equis entre equis menos a con una asíntota vertical punteada roja en equis igual a a y dos puntos huecos rojos, uno en el origen y otro en equis igual a menos a, a altura un medio.',
        }),
        readouts: [
          { label: r`Asíntota en $x = a$`, expr: 'a', decimals: 0 },
          { label: r`Posición del hueco, $x = -a$`, expr: '-a', decimals: 0 },
          { label: r`Altura del hueco, $\frac{-a}{-a - a}$`, expr: '(-a)/(-a-a)', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es el resultado simplificado. Los huecos y la asíntota \rojo{rojos} son los valores donde la fracción compuesta original no existe.`,
      },
    },

    formulas: [
      r`\dfrac{P}{Q} = \dfrac{M \cdot P}{M \cdot Q}, \quad M = \text{MCD de las fracciones pequeñas}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{1 + \frac{1}{x}}{1 - \frac{1}{x^2}} \to \dfrac{1 + x}{x^2 - 1}$ (se olvidó multiplicar el $1$ del numerador por $x^2$)`,
        right: r`$\dfrac{x^2 \cdot 1 + x^2 \cdot \frac{1}{x}}{x^2 \cdot 1 - x^2 \cdot \frac{1}{x^2}} = \dfrac{x^2 + x}{x^2 - 1}$`,
        why: r`El MCD multiplica **todos** los términos, incluidos los que no son fracciones ($x^2 \cdot 1 = x^2$). Si no, cambias el valor de la expresión.`,
      },
      {
        wrong: r`$\dfrac{x^2 + x}{x^2 - 1} = \dfrac{x + 1}{x - 1}$`,
        right: r`$\dfrac{x(x+1)}{(x-1)(x+1)} = \dfrac{x}{x-1}$`,
        why: r`Se tachó una $x$ que es un sumando, no un factor. Primero factoriza y cancela solo factores completos.`,
      },
      {
        wrong: r`$\frac{1}{x+2} - \frac{1}{2} = \frac{2 - x + 2}{2(x+2)}$`,
        right: r`$\frac{2 - (x+2)}{2(x+2)} = \frac{-x}{2(x+2)}$`,
        why: r`El signo menos afecta a todo el numerador $x + 2$. Usa paréntesis al restar y distribuye el signo.`,
      },
    ],

    realWorld: r`Si recorres una distancia $d$ de ida con rapidez $a$ y de regreso con rapidez $b$, tu rapidez promedio es $\dfrac{2d}{\frac{d}{a} + \frac{d}{b}}$, una fracción compuesta que se simplifica a $\frac{2ab}{a + b}$. En cálculo, el cociente de diferencias de una función racional también es una fracción compuesta.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['monomios', 'denominador-lineal'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    const lv: Level = v === 'cuadrados' || v === 'diferencia-sobre-x' ? (Math.max(level, 2) as Level) : level;
    for (let i = 0; i < 100; i++) {
      let c: Compound;
      if (v === 'monomios') c = monomios(rng, lv);
      else if (v === 'cuadrados') c = cuadrados(rng, lv);
      else if (v === 'denominador-lineal') c = denominadorLineal(rng, lv);
      else c = diferenciaSobreX(rng, lv);
      const p = solve(level, v, c);
      if (p) return p;
    }
    throw new Error('fracciones-compuestas: no se generó un caso');
  },
});
