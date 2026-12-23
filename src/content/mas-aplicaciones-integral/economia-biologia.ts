/**
 * Aplicaciones a la economía y la biología:
 * excedente del consumidor, flujo sanguíneo (ley de flujo laminar) y gasto cardiaco (dilución de colorante).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, nIntegrate, evaluate, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { defInt, fr, numStr } from './_mas-aplicaciones-integral';

const VARIANTS = ['excedente-cantidad', 'excedente-precio', 'flujo-sanguineo', 'gasto-cardiaco'] as const;
type Variant = (typeof VARIANTS)[number];

const GOODS = ['boletos para un concierto', 'kilogramos de café de especialidad', 'paquetes de datos móviles', 'pizzas artesanales', 'entradas a un museo'];

const pesos = (v: number | Frac): string => r`\$${fmt.thousands(v)}`;
const dec = (v: number): string => fmt.num(Number(v.toFixed(6)));

/* -------------------------------------------------------------------------- */
/*  Demanda y excedente del consumidor                                         */
/* -------------------------------------------------------------------------- */

interface Demand {
  kind: 'poly' | 'rational';
  p: Poly;
  /** Para `rational`: p(x) = k / (x + c). */
  k: number;
  c: number;
  X: number;
  P: number;
  /** Excedente exacto (para `poly`), en pesos. */
  cs: Frac;
  /** Texto LaTeX de p(x). */
  tex: string;
  /** Expresión del motor de p(x). */
  expr: string;
}

function makeDemand(rng: Rng, level: Level): Demand {
  for (let i = 0; i < 300; i++) {
    if (level === 3 && rng.bool(0.35)) {
      const c = rng.pick([1, 2, 3, 5]);
      const m = rng.pick([2, 3, 5]);
      const P = rng.int(2, 12) * rng.pick([1, 5]);
      const X = c * (m - 1);
      const k = P * c * m;
      return { kind: 'rational', p: Poly.constant(0), k, c, X, P, cs: fr(0), tex: r`\frac{${k}}{x + ${c}}`, expr: `${k}/(x + ${c})` };
    }
    let p: Poly;
    let X: number;
    let P: number;
    if (level === 1) {
      const b = rng.int(1, 5);
      X = rng.int(2, 10);
      P = rng.int(3, 30);
      p = Poly.of(-b, P + b * X);
    } else if (level === 2) {
      const cq = rng.pick([1, 2, 3, 4, 6]);
      X = rng.int(2, 8);
      P = rng.int(5, 40);
      p = Poly.of(-cq, 0, P + cq * X * X);
    } else {
      const b = rng.int(1, 6);
      const cq = rng.int(1, 4);
      X = rng.int(2, 7);
      P = rng.int(5, 40);
      p = Poly.of(-cq, -b, P + b * X + cq * X * X);
    }
    const cs = defInt(p, 0, X).sub(fr(P * X));
    const okDen = level === 1 ? cs.d === 1 : cs.d <= 2;
    // La demanda debe ser decreciente y positiva en [0, X].
    const d = p.deriv();
    if (okDen && cs.n > 0 && d.evalNum(0) <= 0 && d.evalNum(X) <= 0) {
      return { kind: 'poly', p, k: 0, c: 0, X, P, cs, tex: p.toLatex('x'), expr: p.toExpr('x') };
    }
  }
  const p = Poly.of(-2, 20);
  return { kind: 'poly', p, k: 0, c: 0, X: 6, P: 8, cs: fr(36), tex: p.toLatex('x'), expr: p.toExpr('x') };
}

function csAnswer(d: Demand): { answer: Problem['answer']; valueTex: string; numeric: number } {
  if (d.kind === 'rational') {
    const m = d.X / d.c + 1;
    const value = d.k * Math.log(m) - d.P * d.X;
    return {
      answer: ans.exact(ex.terms([[d.k, `ln(${m})`], [-d.P * d.X, '']]), { unit: 'pesos' }),
      valueTex: fmt.terms([[d.k, r`\ln ${m}`], [-d.P * d.X, '']]),
      numeric: value,
    };
  }
  return { answer: ans.num(d.cs.toNumber(), { unit: 'pesos' }), valueTex: fmt.num(d.cs.toNumber()), numeric: d.cs.toNumber() };
}

function demandFigure(d: Demand, showP: boolean, showX: boolean): ReturnType<typeof graph> {
  const xMax = Math.ceil(d.X * 1.5);
  const p0 = d.kind === 'rational' ? d.k / d.c : d.p.evalNum(0);
  const yMax = Math.ceil(p0 * 1.1);
  return graph({
    x: [0, xMax],
    y: [0, yMax],
    fns: [{ expr: d.expr, color: 'azul', domain: [0, xMax] }],
    areas: [{ expr: d.expr, expr2: String(d.P), from: 0, to: d.X, color: 'azul' }],
    hlines: [{ at: d.P, dashed: true, color: 'rojo', ...(showP ? { label: r`P = ${d.P}` } : {}) }],
    vlines: showX ? [{ at: d.X, dashed: true, color: 'gris', label: r`x = ${d.X}` }] : [],
    xLabel: r`x`,
    yLabel: r`p`,
    alt: 'Curva de demanda azul que baja de izquierda a derecha, con una recta horizontal punteada roja a la altura del precio de mercado; la región sombreada entre la curva y la recta es el excedente del consumidor.',
  });
}

