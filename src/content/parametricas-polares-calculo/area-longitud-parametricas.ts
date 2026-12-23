/**
 * Área bajo una curva paramétrica (A = ∫ y x' dt) y longitud de arco (L = ∫ √(x'² + y'²) dt).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { fitWindow, linspace } from './_parametricas-polares-calculo';

const VARIANTS = ['area-polinomial', 'area-trigonometrica', 'longitud-polinomial', 'longitud-trigonometrica'] as const;
type Variant = (typeof VARIANTS)[number];

const T = 't';
const tl = (p: Poly): string => p.toLatex(T);
const te = (p: Poly): string => p.toExpr(T);

/** Ventana y figura de una curva paramétrica (con funciones de JS para muestrear). */
function paramFigure(
  xs: string,
  ys: string,
  fx: (t: number) => number,
  fy: (t: number) => number,
  t1: number,
  t2: number,
  alt: string,
  extra: { includeAxes?: boolean; verticals?: boolean } = {},
): GraphSpec {
  const ts = linspace(t1, t2, 200);
  const px = ts.map(fx);
  const py = ts.map(fy);
  const X = [...px];
  const Y = [...py];
  if (extra.includeAxes) {
    X.push(0);
    Y.push(0);
  }
  const w = fitWindow(X, Y, { minSpan: 4 });
  const x1 = fx(t1);
  const x2 = fx(t2);
  const y1 = fy(t1);
  const y2 = fy(t2);
  return graph({
    x: w.x,
    y: w.y,
    parametric: [{ x: xs, y: ys, t: [t1, t2], color: 'azul' }],
    segments: extra.verticals
      ? [
          { from: [x1, 0], to: [x1, y1], color: 'gris', dashed: true },
          { from: [x2, 0], to: [x2, y2], color: 'gris', dashed: true },
        ]
      : undefined,
    points: [
      { x: x1, y: y1, color: 'rojo' },
      { x: x2, y: y2, color: 'rojo' },
    ],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: área con funciones polinómicas                                 */
/* -------------------------------------------------------------------------- */

function areaPoly(rng: Rng, level: Level): Problem {
  let x = Poly.of(1, 0, 0);
  let y = Poly.of(1, 0);
  let t1 = 0;
  let t2 = 1;
  let A = Frac.of(1);
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      x = Poly.of(rng.int(1, 3), 0, 0);
      y = Poly.of(rng.int(1, 3), rng.int(1, 4));
      t1 = 0;
      t2 = rng.int(1, 3);
    } else if (level === 2) {
      x = Poly.of(rng.int(1, 3), rng.int(1, 4), 0);
      y = Poly.of(rng.int(1, 2), rng.int(0, 3), rng.int(1, 4));
      t1 = 0;
      t2 = rng.int(1, 3);
    } else {
      x = Poly.of(rng.int(1, 2), 0, rng.int(1, 3), 0);
      y = Poly.of(rng.int(1, 3), 0, rng.int(1, 4));
      t1 = rng.int(0, 1);
      t2 = rng.int(2, 3);
    }
    const F = y.mul(x.deriv()).integ();
    A = F.eval(t2).sub(F.eval(t1));
    if (A.n > 3000 || A.d > 30) continue;
    break;
  }
  const dx = x.deriv();
  const integrand = y.mul(dx);
  const F = integrand.integ();
  const Ft2 = F.eval(t2);
  const Ft1 = F.eval(t1);
  const fig = paramFigure(
    te(x),
    te(y),
    (t) => x.evalNum(t),
    (t) => y.evalNum(t),
    t1,
    t2,
    'Curva azul que sube de izquierda a derecha entre dos puntos rojos. Desde cada punto, una recta vertical punteada baja hasta el eje horizontal; la región está entre la curva, el eje horizontal y esas dos rectas.',
    { includeAxes: true, verticals: true },
  );
  return {
    variant: 'area-polinomial',
    statement: r`Una curva está dada por $x = ${tl(x)}$, $y = ${tl(y)}$, con $${t1} \le t \le ${t2}$. Calcula el área de la región limitada por la curva, el eje $x$ y las rectas verticales que pasan por los extremos de la curva. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: fig,
    answer: ans.frac(A),
    oracle: { kind: 'integral', f: `(${te(y)})*(${te(dx)})`, var: 't', a: t1, b: t2 },
    seconds: level === 1 ? 100 : 150,
    hints: [
      r`Como $dx = x'(t)\,dt$, el área $\int y\,dx$ se convierte en $\int_{${t1}}^{${t2}} y(t)\,x'(t)\,dt$.`,
      r`Deriva $x(t)$, multiplica por $y(t)$, desarrolla el producto y encuentra la antiderivada término por término.`,
    ],
    solution: [
      step(
        r`El área bajo una curva es $\int y\,dx$. Como $x$ depende de $t$ (y crece con $t$), se sustituye $dx = x'(t)\,dt$ y se integra respecto a $t$ entre los valores de $t$ de los extremos.`,
        r`A = \int_{${t1}}^{${t2}} y(t)\,x'(t)\,dt`,
      ),
      step(r`Deriva $x(t)$.`, r`x'(t) = ${tl(dx)}`),
      step(r`Multiplica por $y(t)$ y desarrolla para obtener el integrando.`, r`y(t)\,x'(t) = \left(${tl(y)}\right)\left(${tl(dx)}\right) = ${tl(integrand)}`, {
        prompt: r`¿Cuánto vale el integrando $y(t)\,x'(t)$ en $t = ${t2}$?`,
        answer: ans.num(integrand.eval(t2).toNumber()),
      }),
      step(
        r`Integra y evalúa entre $t = ${t1}$ y $t = ${t2}$ (teorema fundamental del cálculo).`,
        t1 === 0
          ? r`A = \left[${tl(F)}\right]_{0}^{${t2}} = ${fmt.num(Ft2)}`
          : r`A = \left[${tl(F)}\right]_{${t1}}^{${t2}} = ${fmt.num(Ft2)} - ${fmt.paren(Ft1)} = ${fmt.num(A)}`,
        { prompt: r`¿Cuánto vale la antiderivada en $t = ${t2}$ (sin restar nada todavía)?`, answer: ans.frac(Ft2) },
      ),
      step(r`El área es $${fmt.num(A)}$ unidades cuadradas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: área con funciones trigonométricas                             */
/* -------------------------------------------------------------------------- */

function areaTrig(rng: Rng, level: Level): Problem {
  if (level === 3) return areaCicloide(rng);
  return areaSemielipse(rng, level);
}

/** Mitad superior de una elipse x = a sen t, y = b cos t, −π/2 ≤ t ≤ π/2. */
function areaSemielipse(rng: Rng, level: Level): Problem {
  const a = level === 1 ? rng.int(1, 4) : rng.int(2, 6);
  let b = level === 1 ? a : rng.int(1, 6);
  if (level === 2 && b === a) b = a + 1;
  const A = Frac.of(a * b, 2);
  const fig = paramFigure(
    `${a}*sin(t)`,
    `${b}*cos(t)`,
    (t) => a * Math.sin(t),
    (t) => b * Math.cos(t),
    -Math.PI / 2,
    Math.PI / 2,
    'Arco azul en forma de mitad superior de una elipse que va del punto más a la izquierda al punto más a la derecha sobre el eje horizontal. La región bajo el arco, sobre el eje, es la que se pide.',
    { includeAxes: true, verticals: true },
  );
  const xs = fmt.coef(a, String.raw`\sen t`);
  const ys = fmt.coef(b, String.raw`\cos t`);
  const cx = fmt.coef(a, String.raw`\cos t`);
  const prod = a * b;
  return {
    variant: 'area-trigonometrica',
    statement: r`Una curva está dada por $x = ${xs}$, $y = ${ys}$, con $-\dfrac{\pi}{2} \le t \le \dfrac{\pi}{2}$. Calcula el área de la región entre la curva y el eje $x$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(A, 'pi')),
    oracle: { kind: 'integral', f: `(${b}*cos(t))*(${a}*cos(t))`, var: 't', a: '-pi/2', b: 'pi/2' },
    seconds: 150,
    hints: [
      r`$A = \int y\,x'(t)\,dt$ entre los valores de $t$ de los extremos. Aquí $x' = ${cx}$.`,
      r`Te quedará $\cos^{2} t$: usa $\cos^{2} t = \dfrac{1 + \cos 2t}{2}$ para integrar.`,
    ],
    solution: [
      step(
        r`Como $x'(t) = ${cx} \ge 0$ en el intervalo, la curva se recorre de izquierda a derecha y el área es $\int y\,x'(t)\,dt$.`,
        r`A = \int_{-\pi/2}^{\pi/2} y\,x'\,dt`,
      ),
      step(r`Sustituye $y$ y $x'$ y simplifica el integrando.`, r`A = \int_{-\pi/2}^{\pi/2} ${fmt.coef(b, String.raw`\cos t`)}\cdot ${cx}\,dt = ${prod === 1 ? '' : prod}\int_{-\pi/2}^{\pi/2} \cos^{2} t\,dt`, {
        prompt: r`¿Cuál es el factor constante que queda fuera de la integral de $\cos^{2} t$?`,
        answer: ans.num(prod),
      }),
      step(
        r`Reduce la potencia con la identidad $\cos^{2} t = \frac{1 + \cos 2t}{2}$ e integra.`,
        r`\int_{-\pi/2}^{\pi/2} \cos^{2} t\,dt = \left[\frac{t}{2} + \frac{\sen 2t}{4}\right]_{-\pi/2}^{\pi/2} = \frac{\pi}{2}`,
      ),
      step(r`Multiplica por el factor constante.`, r`A = ${prod === 1 ? '' : `${prod}\\cdot `}\frac{\pi}{2} = ${fmt.terms([[A, String.raw`\pi`]])}`),
    ],
  };
}

