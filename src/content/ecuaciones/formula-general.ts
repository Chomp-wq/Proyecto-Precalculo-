/**
 * Fórmula general y discriminante de una ecuación cuadrática.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd, simplifySqrt, quadraticRoots } from '@/content/kit';
import type { AnswerSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['resolver', 'forma-no-estandar', 'discriminante', 'parametro'] as const;
type Variant = (typeof VARIANTS)[number];

type Kind = 'racionales' | 'irracionales' | 'doble' | 'ninguna';

interface Abc {
  a: number;
  b: number;
  c: number;
}

const disc = ({ a, b, c }: Abc): number => b * b - 4 * a * c;

function kindOf(abc: Abc): Kind {
  const D = disc(abc);
  if (D < 0) return 'ninguna';
  if (D === 0) return 'doble';
  return Number.isInteger(Math.sqrt(D)) ? 'racionales' : 'irracionales';
}

/** Elige a, b, c con el tipo de soluciones pedido. */
function pickAbc(rng: Rng, level: Level, kind: Kind): Abc {
  const maxA = level === 1 ? 2 : level === 2 ? 4 : 6;
  const maxB = level === 1 ? 6 : level === 2 ? 9 : 12;
  const maxC = level === 1 ? 6 : level === 2 ? 9 : 12;
  for (let i = 0; i < 1500; i++) {
    let abc: Abc;
    if (kind === 'doble') {
      const k = rng.intNZ(-2, 2);
      const p = rng.int(1, 3);
      const q = rng.intNZ(-4, 4);
      abc = { a: k * p * p, b: 2 * k * p * q, c: k * q * q };
    } else {
      const a = level === 1 ? rng.int(1, maxA) : rng.intNZ(-maxA, maxA);
      abc = { a, b: rng.intNZ(-maxB, maxB), c: rng.intNZ(-maxC, maxC) };
    }
    if (kindOf(abc) !== kind) continue;
    if (level < 3 && gcd(gcd(Math.abs(abc.a), Math.abs(abc.b)), Math.abs(abc.c)) !== 1) continue;
    if (Math.abs(abc.b) > 24 || Math.abs(abc.c) > 30) continue;
    if (Math.abs(abc.a) > maxA + (kind === 'doble' ? 2 : 0)) continue;
    return abc;
  }
  return kind === 'doble' ? { a: 1, b: 6, c: 9 } : kind === 'ninguna' ? { a: 1, b: 2, c: 5 } : { a: 1, b: -5, c: 6 };
}

function pickKind(rng: Rng, level: Level): Kind {
  if (level === 1) return rng.pick<Kind>(['racionales', 'irracionales', 'irracionales', 'ninguna']);
  return rng.pick<Kind>(['racionales', 'irracionales', 'irracionales', 'irracionales', 'doble', 'ninguna', 'ninguna']);
}

/** Coeficiente con su signo escrito como en una ecuación estándar. */
const stdTex = ({ a, b, c }: Abc): string => `${fmt.quadratic(a, b, c)} = 0`;

