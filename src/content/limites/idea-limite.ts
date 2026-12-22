/**
 * La idea de límite: estimar un límite con una tabla de valores y relacionarlo con
 * la pendiente de la tangente y la velocidad instantánea.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { H_STEPS, clean, limTex, pieceExpr, branch, twoSidedTable, DNE_NOTE } from './_limites-a';

const VARIANTS = ['tabla', 'dos-lados', 'tangente', 'velocidad'] as const;
type Variant = (typeof VARIANTS)[number];

/** Lista de valores en LaTeX separados por comas. */
const list = (xs: string[]): string => xs.join(",\\ ");

/* -------------------------------------------------------------------------- */
/*  Variante 1: estimar el límite con una tabla (hueco en x = a)               */
/* -------------------------------------------------------------------------- */

interface Fn {
  fTex: string;
  fExpr: string;
  a: number;
  L: number;
  places: number;
  val: (x: number) => number;
}

function makeFn(rng: Rng, level: Level): Fn {
  const mk = (N: Poly, a: number, L: number): Fn => {
    const D = Poly.of(1, -a);
    return {
      fTex: r`\frac{${N.toLatex()}}{${D.toLatex()}}`,
      fExpr: `(${N.toExpr()})/(${D.toExpr()})`,
      a,
      L,
      places: 3,
      val: (x) => N.eval(Frac.from(x)).div(D.eval(Frac.from(x))).toNumber(),
    };
  };
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      const a = rng.int(1, 5);
      const k = rng.intNZ(-4, 6, [-a]);
      return mk(Poly.of(1, -a).mul(Poly.of(1, k)), a, a + k);
    }
    if (level === 2) {
      const m = rng.intNZ(-3, 3);
      const a = rng.intNZ(-5, 5);
      const k = rng.intNZ(-6, 6);
      if (m * a + k === 0) continue;
      return mk(Poly.of(1, -a).mul(Poly.of(m, k)), a, m * a + k);
    }
    const kind = rng.pick(['cubo', 'raiz', 'seno', 'coseno']);
    if (kind === 'cubo') {
      const a = rng.intNZ(-3, 3);
      return mk(Poly.of(1, 0, 0, -(a ** 3)), a, 3 * a * a);
    }
    if (kind === 'raiz') {
      const s = rng.pick([2, 4, 5]);
      const a = rng.int(-6, 12);
      const c = s * s - a;
      return {
        fTex: r`\frac{\sqrt{${fmt.linear(1, c)}} - ${s}}{${fmt.linear(1, -a)}}`,
        fExpr: `(sqrt(${Poly.of(1, c).toExpr()}) - ${s})/(${Poly.of(1, -a).toExpr()})`,
        a,
        L: 1 / (2 * s),
        places: 5,
        val: (x) => (Math.sqrt(x + c) - s) / (x - a),
      };
    }
    if (kind === 'seno') {
      return { fTex: r`\frac{\sen x}{x}`, fExpr: 'sin(x)/x', a: 0, L: 1, places: 5, val: (x) => Math.sin(x) / x };
    }
    return {
      fTex: r`\frac{1 - \cos x}{x^{2}}`,
      fExpr: '(1 - cos(x))/x^2',
      a: 0,
      L: 0.5,
      places: 5,
      val: (x) => (1 - Math.cos(x)) / (x * x),
    };
  }
  throw new Error('idea-limite: no se pudo generar la función');
}

