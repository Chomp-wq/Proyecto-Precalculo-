/**
 * Ecuaciones logarítmicas: pasar a forma exponencial, combinar logaritmos con las leyes,
 * igualar argumentos y descartar soluciones fuera del dominio.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['una-log', 'combinar-logs', 'igualar-logs'] as const;
type Variant = (typeof VARIANTS)[number];

type Base = number | 'e';

/** `\log_b(arg)`, `\log(arg)` (base 10) o `\ln(arg)` en LaTeX. */
function L(b: Base, arg: string): string {
  if (b === 'e') return r`\ln(${arg})`;
  if (b === 10) return r`\log(${arg})`;
  return r`\log_{${b}}(${arg})`;
}

/** Factor lineal entre paréntesis, salvo que sea solo `x`. */
const wrapLin = (lin: string): string => (lin === 'x' ? 'x' : r`\left(${lin}\right)`);

/** `(x - root)` para factorizar (`x` si la raíz es 0). */
const factorOf = (root: number): string => wrapLin(fmt.linear(1, -root));

/** Igual que `L`, pero con corchetes grandes para argumentos altos (productos, cocientes). */
function Lw(b: Base, arg: string): string {
  if (b === 'e') return r`\ln\left[${arg}\right]`;
  if (b === 10) return r`\log\left[${arg}\right]`;
  return r`\log_{${b}}\left[${arg}\right]`;
}

/** Lo mismo en sintaxis del motor. */
function Lx(b: Base, arg: string): string {
  if (b === 'e') return `ln(${arg})`;
  if (b === 10) return `log(${arg})`;
  return `log_${b}(${arg})`;
}

/** `b^k` en LaTeX, sin exponente 1 explícito. */
const pw = (b: Base, k: number): string => (k === 1 ? `${b}` : r`${b}^{${k}}`);

/** `b^k = valor` (solo el valor si k = 1). */
const pwEq = (b: number, k: number): string => (k === 1 ? `${b}` : r`${b}^{${k}} = ${b ** k}`);

/** Nombre de la base en palabras para las soluciones. */
const baseWord = (b: Base): string => (b === 'e' ? r`$e$` : `$${b}$`);

const isqrt = (n: number): number => Math.round(Math.sqrt(n));

/* -------------------------------------------------------------------------- */
/*  Variante 1: un solo logaritmo → forma exponencial                          */
/* -------------------------------------------------------------------------- */