/** Pasos de la fórmula general para a x² + b x + c = 0 y la respuesta correspondiente. */
function formulaSteps({ a, b, c }: Abc): { steps: SolutionStep[]; answer: AnswerSpec } {
  const D = b * b - 4 * a * c;
  const steps: SolutionStep[] = [];
  steps.push(
    step(
      r`Identifica los coeficientes de $ax^2 + bx + c = 0$, con su signo.`,
      r`a = ${a}, \qquad b = ${b}, \qquad c = ${c}`,
      { prompt: r`¿Cuáles son $a$, $b$ y $c$? (en ese orden)`, answer: ans.tuple([a, b, c]) },
    ),
    step(
      r`Calcula el **discriminante** $D = b^2 - 4ac$, que es lo que va dentro de la raíz.`,
      r`D = ${fmt.paren(b)}^{2} - 4(${a})(${c}) = ${b * b} - ${fmt.paren(4 * a * c)} = ${D}`,
      { prompt: r`¿Cuánto vale $D = b^2 - 4ac$?`, answer: ans.num(D) },
    ),
  );

  if (D < 0) {
    steps.push(
      step(r`Como $D = ${D}$ es **negativo**, la raíz cuadrada de $D$ no es un número real: la ecuación **no tiene solución real**.`),
    );
    return { steps, answer: ans.noSolution({ label: 'x' }) };
  }

  const roots = quadraticRoots(a, b, c);
  const denom = r`2 \cdot ${fmt.paren(a)}`;
  if (D === 0) {
    steps.push(
      step(
        r`Como $D = 0$, hay una **única solución** (raíz doble): el $\pm\sqrt{D}$ no cambia nada.`,
        r`x = \frac{-${fmt.paren(b)}}{${denom}} = ${roots.roots[0].latex}`,
        { prompt: r`¿Cuánto vale $\dfrac{-b}{2a}$?`, answer: ans.frac(Frac.of(-b, 2 * a)) },
      ),
    );
    return { steps, answer: ans.set(roots.roots.map((x) => x.expr), { label: 'x' }) };
  }

  steps.push(
    step(
      r`Como $D = ${D}$ es **positivo**, hay dos soluciones reales distintas. Sustituye en la fórmula general.`,
      r`x = \frac{-${fmt.paren(b)} \pm \sqrt{${D}}}{${denom}}`,
    ),
  );
  const { coef: k, radicand: s } = simplifySqrt(D);
  if (s === 1) {
    steps.push(
      step(
        r`$${D}$ es un cuadrado perfecto: $\sqrt{${D}} = ${k}$. Calcula las dos soluciones (una con $+$ y otra con $-$).`,
        r`x = \frac{${-b} + ${k}}{${2 * a}} = ${Frac.of(-b + k, 2 * a).toLatex()} \quad \text{o} \quad x = \frac{${-b} - ${k}}{${2 * a}} = ${Frac.of(-b - k, 2 * a).toLatex()}`,
        { prompt: r`¿Cuánto vale $\sqrt{${D}}$?`, answer: ans.num(k) },
      ),
    );
  } else {
    if (k !== 1) {
      steps.push(
        step(
          r`Simplifica el radical: saca los cuadrados perfectos de $${D}$.`,
          r`\sqrt{${D}} = ${fmt.sqrt(D)}`,
          { prompt: r`Simplifica $\sqrt{${D}}$.`, answer: ans.exact(ex.sqrt(D)) },
        ),
      );
    }
    const g = gcd(gcd(Math.abs(b), k), Math.abs(2 * a));
    steps.push(
      step(
        g > 1
          ? r`Sustituye el radical simplificado y simplifica la fracción dividiendo numerador y denominador entre $${g}$.`
          : r`Sustituye el radical simplificado. La fracción ya no se puede simplificar.`,
        r`x = \frac{${-b} \pm ${fmt.sqrt(D)}}{${2 * a}} \;\Longrightarrow\; x = ${roots.roots[0].latex} \quad \text{o} \quad x = ${roots.roots[1].latex}`,
      ),
    );
  }
  return { steps, answer: ans.set(roots.roots.map((x) => x.expr), { label: 'x' }) };
}

const noteSol = r`Escribe las soluciones en forma exacta y simplificada. Si no tiene solución real, indícalo.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: resolver una ecuación en forma estándar                        */
/* -------------------------------------------------------------------------- */

function resolver(rng: Rng, level: Level): Problem {
  const abc = pickAbc(rng, level, pickKind(rng, level));
  const { steps, answer } = formulaSteps(abc);
  return {
    variant: 'resolver',
    statement: r`Resuelve con la fórmula general la ecuación $${stdTex(abc)}$. ${noteSol}`,
    answer,
    oracle: { kind: 'roots', lhs: ex.quadratic(abc.a, abc.b, abc.c), rhs: '0', var: 'x' },
    seconds: level === 1 ? 100 : 140,
    hints: [
      r`La fórmula general es $x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$. Empieza identificando $a$, $b$ y $c$ con su signo.`,
      r`Calcula primero $b^2 - 4ac$: si es negativo, no hay soluciones reales.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: hay que llevar la ecuación a la forma estándar                 */
