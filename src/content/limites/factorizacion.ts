/**
 * Límites indeterminados de la forma 0/0: factorizar y cancelar.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { limAns, limTex, substPoly } from './_limites-a';

const VARIANTS = ['trinomio', 'dos-factorizables', 'casos-especiales', 'cubico', 'incremento'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Solución común: sustituir → 0/0 → factorizar → cancelar → sustituir        */
/* -------------------------------------------------------------------------- */

interface Spec {
  a: number;
  /** N(x) = (x − a)·Qn(x) y D(x) = (x − a)·Qd(x). */
  Qn: Poly;
  Qd: Poly;
  howNum: string;
  howDen: string;
}

const isConst = (p: Poly): boolean => p.degree === 0;

/** `(x − a)` en LaTeX. */
const xa = (a: number): string => `(${fmt.linear(1, -a)})`;

/** Factor extra a la derecha o izquierda de (x − a): vacío si es 1. */
function withFactor(a: number, Q: Poly): string {
  if (isConst(Q)) {
    const c = Q.coef(0).toNumber();
    return c === 1 ? xa(a) : `${c}${xa(a)}`;
  }
  return `${xa(a)}(${Q.toLatex()})`;
}

/** `\frac{nv}{dv}` y su reducción, sin fracciones de denominador 1 ni pasos repetidos. */
function fracChain(nv: number, dv: number): string {
  if (dv === 1) return fmt.num(nv);
  const raw = r`\frac{${nv}}{${dv}}`;
  const reduced = fmt.frac(nv, dv);
  return raw === reduced ? raw : `${raw} = ${reduced}`;
}

