/**
 * Integrales dobles sobre regiones generales: regiones de tipo I y tipo II.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, ex } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  barTex, factorTex, iterate, iteratedTex, mono, nice, other, P, polyTex, regionFigure, regionOracle, regionTex, setTex, shape, sumEx, sumTex, term,
  type Shape, type Term, type Var,
} from './_integrales-multiples-a';

const VARIANTS = ['tipo-uno', 'tipo-dos', 'plantear-limites'] as const;
type Variant = (typeof VARIANTS)[number];

/** Región con variable exterior `u` (la interior es la otra). */
function makeShape(rng: Rng, level: Level, u: Var): Shape {
  const v = other(u);
  const x = Poly.x();
  const U = u;
  const V = v;
  const eq = (lhs: string, rhs: string): string => `${lhs} = ${rhs}`;
  const kind =
    level === 1
      ? rng.pick(['triangulo', 'parabola', 'entre-rectas'])
      : level === 2
        ? rng.pick(['recta-parabola', 'entre-rectas', 'parabola', 'hipotenusa'])
        : rng.pick(u === 'x' ? ['recta-parabola', 'techo-parabola', 'hipotenusa'] : ['recta-parabola', 'parabola-recta-desplazada', 'hipotenusa']);
  if (kind === 'triangulo') {
    const m = rng.int(1, 3);
    const a = rng.int(1, 3);
    return shape(u, 0, a, P(0), mono(m, 1), [eq(V, fmt.coef(m, U)), eq(V, '0'), eq(U, `${a}`)]);
  }
  if (kind === 'parabola') {
    const a = rng.int(1, level === 1 ? 2 : 3);
    const c = rng.int(1, 3);
    return shape(u, 0, a, P(0), mono(c, 2), [eq(V, fmt.coef(c, `${U}^{2}`)), eq(V, '0'), eq(U, `${a}`)]);
  }
  if (kind === 'entre-rectas') {
    const m1 = rng.int(1, 2);
    const m2 = m1 + rng.int(1, 2);
    const a = rng.int(1, 3);
    return shape(u, 0, a, mono(m1, 1), mono(m2, 1), [eq(V, fmt.coef(m1, U)), eq(V, fmt.coef(m2, U)), eq(U, `${a}`)]);
  }
  if (kind === 'recta-parabola') {
    const k = rng.int(1, 4);
    return shape(u, 0, k, mono(1, 2), mono(k, 1), [eq(V, `${U}^{2}`), eq(V, fmt.coef(k, U))]);
  }
  if (kind === 'hipotenusa') {
    const a = rng.int(1, 5);
    return shape(u, 0, a, P(0), Poly.constant(a).sub(x), [r`x + y = ${a}`, eq(U, '0'), eq(V, '0')]);
  }
  if (kind === 'techo-parabola') {
    const c = rng.int(1, 2);
    return shape(u, -c, c, mono(1, 2), Poly.constant(c * c), [eq(V, `${U}^{2}`), eq(V, `${c * c}`)]);
  }
  // x = y² y x = y + k: se cortan en las raíces enteras de t² − t − k = 0.
  const [lo, hi] = rng.pick<[number, number]>([[-1, 2], [-2, 3], [-3, 4], [-1, 3], [-3, 2]]);
  const k = -lo * hi;
  const sh = hi + lo; // t² − sh·t − k = 0
  const line = mono(sh, 1).add(Poly.constant(k));
  return shape(u, lo, hi, mono(1, 2), line, [eq(V, `${U}^{2}`), eq(V, line.toLatex(U))]);
}

