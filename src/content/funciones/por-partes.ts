/**
 * Funciones definidas por partes: evaluarlas (en números y en contextos) y relacionarlas con su gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly, NAMES } from '@/content/kit';
import type { GraphSpec, Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['evaluar', 'aplicado', 'leer-grafica', 'elegir-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Modelo de una función por partes                                           */
/* -------------------------------------------------------------------------- */

type Form = 'lin' | 'quad';

interface Piece {
  form: Form;
  /** Pendiente (lineal) o coeficiente de x² (cuadrática). 0 = constante. */
  a: number;
  b: number;
  lo: number | null;
  hi: number | null;
  loC: boolean;
  hiC: boolean;
}

const polyOf = (p: Piece): Poly => (p.form === 'quad' ? Poly.of(p.a, 0, p.b) : Poly.of(p.a, p.b));
const exprOf = (p: Piece, v = 'x'): string => polyOf(p).toExpr(v);
const texOf = (p: Piece, v = 'x'): string => polyOf(p).toLatex(v);
const valueAt = (p: Piece, x: number): number => polyOf(p).eval(x).n;

const inPiece = (p: Piece, x: number): boolean =>
  (p.lo === null || x > p.lo || (p.loC && x === p.lo)) && (p.hi === null || x < p.hi || (p.hiC && x === p.hi));

function condTex(p: Piece, v = 'x'): string {
  const le = (c: boolean) => (c ? r`\le` : '<');
  const ge = (c: boolean) => (c ? r`\ge` : '>');
  if (p.lo === null && p.hi !== null) return `${v} ${le(p.hiC)} ${p.hi}`;
  if (p.hi === null && p.lo !== null) return `${v} ${ge(p.loC)} ${p.lo}`;
  return `${p.lo} ${le(p.loC)} ${v} ${le(p.hiC)} ${p.hi}`;
}

/** `\begin{cases} … \end{cases}` con una fila por tramo. */
function casesTex(pcs: Piece[], v = 'x'): string {
  const rows = pcs.map((p) => `${texOf(p, v)} & \\text{si } ${condTex(p, v)}`);
  return r`\begin{cases} ${rows.join(r` \\ `)} \end{cases}`;
}

function pieceIndex(pcs: Piece[], x: number): number {
  const i = pcs.findIndex((p) => inPiece(p, x));
  if (i < 0) throw new Error(`x = ${x} no pertenece a ningún tramo`);
  return i;
}

/** Puntos de unión entre tramos consecutivos. */
const breakpoints = (pcs: Piece[]): number[] => pcs.slice(0, -1).map((p) => p.hi as number);

/** p(a) con la sustitución visible: `3\cdot(-2) + 1`, `(-2)^{2} + 5`… */
function subNum(p: Piece, a: number): string {
  const par = a <= 0 ? `(${a})` : `${a}`;
  const items: [number, string][] = [];
  const c2 = p.form === 'quad' ? p.a : 0;
  const c1 = p.form === 'lin' ? p.a : 0;
  if (c2 !== 0) items.push([Math.sign(c2), Math.abs(c2) === 1 ? `${par}^{2}` : `${Math.abs(c2)}\\cdot ${par}^{2}`]);
  if (c1 !== 0) items.push([Math.sign(c1), Math.abs(c1) === 1 ? par : `${Math.abs(c1)}\\cdot ${par}`]);
  if (p.b !== 0 || items.length === 0) items.push([p.b < 0 ? -1 : 1, `${Math.abs(p.b)}`]);
  return fmt.terms(items);
}

/* -------------------------------------------------------------------------- */
/*  Generación de funciones por partes                                         */
/* -------------------------------------------------------------------------- */

interface PWOpts {
  /** Todos los valores deben caber en la ventana [-6, 6]. */
  graph: boolean;
  /** Probabilidad de que cada unión tenga salto (0 = continua). */
  jumpProb: number;
  /** Exige al menos un salto. */
  needJump?: boolean;
  /** El tramo central es cuadrático (solo con 3 tramos). */
  quadMid?: boolean;
}

function bounded(pcs: Piece[]): boolean {
  for (const p of pcs) {
    const lo = p.lo ?? -6;
    const hi = p.hi ?? 6;
    const xs = [lo, hi];
    if (p.form === 'quad' && lo < 0 && hi > 0) xs.push(0);
    for (const x of xs) if (Math.abs(valueAt(p, x)) > 6) return false;
  }
  return true;
}

