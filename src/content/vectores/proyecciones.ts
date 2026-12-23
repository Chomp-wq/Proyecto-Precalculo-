/**
 * Proyecciones y trabajo: componente de un vector sobre otro, proyección vectorial y trabajo de una fuerza.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V2,
  nzVector,
  pythVector,
  radExpr,
  radLatex,
  ptTex,
  unitDirection,
  vdet,
  vdot,
  vecTex,
  vnorm2,
  vsub,
} from './_vectores-a';

const VARIANTS = ['componente', 'proyeccion', 'trabajo-vectores', 'trabajo-angulo'] as const;
type Variant = (typeof VARIANTS)[number];

/** `a \cdot b` con paréntesis en los negativos. */
const prod = (a: number, b: number): string => `${fmt.paren(a)} \\cdot ${fmt.paren(b)}`;

/** Suma de productos «a·c + b·d» ya calculados, con signos limpios. */
const sum2 = (p: number, q: number): string => `${fmt.num(p)} ${fmt.signed(q)}`;

/** `\frac{n}{d}` y, si se puede reducir, `= fracción reducida`. */
function fracChain(n: number, d: number): string {
  const raw = String.raw`\frac{${n}}{${d}}`;
  return gcd(Math.abs(n), d) === 1 ? raw : `${raw} = ${fmt.frac(n, d)}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: componente escalar                                             */
/* -------------------------------------------------------------------------- */

function componente(rng: Rng, level: Level): Problem {
  let u: V2 = [1, 2];
  let v: V2 = [3, 4];
  let m = 5;
  const radical = level === 3;
  for (let i = 0; i < 300; i++) {
    if (radical) {
      v = nzVector(rng, -6, 6);
      u = nzVector(rng, -8, 8);
      if (isPerfectSquare(vnorm2(v))) continue;
    } else {
      const pv = pythVector(rng, level === 1 ? 15 : 25);
      v = pv.v;
      m = pv.m;
      u = nzVector(rng, level === 1 ? -6 : -9, level === 1 ? 6 : 9);
    }
    const d = vdot(u, v);
    if (d === 0 || vdet(u, v) === 0) continue;
    if (!radical && level === 1 && (d % m !== 0 || Math.abs(d / m) < 2)) continue; // nivel 1: componente entera (no 0 ni ±1)
    if (!radical && level === 2 && d % m === 0 && rng.bool(0.7)) continue; // nivel 2: casi siempre fracción
    break;
  }
  const d = vdot(u, v);
  const n2 = vnorm2(v);
  const { coef: f, radicand: s } = simplifySqrt(n2);
  const magTex = fmt.sqrt(n2);

  // Valor exacto: d/‖v‖. Con ‖v‖ = f√s racionalizado: (d/(f·s))√s.
  const value = radical ? Frac.of(d, f * s) : Frac.of(d, m);
  const answer = radical ? ans.exact(radExpr(value, s)) : ans.frac(value);
  const valueTex = radical ? radLatex(value, s) : fmt.num(value);

  return {
    variant: 'componente',
    statement: radical
      ? r`Calcula la componente de $\vec{u} = ${vecTex(u)}$ en la dirección de $\vec{v} = ${vecTex(v)}$, es decir, $\text{comp}_{\vec{v}}\vec{u}$. Escribe el valor exacto con el denominador racionalizado.`
      : r`Calcula la componente de $\vec{u} = ${vecTex(u)}$ en la dirección de $\vec{v} = ${vecTex(v)}$, es decir, $\text{comp}_{\vec{v}}\vec{u}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer,
    oracle: { kind: 'value', expr: `((${u[0]})*(${v[0]}) + (${u[1]})*(${v[1]}))/sqrt(${n2})` },
    seconds: radical ? 120 : 70,
    hints: [
      r`La componente de $\vec{u}$ sobre $\vec{v}$ es el producto punto dividido entre la magnitud de $\vec{v}$: $\text{comp}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|}$.`,
      radical
        ? r`Al final, el radical queda en el denominador: multiplica numerador y denominador por ese radical para racionalizar.`
        : r`Calcula primero $\vec{u}\cdot\vec{v}$ y $\|\vec{v}\|$; después divide y simplifica la fracción.`,
    ],
    solution: [
      step(
        r`La componente es la longitud con signo de la «sombra» de $\vec{u}$ sobre $\vec{v}$: el producto punto dividido entre la magnitud de $\vec{v}$.`,
        r`\text{comp}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|}`,
      ),
      step(
        r`Calcula el producto punto.`,
        r`\vec{u}\cdot\vec{v} = ${prod(u[0], v[0])} + ${prod(u[1], v[1])} = ${d}`,
        { prompt: r`¿Cuánto vale $\vec{u}\cdot\vec{v}$?`, answer: ans.num(d) },
      ),
      step(
        r`Calcula la magnitud de $\vec{v}$.`,
        r`\|\vec{v}\| = \sqrt{${fmt.paren(v[0])}^{2} + ${fmt.paren(v[1])}^{2}} = \sqrt{${n2}} = ${magTex}`,
      ),
      step(
        radical ? r`Divide y racionaliza el denominador.` : r`Divide y simplifica.`,
        radical
          ? r`\text{comp}_{\vec{v}}\vec{u} = \frac{${d}}{${magTex}} = ${valueTex}`
          : r`\text{comp}_{\vec{v}}\vec{u} = ${fracChain(d, m)}`,
      ),
      step(
        d > 0
          ? r`El signo es positivo: $\vec{u}$ apunta, en parte, en el mismo sentido que $\vec{v}$.`
          : r`El signo es negativo: la parte de $\vec{u}$ sobre la recta de $\vec{v}$ apunta en sentido contrario a $\vec{v}$ (el ángulo entre ellos es obtuso).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: proyección vectorial                                           */
/* -------------------------------------------------------------------------- */

function proyeccion(rng: Rng, level: Level): Problem {
  let u: V2 = [1, 2];
  let v: V2 = [3, 1];
  let P: V2 = [0, 0];
  let Q: V2 = [0, 0];
  const fromPoints = level === 3;
  for (let i = 0; i < 400; i++) {
    if (level === 1) {
      // u = t·v + s·w con w ⟂ v: la proyección es t·v, con t entero.
      v = nzVector(rng, -3, 3);
      const t = rng.pick([-3, -2, 2, 3]);
      const sw = rng.int(-2, 2);
      u = [t * v[0] - sw * v[1], t * v[1] + sw * v[0]];
      if (sw === 0) continue;
    } else if (fromPoints) {
      P = [rng.int(-5, 5), rng.int(-5, 5)];
      Q = [rng.int(-5, 5), rng.int(-5, 5)];
      v = vsub(Q, P);
      u = nzVector(rng, -7, 7);
    } else {
      v = nzVector(rng, -5, 5);
      u = nzVector(rng, -7, 7);
    }
    if (v[0] === 0 && v[1] === 0) continue;
    const d = vdot(u, v);
    if (d === 0 || vdet(u, v) === 0) continue;
    if (level === 1 && (Math.abs(u[0]) > 9 || Math.abs(u[1]) > 9)) continue;
    const t = Frac.of(d, vnorm2(v));
    if (level >= 2 && t.d > 25) continue;
    if (level >= 2 && t.isInt()) continue; // nivel 2 y 3: fracción
    break;
  }
  const d = vdot(u, v);
  const n2 = vnorm2(v);
  const t = Frac.of(d, n2);
  const px = t.mul(v[0]);
  const py = t.mul(v[1]);
  const vName = fromPoints ? r`\overrightarrow{PQ}` : r`\vec{v}`;

  const steps = [];
  if (fromPoints) {
    steps.push(
      step(
        r`Primero halla el vector $\overrightarrow{PQ}$: coordenadas del punto final menos las del inicial.`,
        r`\overrightarrow{PQ} = \langle ${Q[0]} - ${fmt.paren(P[0])},\ ${Q[1]} - ${fmt.paren(P[1])} \rangle = ${vecTex(v)}`,
        { prompt: r`¿Cuál es la primera componente de $\overrightarrow{PQ}$?`, answer: ans.num(v[0]) },
      ),
    );
  }
  steps.push(
    step(
      r`La proyección es un múltiplo de $${vName}$: el producto punto dividido entre $${vName}\cdot${vName}$ (la magnitud al cuadrado), por el vector $${vName}$.`,
      r`\text{proy}_{${vName}}\vec{u} = \frac{\vec{u}\cdot${vName}}{${vName}\cdot${vName}}\,${vName}`,
    ),
    step(
      r`Calcula el producto punto y la magnitud al cuadrado.`,
      r`\vec{u}\cdot${vName} = ${prod(u[0], v[0])} + ${prod(u[1], v[1])} = ${d}, \qquad ${vName}\cdot${vName} = ${v[0] ** 2} + ${v[1] ** 2} = ${n2}`,
      { prompt: r`¿Cuánto vale $\vec{u}\cdot${vName}$?`, answer: ans.num(d) },
    ),
    step(
      r`Divide para obtener el factor que multiplica a $${vName}$ y simplifica.`,
      fracChain(d, n2),
      { prompt: r`¿Cuánto vale el factor $\frac{\vec{u}\cdot${vName}}{${vName}\cdot${vName}}$? (fracción simplificada)`, answer: ans.frac(t) },
    ),
    step(
      r`Multiplica el factor por cada componente de $${vName}$.`,
      r`\text{proy}_{${vName}}\vec{u} = ${fmt.num(t)}${vecTex(v)} = ${fmt.vec(px, py)}`,
    ),
  );

  return {
    variant: 'proyeccion',
    statement: fromPoints
      ? r`Sean $\vec{u} = ${vecTex(u)}$ y $\overrightarrow{PQ}$ el vector que va del punto $P = ${ptTex(P)}$ al punto $Q = ${ptTex(Q)}$. Calcula la proyección vectorial de $\vec{u}$ sobre $\overrightarrow{PQ}$. Escribe tu respuesta como $\langle a, b \rangle$ con fracciones simplificadas.`
      : r`Calcula la proyección vectorial de $\vec{u} = ${vecTex(u)}$ sobre $\vec{v} = ${vecTex(v)}$, es decir, $\text{proy}_{\vec{v}}\vec{u}$. Escribe tu respuesta como $\langle a, b \rangle$${level === 1 ? '' : ' con fracciones simplificadas'}.`,
    answer: ans.vector([px, py]),
    seconds: level === 3 ? 140 : 100,
    hints: [
      r`La proyección es un múltiplo del vector sobre el que se proyecta: $\frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}\,\vec{v}$.`,
      r`Calcula primero $\vec{u}\cdot\vec{v}$ y $\vec{v}\cdot\vec{v}$; el cociente es un número que multiplica a las dos componentes de $\vec{v}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: trabajo con vectores                                           */
/* -------------------------------------------------------------------------- */

function trabajoVectores(rng: Rng, level: Level): Problem {
  let F: V2 = [3, 4];
  let D: V2 = [4, 3];
  let P: V2 = [0, 0];
  let Q: V2 = [0, 0];
  let mag = 5;
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      F = [rng.int(1, 8), rng.int(1, 8)];
      D = [rng.int(1, 8), rng.int(1, 8)];
    } else if (level === 2) {
      F = nzVector(rng, -9, 9);
      P = [rng.int(-5, 5), rng.int(-5, 5)];
      Q = [rng.int(-5, 5), rng.int(-5, 5)];
      D = vsub(Q, P);
    } else {
      F = nzVector(rng, -10, 10);
      const pv = pythVector(rng, 15);
      D = pv.v;
      mag = pv.m;
    }
    if (D[0] === 0 && D[1] === 0) continue;
    const w = vdot(F, D);
    if (w === 0 || Math.abs(w) < 5) continue;
    if (level === 2 && w > 0 && rng.bool(0.4)) continue; // en el nivel 2 salen más trabajos negativos
    break;
  }
  const W = vdot(F, D);
  const fromPoints = level === 2;
  const withComp = level === 3;

  const answer = withComp
    ? ans.multi([
        [r`Trabajo`, ans.num(W, { unit: 'J' })],
        [r`Componente de la fuerza en la dirección del desplazamiento`, ans.frac(Frac.of(W, mag), 1, { unit: 'N' })],
      ])
    : ans.num(W, { unit: 'J' });

  const steps = [];
  if (fromPoints) {
    steps.push(
      step(
        r`Calcula el desplazamiento: punto final menos punto inicial.`,
        r`\vec{D} = \overrightarrow{PQ} = \langle ${Q[0]} - ${fmt.paren(P[0])},\ ${Q[1]} - ${fmt.paren(P[1])} \rangle = ${vecTex(D)}`,
        { prompt: r`¿Cuál es la primera componente del desplazamiento?`, answer: ans.num(D[0]) },
      ),
    );
  }
  steps.push(
    step(
      r`El trabajo de una fuerza constante es el producto punto de la fuerza y el desplazamiento.`,
      r`W = \vec{F}\cdot\vec{D} = ${prod(F[0], D[0])} + ${prod(F[1], D[1])}`,
      fromPoints ? undefined : { prompt: r`¿Cuánto vale el producto de las primeras componentes?`, answer: ans.num(F[0] * D[0]) },
    ),
    step(
      W < 0
        ? r`Suma. El trabajo es negativo: la fuerza se opone, en total, al movimiento.`
        : r`Suma. El trabajo es positivo: la fuerza ayuda, en total, al movimiento.`,
      r`W = ${sum2(F[0] * D[0], F[1] * D[1])} = ${W}\ \text{J}`,
    ),
  );
  if (withComp) {
    steps.push(
      step(
        r`La componente de la fuerza en la dirección del desplazamiento es $\frac{\vec{F}\cdot\vec{D}}{\|\vec{D}\|}$. Aquí $\|\vec{D}\| = \sqrt{${fmt.paren(D[0])}^{2} + ${fmt.paren(D[1])}^{2}} = ${mag}$ m.`,
        r`\text{comp}_{\vec{D}}\vec{F} = \frac{${W}}{${mag}} = ${fmt.frac(W, mag)}\ \text{N}`,
        { prompt: r`¿Cuánto vale $\|\vec{D}\|$?`, answer: ans.num(mag, { unit: 'm' }) },
      ),
    );
  }

  const fTex = fmt.vec(F[0], F[1]);
  return {
    variant: 'trabajo-vectores',
    statement: fromPoints
      ? r`Una fuerza constante $\vec{F} = ${fTex}$ N mueve un objeto en línea recta del punto $P = ${ptTex(P)}$ al punto $Q = ${ptTex(Q)}$ (coordenadas en metros). Calcula el trabajo realizado, en joules.`
      : withComp
        ? r`Una fuerza constante $\vec{F} = ${fTex}$ N mueve un objeto con desplazamiento $\vec{D} = ${vecTex(D)}$ m. Calcula el trabajo realizado (en joules) y la componente de la fuerza en la dirección del desplazamiento (en newtons, como entero o fracción simplificada).`
        : r`Una fuerza constante $\vec{F} = ${fTex}$ N produce un desplazamiento $\vec{D} = ${vecTex(D)}$ m. Calcula el trabajo realizado, en joules.`,
    answer,
    oracle: withComp
      ? [
          { kind: 'value', expr: dotExpr(F, D), part: 0 },
          { kind: 'value', expr: `(${dotExpr(F, D)})/sqrt(${vnorm2(D)})`, part: 1 },
        ]
      : { kind: 'value', expr: dotExpr(F, D) },
    seconds: withComp ? 120 : 70,
    hints: [
      r`El trabajo es el producto punto entre la fuerza y el desplazamiento: multiplica componente con componente y suma.`,
      fromPoints
        ? r`El desplazamiento es el vector de $P$ a $Q$: resta las coordenadas del punto inicial a las del final.`
        : r`Un resultado negativo es posible: significa que la fuerza se opone al movimiento.`,
    ],
    solution: steps,
  };
}