function tabla(rng: Rng, level: Level): Problem {
  const fn = makeFn(rng, level);
  const { a, L } = fn;
  const n = level === 1 ? 2 : 3;
  const xp = n === 2 ? 2 : 3;
  const hs = H_STEPS.slice(0, n);
  const left = hs.map((h) => clean(a - h, 6));
  const right = hs.map((h) => clean(a + h, 6));
  const lv = left.map((x) => fmt.dec(clean(fn.val(x), 8), fn.places));
  const rv = right.map((x) => fmt.dec(clean(fn.val(x), 8), fn.places));
  const lShown = lv.map((v) => fmt.num(Number(v)));
  const rShown = rv.map((v) => fmt.num(Number(v)));
  const Ltex = fmt.num(L);

  return {
    variant: 'tabla',
    statement: r`La tabla muestra valores de $f(x) = ${fn.fTex}$ cuando $x$ se acerca a $${a}$ por la izquierda y por la derecha. Estima $${limTex('x', a, 'f(x)')}$. Escribe el resultado como entero o como decimal.`,
    figure: twoSidedTable(
      { xl: r`x \to ${a}^{-}`, yl: 'f(x)', xr: r`x \to ${a}^{+}`, yr: 'f(x)' },
      left.map((x, i) => [fmt.dec(x, xp), lv[i]]),
      right.map((x, i) => [fmt.dec(x, xp), rv[i]]),
      `Tabla con los valores de x que se acercan a ${a} por la izquierda y por la derecha, y el valor de f de x correspondiente.`,
    ),
    answer: ans.num(L),
    oracle: { kind: 'limit', f: fn.fExpr, at: a },
    seconds: level === 1 ? 40 : 60,
    hints: [
      r`Fíjate en los renglones más cercanos a $x = ${a}$ (los últimos de cada lado). ¿Hacia dónde van los valores de $f(x)$?`,
      r`Si por los dos lados $f(x)$ se acerca al mismo número, ese número es el límite, aunque $f(${a})$ no esté definida.`,
    ],
    solution: [
      step(
        r`Al sustituir $x = ${a}$ se obtiene $\frac{0}{0}$, así que $f(${a})$ no está definida. Por eso el límite se estima con la tabla: los valores de $x$ se acercan a $${a}$ sin llegar a él.`,
      ),
      step(
        r`Mira el lado izquierdo: a medida que $x$ crece hacia $${a}$, ¿a qué número se acerca $f(x)$?`,
        r`f(x):\ ${list(lShown)}\ \longrightarrow\ ${Ltex}`,
        { prompt: r`¿A qué número se acerca $f(x)$ por la izquierda?`, answer: ans.num(L) },
      ),
      step(
        r`Mira el lado derecho: a medida que $x$ decrece hacia $${a}$, los valores de $f(x)$ se acercan al mismo número.`,
        r`f(x):\ ${list(rShown)}\ \longrightarrow\ ${Ltex}`,
      ),
      step(
        r`Los dos lados llegan al mismo valor, así que el límite existe y es ese valor. Es una estimación numérica: apunta al resultado correcto, pero no lo demuestra.`,
        r`${limTex('x', a, 'f(x)')} = ${Ltex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: los dos lados pueden no coincidir                              */
/* -------------------------------------------------------------------------- */

function dosLados(rng: Rng, level: Level): Problem {
  const a = rng.int(-4, 4);
  const exists = rng.bool();
  const mMax = level === 1 ? 2 : 3;
  const m1 = rng.intNZ(-mMax, mMax);
  const m2 = rng.intNZ(-mMax, mMax);
  const L1 = rng.intNZ(-6, 6);
  const L2 = exists ? L1 : L1 + rng.intNZ(-4, 4);
  const n = level === 1 ? 2 : 3;
  const hs = H_STEPS.slice(0, n);
  const xp = n === 2 ? 2 : 3;
  const lx = hs.map((h) => clean(a - h, 6));
  const rx = hs.map((h) => clean(a + h, 6));
  const lv = hs.map((h) => clean(L1 - m1 * h, 6));
  const rv = hs.map((h) => clean(L2 + m2 * h, 6));

  // Dato extra sobre g(a): no cambia el límite (idea clave del tema). En el nivel 1 no se menciona.
  let info = '';
  if (level >= 2) {
    const kind = rng.pick(['indef', 'otro', 'otro', exists ? 'igual' : 'izq']);
    if (kind === 'indef') info = r`La función $g$ no está definida en $x = ${a}$.`;
    else if (kind === 'igual' || kind === 'izq') info = r`Se sabe además que $g(${a}) = ${L1}$.`;
    else {
      let v = rng.intNZ(-8, 8);
      for (let i = 0; i < 30 && (v === L1 || v === L2); i++) v = rng.intNZ(-8, 8);
      info = r`Se sabe además que $g(${a}) = ${v}$.`;
    }
  }

  const same = L1 === L2;
  const expr = pieceExpr(branch(L1, a, m1).toExpr(), branch(L2, a, m2).toExpr(), a);
  return {
    variant: 'dos-lados',
    statement: r`La tabla muestra valores de una función $g$ cuando $x$ se acerca a $${a}$ por la izquierda y por la derecha. ${info} ¿Cuánto vale $${limTex('x', a, 'g(x)')}$? ${DNE_NOTE}`.replace('  ', ' '),
    figure: twoSidedTable(
      { xl: r`x \to ${a}^{-}`, yl: 'g(x)', xr: r`x \to ${a}^{+}`, yr: 'g(x)' },
      lx.map((x, i) => [fmt.dec(x, xp), fmt.dec(lv[i], 3)]),
      rx.map((x, i) => [fmt.dec(x, xp), fmt.dec(rv[i], 3)]),
      `Tabla con los valores de x cerca de ${a}, por la izquierda y por la derecha, y los valores de g de x.`,
    ),
    answer: same ? ans.num(L1) : ans.special('dne'),
    oracle: { kind: 'limit', f: expr, at: a },
    seconds: 50,
    hints: [
      r`Analiza cada lado por separado: ¿a qué número se acercan los valores de $g(x)$ en la columna izquierda? ¿y en la derecha?`,
      r`Para que el límite exista, los dos lados deben acercarse al mismo número.`,
    ],
    solution: [
      step(
        r`Por la izquierda ($x < ${a}$) los valores de $g(x)$ son $${list(lv.map((v) => fmt.num(v)))}$: se acercan a $${L1}$.`,
        r`\lim_{x \to ${a}^{-}} g(x) = ${L1}`,
        { prompt: r`¿A qué número se acerca $g(x)$ por la izquierda?`, answer: ans.num(L1) },
      ),
      step(
        r`Por la derecha ($x > ${a}$) los valores son $${list(rv.map((v) => fmt.num(v)))}$: se acercan a $${L2}$.`,
        r`\lim_{x \to ${a}^{+}} g(x) = ${L2}`,
        { prompt: r`¿A qué número se acerca $g(x)$ por la derecha?`, answer: ans.num(L2) },
      ),
      step(
        same
          ? r`Los dos lados se acercan al mismo número, así que el límite existe y vale $${L1}$.${info ? ' El dato sobre $g(' + a + ')$ no cambia el resultado: el límite solo depende de lo que ocurre alrededor de $' + a + '$, no en ese punto.' : ''}`
          : r`Los dos lados se acercan a números distintos ($${L1} \neq ${L2}$), así que el límite no existe.${info ? ' El valor de $g(' + a + ')$, si lo hay, no cambia esto.' : ''}`,
        same ? r`${limTex('x', a, 'g(x)')} = ${L1}` : r`${limTex('x', a, 'g(x)')}\ \text{no existe}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pendiente de la tangente como límite de pendientes secantes    */
/* -------------------------------------------------------------------------- */

function tangente(rng: Rng, level: Level): Problem {
  let P = Poly.of(1, 0, 0);
  let a = 1;
  let L = 1;
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      P = Poly.of(rng.int(1, 3), rng.int(-4, 4), rng.int(-3, 3));
      a = rng.int(1, 3);
    } else if (level === 2) {
      P = Poly.of(rng.intNZ(-3, 3), rng.int(-4, 4), rng.int(-3, 3));
      a = rng.intNZ(-3, 3);
    } else {
      P = Poly.of(rng.pick([1, -1]), rng.intNZ(-3, 3), rng.int(-3, 3), rng.int(-2, 2));
      a = rng.intNZ(-2, 2);
    }
    L = P.deriv().eval(a).toNumber();
    if (L !== 0 && Math.abs(L) <= 20) break;
  }
  const cubic = P.degree === 3;
  const n = level === 1 ? 2 : 3;
  const hs = H_STEPS.slice(0, n);
  const fa = P.eval(a);
  const msec = (h: number): Frac => P.eval(Frac.from(clean(a + h, 6))).sub(fa).div(Frac.from(h));
  const neg = hs.map((h) => msec(-h).toNumber());
  const pos = hs.map((h) => msec(h).toNumber());
  const lead = P.coef(2).toNumber();
  // En la expresión del oráculo la variable es h.
  const oracleF = `(${P.compose(Poly.of(1, a)).sub(Poly.constant(fa)).toExpr('h')})/h`;

  return {
    variant: 'tangente',
    statement: r`Sea $f(x) = ${P.toLatex()}$. La pendiente de la recta secante que pasa por $(${a}, f(${a}))$ y $(${a} + h,\ f(${a} + h))$ es $m_{\text{sec}} = \frac{f(${a} + h) - f(${a})}{h}$. La tabla muestra $m_{\text{sec}}$ para valores de $h$ cada vez más cercanos a $0$. Estima la pendiente de la recta tangente a la gráfica de $f$ en $x = ${a}$. Escribe el resultado como número.`,
    figure: twoSidedTable(
      { xl: r`h \,(<0)`, yl: r`m_{\text{sec}}`, xr: r`h \,(>0)`, yr: r`m_{\text{sec}}` },
      hs.map((h, i) => [fmt.num(-h), fmt.num(clean(neg[i], 6))]),
      hs.map((h, i) => [fmt.num(h), fmt.num(clean(pos[i], 6))]),
      `Tabla de pendientes de secantes para valores positivos y negativos de h cada vez más pequeños.`,
    ),
    answer: ans.num(L),
    oracle: { kind: 'limit', f: oracleF, var: 'h', at: 0 },
    seconds: 70,
    hints: [
      r`Cuando $h$ se hace muy pequeño, el segundo punto casi coincide con el primero y la secante casi es la tangente.`,
      r`Mira a qué número se acercan los valores de $m_{\text{sec}}$ cuando $h$ se acerca a $0$ por los dos lados.`,
    ],
    solution: [
      step(
        r`La tangente es la posición límite de las secantes: su pendiente es el límite de $m_{\text{sec}}$ cuando $h \to 0$. Por eso estimamos ese límite con la tabla.`,
        r`m_{\text{tan}} = \lim_{h \to 0} m_{\text{sec}}`,
      ),
      step(
        r`Con $h$ negativo (el segundo punto queda a la izquierda), los valores de $m_{\text{sec}}$ se acercan a $${L}$.`,
        r`m_{\text{sec}}:\ ${list(neg.map((v) => fmt.num(clean(v, 6))))}\ \longrightarrow\ ${L}`,
        { prompt: r`¿A qué número se acerca $m_{\text{sec}}$ cuando $h \to 0$ por la izquierda?`, answer: ans.num(L) },
      ),
      step(
        r`Con $h$ positivo ocurre lo mismo: los valores se acercan a $${L}$.`,
        r`m_{\text{sec}}:\ ${list(pos.map((v) => fmt.num(clean(v, 6))))}\ \longrightarrow\ ${L}`,
      ),
      ...(cubic
        ? []
        : [
            step(
              r`Comprobación: al desarrollar $f(${a} + h) - f(${a})$ el cociente queda $m_{\text{sec}} = ${fmt.terms([[L, ''], [lead, 'h']])}$, que tiende a $${L}$ cuando $h \to 0$.`,
            ),
          ]),
      step(
        r`Ambos lados coinciden: la tangente en $x = ${a}$ tiene pendiente $${L}$.`,
        r`m_{\text{tan}} = ${L}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: velocidad instantánea a partir de velocidades promedio         */
/* -------------------------------------------------------------------------- */

function velocidad(rng: Rng, level: Level): Problem {
  const ball = level >= 3 || rng.bool();
  const g = level >= 3 ? Frac.from(-4.9) : Frac.of(-5);
  let P: Poly;
  let a: number;
  let intro: string;
  let moving: (L: number) => string;
  if (ball) {
    // La velocidad no puede ser 0 (la pelota estaría en el punto más alto) ni la altura negativa.
    let q = 14;
    let r0 = 1;
    P = Poly.of(g, q, r0);
    a = 1;
    for (let i = 0; i < 100; i++) {
      q = rng.int(14, 30);
      r0 = rng.int(1, 3);
      P = Poly.of(g, q, r0);
      a = rng.int(1, 3);
      if (P.deriv().eval(a).toNumber() !== 0 && P.eval(Frac.from(a + 0.1)).toNumber() >= 0) break;
    }
    intro = r`Una pelota se lanza hacia arriba. Su altura, en metros, $t$ segundos después del lanzamiento es $s(t) = ${fmt.terms([[g.toNumber(), 't^{2}'], [q, 't'], [r0, '']])}$.`;
    moving = (L) => (L > 0 ? 'la pelota sube' : 'la pelota baja');
  } else {
    P = Poly.of(rng.int(1, 3), rng.int(0, 4), 0);
    a = rng.int(1, 4);
    intro = r`Un auto arranca en un semáforo. Su distancia recorrida, en metros, $t$ segundos después de arrancar es $s(t) = ${P.toLatex('t')}$.`;
    moving = () => 'el auto avanza';
  }
  const L = P.deriv().eval(a).toNumber();
  const n = level === 1 ? 2 : level === 2 ? 3 : 2;
  const hs = H_STEPS.slice(0, n);
  const sOf = (t: number): Frac => P.eval(Frac.from(clean(t, 6)));
  const sa = sOf(a);
  const vbar = (h: number): number => clean(sOf(a + h).sub(sa).div(Frac.from(h)).toNumber(), 6);
  const ts = [a, ...hs.map((h) => clean(a + h, 6))];
  const rows = ts.map((t) => [`$${fmt.num(t)}$`, `$${fmt.num(clean(sOf(t).toNumber(), 7))}$`]);
  const oracleF = `(${P.compose(Poly.of(1, a)).sub(Poly.constant(sa)).toExpr('h')})/h`;
  const v1 = vbar(hs[0]);

  return {
    variant: 'velocidad',
    statement: r`${intro} La tabla muestra algunos valores de $s$ cerca de $t = ${a}$. Calcula la velocidad promedio en los intervalos $[${a}, ${a} + h]$ y estima la velocidad instantánea en $t = ${a}$ s.`,
    figure: table({
      headers: [r`$t$ (s)`, r`$s(t)$ (m)`],
      rows,
      alt: `Tabla con el tiempo t, que empieza en ${a} y se acerca por la derecha, y la posición s de t en metros.`,
    }),
    answer: ans.num(L, { unit: 'm/s' }),
    oracle: { kind: 'limit', f: oracleF, var: 'h', at: 0 },
    seconds: 110,
    calc: true,
    hints: [
      r`La velocidad promedio entre $t = ${a}$ y $t = ${a} + h$ es el cambio de posición entre el tiempo transcurrido: $\frac{s(${a} + h) - s(${a})}{h}$.`,
      r`Calcula esa velocidad promedio para cada $h$ de la tabla y observa a qué número se acercan los resultados.`,
    ],
    solution: [
      step(
        r`La velocidad promedio en $[${a}, ${a} + h]$ es el cambio de posición entre el tiempo transcurrido. La velocidad instantánea es el límite de estas velocidades cuando $h \to 0$.`,
        r`\bar v = \frac{s(${a} + h) - s(${a})}{h}, \qquad v(${a}) = \lim_{h \to 0} \bar v`,
      ),
      step(
        r`Con $h = ${hs[0]}$: resta las posiciones de la tabla y divide entre $${hs[0]}$.`,
        r`\bar v = \frac{${fmt.num(clean(sOf(a + hs[0]).toNumber(), 7))} - ${fmt.paren(sa.toNumber())}}{${hs[0]}} = ${fmt.num(v1)}`,
        { prompt: r`¿Cuánto vale la velocidad promedio en $[${a}, ${clean(a + hs[0], 6)}]$, en m/s?`, answer: ans.num(v1) },
      ),
      step(
        r`Repite con los demás valores de $h$. Los resultados se acercan a un número.`,
        hs.map((h) => r`\bar v_{${h}} = ${fmt.num(vbar(h))}`).join(",\\quad ") + "\\ \\longrightarrow\\ " + fmt.num(L),
      ),
      step(
        r`La velocidad instantánea en $t = ${a}$ s es ese límite. Como es ${L > 0 ? 'positiva' : 'negativa'}, ${moving(L)} en ese instante.`,
        r`v(${a}) = ${fmt.num(L)}\ \text{m/s}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/idea-limite',

  lesson: {
    intro: r`El **límite** de una función cuando $x$ se acerca a un número $a$ es el valor al que se acercan las salidas $f(x)$, sin necesidad de que $x$ llegue a $a$. Sirve para describir lo que pasa «justo al lado» de un punto, incluso donde la función no está definida. Con esta idea se definen la pendiente de una tangente y la velocidad instantánea: el corazón del cálculo.`,

    visual: {
      text: r`En la primera gráfica, la recta \azul{azul} tiene un **hueco** en $x = 1$: ahí la función no está definida. Las flechas \naranja{naranjas} sobre el eje muestran a $x$ acercándose a $1$ desde la izquierda y desde la derecha, y las flechas \verde{verdes} muestran qué hacen las alturas $f(x)$ al mismo tiempo: las dos se acercan a la línea punteada \verde{$y = 2$}. Por eso decimos que $\lim_{x \to 1} f(x) = \verde{2}$, aunque en el hueco no haya punto.

La tabla muestra lo mismo con números, y la tercera figura aplica la idea a una tangente: las secantes \naranja{naranja} y \morado{morada} se van enderezando hasta parecerse a la \rojo{tangente roja}.`,
      figures: [
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 4],
            fns: [{ expr: 'x + 1', color: 'azul' }],
            points: [{ x: 1, y: 2, color: 'rojo', open: true }],
            segments: [
              { from: [-0.5, 0], to: [0.8, 0], color: 'naranja', arrow: true },
              { from: [2.5, 0], to: [1.2, 0], color: 'naranja', arrow: true },
              { from: [0, 1], to: [0.75, 1.75], color: 'verde', arrow: true },
              { from: [2.5, 3.5], to: [1.25, 2.25], color: 'verde', arrow: true },
            ],
            vlines: [{ at: 1, color: 'naranja', dashed: true }],
            hlines: [{ at: 2, color: 'verde', dashed: true, label: r`2` }],
            alt: `Recta azul que sube, con un hueco en el punto uno coma dos. Flechas naranjas sobre el eje x se acercan a uno desde ambos lados y flechas verdes sobre la recta se acercan a la altura dos.`,
          }),
          caption: r`Mientras $x$ se acerca a $1$ por los dos lados (\naranja{naranja}), $f(x)$ se acerca a $2$ (\verde{verde}). El hueco no impide que el límite exista.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$f(x) = \frac{x^2 - 1}{x - 1}$`, r`$x$`, r`$f(x) = \frac{x^2 - 1}{x - 1}$`],
            rows: [
              [r`$\azul{0.9}$`, r`$\verde{1.9}$`, r`$\azul{1.1}$`, r`$\verde{2.1}$`],
              [r`$\azul{0.99}$`, r`$\verde{1.99}$`, r`$\azul{1.01}$`, r`$\verde{2.01}$`],
              [r`$\azul{0.999}$`, r`$\verde{1.999}$`, r`$\azul{1.001}$`, r`$\verde{2.001}$`],
            ],
            alt: `Tabla: cuando x vale 0.9, 0.99 y 0.999 la función vale 1.9, 1.99 y 1.999; cuando x vale 1.1, 1.01 y 1.001 la función vale 2.1, 2.01 y 2.001.`,
          }),
          caption: r`Los valores de \azul{$x$} se acercan a $1$ por la izquierda y por la derecha; los de \verde{$f(x)$} se acercan a $2$ por ambos lados.`,
        },
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 5],
            fns: [
              { expr: 'x^2', color: 'azul' },
              { expr: '2x - 1', color: 'rojo', label: r`m = 2` },
              { expr: '3x - 2', color: 'naranja', label: r`m = 3` },
              { expr: '2.5x - 1.5', color: 'morado', dashed: true, label: r`m = 2.5` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo' },
              { x: 2, y: 4, color: 'naranja' },
              { x: 1.5, y: 2.25, color: 'morado' },
            ],
            alt: `Parábola azul con una recta tangente roja en el punto uno coma uno y dos secantes que pasan por ese punto y por puntos cada vez más cercanos, una naranja y una morada.`,
          }),
          caption: r`Al acercar el segundo punto a $(1, 1)$, la pendiente de la secante baja de \naranja{3} a \morado{2.5} y se acerca a la de la \rojo{tangente}: $2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas hacia una puerta, pero sin cruzarla. Un límite es eso: lo que le pasa a una función justo al lado de un punto, aunque en ese punto no esté definida. ' +
        'Elige un número, por ejemplo el uno. Ahora toma valores de equis cada vez más cerca de uno: nueve décimos, noventa y nueve centésimos, novecientos noventa y nueve milésimos. Calcula la función en cada uno. ' +
        'Si los resultados se van acercando a un mismo número, digamos el dos, decimos que el límite es dos. ' +
        'Y lo mismo debe pasar si te acercas desde el otro lado, con valores un poco mayores que uno. Si por un lado te acercas a un número y por el otro lado a otro distinto, el límite no existe. ' +
        'Fíjate en algo importante: no importa lo que pase exactamente en el uno. El límite solo mira alrededor. ' +
        'Con esta idea se define la pendiente de una recta tangente y la velocidad que marca un velocímetro en un instante.',
      mnemonic: 'El límite mira alrededor, no en el punto: acércate por los dos lados y fíjate a dónde van las alturas.',
      selfTalk: 'Explica con tus palabras por qué el límite de una función en un punto puede existir aunque la función no esté definida en ese punto.',
    },

    reading: {
      text: r`**Definición (intuitiva).** Sea $f$ una función definida en los alrededores de un número $a$ (no necesariamente en $a$). Si los valores $f(x)$ se acercan a un único número $L$ cuando $x$ se acerca a $a$ por ambos lados, con $x \neq a$, se escribe