/* -------------------------------------------------------------------------- */

function noEstandar(rng: Rng, level: Level): Problem {
  const kinds: ('lados' | 'producto' | 'x-por')[] = ['lados', 'producto', 'x-por'];
  const kind = rng.pick(kinds);
  const target = pickKind(rng, level === 1 ? 2 : level);
  let abc: Abc = pickAbc(rng, level === 1 ? 2 : level, target);
  let lhsTex = '';
  let rhsTex = '';
  let lhsEx = '';
  let rhsEx = '';
  const steps: SolutionStep[] = [];

  if (kind === 'lados') {
    // a x² + α x + c1 = β x + c2
    const alpha = rng.int(-6, 6);
    const c1 = rng.int(-8, 8);
    const beta = alpha - abc.b;
    const c2 = c1 - abc.c;
    lhsTex = fmt.terms([[abc.a, 'x^{2}'], [alpha, 'x'], [c1, '']]);
    rhsTex = fmt.terms([[beta, 'x'], [c2, '']]);
    lhsEx = ex.terms([[abc.a, 'x^2'], [alpha, 'x'], [c1, '']]);
    rhsEx = ex.terms([[beta, 'x'], [c2, '']]);
    const ops: string[] = [];
    if (beta !== 0) ops.push(r`${beta > 0 ? 'resta' : 'suma'} $${fmt.coef(Math.abs(beta), 'x')}$`);
    if (c2 !== 0) ops.push(r`${c2 > 0 ? 'resta' : 'suma'} $${Math.abs(c2)}$`);
    steps.push(
      step(r`Primero lleva la ecuación a la forma $ax^2 + bx + c = 0$: ${ops.join(' y ')} en ambos lados y reduce.`, stdTex(abc), {
        prompt: r`¿Cuánto vale el coeficiente $b$ de la forma estándar?`,
        answer: ans.num(abc.b),
      }),
    );
  } else if (kind === 'producto') {
    // (p x + a1)(x + b1) = k
    let p = 1, a1 = 1, b1 = 1, k = 1;
    for (let i = 0; i < 300; i++) {
      p = rng.pick([1, 1, 2, 3]);
      a1 = rng.intNZ(-6, 6);
      b1 = rng.intNZ(-6, 6);
      k = rng.intNZ(-12, 12);
      const cand: Abc = { a: p, b: p * b1 + a1, c: a1 * b1 - k };
      if (cand.b === 0 || cand.c === 0) continue;
      if (kindOf(cand) === 'doble' && rng.bool(0.7)) continue;
      abc = cand;
      break;
    }
    lhsTex = `(${fmt.linear(p, a1)})(${fmt.linear(1, b1)})`;
    rhsTex = `${k}`;
    lhsEx = `(${ex.linear(p, a1)})*(${ex.linear(1, b1)})`;
    rhsEx = `${k}`;
    steps.push(
      step(r`Multiplica los dos binomios y reduce.`, `${fmt.quadratic(p, p * b1 + a1, a1 * b1)} = ${k}`),
      step(r`Lleva el número del lado derecho al izquierdo (${k > 0 ? 'resta' : 'suma'} $${Math.abs(k)}$) para que el derecho sea $0$.`, stdTex(abc), {
        prompt: r`¿Cuánto vale el término independiente $c$?`,
        answer: ans.num(abc.c),
      }),
    );
  } else {
    // x (p x + a1) = k
    let p = 1, a1 = 1, k = 1;
    for (let i = 0; i < 300; i++) {
      p = rng.int(1, 4);
      a1 = rng.intNZ(-8, 8);
      k = rng.intNZ(-12, 12);
      const cand: Abc = { a: p, b: a1, c: -k };
      if (kindOf(cand) === 'doble' && rng.bool(0.7)) continue;
      abc = cand;
      break;
    }
    lhsTex = `x(${fmt.linear(p, a1)})`;
    rhsTex = `${k}`;
    lhsEx = `x*(${ex.linear(p, a1)})`;
    rhsEx = `${k}`;
    steps.push(
      step(r`Distribuye $x$ en el paréntesis.`, `${fmt.terms([[p, 'x^{2}'], [a1, 'x']])} = ${k}`),
      step(r`Lleva el número del lado derecho al izquierdo (${k > 0 ? 'resta' : 'suma'} $${Math.abs(k)}$) para que el derecho sea $0$.`, stdTex(abc), {
        prompt: r`¿Cuánto vale el término independiente $c$?`,
        answer: ans.num(abc.c),
      }),
    );
  }

  const f = formulaSteps(abc);
  return {
    variant: 'forma-no-estandar',
    statement: r`Resuelve con la fórmula general la ecuación $${lhsTex} = ${rhsTex}$. ${noteSol}`,
    answer: f.answer,
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: 170,
    hints: [
      r`Antes de usar la fórmula, escribe la ecuación como $ax^2 + bx + c = 0$ (el lado derecho debe ser $0$).`,
      r`Con $a$, $b$ y $c$ identificados, calcula $b^2 - 4ac$ y sustituye en la fórmula.`,
    ],
    solution: [...steps, ...f.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: calcular el discriminante y decidir cuántas soluciones hay     */
/* -------------------------------------------------------------------------- */

function discriminante(rng: Rng, level: Level): Problem {
  const kind = rng.pick<Kind>(['racionales', 'irracionales', 'doble', 'ninguna', 'ninguna']);
  const abc = pickAbc(rng, level, kind);
  const D = disc(abc);
  const count = D > 0 ? 2 : D === 0 ? 1 : 0;
  let stmtEq = stdTex(abc);
  const steps: SolutionStep[] = [];

  if (level === 3 && rng.bool(0.6)) {
    // a x² + b x = −c  →  hay que llevarla a la forma estándar
    stmtEq = r`${fmt.terms([[abc.a, 'x^{2}'], [abc.b, 'x']])} = ${-abc.c}`;
    steps.push(
      step(r`Lleva la ecuación a la forma $ax^2 + bx + c = 0$ pasando $${-abc.c}$ al lado izquierdo.`, stdTex(abc), {
        prompt: r`¿Cuánto vale $c$?`,
        answer: ans.num(abc.c),
      }),
    );
  }

  steps.push(
    step(r`Identifica los coeficientes, con su signo.`, r`a = ${abc.a}, \qquad b = ${abc.b}, \qquad c = ${abc.c}`),
    step(
      r`Calcula el discriminante $D = b^2 - 4ac$.`,
      r`D = ${fmt.paren(abc.b)}^{2} - 4(${abc.a})(${abc.c}) = ${abc.b * abc.b} - ${fmt.paren(4 * abc.a * abc.c)} = ${D}`,
      { prompt: r`¿Cuánto vale $b^2$?`, answer: ans.num(abc.b * abc.b) },
    ),
    step(
      D > 0
        ? r`$D > 0$: la ecuación tiene **dos** soluciones reales distintas.`
        : D === 0
          ? r`$D = 0$: la ecuación tiene **una** solución real (raíz doble).`
          : r`$D < 0$: la ecuación **no tiene** soluciones reales.`,
      r`D = ${D} \;${D > 0 ? '>' : D === 0 ? '=' : '<'}\; 0 \;\Longrightarrow\; ${count} \text{ ${count === 1 ? 'solución real' : 'soluciones reales'}}`,
    ),
  );

  return {
    variant: 'discriminante',
    statement: r`Para la ecuación $${stmtEq}$, calcula el discriminante $b^2 - 4ac$ (sin resolverla) y di cuántas soluciones reales tiene.`,
    answer: ans.multi([
      [r`Discriminante $b^2 - 4ac =$`, ans.num(D)],
      [r`Número de soluciones reales`, ans.num(count)],
    ]),
    oracle: [
      { kind: 'value', expr: `(${abc.b})^2 - 4*(${abc.a})*(${abc.c})`, part: 0 },
      { kind: 'value', expr: `${count}`, part: 1 },
    ],
    seconds: 90,
    hints: [
      r`Primero escribe la ecuación como $ax^2 + bx + c = 0$ e identifica $a$, $b$ y $c$ con su signo.`,
      r`Si $D > 0$ hay dos soluciones reales; si $D = 0$, una; si $D < 0$, ninguna.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: un parámetro que controla el número de soluciones              */
/* -------------------------------------------------------------------------- */

function parametro(rng: Rng, level: Level): Problem {
  const shape = rng.pick<'k-const' | 'k-lead' | 'k-lineal'>(level === 2 ? ['k-const', 'k-const', 'k-lineal'] : ['k-const', 'k-lead', 'k-lineal']);

  if (shape === 'k-const') {
    // x² + b x + k = 0  →  k = b²/4
    const b = level === 2 ? 2 * rng.intNZ(-6, 6) : rng.intNZ(-11, 11);
    const k = Frac.of(b * b, 4);
    return {
      variant: 'parametro',
      statement: r`¿Para qué valor de $k$ la ecuación $${fmt.quadratic(1, b, 0)} + k = 0$ tiene exactamente una solución real? ${level === 3 && !k.isInt() ? r`Escribe la respuesta como fracción simplificada.` : ''}`,
      answer: ans.frac(k),
      oracle: { kind: 'roots', lhs: `(${b})^2 - 4*1*k`, rhs: '0', var: 'k' },
      seconds: 90,
      hints: [r`Una única solución real ocurre cuando el discriminante es cero.`, r`Identifica $a = 1$, $b = ${b}$, $c = k$ y resuelve $b^2 - 4ac = 0$ para $k$.`],
      solution: [
        step(r`Una ecuación cuadrática tiene exactamente una solución real cuando su discriminante es cero: $D = b^2 - 4ac = 0$.`),
        step(r`Identifica los coeficientes: el término independiente es $k$.`, r`a = 1, \qquad b = ${b}, \qquad c = k`),
        step(r`Escribe y simplifica la condición $D = 0$.`, r`${fmt.paren(b)}^{2} - 4(1)(k) = 0 \;\Longrightarrow\; ${b * b} - 4k = 0`, {
          prompt: r`¿Cuánto vale $b^2$?`,
          answer: ans.num(b * b),
        }),
        step(r`Despeja $k$.`, r`4k = ${b * b} \;\Longrightarrow\; k = ${fmt.frac(b * b, 4)}`),
      ],
    };
  }

  if (shape === 'k-lead') {
    // k x² + b x + c = 0  →  k = b²/(4c)
    let b = 6, c = 3;
    for (let i = 0; i < 400; i++) {
      b = rng.intNZ(-10, 10);
      c = rng.intNZ(-8, 8);
      if (level === 3 || (b * b) % (4 * c) === 0) break;
    }
    const k = Frac.of(b * b, 4 * c);
    return {
      variant: 'parametro',
      statement: r`¿Para qué valor de $k$ la ecuación $${fmt.terms([[1, 'kx^{2}'], [b, 'x'], [c, '']])} = 0$ tiene exactamente una solución real? ${k.isInt() ? '' : r`Escribe la respuesta como fracción simplificada.`}`,
      answer: ans.frac(k),
      oracle: { kind: 'roots', lhs: `(${b})^2 - 4*k*(${c})`, rhs: '0', var: 'k' },
      seconds: 120,
      hints: [r`Una única solución real ocurre cuando $b^2 - 4ac = 0$.`, r`Aquí $a = k$, $b = ${b}$ y $c = ${c}$. Despeja $k$ de la condición.`],
      solution: [
        step(r`Una ecuación cuadrática tiene exactamente una solución real cuando su discriminante es cero. (Si $k = 0$ la ecuación ya no sería cuadrática.)`),
        step(r`Identifica los coeficientes.`, r`a = k, \qquad b = ${b}, \qquad c = ${c}`),
        step(r`Escribe la condición $D = 0$.`, r`${fmt.paren(b)}^{2} - 4k(${c}) = 0 \;\Longrightarrow\; ${fmt.terms([[b * b, ''], [-4 * c, 'k']])} = 0`, {
          prompt: r`¿Cuánto vale $4c$?`,
          answer: ans.num(4 * c),
        }),
        step(r`Despeja $k$.`, r`${fmt.coef(4 * c, 'k')} = ${b * b} \;\Longrightarrow\; k = ${fmt.frac(b * b, 4 * c)}`),
      ],
    };
  }

  // x² + k x + n² = 0 → k = ±2n
  const n = rng.int(2, 9);
  const c = n * n;
  return {
    variant: 'parametro',
    statement: r`Halla **todos** los valores de $k$ para los que la ecuación $x^{2} + kx + ${c} = 0$ tiene exactamente una solución real. Escribe los valores separados por comas.`,
    answer: ans.set([2 * n, -2 * n], { label: 'k' }),
    oracle: { kind: 'roots', lhs: `k^2 - 4*1*${c}`, rhs: '0', var: 'k' },
    seconds: 110,
    hints: [r`Una única solución real ocurre cuando $b^2 - 4ac = 0$, con $b = k$.`, r`Te queda $k^2 = ${4 * c}$: aplica la propiedad de la raíz cuadrada y recuerda el $\pm$.`],
    solution: [
      step(r`Una ecuación cuadrática tiene exactamente una solución real cuando su discriminante es cero.`),
      step(r`Aquí $a = 1$, $b = k$ y $c = ${c}$. Escribe $D = 0$.`, r`k^{2} - 4(1)(${c}) = 0 \;\Longrightarrow\; k^{2} = ${4 * c}`, {
        prompt: r`¿Cuánto vale $4ac$?`,
        answer: ans.num(4 * c),
      }),
      step(r`Aplica la propiedad de la raíz cuadrada: hay dos valores de $k$.`, r`k = \pm\sqrt{${4 * c}} = \pm ${2 * n}`),
      step(r`Comprobación: con $k = ${2 * n}$ queda $(x + ${n})^2 = 0$ y con $k = -${2 * n}$ queda $(x - ${n})^2 = 0$; las dos tienen una sola solución.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/formula-general',

  lesson: {
    intro: r`La **fórmula general** resuelve cualquier ecuación cuadrática $ax^2 + bx + c = 0$ (con $a \neq 0$), tenga o no factorización sencilla. Lo que va dentro de la raíz, $b^2 - 4ac$, se llama **discriminante** y, antes de calcular nada más, ya te dice cuántas soluciones reales hay: dos, una o ninguna.`,

    visual: {
      text: r`Cada parábola muestra un caso del discriminante. La parábola \azul{azul}, $y = x^2 - 2x - 3$, cruza el eje horizontal en dos puntos \rojo{rojos} (hay dos soluciones): $D = 16 > 0$. La \verde{verde}, $y = x^2 - 2x + 1$, solo **toca** el eje en su vértice (una solución, raíz doble): $D = 0$. La \naranja{naranja}, $y = x^2 - 2x + 3$, está completamente por encima del eje: no hay solución real, $D = -8 < 0$.

El discriminante mide, en cierto modo, qué tan por debajo del eje queda el vértice: cuanto mayor es $D$, más «se hunde» la parábola bajo el eje y más separadas quedan las soluciones, que en la fórmula son $\dfrac{-b \pm \sqrt{D}}{2a}$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 5],
            y: [-5, 9],
            fns: [
              { expr: 'x^2 - 2x - 3', color: 'azul', label: r`D = 16` },
              { expr: 'x^2 - 2x + 1', color: 'verde', label: r`D = 0` },
              { expr: 'x^2 - 2x + 3', color: 'naranja', label: r`D = -8` },
            ],
            points: [
              { x: -1, y: 0, color: 'rojo' },
              { x: 3, y: 0, color: 'rojo' },
              { x: 1, y: 0, color: 'rojo' },
            ],
            alt: `Tres parábolas del mismo tamaño. La azul cruza el eje horizontal en menos uno y tres; la verde lo toca solo en uno; la naranja queda por encima del eje y no lo toca.`,
          }),
          caption: r`\azul{$D > 0$}: dos cruces. \verde{$D = 0$}: un punto de contacto. \naranja{$D < 0$}: sin contacto.`,
        },
        {
          figure: table({
            headers: [r`Discriminante $D = b^2 - 4ac$`, r`Soluciones reales`, r`La parábola…`],
            rows: [
              [r`$D > 0$`, r`Dos distintas`, r`corta el eje $x$ en dos puntos`],
              [r`$D = 0$`, r`Una (raíz doble)`, r`toca el eje $x$ en un punto`],
              [r`$D < 0$`, r`Ninguna`, r`no toca el eje $x$`],
            ],
            alt: `Tabla con tres casos del discriminante: positivo con dos soluciones reales distintas, cero con una solución doble y negativo con ninguna solución real.`,
          }),
          caption: r`El signo de $D$ decide el número de soluciones reales.`,
        },
      ],
    },

    auditory: {
      script:
        'La fórmula general es la herramienta que siempre funciona para una ecuación cuadrática. Si la ecuación es a equis cuadrada más be equis más ce igual a cero, las soluciones son: menos be, más o menos la raíz cuadrada de be al cuadrado menos cuatro a ce, y todo eso dividido entre dos a. ' +
        'Fíjate en lo que está dentro de la raíz. Se llama discriminante, y es el que decide el destino de la ecuación. Si es positivo, la raíz existe y el más o menos produce dos soluciones distintas. Si es cero, el más o menos no cambia nada y hay una sola solución. Y si es negativo, no existe la raíz cuadrada de un número negativo entre los reales, así que no hay solución real. ' +
        'Para usarla, deja cero en un lado e identifica a, be y ce con su signo. Calcula el discriminante con cuidado: si be es negativo, al elevarlo al cuadrado queda positivo. Por último, simplifica el radical y reduce la fracción.',
      mnemonic: 'Menos be, más o menos raíz de be cuadrada menos cuatro a ce, todo sobre dos a.',
      selfTalk: '¿Qué te dice el signo del discriminante sobre la gráfica de la parábola y sobre el número de soluciones reales?',
    },

    reading: {
      text: r`**Fórmula general.** Las soluciones de $ax^2 + bx + c = 0$, con $a \neq 0$, son

$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}.$$

Se obtiene completando el cuadrado en la ecuación general.

**Discriminante.** $D = b^2 - 4ac$.

- Si $D > 0$: dos soluciones reales distintas. Si además $D$ es un cuadrado perfecto, son racionales.
- Si $D = 0$: una solución real (raíz doble), $x = -\dfrac{b}{2a}$.
- Si $D < 0$: ninguna solución real.

**Procedimiento.**

1. Escribe la ecuación en la forma $ax^2 + bx + c = 0$.
2. Identifica $a$, $b$ y $c$ **con su signo**.
3. Calcula $D = b^2 - 4ac$ y decide cuántas soluciones reales hay.
4. Sustituye en la fórmula, simplifica el radical $\sqrt{D}$ y reduce la fracción.

**Notas.**

- $-b$ significa el opuesto de $b$: si $b = -5$, entonces $-b = 5$.
- $b^2$ es siempre no negativo, aunque $b$ sea negativo: $(-5)^2 = 25$.
- Toda la expresión del numerador se divide entre $2a$, no solo el radical.
- Para saber **cuántas** soluciones hay basta con el signo de $D$: no hace falta resolver.`,
      terms: [
        { term: 'Discriminante', def: r`El número $b^2 - 4ac$; su signo indica cuántas soluciones reales tiene la ecuación cuadrática.` },
        { term: 'Raíz doble', def: r`Solución que se repite, cuando $D = 0$.` },
        { term: 'Fórmula general', def: r`$x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $b$ y $c$ define la parábola $y = x^2 + bx + c$ y observa cuántas veces corta el eje horizontal. **Antes de mover**, calcula $D = b^2 - 4c$ a mano para $b = 2$ y $c = 5$ y predice cuántas soluciones hay; comprueba. Luego: 1) deja $b = 4$ y busca el valor de $c$ que hace que la parábola solo **toque** el eje (cuánto vale $D$?); 2) con $c = 4$, ¿para qué valores de $b$ toca el eje exactamente una vez?; 3) busca un par $(b, c)$ con $D < 0$ y otro con $D$ un cuadrado perfecto, y resuelve cada ecuación con la fórmula general.`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: -6, max: 6, step: 1, value: 2 },
          { name: 'c', label: 'c', min: -6, max: 6, step: 1, value: -3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-16, 16],
          fns: [{ expr: 'x^2 + b*x + c', color: 'azul' }],
          points: [{ x: '-b/2', y: 'c - b^2/4', color: 'rojo', label: r`V` }],
          alt: `Parábola azul y = x al cuadrado más b x más c cuyo vértice es un punto rojo; al cambiar b y c se mueve y cruza el eje horizontal dos veces, una o ninguna.`,
        }),
        readouts: [
          { label: r`Discriminante $D = b^2 - 4c$`, expr: 'b^2 - 4*c', decimals: 0 },
          { label: r`Altura del vértice $c - \frac{b^2}{4}$`, expr: 'c - b^2/4', decimals: 2 },
        ],
        prompt: r`Si el \rojo{vértice} está **bajo** el eje horizontal hay dos cruces ($D > 0$); sobre el eje, ninguno ($D < 0$); justo en el eje, uno ($D = 0$).`,
      },
    },

    formulas: [
      r`x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      r`D = b^2 - 4ac`,
      r`D > 0:\ 2 \text{ soluciones} \quad D = 0:\ 1 \text{ solución} \quad D < 0:\ \text{ninguna real}`,
    ],

    mistakes: [
      {
        wrong: r`$x = -b \pm \dfrac{\sqrt{b^2 - 4ac}}{2a}$`,
        right: r`$x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$`,
        why: r`Todo el numerador, $-b \pm \sqrt{D}$, está dividido entre $2a$. Escribe la fracción completa antes de simplificar.`,
      },
      {
        wrong: r`Con $b = -5$: $b^2 = -25$`,
        right: r`Con $b = -5$: $b^2 = (-5)^2 = 25$`,
        why: r`Al sustituir un número negativo, ponlo entre paréntesis: $(-5)^2$. El cuadrado de un número negativo es positivo.`,
      },
      {
        wrong: r`$x^2 - 5x + 6 = 0 \;\Rightarrow\; x = \dfrac{-5 \pm 1}{2}$`,
        right: r`$x = \dfrac{-(-5) \pm 1}{2} = \dfrac{5 \pm 1}{2}$, es decir, $x = 3$ o $x = 2$`,
        why: r`En la fórmula aparece $-b$, el **opuesto** de $b$. Como $b = -5$, entonces $-b = 5$.`,
      },
    ],

    realWorld: r`La fórmula general permite calcular cuándo un proyectil toca el suelo, qué precio maximiza una ganancia o qué dimensiones dan un área fija. El discriminante, además, sirve para saber de antemano si un problema tiene solución real: por ejemplo, si un balón lanzado llega o no a cierta altura.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['resolver', 'discriminante'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'forma-no-estandar':
        return noEstandar(rng, level);
      case 'discriminante':
        return discriminante(rng, level);
      case 'parametro':
        return parametro(rng, level === 1 ? 2 : level);
      default:
        return resolver(rng, level);
    }
  },
});
