/**
 * Optimización: distancia mínima, costo mínimo, ingreso y ganancia máximos.
 * (Áreas y volúmenes con restricción son del tema anterior; Newton es el siguiente.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly, plural } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng, SolutionStep, StudentAnswer } from '@/core/types';
import { calculusSteps, finish, num, type Qty } from './_optimizacion';

const VARIANTS = ['distancia', 'costo-promedio', 'costo-cable', 'ingreso-ganancia'] as const;
type Variant = (typeof VARIANTS)[number];

/** `x - p` o `x + p` según el signo (para escribir (x − p)²). */
const shiftTex = (p: number): string => (p === 0 ? 'x' : p > 0 ? `x - ${p}` : `x + ${-p}`);

/** Trampas: el valor de otra cantidad del mismo problema. */
function otherTraps(asked: Qty[], all: Qty[]): { answer: StudentAnswer; message: string }[] | undefined {
  if (asked.length !== 1) return undefined;
  const out: { answer: StudentAnswer; message: string }[] = [];
  for (const q of all) {
    if (q.key === asked[0].key || q.value === asked[0].value || q.exact !== undefined || !Number.isInteger(q.value)) continue;
    if (out.some((t) => t.answer === String(q.value))) continue;
    out.push({ answer: String(q.value), message: r`Ese valor es ${q.ask}, no lo que se pide. Vuelve a leer la pregunta.` });
  }
  return out.length ? out : undefined;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: distancia mínima                                               */
/* -------------------------------------------------------------------------- */

function distRecta(rng: Rng, level: Level): Problem {
  let m = 1, c = 0, p = 0, q = 0, x0 = 0, t = 1;
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      m = rng.pick([1, 2, 3, -1, -2, -3]);
      const s = rng.int(1, 3);
      x0 = -s * m;
      c = s * (1 + m * m);
      t = -s;
      p = 0;
      q = 0;
      break;
    }
    m = level === 2 ? rng.intNZ(-3, 3) : rng.pick([2, 3, 4, -2, -3, -4]);
    x0 = rng.int(-4, 4);
    c = rng.intNZ(-6, 6);
    t = rng.intNZ(-3, 3);
    p = x0 - t * m;
    q = m * x0 + c + t;
    if (Math.abs(p) <= 9 && Math.abs(q) <= 9 && Math.abs(m * x0 + c) <= 10 && !(p === 0 && q === 0)) break;
  }
  const y0 = m * x0 + c;
  const e = c - q; // (mx + c − q) = (mx + e)
  const n1 = 1 + m * m;
  const D = Poly.of(n1, 2 * (m * e - p), p * p + e * e);
  const Dval = t * t * n1;
  const dist = Math.abs(t) * Math.sqrt(n1);
  const origin = p === 0 && q === 0;
  const distEx = Math.abs(t) === 1 ? `sqrt(${n1})` : `${Math.abs(t)}sqrt(${n1})`;
  const lineTex = fmt.linear(m, c, 'x');
  const target = origin ? r`al origen` : r`al punto $P$`;
  const obj = `(x - (${p}))^2 + (${m}*x + (${e}))^2`;

  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: `la abscisa del punto de la recta más cercano ${origin ? 'al origen' : `al punto $P$`}`, label: r`Abscisa del punto más cercano`, unit: '', value: x0, expr: 'x', inv: 'w' },
    y: { key: 'y', ask: 'la ordenada de ese punto', label: r`Ordenada del punto más cercano`, unit: '', value: y0, expr: `${m}*x + (${c})`, inv: `(w - (${c}))/(${m})` },
    d: {
      key: 'd',
      ask: `la distancia mínima de la recta ${origin ? 'al origen' : 'al punto $P$'} (valor exacto)`,
      label: r`Distancia mínima`,
      unit: '',
      value: dist,
      exact: distEx,
      expr: `sqrt(${obj})`,
      closed: `abs(${m}*(${p}) - (${q}) + (${c}))/sqrt(1 + (${m})^2)`,
    },
  };
  const ask = level === 1 ? 'dim' : level === 2 ? rng.pick(['dim', 'valor'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : ask === 'valor' ? [Q.d] : [Q.x, Q.y, Q.d];
  const fin = finish(qs, obj, x0);

  const Dtex = origin ? r`x^{2} + \left(${fmt.linear(m, c, 'x')}\right)^{2}` : r`\left(${shiftTex(p)}\right)^{2} + \left(${fmt.linear(m, e, 'x')}\right)^{2}`;
  const dStar = fmt.sqrt(Dval);
  const solution: SolutionStep[] = [
    step(
      r`Un punto cualquiera de la recta es $\left(x,\ ${lineTex}\right)$. Su distancia ${target} es la raíz de $D(x)$ (abajo). Como la raíz cuadrada crece cuando crece su contenido, la distancia es mínima donde $D$ es mínima: trabaja con $D$ y evitas derivar un radical.`,
      r`d = \sqrt{D(x)}, \qquad D(x) = ${Dtex}`,
    ),
    step(r`Desarrolla los cuadrados y junta términos semejantes.`, r`D(x) = ${D.toLatex('x')}`, {
      prompt: r`¿Cuál es la expresión de $D(x)$ desarrollada?`,
      answer: ans.expr(D.toExpr('x'), { form: 'expanded' }),
    }),
    ...calculusSteps('D', D, Frac.of(x0), { tex: r`x \in \R`, lo: -1e9, hi: 1e9 }, { kind: 'min', reason: 'concave' }),
    step(
      r`Con $x = ${x0}$ halla la ordenada del punto y la distancia. No olvides la raíz: $D$ es la distancia al cuadrado.`,
      r`y = ${m === 1 ? '' : m === -1 ? '-' : m}(${x0}) ${fmt.signed(c)} = ${y0}, \qquad d = \sqrt{D(${x0})} = \sqrt{${Dval}}${dStar === r`\sqrt{${Dval}}` ? '' : ` = ${dStar}`}`,
    ),
  ];
  return {
    variant: 'distancia',
    statement: r`Considera la recta $y = ${lineTex}$${origin ? '' : r` y el punto $P${fmt.point(p, q)}$`}. ${fin.statementTail}`,
    figure: figureRecta(m, c, p, q),
    answer: fin.answer,
    oracle: fin.oracle,
    traps: otherTraps(qs, [Q.x, Q.y]),
    seconds: level === 1 ? 110 : level === 2 ? 150 : 200,
    hints: [
      r`Un punto de la recta tiene la forma $(x,\ ${lineTex})$. Escribe el cuadrado de su distancia ${target} y derívalo; no hace falta derivar la raíz.`,
      r`Iguala $D'(x)$ a cero. Es una ecuación lineal en $x$.`,
    ],
    solution,
  };
}

function figureRecta(m: number, c: number, p: number, q: number): GraphSpec {
  // Un punto cualquiera de la recta que quede dentro de la ventana (no es el óptimo).
  let xd = 0;
  let best = Infinity;
  for (let x = -10; x <= 10; x++) {
    if (Math.abs(m * x + c) > 10) continue;
    const gap = Math.abs(x - (p + 3));
    if (gap < best) {
      best = gap;
      xd = x;
    }
  }
  return graph({
    x: [-11, 11],
    y: [-11, 11],
    equalAspect: true,
    fns: [{ expr: `${m}*x + (${c})`, color: 'azul' }],
    points: [
      { x: p, y: q, color: 'rojo', label: p === 0 && q === 0 ? undefined : r`P` },
      { x: xd, y: m * xd + c, color: 'naranja' },
    ],
    segments: [{ from: [p, q], to: [xd, m * xd + c], color: 'naranja', dashed: true }],
    alt: 'Recta azul en el plano cartesiano y un punto rojo fuera de ella. Un segmento punteado naranja une el punto rojo con un punto cualquiera de la recta.',
  });
}

/** Punto de y = x² más cercano a (a, 0), con a = 2k³ + k (la derivada da 2x³ + x − a = 0, de raíz x = k). */
function distCurva(rng: Rng): Problem {
  const k = rng.int(1, 2);
  const a = 2 * k * k * k + k;
  const D = Poly.of(1, 0, 1, -2 * a, a * a);
  const dD = D.deriv();
  const Dval = (k - a) * (k - a) + k ** 4;
  const dist = Math.sqrt(Dval);
  const obj = `(x - ${a})^2 + (x^2)^2`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la abscisa del punto de la parábola más cercano', label: r`Abscisa del punto más cercano`, unit: '', value: k, expr: 'x', inv: 'w' },
    d: { key: 'd', ask: 'la distancia mínima (valor exacto)', label: r`Distancia mínima`, unit: '', value: dist, expr: `sqrt(${obj})` },
  };
  // Forma exacta en sintaxis del motor: coef·sqrt(radicando)
  const simp = simplify(Dval);
  Q.d.exact = simp.coef === 1 ? `sqrt(${simp.rad})` : `${simp.coef}sqrt(${simp.rad})`;
  const fin = finish([Q.x, Q.d], obj, k);
  return {
    variant: 'distancia',
    statement: r`Un punto $\left(x,\ x^{2}\right)$ recorre la parábola $y = x^{2}$. Halla la abscisa del punto de la parábola más cercano al punto $${fmt.point(a, 0)}$ y la distancia mínima (valor exacto).`,
    figure: graph({
      x: [-3, a + 3],
      y: [-4, Math.min(a * a, 70)],
      fns: [{ expr: 'x^2', color: 'azul' }],
      points: [{ x: a, y: 0, color: 'rojo', label: r`P` }],
      alt: 'Parábola azul que abre hacia arriba y un punto rojo P sobre el eje horizontal, a la derecha de la parábola.',
    }),
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: 240,
    hints: [
      r`Un punto de la parábola es $(x, x^{2})$. Escribe el cuadrado de su distancia a $${fmt.point(a, 0)}$ y derívalo.`,
      r`Te queda $2x^{3} + x - ${a} = 0$. Prueba con enteros pequeños (divisores de ${a}).`,
    ],
    solution: [
      step(
        r`Un punto de la parábola es $(x, x^{2})$. Trabaja con el cuadrado de la distancia al punto $${fmt.point(a, 0)}$ (la raíz es creciente, así que el mínimo es el mismo).`,
        r`D(x) = \left(x - ${a}\right)^{2} + \left(x^{2}\right)^{2}`,
      ),
      step(r`Desarrolla.`, r`D(x) = ${D.toLatex('x')}`, { prompt: r`¿Cuál es $D(x)$ desarrollada?`, answer: ans.expr(D.toExpr('x'), { form: 'expanded' }) }),
      step(r`Deriva.`, r`D'(x) = ${dD.toLatex('x')} = 2\left(2x^{3} + x - ${a}\right)`, { prompt: r`¿Cuánto vale $D'(x)$?`, answer: ans.expr(dD.toExpr('x'), { form: 'expanded' }) }),
      step(
        r`Resuelve $2x^{3} + x - ${a} = 0$. Prueba enteros: con $x = ${k}$, $2(${k})^{3} + ${k} = ${a}$, así que $x = ${k}$ es solución. Al dividir queda un cuadrático sin raíces reales (su discriminante es negativo), así que es la única.`,
        r`2x^{3} + x - ${a} = \left(x - ${k}\right)\left(2x^{2} + ${2 * k}x + ${2 * k * k + 1}\right), \qquad (${2 * k})^{2} - 4\cdot 2\cdot ${2 * k * k + 1} = ${4 * k * k - 8 * (2 * k * k + 1)} < 0`,
        { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(k) },
      ),
      step(r`Comprueba que es un mínimo: $D''(x) = 12x^{2} + 2 > 0$ para todo $x$, así que $D$ es cóncava hacia arriba y el punto crítico es el mínimo absoluto.`),
      step(
        r`El punto más cercano es $(${k}, ${k * k})$. La distancia es la raíz de $D(${k})$.`,
        r`D(${k}) = (${k} - ${a})^{2} + ${k}^{4} = ${Dval} \;\Rightarrow\; d = \sqrt{${Dval}}${fmt.sqrt(Dval) === r`\sqrt{${Dval}}` ? '' : ` = ${fmt.sqrt(Dval)}`}`,
      ),
    ],
  };
}

