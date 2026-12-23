/**
 * Tangentes a curvas polares: dy/dx = (r' sen θ + r cos θ)/(r' cos θ − r sen θ).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, diff, toExpr, Poly } from '@/content/kit';
import type { Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { QS, exactSinCos, qsAnswer, qsExpr, qsLatex, qsNice, degPiTex, degRad, fitWindow, linspace } from './_parametricas-polares-calculo';

const VARIANTS = ['pendiente-en-theta', 'recta-tangente', 'en-el-polo', 'horizontal-vertical'] as const;
type Variant = (typeof VARIANTS)[number];

const TWO_PI = 2 * Math.PI;
const SEN = String.raw`\sen\theta`;
const COS = String.raw`\cos\theta`;
const TH = String.raw`\theta`;
const SEP = String.raw`,\ `;

/** `n/d` como fracción y su valor reducido, sin repetir ni dejar denominadores 1. */
function divTex(n: Frac, d: Frac): string {
  if (d.equals(1)) return fmt.num(n);
  const raw = r`\frac{${fmt.num(n)}}{${fmt.num(d)}}`;
  const red = fmt.num(n.div(d));
  return raw === red ? raw : `${raw} = ${red}`;
}

/** Figura de una curva polar con ventana ajustada. */
function polarFigure(expr: string, f: (th: number) => number, alt: string, extra: Partial<GraphSpec> = {}): GraphSpec {
  const ths = linspace(0, TWO_PI, 240);
  const rs = ths.map(f);
  const xs = ths.map((t, i) => rs[i] * Math.cos(t));
  const ys = ths.map((t, i) => rs[i] * Math.sin(t));
  const w = fitWindow(xs, ys, { minSpan: 4, square: true });
  return graph({
    x: w.x,
    y: w.y,
    equalAspect: true,
    polar: [{ r: expr, theta: [0, TWO_PI], color: 'azul' }],
    alt,
    ...extra,
  });
}

/* -------------------------------------------------------------------------- */
/*  Curvas exactas                                                             */
/* -------------------------------------------------------------------------- */

interface PCurve {
  /** `r = …` en LaTeX. */
  tex: string;
  /** r(theta) en sintaxis del motor. */
  expr: string;
  /** dr/dθ en LaTeX. */
  drTex: string;
  r: (deg: number) => QS;
  dr: (deg: number) => QS;
  /** r máximo en valor absoluto (para ventanas). */
  num: (th: number) => number;
}

/** r = a + b cos θ  (o sen θ). */
function limacon(a: number, b: number, trig: 'cos' | 'sin'): PCurve {
  const cos = trig === 'cos';
  return {
    tex: r`r = ${fmt.terms([[a, ''], [b, cos ? COS : SEN]])}`,
    expr: ex.terms([[a, ''], [b, `${trig === 'cos' ? 'cos' : 'sin'}(theta)`]]),
    drTex: cos ? fmt.coef(-b, SEN) : fmt.coef(b, COS),
    r: (deg) => {
      const { s, c } = exactSinCos(deg);
      return QS.of(a, 0).add((cos ? c : s).mul(b));
    },
    dr: (deg) => {
      const { s, c } = exactSinCos(deg);
      return cos ? s.mul(-b) : c.mul(b);
    },
    num: (th) => a + b * (cos ? Math.cos(th) : Math.sin(th)),
  };
}

/** r = a sen nθ  (o cos nθ). */
function rose(a: number, n: number, trig: 'cos' | 'sin'): PCurve {
  const cos = trig === 'cos';
  const arg = r`${n}\theta`;
  return {
    tex: r`r = ${fmt.coef(a, cos ? String.raw`\cos ${arg}` : String.raw`\sen ${arg}`)}`,
    expr: `${a}*${trig}(${n}*theta)`,
    drTex: cos ? fmt.coef(-a * n, String.raw`\sen ${arg}`) : fmt.coef(a * n, String.raw`\cos ${arg}`),
    r: (deg) => {
      const { s, c } = exactSinCos(n * deg);
      return (cos ? c : s).mul(a);
    },
    dr: (deg) => {
      const { s, c } = exactSinCos(n * deg);
      return cos ? s.mul(-a * n) : c.mul(a * n);
    },
    num: (th) => a * (cos ? Math.cos(n * th) : Math.sin(n * th)),
  };
}

const ANGLES_AXES = [90, 180, 270, 0];
const ANGLES_SPECIAL = [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330];