const dotExpr = (u: V2, v: V2): string => `(${u[0]})*(${v[0]}) + (${u[1]})*(${v[1]})`;

/* -------------------------------------------------------------------------- */
/*  Variante 4: trabajo con magnitud y ángulo                                  */
/* -------------------------------------------------------------------------- */

const CONTEXTS = [
  'una persona jala una caja',
  'un tractor arrastra un tronco',
  'un perro jala un trineo',
  'una grúa jala un contenedor',
];

function trabajoAngulo(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(CONTEXTS);

  if (level === 3) {
    // Se conoce el trabajo y se pide el ángulo (cos θ ∈ {1, 1/2, 0, −1/2, −1}).
    const F = 5 * rng.int(2, 16);
    const D = 2 * rng.int(2, 10);
    const theta = rng.pick([0, 60, 90, 120, 180]);
    const cosv = Frac.of({ 0: 1, 60: 1, 90: 0, 120: -1, 180: -1 }[theta] as number, theta === 60 || theta === 120 ? 2 : 1);
    const W = cosv.mul(F * D);
    return {
      variant: 'trabajo-angulo',
      statement: r`Mientras ${ctx}, una fuerza constante de $${F}$ N desplaza el objeto $${D}$ m en línea recta y realiza un trabajo de $${fmt.num(W)}$ J. ¿Qué ángulo $\theta$, con $0^\circ \le \theta \le 180^\circ$, forma la fuerza con el desplazamiento?`,
      answer: ans.num(theta, { unit: 'grados' }),
      oracle: { kind: 'value', expr: `acos((${W.toExpr()})/(${F}*${D}))*180/pi` },
      seconds: 100,
      hints: [
        r`Usa $W = \|\vec{F}\|\,\|\vec{D}\|\cos\theta$ y despeja $\cos\theta$.`,
        r`Cuando tengas $\cos\theta$, busca el ángulo entre $0^\circ$ y $180^\circ$ que tiene ese coseno.`,
      ],
      solution: [
        step(
          r`El trabajo es $W = \|\vec{F}\|\,\|\vec{D}\|\cos\theta$. Despeja el coseno.`,
          r`\cos\theta = \frac{W}{\|\vec{F}\|\,\|\vec{D}\|} = \frac{${fmt.num(W)}}{${F} \cdot ${D}}`,
          { prompt: r`¿Cuánto vale $\|\vec{F}\|\,\|\vec{D}\|$?`, answer: ans.num(F * D) },
        ),
        step(r`Simplifica.`, r`\cos\theta = ${fmt.num(cosv)}`),
        step(
          theta === 90
            ? r`El único ángulo entre $0^\circ$ y $180^\circ$ con coseno $0$ es $90^\circ$: la fuerza es perpendicular al desplazamiento y no realiza trabajo.`
            : theta === 0 || theta === 180
              ? r`El único ángulo entre $0^\circ$ y $180^\circ$ con coseno $${fmt.num(cosv)}$ es $${fmt.deg(theta)}$: la fuerza ${theta === 0 ? 'va exactamente en el sentido del movimiento' : 'va exactamente en sentido contrario al movimiento'}.`
              : r`El ángulo entre $0^\circ$ y $180^\circ$ con coseno $${fmt.num(cosv)}$ es $${fmt.deg(theta)}$.`,
          r`\theta = ${fmt.deg(theta)}`,
        ),
      ],
    };
  }

  const thetas = level === 1 ? [60] : [30, 45, 60, 120, 135, 150];
  const theta = rng.pick(thetas);
  const F = level === 1 ? 5 * rng.int(2, 12) : 10 * rng.int(2, 10);
  const D = 2 * rng.int(2, level === 1 ? 10 : 8);
  const [cosR] = unitDirection(theta);
  const W = { c: cosR.c.mul(F * D), s: cosR.s };
  const wTex = radLatex(W.c, W.s);
  const wExpr = radExpr(W.c, W.s);
  const answer = W.s === 1 ? ans.frac(W.c, 1, { unit: 'J' }) : ans.exact(wExpr, { unit: 'J' });
  const exactNote = W.s === 1 ? '' : ' Escribe el valor exacto.';
  const cosTex = radLatex(cosR.c, cosR.s);

  return {
    variant: 'trabajo-angulo',
    statement: r`Mientras ${ctx}, una fuerza constante de $${F}$ N forma un ángulo de $${fmt.deg(theta)}$ con el desplazamiento, que es de $${D}$ m en línea recta. Calcula el trabajo realizado, en joules.${exactNote}`,
    answer,
    oracle: { kind: 'value', expr: `${F}*${D}*cos(${theta}*pi/180)` },
    seconds: 70,
    hints: [
      r`El trabajo es $W = \|\vec{F}\|\,\|\vec{D}\|\cos\theta$, donde $\theta$ es el ángulo entre la fuerza y el desplazamiento.`,
      theta > 90 ? r`Con un ángulo obtuso el coseno es negativo, así que el trabajo sale negativo.` : r`Usa el valor exacto del coseno del ángulo notable.`,
    ],
    solution: [
      step(r`El trabajo es el producto punto de la fuerza y el desplazamiento: magnitudes por el coseno del ángulo.`, r`W = \|\vec{F}\|\,\|\vec{D}\|\cos\theta`),
      step(
        r`Sustituye los datos y el valor exacto del coseno de $${fmt.deg(theta)}$.`,
        r`W = ${F} \cdot ${D} \cdot ${theta > 90 ? par(cosTex) : cosTex}`,
        { prompt: r`¿Cuánto vale $\cos ${fmt.deg(theta)}$? (valor exacto)`, answer: cosR.s === 1 ? ans.frac(cosR.c) : ans.exact(radExpr(cosR.c, cosR.s)) },
      ),
      step(r`Multiplica.`, r`W = ${wTex}\ \text{J}`),
    ],
  };
}