function unaLog(rng: Rng, level: Level): Problem {
  let b: Base = 2;
  let k = 2;
  let p = 1;
  let q = 3;
  let a = 1;
  let d = 0;
  for (let i = 0; i < 300; i++) {
    const useE = level >= 2 && rng.bool(0.3);
    b = useE ? 'e' : rng.pick(level === 1 ? [2, 3, 5, 10] : [2, 3, 4, 5, 10]);
    const cap = b === 'e' ? 3 : b === 2 ? 4 : b === 3 ? 3 : 2;
    k = rng.int(1, cap);
    a = 1;
    d = 0;
    if (b === 'e') {
      p = 1;
      q = rng.intNZ(-6, 6);
    } else if (level === 1) {
      p = 1;
      q = rng.intNZ(-9, 9);
    } else {
      p = rng.int(2, 4);
      const x0 = rng.intNZ(-4, 8);
      q = b ** k - p * x0;
      if (q === 0 || Math.abs(q) > 20) continue;
    }
    if (level === 3) {
      a = rng.int(2, 5);
      d = rng.intNZ(-9, 9);
    }
    break;
  }

  const c = a * k + d; // lado derecho
  const argTex = fmt.linear(p, q);
  const argEx = ex.linear(p, q);
  const core = L(b, argTex);
  const leftTex = `${a === 1 ? '' : a}${a === 1 ? '' : r`\,`}${core}${d === 0 ? '' : ` ${fmt.signed(d)}`}`;
  const leftEx = `${a === 1 ? '' : `${a}*`}${Lx(b, argEx)}${d === 0 ? '' : ` ${d > 0 ? '+' : '-'} ${Math.abs(d)}`}`;
  const bk = b === 'e' ? Math.E ** k : b ** k;
  const bkTex = b === 'e' ? pw('e', k) : `${b ** k}`;
  const bkPow = pw(b, k);
  const eK = k === 1 ? 'e' : `e^${k}`;

  // x = (b^k − q)/p ;  p = 1 para e
  const x0 = (bk - q) / p;
  const answer = b === 'e' ? ans.exact(q > 0 ? `${eK} - ${q}` : `${eK} + ${-q}`) : ans.num(x0);
  const xTex = b === 'e' ? (q > 0 ? r`${bkTex} - ${q}` : r`${bkTex} + ${-q}`) : `${x0}`;

  const steps = [];
  if (level === 3) {
    steps.push(
      step(
        r`Aísla el logaritmo: ${d === 0 ? '' : `${d > 0 ? 'resta' : 'suma'} $${Math.abs(d)}$ y `}divide entre $${a}$.`,
        r`${core} = ${k}`,
        { prompt: r`¿A qué número queda igualado el logaritmo?`, answer: ans.num(k) },
      ),
    );
  }
  steps.push(
    step(
      r`Pasa a forma exponencial: $\log_b(A) = k$ equivale a $A = b^{k}$, con $A > 0$. Aquí la base es ${baseWord(b)}.`,
      r`${argTex} = ${b === 'e' ? bkPow : pwEq(b, k)}`,
      b === 'e'
        ? { prompt: r`¿A qué es igual $${argTex}$? Escríbelo con $e$.`, answer: ans.exact(eK) }
        : k === 1
          ? undefined
          : { prompt: r`¿Cuánto vale $${bkPow}$?`, answer: ans.num(b ** k) },
    ),
  );
  if (p === 1) {
    steps.push(step(q > 0 ? r`Resta $${q}$ en ambos lados.` : r`Suma $${-q}$ en ambos lados.`, r`x = ${xTex}`));
  } else {
    steps.push(
      step(
        r`${q > 0 ? `Resta $${q}$` : `Suma $${-q}$`} en ambos lados y luego divide entre $${p}$.`,
        r`${fmt.coef(p, 'x')} = ${bk - q} \quad\Longrightarrow\quad x = ${x0}`,
        { prompt: r`¿Cuánto vale $${fmt.coef(p, 'x')}$?`, answer: ans.num(bk - q) },
      ),
    );
  }
  steps.push(
    step(
      r`Comprueba el dominio: con $x = ${xTex}$ el argumento vale $${bkTex}$, que es positivo, así que la solución es válida.`,
    ),
  );

  return {
    variant: 'una-log',
    statement: r`Resuelve $${leftTex} = ${c}$.${b === 10 ? r` (Recuerda: $\log$ sin base es el logaritmo de base $10$.)` : ''}${b === 'e' ? r` Escribe el valor exacto.` : ''}`,
    answer,
    oracle: { kind: 'roots', lhs: leftEx, rhs: `${c}`, var: 'x' },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: [
      r`Pasa a forma exponencial: $\log_b(A) = k$ equivale a $A = b^{k}$.`,
      level === 3 ? r`Primero aísla el logaritmo (resta la constante y divide entre el coeficiente).` : r`Después despeja $x$ y comprueba que el argumento del logaritmo sea positivo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: combinar logaritmos (suma o diferencia)                        */
/* -------------------------------------------------------------------------- */

function combinarLogs(rng: Rng, level: Level): Problem {
  const diff = level === 3 && rng.bool(0.5);
  return diff ? diferencia(rng) : suma(rng, level);
}

function suma(rng: Rng, level: Level): Problem {
  let b = 2, k = 3, p = 0, q = -2;
  let roots: [number, number] = [4, -2];
  for (let i = 0; i < 3000; i++) {
    b = rng.pick(level === 3 ? [2, 3, 5, 10] : [2, 2, 3, 5]);
    const cap = b === 2 ? 4 : b === 3 ? 3 : b === 5 ? 2 : 2;
    k = rng.int(1, cap);
    const B = b ** k;
    if (B > 125) continue;
    p = level === 1 ? 0 : rng.intNZ(-6, 6);
    q = level === 3 ? rng.intNZ(-9, 9) : rng.intNZ(-6, 8);
    if (p === q) continue;
    const disc = (p - q) ** 2 + 4 * B;
    const sq = isqrt(disc);
    if (sq * sq !== disc) continue;
    if ((sq - (p + q)) % 2 !== 0) continue;
    const r1 = (-(p + q) - sq) / 2;
    const r2 = (-(p + q) + sq) / 2;
    const valid = [r1, r2].filter((x) => x + p > 0 && x + q > 0);
    if (valid.length !== 1) continue;
    roots = [r1, r2];
    break;
  }
  const B = b ** k;
  const good = roots.find((x) => x + p > 0 && x + q > 0)!;
  const bad = roots.find((x) => x !== good)!;
  const lo = Math.max(-p, -q);
  const A1 = fmt.linear(1, p);
  const A2 = fmt.linear(1, q);
  const prodTex = `${wrapLin(A1)}${wrapLin(A2)}`;
  const prodEx = `(${ex.linear(1, p)})*(${ex.linear(1, q)})`;
  const quadTex = fmt.quadratic(1, p + q, p * q - B);
  const factorTex = `${factorOf(roots[0])}${factorOf(roots[1])} = 0`;
  const badArgs = [p, q].map((c) => ({ c, v: bad + c }));
  const badArg = badArgs.find((t) => t.v <= 0)!;

  return {
    variant: 'combinar-logs',
    statement: r`Resuelve $${L(b, A1)} + ${L(b, A2)} = ${k}$. Escribe solo las soluciones que sean válidas.`,
    answer: ans.set([good], { label: 'x' }),
    oracle: { kind: 'roots', lhs: `${Lx(b, ex.linear(1, p))} + ${Lx(b, ex.linear(1, q))}`, rhs: `${k}`, var: 'x' },
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Une los dos logaritmos con la ley del producto, $\log_b A + \log_b B = \log_b(AB)$, y pasa a forma exponencial.`,
      r`Al resolver la cuadrática te saldrán dos valores. Sustitúyelos en los argumentos originales: ambos deben ser positivos.`,
    ],
    solution: [
      step(
        r`Antes de resolver, fija el dominio: los dos argumentos deben ser positivos, es decir, $${A1} > 0$ y $${A2} > 0$. Eso exige $x > ${lo}$.`,
        r`x > ${lo}`,
        { prompt: r`¿Cuál es el valor mínimo (sin incluirlo) que puede tomar $x$?`, answer: ans.num(lo) },
      ),
      step(r`Combina los logaritmos con la ley del producto.`, r`${Lw(b, prodTex)} = ${k}`),
      step(
        r`Pasa a forma exponencial.`,
        r`${prodTex} = ${pwEq(b, k)}`,
        k === 1 ? undefined : { prompt: r`¿Cuánto vale $${pw(b, k)}$?`, answer: ans.num(B) },
      ),
      step(r`Desarrolla y lleva todo a un lado para obtener una cuadrática.`, r`${quadTex} = 0`),
      step(r`Factoriza y resuelve.`, r`${factorTex} \quad\Longrightarrow\quad x = ${roots[0]} \ \text{ o } \ x = ${roots[1]}`, {
        prompt: r`¿Cuáles son las soluciones de la cuadrática?`,
        answer: ans.set(roots, { label: 'x' }),
      }),
      step(
        r`Comprueba el dominio. Con $x = ${bad}$ el argumento $${badArg.c === 0 ? 'x' : fmt.linear(1, badArg.c)}$ vale $${badArg.v}$, que no es positivo: esa solución no sirve. Con $x = ${good}$ ambos argumentos valen $${good + p}$ y $${good + q}$, positivos.`,
        r`x = ${good}`,
      ),
    ],
  };
}

