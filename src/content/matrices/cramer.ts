/**
 * Regla de Cramer y áreas de triángulos con determinantes.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type FM,
  type Cell,
  pm,
  vm,
  toF,
  detF,
  detExpr,
  det2Tex,
  expandRow1Tex,
  expansionTex,
  lineEntries,
  joinTerms,
  term,
  sysTex,
  eqLine,
} from './_matrices-b';

const VARIANTS = ['sistema-2x2', 'sistema-3x3', 'area-triangulo', 'colineales'] as const;
type Variant = (typeof VARIANTS)[number];

const VARS = ['x', 'y', 'z'];

/* -------------------------------------------------------------------------- */
/*  Sistemas: generación                                                       */
/* -------------------------------------------------------------------------- */

interface System {
  A: FM;
  b: Frac[];
  sol: Frac[];
  D: Frac;
}

/** Matriz A con la columna j reemplazada por b. */
function replaceCol(A: FM, b: Frac[], j: number): FM {
  return A.map((row, i) => row.map((v, k) => (k === j ? b[i]! : v)));
}

function genSystem(rng: Rng, n: 2 | 3, level: Level): System {
  let last: System | null = null;
  for (let t = 0; t < 3000; t++) {
    const coefLim = n === 2 ? (level === 1 ? 4 : level === 2 ? 5 : 6) : 3;
    let A: FM;
    if (n === 2) {
      const lo = level === 1 ? 1 : -coefLim;
      A = toF(Array.from({ length: 2 }, () => Array.from({ length: 2 }, () => rng.intNZ(lo, coefLim))));
      if (level === 1) A = toF(Array.from({ length: 2 }, () => Array.from({ length: 2 }, () => rng.int(1, coefLim))));
    } else {
      A = toF(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => rng.int(-coefLim, coefLim))));
      if (A.flat().filter((v) => !v.isZero()).length < 6) continue;
    }
    const D = detF(A);
    if (D.isZero() || D.abs().cmp(n === 2 ? 14 : 12) > 0) continue;
    let b: Frac[];
    let sol: Frac[];
    if (level === 3) {
      b = Array.from({ length: n }, () => Frac.of(rng.intNZ(-9, 9)));
      const Dis = Array.from({ length: n }, (_, j) => detF(replaceCol(A, b, j)));
      sol = Dis.map((d) => d.div(D));
      if (sol.every((s) => s.isInt())) continue;
      if (sol.some((s) => s.isZero())) continue;
    } else {
      sol = Array.from({ length: n }, () => Frac.of(level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5)));
      b = A.map((row) => row.reduce((acc, v, k) => acc.add(v.mul(sol[k]!)), Frac.of(0)));
      if (b.some((v) => v.isZero())) continue;
    }
    last = { A, b, sol, D };
    // Las constantes no deben ser enormes.
    if (b.some((v) => v.abs().cmp(40) > 0)) continue;
    return last;
  }
  return last!;
}

/** Determinante con su desarrollo: `vmatrix = cálculo = valor`. */
function detCalc(m: FM): string {
  const v = detF(m);
  return m.length === 2
    ? r`${vm(m)} = ${det2Tex(m)} = ${fmt.num(v)}`
    : r`${vm(m)} = ${expandRow1Tex(m)} = ${fmt.num(v)}`;
}

function coefColors(n: number): string[] {
  return n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
}

