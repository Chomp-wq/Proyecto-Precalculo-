/**
 * Ecuación de la recta tangente y de la recta normal en un punto.
 * La pendiente f′(a) se obtiene con la definición (aún sin reglas de derivación).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  dAt, dEx, fnAt, fnEx, fnTex, pickPoint, polyFn, quotientTex, randPoly, randRat, randSqrt, substTex, type Fn,
} from './_derivada-a';

const VARIANTS = ['tangente', 'normal', 'corte-eje'] as const;
type Variant = (typeof VARIANTS)[number];

interface Case {
  fn: Fn;
  a: number;
  fA: Frac;
  m: Frac;
}

/** Función, punto, valor y pendiente con números razonables para la recta. */
function pickCase(rng: Rng, level: Level): Case {
  for (let i = 0; i < 300; i++) {
    let fn: Fn;
    if (level === 1) fn = polyFn(randPoly(rng, 1));
    else if (level === 2) fn = rng.bool(0.65) ? polyFn(randPoly(rng, 2)) : randRat(rng, 2);
    else fn = rng.pick([() => polyFn(randPoly(rng, 3)), () => randRat(rng, 3), () => randSqrt(rng, 3), () => randSqrt(rng, 2)])();
    const a = pickPoint(rng, fn, { range: [-3, 3], nonzeroDeriv: true });
    const fA = fnAt(fn, a);
    const m = dAt(fn, a);
    if (m.isZero()) continue;
    if (level === 1 && (m.d !== 1 || fA.d !== 1)) continue;
    if (m.d > 4 || fA.d > 4 || Math.abs(m.n) > 14 || Math.abs(fA.toNumber()) > 14) continue;
    return { fn, a, fA, m };
  }
  const fn = polyFn(Poly.of(1, 0, 0));
  return { fn, a: 1, fA: Frac.of(1), m: Frac.of(2) };
}

/** Figura: la curva y el punto de tangencia (sin revelar la recta). */
function curveFigure(c: Case) {
  const fy = c.fA.toNumber();
  return graph({
    x: [c.a - 5, c.a + 5],
    y: [Math.floor(fy) - 6, Math.ceil(fy) + 6],
    fns: [{ expr: fnEx(c.fn), color: 'azul' }],
    points: [{ x: c.a, y: fy, color: 'rojo', label: r`P${fmt.point(c.a, c.fA)}` }],
    alt: `Gráfica de la función con el punto P marcado en rojo sobre la curva, donde x vale ${c.a}.`,
  });
}

/** Los dos primeros pasos comunes: punto de tangencia y pendiente por definición. */
function baseSteps(c: Case) {
  const { fn, a, fA, m } = c;
  return [
    step(
      r`Punto de tangencia: calcula $f(${a})$ sustituyendo $x = ${a}$. El punto es $P${fmt.point(a, fA)}$.`,
      r`f(${a}) = ${substTex(fn, a)} = ${fmt.num(fA)}`,
      { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fA) },
    ),
    step(
      r`Pendiente de la tangente: es $f'(${a})$. Con la definición, simplifica el cociente de diferencias (cancelando $h$) y haz $h \to 0$.`,
      r`f'(${a}) = \lim_{h \to 0} \frac{f(${a} + h) - f(${a})}{h} = \lim_{h \to 0} ${fn.kind === 'poly' ? r`\left(${quotientTex(fn, a)}\right)` : quotientTex(fn, a)} = ${fmt.num(m)}`,
      { prompt: r`¿Cuánto vale $f'(${a})$, la pendiente de la tangente?`, answer: ans.frac(m) },
    ),
  ];
}

const HINT_SLOPE = (a: number) =>
  r`La pendiente de la tangente en $x = ${a}$ es $f'(${a})$: calcúlala con la definición, $\lim_{h \to 0} \frac{f(${a} + h) - f(${a})}{h}$.`;

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

function tangente(rng: Rng, level: Level): Problem {
  const c = pickCase(rng, level);
  const { fn, a, fA, m } = c;
  const b = fA.sub(m.mul(a));
  const line = Poly.of(m, b);
  return {
    variant: 'tangente',
    oracle: { kind: 'tangent', f: fnEx(fn), at: { x: a } },
    statement: r`Halla la ecuación de la recta tangente a la gráfica de $f(x) = ${fnTex(fn)}$ en el punto donde $x = ${a}$. Calcula la pendiente con la definición de la derivada y escribe la ecuación en la forma $y = mx + b$.`,
    figure: curveFigure(c),
    answer: ans.eq('y', line.toExpr('x'), 'explicit'),
    seconds: level === 1 ? 150 : level === 2 ? 200 : 260,
    hints: [
      HINT_SLOPE(a),
      r`Con el punto $P${fmt.point(a, fA)}$ y la pendiente $m$, usa $y - y_0 = m(x - x_0)$ y despeja $y$.`,
    ],
    solution: [
      ...baseSteps(c),
      step(
        r`Ecuación punto-pendiente con $P${fmt.point(a, fA)}$ y $m = ${fmt.num(m)}$.`,
        r`y - ${fmt.paren(fA)} = ${fmt.paren(m)}\left(x - ${fmt.paren(a)}\right)`,
      ),
      step(
        r`Distribuye y despeja $y$ para llegar a la forma $y = mx + b$.`,
        r`y = ${line.toLatex('x')}`,
        { prompt: r`¿Cuánto vale la ordenada al origen $b$?`, answer: ans.frac(b) },
      ),
    ],
  };
}

