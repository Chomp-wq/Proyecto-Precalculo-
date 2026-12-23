/**
 * Sistemas depredador-presa de Lotka-Volterra:
 *   dx/dt = ax - bxy   (presas),   dy/dt = -cy + dxy   (depredadores).
 * Equilibrios, trayectorias de fase y su interpretación.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { decStr, expEx, expTex } from './_ecuaciones-diferenciales-b';

const VARIANTS = ['equilibrio', 'interpretar', 'pendiente-fase', 'ejes'] as const;
type Variant = (typeof VARIANTS)[number];

const SCENES: { art: string; prey: string; pred: string }[] = [
  { art: 'Los', prey: 'conejos', pred: 'zorros' },
  { art: 'Las', prey: 'liebres', pred: 'linces' },
  { art: 'Los', prey: 'ciervos', pred: 'lobos' },
  { art: 'Los', prey: 'peces pequeños', pred: 'tiburones' },
];

interface Sys {
  a: Frac;
  b: Frac;
  c: Frac;
  d: Frac;
  /** Equilibrio con ambas poblaciones positivas: (c/d, a/b). */
  xs: Frac;
  ys: Frac;
  art: string;
  prey: string;
  pred: string;
}

/** Número del enunciado: decimal exacto si lo es, si no fracción. */
const n = (f: Frac): number => Number(decStr(f) ?? f.toNumber());
const tx = (f: Frac): string => fmt.num(n(f));

function makeSys(rng: Rng, level: Level): Sys {
  const scene = rng.pick(SCENES);
  let a = Frac.of(6), b = Frac.of(2), c = Frac.of(4), d = Frac.of(2);
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      const xs = rng.int(2, 8);
      const ys = rng.int(2, 8);
      if (xs === ys) continue;
      const bb = rng.pick([1, 2]);
      const dd = rng.pick([1, 2]);
      a = Frac.of(bb * ys);
      b = Frac.of(bb);
      c = Frac.of(dd * xs);
      d = Frac.of(dd);
      break;
    }
    if (level === 2) {
      const aa = rng.int(1, 9);
      const cc = rng.int(1, 9);
      const bb = rng.pick([2, 3, 4, 5]);
      const dd = rng.pick([2, 3, 4, 5]);
      if (aa % bb === 0 || cc % dd === 0) continue;
      a = Frac.of(aa);
      b = Frac.of(bb);
      c = Frac.of(cc);
      d = Frac.of(dd);
      break;
    }
    const xs = rng.pick([10, 12, 15, 20, 25, 30, 40, 50]);
    const ys = rng.pick([5, 8, 10, 16, 20, 25, 40]);
    const aa = Frac.of(rng.pick([2, 3, 4, 5, 6, 8]), 10);
    const cc = Frac.of(rng.pick([2, 3, 4, 5, 6, 8]), 10);
    const bb = aa.div(ys);
    const dd = cc.div(xs);
    if (decStr(bb) === null || decStr(dd) === null) continue;
    a = aa;
    b = bb;
    c = cc;
    d = dd;
    break;
  }
  return { a, b, c, d, xs: c.div(d), ys: a.div(b), art: scene.art, prey: scene.prey, pred: scene.pred };
}

/** Ecuaciones del sistema (factorizadas en el nivel 1, desarrolladas en los demás). */
function systemTex(s: Sys, level: Level): string {
  const f1 = level === 1 ? r`x\left(${fmt.terms([[n(s.a), ''], [-n(s.b), 'y']])}\right)` : fmt.terms([[n(s.a), 'x'], [-n(s.b), 'xy']]);
  const f2 = level === 1 ? r`y\left(${fmt.terms([[n(s.d), 'x'], [-n(s.c), '']])}\right)` : fmt.terms([[-n(s.c), 'y'], [n(s.d), 'xy']]);
  return r`$$\begin{cases} \dfrac{dx}{dt} = ${f1} \\ \dfrac{dy}{dt} = ${f2} \end{cases}$$`;
}

