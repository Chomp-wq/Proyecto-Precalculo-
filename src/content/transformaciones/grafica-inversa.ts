/**
 * Gráfica, dominio y rango de la inversa: reflexión en y = x, intercambio de dominio y rango,
 * puntos correspondientes y reconocimiento de la gráfica de f⁻¹.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly, Frac, compile, evaluate } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Fn,
  type Piece,
  compose,
  evInt,
  inPieces,
  lin,
  piece,
  piecesEx,
  piecesTex,
  polyFn,
  pow,
  recipAff,
  sqrtAff,
} from './_transformaciones-b';

const VARIANTS = ['dominio-rango', 'puntos', 'elegir-grafica', 'lectura-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const paren = (n: number): string => (n < 0 ? `(${n})` : `${n}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: dominio y rango de la inversa                                  */
/* -------------------------------------------------------------------------- */

interface DRCase {
  fTex: string;
  /** Dominio de f dado en el enunciado (LaTeX), si no es implícito. */
  domStatement?: string;
  fEx: string;
  dom: Piece[];
  ran: Piece[];
  /** Pasos para hallar dominio y rango de f. */
  steps: SolutionStep[];
  hint: string;
}

/**
 * Comprueba numéricamente el dominio y el rango (autoverificación del generador).
 * `implicit`: el dominio lo da la propia fórmula; si no, el dominio es el del enunciado.
 */
function assertDR(fEx: string, dom: Piece[], ran: Piece[], implicit: boolean): void {
  const f = compile(fEx, ['x']);
  if (implicit) {
    for (let k = -80; k <= 80; k++) {
      const x = k / 2;
      if (Number.isFinite(f(x)) !== inPieces(dom, x)) throw new Error(`Dominio incorrecto: ${fEx} en x = ${x}`);
    }
  }
  const seen: number[] = [];
  const scan = (x: number): void => {
    if (!inPieces(dom, x)) return;
    const y = f(x);
    if (!Number.isFinite(y)) return;
    if (!inPieces(ran, y) && Math.abs(y) < 1e6) throw new Error(`Rango incorrecto: f(${x}) = ${y} no está en ${piecesEx(ran)} (${fEx})`);
    if (Math.abs(y) <= 9) seen.push(y);
  };
  for (let i = -20000; i <= 20000; i++) scan(i * 0.0005);
  for (let i = -2000; i <= 2000; i++) scan(i * 0.05);
  for (let i = -3000; i <= 3000; i++) scan(i * 0.5);
  seen.sort((p, q) => p - q);
  for (let y = -6; y <= 6; y += 0.5) {
    if (!inPieces(ran, y)) continue;
    if (!seen.some((v) => Math.abs(v - y) < 0.06)) {
      throw new Error(`Rango demasiado grande: ${fEx} no alcanza y = ${y} (${piecesEx(ran)})`);
    }
  }
}

function drLineal(rng: Rng): DRCase {
  const a = rng.pick([2, 3, -2, -3, 1, -1, 4]);
  const b = rng.int(-5, 5);
  const p = rng.int(-4, 1);
  const q = p + rng.int(3, 6);
  const f = lin(a, b);
  const fp = a * p + b;
  const fq = a * q + b;
  const lo = Math.min(fp, fq);
  const hi = Math.max(fp, fq);
  return {
    fTex: f.tex('x'),
    domStatement: r`${p} \leq x \leq ${q}`,
    fEx: f.ex('x'),
    dom: [piece(p, q, true, true)],
    ran: [piece(lo, hi, true, true)],
    steps: [
      step(r`El dominio de $f$ es el que indica el enunciado: $[${p}, ${q}]$.`),
      step(
        r`$f$ es una recta ${a > 0 ? 'creciente' : 'decreciente'}, así que sus valores extremos están en los extremos del dominio. Calcula $f(${p})$ y $f(${q})$.`,
        r`f(${p}) = ${f.tex(String(p))} = ${fp}, \qquad f(${q}) = ${f.tex(String(q))} = ${fq}`,
        { prompt: r`¿Cuál es el rango de $f$? (intervalo)`, answer: ans.interval(`[${lo}, ${hi}]`) },
      ),
    ],
    hint: r`En una recta con dominio restringido, el rango va del valor de $f$ en un extremo al valor en el otro.`,
  };
}

function drRaiz(rng: Rng, allowNeg: boolean): DRCase {
  const h = rng.int(-4, 5);
  const k = rng.int(-5, 5);
  const s = allowNeg && rng.bool(0.4) ? -1 : 1;
  const f = compose(lin(s, k), sqrtAff(1, -h));
  return {
    fTex: f.tex('x'),
    fEx: f.ex('x'),
    dom: [piece(h, Infinity, true, false)],
    ran: s === 1 ? [piece(k, Infinity, true, false)] : [piece(-Infinity, k, false, true)],
    steps: [
      step(
        r`El radicando debe ser mayor o igual que cero.`,
        r`x ${fmt.signed(-h)} \geq 0 \;\Rightarrow\; x \geq ${h}`,
      ),
      step(
        s === 1
          ? r`La raíz cuadrada toma valores $\geq 0$, así que $f(x) = \sqrt{x ${fmt.signed(-h)}} ${fmt.signed(k)} \geq ${k}$; y alcanza todos esos valores.`
          : r`La raíz cuadrada toma valores $\geq 0$; con el signo menos, $-\sqrt{x ${fmt.signed(-h)}} \leq 0$, así que $f(x) \leq ${k}$; y alcanza todos esos valores.`,
        s === 1 ? r`\text{Ran}(f) = [${k}, \infty)` : r`\text{Ran}(f) = (-\infty, ${k}]`,
        {
          prompt: r`¿Cuál es el rango de $f$? (intervalo)`,
          answer: ans.interval(s === 1 ? `[${k}, inf)` : `(-inf, ${k}]`),
        },
      ),
    ],
    hint: r`El dominio sale del radicando; el rango, de que la raíz es siempre $\geq 0$ (y del signo que la acompaña).`,
  };
}

