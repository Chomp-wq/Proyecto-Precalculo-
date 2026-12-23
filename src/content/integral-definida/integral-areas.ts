/**
 * Integrales como áreas: evaluar integrales definidas con áreas con signo de figuras geométricas
 * (rectángulos, triángulos, trapecios, semicírculos y cuartos de círculo).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { EXACT_NOTE, F, cleanTraps, exactAns } from './_integral-definida-a';

const unidades = (n: number): string => (n === 1 ? '1 unidad' : `${n} unidades`);

const VARIANTS = ['lineal', 'semicirculo', 'grafica-poligonal'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Piezas geométricas                                                         */
/* -------------------------------------------------------------------------- */

/** Región entre un tramo recto de la gráfica y el eje x (la altura no cambia de signo). */
interface Piece {
  x1: Frac;
  x2: Frac;
  h1: Frac;
  h2: Frac;
}

const signedArea = (p: Piece): Frac => p.x2.sub(p.x1).mul(p.h1.add(p.h2)).div(2);
const magnitude = (p: Piece): Frac => signedArea(p).abs();
const isBelow = (p: Piece): boolean => signedArea(p).sign() < 0;

/** Línea `A_k = fórmula = valor (arriba/abajo del eje)` para una pieza. */
function describePiece(p: Piece, idx: number): string {
  const w = p.x2.sub(p.x1);
  const a1 = p.h1.abs();
  const a2 = p.h2.abs();
  let formula: string;
  if (p.h1.equals(p.h2)) formula = `${fmt.num(w)} \\cdot ${fmt.num(a1)}`;
  else if (p.h1.isZero() || p.h2.isZero()) formula = `\\frac{1}{2} \\cdot ${fmt.num(w)} \\cdot ${fmt.num(a1.add(a2))}`;
  else formula = `\\frac{${fmt.num(a1)} + ${fmt.num(a2)}}{2} \\cdot ${fmt.num(w)}`;
  const value = fmt.num(magnitude(p));
  return `A_{${idx}} &= ${formula} = ${value} \\quad \\text{(${isBelow(p) ? 'bajo el eje' : 'sobre el eje'})}`;
}

const shapeName = (p: Piece): string => (p.h1.equals(p.h2) ? 'rectángulo' : p.h1.isZero() || p.h2.isZero() ? 'triángulo' : 'trapecio');

/** Suma con signos: `A_1 - A_2 + A_3`. */
function signedSumTex(pieces: Piece[]): string {
  return pieces.map((p, i) => `${i === 0 ? (isBelow(p) ? '-' : '') : isBelow(p) ? '-' : '+'}${i === 0 ? '' : ' '}A_{${i + 1}}`).join(' ');
}

/** Valores numéricos con signos: `4 - 3 + 8`. */
function signedValuesTex(pieces: Piece[]): string {
  return pieces.map((p, i) => `${i === 0 ? (isBelow(p) ? '-' : '') : isBelow(p) ? '- ' : '+ '}${fmt.num(magnitude(p))}`).join(' ');
}

/** Tipos de región para el texto: «un triángulo y un trapecio». */
function shapesText(pieces: Piece[]): string {
  return fmt.list(pieces.map((p) => `un ${shapeName(p)}`));
}

/** Pieza → regiones sombreadas de una gráfica. */
function areasOf(pieces: Piece[], expr: (p: Piece) => string): { expr: string; from: number; to: number; color: 'azul' | 'rojo' }[] {
  return pieces.map((p) => ({ expr: expr(p), from: p.x1.toNumber(), to: p.x2.toNumber(), color: isBelow(p) ? ('rojo' as const) : ('azul' as const) }));
}