/** Un arco de la cicloide: A = 3πa². */
function areaCicloide(rng: Rng): Problem {
  const a = rng.int(2, 4);
  const a2 = a * a;
  const fig = paramFigure(
    `${a}*(t - sin(t))`,
    `${a}*(1 - cos(t))`,
    (t) => a * (t - Math.sin(t)),
    (t) => a * (1 - Math.cos(t)),
    0,
    2 * Math.PI,
    'Un arco de cicloide: una curva azul que sube desde el origen, alcanza su punto más alto a la mitad y vuelve a bajar hasta el eje horizontal. La región bajo el arco es la que se pide.',
    { includeAxes: true },
  );
  const ca = a === 1 ? '' : `${a}`;
  return {
    variant: 'area-trigonometrica',
    statement: r`Un arco de la cicloide está dado por $x = ${ca}(t - \sen t)$, $y = ${ca}(1 - \cos t)$, con $0 \le t \le 2\pi$. Calcula el área de la región bajo ese arco (entre la curva y el eje $x$). Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(a2 * 3, 'pi')),
    oracle: { kind: 'integral', f: `(${a}*(1-cos(t)))*(${a}*(1-cos(t)))`, var: 't', a: 0, b: '2pi' },
    seconds: 200,
    hints: [
      r`$A = \int y\,x'(t)\,dt$ con $x'(t) = ${ca}(1 - \cos t)$, así que el integrando es el cuadrado de $${ca}(1 - \cos t)$.`,
      r`Desarrolla $(1 - \cos t)^{2} = 1 - 2\cos t + \cos^{2} t$ y reduce $\cos^{2} t = \frac{1 + \cos 2t}{2}$ antes de integrar.`,
    ],
    solution: [
      step(r`Deriva $x$ respecto a $t$.`, r`x'(t) = ${ca}(1 - \cos t)`),
      step(
        r`Como $x' \ge 0$, el área es $\int y\,x'\,dt$. Sustituye $y$ y $x'$.`,
        r`A = \int_{0}^{2\pi} ${ca}(1 - \cos t)\cdot ${ca}(1 - \cos t)\,dt = ${a2 === 1 ? '' : a2}\int_{0}^{2\pi} (1 - \cos t)^{2}\,dt`,
        { prompt: r`¿Qué factor constante queda delante de la integral?`, answer: ans.num(a2) },
      ),
      step(
        r`Desarrolla el cuadrado y reduce $\cos^{2} t$ para poder integrar.`,
        r`(1 - \cos t)^{2} = 1 - 2\cos t + \frac{1 + \cos 2t}{2} = \frac{3}{2} - 2\cos t + \frac{\cos 2t}{2}`,
      ),
      step(
        r`Integra en $[0, 2\pi]$: los términos con seno valen $0$ en los dos extremos, y solo sobrevive la constante.`,
        r`\int_{0}^{2\pi} (1 - \cos t)^{2}\,dt = \left[\frac{3t}{2} - 2\sen t + \frac{\sen 2t}{4}\right]_{0}^{2\pi} = 3\pi`,
      ),
      step(r`Multiplica por el factor constante.`, r`A = ${a2 === 1 ? '' : `${a2}\\cdot `}3\pi = ${fmt.terms([[3 * a2, String.raw`\pi`]])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: longitud con funciones polinómicas                             */
/* -------------------------------------------------------------------------- */

/** Curvas x = a t², y = b t³ con x'² + y'² = t²(4a² + 9b²t²) y 4a² + 9b²T² cuadrado perfecto. */
const POWER: { a: number; b: number; T: number; c: number }[] = [];
for (let a = 1; a <= 6; a++) {
  for (let b = 1; b <= 2; b++) {
    for (let T = 1; T <= 6; T++) {
      const s = 4 * a * a + 9 * b * b * T * T;
      const c = Math.round(Math.sqrt(s));
      if (c * c === s) POWER.push({ a, b, T, c });
    }
  }
}
const PYTH: [number, number][] = [[3, 4], [4, 3], [5, 12], [12, 5], [6, 8], [8, 6]];

function longitudPoly(rng: Rng, level: Level): Problem {
  if (level === 1) return longitudRecta(rng);
  if (level === 3 && rng.bool(0.65)) return longitudCubica(rng);
  return longitudPotencias(rng);
}

/** Segmento de recta: la rapidez es constante. */
function longitudRecta(rng: Rng): Problem {
  const [p0, q0] = rng.pick(PYTH);
  const p = p0 * rng.sign();
  const q = q0 * rng.sign();
  const c = Math.round(Math.hypot(p0, q0));
  const t1 = rng.int(-2, 1);
  const t2 = t1 + rng.int(2, 4);
  const x = Poly.of(p, rng.int(-4, 4));
  const y = Poly.of(q, rng.int(-4, 4));
  const L = c * (t2 - t1);
  const fig = paramFigure(te(x), te(y), (t) => x.evalNum(t), (t) => y.evalNum(t), t1, t2, 'Segmento de recta azul entre dos puntos rojos.');
  return {
    variant: 'longitud-polinomial',
    statement: r`Una curva está dada por $x = ${tl(x)}$, $y = ${tl(y)}$, con $${t1} \le t \le ${t2}$. Calcula su longitud.`,
    figure: fig,
    answer: ans.num(L),
    oracle: { kind: 'integral', f: `sqrt((${te(x.deriv())})^2 + (${te(y.deriv())})^2)`, var: 't', a: t1, b: t2 },
    seconds: 80,
    hints: [
      r`La longitud de una curva paramétrica es $L = \int_a^b \sqrt{\left(\frac{dx}{dt}\right)^{2} + \left(\frac{dy}{dt}\right)^{2}}\,dt$.`,
      r`Aquí las dos derivadas son constantes, así que el integrando también lo es.`,
    ],
    solution: [
      step(r`Escribe la fórmula de longitud de arco para una curva paramétrica.`, r`L = \int_{${t1}}^{${t2}} \sqrt{\left(\frac{dx}{dt}\right)^{2} + \left(\frac{dy}{dt}\right)^{2}}\,dt`),
      step(r`Deriva las dos coordenadas.`, r`\frac{dx}{dt} = ${p}, \qquad \frac{dy}{dt} = ${q}`),
      step(r`Calcula el integrando: la rapidez es constante.`, r`\sqrt{${fmt.paren(p)}^{2} + ${fmt.paren(q)}^{2}} = \sqrt{${p * p + q * q}} = ${c}`, {
        prompt: r`¿Cuánto vale la rapidez $\sqrt{(dx/dt)^{2} + (dy/dt)^{2}}$?`,
        answer: ans.num(c),
      }),
      step(r`Integra una constante: es la constante por la longitud del intervalo.`, r`L = \int_{${t1}}^{${t2}} ${c}\,dt = ${c}\cdot (${t2} - ${fmt.paren(t1)}) = ${L}`),
    ],
  };
}

/** x = a t², y = b t³ en [0, T]. */
function longitudPotencias(rng: Rng): Problem {
  const { a, b, T: T2, c } = rng.pick(POWER);
  const p = 2 * a;
  const L = Frac.of(c ** 3 - p ** 3, 27 * b * b);
  const x = Poly.of(a, 0, 0);
  const y = Poly.of(b, 0, 0, 0);
  const fig = paramFigure(te(x), te(y), (t) => x.evalNum(t), (t) => y.evalNum(t), 0, T2, 'Curva azul que sale del origen y se curva hacia arriba, con un punto rojo en cada extremo.');
  const in2 = 4 * a * a;
  const k = 9 * b * b;
  const kPart = k === 9 ? '9' : String(k);
  return {
    variant: 'longitud-polinomial',
    statement: r`Calcula la longitud de la curva $x = ${tl(x)}$, $y = ${tl(y)}$, con $0 \le t \le ${T2}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: fig,
    answer: ans.frac(L),
    oracle: { kind: 'integral', f: `sqrt((${te(x.deriv())})^2 + (${te(y.deriv())})^2)`, var: 't', a: 0, b: T2 },
    seconds: 200,
    calc: true,
    hints: [
      r`$L = \int_0^{${T2}} \sqrt{(x')^{2} + (y')^{2}}\,dt$. Saca $t^{2}$ de la raíz: como $t \ge 0$, $\sqrt{t^{2}} = t$.`,
      r`Queda $\int t\sqrt{${in2} + ${kPart}t^{2}}\,dt$: haz $u = ${in2} + ${kPart}t^{2}$.`,
    ],
    solution: [
      step(r`Deriva las dos coordenadas.`, r`x' = ${tl(x.deriv())}, \qquad y' = ${tl(y.deriv())}`),
      step(
        r`Calcula $(x')^{2} + (y')^{2}$ y saca $t^{2}$ como factor común: así la raíz de lo que queda se puede integrar.`,
        r`(x')^{2} + (y')^{2} = ${in2}t^{2} + ${k}t^{4} = t^{2}\left(${in2} + ${k}t^{2}\right)`,
      ),
      step(r`Como $t \ge 0$, $\sqrt{t^{2}} = t$. Plantea la integral.`, r`L = \int_0^{${T2}} t\sqrt{${in2} + ${k}t^{2}}\,dt`),
      step(
        r`Sustituye $u = ${in2} + ${k}t^{2}$, de modo que $du = ${2 * k}t\,dt$. Los límites pasan a $u(0) = ${in2}$ y $u(${T2}) = ${in2 + k * T2 * T2}$.`,
        r`L = \frac{1}{${2 * k}}\int_{${in2}}^{${in2 + k * T2 * T2}} \sqrt{u}\,du = \frac{1}{${2 * k}}\cdot\frac{2}{3}\left[u^{3/2}\right]_{${in2}}^{${in2 + k * T2 * T2}}`,
        { prompt: r`¿Cuánto vale $\sqrt{${in2 + k * T2 * T2}}$?`, answer: ans.num(c) },
      ),
      step(
        r`Evalúa: $\sqrt{${in2}} = ${p}$ y $\sqrt{${in2 + k * T2 * T2}} = ${c}$.`,
        r`L = \frac{${c}^{3} - ${p}^{3}}{${27 * b * b}} = \frac{${c ** 3} - ${p ** 3}}{${27 * b * b}} = ${fmt.num(L)}`,
      ),
    ],
  };
}

/** x = q(t³ − 3t), y = 3q t²: la rapidez es 3q(t² + 1). */
function longitudCubica(rng: Rng): Problem {
  const q = rng.int(1, 3);
  const t1 = rng.int(-3, 1);
  const t2 = t1 + rng.int(2, 4);
  const x = Poly.of(q, 0, -3 * q, 0);
  const y = Poly.of(3 * q, 0, 0);
  const F = Poly.of(q, 0, 3 * q, 0); // antiderivada de 3q(t²+1)
  const L = F.eval(t2).sub(F.eval(t1));
  const fig = paramFigure(te(x), te(y), (t) => x.evalNum(t), (t) => y.evalNum(t), t1, t2, 'Curva azul con un lazo, con un punto rojo en cada extremo.');
  const qs = q === 1 ? '' : String(q);
  return {
    variant: 'longitud-polinomial',
    statement: r`Calcula la longitud de la curva $x = ${tl(x)}$, $y = ${tl(y)}$, con $${t1} \le t \le ${t2}$.`,
    figure: fig,
    answer: ans.num(L.toNumber()),
    oracle: { kind: 'integral', f: `sqrt((${te(x.deriv())})^2 + (${te(y.deriv())})^2)`, var: 't', a: t1, b: t2 },
    seconds: 220,
    calc: true,
    hints: [
      r`Deriva, eleva al cuadrado y suma. Verás que $(x')^{2} + (y')^{2}$ es el cuadrado de un polinomio sencillo: factoriza antes de sacar la raíz.`,
      r`$(t^{2} - 1)^{2} + 4t^{2} = (t^{2} + 1)^{2}$.`,
    ],
    solution: [
      step(r`Deriva las dos coordenadas.`, r`x' = ${tl(x.deriv())} = ${3 * q}(t^{2} - 1), \qquad y' = ${6 * q}t`),
      step(
        r`Eleva al cuadrado, suma y factoriza: sale un cuadrado perfecto.`,
        r`(x')^{2} + (y')^{2} = ${9 * q * q}\left[(t^{2} - 1)^{2} + 4t^{2}\right] = ${9 * q * q}(t^{2} + 1)^{2}`,
        { prompt: r`¿Cuánto vale $\sqrt{(x')^{2} + (y')^{2}}$ en $t = 0$?`, answer: ans.num(3 * q) },
      ),
      step(r`La raíz se simplifica sin valor absoluto, porque $t^{2} + 1 > 0$ siempre.`, r`\sqrt{(x')^{2} + (y')^{2}} = ${3 * q}(t^{2} + 1)`),
      step(
        r`Integra entre $t = ${t1}$ y $t = ${t2}$.`,
        r`L = \int_{${t1}}^{${t2}} ${3 * q}(t^{2} + 1)\,dt = \left[${qs}t^{3} + ${3 * q}t\right]_{${t1}}^{${t2}} = ${fmt.num(F.eval(t2))} - ${fmt.paren(F.eval(t1))} = ${fmt.num(L)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: longitud con funciones trigonométricas                         */
/* -------------------------------------------------------------------------- */

function longitudTrig(rng: Rng, level: Level): Problem {
  const options = level === 1 ? ['cicloide'] : level === 2 ? ['cicloide', 'astroide'] : ['cicloide', 'astroide', 'espiral'];
  switch (rng.pick(options)) {
    case 'astroide':
      return longitudAstroide(rng);
    case 'espiral':
      return longitudEspiral(rng);
    default:
      return longitudCicloide(rng);
  }
}

function longitudCicloide(rng: Rng): Problem {
  const a = rng.int(2, 5);
  const full = rng.bool();
  const end = full ? 2 * Math.PI : Math.PI;
  const L = full ? 8 * a : 4 * a;
  const ca = a === 1 ? '' : `${a}`;
  const fig = paramFigure(
    `${a}*(t - sin(t))`,
    `${a}*(1 - cos(t))`,
    (t) => a * (t - Math.sin(t)),
    (t) => a * (1 - Math.cos(t)),
    0,
    end,
    full ? 'Un arco completo de cicloide, de punto rojo a punto rojo.' : 'La primera mitad de un arco de cicloide, que sube desde el origen hasta el punto más alto.',
  );
  return {
    variant: 'longitud-trigonometrica',
    statement: r`Calcula la longitud de la curva $x = ${ca}(t - \sen t)$, $y = ${ca}(1 - \cos t)$, con $0 \le t \le ${full ? String.raw`2\pi` : String.raw`\pi`}$.`,
    figure: fig,
    answer: ans.num(L),
    oracle: { kind: 'integral', f: `sqrt((${a}*(1-cos(t)))^2 + (${a}*sin(t))^2)`, var: 't', a: 0, b: full ? '2pi' : 'pi' },
    seconds: 200,
    hints: [
      r`Deriva: $x' = ${ca}(1 - \cos t)$ y $y' = ${ca}\sen t$. Al sumar los cuadrados aparece $2 - 2\cos t$.`,
      r`Usa $1 - \cos t = 2\sen^{2}\dfrac{t}{2}$ para que la raíz quede como $2\left|\sen\dfrac{t}{2}\right|$, y recuerda que en $[0, 2\pi]$ ese seno es no negativo.`,
    ],
    solution: [
      step(r`Deriva las dos coordenadas.`, r`x' = ${ca}(1 - \cos t), \qquad y' = ${ca}\sen t`),
      step(
        r`Suma los cuadrados y usa $\sen^{2} t + \cos^{2} t = 1$.`,
        r`(x')^{2} + (y')^{2} = ${a * a === 1 ? '' : a * a}\left[(1 - \cos t)^{2} + \sen^{2} t\right] = ${a * a === 1 ? '' : a * a}(2 - 2\cos t)`,
      ),
      step(
        r`Con $1 - \cos t = 2\sen^{2}\frac{t}{2}$ el radicando es un cuadrado perfecto. Como $\sen\frac{t}{2} \ge 0$ para $0 \le t \le 2\pi$, no hace falta valor absoluto.`,
        r`\sqrt{(x')^{2} + (y')^{2}} = ${a === 1 ? '' : a}\sqrt{4\sen^{2}\tfrac{t}{2}} = ${2 * a}\sen\frac{t}{2}`,
        { prompt: r`¿Cuánto vale el coeficiente que multiplica a $\sen\frac{t}{2}$?`, answer: ans.num(2 * a) },
      ),
      step(
        r`Integra (la antiderivada de $\sen\frac{t}{2}$ es $-2\cos\frac{t}{2}$).`,
        r`L = \int_{0}^{${full ? String.raw`2\pi` : String.raw`\pi`}} ${2 * a}\sen\frac{t}{2}\,dt = \left[-${4 * a}\cos\frac{t}{2}\right]_{0}^{${full ? String.raw`2\pi` : String.raw`\pi`}} = ${full ? r`${4 * a} + ${4 * a}` : r`0 + ${4 * a}`} = ${L}`,
      ),
    ],
  };
}

function longitudAstroide(rng: Rng): Problem {
  const a = rng.int(1, 6);
  const L = Frac.of(3 * a, 2);
  const ca = a === 1 ? '' : `${a}`;
  const fig = paramFigure(
    `${a}*cos(t)^3`,
    `${a}*sin(t)^3`,
    (t) => a * Math.cos(t) ** 3,
    (t) => a * Math.sin(t) ** 3,
    0,
    Math.PI / 2,
    'Arco azul que baja en forma curva, hundido hacia el origen, desde un punto rojo sobre el eje vertical hasta otro punto rojo sobre el eje horizontal.',
  );
  return {
    variant: 'longitud-trigonometrica',
    statement: r`Calcula la longitud de la curva $x = ${ca}\cos^{3} t$, $y = ${ca}\sen^{3} t$, con $0 \le t \le \dfrac{\pi}{2}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: fig,
    answer: ans.frac(L),
    oracle: { kind: 'integral', f: `sqrt((${3 * a}*cos(t)^2*sin(t))^2 + (${3 * a}*sin(t)^2*cos(t))^2)`, var: 't', a: 0, b: 'pi/2' },
    seconds: 200,
    hints: [
      r`Deriva con la regla de la cadena: $x' = -${3 * a}\cos^{2} t\,\sen t$ y $y' = ${3 * a}\sen^{2} t\,\cos t$. Factoriza lo común al sumar los cuadrados.`,
      r`Entre $0$ y $\frac{\pi}{2}$ el seno y el coseno son no negativos, así que $\sqrt{\sen^{2} t\cos^{2} t} = \sen t\cos t$.`,
    ],
    solution: [
      step(r`Deriva con la regla de la cadena.`, r`x' = -${3 * a}\cos^{2} t\,\sen t, \qquad y' = ${3 * a}\sen^{2} t\,\cos t`),
      step(
        r`Suma los cuadrados y saca el factor común $\sen^{2} t\cos^{2} t$; lo que queda vale $1$.`,
        r`(x')^{2} + (y')^{2} = ${9 * a * a}\sen^{2} t\cos^{2} t\left(\cos^{2} t + \sen^{2} t\right) = ${9 * a * a}\sen^{2} t\cos^{2} t`,
      ),
      step(
        r`Saca la raíz. En $\left[0, \frac{\pi}{2}\right]$ seno y coseno no son negativos, así que no hace falta valor absoluto.`,
        r`\sqrt{(x')^{2} + (y')^{2}} = ${3 * a}\sen t\cos t`,
        { prompt: r`¿Qué coeficiente multiplica a $\sen t\cos t$ en el integrando?`, answer: ans.num(3 * a) },
      ),
      step(
        r`Integra con $u = \sen t$ (así $du = \cos t\,dt$).`,
        r`L = ${3 * a}\int_{0}^{\pi/2} \sen t\cos t\,dt = ${3 * a}\left[\frac{\sen^{2} t}{2}\right]_{0}^{\pi/2} = ${3 * a}\cdot\frac{1}{2} = ${fmt.num(L)}`,
      ),
    ],
  };
}

function longitudEspiral(rng: Rng): Problem {
  const b = rng.int(1, 2);
  const fig = paramFigure(
    'e^t*cos(t)',
    'e^t*sin(t)',
    (t) => Math.exp(t) * Math.cos(t),
    (t) => Math.exp(t) * Math.sin(t),
    0,
    b,
    'Arco azul de una espiral que sale del punto uno coma cero y gira en sentido contrario a las manecillas del reloj alejándose del origen.',
  );
  const eb = b === 1 ? 'e' : 'e^{2}';
  const exb = b === 1 ? 'e' : 'e^2';
  return {
    variant: 'longitud-trigonometrica',
    statement: r`Calcula la longitud de la espiral $x = e^{t}\cos t$, $y = e^{t}\sen t$, con $0 \le t \le ${b}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(`sqrt(2)*(${exb} - 1)`),
    oracle: { kind: 'integral', f: 'sqrt((e^t*(cos(t)-sin(t)))^2 + (e^t*(sin(t)+cos(t)))^2)', var: 't', a: 0, b },
    seconds: 220,
    calc: true,
    hints: [
      r`Deriva con la regla del producto: $x' = e^{t}(\cos t - \sen t)$ y $y' = e^{t}(\sen t + \cos t)$.`,
      r`Al elevar al cuadrado y sumar, los términos con $\sen t\cos t$ se cancelan y queda $2e^{2t}$.`,
    ],
    solution: [
      step(r`Deriva con la regla del producto.`, r`x' = e^{t}(\cos t - \sen t), \qquad y' = e^{t}(\sen t + \cos t)`),
      step(
        r`Eleva al cuadrado y suma: los productos cruzados se cancelan y $\sen^{2} t + \cos^{2} t = 1$.`,
        r`(x')^{2} + (y')^{2} = e^{2t}\left[(\cos t - \sen t)^{2} + (\cos t + \sen t)^{2}\right] = 2e^{2t}`,
        { prompt: r`¿Cuánto vale $(\cos t - \sen t)^{2} + (\cos t + \sen t)^{2}$?`, answer: ans.num(2) },
      ),
      step(r`Saca la raíz ($e^{t} > 0$).`, r`\sqrt{(x')^{2} + (y')^{2}} = \sqrt{2}\,e^{t}`),
      step(r`Integra.`, r`L = \int_{0}^{${b}} \sqrt{2}\,e^{t}\,dt = \sqrt{2}\left[e^{t}\right]_{0}^{${b}} = \sqrt{2}\left(${eb} - 1\right)`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'parametricas-polares-calculo/area-longitud-parametricas',

  lesson: {
    intro: r`Con una curva paramétrica no tienes $y$ como función de $x$, pero sí puedes integrar respecto a $t$. El área bajo la curva es $\int y\,dx$ con $dx = x'(t)\,dt$, y la longitud es la suma de pequeños tramos rectos: $\int \sqrt{(x')^{2} + (y')^{2}}\,dt$. En ambos casos, tú decides los límites con los valores de $t$, no de $x$.`,

    visual: {
      text: r`**Área.** En la primera figura, una tira delgada bajo la curva \azul{azul} tiene altura \verde{$y$} y ancho \naranja{$dx$}; su área es $\verde{y}\,\naranja{dx}$. Sumar todas las tiras da $\int y\,dx$, y como $\naranja{dx} = x'(t)\,dt$, la integral queda en términos de $t$.

**Longitud.** En la segunda figura, los segmentos \rojo{rojos} aproximan la curva: mientras más tramos, mejor la aproximación. Cada tramo diminuto es la hipotenusa \morado{$ds$} de un triángulo con catetos \naranja{$dx$} y \verde{$dy$} (tercera figura):

$$\morado{ds} = \sqrt{\naranja{dx}^{2} + \verde{dy}^{2}} = \sqrt{\left(\naranja{\frac{dx}{dt}}\right)^{2} + \left(\verde{\frac{dy}{dt}}\right)^{2}}\,dt.$$`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 4],
            parametric: [{ x: 't^2', y: 't + 1', t: [0, 2], color: 'azul' }],
            areas: [{ expr: 'sqrt(x) + 1', from: 0, to: 4, color: 'azul' }],
            segments: [
              { from: [1, 0], to: [1, 2], color: 'verde', label: 'y' },
              { from: [1, 0], to: [1.5, 0], color: 'naranja', label: r`dx` },
            ],
            alt: 'Región sombreada bajo una curva azul que sube de izquierda a derecha, entre el eje horizontal y las rectas verticales en cero y cuatro. Una tira vertical delgada tiene altura y, en verde, y ancho dx, en naranja.',
          }),
          caption: r`Área $= \int \verde{y}\,\naranja{dx} = \int_{0}^{2} (t + 1)\,(2t)\,dt$ para $x = t^{2}$, $y = t + 1$.`,
        },
        {
          figure: graph({
            x: [-0.5, 2.5],
            y: [-0.5, 1.5],
            parametric: [{ x: '2t^2', y: 't^3', t: [0, 1], color: 'azul' }],
            segments: [
              { from: [0, 0], to: [0.125, 0.015625], color: 'rojo' },
              { from: [0.125, 0.015625], to: [0.5, 0.125], color: 'rojo' },
              { from: [0.5, 0.125], to: [1.125, 0.421875], color: 'rojo' },
              { from: [1.125, 0.421875], to: [2, 1], color: 'rojo' },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 2, y: 1, color: 'rojo' },
            ],
            alt: 'Curva azul que sale del origen y sube cada vez más rápido hasta el punto dos coma uno. Cuatro segmentos rojos unidos por sus extremos aproximan la curva.',
          }),
          caption: r`Cuatro tramos rectos aproximan la curva; con infinitos tramos, la suma de sus longitudes es la longitud exacta.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            axes: false,
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 0], color: 'naranja', label: r`dx` },
              { from: [4, 0], to: [4, 3], color: 'verde', label: r`dy` },
              { from: [0, 0], to: [4, 3], color: 'morado', label: r`ds` },
            ],
            alt: 'Triángulo rectángulo: el cateto horizontal naranja es dx, el vertical verde es dy y la hipotenusa morada es ds.',
          }),
          caption: r`Teorema de Pitágoras en lo pequeño: $\morado{ds}^{2} = \naranja{dx}^{2} + \verde{dy}^{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para el área, piensa en rebanar la región bajo la curva en tiras muy delgadas. Cada tira tiene una altura, que es la coordenada i griega, y un ancho minúsculo, que es el cambio en equis. ' +
        'Como equis depende del parámetro, ese cambio en equis es la derivada de equis respecto al parámetro por un cambio pequeño del parámetro. Así que el área es la integral de i griega por la derivada de equis, y los límites son valores del parámetro, no de equis. Cuidado: esto funciona si la curva avanza de izquierda a derecha y está arriba del eje. ' +
        'Para la longitud, imagina que recorres la curva con un coche. En cada instante tu rapidez es la raíz cuadrada de la rapidez horizontal al cuadrado más la rapidez vertical al cuadrado. Es Pitágoras. Si sumas, o sea, integras, esa rapidez a lo largo del tiempo, obtienes la distancia recorrida, que es la longitud de la curva. ' +
        'Y un consejo práctico: casi siempre, lo que está dentro de la raíz se puede escribir como un cuadrado perfecto. Búscalo.',
      mnemonic: 'Área: y por la derivada de x. Longitud: Pitágoras de las dos derivadas.',
      selfTalk: '¿Por qué los límites de integración son valores de t y no de x? ¿Y qué representa el integrando de la longitud?',
    },

    reading: {
      text: r`**Área.** Sea una curva $x = f(t)$, $y = g(t)$ con $\alpha \le t \le \beta$, derivable, que se recorre una sola vez de izquierda a derecha ($f'(t) \ge 0$) y con $g(t) \ge 0$. El área de la región entre la curva y el eje $x$ es

$$A = \int_{\alpha}^{\beta} g(t)\,f'(t)\,dt.$$

**Longitud.** Si $f'$ y $g'$ son continuas y la curva se recorre una sola vez, su longitud es

$$L = \int_{\alpha}^{\beta} \sqrt{\left(f'(t)\right)^{2} + \left(g'(t)\right)^{2}}\,dt.$$

**Procedimiento.**

1. Identifica $x(t)$, $y(t)$ y el intervalo $[\alpha, \beta]$ del parámetro.
2. Deriva: $x'(t)$ y, para la longitud, también $y'(t)$.
3. Plantea el integrando: $y\,x'$ para el área; $\sqrt{(x')^{2} + (y')^{2}}$ para la longitud.
4. Simplifica (en la longitud, suele salir un cuadrado perfecto) e integra.
5. Evalúa entre los valores de $t$ extremos.

**Notas.**

- Si $x$ **decrece** al aumentar $t$, la integral $\int y\,x'\,dt$ sale negativa: el área es su valor absoluto.
- Al sacar la raíz de un cuadrado, $\sqrt{u^{2}} = |u|$: revisa el signo de $u$ en el intervalo.
- Si la curva se recorre más de una vez, la integral de la longitud mide la distancia recorrida, no la longitud de la curva.`,
      terms: [
        { term: 'Área bajo una curva paramétrica', def: r`$A = \int_{\alpha}^{\beta} y(t)\,x'(t)\,dt$, cuando $x$ crece con $t$ y $y \ge 0$.` },
        { term: 'Longitud de arco', def: r`$L = \int_{\alpha}^{\beta} \sqrt{(x')^{2} + (y')^{2}}\,dt$: distancia recorrida al variar $t$ de $\alpha$ a $\beta$.` },
        { term: 'Rapidez', def: r`El integrando $\sqrt{(x')^{2} + (y')^{2}}$: la longitud recorrida por unidad de $t$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $t$ para trazar un arco de cicloide y mira cómo crecen la longitud recorrida y el área bajo la curva. 1) Pon $a = 1$ y $t = 2\pi \approx 6.28$: ¿cuánto vale la longitud? ¿Y el área? Compáralas con $8a$ y $3\pi a^{2}$. 2) **Predice** qué pasa con la longitud y con el área si duplicas $a$ y compruébalo: ¿cuál se multiplica por 2 y cuál por 4? 3) Busca el valor de $t$ para el que la longitud recorrida es exactamente la mitad de la total. Antes de mover, predice: ¿será $t = \pi$?`,
      explore: {
        params: [
          { name: 'k', label: r`t`, min: 0, max: 2 * Math.PI, step: Math.PI / 16, value: (3 * Math.PI) / 4 },
          { name: 'a', label: 'a', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-1, 14],
          y: [-1, 5],
          equalAspect: true,
          parametric: [{ x: 'a*(t - sin(t))', y: 'a*(1 - cos(t))', t: [0, 6.2832], color: 'azul' }],
          segments: [{ from: ['a*(k - sin(k))', 0], to: ['a*(k - sin(k))', 'a*(1 - cos(k))'], color: 'verde', dashed: true }],
          points: [{ x: 'a*(k - sin(k))', y: 'a*(1 - cos(k))', color: 'rojo' }],
          alt: 'Un arco de cicloide azul. Un punto rojo se mueve sobre él según el deslizador y una recta vertical punteada verde baja del punto hasta el eje horizontal.',
        }),
        readouts: [
          { label: r`Longitud recorrida $L = 4a\left(1 - \cos\frac{t}{2}\right)$`, expr: '4*a*(1 - cos(k/2))', decimals: 3 },
          { label: r`Área bajo el arco hasta $t$`, expr: 'a^2*(1.5*k - 2*sin(k) + sin(2*k)/4)', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} marca el valor actual de $t$. La longitud y el área se acumulan desde $0$ hasta ese valor; al llegar a $t = 2\pi$ valen $8a$ y $3\pi a^{2}$.`,
      },
    },

    formulas: [
      r`A = \int_{\alpha}^{\beta} y(t)\,x'(t)\,dt \qquad (x' \ge 0,\ y \ge 0)`,
      r`L = \int_{\alpha}^{\beta} \sqrt{\left(\frac{dx}{dt}\right)^{2} + \left(\frac{dy}{dt}\right)^{2}}\,dt`,
    ],

    mistakes: [
      {
        wrong: r`$A = \int_{\alpha}^{\beta} y(t)\,dt$`,
        right: r`$A = \int_{\alpha}^{\beta} y(t)\,x'(t)\,dt$`,
        why: r`El área es $\int y\,dx$. Si cambias la variable a $t$, no puedes dejar $dx$ sin transformar: hay que multiplicar por $x'(t)$.`,
      },
      {
        wrong: r`$L = \int \left(x' + y'\right)dt$ o $L = \sqrt{\int (x')^{2}\,dt + \int (y')^{2}\,dt}$`,
        right: r`$L = \int \sqrt{(x')^{2} + (y')^{2}}\,dt$`,
        why: r`La raíz va **dentro** de la integral, sobre la suma de cuadrados de cada instante. Es el teorema de Pitágoras aplicado a cada tramo diminuto, no a los totales.`,
      },
      {
        wrong: r`$\sqrt{(1 - \cos t)^{2} + \sen^{2} t} = (1 - \cos t) + \sen t$`,
        right: r`$\sqrt{2 - 2\cos t} = 2\sen\dfrac{t}{2}$ (para $0 \le t \le 2\pi$)`,
        why: r`La raíz de una suma no es la suma de las raíces. Primero suma los cuadrados dentro de la raíz y simplifica hasta obtener un cuadrado perfecto.`,
      },
    ],

    realWorld: r`La longitud de arco permite calcular cuánto cable, carretera o riel hace falta para una trayectoria; el área bajo una curva paramétrica aparece, por ejemplo, al medir el área bajo un arco de cicloide, la curva que describe un punto de una rueda que rueda.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'area-trigonometrica':
        return areaTrig(rng, level);
      case 'longitud-polinomial':
        return longitudPoly(rng, level);
      case 'longitud-trigonometrica':
        return longitudTrig(rng, level);
      default:
        return areaPoly(rng, level);
    }
  },
});