/** √n = coef·√rad con rad libre de cuadrados. */
function simplify(n: number): { coef: number; rad: number } {
  let coef = 1;
  let rad = n;
  for (let f = 2; f * f <= rad; f++) while (rad % (f * f) === 0) { rad /= f * f; coef *= f; }
  return { coef, rad };
}

function distancia(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.45)) return distCurva(rng);
  return distRecta(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: costo promedio mínimo                                          */
/* -------------------------------------------------------------------------- */

function costoPromedio(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) return costoCubico(rng);
  const a = level === 1 ? 1 : rng.int(2, 5);
  const k = level === 1 ? rng.int(5, 12) : rng.int(6, 22);
  const b = rng.int(2, level === 3 ? 20 : 12) * 5;
  const c0 = a * k * k;
  const C = Poly.of(a, b, c0);
  const avgMin = 2 * a * k + b;
  const noun = rng.pick([
    ['sillas', 'una carpintería'],
    ['camisetas', 'un taller de costura'],
    ['cuadernos', 'una imprenta'],
    ['macetas', 'un vivero'],
    ['paquetes de galletas', 'una panadería'],
  ]);
  const avgEx = `${ex.terms([[a, 'x'], [b, '']])} + ${c0}/x`;
  const avgTex = r`${fmt.terms([[a, 'x'], [b, '']])} + \frac{${c0}}{x}`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'cuántas unidades conviene producir para que el costo promedio sea mínimo', label: r`Unidades`, unit: noun[0], value: k, expr: 'x', inv: 'w' },
    val: { key: 'val', ask: 'ese costo promedio mínimo por unidad (en pesos)', label: r`Costo promedio mínimo`, unit: 'pesos', value: avgMin, expr: avgEx, closed: `${b} + 2*sqrt(${a}*${c0})` },
  };
  const ask = level === 1 ? 'dim' : level === 2 ? rng.pick(['dim', 'todo'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : [Q.x, Q.val];
  const fin = finish(qs, avgEx, k);
  const dTex = r`${a} - \frac{${c0}}{x^{2}}`;
  const d2Tex = r`\frac{${2 * c0}}{x^{3}}`;
  return {
    variant: 'costo-promedio',
    statement: r`El costo total, en pesos, de producir $x$ ${noun[0]} en ${noun[1]} es $C(x) = ${C.toLatex('x')}$. El costo promedio por unidad es $\overline{c}(x) = \frac{C(x)}{x}$. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: level === 1 ? 110 : level === 2 ? 150 : 190,
    hints: [
      r`Divide $C(x)$ entre $x$ término por término para obtener $\overline{c}(x)$ y deriva ese cociente (no derives $C$).`,
      r`Escribe $\frac{${c0}}{x}$ como $${c0}x^{-1}$ para derivar. Después de igualar a cero, despeja $x^{2}$.`,
    ],
    solution: [
      step(r`Divide el costo total entre $x$ para obtener el costo promedio y reescribe el último término con exponente negativo para derivarlo ($x > 0$).`, r`\overline{c}(x) = \frac{C(x)}{x} = ${avgTex}`, {
        prompt: r`¿Cuál es la expresión de $\overline{c}(x)$?`,
        answer: ans.expr(avgEx, { domain: { x: [0.5, 40] } }),
      }),
      step(r`Deriva el costo promedio.`, r`\overline{c}\,'(x) = ${dTex}`, {
        prompt: r`¿Cuánto vale $\overline{c}\,'(x)$?`,
        answer: ans.expr(`${a} - ${c0}/x^2`, { domain: { x: [0.5, 40] } }),
      }),
      step(r`Iguala a cero, despeja $x^{2}$ y toma la raíz positiva.`, r`${a} = \frac{${c0}}{x^{2}} \;\Rightarrow\; x^{2} = ${k * k} \;\Rightarrow\; x = ${k}`, {
        prompt: r`¿Cuánto vale $x$?`,
        answer: ans.num(k),
      }),
      step(r`Comprueba que es un mínimo: $\overline{c}\,''(x) = ${d2Tex} > 0$ para todo $x > 0$, así que la gráfica es cóncava hacia arriba y el punto crítico es el mínimo absoluto.`),
      step(
        r`Calcula el costo promedio con $x = ${k}$. Observa que coincide con el costo marginal $C'(${k}) = ${2 * a * k + b}$: en el mínimo, el costo promedio es igual al marginal.`,
        r`\overline{c}(${k}) = ${a * k + b} + \frac{${c0}}{${k}} = ${a * k + b} + ${a * k} = ${avgMin}\ \text{pesos por unidad}`,
      ),
    ],
  };
}

