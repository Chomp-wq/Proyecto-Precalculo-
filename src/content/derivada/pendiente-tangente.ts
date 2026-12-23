/**
 * Pendiente de la recta tangente: límite de las pendientes de las secantes.
 * (Aún sin la notación f′: aquí la pendiente se llama m_tan; la definición formal viene en el tema siguiente.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { pickPoint, polyFn, randPoly, stepsPointXA, fnAt, dAt } from './_derivada-a';

const VARIANTS = ['tabla-secantes', 'secante-simplificada', 'limite-x-a', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** Sintaxis del motor de f evaluada en `(a + h)` o en `a`. */
const subsEx = (p: Poly, at: string): string => `(${p.toExpr('x').replace(/x/g, at)})`;
/** (f(a + h) − f(a))/h en sintaxis del motor (oráculo independiente del álgebra de la solución). */
const secantEx = (p: Poly, a: number): string => `(${subsEx(p, `(${a}+h)`)} - ${subsEx(p, `(${a})`)})/h`;

/** Polinomio y punto con pendiente de tangente no nula. */
function pickFn(rng: Rng, level: Level): { p: Poly; a: number } {
  for (let i = 0; i < 100; i++) {
    const p = randPoly(rng, level);
    const a = pickPoint(rng, polyFn(p), { nonzero: true, range: level === 1 ? [1, 3] : [-3, 3], nonzeroDeriv: true });
    if (a !== 0 && !dAt(polyFn(p), a).isZero()) return { p, a };
  }
  return { p: Poly.of(1, 0, 0), a: 2 };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: tabla de pendientes de secantes                                 */
/* -------------------------------------------------------------------------- */

function tablaSecantes(rng: Rng, level: Level): Problem {
  const { p, a } = pickFn(rng, level);
  const fn = polyFn(p);
  const fA = fnAt(fn, a);
  const m = dAt(fn, a);
  const g = p.compose(Poly.of(1, a));
  const qh = g.sub(g.coef(0)).divmod(Poly.of(1, 0)).q;
  const hs = level === 3 ? [-0.1, -0.01, 0.01, 0.1] : [1, 0.1, 0.01, 0.001];
  const rows = hs.map((h) => {
    const slope = qh.evalNum(h);
    return [fmt.num(h), fmt.num(Math.round(slope * 1e9) / 1e9)];
  });
  const side = level === 3 ? 'por la izquierda y por la derecha' : 'cada vez más cerca de $P$';
  return {
    variant: 'tabla-secantes',
    statement: r`La tabla da la pendiente de la recta secante que pasa por $P${fmt.point(a, fA)}$ y por $Q(${a} + h,\ f(${a} + h))$ en la gráfica de $f(x) = ${p.toLatex('x')}$, con el punto $Q$ ${side}. ¿Cuál es la pendiente de la recta tangente en $P$?`,
    figure: table({
      headers: [r`$h$`, r`Pendiente de la secante $PQ$`],
      rows,
      alt: `Tabla con valores de h cada vez más cercanos a cero y la pendiente de la secante correspondiente, que se acerca a un número.`,
    }),
    answer: ans.num(m.toNumber()),
    seconds: 70,
    hints: [
      r`Mira hacia qué número se acercan las pendientes de la columna derecha cuando $h$ se acerca a $0$.`,
      r`Para confirmarlo, simplifica $\frac{f(${a} + h) - f(${a})}{h}$ y mira qué pasa con la expresión cuando $h = 0$.`,
    ],
    solution: [
      step(
        r`Observa la columna de pendientes: al hacer $h$ más pequeño${level === 3 ? ' (tanto negativo como positivo)' : ''}, los valores se acercan cada vez más a $${fmt.num(m)}$.`,
        r`m_{\text{sec}} \to ${fmt.num(m)} \quad \text{cuando } h \to 0`,
      ),
      step(
        r`Confírmalo con álgebra: calcula $f(${a} + h) - f(${a})$, saca $h$ como factor común y cancélalo.`,
        r`m_{\text{sec}} = \frac{f(${a} + h) - f(${a})}{h} = \frac{h\left(${qh.toLatex('h')}\right)}{h} = ${qh.toLatex('h')}`,
        { prompt: r`¿A qué expresión en $h$ se reduce la pendiente de la secante?`, answer: ans.expr(qh.toExpr('h'), { form: 'simplified', vars: ['h'] }) },
      ),
      step(
        r`Cuando $h \to 0$ los términos con $h$ desaparecen: la pendiente de la tangente es el límite de las pendientes de las secantes.`,
        r`m_{\text{tan}} = \lim_{h \to 0} \left(${qh.toLatex('h')}\right) = ${fmt.num(m)}`,
      ),
    ],
    oracle: { kind: 'limit', f: secantEx(p, a), var: 'h', at: 0 },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: secante simplificada y tangente                                 */
/* -------------------------------------------------------------------------- */

function secanteSimplificada(rng: Rng, level: Level): Problem {
  const { p, a } = pickFn(rng, level);
  const fn = polyFn(p);
  const fA = fnAt(fn, a);
  const m = dAt(fn, a);
  const g = p.compose(Poly.of(1, a));
  const num = g.sub(g.coef(0));
  const qh = num.divmod(Poly.of(1, 0)).q;
  return {
    variant: 'secante-simplificada',
    statement: r`Sea $f(x) = ${p.toLatex('x')}$, $P$ el punto de su gráfica con $x = ${a}$ y $Q$ el punto con $x = ${a} + h$ (con $h \neq 0$). Escribe la pendiente de la secante $PQ$ como una expresión simplificada en $h$ y luego calcula la pendiente de la tangente en $P$.`,
    answer: ans.multi([
      [r`$m_{\text{sec}} =$`, ans.expr(qh.toExpr('h'), { form: 'simplified', vars: ['h'] })],
      [r`$m_{\text{tan}} =$`, ans.frac(m)],
    ]),
    oracle: [
      { kind: 'equiv', expr: secantEx(p, a), vars: ['h'], part: 0 },
      { kind: 'limit', f: secantEx(p, a), var: 'h', at: 0, part: 1 },
    ],
    seconds: level === 1 ? 90 : 120,
    hints: [
      r`La pendiente de la secante es $\frac{f(${a} + h) - f(${a})}{h}$. Calcula $f(${a} + h)$ sustituyendo $x = ${a} + h$ y desarrollando las potencias con cuidado.`,
      r`Al restar $f(${a})$ desaparece el término sin $h$; después saca $h$ como factor común y cancélalo.`,
    ],
    solution: [
      step(
        r`Calcula $f(${a})$ y $f(${a} + h)$: sustituye y desarrolla.`,
        r`f(${a}) = ${fmt.num(fA)}, \qquad f(${a} + h) = ${g.toLatex('h')}`,
        { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fA) },
      ),
      step(
        r`Resta: el término constante de $f(${a} + h)$ es justo $f(${a})$, así que se cancela.`,
        r`f(${a} + h) - f(${a}) = ${num.toLatex('h')}`,
        { prompt: r`Escribe $f(${a} + h) - f(${a})$ desarrollado y simplificado.`, answer: ans.expr(num.toExpr('h'), { form: 'expanded', vars: ['h'] }) },
      ),
      step(
        r`Divide entre $h$: saca $h$ como factor común y cancélalo.`,
        r`m_{\text{sec}} = \frac{h\left(${qh.toLatex('h')}\right)}{h} = ${qh.toLatex('h')}`,
      ),
      step(
        r`Acerca $Q$ a $P$, es decir, $h \to 0$: la pendiente de la tangente es el límite.`,
        r`m_{\text{tan}} = \lim_{h \to 0} \left(${qh.toLatex('h')}\right) = ${fmt.num(m)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: límite con x → a (factorizar)                                   */
/* -------------------------------------------------------------------------- */

function limiteXA(rng: Rng, level: Level): Problem {
  const { p, a } = pickFn(rng, level);
  const fn = polyFn(p);
  const fA = fnAt(fn, a);
  const m = dAt(fn, a);
  const xa = fmt.linear(1, -a, 'x');
  return {
    variant: 'limite-x-a',
    statement: r`En la gráfica de $f(x) = ${p.toLatex('x')}$, la pendiente de la secante que pasa por $P${fmt.point(a, fA)}$ y por $Q(x, f(x))$ es $m_{\text{sec}} = \dfrac{f(x) - f(${a})}{${xa}}$. Calcula la pendiente de la recta tangente en $P$, que es $\lim_{x \to ${a}} m_{\text{sec}}$.`,
    answer: ans.frac(m),
    oracle: { kind: 'limit', f: `((${p.toExpr('x')}) - (${fA.toExpr()}))/(x - (${a}))`, var: 'x', at: a },
    seconds: level === 1 ? 90 : 120,
    hints: [
      r`Si sustituyes $x = ${a}$ directamente obtienes $\frac{0}{0}$: hay que simplificar antes.`,
      r`El numerador $f(x) - f(${a})$ vale $0$ cuando $x = ${a}$, así que $(${xa})$ es un factor. Divídelo entre $(${xa})$ y cancela.`,
    ],
    solution: stepsPointXA(fn, a, r`m_{\text{tan}}`),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tangente y secante en una gráfica                               */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  let a = 0, b = 0, p = 1, q = 1, alpha = Frac.of(1);
  for (let i = 0; i < 300; i++) {
    q = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : 2;
    p = level === 3 ? rng.pick([1, -1, 3, -3, 5, -5]) : rng.intNZ(-3, 3);
    if (q === 2 && p % 2 === 0) continue;
    alpha = level === 1 ? Frac.of(rng.sign()) : rng.pick([Frac.of(1, 2), Frac.of(-1, 2), Frac.of(1), Frac.of(-1)]);
    a = rng.int(-3, 2);
    b = rng.int(-2, 2);
    const m = Frac.of(p, q);
    const sec = m.add(alpha.mul(2));
    const qy = Frac.of(b).add(m.mul(2)).add(alpha.mul(4)).toNumber();
    const ry = b - p; // R = (a - q, b - p)
    if (sec.isZero()) continue;
    if (Math.abs(qy) > 5 || Math.abs(ry) > 5 || a - q < -5) continue;
    break;
  }
  const m = Frac.of(p, q);
  const sec = m.add(alpha.mul(2));
  const lin = Poly.of(1, -a);
  const curve = Poly.constant(b).add(lin.scale(m)).add(lin.pow(2).scale(alpha));
  const tangent = Poly.of(m, Frac.of(b).sub(m.mul(a)));
  const qx = a + 2;
  const qy = Frac.of(b).add(m.mul(2)).add(alpha.mul(4)).toNumber();
  const rx = a - q;
  const ry = b - p;
  const secLine = Poly.of(sec, Frac.of(b).sub(sec.mul(a)));
  return {
    variant: 'desde-grafica',
    statement: r`En la figura, la curva \azul{azul} pasa por $P${fmt.point(a, b)}$. La recta \naranja{naranja} es la secante que pasa por $P$ y por $Q$, y la recta \verde{verde} es la tangente a la curva en $P$ (pasa por $R$). Halla la pendiente de la secante $PQ$ y la pendiente de la tangente en $P$.`,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns: [
        { expr: curve.toExpr('x'), color: 'azul' },
        { expr: secLine.toExpr('x'), color: 'naranja', dashed: true },
        { expr: tangent.toExpr('x'), color: 'verde' },
      ],
      points: [
        { x: a, y: b, color: 'rojo', label: r`P` },
        { x: qx, y: qy, color: 'naranja', label: r`Q` },
        { x: rx, y: ry, color: 'verde', label: r`R` },
      ],
      alt: `Una curva azul con tres puntos marcados: P sobre la curva, Q sobre la curva a la derecha de P, y R sobre la recta tangente verde, a la izquierda de P. Una recta naranja punteada une P y Q y una recta verde toca la curva solo en P.`,
    }),
    answer: ans.multi([
      [r`Pendiente de la secante $PQ$`, ans.frac(sec)],
      [r`Pendiente de la tangente en $P$`, ans.frac(m)],
    ]),
    seconds: 100,
    hints: [
      r`Lee las coordenadas de $P$ y de $Q$ en la cuadrícula; la pendiente de la secante es el cambio vertical entre el cambio horizontal de esos dos puntos.`,
      r`La tangente pasa por $P$ y por $R$: usa esos dos puntos para su pendiente.`,
    ],
    solution: [
      step(
        r`Lee las coordenadas de los puntos: $P = ${fmt.point(a, b)}$, $Q = ${fmt.point(qx, qy)}$ y $R = ${fmt.point(rx, ry)}$.`,
      ),
      step(
        r`Pendiente de la secante $PQ$: cambio vertical entre cambio horizontal.`,
        r`m_{\text{sec}} = \frac{${fmt.num(qy)} - ${fmt.paren(b)}}{${qx} - ${fmt.paren(a)}} = ${fmt.num(sec)}`,
        { prompt: r`¿Cuánto cambia $y$ al ir de $P$ a $Q$?`, answer: ans.frac(Frac.of(qy).sub(b)) },
      ),
      step(
        r`Pendiente de la tangente: usa $P$ y $R$, que están sobre la recta verde.`,
        r`m_{\text{tan}} = \frac{${b} - ${fmt.paren(ry)}}{${a} - ${fmt.paren(rx)}} = ${fmt.num(m)}`,
      ),
      step(
        r`Observa que las dos pendientes son distintas: la secante solo aproxima a la tangente. Al acercar $Q$ a $P$, $m_{\text{sec}}$ se acerca a $m_{\text{tan}} = ${fmt.num(m)}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/pendiente-tangente',

  lesson: {
    intro: r`La **recta tangente** a una curva en un punto $P$ es la recta que "abraza" la curva ahí y sigue su dirección. Para hallar su pendiente no alcanza con un punto, así que se toma un segundo punto $Q$ de la curva, se calcula la pendiente de la **secante** $PQ$ y se acerca $Q$ a $P$. La pendiente de la tangente es el número al que se acercan las pendientes de las secantes: un **límite**.`,

    visual: {
      text: r`Trabaja con la curva \azul{$f(x) = x^{2}$} y el punto fijo \rojo{$P = (1, 1)$}. La recta \naranja{naranja} es una **secante**: pasa por $P$ y por un segundo punto $Q$ de la curva. Su pendiente sí se puede calcular con dos puntos:

$$\naranja{m_{\text{sec}}} = \frac{f(1 + h) - f(1)}{h} = \frac{(1 + h)^{2} - 1}{h} = 2 + h$$

Ahora acerca $Q$ a $P$ (haz $h$ cada vez más pequeño). La secante \naranja{naranja} gira hasta confundirse con la tangente \verde{verde}, y su pendiente se acerca a un número:

$$\verde{m_{\text{tan}}} = \lim_{h \to 0} (2 + h) = 2$$`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 10],
            fns: [
              { expr: 'x^2', color: 'azul' },
              { expr: '4x - 3', color: 'naranja' },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`P(1, 1)` },
              { x: 3, y: 9, color: 'naranja', label: r`Q(3, 9)` },
            ],
            alt: `Parábola azul con el punto P uno coma uno y el punto Q tres coma nueve. Una recta secante naranja pasa por los dos y tiene pendiente cuatro.`,
          }),
          caption: r`Con $h = 2$, el punto \naranja{$Q$} es $(3, 9)$ y la secante tiene pendiente $\frac{9 - 1}{3 - 1} = 4$, que es $2 + h$.`,
        },
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 9],
            fns: [
              { expr: 'x^2', color: 'azul' },
              { expr: '3x - 2', color: 'naranja', dashed: true },
              { expr: '2.5x - 1.5', color: 'naranja', dashed: true },
              { expr: '2x - 1', color: 'verde' },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`P` },
              { x: 2, y: 4, color: 'naranja', label: r`h = 1` },
              { x: 1.5, y: 2.25, color: 'naranja', label: r`h = 0.5` },
            ],
            alt: `La misma parábola con P y dos puntos más cercanos a P. Las secantes naranjas punteadas tienen pendientes tres y dos punto cinco; la tangente verde, que apenas toca la curva en P, tiene pendiente dos.`,
          }),
          caption: r`Al acercar $Q$ a $P$, las secantes \naranja{naranja} (pendientes $3$, $2.5$, …) se acercan a la tangente \verde{verde} (pendiente $2$).`,
        },
        {
          figure: table({
            headers: [r`$h$`, r`$m_{\text{sec}} = 2 + h$`],
            rows: [
              [r`$1$`, r`$3$`],
              [r`$0.5$`, r`$2.5$`],
              [r`$0.1$`, r`$2.1$`],
              [r`$0.01$`, r`$2.01$`],
              [r`$0.001$`, r`$2.001$`],
            ],
            alt: `Tabla: cuando h vale uno, medio, una décima, una centésima y una milésima, la pendiente de la secante vale tres, dos punto cinco, dos punto uno, dos punto cero uno y dos punto cero cero uno. Se acerca a dos.`,
          }),
          caption: r`Las pendientes se acercan a $2$ sin necesidad de usar $h = 0$, que daría $\frac{0}{0}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una carretera con curvas y un punto donde quieres saber qué tan inclinada va, justo ahí, en ese instante. ' +
        'Con una recta es fácil: tomas dos puntos y divides lo que subes entre lo que avanzas. ' +
        'Pero la tangente solo toca la curva en un punto, y con un solo punto no puedes calcular una pendiente. ' +
        'El truco es pedir prestado un segundo punto de la curva, un poquito más adelante, y trazar la recta que pasa por los dos. ' +
        'Esa recta se llama secante, y su pendiente sí se puede calcular. ' +
        'Ahora acerca el segundo punto al primero, cada vez más. La secante gira y se parece cada vez más a la tangente, y su pendiente se acerca a un número. ' +
        'Ese número es la pendiente de la tangente. ' +
        'Dicho de otra forma: la pendiente de la tangente es el límite de las pendientes de las secantes, cuando la distancia entre los dos puntos se hace tan pequeña como quieras.',
      mnemonic: 'Dos puntos dan una secante; acércalos tanto como quieras y la secante se vuelve tangente.',
      selfTalk: 'Explica en voz alta por qué un solo punto no basta para calcular la pendiente de la tangente, y cómo ayuda acercar una secante.',
    },

    reading: {
      text: r`**Definición.** Sea $f$ una función y $P = (a, f(a))$ un punto de su gráfica. Para $h \neq 0$, la recta **secante** que pasa por $P$ y por $Q = (a + h, f(a + h))$ tiene pendiente

$$m_{\text{sec}} = \frac{f(a + h) - f(a)}{h}.$$

La pendiente de la recta **tangente** a la gráfica en $P$ es el límite de estas pendientes cuando $Q$ se acerca a $P$, si ese límite existe:

$$m_{\text{tan}} = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h} = \lim_{x \to a} \frac{f(x) - f(a)}{x - a}.$$

