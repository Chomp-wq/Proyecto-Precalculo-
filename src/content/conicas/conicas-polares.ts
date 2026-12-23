/**
 * Ecuaciones polares de las cónicas: identificar la cónica, su excentricidad y su
 * directriz a partir de la ecuación polar r = ed / (1 ± e cos θ) (o sen θ).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { TIPOS, type Tipo } from './_conicas-b';

const VARIANTS = ['tipo', 'excentricidad', 'directriz'] as const;
type Variant = (typeof VARIANTS)[number];

/** r = N / (D + sg·M·trig θ), con foco en el polo. */
interface Polar {
  trig: 'cos' | 'sin';
  sg: 1 | -1;
  D: number;
  M: number;
  N: number;
}

/** e = M/D como pares [numerador, denominador] reducidos. */
const EXC_L1: [number, number][] = [[1, 2], [1, 3], [2, 3], [3, 4], [1, 1], [3, 2], [2, 1], [3, 1]];
const EXC_L2: [number, number][] = [...EXC_L1, [1, 4], [2, 5], [4, 5], [5, 4], [5, 3], [3, 5]];

function make(rng: Rng, level: Level): Polar {
  const [num, den] = rng.pick(level === 1 ? EXC_L1 : EXC_L2);
  const k = level === 1 ? 1 : rng.int(1, 3);
  const D = den * k;
  const M = num * k;
  // L1 y L2: la directriz está a una distancia entera; L3 admite fracciones.
  const N = level === 3 ? rng.int(1, 24) : M * rng.int(1, 8);
  const trig = level === 1 ? 'cos' : rng.pick(['cos', 'sin'] as const);
  return { trig, sg: rng.sign(), D, M, N };
}

const trigTex = (t: 'cos' | 'sin'): string => (t === 'cos' ? String.raw`\cos\theta` : String.raw`\sen\theta`);

const tipoDeE = (e: Frac): Tipo => {
  const c = e.cmp(1);
  return c < 0 ? 'Elipse' : c === 0 ? 'Parábola' : 'Hipérbola';
};

/** Datos derivados de una ecuación polar. */
function datos(p: Polar): { e: Frac; d: Frac; ed: Frac; tipo: Tipo; denTex: string; eqTex: string; stdTex: string; dir: { lhs: 'x' | 'y'; rhs: Frac } } {
  const e = Frac.of(p.M, p.D);
  const ed = Frac.of(p.N, p.D);
  const d = Frac.of(p.N, p.M);
  const t = trigTex(p.trig);
  const denTex = fmt.terms([[p.D, ''], [p.sg * p.M, t]]);
  const stdTex = fmt.terms([[1, ''], [e.mul(p.sg), t]]);
  return {
    e,
    d,
    ed,
    tipo: tipoDeE(e),
    denTex,
    eqTex: r`r = \frac{${p.N}}{${denTex}}`,
    stdTex: r`r = \frac{${fmt.num(ed)}}{${stdTex}}`,
    dir: { lhs: p.trig === 'cos' ? 'x' : 'y', rhs: d.mul(p.sg) },
  };
}

const UNA: Record<Tipo, string> = {
  Circunferencia: 'una circunferencia',
  Elipse: 'una elipse',
  Parábola: 'una parábola',
  Hipérbola: 'una hipérbola',
};