$$\lim_{x \to a} f(x) = L .$$

**Procedimiento para estimar un límite con una tabla.**

1. Elige valores de $x$ cada vez más cercanos a $a$ por la izquierda ($x < a$), por ejemplo $a - 0.1$, $a - 0.01$, $a - 0.001$.
2. Elige valores análogos por la derecha ($x > a$).
3. Calcula $f(x)$ en cada uno y observa hacia dónde se dirigen los valores.
4. Si ambos lados se acercan al mismo número $L$, estima que el límite es $L$. Si se acercan a números distintos, el límite no existe.

**Aplicaciones.** La pendiente de la recta tangente a la gráfica de $f$ en $x = a$ es el límite de las pendientes de las secantes: $m_{\text{tan}} = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}$. Si $s(t)$ es la posición, la velocidad instantánea en $t = a$ es el límite de las velocidades promedio: $v(a) = \lim_{h \to 0} \frac{s(a + h) - s(a)}{h}$.

**Notas.**

- El valor de $f(a)$ no interviene: el límite puede existir aunque $f(a)$ no esté definida o valga otra cosa.
- Una tabla **sugiere** el valor del límite, pero no lo demuestra; en los temas siguientes verás métodos exactos.
- $h$ se acerca a $0$ pero nunca vale $0$: con $h = 0$ el cociente sería $\frac{0}{0}$.`,
      terms: [
        { term: 'Límite', def: r`Número $L$ al que se acercan los valores $f(x)$ cuando $x$ se acerca a $a$ ($x \neq a$).` },
        { term: 'Recta secante', def: r`Recta que corta a la gráfica en dos puntos. Su pendiente es una tasa de cambio promedio.` },
        { term: 'Velocidad instantánea', def: r`Límite de las velocidades promedio en intervalos de tiempo cada vez más pequeños.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz tres experimentos. **1)** Con una calculadora, evalúa $f(x) = \frac{x^2 - 9}{x - 3}$ en $x = 2.9,\ 2.99,\ 2.999$ y luego en $x = 3.1,\ 3.01,\ 3.001$. Antes de calcular, **predice** hacia dónde van los valores, y anota si por los dos lados llegan al mismo número. **2)** Mueve el deslizador $h$ de la exploración: observa cómo cambia la secante y la lectura de su pendiente. Llévalo a $1$, $0.5$, $0.1$, y después a $-1$, $-0.5$, $-0.1$. **3)** Responde: ¿a qué número se acerca la pendiente de la secante por los dos lados? ¿Qué ocurre exactamente cuando $h = 0$ y por qué ahí no podríamos calcular la pendiente con la fórmula?`,
      explore: {
        params: [{ name: 'h', label: 'h', min: -1.5, max: 1.5, step: 0.1, value: 1 }],
        graph: graph({
          x: [-1, 3],
          y: [-1, 7],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: '1 + (2 + h)*(x - 1)', color: 'naranja' },
          ],
          points: [
            { x: 1, y: 1, color: 'rojo' },
            { x: '1 + h', y: '(1 + h)^2', color: 'naranja' },
          ],
          alt: `Parábola azul y una recta secante naranja que pasa por el punto uno coma uno y por otro punto de la parábola que se mueve con el deslizador h.`,
        }),
        readouts: [
          { label: r`Distancia $h$`, expr: 'h', decimals: 1 },
          { label: r`Pendiente de la secante`, expr: '2 + h', decimals: 2 },
        ],
        prompt: r`Mueve $h$ hacia $0$ por los dos lados y observa a qué valor se acerca la pendiente de la \naranja{secante}. Es la pendiente de la tangente a $y = x^2$ en $x = 1$.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} f(x) = L`,
      r`m_{\text{tan}} = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}`,
      r`v(a) = \lim_{h \to 0} \frac{s(a + h) - s(a)}{h}`,
    ],

    mistakes: [
      {
        wrong: r`Como $f(x) = \frac{x^2 - 4}{x - 2}$ no está definida en $x = 2$, el límite cuando $x \to 2$ no existe.`,
        right: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = 4$`,
        why: r`El límite solo mira los valores **cerca** de $2$, no en $2$. Los valores de la tabla se acercan a $4$ por los dos lados, aunque $f(2)$ no exista.`,
      },
      {
        wrong: r`Mi tabla da $1.9,\ 1.99,\ 1.999$, así que el límite es $1.999$.`,
        right: r`El límite es $2$.`,
        why: r`El límite no es el último valor que calculaste, sino el número al que **se acercan** los valores. Cada renglón nuevo se parece más a $2$.`,
      },
      {
        wrong: r`Por la izquierda los valores de $g(x)$ son $-1, -1, -1$, así que el límite es $-1$.`,
        right: r`Revisa también la derecha: si da $1$, los lados no coinciden y el límite no existe.`,
        why: r`Para que exista, hay que acercarse a $a$ por **los dos** lados y obtener el mismo número. Revisa siempre ambas columnas de la tabla.`,
      },
    ],

    realWorld: r`El velocímetro de un auto marca la velocidad instantánea: el límite de las velocidades promedio en intervalos de tiempo cada vez más cortos. La misma idea mide qué tan rápido crece una población o cambia el precio de una acción en un instante.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'dos-lados':
        return dosLados(rng, level);
      case 'tangente':
        return tangente(rng, level);
      case 'velocidad':
        return velocidad(rng, level);
      default:
        return tabla(rng, level);
    }
  },
});
