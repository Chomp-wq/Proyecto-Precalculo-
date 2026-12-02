/**
 * Reflexiones, estiramientos y compresiones (verticales y horizontales): y = a·f(m·x).
 * Escribir la ecuación, seguir un punto, identificar la transformación y reconocer la gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, capitalize } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import {
  BASES,
  curve,
  fDef,
  fr,
  lin,
  linDisp,
  polyFn,
  rawCurve,
  sampleDomain,
  sqrtShiftFn,
  type Fn,
} from './_transformaciones-a';

const VARIANTS = ['escribir-ecuacion', 'punto-imagen', 'identificar', 'reconocer-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Pares (a, m): y = a·f(m·x)                                                 */
/* -------------------------------------------------------------------------- */

interface Pair {
  a: Frac;
  m: Frac;
}
const pair = (a: number, m: number, ad = 1, md = 1): Pair => ({ a: Frac.of(a, ad), m: Frac.of(m, md) });
const samePair = (p: Pair, q: Pair): boolean => p.a.equals(q.a) && p.m.equals(q.m);

/** Transformación elemental con su descripción, su regla y una pista. */
interface Op {
  art: string;
  noun: string;
  rule: string;
  hint: string;
}

function opsOf(a: Frac, m: Frac): Op[] {
  const out: Op[] = [];
  if (a.sign() < 0) {
    out.push({
      art: 'una',
      noun: r`reflexión respecto al eje $x$`,
      rule: r`se multiplica $f(x)$ por $-1$`,
      hint: r`Reflejar respecto al eje $x$ cambia el signo de cada altura: se multiplica $f(x)$ por $-1$.`,
    });
  }
  const A = a.abs();
  if (!A.equals(1)) {
    const stretch = A.cmp(1) > 0;
    out.push({
      art: stretch ? 'un' : 'una',
      noun: r`${stretch ? 'estiramiento' : 'compresión'} vertical por un factor de $${fmt.num(A)}$`,
      rule: r`se multiplica $f(x)$ por $${fmt.num(A)}$`,
      hint: r`Un estiramiento o una compresión vertical multiplica toda la función por el factor: $c \cdot f(x)$.`,
    });
  }
  if (m.sign() < 0) {
    out.push({
      art: 'una',
      noun: r`reflexión respecto al eje $y$`,
      rule: r`se cambia $x$ por $-x$ dentro de $f$`,
      hint: r`Reflejar respecto al eje $y$ cambia el signo de cada $x$: se reemplaza $x$ por $-x$ dentro de $f$.`,
    });
  }
  const M = m.abs();
  if (!M.equals(1)) {
    const compress = M.cmp(1) > 0;
    out.push({
      art: compress ? 'una' : 'un',
      noun: r`${compress ? 'compresión' : 'estiramiento'} horizontal por un factor de $${fmt.num(M.inv())}$`,
      rule: compress ? r`se cambia $x$ por $${fmt.num(M)}x$ dentro de $f$` : r`se cambia $x$ por $\frac{x}{${fmt.num(M.inv())}}$ dentro de $f$`,
      hint: r`Cuidado con lo horizontal: el factor que va dentro de $f$ es el **inverso** del factor de la gráfica. Comprimir a la mitad es $f(2x)$ y estirar al doble es $f\left(\frac{x}{2}\right)$.`,
    });
  }
  return out;
}

/** «una reflexión … y un estiramiento …» */
const phrase = (ops: Op[]): string => ops.map((o) => `${o.art} ${o.noun}`).join(' y ');
/** «Reflexión … y estiramiento …» */
const nameOf = (ops: Op[]): string => capitalize(ops.map((o) => o.noun).join(' y '));

/** `-2f(x)`, `f(2x)`, `\frac{1}{2}f(-x)` … */
function genericRhs(p: Pair): string {
  return fmt.coef(p.a, `f(${linDisp(lin(p.m)).tex})`);
}

const MIXED = [-1, 2, 3, Frac.of(1, 2), Frac.of(1, 3)] as const;

