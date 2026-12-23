/**
 * Sistemas no lineales: una cuadrática (parábola o circunferencia) con una recta, por sustitución,
 * o dos ecuaciones con x² y y² por eliminación; y cuántas soluciones reales tiene el sistema.
 */
import { defineTopic, r, ans, step, fmt, graph, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['recta-parabola', 'circunferencia-recta', 'eliminacion', 'cuantas-soluciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Ecuación de una recta explícita en LaTeX. */
const lineTex = (m: number, n: number): string => `y = ${fmt.terms([[m, 'x'], [n, '']])}`;

/**
 * Pasos de la fórmula general para A·v² + B·v + C = 0 (A > 0) cuyas raíces enteras son u1 < u2.
 * Devuelve los dos pasos (sustituir y simplificar).
 */
function quadraticSteps(A: number, B: number, C: number, v: string, u1: number, u2: number) {
  const D = B * B - 4 * A * C;
  const s = A * (u2 - u1); // √D, exacta porque las raíces son enteras
  const head = `${fmt.paren(B)}`;
  const fourAC = r`4 \cdot ${A} \cdot ${fmt.paren(C)}`;
  const num = B === 0 ? r`\pm ${s}` : r`${fmt.num(-B)} \pm ${s}`;
  return [
    step(
      r`Resuelve la cuadrática con la fórmula general. Primero el discriminante: $b^2 - 4ac = ${head}^{2} - ${fourAC} = ${D}$, y $\sqrt{${D}} = ${s}$.`,
      r`${v} = \frac{${B === 0 ? '' : `-${head}`} \pm \sqrt{${D}}}{2(${A})} = \frac{${num}}{${2 * A}}`,
      { prompt: r`¿Cuánto vale el discriminante $b^2 - 4ac$?`, answer: ans.num(D) },
    ),
    step(r`Las dos raíces son:`, r`${v} = ${u1} \quad \text{o} \quad ${v} = ${u2}`, {
      prompt: r`Escribe los dos valores de $${v}$.`,
      answer: ans.set([u1, u2], { label: v }),
    }),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: parábola y recta                                               */
/* -------------------------------------------------------------------------- */

function rectaParabola(rng: Rng, level: Level): Problem {
  let a = 1, b = 0, c = 0, m = 1, n = 0, x1 = -1, x2 = 2;
  for (let i = 0; i < 400; i++) {
    const rr = level === 3 ? 4 : level === 2 ? 5 : 3;
    [x1, x2] = [rng.int(-rr, rr), rng.int(-rr, rr)];
    if (x1 >= x2) continue;
    a = level === 3 ? rng.pick([-1, 2, -2, 3]) : 1;
    b = level === 1 ? 0 : rng.intNZ(-4, 4);
    c = level === 1 ? rng.int(-3, 3) : rng.int(-5, 5);
    m = b + a * (x1 + x2);
    n = c - a * x1 * x2;
    if (m === 0 || Math.abs(m) > 12 || Math.abs(n) > 20) continue;
    break;
  }
  const y1 = m * x1 + n;
  const y2 = m * x2 + n;
  const parab = `y = ${fmt.terms([[a, 'x^{2}'], [b, 'x'], [c, '']])}`;
  const line = lineTex(m, n);
  const sg = a > 0 ? 1 : -1;
  const [A, B, C] = [sg * a, sg * (b - m), sg * (c - n)];
  const quad = fmt.terms([[A, 'x^{2}'], [B, 'x'], [C, '']]);
  const left = fmt.terms([[a, 'x^{2}'], [b, 'x'], [c, '']]);

  return {
    variant: 'recta-parabola',
    statement: r`Resuelve el sistema. Escribe las dos soluciones como puntos $(x, y)$, la de menor $x$ primero.

$$\begin{cases} ${parab} \\ ${line} \end{cases}$$`,
    answer: ans.multi([
      [r`Solución con la $x$ menor`, ans.tuple([x1, y1])],
      [r`Solución con la $x$ mayor`, ans.tuple([x2, y2])],
    ]),
    answerLatex: r`${fmt.point(x1, y1)} \text{ y } ${fmt.point(x2, y2)}`,
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Las dos ecuaciones dan $y$. Iguala las dos expresiones para tener una sola ecuación con $x$.`,
      r`Pasa todo a un lado para obtener $ax^2 + bx + c = 0$ y resuélvela. Luego, para cada $x$, calcula $y$ en la ecuación de la recta.`,
    ],
    solution: [
      step(r`Las dos ecuaciones ya están despejadas en $y$, así que **sustituye**: iguala las dos expresiones de $y$.`, r`${left} = ${fmt.terms([[m, 'x'], [n, '']])}`),
      step(
        r`Pasa todos los términos a un lado ${a < 0 ? 'de modo que el coeficiente de $x^2$ quede positivo ' : ''}y reúne los semejantes.`,
        r`${quad} = 0`,
        { prompt: r`Iguala $${left} = ${fmt.terms([[m, 'x'], [n, '']])}$ y pasa todo a un lado, con el coeficiente de $x^{2}$ positivo. ¿Cuál es el coeficiente de $x$?`, answer: ans.num(B) },
      ),
      ...quadraticSteps(A, B, C, 'x', x1, x2),
      step(
        r`Cada valor de $x$ pide su $y$. Usa la ecuación de la recta, que es la más sencilla: $y = ${fmt.terms([[m, 'x'], [n, '']])}$.`,
        r`x = ${x1}:\; y = ${fmt.coef(m, `(${x1})`)} ${fmt.signed(n)} = ${y1} \qquad x = ${x2}:\; y = ${fmt.coef(m, `(${x2})`)} ${fmt.signed(n)} = ${y2}`,
        { prompt: r`¿Cuánto vale $y$ cuando $x = ${x1}$?`, answer: ans.num(y1) },
      ),
      step(r`Las soluciones son los puntos donde la recta corta a la parábola. Recuerda que $x$ y $y$ van **emparejadas**: no mezcles las coordenadas.`, r`${fmt.point(x1, y1)} \quad \text{y} \quad ${fmt.point(x2, y2)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: circunferencia y recta                                         */
/* -------------------------------------------------------------------------- */

const CIRCLE_RADII: Record<Level, number[]> = { 1: [5, 10], 2: [5, 10, 13, 17], 3: [13, 17, 25, 15] };

function circunferenciaRecta(rng: Rng, level: Level): Problem {
  let R = 5, w = 'y', u = 'x', p = 1, q = 1;
  let P: [number, number] = [3, 4], Q: [number, number] = [-4, 3];
  let ga = 1, gb = 1, gc = 7;
  for (let i = 0; i < 600; i++) {
    R = rng.pick(CIRCLE_RADII[level]);
    const pts: [number, number][] = [];
    for (let x = -R; x <= R; x++) {
      const yy = R * R - x * x;
      const y = Math.round(Math.sqrt(yy));
      if (y * y === yy) {
        pts.push([x, y]);
        if (y !== 0) pts.push([x, -y]);
      }
    }
    const [P0, Q0] = rng.pickN(pts, 2);
    if (P0[0] === Q0[0]) continue;
    const dx = Q0[0] - P0[0];
    const dy = Q0[1] - P0[1];
    const g = gcd(Math.abs(dx), Math.abs(dy));
    let a = dy / g;
    let b = -dx / g;
    let c = a * P0[0] + b * P0[1];
    if (a < 0 || (a === 0 && b < 0)) [a, b, c] = [-a, -b, -c];
    // La variable que se despeja debe tener coeficiente ±1.
    const canX = Math.abs(a) === 1;
    const canY = Math.abs(b) === 1;
    if (!canX && !canY) continue;
    const useY = canY && (!canX || rng.bool(0.7));
    w = useY ? 'y' : 'x';
    u = useY ? 'x' : 'y';
    const cw = useY ? b : a;
    const cu = useY ? a : b;
    p = -cu / cw;
    q = c / cw;
    if (Math.abs(p) > (level === 1 ? 1 : 3) || Math.abs(q) > 25) continue;
    if (level === 1 && (p === 0 || !useY)) continue;
    [P, Q] = [P0[0] < Q0[0] ? P0 : Q0, P0[0] < Q0[0] ? Q0 : P0];
    [ga, gb, gc] = [a, b, c];
    break;
  }
  const [x1, y1] = P;
  const [x2, y2] = Q;
  const explicit = level < 3;
  const lineStr = explicit ? `${w} = ${fmt.terms([[p, u], [q, '']])}` : lineEqTexLocal(ga, gb, gc);
  const circ = r`x^{2} + y^{2} = ${R * R}`;
  const sub = fmt.terms([[p, u], [q, '']]);
  // (1 + p²)u² + 2pq·u + (q² − R²) = 0
  const A = 1 + p * p;
  const B = 2 * p * q;
  const C = q * q - R * R;
  const [u1, u2] = u === 'x' ? [x1, x2] : [Math.min(y1, y2), Math.max(y1, y2)];
  const withW = (uv: number): number => p * uv + q;
  const sqU = `${u}^{2}`;
  const sq = p === 0 ? r`${fmt.paren(q)}^{2}` : r`\left(${sub}\right)^{2}`;
  const subbed = w === 'y' ? r`x^{2} + ${sq} = ${R * R}` : r`${sq} + y^{2} = ${R * R}`;
  const wvals = [u1, u2].map(withW);
  // Coordenadas de las dos soluciones, de menor x a mayor x (ya vienen ordenadas en P, Q).

  return {
    variant: 'circunferencia-recta',
    statement: r`Resuelve el sistema. Escribe las dos soluciones como puntos $(x, y)$, la de menor $x$ primero.

$$\begin{cases} ${circ} \\ ${lineStr} \end{cases}$$`,
    answer: ans.multi([
      [r`Solución con la $x$ menor`, ans.tuple([x1, y1])],
      [r`Solución con la $x$ mayor`, ans.tuple([x2, y2])],
    ]),
    answerLatex: r`${fmt.point(x1, y1)} \text{ y } ${fmt.point(x2, y2)}`,
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`Despeja de la ecuación de la recta la variable que tiene coeficiente $1$ o $-1$, y sustitúyela en la circunferencia.`,
      r`Al sustituir queda una cuadrática en una sola variable. Desarróllala con cuidado: $(a + b)^2 = a^2 + 2ab + b^2$.`,
    ],
    solution: [
      step(
        explicit
          ? r`La recta ya está despejada: $${w} = ${sub}$. Sustituye esa expresión en la circunferencia, en lugar de $${w}$.`
          : r`Despeja ${w === 'y' ? '$y$' : '$x$'} de la ecuación de la recta (es la que tiene coeficiente $\pm 1$).`,
        explicit ? subbed : r`${w} = ${sub}`,
        explicit ? undefined : { prompt: r`¿Cuánto vale el término independiente en $${w} = \ldots$?`, answer: ans.num(q) },
      ),
      ...(explicit
        ? []
        : [step(r`Sustituye esa expresión en la circunferencia, en lugar de $${w}$.`, subbed)]),
      step(
        r`Desarrolla el cuadrado y reúne los términos semejantes para llegar a una ecuación de la forma $a${u}^2 + b${u} + c = 0$.`,
        r`${fmt.terms([[A, sqU], [B, u], [C, '']])} = 0`,
        { prompt: r`¿Cuál es el coeficiente de $${sqU}$?`, answer: ans.num(A) },
      ),
      ...quadraticSteps(A, B, C, u, u1, u2),
      step(
        r`Sustituye cada valor de $${u}$ en $${w} = ${sub}$ para hallar el valor de $${w}$ que le corresponde.`,
        r`${u} = ${u1}:\; ${w} = ${wvals[0]} \qquad ${u} = ${u2}:\; ${w} = ${wvals[1]}`,
      ),
      step(
        r`Ordena las coordenadas como $(x, y)$ y escribe los dos puntos de intersección, de menor $x$ a mayor $x$. Puedes comprobar que cada punto cumple $x^2 + y^2 = ${R * R}$.`,
        r`${fmt.point(x1, y1)} \quad \text{y} \quad ${fmt.point(x2, y2)}`,
      ),
    ],
  };
}

/** `ax + by = c` en LaTeX. */
function lineEqTexLocal(a: number, b: number, c: number): string {
  return `${fmt.terms([[a, 'x'], [b, 'y']])} = ${c}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: eliminación con x² y y²                                        */
/* -------------------------------------------------------------------------- */

function eliminacion(rng: Rng, level: Level): Problem {
  let p1 = 1, q1 = 1, p2 = 1, q2 = -1, a = 3, b = 2;
  for (let i = 0; i < 500; i++) {
    if (level === 1) {
      [p1, q1] = [1, 1];
      [p2, q2] = rng.bool() ? [1, -1] : [-1, 1];
    } else {
      const cs = level === 2 ? [1, 2, 3] : [1, 2, 3, 4];
      [p1, q1, p2, q2] = [rng.pick(cs) * rng.sign(), rng.pick(cs) * rng.sign(), rng.pick(cs) * rng.sign(), rng.pick(cs) * rng.sign()];
      if (level === 2 && !(Math.abs(p1) === 1 || Math.abs(q1) === 1)) continue;
      if (p1 === p2 && q1 === q2) continue;
    }
    if (p1 * q2 - p2 * q1 === 0) continue;
    a = rng.int(1, level === 1 ? 5 : 4);
    b = rng.int(1, level === 1 ? 5 : 4);
    if (level === 1 && a === b) continue;
    const A1 = p1 * a * a + q1 * b * b;
    const A2 = p2 * a * a + q2 * b * b;
    if (A1 === 0 || A2 === 0 || Math.abs(A1) > 60 || Math.abs(A2) > 60) continue;
    break;
  }
  const X = a * a;
  const Y = b * b;
  const A1 = p1 * X + q1 * Y;
  const A2 = p2 * X + q2 * Y;
  const det = p1 * q2 - p2 * q1;
  const e1 = `${fmt.terms([[p1, 'x^{2}'], [q1, 'y^{2}']])} = ${A1}`;
  const e2 = `${fmt.terms([[p2, 'x^{2}'], [q2, 'y^{2}']])} = ${A2}`;

  // Multiplicadores (u, v) con u·q1 + v·q2 = 0, u > 0, para eliminar y².
  const g = gcd(Math.abs(q1), Math.abs(q2));
  const u = Math.abs(q2) / g;
  const v = (-u * q1) / q2;
  const cx = u * p1 + v * p2;
  const rx = u * A1 + v * A2;
  const how =
    u === 1 && v === 1
      ? r`Los términos en $y^2$ tienen coeficientes opuestos: **suma** las dos ecuaciones.`
      : u === 1 && v === -1
        ? r`Los términos en $y^2$ son iguales: **resta** la segunda ecuación de la primera.`
        : r`Para eliminar $y^2$, multiplica ${[u !== 1 ? r`la primera ecuación por $${u}$` : '', v !== 1 ? r`la segunda por $${fmt.paren(v)}$` : ''].filter(Boolean).join(' y ')} y luego suma.`;
  const scaled =
    u === 1 && Math.abs(v) === 1
      ? undefined
      : r`${fmt.terms([[u * p1, 'x^{2}'], [u * q1, 'y^{2}']])} = ${u * A1} \qquad ${fmt.terms([[v * p2, 'x^{2}'], [v * q2, 'y^{2}']])} = ${v * A2}`;

  // Con x² = X, despeja y² de la primera ecuación.
  const eqY = r`${fmt.terms([[q1, 'y^{2}']])} = ${A1} ${fmt.signed(-p1 * X)} = ${A1 - p1 * X}`;

  return {
    variant: 'eliminacion',
    statement: r`Resuelve el sistema. Cada solución es un punto $(x, y)$; escribe todos los valores de $x$ y todos los valores de $y$ que aparecen en las soluciones.

$$\begin{cases} ${e1} \\ ${e2} \end{cases}$$`,
    answer: ans.multi([
      [r`Valores de $x$`, ans.set([a, -a], { label: 'x' })],
      [r`Valores de $y$`, ans.set([b, -b], { label: 'y' })],
    ]),
    answerLatex: r`x = \pm ${a}, \; y = \pm ${b}`,
    oracle: [
      { kind: 'roots', lhs: `${det}*x^2`, rhs: `${A1 * q2 - A2 * q1}`, var: 'x', part: 0 },
      { kind: 'roots', lhs: `${det}*y^2`, rhs: `${p1 * A2 - p2 * A1}`, var: 'y', part: 1 },
    ],
    seconds: level === 1 ? 100 : 160,
    hints: [
      r`Las dos ecuaciones solo tienen $x^2$ y $y^2$: trátalas como un sistema lineal en esas dos cantidades y elimina una de ellas.`,
      r`Cuando tengas $x^2 = \text{número}$, recuerda que hay dos números cuyo cuadrado es ese: uno positivo y uno negativo.`,
    ],
    solution: [
      step(r`${how}`, scaled ?? undefined),
      step(
        r`Reúne los términos y despeja $x^2$.`,
        r`${fmt.coef(cx, 'x^{2}')} = ${rx} \;\Rightarrow\; x^{2} = ${X}`,
        { prompt: r`¿Cuánto vale $x^2$?`, answer: ans.num(X) },
      ),
      step(r`Si $x^2 = ${X}$, hay dos valores de $x$: la raíz positiva y la negativa.`, r`x = \pm ${a}`),
      step(
        r`Para hallar $y$, sustituye $x^2 = ${X}$ en la primera ecuación.`,
        eqY + (q1 === 1 ? '' : r`\;\Rightarrow\; y^{2} = ${Y}`),
        { prompt: r`¿Cuánto vale $y^2$?`, answer: ans.num(Y) },
      ),
      step(
        r`De nuevo, dos signos posibles: $y = \pm ${b}$. Como solo aparecen $x^2$ y $y^2$, **cada** $x$ se combina con **cada** $y$: hay cuatro soluciones, $(\pm ${a}, \pm ${b})$.`,
        r`x = ${a}, -${a} \qquad y = ${b}, -${b}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuántas soluciones reales?                                    */
/* -------------------------------------------------------------------------- */

function cuantasSoluciones(rng: Rng, level: Level): Problem {
  const k = rng.pick([0, 1, 2, 2, 0, 1]); // número de soluciones buscado
  const useCircle = rng.bool(0.45);
  if (!useCircle) {
    let a = 1, b = 0, c = 0, m = 1, n = 0;
    for (let i = 0; i < 500; i++) {
      a = level === 3 ? rng.pick([1, -1, 2, -2]) : 1;
      b = level === 1 ? 0 : rng.int(-4, 4);
      c = rng.int(-4, 4);
      m = rng.intNZ(-4, 4);
      if (k === 1) {
        // tangente: b − m = e par, c − n = a·(e/2)²·... con a = ±1
        a = level === 3 ? rng.pick([1, -1]) : 1;
        const j = rng.intNZ(-3, 3);
        m = b - 2 * j;
        n = c - a * j * j;
      } else {
        n = rng.int(-6, 6);
      }
      if (m === 0) continue;
      const D = (b - m) ** 2 - 4 * a * (c - n);
      const kk = D > 0 ? 2 : D === 0 ? 1 : 0;
      if (kk !== k) continue;
      break;
    }
    const sg = a > 0 ? 1 : -1;
    const [A, B, C] = [sg * a, sg * (b - m), sg * (c - n)];
    const D = B * B - 4 * A * C;
    const kk = D > 0 ? 2 : D === 0 ? 1 : 0;
    const parab = `y = ${fmt.terms([[a, 'x^{2}'], [b, 'x'], [c, '']])}`;
    const quad = fmt.terms([[A, 'x^{2}'], [B, 'x'], [C, '']]);
    return {
      variant: 'cuantas-soluciones',
      statement: r`¿Cuántas soluciones reales tiene el sistema? Sustituye y usa el discriminante de la cuadrática que resulte (sin resolverla).

$$\begin{cases} ${parab} \\ ${lineTex(m, n)} \end{cases}$$`,
      answer: ans.multi([
        [r`Discriminante $b^2 - 4ac$`, ans.num(D)],
        [r`Número de soluciones reales`, ans.num(kk)],
      ]),
      answerLatex: r`D = ${D},\; ${kk} \text{ ${kk === 1 ? 'solución' : 'soluciones'}}`,
      oracle: { kind: 'value', expr: `(${B})^2 - 4*(${A})*(${C})`, part: 0 },
      seconds: 90,
      hints: [
        r`Iguala las dos expresiones de $y$ y pasa todo a un lado: obtienes $ax^2 + bx + c = 0$.`,
        r`Si $b^2 - 4ac$ es positivo hay dos soluciones reales; si es cero, una; si es negativo, ninguna.`,
      ],
      solution: [
        step(
          r`Iguala las dos expresiones de $y$ y pasa todo a un lado${a < 0 ? ' (con el coeficiente de $x^2$ positivo)' : ''}.`,
          r`${quad} = 0`,
          { prompt: r`Al igualar las dos expresiones de $y$ y pasar todo a un lado${a < 0 ? ' (con el coeficiente de $x^2$ positivo)' : ''}, ¿cuál es el coeficiente de $x$?`, answer: ans.num(B) },
        ),
        step(
          r`El número de soluciones reales de la cuadrática lo decide el discriminante.`,
          r`D = ${fmt.paren(B)}^{2} - 4 \cdot ${A} \cdot ${fmt.paren(C)} = ${D}`,
          { prompt: r`¿Cuánto vale el discriminante?`, answer: ans.num(D) },
        ),
        step(
          D > 0
            ? r`Como $D > 0$, la ecuación tiene dos soluciones reales distintas: la recta **corta** a la parábola en dos puntos.`
            : D === 0
              ? r`Como $D = 0$, la ecuación tiene una sola solución: la recta es **tangente** a la parábola.`
              : r`Como $D < 0$, la ecuación no tiene soluciones reales: la recta y la parábola **no se cortan**.`,
          r`${kk} \text{ ${kk === 1 ? 'solución' : 'soluciones'} reales}`,
        ),
      ],
    };
  }

  // Circunferencia y recta y = mx + n  →  (1 + m²)x² + 2mn·x + (n² − R²) = 0
  let R = 3, m = 1, n = 1;
  for (let i = 0; i < 500; i++) {
    R = rng.int(2, level === 1 ? 4 : 6);
    if (k === 1) {
      m = 0;
      n = R * rng.sign();
    } else {
      m = rng.int(level === 1 ? 0 : -3, level === 1 ? 1 : 3);
      n = rng.int(-8, 8);
      if (m === 0 && Math.abs(n) === R) continue;
    }
    const D4 = (1 + m * m) * R * R - n * n; // D / 4
    const kk = D4 > 0 ? 2 : D4 === 0 ? 1 : 0;
    if (kk !== k) continue;
    break;
  }
  const A = 1 + m * m;
  const B = 2 * m * n;
  const C = n * n - R * R;
  const D = B * B - 4 * A * C;
  const kk = D > 0 ? 2 : D === 0 ? 1 : 0;
  const sub = fmt.terms([[m, 'x'], [n, '']]);
  return {
    variant: 'cuantas-soluciones',
    statement: r`¿Cuántas soluciones reales tiene el sistema? Sustituye y usa el discriminante de la cuadrática que resulte (sin resolverla).

$$\begin{cases} x^{2} + y^{2} = ${R * R} \\ ${lineTex(m, n)} \end{cases}$$`,
    answer: ans.multi([
      [r`Discriminante $b^2 - 4ac$`, ans.num(D)],
      [r`Número de soluciones reales`, ans.num(kk)],
    ]),
    answerLatex: r`D = ${D},\; ${kk} \text{ ${kk === 1 ? 'solución' : 'soluciones'}}`,
    oracle: { kind: 'value', expr: `(${B})^2 - 4*(${A})*(${C})`, part: 0 },
    seconds: 110,
    hints: [
      r`Sustituye $y$ de la recta en $x^2 + y^2 = ${R * R}$ y desarrolla el cuadrado.`,
      r`Con $ax^2 + bx + c = 0$: si $b^2 - 4ac > 0$ hay dos soluciones reales; si es $0$, una; si es negativo, ninguna.`,
    ],
    solution: [
      step(
        r`Sustituye $y = ${sub}$ en la circunferencia, desarrolla y reúne términos.`,
        r`x^{2} + ${m === 0 ? r`${fmt.paren(n)}^{2}` : r`\left(${sub}\right)^{2}`} = ${R * R} \;\Rightarrow\; ${fmt.terms([[A, 'x^{2}'], [B, 'x'], [C, '']])} = 0`,
        { prompt: r`Al sustituir la recta en la circunferencia y pasar todo a un lado, ¿cuál es el coeficiente de $x^2$?`, answer: ans.num(A) },
      ),
      step(
        r`El discriminante decide cuántas soluciones reales hay.`,
        r`D = ${fmt.paren(B)}^{2} - 4 \cdot ${A} \cdot ${fmt.paren(C)} = ${D}`,
        { prompt: r`¿Cuánto vale el discriminante?`, answer: ans.num(D) },
      ),
      step(
        D > 0
          ? r`Como $D > 0$, hay dos soluciones reales: la recta **corta** a la circunferencia en dos puntos.`
          : D === 0
            ? r`Como $D = 0$, hay una sola solución: la recta es **tangente** a la circunferencia.`
            : r`Como $D < 0$, no hay soluciones reales: la recta pasa **fuera** de la circunferencia.`,
        r`${kk} \text{ ${kk === 1 ? 'solución' : 'soluciones'} reales}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/no-lineales',

  lesson: {
    intro: r`Un **sistema no lineal** tiene al menos una ecuación que no es una recta, por ejemplo una parábola o una circunferencia. Sus soluciones son los puntos donde las dos gráficas se cruzan. Se resuelve con las mismas ideas del sistema lineal: **sustituir** una variable en la otra ecuación o **eliminar** un término, hasta quedarte con una ecuación cuadrática de una sola variable.`,

    visual: {
      text: r`Cada ecuación dibuja una curva, y las soluciones del sistema son los puntos donde \rojo{las curvas se cruzan}. En la primera figura, la parábola \azul{$y = x^2 - x - 2$} y la recta \verde{$y = x + 1$} se cortan en dos puntos. Al igualar sus $y$ queda
$$\azul{x^2 - x - 2} = \verde{x + 1} \;\Rightarrow\; x^2 - 2x - 3 = 0 \;\Rightarrow\; x = -1 \text{ o } x = 3,$$
que son las coordenadas $x$ de los puntos rojos. La segunda figura muestra una circunferencia y una recta que también se cortan en dos puntos.

La tercera figura explica por qué el número de soluciones puede ser 0, 1 o 2: una recta puede quedar fuera, ser tangente o atravesar la curva. Eso es lo que decide el discriminante de la cuadrática.`,
      figures: [
        {
          figure: graph({
            x: [-4, 5],
            y: [-4, 7],
            fns: [
              { expr: 'x^2 - x - 2', color: 'azul' },
              { expr: 'x + 1', color: 'verde' },
            ],
            points: [
              { x: -1, y: 0, color: 'rojo', label: r`(-1, 0)` },
              { x: 3, y: 4, color: 'rojo', label: r`(3, 4)` },
            ],
            alt: `Una parábola azul que abre hacia arriba y una recta verde que la cruza en dos puntos rojos: menos uno coma cero y tres coma cuatro.`,
          }),
          caption: r`La recta \verde{verde} corta a la parábola \azul{azul} en \rojo{dos puntos}.`,
        },
        {
          figure: graph({
            x: [-7, 7],
            y: [-7, 7],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 25', color: 'azul' }],
            fns: [{ expr: 'x + 1', color: 'verde' }],
            points: [
              { x: 3, y: 4, color: 'rojo', label: r`(3, 4)` },
              { x: -4, y: -3, color: 'rojo', label: r`(-4, -3)` },
            ],
            alt: `Una circunferencia azul de radio cinco con centro en el origen, cruzada por una recta verde en los puntos rojos tres coma cuatro y menos cuatro coma menos tres.`,
          }),
          caption: r`La circunferencia $x^2 + y^2 = 25$ y la recta $y = x + 1$ se cortan en \rojo{dos puntos}.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-2, 7],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 9', color: 'azul' }],
            hlines: [
              { at: 5, color: 'rojo', label: r`0 \text{ puntos}` },
              { at: 3, color: 'naranja', label: r`1 \text{ punto}` },
              { at: 1, color: 'verde', label: r`2 \text{ puntos}` },
            ],
            alt: `Una circunferencia azul y tres rectas horizontales: la roja pasa por encima sin tocarla, la naranja la toca en un solo punto y la verde la cruza en dos.`,
          }),
          caption: r`Fuera, tangente o secante: \rojo{0}, \naranja{1} o \verde{2} soluciones reales.`,
        },
      ],
    },

    auditory: {
      script:
        'Un sistema no lineal es un par de ecuaciones donde al menos una no es una recta, por ejemplo una parábola o un círculo. ' +
        'Resolverlo es buscar los puntos donde las dos gráficas se cruzan. ' +
        'La estrategia es la misma que con rectas: sustituir. Si una ecuación te da la y, la pones en la otra, y te queda una ecuación con una sola incógnita. ' +
        'Casi siempre esa ecuación es cuadrática, así que la pasas toda a un lado, la factorizas o usas la fórmula general, y obtienes dos valores de equis. ' +
        'Pero no has terminado: cada valor de equis necesita su propia y, y tienes que emparejarlos bien. ' +
        'Otra estrategia es eliminar. Si las dos ecuaciones solo tienen equis al cuadrado y ye al cuadrado, las sumas o restas para quitar una de ellas, y recuerda que un cuadrado igual a nueve da dos respuestas: tres y menos tres. ' +
        'Por último, una recta y una curva pueden no cruzarse, tocarse en un punto o cruzarse en dos.',
      mnemonic: 'Sustituye, resuelve y empareja: cada equis se queda con su ye.',
      selfTalk: '¿Por qué un sistema con una recta y una parábola puede tener cero, una o dos soluciones, y cómo lo decide el discriminante?',
    },

    reading: {
      text: r`**Definición.** Un sistema de ecuaciones es **no lineal** si al menos una de sus ecuaciones no es lineal. Aquí tratamos sistemas con una ecuación cuadrática (parábola o circunferencia). Una **solución** es un par ordenado $(x, y)$ que satisface *todas* las ecuaciones a la vez.

**Procedimiento por sustitución** (una ecuación lineal o ya despejada).

1. Despeja una variable en la ecuación más sencilla (por ejemplo, $y = mx + n$).
2. Sustituye esa expresión en la otra ecuación. Desarrolla y reúne términos hasta obtener $ax^2 + bx + c = 0$.
3. Resuelve la cuadrática (factorización o fórmula general).
4. Sustituye **cada** valor hallado en la ecuación despejada para obtener la otra coordenada.
5. Escribe las soluciones como pares $(x, y)$ y, si quieres, compruébalas en las dos ecuaciones originales.

**Procedimiento por eliminación.** Si las dos ecuaciones contienen solo $x^2$ y $y^2$, multiplícalas por números adecuados y súmalas para eliminar $y^2$ (o $x^2$). Despeja $x^2$, toma las dos raíces $x = \pm\sqrt{\ }$ y repite para $y$. Como solo aparecen cuadrados, cada valor de $x$ se combina con cada valor de $y$.

**Notas.**

- Tras sustituir, el discriminante $D = b^2 - 4ac$ indica el número de soluciones reales: $D > 0$, dos; $D = 0$, una (la recta es tangente); $D < 0$, ninguna.
- Un valor de $x$ puede dar un valor de $y$ distinto según la ecuación que uses si te equivocas: sustituye siempre en la ecuación **más sencilla** y comprueba en la otra.
- Un sistema no lineal puede no tener solución real, aunque las ecuaciones no se contradigan entre sí.`,
      terms: [
        { term: 'Sistema no lineal', def: r`Sistema en el que al menos una ecuación no es de primer grado.` },
        { term: 'Tangente', def: r`Recta que toca a una curva en un solo punto; en el sistema corresponde a $D = 0$.` },
        { term: 'Discriminante', def: r`El número $b^2 - 4ac$ de una cuadrática $ax^2 + bx + c = 0$; su signo dice cuántas raíces reales tiene.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve a mano este sistema: $y = x^2$ y $y = x + 2$. Después comprueba en la exploración. Mueve los deslizadores $m$ y $n$ de la recta $y = mx + n$ frente a la parábola $y = x^2$: 1) busca valores donde la recta corte a la parábola en **dos** puntos; 2) pon $m = 2$ y mueve solo $n$ hasta que la recta apenas **toque** la parábola (una solución) y anota $m$, $n$ y el discriminante; 3) sigue moviendo $n$ hasta que no haya puntos. ¿Qué valor tiene el discriminante $m^2 + 4n$ justo en el momento en que la recta es tangente?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: -3, max: 3, step: 1, value: 1 },
          { name: 'n', label: 'n', min: -3, max: 6, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-4, 10],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: 'm*x + n', color: 'verde' },
          ],
          alt: `Una parábola azul que abre hacia arriba y una recta verde cuya pendiente m y cuya ordenada n se controlan con deslizadores.`,
        }),
        readouts: [
          { label: r`Discriminante de $x^2 = mx + n$: $m^2 + 4n$`, expr: 'm^2 + 4*n', decimals: 0 },
        ],
        prompt: r`Si el discriminante es \verde{positivo} hay dos cruces, si es cero la recta es tangente y si es \rojo{negativo} la recta no toca la parábola.`,
      },
    },

    formulas: [
      r`ax^2 + bx + c = 0 \;\Rightarrow\; x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      r`D = b^2 - 4ac:\quad D > 0 \to 2,\; D = 0 \to 1,\; D < 0 \to 0 \text{ soluciones reales}`,
      r`x^2 = k,\; k > 0 \;\Rightarrow\; x = \pm\sqrt{k}`,
    ],

    mistakes: [
      {
        wrong: r`Con $x^2 + y^2 = 25$ y $y = x + 1$: $x^2 + x^2 + 1 = 25$`,
        right: r`$x^2 + (x + 1)^2 = 25$, es decir, $2x^2 + 2x + 1 = 25$`,
        why: r`Al sustituir hay que elevar al cuadrado **toda** la expresión de $y$, no solo su primer término: $(x + 1)^2 = x^2 + 2x + 1$. Escribe la sustitución entre paréntesis antes de desarrollar.`,
      },
      {
        wrong: r`Hallar $x = -1$ y $x = 3$ y responder «las soluciones son $-1$ y $3$».`,
        right: r`Las soluciones son los puntos $(-1, 0)$ y $(3, 4)$.`,
        why: r`Una solución de un sistema es un par $(x, y)$. Después de hallar los valores de $x$, falta calcular la $y$ que corresponde a cada uno.`,
      },
      {
        wrong: r`De $x^2 = 9$ concluir $x = 3$.`,
        right: r`$x = 3$ o $x = -3$`,
        why: r`Tanto $3$ como $-3$ elevados al cuadrado dan $9$. Al sacar raíz cuadrada en una ecuación hay que poner el signo $\pm$.`,
      },
    ],

    realWorld: r`Los sistemas no lineales aparecen al decidir si una trayectoria (la de un balón o un proyectil) cruza una recta, como el borde de una pared o una cerca, y en el GPS, que intersecta circunferencias de distancia para ubicar un punto.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'circunferencia-recta':
        return circunferenciaRecta(rng, level);
      case 'eliminacion':
        return eliminacion(rng, level);
      case 'cuantas-soluciones':
        return cuantasSoluciones(rng, level);
      default:
        return rectaParabola(rng, level);
    }
  },
});