function excedente(rng: Rng, level: Level, given: 'cantidad' | 'precio'): Problem {
  const d = makeDemand(rng, level);
  const good = rng.pick(GOODS);
  const { answer, valueTex, numeric } = csAnswer(d);
  const intro = r`La demanda de ${good} está dada por $p(x) = ${d.tex}$, donde $x$ es la cantidad demandada y $p$ es el precio en pesos por unidad.`;
  const ask =
    given === 'cantidad'
      ? r`Se vende la cantidad $x = ${d.X}$ al precio de mercado que corresponde a esa cantidad.`
      : r`El precio de mercado es de $${d.P}$ pesos por unidad.`;
  const traps: { answer: string; message: string }[] = [];
  if (d.kind === 'poly') {
    const total = defInt(d.p, 0, d.X);
    if (total.isInt() || total.d === 2) traps.push({ answer: numStr(total.toNumber()), message: r`Calculaste el área total bajo la curva de demanda (lo que los consumidores estarían dispuestos a pagar). Falta restar lo que realmente pagan, $P\cdot x = ${d.P * d.X}$.` });
  }
  const integrandTex = d.kind === 'poly' ? d.p.sub(Poly.constant(d.P)).toLatex('x') : r`\frac{${d.k}}{x + ${d.c}} - ${d.P}`;
  const Fx = d.kind === 'poly' ? d.p.integ().toLatex('x') : r`${d.k}\ln(x + ${d.c})`;
  const FxMinusP = d.kind === 'poly' ? r`${d.p.integ().toLatex('x')} - ${d.P}x` : r`${d.k}\ln(x + ${d.c}) - ${d.P}x`;
  const evalTex =
    d.kind === 'poly'
      ? r`CS = \left[${FxMinusP}\right]_{0}^{${d.X}} = ${fmt.num(defInt(d.p, 0, d.X))} - ${d.P * d.X} = ${valueTex}`
      : d.c === 1
        ? r`CS = \left[${FxMinusP}\right]_{0}^{${d.X}} = \left(${d.k}\ln ${d.X + d.c} - ${d.P * d.X}\right) - ${d.k}\ln 1 = ${valueTex}`
        : r`CS = \left[${FxMinusP}\right]_{0}^{${d.X}} = \left(${d.k}\ln ${d.X + d.c} - ${d.P * d.X}\right) - ${d.k}\ln ${d.c} = ${d.k}\ln ${d.X / d.c + 1} - ${d.P * d.X}`;  const steps: Problem['solution'] = [];
  if (given === 'cantidad') {
    steps.push(
      step(
        r`Primero halla el precio de mercado: es el precio que corresponde a $x = ${d.X}$ en la curva de demanda.`,
        d.kind === 'poly' ? r`P = p(${d.X}) = ${d.P}` : r`P = p(${d.X}) = \frac{${d.k}}{${d.X} + ${d.c}} = ${d.P}`,
        { prompt: r`¿Cuánto vale $p(${d.X})$, en pesos?`, answer: ans.num(d.P) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Con el precio de mercado conocido, encuentra la cantidad que se vende resolviendo $p(x) = ${d.P}$ (toma la solución positiva).`,
        d.kind === 'poly' ? r`${d.tex} = ${d.P} \;\Rightarrow\; x = ${d.X}` : r`\frac{${d.k}}{x + ${d.c}} = ${d.P} \;\Rightarrow\; x + ${d.c} = ${(d.k / d.P)} \;\Rightarrow\; x = ${d.X}`,
        { prompt: r`¿Qué cantidad $x$ se vende al precio de $${d.P}$ pesos?`, answer: ans.num(d.X) },
      ),
    );
  }
  steps.push(
    step(
      r`El excedente del consumidor es lo que los consumidores se ahorran: la diferencia entre lo que estarían dispuestos a pagar (la curva de demanda) y lo que pagan (el precio $P$), sumada de $0$ a $${d.X}$.`,
      r`CS = \int_{0}^{${d.X}} \left[p(x) - P\right]\dd x = \int_{0}^{${d.X}} \left(${integrandTex}\right)\dd x`,
    ),
    step(
      d.kind === 'poly' ? r`Integra término a término y evalúa en los límites.` : r`Integra: $\int \frac{k}{x + c}\,\dd x = k\ln(x + c)$. Evalúa en los límites.`,
      d.kind === 'poly' ? r`\int_{0}^{${d.X}} p(x)\,\dd x = \left[${Fx}\right]_{0}^{${d.X}} = ${fmt.num(defInt(d.p, 0, d.X))}` : r`\int_{0}^{${d.X}} p(x)\,\dd x = \left[${Fx}\right]_{0}^{${d.X}} = ${d.k}\ln ${d.X + d.c} - ${d.k}\ln ${d.c}`,
      d.kind === 'poly' ? { prompt: r`¿Cuánto vale $\int_{0}^{${d.X}} p(x)\,\dd x$?`, answer: ans.num(defInt(d.p, 0, d.X).toNumber()) } : undefined,
    ),
    step(r`Resta el gasto $P\cdot x = ${d.P}\cdot ${d.X} = ${d.P * d.X}$ y da el resultado en pesos.`, evalTex),
  );
  return {
    variant: given === 'cantidad' ? 'excedente-cantidad' : 'excedente-precio',
    statement: r`${intro} ${ask} Calcula el excedente del consumidor${d.kind === 'rational' ? ' (da el valor exacto, con logaritmo natural)' : ''}. Escribe el resultado en pesos.`,
    figure: demandFigure(d, given === 'precio', given === 'cantidad'),
    answer,
    oracle: { kind: 'integral', f: `(${d.expr}) - ${d.P}`, a: 0, b: d.X },
    traps,
    calc: true,
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      r`El excedente del consumidor es $CS = \int_{0}^{X} \left[p(x) - P\right]\dd x$, con $X$ la cantidad vendida y $P$ el precio de mercado.`,
      given === 'cantidad' ? r`Calcula $P = p(${d.X})$ y luego integra $p(x) - P$ de $0$ a $${d.X}$.` : r`Resuelve $p(x) = ${d.P}$ para encontrar $X$ y luego integra $p(x) - ${d.P}$ de $0$ a $X$.`,
    ],
    solution: steps,
    ...(void numeric as unknown as object),
  };
}

/* -------------------------------------------------------------------------- */
/*  Flujo sanguíneo                                                            */
/* -------------------------------------------------------------------------- */

function flujo(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) {
    const [R1, R2] = rng.pick([[4, 3], [5, 4], [10, 9], [3, 2], [6, 5], [8, 7]]);
    const pct = 100 * (R2 / R1) ** 4;
    const k = rng.pick([2, 4, 5, 10]);
    return {
      variant: 'flujo-sanguineo',
      statement: r`En una arteria de radio $R$ (en mm), la velocidad de la sangre a $r$ mm del eje es $v(r) = ${k}\left(R^{2} - r^{2}\right)$ mm/s, y el flujo es $F = \int_{0}^{R} 2\pi\,r\,v(r)\,\dd r$. Una arteria de radio $${R1}$ mm se estrecha hasta un radio de $${R2}$ mm, con la misma constante. ¿Qué porcentaje del flujo original queda? Redondea a un decimal.`,
      answer: ans.rounded(pct, 1, { unit: '%' }),
      oracle: { kind: 'value', expr: `100*(${R2}/${R1})^4` },
      calc: true,
      seconds: 150,
      hints: [
        r`Calcula $F(R)$ en general: $F(R) = \int_{0}^{R} 2\pi\,r\cdot ${k}\left(R^{2} - r^{2}\right)\dd r$ (trata a $R$ como constante al integrar en $r$).`,
        r`Verás que $F(R)$ es una constante por $R^{4}$. El cociente de flujos es entonces $\left(\frac{R_{2}}{R_{1}}\right)^{4}$.`,
      ],
      solution: [
        step(
          r`Calcula el flujo en general. La velocidad se multiplica por el área del anillo, $2\pi r\,\dd r$, y se integra de $0$ a $R$.`,
          r`F(R) = \int_{0}^{R} 2\pi\,r\cdot ${k}\left(R^{2} - r^{2}\right)\dd r = ${fmt.terms([[2 * k, r`\pi`]])}\int_{0}^{R} \left(R^{2}r - r^{3}\right)\dd r`,
        ),
        step(
          r`Integra respecto a $r$ y evalúa de $0$ a $R$.`,
          r`F(R) = ${fmt.terms([[2 * k, r`\pi`]])}\left[\frac{R^{2}r^{2}}{2} - \frac{r^{4}}{4}\right]_{0}^{R} = ${fmt.terms([[2 * k, r`\pi`]])}\cdot\frac{R^{4}}{4} = ${fmt.terms([[fr(k, 2), r`\pi`]])}\,R^{4}`,
          { prompt: r`¿Con qué potencia de $R$ es proporcional el flujo? (el exponente)`, answer: ans.num(4) },
        ),
        step(
          r`Compara los dos flujos: la constante se cancela y queda el cociente de los radios a la cuarta.`,
          r`\frac{F(${R2})}{F(${R1})} = \left(\frac{${R2}}{${R1}}\right)^{4} = ${dec((R2 / R1) ** 4)}`,
        ),
        step(r`Pasa a porcentaje.`, r`${dec((R2 / R1) ** 4)}\times 100 \approx ${dec(Math.round(pct * 10) / 10)}\ \%`),
      ],
    };
  }
  const R = level === 1 ? rng.int(1, 3) : level === 2 ? rng.int(2, 4) : rng.int(3, 5);
  const useVmax = level >= 2 && rng.bool(level === 2 ? 0.7 : 0.5);
  const R2f = fr(Math.round(R * R * 4), 4); // R² exacto
  if (!useVmax) {
    const k = level === 1 ? rng.pick([2, 4, 6, 10]) : rng.pick([2, 4, 6, 10, 20]);
    const coef = fr(k).mul(R2f).mul(R2f).div(2); // k R⁴ / 2
    const vmax = k * R * R;
    return {
      variant: 'flujo-sanguineo',
      statement: r`En una arteria de radio $${fmt.num(R)}\ \text{mm}$, la sangre fluye en capas: a $r$ mm del eje central su velocidad es $v(r) = ${k}\left(${fmt.num(R2f)} - r^{2}\right)$ mm/s. El flujo (volumen por segundo) es la suma, por anillos de radio $r$ y ancho $\dd r$, de la velocidad por el área del anillo: $F = \int_{0}^{${fmt.num(R)}} 2\pi\,r\,v(r)\,\dd r$. Calcula el flujo exacto, en mm³/s y en términos de $\pi$.`,
      figure: graph({
        x: [0, Math.ceil(R + 0.5)],
        y: [0, Math.ceil(vmax * 1.2)],
        fns: [{ expr: `${k}*(${R * R} - x^2)`, color: 'azul', domain: [0, R] }],
        areas: [{ expr: `${k}*(${R * R} - x^2)`, from: 0, to: R, color: 'azul' }],
        xLabel: r`r`,
        yLabel: r`v`,
        alt: 'Curva parabólica azul que baja desde la velocidad máxima en el eje de la arteria hasta cero en la pared; el área bajo ella está sombreada.',
      }),
      answer: ans.exact(ex.pi(coef.n, coef.d), { unit: 'mm³/s' }),
      oracle: { kind: 'integral', f: `2*pi*x*${k}*(${R * R} - x^2)`, a: 0, b: R },
      calc: true,
      seconds: level === 1 ? 120 : 150,
      hints: [
        r`Sustituye $v(r)$ en la integral y distribuye: $2\pi r\cdot ${k}\left(${fmt.num(R2f)} - r^{2}\right) = ${fmt.terms([[2 * k, r`\pi`]])}\left(${fmt.num(R2f)}\,r - r^{3}\right)$.`,
        r`Integra término a término: la antiderivada de $r$ es $\frac{r^{2}}{2}$ y la de $r^{3}$ es $\frac{r^{4}}{4}$.`,
      ],
      solution: [
        step(
          r`Sustituye la velocidad en la integral del flujo y saca las constantes.`,
          r`F = \int_{0}^{${fmt.num(R)}} 2\pi\,r\cdot ${k}\left(${fmt.num(R2f)} - r^{2}\right)\dd r = ${fmt.terms([[2 * k, r`\pi`]])}\int_{0}^{${fmt.num(R)}} \left(${fmt.num(R2f)}\,r - r^{3}\right)\dd r`,
        ),
        step(
          r`Integra término a término (sin constante).`,
          r`\int \left(${fmt.num(R2f)}\,r - r^{3}\right)\dd r = \frac{${fmt.num(R2f)}\,r^{2}}{2} - \frac{r^{4}}{4}`,
          { prompt: r`¿Cuánto vale $\left[\frac{${fmt.num(R2f)}\,r^{2}}{2} - \frac{r^{4}}{4}\right]$ evaluado en $r = ${fmt.num(R)}$? (en $r = 0$ vale $0$)`, answer: ans.frac(R2f.mul(R2f).div(4)) },
        ),
        step(
          r`Multiplica por la constante y simplifica. (Con $r = ${fmt.num(R)}$ queda $\frac{R^{4}}{4}$, donde $R^{4} = ${fmt.num(R2f.mul(R2f))}$.)`,
          r`F = ${fmt.terms([[2 * k, r`\pi`]])}\cdot ${fmt.num(R2f.mul(R2f).div(4))} = ${fmt.pi(coef.n, coef.d)}\ \text{mm}^{3}/\text{s}`,
        ),
      ],
    };
  }
  // Perfil dado por la velocidad máxima: v(r) = v₀ (1 − r²/R²)  ⇒  F = π v₀ R² / 2.
  const v0 = rng.pick([20, 40, 60, 100, 120, 200]);
  const coef = fr(v0).mul(R2f).div(2);
  return {
    variant: 'flujo-sanguineo',
    statement: r`En una arteria de radio $${fmt.num(R)}\ \text{mm}$, la velocidad de la sangre a $r$ mm del eje es $v(r) = ${v0}\left(1 - \frac{r^{2}}{${fmt.num(R2f)}}\right)$ mm/s (máxima, $${v0}$ mm/s, en el centro). El flujo es $F = \int_{0}^{${fmt.num(R)}} 2\pi\,r\,v(r)\,\dd r$. Calcula el flujo exacto, en mm³/s y en términos de $\pi$.`,
    figure: graph({
      x: [0, Math.ceil(R + 0.5)],
      y: [0, Math.ceil(v0 * 1.2)],
      fns: [{ expr: `${v0}*(1 - x^2/${R * R})`, color: 'azul', domain: [0, R] }],
      areas: [{ expr: `${v0}*(1 - x^2/${R * R})`, from: 0, to: R, color: 'azul' }],
      xLabel: r`r`,
      yLabel: r`v`,
      alt: 'Curva parabólica azul que baja desde la velocidad máxima en el eje de la arteria hasta cero en la pared; el área bajo ella está sombreada.',
    }),
    answer: ans.exact(ex.pi(coef.n, coef.d), { unit: 'mm³/s' }),
    oracle: { kind: 'integral', f: `2*pi*x*${v0}*(1 - x^2/${R * R})`, a: 0, b: R },
    calc: true,
    seconds: 150,
    hints: [
      r`Distribuye: $2\pi r\cdot ${v0}\left(1 - \frac{r^{2}}{${fmt.num(R2f)}}\right) = ${fmt.terms([[2 * v0, r`\pi`]])}\left(r - \frac{r^{3}}{${fmt.num(R2f)}}\right)$.`,
      r`Integra término a término y evalúa de $0$ a $${fmt.num(R)}$.`,
    ],
    solution: [
      step(
        r`Sustituye $v(r)$ y saca las constantes.`,
        r`F = ${fmt.terms([[2 * v0, r`\pi`]])}\int_{0}^{${fmt.num(R)}} \left(r - \frac{r^{3}}{${fmt.num(R2f)}}\right)\dd r`,
      ),
      step(
        r`Integra y evalúa: en $r = ${fmt.num(R)}$ la antiderivada vale $\frac{${fmt.num(R2f)}}{2} - \frac{${fmt.num(R2f)}}{4}$, es decir, $\frac{${fmt.num(R2f)}}{4}$.`,
        r`\left[\frac{r^{2}}{2} - \frac{r^{4}}{4\cdot ${fmt.num(R2f)}}\right]_{0}^{${fmt.num(R)}} = \frac{${fmt.num(R2f)}}{4}`,
        { prompt: r`¿Cuánto vale $\int_{0}^{${fmt.num(R)}} \left(r - \frac{r^{3}}{${fmt.num(R2f)}}\right)\dd r$? (entero o fracción simplificada)`, answer: ans.frac(R2f.div(4)) },
      ),
      step(r`Multiplica por la constante.`, r`F = ${fmt.terms([[2 * v0, r`\pi`]])}\cdot\frac{${fmt.num(R2f)}}{4} = ${fmt.pi(coef.n, coef.d)}\ \text{mm}^{3}/\text{s}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Gasto cardiaco (método de dilución de colorante)                           */
/* -------------------------------------------------------------------------- */

function gastoCardiaco(rng: Rng, level: Level): Problem {
  const cubic = level === 3;
  let T = 12;
  let a = fr(1, 4);
  let A = 5;
  let I = fr(0);
  let F = fr(0);
  for (let i = 0; i < 500; i++) {
    T = rng.pick(cubic ? [6, 8, 10, 12] : [6, 8, 10, 12, 15]);
    a = rng.pick([fr(1, 8), fr(1, 4), fr(1, 2), fr(1, 3), fr(2, 3), fr(1, 5), fr(1, 10), fr(3, 4), fr(1)]);
    A = rng.int(2, 10);
    I = cubic ? a.mul(T ** 4).div(12) : a.mul(T ** 3).div(6);
    F = fr(60 * A).div(I);
    const fx = F.mul(100);
    if (F.toNumber() >= 3 && F.toNumber() <= 9 && fx.isInt() && I.d <= 6) break;
  }
  const cTex = cubic ? r`${fmt.num(a)}\,t\left(${T} - t\right)^{2}` : r`${fmt.num(a)}\,t\left(${T} - t\right)`;
  const cEx = cubic ? `(${a.toExpr()})*t*(${T} - t)^2` : `(${a.toExpr()})*t*(${T} - t)`;
  const numI = nIntegrate((t) => evaluate(cEx, { t }), 0, T);
  const Fl = F.toNumber();
  const tex = fmt.num;
  const poly = cubic ? Poly.of(1, -2 * T, T * T, 0).scale(a) : Poly.of(-1, T, 0).scale(a);
  const peakT = cubic ? T / 3 : T / 2;
  const peak = evaluate(cEx, { t: peakT });
  return {
    variant: 'gasto-cardiaco',
    statement: r`Para medir el gasto cardiaco se inyectan $${A}$ mg de colorante en una vena cercana al corazón. En la arteria principal, la concentración del colorante (en mg/L) es $c(t) = ${cTex}$ para $0 \le t \le ${T}$ (con $t$ en segundos) y cero después. El gasto cardiaco es $\dfrac{A}{\int_{0}^{${T}} c(t)\,\dd t}$ litros por segundo, con $A$ los mg inyectados. Calcula el gasto cardiaco **en litros por minuto**.`,
    figure: graph({
      x: [0, T + 2],
      y: [0, Math.ceil(peak * 1.2)],
      fns: [{ expr: cEx.replace(/t/g, 'x'), color: 'azul', domain: [0, T] }],
      areas: [{ expr: cEx.replace(/t/g, 'x'), from: 0, to: T, color: 'azul' }],
      xLabel: r`t`,
      yLabel: r`c`,
      alt: 'Curva azul de concentración del colorante en función del tiempo: sube desde cero, alcanza un máximo y vuelve a cero; el área bajo la curva está sombreada.',
    }),
    answer: ans.num(Fl, { unit: 'L/min' }),
    oracle: { kind: 'value', expr: `60*${A}/${numStr(numI)}` },
    traps: [
      { answer: numStr(Fl / 60), message: r`Ese resultado está en litros por **segundo**. El enunciado pide litros por minuto: multiplica por $60$.` },
      { answer: numStr(Fl * I.toNumber() * I.toNumber() / (A * 60 / 60) / (I.toNumber())), message: '' },
    ].slice(0, 1),
    calc: true,
    seconds: cubic ? 170 : 130,
    hints: [
      r`Primero calcula el área bajo la curva de concentración, $\int_{0}^{${T}} c(t)\,\dd t$ (en mg·s/L). Desarrolla $c(t)$ antes de integrar.`,
      r`Divide los mg inyectados entre esa área para tener litros por segundo y multiplica por $60$ para pasar a litros por minuto.`,
    ],
    solution: [
      step(
        r`Desarrolla $c(t)$ para integrar sin errores.`,
        r`c(t) = ${poly.toLatex('t')}`,
      ),
      step(
        r`Integra de $0$ a $${T}$. El resultado, en mg·s/L, es el área bajo la curva.`,
        r`\int_{0}^{${T}} c(t)\,\dd t = \left[${poly.integ().toLatex('t')}\right]_{0}^{${T}} = ${tex(I)}`,
        { prompt: r`¿Cuánto vale $\int_{0}^{${T}} c(t)\,\dd t$? (entero o fracción simplificada)`, answer: ans.frac(I) },
      ),
      step(
        r`El gasto en litros por segundo es la cantidad inyectada entre esa área.`,
        r`\frac{${A}}{${tex(I)}} = ${tex(fr(A).div(I))}\ \text{L/s}`,
      ),
      step(r`Multiplica por $60$ para pasar de segundos a minutos.`, r`${tex(fr(A).div(I))}\cdot 60 = ${tex(F)}\ \text{L/min}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/economia-biologia',

  lesson: {
    intro: r`La integral suma contribuciones pequeñas, y eso sirve muy bien en economía y en biología. El **excedente del consumidor** suma lo que los compradores se ahorran frente a lo que estaban dispuestos a pagar; el **flujo sanguíneo** suma la sangre que pasa por anillos concéntricos de una arteria; y el **gasto cardiaco** se obtiene de la cantidad de colorante inyectado y de la integral de su concentración en el tiempo.`,

    visual: {
      text: r`**Excedente del consumidor.** La curva \azul{azul} es la demanda $p(x)$: lo máximo que pagaría cada comprador. El precio de mercado es la línea \rojo{roja} $P$. Cada comprador que habría pagado más que $P$ se ahorra la diferencia. La región \azul{azul} entre la curva y la línea es el excedente; el rectángulo \naranja{naranja} es lo que los compradores realmente gastan, $P\cdot X$:

$$CS = \int_{0}^{X} \left[p(x) - \rojo{P}\right]\dd x$$

**Flujo sanguíneo.** En la segunda figura, el perfil de velocidad $v(r)$ es máximo en el centro y cero en la pared. Una franja \naranja{naranja} a distancia $r$ del centro gira y forma un anillo de área $2\pi r\,\dd r$. Al sumar $v(r)$ por esa área, se obtiene el flujo.

**Gasto cardiaco.** En la tercera figura, el colorante pasa frente al sensor y su concentración sube y baja. Cuanto mayor es el área \verde{verde} bajo la curva, más lento fluye la sangre (más tiempo se queda el colorante); por eso el gasto es la cantidad inyectada **entre** esa área.`,
      figures: [
        {
          figure: graph({
            x: [0, 12],
            y: [0, 22],
            fns: [{ expr: '20 - 2*x', color: 'azul', domain: [0, 10] }],
            areas: [
              { expr: '20 - 2*x', expr2: '8', from: 0, to: 6, color: 'azul' },
              { expr: '8', expr2: '0', from: 0, to: 6, color: 'naranja' },
            ],
            hlines: [{ at: 8, dashed: true, color: 'rojo', label: r`P = 8` }],
            vlines: [{ at: 6, dashed: true, color: 'gris', label: r`X = 6` }],
            labels: [
              { x: 2, y: 13, text: r`CS`, color: 'azul' },
              { x: 3, y: 4, text: r`P\cdot X`, color: 'naranja' },
            ],
            xLabel: r`x`,
            yLabel: r`p`,
            alt: 'Recta de demanda azul que baja de izquierda a derecha. Una línea punteada horizontal a la altura del precio de mercado. El triángulo azul entre la recta y la línea es el excedente; el rectángulo naranja debajo de la línea es el gasto total.',
          }),
          caption: r`Con $p(x) = 20 - 2x$ y $P = 8$ ($X = 6$): $CS = \int_{0}^{6}(12 - 2x)\,\dd x = 36$ pesos, y los compradores gastan $P\cdot X = 48$.`,
        },
        {
          figure: graph({
            x: [0, 3.6],
            y: [0, 10.5],
            fns: [{ expr: '9 - x^2', color: 'azul', domain: [0, 3] }],
            areas: [{ expr: '9 - x^2', from: 0, to: 3, color: 'azul' }],
            segments: [
              { from: [1.5, 0], to: [1.5, 6.75], color: 'naranja', label: r`v(r)` },
              { from: [1.5, 0.3], to: [1.9, 0.3], color: 'verde', label: r`\dd r` },
            ],
            xLabel: r`r`,
            yLabel: r`v`,
            alt: 'Curva azul que baja desde el centro de la arteria hasta la pared. Una franja naranja vertical en la mitad del radio muestra la velocidad a esa distancia y un trazo verde pequeño en la base muestra el ancho del anillo.',
          }),
          caption: r`A la distancia $r$ del centro, el anillo tiene área $2\pi\,r\,\dd r$ y fluye a velocidad $\naranja{v(r)}$: $\dd F = v(r)\cdot 2\pi r\,\verde{\dd r}$.`,
        },
        {
          figure: graph({
            x: [0, 14],
            y: [0, 12],
            fns: [{ expr: '(1/4)*x*(12 - x)', color: 'azul', domain: [0, 12] }],
            areas: [{ expr: '(1/4)*x*(12 - x)', from: 0, to: 12, color: 'verde' }],
            xLabel: r`t`,
            yLabel: r`c`,
            alt: 'Curva de concentración del colorante en el tiempo, en forma de colina que sube y baja; el área bajo ella está sombreada de verde.',
          }),
          caption: r`El área \verde{verde} es $\int_{0}^{T} c(t)\,\dd t$. Gasto cardiaco $= \dfrac{A}{\text{área}}$.`,
        },
      ],
    },

    auditory: {
      script:
        'La integral sirve para sumar cosas pequeñitas, y eso aparece en la economía y en el cuerpo humano. ' +
        'Primero, el excedente del consumidor. Cada comprador tiene un precio máximo que estaría dispuesto a pagar, y eso dibuja la curva de demanda. Pero todos pagan el mismo precio de mercado. A los que habrían pagado más, les sobra dinero. Ese ahorro total es el excedente: la integral de la curva de demanda menos el precio, desde cero hasta la cantidad vendida. ' +
        'Segundo, el flujo de sangre. En una arteria, la sangre va más rápido en el centro y casi quieta junto a la pared. Imagina anillos como los de un tronco cortado. La sangre que pasa por un anillo es su velocidad por su área, que es dos pi por el radio por el grosor. Sumas todos los anillos y tienes el flujo. ' +
        'Tercero, el gasto cardiaco. Se inyecta colorante y se mide cuánto pasa con el tiempo. Mientras más rápido fluye la sangre, menos área hay bajo la curva. Entonces el gasto es la cantidad inyectada dividida entre esa área.',
      mnemonic: 'Excedente: lo que estabas dispuesto a pagar menos lo que pagas. Flujo: velocidad por el área del anillo. Gasto: colorante entre área.',
      selfTalk: '¿Cómo le explicarías a alguien, sin fórmulas, por qué el gasto cardiaco es la cantidad de colorante dividida entre el área bajo la curva de concentración?',
    },

    reading: {
      text: r`**Excedente del consumidor.** Si $p(x)$ es la función de demanda (precio por unidad cuando se demandan $x$ unidades), $X$ es la cantidad vendida y $P = p(X)$ es el precio de mercado, el excedente del consumidor es

$$CS = \int_{0}^{X} \left[p(x) - P\right]\dd x = \int_{0}^{X} p(x)\,\dd x - P\,X.$$

**Flujo sanguíneo (flujo laminar).** En una arteria de radio $R$, la velocidad de la sangre a la distancia $r$ del eje es $v(r)$. El flujo (volumen por unidad de tiempo) es

$$F = \int_{0}^{R} 2\pi\,r\,v(r)\,\dd r.$$

Con la ley de Poiseuille, $v(r) = \dfrac{P}{4\eta l}\left(R^{2} - r^{2}\right)$ ($P$ diferencia de presión, $\eta$ viscosidad, $l$ longitud) y entonces $F = \dfrac{\pi P R^{4}}{8\eta l}$: el flujo es proporcional a $R^{4}$.

**Gasto cardiaco (método de dilución).** Si se inyectan $A$ unidades de colorante y su concentración en la arteria es $c(t)$ en $0 \le t \le T$, el gasto cardiaco es

$$F = \frac{A}{\int_{0}^{T} c(t)\,\dd t}.$$

**Procedimiento.**

1. Identifica qué se suma (diferencias de precio, anillos, concentración en el tiempo).
2. Plantea la integral con sus límites y unidades.
3. Integra, evalúa y, si hace falta, convierte unidades (segundos a minutos).

**Notas.**

- El excedente del consumidor es positivo si la demanda es decreciente; es el área entre la curva de demanda y la recta $y = P$.
- Una arteria que se estrecha a la mitad de su radio deja pasar solo $\left(\frac{1}{2}\right)^{4} = \frac{1}{16}$ del flujo.
- El gasto cardiaco típico de un adulto en reposo está entre 4 y 8 litros por minuto.`,
      terms: [
        { term: 'Excedente del consumidor', def: r`Ahorro total de los compradores: $\int_{0}^{X}\left[p(x) - P\right]\dd x$.` },
        { term: 'Flujo laminar', def: r`Movimiento de un fluido en capas cilíndricas, con velocidad $v(r)$ máxima en el eje y cero en la pared.` },
        { term: 'Gasto cardiaco', def: r`Volumen de sangre que bombea el corazón por unidad de tiempo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el precio de mercado $p$ en la curva de demanda $y = 20 - b\,x$ y mira cómo cambia la región del excedente. **Predice** antes de mover: si el precio sube, ¿el excedente crece o disminuye? ¿Y el gasto total $P\cdot X$, siempre sube? Haz esto: 1) con $b = 2$, anota $CS$ y el gasto para $p = 4$, $p = 10$ y $p = 16$; 2) encuentra el precio donde el gasto es máximo; 3) cambia $b$ y comprueba que $CS = \frac{(20 - p)^{2}}{2b}$.`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: 2, max: 18, step: 1, value: 8 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [0, 22],
          y: [0, 22],
          fns: [{ expr: '20 - b*x', color: 'azul', domain: [0, 20] }],
          areas: [
            { expr: '20 - b*x', expr2: 'p', from: 0, to: '(20 - p)/b', color: 'azul' },
            { expr: 'p', expr2: '0', from: 0, to: '(20 - p)/b', color: 'naranja' },
          ],
          hlines: [{ at: 'p', dashed: true, color: 'rojo' }],
          points: [{ x: '(20 - p)/b', y: 'p', color: 'rojo' }],
          xLabel: r`x`,
          yLabel: r`p`,
          alt: 'Recta de demanda azul con una línea horizontal roja punteada que representa el precio; el triángulo azul es el excedente del consumidor y el rectángulo naranja es el gasto.',
        }),
        readouts: [
          { label: r`Cantidad vendida $X = \dfrac{20 - p}{b}$`, expr: '(20 - p)/b', decimals: 2 },
          { label: r`Excedente $CS = \dfrac{(20 - p)^{2}}{2b}$`, expr: '(20 - p)^2/(2*b)', decimals: 2 },
          { label: r`Gasto $P\cdot X$`, expr: 'p*(20 - p)/b', decimals: 2 },
        ],
        prompt: r`El área \azul{azul} es el excedente y el rectángulo \naranja{naranja} es el gasto. Mueve el precio $p$ y observa cómo se reparten.`,
      },
    },

    formulas: [
      r`CS = \int_{0}^{X} \left[p(x) - P\right]\dd x, \quad P = p(X)`,
      r`F = \int_{0}^{R} 2\pi\,r\,v(r)\,\dd r`,
      r`F = \frac{\pi P R^{4}}{8\eta l}`,
      r`\text{Gasto} = \frac{A}{\int_{0}^{T} c(t)\,\dd t}`,
    ],

    mistakes: [
      {
        wrong: r`$CS = \int_{0}^{X} p(x)\,\dd x$`,
        right: r`$CS = \int_{0}^{X} \left[p(x) - P\right]\dd x$`,
        why: r`Esa integral es lo máximo que los compradores pagarían en total. El excedente es lo que se ahorran: hay que restar lo que realmente gastan, $P\cdot X$.`,
      },
      {
        wrong: r`$F = \int_{0}^{R} v(r)\,\dd r$`,
        right: r`$F = \int_{0}^{R} 2\pi\,r\,v(r)\,\dd r$`,
        why: r`El flujo es un volumen por segundo: la velocidad (longitud por segundo) debe multiplicar un **área**. El anillo a distancia $r$ tiene área $2\pi r\,\dd r$.`,
      },
      {
        wrong: r`Gasto cardiaco $= A\cdot\int_{0}^{T} c(t)\,\dd t$`,
        right: r`Gasto cardiaco $= \dfrac{A}{\int_{0}^{T} c(t)\,\dd t}$`,
        why: r`Si el colorante se queda más tiempo (área grande), la sangre fluye más lento, así que el gasto es **menor**. Dividir captura esa relación; revisa también la unidad (segundos o minutos).`,
      },
    ],

    realWorld: r`Las empresas usan el excedente del consumidor para fijar precios y evaluar el efecto de impuestos; los médicos usan el flujo laminar para entender cómo un estrechamiento en una arteria reduce el riego, y el gasto cardiaco se mide con colorantes o con sondas térmicas en pacientes de cuidados intensivos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const opts: Variant[] = level === 1 ? ['excedente-cantidad', 'excedente-precio', 'gasto-cardiaco'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(opts);
    switch (v) {
      case 'excedente-precio':
        return excedente(rng, level, 'precio');
      case 'flujo-sanguineo':
        return flujo(rng, level);
      case 'gasto-cardiaco':
        return gastoCardiaco(rng, level);
      default:
        return excedente(rng, level, 'cantidad');
    }
  },
});