Las dos formas son la misma: basta llamar $x = a + h$.

**Procedimiento.**

1. Escribe el cociente $\frac{f(a + h) - f(a)}{h}$ (o $\frac{f(x) - f(a)}{x - a}$).
2. Sustituye, desarrolla y simplifica el numerador hasta poder cancelar el factor $h$ (o $x - a$, factorizando).
3. Calcula el límite de lo que queda.

**Notas.**

- Si sustituyes $h = 0$ antes de simplificar obtienes $\frac{0}{0}$, que no dice nada: por eso se simplifica primero.
- $h$ puede ser positivo (Q a la derecha de $P$) o negativo (a la izquierda); el límite debe ser el mismo por ambos lados.
- Si el límite no existe, la gráfica no tiene una tangente con pendiente definida en $P$ (por ejemplo, en una esquina).
- Una tabla de valores solo sugiere el límite; el álgebra lo confirma.`,
      terms: [
        { term: 'Recta secante', def: r`Recta que corta a la curva en dos puntos, por ejemplo $P$ y $Q$.` },
        { term: 'Recta tangente', def: r`Recta que pasa por $P$ y tiene como pendiente el límite de las pendientes de las secantes $PQ$ cuando $Q \to P$.` },
        { term: 'Cociente de diferencias', def: r`La expresión $\frac{f(a + h) - f(a)}{h}$, que es la pendiente de la secante.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa la gráfica de $f(x) = x^{2}$ con $P = (1, 1)$ fijo y mueve el deslizador $h$, que coloca el punto $Q$. 1) Con $h = 1.5$ anota la pendiente de la secante. 2) Baja $h$ a $1$, $0.5$ y $0.1$ y anota cada pendiente; **predice** la siguiente antes de mover. 3) Pasa a valores negativos ($h = -0.5$, $-0.1$): $Q$ queda a la izquierda de $P$. ¿A qué número se acercan las pendientes por ese lado? 4) Pon $h = 0$: ¿qué recta ves? ¿Por qué la fórmula $\frac{f(1 + h) - f(1)}{h}$ no se puede usar ahí?`,
      explore: {
        params: [{ name: 'h', label: 'h', min: -1, max: 2, step: 0.1, value: 1.5 }],
        graph: graph({
          x: [-1, 4],
          y: [-1, 10],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: '1 + (2 + h)*(x - 1)', color: 'naranja' },
            { expr: '2x - 1', color: 'verde', dashed: true },
          ],
          points: [
            { x: 1, y: 1, color: 'rojo', label: r`P` },
            { x: '1 + h', y: '(1 + h)^2', color: 'naranja', label: r`Q` },
          ],
          alt: `Parábola azul con el punto fijo P uno coma uno y un punto Q que se mueve sobre la curva. La secante naranja pasa por P y Q; la tangente verde punteada pasa por P con pendiente dos.`,
        }),
        readouts: [
          { label: r`Pendiente de la secante $2 + h$`, expr: '2 + h', decimals: 2 },
          { label: r`Pendiente de la tangente`, expr: '2', decimals: 0 },
        ],
        prompt: r`Mueve $h$ hacia $0$ por los dos lados: la secante \naranja{naranja} se encima a la tangente \verde{verde} y su pendiente se acerca a $2$.`,
      },
    },

    formulas: [
      r`m_{\text{sec}} = \frac{f(a + h) - f(a)}{h}`,
      r`m_{\text{tan}} = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}`,
      r`m_{\text{tan}} = \lim_{x \to a} \frac{f(x) - f(a)}{x - a}`,
    ],

    mistakes: [
      {
        wrong: r`$\displaystyle \lim_{h \to 0} \frac{(1 + h)^{2} - 1}{h} = \frac{0}{0} = 0$`,
        right: r`$\displaystyle \lim_{h \to 0} \frac{2h + h^{2}}{h} = \lim_{h \to 0} (2 + h) = 2$`,
        why: r`Sustituir $h = 0$ de inmediato da $\frac{0}{0}$, que es indeterminado (no vale $0$). Primero desarrolla, factoriza y cancela $h$; después toma el límite.`,
      },
      {
        wrong: r`$m_{\text{sec}} = f(a + h) - f(a)$`,
        right: r`$m_{\text{sec}} = \dfrac{f(a + h) - f(a)}{h}$`,
        why: r`Se olvida dividir entre $h$. Una pendiente es cambio vertical entre cambio horizontal, y aquí el cambio horizontal es $(a + h) - a = h$.`,
      },
      {
        wrong: r`$(1 + h)^{2} = 1 + h^{2}$`,
        right: r`$(1 + h)^{2} = 1 + 2h + h^{2}$`,
        why: r`El cuadrado de una suma no es la suma de los cuadrados: falta el término del doble producto. Sin él, el $h$ del numerador desaparece y el cociente sale mal.`,
      },
    ],

    realWorld: r`Lo que marca el velocímetro de un auto en este instante no es una velocidad promedio, sino el límite de velocidades promedio en intervalos de tiempo cada vez más cortos: justo la pendiente de una tangente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'secante-simplificada':
        return secanteSimplificada(rng, level);
      case 'limite-x-a':
        return limiteXA(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return tablaSecantes(rng, level);
    }
  },
});