function systemSteps(S: System): SolutionStep[] {
  const n = S.A.length;
  const vars = VARS.slice(0, n);
  const steps: SolutionStep[] = [
    step(
      r`Escribe la matriz de coeficientes $A$ (las columnas son los coeficientes de ${fmtList(vars)}) y calcula su determinante $D = \det A$. Debe ser distinto de $0$ para poder usar la regla.`,
      r`D = ${detCalc(S.A)}`,
      { prompt: r`¿Cuánto vale $D$, el determinante de la matriz de coeficientes?`, answer: ans.num(S.D.toNumber()) },
    ),
  ];
  for (let j = 0; j < n; j++) {
    const Aj = replaceCol(S.A, S.b, j);
    const Dj = detF(Aj);
    const v = vars[j]!;
    steps.push(
      step(
        r`Para $D_{${v}}$ reemplaza la columna de $${v}$ por la columna de constantes y calcula el determinante.`,
        r`D_{${v}} = ${detCalc(Aj)}`,
        j === 0
          ? { prompt: r`¿Cuánto vale $D_{${v}}$?`, answer: ans.num(Dj.toNumber()) }
          : undefined,
      ),
    );
  }
  const quotients = S.sol.map((s, j) => {
    const Dj = detF(replaceCol(S.A, S.b, j));
    const raw = r`\frac{${fmt.num(Dj)}}{${fmt.num(S.D)}}`;
    const same = S.sol[j]!.isInt() ? `${S.sol[j]!.toNumber()}` : fmt.num(s);
    // Con D = 1 la división no aporta nada (y \frac{…}{1} se ve raro): se escribe el valor directo.
    return S.D.equals(1) ? `${vars[j]!} = ${same}` : `${vars[j]!} = ${raw} = ${same}`;
  });
  steps.push(
    step(
      r`Divide cada determinante entre $D$: $${vars.length === 2 ? 'x = D_x / D$ y $y = D_y / D' : 'x = D_x / D$, $y = D_y / D$ y $z = D_z / D'}$.`,
      r`\begin{aligned} ${quotients.map((q) => q.replace('=', '&=')).join(r` \\ `)} \end{aligned}`,
    ),
  );
  return steps;
}