function pickPair(rng: Rng, level: Level): Pair {
  if (level === 1) return rng.pick([pair(-1, 1), pair(2, 1), pair(3, 1), pair(1, -1), pair(1, 2), pair(1, 3)]);
  if (level === 2) {
    if (rng.bool(0.25)) return rng.pick([pair(-2, 1), pair(-3, 1), pair(2, -1), pair(-1, 2), pair(1, -2)]);
    return rng.pick([
      pair(-1, 1), pair(2, 1), pair(3, 1), pair(1, 1, 2), pair(1, 1, 3),
      pair(1, -1), pair(1, 2), pair(1, 3), pair(1, 1, 1, 2), pair(1, 1, 1, 3),
    ]);
  }
  // Nivel 3: dos transformaciones.
  if (rng.bool(0.4)) return rng.pick([pair(-2, 1), pair(-3, 1), pair(-1, 1, 2, 1), pair(-1, -1)]);
  const va = rng.pick(MIXED);
  const vm = rng.pick([...MIXED, Frac.of(-1)]);
  const a = fr(va as number | Frac);
  const m = fr(vm as number | Frac);
  return { a, m };
}

/** Confusiones típicas y, si faltan, otros pares del mismo nivel. */
function wrongPairs(rng: Rng, level: Level, right: Pair): Pair[] {
  const cand: Pair[] = [
    { a: right.m, m: right.a }, // confundir lo vertical con lo horizontal
    { a: right.a, m: right.m.inv() }, // invertir el factor horizontal
    { a: right.a.inv(), m: right.m }, // estirar en vez de comprimir
    { a: right.a.neg(), m: right.m },
    { a: right.a, m: right.m.neg() },
  ];
  for (let i = 0; i < 40; i++) cand.push(pickPair(rng, level));
  const out: Pair[] = [];
  const seen: Pair[] = [right, pair(1, 1)];
  for (const c of cand) {
    if (seen.some((s) => samePair(s, c))) continue;
    // Solo valores razonables.
    if ([c.a, c.m].some((v) => v.abs().cmp(4) > 0 || v.isZero())) continue;
    seen.push(c);
    out.push(c);
    if (out.length === 3) break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

interface Chosen {
  fn: Fn;
  poly?: Poly;
}

function pickFn(rng: Rng, level: Level, m: Frac): Chosen {
  const horizontal = !m.equals(1);
  const kinds = !horizontal
    ? level === 1
      ? ['sq', 'abs', 'sqrt', 'cube']
      : level === 2
        ? ['sq', 'abs', 'sqrt', 'cube', 'sqrtShift', 'poly']
        : ['sqrtShift', 'poly', 'poly', 'cube', 'abs']
    : level === 1
      ? ['sqrt', 'sqrtShift']
      : level === 2
        ? ['sqrt', 'sqrtShift', 'poly']
        : ['sqrtShift', 'poly', 'poly'];
  const k = rng.pick(kinds);
  if (k === 'sqrtShift') return { fn: sqrtShiftFn(rng.int(1, 4)) };
  if (k === 'poly') {
    const p = Poly.of(rng.pick([1, 1, 2]), rng.intNZ(-4, 4), 0);
    return { fn: polyFn(p), poly: p };
  }
  return { fn: BASES[k] };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: escribir la ecuación                                           */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  const { a, m } = pickPair(rng, level);
  const { fn, poly } = pickFn(rng, level, m);
  const L = lin(m, 0);
  const g = curve(fn, a, L, 0);
  const ops = opsOf(a, m);
  const expanded = poly ? poly.compose(Poly.monomial(m, 1)).scale(a) : undefined;
  const finalEx = expanded ? expanded.toExpr('x') : g.ex;
  const finalTex = expanded ? expanded.toLatex('x') : g.tex;

  const aAsk = !a.equals(1)
    ? { prompt: r`¿Por qué número se multiplica $f(x)$ (con signo)?`, answer: a.isInt() ? ans.num(a.toNumber()) : ans.frac(a) }
    : { prompt: r`¿Por qué número se multiplica $x$ dentro de $f$ (con signo)?`, answer: m.isInt() ? ans.num(m.toNumber()) : ans.frac(m) };

  const solution = [
    step(
      r`Traduce cada transformación a una regla: ${ops.map((o) => `${o.noun}: ${o.rule}`).join('; ')}.`,
      r`g(x) = ${genericRhs({ a, m })}`,
      aAsk,
    ),
    step(
      m.equals(1)
        ? r`Sustituye $f(x) = ${fn.plain.tex}$ en esa regla.`
        : r`Sustituye $f(x) = ${fn.plain.tex}$ en esa regla, cambiando cada $x$ de $f$ por $${linDisp(L).tex}$.`,
      r`g(x) = ${g.tex}`,
    ),
  ];
  if (expanded) {
    solution.push(step(r`Desarrolla y simplifica (opcional).`, r`g(x) = ${finalTex}`));
  }

  return {
    variant: 'escribir-ecuacion',
    statement: r`La gráfica de $g$ se obtiene aplicando a la gráfica de $${fDef(fn)}$ ${phrase(ops)}. Escribe $g(x)$.`,
    answer: ans.expr(finalEx, { domain: sampleDomain(fn, L) }),
    answerLatex: finalTex,
    oracle: { kind: 'equiv', expr: rawCurve(fn, a, L, 0) },
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints: ops.slice(0, 2).map((o) => o.hint),
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: seguir un punto                                                */
/* -------------------------------------------------------------------------- */

function puntoImagen(rng: Rng, level: Level): Problem {
  const { a, m } = pickPair(rng, level === 1 ? 2 : level);
  let xNew = 1;
  let p = 0;
  for (let i = 0; i < 100; i++) {
    xNew = rng.intNZ(-4, 4);
    const pf = m.mul(xNew);
    if (pf.isInt() && !pf.isZero() && Math.abs(pf.toNumber()) <= 9) {
      p = pf.toNumber();
      break;
    }
  }
  const q = rng.intNZ(-6, 6);
  const yNew = a.mul(q);
  const ops = opsOf(a, m);
  const rhs = genericRhs({ a, m });
  const horizontal = !m.equals(1);

  const xText = horizontal
    ? r`La coordenada $x$ cambia. Para que $g$ use el valor $f(${p})$ hace falta que lo de dentro de $f$ valga $${p}$: se resuelve $${fmt.coef(m, 'x')} = ${p}$.`
    : r`Estas transformaciones solo cambian las alturas, así que la coordenada $x$ del punto no cambia.`;

  return {
    variant: 'punto-imagen',
    statement: r`El punto $P${fmt.point(p, q)}$ está en la gráfica de $f$. ¿Cuáles son las coordenadas del punto de la gráfica de $g(x) = ${rhs}$ que le corresponde?`,
    answer: ans.tuple([xNew, yNew.isInt() ? yNew.toNumber() : yNew]),
    answerLatex: fmt.point(xNew, yNew),
    seconds: 55,
    hints: [
      horizontal
        ? r`Para hallar la $x$ nueva, pregúntate qué $x$ hace que lo de dentro de $f$ sea $${p}$ (la $x$ original). Lo de fuera de $f$ solo afecta a la altura.`
        : r`Lo que está fuera de $f$ afecta a la altura. ¿Cómo cambia $y = ${q}$ al multiplicarla por el factor?`,
      r`Si $f(${p}) = ${q}$, entonces $g(x_{\text{nueva}}) = ${fmt.coef(a, r`f(${p})`)}$.`,
    ],
    solution: [
      step(xText, horizontal ? r`${fmt.coef(m, 'x')} = ${p} \;\Longrightarrow\; x = ${xNew}` : r`x = ${p}`, {
        prompt: r`¿Cuál es la coordenada $x$ del nuevo punto?`,
        answer: ans.num(xNew),
      }),
      step(
        a.equals(1)
          ? r`La coordenada $y$ no cambia (el factor exterior es $1$).`
          : r`La altura se multiplica por el factor exterior $${fmt.num(a)}$: $g(${xNew}) = ${fmt.num(a)} \cdot f(${p}) = ${fmt.num(a)} \cdot ${fmt.paren(q)}$.`,
        r`y = ${fmt.num(yNew)}`,
        { prompt: r`¿Cuál es la coordenada $y$ del nuevo punto?`, answer: yNew.isInt() ? ans.num(yNew.toNumber()) : ans.frac(yNew) },
      ),
      step(r`El punto correspondiente de $g$ es $${fmt.point(xNew, yNew)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: identificar la transformación                                  */
/* -------------------------------------------------------------------------- */

function identificar(rng: Rng, level: Level): Problem {
  const right = pickPair(rng, level);
  const ops = opsOf(right.a, right.m);
  const wrong = wrongPairs(rng, level, right).map((w) => nameOf(opsOf(w.a, w.m)));
  const correct = nameOf(ops);
  return {
    variant: 'identificar',
    statement: r`La gráfica de $g(x) = ${genericRhs(right)}$ se obtiene a partir de la gráfica de $y = f(x)$. ¿Qué transformación se aplica?`,
    answer: ans.choiceFrom(correct, wrong),
    seconds: 40,
    hints: ops.slice(0, 2).map((o) => o.hint),
    solution: [
      step(r`Mira dónde está el cambio: ¿fuera de $f$ (afecta a las alturas) o dentro de $f$ (afecta a las $x$)?`, r`g(x) = ${genericRhs(right)}`),
      step(r`Interprétalo con las reglas: ${ops.map((o) => `${o.noun} (${o.rule})`).join('; ')}.`),
      step(r`La transformación es: **${correct}**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

interface Shape {
  fn: Fn;
  /** Descripción llana de la curva transformada a·f(m·x), para el texto alternativo. */
  alt(a: Frac, m: Frac): string;
}

const plain = (v: Frac): string => (v.isInt() ? `${v.toNumber()}` : `${v.n}/${v.d}`);

const SHAPES: Shape[] = [
  {
    fn: sqrtShiftFn(2),
    alt: (a, m) => {
      const x0 = Frac.of(-2).div(m);
      return `empieza en el punto de abscisa ${plain(x0)} sobre el eje x, avanza hacia la ${m.sign() > 0 ? 'derecha' : 'izquierda'} y ${a.sign() > 0 ? 'sube' : 'baja'}`;
    },
  },
  {
    fn: polyFn(Poly.of(1, -2, -1)),
    alt: (a, m) => {
      const vx = Frac.of(1).div(m);
      const vy = Frac.of(-2).mul(a);
      return `es una parábola con vértice en el punto ${plain(vx)} coma ${plain(vy)} que abre hacia ${a.sign() > 0 ? 'arriba' : 'abajo'}`;
    },
  },
];

function optionFigure(shape: Shape, a: Frac, m: Frac): Figure {
  return graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    fns: [
      { expr: shape.fn.plain.ex, color: 'gris', dashed: true, label: r`f` },
      { expr: curve(shape.fn, a, lin(m), 0).ex, color: 'rojo', label: r`g` },
    ],
    alt: `Curva gris punteada, la gráfica de f, y una curva roja que ${shape.alt(a, m)}.`,
  });
}

function reconocerGrafica(rng: Rng, level: Level): Problem {
  const shape = rng.pick(SHAPES);
  const right = pickPair(rng, level);
  const wrongs = wrongPairs(rng, level, right);
  const options = [right, ...wrongs].map((p) => ({ figure: optionFigure(shape, p.a, p.m) }));
  const ops = opsOf(right.a, right.m);
  return {
    variant: 'reconocer-grafica',
    statement: r`La curva de la figura es la gráfica de $f$. ¿Cuál de las opciones muestra, en rojo, la gráfica de $g(x) = ${genericRhs(right)}$?`,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns: [{ expr: shape.fn.plain.ex, color: 'azul', label: r`f` }],
      alt: `Gráfica azul de la función f. ${shape === SHAPES[0] ? 'Es una curva de raíz cuadrada que empieza en menos dos coma cero y avanza hacia la derecha subiendo.' : 'Es una parábola que abre hacia arriba con vértice en uno coma menos dos.'}`,
    }),
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      ops[0].hint,
      r`Compara un punto fácil de ubicar (el inicio de la curva o el vértice) en la gráfica punteada y en cada opción: ¿hacia dónde se movió y cuánto?`,
    ],
    solution: [
      step(r`Interpreta la ecuación: ${ops.map((o) => `${o.noun} (${o.rule})`).join('; ')}.`, r`g(x) = ${genericRhs(right)}`),
      step(
        shape === SHAPES[0]
          ? r`Sigue el punto donde empieza la curva, $(-2, 0)$: ${right.m.equals(1) ? 'no cambia de lugar horizontalmente' : `su coordenada $x$ pasa a ser $${fmt.num(Frac.of(-2).div(right.m))}$`}; su altura es $0$, así que no cambia.`
          : r`Sigue el vértice, $(1, -2)$: su coordenada $x$ pasa a ser $${fmt.num(Frac.of(1).div(right.m))}$ y su altura pasa a ser $${fmt.num(Frac.of(-2).mul(right.a))}$.`,
      ),
      step(r`Elige la gráfica roja que cumple eso en su punto característico y en su forma (hacia dónde abre o se dirige, y qué tan estirada está).`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/reflexiones-estiramientos',

  lesson: {
    intro: r`Además de moverla, puedes **reflejar** una gráfica (como en un espejo) y **estirarla o comprimirla**. Lo que se hace **fuera** de $f$ cambia las alturas ($-f(x)$, $c\,f(x)$) y lo que se hace **dentro** cambia las $x$ ($f(-x)$, $f(cx)$). Lo de adentro suele ir «al revés» de lo que intuyes, y eso es lo que más cuesta.`,

    visual: {
      text: r`Todas las figuras parten de la misma gráfica \azul{azul} $y = f(x)$ con $f(x) = x^2 - 2x$, cuyo vértice es $(1, -1)$ y cuyos cortes con el eje $x$ son $0$ y $2$. En la primera, la curva \rojo{roja} es $-f(x)$: cada punto pasa al lado contrario del eje $x$. La \verde{verde} es $f(-x)$: cada punto pasa al lado contrario del eje $y$.

En la segunda, la \naranja{naranja} es $2f(x)$: las alturas se duplican y la curva se alarga hacia arriba y abajo, pero sigue cortando el eje $x$ en $0$ y $2$. La \morado{morada} es $\frac{1}{2}f(x)$: se aplana. En la tercera, lo horizontal: la \naranja{naranja} $f(2x)$ se comprime hacia el eje $y$ (corta en $0$ y $1$) y la \morado{morada} $f\left(\frac{x}{2}\right)$ se estira (corta en $0$ y $4$): el factor dentro es el inverso del cambio que ves.`,
      figures: [
        {
          figure: graph({
            x: [-4, 6],
            y: [-4, 6],
            equalAspect: true,
            fns: [
              { expr: 'x^2 - 2x', color: 'azul', label: r`f(x)` },
              { expr: '-(x^2 - 2x)', color: 'rojo', label: r`-f(x)` },
              { expr: 'x^2 + 2x', color: 'verde', label: r`f(-x)` },
            ],
            points: [
              { x: 1, y: -1, color: 'azul' },
              { x: 1, y: 1, color: 'rojo' },
              { x: -1, y: -1, color: 'verde' },
            ],
            alt: `Parábola azul con vértice en uno coma menos uno; su reflejo rojo respecto al eje x, con vértice en uno coma uno y abierta hacia abajo; y su reflejo verde respecto al eje y, con vértice en menos uno coma menos uno.`,
          }),
          caption: r`\rojo{$-f(x)$} refleja respecto al eje $x$ (cambia el signo de $y$). \verde{$f(-x)$} refleja respecto al eje $y$ (cambia el signo de $x$).`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-4, 6],
            equalAspect: true,
            fns: [
              { expr: 'x^2 - 2x', color: 'azul', label: r`f(x)` },
              { expr: '2(x^2 - 2x)', color: 'naranja', label: r`2f(x)` },
              { expr: '(x^2 - 2x)/2', color: 'morado', label: r`\tfrac{1}{2}f(x)` },
            ],
            points: [
              { x: 1, y: -1, color: 'azul' },
              { x: 1, y: -2, color: 'naranja' },
              { x: 1, y: -0.5, color: 'morado' },
            ],
            alt: `Parábola azul con vértice en uno coma menos uno; una parábola naranja más angosta con vértice en uno coma menos dos y una parábola morada más ancha con vértice en uno coma menos un medio. Las tres cortan el eje x en cero y dos.`,
          }),
          caption: r`Estiramiento y compresión vertical: \naranja{$2f(x)$} duplica las alturas; \morado{$\frac{1}{2}f(x)$} las reduce a la mitad. Los cortes con el eje $x$ no se mueven.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-4, 6],
            equalAspect: true,
            fns: [
              { expr: 'x^2 - 2x', color: 'azul', label: r`f(x)` },
              { expr: '(2x)^2 - 2*(2x)', color: 'naranja', label: r`f(2x)` },
              { expr: '(x/2)^2 - 2*(x/2)', color: 'morado', label: r`f(x/2)` },
            ],
            points: [
              { x: 2, y: 0, color: 'azul' },
              { x: 1, y: 0, color: 'naranja' },
              { x: 4, y: 0, color: 'morado' },
            ],
            alt: `Parábola azul que corta el eje x en cero y dos; una parábola naranja más angosta que lo corta en cero y uno; y una parábola morada más ancha que lo corta en cero y cuatro.`,
          }),
          caption: r`Compresión y estiramiento horizontal: \naranja{$f(2x)$} comprime a la mitad (el corte en $2$ pasa a $1$); \morado{$f\left(\frac{x}{2}\right)$} estira al doble (el corte pasa a $4$).`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en la gráfica como una fotografía. Reflejarla es voltear la foto como en un espejo. Si cambias el signo de la función, volteas la foto de arriba hacia abajo: lo que estaba arriba del eje equis queda abajo. Si cambias el signo de la equis dentro de la función, la volteas de izquierda a derecha. ' +
        'Estirar y comprimir es como jalar la foto. Si multiplicas la función por dos, todas las alturas se duplican: estiras verticalmente. Si la multiplicas por un medio, se aplana. Eso es lo intuitivo. ' +
        'Lo que engaña es lo horizontal. Si metes un dos dentro, efe de dos equis, la gráfica se comprime a la mitad, no se estira. Piénsalo así: ahora basta con la mitad de equis para llegar a la misma altura. ' +
        'Resumen: afuera, lo normal; adentro, al revés.',
      mnemonic: 'Afuera, lo normal; adentro, al revés.',
      selfTalk: 'Explica con tus palabras por qué efe de dos equis comprime la gráfica en lugar de estirarla.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ una función y $c > 0$. Las transformaciones básicas de la gráfica de $y = f(x)$ son:

- $y = -f(x)$: reflexión respecto al eje $x$.
- $y = f(-x)$: reflexión respecto al eje $y$.
- $y = c\,f(x)$: estiramiento vertical si $c > 1$; compresión vertical si $0 < c < 1$. El factor es $c$.
- $y = f(cx)$: compresión horizontal si $c > 1$; estiramiento horizontal si $0 < c < 1$. El factor es $\frac{1}{c}$.

Un punto $(a, b)$ de la gráfica de $f$ se transforma en $(a, -b)$, $(-a, b)$, $(a, cb)$ y $\left(\frac{a}{c}, b\right)$, respectivamente. Las dos primeras reflexiones pueden combinarse con las últimas: $y = a\,f(mx)$ envía $(p, q)$ a $\left(\frac{p}{m}, aq\right)$.

**Procedimiento para escribir $g$.**

1. Separa lo que afecta a las alturas (se multiplica $f(x)$ por un número) de lo que afecta a las $x$ (se cambia $x$ por $mx$ dentro de $f$).
2. Para lo horizontal usa el **inverso** del factor de la gráfica: comprimir por un factor $\frac{1}{n}$ es $f(nx)$ y estirar por un factor $n$ es $f\left(\frac{x}{n}\right)$.
3. Sustituye $f$ y simplifica si hace falta.

**Notas.**

- Los cortes con el eje $x$ no cambian en las transformaciones verticales; el corte con el eje $y$ no cambia en las horizontales.
- Si la función es par, $f(-x) = f(x)$ y la reflexión respecto al eje $y$ no cambia la gráfica.
- El factor $0$ no es una transformación válida: aplasta la gráfica en una recta.`,
      terms: [
        { term: 'Reflexión', def: r`Transformación que voltea la gráfica respecto a un eje, como un espejo.` },
        { term: 'Estiramiento', def: r`Transformación que aleja los puntos de un eje en un factor mayor que $1$ (vertical u horizontal).` },
        { term: 'Compresión', def: r`Transformación que acerca los puntos a un eje en un factor entre $0$ y $1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $a$ y $b$ la curva roja es $g(x) = a\,f(bx)$, donde la azul punteada es $f(x) = \sqrt{x + 2}$. **Predice** antes de mover y comprueba: 1) deja $b = 1$ y pon $a = -1$: ¿qué reflexión es? 2) deja $a = 1$ y pon $b = -1$: ¿qué reflexión es ahora? 3) $a = 2$ con $b = 1$ y luego $a = 1$ con $b = 2$: ¿cuál de las dos alarga la curva hacia arriba y cuál la comprime hacia el eje $y$? 4) Con $b = 0.5$, ¿la curva se estira o se comprime? Describe con tus palabras qué hace $a$ y qué hace $b$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-6, 6],
          equalAspect: true,
          fns: [
            { expr: 'sqrt(x + 2)', color: 'gris', dashed: true, label: r`f` },
            { expr: 'a*sqrt(b*x + 2)', color: 'rojo', label: r`g` },
          ],
          alt: `Curva gris punteada de raíz cuadrada que empieza en menos dos coma cero y curva roja g igual a a por f de b por x, que cambia según los deslizadores.`,
        }),
        readouts: [
          { label: r`Factor vertical $a$`, expr: 'a', decimals: 1 },
          { label: r`Factor dentro de $f$, $b$`, expr: 'b', decimals: 1 },
        ],
        prompt: r`La curva roja es $g(x) = a\,f(bx)$. ¿Qué cambia cuando $a$ es negativo? ¿Y cuando $b$ es negativo? ¿Qué pasa con la curva si $|b| > 1$?`,
      },
    },

    formulas: [
      r`y = -f(x) \;\; \text{(eje } x\text{)} \qquad y = f(-x) \;\; \text{(eje } y\text{)}`,
      r`y = c\,f(x): \text{ factor vertical } c`,
      r`y = f(cx): \text{ factor horizontal } \tfrac{1}{c}`,
      r`(p, q) \;\longrightarrow\; \left(\tfrac{p}{m},\ a q\right) \text{ en } y = a\,f(mx)`,
    ],

    mistakes: [
      {
        wrong: r`$y = f(2x)$ estira la gráfica al doble en horizontal.`,
        right: r`$y = f(2x)$ comprime la gráfica a la mitad en horizontal.`,
        why: r`Con $2x$ dentro, la función alcanza cada valor con la mitad de $x$. Lo horizontal va al revés: el factor que ves dentro es el inverso del factor de la gráfica.`,
      },
      {
        wrong: r`$y = f(-x)$ refleja la gráfica respecto al eje $x$.`,
        right: r`$y = f(-x)$ refleja respecto al eje $y$; $y = -f(x)$ es la que refleja respecto al eje $x$.`,
        why: r`El signo menos que cambia las $x$ voltea la gráfica de izquierda a derecha (eje $y$); el que cambia las alturas la voltea de arriba abajo (eje $x$).`,
      },
      {
        wrong: r`Si $(4, 6)$ está en $f$, entonces $(8, 6)$ está en $y = f(2x)$.`,
        right: r`$(2, 6)$ está en $y = f(2x)$.`,
        why: r`Hace falta $2x = 4$, o sea $x = 2$. Para ubicar el punto nuevo, resuelve «lo de dentro $=$ la $x$ original».`,
      },
    ],

    realWorld: r`Cambiar la escala de un gráfico (ampliar la altura o comprimir el eje del tiempo) es un estiramiento o una compresión; también al reproducir un audio al doble de rapidez, su onda se comprime horizontalmente, $f(2t)$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'punto-imagen':
        return puntoImagen(rng, level);
      case 'identificar':
        return identificar(rng, level);
      case 'reconocer-grafica':
        return reconocerGrafica(rng, level);
      default:
        return escribirEcuacion(rng, level);
    }
  },
});
