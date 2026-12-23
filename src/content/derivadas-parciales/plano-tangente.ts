/**
 * Planos tangentes, linealización y diferencial total.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, checkProblem, Frac, roundTo } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { at2, d, mono, toEx, toTex, value, wave, type Term } from './_derivadas-parciales-b';

const VARIANTS = ['plano', 'linealizacion', 'aproximacion', 'diferencial'] as const;
type Variant = (typeof VARIANTS)[number];

const VARS = ['x', 'y'];

/** Función con un punto donde f, f_x y f_y son racionales «limpios». */
interface Surface {
  fTex: string;
  fEx: string;
  fxTex: string;
  fxEx: string;
  fyTex: string;
  fyEx: string;
  x0: number;
  y0: number;
  z0: number;
  m: Frac;
  n: Frac;
}

function fromTerms(f: Term[], x0: number, y0: number): Surface {
  const fx = d(f, 'x');
  const fy = d(f, 'y');
  const at = { x: x0, y: y0 };
  return {
    fTex: toTex(f),
    fEx: toEx(f),
    fxTex: toTex(fx),
    fxEx: toEx(fx),
    fyTex: toTex(fy),
    fyEx: toEx(fy),
    x0,
    y0,
    z0: Math.round(value(f, at)),
    m: Frac.of(Math.round(value(fx, at))),
    n: Frac.of(Math.round(value(fy, at))),
  };
}

function polynomial(rng: Rng, level: Level): Surface {
  for (let i = 0; i < 100; i++) {
    let f: Term[];
    if (level === 1) {
      const kind = rng.pick([0, 1, 2]);
      const a = rng.intNZ(-4, 4);
      const b = rng.intNZ(-4, 4);
      if (kind === 0) f = [mono(a, 2, 0), mono(b, 0, 2)];
      else if (kind === 1) f = [mono(a, 2, 0), mono(b, 1, 1)];
      else f = [mono(a, 1, 1), mono(b, 0, 2)];
    } else {
      f = [
        mono(rng.intNZ(-3, 3), 2, rng.int(1, 2)),
        mono(rng.intNZ(-3, 3), 0, rng.int(2, 3)),
        mono(rng.intNZ(-5, 5), 1, 0),
      ];
    }
    const s = fromTerms(f, rng.intNZ(-3, 3), rng.intNZ(-2, 2));
    if (!s.m.isZero() && !s.n.isZero() && Math.abs(s.z0) <= 60 && Math.abs(s.m.toNumber()) <= 40 && Math.abs(s.n.toNumber()) <= 40) return s;
  }
  return fromTerms([mono(1, 2, 0), mono(1, 0, 2)], 1, 2);
}

/** √(x² + y²) en un punto de una terna pitagórica. */
function root(rng: Rng): Surface {
  const [a, b, c] = rng.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]] as const);
  const sx = rng.sign();
  const sy = rng.sign();
  const x0 = sx * a;
  const y0 = sy * b;
  return {
    fTex: r`\sqrt{x^{2} + y^{2}}`,
    fEx: 'sqrt(x^2 + y^2)',
    fxTex: r`\frac{x}{\sqrt{x^{2} + y^{2}}}`,
    fxEx: 'x/sqrt(x^2 + y^2)',
    fyTex: r`\frac{y}{\sqrt{x^{2} + y^{2}}}`,
    fyEx: 'y/sqrt(x^2 + y^2)',
    x0,
    y0,
    z0: c,
    m: Frac.of(x0, c),
    n: Frac.of(y0, c),
  };
}

/** ln(x − k·y) donde el argumento vale 1. */
function logarithm(rng: Rng): Surface {
  const k = rng.pick([2, 3, 4, -2, -3]);
  const y0 = rng.intNZ(-2, 2);
  const x0 = 1 + k * y0;
  const inner = fmt.linear(1, 0, 'x') + ' ' + (k > 0 ? `- ${k}y` : `+ ${-k}y`);
  const innerEx = k > 0 ? `x - ${k}y` : `x + ${-k}y`;
  return {
    fTex: r`\ln(${inner})`,
    fEx: `ln(${innerEx})`,
    fxTex: r`\frac{1}{${inner}}`,
    fxEx: `1/(${innerEx})`,
    fyTex: r`\frac{${-k}}{${inner}}`,
    fyEx: `${-k}/(${innerEx})`,
    x0,
    y0,
    z0: 0,
    m: Frac.of(1),
    n: Frac.of(-k),
  };
}