function diferencia(rng: Rng): Problem {
  let b = 2, k = 1, p = 5, q = 1, x0 = 3;
  for (let i = 0; i < 500; i++) {
    b = rng.pick([2, 3, 5]);
    k = rng.int(1, b === 2 ? 3 : 2);
    const B = b ** k;
    x0 = rng.int(1, 7);
    const t = rng.int(1, 4);
    q = t - x0;
    p = B * t - x0;
    if (Math.abs(p) > 16 || Math.abs(q) > 9 || p === q || p === 0 || q === 0) continue;
    break;
  }
  const B = b ** k;
  const lo = Math.max(-p, -q);
  const A1 = fmt.linear(1, p);
  const A2 = fmt.linear(1, q);
  const coefX = B - 1;
  const rhsConst = p - B * q;

  return {
    variant: 'combinar-logs',
    statement: r`Resuelve $${L(b, A1)} - ${L(b, A2)} = ${k}$.`,
    answer: ans.num(x0),
    oracle: { kind: 'roots', lhs: `${Lx(b, ex.linear(1, p))} - ${Lx(b, ex.linear(1, q))}`, rhs: `${k}`, var: 'x' },
    seconds: 150,
    hints: [
      r`Une los logaritmos con la ley del cociente, $\log_b A - \log_b B = \log_b\frac{A}{B}$, y pasa a forma exponencial.`,
      r`Multiplica ambos lados por el denominador y despeja $x$. Al final comprueba que los argumentos sean positivos.`,
    ],
    solution: [
      step(
        r`Fija el dominio: $${A1} > 0$ y $${A2} > 0$, lo que exige $x > ${lo}$.`,
        r`x > ${lo}`,
        { prompt: r`¿Cuál es el valor mínimo (sin incluirlo) que puede tomar $x$?`, answer: ans.num(lo) },
      ),
      step(r`Combina con la ley del cociente.`, r`${Lw(b, r`\frac{${A1}}{${A2}}`)} = ${k}`),
      step(
        r`Pasa a forma exponencial.`,
        r`\frac{${A1}}{${A2}} = ${pwEq(b, k)}`,
        k === 1 ? undefined : { prompt: r`¿Cuánto vale $${pw(b, k)}$?`, answer: ans.num(B) },
      ),
      step(r`Multiplica ambos lados por $${A2}$ (positivo en el dominio) y desarrolla.`, r`${A1} = ${B}\left(${A2}\right) \quad\Longrightarrow\quad ${fmt.linear(1, p)} = ${fmt.linear(B, B * q)}`),
      step(
        r`Reúne los términos con $x$ a un lado y los números al otro.`,
        r`${fmt.coef(coefX, 'x')} = ${rhsConst} \quad\Longrightarrow\quad x = ${x0}`,
      ),
      step(r`Comprueba el dominio: $x = ${x0}$ cumple $x > ${lo}$; los argumentos valen $${x0 + p}$ y $${x0 + q}$, positivos.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: igualar argumentos                                             */
/* -------------------------------------------------------------------------- */

function igualarLogs(rng: Rng, level: Level): Problem {
  const b: Base = rng.pick([2, 3, 5, 10, 'e', 'e']);

  if (level === 1) {
    // log_b(px + q) = log_b(rx + s), x0 entero con argumento positivo
    let p = 2, q = 1, rr = 1, s = 4, x0 = 3;
    for (let i = 0; i < 300; i++) {
      p = rng.intNZ(-3, 5);
      rr = rng.intNZ(-3, 5);
      if (p === rr) continue;
      x0 = rng.intNZ(-4, 8);
      q = rng.intNZ(-8, 8);
      s = (p - rr) * x0 + q;
      if (s === 0 || Math.abs(s) > 15) continue;
      if (p * x0 + q <= 0) continue;
      break;
    }
    const v = p * x0 + q;
    const argL = fmt.linear(p, q);
    const argR = fmt.linear(rr, s);
    const coefX = p - rr;
    const constR = s - q;
    return {
      variant: 'igualar-logs',
      statement: r`Resuelve $${L(b, argL)} = ${L(b, argR)}$.`,
      answer: ans.num(x0),
      oracle: { kind: 'roots', lhs: Lx(b, ex.linear(p, q)), rhs: Lx(b, ex.linear(rr, s)), var: 'x' },
      seconds: 80,
      hints: [
        r`Si dos logaritmos de la misma base son iguales, sus argumentos son iguales: $\log_b A = \log_b B \Rightarrow A = B$.`,
        r`Resuelve la ecuación lineal que queda y comprueba que los argumentos sean positivos.`,
      ],
      solution: [
        step(r`Como la función logarítmica es inyectiva, si los logaritmos son iguales (misma base), los argumentos son iguales.`, r`${argL} = ${argR}`),
        step(
          r`Reúne los términos con $x$ a la izquierda y los números a la derecha.`,
          r`${fmt.coef(coefX, 'x')} = ${constR}`,
          { prompt: r`¿Cuál es el coeficiente de $x$ después de reunir los términos?`, answer: ans.num(coefX) },
        ),
        step(Math.abs(coefX) === 1 ? r`Despeja $x$.` : r`Divide entre $${coefX}$.`, r`x = ${x0}`),
        step(
          r`Comprueba el dominio: con $x = ${x0}$ el argumento (que es el mismo en los dos lados) vale $${v}$, positivo; la solución es válida.`,
        ),
      ],
    };
  }

  // Niveles 2 y 3: log_b(f) = log_b(g) con f cuadrática y g lineal
  let r1 = 3, r2 = -1, m = 1, n = 2;
  const bothValid = level === 3 && rng.bool(0.35);
  for (let i = 0; i < 3000; i++) {
    r1 = rng.int(1, 7);
    r2 = rng.int(-5, 7);
    if (r1 === r2) continue;
    m = rng.int(1, 3);
    n = rng.int(-6, 8);
    const g1 = m * r1 + n;
    const g2 = m * r2 + n;
    if (bothValid ? !(g1 > 0 && g2 > 0) : !(g1 > 0 && g2 < 0)) continue;
    const cB = m - r1 - r2;
    const cC = n + r1 * r2;
    if (Math.abs(cB) > 9 || Math.abs(cC) > 20) continue;
    break;
  }
  const cB = m - r1 - r2;
  const cC = n + r1 * r2;
  const fTex = fmt.quadratic(1, cB, cC);
  const gTex = fmt.linear(m, n);
  const diffTex = fmt.quadratic(1, -(r1 + r2), r1 * r2);
  const [lo, hi] = r1 < r2 ? [r1, r2] : [r2, r1];
  const gOf = (x: number): number => m * x + n;
  const valid = [lo, hi].filter((x) => gOf(x) > 0);
  const invalid = [lo, hi].filter((x) => gOf(x) <= 0);

  const checks = [lo, hi].map((x) =>
    step(
      gOf(x) > 0
        ? r`Comprueba $x = ${x}$: el argumento $${gTex}$ vale $${gOf(x)}$, positivo, y $${fTex}$ vale lo mismo; es válida.`
        : r`Comprueba $x = ${x}$: el argumento $${gTex}$ vale $${gOf(x)}$, que no es positivo; hay que descartarla.`,
      gOf(x) > 0 ? r`x = ${x} \ \checkmark` : r`x = ${x} \ \text{(se descarta)}`,
    ),
  );

  return {
    variant: 'igualar-logs',
    statement: r`Resuelve $${L(b, fTex)} = ${L(b, gTex)}$. Escribe solo las soluciones que sean válidas.`,
    answer: ans.set(valid, { label: 'x' }),
    oracle: { kind: 'roots', lhs: Lx(b, ex.quadratic(1, cB, cC)), rhs: Lx(b, ex.linear(m, n)), var: 'x' },
    seconds: level === 2 ? 150 : 170,
    hints: [
      r`Si $\log_b A = \log_b B$, entonces $A = B$. Lleva todo a un lado y resuelve la cuadrática.`,
      r`Después sustituye cada solución en los argumentos originales: un logaritmo solo está definido para argumentos positivos.`,
    ],
    solution: [
      step(r`Como los logaritmos tienen la misma base, igualar los logaritmos equivale a igualar los argumentos (siempre que sean positivos).`, r`${fTex} = ${gTex}`),
      step(
        r`Lleva todo a un lado y simplifica.`,
        r`${diffTex} = 0`,
      ),
      step(
        r`Factoriza y resuelve.`,
        r`${factorOf(r1)}${factorOf(r2)} = 0 \quad\Longrightarrow\quad x = ${lo} \ \text{ o } \ x = ${hi}`,
        { prompt: r`¿Cuáles son las soluciones de la cuadrática?`, answer: ans.set([lo, hi], { label: 'x' }) },
      ),
      ...checks,
      step(
        valid.length === 2
          ? r`Las dos soluciones cumplen el dominio.`
          : r`Solo $x = ${valid[0]}$ pertenece al dominio${invalid.length ? ` (se descartó $x = ${invalid[0]}$)` : ''}.`,
        valid.length === 2 ? r`x = ${valid[0]} \ \text{ o } \ x = ${valid[1]}` : r`x = ${valid[0]}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/ecuaciones-logaritmicas',

  lesson: {
    intro: r`Una **ecuación logarítmica** tiene la incógnita dentro de un logaritmo. Se resuelve de dos maneras: pasando a **forma exponencial** cuando queda un solo logaritmo, o **igualando argumentos** cuando hay logaritmos de la misma base en ambos lados. Como los logaritmos solo existen para argumentos positivos, al final siempre hay que **comprobar el dominio**: el álgebra a veces produce soluciones que no sirven.`,

    visual: {
      text: r`En la figura de la izquierda se resuelve $\log_2 x + \log_2(x - 2) = 3$ como el cruce de dos gráficas. La curva \azul{azul} $y = \log_2 x + \log_2(x - 2)$ solo existe para $x > 2$ (a la derecha de la asíntota \naranja{naranja}), y cruza la recta \rojo{roja} $y = 3$ en \morado{$x = 4$}. El álgebra da también $x = -2$, pero ese valor cae donde la curva ni siquiera existe: es una **solución extraña**.

$$\log_2 x + \log_2(x - 2) = 3 \;\Longrightarrow\; x(x-2) = 2^{3} \;\Longrightarrow\; x = 4 \ \text{ o } \ \rojo{x = -2}$$

La tabla de la segunda figura resume los pasos que conviene seguir siempre.`,
      figures: [
        {
          figure: graph({
            x: [-4, 9],
            y: [-4, 6],
            fns: [{ expr: 'log_2(x) + log_2(x - 2)', color: 'azul', domain: [2.02, 9] }],
            hlines: [{ at: 3, color: 'rojo', label: r`y = 3` }],
            vlines: [{ at: 2, color: 'naranja', dashed: true, label: r`x = 2` }],
            points: [
              { x: 4, y: 3, color: 'morado', label: r`(4,\,3)` },
              { x: -2, y: 3, color: 'rojo', open: true, label: r`x = -2` },
            ],
            alt: `Curva azul que existe solo a la derecha de la recta vertical naranja en x igual a dos y crece. Cruza la recta roja y igual a tres en el punto cuatro coma tres, marcado en morado. A la izquierda, en x igual a menos dos, un punto rojo hueco sobre la recta y igual a tres, donde no hay curva.`,
          }),
          caption: r`La curva solo existe para $x > 2$: en $x = 4$ vale $3$; $x = -2$ queda fuera del dominio y se descarta.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`Ejemplo con $\log_2 x + \log_2(x - 2) = 3$`],
            rows: [
              [r`1`, r`Dominio: argumentos $> 0$`, r`$x > 0$ y $x - 2 > 0$, así que $x > 2$`],
              [r`2`, r`Combina con las leyes`, r`$\log_2\left[x(x-2)\right] = 3$`],
              [r`3`, r`Forma exponencial o igualar argumentos`, r`$x(x-2) = 2^{3} = 8$`],
              [r`4`, r`Resuelve la ecuación`, r`$x^{2} - 2x - 8 = 0 \Rightarrow x = 4$ o $x = -2$`],
              [r`5`, r`Comprueba el dominio`, r`$x = 4 > 2$ sirve; $x = -2$ no`],
            ],
            alt: `Tabla de cinco pasos para resolver una ecuación logarítmica, con un ejemplo en cada paso.`,
          }),
          caption: r`El paso 5 no es opcional: decide qué soluciones sobreviven.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación logarítmica es una ecuación donde la incógnita está dentro de un logaritmo. Hay dos herramientas. ' +
        'La primera: si te queda un solo logaritmo, lo conviertes a forma exponencial. Logaritmo base dos de equis más uno igual a tres significa que equis más uno es dos al cubo, o sea ocho. Y de ahí despejas. ' +
        'La segunda: si tienes logaritmos sumados o restados, primero los juntas con las leyes, la suma se vuelve producto y la resta se vuelve cociente. Si en cada lado hay un logaritmo de la misma base, igualas lo que está adentro. ' +
        'Y ahora lo más importante: un logaritmo solo existe cuando lo de adentro es positivo. Por eso, al terminar, sustituyes cada solución en la ecuación original. Si algún argumento sale cero o negativo, esa solución se descarta, aunque el álgebra la haya producido. ' +
        'Resolver, y luego revisar el dominio.',
      mnemonic: 'Resuelvo, sustituyo y reviso: dentro del logaritmo solo caben números positivos.',
      selfTalk: '¿Por qué una solución que sale bien en el álgebra puede no servir en una ecuación logarítmica? Explícalo con tus palabras y con un ejemplo.',
    },

    reading: {
      text: r`**Idea central.** Para $b > 0$, $b \neq 1$, el logaritmo $\log_b A$ está definido solo si $A > 0$, y

$$\log_b(A) = k \iff A = b^{k}, \qquad \log_b(A) = \log_b(B) \iff A = B \quad (A > 0,\ B > 0).$$

**Procedimiento.**

1. **Dominio.** Escribe las condiciones de que cada argumento sea positivo.
2. **Reduce** a un solo logaritmo con las leyes: $\log_b A + \log_b B = \log_b(AB)$, $\log_b A - \log_b B = \log_b\frac{A}{B}$, $n\log_b A = \log_b(A^{n})$. Si hay constantes, aísla primero el logaritmo.
3. Pasa a **forma exponencial** (un logaritmo igualado a un número) o **iguala argumentos** (un logaritmo en cada lado).
4. **Resuelve** la ecuación algebraica resultante (lineal o cuadrática).
5. **Comprueba** cada solución en los argumentos de la ecuación original y descarta las que den argumento $\leq 0$.

**Notas.**

- Aplicar las leyes puede *ampliar* el dominio (por ejemplo, $\log_b(x^{2})$ existe para $x \neq 0$, pero $2\log_b x$ solo para $x > 0$), y de ahí surgen las soluciones extrañas.
- $\log$ sin base es de base $10$ y $\ln$ es de base $e$.
- Una ecuación logarítmica puede tener una solución válida, dos o ninguna.`,
      terms: [
        { term: 'Forma exponencial', def: r`Reescritura $\log_b(A) = k \iff A = b^{k}$.` },
        { term: 'Solución extraña', def: r`Valor que satisface la ecuación algebraica final pero que hace no positivo algún argumento de la ecuación original.` },
        { term: 'Dominio', def: r`Conjunto de valores de $x$ para los que todos los argumentos de los logaritmos son positivos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ (desplaza el argumento: $y = \log_2(x + a)$) y el deslizador $c$ (la altura de la recta \rojo{roja}). El punto \morado{morado} es la solución de $\log_2(x + a) = c$. Haz esto: 1) con $a = 0$ y $c = 3$, **predice** $x$ y comprueba: $x = 2^{3}$; 2) cambia $a$ a $3$: ¿hacia dónde se mueve la solución y por qué? 3) pon $c = -1$ y mira dónde queda $x + a$; ¿puede ser negativo? 4) cambia $a$ para mover la asíntota \naranja{naranja} y observa que la curva nunca la cruza: ahí está el dominio.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 0 },
          { name: 'c', label: 'c', min: -2, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-8, 22],
          y: [-4, 6],
          fns: [{ expr: 'ln(x + a)/ln(2)', color: 'azul' }],
          hlines: [{ at: 'c', color: 'rojo' }],
          vlines: [{ at: '-a', color: 'naranja', dashed: true }],
          points: [{ x: '2^c - a', y: 'c', color: 'morado' }],
          alt: `Curva azul de logaritmo base dos de x más a, con una asíntota vertical naranja en x igual a menos a, una recta horizontal roja a la altura c y un punto morado donde se cruzan.`,
        }),
        readouts: [
          { label: r`Argumento $x + a = 2^{c}$`, expr: '2^c', decimals: 3 },
          { label: r`Solución $x = 2^{c} - a$`, expr: '2^c - a', decimals: 3 },
        ],
        prompt: r`La curva \azul{azul} solo existe a la derecha de la asíntota \naranja{naranja}. El punto \morado{morado} es la solución de $\log_2(x + a) = c$: siempre cumple $x + a = 2^{c} > 0$.`,
      },
    },

    formulas: [
      r`\log_b(A) = k \iff A = b^{k} \quad (A > 0)`,
      r`\log_b(A) = \log_b(B) \iff A = B \quad (A > 0,\ B > 0)`,
      r`\log_b A + \log_b B = \log_b(AB)`,
      r`\log_b A - \log_b B = \log_b\frac{A}{B}`,
    ],

    mistakes: [
      {
        wrong: r`$\log_2(x + 1) = 3 \Rightarrow x + 1 = 2 \cdot 3 = 6$`,
        right: r`$\log_2(x + 1) = 3 \Rightarrow x + 1 = 2^{3} = 8 \Rightarrow x = 7$`,
        why: r`El logaritmo es el **exponente**: $\log_2(A) = 3$ significa $2^{3} = A$. No se multiplica la base por el resultado.`,
      },
      {
        wrong: r`$\log_2 x + \log_2(x - 2) = 3 \Rightarrow \log_2\left(x + x - 2\right) = 3$`,
        right: r`$\log_2 x + \log_2(x - 2) = \log_2\left[x(x - 2)\right]$`,
        why: r`La suma de logaritmos de la misma base es el logaritmo del **producto**, no de la suma de los argumentos.`,
      },
      {
        wrong: r`«Las soluciones son $x = 4$ y $x = -2$»`,
        right: r`Solo $x = 4$: con $x = -2$ aparecería $\log_2(-2)$, que no existe`,
        why: r`El álgebra puede producir valores que hacen negativo un argumento. Sustituye siempre cada solución en la ecuación **original**.`,
      },
    ],

    realWorld: r`Cuando una escala logarítmica (pH, decibeles, magnitud de un sismo) está igualada a un valor, encontrar la cantidad original exige resolver una ecuación logarítmica; y al despejar tiempos en modelos de crecimiento se usan las mismas ideas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'combinar-logs':
        return combinarLogs(rng, level);
      case 'igualar-logs':
        return igualarLogs(rng, level);
      default:
        return unaLog(rng, level);
    }
  },
});