function makePW(rng: Rng, n: 2 | 3, o: PWOpts): Piece[] {
  for (let attempt = 0; attempt < 400; attempt++) {
    const cs: number[] = [];
    if (n === 2) cs.push(rng.int(-3, 3));
    else {
      const c1 = rng.int(-3, 0);
      const c2 = c1 + rng.int(2, 4);
      if (c2 > 3) continue;
      cs.push(c1, c2);
    }
    const closedLeft = cs.map(() => rng.bool());
    const pcs: Piece[] = [];
    let jumps = 0;
    let ok = true;
    for (let i = 0; i < n; i++) {
      const form: Form = o.quadMid && n === 3 && i === 1 ? 'quad' : 'lin';
      const a = form === 'quad' ? rng.pick([1, -1]) : rng.pick([-2, -1, 0, 1, 1, 2]);
      let b = rng.int(-4, 4);
      const lo = i === 0 ? null : cs[i - 1];
      const hi = i === n - 1 ? null : cs[i];
      const p: Piece = { form, a, b, lo, hi, loC: i > 0 ? !closedLeft[i - 1] : false, hiC: i < n - 1 ? closedLeft[i] : false };
      if (i > 0) {
        const c = cs[i - 1];
        const prev = pcs[i - 1];
        const target = valueAt(prev, c);
        if (rng.bool(o.jumpProb)) {
          if (valueAt(p, c) === target) {
            ok = false;
            break;
          }
          jumps++;
        } else {
          // Continuidad: ajusta b para que coincida con el tramo anterior en la unión.
          b = target - (form === 'quad' ? a * c * c : a * c);
          p.b = b;
        }
      }
      pcs.push(p);
    }
    if (!ok) continue;
    // Los tramos deben ser fórmulas distintas (si no, no habría nada «por partes»).
    if (new Set(pcs.map((p) => `${p.form}|${p.a}|${p.b}`)).size < n) continue;
    if (o.needJump && jumps === 0) continue;
    if (o.graph && !bounded(pcs)) continue;
    // Evita tramos con valores enormes aunque no se grafique.
    if (pcs.some((p) => Math.abs(p.b) > 12)) continue;
    return pcs;
  }
  // Respaldo seguro: dos tramos con salto.
  return [
    { form: 'lin', a: 1, b: 2, lo: null, hi: 1, loC: false, hiC: false },
    { form: 'lin', a: -1, b: 5, lo: 1, hi: null, loC: true, hiC: false },
  ];
}