/** Recta a x + b con ceros en el intervalo → piezas. */
function linePieces(P: Poly, a: number, b: number): Piece[] {
  const f = (x: Frac): Frac => P.eval(x);
  const A = F(a);
  const B = F(b);
  const m = P.coef(1);
  if (!m.isZero()) {
    const x0 = P.coef(0).neg().div(m);
    if (x0.cmp(A) > 0 && x0.cmp(B) < 0) {
      return [
        { x1: A, x2: x0, h1: f(A), h2: F(0) },
        { x1: x0, x2: B, h1: F(0), h2: f(B) },
      ];
    }
  }
  return [{ x1: A, x2: B, h1: f(A), h2: f(B) }];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: recta y el eje x                                               */
/* -------------------------------------------------------------------------- */

function lineal(rng: Rng, level: Level): Problem {
  let P: Poly;
  let a: number;
  let b: number;
  for (let guard = 0; ; guard++) {
    if (level === 1) {
      if (rng.bool(0.35)) {
        P = Poly.of(rng.int(2, 6));
        a = rng.int(0, 2);
        b = a + rng.int(2, 5);
      } else {
        P = Poly.of(rng.int(1, 3), rng.int(0, 3));
        a = rng.int(0, 2);
        b = a + rng.int(2, 4);
      }
    } else if (level === 2) {
      const m = rng.intNZ(-3, 3);
      const x0 = rng.int(1, 4);
      P = Poly.of(m, -m * x0);
      a = x0 - rng.int(1, 3);
      b = x0 + rng.int(1, 4);
    } else {
      const m = F(rng.pick([-3, -1, 1, 3]), 2);
      const x0 = rng.int(-2, 3);
      P = Poly.of(m, m.mul(-x0));
      a = x0 - rng.int(1, 4);
      b = x0 + rng.int(1, 5);
    }
    const total = linePieces(P, a, b).reduce((s, p) => s.add(signedArea(p)), F(0));
    if (!total.isZero() || guard > 30) break;
  }
  const pieces = linePieces(P, a, b);
  const total = pieces.reduce((s, p) => s.add(signedArea(p)), F(0));
  const crossing = pieces.length === 2;
  const fa = P.eval(F(a));
  const fb = P.eval(F(b));
  const yLo = Math.min(0, fa.toNumber(), fb.toNumber());
  const yHi = Math.max(0, fa.toNumber(), fb.toNumber());

  const figure: Figure = graph({
    x: [Math.min(a, 0) - 1, Math.max(b, 0) + 1],
    y: [yLo - 1, yHi + 1],
    fns: [{ expr: P.toExpr('x'), color: 'gris' }],
    areas: areasOf(pieces, () => P.toExpr('x')),
    alt: `Recta en el plano con la región entre la recta y el eje horizontal, de x igual a ${a} a x igual a ${b}; la parte sobre el eje está en azul y la parte bajo el eje, en rojo.`,
  });

  const above = pieces.filter((p) => !isBelow(p)).reduce((s, p) => s.add(magnitude(p)), F(0));
  const below = pieces.filter(isBelow).reduce((s, p) => s.add(magnitude(p)), F(0));
  const traps = cleanTraps(total.toNumber(), [
    ...(crossing ? [{ value: above.add(below).toNumber(), message: r`Sumaste todas las áreas como positivas. La región **bajo** el eje cuenta con signo negativo en la integral.` }] : []),
    ...(crossing ? [{ value: below.sub(above).toNumber(), message: r`Revisa el signo: la parte sobre el eje suma y la parte bajo el eje resta, no al revés.` }] : []),
  ]);

  const aligned = String.raw`\begin{aligned}` + pieces.map((p, i) => describePiece(p, i + 1)).join(String.raw` \\ `) + String.raw`\end{aligned}`;
  const x0Tex = pieces.length === 2 ? fmt.num(pieces[0]!.x2) : '';

  return {
    variant: 'lineal',
    statement: r`Evalúa $\int_{${a}}^{${b}} \left(${P.toLatex('x')}\right) dx$ interpretándola como un área con signo (sin usar antiderivadas). ${EXACT_NOTE}`,
    figure,
    answer: exactAns(total),
    oracle: { kind: 'integral', f: P.toExpr('x'), a, b },
    traps,
    seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
    hints: [
      crossing
        ? r`La gráfica de $y = ${P.toLatex('x')}$ es una recta que corta el eje $x$ dentro del intervalo. Halla dónde y calcula las áreas de las dos figuras por separado.`
        : r`La región entre la recta y el eje $x$ es un ${shapeName(pieces[0]!)}: usa su fórmula de área.`,
      r`Una región por encima del eje cuenta con signo positivo; por debajo del eje, con signo negativo.`,
    ],
    solution: [
      step(
        crossing
          ? r`Calcula la altura de la recta en los extremos y dónde corta el eje $x$ (donde $f(x) = 0$).`
          : r`Calcula la altura de la recta en los extremos del intervalo.`,
        crossing
          ? r`f(${a}) = ${fmt.num(fa)}, \qquad f(${b}) = ${fmt.num(fb)}, \qquad f(x) = 0 \text{ en } x = ${x0Tex}`
          : r`f(${a}) = ${fmt.num(fa)}, \qquad f(${b}) = ${fmt.num(fb)}`,
        { prompt: r`¿Cuánto vale $f(${b})$?`, answer: exactAns(fb) },
      ),
      step(
        crossing
          ? r`La región se divide en dos figuras, una a cada lado del corte con el eje: ${shapesText(pieces)}. Calcula el área de cada una.`
          : r`La región es ${shapesText(pieces)}. Calcula su área.`,
        aligned,
      ),
      step(
        crossing
          ? r`La integral es el área con signo: lo que está sobre el eje suma y lo que está bajo el eje resta.`
          : r`Está sobre el eje, así que la integral es el área con signo positivo.`,
        crossing ? r`\int_{${a}}^{${b}} f(x)\,dx = ${signedSumTex(pieces)} = ${signedValuesTex(pieces)} = ${fmt.num(total)}` : r`\int_{${a}}^{${b}} f(x)\,dx = A_{1} = ${fmt.num(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: semicírculos y cuartos de círculo                              */
/* -------------------------------------------------------------------------- */

function semicirculo(rng: Rng, level: Level): Problem {
  const rad = level === 1 ? rng.int(2, 4) : rng.int(2, 6);
  const c = level === 1 ? 0 : rng.int(-3, 3);
  const half = level === 1 ? true : rng.bool(0.5);
  const lower = level >= 2 && rng.bool(0.35);
  const k = level === 3 && !lower ? rng.int(1, 4) : 0;
  const rightSide = rng.bool();
  const lo = half ? c - rad : rightSide ? c : c - rad;
  const hi = half ? c + rad : rightSide ? c + rad : c;
  const frac = half ? F(1, 2) : F(1, 4);
  const circle = F(rad * rad).mul(frac).mul(lower ? -1 : 1);
  const len = hi - lo;
  const constPart = F(k * len);
  const x2 = c === 0 ? 'x^{2}' : `(x ${fmt.signed(-c)})^{2}`;
  const rootTex = String.raw`\sqrt{${rad * rad} - ${x2}}`;
  const fTex = `${lower ? '-' : ''}${rootTex}${k ? ` + ${k}` : ''}`;
  const exprIn = c === 0 ? 'x^2' : `(x - (${c}))^2`;
  const fExpr = `${lower ? '-' : ''}sqrt(${rad * rad} - ${exprIn})${k ? ` + ${k}` : ''}`;
  const answerExpr = ex.terms([[circle, 'pi'], [constPart, '']]);
  const answerTex = fmt.terms([[circle, String.raw`\pi`], [constPart, '']]);

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (expr: string, message: string): void => {
    if (expr !== answerExpr) traps.push({ answer: expr, message });
  };
  addTrap(ex.terms([[F(rad * rad).mul(lower ? -1 : 1), 'pi'], [constPart, '']]), r`Esa es el área del círculo completo. La región es solo ${half ? 'la mitad' : 'un cuarto'} de él.`);
  if (!half) addTrap(ex.terms([[F(rad * rad, 2).mul(lower ? -1 : 1), 'pi'], [constPart, '']]), r`Esa es el área de media circunferencia. Aquí el intervalo cubre solo un cuarto.`);
  if (lower) addTrap(ex.terms([[circle.neg(), 'pi'], [constPart, '']]), r`La región está **bajo** el eje $x$: su área cuenta con signo negativo.`);
  if (k > 0) addTrap(ex.terms([[circle, 'pi']]), r`Falta el rectángulo de altura ${k}: la gráfica está desplazada ${unidades(k)} hacia arriba.`);

  const figure: Figure = graph({
    x: [c - rad - 1, c + rad + 1],
    y: [(lower ? -rad : 0) - 1, (lower ? 0 : rad + k) + 1],
    equalAspect: true,
    fns: [{ expr: fExpr, color: 'gris', domain: [c - rad, c + rad] }],
    areas: [{ expr: fExpr, from: lo, to: hi, color: lower ? 'rojo' : 'azul' }],
    alt: `Gráfica de ${lower ? 'una semicircunferencia inferior' : 'una semicircunferencia superior'} de radio ${rad}${c ? ` con centro en x igual a ${c}` : ''}${k ? `, subida ${unidades(k)}` : ''}, con la región bajo ella sombreada entre x igual a ${lo} y x igual a ${hi}.`,
  });

  const sideText = half ? 'toda la semicircunferencia' : rightSide ? 'solo la mitad derecha de la semicircunferencia (un cuarto de círculo)' : 'solo la mitad izquierda de la semicircunferencia (un cuarto de círculo)';
  const solution = [
    step(
      lower
        ? r`Si $y = -\sqrt{${rad * rad} - ${x2}}$, entonces $${x2} + y^{2} = ${rad * rad}$ con $y \le 0$: es la mitad **inferior** de una circunferencia de centro $(${c}, 0)$.`
        : r`Si $y = \sqrt{${rad * rad} - ${x2}}${k ? ` + ${k}` : ''}$${k ? r`, entonces $y - ${k} \ge 0$ y` : r`, entonces $y \ge 0$ y`} $${x2} + ${k ? `(y - ${k})` : 'y'}^{2} = ${rad * rad}$: es la mitad **superior** de una circunferencia de centro $(${c}, ${k})$.`,
      r`\text{radio} = \sqrt{${rad * rad}} = ${rad}`,
      { prompt: r`¿Cuál es el radio de la circunferencia?`, answer: ans.num(rad) },
    ),
    step(
      r`El intervalo $[${lo}, ${hi}]$ cubre ${sideText}${k ? ', y debajo de ella queda además un rectángulo de altura ' + k : ''}.`,
      k
        ? r`A_{\text{círculo}} = ${half ? r`\frac{1}{2}` : r`\frac{1}{4}`}\,\pi \cdot ${rad}^{2} = ${fmt.terms([[circle.abs(), String.raw`\pi`]])}, \qquad A_{\text{rect.}} = ${k} \cdot ${len} = ${k * len}`
        : r`A = ${half ? r`\frac{1}{2}` : r`\frac{1}{4}`}\,\pi \cdot ${rad}^{2} = ${fmt.terms([[circle.abs(), String.raw`\pi`]])}`,
    ),
    step(
      lower ? r`La región está bajo el eje $x$, así que la integral es el área con signo **negativo**.` : k ? r`Las dos regiones están sobre el eje: suma sus áreas.` : r`La región está sobre el eje $x$: la integral es el área positiva.`,
      r`\int_{${lo}}^{${hi}} \left(${fTex}\right) dx = ${answerTex}`,
    ),
  ];

  return {
    variant: 'semicirculo',
    statement: r`Evalúa $\int_{${lo}}^{${hi}} \left(${fTex}\right) dx$ interpretándola como un área. Escribe la respuesta exacta (usa pi, por ejemplo 3pi/2).`,
    figure,
    answer: ans.exact(answerExpr),
    oracle: { kind: 'integral', f: fExpr, a: lo, b: hi },
    traps,
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`Eleva al cuadrado $y = ${lower ? '-' : ''}\sqrt{${rad * rad} - ${x2}}$ para reconocer la circunferencia: ¿cuál es su centro y su radio?`,
      r`Área del círculo: $\pi r^{2}$. La integral cubre ${half ? 'la mitad' : 'un cuarto'} de él${lower ? '; y como está bajo el eje, el signo es negativo' : ''}.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: gráfica formada por segmentos                                  */
/* -------------------------------------------------------------------------- */

function polyline(rng: Rng, level: Level): { xs: number[]; ys: number[] } {
  const target = level === 1 ? rng.int(3, 4) : level === 2 ? rng.int(4, 5) : rng.int(5, 6);
  const xs: number[] = [0];
  const ys: number[] = [level === 1 ? rng.pick([0, 0, 2]) : rng.int(-3, 3)];
  const lo = level === 1 ? 0 : -4;
  const maxSeg = level === 3 ? 7 : 6;
  while (xs.length - 1 < target && xs.length - 1 < maxSeg) {
    const prev = ys[ys.length - 1]!;
    let v = rng.int(lo, 4);
    if (level === 1 && xs.length === target) v = 0; // termina en el eje
    if (prev * v < 0) {
      xs.push(xs[xs.length - 1]! + rng.int(1, 2));
      ys.push(0);
    }
    if (xs.length - 1 >= maxSeg) break;
    xs.push(xs[xs.length - 1]! + rng.int(1, 2));
    ys.push(v);
  }
  return { xs, ys };
}

function graficaPoligonal(rng: Rng, level: Level): Problem {
  let xs: number[] = [];
  let ys: number[] = [];
  let i0 = 0;
  let i1 = 0;
  for (let guard = 0; guard < 200; guard++) {
    ({ xs, ys } = polyline(rng, level));
    const m = xs.length - 1;
    // Sin tramos totalmente planos sobre el eje y con largo razonable.
    let ok = m >= 3 && xs[m]! <= 12;
    for (let j = 0; j < m; j++) if (ys[j] === 0 && ys[j + 1] === 0) ok = false;
    // Los cambios de signo ocurren solo en vértices del eje (garantizado por construcción).
    if (!ok) continue;
    if (level === 3 && m >= 5) {
      i0 = rng.int(0, 1);
      i1 = m - rng.int(0, 1);
      if (i0 === 0 && i1 === m) i0 = 1;
    } else {
      i0 = 0;
      i1 = m;
    }
    const pcs = piecesOfPolyline(xs, ys, i0, i1);
    const tot = pcs.reduce((s, p) => s.add(signedArea(p)), F(0));
    if (!tot.isZero() && pcs.length >= 3) break;
  }
  const pieces = piecesOfPolyline(xs, ys, i0, i1);
  const total = pieces.reduce((s, p) => s.add(signedArea(p)), F(0));
  const a = xs[i0]!;
  const b = xs[i1]!;
  const m = xs.length - 1;

  // Expresión de f con valores absolutos (para el oráculo).
  const slopes = Array.from({ length: m }, (_, j) => F(ys[j + 1]! - ys[j]!, xs[j + 1]! - xs[j]!));
  let fe = `(${ys[0]}) + (${slopes[0]!.toExpr()})*(x - (${xs[0]}))`;
  for (let j = 1; j < m; j++) {
    const dm = slopes[j]!.sub(slopes[j - 1]!);
    if (dm.isZero()) continue;
    fe += ` + (${dm.div(2).toExpr()})*((x - (${xs[j]})) + abs(x - (${xs[j]})))`;
  }

  const yMin = Math.min(0, ...ys) - 1;
  const yMax = Math.max(0, ...ys) + 1;
  const figure: Figure = graph({
    x: [-1, xs[m]! + 1],
    y: [yMin, yMax],
    grid: true,
    segments: Array.from({ length: m }, (_, j) => ({ from: [xs[j]!, ys[j]!] as [number, number], to: [xs[j + 1]!, ys[j + 1]!] as [number, number], color: 'gris' as const })),
    points: xs.map((x, j) => ({ x, y: ys[j]!, color: 'naranja' as const, label: level === 1 ? fmt.point(x, ys[j]!) : undefined })),
    areas: pieces.map((p) => {
      const j = xs.indexOf(p.x1.toNumber());
      const slope = slopes[j]!;
      return {
        expr: `${ys[j]} + (${slope.toExpr()})*(x - (${xs[j]}))`,
        from: p.x1.toNumber(),
        to: p.x2.toNumber(),
        color: isBelow(p) ? ('rojo' as const) : ('azul' as const),
      };
    }),
    alt: `Gráfica formada por segmentos de recta que unen los puntos ${xs.map((x, j) => `(${x}, ${ys[j]})`).join(', ')}; la región entre la gráfica y el eje horizontal está sombreada, en azul sobre el eje y en rojo bajo él.`,
  });

  const above = pieces.filter((p) => !isBelow(p)).reduce((s, p) => s.add(magnitude(p)), F(0));
  const below = pieces.filter(isBelow).reduce((s, p) => s.add(magnitude(p)), F(0));
  const traps = cleanTraps(total.toNumber(), [
    ...(below.isZero() ? [] : [{ value: above.add(below).toNumber(), message: r`Sumaste todas las áreas como positivas. Las regiones **bajo** el eje cuentan con signo negativo.` }]),
    ...(below.isZero() ? [] : [{ value: above.toNumber(), message: r`Falta restar el área de las regiones bajo el eje $x$.` }]),
  ]);

  const vertices = xs.slice(i0, i1 + 1).map((x, j) => fmt.point(x, ys[i0 + j]!)).join(', ');
  const aligned = String.raw`\begin{aligned}` + pieces.map((p, j) => describePiece(p, j + 1)).join(String.raw` \\ `) + String.raw`\end{aligned}`;

  return {
    variant: 'grafica-poligonal',
    statement: r`La gráfica de $f$ está formada por segmentos de recta (figura). Evalúa $\int_{${a}}^{${b}} f(x)\,dx$ usando áreas. ${EXACT_NOTE}`,
    figure,
    answer: exactAns(total),
    oracle: { kind: 'integral', f: fe, a, b },
    traps,
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: [
      r`Lee las coordenadas de los puntos donde la gráfica cambia de dirección. Entre dos de ellos y el eje $x$ queda un rectángulo, un triángulo o un trapecio.`,
      r`Calcula cada área por separado. Las que están sobre el eje suman y las que están bajo el eje restan.`,
    ],
    solution: [
      step(r`Lee los vértices de la gráfica en el intervalo $[${a}, ${b}]$: entre cada par de ellos y el eje $x$ hay una figura.`, r`${vertices}`),
      step(r`Calcula el área de cada figura (rectángulo $bh$, triángulo $\frac{1}{2}bh$ o trapecio $\frac{b_1 + b_2}{2}h$).`, aligned, {
        prompt: r`¿Cuánto vale la suma de las áreas de las regiones **sobre** el eje $x$?`,
        answer: exactAns(above),
      }),
      step(
        r`La integral es el área con signo: las regiones sobre el eje suman y las regiones bajo el eje restan.`,
        r`\int_{${a}}^{${b}} f(x)\,dx = ${signedValuesTex(pieces)} = ${fmt.num(total)}`,
      ),
    ],
  };
}

/** Piezas de la poligonal entre los vértices i0 e i1. */
function piecesOfPolyline(xs: number[], ys: number[], i0: number, i1: number): Piece[] {
  const out: Piece[] = [];
  for (let j = i0; j < i1; j++) out.push({ x1: F(xs[j]!), x2: F(xs[j + 1]!), h1: F(ys[j]!), h2: F(ys[j + 1]!) });
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/integral-areas',

  lesson: {
    intro: r`La integral $\int_a^b f(x)\,dx$ es el **área con signo** entre la gráfica de $f$ y el eje $x$: cuenta positiva lo que queda sobre el eje y negativa lo que queda debajo. Si esa región es un rectángulo, un triángulo, un trapecio o parte de un círculo, puedes hallar la integral con una fórmula de geometría, sin límites de sumas.`,

    visual: {
      text: r`En la primera figura, la recta $y = x - 2$ forma dos triángulos con el eje $x$. El triángulo \azul{azul} está sobre el eje y vale $+\frac{9}{2}$; el triángulo \rojo{rojo} está bajo el eje y vale $-2$. La integral junta los dos:

$$\int_{0}^{5} (x - 2)\,dx = \azul{\frac{9}{2}} - \rojo{2} = \frac{5}{2}$$

La segunda figura muestra la gráfica de $y = \sqrt{4 - x^{2}}$: es la mitad superior de una circunferencia de radio $2$, así que el área \azul{azul} es la mitad de $\pi r^{2}$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-3, 4],
            fns: [{ expr: 'x - 2', color: 'gris' }],
            areas: [
              { expr: 'x - 2', from: 0, to: 2, color: 'rojo' },
              { expr: 'x - 2', from: 2, to: 5, color: 'azul' },
            ],
            alt: 'Recta que corta el eje horizontal en x igual a dos. Entre cero y dos forma un triángulo rojo bajo el eje; entre dos y cinco, un triángulo azul sobre el eje.',
          }),
          caption: r`Triángulo azul: $\frac{1}{2}\cdot 3 \cdot 3 = \frac{9}{2}$. Triángulo rojo: $\frac{1}{2}\cdot 2 \cdot 2 = 2$, con signo negativo.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 3],
            equalAspect: true,
            fns: [{ expr: 'sqrt(4 - x^2)', color: 'gris', domain: [-2, 2] }],
            areas: [{ expr: 'sqrt(4 - x^2)', from: -2, to: 2, color: 'azul' }],
            alt: 'Semicírculo azul de radio dos sobre el eje horizontal, entre x igual a menos dos y x igual a dos.',
          }),
          caption: r`$\int_{-2}^{2} \sqrt{4 - x^{2}}\,dx = \frac{1}{2}\,\pi \cdot 2^{2} = 2\pi$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una integral definida es, antes que nada, un área, pero con una regla importante: el área que queda arriba del eje horizontal cuenta como positiva, y la que queda abajo cuenta como negativa. ' +
        'Por eso la integral es lo que sobra después de restar lo de abajo a lo de arriba. ' +
        'Si la gráfica es una recta o forma un rectángulo, un triángulo o un trapecio, no necesitas calcular nada complicado: usas las fórmulas de siempre. Base por altura para el rectángulo, la mitad de base por altura para el triángulo. ' +
        'Cuando aparece una raíz cuadrada de un número menos equis al cuadrado, es un semicírculo. Su área es la mitad de pi por el radio al cuadrado. ' +
        'Antes de calcular, fíjate bien en tres cosas: dónde empieza y termina el intervalo, qué figura se forma, y de qué lado del eje queda.',
      mnemonic: 'Arriba suma, abajo resta, y la figura te dice la fórmula.',
      selfTalk: '¿Por qué la integral de una función que está siempre bajo el eje horizontal sale negativa aunque el área de la región sea positiva?',
    },

    reading: {
      text: r`**Definición.** Si $f$ es continua en $[a, b]$, el **área con signo** entre la gráfica de $f$ y el eje $x$ es $\int_a^b f(x)\,dx = A_{+} - A_{-}$, donde $A_{+}$ es el área de las regiones sobre el eje y $A_{-}$ el de las regiones bajo él.

**Áreas de figuras útiles.**

- Rectángulo: $bh$.
- Triángulo: $\frac{1}{2}bh$.
- Trapecio: $\frac{b_1 + b_2}{2}\,h$ (la altura $h$ es la anchura horizontal de la región).
- Círculo: $\pi r^{2}$; semicírculo: $\frac{1}{2}\pi r^{2}$; cuarto de círculo: $\frac{1}{4}\pi r^{2}$.

**Procedimiento.**

1. Dibuja la región entre la gráfica y el eje $x$ en $[a, b]$.
2. Si la gráfica corta el eje, divide la región en ese punto.
3. Calcula el área de cada figura.
4. Suma las áreas sobre el eje y resta las de bajo el eje.

**Notas.**

- $y = \sqrt{r^{2} - (x - c)^{2}}$ es la mitad superior de la circunferencia de centro $(c, 0)$ y radio $r$; con signo menos es la mitad inferior.
- Una constante $k > 0$ sumada a la función sube la gráfica $k$ unidades y agrega un rectángulo de área $k(b - a)$.`,
      terms: [
        { term: 'Área con signo', def: r`Área sobre el eje $x$ menos el área bajo el eje $x$; es lo que mide la integral definida.` },
        { term: 'Semicírculo', def: r`La gráfica de $y = \sqrt{r^{2} - x^{2}}$ entre $-r$ y $r$; su área es $\frac{1}{2}\pi r^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Para la recta $y = m(x - c)$ en $[0, 5]$, el deslizador $m$ cambia la inclinación y $c$ mueve el punto donde corta el eje. **Predice** antes de mover cada uno. Luego: 1) con $c = 2$ y $m = 1$, comprueba que el área sobre el eje es $4.5$ y la de bajo el eje es $2$; 2) cambia el signo de $m$: ¿qué pasa con los dos números? 3) busca el valor de $c$ que haga la integral total igual a cero. ¿Por qué sale justo ahí? 4) ¿se puede lograr integral cero con un valor de $m$ distinto de $0$ sin mover $c$?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'c', label: 'c', min: 1, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-1, 6],
          y: [-13, 13],
          fns: [{ expr: 'm*(x - c)', color: 'gris' }],
          areas: [
            { expr: 'm*(x - c)', from: 0, to: 'c', color: 'morado' },
            { expr: 'm*(x - c)', from: 'c', to: 5, color: 'naranja' },
          ],
          points: [{ x: 'c', y: 0, color: 'rojo' }],
          alt: 'Recta que corta el eje horizontal en el punto rojo; la región entre cero y el corte está en morado y la región entre el corte y cinco, en naranja.',
        }),
        readouts: [
          { label: r`Integral de $0$ a $c$ (\morado{parte morada})`, expr: '-m*c^2/2', decimals: 2 },
          { label: r`Integral de $c$ a $5$ (\naranja{parte naranja})`, expr: 'm*(5-c)^2/2', decimals: 2 },
          { label: r`Integral total`, expr: 'm*((5-c)^2 - c^2)/2', decimals: 2 },
        ],
        prompt: r`Fíjate en que cada parte tiene el signo contrario cuando $m$ cambia de signo, y en cuándo se compensan.`,
      },
    },

    formulas: [
      r`\int_a^b f(x)\,dx = A_{+} - A_{-}`,
      r`\text{Triángulo: } \tfrac{1}{2}bh \qquad \text{Trapecio: } \tfrac{b_1 + b_2}{2}\,h`,
      r`\int_{-r}^{r} \sqrt{r^{2} - x^{2}}\,dx = \tfrac{1}{2}\pi r^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\int_{0}^{2} (x - 2)\,dx = 2$ (el área del triángulo)`,
        right: r`$\int_{0}^{2} (x - 2)\,dx = -2$`,
        why: r`La gráfica está bajo el eje $x$, así que la integral es el área con signo **negativo**. El área de la región es $2$, pero la integral vale $-2$.`,
      },
      {
        wrong: r`$\int_{-3}^{3} \sqrt{9 - x^{2}}\,dx = 9\pi$`,
        right: r`$\int_{-3}^{3} \sqrt{9 - x^{2}}\,dx = \frac{9\pi}{2}$`,
        why: r`Solo la mitad superior del círculo aparece en la gráfica, porque la raíz es siempre $\ge 0$. Es medio círculo, no el círculo completo.`,
      },
      {
        wrong: r`Área de un triángulo de base $4$ y altura $6$: $4 \cdot 6 = 24$`,
        right: r`$\frac{1}{2} \cdot 4 \cdot 6 = 12$`,
        why: r`El triángulo ocupa la mitad del rectángulo que lo encierra: falta el factor $\frac{1}{2}$.`,
      },
    ],

    realWorld: r`Si $f(t)$ es la velocidad de un auto (positiva al avanzar, negativa al retroceder), la integral de $f$ es el desplazamiento neto, y ese «área con signo» es justo lo que marca el cambio de posición.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'semicirculo':
        return semicirculo(rng, level);
      case 'grafica-poligonal':
        return graficaPoligonal(rng, level);
      default:
        return lineal(rng, level);
    }
  },
});
