/**
 * Producto punto: cálculo, ángulo entre dos vectores y ortogonalidad (plano).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V2,
  nzVector,
  ptTex,
  vadd,
  vdet,
  vdot,
  vecTex,
  vnorm2,
  vscale,
  vsub,
} from './_vectores-a';

const VARIANTS = ['calcular', 'angulo', 'ortogonal-k', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

/** Suma «p + q» ya calculada: `6 - 9`. */
const sumTex = (nums: number[]): string => nums.map((n, i) => (i === 0 ? fmt.num(n) : fmt.signed(n))).join(' ');

/** Sintaxis del motor de a·c + b·d con sus números. */
const dotExpr = (u: V2, v: V2): string => `(${u[0]})*(${v[0]}) + (${u[1]})*(${v[1]})`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: calcular el producto punto                                     */
/* -------------------------------------------------------------------------- */

function calcular(rng: Rng, level: Level): Problem {
  if (level === 3) return calcularCompuesto(rng);
  let u: V2 = [1, 2];
  let v: V2 = [3, -1];
  const lim = level === 1 ? 5 : 9;
  for (let i = 0; i < 100; i++) {
    u = nzVector(rng, -lim, lim);
    v = nzVector(rng, -lim, lim);
    const d = vdot(u, v);
    if (Math.abs(d) <= 1) continue;
    break;
  }
  const d = vdot(u, v);
  const p1 = u[0] * v[0];
  const p2 = u[1] * v[1];
  return {
    variant: 'calcular',
    statement: r`Calcula el producto punto $\vec{u}\cdot\vec{v}$ de $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vecTex(v)}$.`,
    answer: ans.num(d),
    oracle: { kind: 'value', expr: dotExpr(u, v) },
    seconds: 40,
    hints: [
      r`Multiplica las primeras componentes entre sí, las segundas entre sí, y suma los dos productos.`,
      r`El resultado es un número, no un vector. Cuida los signos al multiplicar negativos.`,
    ],
    solution: [
      step(
        r`El producto punto se obtiene multiplicando componente con componente y sumando.`,
        r`\vec{u}\cdot\vec{v} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])}`,
      ),
      step(
        r`Calcula cada producto.`,
        r`\vec{u}\cdot\vec{v} = ${fmt.num(p1)} ${fmt.signed(p2)}`,
        { prompt: r`¿Cuánto vale el producto de las primeras componentes?`, answer: ans.num(p1) },
      ),
      step(r`Suma.`, r`\vec{u}\cdot\vec{v} = ${sumTex([p1, p2])} = ${d}`),
    ],
  };
}

