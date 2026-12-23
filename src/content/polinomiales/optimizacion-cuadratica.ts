/**
 * Máximos y mínimos con cuadráticas: ingreso, utilidad, área y altura.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly, NAMES, plural } from '@/content/kit';
import type { GraphSegment, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { quadFromStd } from './_polinomiales-a';
import type { Quad } from './_polinomiales-a';

const VARIANTS = ['ingreso', 'cerca', 'proyectil', 'beneficio'] as const;
type Variant = (typeof VARIANTS)[number];

const ITEMS = ['camisetas', 'pasteles', 'mochilas', 'libros', 'lámparas', 'macetas', 'gorras', 'cuadernos'];

/** `h = -b/(2a)` sustituido, para las soluciones. */
function vertexX(Q: Quad, v = 'x'): string {
  const h = `${v}^{*}`;
  return `${h} = -\\frac{b}{2a} = -\\frac{${fmt.num(Q.b)}}{2 \\cdot ${fmt.paren(Q.a)}} = ${fmt.num(Q.h)}`;
}

/** Derivada de a x² + b x + c como expresión, para el oráculo «el vértice anula 2ax + b». */
const axisOracle = (Q: Quad, part: number, v = 'x') => ({
  kind: 'roots' as const,
  lhs: ex.terms([[Q.a.mul(2), v], [Q.b, '']]),
  rhs: '0',
  var: v,
  part,
});

const modelStep = (text: string, P: Poly, name: string, v = 'x', ask?: Parameters<typeof step>[2]): SolutionStep =>
  step(text, `${name} = ${P.toLatex(v)}`, ask);

/* -------------------------------------------------------------------------- */
/*  Variante 1: ingreso                                                        */
/* -------------------------------------------------------------------------- */