function fmtList(vars: string[]): string {
  return fmt.list(vars.map((v) => `$${v}$`));
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: sistemas                                                  */
/* -------------------------------------------------------------------------- */

function sistema(rng: Rng, level: Level, n: 2 | 3): Problem {
  const S = genSystem(rng, n, level);
  const vars = VARS.slice(0, n);
  const lines = S.A.map((row, i) => eqLine(row, vars, S.b[i]!));
  const frac = level === 3;
  return {
    variant: n === 2 ? 'sistema-2x2' : 'sistema-3x3',
    statement: r`Resuelve el sistema con la regla de Cramer. ${frac ? r`Escribe cada valor como entero o como fracción simplificada.` : ''}

$$${sysTex(lines)}$$`,
    answer: ans.tuple(S.sol, { vars }),
    seconds: n === 2 ? (frac ? 150 : 100) : 300,
    hints: [
      r`Calcula $D$ con los coeficientes de las incógnitas. Para cada $D_{v}$, cambia la columna de esa incógnita por la columna de constantes (el lado derecho).`,
      r`Cada incógnita es el cociente de su determinante entre $D$. Si te sale un cociente que se puede simplificar, simplifícalo.`,
    ],
    solution: systemSteps(S),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: área de un triángulo                                           */
/* -------------------------------------------------------------------------- */

function areaTriangulo(rng: Rng, level: Level): Problem {
  const lim = level === 1 ? 6 : level === 2 ? 7 : 9;
  const lo = level === 1 ? 0 : -lim;
  let P: number[][] = [[0, 0], [4, 1], [1, 3]];
  let m: FM = toF([[0, 0, 1], [4, 1, 1], [1, 3, 1]]);
  for (let t = 0; t < 500; t++) {
    P = Array.from({ length: 3 }, () => [rng.int(lo, lim), rng.int(lo, lim)]);
    m = toF(P.map(([x, y]) => [x!, y!, 1]));
    const D = detF(m);
    if (D.isZero()) continue;
    if (level === 1 && D.sign() < 0) continue;
    if (level >= 2 && D.sign() > 0 && rng.bool(0.6)) continue; // casi siempre sentido horario, para usar el valor absoluto
    break;
  }
  const D = detF(m);
  const area = D.abs().div(2);
  const [[x1, y1], [x2, y2], [x3, y3]] = P as [number[], number[], number[]];
  const exp = expansionTex(m, { kind: 'col', idx: 2 });
  const xs = P.map((p) => p[0]!);
  const ys = P.map((p) => p[1]!);
  const win = (v: number[]): [number, number] => [Math.min(...v, 0) - 1, Math.max(...v, 0) + 1];
  const names = ['A', 'B', 'C'];
  const coords = P.map(([x, y]) => fmt.point(x!, y!));

  return {
    variant: 'area-triangulo',
    statement: r`Calcula el área del triángulo cuyos vértices son $A${coords[0]}$, $B${coords[1]}$ y $C${coords[2]}$ usando un determinante. Escribe el resultado como entero o como decimal exacto.`,
    figure:
      level <= 2
        ? graph({
            x: win(xs),
            y: win(ys),
            equalAspect: true,
            segments: [
              { from: [x1!, y1!], to: [x2!, y2!], color: 'azul' },
              { from: [x2!, y2!], to: [x3!, y3!], color: 'azul' },
              { from: [x3!, y3!], to: [x1!, y1!], color: 'azul' },
            ],
            points: P.map(([x, y], i) => ({ x: x!, y: y!, color: 'rojo' as const, label: names[i]! })),
            alt: `Un triángulo azul con vértices rojos rotulados A, B y C en las coordenadas indicadas en el enunciado.`,
          })
        : undefined,
    answer: ans.num(area.toNumber()),
    oracle: { kind: 'value', expr: `abs(${detExpr(m)})/2`, at: {} },
    seconds: 120,
    hints: [
      r`El área es $\frac{1}{2}$ del valor absoluto del determinante de la matriz $3 \times 3$ cuyas filas son $(x_i,\ y_i,\ 1)$.`,
      r`Desarrolla el determinante por la tercera columna (todos son unos): solo tendrás que calcular tres determinantes $2 \times 2$. Al final, toma el valor absoluto: el área nunca es negativa.`,
    ],
    solution: [
      step(
        r`El área de un triángulo con vértices $(x_1, y_1)$, $(x_2, y_2)$ y $(x_3, y_3)$ es la mitad del valor absoluto de un determinante $3 \times 3$ cuyas filas son las coordenadas de cada vértice seguidas de un $1$.`,
        r`\text{Área} = \frac{1}{2}\left|\, ${vm(m)} \,\right|`,
      ),
      step(
        r`Desarrolla el determinante por la tercera columna: como son unos, cada cofactor se multiplica por $1$ y solo cambia el signo del tablero ($+$, $-$, $+$).`,
        r`D = ${exp.withMinors}`,
      ),
      step(
        r`Calcula cada determinante $2 \times 2$ y suma.`,
        r`D = ${exp.withValues} = ${fmt.num(D)}`,
        { prompt: r`¿Cuánto vale el determinante $D$ (con su signo)?`, answer: ans.num(D.toNumber()) },
      ),
      step(
        D.sign() < 0
          ? r`El determinante es negativo (los vértices están en sentido horario), pero el área no puede ser negativa: toma el valor absoluto y divide entre $2$.`
          : r`Toma el valor absoluto (aquí ya es positivo) y divide entre $2$.`,
        r`\text{Área} = \frac{|${fmt.num(D)}|}{2} = ${fmt.num(area)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: puntos colineales                                              */
/* -------------------------------------------------------------------------- */

function colineales(rng: Rng, level: Level): Problem {
  // Recta de pendiente p/q; tres puntos con x = x0 + q·t (así las y son enteras).
  let p = 1;
  let q = 1;
  for (let t = 0; t < 100; t++) {
    q = level === 3 ? rng.pick([2, 3]) : 1;
    p = rng.intNZ(level === 1 ? -3 : -5, level === 1 ? 3 : 5);
    if (Math.abs(p) === q) continue;
    if (gcd(Math.abs(p), q) !== 1) continue;
    break;
  }
  const x0 = rng.int(-4, 3);
  const y0 = rng.int(-5, 5);
  let ts = [0, 1, 2];
  for (let t = 0; t < 100; t++) {
    ts = rng.distinctInts(3, -3, 3);
    break;
  }
  const pts = ts.map((tt) => [x0 + q * tt, y0 + p * tt]);
  const [[x1, y1], [x2, y2], [x3, k]] = pts as [number[], number[], number[]];
  const cells: Cell[][] = [[x1!, y1!, 1], [x2!, y2!, 1], [x3!, 'k', 1]];
  const detWith = (val: number): Frac => detF(toF([[x1!, y1!, 1], [x2!, y2!, 1], [x3!, val, 1]]));
  const r0 = detWith(0);
  const c0 = detWith(1).sub(r0);
  const M = toF([[x1!, y1!, 1], [x2!, y2!, 1], [x3!, 0, 1]]);
  const es = lineEntries(M, { kind: 'row', idx: 2 });
  const parts = es.map((e) =>
    e.j === 1 ? term(e.s, `k \\cdot ${vm(e.minor)}`) : term(e.coef, vm(e.minor)),
  );

  return {
    variant: 'colineales',
    statement: r`Halla el valor de $k$ para que los puntos $${fmt.point(x1!, y1!)}$, $${fmt.point(x2!, y2!)}$ y $(${x3}, k)$ estén sobre una misma recta.`,
    answer: ans.num(k!),
    oracle: { kind: 'roots', lhs: detExpr(cells), rhs: '0', var: 'k' },
    seconds: 150,
    hints: [
      r`Tres puntos están sobre una misma recta exactamente cuando el triángulo que forman tiene área $0$, es decir, cuando el determinante de las filas $(x_i,\ y_i,\ 1)$ vale $0$.`,
      r`Desarrolla ese determinante por la tercera fila, que es la que contiene a $k$: te queda una ecuación lineal en $k$.`,
    ],
    solution: [
      step(
        r`Tres puntos son colineales cuando el área del triángulo que forman es $0$; es decir, cuando el determinante con filas $(x_i,\ y_i,\ 1)$ vale $0$.`,
        r`${vm(cells)} = 0`,
      ),
      step(
        r`Desarrolla por la tercera fila (la que tiene a $k$) con el patrón de signos $+,\,-,\,+$. Los menores de esa fila no contienen a $k$.`,
        r`${joinTerms(parts)} = 0`,
      ),
      step(
        r`Calcula cada determinante $2 \times 2$ y simplifica: queda una ecuación lineal en $k$.`,
        r`${fmt.linear(c0, r0, 'k')} = 0`,
        { prompt: r`Al desarrollar $${vm(cells)} = 0$ queda una ecuación lineal en $k$. ¿Qué número multiplica a $k$?`, answer: ans.num(c0.toNumber()) },
      ),
      step(
        r`Despeja $k$.`,
        r`${fmt.coef(c0, 'k')} = ${fmt.num(r0.neg())} \;\Rightarrow\; k = ${k}`,
      ),
    ],
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/cramer',

  lesson: {
    intro: r`La **regla de Cramer** resuelve un sistema de ecuaciones lineales usando solo determinantes: cada incógnita es un cociente de dos determinantes. Funciona cuando el sistema tiene tantas ecuaciones como incógnitas y el determinante de los coeficientes no es cero. Los mismos determinantes sirven para calcular el área de un triángulo a partir de sus vértices.`,

    visual: {
      text: r`Observa el sistema $\begin{cases} x + y = 5 \\ 2x - y = 1 \end{cases}$. Cada ecuación es una recta, y la solución es el punto donde se cruzan: $(2, 3)$.

Con Cramer, cada columna tiene un color: la de $x$ es \azul{azul}, la de $y$ es \rojo{roja} y la de constantes es \verde{verde}.

- $D$ usa solo las columnas de coeficientes: $\begin{vmatrix} \azul{1} & \rojo{1} \\ \azul{2} & \rojo{-1} \end{vmatrix} = -3$.
- $D_x$ **cambia la columna azul** por la verde: $\begin{vmatrix} \verde{5} & \rojo{1} \\ \verde{1} & \rojo{-1} \end{vmatrix} = -6$.
- $D_y$ **cambia la columna roja** por la verde: $\begin{vmatrix} \azul{1} & \verde{5} \\ \azul{2} & \verde{1} \end{vmatrix} = -9$.

Entonces $x = \frac{-6}{-3} = 2$ y $y = \frac{-9}{-3} = 3$. La tercera figura muestra otro uso: el área de un triángulo sale de un determinante cuyas filas son los vértices, con un $1$ al final.`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 6],
            equalAspect: true,
            fns: [
              { expr: '5 - x', color: 'azul', label: r`x + y = 5` },
              { expr: '2x - 1', color: 'rojo', label: r`2x - y = 1` },
            ],
            points: [{ x: 2, y: 3, color: 'morado', label: r`(2, 3)` }],
            alt: `Dos rectas, una azul y una roja, que se cruzan en el punto dos coma tres, que es la solución del sistema.`,
          }),
          caption: r`La solución es el punto de cruce de las rectas \azul{$x + y = 5$} y \rojo{$2x - y = 1$}.`,
        },
        {
          figure: table({
            headers: [r`Determinante`, r`Qué columnas usa`, r`Valor`],
            rows: [
              [r`$D$`, r`\azul{$x$} y \rojo{$y$} (coeficientes)`, r`$-3$`],
              [r`$D_x$`, r`\verde{constantes} y \rojo{$y$}`, r`$-6$`],
              [r`$D_y$`, r`\azul{$x$} y \verde{constantes}`, r`$-9$`],
            ],
            alt: `Tabla con los tres determinantes del sistema: D usa las columnas de x e y; Dx cambia la columna de x por las constantes; Dy cambia la columna de y por las constantes. Valores menos tres, menos seis y menos nueve.`,
          }),
          caption: r`$x = \frac{D_x}{D} = \frac{-6}{-3} = 2$ y $y = \frac{D_y}{D} = \frac{-9}{-3} = 3$.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 1], color: 'azul' },
              { from: [4, 1], to: [1, 3], color: 'azul' },
              { from: [1, 3], to: [0, 0], color: 'azul' },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`(0, 0)` },
              { x: 4, y: 1, color: 'rojo', label: r`(4, 1)` },
              { x: 1, y: 3, color: 'rojo', label: r`(1, 3)` },
            ],
            alt: `Triángulo azul con vértices rojos en cero coma cero, cuatro coma uno y uno coma tres.`,
          }),
          caption: r`Área $= \frac{1}{2}\left|\begin{vmatrix} 0 & 0 & 1 \\ 4 & 1 & 1 \\ 1 & 3 & 1 \end{vmatrix}\right| = \frac{1}{2}\,|11| = 5.5$.`,
        },
      ],
    },

    auditory: {
      script:
        'La regla de Cramer resuelve un sistema de ecuaciones usando determinantes. Primero calculas un determinante principal con los números que acompañan a las incógnitas. Llamémoslo D. Si D es cero, la regla no se puede usar. ' +
        'Para cada incógnita calculas otro determinante: tomas el determinante principal y cambias la columna de esa incógnita por la columna de los números que están del otro lado del igual. Así obtienes el determinante de equis, el de ye y, si hay una tercera incógnita, el de zeta. ' +
        'Cada incógnita es el cociente de su determinante entre el determinante principal. Equis es el determinante de equis entre D, ye es el determinante de ye entre D. ' +
        'Los determinantes también calculan áreas. Si pones las coordenadas de los tres vértices de un triángulo en filas, con un uno al final de cada fila, el área es la mitad del valor absoluto del determinante. Y si el determinante da cero, los tres puntos están sobre una misma recta.',
      mnemonic: 'Una incógnita es su determinante entre el determinante principal; para armar el suyo, cambia su columna por las constantes.',
      selfTalk: '¿Qué columna cambias para obtener el determinante de ye, y por qué no se puede usar la regla cuando el determinante principal vale cero?',
    },

    reading: {
      text: r`**Regla de Cramer.** Sea $A\mathbf{x} = \mathbf{b}$ un sistema de $n$ ecuaciones lineales con $n$ incógnitas. Si $D = \det A \neq 0$, el sistema tiene solución única y

$$x_i = \frac{D_i}{D}, \qquad i = 1, \dots, n,$$

donde $D_i$ es el determinante de la matriz que resulta de reemplazar la columna $i$ de $A$ por la columna de constantes $\mathbf{b}$. Para dos incógnitas: $x = \frac{D_x}{D}$ y $y = \frac{D_y}{D}$.

**Procedimiento.**

1. Escribe el sistema con las incógnitas ordenadas y las constantes a la derecha.
2. Calcula $D$ con los coeficientes.
3. Calcula $D_x$, $D_y$ (y $D_z$) reemplazando la columna correspondiente por las constantes.
4. Divide: $x = D_x / D$, $y = D_y / D$, $z = D_z / D$.

**Área de un triángulo.** Con vértices $(x_1, y_1)$, $(x_2, y_2)$ y $(x_3, y_3)$:

$$\text{Área} = \frac{1}{2}\left|\begin{vmatrix} x_1 & y_1 & 1 \\ x_2 & y_2 & 1 \\ x_3 & y_3 & 1 \end{vmatrix}\right|.$$

**Notas.**

- Si $D = 0$, la regla no se aplica: el sistema no tiene solución o tiene infinitas, y hay que decidirlo con otro método (por ejemplo, Gauss-Jordan).
- El determinante del triángulo puede salir negativo según el orden de los vértices; el área se toma con valor absoluto.
- Tres puntos son colineales exactamente cuando ese determinante vale $0$.`,
      terms: [
        { term: 'Determinante principal', def: r`$D = \det A$: el determinante de la matriz de coeficientes del sistema.` },
        { term: 'Colineales', def: r`Puntos que están sobre una misma recta; tres puntos lo son si el triángulo que forman tiene área $0$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, el sistema es $x + y = 5$ y $2x - y = a$. Mueve el deslizador $a$ y mira cómo se mueve el punto de cruce. Antes de mover, **predice** hacia dónde se irá el punto al aumentar $a$. Luego: 1) pon $a = 4$ y lee la solución en la gráfica; 2) en papel, resuelve ese mismo sistema con Cramer ($D = -3$, calcula $D_x$ y $D_y$) y comprueba que coincide; 3) repite con otro valor de $a$. Para terminar, inventa tres puntos, calcula con un determinante el área del triángulo que forman y cámbialos para que el determinante valga $0$: ¿qué observas?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -4, max: 8, step: 0.5, value: 4 }],
        graph: graph({
          x: [-2, 8],
          y: [-2, 8],
          equalAspect: true,
          fns: [
            { expr: '5 - x', color: 'azul' },
            { expr: '2x - a', color: 'rojo' },
          ],
          points: [{ x: '(5 + a)/3', y: '(10 - a)/3', color: 'morado' }],
          alt: `Dos rectas: una azul, x más y igual a cinco, y una roja, dos x menos y igual a a. Un punto morado marca el cruce, que se mueve al cambiar a.`,
        }),
        readouts: [
          { label: r`$x = D_x / D$`, expr: '(5 + a)/3', decimals: 2 },
          { label: r`$y = D_y / D$`, expr: '(10 - a)/3', decimals: 2 },
        ],
        prompt: r`Mueve $a$ y observa cómo cambia la solución. ¿Para qué valor de $a$ valen $x$ y $y$ lo mismo?`,
      },
    },

    formulas: [
      r`x = \frac{D_x}{D}, \quad y = \frac{D_y}{D}, \quad z = \frac{D_z}{D} \qquad (D \neq 0)`,
      r`\text{Área} = \frac{1}{2}\left|\begin{vmatrix} x_1 & y_1 & 1 \\ x_2 & y_2 & 1 \\ x_3 & y_3 & 1 \end{vmatrix}\right|`,
    ],

    mistakes: [
      {
        wrong: r`Para $D_y$ se reemplaza la columna de $x$ por las constantes.`,
        right: r`Para $D_y$ se reemplaza la columna de $y$ por las constantes.`,
        why: r`Cada $D_v$ cambia la columna de **su** incógnita. Una forma de no confundirte: la columna que sustituyes es la de la letra del subíndice.`,
      },
      {
        wrong: r`Usar Cramer cuando $D = 0$, y escribir $x = \frac{D_x}{0}$.`,
        right: r`Si $D = 0$, la regla no se aplica.`,
        why: r`No se puede dividir entre $0$. Un sistema con $D = 0$ no tiene solución o tiene infinitas, y hay que estudiarlo con otro método, como la eliminación de Gauss-Jordan.`,
      },
      {
        wrong: r`Área $= \frac{1}{2}\,D = -4$`,
        right: r`Área $= \frac{1}{2}\,|D| = \frac{1}{2}\,|-8| = 4$`,
        why: r`El determinante puede salir negativo según el orden de los vértices, pero un área es siempre positiva: usa el valor absoluto.`,
      },
    ],

    realWorld: r`Cramer es cómodo cuando hay pocas incógnitas, p. ej. en circuitos eléctricos o mezclas con dos o tres ingredientes. Los determinantes del triángulo se usan en topografía para calcular el área de terrenos a partir de las coordenadas de sus vértices.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['sistema-2x2', 'area-triangulo', 'colineales'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'sistema-3x3':
        return sistema(rng, level === 1 ? 2 : level, 3);
      case 'area-triangulo':
        return areaTriangulo(rng, level);
      case 'colineales':
        return colineales(rng, level);
      default:
        return sistema(rng, level, 2);
    }
  },
});