/** Gráfica de la función por partes con puntos abiertos y cerrados en las uniones. */
function pwGraph(pcs: Piece[], alt: string, extra: Partial<Omit<GraphSpec, 'type' | 'x' | 'y' | 'alt'>> = {}): GraphSpec {
  const points: NonNullable<GraphSpec['points']> = [];
  for (let j = 0; j < pcs.length - 1; j++) {
    const c = pcs[j].hi as number;
    const vl = valueAt(pcs[j], c);
    const vr = valueAt(pcs[j + 1], c);
    if (vl === vr) points.push({ x: c, y: vl, color: 'azul' });
    else {
      points.push({ x: c, y: vl, color: 'azul', open: !pcs[j].hiC });
      points.push({ x: c, y: vr, color: 'azul', open: !pcs[j + 1].loC });
    }
  }
  return graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    fns: pcs.map((p) => ({ expr: exprOf(p), color: 'azul' as const, domain: [p.lo ?? -6, p.hi ?? 6] as [number, number] })),
    points: [...points, ...(extra.points ?? [])],
    ...(extra.vlines ? { vlines: extra.vlines } : {}),
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar                                                        */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  const n: 2 | 3 = level === 1 ? 2 : level === 2 ? rng.pick([2, 3] as const) : 3;
  const pcs = makePW(rng, n, { graph: false, jumpProb: level === 1 ? 0.3 : 0.8, quadMid: level === 3 });
  const bps = breakpoints(pcs);

  // Entradas: una en cada extremo (nivel 1); con puntos de unión en los niveles 2 y 3.
  let inputs: number[];
  const far = (side: 'l' | 'r'): number => (side === 'l' ? bps[0] - rng.int(1, 3) : bps[bps.length - 1] + rng.int(1, 3));
  if (level === 1) inputs = [far('l'), far('r')];
  else if (level === 2) inputs = rng.shuffle([rng.pick(bps), far('l'), far('r')]);
  else inputs = rng.shuffle([bps[0], bps[1], far(rng.pick(['l', 'r'] as const))]);
  inputs = [...new Set(inputs)].filter((x) => Math.abs(x) <= 8);
  while (inputs.length < 2) inputs.push(far(inputs.length % 2 === 0 ? 'l' : 'r') + inputs.length);
  inputs = [...new Set(inputs)];

  const idx = inputs.map((a) => pieceIndex(pcs, a));
  const vals = inputs.map((a, i) => valueAt(pcs[idx[i]], a));
  const parts = inputs.map((a, i) => [r`$${name}(${a}) =$`, ans.num(vals[i])] as [string, ReturnType<typeof ans.num>]);
  const oracle: Oracle[] = inputs.map((a, i) => ({ kind: 'value', expr: exprOf(pcs[idx[i]]), at: { x: a }, part: i }));

  const stepsList: SolutionStep[] = inputs.map((a, i) => {
    const p = pcs[idx[i]];
    const atBoundary = bps.includes(a);
    const why = atBoundary
      ? r`El valor $x = ${a}$ está justo en un punto de cambio. Solo el tramo cuya condición incluye el signo igual lo contiene: $${condTex(p)}$ se cumple con $x = ${a}$.`
      : r`El valor $x = ${a}$ cumple la condición $${condTex(p)}$, así que se usa ese tramo.`;
    return step(
      r`${why} Sustituye en su fórmula $${texOf(p)}$.`,
      r`${name}(${a}) = ${subNum(p, a)} = ${vals[i]}`,
      { prompt: r`¿Cuánto vale $${name}(${a})$?`, answer: ans.num(vals[i]) },
    );
  });

  return {
    variant: 'evaluar',
    statement: r`Sea

$$${name}(x) = ${casesTex(pcs)}$$

Calcula ${inputs.map((a) => `$${name}(${a})$`).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`,
    answer: ans.multi(parts),
    oracle,
    seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
    hints: [
      r`Para cada entrada, primero decide **cuál** condición cumple; solo se usa la fórmula de ese tramo.`,
      r`Si la entrada coincide con un punto de cambio, fíjate qué condición tiene el signo igual ($\le$ o $\ge$).`,
    ],
    solution: [step(r`Una función por partes tiene varias fórmulas; cada entrada $x$ cumple **una sola** condición. Para cada valor, elige el tramo y evalúa solo ahí.`), ...stepsList],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: contextos (tarifas)                                            */
/* -------------------------------------------------------------------------- */

function aplicado(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(['envio', 'mayoreo', 'agua'] as const);
  const person = rng.pick(NAMES);

  if (ctx === 'envio') {
    const c0 = rng.pick([40, 50, 60, 80]);
    const k = rng.int(1, 3);
    const rate = rng.pick([10, 15, 20, 25]);
    const formula = r`C(w) = \begin{cases} ${c0} & \text{si } 0 < w \le ${k} \\ ${c0} + ${rate}(w - ${k}) & \text{si } w > ${k} \end{cases}`;
    const intro = r`Una empresa de mensajería cobra $${c0}$ pesos por un paquete de hasta $${k}$ kg, y $${rate}$ pesos más por cada kilogramo que exceda de $${k}$ kg. El costo $C(w)$, en pesos, de un paquete de $w$ kilogramos es

$$${formula}$$

`;
    if (level === 3) {
      const extra = rng.int(2, 7);
      const cost = c0 + rate * extra;
      const w = k + extra;
      return {
        variant: 'aplicado',
        statement: r`${intro}${person} pagó $${cost}$ pesos por enviar un paquete. ¿Cuántos kilogramos pesaba?`,
        answer: ans.num(w, { unit: 'kg' }),
        oracle: { kind: 'roots', lhs: `${c0} + ${rate}(w - ${k})`, rhs: String(cost), var: 'w' },
        seconds: 120,
        calc: true,
        hints: [
          r`Como $${cost} > ${c0}$, el paquete excede de $${k}$ kg: se usa la segunda fórmula.`,
          r`Iguala la segunda fórmula a $${cost}$ y despeja $w$.`,
        ],
        solution: [
          step(r`El costo mínimo es $${c0}$ pesos. Como se pagó $${cost}$, que es más, el paquete excede de $${k}$ kg y se usa la segunda fórmula.`),
          step(r`Iguala la fórmula al costo pagado y aísla el término con $w$.`, r`${c0} + ${rate}(w - ${k}) = ${cost} \;\Rightarrow\; ${rate}(w - ${k}) = ${cost - c0}`, {
            prompt: r`¿Cuánto vale $${cost} - ${c0}$?`,
            answer: ans.num(cost - c0),
          }),
          step(r`Divide entre $${rate}$ y despeja $w$.`, r`w - ${k} = ${extra} \;\Rightarrow\; w = ${w}`),
          step(r`Comprueba: $w = ${w} > ${k}$, así que la segunda fórmula era la correcta. El paquete pesaba $${w}$ kg.`),
        ],
      };
    }
    const beyond = level === 1 ? rng.bool(0.6) : true;
    const w = beyond ? k + (level === 2 ? rng.pick([1.5, 2.5, 3.5, 4, 5, 6]) : rng.int(1, 5)) : rng.int(1, k);
    const cost = beyond ? c0 + rate * (w - k) : c0;
    return {
      variant: 'aplicado',
      statement: r`${intro}¿Cuánto cuesta enviar un paquete de $${w}$ kg?`,
      answer: ans.num(cost, { unit: 'pesos' }),
      oracle: { kind: 'value', expr: beyond ? `${c0} + ${rate}(w - ${k})` : String(c0), at: { w } },
      seconds: 60,
      calc: level === 2,
      hints: [r`Compara el peso con $${k}$ kg para decidir qué fórmula usar.`, beyond ? r`Sustituye $w$ en la segunda fórmula y calcula primero el paréntesis.` : r`Si el peso no pasa de $${k}$ kg, el costo es el mínimo.`],
      solution: beyond
        ? [
            step(r`Compara el peso con el punto de cambio: $${w} > ${k}$, así que se usa la segunda fórmula (hay kilos excedentes).`, r`w = ${w} > ${k}`),
            step(r`Sustituye $w = ${w}$ y calcula el exceso entre paréntesis.`, r`C(${w}) = ${c0} + ${rate}(${w} - ${k}) = ${c0} + ${rate}\cdot ${w - k}`, { prompt: r`¿Cuántos kilogramos exceden de $${k}$?`, answer: ans.num(w - k) }),
            step(r`Multiplica y suma.`, r`C(${w}) = ${c0} + ${rate * (w - k)} = ${cost}`),
          ]
        : [
            step(r`Compara el peso con el punto de cambio: $${w} \le ${k}$, así que se usa la primera fórmula (el costo mínimo).`, r`0 < ${w} \le ${k}`),
            step(r`La primera fórmula es una constante: no depende de $w$.`, r`C(${w}) = ${cost}`),
          ],
    };
  }

  if (ctx === 'mayoreo') {
    const n1 = rng.pick([10, 12, 20, 25]);
    const n2 = n1 * rng.pick([2, 3, 4]);
    const p1 = rng.pick([30, 36, 40, 45, 50]);
    const p2 = p1 - rng.pick([3, 4, 5]);
    const p3 = p2 - rng.pick([3, 4, 5]);
    const formula = r`T(n) = \begin{cases} ${p1}n & \text{si } 1 \le n < ${n1} \\ ${p2}n & \text{si } ${n1} \le n < ${n2} \\ ${p3}n & \text{si } n \ge ${n2} \end{cases}`;
    const tier = level === 1 ? rng.pick([0, 1]) : rng.pick([1, 2, 'b1', 'b2']);
    let n: number;
    let t: number;
    if (tier === 'b1') {
      n = n1;
      t = 1;
    } else if (tier === 'b2') {
      n = n2;
      t = 2;
    } else {
      t = tier as number;
      n = t === 0 ? rng.int(2, n1 - 1) : t === 1 ? rng.int(n1 + 1, n2 - 1) : n2 + rng.int(1, 20);
    }
    const price = [p1, p2, p3][t];
    const cond = [`1 \\le n < ${n1}`, `${n1} \\le n < ${n2}`, `n \\ge ${n2}`][t];
    return {
      variant: 'aplicado',
      statement: r`Una papelería vende cuadernos a precio de mayoreo: mientras más compras, menor es el precio por pieza. El total en pesos por comprar $n$ cuadernos es

$$${formula}$$

${person} necesita $${n}$ cuadernos. ¿Cuánto paga en total?`,
      answer: ans.num(price * n, { unit: 'pesos' }),
      oracle: { kind: 'value', expr: `${price}n`, at: { n } },
      seconds: 60,
      calc: true,
      hints: [r`Busca en cuál de las tres condiciones está $n = ${n}$; fíjate qué extremos incluyen el signo igual.`, r`Multiplica el precio de ese tramo por el número de cuadernos.`],
      solution: [
        step(r`Decide el tramo: $n = ${n}$ cumple $${cond}$${n === n1 || n === n2 ? r` (justo en el punto de cambio, donde el signo igual lo incluye)` : ''}.`, cond),
        step(r`En ese tramo el precio por pieza es $${price}$ pesos. Calcula el total.`, r`T(${n}) = ${price}\cdot ${n} = ${price * n}`, { prompt: r`¿Cuánto vale $${price}\cdot ${n}$?`, answer: ans.num(price * n) }),
      ],
    };
  }

  // agua: tarifa por tramos
  const m = rng.pick([10, 15, 20]);
  const a = rng.pick([6, 8, 10]);
  const b = a + rng.pick([4, 6, 8]);
  const formula = r`R(x) = \begin{cases} ${a}x & \text{si } 0 \le x \le ${m} \\ ${a * m} + ${b}(x - ${m}) & \text{si } x > ${m} \end{cases}`;
  const intro = r`Un servicio de agua cobra $${a}$ pesos por metro cúbico hasta $${m}$ m³, y $${b}$ pesos por cada metro cúbico que exceda de $${m}$ m³. El recibo $R(x)$, en pesos, por consumir $x$ metros cúbicos es

$$${formula}$$

`;
  if (level === 3) {
    const extra = rng.int(2, 9);
    const cost = a * m + b * extra;
    return {
      variant: 'aplicado',
      statement: r`${intro}El recibo de ${person} fue de $${cost}$ pesos. ¿Cuántos metros cúbicos consumió?`,
      answer: ans.num(m + extra, { unit: 'm³' }),
      oracle: { kind: 'roots', lhs: `${a * m} + ${b}(x - ${m})`, rhs: String(cost), var: 'x' },
      seconds: 130,
      calc: true,
      hints: [
        r`Calcula cuánto cuestan exactamente los primeros $${m}$ m³: si pagó más que eso, usó la segunda fórmula.`,
        r`Iguala la segunda fórmula al recibo y despeja $x$.`,
      ],
      solution: [
        step(r`Los primeros $${m}$ m³ cuestan $${a}\cdot ${m} = ${a * m}$ pesos. Como el recibo es de $${cost}$, mayor que ese valor, hay exceso: se usa la segunda fórmula.`),
        step(r`Iguala la fórmula al recibo y deja el término con $x$ solo.`, r`${a * m} + ${b}(x - ${m}) = ${cost} \;\Rightarrow\; ${b}(x - ${m}) = ${cost - a * m}`, { prompt: r`¿Cuánto vale $${cost} - ${a * m}$?`, answer: ans.num(cost - a * m) }),
        step(r`Divide entre $${b}$ y despeja $x$.`, r`x - ${m} = ${extra} \;\Rightarrow\; x = ${m + extra}`),
        step(r`Comprueba: $${m + extra} > ${m}$, así que la segunda fórmula era la correcta. Consumió $${m + extra}$ m³.`),
      ],
    };
  }
  const beyond = level === 1 ? rng.bool() : rng.bool(0.75);
  const x = beyond ? m + rng.int(1, 8) : rng.int(2, m);
  const cost = beyond ? a * m + b * (x - m) : a * x;
  return {
    variant: 'aplicado',
    statement: r`${intro}¿De cuánto es el recibo si ${person} consume $${x}$ m³?`,
    answer: ans.num(cost, { unit: 'pesos' }),
    oracle: { kind: 'value', expr: beyond ? `${a * m} + ${b}(x - ${m})` : `${a}x`, at: { x } },
    seconds: 70,
    calc: true,
    hints: [r`Compara $${x}$ con $${m}$ para decidir qué fórmula usar.`, beyond ? r`Calcula primero el exceso $x - ${m}$ y multiplícalo por $${b}$.` : r`En el primer tramo basta multiplicar por $${a}$.`],
    solution: beyond
      ? [
          step(r`Compara el consumo con el punto de cambio: $${x} > ${m}$, así que se usa la segunda fórmula.`, r`x = ${x} > ${m}`),
          step(r`Sustituye $x = ${x}$.`, r`R(${x}) = ${a * m} + ${b}(${x} - ${m}) = ${a * m} + ${b}\cdot ${x - m}`, { prompt: r`¿Cuántos m³ exceden de $${m}$?`, answer: ans.num(x - m) }),
          step(r`Multiplica y suma.`, r`R(${x}) = ${a * m} + ${b * (x - m)} = ${cost}`),
        ]
      : [
          step(r`Compara el consumo con el punto de cambio: $${x} \le ${m}$, así que se usa la primera fórmula.`, r`0 \le ${x} \le ${m}`),
          step(r`Multiplica por el precio del primer tramo.`, r`R(${x}) = ${a}\cdot ${x} = ${cost}`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: leer valores en la gráfica                                     */
/* -------------------------------------------------------------------------- */

function leerGrafica(rng: Rng, level: Level): Problem {
  const n: 2 | 3 = level === 1 ? 2 : rng.pick([2, 3] as const);
  const pcs = makePW(rng, n, { graph: true, jumpProb: level === 1 ? 0 : 0.85, needJump: level > 1, quadMid: level === 3 });
  const bps = breakpoints(pcs);
  const alt = `Gráfica azul de una función formada por ${n} tramos. En los puntos de unión hay puntos cerrados y abiertos que indican a cuál tramo pertenece cada valor de x.`;
  const fig = pwGraph(pcs, alt);

  const cutFigure = (a: number): GraphSpec => {
    const i = pieceIndex(pcs, a);
    return pwGraph(pcs, `${alt} Una recta vertical punteada marca x igual a ${a}.`, {
      vlines: [{ at: a, color: 'naranja', dashed: true }],
      points: [{ x: a, y: valueAt(pcs[i], a), color: 'rojo' }],
    });
  };

  const f = 'f';
  const explain = (a: number): SolutionStep => {
    const i = pieceIndex(pcs, a);
    const v = valueAt(pcs[i], a);
    const j = bps.indexOf(a);
    const jump = j >= 0 && valueAt(pcs[j], a) !== valueAt(pcs[j + 1], a);
    return step(
      r`Ubica $x = ${a}$ en el eje horizontal y sube (o baja) hasta la gráfica.${jump ? r` En esa $x$ hay un punto **cerrado** y uno **abierto**: el valor de la función es la altura del punto cerrado, porque el abierto no pertenece a la gráfica.` : ''} Lee la altura en el eje vertical.`,
      r`${f}(${a}) = ${v}`,
      { prompt: r`¿Cuánto vale $${f}(${a})$?`, answer: ans.num(v) },
      cutFigure(a),
    );
  };

  // Entradas: en el nivel 1, enteros fuera de las uniones; después, una unión con salto.
  const pickAt = (): number => {
    for (let i = 0; i < 100; i++) {
      const a = rng.int(-5, 5);
      if (!bps.includes(a)) return a;
    }
    return 0;
  };
  if (level <= 2) {
    const a = level === 1 ? pickAt() : rng.pick(bps);
    const v = valueAt(pcs[pieceIndex(pcs, a)], a);
    return {
      variant: 'leer-grafica',
      statement: r`La gráfica muestra una función $f$ definida por partes. Halla $f(${a})$.`,
      figure: fig,
      answer: ans.num(v),
      seconds: 40,
      hints: [r`Busca $x = ${a}$ en el eje horizontal y sube o baja hasta tocar la gráfica.`, r`Si en esa $x$ hay un punto abierto y uno cerrado, el valor de la función es el del punto cerrado.`],
      solution: [
        step(r`El valor $f(${a})$ es la altura de la gráfica sobre $x = ${a}$.`),
        explain(a),
      ],
    };
  }
  // Nivel 3: dos lecturas (una en una unión y otra en un punto común).
  const a1 = rng.pick(bps);
  let a2 = pickAt();
  if (a2 === a1) a2 = a1 + 1;
  const v1 = valueAt(pcs[pieceIndex(pcs, a1)], a1);
  const v2 = valueAt(pcs[pieceIndex(pcs, a2)], a2);
  return {
    variant: 'leer-grafica',
    statement: r`La gráfica muestra una función $f$ definida por partes. Halla $f(${a1})$ y $f(${a2})$.`,
    figure: fig,
    answer: ans.multi([
      [r`$f(${a1}) =$`, ans.num(v1)],
      [r`$f(${a2}) =$`, ans.num(v2)],
    ]),
    seconds: 70,
    hints: [r`Lee cada valor en su propia $x$: sube o baja hasta la gráfica.`, r`Donde hay un punto abierto y uno cerrado en la misma $x$, el valor de la función es el del cerrado.`],
    solution: [
      step(r`Cada valor $f(a)$ es la altura de la gráfica sobre $x = a$. Hazlo por separado.`),
      explain(a1),
      explain(a2),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la gráfica                                              */
/* -------------------------------------------------------------------------- */

function descr(pcs: Piece[]): string {
  const bps = breakpoints(pcs);
  const parts = bps.map((c, j) => {
    const vl = valueAt(pcs[j], c);
    const vr = valueAt(pcs[j + 1], c);
    if (vl === vr) return `En x igual a ${c} los tramos se unen en el punto de altura ${vl}.`;
    const closedV = pcs[j].hiC ? vl : vr;
    const openV = pcs[j].hiC ? vr : vl;
    return `En x igual a ${c} hay un punto cerrado de altura ${closedV} y un punto abierto de altura ${openV}.`;
  });
  return `Gráfica azul de una función de ${pcs.length} tramos. ${parts.join(' ')}`;
}

function elegirGrafica(rng: Rng, level: Level): Problem {
  const n: 2 | 3 = level === 3 ? 3 : 2;
  const name = rng.pick(['f', 'g']);
  let pcs: Piece[] = [];
  let options: Piece[][] = [];
  for (let attempt = 0; attempt < 200; attempt++) {
    pcs = makePW(rng, n, { graph: true, jumpProb: 1, needJump: true });
    // Todos los tramos con pendiente distinta de cero para que el cambio de signo sea visible.
    if (pcs.some((p) => p.a === 0) && rng.bool(0.5)) continue;
    const key = (q: Piece[]) => JSON.stringify(pwGraph(q, 'x'));
    const correctKey = key(pcs);
    const cand: Piece[][] = [];
    // d1: se invierte cuál extremo es cerrado en las uniones.
    const d1 = pcs.map((p) => ({ ...p }));
    for (let j = 0; j < d1.length - 1; j++) {
      d1[j].hiC = !d1[j].hiC;
      d1[j + 1].loC = !d1[j + 1].loC;
    }
    cand.push(d1);
    // d2: se invierte la pendiente del primer tramo (conservando su valor en la primera unión).
    {
      const d = pcs.map((p) => ({ ...p }));
      const c = d[0].hi as number;
      const v = valueAt(d[0], c);
      d[0].a = d[0].a === 0 ? rng.pick([-1, 1]) : -d[0].a;
      d[0].b = v - d[0].a * c;
      cand.push(d);
    }
    // d3 y d4: se desplaza verticalmente un tramo.
    for (const idx of [pcs.length - 1, 0]) {
      for (const s of rng.shuffle([2, -2, 3, -3])) {
        const d = pcs.map((p) => ({ ...p }));
        d[idx].b += s;
        if (bounded(d)) {
          cand.push(d);
          break;
        }
      }
    }
    // Un desplazamiento de un tramo que deje una unión continua no es un buen distractor visual, pero sigue siendo distinto.
    const seen = new Set<string>([correctKey]);
    const good: Piece[][] = [];
    for (const d of cand) {
      if (!bounded(d)) continue;
      const k = key(d);
      if (seen.has(k)) continue;
      seen.add(k);
      good.push(d);
    }
    if (good.length >= 3) {
      options = [pcs, ...good.slice(0, 3)];
      break;
    }
  }
  const choice = options.map((q) => ({ figure: pwGraph(q, descr(q)) }));
  const bps = breakpoints(pcs);
  const c0 = bps[0];
  const closedSide = pcs[0].hiC ? 0 : 1;
  const vClosed = valueAt(pcs[closedSide], c0);
  const vOpen = valueAt(pcs[1 - closedSide], c0);

  return {
    variant: 'elegir-grafica',
    statement: r`Elige la gráfica de la función

$$${name}(x) = ${casesTex(pcs)}$$`,
    answer: ans.choice(choice, 0),
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`Dibuja mentalmente cada tramo solo en su zona. Fíjate en la pendiente y en la altura donde empieza o termina.`,
      r`En $x = ${c0}$ solo hay un punto cerrado: el del tramo cuya condición tiene el signo igual. El otro extremo es un punto abierto.`,
    ],
    solution: [
      step(
        r`Analiza cada tramo por separado: ${pcs.map((p) => `$${texOf(p)}$ para $${condTex(p)}$`).join('; ')}.`,
        undefined,
        { prompt: r`¿Cuántos tramos tiene la función?`, answer: ans.num(pcs.length) },
      ),
      step(
        r`En $x = ${c0}$ calcula el valor de cada tramo. El tramo con el signo igual en su condición (${closedSide === 0 ? r`$${condTex(pcs[0])}$` : r`$${condTex(pcs[1])}$`}) da el punto **cerrado**; el otro da el punto **abierto**.`,
        r`\text{cerrado: } (${c0}, ${vClosed}), \qquad \text{abierto: } (${c0}, ${vOpen})`,
        { prompt: r`¿Cuánto vale $${name}(${c0})$?`, answer: ans.num(vClosed) },
      ),
      step(r`Elige la gráfica donde los tramos tienen esa forma y el punto cerrado y el abierto están en esas alturas: las demás cambian una pendiente, mueven un tramo o intercambian el punto abierto y el cerrado.`, undefined, undefined, pwGraph(pcs, descr(pcs))),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/por-partes',

  lesson: {
    intro: r`Una **función definida por partes** usa fórmulas distintas según el valor de la entrada: cada fórmula (cada «tramo») vale solo en la zona que indica su condición. Para evaluarla primero decides a qué condición pertenece la entrada y después usas únicamente esa fórmula. Su gráfica se arma pegando los tramos, con puntos cerrados y abiertos en los lugares de cambio.`,

    visual: {
      text: r`Observa la función
$$f(x) = \begin{cases} \azul{x + 2} & x < 1 \\ \rojo{5 - x} & x \ge 1 \end{cases}$$
El tramo \azul{azul} vive a la izquierda de $x = 1$ y termina en un punto **abierto** $(1, 3)$, porque $x < 1$ no incluye al $1$. El tramo \rojo{rojo} empieza en el punto **cerrado** $(1, 4)$, porque $x \ge 1$ sí incluye al $1$. Por eso $f(1) = 4$ y no $3$: el punto abierto es un «hueco».`,
      figures: [
        {
          figure: graph({
            x: [-4, 5],
            y: [-3, 7],
            fns: [
              { expr: 'x + 2', color: 'azul', domain: [-4, 1] },
              { expr: '5 - x', color: 'rojo', domain: [1, 5] },
            ],
            points: [
              { x: 1, y: 3, color: 'azul', open: true, label: r`(1, 3)` },
              { x: 1, y: 4, color: 'rojo', label: r`(1, 4)` },
            ],
            alt: `Gráfica de dos tramos. Un tramo azul sube hacia la derecha y termina en un punto abierto de coordenadas uno coma tres. Un tramo rojo baja hacia la derecha y empieza en un punto cerrado de coordenadas uno coma cuatro.`,
          }),
          caption: r`Tramo \azul{azul}: $x + 2$ para $x < 1$ (punto abierto en $(1, 3)$). Tramo \rojo{rojo}: $5 - x$ para $x \ge 1$ (punto cerrado en $(1, 4)$).`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`Condición que cumple`, r`Fórmula y valor`],
            rows: [
              [r`$-2$`, r`$x < 1$`, r`$\azul{x + 2}$: $-2 + 2 = 0$`],
              [r`$1$`, r`$x \ge 1$`, r`$\rojo{5 - x}$: $5 - 1 = 4$`],
              [r`$3$`, r`$x \ge 1$`, r`$\rojo{5 - x}$: $5 - 3 = 2$`],
            ],
            alt: `Tabla con tres entradas: menos dos usa el tramo azul y da cero; uno usa el tramo rojo y da cuatro; tres usa el tramo rojo y da dos.`,
          }),
          caption: r`Cada entrada cumple **una sola** condición. Con $x = 1$ la condición que incluye el igual es $x \ge 1$: se usa el tramo \rojo{rojo}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que el precio de un boleto cambia según tu edad: si eres menor de doce años pagas una tarifa, y si tienes doce o más pagas otra. Una función por partes funciona igual: tiene varias reglas, y cada una se usa solo en su zona. ' +
        'Para evaluarla haces siempre lo mismo. Primero miras la entrada y preguntas: a cuál condición pertenece. Después usas la fórmula de esa condición y olvidas las demás. ' +
        'Ten cuidado con los puntos de cambio. Si una condición dice menor que uno, el uno no entra ahí; si la otra dice mayor o igual que uno, el uno entra en la otra. Cada número pertenece a un solo tramo. ' +
        'En la gráfica, un punto abierto significa que ese valor no pertenece a ese tramo, y un punto cerrado significa que sí. Si en la misma entrada hay un punto abierto y uno cerrado, la función vale lo que marca el cerrado.',
      mnemonic: 'Primero la condición, después la fórmula. Punto cerrado: sí entra; punto abierto: no entra.',
      selfTalk: 'Explica en voz alta cómo decides qué fórmula usar cuando la entrada es justo el punto donde cambia la regla, y por qué no puede haber dos puntos cerrados en la misma entrada.',
    },

    reading: {
      text: r`**Definición.** Una función por partes asigna a cada $x$ del dominio el valor de una de varias fórmulas, según la condición que cumple $x$:

$$f(x) = \begin{cases} f_1(x) & \text{si } x \in I_1 \\ f_2(x) & \text{si } x \in I_2 \end{cases}$$

Para que sea función, los conjuntos $I_1, I_2, \dots$ no deben traslaparse: cada $x$ cumple a lo más una condición.

**Procedimiento para evaluar $f(a)$.**

1. Revisa las condiciones y encuentra la **única** que cumple $a$.
2. Sustituye $a$ en la fórmula de ese tramo (con paréntesis si $a$ es negativo).
3. Calcula; ignora las demás fórmulas.

**Gráfica.** Se traza cada fórmula solo en su intervalo. En un extremo con $\le$ o $\ge$ se marca un punto **cerrado**; con $<$ o $>$, un punto **abierto**.

**Notas.**

- En un punto de cambio $c$ solo un tramo incluye a $c$; el otro termina o empieza con un punto abierto, a menos que los dos tramos coincidan en el mismo valor (función continua).
- Si dos tramos dan el mismo valor en $c$, el hueco se cierra y la gráfica no tiene salto.
- Si ninguna condición cubre un valor de $x$, ese valor no está en el dominio.`,
      terms: [
        { term: 'Tramo', def: r`Cada una de las fórmulas de una función por partes, con la condición donde vale.` },
        { term: 'Punto cerrado', def: r`Punto de la gráfica que sí pertenece a la función ($\le$ o $\ge$).` },
        { term: 'Punto abierto', def: r`Extremo de un tramo que no pertenece a ese tramo ($<$ o $>$).` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$, que cambia la altura del tramo horizontal. Primero **predice**: ¿qué valor tendrá $f(2)$ cuando $a = 5$? Compruébalo en la lectura. Luego busca el valor de $a$ para el que los dos tramos se unen sin salto y explica por qué ocurre en ese valor. Después, en papel, elige tú una función por partes con dos tramos, dibuja su gráfica con un punto abierto y uno cerrado, y pide a otra persona que calcule $f(0)$ y $f(2)$ solo viendo la gráfica.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 6, step: 1, value: 5 }],
        graph: graph({
          x: [-3, 6],
          y: [-3, 7],
          fns: [
            { expr: 'x', color: 'azul', domain: [-3, 2] },
            { expr: 'a', color: 'rojo', domain: [2, 6] },
          ],
          points: [
            { x: 2, y: 2, color: 'azul', open: true },
            { x: 2, y: 'a', color: 'rojo' },
          ],
          alt: `Un tramo azul diagonal que sube hasta un punto abierto en dos coma dos, y un tramo rojo horizontal a la altura a que empieza en un punto cerrado en x igual a dos.`,
        }),
        readouts: [
          { label: r`$f(1)$`, expr: '1', decimals: 0 },
          { label: r`$f(2)$`, expr: 'a', decimals: 0 },
          { label: r`Salto en $x = 2$`, expr: 'a - 2', decimals: 0 },
        ],
        prompt: r`La función es $f(x) = x$ si $x < 2$ y $f(x) = a$ si $x \ge 2$. Mueve $a$: el punto \rojo{cerrado} muestra $f(2)$ y el punto \azul{abierto} es el hueco del tramo azul. ¿Con qué $a$ desaparece el salto?`,
      },
    },

    formulas: [
      r`f(x) = \begin{cases} f_1(x) & \text{si } x \text{ cumple la condición 1} \\ f_2(x) & \text{si } x \text{ cumple la condición 2} \end{cases}`,
      r`\le,\ \ge \;\Rightarrow\; \text{punto cerrado} \qquad <,\ > \;\Rightarrow\; \text{punto abierto}`,
    ],

    mistakes: [
      {
        wrong: r`Con $f(x) = x + 2$ si $x < 1$ y $5 - x$ si $x \ge 1$: $f(1) = 1 + 2 = 3$`,
        right: r`$f(1) = 5 - 1 = 4$`,
        why: r`El $1$ no cumple $x < 1$ (la desigualdad es estricta), pero sí cumple $x \ge 1$. Revisa siempre si la condición incluye el igual antes de elegir la fórmula.`,
      },
      {
        wrong: r`Para $f(-2)$ calculo las dos fórmulas y me quedo con la mayor.`,
        right: r`Solo se calcula la fórmula del tramo cuya condición cumple $-2$.`,
        why: r`Cada entrada pertenece a un único tramo; las otras fórmulas no se aplican ahí, aunque den un número. Primero la condición, después la fórmula.`,
      },
      {
        wrong: r`En la gráfica dibujo puntos cerrados en los dos tramos, ambos en $x = 1$.`,
        right: r`Un tramo termina en un punto cerrado y el otro en uno abierto (o se unen en el mismo punto).`,
        why: r`Si hubiera dos puntos cerrados en la misma $x$, esa entrada tendría dos salidas y no sería función. El signo igual aparece en una sola de las condiciones.`,
      },
    ],

    realWorld: r`Las tarifas de envíos, los impuestos por tramos, el precio por volumen y el consumo de agua o de luz usan funciones por partes: la fórmula cambia al pasar cierto umbral.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'aplicado':
        return aplicado(rng, level);
      case 'leer-grafica':
        return leerGrafica(rng, level);
      case 'elegir-grafica':
        return elegirGrafica(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