function integrand(rng: Rng, level: Level): Term[] {
  if (level === 1) {
    return [rng.pick([term(rng.int(1, 6), 1, 0), term(rng.int(1, 6), 0, 1), term(rng.int(2, 8), 1, 1), term(rng.int(2, 9), 0, 0)])];
  }
  if (level === 2) {
    return rng.pick([
      [term(rng.int(2, 8), 1, 1)],
      [term(rng.int(1, 6), 1, 0), term(rng.int(1, 6), 0, 1)],
      [term(rng.int(1, 6), 0, 1)],
      [term(rng.int(1, 6), 2, 0)],
      [term(rng.int(1, 4), 1, 0), term(rng.int(1, 3), 0, 0)],
    ]);
  }
  return rng.pick([
    [term(rng.int(2, 6), 1, 1)],
    [term(rng.int(1, 6), 2, 0), term(rng.intNZ(-4, 4), 0, 1)],
    [term(rng.int(1, 6), 0, 1), term(rng.intNZ(-4, 4), 0, 0)],
    [term(rng.int(1, 4), 1, 0), term(rng.int(1, 6), 0, 1)],
  ]);
}

/** `$a$, $b$ y $c$` */
const wallsTex = (w: string[]): string => fmt.list(w.map((e) => `$${e}$`));

const typeName = (u: Var): string => (u === 'x' ? 'tipo I' : 'tipo II');