function exponential(rng: Rng): Surface {
  if (rng.bool()) {
    // x·e^{ky} + b·x², en y = 0.
    const k = rng.pick([1, 2, 3, -1, -2]);
    return fromTerms([wave(rng.intNZ(-3, 3), 'exp', [mono(k, 0, 1)], 1, 0), mono(rng.intNZ(-3, 3), 2, 0)], rng.intNZ(-3, 3), 0);
  }
  // e^{kx + ly} en un punto donde el exponente vale 0.
  const k = rng.pick([1, 2, 3]);
  const l = rng.pick([1, 2, -1, -2, -3]);
  const s = rng.sign();
  return fromTerms([wave(rng.intNZ(-3, 3), 'exp', [mono(k, 1, 0), mono(l, 0, 1)]), mono(rng.intNZ(-3, 3), 1, 1)], s * l, -s * k);
}

function surface(rng: Rng, level: Level): Surface {
  if (level < 3) return polynomial(rng, level);
  for (let i = 0; i < 60; i++) {
    const s = rng.pick([root, logarithm, exponential])(rng);
    if (!s.m.isZero() && !s.n.isZero()) return s;
  }
  return root(rng);
}

/** `x - a` en LaTeX y en el motor. */
const shift = (v: string, a: number): string => (a === 0 ? v : a > 0 ? `${v} - ${a}` : `${v} + ${-a}`);

/** z0 + m(x − x0) + n(y − y0), sin desarrollar. */
function pointForm(s: Surface): string {
  const parts: string[] = [];
  const term = (c: Frac, v: string, a: number): void => {
    const body = a === 0 ? v : `(${shift(v, a)})`;
    const piece = fmt.coef(c.abs(), body);
    if (!parts.length) parts.push(c.sign() < 0 ? `-${piece}` : piece);
    else parts.push(c.sign() < 0 ? `- ${piece}` : `+ ${piece}`);
  };
  if (s.z0 !== 0) parts.push(`${s.z0}`);
  term(s.m, 'x', s.x0);
  term(s.n, 'y', s.y0);
  return parts.join(' ');
}

interface Plane {
  c: Frac;
  tex: string;
  ex: string;
}

function planeOf(s: Surface): Plane {
  const c = Frac.of(s.z0).sub(s.m.mul(s.x0)).sub(s.n.mul(s.y0));
  const list: [Frac, string][] = [[s.m, 'x'], [s.n, 'y'], [c, '']];
  return { c, tex: fmt.terms(list), ex: ex.terms(list) };
}

/** Pasos comunes: valor, derivadas y sustitución en el punto. */
function commonSteps(s: Surface): SolutionStep[] {
  return [
    step(r`Calcula la altura de la superficie en el punto: es el punto de tangencia.`, r`f${at2(s.x0, s.y0)} = ${s.z0}`, {
      prompt: r`¿Cuánto vale $f${at2(s.x0, s.y0)}$, el valor de $z$ en $(x, y) = ${at2(s.x0, s.y0)}$?`,
      answer: ans.num(s.z0),
    }),
    step(r`Deriva parcialmente, con la otra variable constante.`, r`f_x = ${s.fxTex}, \qquad f_y = ${s.fyTex}`),
    step(
      r`Evalúa las parciales en $${at2(s.x0, s.y0)}$: son las pendientes del plano en las direcciones $x$ y $y$.`,
      r`f_x${at2(s.x0, s.y0)} = ${fmt.num(s.m)}, \qquad f_y${at2(s.x0, s.y0)} = ${fmt.num(s.n)}`,
      { prompt: r`¿Cuánto vale $f_x${at2(s.x0, s.y0)}$?`, answer: ans.frac(s.m.n, s.m.d) },
    ),
  ];
}

const seconds = (level: Level): number => (level === 1 ? 110 : level === 2 ? 150 : 200);

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: plano tangente y linealización                            */
/* -------------------------------------------------------------------------- */

function traps(s: Surface, p: Plane, prefix: string) {
  const out: { answer: string; message: string }[] = [];
  const noShift: [Frac, string][] = [[s.m, 'x'], [s.n, 'y'], [Frac.of(s.z0), '']];
  if (!p.c.equals(s.z0)) {
    out.push({ answer: `${prefix}${ex.terms(noShift)}`, message: r`Falta restar las coordenadas del punto: es $f_x\,(x - a) + f_y\,(y - b)$, no $f_x\,x + f_y\,y$.` });
  }
  if (s.z0 !== 0) {
    out.push({ answer: `${prefix}${ex.terms([[s.m, 'x'], [s.n, 'y'], [p.c.sub(s.z0), '']])}`, message: r`Olvidaste sumar la altura $f(a, b)$: el plano debe pasar por el punto de la superficie.` });
  }
  return out;
}

