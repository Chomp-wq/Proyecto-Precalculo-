/**
 * Modelar con funciones: expresar una cantidad (área, volumen, costo, distancia) en términos de una sola variable.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly, NAMES, simplifySqrt } from '@/content/kit';
import type { GraphSegment, GraphSpec, Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['cerca', 'caja', 'negocio', 'distancia'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Diagramas                                                                  */
/* -------------------------------------------------------------------------- */

type FenceKind = 'full' | 'river' | 'divided';

/** Rectángulo de cerca: verticales de longitud x (naranja) y horizontales de longitud y (verde). */
function fenceFig(kind: FenceKind): GraphSpec {
  const W = 8;
  const H = 5;
  const vert = (at: number, label?: string): GraphSegment => ({ from: [at, 0], to: [at, H], color: 'naranja', ...(label ? { label } : {}) });
  const segs: GraphSegment[] = [vert(0, 'x'), vert(W), { from: [0, H], to: [W, H], color: 'verde', label: 'y' }];
  if (kind === 'divided') segs.push(vert(W / 2));
  segs.push(
    kind === 'river'
      ? { from: [0, 0], to: [W, 0], color: 'azul', label: r`\text{río}`, dashed: true }
      : { from: [0, 0], to: [W, 0], color: 'verde' },
  );
  return graph({
    x: [-1.5, 9.5],
    y: [-1, 6.5],
    axes: false,
    grid: false,
    segments: segs,
    alt:
      kind === 'full'
        ? 'Rectángulo visto desde arriba. Los lados verticales, en naranja, miden equis y los horizontales, en verde, miden i griega.'
        : kind === 'river'
          ? 'Rectángulo junto a un río. El lado de abajo, punteado, es el río y no lleva cerca. Los dos lados verticales, en naranja, miden equis y el lado de arriba, en verde, mide i griega.'
          : 'Rectángulo dividido en dos corrales por una cerca vertical en el centro. Hay tres segmentos verticales en naranja que miden equis y dos horizontales en verde que miden i griega.',
  });
}