const regionAlt = (g: Shape): string =>
  `Región sombreada de ${typeName(g.outer)}: ${g.outer === 'x' ? 'cada corte vertical va de la curva inferior a la superior' : 'cada corte horizontal va de la curva izquierda a la derecha'}.`;

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: evaluar sobre una región                                  */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level, u: Var): Problem {
  let g = shape('x', 0, 2, P(0), mono(1, 1), ['y = x', 'y = 0', 'x = 2']);
  let f: Term[] = [term(2, 1, 0)];
  for (let i = 0; i < 100; i++) {
    g = makeShape(rng, level, u);
    f = integrand(rng, level);
    if (nice(iterate(f, g).value, 60, 2500)) break;
  }
  const v = other(u);
  const { F, inner, G, value } = iterate(f, g);
  const lo = polyTex(g.lo, u);
  const hi = polyTex(g.hi, u);
  const upperOnly = iterate(f, { ...g, lo: Poly.constant(0) }).value;
  const traps =
    upperOnly.equals(value) || upperOnly.isZero()
      ? []
      : [{ answer: ex.frac(upperOnly.n, upperOnly.d), message: r`Parece que omitiste el límite inferior de la integral interior, que aquí es $${v} = ${lo}$ y no $0$.` }];
  const desc =
    level === 1
      ? r`$$${setTex(g)}$$`
      : r`$D$ es la región acotada por ${wallsTex(g.walls)}.`;
  const lead = r`Calcula $\displaystyle\iint_D ${factorTex(f) || '1'}\,dA$, donde `;
  return {
    variant: u === 'x' ? 'tipo-uno' : 'tipo-dos',
    statement: level === 1 ? `${lead}${desc} Escribe tu respuesta como entero o fracción simplificada.` : `${lead}${desc} Plantéala como región de ${typeName(u)} y escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(value.n, value.d),
    oracle: regionOracle(sumEx(f), g),
    traps,
    seconds: level === 1 ? 140 : level === 2 ? 200 : 240,
    hints: [
      u === 'x'
        ? r`Tipo I: dibuja la región y traza un segmento vertical. Dónde entra y dónde sale dan los límites de $y$, en función de $x$.`
        : r`Tipo II: dibuja la región y traza un segmento horizontal. Dónde entra y dónde sale dan los límites de $x$, en función de $y$.`,
      r`Los límites de la integral de afuera son siempre números: el menor y el mayor valor de $${u}$ en toda la región.`,
    ],
    solution: [
      step(
        r`Describe $D$ como región de ${typeName(u)}: $${u}$ va de $${fmt.num(g.a)}$ a $${fmt.num(g.b)}$ y, para cada $${u}$, $${v}$ va de $${lo}$ a $${hi}$. Con eso queda planteada la integral.`,
        regionTex(f, g),
        undefined,
        regionFigure(g, regionAlt(g)),
      ),
      step(r`Integra respecto a $${v}$, con $${u}$ constante.`, barTex(sumTex(F), v, lo, hi)),
      step(r`Sustituye el límite de arriba, resta lo que sale al sustituir el de abajo y simplifica.`, inner.toLatex(u), {
        prompt: r`¿Cuánto vale la integral interior (en función de $${u}$)?`,
        answer: ans.expr(inner.toExpr(u), { vars: [u] }),
      }),
      step(r`Integra el resultado respecto a $${u}$.`, r`${barTex(G.toLatex(u), u, fmt.num(g.a), fmt.num(g.b))}`),
      step(r`Evalúa en los límites y resta.`, r`${fmt.num(G.eval(g.b))} - ${fmt.paren(G.eval(g.a))} = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: plantear los límites                                           */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const u: Var = level === 1 ? 'x' : rng.bool() ? 'x' : 'y';
  const g = makeShape(rng, level, u);
  const v = other(u);
  const order = `d${v}\\,d${u}`;
  const lo = g.lo.toExpr(u);
  const hi = g.hi.toExpr(u);
  const loT = polyTex(g.lo, u);
  const hiT = polyTex(g.hi, u);
  const a = fmt.num(g.a);
  const b = fmt.num(g.b);
  const mid = g.a.add(g.b).div(2);
  const meets = g.hi.sub(g.lo);
  const atA = meets.eval(g.a).isZero();
  const atB = meets.eval(g.b).isZero();
  const equation = `${loT} = ${hiT}`;
  const crossing =
    atA && atB
      ? step(r`Busca dónde se cortan las dos curvas: ahí empieza y termina la región. Iguala y resuelve.`, r`${equation} \;\Rightarrow\; ${u} = ${a},\ ${u} = ${b}`)
      : atA || atB
        ? step(r`Las dos fronteras que forman los límites interiores se cortan en $${u} = ${atA ? a : b}$; el otro extremo de la región es $${u} = ${atA ? b : a}$, marcado por la otra frontera.`, r`${a} \le ${u} \le ${b}`)
        : step(r`Las fronteras marcan el recorrido de $${u}$ en la región: empieza en $${a}$ y termina en $${b}$.`, r`${a} \le ${u} \le ${b}`);
  return {
    variant: 'plantear-limites',
    statement: r`$D$ es la región acotada por ${wallsTex(g.walls)}. Plantea la integral $\iint_D f\,dA$ en el orden $${order}$: $$\int_{A}^{B}\int_{g_1}^{g_2} f(x,y)\,${order}$$ Escribe los cuatro límites.`,
    answer: ans.multi([
      [r`Límite inferior interior $g_1$ (depende de $${u}$)`, ans.expr(lo, { vars: [u] })],
      [r`Límite superior interior $g_2$ (depende de $${u}$)`, ans.expr(hi, { vars: [u] })],
      [r`Límite inferior exterior $A$`, ans.num(g.a.toNumber())],
      [r`Límite superior exterior $B$`, ans.num(g.b.toNumber())],
    ]),
    traps: [
      { answer: [hi, lo, a, b], message: r`Invertiste los límites interiores: abajo va la frontera ${u === 'x' ? 'inferior' : 'izquierda'} y arriba la ${u === 'x' ? 'superior' : 'derecha'}.` },
    ],
    seconds: level === 1 ? 80 : level === 2 ? 120 : 150,
    hints: [
      r`Dibuja las fronteras. En el orden $${order}$ traza un segmento ${u === 'x' ? 'vertical' : 'horizontal'}: su entrada y su salida son $g_1$ y $g_2$.`,
      r`$A$ y $B$ son el menor y el mayor valor de $${u}$ en la región; suelen estar donde se cortan dos fronteras.`,
    ],
    solution: [
      crossing,
      step(
        r`Con un valor intermedio, por ejemplo $${u} = ${fmt.num(mid)}$, compara las dos curvas para saber cuál va ${u === 'x' ? 'abajo' : 'a la izquierda'} y cuál ${u === 'x' ? 'arriba' : 'a la derecha'}.`,
        r`g_1(${u}) = ${loT} \le ${v} \le g_2(${u}) = ${hiT}`,
        { prompt: r`¿Cuál es el límite ${u === 'x' ? 'superior' : 'derecho'} $g_2(${u})$?`, answer: ans.expr(hi, { vars: [u] }) },
        regionFigure(g, regionAlt(g)),
      ),
      step(r`Escribe la integral: afuera los límites constantes y adentro las curvas.`, iteratedTex('f(x,y)', u, a, b, loT, hiT)),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/regiones-generales',
  lesson: {
    intro: r`Muchas regiones no son rectángulos: triángulos, zonas entre una recta y una parábola, etcétera. La integral doble se sigue calculando como integral iterada, solo que ahora los límites de adentro son curvas que dependen de la variable de afuera. El reto principal es describir bien la región.`,
    visual: {
      text: r`Mira la región azul. En el **tipo I** la recorres con segmentos verticales: cada uno entra por la curva roja $\rojo{y = x^{2}}$ y sale por la curva azul $\azul{y = 2x}$. En el **tipo II** la recorres con segmentos horizontales: entran por la izquierda en $\azul{x = y/2}$ y salen por la derecha en $\rojo{x = \sqrt{y}}$. Cada curva conserva su color: solo cambia la variable despejada. Es la misma región, descrita de dos maneras.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 2.6],
            y: [-0.5, 4.5],
            areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'azul' }],
            fns: [
              { expr: 'x^2', color: 'rojo', domain: [0, 2.1], label: 'y = x^{2}' },
              { expr: '2x', color: 'azul', domain: [0, 2.2], label: 'y = 2x' },
            ],
            segments: [{ from: [1, 1], to: [1, 2], color: 'naranja', arrow: true }],
            alt: 'Región entre la parábola y la recta, de equis cero a dos, con un segmento vertical naranja que va de la parábola a la recta.',
          }),
          caption: r`Tipo I: el segmento naranja va de abajo ($\rojo{x^{2}}$) hacia arriba ($\azul{2x}$).`,
        },
        {
          figure: graph({
            x: [-0.5, 2.6],
            y: [-0.5, 4.5],
            areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'azul' }],
            fns: [
              { expr: 'x^2', color: 'rojo', domain: [0, 2.1], label: r`x = \sqrt{y}` },
              { expr: '2x', color: 'azul', domain: [0, 2.2], label: 'x = y/2' },
            ],
            segments: [{ from: [1, 2], to: [1.414, 2], color: 'naranja', arrow: true }],
            alt: 'La misma región con un segmento horizontal naranja que va de la recta, a la izquierda, a la parábola, a la derecha.',
          }),
          caption: r`Tipo II: el segmento naranja va de la izquierda ($\azul{y/2}$) a la derecha ($\rojo{\sqrt{y}}$).`,
        },
      ],
    },
    auditory: {
      script: 'Imagina que pintas una figura rara con una brocha delgadita. Si pasas la brocha de abajo hacia arriba, cada pincelada empieza en una curva y termina en otra. Esas dos curvas son los límites de adentro. Luego mueves la brocha de izquierda a derecha, desde la primera pincelada hasta la última. Esos dos números son los límites de afuera. A eso se le llama región de tipo uno. Si en cambio pintas con pinceladas acostadas, de izquierda a derecha, y vas subiendo, es una región de tipo dos. La regla de oro es muy corta: los límites de afuera son números y los de adentro pueden depender de la variable de afuera. Antes de escribir cualquier integral, dibuja la región. Un dibujo de treinta segundos te ahorra muchos errores.',
      mnemonic: 'Afuera números, adentro curvas.',
      selfTalk: '¿Cómo decides qué curva es el límite de abajo y cuál es el de arriba?',
    },
    reading: {
      text: r`**Región de tipo I.** $D = \{(x,y): a \le x \le b,\ g_1(x) \le y \le g_2(x)\}$, con $g_1, g_2$ continuas. Entonces
$$\iint_D f\,dA = \int_a^b\int_{g_1(x)}^{g_2(x)} f(x,y)\,dy\,dx$$

**Región de tipo II.** $D = \{(x,y): c \le y \le d,\ h_1(y) \le x \le h_2(y)\}$, con $h_1, h_2$ continuas. Entonces
$$\iint_D f\,dA = \int_c^d\int_{h_1(y)}^{h_2(y)} f(x,y)\,dx\,dy$$

**Procedimiento.**
1. Dibuja las fronteras y halla sus puntos de corte.
2. Elige el tipo: segmentos verticales (I) u horizontales (II).
3. Escribe los límites interiores como funciones y los exteriores como números.
4. Integra de adentro hacia afuera.

**Notas.** Los límites exteriores nunca pueden contener variables. Muchas regiones son de ambos tipos; otras conviene partirlas en dos. Si $f = 1$, la integral da el área de $D$.`,
      terms: [
        { term: 'Región de tipo I', def: r`Región entre dos funciones de $x$ sobre un intervalo de $x$.` },
        { term: 'Región de tipo II', def: r`Región entre dos funciones de $y$ sobre un intervalo de $y$.` },
      ],
    },
    kinesthetic: {
      activity: r`Dibuja en papel la región entre $y = x$ y $y = x^{2}$. Raya cinco segmentos verticales y anota dónde empieza y termina cada uno. Haz otro dibujo con cinco segmentos horizontales. Plantea las dos integrales con $f = 1$, calcúlalas y comprueba que dan la misma área. Luego mueve el deslizador y observa cómo cambia el segmento.`,
      explore: {
        params: [{ name: 'a', min: 0.1, max: 1.9, step: 0.1, value: 1 }],
        graph: graph({
          x: [-0.5, 2.6],
          y: [-0.5, 4.5],
          areas: [{ expr: '2x', expr2: 'x^2', from: 0, to: 2, color: 'azul' }],
          fns: [
            { expr: 'x^2', color: 'rojo', domain: [0, 2.1] },
            { expr: '2x', color: 'azul', domain: [0, 2.2] },
          ],
          segments: [{ from: ['a', 'a^2'], to: ['a', '2a'], color: 'naranja', arrow: true }],
          alt: 'Región entre una parábola y una recta con un segmento vertical naranja que se puede mover.',
        }),
        readouts: [
          { label: 'El segmento entra en $y =$', expr: 'a^2', decimals: 2 },
          { label: 'El segmento sale en $y =$', expr: '2a', decimals: 2 },
          { label: 'Largo del segmento', expr: '2a - a^2', decimals: 2 },
        ],
        prompt: r`¿En qué valor de $x$ es más largo el segmento? ¿Qué pasa en los extremos de la región?`,
      },
    },
    formulas: [
      r`\iint_D f\,dA = \int_a^b\int_{g_1(x)}^{g_2(x)} f(x,y)\,dy\,dx`,
      r`\iint_D f\,dA = \int_c^d\int_{h_1(y)}^{h_2(y)} f(x,y)\,dx\,dy`,
      r`A(D) = \iint_D 1\,dA`,
    ],
    mistakes: [
      {
        wrong: r`$\int_0^{2x}\int_0^2 f\,dx\,dy$`,
        right: r`$\int_0^2\int_0^{2x} f\,dy\,dx$`,
        why: r`La integral de afuera debe dar un número: sus límites no pueden tener variables.`,
      },
      {
        wrong: r`Entre $y = x^{2}$ y $y = x$ con $0 \le x \le 1$: $\int_{x}^{x^{2}}$`,
        right: r`$\int_{x^{2}}^{x}$`,
        why: r`En $(0,1)$ se cumple $x^{2} < x$. Prueba un punto para saber cuál curva va abajo.`,
      },
    ],
    realWorld: r`El área, la masa o la población de un terreno de forma irregular se calculan describiendo su contorno con curvas e integrando dentro de él.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'plantear-limites') return plantear(rng, level);
    return evaluar(rng, level, v === 'tipo-uno' ? 'x' : 'y');
  },
});