function randLimacon(rng: Rng): PCurve {
  const a = rng.int(1, 4);
  const b = rng.intNZ(-3, 3);
  return limacon(a, b, rng.pick(['cos', 'sin'] as const));
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: pendiente en un valor de θ                                     */
/* -------------------------------------------------------------------------- */

function pendienteTheta(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 500; i++) {
    const curve = level === 3 && rng.bool(0.6) ? rose(rng.int(2, 4), rng.pick([2, 3]), rng.pick(['cos', 'sin'] as const)) : randLimacon(rng);
    const deg = rng.pick(level === 1 ? [90, 180, 270] : ANGLES_SPECIAL);
    const { s, c } = exactSinCos(deg);
    const rv = curve.r(deg);
    const drv = curve.dr(deg);
    const num = drv.mul(s).add(rv.mul(c));
    const den = drv.mul(c).sub(rv.mul(s));
    if (den.isZero() || num.isZero()) continue;
    const m = num.div(den);
    if (!qsNice(m, 16, 6)) continue;
    if (level === 1 && !m.isRational()) continue;
    const th = degPiTex(deg);
    const wrongDen = drv.mul(c).add(rv.mul(s));
    const traps: Problem['traps'] = [];
    const inv = m.inv();
    if (!inv.sub(m).isZero()) traps.push({ answer: qsExpr(inv), message: r`Invertiste el cociente: el numerador es $\frac{dy}{d\theta}$ y el denominador es $\frac{dx}{d\theta}$.` });
    if (!wrongDen.isZero()) {
      const alt = num.div(wrongDen);
      if (!alt.sub(m).isZero()) traps.push({ answer: qsExpr(alt), message: r`Revisa el denominador: viene de derivar $x = r\cos\theta$, y es $r'\cos\theta - r\sen\theta$ (con signo menos).` });
    }
    const rp = toExpr(diff(curve.expr, 'theta'));
    return {
      variant: 'pendiente-en-theta',
      statement: r`Halla la pendiente de la recta tangente a la curva polar $${curve.tex}$ en $\theta = ${th}$. ${m.isRational() ? 'Escribe tu respuesta como entero o como fracción simplificada.' : 'Da el valor exacto (sin decimales).'}`,
      answer: qsAnswer(m),
      oracle: {
        kind: 'value',
        expr: `((${rp})*sin(theta) + (${curve.expr})*cos(theta))/((${rp})*cos(theta) - (${curve.expr})*sin(theta))`,
        at: { theta: degRad(deg) },
      },
      traps,
      seconds: level === 1 ? 100 : 150,
      hints: [
        r`Escribe $x = r\cos\theta$, $y = r\sen\theta$ con $r = f(\theta)$ y deriva respecto a $\theta$: $\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$.`,
        r`Calcula $r$ y $r' = \dfrac{dr}{d\theta}$ en $\theta = ${th}$, y sustituye junto con $\sen ${th} = ${qsLatex(s)}$ y $\cos ${th} = ${qsLatex(c)}$.`,
      ],
      solution: [
        step(
          r`Una curva polar es una curva paramétrica con parámetro $\theta$: $x = r\cos\theta$, $y = r\sen\theta$. Derivando con la regla del producto y dividiendo $\frac{dy/d\theta}{dx/d\theta}$:`,
          r`\frac{dy}{dx} = \frac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}, \qquad r' = \frac{dr}{d\theta}`,
        ),
        step(r`Deriva $r$ respecto a $\theta$.`, r`r' = ${curve.drTex}`),
        step(
          r`Evalúa $r$ y $r'$ en $\theta = ${th}$, donde $\sen\theta = ${qsLatex(s)}$ y $\cos\theta = ${qsLatex(c)}$.`,
          r`r = ${qsLatex(rv)}, \qquad r' = ${qsLatex(drv)}`,
          { prompt: r`¿Cuánto vale $r'$ en $\theta = ${th}$? Da el valor exacto.`, answer: qsAnswer(drv) },
        ),
        step(
          r`Calcula el numerador $r'\sen\theta + r\cos\theta$ y el denominador $r'\cos\theta - r\sen\theta$.`,
          r`\text{num.} = ${qsLatex(num)}, \qquad \text{den.} = ${qsLatex(den)}`,
          { prompt: r`¿Cuánto vale el numerador $r'\sen\theta + r\cos\theta$? Da el valor exacto.`, answer: qsAnswer(num) },
        ),
        step(r`Divide (y racionaliza si hace falta).`, r`\frac{dy}{dx} = ${qsLatex(m)}`),
      ],
    };
  }
  throw new Error('pendienteTheta: no se encontró un ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ecuación de la recta tangente en θ = múltiplo de π/2           */
/* -------------------------------------------------------------------------- */

function rectaTangente(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 500; i++) {
    const curve = randLimacon(rng);
    const deg = rng.pick(level === 1 ? [90, 270] : [90, 180, 270]);
    const { s, c } = exactSinCos(deg);
    const rv = curve.r(deg);
    const drv = curve.dr(deg);
    const num = drv.mul(s).add(rv.mul(c));
    const den = drv.mul(c).sub(rv.mul(s));
    if (den.isZero() || num.isZero() || rv.isZero()) continue;
    const m = num.div(den).a;
    const x0 = rv.mul(c).a;
    const y0 = rv.mul(s).a;
    const b = y0.sub(m.mul(x0));
    if (m.d > 4 || Math.abs(m.n) > 12 || b.d > 4 || Math.abs(b.n) > 24) continue;
    const th = degPiTex(deg);
    const line = Poly.of(m, b);
    const rpr = rv.a;
    const dr0 = drv.a;
    const step1 = m.d;
    const fig = polarFigure(curve.expr, (t) => curve.num(t), 'Curva polar azul y, marcado en rojo, el punto de tangencia que corresponde al valor de theta del enunciado.', {
      points: [{ x: x0.toNumber(), y: y0.toNumber(), color: 'rojo', label: 'P' }],
    });
    return {
      variant: 'recta-tangente',
      statement: r`Halla la ecuación de la recta tangente a la curva $${curve.tex}$ en el punto donde $\theta = ${th}$. Escríbela en coordenadas rectangulares, en la forma $y = mx + b$.`,
      figure: fig,
      answer: ans.eq('y', line.toExpr('x'), 'explicit'),
      oracle: { kind: 'through', points: [{ x: x0.toNumber(), y: y0.toNumber() }, { x: x0.toNumber() + step1, y: y0.toNumber() + m.mul(step1).toNumber() }] },
      seconds: 160,
      hints: [
        r`Primero pasa el punto a rectangulares: $x_0 = r\cos\theta$, $y_0 = r\sen\theta$. Luego calcula la pendiente con $\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$.`,
        r`Con el punto y la pendiente, usa $y - y_0 = m(x - x_0)$ y despeja $y$.`,
      ],
      solution: [
        step(
          r`Calcula $r$ en $\theta = ${th}$ y pasa el punto de tangencia a coordenadas rectangulares ($\sen ${th} = ${qsLatex(s)}$, $\cos ${th} = ${qsLatex(c)}$).`,
          r`r = ${fmt.num(rpr)}, \qquad (x_0, y_0) = (r\cos\theta,\ r\sen\theta) = ${fmt.point(x0, y0)}`,
          { prompt: r`¿Cuál es el punto de tangencia $(x_0, y_0)$?`, answer: ans.tuple([x0, y0]) },
        ),
        step(r`Deriva $r$ y evalúa.`, r`r' = ${curve.drTex} = ${fmt.num(dr0)}`),
        step(
          r`Sustituye en la fórmula de la pendiente de una curva polar.`,
          r`\frac{dy}{dx} = \frac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta} = ${divTex(num.a, den.a)}`,
          { prompt: r`¿Cuál es la pendiente $m$ de la tangente?`, answer: ans.frac(m) },
        ),
        step(
          r`Escribe la recta en forma punto-pendiente y despeja $y$.`,
          r`${fmt.terms([[1, 'y'], [y0.neg(), '']])} = ${fmt.coef(m, x0.isZero() ? 'x' : String.raw`\left(${fmt.terms([[1, 'x'], [x0.neg(), '']])}\right)`)} \quad\Longrightarrow\quad y = ${line.toLatex('x')}`,
        ),
      ],
    };
  }
  throw new Error('rectaTangente: no se encontró un ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tangente en el polo                                            */
/* -------------------------------------------------------------------------- */

interface PoleCase {
  curve: (a: number) => PCurve;
  /** Ángulos (grados, en (0°, 180°)) donde r = 0 y la tangente no es vertical. */
  zeros: number[];
}

const POLE_CASES: PoleCase[] = [
  { curve: (a) => rose(a, 2, 'cos'), zeros: [45, 135] },
  { curve: (a) => rose(a, 3, 'sin'), zeros: [60, 120] },
  { curve: (a) => rose(a, 3, 'cos'), zeros: [30, 150] },
];

function enElPolo(rng: Rng, level: Level): Problem {
  const pc = level === 1 ? POLE_CASES[0] : rng.pick(POLE_CASES);
  const a = rng.int(2, 5);
  const curve = pc.curve(a);
  const deg = rng.pick(pc.zeros);
  const { s, c } = exactSinCos(deg);
  const drv = curve.dr(deg);
  const m = s.div(c);
  const th = degPiTex(deg);
  const fig = polarFigure(curve.expr, (t) => curve.num(t), 'Rosa azul con pétalos que se encuentran en el origen, que es el polo.');
  const askLine = level === 3;
  const unit = m.isRational() && m.a.abs().equals(1);
  const lineExpr = unit ? (m.a.sign() > 0 ? 'x' : '-x') : `(${qsExpr(m)})*x`;
  const lineTex = unit ? (m.a.sign() > 0 ? 'x' : '-x') : `${qsLatex(m)}x`;
  const common = [
    step(
      r`La curva pasa por el polo cuando $r = 0$. Comprueba que en $\theta = ${th}$ se cumple.`,
      r`r\left(${th}\right) = 0`,
    ),
    step(
      r`Calcula $r' = \dfrac{dr}{d\theta}$ en ese valor: debe ser distinto de cero para que la fórmula de la pendiente se simplifique bien.`,
      r`r' = ${curve.drTex} = ${qsLatex(drv)} \neq 0`,
      { prompt: r`¿Cuánto vale $r'$ en $\theta = ${th}$?`, answer: qsAnswer(drv) },
    ),
    step(
      r`Con $r = 0$, la fórmula $\frac{dy}{dx} = \frac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$ queda $\frac{r'\sen\theta}{r'\cos\theta}$: el $r'$ se cancela. La tangente en el polo tiene la dirección del propio ángulo $\theta = ${th}$.`,
      r`\frac{dy}{dx} = \tan\theta = \tan ${th} = ${qsLatex(m)}`,
    ),
  ];
  return {
    variant: 'en-el-polo',
    statement: askLine
      ? r`La curva polar $${curve.tex}$ pasa por el polo en $\theta = ${th}$. Halla la ecuación de la recta tangente en ese punto, en coordenadas rectangulares, en la forma $y = mx$.`
      : r`La curva polar $${curve.tex}$ pasa por el polo (el origen) cuando $\theta = ${th}$. Halla la pendiente de la recta tangente a la curva en el polo para ese valor de $\theta$. ${m.isRational() ? 'Escribe tu respuesta como entero o como fracción simplificada.' : 'Da el valor exacto (sin decimales).'}`,
    figure: fig,
    answer: askLine ? ans.eq('y', lineExpr, 'explicit') : qsAnswer(m),
    oracle: askLine
      ? { kind: 'through', points: [{ x: 0, y: 0 }, { x: 1, y: m.toNumber() }] }
      : { kind: 'value', expr: 'sin(theta)/cos(theta)', at: { theta: degRad(deg) } },
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`En el polo $r = 0$. Sustituye $r = 0$ en $\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$ (con $r' \neq 0$) y simplifica.`,
      r`Queda $\tan\theta$: usa los valores exactos de $\sen ${th}$ y $\cos ${th}$.`,
    ],
    solution: [...common, ...(askLine ? [step(r`La recta pasa por el origen y tiene esa pendiente.`, `y = ${lineTex}`)] : [step(r`La pendiente de la tangente en el polo para $\theta = ${th}$ es $${qsLatex(m)}$.`)])],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tangentes horizontales y verticales                            */
/* -------------------------------------------------------------------------- */

function horizontalVertical(rng: Rng, level: Level): Problem {
  const horizontal = rng.bool();
  if (level === 3) return cardioideHV(rng, horizontal);
  return circuloHV(rng, horizontal);
}

/** Círculo r = k sen θ o r = k cos θ, 0 ≤ θ < π. */
function circuloHV(rng: Rng, horizontal: boolean): Problem {
  const k = rng.int(2, 8);
  const sin = rng.bool();
  // sen: x = (k/2) sen 2θ, y = k sen²θ.  cos: x = k cos²θ, y = (k/2) sen 2θ.
  const useSin2 = sin === horizontal; // sen+horizontal o cos+vertical → dθ(y o x) ∝ sen 2θ
  const roots = useSin2 ? ['0', 'pi/2'] : ['pi/4', '3pi/4'];
  const rootsTex = useSin2 ? ['0', String.raw`\frac{\pi}{2}`] : [String.raw`\frac{\pi}{4}`, String.raw`\frac{3\pi}{4}`];
  const trig = sin ? SEN : COS;
  const xTex = sin ? r`x = ${k}\sen\theta\cos\theta` : r`x = ${k}\cos^{2}\theta`;
  const yTex = sin ? r`y = ${k}\sen^{2}\theta` : r`y = ${k}\cos\theta\sen\theta`;
  const dxTex = sin ? r`\frac{dx}{d\theta} = ${k}\left(\cos^{2}\theta - \sen^{2}\theta\right) = ${k}\cos 2\theta` : r`\frac{dx}{d\theta} = -${2 * k}\cos\theta\sen\theta = -${k}\sen 2\theta`;
  const dyTex = sin ? r`\frac{dy}{d\theta} = ${2 * k}\sen\theta\cos\theta = ${k}\sen 2\theta` : r`\frac{dy}{d\theta} = ${k}\left(\cos^{2}\theta - \sen^{2}\theta\right) = ${k}\cos 2\theta`;
  const zeroTex = horizontal ? dyTex : dxTex;
  const lhs = horizontal ? (sin ? `${k}*sin(2*theta)` : `${k}*cos(2*theta)`) : sin ? `${k}*cos(2*theta)` : `-${k}*sin(2*theta)`;
  const fig = polarFigure(`${k}*${sin ? 'sin' : 'cos'}(theta)`, (t) => k * (sin ? Math.sin(t) : Math.cos(t)), 'Circunferencia azul que pasa por el origen.');
  return {
    variant: 'horizontal-vertical',
    statement: r`Halla todos los valores de $\theta$ en $[0, \pi)$ para los que la curva $r = ${k}${trig}$ tiene recta tangente **${horizontal ? 'horizontal' : 'vertical'}**.`,
    figure: fig,
    answer: ans.set(roots, { label: TH }),
    oracle: { kind: 'roots', lhs, rhs: '0', var: 'theta' },
    seconds: 170,
    hints: [
      horizontal
        ? r`Escribe $x = r\cos\theta$ y $y = r\sen\theta$. La tangente es horizontal cuando $\frac{dy}{d\theta} = 0$ y $\frac{dx}{d\theta} \neq 0$.`
        : r`Escribe $x = r\cos\theta$ y $y = r\sen\theta$. La tangente es vertical cuando $\frac{dx}{d\theta} = 0$ y $\frac{dy}{d\theta} \neq 0$.`,
      r`Usa las identidades $2\sen\theta\cos\theta = \sen 2\theta$ y $\cos^{2}\theta - \sen^{2}\theta = \cos 2\theta$ para que la derivada quede en una sola función.`,
    ],
    solution: [
      step(r`Pasa a rectangulares con $x = r\cos\theta$ y $y = r\sen\theta$.`, `${xTex}, \\qquad ${yTex}`),
      step(r`Deriva respecto a $\theta$ y simplifica con ángulo doble.`, `${dxTex}, \\qquad ${dyTex}`),
      step(
        horizontal ? r`Tangente horizontal: iguala a cero $\frac{dy}{d\theta}$ y resuelve en $[0, \pi)$.` : r`Tangente vertical: iguala a cero $\frac{dx}{d\theta}$ y resuelve en $[0, \pi)$.`,
        `${zeroTex} = 0 \\;\\Longrightarrow\\; ${useSin2 ? r`\sen 2\theta = 0 \;\Rightarrow\; 2\theta = 0,\ \pi` : r`\cos 2\theta = 0 \;\Rightarrow\; 2\theta = \frac{\pi}{2},\ \frac{3\pi}{2}`}`,
        { prompt: r`¿Cuál es el valor menor de $\theta$ en $[0, \pi)$ que cumple la condición? (escribe $\pi$ como pi)`, answer: useSin2 ? ans.num(0) : ans.exact('pi/4') },
      ),
      step(
        r`Comprueba que la otra derivada no se anula en esos valores: ${useSin2 ? r`$\cos 2\theta$` : r`$\sen 2\theta$`} vale $\pm 1$ ahí, así que sí hay tangente ${horizontal ? 'horizontal' : 'vertical'}.`,
      ),
      step(r`Los valores buscados son $\theta = ${rootsTex.join(SEP)}$.`),
    ],
  };
}

/** Cardioide r = a(1 + cos θ), 0 ≤ θ < 2π, sin contar θ = π (el polo). */
function cardioideHV(rng: Rng, horizontal: boolean): Problem {
  const a = rng.int(2, 4);
  const aTex = a === 1 ? '' : String(a);
  const roots = horizontal ? ['pi/3', '5pi/3'] : ['0', '2pi/3', '4pi/3'];
  const rootsTex = horizontal ? [String.raw`\frac{\pi}{3}`, String.raw`\frac{5\pi}{3}`] : ['0', String.raw`\frac{2\pi}{3}`, String.raw`\frac{4\pi}{3}`];
  const dy = a === 1 ? 'cos(theta) + cos(2*theta)' : `${a}*(cos(theta) + cos(2*theta))`;
  const dx = a === 1 ? '-sin(theta)*(1 + 2*cos(theta))' : `-${a}*sin(theta)*(1 + 2*cos(theta))`;
  const fig = polarFigure(a === 1 ? '1 + cos(theta)' : `${a}*(1 + cos(theta))`, (t) => a * (1 + Math.cos(t)), 'Cardioide azul con la punta en el origen y abierta hacia la derecha.');
  return {
    variant: 'horizontal-vertical',
    statement: r`Halla todos los valores de $\theta$ en $[0, 2\pi)$, **distintos de $\pi$** (donde la curva llega al polo), para los que la cardioide $r = ${aTex}(1 + \cos\theta)$ tiene recta tangente **${horizontal ? 'horizontal' : 'vertical'}**.`,
    figure: fig,
    answer: ans.set(roots, { label: TH }),
    oracle: { kind: 'roots', lhs: horizontal ? dy : dx, rhs: '0', var: 'theta' },
    seconds: 240,
    hints: [
      horizontal
        ? r`Con $x = r\cos\theta$ y $y = r\sen\theta$, la tangente es horizontal cuando $\frac{dy}{d\theta} = 0$ y $\frac{dx}{d\theta} \neq 0$.`
        : r`Con $x = r\cos\theta$ y $y = r\sen\theta$, la tangente es vertical cuando $\frac{dx}{d\theta} = 0$ y $\frac{dy}{d\theta} \neq 0$.`,
      horizontal
        ? r`Usa $\cos 2\theta = 2\cos^{2}\theta - 1$ para factorizar $\cos\theta + \cos 2\theta$ como $(2\cos\theta - 1)(\cos\theta + 1)$.`
        : r`Saca $\sen\theta$ como factor común: $-\sen\theta\,(1 + 2\cos\theta)$.`,
    ],
    solution: [
      step(
        r`Pasa a rectangulares: $x = r\cos\theta$, $y = r\sen\theta$ con $r = ${aTex}(1 + \cos\theta)$.`,
        r`x = ${aTex}(\cos\theta + \cos^{2}\theta), \qquad y = ${aTex}(\sen\theta + \sen\theta\cos\theta)`,
      ),
      step(
        r`Deriva respecto a $\theta$ y factoriza.`,
        r`\frac{dx}{d\theta} = -${aTex}\sen\theta\,(1 + 2\cos\theta), \qquad \frac{dy}{d\theta} = ${aTex}(2\cos\theta - 1)(\cos\theta + 1)`,
      ),
      step(
        horizontal
          ? r`Tangente horizontal: $\frac{dy}{d\theta} = 0$ da $\cos\theta = \frac{1}{2}$ o $\cos\theta = -1$. El segundo caso es $\theta = \pi$, el polo, que se excluye. Queda $\cos\theta = \frac{1}{2}$.`
          : r`Tangente vertical: $\frac{dx}{d\theta} = 0$ da $\sen\theta = 0$ (es decir, $\theta = 0$, y $\theta = \pi$ que se excluye) o $\cos\theta = -\frac{1}{2}$.`,
        `\\theta = ${rootsTex.join(SEP)}`,
        { prompt: r`¿Cuál es el valor menor de $\theta$ en $[0, 2\pi)$ que cumple la condición? (escribe $\pi$ como pi)`, answer: horizontal ? ans.exact('pi/3') : ans.num(0) },
      ),
      step(
        horizontal
          ? r`Comprueba que $\frac{dx}{d\theta} = -${aTex}\sen\theta\,(1 + 2\cos\theta)$ no se anula en $\theta = \frac{\pi}{3}$ ni en $\frac{5\pi}{3}$: ahí $1 + 2\cos\theta = 2$ y $\sen\theta \neq 0$.`
          : r`Comprueba que $\frac{dy}{d\theta} = ${aTex}(2\cos\theta - 1)(\cos\theta + 1)$ no se anula en esos valores: vale $${2 * a}$ en $\theta = 0$ y $${-a}$ en $\theta = \frac{2\pi}{3}$ y en $\theta = \frac{4\pi}{3}$.`,
      ),
      step(r`Los valores buscados son $\theta = ${rootsTex.join(SEP)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'parametricas-polares-calculo/tangentes-polares',

  lesson: {
    intro: r`Una curva polar $r = f(\theta)$ es una curva paramétrica disfrazada: $x = f(\theta)\cos\theta$, $y = f(\theta)\sen\theta$, con parámetro $\theta$. Por eso su pendiente sale del cociente de las derivadas respecto a $\theta$: $\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$. Con ella sabes hacia dónde apunta la curva en cada punto.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $r = 2 + \cos\theta$. En el punto \rojo{rojo}, $\theta = \frac{\pi}{2}$: la distancia al origen (segmento \naranja{naranja}) es $\naranja{r = 2}$ y la derivada $\verde{r' = -1}$ dice que $r$ está disminuyendo. Con esos dos datos la fórmula da la pendiente de la tangente (recta punteada):

$$\frac{dy}{dx} = \frac{\verde{r'}\sen\theta + \naranja{r}\cos\theta}{\verde{r'}\cos\theta - \naranja{r}\sen\theta} = \frac{(\verde{-1})(1) + (\naranja{2})(0)}{(\verde{-1})(0) - (\naranja{2})(1)} = \frac{1}{2}.$$

En la segunda figura, la rosa $r = \sen 3\theta$ pasa por el polo tres veces; en cada paso la tangente es la recta del propio ángulo $\morado{\theta = 0}$, $\morado{\theta = \frac{\pi}{3}}$ y $\morado{\theta = \frac{2\pi}{3}}$.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-3, 5],
            equalAspect: true,
            polar: [{ r: '2 + cos(theta)', theta: [0, 6.2832], color: 'azul' }],
            segments: [
              { from: [0, 0], to: [0, 2], color: 'naranja', label: 'r = 2' },
              { from: [-3, 0.5], to: [3, 3.5], color: 'gris', dashed: true },
            ],
            points: [{ x: 0, y: 2, color: 'rojo', label: r`\theta = \frac{\pi}{2}` }],
            alt: 'Curva polar azul en forma de caracol. Un segmento naranja une el origen con el punto rojo, situado arriba sobre el eje vertical, y una recta punteada gris que sube suavemente hacia la derecha es la tangente en ese punto.',
          }),
          caption: r`En $\theta = \frac{\pi}{2}$: $\naranja{r = 2}$, $\verde{r' = -1}$, y la pendiente de la tangente es $\frac{1}{2}$.`,
        },
        {
          figure: graph({
            x: [-1.6, 1.6],
            y: [-1.6, 1.6],
            equalAspect: true,
            polar: [{ r: 'sin(3*theta)', theta: [0, 3.1416], color: 'azul' }],
            segments: [
              { from: [-1.5, 0], to: [1.5, 0], color: 'morado', dashed: true },
              { from: [-0.75, -1.299], to: [0.75, 1.299], color: 'morado', dashed: true },
              { from: [0.75, -1.299], to: [-0.75, 1.299], color: 'morado', dashed: true },
            ],
            alt: 'Rosa azul de tres pétalos con el centro en el origen. Tres rectas punteadas moradas pasan por el origen en las direcciones de cero, sesenta y ciento veinte grados, y son las tangentes en el polo.',
          }),
          caption: r`Tangentes en el polo de $r = \sen 3\theta$: las rectas $\morado{\theta = 0}$, $\morado{\theta = \frac{\pi}{3}}$ y $\morado{\theta = \frac{2\pi}{3}}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una curva polar describe cada punto con una distancia al origen y un ángulo. Para hallar su pendiente, el truco es regresar a equis y i griega: equis es erre por coseno de theta, y i griega es erre por seno de theta, y erre misma depende de theta. ' +
        'Entonces tienes una curva paramétrica donde el parámetro es el ángulo. La pendiente es la derivada de i griega respecto al ángulo, dividida entre la derivada de equis respecto al ángulo. ' +
        'Al derivar con la regla del producto sale una fórmula con dos ingredientes: el valor de erre y su derivada respecto al ángulo. ' +
        'En el numerador va erre prima por seno más erre por coseno. En el denominador va erre prima por coseno menos erre por seno. Fíjate en ese signo menos: es el que más se olvida. ' +
        'Un caso especial: cuando la curva pasa por el origen, erre vale cero y la fórmula se reduce a tangente de theta. Es decir, la tangente en el polo es la recta del propio ángulo.',
      mnemonic: 'Arriba, erre prima seno más erre coseno; abajo, erre prima coseno menos erre seno.',
      selfTalk: '¿Por qué, cuando la curva pasa por el polo, la pendiente de la tangente es simplemente la tangente del ángulo?',
    },

    reading: {
      text: r`**Definición.** Sea $r = f(\theta)$ una curva polar con $f$ derivable. Las ecuaciones $x = f(\theta)\cos\theta$, $y = f(\theta)\sen\theta$ la describen paramétricamente con parámetro $\theta$. Entonces, donde $\frac{dx}{d\theta} \neq 0$,

$$\frac{dy}{dx} = \frac{dy/d\theta}{dx/d\theta} = \frac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}, \qquad r' = \frac{dr}{d\theta}.$$

**Procedimiento.**

1. Calcula $r'$ en el valor de $\theta$ pedido (y también $r$).
2. Evalúa $\sen\theta$ y $\cos\theta$ en ese ángulo.
3. Sustituye en el numerador $r'\sen\theta + r\cos\theta$ y en el denominador $r'\cos\theta - r\sen\theta$, y divide.
4. Para la recta tangente, el punto es $(x_0, y_0) = (r\cos\theta,\ r\sen\theta)$ y la recta es $y - y_0 = m(x - x_0)$.

**Notas.**

- Tangente horizontal: $\frac{dy}{d\theta} = 0$ y $\frac{dx}{d\theta} \neq 0$. Tangente vertical: $\frac{dx}{d\theta} = 0$ y $\frac{dy}{d\theta} \neq 0$.
- **Tangente en el polo.** Si $r(\theta_0) = 0$ y $r'(\theta_0) \neq 0$, la fórmula da $\frac{dy}{dx} = \tan\theta_0$: la tangente es la recta $\theta = \theta_0$.
- $\frac{dr}{d\theta}$ **no** es la pendiente: mide cómo cambia la distancia al origen, no la inclinación de la curva.`,
      terms: [
        { term: 'Pendiente polar', def: r`$\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$, donde $r' = \dfrac{dr}{d\theta}$.` },
        { term: 'Tangente en el polo', def: r`Si $r = 0$ en $\theta_0$ (con $r' \neq 0$), la recta tangente es la recta $\theta = \theta_0$, de pendiente $\tan\theta_0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $\theta$ para recorrer el caracol $r = a + b\cos\theta$ y observa la tangente (segmento naranja). 1) Pon $a = 2$ y $b = 1$, y busca dónde la tangente queda casi **horizontal**: ¿qué le pasa ahí al signo de la lectura $dy/d\theta$? 2) Busca dónde queda **vertical**: ¿qué lectura vale cero ahora? 3) Pon $a = b$ (cardioide) y acerca $\theta$ a $\pi \approx 3.14$: ¿qué pasa con $r$ y con las dos derivadas cuando la curva llega al polo?`,
      explore: {
        params: [
          { name: 'k', label: r`\theta`, min: 0, max: 2 * Math.PI, step: Math.PI / 36, value: Math.PI / 2 },
          { name: 'a', label: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 1, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          polar: [{ r: 'a + b*cos(theta)', theta: [0, 6.2832], color: 'azul' }],
          segments: [
            {
              from: [
                '(a + b*cos(k))*cos(k) - 1.5*(-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))/sqrt((-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))^2 + (-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))^2)',
                '(a + b*cos(k))*sin(k) - 1.5*(-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))/sqrt((-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))^2 + (-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))^2)',
              ],
              to: [
                '(a + b*cos(k))*cos(k) + 1.5*(-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))/sqrt((-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))^2 + (-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))^2)',
                '(a + b*cos(k))*sin(k) + 1.5*(-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))/sqrt((-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k))^2 + (-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k))^2)',
              ],
              color: 'naranja',
            },
          ],
          points: [{ x: '(a + b*cos(k))*cos(k)', y: '(a + b*cos(k))*sin(k)', color: 'rojo' }],
          alt: 'Caracol azul que cambia con los deslizadores a y b. Un punto rojo recorre la curva según el ángulo y un segmento naranja muestra la recta tangente en ese punto.',
        }),
        readouts: [
          { label: r`$r = a + b\cos\theta$`, expr: 'a + b*cos(k)', decimals: 2 },
          { label: r`$r' = -b\sen\theta$`, expr: '-b*sin(k)', decimals: 2 },
          { label: r`$\dfrac{dy}{d\theta} = r'\sen\theta + r\cos\theta$`, expr: '-b*sin(k)*sin(k) + (a + b*cos(k))*cos(k)', decimals: 3 },
          { label: r`$\dfrac{dx}{d\theta} = r'\cos\theta - r\sen\theta$`, expr: '-b*sin(k)*cos(k) - (a + b*cos(k))*sin(k)', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} marca el ángulo $\theta$ actual. La pendiente de la tangente es la tercera lectura dividida entre la cuarta. Cuando una de las dos es cero, la tangente es horizontal o vertical.`,
      },
    },

    formulas: [
      r`x = r\cos\theta, \qquad y = r\sen\theta`,
      r`\frac{dy}{dx} = \frac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}, \qquad r' = \frac{dr}{d\theta}`,
      r`r(\theta_0) = 0,\ r'(\theta_0) \neq 0 \;\Longrightarrow\; \text{tangente en el polo: } \theta = \theta_0 \ (m = \tan\theta_0)`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{dy}{dx} = \dfrac{dr}{d\theta}$`,
        right: r`$\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$`,
        why: r`$\frac{dr}{d\theta}$ mide cómo cambia la distancia al origen, no la inclinación de la curva en el plano $xy$. Para la pendiente hay que pasar por $x = r\cos\theta$ y $y = r\sen\theta$.`,
      },
      {
        wrong: r`$\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta + r\sen\theta}$`,
        right: r`$\dfrac{dy}{dx} = \dfrac{r'\sen\theta + r\cos\theta}{r'\cos\theta - r\sen\theta}$`,
        why: r`El denominador es $\frac{dx}{d\theta}$: al derivar $r\cos\theta$ con la regla del producto, la derivada del coseno aporta un signo menos: $r'\cos\theta - r\sen\theta$.`,
      },
      {
        wrong: r`«Si $r = 0$ no hay tangente, o su pendiente es $0$.»`,
        right: r`Si $r = 0$ y $r' \neq 0$, la pendiente es $\tan\theta_0$.`,
        why: r`Al sustituir $r = 0$ en la fórmula queda $\frac{r'\sen\theta}{r'\cos\theta} = \tan\theta$: la tangente en el polo es la recta con el ángulo $\theta_0$ (si $\theta_0 = \frac{\pi}{2}$, es vertical).`,
      },
    ],

    realWorld: r`Las curvas polares describen antenas, espirales de caracoles y trayectorias de planetas; la pendiente de la tangente da la dirección del movimiento o la orientación del patrón de radiación en cada ángulo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'recta-tangente':
        return rectaTangente(rng, level);
      case 'en-el-polo':
        return enElPolo(rng, level);
      case 'horizontal-vertical':
        return horizontalVertical(rng, level);
      default:
        return pendienteTheta(rng, level);
    }
  },
});