function build(variant: Variant, rng: Rng, spec: Spec, seconds: number): Problem {
  void rng;
  const { a, Qn, Qd } = spec;
  const X = Poly.of(1, -a);
  const N = X.mul(Qn);
  const D = X.mul(Qd);
  const nv = Qn.eval(a);
  const dv = Qd.eval(a);
  const L = nv.div(dv);
  const NL = N.toLatex();
  const DL = D.toLatex();
  const frac = r`\frac{${NL}}{${DL}}`;
  const simple = isConst(Qd) && Qd.coef(0).equals(1);
  const cancelled = simple ? (Qn.coefs().filter((c) => !c.isZero()).length > 1 ? r`\left(${Qn.toLatex()}\right)` : Qn.toLatex()) : isConst(Qd) ? r`\frac{${Qn.toLatex()}}{${Qd.coef(0).toNumber()}}` : r`\frac{${Qn.toLatex()}}{${Qd.toLatex()}}`;

  const steps: SolutionStep[] = [
    step(
      r`Sustituye $x = ${a}$. Numerador y denominador valen $0$: es la forma indeterminada $\frac{0}{0}$, así que todavía no se puede concluir. Como los dos se anulan en $x = ${a}$, ambos tienen el factor $(${fmt.linear(1, -a)})$.`,
      r`\frac{${substPoly(N, a)}}{${substPoly(D, a)}} = \frac{0}{0}`,
    ),
    step(spec.howNum, r`${NL} = ${withFactor(a, Qn)}`, {
      prompt: r`Al factorizar el numerador, ¿cuál es el otro factor, además de $(${fmt.linear(1, -a)})$?`,
      answer: ans.expr(Qn.toExpr()),
    }),
  ];
  if (!simple) {
    steps.push(step(spec.howDen, r`${DL} = ${withFactor(a, Qd)}`));
  }
  steps.push(
    step(
      r`Cuando $x \to ${a}$ se tiene $x \neq ${a}$, así que $(${fmt.linear(1, -a)}) \neq 0$ y puedes cancelar el factor común. La nueva función coincide con la original en todos los puntos cercanos a $${a}$, salvo en $x = ${a}$ (que no importa para el límite).`,
      r`\lim_{x \to ${a}} ${frac} = \lim_{x \to ${a}} ${cancelled}`,
    ),
    step(
      r`Ahora sí se puede sustituir $x = ${a}$: el denominador ya no se anula.`,
      simple ? r`= ${substPoly(Qn, a)} = ${fmt.num(nv)}` : r`= \frac{${substPoly(Qn, a)}}{${substPoly(Qd, a)}} = ${fracChain(nv.toNumber(), dv.toNumber())}`,
    ),
  );
  return {
    variant,
    statement: r`Calcula $${limTex('x', a, frac)}$. Escribe el resultado como entero o fracción simplificada.`,
    answer: limAns(L),
    oracle: { kind: 'limit', f: `(${N.toExpr()})/(${D.toExpr()})`, at: a },
    seconds,
    hints: [
      r`Al sustituir $x = ${a}$ sale $\frac{0}{0}$. Eso significa que tanto el numerador como el denominador tienen el factor $(${fmt.linear(1, -a)})$: factoriza para hacerlo visible.`,
      r`Después de cancelar el factor común, vuelve a sustituir $x = ${a}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: numerador trinomio, denominador lineal                         */
/* -------------------------------------------------------------------------- */

function trinomio(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const a = level === 1 ? rng.int(1, 6) : rng.intNZ(-6, 6);
    const m = level === 1 ? 1 : rng.intNZ(-3, 3);
    const k = rng.intNZ(-6, 6);
    const d = level === 3 ? rng.int(2, 4) : 1;
    const top = m * a + k;
    if (top === 0) continue;
    const Qn = Poly.of(m, k);
    const Qd = Poly.constant(d);
    return build('trinomio', rng, {
      a, Qn, Qd,
      howNum: r`Factoriza el numerador. Como se anula en $x = ${a}$, uno de sus factores es $(${fmt.linear(1, -a)})$; el otro se encuentra dividiendo o factorizando el trinomio.`,
      howDen: r`En el denominador, saca factor común $${d}$: queda $${d}(${fmt.linear(1, -a)})$.`,
    }, level === 1 ? 60 : 90);
  }
  throw new Error('factorizacion: trinomio');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: numerador y denominador factorizables                          */
/* -------------------------------------------------------------------------- */

function dosFactorizables(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-5, 5);
    const m = level === 2 ? 1 : rng.intNZ(-3, 3);
    const k = rng.intNZ(-6, 6);
    const p = level === 2 ? 1 : rng.intNZ(-3, 3);
    const q = rng.intNZ(-6, 6);
    const top = m * a + k;
    const bot = p * a + q;
    if (top === 0 || bot === 0 || m * q === k * p) continue;
    if (level === 2 && k === q) continue;
    return build('dos-factorizables', rng, {
      a,
      Qn: Poly.of(m, k),
      Qd: Poly.of(p, q),
      howNum: r`Factoriza el numerador. Como se anula en $x = ${a}$, uno de sus factores es $(${fmt.linear(1, -a)})$.`,
      howDen: r`Factoriza también el denominador: se anula en $x = ${a}$, así que lleva el mismo factor $(${fmt.linear(1, -a)})$.`,
    }, level === 2 ? 90 : 120);
  }
  throw new Error('factorizacion: dos-factorizables');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: diferencias de cuadrados, de cubos y de potencias              */
/* -------------------------------------------------------------------------- */

function casosEspeciales(rng: Rng, level: Level): Problem {
  const pairs: [number, number][] = level === 1 ? [[2, 1]] : level === 2 ? [[2, 1], [3, 1]] : [[3, 2], [4, 2], [4, 1], [3, 1]];
  const [n, mm] = rng.pick(pairs);
  const aMax = n === 4 ? 3 : level === 1 ? 7 : 5;
  const a = rng.intNZ(-aMax, aMax);
  const N = Poly.monomial(1, n).sub(Poly.constant(a ** n));
  const D = Poly.monomial(1, mm).sub(Poly.constant(a ** mm));
  const X = Poly.of(1, -a);
  const Qn = N.divmod(X).q;
  const Qd = D.divmod(X).q;
  const nameNum = n === 2 ? 'diferencia de cuadrados' : n === 3 ? 'diferencia de cubos' : 'diferencia de potencias cuartas (que es diferencia de cuadrados dos veces)';
  const nameDen = mm === 1 ? '' : mm === 2 ? ' El denominador es una diferencia de cuadrados.' : '';
  return build('casos-especiales', rng, {
    a,
    Qn,
    Qd,
    howNum: r`Factoriza el numerador con el patrón de la ${nameNum}: $x^{${n}} - a^{${n}}$ siempre tiene el factor $(x - a)$, aquí con $a = ${a}$.${nameDen}`,
    howDen: r`Factoriza el denominador: ${mm === 2 ? 'diferencia de cuadrados' : 'tiene el factor $(x - a)$'}.`,
  }, level === 1 ? 50 : 90);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: numerador cúbico                                               */
/* -------------------------------------------------------------------------- */

function cubico(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-4, 4);
    const p = rng.int(-5, 5);
    const q = rng.int(-6, 6);
    const Qn = Poly.of(1, p, q);
    if (Qn.eval(a).isZero()) continue;
    let Qd = Poly.constant(1);
    if (level === 3) {
      const s = rng.intNZ(-5, 5, [a]);
      Qd = Poly.of(1, -s);
      if (Qn.eval(a).toNumber() === 0) continue;
    }
    const N = Poly.of(1, -a).mul(Qn);
    if (N.coefs().filter((c) => !c.isZero()).length < 3) continue;
    return build('cubico', rng, {
      a,
      Qn,
      Qd,
      howNum: r`El numerador es cúbico y se anula en $x = ${a}$, así que $(${fmt.linear(1, -a)})$ es factor. Divídelo entre $(${fmt.linear(1, -a)})$ (con división sintética o larga) para hallar el otro factor, que es cuadrático.`,
      howDen: r`El denominador se anula en $x = ${a}$: su otro factor es $(${Qd.toLatex()})$.`,
    }, 120);
  }
  throw new Error('factorizacion: cubico');
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: cociente incremental                                           */
/* -------------------------------------------------------------------------- */

function incremento(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const a = rng.intNZ(-3, 3);
    const P =
      level === 1
        ? Poly.of(rng.intNZ(-3, 3, [1]), 0, 0)
        : level === 2
          ? Poly.of(rng.intNZ(-3, 3), rng.int(-5, 5), rng.int(-4, 4))
          : Poly.of(rng.pick([1, -1, 2]), rng.intNZ(-3, 3), rng.int(-4, 4), rng.int(-3, 3));
    const Lf = P.deriv().eval(a);
    if (Lf.isZero() || Math.abs(Lf.toNumber()) > 40) continue;
    if (level === 1 && P.degree !== 2) continue;
    const Pa = P.compose(Poly.of(1, a)); // f(a + h) en la variable h
    const fa = P.eval(a);
    const num = Pa.sub(Poly.constant(fa)); // f(a + h) − f(a)
    const R = num.divmod(Poly.of(1, 0)).q; // (f(a + h) − f(a)) / h
    const L = R.eval(0);
    const plus = `${a} + h`;
    return {
      variant: 'incremento',
      statement: r`Sea $f(x) = ${P.toLatex()}$. Calcula $\lim_{h \to 0} \frac{f(${plus}) - f(${a})}{h}$. Escribe el resultado como número.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: `(${num.toExpr('h')})/h`, var: 'h', at: 0 },
      seconds: level === 1 ? 80 : 130,
      hints: [
        r`Si sustituyes $h = 0$ obtienes $\frac{0}{0}$. Desarrolla primero $f(${plus})$ reemplazando $x$ por $${plus}$ en $f$.`,
        r`Al restar $f(${a})$, desaparece el término sin $h$: todos los términos que quedan tienen el factor $h$, que podrás cancelar.`,
      ],
      solution: [
        step(
          r`Si sustituyes $h = 0$, el numerador $f(${plus}) - f(${a})$ vale $0$ y el denominador también: $\frac{0}{0}$. Hay que desarrollar el numerador y factorizar $h$.`,
          r`f(${a}) = ${fmt.num(fa)}`,
        ),
        step(
          r`Calcula $f(${plus})$: sustituye $x$ por $${plus}$ y desarrolla (los binomios al cuadrado o al cubo se expanden).`,
          r`f(${plus}) = ${Pa.toLatex('h')}`,
          { prompt: r`Desarrolla $f(${plus})$ en términos de $h$.`, answer: ans.expr(Pa.toExpr('h'), { form: 'expanded' }) },
        ),
        step(
          r`Resta $f(${a}) = ${fmt.num(fa)}$: el término sin $h$ se cancela.`,
          r`f(${plus}) - f(${a}) = ${num.toLatex('h')}`,
        ),
        step(
          r`Factoriza $h$ en el numerador y cancela con el denominador (con $h \neq 0$).`,
          r`\frac{${num.toLatex('h')}}{h} = \frac{h\left(${R.toLatex('h')}\right)}{h} = ${R.toLatex('h')}`,
          { prompt: r`¿Qué expresión queda después de cancelar $h$?`, answer: ans.expr(R.toExpr('h')) },
        ),
        step(r`Sustituye $h = 0$.`, r`\lim_{h \to 0} \left(${R.toLatex('h')}\right) = ${fmt.num(L)}`),
      ],
    };
  }
  throw new Error('factorizacion: incremento');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/factorizacion',

  lesson: {
    intro: r`Si al sustituir $x = a$ obtienes $\frac{0}{0}$, el límite todavía no está decidido: puede existir. En una fracción de polinomios, eso indica que numerador y denominador comparten el factor $(x - a)$. Lo factorizas, lo cancelas (es legítimo porque $x$ se acerca a $a$ sin ser $a$) y vuelves a sustituir.`,

    visual: {
      text: r`Mira la gráfica: la función $f(x) = \frac{x^2 - 4}{x - 2}$ tiene el \rojo{hueco} en $x = 2$ porque ahí no está definida, pero fuera de ese punto coincide exactamente con la recta \azul{$y = x + 2$}. Por eso su límite en $2$ es la altura del hueco: \verde{4}.

La tabla resume el método. Fíjate en el \rojo{factor común}, que es lo que hace que salga $\frac{0}{0}$: al factorizar, ese factor se ve y se cancela, y lo que queda se evalúa en $x = 2$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 6],
            y: [-2, 7],
            equalAspect: true,
            grid: true,
            fns: [{ expr: 'x + 2', color: 'azul' }],
            points: [{ x: 2, y: 4, color: 'rojo', open: true }],
            hlines: [{ at: 4, dashed: true, color: 'verde', label: r`4` }],
            vlines: [{ at: 2, dashed: true, color: 'rojo' }],
            alt: `Recta azul que sube con un hueco rojo en el punto dos coma cuatro, y una línea horizontal punteada verde a la altura cuatro.`,
          }),
          caption: r`La gráfica de $\frac{x^2 - 4}{x - 2}$ es la recta \azul{$y = x + 2$} con un \rojo{hueco} en $x = 2$. El límite es la altura del hueco: \verde{4}.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`Resultado`],
            rows: [
              [r`1`, r`Sustituir $x = 2$`, r`$\frac{0}{0}$: indeterminado`],
              [r`2`, r`Factorizar`, r`$\frac{\rojo{(x - 2)}(x + 2)}{\rojo{(x - 2)}}$`],
              [r`3`, r`Cancelar el \rojo{factor común}`, r`$x + 2$`],
              [r`4`, r`Sustituir $x = 2$`, r`$\verde{4}$`],
            ],
            alt: `Tabla con los cuatro pasos del método: sustituir, factorizar, cancelar y volver a sustituir.`,
          }),
          caption: r`Método: sustituir, factorizar, cancelar el \rojo{factor común} y sustituir otra vez.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando sustituyes y te sale cero entre cero, no te rindas: esa es la pista de que la fracción se puede simplificar. ' +
        'Piensa en cero entre cero como una señal que dice: aquí hay un factor repetido. Si el numerador y el denominador valen cero cuando equis vale a, los dos llevan el factor equis menos a. ' +
        'Entonces haces tres cosas. Primero, factorizas arriba y abajo. Segundo, cancelas el factor que se repite. Y tercero, sustituyes de nuevo. ' +
        'Cancelar es legítimo porque, en un límite, equis se acerca a a pero nunca es igual a a. Así que equis menos a no vale cero, y puedes dividir entre él. ' +
        'Ten cuidado con algo: solo se cancelan factores, es decir, cosas que se multiplican. Nunca se tachan sumandos. ' +
        'Y recuerda terminar: después de cancelar, el límite es un número, así que sustituye.',
      mnemonic: 'Cero entre cero: factoriza, cancela, sustituye.',
      selfTalk: 'Explica por qué es válido cancelar el factor equis menos a cuando calculas un límite, aunque en ese punto la función no esté definida.',
    },

    reading: {
      text: r`**Idea.** Si $f(x) = g(x)$ para todo $x \neq a$ cercano a $a$, entonces $\lim_{x \to a} f(x) = \lim_{x \to a} g(x)$ (el valor en $a$ no interviene). Se aprovecha para simplificar fracciones que dan $\frac{0}{0}$.

