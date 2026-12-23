/**
 * Tangentes a curvas paramétricas: dy/dx = (dy/dt)/(dx/dt), d²y/dx², recta tangente y tangentes horizontales/verticales.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, diff, toExpr, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { QS, exactSinCos, qsAnswer, qsExpr, qsLatex, qsNice, degPiTex, degRad, fitWindow, linspace } from './_parametricas-polares-calculo';

const VARIANTS = ['pendiente', 'recta-tangente', 'segunda-derivada', 'horizontal-vertical'] as const;
type Variant = (typeof VARIANTS)[number];

const TWO_PI = 2 * Math.PI;

/** Polinomio aleatorio de grado `deg` con coeficiente principal ≠ 0. */
function randPoly(rng: Rng, deg: number, max: number, constant = true): Poly {
  const cs: number[] = [];
  for (let k = deg; k >= 0; k--) {
    if (k === deg) cs.push(rng.intNZ(-max, max));
    else if (k === 0) cs.push(constant ? rng.int(-max, max) : 0);
    else cs.push(rng.bool(0.8) ? rng.int(-max, max) : 0);
  }
  return Poly.of(...cs);
}

const T = 't';
const tl = (p: Poly): string => p.toLatex(T);
const te = (p: Poly): string => p.toExpr(T);
/** `n/d` como fracción y su valor reducido, sin repetir ni dejar denominadores 1. */
function divTex(n: Frac, d: Frac): string {
  if (d.equals(1)) return fmt.num(n);
  const raw = r`\frac{${fmt.num(n)}}{${fmt.num(d)}}`;
  const red = fmt.num(n.div(d));
  return raw === red ? raw : `${raw} = ${red}`;
}
const pair = (x: Poly, y: Poly): string => r`x = ${tl(x)}, \qquad y = ${tl(y)}`;