function calcularCompuesto(rng: Rng): Problem {
  let u: V2 = [1, 2];
  let v: V2 = [3, -1];
  let w: V2 = [2, 2];
  let form = 1;
  let inner: V2 = [0, 0];
  let outer: V2 = [0, 0];
  let d = 0;
  for (let i = 0; i < 200; i++) {
    u = nzVector(rng, -6, 6);
    v = nzVector(rng, -6, 6);
    w = nzVector(rng, -6, 6);
    form = rng.int(1, 3);
    if (form === 1) {
      inner = vadd(v, w);
      outer = u;
    } else if (form === 2) {
      inner = vsub(u, v);
      outer = w;
    } else {
      inner = vadd(vscale(2, u), v);
      outer = w;
    }
    d = vdot(inner, outer);
    if (Math.abs(d) <= 1) continue;
    if (inner[0] === 0 || inner[1] === 0 || outer[0] === 0 || outer[1] === 0) continue;
    break;
  }
  const exprTex =
    form === 1 ? r`\vec{u}\cdot(\vec{v} + \vec{w})` : form === 2 ? r`(\vec{u} - \vec{v})\cdot\vec{w}` : r`(2\vec{u} + \vec{v})\cdot\vec{w}`;
  const innerTex = form === 1 ? r`\vec{v} + \vec{w}` : form === 2 ? r`\vec{u} - \vec{v}` : r`2\vec{u} + \vec{v}`;
  const innerLine =
    form === 1
      ? r`${vecTex(v)} + ${vecTex(w)}`
      : form === 2
        ? r`${vecTex(u)} - ${vecTex(v)}`
        : r`2${vecTex(u)} + ${vecTex(v)}`;
  const outerName = form === 1 ? r`\vec{u}` : r`\vec{w}`;
  const p1 = inner[0] * outer[0];
  const p2 = inner[1] * outer[1];

  return {
    variant: 'calcular',
    statement: r`Sean $\vec{u} = ${vecTex(u)}$, $\vec{v} = ${vecTex(v)}$ y $\vec{w} = ${vecTex(w)}$. Calcula $${exprTex}$.`,
    answer: ans.num(d),
    oracle: { kind: 'value', expr: dotExpr(inner, outer) },
    seconds: 100,
    hints: [
      r`Primero efectúa la operación del paréntesis: obtienes un solo vector. Después calcula el producto punto.`,
      r`El producto punto de dos vectores es un número: multiplica componente con componente y suma.`,
    ],
    solution: [
      step(
        r`Primero calcula el vector del paréntesis, $${innerTex}$, componente con componente.`,
        r`${innerTex} = ${innerLine} = ${vecTex(inner)}`,
        { prompt: r`¿Cuál es la primera componente de $${innerTex}$?`, answer: ans.num(inner[0]) },
      ),
      step(
        r`Ahora haz el producto punto con $${outerName} = ${vecTex(outer)}$.`,
        r`${vecTex(inner)}\cdot${vecTex(outer)} = ${fmt.paren(inner[0])} \cdot ${fmt.paren(outer[0])} + ${fmt.paren(inner[1])} \cdot ${fmt.paren(outer[1])}`,
      ),
      step(r`Calcula los productos y suma.`, r`${fmt.num(p1)} ${fmt.signed(p2)} = ${d}`, {
        prompt: r`¿Cuánto vale el producto de las primeras componentes?`,
        answer: ans.num(p1),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo entre dos vectores                                      */
/* -------------------------------------------------------------------------- */

const DIRS8: V2[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

function anguloNotable(rng: Rng): Problem {
  let u: V2 = [1, 0];
  let v: V2 = [1, 1];
  let theta = 45;
  const i = rng.int(0, 7);
  const diff = rng.pick([1, 3, 5, 7]);
  const k1 = rng.int(1, 4);
  const k2 = rng.int(1, 4);
  u = vscale(k1, DIRS8[i]);
  v = vscale(k2, DIRS8[(i + diff) % 8]);
  theta = 45 * Math.min(diff, 8 - diff);

  const d = vdot(u, v);
  const n1 = vnorm2(u);
  const n2 = vnorm2(v);
  const prod = fmt.sqrt(n1 * n2);
  const cosTex = theta === 45 ? r`\frac{\sqrt{2}}{2}` : r`-\frac{\sqrt{2}}{2}`;

  return {
    variant: 'angulo',
    statement: r`Halla el ángulo $\theta$ entre los vectores $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vecTex(v)}$, con $0^\circ \le \theta \le 180^\circ$. Escribe el valor exacto en grados.`,
    answer: ans.num(theta, { unit: 'grados' }),
    oracle: { kind: 'value', expr: `acos((${d})/(sqrt(${n1})*sqrt(${n2})))*180/pi` },
    seconds: 100,
    hints: [
      r`El coseno del ángulo es $\cos\theta = \frac{\vec{u}\cdot\vec{v}}{\|\vec{u}\|\,\|\vec{v}\|}$.`,
      r`El resultado es un valor notable: $\pm\frac{\sqrt{2}}{2}$. ¿Qué ángulo entre $0^\circ$ y $180^\circ$ tiene ese coseno?`,
    ],
    solution: [
      step(r`El ángulo entre dos vectores sale de la fórmula del coseno.`, r`\cos\theta = \frac{\vec{u}\cdot\vec{v}}{\|\vec{u}\|\,\|\vec{v}\|}`),
      step(
        r`Calcula el producto punto.`,
        r`\vec{u}\cdot\vec{v} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} = ${d}`,
        { prompt: r`¿Cuánto vale $\vec{u}\cdot\vec{v}$?`, answer: ans.num(d) },
      ),
      step(
        r`Calcula las magnitudes; su producto es $\sqrt{${n1}}\sqrt{${n2}} = \sqrt{${n1 * n2}}$.`,
        r`\|\vec{u}\|\,\|\vec{v}\| = ${fmt.sqrt(n1)} \cdot ${fmt.sqrt(n2)} = ${prod}`,
      ),
      step(
        r`Divide y simplifica (racionaliza si hace falta): es un valor notable.`,
        r`\cos\theta = \frac{${d}}{${prod}} = ${cosTex}`,
      ),
      step(r`El ángulo entre $0^\circ$ y $180^\circ$ con ese coseno es $${fmt.deg(theta)}$.`, r`\theta = ${fmt.deg(theta)}`),
    ],
  };
}

function angulo(rng: Rng, level: Level): Problem {
  if (level === 1) return anguloNotable(rng);
  const fromTriangle = level === 3;
  let u: V2 = [3, 1];
  let v: V2 = [1, 3];
  let P: V2 = [0, 0];
  let Q: V2 = [0, 0];
  let R: V2 = [0, 0];
  for (let i = 0; i < 300; i++) {
    if (fromTriangle) {
      P = [rng.int(-6, 6), rng.int(-6, 6)];
      Q = [rng.int(-6, 6), rng.int(-6, 6)];
      R = [rng.int(-6, 6), rng.int(-6, 6)];
      u = vsub(Q, P);
      v = vsub(R, P);
    } else {
      u = nzVector(rng, -8, 8);
      v = nzVector(rng, -8, 8);
    }
    if (u[0] === 0 && u[1] === 0) continue;
    if (v[0] === 0 && v[1] === 0) continue;
    const c = vdot(u, v) / Math.sqrt(vnorm2(u) * vnorm2(v));
    if (Math.abs(c) > 0.94) continue; // ni casi paralelos ni casi opuestos
    if (vdot(u, v) === 0) continue; // ni ortogonales
    if (Math.abs(Math.abs(c) - Math.SQRT1_2) < 0.01) continue; // evita el caso notable (45° o 135°)
    break;
  }
  const d = vdot(u, v);
  const n1 = vnorm2(u);
  const n2 = vnorm2(v);
  const cosVal = d / Math.sqrt(n1 * n2);
  const theta = (Math.acos(cosVal) * 180) / Math.PI;
  const thetaR = roundTo(theta, 1);
  const cosR = roundTo(cosVal, 4);

  const steps = [];
  if (fromTriangle) {
    steps.push(
      step(
        r`El ángulo en $P$ es el que forman los vectores $\overrightarrow{PQ}$ y $\overrightarrow{PR}$. Calcúlalos restando coordenadas (final menos inicial).`,
        r`\overrightarrow{PQ} = ${vecTex(u)}, \qquad \overrightarrow{PR} = ${vecTex(v)}`,
        { prompt: r`¿Cuál es la primera componente de $\overrightarrow{PQ}$?`, answer: ans.num(u[0]) },
      ),
    );
  }
  const un = fromTriangle ? r`\overrightarrow{PQ}` : r`\vec{u}`;
  const vn = fromTriangle ? r`\overrightarrow{PR}` : r`\vec{v}`;
  steps.push(
    step(
      r`Usa la fórmula del coseno del ángulo entre dos vectores.`,
      r`\cos\theta = \frac{${un}\cdot${vn}}{\|${un}\|\,\|${vn}\|}`,
    ),
    step(
      r`Calcula el producto punto y las magnitudes.`,
      r`${un}\cdot${vn} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} = ${d}, \qquad \|${un}\| = \sqrt{${n1}},\ \|${vn}\| = \sqrt{${n2}}`,
      { prompt: r`¿Cuánto vale el producto punto?`, answer: ans.num(d) },
    ),
    step(
      r`Sustituye y calcula el coseno (con la calculadora).`,
      r`\cos\theta = \frac{${d}}{\sqrt{${n1}}\sqrt{${n2}}} = \frac{${d}}{\sqrt{${n1 * n2}}} \approx ${fmt.dec(cosR, 4)}`,
      { prompt: r`¿Cuánto vale $\cos\theta$? (redondea a cuatro decimales)`, answer: ans.rounded(cosVal, 4) },
    ),
    step(
      r`Aplica el coseno inverso, con la calculadora en grados. El resultado cae entre $0^\circ$ y $180^\circ$ porque así se define el ángulo entre vectores.`,
      r`\theta = \arccos\left(${fmt.dec(cosR, 4)}\right) \approx ${fmt.dec(thetaR, 1)}^\circ`,
    ),
  );

  return {
    variant: 'angulo',
    statement: fromTriangle
      ? r`Un triángulo tiene vértices $P = ${ptTex(P)}$, $Q = ${ptTex(Q)}$ y $R = ${ptTex(R)}$. Halla el ángulo del triángulo en el vértice $P$, en grados, redondeado a un decimal.`
      : r`Halla el ángulo $\theta$ entre los vectores $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vecTex(v)}$, en grados, redondeado a un decimal.`,
    ...(fromTriangle
      ? {
          figure: graph({
            x: [-8, 8],
            y: [-8, 8],
            equalAspect: true,
            segments: [
              { from: P, to: Q, color: 'azul' },
              { from: P, to: R, color: 'naranja' },
              { from: Q, to: R, color: 'gris' },
            ],
            points: [
              { x: P[0], y: P[1], color: 'rojo', label: r`P` },
              { x: Q[0], y: Q[1], color: 'rojo', label: r`Q` },
              { x: R[0], y: R[1], color: 'rojo', label: r`R` },
            ],
            alt: `Un triángulo con vértices P, Q y R marcados en rojo. El lado de P a Q es azul, el de P a R es naranja y el de Q a R es gris.`,
          }),
        }
      : {}),
    answer: ans.rounded(theta, 1, { unit: 'grados' }),
    oracle: { kind: 'value', expr: `acos((${d})/(sqrt(${n1})*sqrt(${n2})))*180/pi` },
    calc: true,
    seconds: fromTriangle ? 150 : 110,
    hints: [
      r`El coseno del ángulo es el producto punto dividido entre el producto de las magnitudes.`,
      r`Con la calculadora en modo grados, $\theta = \arccos(\cos\theta)$. No redondees el coseno antes de aplicar el coseno inverso, o pierdes precisión.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de k para que sean ortogonales                           */
/* -------------------------------------------------------------------------- */

function ortogonalK(rng: Rng, level: Level): Problem {
  if (level === 3) return ortogonalCuadratica(rng);
  let u: V2 = [2, 3];
  let c = 3;
  let kv = Frac.of(0);
  let kFirst = false;
  let w = 1; // componente conocida de v
  for (let i = 0; i < 300; i++) {
    u = nzVector(rng, -6, 6);
    kFirst = rng.bool();
    w = rng.intNZ(-6, 6);
    // v = ⟨w, k⟩ o ⟨k, w⟩; u·v = 0 ⇒ k = −(componente de u que acompaña a w)·w / (otra componente de u).
    const [known, other] = kFirst ? [u[1], u[0]] : [u[0], u[1]];
    kv = Frac.of(-known * w, other);
    if (kv.isZero()) continue;
    if (level === 1 && !kv.isInt()) continue;
    if (level === 2 && kv.isInt() && rng.bool(0.6)) continue; // casi siempre fracción en el nivel 2
    if (kv.d > 6 || Math.abs(kv.n) > 40) continue;
    break;
  }
  c = w;
  const [known, other] = kFirst ? [u[1], u[0]] : [u[0], u[1]];
  const v = kFirst ? [`k`, `${c}`] : [`${c}`, `k`];
  const vTex = fmt.vec(v[0], v[1]);
  const constTerm = known * c; // producto de las componentes conocidas
  // Ecuación: other·k + known·c = 0 (en el orden de las componentes).
  const eqTex = kFirst
    ? r`${fmt.terms([[u[0], 'k'], [u[1] * c, '']])} = 0`
    : r`${fmt.terms([[u[1], 'k'], [u[0] * c, '']])} = 0`;
  const kTerm = (n: number): string => (n < 0 ? `- ${fmt.coef(-n, 'k')}` : `+ ${fmt.coef(n, 'k')}`);
  const dotLine = kFirst
    ? r`${fmt.coef(u[0], 'k')} + ${fmt.paren(u[1])} \cdot ${fmt.paren(c)}`
    : r`${fmt.paren(u[0])} \cdot ${fmt.paren(c)} ${kTerm(u[1])}`;
  const lhsExpr = kFirst ? `(${u[0]})*k + (${u[1]})*(${c})` : `(${u[0]})*(${c}) + (${u[1]})*k`;
  const coefK = other;
  const rhsConst = -(kFirst ? u[1] * c : u[0] * c);

  return {
    variant: 'ortogonal-k',
    statement: r`¿Qué valor de $k$ hace que los vectores $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vTex}$ sean ortogonales?${kv.isInt() ? '' : ' Escribe tu respuesta como fracción simplificada.'}`,
    answer: ans.frac(kv),
    oracle: { kind: 'roots', lhs: lhsExpr, rhs: '0', var: 'k' },
    seconds: 70,
    hints: [
      r`Dos vectores son ortogonales exactamente cuando su producto punto vale $0$.`,
      r`Escribe $\vec{u}\cdot\vec{v}$ con $k$ como incógnita, iguala a $0$ y despeja $k$.`,
    ],
    solution: [
      step(
        r`Los vectores son ortogonales cuando su producto punto es cero. Escribe el producto punto con $k$.`,
        r`\vec{u}\cdot\vec{v} = ${dotLine} = 0`,
      ),
      step(
        r`Simplifica para obtener una ecuación lineal en $k$.`,
        eqTex,
        { prompt: r`¿Cuánto vale el producto de las dos componentes que no llevan $k$?`, answer: ans.num(constTerm) },
      ),
      step(
        r`Despeja $k$: pasa el término sin $k$ al otro lado y divide entre el coeficiente de $k$.`,
        Math.abs(coefK) === 1 ? r`k = ${fmt.num(kv)}` : r`k = \frac{${rhsConst}}{${coefK}} = ${fmt.num(kv)}`,
      ),
    ],
  };
}

function ortogonalCuadratica(rng: Rng): Problem {
  // u = ⟨k, p⟩, v = ⟨k, −q⟩ con p·q = m²: u·v = k² − pq = 0 ⇒ k = ±m.
  let m = 6;
  let p = 4;
  let q = 9;
  for (let i = 0; i < 100; i++) {
    m = rng.int(2, 9);
    const divs: number[] = [];
    for (let t = 1; t <= m * m; t++) if ((m * m) % t === 0) divs.push(t);
    p = rng.pick(divs);
    q = (m * m) / p;
    if (p !== q && p <= 30 && q <= 30) break;
  }
  const sp = rng.sign();
  const pp = sp * p; // ⟨k, pp⟩ y ⟨k, −(pp·... )⟩: se conserva el producto de segundas componentes = −m²
  const qq = -sp * q;
  return {
    variant: 'ortogonal-k',
    statement: r`Halla todos los valores de $k$ para los que $\vec{u} = ${fmt.vec('k', pp)}$ y $\vec{v} = ${fmt.vec('k', qq)}$ son ortogonales.`,
    answer: ans.set([m, -m], { label: 'k' }),
    oracle: { kind: 'roots', lhs: `k*k + (${pp})*(${qq})`, rhs: '0', var: 'k' },
    seconds: 110,
    hints: [
      r`Iguala el producto punto a $0$. Obtendrás una ecuación con $k^{2}$.`,
      r`Despeja $k^{2}$ y recuerda que una ecuación $k^{2} = n$ con $n > 0$ tiene dos soluciones.`,
    ],
    solution: [
      step(
        r`Ortogonales significa producto punto igual a cero.`,
        r`\vec{u}\cdot\vec{v} = k\cdot k + ${fmt.paren(pp)} \cdot ${fmt.paren(qq)} = k^{2} - ${m * m} = 0`,
        { prompt: r`¿Cuánto vale el producto de las segundas componentes, $${fmt.paren(pp)} \cdot ${fmt.paren(qq)}$?`, answer: ans.num(pp * qq) },
      ),
      step(r`Despeja $k^{2}$.`, r`k^{2} = ${m * m}`),
      step(r`Saca la raíz cuadrada: hay dos soluciones, una positiva y otra negativa.`, r`k = \pm ${m}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: clasificar por el signo del producto punto                     */
/* -------------------------------------------------------------------------- */

/** Pareja ortogonal: v = t·(−b, a). */
function orthPair(rng: Rng, lim: number): [V2, V2] {
  const u = nzVector(rng, -lim, lim);
  const t = rng.intNZ(-3, 3);
  const flip = rng.bool();
  const v: V2 = flip ? [-u[1] * t, u[0] * t] : [u[1] * t, -u[0] * t];
  return [u, v];
}

function clasificar(rng: Rng, level: Level): Problem {
  if (level === 3) return seleccionarOrtogonales(rng);
  const lim = level === 1 ? 5 : 8;
  const kind = rng.pick(['orto', 'agudo', 'obtuso']);
  let u: V2 = [1, 2];
  let v: V2 = [2, -1];
  for (let i = 0; i < 300; i++) {
    if (kind === 'orto') [u, v] = orthPair(rng, level === 1 ? 4 : 6);
    else {
      u = nzVector(rng, -lim, lim);
      v = nzVector(rng, -lim, lim);
    }
    const d = vdot(u, v);
    if (kind === 'agudo' && d <= 0) continue;
    if (kind === 'obtuso' && d >= 0) continue;
    if (vdet(u, v) === 0) continue; // no paralelos
    if (Math.abs(v[0]) > 12 || Math.abs(v[1]) > 12) continue;
    break;
  }
  const d = vdot(u, v);
  const correct = d === 0 ? 0 : d > 0 ? 1 : 2;
  const options = [r`Son ortogonales (perpendiculares)`, r`Forman un ángulo agudo`, r`Forman un ángulo obtuso`];

  return {
    variant: 'clasificar',
    statement: r`Sin calcular el ángulo, decide cómo son los vectores $\vec{u} = ${vecTex(u)}$ y $\vec{v} = ${vecTex(v)}$.`,
    answer: ans.choice(options, correct, { fixedOrder: true }),
    seconds: 50,
    hints: [
      r`Calcula el producto punto: su signo te dice el tipo de ángulo (positivo: agudo; cero: recto; negativo: obtuso).`,
    ],
    solution: [
      step(
        r`El signo del producto punto decide el tipo de ángulo: positivo, agudo; cero, recto; negativo, obtuso. Calcúlalo.`,
        r`\vec{u}\cdot\vec{v} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} = ${fmt.paren(u[0] * v[0])} + ${fmt.paren(u[1] * v[1])} = ${d}`,
        { prompt: r`¿Cuánto vale $\vec{u}\cdot\vec{v}$?`, answer: ans.num(d) },
      ),
      step(
        d === 0
          ? r`El producto punto es cero, así que los vectores son **ortogonales**: forman un ángulo de $90^\circ$.`
          : d > 0
            ? r`El producto punto es positivo, así que el ángulo es **agudo** ($0^\circ < \theta < 90^\circ$).`
            : r`El producto punto es negativo, así que el ángulo es **obtuso** ($90^\circ < \theta < 180^\circ$).`,
      ),
    ],
  };
}

function seleccionarOrtogonales(rng: Rng): Problem {
  const nOrth = rng.pick([1, 2]);
  const pairs: { u: V2; v: V2; orth: boolean }[] = [];
  const seen = new Set<string>();
  const add = (u: V2, v: V2): void => {
    const key = `${u}|${v}`;
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push({ u, v, orth: vdot(u, v) === 0 });
  };
  for (let i = 0; i < 100 && pairs.filter((p) => p.orth).length < nOrth; i++) {
    const [u, v] = orthPair(rng, 6);
    if (Math.abs(v[0]) <= 15 && Math.abs(v[1]) <= 15) add(u, v);
  }
  // Errores típicos: intercambiar componentes sin cambiar un signo, o cambiar un solo signo mal.
  for (let i = 0; i < 200 && pairs.length < 4; i++) {
    const u = nzVector(rng, -7, 7);
    const mode = rng.int(0, 2);
    const v: V2 = mode === 0 ? [u[1], u[0]] : mode === 1 ? [u[0], -u[1]] : [-u[0], u[1]];
    if (vdot(u, v) !== 0) add(u, v);
  }
  const options = rng.shuffle(pairs.slice(0, 4));
  const correct = options.map((p, i) => (p.orth ? i : -1)).filter((i) => i >= 0);
  const text = (p: { u: V2; v: V2 }): string => r`$${vecTex(p.u)}$ y $${vecTex(p.v)}$`;

  return {
    variant: 'clasificar',
    statement: r`Selecciona todas las parejas de vectores que son ortogonales.`,
    answer: ans.multichoice(options.map(text), correct),
    seconds: 90,
    hints: [
      r`Dos vectores son ortogonales exactamente cuando su producto punto es $0$. Calcúlalo para cada pareja.`,
    ],
    solution: [
      step(r`Dos vectores son ortogonales si y solo si su producto punto vale $0$. Calcula el producto punto de cada pareja.`),
      ...options.map((p, i) =>
        step(
          p.orth ? r`Pareja ${i + 1}: el producto punto es $0$, así que **sí** son ortogonales.` : r`Pareja ${i + 1}: el producto punto no es $0$, así que **no** son ortogonales.`,
          r`${vecTex(p.u)}\cdot${vecTex(p.v)} = ${fmt.paren(p.u[0] * p.v[0])} + ${fmt.paren(p.u[1] * p.v[1])} = ${vdot(p.u, p.v)}`,
          i === 0 ? { prompt: r`¿Cuánto vale el producto punto $${vecTex(p.u)}\cdot${vecTex(p.v)}$?`, answer: ans.num(vdot(p.u, p.v)) } : undefined,
        ),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/producto-punto',

  lesson: {
    intro: r`El **producto punto** de dos vectores es un número: multiplicas las componentes que se corresponden y sumas, $\langle a, b \rangle \cdot \langle c, d \rangle = ac + bd$. Aunque se calcula con aritmética sencilla, mide qué tanto apuntan los vectores hacia el mismo lado. Con él se halla el ángulo entre dos vectores y se detecta cuándo son perpendiculares (**ortogonales**): cuando el producto punto vale cero.`,

    visual: {
      text: r`En la primera figura, los vectores \azul{$\vec{u}$} y \naranja{$\vec{v}$} parten del mismo punto y forman el ángulo \morado{$\theta$}. Su producto punto es $\vec{u}\cdot\vec{v} = \|\vec{u}\|\,\|\vec{v}\|\cos\theta$, de donde sale la fórmula del ángulo.

En la segunda, el vector \azul{azul} $\vec{u}$ está fijo y se comparan tres vectores: el \naranja{naranja} forma un ángulo agudo y su producto punto con $\vec{u}$ es positivo; el \verde{verde} es perpendicular y su producto punto es cero; el \rojo{rojo} forma un ángulo obtuso y su producto punto es negativo.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 1], arrow: true, color: 'azul', label: r`\vec{u}` },
              { from: [0, 0], to: [1, 3], arrow: true, color: 'naranja', label: r`\vec{v}` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.3, from: 'atan(1/3)', to: 'atan(3)', color: 'morado', label: r`\theta` }],
            alt: `Dos vectores que parten del origen: el azul u hacia tres coma uno y el naranja v hacia uno coma tres. Un arco morado entre ellos marca el ángulo theta.`,
          }),
          caption: r`$\vec{u}\cdot\vec{v} = 3\cdot 1 + 1\cdot 3 = 6$ y $\cos\theta = \frac{6}{\sqrt{10}\sqrt{10}} = 0.6$, así que $\morado{\theta} \approx 53.1^\circ$.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 0], arrow: true, color: 'azul', label: r`\vec{u}` },
              { from: [0, 0], to: [2, 3], arrow: true, color: 'naranja', label: r`\vec{v}_1` },
              { from: [0, 0], to: [0, 3], arrow: true, color: 'verde', label: r`\vec{v}_2` },
              { from: [0, 0], to: [-2, 3], arrow: true, color: 'rojo', label: r`\vec{v}_3` },
            ],
            alt: `Un vector azul horizontal hacia la derecha. Tres vectores parten del mismo punto: uno naranja hacia arriba y a la derecha, uno verde vertical y uno rojo hacia arriba y a la izquierda.`,
          }),
          caption: r`Con $\vec{u} = \langle 4, 0 \rangle$: \naranja{$\vec{u}\cdot\vec{v}_1 = 8 > 0$} (agudo), \verde{$\vec{u}\cdot\vec{v}_2 = 0$} (recto), \rojo{$\vec{u}\cdot\vec{v}_3 = -8 < 0$} (obtuso).`,
        },
      ],
    },

    auditory: {
      script:
        'El producto punto toma dos vectores y entrega un solo número. Para calcularlo, multiplicas las primeras componentes entre sí, multiplicas las segundas entre sí, y sumas los dos resultados. ' +
        'Ese número cuenta una historia. Si es positivo, los vectores apuntan más o menos hacia el mismo lado, y el ángulo entre ellos es agudo. Si es cero, son perpendiculares, y decimos que son ortogonales. Si es negativo, apuntan hacia lados opuestos y el ángulo es obtuso. ' +
        'Para obtener el ángulo exacto, divides el producto punto entre el producto de las dos magnitudes. Eso te da el coseno del ángulo, y con el coseno inverso encuentras el ángulo. ' +
        'Una advertencia: el resultado del producto punto no es un vector, es un número.',
      mnemonic: 'Producto punto cero, ángulo recto.',
      selfTalk: 'Explica en voz alta qué te dice el signo del producto punto sobre el ángulo entre dos vectores, y cómo usarías el producto punto para comprobar que dos vectores son perpendiculares.',
    },

    reading: {
      text: r`**Definición.** El producto punto de $\vec{u} = \langle a, b \rangle$ y $\vec{v} = \langle c, d \rangle$ es el número

$$\vec{u}\cdot\vec{v} = ac + bd .$$

**Interpretación geométrica.** Si $\theta \in [0^\circ, 180^\circ]$ es el ángulo entre $\vec{u}$ y $\vec{v}$, entonces $\vec{u}\cdot\vec{v} = \|\vec{u}\|\,\|\vec{v}\|\cos\theta$. Por tanto, para $\vec{u}, \vec{v} \neq \vec{0}$,

$$\cos\theta = \frac{\vec{u}\cdot\vec{v}}{\|\vec{u}\|\,\|\vec{v}\|}, \qquad \theta = \arccos\left(\frac{\vec{u}\cdot\vec{v}}{\|\vec{u}\|\,\|\vec{v}\|}\right).$$

**Procedimiento para el ángulo.**

1. Calcula $\vec{u}\cdot\vec{v}$, $\|\vec{u}\|$ y $\|\vec{v}\|$.
2. Divide para obtener $\cos\theta$ (siempre queda entre $-1$ y $1$).
3. Aplica $\arccos$.

**Ortogonalidad.** Dos vectores no nulos son ortogonales (perpendiculares, $\theta = 90^\circ$) si y solo si $\vec{u}\cdot\vec{v} = 0$. Si $\vec{u}\cdot\vec{v} > 0$ el ángulo es agudo y si $\vec{u}\cdot\vec{v} < 0$ es obtuso.

**Propiedades.** $\vec{u}\cdot\vec{v} = \vec{v}\cdot\vec{u}$; $\vec{u}\cdot(\vec{v} + \vec{w}) = \vec{u}\cdot\vec{v} + \vec{u}\cdot\vec{w}$; $(k\vec{u})\cdot\vec{v} = k(\vec{u}\cdot\vec{v})$; $\vec{u}\cdot\vec{u} = \|\vec{u}\|^{2}$.`,
      terms: [
        { term: 'Producto punto', def: r`Número $\vec{u}\cdot\vec{v} = ac + bd$; también $\|\vec{u}\|\,\|\vec{v}\|\cos\theta$.` },
        { term: 'Ortogonales', def: r`Vectores perpendiculares: su producto punto es $0$.` },
        { term: 'Ángulo entre vectores', def: r`El $\theta \in [0^\circ, 180^\circ]$ que forman dos vectores con el mismo punto de partida.` },
      ],
    },

    kinesthetic: {
      activity: r`El vector \azul{$\vec{u} = \langle 3, 1 \rangle$} está fijo. Mueve $a$ y $b$ para colocar el vector $\vec{v} = \langle a, b \rangle$. Antes de cada intento, **predice** el signo del producto punto. Después consigue: 1) un $\vec{v}$ perpendicular a $\vec{u}$ (producto punto $0$); 2) uno con ángulo agudo y otro con obtuso; 3) el ángulo más pequeño posible. ¿Qué relación hay entre $a$ y $b$ cuando son perpendiculares?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 1 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-5, 5],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [3, 1], arrow: true, color: 'azul', label: r`\vec{u}` },
            { from: [0, 0], to: ['a', 'b'], arrow: true, color: 'naranja', label: r`\vec{v}` },
          ],
          alt: `Un vector azul fijo u con componentes tres y uno, y un vector naranja v con componentes a y b que el estudiante controla.`,
        }),
        readouts: [
          { label: r`Producto punto $\vec{u}\cdot\vec{v}$`, expr: '3*a + b', decimals: 0 },
          { label: r`Ángulo $\theta$ (grados)`, expr: 'acos((3*a + b)/(sqrt(10)*sqrt(a^2 + b^2)))*180/pi', decimals: 1 },
        ],
        prompt: r`Fíjate en el signo del producto punto cuando el ángulo es menor, igual o mayor que $90^\circ$.`,
      },
    },

    formulas: [
      r`\langle a, b \rangle \cdot \langle c, d \rangle = ac + bd`,
      r`\vec{u}\cdot\vec{v} = \|\vec{u}\|\,\|\vec{v}\|\cos\theta`,
      r`\cos\theta = \frac{\vec{u}\cdot\vec{v}}{\|\vec{u}\|\,\|\vec{v}\|}`,
      r`\vec{u}\cdot\vec{v} = 0 \iff \vec{u} \perp \vec{v}`,
      r`\vec{u}\cdot\vec{u} = \|\vec{u}\|^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\langle 2, 3 \rangle \cdot \langle 4, 1 \rangle = \langle 8, 3 \rangle$`,
        right: r`$\langle 2, 3 \rangle \cdot \langle 4, 1 \rangle = 2\cdot 4 + 3\cdot 1 = 11$`,
        why: r`El producto punto es un **número**, no un vector: después de multiplicar componente con componente hay que sumar.`,
      },
      {
        wrong: r`$\cos\theta = \vec{u}\cdot\vec{v}$ y por eso $\langle 3, 4 \rangle$ y $\langle 4, 3 \rangle$ dan $\theta = \arccos 24$`,
        right: r`$\cos\theta = \frac{24}{5\cdot 5} = 0.96$ y $\theta \approx 16.3^\circ$`,
        why: r`Falta dividir entre el producto de las magnitudes. Como $\cos\theta$ nunca pasa de $1$, un resultado como $24$ es señal de que olvidaste ese cociente.`,
      },
      {
        wrong: r`$\vec{u}\cdot\vec{v} = 0$ implica que $\vec{u} = \vec{0}$ o $\vec{v} = \vec{0}$`,
        right: r`$\langle 1, 2 \rangle \cdot \langle -2, 1 \rangle = 0$ con dos vectores distintos de cero`,
        why: r`Con números, un producto cero obliga a que un factor sea cero. Con vectores no: el producto punto es cero también cuando los vectores son perpendiculares.`,
      },
    ],

    realWorld: r`Los programas de gráficos 3D usan el producto punto para calcular la iluminación (la luz es más intensa cuando la superficie es perpendicular a los rayos) y los sistemas de recomendación lo usan para medir qué tan parecidos son dos perfiles.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'angulo':
        return angulo(rng, level);
      case 'ortogonal-k':
        return ortogonalK(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      default:
        return calcular(rng, level);
    }
  },
});