const par = (s: string): string => (s.startsWith('-') ? String.raw`\left(${s}\right)` : s);

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/proyecciones',

  lesson: {
    intro: r`La **proyección** de un vector $\vec{u}$ sobre otro vector $\vec{v}$ es la «sombra» de $\vec{u}$ sobre la recta de $\vec{v}$: la parte de $\vec{u}$ que apunta en la dirección de $\vec{v}$. Su longitud con signo es la **componente** $\frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|}$. Con esta idea se calcula el **trabajo** de una fuerza: solo cuenta la parte de la fuerza que empuja en la dirección del movimiento.`,

    visual: {
      text: r`En la primera figura, el vector \naranja{naranja} $\vec{u}$ se proyecta sobre el \azul{azul} $\vec{v}$: la «sombra» es el vector \verde{verde}, que se obtiene bajando una perpendicular (línea punteada) desde la punta de $\vec{u}$ hasta la recta de $\vec{v}$. Esa sombra es la proyección vectorial y su longitud, con signo, es la componente.

En la segunda, el objeto se mueve con el desplazamiento \azul{azul} $\vec{D}$ y la fuerza \naranja{naranja} $\vec{F}$ lo jala en diagonal. Solo la componente \verde{verde} de la fuerza, la que va a lo largo de $\vec{D}$, hace trabajo; la parte vertical (punteada) no ayuda ni estorba al movimiento horizontal.`,
      figures: [
        {
          figure: graph({
            x: [-1, 12],
            y: [-1, 10],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 4], arrow: true, color: 'azul', label: r`\vec{v}` },
              { from: [0, 0], to: [10, 5], arrow: true, color: 'naranja', label: r`\vec{u}` },
              { from: [0, 0], to: [6, 8], arrow: true, color: 'verde', label: r`\text{proy}_{\vec{v}}\vec{u}` },
              { from: [10, 5], to: [6, 8], dashed: true, color: 'gris' },
            ],
            alt: `Un vector azul v hacia tres coma cuatro y un vector naranja u hacia diez coma cinco. Una línea punteada va de la punta de u hasta la recta de v y llega al punto seis coma ocho. El vector verde del origen a seis coma ocho es la proyección de u sobre v.`,
          }),
          caption: r`$\vec{u} = \langle 10, 5 \rangle$, $\vec{v} = \langle 3, 4 \rangle$: $\vec{u}\cdot\vec{v} = 50$ y $\vec{v}\cdot\vec{v} = 25$, así que la proyección \verde{$\frac{50}{25}\vec{v} = \langle 6, 8 \rangle$}. Su longitud, $10$, es la componente $\frac{50}{5}$.`,
        },
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [6, 0], arrow: true, color: 'azul', label: r`\vec{D}` },
              { from: [0, 0], to: [4, 3], arrow: true, color: 'naranja', label: r`\vec{F}` },
              { from: [0, 0], to: [4, 0], arrow: true, color: 'verde', label: r`\text{comp}` },
              { from: [4, 0], to: [4, 3], dashed: true, color: 'gris' },
            ],
            alt: `Un desplazamiento azul horizontal de longitud seis y una fuerza naranja hacia cuatro coma tres. Una línea punteada vertical baja de la punta de la fuerza hasta el eje, y la componente verde de la fuerza a lo largo del desplazamiento mide cuatro.`,
          }),
          caption: r`Con $\vec{F} = \langle 4, 3 \rangle$ N y $\vec{D} = \langle 6, 0 \rangle$ m, la componente \verde{$4$ N} hace el trabajo: $W = 4 \cdot 6 = 24$ J, igual que $\vec{F}\cdot\vec{D} = 24 + 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que una linterna ilumina un vector justo desde arriba, en perpendicular a otro vector, y proyecta su sombra sobre él. Esa sombra es la proyección. Su longitud, con signo, es la componente: dice cuánto del primer vector apunta en la dirección del segundo. ' +
        'Para calcularla, haces el producto punto de los dos vectores y lo divides entre la magnitud del segundo. ' +
        'Si quieres la sombra como vector, divides el producto punto entre el producto punto del segundo vector consigo mismo, y multiplicas ese número por el segundo vector. ' +
        'El trabajo de una fuerza se calcula igual: es el producto punto de la fuerza y el desplazamiento. Solo cuenta la parte de la fuerza que empuja en la dirección en que te mueves. Si la fuerza es perpendicular al movimiento, no hace trabajo; si se opone al movimiento, el trabajo es negativo.',
      mnemonic: 'Sombra sobre el segundo: arriba producto punto, abajo el segundo consigo mismo.',
      selfTalk: 'Explica con tus palabras por qué una fuerza perpendicular al desplazamiento no realiza trabajo, usando la idea de la sombra.',
    },

    reading: {
      text: r`**Definiciones.** Sean $\vec{u}$ y $\vec{v} \neq \vec{0}$. La **componente** de $\vec{u}$ sobre $\vec{v}$ es el escalar