function plano(rng: Rng, level: Level): Problem {
  const s = surface(rng, level);
  const p = planeOf(s);
  return {
    variant: 'plano',
    statement: r`Halla la ecuación del plano tangente a la superficie $z = ${s.fTex}$ en el punto donde $(x, y) = ${at2(s.x0, s.y0)}$.`,
    answer: ans.eq('z', p.ex, 'implicit', ['x', 'y', 'z']),
    answerLatex: r`z = ${p.tex}`,
    oracle: { kind: 'tangent', f: s.fEx, at: { x: s.x0, y: s.y0 } },
    traps: traps(s, p, 'z = '),
    seconds: seconds(level),
    hints: [
      r`El plano es $z - z_0 = f_x(a, b)\,(x - a) + f_y(a, b)\,(y - b)$.`,
      r`Necesitas las dos derivadas parciales evaluadas en $${at2(s.x0, s.y0)}$.`,
    ],
    solution: [
      ...commonSteps(s),
      step(r`Sustituye en $z = f(a, b) + f_x(a, b)(x - a) + f_y(a, b)(y - b)$.`, r`z = ${pointForm(s)}`),
      step(r`Desarrolla y junta las constantes.`, r`z = ${p.tex}`),
    ],
  };
}

function linealizacion(rng: Rng, level: Level): Problem {
  const s = surface(rng, level);
  const p = planeOf(s);
  return {
    variant: 'linealizacion',
    statement: r`Halla la linealización $L(x, y)$ de $f(x, y) = ${s.fTex}$ en el punto $${at2(s.x0, s.y0)}$.`,
    answer: ans.expr(p.ex, { vars: VARS }),
    answerLatex: r`L(x, y) = ${p.tex}`,
    oracle: { kind: 'tangent', f: s.fEx, at: { x: s.x0, y: s.y0 } },
    traps: traps(s, p, ''),
    seconds: seconds(level),
    hints: [r`$L(x, y) = f(a, b) + f_x(a, b)\,(x - a) + f_y(a, b)\,(y - b)$.`],
    solution: [
      ...commonSteps(s),
      step(r`La linealización es la altura del plano tangente.`, r`L(x, y) = ${pointForm(s)}`),
      step(r`Simplifica.`, r`L(x, y) = ${p.tex}`),
    ],
  };
}