function normal(rng: Rng, level: Level): Problem {
  const c = pickCase(rng, level);
  const { fn, a, fA, m } = c;
  const mn = m.inv().neg();
  const bn = fA.sub(mn.mul(a));
  const line = Poly.of(mn, bn);
  return {
    variant: 'normal',
    // La normal avanza (m, -1) desde P: es perpendicular a (1, m).
    oracle: { kind: 'through', points: [{ x: a, y: fA.toNumber() }, { x: a + m.toNumber(), y: fA.toNumber() - 1 }] },
    statement: r`La **recta normal** a una curva en un punto es la perpendicular a la tangente en ese punto. Halla la ecuación de la recta normal a la gráfica de $f(x) = ${fnTex(fn)}$ en el punto donde $x = ${a}$, en la forma $y = mx + b$.`,
    figure: curveFigure(c),
    answer: ans.eq('y', line.toExpr('x'), 'explicit'),
    seconds: level === 1 ? 170 : level === 2 ? 220 : 280,
    hints: [
      HINT_SLOPE(a),
      r`Dos rectas perpendiculares (no verticales ni horizontales) tienen pendientes que multiplicadas dan $-1$: la normal usa el recíproco negativo de la pendiente de la tangente.`,
    ],
    solution: [
      ...baseSteps(c),
      step(
        r`La normal es perpendicular a la tangente: su pendiente es el recíproco negativo de $f'(${a}) = ${fmt.num(m)}$.`,
        r`m = ${fmt.num(m)} \ \Longrightarrow\ m_{\perp} = -\frac{1}{m} = ${fmt.num(mn)}`,
        { prompt: r`¿Cuál es la pendiente de la normal?`, answer: ans.frac(mn) },
      ),
      step(
        r`Con el punto $P${fmt.point(a, fA)}$ y la pendiente $${fmt.num(mn)}$, escribe la ecuación punto-pendiente y despeja $y$.`,
        r`y - ${fmt.paren(fA)} = ${fmt.paren(mn)}\left(x - ${fmt.paren(a)}\right) \ \Longrightarrow\ y = ${line.toLatex('x')}`,
      ),
    ],
  };
}