function ingreso(rng: Rng, level: Level): Problem {
  const items = rng.pick(ITEMS);

  if (level < 3) {
    const B = rng.int(1, 5);
    const xs = rng.int(level === 1 ? 5 : 8, level === 1 ? 20 : 35);
    const A = 2 * B * xs;
    const Q = quadFromStd(-B, A, 0);
    const Rmax = Q.k.toNumber();

    if (level === 1) {
      return {
        variant: 'ingreso',
        statement: r`El ingreso semanal (en pesos) de una tienda por vender $x$ ${items} es $R(x) = ${Q.P.toLatex()}$. ¿Cuántas ${items} debe vender para obtener el mayor ingreso posible y a cuánto asciende ese ingreso?`,
        answer: ans.multi([
          [r`Cantidad que maximiza el ingreso`, ans.num(xs, { unit: items })],
          [r`Ingreso máximo`, ans.num(Rmax, { unit: 'pesos' })],
        ]),
        answerLatex: r`x = ${xs},\quad R(${xs}) = ${Rmax}`,
        oracle: [axisOracle(Q, 0), { kind: 'value', expr: Q.P.toExpr(), at: { x: xs }, part: 1 }],
        calc: true,
        seconds: 80,
        hints: [
          r`$R$ es una función cuadrática con $a < 0$: su valor máximo está en el vértice.`,
          r`Calcula $x = -\frac{b}{2a}$ y después sustituye ese valor en $R(x)$.`,
        ],
        solution: [
          step(r`Como $a = ${-B} < 0$, la parábola abre hacia abajo: el ingreso máximo está en el vértice.`, r`a = ${-B},\quad b = ${A},\quad c = 0`),
          step(r`La cantidad que maximiza el ingreso es la coordenada $x$ del vértice.`, vertexX(Q), {
            prompt: r`¿Cuánto vale $-\frac{b}{2a}$?`,
            answer: ans.num(xs),
          }),
          step(r`El ingreso máximo es $R$ en ese valor: sustituye.`, r`R(${xs}) = ${fmt.num(Rmax)}`, {
            prompt: r`¿Cuánto vale $R(${xs})$?`,
            answer: ans.num(Rmax),
          }),
          step(r`Responde con unidades: vendiendo **${xs} ${items}** se obtiene el ingreso máximo, de **${Rmax} pesos**.`),
        ],
      };
    }

    // Nivel 2: precio dado por la demanda; el estudiante arma el ingreso.
    const priceTex = fmt.terms([[A, ''], [-B, 'x']]);
    const pStar = A - B * xs;
    return {
      variant: 'ingreso',
      statement: r`Una tienda vende $x$ ${items} por semana y, según su historial, el precio al que se venden es $p = ${priceTex}$ pesos por pieza. ¿Cuántas ${items} debe vender para que el ingreso sea máximo y cuál es ese ingreso? (Ingreso = precio × cantidad.)`,
      answer: ans.multi([
        [r`Cantidad que maximiza el ingreso`, ans.num(xs, { unit: items })],
        [r`Ingreso máximo`, ans.num(Rmax, { unit: 'pesos' })],
      ]),
      answerLatex: r`x = ${xs},\quad R = ${Rmax}`,
      oracle: [axisOracle(Q, 0), { kind: 'value', expr: Q.P.toExpr(), at: { x: xs }, part: 1 }],
      calc: true,
      seconds: 110,
      hints: [
        r`Escribe el ingreso como una función de $x$: multiplica el precio por la cantidad vendida.`,
        r`Esa función es cuadrática con $a < 0$; el máximo está en su vértice.`,
      ],
      solution: [
        modelStep(r`El ingreso es el precio por la cantidad: $R(x) = x \cdot p$. Multiplica y escribe la función en la forma $ax^2 + bx + c$.`, Q.P, 'R(x)', 'x', {
          prompt: r`Al desarrollar el ingreso $R(x) = x \cdot p$, ¿cuánto vale el coeficiente $a$ de $x^2$?`,
          answer: ans.num(-B),
        }),
        step(r`Como $a = ${-B} < 0$ el vértice es un máximo. Su coordenada $x$ es la cantidad óptima.`, vertexX(Q), {
          prompt: r`¿Cuánto vale $-\frac{b}{2a}$?`,
          answer: ans.num(xs),
        }),
        step(r`El ingreso máximo es $R(${xs})$. (También es el precio $p = ${pStar}$ por las ${xs} piezas.)`, r`R(${xs}) = ${xs} \cdot ${pStar} = ${Rmax}`, {
          prompt: r`¿Cuánto vale $R(${xs})$?`,
          answer: ans.num(Rmax),
        }),
        step(r`Vendiendo **${xs} ${items}** se obtiene el ingreso máximo, **${Rmax} pesos**.`),
      ],
    };
  }

  // Nivel 3: descuentos. Precio (P − d x) y cantidad (N + m x).
  let d = 2, m = 10, r1 = 20, s = 8;
  for (let i = 0; i < 200; i++) {
    d = rng.pick([2, 5, 10]);
    m = rng.pick([5, 10, 20]);
    r1 = rng.int(8, 20);
    s = rng.int(2, 14);
    if ((r1 - s) % 2 !== 0 || r1 - s < 4) continue;
    if (d * r1 > 150) continue;
    break;
  }
  const P = d * r1;
  const N = m * s;
  const xs = (r1 - s) / 2;
  const price = P - d * xs;
  const qty = N + m * xs;
  const Rmax = price * qty;
  const model = Poly.of(-d, P).mul(Poly.of(m, N));
  const Q = quadFromStd(model.coef(2), model.coef(1), model.coef(0));
  const name = rng.pick(NAMES);

  return {
    variant: 'ingreso',
    statement: r`El teatro de ${name} vende ${N} boletos cuando el precio es de ${P} pesos. Por cada ${d} pesos que baja el precio, vende ${m} boletos más. ¿Qué precio por boleto da el mayor ingreso y cuál es ese ingreso?`,
    answer: ans.multi([
      [r`Precio por boleto`, ans.num(price, { unit: 'pesos' })],
      [r`Ingreso máximo`, ans.num(Rmax, { unit: 'pesos' })],
    ]),
    answerLatex: r`\text{precio} = ${price},\quad R = ${Rmax}`,
    oracle: [
      { kind: 'value', expr: ex.terms([[P, ''], [-d, 'x']]), at: { x: xs }, part: 0 },
      { kind: 'value', expr: model.toExpr(), at: { x: xs }, part: 1 },
    ],
    calc: true,
    seconds: 180,
    hints: [
      r`Sea $x$ el número de rebajas de ${d} pesos: el precio es $${P} - ${d}x$ y los boletos vendidos son $${N} + ${m}x$.`,
      r`El ingreso es precio por boletos; desarróllalo y busca el vértice de la parábola resultante.`,
    ],
    solution: [
      step(
        r`Sea $x$ el número de rebajas de ${d} pesos. El precio baja a $${P} - ${d}x$ y las ventas suben a $${N} + ${m}x$ boletos.`,
        r`\text{precio} = ${fmt.terms([[P, ''], [-d, 'x']])}, \qquad \text{boletos} = ${fmt.terms([[N, ''], [m, 'x']])}`,
      ),
      modelStep(r`El ingreso es el precio por los boletos vendidos. Desarrolla y ordena.`, model, 'R(x)', 'x', {
        prompt: r`Al desarrollar el ingreso (precio por boletos), ¿cuánto vale el coeficiente de $x^2$?`,
        answer: ans.num(-d * m),
      }),
      step(r`Como $a < 0$, el máximo está en el vértice: busca cuántas rebajas $x$ son las óptimas.`, vertexX(Q), {
        prompt: r`¿Cuántas rebajas $x$ maximizan el ingreso?`,
        answer: ans.num(xs),
      }),
      step(
        r`Con $x = ${xs}$ rebajas, el precio es $${P} - ${d}\cdot ${xs}$ y se venden $${N} + ${m} \cdot ${xs}$ boletos.`,
        r`\text{precio} = ${price}, \qquad \text{boletos} = ${qty}`,
        { prompt: r`¿Cuál es el precio por boleto con $x = ${xs}$?`, answer: ans.num(price) },
      ),
      step(r`El ingreso máximo es el precio por los boletos: **${price} pesos** por boleto da un ingreso de **${Rmax} pesos**.`, r`R = ${price} \cdot ${qty} = ${Rmax}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: área con malla (cercas)                                        */
/* -------------------------------------------------------------------------- */

function fenceFigure(divided: boolean): GraphSpec {
  const segs: GraphSegment[] = divided
    ? [
        { from: [1, 1], to: [9, 1], color: 'verde', label: r`y` },
        { from: [1, 5], to: [9, 5], color: 'verde', label: r`y` },
        { from: [1, 1], to: [1, 5], color: 'naranja', label: r`x` },
        { from: [5, 1], to: [5, 5], color: 'naranja', label: r`x` },
        { from: [9, 1], to: [9, 5], color: 'naranja', label: r`x` },
      ]
    : [
        { from: [1, 1], to: [9, 1], color: 'azul', dashed: true, label: r`\text{río}` },
        { from: [1, 5], to: [9, 5], color: 'verde', label: r`y` },
        { from: [1, 1], to: [1, 5], color: 'naranja', label: r`x` },
        { from: [9, 1], to: [9, 5], color: 'naranja', label: r`x` },
      ];
  return graph({
    axes: false,
    grid: false,
    x: [0, 10],
    y: [0, 6],
    segments: segs,
    alt: divided
      ? `Un rectángulo dividido en dos corrales iguales por una cerca vertical en medio. Los tres lados verticales miden x y los dos lados horizontales miden y.`
      : `Un rectángulo con un río en su lado inferior, que no lleva cerca. Los dos lados verticales miden x y el lado superior mide y.`,
  });
}

function cerca(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);

  if (level === 1) {
    const m = rng.int(5, 15);
    const L = 4 * m;
    const Q = quadFromStd(-2, L, 0);
    const A = 2 * m * m;
    return {
      variant: 'cerca',
      statement: r`Con ${L} metros de malla se cercan tres lados de un terreno rectangular junto a un río (el lado del río no lleva cerca). Si $x$ es la longitud de cada lado perpendicular al río, el área del terreno es $A(x) = x(${L} - 2x)$ metros cuadrados. Halla el valor de $x$ que da el área máxima y esa área.`,
      answer: ans.multi([
        [r`Valor de $x$`, ans.num(m, { unit: 'm' })],
        [r`Área máxima`, ans.num(A, { unit: 'm²' })],
      ]),
      answerLatex: r`x = ${m}\ \text{m},\quad A = ${A}\ \text{m}^2`,
      oracle: [axisOracle(Q, 0), { kind: 'value', expr: Q.P.toExpr(), at: { x: m }, part: 1 }],
      seconds: 80,
      hints: [
        r`Desarrolla $x(${L} - 2x)$ para escribir $A$ como $ax^2 + bx + c$: tiene $a < 0$, así que su máximo es el vértice.`,
        r`El valor óptimo de $x$ es $-\frac{b}{2a}$; el área máxima es $A$ evaluada en ese valor.`,
      ],
      solution: [
        modelStep(r`Desarrolla la función para verla como cuadrática.`, Q.P, 'A(x)', 'x', {
          prompt: r`Al desarrollar $A(x) = x(${L} - 2x)$, ¿cuánto vale el coeficiente $b$ de $x$?`,
          answer: ans.num(L),
        }),
        step(r`Como $a = -2 < 0$ el vértice es un máximo. Calcula su coordenada $x$.`, vertexX(Q), {
          prompt: r`¿Cuánto vale $x = -\frac{b}{2a}$?`,
          answer: ans.num(m),
        }),
        step(r`El área máxima es $A(${m})$.`, r`A(${m}) = ${m}(${L} - ${2 * m}) = ${A}`, {
          prompt: r`¿Cuánto vale $A(${m})$?`,
          answer: ans.num(A),
        }),
        step(r`Con $x = ${m}$ m el área es máxima: **${A} m²**.`),
      ],
    };
  }

  if (level === 2) {
    const m = rng.int(5, 25);
    const L = 4 * m;
    const Q = quadFromStd(-2, L, 0);
    const A = 2 * m * m;
    return {
      variant: 'cerca',
      statement: r`${name} tiene ${L} metros de malla para cercar un terreno rectangular que colinda con un río; el lado del río no necesita cerca. ¿Qué dimensiones dan el área máxima y cuál es esa área?`,
      figure: fenceFigure(false),
      answer: ans.multi([
        [r`Lado perpendicular al río ($x$)`, ans.num(m, { unit: 'm' })],
        [r`Lado paralelo al río ($y$)`, ans.num(2 * m, { unit: 'm' })],
        [r`Área máxima`, ans.num(A, { unit: 'm²' })],
      ]),
      answerLatex: r`x = ${m},\ y = ${2 * m},\ A = ${A}`,
      oracle: [
        axisOracle(Q, 0),
        { kind: 'value', expr: `${L} - 2x`, at: { x: m }, part: 1 },
        { kind: 'value', expr: Q.P.toExpr(), at: { x: m }, part: 2 },
      ],
      seconds: 130,
      hints: [
        r`La malla cubre dos lados de longitud $x$ y un lado de longitud $y$: $2x + y = ${L}$. Despeja $y$ y sustituye en $A = xy$.`,
        r`El área queda como función cuadrática de $x$ con $a < 0$: su máximo es el vértice.`,
      ],
      solution: [
        step(
          r`Sea $x$ cada lado perpendicular al río y $y$ el lado paralelo. La malla cubre dos lados $x$ y un lado $y$ (el río no lleva).`,
          r`2x + y = ${L}`,
        ),
        step(r`Despeja $y$ para tener una sola variable.`, r`y = ${fmt.terms([[L, ''], [-2, 'x']])}`, {
          prompt: r`Escribe $y$ en función de $x$.`,
          answer: ans.expr(`${L} - 2x`),
        }),
        modelStep(r`El área es $A = x \cdot y$. Sustituye $y$ y desarrolla.`, Q.P, 'A(x)'),
        step(r`Como $a = -2 < 0$, el máximo está en el vértice.`, vertexX(Q), {
          prompt: r`¿Cuánto vale $x = -\frac{b}{2a}$?`,
          answer: ans.num(m),
        }),
        step(r`Calcula el otro lado y el área con $x = ${m}$.`, r`y = ${L} - 2(${m}) = ${2 * m}, \qquad A = ${m} \cdot ${2 * m} = ${A}`, {
          prompt: r`¿Cuánto mide $y$?`,
          answer: ans.num(2 * m),
        }),
        step(r`Las dimensiones óptimas son **${m} m por ${2 * m} m**, con un área máxima de **${A} m²**.`),
      ],
    };
  }

  // Nivel 3: dos corrales iguales (3 lados x y 2 lados y).
  const j = rng.int(2, 8);
  const L = 12 * j;
  const xs = 2 * j;
  const ys = 3 * j;
  const A = xs * ys;
  const Q = quadFromStd(Frac.of(-3, 2), L / 2, 0);
  return {
    variant: 'cerca',
    statement: r`${name} quiere hacer dos corrales rectangulares iguales y contiguos, como muestra la figura (un rectángulo dividido por una cerca interior), con ${L} metros de malla en total. ¿Qué medidas $x$ y $y$ dan el área total máxima y cuál es esa área?`,
    figure: fenceFigure(true),
    answer: ans.multi([
      [r`Medida $x$`, ans.num(xs, { unit: 'm' })],
      [r`Medida $y$`, ans.num(ys, { unit: 'm' })],
      [r`Área total máxima`, ans.num(A, { unit: 'm²' })],
    ]),
    answerLatex: r`x = ${xs},\ y = ${ys},\ A = ${A}`,
    oracle: [
      axisOracle(Q, 0),
      { kind: 'value', expr: `(${L} - 3x)/2`, at: { x: xs }, part: 1 },
      { kind: 'value', expr: Q.P.toExpr(), at: { x: xs }, part: 2 },
    ],
    seconds: 180,
    hints: [
      r`Cuenta la malla: hay tres segmentos de longitud $x$ y dos de longitud $y$, así que $3x + 2y = ${L}$.`,
      r`Despeja $y$, sustituye en $A = xy$ y busca el vértice de la parábola.`,
    ],
    solution: [
      step(
        r`Hay tres segmentos verticales de longitud $x$ (dos laterales y la cerca interior) y dos horizontales de longitud $y$. Toda la malla se usa.`,
        r`3x + 2y = ${L}`,
      ),
      step(r`Despeja $y$.`, r`y = \frac{${L} - 3x}{2} = ${Poly.of(Frac.of(-3, 2), L / 2).toLatex()}`, {
        prompt: r`¿Cuánto vale $y$ cuando $x = 0$?`,
        answer: ans.num(L / 2),
      }),
      modelStep(r`El área total es $A = x \cdot y$. Sustituye y desarrolla.`, Q.P, 'A(x)'),
      step(r`Como $a = -\frac{3}{2} < 0$, el máximo está en el vértice.`, vertexX(Q), {
        prompt: r`¿Cuánto vale $x = -\frac{b}{2a}$?`,
        answer: ans.num(xs),
      }),
      step(r`Calcula $y$ y el área con $x = ${xs}$.`, r`y = \frac{${L} - 3(${xs})}{2} = ${ys}, \qquad A = ${xs} \cdot ${ys} = ${A}`, {
        prompt: r`¿Cuánto mide $y$?`,
        answer: ans.num(ys),
      }),
      step(r`Las medidas óptimas son $x = ${xs}$ m y $y = ${ys}$ m, con un área total máxima de **${A} m²**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: altura de un proyectil                                         */
/* -------------------------------------------------------------------------- */

function proyectil(rng: Rng, level: Level): Problem {
  const j = level === 3 ? rng.pick([3, 5, 7]) : rng.int(1, 4);
  const v0 = level === 3 ? 16 * j : 32 * j;
  const h0 = level === 1 ? rng.pick([0, 20, 40, 60]) : rng.int(3, 80);
  const Q = quadFromStd(-16, v0, h0);
  const t = Q.h.toNumber();
  const hmax = Q.k.toNumber();
  const item = rng.pick(['una pelota', 'una piedra', 'un cohete de juguete', 'un balón']);
  const Pt = Q.P.toLatex('t');

  return {
    variant: 'proyectil',
    statement:
      h0 === 0
        ? r`Se lanza ${item} hacia arriba desde el suelo con una velocidad inicial de ${v0} pies por segundo. Su altura (en pies) a los $t$ segundos es $h(t) = ${Pt}$. ¿En qué instante alcanza su altura máxima y cuál es esa altura?`
        : r`Se lanza ${item} hacia arriba desde una plataforma de ${h0} pies de altura con una velocidad inicial de ${v0} pies por segundo. Su altura (en pies) a los $t$ segundos es $h(t) = ${Pt}$. ¿En qué instante alcanza su altura máxima y cuál es esa altura?`,
    answer: ans.multi([
      [r`Instante de la altura máxima`, ans.num(t, { unit: 's' })],
      [r`Altura máxima`, ans.num(hmax, { unit: 'pies' })],
    ]),
    answerLatex: r`t = ${fmt.num(t)}\ \text{s},\quad h = ${hmax}\ \text{pies}`,
    oracle: [axisOracle(Q, 0, 't'), { kind: 'value', expr: Q.P.toExpr('t'), at: { t }, part: 1 }],
    calc: true,
    seconds: 90,
    hints: [
      r`$h(t)$ es una función cuadrática con $a = -16 < 0$: su valor máximo está en el vértice.`,
      r`El instante es $t = -\frac{b}{2a}$ y la altura máxima es $h$ evaluada en ese instante.`,
    ],
    solution: [
      step(
        r`Identifica los coeficientes. Como $a = -16 < 0$, la parábola abre hacia abajo: la altura máxima está en el vértice.`,
        r`a = -16,\quad b = ${v0},\quad c = ${h0}`,
      ),
      step(r`El instante de la altura máxima es la coordenada $t$ del vértice.`, vertexX(Q, 't'), {
        prompt: r`¿Cuánto vale $t = -\frac{b}{2a}$?`,
        answer: ans.num(t),
      }),
      step(
        r`La altura máxima es $h(${fmt.num(t)})$: sustituye.`,
        r`h(${fmt.num(t)}) = ${fmt.num(hmax)}`,
        { prompt: r`¿Cuánto vale $h(${fmt.num(t)})$?`, answer: ans.num(hmax) },
      ),
      step(r`A los **${plural(t, 'segundo')}** el objeto alcanza su altura máxima, de **${hmax} pies**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: utilidad (ingreso − costo)                                     */
/* -------------------------------------------------------------------------- */

function beneficio(rng: Rng, level: Level): Problem {
  const items = rng.pick(ITEMS);

  if (level === 1) {
    const B = rng.int(1, 4);
    const xs = rng.int(8, 25);
    const C = 2 * B * xs;
    const F = rng.int(20, Math.floor(B * xs * xs * 0.7));
    const Q = quadFromStd(-B, C, -F);
    const U = Q.k.toNumber();
    return {
      variant: 'beneficio',
      statement: r`La utilidad diaria (en pesos) de un taller por producir y vender $x$ ${items} es $U(x) = ${Q.P.toLatex()}$. ¿Cuántas ${items} debe producir para tener la mayor utilidad posible y cuánto es esa utilidad?`,
      answer: ans.multi([
        [r`Cantidad que maximiza la utilidad`, ans.num(xs, { unit: items })],
        [r`Utilidad máxima`, ans.num(U, { unit: 'pesos' })],
      ]),
      answerLatex: r`x = ${xs},\quad U = ${U}`,
      oracle: [axisOracle(Q, 0), { kind: 'value', expr: Q.P.toExpr(), at: { x: xs }, part: 1 }],
      calc: true,
      seconds: 80,
      hints: [
        r`$U$ es cuadrática con $a < 0$: el máximo está en el vértice.`,
        r`Calcula $x = -\frac{b}{2a}$ y sustituye en $U(x)$; el término constante es negativo (costos fijos).`,
      ],
      solution: [
        step(r`Como $a = ${-B} < 0$ la parábola abre hacia abajo y el vértice es el máximo.`, r`a = ${-B},\quad b = ${C},\quad c = ${-F}`),
        step(r`La cantidad óptima es la coordenada $x$ del vértice.`, vertexX(Q), { prompt: r`¿Cuánto vale $-\frac{b}{2a}$?`, answer: ans.num(xs) }),
        step(r`La utilidad máxima es $U(${xs})$.`, r`U(${xs}) = ${U}`, { prompt: r`¿Cuánto vale $U(${xs})$?`, answer: ans.num(U) }),
        step(r`Produciendo **${xs} ${items}** al día la utilidad es máxima: **${U} pesos**.`),
      ],
    };
  }

  // Niveles 2 y 3: utilidad = ingreso − costo. En el nivel 3 el precio baja medio peso por pieza.
  const half = level === 3;
  const c = rng.int(5, 40);
  const B = half ? Frac.of(1, 2) : Frac.of(rng.int(1, 5));
  const xs = half ? 2 * rng.int(10, 50) : rng.int(8, 35);
  const Umax = B.mul(xs * xs).toNumber();
  const F = rng.int(20, Math.min(700, Math.floor(Umax * 0.7)));
  const A = B.mul(2 * xs).add(c).toNumber();
  const priceTex = fmt.terms([[A, ''], [B.neg(), 'x']]);
  const R = Poly.of(B.neg(), A, 0);
  const Q = quadFromStd(B.neg(), Frac.of(A - c), -F);
  const U = Q.k.toNumber();

  return {
    variant: 'beneficio',
    statement: r`Un taller vende $x$ ${items} al día. El precio de venta por pieza es $p = ${priceTex}$ pesos, y producir cada pieza cuesta ${c} pesos, además de ${F} pesos diarios de gastos fijos. ¿Cuántas ${items} debe vender para tener la mayor utilidad y cuánto es esa utilidad? (Utilidad = ingreso − costo.)`,
    answer: ans.multi([
      [r`Cantidad que maximiza la utilidad`, ans.num(xs, { unit: items })],
      [r`Utilidad máxima`, ans.num(U, { unit: 'pesos' })],
    ]),
    answerLatex: r`x = ${xs},\quad U = ${U}`,
    oracle: [axisOracle(Q, 0), { kind: 'value', expr: Q.P.toExpr(), at: { x: xs }, part: 1 }],
    calc: true,
    seconds: 150,
    hints: [
      r`Primero el ingreso: $R(x) = x \cdot p$. El costo total es $${c}x + ${F}$. Resta para obtener $U(x)$.`,
      r`$U$ es cuadrática con $a < 0$: el máximo está en el vértice.`,
    ],
    solution: [
      modelStep(r`El ingreso es el precio por la cantidad: $R(x) = x \cdot p$.`, R, 'R(x)'),
      step(r`El costo total es el costo por pieza por la cantidad, más los gastos fijos.`, r`C(x) = ${fmt.terms([[c, 'x'], [F, '']])}`),
      modelStep(r`La utilidad es ingreso menos costo: $U = R - C$. Reduce términos semejantes.`, Q.P, 'U(x)', 'x', {
        prompt: r`En la utilidad reducida $U(x) = R(x) - C(x)$, ¿cuánto vale el coeficiente $b$ de $x$?`,
        answer: ans.num(A - c),
      }),
      step(r`Como $a = ${fmt.num(Q.a)} < 0$, el máximo está en el vértice.`, vertexX(Q), {
        prompt: r`¿Cuánto vale $x = -\frac{b}{2a}$?`,
        answer: ans.num(xs),
      }),
      step(r`La utilidad máxima es $U(${xs})$.`, r`U(${xs}) = ${U}`, { prompt: r`¿Cuánto vale $U(${xs})$?`, answer: ans.num(U) }),
      step(r`Vendiendo **${xs} ${items}** al día se obtiene la utilidad máxima, de **${U} pesos**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/optimizacion-cuadratica',

  lesson: {
    intro: r`Muchos problemas piden «lo mejor posible»: el mayor ingreso, el área más grande o la altura máxima. Si la cantidad que quieres optimizar se puede escribir como una función cuadrática, la respuesta está en el **vértice** de su parábola: $x = -\frac{b}{2a}$ da el valor óptimo de la variable y $f(x)$ evaluada ahí da el máximo (si $a < 0$) o el mínimo (si $a > 0$).`,

    visual: {
      text: r`Ejemplo: con 40 m de malla se cerca un terreno junto a un río. La malla cubre dos lados \naranja{$x$} y un lado \verde{$y$}, así que $2\naranja{x} + \verde{y} = 40$ y $\verde{y} = 40 - 2\naranja{x}$. El área es $A = \naranja{x} \cdot \verde{y}$, es decir

$$A(x) = x(40 - 2x) = -2x^2 + 40x .$$

Esa función es una parábola que abre hacia abajo. Su punto más alto, el vértice \rojo{$(10, 200)$}, responde todo: el área máxima es de \rojo{200 m²} y se logra con $x = 10$ m, de donde $y = 40 - 2(10) = 20$ m.`,
      figures: [
        {
          figure: fenceFigure(false),
          caption: r`Dos lados \naranja{$x$} y un lado \verde{$y$} usan toda la malla; el río no lleva cerca.`,
        },
        {
          figure: graph({
            x: [0, 22],
            y: [-20, 230],
            fns: [{ expr: '-2x^2+40x', color: 'azul' }],
            segments: [
              { from: [10, 0], to: [10, 200], color: 'naranja', dashed: true },
              { from: [0, 200], to: [10, 200], color: 'verde', dashed: true },
            ],
            points: [{ x: 10, y: 200, color: 'rojo', label: r`(10, 200)` }],
            xLabel: 'x (m)',
            yLabel: 'A (m²)',
            alt: `Parábola azul que abre hacia abajo; su punto más alto, marcado en rojo, está en x igual a diez y área igual a doscientos. Dos segmentos punteados lo unen con los ejes.`,
          }),
          caption: r`El vértice \rojo{$(10, 200)$} es el máximo: $x = 10$ da el área más grande, \rojo{200 m²}.`,
        },
      ],
    },

    auditory: {
      script:
        'Optimizar significa buscar lo mejor: el mayor ingreso, la mayor área, la altura más alta. Cuando el problema se puede describir con una función cuadrática, la respuesta está en el vértice. ' +
        'El truco tiene cuatro pasos. Primero, decide qué cantidad quieres hacer lo más grande o lo más pequeña, y llama equis a lo que puedes controlar. Segundo, escribe esa cantidad como una función de equis, con una sola variable. Por ejemplo, el ingreso es el precio por la cantidad vendida, y el área de un rectángulo es base por altura. Tercero, ordena la función como a equis cuadrada más be equis más ce y encuentra el vértice con menos be entre dos a. Cuarto, sustituye ese valor para conseguir el máximo o mínimo, y responde con una frase y con unidades. ' +
        'No olvides que el signo de a decide: si es negativo, el vértice es un máximo; si es positivo, un mínimo. Y revisa que el resultado tenga sentido: una cantidad de artículos no puede ser negativa.',
      mnemonic: 'Variable, función, vértice, frase: así se optimiza sin que nada se te quiebre.',
      selfTalk: 'Piensa en un problema de cercar un terreno: ¿qué cantidad escoges como equis, cómo llegas a una función con una sola variable y por qué el vértice contesta la pregunta? Cuéntalo en voz alta.',
    },

    reading: {
      text: r`**Idea.** Si una cantidad $Q$ depende de una variable $x$ mediante una función cuadrática $f(x) = ax^2 + bx + c$, su valor extremo ocurre en el vértice: en $x^{*} = -\dfrac{b}{2a}$ y vale $f(x^{*})$. Es un **máximo** si $a < 0$ y un **mínimo** si $a > 0$.

**Procedimiento.**

1. Identifica la cantidad que se quiere optimizar y define la variable $x$ que se controla.
2. Expresa la cantidad como función de $x$ solo. Si hay una restricción (por ejemplo, la longitud de la malla), úsala para eliminar la otra variable.
3. Escribe la función en la forma $ax^2 + bx + c$ y confirma el signo de $a$.
4. Calcula $x^{*} = -\frac{b}{2a}$ y después $f(x^{*})$.
5. Verifica que $x^{*}$ tenga sentido en el contexto (no sea negativo, no exceda un límite) y responde la pregunta con unidades.

**Modelos frecuentes.**

- Ingreso $=$ precio $\times$ cantidad; costo total $=$ costo variable $+$ costos fijos; utilidad $=$ ingreso $-$ costo.
- Área de un rectángulo $= x\,y$ con la restricción de la malla.
- Altura de un proyectil: $h(t) = -16t^2 + v_0 t + h_0$ (pies) o $h(t) = -4.9t^2 + v_0 t + h_0$ (metros).

**Notas.** La respuesta de un problema suele tener dos partes: *dónde* se alcanza el óptimo ($x^{*}$) y *cuánto vale* ($f(x^{*})$). Lee con cuidado cuál de las dos se pide, o si piden ambas.`,
      terms: [
        { term: 'Optimización', def: r`Búsqueda del valor máximo o mínimo de una cantidad sujeta a ciertas condiciones.` },
        { term: 'Función objetivo', def: r`La función que modela la cantidad que se quiere maximizar o minimizar, escrita con una sola variable.` },
        { term: 'Restricción', def: r`Condición del problema (por ejemplo, la cantidad de malla disponible) que relaciona las variables.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: un terreno junto a un río con $L$ metros de malla y un ancho $w$ que tú eliges. El punto de la curva es el área del terreno con ese ancho. **Predice** antes de mover: ¿hacia qué valor de $w$ crees que sube más el área? 1) Con $L = 40$, prueba todos los anchos de $1$ a $12$ y anota el área que marca la lectura. ¿Cuál fue la mayor? 2) Compara con $x = -\frac{b}{2a}$: ¿coincide? 3) Cambia $L$ a $48$ y repite. ¿Qué relación guarda el largo óptimo con el ancho óptimo? 4) ¿Cuánto crece el área máxima cuando $L$ se duplica?`,
      explore: {
        params: [
          { name: 'L', label: r`L`, min: 24, max: 60, step: 4, value: 40 },
          { name: 'w', label: r`w`, min: 1, max: 12, step: 1, value: 3 },
        ],
        graph: graph({
          x: [0, 32],
          y: [-10, 470],
          fns: [{ expr: 'x*(L-2x)', color: 'azul', domain: [0, 30] }],
          points: [
            { x: 'w', y: 'w*(L-2w)', color: 'naranja' },
            { x: 'L/4', y: 'L^2/8', color: 'rojo' },
          ],
          xLabel: 'x (m)',
          yLabel: 'A (m²)',
          alt: `Parábola azul que da el área x por L menos dos x. Un punto naranja marca el área con el ancho w elegido y un punto rojo marca el área máxima en el vértice.`,
        }),
        readouts: [
          { label: r`Largo $y = L - 2w$`, expr: 'L-2*w', decimals: 0 },
          { label: r`Área con $w$: $A(w)$`, expr: 'w*(L-2*w)', decimals: 0 },
          { label: r`Área máxima $\frac{L^2}{8}$`, expr: 'L^2/8', decimals: 0 },
        ],
        prompt: r`El punto \naranja{naranja} es el área con el ancho $w$ que elegiste; el \rojo{rojo} es el vértice, el máximo. Mueve $w$ hasta que el naranja tape al rojo.`,
      },
    },

    formulas: [
      r`x^{*} = -\frac{b}{2a}, \qquad f_{\text{óptimo}} = f(x^{*})`,
      r`\text{Ingreso} = \text{precio} \times \text{cantidad}`,
      r`\text{Utilidad} = \text{ingreso} - \text{costo}`,
      r`h(t) = -16t^2 + v_0 t + h_0 \ \text{(pies)}`,
    ],

    mistakes: [
      {
        wrong: r`«El ingreso máximo es $x = 20$» (cuando $R(x) = -2x^2 + 80x$)`,
        right: r`$x = 20$ unidades dan el ingreso máximo, que es $R(20) = 800$ pesos`,
        why: r`$x^{*}$ dice *dónde* está el máximo, no *cuánto vale*. Si piden el valor máximo, sustituye $x^{*}$ en la función.`,
      },
      {
        wrong: r`Con 40 m de malla y un río: $2x + 2y = 40$`,
        right: r`$2x + y = 40$`,
        why: r`El lado del río no lleva malla. Dibuja el terreno y cuenta solo los lados que sí se cercan antes de escribir la restricción.`,
      },
      {
        wrong: r`«Las dimensiones del terreno son $10$ m por $10$ m» (se encontró $x = 10$ y se olvidó $y$)`,
        right: r`$x = 10$ m y $y = 40 - 2(10) = 20$ m`,
        why: r`El vértice solo da la variable que usaste como $x$. El otro lado sale de la restricción: sustituye $x^{*}$ en $y = 40 - 2x$.`,
      },
    ],

    realWorld: r`Las empresas fijan precios para maximizar su ingreso, los agricultores cercan el mayor terreno posible con la malla que tienen y los ingenieros calculan la altura máxima de un chorro de agua o de un proyectil.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'cerca':
        return cerca(rng, level);
      case 'proyectil':
        return proyectil(rng, level);
      case 'beneficio':
        return beneficio(rng, level);
      default:
        return ingreso(rng, level);
    }
  },
});