/** Lámina rectangular con un cuadrado de lado x recortado en cada esquina. */
function sheetFig(L: number, W: number): GraphSpec {
  const a = 10;
  const b = (10 * W) / L;
  const c = 1.4;
  const dash = (f: [number, number], t: [number, number]) => ({ from: f, to: t, color: 'rojo' as const, dashed: true });
  return graph({
    x: [-2, 12],
    y: [-1.5, b + 1.5],
    axes: false,
    grid: false,
    segments: [
      { from: [0, 0], to: [a, 0], color: 'azul', label: r`${L}\ \text{cm}` },
      { from: [0, 0], to: [0, b], color: 'azul', label: r`${W}\ \text{cm}` },
      { from: [a, 0], to: [a, b], color: 'azul' },
      { from: [0, b], to: [a, b], color: 'azul' },
      { ...dash([c, 0], [c, c]), label: 'x' },
      dash([0, c], [c, c]),
      dash([a - c, 0], [a - c, c]),
      dash([a - c, c], [a, c]),
      dash([0, b - c], [c, b - c]),
      dash([c, b - c], [c, b]),
      dash([a - c, b - c], [a, b - c]),
      dash([a - c, b - c], [a - c, b]),
    ],
    alt: 'Lámina rectangular vista desde arriba. En cada esquina hay un cuadrado recortado, dibujado con líneas punteadas rojas, de lado equis.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cercas, perímetro y área                                       */
/* -------------------------------------------------------------------------- */

function cerca(rng: Rng, level: Level): Problem {
  const who = rng.pick(NAMES);
  if (level === 1) {
    const P = rng.pick([20, 24, 30, 36, 40, 48, 60]);
    const half = P / 2;
    const A = Poly.of(-1, half, 0);
    return {
      variant: 'cerca',
      statement: r`${who} quiere cercar un jardín rectangular y dispone de $${P}$ metros de malla, que usará toda alrededor del jardín. Si uno de los lados mide $x$ metros, expresa el área $A$ del jardín (en m²) como función de $x$.`,
      figure: fenceFig('full'),
      answer: ans.expr(A.toExpr('x')),
      answerLatex: r`A(x) = ${A.toLatex('x')}`,
      oracle: { kind: 'equiv', expr: `x*((${P} - 2x)/2)` },
      seconds: 120,
      hints: [
        r`Llama $y$ al otro lado. El perímetro es $2x + 2y = ${P}$: despeja $y$ en términos de $x$.`,
        r`El área de un rectángulo es base por altura: $A = x \cdot y$. Sustituye aquí el valor de $y$ que obtuviste.`,
      ],
      solution: [
        step(r`Haz un dibujo y nombra las medidas: un lado mide $x$ y el otro lo llamamos $y$. Como se usa toda la malla, el perímetro vale $${P}$.`, r`2x + 2y = ${P}`),
        step(
          r`El área depende de dos medidas, pero queremos una sola variable. Usa el perímetro para despejar $y$ en términos de $x$.`,
          r`y = ${half} - x`,
          { prompt: r`¿Cuánto vale $y$ en términos de $x$?`, answer: ans.expr(`${half} - x`) },
        ),
        step(r`Escribe el área y sustituye $y$.`, r`A(x) = x \cdot y = x(${half} - x) = ${A.toLatex('x')}`),
      ],
    };
  }

  if (level === 2) {
    const Ltot = rng.pick([40, 60, 80, 100, 120, 160]);
    const A = Poly.of(-2, Ltot, 0);
    const half = Ltot / 2;
    return {
      variant: 'cerca',
      statement: r`${who} tiene $${Ltot}$ metros de cerca para hacer un corral rectangular junto a un río; el lado del río no necesita cerca. Si los dos lados perpendiculares al río miden $x$ metros cada uno, expresa el área $A$ del corral (en m²) como función de $x$ y escribe el dominio de $x$ (los valores que tienen sentido) en notación de intervalos.`,
      figure: fenceFig('river'),
      answer: ans.multi([
        [r`Área $A(x)$`, ans.expr(A.toExpr('x'))],
        [r`Dominio de $x$`, ans.interval(`(0, ${half})`)],
      ]),
      answerLatex: r`A(x) = ${A.toLatex('x')},\quad x \in (0,\ ${half})`,
      oracle: { kind: 'equiv', expr: `x*(${Ltot} - 2x)`, part: 0 },
      seconds: 150,
      hints: [
        r`La cerca cubre dos lados de longitud $x$ y un lado de longitud $y$ (el lado paralelo al río): $2x + y = ${Ltot}$.`,
        r`Para el dominio, las dos medidas deben ser positivas: $x > 0$ y también $y > 0$.`,
      ],
      solution: [
        step(r`Nombra $y$ al lado paralelo al río. La cerca cubre dos lados de longitud $x$ y uno de longitud $y$, así que esa suma es la cerca disponible.`, r`2x + y = ${Ltot}`),
        step(
          r`Despeja $y$ para que el área dependa solo de $x$.`,
          r`y = ${Ltot} - 2x`,
          { prompt: r`¿Cuánto vale $y$ en términos de $x$?`, answer: ans.expr(`${Ltot} - 2x`) },
        ),
        step(r`El área es $A = x \cdot y$. Sustituye.`, r`A(x) = x(${Ltot} - 2x) = ${A.toLatex('x')}`),
        step(
          r`Dominio: una longitud no puede ser cero ni negativa. Pedimos $x > 0$ y $y = ${Ltot} - 2x > 0$, es decir, $x < ${half}$.`,
          r`0 < x < ${half}`,
          { prompt: r`¿Cuál es el valor máximo (que $x$ no alcanza) del dominio?`, answer: ans.num(half) },
        ),
      ],
    };
  }

  const Ltot = rng.pick([60, 72, 90, 108, 120, 150]);
  const A = Poly.of(Frac.of(-3, 2), Ltot / 2, 0);
  const top = Ltot / 3;
  return {
    variant: 'cerca',
    statement: r`${who} tiene $${Ltot}$ metros de cerca para hacer un corral rectangular dividido en dos corrales iguales por una cerca interior, como muestra la figura: hay tres segmentos de longitud $x$ y dos de longitud $y$. Expresa el área total $A$ (en m²) como función de $x$ y escribe el dominio de $x$ en notación de intervalos.`,
    figure: fenceFig('divided'),
    answer: ans.multi([
      [r`Área $A(x)$`, ans.expr(A.toExpr('x'))],
      [r`Dominio de $x$`, ans.interval(`(0, ${top})`)],
    ]),
    answerLatex: r`A(x) = ${A.toLatex('x')},\quad x \in (0,\ ${top})`,
    oracle: { kind: 'equiv', expr: `x*(${Ltot} - 3x)/2`, part: 0 },
    seconds: 200,
    hints: [
      r`Cuenta cuánta cerca se usa: tres segmentos de longitud $x$ y dos de longitud $y$. Esa suma es $${Ltot}$.`,
      r`Despeja $y$ de esa ecuación y sustitúyelo en $A = x \cdot y$. Cuidado: $y$ queda como una fracción con denominador $2$.`,
    ],
    solution: [
      step(r`La cerca cubre tres segmentos de longitud $x$ (los dos lados y la cerca interior) y dos de longitud $y$.`, r`3x + 2y = ${Ltot}`),
      step(
        r`Despeja $y$ en términos de $x$.`,
        r`y = \frac{${Ltot} - 3x}{2}`,
        { prompt: r`¿Cuánto vale $y$ en términos de $x$?`, answer: ans.expr(`(${Ltot} - 3x)/2`) },
      ),
      step(r`El área total es base por altura. Sustituye $y$ y reparte.`, r`A(x) = x \cdot \frac{${Ltot} - 3x}{2} = ${A.toLatex('x')}`),
      step(
        r`Dominio: $x > 0$ y $y > 0$. De $y = \frac{${Ltot} - 3x}{2} > 0$ se obtiene $x < ${top}$.`,
        r`0 < x < ${top}`,
        { prompt: r`¿Qué valor no puede alcanzar $x$ como máximo?`, answer: ans.num(top) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cajas y volumen                                                */
/* -------------------------------------------------------------------------- */

function caja(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const V0 = rng.pick([32, 108, 256, 500, 864, 1372]);
    const S = `x^2 + ${4 * V0}/x`;
    return {
      variant: 'caja',
      statement: r`Se quiere construir una caja sin tapa, con base cuadrada de lado $x$ cm y un volumen de $${V0}$ cm³. Expresa el área total del material $S$ (base y cuatro lados, en cm²) como función de $x$ y escribe el dominio de $x$ en notación de intervalos.`,
      answer: ans.multi([
        [r`Área $S(x)$`, ans.expr(S)],
        [r`Dominio de $x$`, ans.interval('(0, inf)')],
      ]),
      answerLatex: r`S(x) = x^{2} + \frac{${4 * V0}}{x},\quad x \in (0,\ \infty)`,
      oracle: { kind: 'equiv', expr: `x^2 + 4*x*(${V0}/x^2)`, part: 0 },
      seconds: 200,
      hints: [
        r`El volumen es (área de la base) por altura: $${V0} = x^2 \cdot h$. Despeja la altura $h$ en términos de $x$.`,
        r`El material es la base ($x^2$) más cuatro lados, cada uno un rectángulo de $x$ por $h$.`,
      ],
      solution: [
        step(r`Llama $h$ a la altura. El volumen de una caja es área de la base por altura.`, r`x^{2}h = ${V0}`),
        step(
          r`Despeja $h$ para eliminar esa variable.`,
          r`h = \frac{${V0}}{x^{2}}`,
          { prompt: r`¿Cuánto vale $h$ en términos de $x$?`, answer: ans.expr(`${V0}/x^2`) },
        ),
        step(
          r`El material es la base más los cuatro lados (cada lado mide $x$ por $h$). Sustituye $h$ y simplifica.`,
          r`S = x^{2} + 4xh = x^{2} + 4x \cdot \frac{${V0}}{x^{2}} = x^{2} + \frac{${4 * V0}}{x}`,
        ),
        step(r`Dominio: el lado de la base debe ser positivo, y no hay otro límite (la altura se ajusta).`, r`x > 0`),
      ],
    };
  }

  // Niveles 1 y 2: lámina de la que se recortan cuadrados en las esquinas.
  const square = level === 1;
  const Ws = rng.pick([12, 16, 18, 20, 24]);
  const Ls = square ? Ws : rng.pick([Ws + 4, Ws + 6, Ws + 8, Ws + 10, Ws + 12]);
  const dom = Ws / 2;
  const f1 = `${Ls} - 2x`;
  const f2 = `${Ws} - 2x`;
  const V = square ? `x(${f1})^2` : `x(${f1})(${f2})`;
  const Vtex = square
    ? r`x(${Ls} - 2x)^{2}`
    : r`x(${Ls} - 2x)(${Ws} - 2x)`;
  const sheet = square ? `una lámina cuadrada de $${Ls}$ cm de lado` : `una lámina rectangular de $${Ls}$ cm por $${Ws}$ cm`;
  return {
    variant: 'caja',
    statement: r`Con ${sheet} se hace una caja sin tapa: se recorta un cuadrado de lado $x$ cm en cada esquina y se doblan hacia arriba los lados. Expresa el volumen $V$ de la caja (en cm³) como función de $x$ y escribe el dominio de $x$ en notación de intervalos.`,
    figure: sheetFig(Ls, Ws),
    answer: ans.multi([
      [r`Volumen $V(x)$`, ans.expr(V)],
      [r`Dominio de $x$`, ans.interval(`(0, ${dom})`)],
    ]),
    answerLatex: r`V(x) = ${Vtex},\quad x \in (0,\ ${dom})`,
    oracle: { kind: 'equiv', expr: `x*(${Ls} - 2x)*(${Ws} - 2x)`, part: 0 },
    seconds: level === 1 ? 150 : 180,
    hints: [
      r`Al doblar los lados, la altura de la caja es $x$. Para la base, a cada medida de la lámina le recortas $x$ en un extremo y $x$ en el otro.`,
      r`El volumen es largo de la base por ancho de la base por altura. Para el dominio pide que las tres medidas sean positivas.`,
    ],
    solution: [
      step(r`Al recortar cuadrados de lado $x$ y doblar, la altura de la caja es $x$.`, r`\text{altura} = x`),
      step(
        r`Cada medida de la lámina pierde $x$ en un extremo y $x$ en el otro, o sea $2x$ en total. El largo de la base es $${Ls} - 2x$.`,
        r`\text{largo} = ${Ls} - 2x`,
        { prompt: r`¿Cuánto mide el largo de la base en términos de $x$?`, answer: ans.expr(`${Ls} - 2x`) },
      ),
      step(
        square
          ? r`La base es cuadrada (la lámina lo es), así que el ancho es igual: $${Ls} - 2x$. El volumen es base por altura.`
          : r`El ancho de la base es $${Ws} - 2x$. El volumen es largo por ancho por altura.`,
        r`V(x) = ${Vtex}`,
      ),
      step(
        r`Dominio: las tres medidas deben ser positivas. La más restrictiva es la del lado menor de la lámina: $${Ws} - 2x > 0$, es decir, $x < ${dom}$.`,
        r`0 < x < ${dom}`,
        { prompt: r`¿Qué valor no puede alcanzar $x$ como máximo?`, answer: ans.num(dom) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: costo, ingreso y utilidad                                      */
/* -------------------------------------------------------------------------- */

const ITEMS = ['pizzas', 'camisetas', 'tazas', 'mochilas', 'gorras'];

function negocio(rng: Rng, level: Level): Problem {
  const who = rng.pick(NAMES);
  const item = rng.pick(ITEMS);
  if (level === 1) {
    const F = rng.pick([50, 80, 100, 150, 200, 250]);
    const p = rng.pick([12, 15, 20, 25, 30, 40]);
    const C = Poly.of(p, F);
    return {
      variant: 'negocio',
      statement: r`Un taller de bicicletas cobra $${F}$ pesos de cuota fija más $${p}$ pesos por cada hora de reparación. Expresa el costo total $C$ (en pesos) como función del número de horas $t$.`,
      answer: ans.expr(C.toExpr('t')),
      answerLatex: r`C(t) = ${C.toLatex('t')}`,
      oracle: { kind: 'equiv', expr: `${F} + ${p}*t` },
      seconds: 60,
      hints: [r`El costo total es la parte fija más la parte que depende de las horas.`, r`La parte variable es el costo por hora por el número de horas: $${p} \cdot t$.`],
      solution: [
        step(r`Identifica la parte que no cambia con las horas (el costo fijo) y la que sí.`, r`\text{fijo} = ${F}, \qquad \text{por hora} = ${p}`),
        step(
          r`Por $t$ horas se pagan $${p}t$ pesos de la parte variable.`,
          r`\text{variable} = ${p}t`,
          { prompt: r`¿Cuánto se paga por $t$ horas (sin la cuota fija)?`, answer: ans.expr(`${p}t`) },
        ),
        step(r`El costo total es la suma de las dos partes.`, r`C(t) = ${C.toLatex('t')}`),
      ],
    };
  }

  if (level === 2) {
    const a = rng.pick([60, 80, 100, 120]);
    const b = rng.pick([1, 2, 3, 4]);
    const F = rng.pick([100, 200, 300, 500]);
    const c = rng.pick([10, 15, 20, 25]);
    const U = Poly.of(-b, a - c, -F);
    return {
      variant: 'negocio',
      statement: r`${who} vende ${item}: si fabrica $x$ unidades, cada una se vende a $(${a} - ${b === 1 ? '' : b}x)$ pesos. Producir cuesta $${F}$ pesos fijos más $${c}$ pesos por unidad. Expresa la utilidad $U$ (ingreso menos costo) como función de $x$.`,
      answer: ans.expr(U.toExpr('x')),
      answerLatex: r`U(x) = ${U.toLatex('x')}`,
      oracle: { kind: 'equiv', expr: `x*(${a} - ${b === 1 ? '' : b}x) - (${F} + ${c}x)` },
      seconds: 150,
      hints: [
        r`El ingreso es el número de unidades por el precio de cada una. El costo es la parte fija más la parte por unidad.`,
        r`La utilidad es ingreso menos costo: resta el costo **completo** (con paréntesis).`,
      ],
      solution: [
        step(
          r`El ingreso es unidades por precio.`,
          r`I(x) = x(${a} - ${b === 1 ? '' : b}x) = ${Poly.of(-b, a, 0).toLatex('x')}`,
          { prompt: r`¿Cuánto vale el ingreso $I(x)$? Escríbelo en términos de $x$.`, answer: ans.expr(Poly.of(-b, a, 0).toExpr('x')) },
        ),
        step(r`El costo es la parte fija más el costo por unidad por $x$ unidades.`, r`C(x) = ${F} + ${c}x`),
        step(
          r`La utilidad es ingreso menos costo. Pon el costo entre paréntesis para restarlo completo.`,
          r`U(x) = I(x) - C(x) = \left(${Poly.of(-b, a, 0).toLatex('x')}\right) - \left(${c}x + ${F}\right) = ${U.toLatex('x')}`,
        ),
      ],
    };
  }

  const p0 = rng.pick([80, 100, 120, 150]);
  const q0 = rng.pick([100, 150, 200, 250]);
  const d = rng.pick([5, 10]);
  const e = rng.pick([10, 20, 30]);
  const I = Poly.of(-d, p0).mul(Poly.of(e, q0));
  const priceTex = fmt.terms([[p0, ''], [-d, 'x']]);
  const qtyTex = fmt.terms([[q0, ''], [e, 'x']]);
  return {
    variant: 'negocio',
    statement: r`Una tienda vende ${item} a $${p0}$ pesos cada una y vende $${q0}$ al mes. Un estudio indica que por cada rebaja de $${d}$ pesos en el precio, vende $${e}$ más al mes. Sea $x$ el número de rebajas de $${d}$ pesos que se aplican. Expresa el ingreso mensual $I$ (en pesos) como función de $x$.`,
    answer: ans.expr(I.toExpr('x')),
    answerLatex: r`I(x) = ${I.toLatex('x')}`,
    oracle: { kind: 'equiv', expr: `(${p0} - ${d}x)*(${q0} + ${e}x)` },
    seconds: 180,
    hints: [
      r`El ingreso es precio por cantidad vendida. Escribe cada una en términos de $x$: el precio baja $${d}$ por cada rebaja y las ventas suben $${e}$ por cada una.`,
      r`Multiplica las dos expresiones. No hace falta que desarrolles, pero la respuesta debe quedar en términos de $x$.`,
    ],
    solution: [
      step(
        r`Con $x$ rebajas de $${d}$ pesos, el precio por unidad baja $${d}x$.`,
        r`\text{precio} = ${priceTex}`,
        { prompt: r`¿Cuál es el precio por unidad con $x$ rebajas?`, answer: ans.expr(`${p0} - ${d}x`) },
      ),
      step(
        r`Con $x$ rebajas se venden $${e}x$ unidades más.`,
        r`\text{cantidad} = ${qtyTex}`,
        { prompt: r`¿Cuántas unidades se venden con $x$ rebajas?`, answer: ans.expr(`${q0} + ${e}x`) },
      ),
      step(r`El ingreso es precio por cantidad.`, r`I(x) = (${priceTex})(${qtyTex}) = ${I.toLatex('x')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: distancias                                                     */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  if (level === 1) {
    let a = 3;
    let b = 4;
    for (let t = 0; t < 50; t++) {
      a = rng.int(2, 9);
      b = rng.int(2, 9);
      if (a !== b) break;
    }
    const s = simplifySqrt(a * a + b * b);
    const coefTex = s.coef === 1 ? '' : `${s.coef}`;
    const rad = s.radicand === 1 ? '' : `\\sqrt{${s.radicand}}`;
    const dEx = s.radicand === 1 ? `${s.coef}*t` : s.coef === 1 ? `sqrt(${s.radicand})*t` : `${s.coef}sqrt(${s.radicand})*t`;
    const dTex = `${coefTex}${rad}t`;
    return {
      variant: 'distancia',
      statement: r`Dos ciclistas salen al mismo tiempo de un cruce. Uno va hacia el norte a $${a}$ km/h y el otro hacia el este a $${b}$ km/h. Expresa la distancia $d$ (en km) entre ellos como función del tiempo $t$ (en horas, con $t \geq 0$).`,
      figure: graph({
        x: [-1, 8],
        y: [-1, 7],
        axes: false,
        grid: false,
        segments: [
          { from: [0, 0], to: [0, 5], color: 'verde', arrow: true, label: r`${a}t` },
          { from: [0, 0], to: [7, 0], color: 'naranja', arrow: true, label: r`${b}t` },
          { from: [0, 5], to: [7, 0], color: 'rojo', label: 'd' },
        ],
        alt: 'Triángulo rectángulo. El cateto vertical, en verde, es la distancia que recorre el ciclista que va al norte; el cateto horizontal, en naranja, la del que va al este. La hipotenusa, en rojo, es la distancia entre ellos.',
      }),
      answer: ans.expr(dEx, { domain: { t: [0.5, 12] } }),
      answerLatex: r`d(t) = ${dTex}`,
      oracle: { kind: 'equiv', expr: `sqrt((${a}*t)^2 + (${b}*t)^2)`, vars: ['t'] },
      seconds: 150,
      hints: [
        r`Después de $t$ horas, ¿qué distancia ha recorrido cada ciclista? (distancia = rapidez por tiempo).`,
        r`Los dos recorridos son perpendiculares: forman los catetos de un triángulo rectángulo, y la distancia entre ellos es la hipotenusa. Usa el teorema de Pitágoras.`,
      ],
      solution: [
        step(
          r`En $t$ horas, el ciclista del norte recorre $${a}t$ km y el del este $${b}t$ km. Como van en direcciones perpendiculares, esos recorridos son los catetos de un triángulo rectángulo.`,
          r`\text{norte} = ${a}t, \qquad \text{este} = ${b}t`,
          { prompt: r`¿Cuánto ha recorrido el ciclista del este en $t$ horas?`, answer: ans.expr(`${b}t`) },
        ),
        step(r`La distancia $d$ entre ellos es la hipotenusa. Aplica el teorema de Pitágoras.`, r`d = \sqrt{(${a}t)^{2} + (${b}t)^{2}} = \sqrt{${a * a}t^{2} + ${b * b}t^{2}}`),
        step(
          r`Suma, y saca $t^2$ de la raíz (como $t \geq 0$, $\sqrt{t^2} = t$).`,
          r`d(t) = \sqrt{${a * a + b * b}t^{2}} = ${dTex}`,
        ),
      ],
    };
  }

  if (level === 2) {
    let m = 2;
    let b0 = 1;
    for (let t = 0; t < 50; t++) {
      m = rng.intNZ(-3, 3);
      b0 = rng.intNZ(-4, 4);
      if (Math.abs(m) !== 1 || rng.bool(0.3)) break;
    }
    let px = 1;
    for (let t = 0; t < 50; t++) {
      px = rng.int(1, 3);
      if (Math.abs(m * px + b0) <= 7) break;
    }
    if (Math.abs(m * px + b0) > 7) {
      m = 1;
      b0 = 2;
      px = 2;
    }
    const py = m * px + b0;
    const line = Poly.of(m, b0);
    const inner = `x^2 + (${line.toExpr('x')})^2`;
    return {
      variant: 'distancia',
      statement: r`Un punto $P(x, y)$ se mueve sobre la recta $y = ${line.toLatex('x')}$. Expresa la distancia $d$ de $P$ al origen como función de $x$.`,
      figure: graph({
        x: [-6, 6],
        y: [-8, 8],
        fns: [{ expr: line.toExpr('x'), color: 'azul' }],
        segments: [{ from: [0, 0], to: [px, py], color: 'rojo', label: 'd' }],
        points: [
          { x: 0, y: 0, color: 'gris' },
          { x: px, y: py, color: 'rojo', label: r`P(x,\ y)` },
        ],
        alt: 'Recta azul en un plano cartesiano, con un punto rojo P sobre ella y un segmento rojo que lo une con el origen.',
      }),
      answer: ans.expr(`sqrt(${inner})`),
      answerLatex: r`d(x) = \sqrt{x^{2} + (${line.toLatex('x')})^{2}}`,
      oracle: { kind: 'equiv', expr: `sqrt(x^2 + (${m}x + ${b0})^2)`, vars: ['x'] },
      seconds: 120,
      hints: [
        r`La distancia de $P(x, y)$ al origen es $\sqrt{x^2 + y^2}$.`,
        r`Como $P$ está sobre la recta, su coordenada $y$ es $${line.toLatex('x')}$: sustitúyela para que todo quede en términos de $x$.`,
      ],
      solution: [
        step(r`La distancia de $P(x, y)$ al origen sale de la fórmula de la distancia (Pitágoras).`, r`d = \sqrt{x^{2} + y^{2}}`),
        step(
          r`Hay dos variables, pero $P$ está sobre la recta, así que $y$ no es libre: $y = ${line.toLatex('x')}$.`,
          r`y = ${line.toLatex('x')}`,
          { prompt: r`Si $x = 1$, ¿cuánto vale $y$ sobre la recta?`, answer: ans.num(m + b0) },
        ),
        step(r`Sustituye $y$ en la fórmula.`, r`d(x) = \sqrt{x^{2} + (${line.toLatex('x')})^{2}}`),
      ],
    };
  }

  const c = rng.pick([-2, -1, 1, 2, 3]);
  const d0 = rng.pick([-2, -1, 1, 2, 3, 4]);
  const px = rng.pick([-2, -1, 1, 2]);
  const inner = `(${ex.terms([[1, 'x'], [-c, '']])})^2 + (${ex.terms([[1, 'x^2'], [-d0, '']])})^2`;
  const cTex = fmt.terms([[1, 'x'], [-c, '']]);
  const dTex = fmt.terms([[1, 'x^{2}'], [-d0, '']]);
  return {
    variant: 'distancia',
    statement: r`Un punto $P(x, y)$ se mueve sobre la parábola $y = x^2$. Expresa la distancia $d$ de $P$ al punto $A${fmt.point(c, d0)}$ como función de $x$.`,
    figure: graph({
      x: [-4, 4],
      y: [-3, 10],
      fns: [{ expr: 'x^2', color: 'azul', domain: [-3, 3] }],
      segments: [{ from: [c, d0], to: [px, px * px], color: 'rojo', label: 'd' }],
      points: [
        { x: c, y: d0, color: 'verde', label: `A${fmt.point(c, d0)}` },
        { x: px, y: px * px, color: 'rojo', label: r`P(x,\ y)` },
      ],
      alt: 'Parábola azul que abre hacia arriba con vértice en el origen, un punto verde A fuera o dentro de ella, un punto rojo P sobre la parábola y un segmento rojo entre ambos.',
    }),
    answer: ans.expr(`sqrt(${inner})`),
    answerLatex: r`d(x) = \sqrt{(${cTex})^{2} + (${dTex})^{2}}`,
    oracle: { kind: 'equiv', expr: `sqrt((x - (${c}))^2 + (x^2 - (${d0}))^2)`, vars: ['x'] },
    seconds: 150,
    hints: [
      r`La distancia entre $P(x, y)$ y $A${fmt.point(c, d0)}$ es $\sqrt{(x - ${fmt.paren(c)})^2 + (y - ${fmt.paren(d0)})^2}$.`,
      r`Como $P$ está sobre la parábola, $y = x^2$. Sustituye para que quede solo $x$.`,
    ],
    solution: [
      step(
        r`Escribe la fórmula de la distancia entre $P(x, y)$ y $A${fmt.point(c, d0)}$.`,
        r`d = \sqrt{(x - ${fmt.paren(c)})^{2} + (y - ${fmt.paren(d0)})^{2}}`,
      ),
      step(
        r`$P$ está sobre la parábola, así que su $y$ depende de $x$: $y = x^2$.`,
        r`y = x^{2}`,
        { prompt: r`Si $x = 2$, ¿cuánto vale $y$ sobre la parábola?`, answer: ans.num(4) },
      ),
      step(r`Sustituye $y = x^2$ para que la distancia quede en términos de $x$.`, r`d(x) = \sqrt{(${cTex})^{2} + (${dTex})^{2}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/modelado',

  lesson: {
    intro: r`Modelar con funciones es traducir una situación a una fórmula: una cantidad que te interesa (un área, un volumen, un costo, una distancia) se escribe en términos de **una sola variable**. Para lograrlo nombras lo que cambia, usas una condición del problema (el perímetro, el volumen, una relación entre medidas) para eliminar las variables sobrantes y sustituyes. Es el paso previo a optimizar: no se puede buscar el mejor valor de algo sin una fórmula.`,

    visual: {
      text: r`El problema clásico: con $20$ m de malla se cerca un rectángulo. Mira el dibujo: los lados \naranja{verticales} miden $x$ y los lados \verde{horizontales} miden $y$. Hay **dos** variables, pero la malla las relaciona:

$$2\naranja{x} + 2\verde{y} = 20 \quad\Rightarrow\quad \verde{y} = 10 - \naranja{x}$$

Así el área $A = \naranja{x}\,\verde{y}$ queda con una sola variable: $A(x) = \naranja{x}(\verde{10 - x})$. En la segunda figura está la gráfica del modelo. Fíjate en los puntos abiertos: $x = 0$ y $x = 10$ no sirven, porque entonces el rectángulo desaparece; el dominio es $(0, 10)$.`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 9.5],
            y: [-1, 6.5],
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: [0, 5], color: 'naranja', label: 'x' },
              { from: [8, 0], to: [8, 5], color: 'naranja' },
              { from: [0, 5], to: [8, 5], color: 'verde', label: 'y' },
              { from: [0, 0], to: [8, 0], color: 'verde' },
            ],
            alt: 'Rectángulo visto desde arriba con los lados verticales en naranja, que miden equis, y los horizontales en verde, que miden i griega.',
          }),
          caption: r`Perímetro: $2\naranja{x} + 2\verde{y} = 20$. Área: $A = \naranja{x}\verde{y}$.`,
        },
        {
          figure: graph({
            x: [-1, 11],
            y: [-3, 29],
            fns: [{ expr: 'x*(10 - x)', color: 'azul', domain: [0, 10] }],
            points: [
              { x: 0, y: 0, color: 'azul', open: true },
              { x: 10, y: 0, color: 'azul', open: true },
              { x: 5, y: 25, color: 'rojo', label: r`(5, 25)` },
            ],
            xLabel: 'x',
            yLabel: 'A',
            alt: 'Parábola azul que abre hacia abajo, con puntos abiertos en cero y en diez sobre el eje horizontal y su punto más alto, en rojo, en cinco coma veinticinco.',
          }),
          caption: r`$A(x) = x(10 - x)$ con dominio $(0, 10)$: el área es máxima, $25\ \text{m}^2$, cuando $x = 5$ (un cuadrado).`,
        },
      ],
    },

    auditory: {
      script:
        'Modelar es convertir una historia en una fórmula. Primero lee con calma y decide qué cantidad te piden, por ejemplo, el área de un corral. Haz un dibujo y ponle letras a las medidas que cambian. ' +
        'Casi siempre aparecen dos letras, pero la función debe tener una sola. La solución es buscar una condición del problema que las una: el perímetro, el volumen, la cantidad de cerca. Con esa condición despejas una letra en términos de la otra. ' +
        'Luego escribes la fórmula de la cantidad que te piden, por ejemplo, el área es base por altura, y sustituyes la letra que despejaste. Ya tienes la función. ' +
        'Para terminar, piensa qué valores tienen sentido: una longitud nunca es cero ni negativa, y eso te da el dominio. ' +
        'Y comprueba con un número sencillo que tu fórmula da un resultado razonable.',
      mnemonic: 'Dibuja, nombra, relaciona, despeja, sustituye y revisa el dominio.',
      selfTalk: 'Con tus palabras: ¿por qué hace falta una condición extra para pasar de dos variables a una sola, y de dónde sale en un problema de cerca?',
    },

    reading: {
      text: r`**Objetivo.** Dado un problema en palabras, expresar una cantidad $Q$ como función de una sola variable $x$.

**Procedimiento.**

1. Lee el problema e identifica qué cantidad se pide ($Q$) y cuál variable será la independiente ($x$).
2. Haz un dibujo y asigna letras a las medidas que cambian.
3. Escribe la fórmula de $Q$ en términos de esas letras (por ejemplo, $A = xy$, $V = \text{largo} \cdot \text{ancho} \cdot \text{alto}$, $C = \text{fijo} + \text{por unidad} \cdot n$, $d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$).
4. Escribe la **condición** del problema que relaciona las letras (perímetro, volumen fijo, punto sobre una curva, etc.).
5. Despeja la letra sobrante de la condición y sustitúyela en la fórmula de $Q$.
6. Determina el **dominio**: los valores de $x$ que tienen sentido (longitudes positivas, cantidades no negativas…).
7. Comprueba con un valor concreto.

**Notas.**

- El dominio del modelo puede ser más pequeño que el de la fórmula como expresión algebraica: $A(x) = x(10 - x)$ está definida para todo $x$, pero el modelo solo vale en $(0, 10)$.
- Si el problema ya da una sola variable, no hay condición que usar.
- Una respuesta equivalente (por ejemplo, $x(10 - x)$ o $10x - x^2$) es igualmente válida.`,
      terms: [
        { term: 'Modelo', def: r`Función que describe con una fórmula cómo depende una cantidad de otra en una situación real.` },
        { term: 'Condición o restricción', def: r`Relación del problema entre las variables (perímetro, volumen, etc.) que permite eliminar una de ellas.` },
        { term: 'Dominio del modelo', def: r`Valores de la variable independiente que tienen sentido en la situación (por ejemplo, longitudes positivas).` },
      ],
    },

    kinesthetic: {
      activity: r`Con $20$ m de malla vas a cercar un rectángulo. Mueve el deslizador para elegir la base $x$; la app calcula el otro lado y el área. Haz una tabla con $x = 1, 2, 3, 5, 7, 9$: anota el lado $y$ y el área. **Predice** antes de mover: ¿con qué $x$ crees que el área es la mayor? Después verifica con tu tabla. Por último comprueba que el área que ves siempre coincide con $x(10 - x)$, y explica por qué $x$ no puede valer $0$ ni $10$.`,
      explore: {
        params: [{ name: 'b', label: 'x', min: 1, max: 9, step: 0.5, value: 3 }],
        graph: graph({
          x: [-1, 11],
          y: [-1, 11],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['b', 0], color: 'verde' },
            { from: ['b', 0], to: ['b', '10 - b'], color: 'naranja' },
            { from: ['b', '10 - b'], to: [0, '10 - b'], color: 'verde' },
            { from: [0, '10 - b'], to: [0, 0], color: 'naranja' },
          ],
          points: [
            { x: 0, y: 0, color: 'gris' },
            { x: 'b', y: '10 - b', color: 'rojo' },
          ],
          alt: 'Rectángulo con una esquina en el origen, de base x y altura diez menos x. El rectángulo cambia de forma al mover el deslizador, pero su perímetro siempre es veinte.',
        }),
        readouts: [
          { label: r`Base $x$`, expr: 'b', decimals: 1 },
          { label: r`Altura $y = 10 - x$`, expr: '10 - b', decimals: 1 },
          { label: r`Área $A = x(10 - x)$`, expr: 'b*(10 - b)', decimals: 2 },
        ],
        prompt: r`Mueve la base y observa cómo cambia la forma. ¿Con qué base el rectángulo es un cuadrado? ¿Qué le pasa al área cuando la base se acerca a $0$ o a $10$?`,
      },
    },

    formulas: [
      r`A = xy, \qquad P = 2x + 2y`,
      r`V = \text{largo} \cdot \text{ancho} \cdot \text{alto}`,
      r`C(n) = \text{costo fijo} + (\text{costo por unidad}) \cdot n`,
      r`d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}`,
    ],

    mistakes: [
      {
        wrong: r`«Área como función de $x$»: $A = xy$`,
        right: r`$A(x) = x(10 - x)$, después de sustituir $y = 10 - x$`,
        why: r`$A = xy$ todavía tiene dos variables. Usa la condición del problema (el perímetro, el volumen…) para despejar $y$ y sustituirla.`,
      },
      {
        wrong: r`Con $20$ m de cerca: $x \cdot y = 20$.`,
        right: r`$2x + 2y = 20$`,
        why: r`Los metros de cerca son un **perímetro** (suma de los lados), no un área. Pregúntate si la cantidad dada se mide a lo largo de los bordes (longitud) o llena una región (área).`,
      },
      {
        wrong: r`Al recortar cuadrados de lado $x$ en las esquinas de una lámina de $20$ cm, la base mide $20 - x$.`,
        right: r`La base mide $20 - 2x$.`,
        why: r`En cada medida de la lámina se recorta $x$ en un extremo y otro $x$ en el otro. Dibuja la lámina y marca los dos recortes.`,
      },
    ],

    realWorld: r`Antes de optimizar cualquier cosa (la caja de menor material, el precio con mayor ingreso, el corral de mayor área) hace falta tener la fórmula de la cantidad en función de una sola variable; este es el primer paso de todos los problemas de aplicación del cálculo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'caja':
        return caja(rng, level);
      case 'negocio':
        return negocio(rng, level);
      case 'distancia':
        return distancia(rng, level);
      default:
        return cerca(rng, level);
    }
  },
});