function drParabolaRestr(rng: Rng): DRCase {
  const h = rng.int(-3, 4);
  const k = rng.int(-5, 5);
  const a = rng.pick([1, 1, -1, 2]);
  const right = rng.bool();
  const f = compose(compose(lin(a, k), pow(2)), lin(1, -h));
  const dom = right ? [piece(h, Infinity, true, false)] : [piece(-Infinity, h, false, true)];
  const ran = a > 0 ? [piece(k, Infinity, true, false)] : [piece(-Infinity, k, false, true)];
  return {
    fTex: f.tex('x'),
    domStatement: right ? r`x \geq ${h}` : r`x \leq ${h}`,
    fEx: f.ex('x'),
    dom,
    ran,
    steps: [
      step(r`El dominio es el que indica el enunciado: ${right ? r`$[${h}, \infty)$` : r`$(-\infty, ${h}]$`}.`),
      step(
        r`La gráfica es la mitad de una parábola con vértice $(${h}, ${k})$ que abre hacia ${a > 0 ? 'arriba' : 'abajo'}. ${a > 0 ? `Su valor mínimo es $${k}$` : `Su valor máximo es $${k}$`} (en el vértice) y la rama crece sin límite desde ahí.`,
        a > 0 ? r`\text{Ran}(f) = [${k}, \infty)` : r`\text{Ran}(f) = (-\infty, ${k}]`,
        {
          prompt: r`¿Cuál es el rango de $f$? (intervalo)`,
          answer: ans.interval(a > 0 ? `[${k}, inf)` : `(-inf, ${k}]`),
        },
      ),
    ],
    hint: r`El vértice $(h, k)$ de $a(x - h)^2 + k$ marca el extremo del rango; el signo de $a$ dice hacia dónde.`,
  };
}

function drRecip(rng: Rng): DRCase {
  const c = rng.pick([1, 2, 3, -1, -2]);
  const h = rng.intNZ(-4, 4);
  const k = rng.intNZ(-4, 4);
  const f = compose(lin(1, k), recipAff(c, 1, -h));
  return {
    fTex: f.tex('x'),
    fEx: f.ex('x'),
    dom: [piece(-Infinity, h), piece(h, Infinity)],
    ran: [piece(-Infinity, k), piece(k, Infinity)],
    steps: [
      step(
        r`El denominador no puede ser cero.`,
        r`x ${fmt.signed(-h)} \neq 0 \;\Rightarrow\; x \neq ${h}`,
      ),
      step(
        r`La fracción $\frac{${c}}{x ${fmt.signed(-h)}}$ nunca vale $0$ (su numerador es $${c}$) y toma todos los demás valores, así que $f(x) \neq ${k}$.`,
        r`\text{Ran}(f) = (-\infty, ${k}) \cup (${k}, \infty)`,
        {
          prompt: r`¿Cuál es el rango de $f$? (intervalo)`,
          answer: ans.interval(`(-inf, ${k}) U (${k}, inf)`),
        },
      ),
    ],
    hint: r`La fracción nunca es cero; entonces $f$ nunca toma el valor que se suma a ella.`,
  };
}

function drRaizAfin(rng: Rng): DRCase {
  const a = rng.pick([2, 3, 4]);
  const h = rng.int(-3, 4);
  const k = rng.int(-4, 4);
  const f = compose(lin(1, k), sqrtAff(a, -a * h));
  return {
    fTex: f.tex('x'),
    fEx: f.ex('x'),
    dom: [piece(h, Infinity, true, false)],
    ran: [piece(k, Infinity, true, false)],
    steps: [
      step(
        r`El radicando debe ser mayor o igual que cero.`,
        r`${fmt.linear(a, -a * h)} \geq 0 \;\Rightarrow\; x \geq ${h}`,
      ),
      step(
        r`La raíz cuadrada es siempre $\geq 0$ y alcanza todos esos valores; sumando $${k}$, $f(x) \geq ${k}$.`,
        r`\text{Ran}(f) = [${k}, \infty)`,
        { prompt: r`¿Cuál es el rango de $f$? (intervalo)`, answer: ans.interval(`[${k}, inf)`) },
      ),
    ],
    hint: r`Resuelve la desigualdad del radicando para el dominio; el rango empieza en el valor que se suma a la raíz.`,
  };
}