function intro(s: Sys): string {
  return r`${s.art} ${s.prey} (presas, $x$) y los ${s.pred} (depredadores, $y$) de una región cumplen el modelo de Lotka-Volterra, con $t$ en años y las poblaciones en cientos de individuos:`;
}

/** Valor de dx/dt y dy/dt en (x1, y1). */
function rates(s: Sys, x1: number, y1: number): { dx: Frac; dy: Frac } {
  return {
    dx: Frac.of(x1).mul(s.a.sub(s.b.mul(y1))),
    dy: Frac.of(y1).mul(s.d.mul(x1).sub(s.c)),
  };
}

/** `\frac{num}{den} = val` sin repetir cuando ya coincide. */
function quotient(num: Frac, den: Frac, val: Frac): string {
  if (den.equals(1)) return fmt.num(val);
  const raw = r`\frac{${tx(num)}}{${tx(den)}}`;
  const v = fmt.num(val);
  return raw === v ? raw : `${raw} = ${v}`;
}

/** Respuesta numérica de un racional: decimal exacto si lo es, si no fracción irreducible. */
function numAns(f: Frac) {
  return decStr(f) !== null ? ans.num(f.toNumber()) : ans.frac(f.n, f.d);
}

/** Elige un entero positivo distinto de `avoid` entre 1 y `max`. */
function pickAround(rng: Rng, avoid: Frac, max: number): number {
  for (let i = 0; i < 100; i++) {
    const v = rng.int(1, max);
    if (!avoid.equals(v)) return v;
  }
  return avoid.equals(1) ? 2 : 1;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto de equilibrio                                            */
/* -------------------------------------------------------------------------- */

function equilibrio(rng: Rng, level: Level): Problem {
  const s = makeSys(rng, level);
  const f1 = r`x\left(${fmt.terms([[n(s.a), ''], [-n(s.b), 'y']])}\right)`;
  const f2 = r`y\left(${fmt.terms([[n(s.d), 'x'], [-n(s.c), '']])}\right)`;
  return {
    variant: 'equilibrio',
    statement: r`${intro(s)}

${systemTex(s, level)}

Halla el punto de equilibrio $(x, y)$ en el que coexisten las dos poblaciones (ninguna es cero).${level === 2 ? ' Escribe cada coordenada como entero o fracción simplificada.' : ''}`,
    answer: ans.tuple([s.xs, s.ys], { brackets: 'paren' }),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`En un equilibrio las dos poblaciones no cambian: $\frac{dx}{dt} = 0$ y $\frac{dy}{dt} = 0$ a la vez.`,
      r`Factoriza cada ecuación (saca $x$ en la primera y $y$ en la segunda) e iguala a cero cada factor. Descarta $x = 0$ y $y = 0$.`,
    ],
    solution: [
      step(
        r`En un equilibrio las dos poblaciones permanecen constantes: ambas derivadas valen $0$. Factoriza cada ecuación.`,
        r`${f1} = 0, \qquad ${f2} = 0`,
      ),
      step(
        r`En la primera, $x = 0$ no sirve (no habría presas), así que el otro factor debe ser cero. Despeja $y$.`,
        r`${fmt.terms([[n(s.a), ''], [-n(s.b), 'y']])} = 0 \;\Rightarrow\; y = ${quotient(s.a, s.b, s.ys)}`,
        { prompt: r`¿Qué valor de $y$ anula la primera ecuación (con $x \neq 0$)?`, answer: numAns(s.ys) },
      ),
      step(
        r`En la segunda, $y = 0$ no sirve (no habría depredadores), así que el otro factor debe ser cero. Despeja $x$.`,
        r`${fmt.terms([[n(s.d), 'x'], [-n(s.c), '']])} = 0 \;\Rightarrow\; x = ${quotient(s.c, s.d, s.xs)}`,
        { prompt: r`¿Qué valor de $x$ anula la segunda ecuación (con $y \neq 0$)?`, answer: numAns(s.xs) },
      ),
      step(
        r`El equilibrio con coexistencia es $\left(\frac{c}{d}, \frac{a}{b}\right)$: con $x = ${fmt.num(s.xs)}$ y $y = ${fmt.num(s.ys)}$ (en cientos), ninguna población cambia. (El otro equilibrio, $(0, 0)$, es la extinción de ambas.)`,
        r`(x, y) = ${fmt.point(s.xs, s.ys)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: interpretar el signo de las razones de cambio                  */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  const s = makeSys(rng, level);
  const maxX = Math.max(3, Math.ceil(s.xs.toNumber() * 2));
  const maxY = Math.max(3, Math.ceil(s.ys.toNumber() * 2));
  const x1 = pickAround(rng, s.xs, maxX);
  const y1 = pickAround(rng, s.ys, maxY);
  const { dx, dy } = rates(s, x1, y1);
  const preyUp = dx.sign() > 0;
  const predUp = dy.sign() > 0;
  const options = [
    `Las presas aumentan y los depredadores aumentan.`,
    `Las presas aumentan y los depredadores disminuyen.`,
    `Las presas disminuyen y los depredadores aumentan.`,
    `Las presas disminuyen y los depredadores disminuyen.`,
  ];
  const correct = (preyUp ? 0 : 2) + (predUp ? 0 : 1);
  const figure =
    level === 1
      ? graph({
          x: [0, 2 * maxX],
          y: [0, 2 * maxY],
          vectorField: { p: `x*(${n(s.a)} - ${n(s.b)}*y)`, q: `y*(${n(s.d)}*x - ${n(s.c)})`, color: 'gris' },
          points: [{ x: x1, y: y1, color: 'rojo', label: fmt.point(x1, y1) }],
          xLabel: 'x',
          yLabel: 'y',
          alt: `Campo vectorial del sistema depredador-presa con un punto rojo que marca el estado actual de las poblaciones.`,
        })
      : undefined;
  const signWord = (v: Frac): string => (v.sign() > 0 ? 'positiva' : 'negativa');

  return {
    variant: 'interpretar',
    statement: r`${intro(s)}

${systemTex(s, level)}

Hoy $x = ${x1}$ y $y = ${y1}$ (cientos de ${s.prey} y de ${s.pred}, respectivamente). ¿Qué ocurre ahora mismo con cada población?`,
    figure,
    answer: ans.choice(options, correct, { fixedOrder: true }),
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`El signo de la derivada dice si la población crece (positivo) o decrece (negativo). Evalúa cada ecuación en $x = ${x1}$, $y = ${y1}$.`,
      r`También sirve comparar con el equilibrio $\left(\frac{c}{d}, \frac{a}{b}\right)$: las presas crecen si hay pocos depredadores y los depredadores crecen si hay muchas presas.`,
    ],
    solution: [
      step(
        r`Evalúa $\frac{dx}{dt}$ en $x = ${x1}$, $y = ${y1}$.`,
        r`\frac{dx}{dt} = ${fmt.terms([[n(s.a), 'x'], [-n(s.b), 'xy']])} \Big|_{(${x1}, ${y1})} = ${tx(dx)}`,
        { prompt: r`¿Cuánto vale $\frac{dx}{dt}$ cuando $x = ${x1}$ y $y = ${y1}$?`, answer: ans.num(dx.toNumber()) },
      ),
      step(
        r`Evalúa $\frac{dy}{dt}$ en el mismo estado.`,
        r`\frac{dy}{dt} = ${fmt.terms([[-n(s.c), 'y'], [n(s.d), 'xy']])} \Big|_{(${x1}, ${y1})} = ${tx(dy)}`,
        { prompt: r`¿Cuánto vale $\frac{dy}{dt}$ cuando $x = ${x1}$ y $y = ${y1}$?`, answer: ans.num(dy.toNumber()) },
      ),
      step(
        r`$\frac{dx}{dt}$ es ${signWord(dx)}: las presas ${preyUp ? 'aumentan' : 'disminuyen'}. $\frac{dy}{dt}$ es ${signWord(dy)}: los depredadores ${predUp ? 'aumentan' : 'disminuyen'}.`,
      ),
      step(
        r`Se ve en el plano de fase: con $x = ${x1}$ ${x1 > s.xs.toNumber() ? `(a la derecha de $\\frac{c}{d} = ${fmt.num(s.xs)}$)` : `(a la izquierda de $\\frac{c}{d} = ${fmt.num(s.xs)}$)`} los depredadores ${predUp ? 'aumentan' : 'disminuyen'}, y con $y = ${y1}$ ${y1 > s.ys.toNumber() ? `(arriba de $\\frac{a}{b} = ${fmt.num(s.ys)}$)` : `(abajo de $\\frac{a}{b} = ${fmt.num(s.ys)}$)`} las presas ${preyUp ? 'aumentan' : 'disminuyen'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pendiente de la trayectoria de fase                            */
/* -------------------------------------------------------------------------- */

function pendienteFase(rng: Rng, level: Level): Problem {
  const s = makeSys(rng, level);
  const maxX = Math.max(3, Math.ceil(s.xs.toNumber() * 2));
  const maxY = Math.max(3, Math.ceil(s.ys.toNumber() * 2));
  let x1 = 1, y1 = 1;
  for (let i = 0; i < 100; i++) {
    x1 = pickAround(rng, s.xs, maxX);
    y1 = pickAround(rng, s.ys, maxY);
    const { dx, dy } = rates(s, x1, y1);
    if (!dx.isZero() && !dy.isZero()) break;
  }
  const { dx, dy } = rates(s, x1, y1);
  const m = dy.div(dx);
  const expr = `(${y1}*(${n(s.d)}*${x1} - ${n(s.c)}))/(${x1}*(${n(s.a)} - ${n(s.b)}*${y1}))`;

  return {
    variant: 'pendiente-fase',
    statement: r`${intro(s)}

${systemTex(s, level)}

Las trayectorias del plano de fase $(x, y)$ tienen pendiente $\frac{dy}{dx} = \frac{dy/dt}{dx/dt}$. Calcula la pendiente de la trayectoria que pasa por $${fmt.point(x1, y1)}$. Escríbela como entero o fracción simplificada.`,
    answer: ans.frac(m.n, m.d),
    oracle: { kind: 'value', expr },
    seconds: level === 1 ? 80 : 130,
    hints: [
      r`Por la regla de la cadena, $\frac{dy}{dx} = \frac{dy/dt}{dx/dt}$. Evalúa cada derivada en $x = ${x1}$, $y = ${y1}$.`,
      r`Cuidado con el orden: va $\frac{dy}{dt}$ arriba y $\frac{dx}{dt}$ abajo.`,
    ],
    solution: [
      step(
        r`Calcula $\frac{dx}{dt}$ en $${fmt.point(x1, y1)}$.`,
        r`\frac{dx}{dt} = ${fmt.terms([[n(s.a), 'x'], [-n(s.b), 'xy']])} = ${tx(dx)}`,
        { prompt: r`¿Cuánto vale $\frac{dx}{dt}$ ahí?`, answer: ans.num(dx.toNumber()) },
      ),
      step(
        r`Calcula $\frac{dy}{dt}$ en el mismo punto.`,
        r`\frac{dy}{dt} = ${fmt.terms([[-n(s.c), 'y'], [n(s.d), 'xy']])} = ${tx(dy)}`,
        { prompt: r`¿Cuánto vale $\frac{dy}{dt}$ ahí?`, answer: ans.num(dy.toNumber()) },
      ),
      step(
        r`Divide (regla de la cadena) y simplifica.`,
        r`\frac{dy}{dx} = \frac{dy/dt}{dx/dt} = ${tx(dx) === '1' ? tx(dy) : r`\frac{${tx(dy)}}{${tx(dx)}}${r`\frac{${tx(dy)}}{${tx(dx)}}` === fmt.num(m) ? '' : ` = ${fmt.num(m)}`}`}`,
      ),
      step(
        r`La pendiente es ${m.sign() > 0 ? 'positiva: ahí las dos poblaciones aumentan juntas o disminuyen juntas' : 'negativa: ahí una población aumenta mientras la otra disminuye'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: los ejes (una población ausente)                               */
/* -------------------------------------------------------------------------- */

function ejes(rng: Rng, level: Level): Problem {
  const s = makeSys(rng, level);
  const noPred = rng.bool();
  const v0 = level === 3 ? rng.pick([20, 40, 50, 100]) : rng.int(2, 9);
  const rate = noPred ? s.a : s.c;
  const rateTex = tx(rate);
  const answerExpr = noPred ? `${v0}*${expEx(rate, 't', true)}` : `${v0}*${expEx(rate.neg(), 't', true)}`;
  const grow = noPred ? expTex(rate, 't', true) : expTex(rate.neg(), 't', true);
  const absent = noPred ? 'depredadores' : 'presas';
  const var0 = noPred ? 'x' : 'y';
  const absVar = noPred ? 'y' : 'x';
  const eqSimple = noPred ? r`\frac{dx}{dt} = ${fmt.coef(n(s.a), 'x')}` : r`\frac{dy}{dt} = ${fmt.coef(-n(s.c), 'y')}`;
  const whichPop = noPred ? s.prey : s.pred;
  const residual = noPred ? `y1 - (${n(s.a)})*y` : `y1 + (${n(s.c)})*y`;

  return {
    variant: 'ejes',
    statement: r`${intro(s)}

${systemTex(s, level)}

En $t = 0$ no hay ${absent} ($${absVar} = 0$) y $${var0}(0) = ${v0}$ (cientos de ${whichPop}). Halla $${var0}(t)$.`,
    answer: ans.expr(answerExpr, { vars: ['t'] }),
    oracle: { kind: 'ode', residual, order: 1, indep: 't', initial: [{ x: 0, order: 0, value: v0 }] },
    seconds: 110,
    hints: [
      r`Si $${absVar} = 0$, sustituye en las dos ecuaciones: ¿qué le pasa a $\frac{d${absVar}}{dt}$? ¿En qué se convierte la otra ecuación?`,
      r`Queda una ecuación separable de la forma $\frac{d${var0}}{dt} = k${var0}$; su solución es $${var0} = Ce^{kt}$.`,
    ],
    solution: [
      step(
        r`Con $${absVar} = 0$ la ecuación de ${absent} da $\frac{d${absVar}}{dt} = 0$: se queda en $0$ para siempre. Sustituye $${absVar} = 0$ en la otra ecuación.`,
        eqSimple,
      ),
      step(
        r`Es separable: separa variables, integra y aplica la exponencial.`,
        r`\int \frac{d${var0}}{${var0}} = \int ${noPred ? '' : '-'}${rateTex}\,dt \;\Rightarrow\; ${var0} = C\,${grow}`,
      ),
      step(
        r`Usa $${var0}(0) = ${v0}$: en $t = 0$ la exponencial vale $1$.`,
        r`${v0} = C \cdot 1 \;\Rightarrow\; C = ${v0}`,
        { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(v0) },
      ),
      step(
        noPred
          ? r`Sin depredadores, las presas crecen exponencialmente sin límite.`
          : r`Sin presas, los depredadores decaen exponencialmente hacia $0$: se extinguen.`,
        r`${var0}(t) = ${v0}${grow}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/depredador-presa',

  lesson: {
    intro: r`El **modelo de Lotka-Volterra** describe dos poblaciones que interactúan: las presas $x$ y los depredadores $y$. Las presas crecen solas, pero los depredadores se las comen; los depredadores mueren de hambre sin presas y prosperan cuando hay muchas. No hay fórmula sencilla para $x(t)$ y $y(t)$, pero sí puedes hallar los equilibrios y leer las trayectorias en el plano de fase.`,

    visual: {
      text: r`Para el sistema $\frac{dx}{dt} = 2x - xy$, $\frac{dy}{dt} = -3y + xy$, la primera gráfica es el **plano de fase**: cada punto $(x, y)$ es un estado (presas, depredadores), las flechas grises indican hacia dónde se mueve y las curvas \azul{azules} son trayectorias. Todas rodean el punto de equilibrio \rojo{$\left(\frac{c}{d}, \frac{a}{b}\right) = (3, 2)$}.

Las rectas punteadas \naranja{$x = \frac{c}{d}$} y \morado{$y = \frac{a}{b}$} dividen el plano en cuatro regiones. En cada una, el signo de $\frac{dx}{dt}$ y de $\frac{dy}{dt}$ es fijo, y eso hace que las trayectorias giren en sentido contrario a las manecillas del reloj: presas y depredadores suben y bajan en ciclos.`,
      figures: [
        {
          figure: graph({
            x: [0, 8],
            y: [0, 6],
            vectorField: { p: 'x*(2 - y)', q: 'y*(x - 3)', color: 'gris' },
            implicit: [
              { expr: 'x - 3*ln(x) + y - 2*ln(y) - 0.5', color: 'azul' },
              { expr: 'x - 3*ln(x) + y - 2*ln(y) - 0.9', color: 'azul' },
              { expr: 'x - 3*ln(x) + y - 2*ln(y) - 1.3', color: 'azul' },
            ],
            vlines: [{ at: 3, color: 'naranja', dashed: true }],
            hlines: [{ at: 2, color: 'morado', dashed: true }],
            points: [{ x: 3, y: 2, color: 'rojo', label: '(3, 2)' }],
            xLabel: 'x',
            yLabel: 'y',
            alt: `Plano de fase con flechas grises, tres curvas cerradas azules alrededor del punto rojo de equilibrio tres coma dos, una recta vertical naranja punteada en tres y una recta horizontal morada punteada en dos.`,
          }),
          caption: r`Las trayectorias \azul{azules} son curvas cerradas alrededor del equilibrio \rojo{$(3, 2)$}.`,
        },
        {
          figure: graph({
            x: [0, 8],
            y: [0, 6],
            vlines: [{ at: 3, color: 'naranja', dashed: true, label: 'x = c/d' }],
            hlines: [{ at: 2, color: 'morado', dashed: true, label: 'y = a/b' }],
            labels: [
              { x: 5.6, y: 1, text: String.raw`x\uparrow\ y\uparrow`, color: 'azul' },
              { x: 5.6, y: 4.6, text: String.raw`x\downarrow\ y\uparrow`, color: 'azul' },
              { x: 1.4, y: 4.6, text: String.raw`x\downarrow\ y\downarrow`, color: 'azul' },
              { x: 1.4, y: 1, text: String.raw`x\uparrow\ y\downarrow`, color: 'azul' },
            ],
            points: [{ x: 3, y: 2, color: 'rojo' }],
            xLabel: 'x',
            yLabel: 'y',
            alt: `Plano dividido en cuatro regiones por una recta vertical naranja en tres y una horizontal morada en dos; cada región indica si las presas y los depredadores aumentan o disminuyen.`,
          }),
          caption: r`Debajo de \morado{$y = \frac{a}{b}$} las presas crecen; a la derecha de \naranja{$x = \frac{c}{d}$} los depredadores crecen.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una isla con conejos y zorros. Los conejos, sin zorros, se multiplican sin parar. Los zorros, sin conejos, se mueren de hambre. Cuando conviven, cada encuentro es bueno para el zorro y malo para el conejo. ' +
        'Hay un punto de equilibrio: una cantidad de conejos y una de zorros con la que nada cambia. Se encuentra igualando a cero las dos razones de cambio. Lo curioso es que los conejos se estabilizan cuando los zorros alcanzan cierto valor, y los zorros cuando los conejos alcanzan otro. Es decir, cada población fija el valor de la otra. ' +
        'Fuera del equilibrio, pasa un ciclo. Si hay muchos conejos, los zorros aumentan. Con muchos zorros, los conejos bajan. Con pocos conejos, los zorros también bajan. Y con pocos zorros, los conejos vuelven a subir. Dibujado en un plano, ese baile es una curva cerrada que gira alrededor del equilibrio, siempre en sentido contrario a las manecillas del reloj.',
      mnemonic: 'Los conejos dependen de cuántos zorros hay; los zorros, de cuántos conejos hay. Pocos zorros, suben los conejos; muchos conejos, suben los zorros.',
      selfTalk: '¿Por qué las poblaciones no se estabilizan sino que suben y bajan en ciclo? Cuéntalo siguiendo una vuelta completa alrededor del equilibrio.',
    },

    reading: {
      text: r`**Modelo.** Sean $x(t)$ las presas y $y(t)$ los depredadores. El modelo de Lotka-Volterra es

$$\frac{dx}{dt} = ax - bxy, \qquad \frac{dy}{dt} = -cy + dxy, \qquad a, b, c, d > 0.$$

Sin depredadores las presas crecen exponencialmente (tasa $a$); sin presas los depredadores decaen (tasa $c$); los encuentros $xy$ reducen las presas (coeficiente $b$) y favorecen a los depredadores (coeficiente $d$).

**Equilibrios.** Son los puntos donde ambas derivadas valen cero. Al factorizar, $x(a - by) = 0$ y $y(dx - c) = 0$, y resultan

$$(0, 0) \qquad\text{y}\qquad \left(\frac{c}{d}, \frac{a}{b}\right).$$

**Procedimiento para analizar un punto $(x_1, y_1)$.**

1. Evalúa $\frac{dx}{dt}$ y $\frac{dy}{dt}$ en el punto: su signo indica si cada población crece o decrece.
2. La pendiente de la trayectoria de fase es $\frac{dy}{dx} = \frac{dy/dt}{dx/dt} = \frac{y(dx - c)}{x(a - by)}$, donde $\frac{dx}{dt} \neq 0$.
3. Las rectas $x = \frac{c}{d}$ y $y = \frac{a}{b}$ dividen el plano en cuatro regiones con signos fijos.

**Notas.**

- Separando variables en $\frac{dy}{dx}$ se obtiene que $dx - c\ln x + by - a\ln y$ es constante a lo largo de cada trayectoria. Las trayectorias con $x, y > 0$ son curvas cerradas alrededor de $\left(\frac{c}{d}, \frac{a}{b}\right)$ y se recorren en sentido contrario a las manecillas del reloj.
- Los ejes son trayectorias: si $y = 0$ entonces $\frac{dx}{dt} = ax$ y $x$ crece exponencialmente; si $x = 0$ entonces $\frac{dy}{dt} = -cy$ y $y$ decae.
- En un ciclo completo, el promedio de $x$ es $\frac{c}{d}$ y el de $y$ es $\frac{a}{b}$.`,
      terms: [
        { term: 'Punto de equilibrio', def: r`Estado $(x, y)$ en el que $\frac{dx}{dt} = 0$ y $\frac{dy}{dt} = 0$: las poblaciones no cambian.` },
        { term: 'Plano de fase', def: r`Plano $(x, y)$ donde cada trayectoria muestra cómo evolucionan juntas las dos poblaciones, sin dibujar el tiempo.` },
        { term: 'Modelo de Lotka-Volterra', def: r`Sistema de dos ecuaciones que describe la interacción entre presas y depredadores.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora el plano de fase moviendo los deslizadores. 1) Predice: si el depredador es más eficiente (sube $d$), ¿el equilibrio se mueve a la derecha o a la izquierda? Compruébalo con la lectura. 2) Sube $a$ (las presas se reproducen más): ¿cambia el equilibrio de las presas o el de los depredadores? 3) Elige un punto que no sea el equilibrio y, sin mirar las flechas, escribe qué población sube y cuál baja; luego revisa las flechas. 4) Consigue que el equilibrio quede en $(2, 4)$ con valores de $a$, $b$, $c$ y $d$ que tú elijas.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 6, step: 1, value: 2 },
          { name: 'b', label: 'b', min: 0.5, max: 2, step: 0.5, value: 1 },
          { name: 'c', label: 'c', min: 1, max: 6, step: 1, value: 3 },
          { name: 'd', label: 'd', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [0, 13],
          y: [0, 13],
          vectorField: { p: 'x*(a - b*y)', q: 'y*(d*x - c)', color: 'gris' },
          vlines: [{ at: 'c/d', color: 'naranja', dashed: true }],
          hlines: [{ at: 'a/b', color: 'morado', dashed: true }],
          points: [{ x: 'c/d', y: 'a/b', color: 'rojo' }],
          xLabel: 'x',
          yLabel: 'y',
          alt: `Campo vectorial del sistema depredador-presa con una recta vertical naranja punteada, una horizontal morada punteada y un punto rojo en su cruce, que es el equilibrio.`,
        }),
        readouts: [
          { label: r`Presas en equilibrio $\frac{c}{d}$`, expr: 'c/d', decimals: 2 },
          { label: r`Depredadores en equilibrio $\frac{a}{b}$`, expr: 'a/b', decimals: 2 },
        ],
        prompt: r`El punto \rojo{rojo} es el equilibrio $\left(\frac{c}{d}, \frac{a}{b}\right)$; las rectas \naranja{naranja} y \morado{morada} lo marcan. Observa cómo cambian las flechas a cada lado de las rectas.`,
      },
    },

    formulas: [
      r`\frac{dx}{dt} = ax - bxy, \qquad \frac{dy}{dt} = -cy + dxy`,
      r`\text{Equilibrios: } (0, 0) \ \text{y} \ \left(\frac{c}{d}, \frac{a}{b}\right)`,
      r`\frac{dy}{dx} = \frac{dy/dt}{dx/dt} = \frac{y\,(dx - c)}{x\,(a - by)}`,
      r`dx - c\ln x + by - a\ln y = K`,
    ],

    mistakes: [
      {
        wrong: r`El equilibrio es $\left(\frac{a}{b}, \frac{c}{d}\right)$`,
        right: r`$\left(\frac{c}{d}, \frac{a}{b}\right)$`,
        why: r`Las presas ($x$) se equilibran con $x = \frac{c}{d}$, que sale de la ecuación de los depredadores; los depredadores con $y = \frac{a}{b}$, que sale de la de las presas. Resuelve siempre las dos ecuaciones factorizadas.`,
      },
      {
        wrong: r`«El sistema tiene un solo equilibrio»`,
        right: r`Tiene dos: $(0, 0)$ y $\left(\frac{c}{d}, \frac{a}{b}\right)$`,
        why: r`Al factorizar, cada ecuación se anula con $x = 0$ o $y = 0$ además del otro factor. El origen es el equilibrio de extinción de ambas poblaciones.`,
      },
      {
        wrong: r`$\frac{dy}{dx} = \frac{dx/dt}{dy/dt}$`,
        right: r`$\frac{dy}{dx} = \frac{dy/dt}{dx/dt}$`,
        why: r`Regla de la cadena: $\frac{dy}{dt} = \frac{dy}{dx}\cdot\frac{dx}{dt}$, así que $\frac{dy}{dx}$ lleva $\frac{dy}{dt}$ arriba. Piensa «cuánto cambia $y$ entre cuánto cambia $x$».`,
      },
    ],

    realWorld: r`Los registros de pieles de liebres y linces en Canadá durante casi un siglo mostraron ciclos como los de este modelo. También se usa para plagas y sus controladores biológicos, y se parece a modelos de economía (competencia entre empresas) y de química (reacciones oscilantes).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'interpretar':
        return interpretar(rng, level);
      case 'pendiente-fase':
        return pendienteFase(rng, level);
      case 'ejes':
        return ejes(rng, level);
      default:
        return equilibrio(rng, level);
    }
  },
});