/** Paso de normalización (solo si D ≠ 1). */
function pasoNormalizar(p: Polar, dt: ReturnType<typeof datos>, askCoef: boolean) {
  if (p.D === 1) {
    return step(
      r`El denominador ya empieza con $1$, así que la ecuación está en la forma estándar $r = \frac{ed}{1 \pm e\,\mathrm{trig}\,\theta}$.`,
      dt.eqTex,
    );
  }
  return step(
    r`La forma estándar necesita un $1$ en el primer término del denominador. Divide el numerador y el denominador entre $${p.D}$.`,
    r`${dt.eqTex} = ${dt.stdTex.replace(/^r = /, '')}`,
    askCoef
      ? { prompt: r`Divide arriba y abajo de $${dt.eqTex}$ entre $${p.D}$. ¿Qué número multiplica a $${trigTex(p.trig)}$ en el denominador (con su signo)?`, answer: ans.frac(Frac.of(p.sg * p.M, p.D)) }
      : undefined,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

function tipo(rng: Rng, level: Level): Problem {
  const p = make(rng, level);
  const dt = datos(p);
  const idx = TIPOS.indexOf(dt.tipo);
  const comp = dt.e.cmp(1);
  return {
    variant: 'tipo',
    statement: r`¿Qué cónica representa la ecuación polar $${dt.eqTex}$? (Su foco está en el polo).`,
    answer: ans.choice([...TIPOS], idx),
    seconds: 60,
    hints: [
      r`Escribe el denominador como $1 \pm e\,\mathrm{trig}\,\theta$: divide numerador y denominador entre el primer término del denominador.`,
      r`La excentricidad $e$ es el valor absoluto del número que multiplica a $${trigTex(p.trig)}$ una vez que el denominador empieza con $1$.`,
    ],
    solution: [
      pasoNormalizar(p, dt, false),
      step(
        r`Lee la excentricidad: es el valor absoluto del número que acompaña a $${trigTex(p.trig)}$ en la forma estándar.`,
        r`e = ${fmt.num(dt.e)}`,
        { prompt: r`¿Cuánto vale la excentricidad $e$? Escríbela como entero o fracción simplificada.`, answer: ans.frac(dt.e) },
      ),
      step(
        comp < 0
          ? r`Como $e < 1$, la cónica es una **elipse**.`
          : comp === 0
            ? r`Como $e = 1$, la cónica es una **parábola**.`
            : r`Como $e > 1$, la cónica es una **hipérbola**.`,
        comp < 0 ? r`0 < e < 1 \Rightarrow \text{elipse}` : comp === 0 ? r`e = 1 \Rightarrow \text{parábola}` : r`e > 1 \Rightarrow \text{hipérbola}`,
      ),
    ],
  };
}

function excentricidad(rng: Rng, level: Level): Problem {
  const p = make(rng, level);
  const dt = datos(p);
  return {
    variant: 'excentricidad',
    statement: r`Halla la excentricidad de la cónica $${dt.eqTex}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(dt.e),
    oracle: { kind: 'value', expr: `${p.M}/${p.D}` },
    seconds: 55,
    hints: [
      r`Compara con $r = \frac{ed}{1 \pm e\,\mathrm{trig}\,\theta}$: el denominador debe empezar con $1$.`,
      p.D === 1
        ? r`Aquí el denominador ya empieza con $1$: la excentricidad es el valor absoluto del número que acompaña a $${trigTex(p.trig)}$.`
        : r`Divide numerador y denominador entre $${p.D}$ y luego lee el número que acompaña a $${trigTex(p.trig)}$.`,
    ],
    solution: [
      pasoNormalizar(p, dt, true),
      step(
        r`La excentricidad es el valor absoluto de ese número: el signo solo indica de qué lado queda la directriz.`,
        r`e = ${fmt.num(dt.e)}`,
      ),
      step(
        r`Como $e ${dt.e.cmp(1) < 0 ? '<' : dt.e.cmp(1) === 0 ? '=' : '>'} 1$, la cónica es ${UNA[dt.tipo]}.`,
      ),
    ],
  };
}

function directriz(rng: Rng, level: Level): Problem {
  const p = make(rng, level);
  const dt = datos(p);
  const lado =
    p.trig === 'cos'
      ? p.sg === 1
        ? r`$+e\cos\theta$ da una directriz vertical a la **derecha** del polo: $x = d$.`
        : r`$-e\cos\theta$ da una directriz vertical a la **izquierda** del polo: $x = -d$.`
      : p.sg === 1
        ? r`$+e\sen\theta$ da una directriz horizontal **arriba** del polo: $y = d$.`
        : r`$-e\sen\theta$ da una directriz horizontal **abajo** del polo: $y = -d$.`;
  const dTex = fmt.num(dt.d);
  const sgd = p.sg === 1 ? '' : '-';
  return {
    variant: 'directriz',
    statement: r`El foco de la cónica $${dt.eqTex}$ está en el polo. Halla la ecuación de su directriz (escríbela como $x = \dots$ o $y = \dots$).`,
    answer: ans.eq(dt.dir.lhs, dt.dir.rhs.toExpr(), 'explicit'),
    seconds: 100,
    hints: [
      r`En la forma estándar $r = \frac{ed}{1 \pm e\,\mathrm{trig}\,\theta}$, el numerador es el producto $ed$. Halla $e$ y de ahí despeja $d$.`,
      r`Con $\cos\theta$ la directriz es vertical ($x = \pm d$); con $\sen\theta$ es horizontal ($y = \pm d$). El signo del denominador decide cuál.`,
    ],
    solution: [
      pasoNormalizar(p, dt, false),
      step(
        r`Compara con $r = \frac{ed}{1 \pm e\,\mathrm{trig}\,\theta}$: el número que acompaña a $${trigTex(p.trig)}$ es $e$ y el numerador es $ed$.`,
        r`e = ${fmt.num(dt.e)}, \qquad ed = ${fmt.num(dt.ed)}`,
      ),
      step(
        r`Despeja $d$ dividiendo $ed$ entre $e$.`,
        dt.e.equals(1) ? r`d = ed = ${dTex} \quad (\text{porque } e = 1)` : r`d = \frac{ed}{e} = \frac{${fmt.num(dt.ed)}}{${fmt.num(dt.e)}} = ${dTex}`,
        { prompt: r`¿Cuánto vale $d$?`, answer: ans.frac(dt.d) },
      ),
      step(r`Ahora ubica la directriz: ${lado}`, `${dt.dir.lhs} = ${sgd}${dTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/conicas-polares',

  lesson: {
    intro: r`En coordenadas polares, una cónica con un foco en el origen (el polo) se escribe de forma muy compacta: $r = \frac{ed}{1 \pm e\cos\theta}$ o con $\sen\theta$. El número $e$ es la **excentricidad** y decide el tipo de cónica (elipse, parábola o hipérbola); $d$ es la distancia del foco a la **directriz**. Con solo leer la ecuación sabes cuál es la cónica, cuánto vale $e$ y dónde está la directriz.`,

    visual: {
      text: r`En la primera figura, el foco $F$ es el punto rojo en el origen y la recta \morado{morada} es la directriz $x = 2$. Las tres cónicas comparten foco y directriz, y solo cambia $e$: la \azul{elipse} ($e = \frac{1}{2}$) es cerrada, la \verde{parábola} ($e = 1$) apenas se abre y la \rojo{hipérbola} ($e = 2$) tiene dos ramas. Cuanto mayor es $e$, más «abierta» es la curva.

La tabla resume dónde queda la directriz según el signo y la función trigonométrica del denominador, y se lee siempre igual: el número que acompaña a $\cos\theta$ o a $\sen\theta$ es $e$, y el numerador es $ed$.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-6, 6],
            equalAspect: true,
            implicit: [
              { expr: 'x^2 + y^2 - (1 - 0.5*x)^2', color: 'azul' },
              { expr: 'x^2 + y^2 - (2 - x)^2', color: 'verde' },
              { expr: 'x^2 + y^2 - (4 - 2*x)^2', color: 'rojo' },
            ],
            vlines: [{ at: 2, color: 'morado', dashed: true, label: r`x = 2` }],
            points: [{ x: 0, y: 0, color: 'rojo', label: r`F` }],
            alt: 'Tres cónicas con el mismo foco en el origen y la misma directriz vertical en equis igual a dos: una elipse azul cerrada, una parábola verde que abre hacia la izquierda y una hipérbola roja de dos ramas.',
          }),
          caption: r`Mismo foco $F$ y misma directriz \morado{$x = 2$}. \azul{$r = \frac{1}{1 + \frac{1}{2}\cos\theta}$} (elipse), \verde{$r = \frac{2}{1 + \cos\theta}$} (parábola), \rojo{$r = \frac{4}{1 + 2\cos\theta}$} (hipérbola).`,
        },
        {
          figure: table({
            headers: [r`Ecuación polar`, r`Directriz`, r`Si es parábola, abre hacia…`],
            rows: [
              [r`$r = \dfrac{ed}{1 + e\cos\theta}$`, r`$x = d$`, r`la izquierda del polo`],
              [r`$r = \dfrac{ed}{1 - e\cos\theta}$`, r`$x = -d$`, r`la derecha del polo`],
              [r`$r = \dfrac{ed}{1 + e\sen\theta}$`, r`$y = d$`, r`abajo del polo`],
              [r`$r = \dfrac{ed}{1 - e\sen\theta}$`, r`$y = -d$`, r`arriba del polo`],
            ],
            alt: 'Tabla con cuatro formas de la ecuación polar de una cónica, la directriz que le corresponde en cada una y hacia dónde se abre.',
          }),
          caption: r`Patrón: $+\cos$, directriz a la derecha; $-\cos$, a la izquierda; $+\sen$, arriba; $-\sen$, abajo. La parábola siempre abre en sentido contrario a su directriz.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que el foco de una cónica es una linterna en el centro del plano, y a un lado hay una pared recta, la directriz. ' +
        'La ecuación polar de la cónica siempre se ve así: erre es igual a e por de, dividido entre uno más o menos e por coseno de theta. ' +
        'Aquí e es la excentricidad, un número que te dice qué tan abierta es la curva. Si e es menor que uno, es una elipse, cerrada como un huevo. ' +
        'Si e es exactamente uno, es una parábola. Y si e es mayor que uno, es una hipérbola, con dos ramas. ' +
        'El truco práctico es que el denominador debe empezar con un uno. Si empieza con otro número, divides arriba y abajo entre ese número. ' +
        'Después, el número que acompaña al coseno o al seno es la excentricidad, y el de arriba es e por de. ' +
        'Para hallar de, divides el de arriba entre e. Si hay coseno, la directriz es vertical; si hay seno, es horizontal.',
      mnemonic: 'Primero un uno abajo; luego e al lado del coseno, y ed arriba.',
      selfTalk: '¿Qué le pasa a la forma de la cónica cuando la excentricidad crece desde un medio hasta tres, y cómo lo notas en la ecuación?',
    },

    reading: {
      text: r`**Definición.** Una cónica es el conjunto de puntos $P$ tales que la distancia de $P$ a un punto fijo $F$ (el foco) es $e$ veces la distancia de $P$ a una recta fija (la directriz). El número $e > 0$ es la **excentricidad**.

**Teorema.** Si el foco está en el polo y la directriz está a $d$ unidades de él, la cónica tiene ecuación polar
$$r = \frac{ed}{1 + e\cos\theta}\ (x = d), \qquad r = \frac{ed}{1 - e\cos\theta}\ (x = -d),$$
$$r = \frac{ed}{1 + e\sen\theta}\ (y = d), \qquad r = \frac{ed}{1 - e\sen\theta}\ (y = -d).$$
Es una elipse si $0 < e < 1$, una parábola si $e = 1$ y una hipérbola si $e > 1$.

**Procedimiento.**

1. Divide numerador y denominador entre el primer término del denominador para que este empiece con $1$.
2. Lee $e$ como el valor absoluto del coeficiente de $\cos\theta$ o de $\sen\theta$.
3. Clasifica con $e$.
4. El numerador es $ed$; calcula $d = \frac{ed}{e}$.
5. La función y el signo dan la directriz: $\cos$ con $+$, $x = d$; $\cos$ con $-$, $x = -d$; $\sen$ con $+$, $y = d$; $\sen$ con $-$, $y = -d$.

**Notas.** Si el denominador no se normaliza, el coeficiente junto al coseno **no** es $e$. La circunferencia es el caso límite $e = 0$ y no aparece en estas formas.`,
      terms: [
        { term: 'Excentricidad', def: r`Número $e$ que mide qué tan alejada de una circunferencia está una cónica: $e < 1$ elipse, $e = 1$ parábola, $e > 1$ hipérbola.` },
        { term: 'Directriz', def: r`Recta fija tal que la distancia de un punto de la cónica al foco es $e$ veces su distancia a ella.` },
        { term: 'Polo', def: r`El origen del sistema polar; aquí es uno de los focos de la cónica.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $e$ (la excentricidad) de la cónica $r = \frac{2e}{1 + e\cos\theta}$; la directriz no se mueve, es $x = 2$. **Predice** primero: ¿qué pasa con la curva cuando $e$ es muy pequeña? Luego busca: 1) el valor de $e$ donde la curva deja de ser cerrada; 2) un valor con elipse muy alargada; 3) un valor con hipérbola. Después anota el tipo de cónica y su $e$ para cinco valores distintos y completa la regla.`,
      explore: {
        params: [{ name: 'a', label: 'e', min: 0.2, max: 2.5, step: 0.1, value: 0.5 }],
        graph: graph({
          x: [-7, 7],
          y: [-6, 6],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - (2*a - a*x)^2', color: 'azul' }],
          vlines: [{ at: 2, color: 'morado', dashed: true, label: r`x = 2` }],
          points: [{ x: 0, y: 0, color: 'rojo', label: r`F` }],
          alt: 'Una cónica azul con un foco rojo en el origen y una directriz vertical punteada en equis igual a dos; su forma cambia con la excentricidad.',
        }),
        readouts: [
          { label: r`Excentricidad $e$`, expr: 'a', decimals: 1 },
          { label: r`Numerador $ed$`, expr: '2*a', decimals: 1 },
        ],
        prompt: r`Si $e < 1$ la curva es cerrada (elipse); en $e = 1$ se abre (parábola); si $e > 1$ aparecen dos ramas (hipérbola).`,
      },
    },

    formulas: [
      r`r = \frac{ed}{1 + e\cos\theta} \;\;(x = d), \qquad r = \frac{ed}{1 - e\cos\theta} \;\;(x = -d)`,
      r`r = \frac{ed}{1 + e\sen\theta} \;\;(y = d), \qquad r = \frac{ed}{1 - e\sen\theta} \;\;(y = -d)`,
      r`0 < e < 1: \text{elipse}, \qquad e = 1: \text{parábola}, \qquad e > 1: \text{hipérbola}`,
      r`d = \frac{ed}{e}`,
    ],

    mistakes: [
      {
        wrong: r`En $r = \dfrac{6}{2 + 4\cos\theta}$, «$e = 4$».`,
        right: r`Dividiendo entre $2$: $r = \dfrac{3}{1 + 2\cos\theta}$, así que $e = 2$.`,
        why: r`El número junto al coseno es $e$ solo cuando el denominador empieza con $1$. Primero normaliza.`,
      },
      {
        wrong: r`La directriz de $r = \dfrac{3}{1 - \cos\theta}$ es $x = 3$.`,
        right: r`Es $x = -3$.`,
        why: r`Con $-\cos\theta$ la directriz queda a la izquierda del polo. Recuerda: $+\cos$ es $x = d$ y $-\cos$ es $x = -d$.`,
      },
      {
        wrong: r`En $r = \dfrac{4}{1 + 2\sen\theta}$, «$d = 4$ porque 4 es el numerador».`,
        right: r`El numerador es $ed = 4$ y $e = 2$, así que $d = 2$ y la directriz es $y = 2$.`,
        why: r`El numerador es el producto $ed$, no $d$. Divide entre $e$ para obtener $d$.`,
      },
    ],

    realWorld: r`Las órbitas de planetas, cometas y satélites se describen con $r = \frac{ed}{1 + e\cos\theta}$ con el Sol (o el planeta) en el foco: $e < 1$ si el objeto queda atrapado y $e \geq 1$ si escapa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'excentricidad':
        return excentricidad(rng, level);
      case 'directriz':
        return directriz(rng, level);
      default:
        return tipo(rng, level);
    }
  },
});