function drParabolaGral(rng: Rng): DRCase {
  const a = rng.pick([1, 1, -1, 2]);
  const h = rng.int(-3, 4);
  const k = rng.int(-6, 5);
  const right = rng.bool();
  const P = Poly.of(a, -2 * a * h, a * h * h + k);
  const f = polyFn(P);
  const dom = right ? [piece(h, Infinity, true, false)] : [piece(-Infinity, h, false, true)];
  const ran = a > 0 ? [piece(k, Infinity, true, false)] : [piece(-Infinity, k, false, true)];
  const vertexX = r`x = -\frac{b}{2a} = -\frac{${-2 * a * h}}{${2 * a}} = ${h}`;
  return {
    fTex: f.tex('x'),
    domStatement: right ? r`x \geq ${h}` : r`x \leq ${h}`,
    fEx: f.ex('x'),
    dom,
    ran,
    steps: [
      step(
        r`El dominio es el que indica el enunciado. Observa que $${h}$ es la coordenada $x$ del vértice: aquí está la mitad de la parábola donde $f$ es uno a uno.`,
        vertexX,
      ),
      step(
        r`Calcula la altura del vértice, $f(${h})$: es el extremo del rango.`,
        r`f(${h}) = ${f.tex(String(h))} = ${k}`,
        { prompt: r`¿Cuánto vale $f(${h})$?`, answer: ans.num(k) },
      ),
      step(
        r`La parábola abre hacia ${a > 0 ? 'arriba' : 'abajo'}, así que ${a > 0 ? 'el vértice es el mínimo y' : 'el vértice es el máximo y'} la rama continúa sin límite en esa dirección.`,
        a > 0 ? r`\text{Ran}(f) = [${k}, \infty)` : r`\text{Ran}(f) = (-\infty, ${k}]`,
      ),
    ],
    hint: r`Halla el vértice con $x = -\frac{b}{2a}$: su altura es el extremo del rango.`,
  };
}

