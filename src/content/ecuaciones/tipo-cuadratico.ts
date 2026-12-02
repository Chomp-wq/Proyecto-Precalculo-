/**
 * Ecuaciones polinomiales (por factorización) y de tipo cuadrático (cambio de variable).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { quadSteps } from './_ecuaciones-b';

const CHECK = r`\checkmark`;

const VARIANTS = ['bicuadrada', 'factorizacion', 'sustitucion'] as const;
type Variant = (typeof VARIANTS)[number];

/** `a(u - u1)(u - u2)`: coeficientes (A, B, C) de A u² + B u + C. */
function quadFromRoots(a: number, u1: number, u2: number): [number, number, number] {
  return [a, -a * (u1 + u2), a * u1 * u2];
}

const setLine = (vals: string[]): string => vals.map((t) => `x = ${t}`).join(r` \quad \text{o} \quad `);

/* -------------------------------------------------------------------------- */
/*  Variante 1: bicuadrada  a x⁴ + b x² + c = 0                                */
/* -------------------------------------------------------------------------- */

function bicuadrada(rng: Rng, level: Level): Problem {
  const SQ = [1, 4, 9, 16, 25];
  type Kind = 'dos-pos' | 'una-pos' | 'ninguna' | 'irracional';
  const kind: Kind =
    level === 1
      ? 'dos-pos'
      : level === 2
        ? rng.pick(['dos-pos', 'dos-pos', 'una-pos', 'una-pos', 'ninguna'] as const)
        : rng.pick(['dos-pos', 'una-pos', 'irracional', 'irracional', 'ninguna'] as const);
  const a = level === 3 ? rng.pick([1, 2, 3]) : 1;
  let u1 = 4;
  let u2 = 9;
  for (let i = 0; i < 200; i++) {
    if (kind === 'dos-pos') {
      [u1, u2] = rng.pickN(SQ, 2);
    } else if (kind === 'una-pos') {
      u1 = rng.pick(SQ);
      u2 = -rng.int(1, 12);
    } else if (kind === 'ninguna') {
      [u1, u2] = rng.pickN([-1, -2, -3, -4, -5, -6, -8, -9, -10], 2);
    } else {
      u1 = rng.pick(SQ);
      u2 = rng.pick([2, 3, 5, 6, 7, 8, 10, 11]);
    }
    if (u1 === u2) continue;
    const [A, B, C] = quadFromRoots(a, u1, u2);
    if (B === 0 || Math.abs(B) > 80 || Math.abs(C) > 200) continue;
    break;
  }
  const [A, B, C] = quadFromRoots(a, u1, u2);
  const lhs = fmt.terms([[A, 'x^{4}'], [B, 'x^{2}'], [C, '']]);
  const lhsEx = ex.terms([[A, 'x^4'], [B, 'x^2'], [C, '']]);
  const { steps: qsteps } = quadSteps(A, B, C, 'u');

  // Soluciones reales.
  const sols: string[] = []; // sintaxis del motor
  const solsTex: string[] = [];
  const back: string[] = [];
  for (const u of [u1, u2].sort((p, q) => p - q)) {
    if (u < 0) {
      back.push(r`x^{2} = ${u} \;\Rightarrow\; \text{no hay solución real}`);
    } else if (isPerfectSquare(u)) {
      const s = Math.round(Math.sqrt(u));
      back.push(r`x^{2} = ${u} \;\Rightarrow\; x = \pm ${s}`);
      sols.push(String(s), String(-s));
      solsTex.push(String(s), String(-s));
    } else {
      back.push(r`x^{2} = ${u} \;\Rightarrow\; x = \pm\sqrt{${u}}`);
      sols.push(`sqrt(${u})`, `-sqrt(${u})`);
      solsTex.push(`\\sqrt{${u}}`, `-\\sqrt{${u}}`);
    }
  }
  const none = sols.length === 0;
  const steps: SolutionStep[] = [
    step(
      r`Observa que el exponente $4$ es el doble de $2$. Con el cambio $u = x^2$ se tiene $x^4 = u^2$, y la ecuación se vuelve cuadrática en $u$.`,
      r`${fmt.quadratic(A, B, C, 'u')} = 0`,
    ),
    ...qsteps,
    step(
      r`Deshaz el cambio: cada valor de $u$ es un valor de $x^2$. Para cada uno, saca raíz cuadrada con $\pm$ (si es positivo); si es negativo, ningún número real al cuadrado da ese valor.`,
      back.join(r` \qquad `),
      { prompt: r`¿Cuántas soluciones reales tiene la ecuación en total?`, answer: ans.num(sols.length) },
    ),
    step(
      none ? r`Ninguna de las dos soluciones de $u$ da una $x$ real: la ecuación no tiene solución real.` : r`Reúne todas las soluciones reales.`,
      none ? r`\text{sin solución real}` : setLine(solsTex),
    ),
  ];
  return {
    variant: 'bicuadrada',
    statement: r`Resuelve en los números reales: $${lhs} = 0$.${none ? ' Si no hay solución real, indícalo.' : ' Escribe todas las soluciones reales.'}${kind === 'irracional' ? ' Deja los radicales sin aproximar.' : ''}`,
    answer: none ? ans.noSolution({ label: 'x' }) : ans.set(sols, { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
    seconds: level === 1 ? 120 : 170,
    hints: [
      r`Escribe $x^4 = (x^2)^2$ y haz la sustitución $u = x^2$: obtienes una ecuación cuadrática en $u$.`,
      r`Al terminar, regresa a $x$: cada solución positiva de $u$ da dos valores, $x = \pm\sqrt{u}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: factorización de un polinomio                                  */
/* -------------------------------------------------------------------------- */

function factorizacion(rng: Rng, level: Level): Problem {
  type Kind = 'comun' | 'agrupacion' | 'cuartica' | 'comun-coef';
  const kind: Kind = level === 1 ? 'comun' : level === 2 ? rng.pick(['agrupacion', 'agrupacion', 'comun'] as const) : rng.pick(['cuartica', 'comun-coef', 'agrupacion'] as const);

  if (kind === 'comun' || kind === 'comun-coef') {
    const k = kind === 'comun' ? 1 : rng.pick([2, 3, 4]);
    let r1 = 2, r2 = -3;
    for (let i = 0; i < 100; i++) {
      r1 = rng.intNZ(-6, 6);
      r2 = rng.intNZ(-6, 6);
      if (r1 !== r2) break;
    }
    const [lo, hi] = r1 < r2 ? [r1, r2] : [r2, r1];
    const poly = [k, -k * (lo + hi), k * lo * hi, 0]; // k x³ − k(r1+r2) x² + k r1 r2 x
    const lhs = fmt.terms([[poly[0], 'x^{3}'], [poly[1], 'x^{2}'], [poly[2], 'x']]);
    const lhsEx = ex.terms([[poly[0], 'x^3'], [poly[1], 'x^2'], [poly[2], 'x']]);
    const inner = fmt.quadratic(1, -(lo + hi), lo * hi, 'x');
    const kx = k === 1 ? 'x' : `${k}x`;
    const { steps: qsteps } = quadSteps(1, -(lo + hi), lo * hi, 'x');
    return {
      variant: 'factorizacion',
      statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones.`,
      answer: ans.set([0, lo, hi], { label: 'x' }),
      oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
      seconds: 110,
      hints: [
        r`No pases términos ni dividas entre $x$ (perderías la solución $x = 0$): saca **factor común**.`,
        r`El factor que queda es un trinomio; factorízalo y usa la propiedad del producto cero.`,
      ],
      solution: [
        step(
          r`Todos los términos tienen el factor común $${kx}$. Sácalo (no dividas entre $x$: así no pierdes la solución $x = 0$).`,
          r`${kx}\left(${inner}\right) = 0`,
          { prompt: r`¿Cuál es el término constante del trinomio que queda entre paréntesis?`, answer: ans.num(lo * hi) },
        ),
        step(
          r`Propiedad del producto cero: iguala cada factor a $0$. El primero da $x = 0$; el segundo es un trinomio que se resuelve aparte.`,
          r`${kx === 'x' ? 'x = 0' : `${kx} = 0 \;\Rightarrow\; x = 0`} \qquad \text{y} \qquad ${inner} = 0`,
        ),
        ...qsteps,
        step(r`Reúne las tres soluciones.`, setLine(['0', String(lo), String(hi)].sort((p, q) => Number(p) - Number(q)))),
      ],
    };
  }

  if (kind === 'agrupacion') {
    // x³ + a x² − b² x − a b² = (x + a)(x − b)(x + b)
    let a = 2, b = 3;
    for (let i = 0; i < 100; i++) {
      a = rng.intNZ(-6, 6);
      b = rng.int(2, 6);
      if (Math.abs(a) !== b) break;
    }
    const b2 = b * b;
    const lhs = fmt.terms([[1, 'x^{3}'], [a, 'x^{2}'], [-b2, 'x'], [-a * b2, '']]);
    const lhsEx = ex.terms([[1, 'x^3'], [a, 'x^2'], [-b2, 'x'], [-a * b2, '']]);
    const rootsAll = [-a, b, -b].sort((p, q) => p - q);
    const binom = fmt.linear(1, a, 'x');
    return {
      variant: 'factorizacion',
      statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones.`,
      answer: ans.set(rootsAll, { label: 'x' }),
      oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
      seconds: 150,
      hints: [
        r`Hay cuatro términos: agrúpalos de dos en dos y saca factor común en cada grupo; debe aparecer el mismo binomio.`,
        r`Después de sacar el binomio común, uno de los factores es una diferencia de cuadrados.`,
      ],
      solution: [
        step(
          r`Agrupa los términos de dos en dos y saca el factor común de cada grupo.`,
          r`x^{2}(${binom}) ${fmt.signed(-b2)}(${binom}) = 0`,
        ),
        step(
          r`Los dos grupos comparten el binomio $${binom}$. Sácalo como factor común.`,
          r`(${binom})(x^{2} - ${b2}) = 0`,
          { prompt: r`En el factor $x^2 - \square$, ¿qué número va en el cuadro?`, answer: ans.num(b2) },
        ),
        step(r`$x^2 - ${b2}$ es una diferencia de cuadrados: $x^2 - ${b}^2 = (x - ${b})(x + ${b})$.`, r`(${binom})(x - ${b})(x + ${b}) = 0`),
        step(r`Propiedad del producto cero: iguala cada factor a $0$.`, setLine(rootsAll.map(String))),
      ],
    };
  }

  // 'cuartica': x⁴ + a x³ − b² x² − a b² x = x (x + a)(x − b)(x + b)
  let a = 2, b = 3;
  for (let i = 0; i < 100; i++) {
    a = rng.intNZ(-5, 5);
    b = rng.int(2, 5);
    if (Math.abs(a) !== b) break;
  }
  const b2 = b * b;
  const lhs = fmt.terms([[1, 'x^{4}'], [a, 'x^{3}'], [-b2, 'x^{2}'], [-a * b2, 'x']]);
  const lhsEx = ex.terms([[1, 'x^4'], [a, 'x^3'], [-b2, 'x^2'], [-a * b2, 'x']]);
  const rootsAll = [0, -a, b, -b].sort((p, q) => p - q);
  const binom = fmt.linear(1, a, 'x');
  return {
    variant: 'factorizacion',
    statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones.`,
    answer: ans.set(rootsAll, { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
    seconds: 200,
    hints: [
      r`Empieza sacando el factor común de todos los términos (hay una $x$ en todos).`,
      r`Dentro del paréntesis quedan cuatro términos: agrúpalos de dos en dos.`,
    ],
    solution: [
      step(r`Saca factor común $x$ (sin dividir entre $x$, para no perder la solución $x = 0$).`, r`x\left(${fmt.terms([[1, 'x^{3}'], [a, 'x^{2}'], [-b2, 'x'], [-a * b2, '']])}\right) = 0`),
      step(
        r`Dentro del paréntesis, agrupa de dos en dos y saca el factor común de cada grupo.`,
        r`x\left[x^{2}(${binom}) ${fmt.signed(-b2)}(${binom})\right] = 0`,
      ),
      step(r`Saca el binomio común $${binom}$.`, r`x(${binom})(x^{2} - ${b2}) = 0`, {
        prompt: r`¿Qué número se resta a $x^2$ en el último factor?`,
        answer: ans.num(b2),
      }),
      step(r`Factoriza la diferencia de cuadrados $x^2 - ${b2} = (x - ${b})(x + ${b})$.`, r`x(${binom})(x - ${b})(x + ${b}) = 0`),
      step(r`Propiedad del producto cero: iguala cada factor a $0$.`, setLine(rootsAll.map(String))),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cambio de variable general                                     */
/* -------------------------------------------------------------------------- */

function sustitucion(rng: Rng, level: Level): Problem {
  type Kind = 'lineal' | 'raiz' | 'fraccionario';
  const kind: Kind = level === 2 ? rng.pick(['lineal', 'raiz'] as const) : rng.pick(['fraccionario', 'raiz', 'lineal'] as const);

  if (kind === 'lineal') {
    // a(x + k)² + B(x + k) + C = 0
    const a = level === 3 ? rng.pick([1, 2, 3]) : 1;
    let k = 2, u1 = 1, u2 = 3;
    for (let i = 0; i < 200; i++) {
      k = rng.intNZ(-5, 5);
      [u1, u2] = rng.distinctInts(2, -6, 6, [0]);
      const [A, B, C] = quadFromRoots(a, u1, u2);
      if (Math.abs(B) > 40 || Math.abs(C) > 100) continue;
      break;
    }
    const [A, B, C] = quadFromRoots(a, u1, u2);
    const base = fmt.linear(1, k, 'x');
    const baseEx = ex.linear(1, k, 'x');
    const lhs = fmt.terms([[A, `(${base})^{2}`], [B, `(${base})`], [C, '']]);
    const lhsEx = ex.terms([[A, `(${baseEx})^2`], [B, `(${baseEx})`], [C, '']]);
    const xs = [u1 - k, u2 - k].sort((p, q) => p - q);
    const { steps: qsteps } = quadSteps(A, B, C, 'u');
    return {
      variant: 'sustitucion',
      statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones.`,
      answer: ans.set(xs, { label: 'x' }),
      oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
      seconds: 150,
      hints: [
        r`No desarrolles los paréntesis: el binomio $${base}$ se repite. Llámalo $u$.`,
        r`Resuelve para $u$ y luego regresa: $x = u ${fmt.signed(-k)}$.`,
      ],
      solution: [
        step(r`El binomio $${base}$ aparece dos veces. Haz el cambio $u = ${base}$.`, r`${fmt.quadratic(A, B, C, 'u')} = 0`),
        ...qsteps,
        step(
          r`Deshaz el cambio para cada valor: $x = u ${fmt.signed(-k)}$.`,
          [u1, u2]
            .sort((p, q) => p - q)
            .map((u) => r`${base} = ${u} \Rightarrow x = ${u - k}`)
            .join(r` \qquad `),
          { prompt: r`¿Cuánto vale $x$ si $u = ${Math.min(u1, u2)}$?`, answer: ans.num(Math.min(u1, u2) - k) },
        ),
        step(r`Reúne las soluciones.`, setLine(xs.map(String))),
      ],
    };
  }

  if (kind === 'raiz') {
    // x − m√x + n = 0  (u = √x ≥ 0).  Nivel 3: una raíz negativa que se descarta.
    const extra = level === 3 && rng.bool(0.6);
    let u1 = 2, u2 = 3;
    for (let i = 0; i < 100; i++) {
      u1 = rng.int(1, 6);
      u2 = extra ? -rng.int(1, 4) : rng.int(1, 6);
      if (u1 !== u2 && u1 + u2 !== 0) break;
    }
    const m = u1 + u2;
    const n = u1 * u2;
    const lhs = fmt.terms([[1, 'x'], [-m, r`\sqrt{x}`], [n, '']]);
    const lhsEx = ex.terms([[1, 'x'], [-m, 'sqrt(x)'], [n, '']]);
    const good = [u1, u2].filter((u) => u > 0).map((u) => u * u).sort((p, q) => p - q);
    const { steps: qsteps } = quadSteps(1, -m, n, 'u');
    const steps: SolutionStep[] = [
      step(
        r`Como $x = (\sqrt{x})^2$, haz el cambio $u = \sqrt{x}$ (recuerda que $u \ge 0$). La ecuación se vuelve cuadrática en $u$.`,
        r`${fmt.quadratic(1, -m, n, 'u')} = 0`,
      ),
      ...qsteps,
    ];
    if (extra) {
      steps.push(
        step(
          r`Como $u = \sqrt{x}$ no puede ser negativo, descarta $u = ${Math.min(u1, u2)}$. Con $u = ${Math.max(u1, u2)}$ se tiene $\sqrt{x} = ${Math.max(u1, u2)}$, así que $x = ${Math.max(u1, u2)}^2$.`,
          r`x = ${good[0]}`,
          { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(good[0]) },
        ),
        step(
          r`Comprueba en la ecuación original: con $x = ${good[0]}$ se tiene $\sqrt{x} = ${Math.max(u1, u2)}$.`,
          r`${good[0]} ${fmt.signed(-m * Math.max(u1, u2))} ${fmt.signed(n)} = 0 \;${CHECK}`,
        ),
      );
    } else {
      steps.push(
        step(
          r`Deshaz el cambio: $x = u^2$ para cada valor de $u$ (ambos son positivos, así que sirven).`,
          [u1, u2]
            .sort((p, q) => p - q)
            .map((u) => r`\sqrt{x} = ${u} \Rightarrow x = ${u * u}`)
            .join(r` \qquad `),
          { prompt: r`¿Cuánto vale $x$ si $u = ${Math.min(u1, u2)}$?`, answer: ans.num(Math.min(u1, u2) ** 2) },
        ),
        step(r`Reúne las soluciones.`, setLine(good.map(String))),
      );
    }
    return {
      variant: 'sustitucion',
      statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones que cumplan la ecuación original.`,
      answer: ans.set(good, { label: 'x' }),
      oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
      seconds: 150,
      hints: [
        r`Escribe $x$ como $(\sqrt{x})^2$ y llama $u$ a $\sqrt{x}$.`,
        r`Recuerda que $\sqrt{x}$ no puede ser negativo: revisa cada valor de $u$ antes de elevar al cuadrado.`,
      ],
      solution: steps,
    };
  }

  // 'fraccionario': x^{2/3} − m x^{1/3} + n = 0, u = x^{1/3}
  let u1 = 2, u2 = 3;
  for (let i = 0; i < 100; i++) {
    [u1, u2] = rng.distinctInts(2, 1, 4);
    if (u1 !== u2) break;
  }
  const m = u1 + u2;
  const n = u1 * u2;
  const lhs = fmt.terms([[1, r`x^{\frac{2}{3}}`], [-m, r`x^{\frac{1}{3}}`], [n, '']]);
  const lhsEx = ex.terms([[1, 'root(3, x)^2'], [-m, 'root(3, x)'], [n, '']]);
  const xs = [u1 ** 3, u2 ** 3].sort((p, q) => p - q);
  const { steps: qsteps } = quadSteps(1, -m, n, 'u');
  return {
    variant: 'sustitucion',
    statement: r`Resuelve la ecuación: $${lhs} = 0$. Escribe todas las soluciones.`,
    answer: ans.set(xs, { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: '0', var: 'x' },
    seconds: 170,
    hints: [
      r`Observa que $x^{2/3} = \left(x^{1/3}\right)^2$. Llama $u$ a $x^{1/3}$.`,
      r`Al final, para despejar $x$ eleva al cubo: si $x^{1/3} = u$, entonces $x = u^3$.`,
    ],
    solution: [
      step(
        r`Como $x^{2/3} = \left(x^{1/3}\right)^2$, haz el cambio $u = x^{1/3}$. La ecuación se vuelve cuadrática en $u$.`,
        r`${fmt.quadratic(1, -m, n, 'u')} = 0`,
      ),
      ...qsteps,
      step(
        r`Deshaz el cambio: $x^{1/3} = u$ equivale a $x = u^3$ (eleva al cubo ambos lados).`,
        [u1, u2]
          .sort((p, q) => p - q)
          .map((u) => r`x^{\frac{1}{3}} = ${u} \Rightarrow x = ${u}^{3} = ${u ** 3}`)
          .join(r` \qquad `),
        { prompt: r`¿Cuánto vale $x$ si $u = ${Math.min(u1, u2)}$?`, answer: ans.num(Math.min(u1, u2) ** 3) },
      ),
      step(r`Reúne las soluciones.`, setLine(xs.map(String))),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/tipo-cuadratico',

  lesson: {
    intro: r`Hay ecuaciones que no son cuadráticas a simple vista, pero se comportan como tales. En $x^4 - 13x^2 + 36 = 0$ el exponente mayor es el doble del menor: con $u = x^2$ queda $u^2 - 13u + 36 = 0$, que ya sabes resolver. Las ecuaciones polinomiales de grado mayor se atacan con la otra herramienta clásica: **factorizar** y usar la propiedad del producto cero.`,

    visual: {
      text: r`La curva \azul{azul} es $y = x^4 - 5x^2 + 4$. Sus soluciones son los puntos \verde{verdes} donde cruza el eje horizontal: $x = -2, -1, 1, 2$. ¿Por qué cuatro? Porque con $u = x^2$ la ecuación $\azul{u^2} - 5\naranja{u} + 4 = 0$ tiene dos soluciones, $u = 1$ y $u = 4$, y cada una da **dos** valores de $x$ (positivo y negativo).

La tabla resume el camino: cambiar de variable, resolver la cuadrática y deshacer el cambio. Hay un caso para vigilar: si $u$ resulta negativo, $x^2 = u$ no tiene solución real, y la curva no toca el eje en esa parte.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 12],
            fns: [{ expr: 'x^4 - 5x^2 + 4', color: 'azul' }],
            points: [
              { x: -2, y: 0, color: 'verde', label: r`-2` },
              { x: -1, y: 0, color: 'verde', label: r`-1` },
              { x: 1, y: 0, color: 'verde', label: r`1` },
              { x: 2, y: 0, color: 'verde', label: r`2` },
            ],
            alt: `Curva azul en forma de W que corta el eje horizontal en cuatro puntos verdes: menos dos, menos uno, uno y dos.`,
          }),
          caption: r`$y = x^4 - 5x^2 + 4$ cruza el eje en cuatro puntos: $x = \pm 1$ y $x = \pm 2$.`,
        },
        {
          figure: table({
            headers: [r`$u$`, r`$x^2 = u$`, r`$x$`],
            rows: [
              [r`$\azul{1}$`, r`$x^2 = 1$`, r`$x = \pm 1$`],
              [r`$\naranja{4}$`, r`$x^2 = 4$`, r`$x = \pm 2$`],
              [r`$-3$ (si saliera)`, r`$x^2 = -3$`, r`sin solución real`],
            ],
            alt: `Tabla: u igual a uno da equis igual a más o menos uno; u igual a cuatro da equis igual a más o menos dos; u igual a menos tres no da solución real.`,
          }),
          caption: r`Cada $u$ positivo da dos valores de $x$; un $u$ negativo no da ninguno.`,
        },
      ],
    },

    auditory: {
      script:
        'Algunas ecuaciones parecen difíciles, pero esconden una cuadrática. Imagina una ecuación con equis a la cuarta, equis al cuadrado y un número. ' +
        'Fíjate: equis a la cuarta es equis al cuadrado, elevado al cuadrado. Entonces puedes inventar una letra nueva, ele, que valga equis al cuadrado. ' +
        'La ecuación se convierte en ele al cuadrado, más algo por ele, más un número: una cuadrática normal. La resuelves, y obtienes valores para ele. ' +
        'Pero todavía no terminas: ele era equis al cuadrado. Así que para cada valor positivo de ele, sacas raíz cuadrada y recuerdas los dos signos, más y menos. ' +
        'Si ele sale negativo, no hay ninguna equis real. ' +
        'Cuando la ecuación es un polinomio de grado tres o más, otra estrategia es factorizar: sacas factor común, agrupas o usas diferencia de cuadrados, y luego igualas cada factor a cero. ' +
        'Nunca dividas entre equis, porque podrías perder una solución.',
      mnemonic: 'Si ves la mitad del exponente, haz un cambio: resuelve en la letra nueva y regresa.',
      selfTalk: 'Explica por qué, después de resolver para la letra nueva, cada solución positiva da dos valores de equis.',
    },

    reading: {
      text: r`**Ecuaciones de tipo cuadrático.** Una ecuación es de tipo cuadrático si puede escribirse como $a\,u^2 + b\,u + c = 0$, donde $u$ es una expresión en $x$ (por ejemplo $x^2$, $x + 3$, $\sqrt{x}$ o $x^{1/3}$) y $a \neq 0$.

**Procedimiento.**

1. Identifica la expresión $u$ cuyo cuadrado aparece también como término.
2. Sustituye y resuelve la ecuación cuadrática en $u$ (por factorización o con la fórmula general).
3. **Deshaz el cambio**: resuelve $u = $ (la expresión en $x$) para cada valor de $u$.
4. Verifica las soluciones en la ecuación original cuando haya radicales o restricciones.

**Ecuaciones polinomiales por factorización.** Lleva todo a un lado, deja $0$ en el otro y factoriza: factor común, agrupación de términos, diferencia de cuadrados o trinomios. Luego aplica la propiedad del producto cero: $AB = 0 \Rightarrow A = 0$ o $B = 0$.

**Notas.**

- Para $u = x^2$: si $u > 0$, $x = \pm\sqrt{u}$; si $u = 0$, $x = 0$; si $u < 0$, no hay solución real.
- Para $u = \sqrt{x}$ se exige $u \ge 0$: los valores negativos de $u$ se descartan.
- No dividas entre $x$ en una ecuación: pierdes la solución $x = 0$. Saca factor común.`,
      terms: [
        { term: 'Ecuación bicuadrada', def: r`Ecuación de la forma $ax^4 + bx^2 + c = 0$; se resuelve con $u = x^2$.` },
        { term: 'Cambio de variable', def: r`Sustituir una expresión repetida por una letra nueva para simplificar la ecuación.` },
        { term: 'Propiedad del producto cero', def: r`Si $AB = 0$, entonces $A = 0$ o $B = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva es $y = (x^2 - 1)(x^2 - a) = x^4 - (1 + a)x^2 + a$. Mueve $a$ y cuenta en cuántos puntos corta la curva al eje horizontal (los puntos \verde{verdes} son $x = \pm\sqrt{a}$). **Predice** antes de mover: ¿qué pasa con $a = 1$? ¿Y con $a = 0$? Después consigue exactamente cuatro cruces distintos y escribe cuáles son las dos soluciones de $u$ en $u^2 - (1 + a)u + a = 0$. ¿Se puede conseguir una curva que no cruce el eje? Piensa qué signo debería tener $u$ y cuál es el menor valor posible de $a$ en el deslizador.`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: 0, max: 9, step: 1, value: 4 }],
        graph: graph({
          x: [-3.5, 3.5],
          y: [-12, 20],
          fns: [{ expr: '(x^2 - 1)*(x^2 - a)', color: 'azul' }],
          points: [
            { x: 1, y: 0, color: 'verde' },
            { x: -1, y: 0, color: 'verde' },
            { x: 'sqrt(a)', y: 0, color: 'naranja' },
            { x: '-sqrt(a)', y: 0, color: 'naranja' },
          ],
          alt: `Curva azul en forma de W, gráfica de equis cuadrada menos uno por equis cuadrada menos a. Los puntos verdes en equis igual a uno y menos uno, y los naranjas en más y menos la raíz de a, son los cruces con el eje horizontal.`,
        }),
        readouts: [
          { label: r`$u_1 = 1$, $u_2 = a$`, expr: 'a', decimals: 0 },
          { label: r`Cruces en $\pm\sqrt{a}$`, expr: 'sqrt(a)', decimals: 2 },
        ],
        prompt: r`Los puntos \verde{verdes} vienen de $u = 1$ y los \naranja{naranjas} de $u = a$ en $u = x^2$. Mueve $a$ y observa cuándo coinciden.`,
      },
    },

    formulas: [
      r`ax^{4} + bx^{2} + c = 0 \;\Rightarrow\; u = x^{2},\; au^{2} + bu + c = 0`,
      r`x^{2} = u \;\Rightarrow\; x = \pm\sqrt{u} \quad (u \ge 0)`,
      r`AB = 0 \;\Rightarrow\; A = 0 \ \text{o}\ B = 0`,
    ],

    mistakes: [
      {
        wrong: r`$u = 4 \;\Rightarrow\; x = 4$ (se olvida deshacer el cambio)`,
        right: r`$x^2 = 4 \;\Rightarrow\; x = \pm 2$`,
        why: r`$u$ es $x^2$, no $x$. Después de resolver para $u$, regresa a $x$ y recuerda que la raíz cuadrada tiene dos signos.`,
      },
      {
        wrong: r`$x^3 - 5x^2 + 6x = 0 \;\Rightarrow\; x^2 - 5x + 6 = 0$ (se divide entre $x$)`,
        right: r`$x(x - 2)(x - 3) = 0 \;\Rightarrow\; x = 0,\ 2,\ 3$`,
        why: r`Dividir entre $x$ pierde la solución $x = 0$. Saca $x$ como factor común en lugar de cancelarla.`,
      },
      {
        wrong: r`$x^4 + 5x^2 + 4 = 0 \;\Rightarrow\; u = -1,\ -4 \;\Rightarrow\; x = \pm 1,\ \pm 2$`,
        right: r`$x^2 = -1$ y $x^2 = -4$ no tienen solución real.`,
        why: r`Un cuadrado real nunca es negativo. Si $u$ sale negativo, ese valor no produce soluciones reales.`,
      },
    ],

    realWorld: r`Los cambios de variable aparecen al resolver ecuaciones de vibraciones y de ingeniería (donde sale $x^4$), y factorizar polinomios de grado mayor es la base para hallar los ceros de funciones polinomiales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['bicuadrada', 'factorizacion'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'factorizacion':
        return factorizacion(rng, level);
      case 'sustitucion':
        return sustitucion(rng, level);
      default:
        return bicuadrada(rng, level);
    }
  },
});