function corteEje(rng: Rng, level: Level): Problem {
  let c = pickCase(rng, level);
  for (let i = 0; i < 100; i++) {
    const x0 = Frac.of(c.a).sub(c.fA.div(c.m));
    if (!x0.isZero() && x0.d <= 4 && Math.abs(x0.toNumber()) <= 20) break;
    c = pickCase(rng, level);
  }
  const { fn, a, fA, m } = c;
  const b = fA.sub(m.mul(a));
  const line = Poly.of(m, b);
  const x0 = b.neg().div(m);
  return {
    variant: 'corte-eje',
    statement: r`La recta tangente a la gráfica de $f(x) = ${fnTex(fn)}$ en el punto donde $x = ${a}$ corta al eje $x$ en un punto. ¿Cuál es la coordenada $x$ de ese punto? Escribe entero o fracción simplificada.`,
    figure: curveFigure(c),
    answer: ans.frac(x0),
    oracle: { kind: 'value', expr: `x - (${fnEx(fn)})/(${dEx(fn)})`, at: { x: a } },
    seconds: level === 1 ? 170 : 240,
    hints: [
      HINT_SLOPE(a),
      r`Escribe la ecuación de la tangente $y = mx + b$ y haz $y = 0$ para hallar dónde cruza el eje $x$.`,
    ],
    solution: [
      ...baseSteps(c),
      step(
        r`Ecuación de la tangente: punto-pendiente con $P${fmt.point(a, fA)}$ y $m = ${fmt.num(m)}$, despejando $y$.`,
        r`y - ${fmt.paren(fA)} = ${fmt.paren(m)}\left(x - ${fmt.paren(a)}\right) \ \Longrightarrow\ y = ${line.toLatex('x')}`,
        { prompt: r`¿Cuánto vale la ordenada al origen $b$ de la tangente?`, answer: ans.frac(b) },
      ),
      step(
        r`La recta corta al eje $x$ donde $y = 0$: sustituye y despeja $x$.`,
        r`0 = ${line.toLatex('x')} \ \Longrightarrow\ x = ${fmt.num(x0)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/recta-tangente',

  lesson: {
    intro: r`La **recta tangente** a la gráfica de $f$ en $x = a$ pasa por el punto $(a, f(a))$ y tiene pendiente $f'(a)$, así que su ecuación es $y - f(a) = f'(a)(x - a)$. La **recta normal** es la perpendicular a la tangente en ese mismo punto: su pendiente es $-\frac{1}{f'(a)}$. Con ellas puedes describir con exactitud cómo se comporta una curva cerca de un punto.`,

    visual: {
      text: r`Con la curva \azul{$f(x) = x^{2}$} y el punto \rojo{$P = (1, 1)$}: la pendiente es $f'(1) = 2$, así que la tangente \verde{verde} sube $2$ por cada unidad que avanza. La normal \naranja{naranja} es perpendicular a ella, por eso su pendiente es $-\frac{1}{2}$: baja un poco al avanzar.

$$\verde{y - 1 = 2(x - 1)} \quad \Longrightarrow \quad \verde{y = 2x - 1}$$

$$\naranja{y - 1 = -\tfrac{1}{2}(x - 1)} \quad \Longrightarrow \quad \naranja{y = -\tfrac{1}{2}x + \tfrac{3}{2}}$$

Las dos rectas pasan por el mismo punto $P$ y forman un ángulo recto (en la gráfica las escalas de los ejes son iguales para que se vea).`,
      figures: [
        {
          figure: graph({
            x: [-2, 4],
            y: [-1, 5],
            equalAspect: true,
            fns: [
              { expr: 'x^2', color: 'azul' },
              { expr: '2x - 1', color: 'verde' },
              { expr: '-x/2 + 3/2', color: 'naranja' },
            ],
            points: [{ x: 1, y: 1, color: 'rojo', label: r`P(1, 1)` }],
            alt: `Parábola azul con el punto P uno coma uno. La tangente verde sube con pendiente dos y la normal naranja es perpendicular a ella, con pendiente menos un medio.`,
          }),
          caption: r`La tangente \verde{verde} (pendiente $2$) y la normal \naranja{naranja} (pendiente $-\frac{1}{2}$) se cruzan en $P$ en ángulo recto.`,
        },
        {
          figure: table({
            headers: [r`Qué necesitas`, r`Cómo se obtiene`],
            rows: [
              [r`Punto de tangencia`, r`$(a, f(a))$`],
              [r`Pendiente de la tangente`, r`$m = f'(a)$ (por definición)`],
              [r`Tangente`, r`$y - f(a) = m(x - a)$`],
              [r`Pendiente de la normal`, r`$-\dfrac{1}{m}$, si $m \neq 0$`],
              [r`Normal`, r`$y - f(a) = -\dfrac{1}{m}(x - a)$`],
            ],
            alt: `Tabla resumen: punto de tangencia, pendiente, ecuación de la tangente, pendiente de la normal y ecuación de la normal.`,
          }),
          caption: r`Recorre la tabla de arriba abajo: cada fila usa la anterior.`,
        },
      ],
    },

    auditory: {
      script:
        'Para escribir la ecuación de una recta necesitas dos cosas: un punto por donde pasa y su pendiente. ' +
        'En la tangente, el punto es el punto de la curva donde quieres tocarla: sustituyes el valor de equis en la función y obtienes la altura. ' +
        'La pendiente es la derivada en ese punto, que calculas con la definición, con el límite. ' +
        'Con el punto y la pendiente armas la ecuación: ye menos la altura es igual a la pendiente por equis menos el valor de equis, y despejas ye. ' +
        'La recta normal es la que cruza la tangente formando un ángulo recto en ese mismo punto. ' +
        'Su pendiente es la contraria e invertida: le cambias el signo y volteas la fracción. Si la tangente tiene pendiente dos, la normal tiene menos un medio. ' +
        'Y un detalle: si la tangente es horizontal, la normal es vertical, y se escribe equis igual a una constante.',
      mnemonic: 'Normal: voltea y cambia el signo.',
      selfTalk: 'Explica en voz alta, paso por paso, cómo armarías la ecuación de la tangente a una curva en un punto y cómo sacarías la normal a partir de ella.',
    },

    reading: {
      text: r`**Definición.** Si $f$ es derivable en $a$, la **recta tangente** a su gráfica en $P = (a, f(a))$ es la recta que pasa por $P$ con pendiente $f'(a)$:

$$y - f(a) = f'(a)(x - a).$$

La **recta normal** en $P$ es la recta perpendicular a la tangente que pasa por $P$. Si $f'(a) \neq 0$, su pendiente es $-\frac{1}{f'(a)}$ y su ecuación es

$$y - f(a) = -\frac{1}{f'(a)}(x - a).$$

**Procedimiento.**

1. Calcula $f(a)$: el punto de tangencia es $(a, f(a))$.
2. Calcula $f'(a)$ con la definición: ese es el valor de la pendiente $m$.
3. Escribe $y - f(a) = m(x - a)$ y despeja $y$ para obtener $y = mx + b$.
4. Para la normal, usa la pendiente $-\frac{1}{m}$ con el mismo punto.

**Notas.**

- Dos rectas no verticales son perpendiculares si y solo si el producto de sus pendientes es $-1$.
- Si $f'(a) = 0$, la tangente es horizontal ($y = f(a)$) y la normal es vertical ($x = a$).
- La tangente solo existe con pendiente definida si $f$ es derivable en $a$.`,
      terms: [
        { term: 'Recta tangente', def: r`Recta que pasa por $(a, f(a))$ con pendiente $f'(a)$.` },
        { term: 'Recta normal', def: r`Recta perpendicular a la tangente en el punto de tangencia; su pendiente es $-\frac{1}{f'(a)}$.` },
        { term: 'Punto de tangencia', def: r`El punto $(a, f(a))$ donde la tangente toca la gráfica.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ por la gráfica de $f(x) = \frac{x^{2}}{4}$ y observa la tangente \verde{verde} y la normal \naranja{naranja}. 1) Con $a = 2$ anota las dos pendientes. 2) Multiplícalas: ¿qué número obtienes? Repite con $a = 1$, $3$ y $4$. 3) **Predice** las pendientes para $a = 3.5$ antes de moverlo y comprueba. 4) Escribe a mano la ecuación de la tangente en $a = 2$ usando el punto y la pendiente, y verifica que su gráfica toque la curva solo en $P$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-3, 7],
          y: [-3, 7],
          equalAspect: true,
          fns: [
            { expr: 'x^2/4', color: 'azul' },
            { expr: 'a^2/4 + (a/2)*(x - a)', color: 'verde' },
            { expr: 'a^2/4 - (2/a)*(x - a)', color: 'naranja' },
          ],
          points: [{ x: 'a', y: 'a^2/4', color: 'rojo', label: r`P` }],
          alt: `Parábola azul con un punto P que se mueve, su tangente verde y su normal naranja, perpendiculares entre sí en P.`,
        }),
        readouts: [
          { label: r`Pendiente de la tangente $\frac{a}{2}$`, expr: 'a/2', decimals: 2 },
          { label: r`Pendiente de la normal $-\frac{2}{a}$`, expr: '-2/a', decimals: 2 },
          { label: r`Producto de las dos pendientes`, expr: '(a/2)*(-2/a)', decimals: 1 },
        ],
        prompt: r`Mueve $a$: la tangente \verde{verde} y la normal \naranja{naranja} siempre se cruzan en $P$ en ángulo recto, y el producto de sus pendientes es $-1$.`,
      },
    },

    formulas: [
      r`y - f(a) = f'(a)\,(x - a)`,
      r`m_{\perp} = -\frac{1}{m} \qquad (m \neq 0)`,
      r`y - f(a) = -\frac{1}{f'(a)}\,(x - a)`,
    ],

    mistakes: [
      {
        wrong: r`Pendiente de la normal: $m_{\perp} = -m$`,
        right: r`$m_{\perp} = -\dfrac{1}{m}$`,
        why: r`Para ser perpendicular hay que invertir **y** cambiar el signo. Comprueba siempre que el producto de las dos pendientes sea $-1$: con $m = 2$ y $-2$ el producto es $-4$, no $-1$.`,
      },
      {
        wrong: r`El punto de tangencia es $(a, f'(a))$`,
        right: r`El punto de tangencia es $(a, f(a))$`,
        why: r`La derivada $f'(a)$ es la **pendiente**, no la altura. La coordenada $y$ del punto sale de la función $f$ evaluada en $a$.`,
      },
      {
        wrong: r`$y = f'(a)\,(x - a)$`,
        right: r`$y = f(a) + f'(a)\,(x - a)$`,
        why: r`Falta sumar $f(a)$: sin él, la recta pasaría por $(a, 0)$ y no por el punto de la curva.`,
      },
    ],

    realWorld: r`La tangente es la mejor aproximación recta de una curva cerca de un punto: con ella se estiman valores difíciles de calcular. La normal marca la dirección perpendicular a una superficie curva, que es la que usa un espejo o un lente para reflejar un rayo de luz.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'normal':
        return normal(rng, level);
      case 'corte-eje':
        return corteEje(rng, level);
      default:
        return tangente(rng, level);
    }
  },
});