$$\text{comp}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|} = \|\vec{u}\|\cos\theta,$$

y la **proyección vectorial** de $\vec{u}$ sobre $\vec{v}$ es el vector

$$\text{proy}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}\,\vec{v} = \left(\text{comp}_{\vec{v}}\vec{u}\right)\frac{\vec{v}}{\|\vec{v}\|}.$$

**Procedimiento.**

1. Calcula $\vec{u}\cdot\vec{v}$.
2. Para la componente, divide entre $\|\vec{v}\|$; para la proyección, divide entre $\vec{v}\cdot\vec{v}$ y multiplica por $\vec{v}$.

**Trabajo.** Si una fuerza constante $\vec{F}$ produce un desplazamiento $\vec{D}$, el trabajo es $W = \vec{F}\cdot\vec{D} = \|\vec{F}\|\,\|\vec{D}\|\cos\theta$, en joules si $\vec{F}$ está en newtons y $\vec{D}$ en metros.

**Notas.**

- La componente es negativa si el ángulo entre los vectores es obtuso; la proyección apunta entonces en sentido contrario a $\vec{v}$.
- $\text{proy}_{\vec{v}}\vec{u}$ es paralela a $\vec{v}$ y $\vec{u} - \text{proy}_{\vec{v}}\vec{u}$ es perpendicular a $\vec{v}$.
- $W > 0$ si la fuerza ayuda al movimiento, $W < 0$ si se opone y $W = 0$ si es perpendicular.
- En general, $\text{proy}_{\vec{v}}\vec{u} \neq \text{proy}_{\vec{u}}\vec{v}$.`,
      terms: [
        { term: 'Componente', def: r`Escalar $\text{comp}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|}$: longitud con signo de la sombra de $\vec{u}$ sobre $\vec{v}$.` },
        { term: 'Proyección vectorial', def: r`Vector $\frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}\,\vec{v}$: la parte de $\vec{u}$ paralela a $\vec{v}$.` },
        { term: 'Trabajo', def: r`$W = \vec{F}\cdot\vec{D}$: energía que una fuerza constante transfiere a lo largo de un desplazamiento; se mide en joules.` },
      ],
    },

    kinesthetic: {
      activity: r`El vector \azul{$\vec{v} = \langle 3, 4 \rangle$} está fijo. Mueve $a$ y $b$ para colocar $\vec{u} = \langle a, b \rangle$ y observa su sombra (la proyección) sobre $\vec{v}$. **Predice** y comprueba: 1) ¿qué $\vec{u}$ hacen que la sombra sea exactamente $\vec{v}$?; 2) ¿qué $\vec{u}$ dan una sombra de longitud cero?; 3) ¿cuándo la componente es negativa y hacia dónde apunta entonces la sombra? Anota el producto punto en cada caso.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -5, max: 5, step: 1, value: 5 },
          { name: 'b', label: 'b', min: -5, max: 5, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [3, 4], arrow: true, color: 'azul', label: r`\vec{v}` },
            { from: [0, 0], to: ['a', 'b'], arrow: true, color: 'naranja', label: r`\vec{u}` },
            { from: [0, 0], to: ['3*(3*a + 4*b)/25', '4*(3*a + 4*b)/25'], arrow: true, color: 'verde' },
            { from: ['a', 'b'], to: ['3*(3*a + 4*b)/25', '4*(3*a + 4*b)/25'], dashed: true, color: 'gris' },
          ],
          alt: `Un vector azul fijo v hacia tres coma cuatro, un vector naranja u que el estudiante controla con a y b, y un vector verde que es la proyección de u sobre v. Una línea punteada va de la punta de u a la punta de la proyección.`,
        }),
        readouts: [
          { label: r`Producto punto $\vec{u}\cdot\vec{v}$`, expr: '3*a + 4*b', decimals: 0 },
          { label: r`Componente $\text{comp}_{\vec{v}}\vec{u}$`, expr: '(3*a + 4*b)/5', decimals: 2 },
          { label: r`Factor $\frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}$`, expr: '(3*a + 4*b)/25', decimals: 2 },
        ],
        prompt: r`La flecha \verde{verde} es $\text{proy}_{\vec{v}}\vec{u}$. Observa que siempre queda sobre la recta de $\vec{v}$ y que la línea punteada es perpendicular a ella.`,
      },
    },

    formulas: [
      r`\text{comp}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\|\vec{v}\|}`,
      r`\text{proy}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}\,\vec{v}`,
      r`W = \vec{F}\cdot\vec{D} = \|\vec{F}\|\,\|\vec{D}\|\cos\theta`,
    ],

    mistakes: [
      {
        wrong: r`$\text{proy}_{\langle 3, 4 \rangle}\langle 1, 2 \rangle = 11\langle 3, 4 \rangle = \langle 33, 44 \rangle$`,
        right: r`$\text{proy}_{\langle 3, 4 \rangle}\langle 1, 2 \rangle = \frac{11}{25}\langle 3, 4 \rangle = \langle \frac{33}{25}, \frac{44}{25} \rangle$`,
        why: r`Falta dividir entre $\vec{v}\cdot\vec{v}$. Si quedara un vector más largo que el original, sospecha: la proyección nunca es más larga que $\vec{u}$.`,
      },
      {
        wrong: r`$\text{proy}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\vec{u}\cdot\vec{u}}\,\vec{u}$`,
        right: r`$\text{proy}_{\vec{v}}\vec{u} = \frac{\vec{u}\cdot\vec{v}}{\vec{v}\cdot\vec{v}}\,\vec{v}$`,
        why: r`Se mezclaron los papeles de los vectores. La proyección *sobre* $\vec{v}$ es paralela a $\vec{v}$, así que divide entre $\vec{v}\cdot\vec{v}$ y multiplica por $\vec{v}$.`,
      },
      {
        wrong: r`Una fuerza de $50$ N que desplaza una caja $10$ m realiza $50 \cdot 10 = 500$ J, sin importar la dirección.`,
        right: r`$W = 50 \cdot 10 \cdot \cos\theta$: si $\theta = 60^\circ$, $W = 250$ J`,
        why: r`Solo la parte de la fuerza en la dirección del desplazamiento hace trabajo, y esa parte es $\|\vec{F}\|\cos\theta$. Si la fuerza se aplica con un ángulo, hay que incluir el coseno.`,
      },
    ],

    realWorld: r`Al jalar una maleta con ruedas, solo la componente de tu fuerza a lo largo del piso la mueve; la parte vertical solo la aligera: hace que apriete menos el piso. Los ingenieros usan proyecciones para descomponer fuerzas sobre rampas y calcular el trabajo de motores y cables.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'proyeccion':
        return proyeccion(rng, level);
      case 'trabajo-vectores':
        return trabajoVectores(rng, level);
      case 'trabajo-angulo':
        return trabajoAngulo(rng, level);
      default:
        return componente(rng, level);
    }
  },
});