/** Figura con la curva paramétrica polinómica y, opcionalmente, un punto marcado. */
function curveFigure(x: Poly, y: Poly, t1: number, t2: number, mark?: { x: number; y: number }, alt = '') {
  const ts = linspace(t1, t2, 160);
  const xs = ts.map((t) => x.evalNum(t));
  const ys = ts.map((t) => y.evalNum(t));
  if (mark) {
    xs.push(mark.x);
    ys.push(mark.y);
  }
  const w = fitWindow(xs, ys, { minSpan: 6 });
  return graph({
    x: w.x,
    y: w.y,
    parametric: [{ x: te(x), y: te(y), t: [t1, t2], color: 'azul' }],
    points: mark ? [{ x: mark.x, y: mark.y, color: 'rojo', label: 'P' }] : undefined,
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: pendiente dy/dx en un valor de t                                */
/* -------------------------------------------------------------------------- */

function pendientePoly(rng: Rng, level: Level): Problem {
  let x = Poly.of(1, 0);
  let y = Poly.of(1, 0, 0);
  let t0 = 1;
  let m = Frac.of(1);
  let dxv = Frac.of(1);
  let dyv = Frac.of(1);
  for (let i = 0; i < 300; i++) {
    x = level === 1 ? randPoly(rng, 1, 3) : randPoly(rng, 2, level === 2 ? 4 : 5);
    y = level === 1 ? randPoly(rng, 2, 3) : randPoly(rng, rng.pick([2, 3]), level === 2 ? 4 : 5);
    t0 = rng.int(-3, 3);
    dxv = x.deriv().eval(t0);
    dyv = y.deriv().eval(t0);
    if (dxv.isZero() || dyv.isZero()) continue;
    m = dyv.div(dxv);
    if (Math.abs(m.n) > 30 || m.d > 12) continue;
    if (level >= 2 && m.isInt() && rng.bool(0.6)) continue;
    break;
  }
  const dx = x.deriv();
  const dy = y.deriv();
  const inv = m.inv();
  const traps = !inv.equals(m)
    ? [{ answer: inv.toExpr(), message: r`Invertiste el cociente: la pendiente es $\frac{dy/dt}{dx/dt}$, con la derivada de $y$ arriba y la de $x$ abajo.` }]
    : [];
  return {
    variant: 'pendiente',
    statement: r`Una curva está dada por las ecuaciones paramétricas $${pair(x, y)}$. Calcula $\dfrac{dy}{dx}$ en el punto donde $t = ${t0}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(m),
    oracle: { kind: 'value', expr: `(${te(dy)})/(${te(dx)})`, at: { t: t0 } },
    traps,
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Como $x$ y $y$ dependen de $t$, la regla de la cadena da $\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt}$.`,
      r`Deriva $x(t)$ y $y(t)$ por separado, sustituye $t = ${t0}$ en las dos derivadas y divide: la derivada de $y$ va arriba.`,
    ],
    solution: [
      step(
        r`Como $x$ y $y$ dependen de $t$, la regla de la cadena permite obtener la pendiente dividiendo las dos velocidades: lo que sube $y$ entre lo que avanza $x$ (siempre que $dx/dt \neq 0$).`,
        r`\frac{dy}{dx} = \frac{dy/dt}{dx/dt}`,
      ),
      step(r`Deriva cada coordenada respecto a $t$.`, r`\frac{dx}{dt} = ${tl(dx)}, \qquad \frac{dy}{dt} = ${tl(dy)}`, {
        prompt: r`¿Cuánto vale $\dfrac{dx}{dt}$ en $t = ${t0}$?`,
        answer: ans.num(dxv.toNumber()),
      }),
      step(
        r`Evalúa las dos derivadas en $t = ${t0}$.`,
        r`\left.\frac{dx}{dt}\right|_{t=${t0}} = ${fmt.num(dxv)}, \qquad \left.\frac{dy}{dt}\right|_{t=${t0}} = ${fmt.num(dyv)}`,
        { prompt: r`¿Cuánto vale $\dfrac{dy}{dt}$ en $t = ${t0}$?`, answer: ans.num(dyv.toNumber()) },
      ),
      step(r`Divide y simplifica.`, r`\frac{dy}{dx} = ${divTex(dyv, dxv)}`),
      step(
        r`La tangente tiene pendiente $${fmt.num(m)}$: en ese punto la curva ${m.sign() > 0 ? 'sube' : 'baja'} al avanzar hacia la derecha.`,
      ),
    ],
  };
}

/** Elipse x = a cos t, y = b sen t, o cicloide x = a(t − sen t), y = a(1 − cos t), en un ángulo especial. */
function pendienteTrig(rng: Rng): Problem {
  const cyc = rng.bool(0.45);
  for (let i = 0; i < 300; i++) {
    const a = rng.int(2, 5);
    const b = rng.pick([1, 2, 3, 4, 5].filter((k) => k !== a));
    const deg = cyc ? rng.pick([60, 90, 120, 240, 270, 300]) : rng.pick([30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]);
    const { s, c } = exactSinCos(deg);
    const one = QS.of(1, 0, s.d);
    const dxv = cyc ? one.sub(c).mul(a) : s.mul(-a);
    const dyv = cyc ? s.mul(a) : c.mul(b);
    if (dxv.isZero() || dyv.isZero()) continue;
    const m = dyv.div(dxv);
    if (!qsNice(m)) continue;
    const tt = degPiTex(deg);
    const tx = cyc ? r`x = ${a}(t - \sen t), \qquad y = ${a}(1 - \cos t)` : r`x = ${fmt.coef(a, String.raw`\cos t`)}, \qquad y = ${fmt.coef(b, String.raw`\sen t`)}`;
    const dxTex = cyc ? r`${a}(1 - \cos t)` : fmt.coef(-a, String.raw`\sen t`);
    const dyTex = cyc ? r`${a}\sen t` : fmt.coef(b, String.raw`\cos t`);
    const f = cyc
      ? `(${a}*sin(t))/(${a}*(1 - cos(t)))`
      : `(${b}*cos(t))/(-${a}*sin(t))`;
    const inv = m.inv();
    return {
      variant: 'pendiente',
      statement: r`Una curva está dada por $${tx}$. Calcula $\dfrac{dy}{dx}$ en $t = ${tt}$. Da el valor exacto (sin decimales).`,
      answer: qsAnswer(m),
      oracle: { kind: 'value', expr: f, at: { t: degRad(deg) } },
      traps: !inv.sub(m).isZero() ? [{ answer: qsExpr(inv), message: r`Invertiste el cociente: la pendiente es $\frac{dy/dt}{dx/dt}$.` }] : [],
      seconds: 120,
      hints: [
        r`$\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt}$. Deriva $x(t)$ y $y(t)$ y evalúa en $t = ${tt}$ con los valores exactos de seno y coseno.`,
        r`Recuerda: $\sen ${tt} = ${qsLatex(s)}$ y $\cos ${tt} = ${qsLatex(c)}$.`,
      ],
      solution: [
        step(r`La pendiente de una curva paramétrica es el cociente de las velocidades vertical y horizontal.`, r`\frac{dy}{dx} = \frac{dy/dt}{dx/dt}`),
        step(r`Deriva cada coordenada respecto a $t$.`, r`\frac{dx}{dt} = ${dxTex}, \qquad \frac{dy}{dt} = ${dyTex}`),
        step(
          r`Evalúa en $t = ${tt}$, donde $\sen t = ${qsLatex(s)}$ y $\cos t = ${qsLatex(c)}$.`,
          r`\left.\frac{dx}{dt}\right|_{t=${tt}} = ${qsLatex(dxv)}, \qquad \left.\frac{dy}{dt}\right|_{t=${tt}} = ${qsLatex(dyv)}`,
          { prompt: r`¿Cuánto vale $\dfrac{dy}{dt}$ en $t = ${tt}$? Da el valor exacto.`, answer: qsAnswer(dyv) },
        ),
        step(r`Divide (y racionaliza si hace falta).`, r`\frac{dy}{dx} = ${qsLatex(m)}`),
      ],
    };
  }
  return pendientePoly(rng, 2);
}

function pendiente(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) return pendienteTrig(rng);
  return pendientePoly(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ecuación de la recta tangente                                  */
/* -------------------------------------------------------------------------- */

function rectaTangente(rng: Rng, level: Level): Problem {
  let x = Poly.of(1, 0);
  let y = Poly.of(1, 0, 0);
  let t0 = 1;
  let m = Frac.of(1);
  let b = Frac.of(0);
  let x0 = 0;
  let y0 = 0;
  for (let i = 0; i < 400; i++) {
    x = level === 1 ? randPoly(rng, 1, 3) : randPoly(rng, 2, 4);
    y = level === 1 ? randPoly(rng, 2, 3) : randPoly(rng, rng.pick([2, 3]), level === 2 ? 3 : 4);
    t0 = rng.int(-2, 2);
    const dxv = x.deriv().eval(t0);
    const dyv = y.deriv().eval(t0);
    if (dxv.isZero() || dyv.isZero()) continue;
    m = dyv.div(dxv);
    x0 = x.eval(t0).toNumber();
    y0 = y.eval(t0).toNumber();
    b = Frac.of(y0).sub(m.mul(x0));
    if (Math.abs(m.n) > 12 || m.d > (level === 3 ? 6 : 3) || Math.abs(b.n) > 40 || b.d > 12) continue;
    if (level === 1 && !m.isInt()) continue;
    if (level === 3 && m.isInt() && rng.bool(0.7)) continue;
    if (Math.abs(x0) > 30 || Math.abs(y0) > 30) continue;
    break;
  }
  const dx = x.deriv();
  const dy = y.deriv();
  const dxv = dx.eval(t0);
  const dyv = dy.eval(t0);
  const line = Poly.of(m, b);
  const step1 = m.d; // avance horizontal entero sobre la recta
  const fig = curveFigure(x, y, t0 - 2, t0 + 2, { x: x0, y: y0 }, 'Curva azul que corresponde a las ecuaciones paramétricas del enunciado, con el punto P en rojo sobre ella, que es el punto de tangencia.');
  const xTerm = fmt.terms([[1, 'x'], [-x0, '']]);
  const yTerm = fmt.terms([[1, 'y'], [-y0, '']]);
  return {
    variant: 'recta-tangente',
    statement: r`Una curva está dada por $${pair(x, y)}$. Halla la ecuación de la recta tangente en el punto $P$ que corresponde a $t = ${t0}$. Escríbela en la forma $y = mx + b$.`,
    figure: fig,
    answer: ans.eq('y', line.toExpr('x'), 'explicit'),
    oracle: { kind: 'through', points: [{ x: x0, y: y0 }, { x: x0 + step1, y: y0 + m.mul(step1).toNumber() }] },
    seconds: level === 1 ? 100 : 140,
    hints: [
      r`Necesitas un punto y una pendiente. El punto sale de sustituir $t = ${t0}$ en $x(t)$ y $y(t)$; la pendiente es $\dfrac{dy/dt}{dx/dt}$ en ese mismo valor de $t$.`,
      r`Con el punto $(x_0, y_0)$ y la pendiente $m$ usa $y - y_0 = m(x - x_0)$ y despeja $y$.`,
    ],
    solution: [
      step(r`Calcula el punto de tangencia sustituyendo $t = ${t0}$ en las dos ecuaciones.`, r`(x_0, y_0) = ${fmt.point(x0, y0)}`, {
        prompt: r`¿Cuál es el punto $(x_0, y_0)$ que corresponde a $t = ${t0}$?`,
        answer: ans.tuple([x0, y0]),
      }),
      step(r`Deriva las dos coordenadas respecto a $t$ y evalúa en $t = ${t0}$.`, r`\frac{dx}{dt} = ${tl(dx)} = ${fmt.num(dxv)}, \qquad \frac{dy}{dt} = ${tl(dy)} = ${fmt.num(dyv)}`),
      step(r`La pendiente es el cociente de las dos derivadas.`, r`m = \frac{dy/dt}{dx/dt} = ${divTex(dyv, dxv)}`, {
        prompt: r`¿Cuál es la pendiente $m$ de la tangente?`,
        answer: ans.frac(m),
      }),
      step(r`Escribe la recta en forma punto-pendiente con $(x_0, y_0) = ${fmt.point(x0, y0)}$.`, r`${yTerm} = ${fmt.coef(m, String.raw`\left(${xTerm}\right)`)}`),
      step(r`Despeja $y$.`, r`y = ${line.toLatex('x')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: segunda derivada d²y/dx²                                       */
/* -------------------------------------------------------------------------- */

function segundaDerivada(rng: Rng, level: Level): Problem {
  let x = Poly.of(1, 0);
  let y = Poly.of(1, 0, 0);
  let t0 = 1;
  let val = Frac.of(1);
  for (let i = 0; i < 400; i++) {
    x = level === 1 ? randPoly(rng, 1, 3) : randPoly(rng, level === 2 ? 2 : rng.pick([2, 3]), 4);
    y = level === 1 ? randPoly(rng, rng.pick([2, 3]), 3) : randPoly(rng, rng.pick([2, 3]), level === 2 ? 4 : 5);
    t0 = rng.int(-3, 3);
    const x1 = x.deriv().eval(t0);
    if (x1.isZero()) continue;
    const x2 = x.deriv().deriv().eval(t0);
    const y1 = y.deriv().eval(t0);
    const y2 = y.deriv().deriv().eval(t0);
    val = y2.mul(x1).sub(y1.mul(x2)).div(x1.pow(3));
    if (val.isZero() || Math.abs(val.n) > 60 || val.d > 64) continue;
    if (y2.isZero() && x2.isZero()) continue;
    if (level === 3 && val.isInt() && rng.bool(0.7)) continue;
    break;
  }
  const dx = x.deriv();
  const dy = y.deriv();
  const ddx = dx.deriv();
  const ddy = dy.deriv();
  const x1 = dx.eval(t0);
  const x2 = ddx.eval(t0);
  const y1 = dy.eval(t0);
  const y2 = ddy.eval(t0);
  const slope = y1.div(x1);
  const num = y2.mul(x1).sub(y1.mul(x2));
  const dSlope = toExpr(diff(`(${te(dy)})/(${te(dx)})`, T));
  const wrong = y2.div(x2.isZero() ? 1 : x2);
  const noCube = num.div(x1.mul(x1));
  const traps: Problem['traps'] = [];
  if (!x2.isZero() && !wrong.equals(val)) {
    traps.push({ answer: wrong.toExpr(), message: r`No se puede dividir las segundas derivadas: $\dfrac{d^{2}y}{dx^{2}} \neq \dfrac{d^{2}y/dt^{2}}{d^{2}x/dt^{2}}$. Hay que derivar $\frac{dy}{dx}$ respecto a $t$ y volver a dividir entre $dx/dt$.` });
  }
  if (!noCube.equals(val)) {
    traps.push({ answer: noCube.toExpr(), message: r`Falta el último paso: después de derivar $\frac{dy}{dx}$ respecto a $t$ hay que dividir otra vez entre $\frac{dx}{dt}$ (el denominador queda elevado al cubo).` });
  }
  return {
    variant: 'segunda-derivada',
    statement: r`Una curva está dada por $${pair(x, y)}$. Calcula $\dfrac{d^{2}y}{dx^{2}}$ en el punto donde $t = ${t0}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(val),
    oracle: { kind: 'value', expr: `(${dSlope})/(${te(dx)})`, at: { t: t0 } },
    traps,
    seconds: level === 1 ? 110 : 160,
    hints: [
      r`Primero tienes $\dfrac{dy}{dx} = \dfrac{y'}{x'}$ (derivadas respecto a $t$). Para $\dfrac{d^{2}y}{dx^{2}}$ deriva ese cociente respecto a $t$ y divide entre $x'$ una vez más.`,
      r`El resultado es $\dfrac{d^{2}y}{dx^{2}} = \dfrac{y''x' - y'x''}{(x')^{3}}$. Calcula los cuatro valores $x'$, $x''$, $y'$, $y''$ en $t = ${t0}$ antes de sustituir.`,
    ],
    solution: [
      step(
        r`La segunda derivada es la derivada de la pendiente respecto a $x$. Como la pendiente $\frac{dy}{dx}$ depende de $t$, se deriva respecto a $t$ y se divide entre $\frac{dx}{dt}$ (regla de la cadena otra vez).`,
        r`\frac{d^{2}y}{dx^{2}} = \frac{\dfrac{d}{dt}\left(\dfrac{dy}{dx}\right)}{\dfrac{dx}{dt}}`,
      ),
      step(
        r`Desarrolla la derivada del cociente $\frac{y'}{x'}$ con la regla del cociente: queda $\frac{y''x' - y'x''}{(x')^{2}}$, y al dividir entre $x'$ el denominador se eleva al cubo.`,
        r`\frac{d^{2}y}{dx^{2}} = \frac{y''\,x' - y'\,x''}{\left(x'\right)^{3}}`,
      ),
      step(
        r`Calcula las derivadas respecto a $t$ y evalúalas en $t = ${t0}$.`,
        r`x' = ${tl(dx)} = ${fmt.num(x1)}, \quad x'' = ${fmt.num(x2)}, \quad y' = ${tl(dy)} = ${fmt.num(y1)}, \quad y'' = ${fmt.num(y2)}`,
        { prompt: r`¿Cuánto vale $\dfrac{dy}{dx}$ en $t = ${t0}$?`, answer: ans.frac(slope) },
      ),
      step(
        r`Sustituye en la fórmula.`,
        r`\frac{d^{2}y}{dx^{2}} = \frac{${fmt.paren(y2)}\cdot ${fmt.paren(x1)} - ${fmt.paren(y1)}\cdot ${fmt.paren(x2)}}{${fmt.paren(x1)}^{3}} = ${divTex(num, x1.pow(3))}`,
        { prompt: r`¿Cuánto vale el numerador $y''x' - y'x''$?`, answer: ans.frac(num) },
      ),
      step(
        r`Como $\frac{d^{2}y}{dx^{2}} ${val.sign() > 0 ? '> 0' : '< 0'}$, en ese punto la curva es cóncava hacia ${val.sign() > 0 ? 'arriba' : 'abajo'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tangentes horizontales y verticales                            */
/* -------------------------------------------------------------------------- */

const fac = (root: number): string => (root === 0 ? 't' : `(t ${fmt.signed(-root)})`);

function horizontalVertical(rng: Rng, level: Level): Problem {
  const horizontal = rng.bool();
  if (level === 3 && rng.bool(0.6)) return elipseHV(rng, horizontal);
  // A es la coordenada cuya derivada se anula; B es la otra.
  let A = Poly.of(1, 0, 0);
  let B = Poly.of(1, 0);
  let roots: number[] = [1];
  for (let i = 0; i < 400; i++) {
    if (level === 1) {
      roots = [rng.intNZ(-4, 4)];
      A = Poly.fromRoots(roots, 2).integ().add(rng.int(-5, 5));
      B = randPoly(rng, 1, 3);
    } else {
      roots = [...rng.distinctInts(2, -3, 3)].sort((p, q) => p - q);
      A = Poly.fromRoots(roots, 6).integ().add(rng.int(-5, 5));
      B = randPoly(rng, 2, 3);
    }
    if (roots.every((rt) => !B.deriv().eval(rt).isZero())) break;
  }
  const Ad = A.deriv();
  const Bd = B.deriv();
  const x = horizontal ? B : A;
  const y = horizontal ? A : B;
  const zeroTex = horizontal ? r`\frac{dy}{dt}` : r`\frac{dx}{dt}`;
  const otherTex = horizontal ? r`\frac{dx}{dt}` : r`\frac{dy}{dt}`;
  const lead = level === 1 ? 2 : 6;
  const tw = [Math.min(...roots) - 1.5, Math.max(...roots) + 1.5];
  const fig = curveFigure(x, y, tw[0], tw[1], undefined, 'Curva azul que corresponde a las ecuaciones paramétricas del enunciado.');
  const check = roots.map((rt) => Bd.eval(rt));
  return {
    variant: 'horizontal-vertical',
    statement: r`Una curva está dada por $${pair(x, y)}$. Halla todos los valores de $t$ para los que la curva tiene recta tangente **${horizontal ? 'horizontal' : 'vertical'}**.`,
    figure: fig,
    answer: ans.set(roots, { label: 't' }),
    oracle: { kind: 'roots', lhs: te(Ad), rhs: '0', var: 't' },
    seconds: level === 1 ? 90 : 130,
    hints: [
      horizontal
        ? r`La tangente es horizontal cuando la pendiente $\frac{dy/dt}{dx/dt}$ vale $0$: es decir, cuando $\frac{dy}{dt} = 0$ y $\frac{dx}{dt} \neq 0$.`
        : r`La tangente es vertical cuando el denominador de $\frac{dy/dt}{dx/dt}$ se anula pero el numerador no: es decir, cuando $\frac{dx}{dt} = 0$ y $\frac{dy}{dt} \neq 0$.`,
      r`Iguala a cero la derivada de $${horizontal ? 'y' : 'x'}$ y resuelve; después comprueba que la otra derivada no se anule en esos valores.`,
    ],
    solution: [
      step(
        horizontal
          ? r`Una tangente horizontal tiene pendiente $0$, y $\frac{dy}{dx} = \frac{dy/dt}{dx/dt}$ vale $0$ cuando el numerador es cero y el denominador no.`
          : r`Una tangente vertical aparece cuando la pendiente no está definida porque $\frac{dx}{dt} = 0$ mientras $\frac{dy}{dt} \neq 0$.`,
        horizontal ? r`\frac{dy}{dt} = 0 \quad\text{y}\quad \frac{dx}{dt} \neq 0` : r`\frac{dx}{dt} = 0 \quad\text{y}\quad \frac{dy}{dt} \neq 0`,
      ),
      step(r`Deriva ${horizontal ? '$y$' : '$x$'} respecto a $t$ y factoriza.`, r`${zeroTex} = ${tl(Ad)} = ${lead}${roots.map(fac).join('')}`),
      step(r`Iguala a cero: cada factor da un valor de $t$.`, roots.map((rt) => `t = ${rt}`).join(r`, \qquad `), {
        prompt: r`¿Cuál es el valor menor de $t$ que anula $${zeroTex}$?`,
        answer: ans.num(roots[0]),
      }),
      step(
        r`Comprueba que $${otherTex} = ${tl(Bd)}$ no se anula en esos valores (si se anulara también, habría que estudiar el punto aparte).`,
        roots.map((rt, k) => r`\left.${otherTex}\right|_{t=${rt}} = ${fmt.num(check[k])} \neq 0`).join(r`, \qquad `),
      ),
      step(r`Los valores buscados son $t = ${roots.join(', ')}$.`),
    ],
  };
}

/** Elipse desplazada: tangentes horizontales o verticales para 0 ≤ t < 2π. */
function elipseHV(rng: Rng, horizontal: boolean): Problem {
  const a = rng.int(2, 5);
  const b = rng.pick([2, 3, 4, 5].filter((k) => k !== a));
  const h = rng.int(-3, 3);
  const k = rng.int(-3, 3);
  const xl = fmt.terms([[h, ''], [a, String.raw`\cos t`]]);
  const yl = fmt.terms([[k, ''], [b, String.raw`\sen t`]]);
  const xe = ex.terms([[h, ''], [a, 'cos(t)']]);
  const ye = ex.terms([[k, ''], [b, 'sin(t)']]);
  const roots = horizontal ? ['pi/2', '3pi/2'] : ['0', 'pi'];
  const rootsTex = horizontal ? [String.raw`\frac{\pi}{2}`, String.raw`\frac{3\pi}{2}`] : ['0', String.raw`\pi`];
  const w = fitWindow(
    [h - a, h + a],
    [k - b, k + b],
    { minSpan: 6, square: true },
  );
  return {
    variant: 'horizontal-vertical',
    statement: r`Una curva está dada por $x = ${xl}$, $y = ${yl}$, con $0 \le t < 2\pi$. Halla todos los valores de $t$ para los que la curva tiene recta tangente **${horizontal ? 'horizontal' : 'vertical'}**.`,
    figure: graph({
      x: w.x,
      y: w.y,
      equalAspect: true,
      parametric: [{ x: xe, y: ye, t: [0, TWO_PI], color: 'azul' }],
      alt: 'Elipse azul que corresponde a las ecuaciones paramétricas del enunciado.',
    }),
    answer: ans.set(roots, { label: 't' }),
    oracle: { kind: 'roots', lhs: horizontal ? `${b}*cos(t)` : `-${a}*sin(t)`, rhs: '0', var: 't' },
    seconds: 120,
    hints: [
      horizontal
        ? r`Busca los $t$ donde $\frac{dy}{dt} = 0$ y $\frac{dx}{dt} \neq 0$.`
        : r`Busca los $t$ donde $\frac{dx}{dt} = 0$ y $\frac{dy}{dt} \neq 0$.`,
      r`Recuerda dónde se anulan seno y coseno en el intervalo $0 \le t < 2\pi$.`,
    ],
    solution: [
      step(
        horizontal
          ? r`Tangente horizontal: $\frac{dy}{dt} = 0$ con $\frac{dx}{dt} \neq 0$.`
          : r`Tangente vertical: $\frac{dx}{dt} = 0$ con $\frac{dy}{dt} \neq 0$.`,
      ),
      step(r`Deriva las dos coordenadas respecto a $t$.`, r`\frac{dx}{dt} = -${a}\sen t, \qquad \frac{dy}{dt} = ${b}\cos t`),
      step(
        horizontal
          ? r`$\frac{dy}{dt} = ${b}\cos t = 0$ exige $\cos t = 0$, y en $[0, 2\pi)$ eso ocurre en dos valores.`
          : r`$\frac{dx}{dt} = -${a}\sen t = 0$ exige $\sen t = 0$, y en $[0, 2\pi)$ eso ocurre en dos valores.`,
        `t = ${rootsTex[0]}, \\qquad t = ${rootsTex[1]}`,
        { prompt: r`¿Cuál es el valor menor de $t$ en $[0, 2\pi)$ que cumple la condición? (escribe $\pi$ como pi)`, answer: roots[0] === '0' ? ans.num(0) : ans.exact('pi/2') },
      ),
      step(
        horizontal
          ? r`En esos valores $\frac{dx}{dt} = -${a}\sen t = \mp ${a} \neq 0$, así que la tangente sí es horizontal.`
          : r`En esos valores $\frac{dy}{dt} = ${b}\cos t = \pm ${b} \neq 0$, así que la tangente sí es vertical.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'parametricas-polares-calculo/tangentes-parametricas',

  lesson: {
    intro: r`Si una curva se da con $x = f(t)$ y $y = g(t)$, su pendiente no se lee de una fórmula $y(x)$, pero sí se calcula con la regla de la cadena: $\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt}$. Con eso obtienes la pendiente y la recta tangente en cualquier punto de la curva, y también la segunda derivada $\dfrac{d^{2}y}{dx^{2}}$, que dice hacia dónde se curva.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} se recorre al aumentar $t$. En el punto \rojo{rojo} $P$ el movimiento tiene dos partes: avanza \naranja{horizontalmente} una cantidad $\naranja{\frac{dx}{dt}}$ y sube \verde{verticalmente} una cantidad $\verde{\frac{dy}{dt}}$. La flecha morada junta las dos y señala la dirección de la tangente (recta punteada). Su pendiente es el cociente

$$\frac{dy}{dx} = \frac{\verde{dy/dt}}{\naranja{dx/dt}} = \frac{\verde{1}}{\naranja{2}} = \frac{1}{2}.$$

En la segunda figura, la elipse tiene tangente \verde{horizontal} arriba y abajo (ahí $\verde{dy/dt} = 0$) y tangente \naranja{vertical} a la izquierda y a la derecha (ahí $\naranja{dx/dt} = 0$).`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-3, 3],
            equalAspect: true,
            parametric: [{ x: 't^2 + 1', y: 't^3 - 2t', t: [-1.8, 1.8], color: 'azul' }],
            segments: [
              { from: [-1, -2.5], to: [5, 0.5], color: 'gris', dashed: true },
              { from: [2, -1], to: [4, -1], color: 'naranja', label: r`\frac{dx}{dt} = 2` },
              { from: [4, -1], to: [4, 0], color: 'verde', label: r`\frac{dy}{dt} = 1` },
              { from: [2, -1], to: [4, 0], color: 'morado', arrow: true },
            ],
            points: [{ x: 2, y: -1, color: 'rojo', label: 'P' }],
            alt: 'Curva azul con un lazo. En el punto rojo P, correspondiente a t igual a uno, una flecha morada de dos unidades a la derecha y una hacia arriba señala la tangente, que se dibuja como una recta punteada gris. Un segmento naranja horizontal mide dos y uno verde vertical mide uno.',
          }),
          caption: r`En $P$ ($t = 1$): avanza \naranja{2} y sube \verde{1}, así que la pendiente de la tangente es $\frac{\verde{1}}{\naranja{2}}$.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-4, 4],
            equalAspect: true,
            parametric: [{ x: '3cos(t)', y: '2sin(t)', t: [0, 6.2832], color: 'azul' }],
            segments: [
              { from: [-1.5, 2], to: [1.5, 2], color: 'verde' },
              { from: [-1.5, -2], to: [1.5, -2], color: 'verde' },
              { from: [3, -1.2], to: [3, 1.2], color: 'naranja' },
              { from: [-3, -1.2], to: [-3, 1.2], color: 'naranja' },
            ],
            points: [
              { x: 0, y: 2, color: 'rojo', label: r`t = \frac{\pi}{2}` },
              { x: 3, y: 0, color: 'rojo', label: r`t = 0` },
            ],
            alt: 'Elipse azul con tangentes horizontales verdes en el punto más alto y en el más bajo, y tangentes verticales naranjas en los puntos de los extremos izquierdo y derecho.',
          }),
          caption: r`Tangente \verde{horizontal} donde $dy/dt = 0$; tangente \naranja{vertical} donde $dx/dt = 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un dron que dibuja una curva en el aire, y el parámetro es el reloj. En cada instante tiene dos velocidades: qué tan rápido avanza hacia la derecha y qué tan rápido sube. ' +
        'La pendiente de la curva en ese punto es lo que sube dividido entre lo que avanza. Es decir, la derivada de i griega respecto al tiempo, entre la derivada de equis respecto al tiempo. Eso es la regla de la cadena trabajando. ' +
        'Si el dron deja de avanzar pero sigue subiendo, la tangente es vertical. Si deja de subir pero sigue avanzando, la tangente es horizontal. Ojo: para que la tangente sea horizontal, la velocidad horizontal no puede ser cero al mismo tiempo. ' +
        'Para la segunda derivada hay un truco de dos pasos. Primero escribe la pendiente como una función del tiempo y derívala respecto al tiempo. Pero todavía estás midiendo con el reloj, no con equis; así que divide otra vez entre la velocidad horizontal. ' +
        'Ese último paso es el que más se olvida.',
      mnemonic: 'Arriba entre adelante; y la segunda derivada se divide una vez más entre adelante.',
      selfTalk: '¿Por qué la segunda derivada de una curva paramétrica no es simplemente la segunda derivada de i griega entre la segunda derivada de equis?',
    },

    reading: {
      text: r`**Definición.** Sea una curva $x = f(t)$, $y = g(t)$ con $f$ y $g$ derivables. En los valores de $t$ donde $\frac{dx}{dt} \neq 0$, la pendiente de la recta tangente es

$$\frac{dy}{dx} = \frac{dy/dt}{dx/dt}.$$

**Segunda derivada.** Derivando la pendiente respecto a $x$ con la regla de la cadena:

$$\frac{d^{2}y}{dx^{2}} = \frac{\dfrac{d}{dt}\left(\dfrac{dy}{dx}\right)}{dx/dt} = \frac{y''\,x' - y'\,x''}{\left(x'\right)^{3}},$$

donde las primas son derivadas respecto a $t$.

**Procedimiento.**

1. Deriva $x(t)$ y $y(t)$ respecto a $t$.
2. Evalúa ambas en el valor de $t$ pedido y divide (la de $y$ arriba).
3. Para la recta tangente, calcula el punto $(x_0, y_0)$ con ese valor de $t$ y usa $y - y_0 = m(x - x_0)$.
4. Para $\frac{d^{2}y}{dx^{2}}$, calcula también $x''$ y $y''$ y sustituye en la fórmula.

**Notas.**

- Tangente horizontal: $\frac{dy}{dt} = 0$ y $\frac{dx}{dt} \neq 0$.
- Tangente vertical: $\frac{dx}{dt} = 0$ y $\frac{dy}{dt} \neq 0$.
- Si ambas derivadas se anulan en el mismo $t$, hace falta un análisis aparte (por ejemplo, un pico).
- $\frac{d^{2}y}{dx^{2}} > 0$ indica concavidad hacia arriba y $< 0$ hacia abajo.`,
      terms: [
        { term: 'Curva paramétrica', def: r`Curva descrita por $x = f(t)$, $y = g(t)$; el parámetro $t$ ordena los puntos al recorrerla.` },
        { term: 'Pendiente de la tangente', def: r`$\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt}$, siempre que $\dfrac{dx}{dt} \neq 0$.` },
        { term: 'Concavidad', def: r`Signo de $\dfrac{d^{2}y}{dx^{2}}$: positivo, la curva se abre hacia arriba; negativo, hacia abajo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $t$ para recorrer la curva y mira cómo gira la tangente. 1) **Predice**: ¿habrá algún valor de $t$ donde la tangente quede vertical? Recorre el deslizador mirando la lectura $\frac{dx}{dt}$ y explica por qué con su fórmula. 2) Pon $a = 1$ y busca un valor de $t$ con pendiente exactamente $0.5$, usando la lectura de la pendiente. 3) Cambia $a$ y observa qué pasa con la pendiente en el mismo $t$. ¿Se anula $\frac{dy}{dt}$ para algún $t$ distinto de $0$?`,
      explore: {
        params: [
          { name: 'k', label: r`t`, min: -1.5, max: 1.5, step: 0.25, value: 1 },
          { name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 1.5 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-3, 9],
          equalAspect: true,
          parametric: [{ x: 't^3 + t', y: 'a*t^2', t: [-1.5, 1.5], color: 'azul' }],
          segments: [
            {
              from: ['k^3 + k - 1.5*(3*k^2+1)/sqrt((3*k^2+1)^2 + (2*a*k)^2)', 'a*k^2 - 1.5*(2*a*k)/sqrt((3*k^2+1)^2 + (2*a*k)^2)'],
              to: ['k^3 + k + 1.5*(3*k^2+1)/sqrt((3*k^2+1)^2 + (2*a*k)^2)', 'a*k^2 + 1.5*(2*a*k)/sqrt((3*k^2+1)^2 + (2*a*k)^2)'],
              color: 'naranja',
            },
          ],
          points: [{ x: 'k^3 + k', y: 'a*k^2', color: 'rojo' }],
          alt: 'Curva azul en forma de parábola ladeada que depende de a. Un punto rojo se mueve sobre ella según el deslizador y un segmento naranja muestra la recta tangente en ese punto.',
        }),
        readouts: [
          { label: r`$\dfrac{dx}{dt} = 3t^{2} + 1$`, expr: '3*k^2 + 1', decimals: 2 },
          { label: r`$\dfrac{dy}{dt} = 2at$`, expr: '2*a*k', decimals: 2 },
          { label: r`Pendiente $\dfrac{dy}{dx}$`, expr: '2*a*k/(3*k^2 + 1)', decimals: 3 },
        ],
        prompt: r`La curva es $x = t^{3} + t$, $y = at^{2}$. El punto \rojo{rojo} marca el valor actual de $t$ y el segmento \naranja{naranja} es su tangente. Observa que la pendiente es el cociente de las dos primeras lecturas.`,
      },
    },

    formulas: [
      r`\frac{dy}{dx} = \frac{dy/dt}{dx/dt} \qquad \left(\frac{dx}{dt} \neq 0\right)`,
      r`\frac{d^{2}y}{dx^{2}} = \frac{\dfrac{d}{dt}\left(\dfrac{dy}{dx}\right)}{dx/dt} = \frac{y''x' - y'x''}{(x')^{3}}`,
      r`y - y_0 = m\,(x - x_0), \qquad (x_0, y_0) = \big(x(t_0),\, y(t_0)\big)`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{d^{2}y}{dx^{2}} = \dfrac{d^{2}y/dt^{2}}{d^{2}x/dt^{2}}$`,
        right: r`$\dfrac{d^{2}y}{dx^{2}} = \dfrac{\frac{d}{dt}\left(\frac{dy}{dx}\right)}{dx/dt}$`,
        why: r`La segunda derivada es la derivada de la **pendiente** $\frac{dy}{dx}$, no el cociente de las segundas derivadas. Primero deriva la pendiente respecto a $t$ y luego divide entre $dx/dt$.`,
      },
      {
        wrong: r`$\dfrac{dy}{dx} = \dfrac{dx/dt}{dy/dt}$`,
        right: r`$\dfrac{dy}{dx} = \dfrac{dy/dt}{dx/dt}$`,
        why: r`Se invierte el cociente. La pendiente mide cuánto sube ($y$) por cada unidad que avanza ($x$): la derivada de $y$ va arriba.`,
      },
      {
        wrong: r`«Si $\frac{dx}{dt} = 0$, la tangente es horizontal.»`,
        right: r`Si $\frac{dx}{dt} = 0$ (y $\frac{dy}{dt} \neq 0$), la tangente es **vertical**.`,
        why: r`La tangente es horizontal cuando se anula el **numerador** $\frac{dy}{dt}$. Cuando se anula el denominador, la pendiente no está definida: la recta es vertical.`,
      },
    ],

    realWorld: r`Las ecuaciones paramétricas describen trayectorias de drones, proyectiles o brazos robóticos. La pendiente da la dirección del movimiento en cada instante y la segunda derivada indica hacia qué lado se curva el recorrido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'recta-tangente':
        return rectaTangente(rng, level);
      case 'segunda-derivada':
        return segundaDerivada(rng, level);
      case 'horizontal-vertical':
        return horizontalVertical(rng, level);
      default:
        return pendiente(rng, level);
    }
  },
});