/** Deja solo las trampas que el calificador marca como incorrectas (no «casi»). */
function realTraps(res: number, list: { answer: string; message: string }[]) {
  const answer = ans.num(res);
  const probe = { statement: '', answer, solution: [], variant: '' };
  return list.filter((t) => checkProblem(probe, t.answer).verdict === 'incorrect');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: aproximar un valor                                             */
/* -------------------------------------------------------------------------- */

function aproximacion(rng: Rng, level: Level): Problem {
  let s: Surface;
  if (level === 1) s = polynomial(rng, 1);
  else if (level === 2) s = rng.bool() ? root(rng) : polynomial(rng, 1);
  else s = rng.pick([root, logarithm, exponential])(rng);
  const sizes = level === 1 ? [0.1, 0.2] : level === 2 ? [0.01, 0.02, 0.03, 0.05, 0.1] : [0.01, 0.02, 0.03, 0.04, 0.05];
  let dx = 0.1;
  let dy = -0.1;
  let res = 0;
  for (let i = 0; i < 60; i++) {
    dx = rng.sign() * rng.pick(sizes);
    dy = rng.sign() * rng.pick(sizes);
    res = roundTo(s.z0 + s.m.toNumber() * dx + s.n.toNumber() * dy, 6);
    if (Math.abs(res - s.z0) > 1e-9) break;
  }
  const x1 = roundTo(s.x0 + dx, 4);
  const y1 = roundTo(s.y0 + dy, 4);
  const mdx = roundTo(s.m.toNumber() * dx, 6);
  const ndy = roundTo(s.n.toNumber() * dy, 6);
  const swapped = roundTo(s.z0 + s.m.toNumber() * dy + s.n.toNumber() * dx, 6);

  return {
    variant: 'aproximacion',
    statement: r`Sea $f(x, y) = ${s.fTex}$. Usa la linealización de $f$ en $${at2(s.x0, s.y0)}$ para aproximar $f(${x1}, ${y1})$. Escribe el valor que da la aproximación lineal, con todos sus decimales.`,
    answer: ans.num(res),
    oracle: { kind: 'value', expr: `${s.z0} + (${s.m.toExpr()})*((${x1}) - (${s.x0})) + (${s.n.toExpr()})*((${y1}) - (${s.y0}))` },
    traps: realTraps(res, [{ answer: String(swapped), message: r`Cruzaste los incrementos: $f_x$ multiplica a $\Delta x$ y $f_y$ a $\Delta y$.` }]),
    calc: true,
    seconds: seconds(level),
    hints: [r`$f(a + \Delta x, b + \Delta y) \approx f(a, b) + f_x(a, b)\,\Delta x + f_y(a, b)\,\Delta y$.`, r`Los incrementos son $\Delta x = ${dx}$ y $\Delta y = ${dy}$.`],
    solution: [
      ...commonSteps(s),
      step(r`Calcula cuánto te alejas del punto en cada dirección.`, r`\Delta x = ${x1} - ${fmt.paren(s.x0)} = ${dx}, \qquad \Delta y = ${y1} - ${fmt.paren(s.y0)} = ${dy}`),
      step(
        r`Suma a la altura conocida el cambio que predice el plano tangente.`,
        r`f(${x1}, ${y1}) \approx ${s.z0} + ${fmt.paren(s.m)}(${dx}) + ${fmt.paren(s.n)}(${dy}) = ${s.z0} ${fmt.signed(mdx)} ${fmt.signed(ndy)} = ${res}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: diferencial total                                              */
/* -------------------------------------------------------------------------- */

function diferencialGeneral(rng: Rng): Problem {
  const f: Term[] = [
    mono(rng.intNZ(-5, 5), rng.int(2, 4), rng.int(1, 3)),
    mono(rng.intNZ(-5, 5), 0, rng.int(2, 4)),
    mono(rng.intNZ(-6, 6), rng.int(1, 3), 0),
  ];
  const fx = d(f, 'x');
  const fy = d(f, 'y');
  return {
    variant: 'diferencial',
    statement: r`Halla la diferencial total de $z = ${toTex(f)}$. Completa los coeficientes de $dz = A\,dx + B\,dy$.`,
    answer: ans.multi([
      [r`$A =$ (coeficiente de $dx$)`, ans.expr(toEx(fx), { vars: VARS })],
      [r`$B =$ (coeficiente de $dy$)`, ans.expr(toEx(fy), { vars: VARS })],
    ]),
    oracle: [
      { kind: 'partial', f: toEx(f), wrt: ['x'], part: 0 },
      { kind: 'partial', f: toEx(f), wrt: ['y'], part: 1 },
    ],
    seconds: 80,
    hints: [r`La diferencial total es $dz = f_x\,dx + f_y\,dy$.`],
    solution: [
      step(r`La diferencial total suma el cambio debido a cada variable: $dz = f_x\,dx + f_y\,dy$.`),
      step(r`Deriva respecto a $x$ con $y$ constante.`, r`f_x = ${toTex(fx)}`, { prompt: r`¿Cuánto vale $f_x$?`, answer: ans.expr(toEx(fx), { vars: VARS }) }),
      step(r`Deriva respecto a $y$ con $x$ constante.`, r`f_y = ${toTex(fy)}`),
      step(r`Junta las dos partes.`, r`dz = \left(${toTex(fx)}\right)dx + \left(${toTex(fy)}\right)dy`),
    ],
  };
}

function diferencialNumerica(rng: Rng): Problem {
  const s = polynomial(rng, 2);
  let dx = 0.1;
  let dy = -0.1;
  let res = 0;
  for (let i = 0; i < 60; i++) {
    dx = rng.sign() * rng.pick([0.01, 0.02, 0.05, 0.1]);
    dy = rng.sign() * rng.pick([0.01, 0.02, 0.05, 0.1]);
    res = roundTo(s.m.toNumber() * dx + s.n.toNumber() * dy, 6);
    if (res !== 0) break;
  }
  const swapped = roundTo(s.m.toNumber() * dy + s.n.toNumber() * dx, 6);
  return {
    variant: 'diferencial',
    statement: r`Sea $z = ${s.fTex}$. Calcula la diferencial $dz$ cuando $(x, y) = ${at2(s.x0, s.y0)}$, $dx = ${dx}$ y $dy = ${dy}$.`,
    answer: ans.num(res),
    oracle: { kind: 'value', expr: `(${s.fxEx})*(${dx}) + (${s.fyEx})*(${dy})`, at: { x: s.x0, y: s.y0 } },
    traps: realTraps(res, [{ answer: String(swapped), message: r`Cruzaste los incrementos: $f_x$ va con $dx$ y $f_y$ con $dy$.` }]),
    calc: true,
    seconds: 110,
    hints: [r`$dz = f_x(x, y)\,dx + f_y(x, y)\,dy$: primero las parciales, luego el punto.`],
    solution: [
      step(r`Halla las parciales.`, r`f_x = ${s.fxTex}, \qquad f_y = ${s.fyTex}`),
      step(r`Evalúalas en $${at2(s.x0, s.y0)}$.`, r`f_x = ${fmt.num(s.m)}, \qquad f_y = ${fmt.num(s.n)}`, {
        prompt: r`¿Cuánto vale $f_x${at2(s.x0, s.y0)}$?`,
        answer: ans.frac(s.m.n, s.m.d),
      }),
      step(r`Multiplica cada parcial por su incremento y suma.`, r`dz = ${fmt.paren(s.m)}(${dx}) + ${fmt.paren(s.n)}(${dy}) = ${res}`),
    ],
  };
}

function errorCaja(rng: Rng): Problem {
  const [a, b, c] = rng.distinctInts(3, 4, 30) as [number, number, number];
  const e = rng.pick([0.1, 0.2, 0.05, 0.3]);
  const sum = b * c + a * c + a * b;
  const res = roundTo(sum * e, 6);
  return {
    variant: 'diferencial',
    statement: r`Las aristas de una caja rectangular miden $${a}$, $${b}$ y $${c}$ cm, cada una con un error máximo de $${e}$ cm. Usa la diferencial total para estimar el error máximo en el volumen (en $\text{cm}^{3}$).`,
    answer: ans.num(res, { unit: 'cm³' }),
    oracle: { kind: 'value', expr: `(${b}*${c} + ${a}*${c} + ${a}*${b})*${e}` },
    calc: true,
    seconds: 150,
    hints: [r`El volumen es $V = xyz$. Su diferencial es $dV = yz\,dx + xz\,dy + xy\,dz$.`, r`El error máximo se presenta cuando los tres errores tienen el mismo signo: usa $dx = dy = dz = ${e}$.`],
    solution: [
      step(r`Escribe el volumen como función de las tres aristas y su diferencial total.`, r`V = xyz, \qquad dV = yz\,dx + xz\,dy + xy\,dz`),
      step(r`Evalúa los coeficientes en las medidas dadas.`, r`yz = ${b * c}, \quad xz = ${a * c}, \quad xy = ${a * b}`, {
        prompt: r`¿Cuánto vale la suma $yz + xz + xy$?`,
        answer: ans.num(sum),
      }),
      step(r`Para el peor caso, los tres errores valen $${e}$ y suman en el mismo sentido.`, r`dV = ${sum}(${e}) = ${res}\ \text{cm}^{3}`),
    ],
  };
}

function errorCilindro(rng: Rng): Problem {
  const radius = rng.int(3, 12);
  const h = rng.int(5, 30);
  const dr = rng.pick([0.1, 0.2, 0.05]);
  const dh = rng.pick([0.1, 0.2, 0.3].filter((v) => v !== dr));
  const a = 2 * radius * h;
  const b = radius * radius;
  const k = roundTo(a * dr + b * dh, 6);
  return {
    variant: 'diferencial',
    statement: r`Un cilindro tiene radio $${radius}$ cm y altura $${h}$ cm. Los errores máximos son $${dr}$ cm en el radio y $${dh}$ cm en la altura. Usa la diferencial total para estimar el error máximo en el volumen. Escribe la respuesta en términos de $\pi$ (en $\text{cm}^{3}$).`,
    answer: ans.exact(`${k}pi`, { unit: 'cm³' }),
    oracle: { kind: 'value', expr: `(2*${radius}*${h}*${dr} + ${radius}^2*${dh})*pi` },
    calc: true,
    seconds: 170,
    hints: [r`$V = \pi r^{2} h$. Entonces $dV = 2\pi r h\,dr + \pi r^{2}\,dh$.`],
    solution: [
      step(r`Deriva el volumen $V = \pi r^{2} h$ respecto a cada medida.`, r`dV = 2\pi r h\,dr + \pi r^{2}\,dh`),
      step(r`Evalúa los coeficientes en $r = ${radius}$ y $h = ${h}$.`, r`2\pi r h = ${a}\pi, \qquad \pi r^{2} = ${b}\pi`, {
        prompt: r`¿Qué número multiplica a $\pi$ en $2\pi r h$?`,
        answer: ans.num(a),
      }),
      step(r`Sustituye los errores máximos, ambos con el mismo signo.`, r`dV = ${a}\pi (${dr}) + ${b}\pi (${dh}) = ${k}\pi\ \text{cm}^{3}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/plano-tangente',

  lesson: {
    intro: r`El **plano tangente** es a una superficie lo que la recta tangente es a una curva: el plano que mejor la imita cerca de un punto. Sus pendientes son las derivadas parciales. Con él puedes estimar valores difíciles (**linealización**) y calcular cuánto cambia una función cuando sus variables cambian un poco (**diferencial total**).`,

    visual: {
      text: r`En la primera figura, la \azul{superficie} $z = x^{2} + y^{2}$ y el \naranja{plano tangente} en el \rojo{punto} $(1, 1, 2)$. Muy cerca del punto casi no se distinguen; lejos se separan.

La segunda figura es el corte $y = 1$: la \azul{curva} $z = x^{2} + 1$ y su \naranja{recta tangente}, de pendiente $f_x(1, 1) = 2$. El plano junta esa pendiente con la del corte $x = 1$, que es $f_y(1, 1) = 2$:

$$\naranja{z} = 2 + \naranja{2}(x - 1) + \naranja{2}(y - 1)$$`,
      figures: [
        {
          figure: space({
            x: [-1, 2.5],
            y: [-1, 2.5],
            z: [-2, 8],
            surfaces: [
              { expr: 'x^2 + y^2', color: 'azul' },
              { expr: '2x + 2y - 2', color: 'naranja' },
            ],
            points: [{ at: [1, 1, 2], label: r`(1,1,2)`, color: 'rojo' }],
            alt: 'Un paraboloide azul y un plano naranja que lo toca en un solo punto rojo, el uno, uno, dos.',
          }),
          caption: r`El plano toca la superficie en el punto rojo y va en la misma dirección que ella.`,
        },
        {
          figure: graph({
            x: [-2, 3],
            y: [-2, 8],
            fns: [
              { expr: 'x^2 + 1', color: 'azul' },
              { expr: '2x', color: 'naranja' },
            ],
            points: [{ x: 1, y: 2, color: 'rojo', label: r`(1, 2)` }],
            alt: 'Una parábola azul y su recta tangente naranja en el punto uno, dos.',
          }),
          caption: r`El corte $y = 1$: cerca de $x = 1$, la recta y la curva casi coinciden.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás de pie en una colina suave. Si miras solo el pedacito de suelo bajo tus pies, parece plano. Ese suelo plano imaginario, prolongado en todas direcciones, es el plano tangente. ' +
        'Para construirlo necesitas tres datos: la altura donde estás, la pendiente al caminar en la dirección de equis y la pendiente al caminar en la dirección de ye. Esas pendientes son las derivadas parciales en tu punto. ' +
        'La receta se dice así: altura inicial, más la pendiente en equis por lo que te moviste en equis, más la pendiente en ye por lo que te moviste en ye. ' +
        'Si usas esa receta para adivinar la altura cerca de ti, estás linealizando. Y si solo te interesa cuánto cambió la altura, sumas las dos últimas partes: eso es la diferencial total. ' +
        'Cuanto más cerca te quedes del punto, mejor será la estimación.',
      mnemonic: 'Altura, más pendiente por paso en equis, más pendiente por paso en ye.',
      selfTalk: '¿Por qué la aproximación con el plano tangente funciona bien cerca del punto y mal lejos de él?',
    },

    reading: {
      text: r`**Definición.** Si $f_x$ y $f_y$ son continuas cerca de $(a, b)$, el plano tangente a $z = f(x, y)$ en $(a, b, f(a, b))$ es

$$z = f(a, b) + f_x(a, b)(x - a) + f_y(a, b)(y - b).$$

**Linealización.** $L(x, y)$ es el lado derecho de esa ecuación, y cerca de $(a, b)$ se tiene $f(x, y) \approx L(x, y)$.

**Diferencial total.** Para $z = f(x, y)$,

$$dz = f_x(x, y)\,dx + f_y(x, y)\,dy.$$

**Procedimiento.**

1. Calcula $f(a, b)$.
2. Deriva parcialmente y evalúa $f_x(a, b)$ y $f_y(a, b)$.
3. Sustituye en la fórmula del plano.
4. Para aproximar, usa $\Delta x = x - a$ y $\Delta y = y - b$.

**Notas.**

- $dz$ aproxima el cambio real $\Delta z = f(a + dx, b + dy) - f(a, b)$.
- Para tres variables, $dw = f_x\,dx + f_y\,dy + f_z\,dz$.
- El error máximo se estima dando a cada incremento el signo que hace sumar a los términos.`,
      terms: [
        { term: 'Plano tangente', def: r`Plano que pasa por un punto de la superficie y contiene las rectas tangentes a sus cortes en ese punto.` },
        { term: 'Linealización', def: r`Función lineal $L(x, y)$ cuya gráfica es el plano tangente.` },
        { term: 'Diferencial total', def: r`Cambio estimado $dz = f_x\,dx + f_y\,dy$.` },
      ],
    },

    kinesthetic: {
      activity: r`Trabaja con el corte $y = 1$ de $f(x, y) = x^{2} + y^{2}$. Elige el punto de tangencia con $a$ y aléjate una distancia $h$. **Antes** de mirar las lecturas, calcula a mano $L = f(a, 1) + f_x(a, 1)\,h$. Compara con el valor real. Ahora reduce $h$ a la mitad: ¿qué le pasa al error?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -1.5, max: 1.5, step: 0.25, value: 1 },
          { name: 'h', label: 'h', min: -1, max: 1, step: 0.25, value: 0.5 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-4, 9],
          fns: [
            { expr: 'x^2 + 1', color: 'azul' },
            { expr: 'a^2 + 1 + 2*a*(x - a)', color: 'naranja' },
          ],
          points: [
            { x: 'a', y: 'a^2 + 1', color: 'rojo' },
            { x: 'a + h', y: '(a+h)^2 + 1', color: 'azul' },
            { x: 'a + h', y: 'a^2 + 1 + 2*a*h', color: 'naranja' },
          ],
          alt: 'Una parábola azul con su recta tangente naranja en un punto rojo, y los puntos de la curva y de la recta a una distancia h.',
        }),
        readouts: [
          { label: r`Valor real $f(a+h, 1)$`, expr: '(a+h)^2 + 1', decimals: 4 },
          { label: r`Aproximación $L$`, expr: 'a^2 + 1 + 2*a*h', decimals: 4 },
          { label: r`Error`, expr: 'h^2', decimals: 4 },
        ],
        prompt: r`El \azul{punto azul} es el valor real y el \naranja{naranja}, la aproximación.`,
      },
    },

    formulas: [
      r`z = f(a,b) + f_x(a,b)(x-a) + f_y(a,b)(y-b)`,
      r`dz = f_x\,dx + f_y\,dy`,
    ],

    mistakes: [
      {
        wrong: r`$z = f_x\,(x - a) + f_y\,(y - b)$`,
        right: r`$z = f(a, b) + f_x\,(x - a) + f_y\,(y - b)$`,
        why: r`Sin la altura $f(a, b)$ el plano no pasa por el punto de la superficie.`,
      },
      {
        wrong: r`Dejar $f_x = 2x$ dentro de la ecuación del plano: $z = 2 + 2x(x - 1) + \dots$`,
        right: r`Evaluar primero: $f_x(1, 1) = 2$.`,
        why: r`Las pendientes del plano son números fijos. Si quedan variables, la ecuación ya no es la de un plano.`,
      },
    ],

    realWorld: r`Los ingenieros usan la diferencial total para estimar cómo se propagan los errores de medición al calcular volúmenes, resistencias o densidades.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'plano':
        return plano(rng, level);
      case 'linealizacion':
        return linealizacion(rng, level);
      case 'aproximacion':
        return aproximacion(rng, level);
      default:
        if (level === 1) return diferencialGeneral(rng);
        if (level === 2) return diferencialNumerica(rng);
        return rng.bool() ? errorCaja(rng) : errorCilindro(rng);
    }
  },
});
