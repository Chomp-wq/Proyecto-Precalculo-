/**
 * Volúmenes por cascarones cilíndricos: V = ∫ 2π · radio · altura · d(variable),
 * con regiones entre curvas (polinomios), ejes desplazados y regiones descritas respecto a y.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  bodyTex, bracketTex, defInt, randomRegion, regionFigure, regionPhrase, type Dir, type Region,
} from './_aplicaciones-integral-b';

const VARIANTS = ['bajo-curva', 'entre-curvas', 'eje-desplazado', 'respecto-y'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Núcleo: un cascarón alrededor de la recta v = c                            */
/* -------------------------------------------------------------------------- */

function axisPhrase(v: Dir, c: number): string {
  if (v === 'x') return c === 0 ? r`del eje $y$` : r`de la recta $x = ${c}$`;
  return c === 0 ? r`del eje $x$` : r`de la recta $y = ${c}$`;
}

function shellProblem(reg: Region, v: Dir, c: number, variant: Variant, level: Level): Problem {
  const { f, g, a, b } = reg;
  const left = c <= a;
  const rad = left ? Poly.of(1, -c) : Poly.of(-1, c);
  const hgt = f.sub(g);
  const h = rad.mul(hgt);
  const H = h.integ();
  const Hb = H.eval(b);
  const Ha = H.eval(a);
  const I = Hb.sub(Ha);
  const k = I.mul(2);
  const radTex = left ? rad.toLatex(v) : rad.toLatex(v, { ascending: true });
  const first = v === 'x' ? 'arriba' : 'a la derecha';
  const second = v === 'x' ? 'abajo' : 'a la izquierda';
  const strip = v === 'x' ? 'verticales' : 'horizontales';
  const mid = (a + b) / 2;
  const hasG = reg.kind === 'curvas';

  const statement = r`Sea $R$ la región limitada por ${regionPhrase(reg, v)}. Calcula el volumen del sólido que se genera al girar $R$ alrededor ${axisPhrase(v, c)}, usando cascarones cilíndricos (integra respecto a $${v}$). Da el valor exacto, como múltiplo de $\pi$.`;

  const figure = regionFigure(reg, v, {
    axisAt: c !== 0 ? c : undefined,
    axisLabel: c !== 0 ? (v === 'x' ? r`x = ${c}` : r`y = ${c}`) : undefined,
    slice: mid,
    sliceLabel: r`h`,
    alt:
      v === 'x'
        ? `Región sombreada en el plano, limitada por ${hasG ? 'dos curvas' : 'una curva y el eje horizontal'}, con un segmento vertical naranja que muestra la altura de un cascarón.${c !== 0 ? ' Una recta vertical roja marca el eje de giro.' : ' El eje de giro es el eje vertical.'}`
        : `Región rayada en horizontal, limitada por ${hasG ? 'dos curvas' : 'una curva y el eje vertical'}, con un segmento horizontal naranja que muestra la altura de un cascarón.${c !== 0 ? ' Una recta horizontal roja marca el eje de giro.' : ' El eje de giro es el eje horizontal.'}`,
  });

  const hgtLine = hasG
    ? r`h = ${f.toLatex(v)} - ${bodyTex(g, v)} = ${hgt.toLatex(v)}`
    : r`h = ${f.toLatex(v)}`;
  const limitText =
    reg.kind === 'curvas'
      ? r`Los límites son los valores de $${v}$ donde se cortan las curvas: iguala las dos expresiones y resuelve.`
      : reg.kind === 'raices'
        ? r`Los límites son los valores de $${v}$ donde la curva toca el eje: resuelve $${f.toLatex(v)} = 0$.`
        : r`Los límites son los de la región: $${v}$ va de $${a}$ a $${b}$.`;
  const limitMath =
    reg.kind === 'curvas'
      ? r`${f.toLatex(v)} = ${g.toLatex(v)} \;\Rightarrow\; ${hgt.toLatex(v)} = 0 \;\Rightarrow\; ${v} = ${a}\ \text{ o }\ ${v} = ${b}`
      : reg.kind === 'raices'
        ? r`${f.toLatex(v)} = 0 \;\Rightarrow\; ${v} = ${a}\ \text{ o }\ ${v} = ${b}`
        : r`${a} \le ${v} \le ${b}`;

  const radiusAsk =
    c !== 0
      ? { prompt: r`¿Cuál es el radio $r$ de un cascarón (distancia de la franja al eje de giro)?`, answer: ans.expr(rad.toExpr(v), { vars: [v] }) }
      : hasG
        ? { prompt: r`¿Cuánto vale la altura $h$ (curva de ${first} menos curva de ${second})?`, answer: ans.expr(hgt.toExpr(v), { vars: [v] }) }
        : undefined;

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (val: typeof k, message: string): void => {
    if (!val.equals(k) && !val.isZero()) traps.push({ answer: ex.pi(val), message });
  };
  addTrap(I, r`Falta el $2$ de $2\pi$: el cascarón desenrollado mide $2\pi r$ de largo, no $\pi r$.`);
  addTrap(defInt(hgt, a, b).mul(2), r`Olvidaste el radio: el integrando es $r\,h$, no solo la altura $h$.`);
  if (c !== 0) {
    addTrap(
      defInt(Poly.x().mul(hgt), a, b).mul(2),
      r`Usaste la distancia al eje $${v === 'x' ? 'y' : 'x'}$ como radio. El radio es la distancia al eje de giro, la recta $${v} = ${c}$.`,
    );
  }
  if (hasG) {
    addTrap(defInt(rad.mul(f), a, b).mul(2), r`Usaste solo una curva como altura. La altura del cascarón es la curva de ${first} **menos** la de ${second}.`);
  }

  const solution = [
    step(
      r`Corta la región en franjas ${strip}, paralelas al eje de giro. Al girar, cada franja genera un cascarón de radio $r$ (su distancia al eje) y altura $h$ (el largo de la franja).`,
      r`r = ${radTex}, \qquad ${hgtLine}`,
      radiusAsk,
    ),
    step(
      limitText,
      limitMath,
      reg.kind === 'lineas' ? undefined : { prompt: r`¿Entre qué valores de $${v}$ está la región? Escríbelos separados por coma.`, answer: ans.set([a, b], { label: v }) },
    ),
    step(
      r`Plantea el volumen como la suma de los cascarones, $V = \int 2\pi\,r\,h\,\dd ${v}$, y desarrolla el producto $r\,h$.`,
      r`V = \int_{${a}}^{${b}} 2\pi \cdot ${bodyTex(rad, v)} \cdot ${bodyTex(hgt, v)} \,\dd ${v} = 2\pi \int_{${a}}^{${b}} ${bodyTex(h, v)} \,\dd ${v}`,
      { prompt: r`¿Cuál es el integrando $r\,h$ ya desarrollado?`, answer: ans.expr(h.toExpr(v), { form: 'expanded', vars: [v] }) },
    ),
    step(
      r`Integra término a término y evalúa en los límites (el $2\pi$ queda fuera).`,
      Ha.isZero()
        ? r`2\pi ${bracketTex(H.toLatex(v), a, b)} = 2\pi \cdot ${fmt.paren(I)}`
        : r`2\pi ${bracketTex(H.toLatex(v), a, b)} = 2\pi \left( ${fmt.num(Hb)} - ${fmt.paren(Ha)} \right) = 2\pi \cdot ${fmt.paren(I)}`,
      { prompt: r`¿Cuánto vale $\int_{${a}}^{${b}} r\,h\,\dd ${v}$ (sin el $2\pi$)?`, answer: ans.frac(I) },
    ),
    step(r`Multiplica y escribe el valor exacto.`, r`V = ${fmt.pi(k)}`),
  ];

  const hints = [
    r`Un cascarón tiene volumen $2\pi\,r\,h\,\dd ${v}$: $r$ es la distancia de la franja al eje de giro y $h$ es su altura.`,
    reg.kind === 'curvas'
      ? r`Primero halla dónde se cortan las curvas (esos son los límites) y resta: altura = curva de ${first} − curva de ${second}.`
      : reg.kind === 'raices'
        ? r`Los límites son las raíces de la curva. Después multiplica $r$ por $h$ y desarrolla antes de integrar.`
        : r`Multiplica $r$ por $h$, desarrolla y integra término a término entre $${a}$ y $${b}$.`,
  ];

  return {
    variant,
    statement,
    figure,
    answer: ans.exact(ex.pi(k)),
    oracle: {
      kind: 'integral',
      f: `2*pi*(${rad.toExpr(v)})*((${f.toExpr(v)}) - (${g.toExpr(v)}))`,
      var: v,
      a,
      b,
    },
    traps,
    seconds: 90 + 30 * level,
    hints,
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

function regionOfKind(rng: Rng, level: Level, want: (k: Region['kind']) => boolean): Region {
  let reg = randomRegion(rng, level);
  for (let i = 0; i < 60 && !want(reg.kind); i++) reg = randomRegion(rng, level);
  return reg;
}

function bajoCurva(rng: Rng, level: Level): Problem {
  const reg = regionOfKind(rng, level, (k) => k !== 'curvas');
  return shellProblem(reg, 'x', 0, 'bajo-curva', level);
}

function entreCurvas(rng: Rng, level: Level): Problem {
  const reg = regionOfKind(rng, level, (k) => k === 'curvas');
  return shellProblem(reg, 'x', 0, 'entre-curvas', level);
}

function ejeDesplazado(rng: Rng, level: Level): Problem {
  const reg = regionOfKind(rng, level, (k) => (level === 1 ? k !== 'raices' : true));
  const d = level === 1 ? 1 : rng.int(1, 3);
  const c = rng.bool() ? reg.a - d : reg.b + d;
  return shellProblem(reg, 'x', c, 'eje-desplazado', level);
}

function respectoY(rng: Rng, level: Level): Problem {
  const reg = regionOfKind(rng, level, () => true);
  let c = 0;
  if (level === 3 && rng.bool(0.6)) c = rng.bool() ? reg.a - rng.int(1, 2) : reg.b + rng.int(1, 2);
  return shellProblem(reg, 'y', c, 'respecto-y', level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/volumen-cascarones',

  lesson: {
    intro: r`Además de rebanar un sólido de revolución en discos, puedes armarlo con **cascarones cilíndricos**: tubos delgados, como las capas de una cebolla, todos alrededor del eje de giro. Un cascarón desenrollado es casi una lámina de largo $2\pi r$, alto $h$ y grosor $\dd x$, así que su volumen es $2\pi r\,h\,\dd x$. Sumarlos todos es integrar, y el método resulta ideal cuando los discos te obligarían a despejar $x$ en función de $y$.`,

    visual: {
      text: r`En la primera figura la región azul gira alrededor del eje $y$. Corta una franja \naranja{muy delgada, de ancho $\dd x$}: al girar se convierte en un tubo hueco, un **cascarón**. Su \rojo{radio $r$} es la distancia de la franja al eje de giro y su \verde{altura $h$} es el largo de la franja.

En la segunda figura el cascarón se desenrolla y queda como una lámina: \rojo{largo $2\pi r$} (la circunferencia), \verde{alto $h$} y \naranja{grosor $\dd x$}. Volumen de la lámina = largo × alto × grosor, y sumar todas las láminas es integrar:

$$V = \int_a^b 2\pi\,\rojo{r}\,\verde{h}\,\naranja{\dd x}$$`,
      figures: [
        {
          figure: graph({
            x: [-0.8, 4.8],
            y: [-0.5, 4.8],
            fns: [{ expr: 'x*(4 - x)', color: 'azul', domain: [0, 4] }],
            areas: [
              { expr: 'x*(4 - x)', from: 0, to: 4, color: 'azul' },
              { expr: 'x*(4 - x)', from: 1, to: 1.3, color: 'naranja' },
            ],
            segments: [
              { from: [0, 1.5], to: [1, 1.5], color: 'rojo', label: r`r` },
              { from: [1, 0], to: [1, 3], color: 'verde', label: r`h` },
            ],
            labels: [{ x: 1.9, y: 0.4, text: r`\dd x`, color: 'naranja' }],
            alt: 'Región azul bajo una parábola que sube desde el origen y baja hasta el punto cuatro cero. Una franja vertical delgada naranja cerca del eje vertical, un segmento rojo horizontal desde el eje hasta la franja que marca el radio y un segmento verde vertical que marca la altura.',
          }),
          caption: r`La franja \naranja{naranja} gira alrededor del eje $y$: su \rojo{radio $r = x$} es la distancia al eje y su \verde{altura} es $h = f(x)$.`,
        },
        {
          figure: graph({
            x: [-1.5, 7.5],
            y: [-0.6, 4.4],
            axes: false,
            grid: false,
            areas: [{ expr: '3', from: 0, to: 6.28, color: 'naranja' }],
            labels: [
              { x: 3.14, y: 3.55, text: r`2\pi r`, color: 'rojo' },
              { x: -0.9, y: 1.5, text: r`h`, color: 'verde' },
              { x: 3.14, y: -0.3, text: r`\text{grosor } \dd x`, color: 'naranja' },
            ],
            alt: 'Un rectángulo naranja que representa el cascarón desenrollado: su lado horizontal, largo, mide dos pi por r; su lado vertical mide h; su grosor es dx.',
          }),
          caption: r`Desenrollado, el cascarón es una lámina de volumen $2\pi\rojo{r}\,\verde{h}\,\naranja{\dd x}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una cebolla. Está hecha de capas delgadas, una dentro de otra. El método de cascarones hace lo mismo con un sólido de revolución: lo corta en tubos muy delgados, todos alrededor del eje de giro. ' +
        'Piensa en un solo tubo y desenróllalo. Queda una lámina rectangular. Su largo es la circunferencia, es decir, dos pi por el radio. Su alto es la altura de la región en ese lugar. Y su grosor es un pedacito muy pequeño del eje. ' +
        'El volumen de la lámina es largo por alto por grosor. Sumar todas las láminas, desde el primer tubo hasta el último, es calcular una integral: dos pi, por el radio, por la altura. ' +
        'Dos cosas que debes decidir siempre. El radio es la distancia de la franja al eje de giro, no a cualquier eje. Y la altura es la curva de arriba menos la curva de abajo. ' +
        'Si el eje de giro es el eje vertical, integras respecto a equis. Los cascarones siempre se acomodan paralelos al eje.',
      mnemonic: 'Cascarón: dos pi, radio, altura. El tubo desenrollado es una lámina.',
      selfTalk: '¿Cómo le explicarías a alguien, sin fórmulas, por qué el volumen de un cascarón es dos pi por radio por altura por grosor?',
    },

    reading: {
      text: r`**Definición.** Sea $R$ la región entre las curvas $y = f(x)$ y $y = g(x)$, con $f(x) \ge g(x)$ para $a \le x \le b$, y sea $x = c$ una recta vertical que no atraviesa el interior de $R$ (es decir, $c \le a$ o $c \ge b$). El volumen del sólido que se obtiene al girar $R$ alrededor de esa recta es

$$V = \int_a^b 2\pi\,\bigl|x - c\bigr|\,\bigl(f(x) - g(x)\bigr)\,\dd x .$$

El factor $|x - c|$ es el **radio** del cascarón y $f(x) - g(x)$ es su **altura**. Con $c = 0$ (eje $y$) el radio es simplemente $x$. Si la región se describe como $x = f(y)$, $x = g(y)$ para $a \le y \le b$ y se gira alrededor de la recta horizontal $y = c$, la fórmula es la misma cambiando los papeles: $V = \int_a^b 2\pi\,|y - c|\,\bigl(f(y) - g(y)\bigr)\,\dd y$.

**Procedimiento.**

1. Dibuja la región y el eje de giro.
2. Dibuja una franja paralela al eje de giro y decide su radio $r$ (distancia al eje) y su altura $h$ (curva de arriba menos curva de abajo, o derecha menos izquierda).
3. Encuentra los límites (intersecciones de las curvas o rectas dadas).
4. Plantea $V = \int 2\pi\,r\,h\,\dd x$, desarrolla $r\,h$ e integra.

**Notas.**

- Los cascarones integran en la dirección **perpendicular** al eje de giro; discos y arandelas integran en la dirección **paralela** a él. Ambos métodos dan el mismo volumen.
- Conviene usar cascarones cuando los discos exigirían despejar $x$ en función de $y$, o cuando harían falta dos integrales.
- Si el eje de giro está a la izquierda de la región, $r = x - c$; si está a la derecha, $r = c - x$.`,
      terms: [
        { term: 'Cascarón cilíndrico', def: r`Tubo delgado de radio $r$, altura $h$ y grosor $\dd x$; su volumen es aproximadamente $2\pi r\,h\,\dd x$.` },
        { term: 'Radio del cascarón', def: r`Distancia de la franja al eje de giro.` },
        { term: 'Altura del cascarón', def: r`Largo de la franja: curva de arriba menos curva de abajo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para cambiar la posición del cascarón y $w$ para cambiar su grosor. **Predice** antes de mover: ¿dónde crees que el cascarón tiene más volumen, cerca del eje o lejos de él? Anota el volumen que marca la lectura para $a = 0.5$, $a = 2$ y $a = 3.5$ con el mismo grosor. Después deja $a = 2$ y duplica $w$: ¿qué le pasa al volumen? Descubre por qué el cascarón más grande no está en el centro de la región ni en su punto más alto.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 3.5, step: 0.5, value: 1 },
          { name: 'w', label: 'w', min: 0.1, max: 0.5, step: 0.1, value: 0.3 },
        ],
        graph: graph({
          x: [-0.8, 5],
          y: [-0.5, 5],
          fns: [{ expr: '4*x - x^2', color: 'azul', domain: [0, 4] }],
          areas: [
            { expr: '4*x - x^2', from: 0, to: 4, color: 'azul' },
            { expr: '4*x - x^2', from: 'a', to: 'a + w', color: 'naranja' },
          ],
          segments: [
            { from: [0, '(4*a - a^2)/2'], to: ['a', '(4*a - a^2)/2'], color: 'rojo', label: r`r` },
            { from: ['a', 0], to: ['a', '4*a - a^2'], color: 'verde', label: r`h` },
          ],
          alt: 'Región azul bajo la parábola y igual cuatro equis menos equis al cuadrado, con una franja naranja de posición y grosor ajustables, un segmento rojo desde el eje vertical hasta la franja (radio) y un segmento verde vertical (altura).',
        }),
        readouts: [
          { label: r`Radio $r = a$`, expr: 'a', decimals: 1 },
          { label: r`Altura $h = 4a - a^2$`, expr: '4*a - a^2', decimals: 2 },
          { label: r`Volumen del cascarón $\approx 2\pi\,r\,h\,w$`, expr: '2*pi*a*(4*a - a^2)*w', decimals: 2 },
        ],
        prompt: r`El \rojo{radio} crece al alejarte del eje, pero la \verde{altura} se achica al acercarte a $x = 4$. El volumen de cada cascarón depende de las dos cosas a la vez.`,
      },
    },

    formulas: [
      r`V = \int_a^b 2\pi\,r\,h\,\dd x`,
      r`V = \int_a^b 2\pi\,x\,\left( f(x) - g(x) \right)\dd x \quad (\text{eje } y)`,
      r`V = \int_a^b 2\pi\,|x - c|\,\left( f(x) - g(x) \right)\dd x \quad (\text{eje } x = c)`,
    ],

    mistakes: [
      {
        wrong: r`Girar $y = x^{2}$, $0 \le x \le 2$, alrededor de $x = 3$: $V = \int_0^2 2\pi\,x\,x^{2}\,\dd x$`,
        right: r`$V = \int_0^2 2\pi\,(3 - x)\,x^{2}\,\dd x$`,
        why: r`El radio es la distancia al **eje de giro**, no al eje $y$. Para $x = 3$ y una región a su izquierda, $r = 3 - x$. Dibuja la franja y mide hasta el eje.`,
      },
      {
        wrong: r`Entre $y = 2x$ y $y = x^{2}$: $V = \int_0^2 2\pi\,x\cdot 2x\,\dd x$`,
        right: r`$V = \int_0^2 2\pi\,x\,(2x - x^{2})\,\dd x$`,
        why: r`La altura del cascarón es la distancia entre las dos curvas: **arriba menos abajo**, no solo la de arriba.`,
      },
      {
        wrong: r`$V = \int_a^b 2\pi\,x\,f(x)\,\dd y$ (mezclar variables)`,
        right: r`$V = \int_a^b 2\pi\,x\,f(x)\,\dd x$`,
        why: r`Con franjas paralelas al eje $y$ el grosor es $\dd x$ y todo debe quedar en términos de $x$. Si el integrando está en $x$, el diferencial también.`,
      },
    ],

    realWorld: r`Es la forma natural de calcular el material de piezas torneadas, anillos, tubos y depósitos con forma de revolución: se «pela» la pieza en capas cilíndricas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'entre-curvas':
        return entreCurvas(rng, level);
      case 'eje-desplazado':
        return ejeDesplazado(rng, level);
      case 'respecto-y':
        return respectoY(rng, level);
      default:
        return bajoCurva(rng, level);
    }
  },
});