**Procedimiento.**

1. Sustituye $x = a$. Si el denominador no se anula, ya terminaste. Si obtienes $\frac{0}{0}$, continúa.
2. Factoriza numerador y denominador. Como ambos se anulan en $a$, ambos tienen el factor $(x - a)$.
3. Cancela los factores comunes (válido porque $x \neq a$).
4. Sustituye $x = a$ en la expresión simplificada. Si vuelve a salir $\frac{0}{0}$, repite desde el paso 2.

**Factorizaciones útiles.**

- Diferencia de cuadrados: $x^2 - a^2 = (x - a)(x + a)$.
- Diferencia de cubos: $x^3 - a^3 = (x - a)(x^2 + ax + a^2)$.
- Trinomios y polinomios de mayor grado: si $P(a) = 0$, entonces $(x - a)$ es factor y el otro factor se obtiene dividiendo (división sintética).

**Notas.**

- Solo se cancelan **factores**, nunca sumandos: $\frac{x^2 - 4}{x - 2} \neq \frac{x - 4}{-2}$.
- El cociente incremental $\frac{f(a + h) - f(a)}{h}$ siempre da $\frac{0}{0}$ en $h = 0$; se resuelve desarrollando $f(a + h)$, restando $f(a)$ y cancelando $h$.`,
      terms: [
        { term: 'Forma indeterminada $\\frac{0}{0}$', def: r`Resultado de sustituir cuando numerador y denominador valen $0$; no dice nada sobre el límite y obliga a transformar la expresión.` },
        { term: 'Cancelación de factores', def: r`Eliminar un factor que aparece multiplicando arriba y abajo, válido cuando ese factor es distinto de $0$.` },
        { term: 'Cociente incremental', def: r`La expresión $\frac{f(a + h) - f(a)}{h}$ (pendiente de una secante).` },
      ],
    },

    kinesthetic: {
      activity: r`Con papel y lápiz: **1)** Para $f(x) = \frac{x^2 - 9}{x - 3}$, haz una tabla con $x = 2.9,\ 2.99,\ 2.999$ y $x = 3.1,\ 3.01,\ 3.001$ y **predice** el límite en $x = 3$. **2)** Factoriza el numerador, cancela y sustituye: ¿coincide con tu predicción? **3)** Usa la exploración: mueve $a$ y $k$ y mira cómo se mueve el hueco; la función es $\frac{(x - a)(x + k)}{x - a}$. Antes de mover, predice las coordenadas del hueco para $a = 2$ y $k = 1$. **4)** Inventa tú una fracción con hueco en $x = -1$ y altura $5$, y verifica con el método.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 2 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          grid: true,
          fns: [{ expr: 'x + k', color: 'azul' }],
          points: [{ x: 'a', y: 'a + k', color: 'rojo', open: true }],
          vlines: [{ at: 'a', color: 'rojo', dashed: true }],
          alt: `Recta azul de pendiente uno con un hueco rojo en el punto cuya abscisa es a y cuya altura es a más k.`,
        }),
        readouts: [
          { label: r`Posición del hueco $x = a$`, expr: 'a', decimals: 0 },
          { label: r`Límite $= a + k$`, expr: 'a + k', decimals: 0 },
        ],
        prompt: r`La función es $\frac{(x - a)(x + k)}{x - a}$: es la recta \azul{$y = x + k$} con un hueco en $x = a$. El límite es la altura del \rojo{hueco}.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} \frac{(x - a)\,g(x)}{(x - a)\,h(x)} = \lim_{x \to a} \frac{g(x)}{h(x)}`,
      r`x^2 - a^2 = (x - a)(x + a)`,
      r`x^3 - a^3 = (x - a)(x^2 + ax + a^2)`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{x^2 - 4}{x - 2} = \frac{x - 4}{-2}$ (tacho las $x$)`,
        right: r`$\frac{(x - 2)(x + 2)}{x - 2} = x + 2$`,
        why: r`Solo se cancelan **factores** (cosas que se multiplican), nunca sumandos. Primero factoriza para que aparezca el factor común.`,
      },
      {
        wrong: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = \frac{0}{0} = 0$`,
        right: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = 4$`,
        why: r`$\frac{0}{0}$ no es un valor (no vale $0$, ni $1$): es una señal de que hay que simplificar. Factoriza, cancela y vuelve a sustituir.`,
      },
      {
        wrong: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = x + 2$`,
        right: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = 4$`,
        why: r`Un límite es un **número**, no una expresión con $x$. Después de cancelar, sustituye $x = 2$ para terminar.`,
      },
    ],

    realWorld: r`Las tasas de cambio instantáneas (velocidad de una reacción química, crecimiento de una población en un instante) se expresan como cocientes que dan $\frac{0}{0}$ al sustituir. Factorizar es la técnica que permite calcularlas con exactitud, y es el paso previo a la derivada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['trinomio', 'casos-especiales', 'incremento'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'dos-factorizables':
        return dosFactorizables(rng, level === 1 ? 2 : level);
      case 'casos-especiales':
        return casosEspeciales(rng, level);
      case 'cubico':
        return cubico(rng, level === 1 ? 2 : level);
      case 'incremento':
        return incremento(rng, level);
      default:
        return trinomio(rng, level);
    }
  },
});