function drProblem(rng: Rng, level: Level): Problem {
  const c =
    level === 1
      ? drLineal(rng)
      : level === 2
        ? rng.pick([() => drRaiz(rng, true), () => drParabolaRestr(rng), () => drRaiz(rng, false)])()
        : rng.pick([() => drRecip(rng), () => drRaizAfin(rng), () => drParabolaGral(rng), () => drParabolaGral(rng)])();
  assertDR(c.fEx, c.dom, c.ran, c.domStatement === undefined);
  const domI = piecesEx(c.ran); // dominio de f⁻¹ = rango de f
  const ranI = piecesEx(c.dom); // rango de f⁻¹ = dominio de f
  return {
    variant: 'dominio-rango',
    statement: r`La función $f(x) = ${c.fTex}${c.domStatement ? r`, \quad ${c.domStatement}` : ''}$ es uno a uno. Halla el dominio y el rango de su inversa $f^{-1}$. Escribe cada uno en notación de intervalos.`,
    answer: ans.multi([
      [r`Dominio de $f^{-1}$`, ans.interval(domI)],
      [r`Rango de $f^{-1}$`, ans.interval(ranI)],
    ]),
    seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
    hints: [
      r`El dominio de $f^{-1}$ es el rango de $f$, y el rango de $f^{-1}$ es el dominio de $f$.`,
      c.hint,
    ],
    solution: [
      ...c.steps,
      step(
        r`La inversa **intercambia** entradas y salidas: su dominio es el rango de $f$ y su rango es el dominio de $f$.`,
        r`\text{Dom}(f^{-1}) = \text{Ran}(f) = ${piecesTex(c.ran)}, \qquad \text{Ran}(f^{-1}) = \text{Dom}(f) = ${piecesTex(c.dom)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: puntos correspondientes                                        */
/* -------------------------------------------------------------------------- */

function puntosProblem(rng: Rng, level: Level): Problem {
  if (level === 1) {
    let a = 2;
    let b = 5;
    do {
      a = rng.intNZ(-6, 6);
      b = rng.intNZ(-6, 6);
    } while (a === b);
    if (rng.bool()) {
      return {
        variant: 'puntos',
        statement: r`El punto $${fmt.point(a, b)}$ está en la gráfica de una función uno a uno $f$. ¿Qué punto está en la gráfica de $f^{-1}$?`,
        answer: ans.tuple([b, a]),
        seconds: 30,
        hints: [r`La gráfica de $f^{-1}$ es el reflejo de la de $f$ en la recta $y = x$: en cada punto se intercambian las coordenadas.`],
        solution: [
          step(
            r`Que $${fmt.point(a, b)}$ esté en la gráfica de $f$ significa que $f(${a}) = ${b}$.`,
            r`f(${a}) = ${b}`,
          ),
          step(
            r`La inversa deshace a $f$: $f^{-1}(${b}) = ${a}$. Así que el punto correspondiente tiene las coordenadas **intercambiadas**.`,
            r`f^{-1}(${b}) = ${a} \;\Rightarrow\; ${fmt.point(b, a)}`,
          ),
        ],
      };
    }
    return {
      variant: 'puntos',
      statement: r`$f$ es una función uno a uno y $f(${a}) = ${b}$. Calcula $f^{-1}(${b})$.`,
      answer: ans.num(a),
      seconds: 25,
      hints: [r`Si $f$ lleva $${a}$ en $${b}$, la inversa lleva $${b}$ de vuelta a $${a}$.`],
      solution: [
        step(
          r`$f(${a}) = ${b}$ equivale a que el punto $${fmt.point(a, b)}$ esté en la gráfica de $f$.`,
        ),
        step(
          r`La inversa intercambia las coordenadas: el punto $${fmt.point(b, a)}$ está en la gráfica de $f^{-1}$, es decir, $f^{-1}(${b}) = ${a}$.`,
          r`f^{-1}(${b}) = ${a}`,
        ),
      ],
    };
  }

  if (level === 2) {
    // Marcar los puntos de f⁻¹ a partir de tres puntos de f.
    let a = 2;
    let b = 1;
    let xs: number[] = [0, 1, 2];
    for (let i = 0; i < 100; i++) {
      a = rng.pick([2, 3, -2, 1, -1]);
      b = rng.int(-4, 4);
      xs = rng.pickN([-2, -1, 0, 1, 2, 3], 3).sort((p, q) => p - q);
      if (xs.every((x) => Math.abs(a * x + b) <= 9 && a * x + b !== x)) break;
    }
    const f = lin(a, b);
    const pts: [number, number][] = xs.map((x) => [x, a * x + b]);
    const inv: [number, number][] = pts.map(([x, y]) => [y, x]);
    const win = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number] };
    const bg: GraphSpec = graph({
      x: win.x,
      y: win.y,
      equalAspect: true,
      fns: [{ expr: 'x', color: 'gris', dashed: true }],
      points: pts.map(([x, y]) => ({ x, y, color: 'azul' as const })),
      alt: `Plano con la recta punteada y igual a equis y tres puntos azules de la gráfica de f.`,
    });
    return {
      variant: 'puntos',
      statement: r`Sea $f(x) = ${f.tex('x')}$, que es uno a uno. Los puntos azules son los puntos de la gráfica de $f$ con $x = ${xs.join('$, $x = ')}$. Marca los tres puntos correspondientes de la gráfica de $f^{-1}$.`,
      answer: ans.plotPoints(inv, { ...win, background: bg }),
      seconds: 90,
      hints: [
        r`Cada punto $(x, y)$ de $f$ da el punto $(y, x)$ de $f^{-1}$: intercambia las coordenadas.`,
        r`Los puntos de $f^{-1}$ son los reflejos de los azules en la recta punteada $y = x$.`,
      ],
      solution: [
        step(
          r`Lee o calcula las coordenadas de los puntos de $f$: para cada $x$, $y = f(x)$.`,
          pts.map(([x, y]) => `f(${x}) = ${y}`).join(r`, \quad `),
          { prompt: r`¿Cuánto vale $f(${xs[0]})$?`, answer: ans.num(pts[0][1]) },
        ),
        step(
          r`Los puntos de la gráfica de $f$ son ${pts.map(([x, y]) => `$${fmt.point(x, y)}$`).join(', ')}.`,
        ),
        step(
          r`Intercambia las coordenadas de cada punto: así se obtienen los puntos de $f^{-1}$, que son los reflejos en $y = x$.`,
          inv.map(([x, y]) => fmt.point(x, y)).join(r`, \quad `),
        ),
      ],
    };
  }

  // Nivel 3: a partir de la fórmula.
  type K = 'cubo' | 'raiz' | 'recip' | 'parabola';
  const kind = rng.pick<K>(['cubo', 'raiz', 'recip', 'parabola']);
  let f: Fn = lin(2, 1);
  let a = 2;
  let fa = 5;
  let note = '';
  if (kind === 'cubo') {
    const c = rng.pick([1, 2, -1]);
    const d = rng.intNZ(-6, 6);
    f = polyFn(Poly.of(c, 0, 0, d));
    a = rng.pick([-2, -1, 1, 2, 3]);
    fa = c * a ** 3 + d;
  } else if (kind === 'raiz') {
    const h = rng.int(-4, 3);
    const k = rng.int(-4, 4);
    const rt = rng.int(1, 4);
    f = compose(lin(1, k), sqrtAff(1, -h));
    a = h + rt * rt;
    fa = rt + k;
    note = r`, \quad x \geq ${h}`;
  } else if (kind === 'recip') {
    const c = rng.pick([2, 3, 4, 6]);
    const h = rng.intNZ(-3, 3);
    const k = rng.intNZ(-3, 3);
    const dv = rng.pick([1, 2, -1, -2, 3, -3].filter((dd) => c % dd === 0));
    f = compose(lin(1, k), recipAff(c, 1, -h));
    a = h + dv;
    fa = c / dv + k;
  } else {
    const h = rng.int(-3, 3);
    const k = rng.int(-4, 3);
    const sgn = rng.bool() ? 1 : -1;
    f = compose(compose(lin(1, k), pow(2)), lin(1, -h));
    a = h + sgn * rng.int(1, 3);
    fa = (a - h) ** 2 + k;
    note = sgn > 0 ? r`, \quad x \geq ${h}` : r`, \quad x \leq ${h}`;
  }
  if (evInt(f, a) !== fa) throw new Error('Punto mal calculado');
  return {
    variant: 'puntos',
    statement: r`La función $f(x) = ${f.tex('x')}${note}$ es uno a uno. ¿Qué punto de la gráfica de $f^{-1}$ corresponde al punto de la gráfica de $f$ con $x = ${a}$?`,
    answer: ans.tuple([fa, a]),
    seconds: 70,
    hints: [
      r`Primero calcula $f(${a})$ para obtener el punto de $f$. Luego intercambia sus coordenadas.`,
      r`Si $(a, b)$ está en la gráfica de $f$, entonces $(b, a)$ está en la gráfica de $f^{-1}$.`,
    ],
    solution: [
      step(
        r`Calcula $f(${a})$ para obtener el punto de la gráfica de $f$.`,
        r`f(${a}) = ${f.tex(String(a))} = ${fa}`,
        { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.num(fa) },
      ),
      step(r`El punto de $f$ es $${fmt.point(a, fa)}$.`),
      step(
        r`La gráfica de $f^{-1}$ es el reflejo de la de $f$ en $y = x$: se intercambian las coordenadas.`,
        r`${fmt.point(a, fa)} \;\longrightarrow\; ${fmt.point(fa, a)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer la gráfica de la inversa                             */
/* -------------------------------------------------------------------------- */

interface Fam {
  f: Fn;
  name: string;
}

function famGraf(rng: Rng, level: Level): Fam {
  const kind = level === 1 ? 'lin' : rng.pick(['cubo', 'raiz', 'raiz-neg', 'cubo']);
  if (kind === 'lin') {
    const m = rng.pick([2, 3, 0.5, 1.5, -2]);
    const b = rng.pick([-2, -1, 1, 2]);
    return { f: lin(m, b), name: 'recta' };
  }
  const h = rng.int(-2, 2);
  const k = rng.pick([-2, -1, 1, 2]);
  if (kind === 'cubo') {
    return { f: compose(polyFn(Poly.of(Frac.of(1, 4), 0, 0, k)), lin(1, -h)), name: 'cúbica' };
  }
  const s = kind === 'raiz-neg' ? -1 : 1;
  return { f: compose(lin(s, k), sqrtAff(1, -h)), name: 'raíz' };
}

/** Rango de t donde (f(t), t) cae en la ventana [-6, 6]². */
function tRange(f: Fn): [number, number] | null {
  const fn = compile(f.ex('x'), ['x']);
  let lo = Infinity;
  let hi = -Infinity;
  for (let t = -6; t <= 6.0001; t += 0.01) {
    const y = fn(t);
    if (Number.isFinite(y) && Math.abs(y) <= 6) {
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
  }
  return lo < hi - 1 ? [Math.round(lo * 100) / 100, Math.round(hi * 100) / 100] : null;
}

/** ¿La función y = g(x) deja al menos un tramo visible de la ventana [-6, 6]²? */
function visible(g: (x: number) => number): boolean {
  let n = 0;
  for (let x = -6; x <= 6; x += 0.05) {
    const y = g(x);
    if (Number.isFinite(y) && Math.abs(y) <= 6) n++;
  }
  return n >= 30;
}

function winGraph(spec: Omit<GraphSpec, 'type' | 'x' | 'y'>): GraphSpec {
  return graph({ x: [-6, 6], y: [-6, 6], equalAspect: true, ...spec });
}

function elegirProblem(rng: Rng, level: Level): Problem {
  let fam: Fam = famGraf(rng, level);
  let range: [number, number] | null = null;
  let cands: { id: string; fns?: string; param?: boolean }[] = [];
  for (let i = 0; i < 100; i++) {
    fam = famGraf(rng, level);
    range = tRange(fam.f);
    if (!range) continue;
    const f = fam.f;
    const neg = compile(`-(${f.ex('x')})`, ['x']);
    const flip = compile(f.ex('-x'), ['x']);
    const rot = compile(`-(${f.ex('-x')})`, ['x']);
    if (!visible(neg) || !visible(flip) || !visible(rot)) continue;
    cands = [
      { id: 'inv', param: true },
      { id: 'neg', fns: `-(${f.ex('x')})` },
      { id: 'flip', fns: f.ex('-x') },
      { id: 'rot', fns: `-(${f.ex('-x')})` },
    ];
    break;
  }
  if (!range) throw new Error('No se encontró una función para elegir-grafica');
  const f = fam.f;
  const fCurve = { expr: f.ex('x'), color: 'azul' as const };
  const diag = { expr: 'x', color: 'gris' as const, dashed: true };
  const [t0, t1] = range;
  const options: ChoiceOption[] = cands.map((c) => ({
    figure: winGraph(
      c.param
        ? {
            fns: [fCurve, diag],
            parametric: [{ x: f.ex('t'), y: 't', t: [t0, t1], color: 'verde' }],
            alt: `Gráfica con la curva azul de f, la recta punteada y igual a equis y una curva verde candidata a la inversa.`,
          }
        : {
            fns: [fCurve, diag, { expr: c.fns!, color: 'verde' }],
            alt: `Gráfica con la curva azul de f, la recta punteada y igual a equis y una curva verde candidata a la inversa.`,
          },
    ),
  }));

  // Un punto de f con coordenadas enteras para la solución.
  let a0 = 0;
  let b0 = 0;
  for (const cand of [0, 1, -1, 2, -2, 3, -3, 4, 5, -4, -5]) {
    const v = evaluate(f.ex('x'), { x: cand });
    if (Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9 && Math.abs(v) <= 5 && Math.round(v) !== cand) {
      a0 = cand;
      b0 = Math.round(v);
      break;
    }
  }
  const hasPoint = evInt(f, a0) === b0 && a0 !== b0;
  const solFig = winGraph({
    fns: [fCurve, diag],
    parametric: [{ x: f.ex('t'), y: 't', t: [t0, t1], color: 'verde' }],
    points: hasPoint
      ? [
          { x: a0, y: b0, color: 'rojo', label: fmt.point(a0, b0) },
          { x: b0, y: a0, color: 'rojo', label: fmt.point(b0, a0) },
        ]
      : [],
    alt: `Curva azul de f, su reflejo verde respecto a la recta punteada y igual a equis, y dos puntos rojos simétricos.`,
  });

  return {
    variant: 'elegir-grafica',
    statement: r`La figura muestra la gráfica de una función uno a uno $f$ (en azul) y la recta $y = x$ (punteada). ¿Cuál de las opciones muestra, en verde, la gráfica de $f^{-1}$?`,
    figure: winGraph({
      fns: [fCurve, diag],
      alt: `Curva azul de una función creciente o decreciente y la recta punteada y igual a equis.`,
    }),
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`La gráfica de $f^{-1}$ es el reflejo de la de $f$ en la recta punteada $y = x$: si doblas la hoja por esa recta, una curva cae sobre la otra.`,
      r`Descarta las que son reflejos en un eje ($x$ o $y$) o giros de $180^\circ$: esas no intercambian las coordenadas.`,
    ],
    solution: [
      step(
        r`La inversa **intercambia** las coordenadas: si $(a, b)$ está en $f$, entonces $(b, a)$ está en $f^{-1}$. Geométricamente, es un reflejo en la recta $y = x$.`,
      ),
      step(
        hasPoint
          ? r`Por ejemplo, $${fmt.point(a0, b0)}$ está en la gráfica azul de $f$; su punto correspondiente, $${fmt.point(b0, a0)}$, debe estar en la gráfica de $f^{-1}$.`
          : r`Elige un punto de $f$ y refléjalo en la recta punteada: el reflejo debe estar en la gráfica de $f^{-1}$.`,
        undefined,
        hasPoint ? { prompt: r`¿Qué punto corresponde a $${fmt.point(a0, b0)}$ en la gráfica de $f^{-1}$?`, answer: ans.tuple([b0, a0]) } : undefined,
        solFig,
      ),
      step(
        r`Las otras tres opciones son reflejos de $f$ en el eje $x$, en el eje $y$ o en el origen (giro de $180^\circ$): no son simétricas de $f$ respecto a $y = x$. La correcta es la curva verde simétrica a la azul respecto a la recta punteada.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer f⁻¹ en la gráfica de f                                    */
/* -------------------------------------------------------------------------- */

function lecturaProblem(rng: Rng, level: Level): Problem {
  let fns: GraphSpec['fns'] = [];
  let a = 0;
  let k = 0;
  let extra: Partial<GraphSpec> = {};
  let fCurve = '';

  if (level === 1) {
    for (let i = 0; i < 100; i++) {
      const m = rng.pick([1, 2, -1, -2, 3]);
      const b = rng.int(-4, 4);
      a = rng.int(-4, 4);
      k = m * a + b;
      fCurve = `${paren(m)}*x+${paren(b)}`;
      if (Math.abs(k) <= 6 && a !== k && Math.abs(a) <= 5) break;
    }
    fns = [{ expr: fCurve, color: 'azul' }];
  } else if (level === 2) {
    if (rng.bool()) {
      const h = rng.int(-6, -2);
      const k0 = rng.int(-4, 3);
      const rt = rng.int(1, 3);
      a = h + rt * rt;
      k = k0 + rt;
      fCurve = `sqrt(x-${paren(h)})+${paren(k0)}`;
      fns = [{ expr: fCurve, color: 'azul' }];
    } else {
      const h = rng.int(-5, 0);
      const k0 = rng.int(-6, -2);
      const rt = rng.int(1, 3);
      a = h + rt;
      k = k0 + rt * rt;
      fCurve = `(x-${paren(h)})^2+${paren(k0)}`;
      fns = [{ expr: fCurve, color: 'azul', domain: [h, h + 6] }];
    }
  } else {
    for (let i = 0; i < 200; i++) {
      const c = rng.pick([2, 3, 4, 6]);
      const h = rng.intNZ(-3, 3);
      const k0 = rng.intNZ(-3, 3);
      const dv = rng.pick([1, 2, -1, -2, 3, -3, 6, -6].filter((dd) => c % dd === 0));
      a = h + dv;
      k = c / dv + k0;
      fCurve = `(${c})/(x-${paren(h)})+${paren(k0)}`;
      extra = {
        vlines: [{ at: h, color: 'gris', dashed: true }],
        hlines: [{ at: k0, color: 'gris', dashed: true }],
      };
      if (Math.abs(a) <= 7 && Math.abs(k) <= 6 && a !== k) break;
    }
    fns = [{ expr: fCurve, color: 'azul' }];
  }
  const base: GraphSpec = graph({
    x: [-8, 8],
    y: [-8, 8],
    equalAspect: true,
    fns,
    ...extra,
    alt: `Gráfica azul de una función uno a uno en un plano con cuadrícula, de menos ocho a ocho en los dos ejes.`,
  });
  const sol: GraphSpec = graph({
    x: [-8, 8],
    y: [-8, 8],
    equalAspect: true,
    fns,
    ...extra,
    hlines: [...(extra.hlines ?? []), { at: k, color: 'rojo', dashed: true }],
    points: [{ x: a, y: k, color: 'rojo', label: fmt.point(a, k) }],
    alt: `La misma gráfica con una recta horizontal punteada roja a altura ${k} que corta la curva en un punto rojo.`,
  });
  return {
    variant: 'lectura-grafica',
    statement: r`La gráfica muestra una función uno a uno $f$. Usa la gráfica para hallar $f^{-1}(${k})$.`,
    figure: base,
    answer: ans.num(a),
    seconds: 40,
    hints: [
      r`$f^{-1}(${k})$ es el valor de $x$ para el cual $f(x) = ${k}$.`,
      r`Ubica $y = ${k}$ en el eje vertical, muévete en horizontal hasta la curva y baja al eje $x$.`,
    ],
    solution: [
      step(r`$f^{-1}(${k}) = x$ significa que $f(x) = ${k}$: hay que buscar el punto de la gráfica cuya altura es $${k}$.`),
      step(
        r`Traza una recta horizontal a la altura $y = ${k}$. Corta la curva en un solo punto (la función es uno a uno). Lee su coordenada $x$.`,
        r`f(${a}) = ${k}`,
        { prompt: r`¿Cuál es la coordenada $y$ del punto que buscas?`, answer: ans.num(k) },
        sol,
      ),
      step(r`Entonces $f^{-1}(${k}) = ${a}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/grafica-inversa',

  lesson: {
    intro: r`La gráfica de $f^{-1}$ es el **reflejo** de la gráfica de $f$ en la recta $y = x$: cada punto $(a, b)$ de $f$ se convierte en $(b, a)$. Por eso las entradas y las salidas intercambian su papel: el dominio de $f^{-1}$ es el rango de $f$, y el rango de $f^{-1}$ es el dominio de $f$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $f(x) = \sqrt{x - 1}$ y la curva \verde{verde} es su inversa, $f^{-1}(x) = x^2 + 1$ (solo para $x \geq 0$). Están dibujadas una frente a la otra respecto a la recta punteada $y = x$. Los puntos \rojo{rojos} lo muestran: $(2, 1)$ está en $f$ y $(1, 2)$ en $f^{-1}$.

La tabla de abajo guarda lo más importante: el dominio de $f$ y el rango de $f$ se **intercambian** para la inversa. El dominio de $f$, \azul{$[1, \infty)$}, pasa a ser el rango de $f^{-1}$; y el rango de $f$, \naranja{$[0, \infty)$}, pasa a ser el dominio de $f^{-1}$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 6],
            equalAspect: true,
            fns: [
              { expr: 'sqrt(x-1)', color: 'azul', label: r`f` },
              { expr: 'x^2+1', color: 'verde', domain: [0, 2.3], label: r`f^{-1}` },
              { expr: 'x', color: 'gris', dashed: true, label: r`y = x` },
            ],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`(2, 1)` },
              { x: 1, y: 2, color: 'rojo', label: r`(1, 2)` },
            ],
            alt: `Curva azul, la raíz cuadrada de equis menos uno, que empieza en uno coma cero; curva verde, la rama derecha de la parábola equis al cuadrado más uno, que empieza en cero coma uno; y la recta punteada y igual a equis. Los puntos rojos dos coma uno y uno coma dos son simétricos respecto a la recta.`,
          }),
          caption: r`\azul{$f$} y \verde{$f^{-1}$} son reflejos respecto a $y = x$: $(2, 1) \leftrightarrow (1, 2)$.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Dominio`, r`Rango`],
            rows: [
              [r`$f(x) = \sqrt{x - 1}$`, r`$\azul{[1, \infty)}$`, r`$\naranja{[0, \infty)}$`],
              [r`$f^{-1}(x) = x^2 + 1$`, r`$\naranja{[0, \infty)}$`, r`$\azul{[1, \infty)}$`],
            ],
            alt: `Tabla con dos filas. Para f, el dominio es de uno a infinito y el rango de cero a infinito. Para la inversa, el dominio es de cero a infinito y el rango de uno a infinito: se intercambian.`,
          }),
          caption: r`El dominio \azul{$[1, \infty)$} de $f$ es el rango de $f^{-1}$; el rango \naranja{$[0, \infty)$} de $f$ es el dominio de $f^{-1}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que doblas una hoja por la diagonal, la recta ye igual a equis. La gráfica de una función y la de su inversa caen exactamente una sobre la otra. Son un reflejo. ' +
        'Eso pasa porque la inversa intercambia entradas y salidas. Si el punto dos coma cinco está en la gráfica de efe, entonces el punto cinco coma dos está en la gráfica de la inversa. Se intercambian las coordenadas. ' +
        'Y lo mismo ocurre con el dominio y el rango. El dominio de la inversa es el rango de efe. Y el rango de la inversa es el dominio de efe. ' +
        'Por ejemplo, si efe es la raíz cuadrada de equis menos uno, solo acepta números mayores o iguales que uno y solo produce números mayores o iguales que cero. ' +
        'Su inversa acepta números mayores o iguales que cero y produce números mayores o iguales que uno. Entradas y salidas, intercambiadas. ' +
        'Para recordarlo: la inversa mira la película al revés; lo que antes salía, ahora entra.',
      mnemonic: 'Dominio y rango se intercambian; las coordenadas se intercambian; la gráfica se refleja en ye igual a equis.',
      selfTalk: 'Explica en voz alta por qué el dominio de la inversa es el rango de la función original, usando un punto concreto de la gráfica.',
    },

    reading: {
      text: r`**Propiedades.** Sea $f$ una función uno a uno con inversa $f^{-1}$.

1. $(a, b)$ está en la gráfica de $f$ si y solo si $(b, a)$ está en la gráfica de $f^{-1}$.
2. La gráfica de $f^{-1}$ es la reflexión de la gráfica de $f$ en la recta $y = x$.
3. $\text{Dom}(f^{-1}) = \text{Ran}(f)$ y $\text{Ran}(f^{-1}) = \text{Dom}(f)$.

**Procedimiento para hallar dominio y rango de $f^{-1}$ sin calcular la fórmula.**

1. Halla el dominio de $f$ (restricciones del radicando, del denominador y las que dé el enunciado).
2. Halla el rango de $f$: con una gráfica o un bosquejo, con el vértice (si es una parábola) o con las asíntotas y el signo (si es racional).
3. Intercambia: el rango de $f$ es el dominio de $f^{-1}$, y el dominio de $f$ es el rango de $f^{-1}$.

**Para trazar la gráfica de $f^{-1}$.** Marca varios puntos $(a, b)$ de $f$, intercámbialos a $(b, a)$ y únelos; o refleja la curva en la recta $y = x$.

**Notas.**

- Si $f(x) = \sqrt{x - 1}$, entonces $\text{Dom}(f) = [1, \infty)$ y $\text{Ran}(f) = [0, \infty)$; por eso $f^{-1}(x) = x^2 + 1$ solo se considera para $x \geq 0$ (aunque la fórmula $x^2 + 1$ admite cualquier real).
- Las asíntotas también se intercambian: una asíntota vertical $x = h$ de $f$ se vuelve una asíntota horizontal $y = h$ de $f^{-1}$.
- Los reflejos en el eje $x$ o en el eje $y$ no dan la inversa.`,
      terms: [
        { term: 'Reflexión en $y = x$', def: r`Transformación que intercambia las coordenadas de cada punto: $(a, b) \mapsto (b, a)$.` },
        { term: 'Dominio de la inversa', def: r`El conjunto de salidas de $f$, es decir, el rango de $f$.` },
        { term: 'Rango de la inversa', def: r`El conjunto de entradas de $f$, es decir, el dominio de $f$.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva azul es $f(x) = \sqrt{x - h} + k$ y la verde es su inversa (solo la rama que le corresponde). Mueve $h$ y $k$. **Predice** antes de mover: si aumentas $k$, ¿qué le pasa al inicio de la curva verde? Luego: 1) escribe, para $h = 2$ y $k = 1$, el dominio y el rango de $f$ y de $f^{-1}$, y compáralos con las lecturas; 2) busca valores de $h$ y $k$ para los que el punto de partida de $f$ y el de $f^{-1}$ queden sobre la recta punteada; 3) fíjate en los puntos rojos $(h + 1, k + 1)$ y $(k + 1, h + 1)$: ¿qué relación tienen con la recta $y = x$?`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -3, max: 3, step: 1, value: 1 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          fns: [
            { expr: 'sqrt(x-h)+k', color: 'azul', label: r`f` },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          parametric: [{ x: 'k+t', y: 'h+t^2', t: [0, 8], color: 'verde', label: r`f^{-1}` }],
          points: [
            { x: 'h+1', y: 'k+1', color: 'rojo' },
            { x: 'k+1', y: 'h+1', color: 'rojo' },
          ],
          alt: `Curva azul, la raíz cuadrada de equis menos h más k; curva verde, su inversa; y la recta punteada y igual a equis. Los dos puntos rojos son simétricos respecto a la recta punteada.`,
        }),
        readouts: [
          { label: r`Inicio del dominio de $f$ ($x \geq h$): $h$`, expr: 'h', decimals: 0 },
          { label: r`Inicio del dominio de $f^{-1}$ (rango de $f$, $y \geq k$): $k$`, expr: 'k', decimals: 0 },
        ],
        prompt: r`El dominio de \azul{$f$} empieza en $h$ y su rango en $k$; el dominio de \verde{$f^{-1}$} empieza en $k$ y su rango en $h$.`,
      },
    },

    formulas: [
      r`\text{Dom}(f^{-1}) = \text{Ran}(f), \qquad \text{Ran}(f^{-1}) = \text{Dom}(f)`,
      r`(a, b) \in f \iff (b, a) \in f^{-1}`,
      r`\text{La gráfica de } f^{-1} \text{ es el reflejo de la de } f \text{ en } y = x`,
    ],

    mistakes: [
      {
        wrong: r`«$f(x) = \sqrt{x - 1}$ tiene dominio $[1, \infty)$, así que $f^{-1}$ también».`,
        right: r`$\text{Dom}(f^{-1}) = \text{Ran}(f) = [0, \infty)$.`,
        why: r`El dominio de $f^{-1}$ es el **rango** de $f$, no su dominio. Las entradas de la inversa son las salidas de $f$.`,
      },
      {
        wrong: r`«El punto $(2, 5)$ está en $f$, así que $(2, -5)$ está en $f^{-1}$».`,
        right: r`El punto $(5, 2)$ está en $f^{-1}$.`,
        why: r`Cambiar el signo es un reflejo en el eje $x$. La inversa intercambia las coordenadas: es un reflejo en $y = x$.`,
      },
      {
        wrong: r`«La inversa de $f(x) = \sqrt{x - 1}$ es $x^2 + 1$, para todo $x$ real».`,
        right: r`$f^{-1}(x) = x^2 + 1$ solo para $x \geq 0$.`,
        why: r`La inversa hereda como dominio el rango de $f$, que es $[0, \infty)$. La fórmula $x^2 + 1$ sola dibujaría ambas ramas de la parábola.`,
      },
    ],

    realWorld: r`Cuando una gráfica convierte una unidad en otra (por ejemplo, litros a kilómetros recorridos), su inversa convierte de regreso: se lee la misma gráfica «al revés», intercambiando los ejes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'puntos':
        return puntosProblem(rng, level);
      case 'elegir-grafica':
        return elegirProblem(rng, level);
      case 'lectura-grafica':
        return lecturaProblem(rng, level);
      default:
        return drProblem(rng, level);
    }
  },
});