/** C(x) = x³ − b x² + c x + d con d = k²(2k − b): el costo promedio es mínimo en x = k (raíz entera de 2x³ − bx² − d). */
function costoCubico(rng: Rng): Problem {
  const k = rng.int(4, 9);
  const b = rng.int(2, 2 * k - 2);
  const d = k * k * (2 * k - b);
  const c = k * k + 5 * rng.int(2, 8);
  const avgMin = 3 * k * k - 2 * b * k + c;
  const noun = rng.pick([
    ['bicicletas', 'una armadora'],
    ['tablones', 'un aserradero'],
    ['lotes de pintura', 'una fábrica'],
  ]);
  const C = Poly.of(1, -b, c, d);
  const avgEx = `x^2 - ${b}*x + ${c} + ${d}/x`;
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'cuántas unidades conviene producir para que el costo promedio sea mínimo', label: r`Unidades`, unit: noun[0], value: k, expr: 'x', inv: 'w' },
    val: { key: 'val', ask: 'ese costo promedio mínimo por unidad (en pesos)', label: r`Costo promedio mínimo`, unit: 'pesos', value: avgMin, expr: avgEx },
  };
  const fin = finish([Q.x, Q.val], avgEx, k);
  const quad = `2x^{2} + ${2 * k - b}x + ${2 * k * k - b * k}`;
  return {
    variant: 'costo-promedio',
    statement: r`El costo total, en pesos, de producir $x$ ${noun[0]} en ${noun[1]} es $C(x) = ${C.toLatex('x')}$. El costo promedio por unidad es $\overline{c}(x) = \frac{C(x)}{x}$. ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    seconds: 240,
    calc: true,
    hints: [
      r`Divide $C(x)$ entre $x$ término por término y deriva ese cociente; recuerda que $\frac{${d}}{x} = ${d}x^{-1}$.`,
      r`Te queda una ecuación cúbica, $2x^{3} - ${b}x^{2} - ${d} = 0$. Busca una raíz entera entre los divisores de ${d}.`,
    ],
    solution: [
      step(r`Divide el costo total entre $x$ término por término ($x > 0$).`, r`\overline{c}(x) = \frac{C(x)}{x} = x^{2} - ${b}x + ${c} + \frac{${d}}{x}`, {
        prompt: r`¿Cuál es la expresión de $\overline{c}(x)$?`,
        answer: ans.expr(avgEx, { domain: { x: [0.5, 40] } }),
      }),
      step(r`Deriva el costo promedio.`, r`\overline{c}\,'(x) = 2x - ${b} - \frac{${d}}{x^{2}}`, {
        prompt: r`¿Cuánto vale $\overline{c}\,'(x)$?`,
        answer: ans.expr(`2x - ${b} - ${d}/x^2`, { domain: { x: [0.5, 40] } }),
      }),
      step(
        r`Iguala a cero y multiplica por $x^{2}$ para quitar el denominador: queda una cúbica. Prueba enteros (divisores de ${d}): con $x = ${k}$, $2(${k})^{3} - ${b}(${k})^{2} = ${d}$, así que $x = ${k}$ es solución. El otro factor es un cuadrático sin raíces reales, así que es la única solución positiva.`,
        r`2x^{3} - ${b}x^{2} - ${d} = \left(x - ${k}\right)\left(${quad}\right) = 0 \;\Rightarrow\; x = ${k}`,
        { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(k) },
      ),
      step(r`Comprueba que es un mínimo: $\overline{c}\,''(x) = 2 + \frac{${2 * d}}{x^{3}} > 0$ para todo $x > 0$, así que la gráfica es cóncava hacia arriba y el punto crítico es el mínimo absoluto.`),
      step(
        r`Calcula el costo promedio con $x = ${k}$; coincide con el costo marginal $C'(${k}) = ${avgMin}$.`,
        r`\overline{c}(${k}) = ${k * k} - ${b * k} + ${c} + \frac{${d}}{${k}} = ${avgMin}\ \text{pesos por unidad}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: costo mínimo de un cable que cruza el agua                     */
/* -------------------------------------------------------------------------- */

function cableFigure(d: number, L: number, xd: number): GraphSpec {
  return graph({
    x: [-1.2, L + 1.2],
    y: [-1.6, d + 1.6],
    axes: false,
    grid: false,
    equalAspect: true,
    areas: [{ expr: String(d), expr2: '0', from: -0.8, to: L + 0.8, color: 'cian' }],
    segments: [
      { from: [-0.8, d], to: [L + 0.8, d], color: 'gris' },
      { from: [-0.8, 0], to: [L + 0.8, 0], color: 'gris' },
      { from: [0, d], to: [0, 0], color: 'gris', dashed: true },
      { from: [0, d], to: [xd, 0], color: 'azul' },
      { from: [xd, 0], to: [L, 0], color: 'naranja' },
    ],
    points: [
      { x: 0, y: d, color: 'rojo', label: r`A` },
      { x: xd, y: 0, color: 'rojo', label: r`P` },
      { x: L, y: 0, color: 'rojo', label: r`B` },
    ],
    labels: [
      { x: -0.55, y: d / 2, text: 'd', color: 'gris' },
      { x: xd / 2, y: -0.8, text: 'x', color: 'azul' },
      { x: (xd + L) / 2, y: -0.8, text: r`L - x`, color: 'naranja' },
    ],
    alt: 'Un río de ancho d entre dos orillas grises. El punto A está en la orilla de arriba. Un segmento azul baja en diagonal desde A hasta el punto P de la orilla de abajo, a una distancia equis del punto que está justo debajo de A. Desde P un segmento naranja sigue por la orilla hasta el punto B.',
  });
}

function costoCable(rng: Rng, level: Level): Problem {
  const table = [
    { pa: 5, qa: 3, dd: 4, xx: 3, hh: 5 },
    { pa: 5, qa: 4, dd: 3, xx: 4, hh: 5 },
    { pa: 13, qa: 5, dd: 12, xx: 5, hh: 13 },
    { pa: 13, qa: 12, dd: 5, xx: 12, hh: 13 },
  ];
  const T = level === 1 ? table[0] : rng.pick(level === 2 ? table.slice(0, 2) : table);
  const mm = rng.int(1, level === 3 ? 2 : 3);
  const d = T.dd * mm;
  const xs = T.xx * mm;
  const hyp = T.hh * mm;
  const u = level === 1 ? 1000 : rng.pick([1000, 2000]);
  const p = T.pa * u;
  const q = T.qa * u;
  const L = xs + rng.int(2, 6);
  const cost = p * hyp + q * (L - xs);
  const g = u; // p y q divididos entre u
  const pp = T.pa;
  const qq = T.qa;
  const objEx = `${p}*sqrt(x^2 + ${d * d}) + ${q}*(${L} - x)`;
  const [what, water] = rng.pick([
    ['un cable eléctrico', 'un río'],
    ['una tubería de agua', 'un lago angosto'],
    ['un cable de fibra óptica', 'un canal'],
  ]);
  const Q: Record<string, Qty> = {
    x: { key: 'x', ask: 'la distancia $x$ (en km) desde el punto frente a $A$ hasta el punto $P$ donde conviene salir del agua', label: r`Distancia $x$`, unit: 'km', value: xs, expr: 'x', inv: 'w' },
    val: {
      key: 'val',
      ask: 'el costo mínimo total (en pesos)',
      label: r`Costo mínimo`,
      unit: 'pesos',
      value: cost,
      expr: objEx,
      closed: `${q}*${L} + ${d}*sqrt(${p}^2 - ${q}^2)`,
    },
  };
  const ask = level === 1 ? 'dim' : level === 2 ? rng.pick(['dim', 'val'] as const) : 'todo';
  const qs = ask === 'dim' ? [Q.x] : ask === 'val' ? [Q.val] : [Q.x, Q.val];
  const fin = finish(qs, objEx, xs);
  const xd = xs / L > 0.45 ? 0.3 * L : 0.65 * L;
  const sq = `\\sqrt{x^{2} + ${d * d}}`;
  const C2 = `\\frac{${p * d * d}}{\\left(x^{2} + ${d * d}\\right)^{3/2}}`;
  return {
    variant: 'costo-cable',
    statement: r`${what[0].toUpperCase()}${what.slice(1)} debe ir de un punto $A$ en una orilla de ${water} de ${d} km de ancho hasta un punto $B$ en la orilla opuesta, ${L} km más allá del punto que está justo frente a $A$. Tender el tramo bajo el agua cuesta ${p} pesos por km y el tramo por tierra, ${q} pesos por km. Se cruza el agua en línea recta hasta un punto $P$ de la orilla opuesta y de ahí se sigue por tierra hasta $B$. ${fin.statementTail}`,
    figure: cableFigure(d, L, xd),
    answer: fin.answer,
    oracle: fin.oracle,
    traps: ask === 'val' ? [{ answer: String(xs), message: r`Ese es el valor de $x$, no el costo. Sustitúyelo en $C(x)$.` }] : undefined,
    seconds: level === 1 ? 180 : level === 2 ? 220 : 260,
    calc: true,
    hints: [
      r`El tramo bajo el agua mide $\sqrt{x^{2} + ${d * d}}$ (teorema de Pitágoras) y el tramo por tierra mide $${L} - x$. Escribe el costo total.`,
      r`Al igualar $C'(x)$ a cero, divide entre ${g} para simplificar, aísla la raíz y eleva al cuadrado.`,
    ],
    solution: [
      step(
        r`Sea $x$ la distancia de $P$ al punto frente a $A$. Bajo el agua el cable recorre la hipotenusa de un triángulo de catetos $${d}$ y $x$; por tierra recorre $${L} - x$. El costo es la suma de cada tramo por su tarifa, con $0 \le x \le ${L}$.`,
        r`C(x) = ${p}${sq} + ${q}\left(${L} - x\right)`,
      ),
      step(r`Deriva con la regla de la cadena: $\frac{d}{dx}\sqrt{x^{2} + ${d * d}} = \frac{x}{\sqrt{x^{2} + ${d * d}}}$.`, r`C'(x) = \frac{${p}\,x}{${sq}} - ${q}`, {
        prompt: r`¿Cuánto vale $C'(x)$?`,
        answer: ans.expr(`${p}*x/sqrt(x^2 + ${d * d}) - ${q}`),
      }),
      step(
        r`Iguala a cero, divide entre ${g}, aísla la raíz y eleva al cuadrado (con $x \ge 0$ no se agregan soluciones falsas).`,
        r`${pp}x = ${qq}${sq} \;\Rightarrow\; ${pp * pp}x^{2} = ${qq * qq}\left(x^{2} + ${d * d}\right) \;\Rightarrow\; ${pp * pp - qq * qq}x^{2} = ${qq * qq * d * d} \;\Rightarrow\; x = ${xs}`,
        { prompt: r`¿Cuánto vale $x$ (en km)?`, answer: ans.num(xs) },
      ),
      step(
        r`Comprueba que es un mínimo: $C''(x) = ${C2} > 0$, así que $C$ es cóncava hacia arriba y el punto crítico es el mínimo absoluto. Además $x = ${xs}$ está en el dominio $[0, ${L}]$.`,
      ),
      step(
        r`Con $x = ${xs}$ el tramo bajo el agua mide $\sqrt{${xs}^{2} + ${d}^{2}} = ${hyp}$ km y el tramo por tierra $${L} - ${xs} = ${L - xs}$ km.`,
        r`C(${xs}) = ${p}\cdot ${hyp} + ${q}\cdot ${L - xs} = ${cost}\ \text{pesos}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ingreso y ganancia máximos                                     */
/* -------------------------------------------------------------------------- */

interface Quad {
  intro: string;
  v: string;
  name: string;
  f: Poly;
  vStar: number;
  dom: { tex: string; lo: number; hi: number };
  def: SolutionStep;
  model: SolutionStep;
  final: SolutionStep;
  qs: Qty[];
  obj: string;
  hints: string[];
  seconds: number;
}

function quadProblem(spec: Quad, chosen: Qty[]): Problem {
  const fin = finish(chosen, spec.obj, spec.vStar, spec.v);
  return {
    variant: 'ingreso-ganancia',
    statement: `${spec.intro} ${fin.statementTail}`,
    answer: fin.answer,
    oracle: fin.oracle,
    traps: otherTraps(chosen, spec.qs),
    seconds: spec.seconds,
    calc: true,
    hints: spec.hints,
    solution: [
      spec.def,
      spec.model,
      ...calculusSteps(spec.name, spec.f, Frac.of(spec.vStar), spec.dom, { v: spec.v, kind: 'max', reason: 'concave' }),
      spec.final,
    ],
  };
}

function demanda(rng: Rng, level: Level, withCost: boolean): Problem {
  const b = rng.pick(level === 1 ? [1, 2, 4, 5] : [1, 2, 3, 4, 5]);
  const qStar = 5 * rng.int(level === 1 ? 2 : 3, level === 1 ? 8 : 16);
  const c1 = withCost ? 5 * rng.int(2, 8) : 0;
  const a = 2 * b * qStar + c1;
  const c0 = withCost ? 10 * rng.int(2, Math.max(2, Math.floor((b * qStar * qStar) / 20))) : 0;
  const price = a - b * qStar;
  const noun = rng.pick(['camisetas', 'tazas', 'pasteles', 'cuadernos', 'mochilas', 'gorras']);
  const shop = rng.pick(['Una tienda', 'Un taller', 'Una papelería', 'Un negocio']);
  const name = withCost ? 'G' : 'I';
  const f = withCost ? Poly.of(-b, a - c1, -c0) : Poly.of(-b, a, 0);
  const value = f.evalNum(qStar);
  const pTex = r`${a} - ${b === 1 ? '' : b}q`;
  const objEx = withCost ? `q*(${a} - ${b}*q) - (${c0} + ${c1}*q)` : `q*(${a} - ${b}*q)`;
  const Qs: Qty[] = [
    { key: 'q', ask: `qué cantidad de ${noun} conviene vender`, label: r`Cantidad`, unit: noun, value: qStar, expr: 'q', inv: 'w' },
    { key: 'p', ask: 'el precio por unidad que debe fijar (en pesos)', label: r`Precio por unidad`, unit: 'pesos', value: price, expr: `${a} - ${b}*q`, inv: `(${a} - w)/${b}` },
    {
      key: 'val',
      ask: withCost ? 'la ganancia máxima (en pesos)' : 'el ingreso máximo (en pesos)',
      label: withCost ? r`Ganancia máxima` : r`Ingreso máximo`,
      unit: 'pesos',
      value,
      expr: objEx,
      closed: withCost ? `(${a} - ${c1})^2/(4*${b}) - ${c0}` : `${a}^2/(4*${b})`,
    },
  ];
  const chosen = level === 1 ? [Qs[0]] : level === 2 ? rng.pick([[Qs[0], Qs[1]], [Qs[2]], [Qs[1]]]) : Qs;
  const hi = a / b;
  const hiTex = Number.isInteger(hi) ? String(hi) : fmt.frac(a, b);
  const spec: Quad = {
    intro: withCost
      ? r`${shop} de ${noun} sabe que si vende $q$ unidades, el precio al que las vende es $p = ${pTex}$ pesos por unidad. Producir $q$ unidades le cuesta $C(q) = ${fmt.terms([[c1, 'q'], [c0, '']])}$ pesos. Quiere la mayor ganancia posible.`
      : r`${shop} de ${noun} sabe que si vende $q$ unidades, el precio al que las vende es $p = ${pTex}$ pesos por unidad. Quiere el mayor ingreso posible.`,
    v: 'q',
    name,
    f,
    vStar: qStar,
    dom: { tex: r`0 \le q \le ${hiTex}`, lo: 0, hi },
    obj: objEx,
    qs: Qs,
    def: step(
      withCost
        ? r`El ingreso es precio por cantidad, $I = q\,p$, y la ganancia es ingreso menos costo, $G = I - C$. Sustituye el precio y el costo para que la ganancia dependa solo de $q$. El precio no puede ser negativo, así que $0 \le q \le ${hiTex}$.`
        : r`El ingreso es precio por cantidad. Sustituye el precio para que el ingreso dependa solo de $q$. El precio no puede ser negativo, así que $0 \le q \le ${hiTex}$.`,
      withCost ? r`G(q) = q\left(${pTex}\right) - \left(${fmt.terms([[c1, 'q'], [c0, '']])}\right)` : r`I(q) = q\cdot p = q\left(${pTex}\right)`,
    ),
    model: step(r`Desarrolla para dejar un polinomio.`, r`${name}(q) = ${f.toLatex('q')}`, {
      prompt: r`Desarrolla ${name === 'G' ? 'la ganancia' : 'el ingreso'} $${name}(q)$. ¿Cuál es su expresión?`,
      answer: ans.expr(f.toExpr('q'), { form: 'expanded' }),
    }),
    final: step(
      withCost
        ? r`Con $q = ${qStar}$ calcula el precio y la ganancia máxima.`
        : r`Con $q = ${qStar}$ calcula el precio y el ingreso máximo.`,
      withCost
        ? r`p = ${a} - ${b === 1 ? '' : b}${b === 1 ? qStar : `(${qStar})`} = ${price}, \qquad G(${qStar}) = ${num(f.eval(qStar))}\ \text{pesos}`
        : r`p = ${a} - ${b === 1 ? '' : b}${b === 1 ? qStar : `(${qStar})`} = ${price}, \qquad I(${qStar}) = ${qStar}\cdot ${price} = ${value}\ \text{pesos}`,
    ),
    hints: [
      withCost
        ? r`Ganancia = ingreso − costo. El ingreso es $q$ por el precio $${pTex}$. Deriva la ganancia, no el ingreso.`
        : r`Ingreso = precio por cantidad. Sustituye $p = ${pTex}$ y tendrás $I$ en función de $q$.`,
      r`Deriva, iguala a cero y despeja $q$. Con el valor de $q$ calcula lo que pidan.`,
    ],
    seconds: level === 1 ? 100 : withCost ? 170 : 130,
  };
  return quadProblem(spec, chosen);
}

function incrementos(rng: Rng, level: Level): Problem {
  const s = rng.pick([50, 100, 200]);
  const t = level === 2 ? rng.pick([1, 2]) : rng.pick([2, 3]);
  const tn = t === 1 ? 'n' : `${t}n`;
  const nStar = rng.int(3, level === 3 ? 8 : 10);
  const m = rng.int(8, level === 3 ? 15 : 18);
  const maint = level === 3 ? 100 * rng.int(2, 5) : 0;
  const p0 = s * m + maint;
  const q0 = t * (m + 2 * nStar);
  const eff = p0 - maint; // = s·m
  const f = Poly.of(-s * t, s * q0 - t * eff, eff * q0);
  const B = s * q0 - t * eff;
  const name = maint ? 'G' : 'I';
  const rent = p0 + s * nStar;
  const occ = q0 - t * nStar;
  const objEx = maint ? `(${p0} + ${s}*n - ${maint})*(${q0} - ${t}*n)` : `(${p0} + ${s}*n)*(${q0} - ${t}*n)`;
  const value = f.evalNum(nStar);
  const hi = q0 / t;
  const hiTex = Number.isInteger(hi) ? String(hi) : fmt.frac(q0, t);
  const place = rng.pick([['un edificio', 'departamentos', 'departamento'], ['una residencia', 'cuartos', 'cuarto']]);
  const Qs: Qty[] = [
    { key: 'n', ask: `cuántos aumentos de ${s} pesos conviene aplicar`, label: r`Número de aumentos`, unit: 'aumentos', value: nStar, expr: 'n', inv: 'w' },
    { key: 'p', ask: 'la renta mensual que debe cobrar (en pesos)', label: r`Renta mensual`, unit: 'pesos', value: rent, expr: `${p0} + ${s}*n`, inv: `(w - ${p0})/${s}` },
    {
      key: 'val',
      ask: maint ? 'la ganancia mensual máxima (en pesos)' : 'el ingreso mensual máximo (en pesos)',
      label: maint ? r`Ganancia máxima` : r`Ingreso máximo`,
      unit: 'pesos',
      value,
      expr: objEx,
      closed: `${eff * q0} + (${B})^2/(4*${s * t})`,
    },
  ];
  const chosen = level === 2 ? rng.pick([[Qs[1]], [Qs[0], Qs[1]], [Qs[2]]]) : Qs;
  const spec: Quad = {
    intro: r`${place[0][0].toUpperCase()}${place[0].slice(1)} tiene ${q0} ${place[1]} y todos se rentan a ${p0} pesos al mes. Por cada aumento de ${s} pesos en la renta, ${plural(t, place[2], place[1])} ${t === 1 ? 'se desocupa' : 'se desocupan'}${maint ? ` (y cada ${place[2]} ocupado cuesta ${maint} pesos al mes de mantenimiento)` : ''}. Se quiere ${maint ? 'la mayor ganancia mensual' : 'el mayor ingreso mensual'}.`,
    v: 'n',
    name,
    f,
    vStar: nStar,
    dom: { tex: r`0 \le n \le ${hiTex}`, lo: 0, hi },
    obj: objEx,
    qs: Qs,
    def: step(
      r`Sea $n$ el número de aumentos de ${s} pesos. La renta sube a $${p0} + ${s}n$ y quedan ocupados $${q0} - ${tn}$ ${place[1]} (no pueden ser negativos: $0 \le n \le ${hiTex}$).`,
      r`\text{renta} = ${p0} + ${s}n, \qquad \text{ocupados} = ${q0} - ${tn}`,
    ),
    model: step(
      maint ? r`La ganancia es lo que queda de cada renta después del mantenimiento, por el número de ocupados. Desarrolla.` : r`El ingreso es la renta por el número de ocupados. Desarrolla.`,
      maint ? r`G(n) = \left(${p0} + ${s}n - ${maint}\right)\left(${q0} - ${tn}\right) = ${f.toLatex('n')}` : r`I(n) = \left(${p0} + ${s}n\right)\left(${q0} - ${tn}\right) = ${f.toLatex('n')}`,
      { prompt: r`Desarrolla ${name === 'G' ? 'la ganancia' : 'el ingreso'} $${name}(n)$. ¿Cuál es su expresión?`, answer: ans.expr(f.toExpr('n'), { form: 'expanded' }) },
    ),
    final: step(
      r`Con $n = ${nStar}$ aumentos la renta es $${p0} + ${s}(${nStar}) = ${rent}$ pesos y hay ${occ} ${place[1]} ocupados.`,
      maint
        ? r`G(${nStar}) = \left(${rent} - ${maint}\right)\cdot ${occ} = ${value}\ \text{pesos}`
        : r`I(${nStar}) = ${rent}\cdot ${occ} = ${value}\ \text{pesos}`,
    ),
    hints: [
      r`Después de $n$ aumentos la renta es $${p0} + ${s}n$ y los ${place[1]} ocupados son $${q0} - ${tn}$. ${maint ? 'Cada ocupado deja de renta menos el mantenimiento.' : 'El ingreso es el producto.'}`,
      r`Desarrolla el producto, deriva con respecto a $n$ e iguala a cero.`,
    ],
    seconds: level === 2 ? 160 : 210,
  };
  return quadProblem(spec, chosen);
}

function grupo(rng: Rng, level: Level): Problem {
  const s = rng.pick([5, 10]);
  const q0 = rng.int(20, 40);
  const nStar = rng.int(4, 12);
  const cost = level === 3 ? s * rng.int(4, 12) : 0;
  const base = s * (q0 + 2 * nStar); // precio sin costo: p0 − c
  const p0 = base + cost;
  const f = Poly.of(-s, base - s * q0, base * q0);
  const price = p0 - s * nStar;
  const people = q0 + nStar;
  const value = f.evalNum(nStar);
  const name = cost ? 'G' : 'I';
  const objEx = cost ? `(${q0} + n)*(${p0} - ${s}*n - ${cost})` : `(${q0} + n)*(${p0} - ${s}*n)`;
  const hi = p0 / s;
  const Qs: Qty[] = [
    { key: 'n', ask: 'cuántas personas adicionales conviene inscribir', label: r`Personas adicionales`, unit: 'personas', value: nStar, expr: 'n', inv: 'w' },
    { key: 'p', ask: 'el precio por persona en ese caso (en pesos)', label: r`Precio por persona`, unit: 'pesos', value: price, expr: `${p0} - ${s}*n`, inv: `(${p0} - w)/${s}` },
    {
      key: 'val',
      ask: cost ? 'la ganancia máxima (en pesos)' : 'el ingreso máximo (en pesos)',
      label: cost ? r`Ganancia máxima` : r`Ingreso máximo`,
      unit: 'pesos',
      value,
      expr: objEx,
      closed: `${base * q0} + (${base} - ${s * q0})^2/(4*${s})`,
    },
  ];
  const chosen = level === 2 ? rng.pick([[Qs[0]], [Qs[0], Qs[1]], [Qs[2]]]) : Qs;
  const agency = rng.pick(['Una agencia', 'Un club', 'Una escuela de idiomas']);
  const spec: Quad = {
    intro: r`${agency} organiza una excursión. Si van ${q0} personas, cada una paga ${p0} pesos. Por cada persona adicional que se inscribe, el precio de TODAS las personas baja ${s} pesos${cost ? `, y a la organización cada persona le cuesta ${cost} pesos` : ''}. Se quiere ${cost ? 'la mayor ganancia' : 'el mayor ingreso'}.`,
    v: 'n',
    name,
    f,
    vStar: nStar,
    dom: { tex: r`0 \le n \le ${hi}`, lo: 0, hi },
    obj: objEx,
    qs: Qs,
    def: step(
      r`Sea $n$ el número de personas adicionales. Entonces van $${q0} + n$ personas y cada una paga $${p0} - ${s}n$ pesos (el precio no puede ser negativo: $0 \le n \le ${hi}$).`,
      r`\text{personas} = ${q0} + n, \qquad \text{precio} = ${p0} - ${s}n`,
    ),
    model: step(
      cost ? r`La ganancia es el número de personas por lo que deja cada una (precio menos costo). Desarrolla.` : r`El ingreso es el número de personas por el precio de cada una. Desarrolla.`,
      cost ? r`G(n) = \left(${q0} + n\right)\left(${p0} - ${s}n - ${cost}\right) = ${f.toLatex('n')}` : r`I(n) = \left(${q0} + n\right)\left(${p0} - ${s}n\right) = ${f.toLatex('n')}`,
      { prompt: r`Desarrolla ${name === 'G' ? 'la ganancia' : 'el ingreso'} $${name}(n)$. ¿Cuál es su expresión?`, answer: ans.expr(f.toExpr('n'), { form: 'expanded' }) },
    ),
    final: step(
      r`Con $n = ${nStar}$ van ${people} personas y cada una paga $${p0} - ${s}(${nStar}) = ${price}$ pesos.`,
      cost ? r`G(${nStar}) = ${people}\cdot\left(${price} - ${cost}\right) = ${value}\ \text{pesos}` : r`I(${nStar}) = ${people}\cdot ${price} = ${value}\ \text{pesos}`,
    ),
    hints: [
      r`Con $n$ personas adicionales van $${q0} + n$ personas y el precio de cada una es $${p0} - ${s}n$.`,
      r`Desarrolla el producto, deriva con respecto a $n$ e iguala a cero.`,
    ],
    seconds: level === 2 ? 160 : 210,
  };
  return quadProblem(spec, chosen);
}

function ingresoGanancia(rng: Rng, level: Level): Problem {
  const sub = level === 1 ? 'demanda' : rng.pick(level === 2 ? (['demanda', 'demanda-costo', 'incrementos', 'grupo'] as const) : (['demanda-costo', 'incrementos', 'grupo'] as const));
  switch (sub) {
    case 'demanda-costo':
      return demanda(rng, level, true);
    case 'incrementos':
      return incrementos(rng, level);
    case 'grupo':
      return grupo(rng, level);
    default:
      return demanda(rng, level, false);
  }
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'optimizacion/optimizacion-aplicada',

  lesson: {
    intro: r`El método de optimización también resuelve problemas de la vida diaria: el punto de una carretera más cercano a un pueblo, la producción con el menor costo por unidad o el precio que deja la mayor ganancia. Cambian los nombres (distancia, costo, ingreso), pero el camino es el mismo: una función de una variable, su derivada igual a cero y una comprobación.`,

    visual: {
      text: r`**Distancia.** La recta \azul{azul} y el punto \rojo{rojo} $P$: el segmento \naranja{naranja} que llega perpendicular es el más corto. Para encontrarlo se minimiza el cuadrado de la distancia, $D(x) = \left(x - p\right)^{2} + \left(y - q\right)^{2}$, sin derivar la raíz.

**Costo.** En la segunda figura, el costo promedio \azul{$\overline{c}(x) = x + 20 + \frac{400}{x}$} baja y luego sube; su mínimo está donde lo cruza el costo marginal \naranja{$C'(x) = 2x + 20$}, en el punto \rojo{rojo}.

**Ingreso.** En la tercera figura, el ingreso $I(q) = q\,(120 - 2q)$ es un arco: sube mientras el precio compensa lo que se pierde en ventas y luego baja. El \rojo{máximo} está donde la tangente es horizontal.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-2, 10],
            equalAspect: true,
            fns: [{ expr: '0.5*x + 5', color: 'azul' }],
            segments: [
              { from: [0, 0], to: [-2, 4], color: 'naranja' },
              { from: [0, 0], to: [3, 6.5], color: 'gris', dashed: true },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`P` },
              { x: -2, y: 4, color: 'rojo' },
            ],
            alt: 'Una recta azul y un punto rojo P en el origen, debajo de ella. Un segmento naranja perpendicular a la recta une P con el punto más cercano; un segmento gris punteado, más largo e inclinado, une P con otro punto de la recta.',
          }),
          caption: r`El segmento \naranja{perpendicular} es el más corto; el segmento punteado, a otro punto de la recta, es más largo.`,
        },
        {
          figure: graph({
            x: [3, 47],
            y: [0, 130],
            fns: [
              { expr: 'x + 20 + 400/x', color: 'azul', label: r`\overline{c}(x)` },
              { expr: '2*x + 20', color: 'naranja', label: r`C'(x)` },
            ],
            points: [{ x: 20, y: 60, color: 'rojo', label: r`(20, 60)` }],
            xLabel: 'x',
            alt: 'Una curva azul, el costo promedio, que baja hasta un mínimo en equis igual a veinte y luego sube. Una recta naranja creciente, el costo marginal, la corta exactamente en ese mínimo, en el punto veinte coma sesenta.',
          }),
          caption: r`El costo promedio \azul{mínimo} ocurre cuando el costo marginal \naranja{lo iguala}: $x = 20$, $\overline{c} = 60$.`,
        },
        {
          figure: graph({
            x: [-3, 63],
            y: [-150, 2000],
            fns: [{ expr: 'x*(120 - 2*x)', color: 'azul', domain: [0, 60], label: r`I(q)` }],
            segments: [{ from: [15, 1800], to: [45, 1800], color: 'naranja', dashed: true }],
            points: [{ x: 30, y: 1800, color: 'rojo', label: r`(30, 1800)` }],
            xLabel: 'q',
            alt: 'Arco azul del ingreso, que sube desde cero, llega a un máximo de mil ochocientos pesos con treinta unidades y baja hasta cero con sesenta unidades. En la cima, un segmento naranja horizontal es la tangente.',
          }),
          caption: r`En la cima, con $q = 30$ unidades, la tangente es horizontal: $I'(30) = 0$ y el ingreso máximo es $1800$.`,
        },
      ],
    },

    auditory: {
      script:
        'Optimizar en la vida real es lo mismo que optimizar con figuras, pero con otros nombres. Si quieres la menor distancia de un punto a una recta, escribes la distancia al cuadrado, la derivas y la igualas a cero. Elevar al cuadrado te ahorra derivar una raíz, y el mínimo está en el mismo lugar. ' +
        'Si buscas el menor costo promedio por unidad, no derivas el costo total: primero lo divides entre las unidades y derivas ese cociente. Y al llegar al mínimo, el costo promedio coincide con el costo marginal. ' +
        'Si buscas el mayor ingreso, multiplicas el precio por la cantidad. Y si te piden la mayor ganancia, restas el costo al ingreso antes de derivar. Ojo con esa diferencia: ingreso y ganancia no se maximizan en el mismo lugar. ' +
        'Siempre cierra comprobando que sea máximo o mínimo, y responde con lo que preguntaron.',
      mnemonic: 'Distancia: al cuadrado. Costo promedio: divide primero. Ganancia: ingreso menos costo.',
      selfTalk: '¿Por qué conviene minimizar el cuadrado de la distancia y no la distancia? ¿Y por qué la cantidad que da el mayor ingreso no es la que da la mayor ganancia?',
    },

    reading: {
      text: r`**Distancia mínima.** La distancia de un punto $(x, y)$ de una curva a un punto fijo $P(p, q)$ es $d = \sqrt{(x-p)^{2} + (y-q)^{2}}$. Como $d$ y $d^{2}$ tienen el mismo mínimo (la raíz es creciente), se minimiza $D = d^{2}$ con $y$ sustituida en términos de $x$.

**Costo.** Si $C(x)$ es el costo total de $x$ unidades, el costo promedio es $\overline{c}(x) = \frac{C(x)}{x}$ y el costo marginal es $C'(x)$. En un mínimo de $\overline{c}$ se cumple $\overline{c}\,'(x) = 0$, que equivale a $C'(x) = \overline{c}(x)$.

**Ingreso y ganancia.** Si $p$ es el precio y $q$ la cantidad vendida, el ingreso es $I = q\,p$ y la ganancia es $G = I - C$. Para maximizar se usa que $p$ depende de $q$ (curva de demanda).

**Procedimiento.**

1. Nombra la variable y escribe la función objetivo con una sola variable, indicando el dominio.
2. Deriva e iguala a cero; descarta las soluciones fuera del dominio.
3. Comprueba con la segunda derivada (o con los extremos del dominio).
4. Calcula lo que se pide con el valor óptimo.

**Notas.** En la ganancia, $G'(q) = I'(q) - C'(q) = 0$: el ingreso marginal iguala al costo marginal.`,
      terms: [
        { term: 'Costo promedio', def: r`Costo total entre el número de unidades: $\overline{c}(x) = C(x)/x$.` },
        { term: 'Costo marginal', def: r`Derivada del costo total, $C'(x)$: el costo aproximado de producir una unidad más.` },
        { term: 'Ingreso', def: r`Precio por cantidad vendida: $I = q\,p$.` },
        { term: 'Ganancia', def: r`Ingreso menos costo: $G = I - C$.` },
      ],
    },

    kinesthetic: {
      activity: r`Un negocio vende $q$ piezas al precio $p = 120 - 2q$ y cada pieza le cuesta $c$ pesos. Mueve $a$ (la cantidad) hasta lograr la mayor ganancia con $c = 0$, y anota esa $a$. Después sube $c$ de $4$ en $4$ y busca de nuevo la mejor $a$. **Predice** antes de mover: al subir el costo por pieza, ¿la cantidad que conviene vender sube, baja o se queda igual? ¿Qué relación hay entre $c$ y la mejor $a$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 59, step: 1, value: 10 },
          { name: 'c', label: 'c', min: 0, max: 32, step: 4, value: 0 },
        ],
        graph: graph({
          x: [-2, 62],
          y: [-2000, 2000],
          fns: [
            { expr: 'x*(120 - 2*x)', color: 'azul', domain: [0, 60] },
            { expr: 'x*(120 - 2*x) - c*x', color: 'verde', domain: [0, 60] },
          ],
          points: [{ x: 'a', y: 'a*(120 - 2*a) - c*a', color: 'rojo' }],
          xLabel: 'q',
          alt: 'Dos arcos: el ingreso en azul y la ganancia en verde, que queda por debajo y se desplaza hacia la izquierda cuando sube el costo por pieza. Un punto rojo móvil recorre la gráfica de la ganancia.',
        }),
        readouts: [
          { label: r`Ingreso $I(a)$`, expr: 'a*(120 - 2*a)', decimals: 0 },
          { label: r`Ganancia $G(a)$`, expr: 'a*(120 - 2*a) - c*a', decimals: 0 },
          { label: r`Pendiente de la ganancia $G'(a)$`, expr: '120 - 4*a - c', decimals: 0 },
        ],
        prompt: r`El punto rojo recorre la curva \verde{verde} (ganancia). Busca donde su pendiente $G'(a)$ vale $0$ y observa cómo cambia al mover $c$.`,
      },
    },

    formulas: [
      r`D(x) = \left(x - p\right)^{2} + \left(f(x) - q\right)^{2}`,
      r`\overline{c}(x) = \frac{C(x)}{x}, \qquad \overline{c}\,'(x) = 0 \;\Leftrightarrow\; C'(x) = \overline{c}(x)`,
      r`I = q\,p, \qquad G = I - C, \qquad G'(q) = 0`,
    ],

    mistakes: [
      {
        wrong: r`Para la ganancia máxima: $I'(q) = 0$`,
        right: r`$G(q) = I(q) - C(q)$ y $G'(q) = I'(q) - C'(q) = 0$`,
        why: r`El ingreso máximo y la ganancia máxima ocurren con cantidades distintas cuando el costo no es cero. Si piden ganancia, resta el costo antes de derivar.`,
      },
      {
        wrong: r`Costo promedio mínimo: $C'(x) = 0$`,
        right: r`$\left(\frac{C(x)}{x}\right)' = 0$, es decir, $C'(x) = \frac{C(x)}{x}$`,
        why: r`El costo promedio es el cociente $C(x)/x$; es esa función la que se deriva. Derivar $C$ da el costo marginal, que no es lo que se minimiza.`,
      },
      {
        wrong: r`«La distancia mínima es $D(x_0) = 20$»`,
        right: r`$d = \sqrt{D(x_0)} = \sqrt{20} = 2\sqrt{5}$`,
        why: r`$D$ es la distancia al cuadrado. Al terminar, saca la raíz cuadrada para dar la distancia.`,
      },
    ],

    realWorld: r`Las empresas fijan precios y niveles de producción así, y las compañías de servicios calculan por dónde tender cables o tuberías para gastar lo menos posible.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['distancia', 'costo-promedio', 'ingreso-ganancia'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'costo-promedio':
        return costoPromedio(rng, level);
      case 'costo-cable':
        return costoCable(rng, level);
      case 'ingreso-ganancia':
        return ingresoGanancia(rng, level);
      default:
        return distancia(rng, level);
    }
  },
});
