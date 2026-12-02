/**
 * Ecuaciones con radicales: aislar el radical, elevar a la potencia del índice y verificar
 * las soluciones extrañas (raíces cuadradas) o resolver sin extrañas (raíces cúbicas).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { quadSteps } from './_ecuaciones-b';

const VARIANTS = ['aislar', 'extrana', 'dos-radicales', 'cubica'] as const;
type Variant = (typeof VARIANTS)[number];

const sq = (inner: string): string => r`\sqrt{${inner}}`;
const cb = (inner: string): string => r`\sqrt[3]{${inner}}`;
const sqEx = (inner: string): string => `sqrt(${inner})`;
const cbEx = (inner: string): string => `root(3, ${inner})`;

/** `p√(...)` con coeficiente: 3\sqrt{..}, -\sqrt{..}. */
const coefRad = (p: number, rad: string): string => fmt.coef(p, rad);

const CHECK = r`\checkmark`;
const CROSS = r`\times`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: un radical (se aísla y se eleva al cuadrado)                   */
/* -------------------------------------------------------------------------- */

function aislar(rng: Rng, level: Level): Problem {
  if (level === 1) {
    // √(x + b) = c
    const c = rng.int(2, 7);
    const b = rng.intNZ(-8, 8);
    const x0 = c * c - b;
    const inner = fmt.linear(1, b, 'x');
    return {
      variant: 'aislar',
      statement: r`Resuelve la ecuación: $${sq(inner)} = ${c}$.`,
      answer: ans.set([x0], { label: 'x' }),
      oracle: { kind: 'roots', lhs: sqEx(ex.linear(1, b, 'x')), rhs: String(c), var: 'x' },
      seconds: 60,
      hints: [
        r`El radical ya está solo en un lado. Elevar al cuadrado los dos lados lo elimina.`,
        r`Después de elevar al cuadrado, $(\sqrt{A})^2 = A$. Despeja $x$ y comprueba en la ecuación original.`,
      ],
      solution: [
        step(r`El radical ya está aislado. Eleva al cuadrado ambos lados para eliminarlo.`, r`\left(${sq(inner)}\right)^{2} = ${c}^{2} \;\Rightarrow\; ${inner} = ${c * c}`, {
          prompt: r`¿Cuánto vale $${c}^2$?`,
          answer: ans.num(c * c),
        }),
        step(r`Despeja $x$.`, r`x = ${c * c} ${fmt.signed(-b)} = ${x0}`),
        step(
          r`Verifica en la ecuación original (elevar al cuadrado puede introducir soluciones que no sirven).`,
          r`${sq(`${x0} ${fmt.signed(b)}`)} = ${sq(String(c * c))} = ${c} \;${CHECK}`,
        ),
      ],
    };
  }

  // Niveles 2 y 3: √(ax + b) + k = m   (nivel 3: p√(ax + b) + k = m)
  const p = level === 3 ? rng.int(2, 4) : 1;
  const none = rng.bool(level === 3 ? 0.3 : 0.25);
  let a = 2, b = 1, k = 3, c = 3, x0 = 4;
  for (let i = 0; i < 2000; i++) {
    a = rng.int(1, level === 3 ? 6 : 5);
    c = none ? -rng.int(1, 5) : rng.int(1, 6);
    x0 = rng.intNZ(-8, 12);
    b = c * c - a * x0;
    k = rng.intNZ(-8, 8);
    if (Math.abs(b) > 30 || b === 0) continue;
    if (a === 1 && level === 3) continue;
    if (a === 1 && p === 1 && rng.bool(0.5)) continue;
    break;
  }
  const m = p * c + k;
  const inner = fmt.linear(a, b, 'x');
  const innerEx = ex.linear(a, b, 'x');
  const lhs = fmt.terms([[p, sq(inner)], [k, '']]);
  const lhsEx = `${p === 1 ? '' : `${p}*`}${sqEx(innerEx)}${k === 0 ? '' : k > 0 ? ` + ${k}` : ` - ${-k}`}`;
  const isolated = `${coefRad(p, sq(inner))} = ${m - k}`;
  const steps: SolutionStep[] = [
    step(
      r`Aísla el radical: ${k > 0 ? `resta $${k}$` : `suma $${-k}$`} en ambos lados.`,
      isolated,
      { prompt: r`¿Cuánto vale el lado derecho después de aislar el término con el radical?`, answer: ans.num(m - k) },
    ),
  ];
  if (p !== 1) {
    steps.push(step(r`Divide entre $${p}$ para dejar el radical solo.`, `${sq(inner)} = ${c}`));
  }
  if (none) {
    steps.push(
      step(
        r`Una raíz cuadrada nunca es negativa, pero aquí tendría que valer $${c}$. Por lo tanto **no hay solución**.`,
        r`${sq(inner)} \geq 0 \neq ${c}`,
      ),
      step(
        r`(Si elevaras al cuadrado, aparecería el candidato $x = ${x0}$; pero al sustituir, $${sq(`${a * x0 + b}`)} = ${-c}$ y no $${c}$: sería una solución extraña.)`,
        r`\text{La ecuación no tiene solución.}`,
      ),
    );
  } else {
    steps.push(
      step(r`Eleva al cuadrado ambos lados.`, `${inner} = ${c * c}`),
      step(r`Despeja $x$.`, a === 1 ? `x = ${x0}` : r`${fmt.coef(a, 'x')} = ${c * c - b} \;\Rightarrow\; x = ${x0}`, {
        prompt: r`¿Cuánto vale $x$?`,
        answer: ans.num(x0),
      }),
      step(
        r`Verifica en la ecuación original.`,
        r`${p === 1 ? '' : p}${sq(String(a * x0 + b))} ${fmt.signed(k)} = ${p === 1 ? '' : `${p}\\cdot`}${c} ${fmt.signed(k)} = ${m} \;${CHECK}`,
      ),
    );
  }
  return {
    variant: 'aislar',
    statement: r`Resuelve la ecuación: $${lhs} = ${m}$. Si no tiene solución, indícalo.`,
    answer: none ? ans.noSolution({ label: 'x' }) : ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: String(m), var: 'x' },
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`Antes de elevar al cuadrado, deja el radical solo en un lado de la ecuación${p === 1 ? '' : ' (también hay que dividir entre su coeficiente)'}.`,
      r`Recuerda que una raíz cuadrada no puede ser negativa. Verifica siempre el resultado en la ecuación original.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: √(ax + b) = x − c  (una solución extraña)                      */
/* -------------------------------------------------------------------------- */

function extrana(rng: Rng, level: Level): Problem {
  // raíces de (x − c)² = ax + b:  rr (válida, rr > c)  y  s (extraña si s < c)
  let c = 0, rr = 3, s = -1, a = 1, b = 0;
  const both = level === 3 && rng.bool(0.25);
  for (let i = 0; i < 5000; i++) {
    c = rng.int(-3, 4);
    rr = rng.int(c + 1, c + 8);
    s = rng.int(-6, 9);
    if (s === rr) continue;
    if (both ? s <= c : s >= c) continue;
    a = rr + s - 2 * c;
    b = c * c - rr * s;
    if (a === 0 || (level === 2 && a < 0)) continue;
    if (Math.abs(a) > 9 || Math.abs(b) > 40) continue;
    if (Math.abs(rr) > 9 || Math.abs(s) > 9) continue;
    break;
  }
  const inner = fmt.linear(a, b, 'x');
  const innerEx = ex.linear(a, b, 'x');
  const rhs = fmt.linear(1, -c, 'x');
  const rhsEx = ex.linear(1, -c, 'x');
  const A = 1, B = -(2 * c + a), C = c * c - b;
  const { steps: qsteps, roots } = quadSteps(A, B, C, 'x');
  const valid = roots.filter((t) => t.cmp(c) >= 0).map((t) => t.toNumber());
  const checks = roots.map((t) => {
    const x = t.toNumber();
    const lhsV = Math.abs(x - c);
    const ok = x - c >= 0;
    return r`x = ${x}:\; ${sq(String(a * x + b))} = ${lhsV}, \; ${x} ${fmt.signed(-c)} = ${x - c} \;${ok ? CHECK : CROSS}`;
  });
  return {
    variant: 'extrana',
    statement: r`Resuelve la ecuación: $${sq(inner)} = ${rhs}$. Escribe solo las soluciones que sí cumplen la ecuación original.`,
    answer: ans.set(valid, { label: 'x' }),
    oracle: { kind: 'roots', lhs: sqEx(innerEx), rhs: rhsEx, var: 'x' },
    seconds: 170,
    hints: [
      r`El radical ya está aislado. Eleva al cuadrado ambos lados: ¡cuidado con $(${rhs})^2$, que es un binomio al cuadrado!`,
      r`Resuelve la ecuación cuadrática y luego sustituye **cada** solución en la ecuación original: una raíz cuadrada no puede ser igual a un número negativo.`,
    ],
    solution: [
      step(r`El radical ya está aislado. Eleva al cuadrado ambos lados.`, r`(${sq(inner)})^{2} = (${rhs})^{2} \;\Rightarrow\; ${inner} = (${rhs})^{2}`),
      step(
        r`Desarrolla el binomio y pasa todo a un lado para obtener una ecuación cuadrática.`,
        r`${fmt.quadratic(A, B, C, 'x')} = 0`,
        { prompt: r`¿Cuál es el coeficiente de $x$ en la ecuación estándar?`, answer: ans.num(B) },
      ),
      ...qsteps,
      step(
        r`Verifica **cada** solución en la ecuación original: la raíz da un valor no negativo, así que el lado derecho también debe serlo.`,
        checks.join(r` \qquad `),
      ),
      step(
        valid.length === 1
          ? r`La solución $x = ${roots.find((t) => t.cmp(c) < 0)!.toNumber()}$ es extraña (el lado derecho sale negativo) y se descarta. La única solución es $x = ${valid[0]}$.`
          : r`Las dos soluciones cumplen la ecuación original.`,
        valid.map((t) => `x = ${t}`).join(r` \quad \text{o} \quad `),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dos radicales                                                  */
/* -------------------------------------------------------------------------- */

function dosRadicales(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.6)) return sumaRadicales(rng);

  // √(ax + b) = √(cx + d)
  const none = level >= 2 && rng.bool(level === 3 ? 0.4 : 0.25);
  let a = 3, b = 1, c = 1, d = 7, x0 = 3, t = 10;
  for (let i = 0; i < 3000; i++) {
    a = rng.intNZ(level === 1 ? 1 : -5, 5);
    c = rng.intNZ(level === 1 ? 1 : -5, 5);
    if (level === 1) {
      a = Math.abs(a);
      c = Math.abs(c);
    }
    if (a === c) continue;
    x0 = rng.intNZ(-8, 9);
    t = none ? -rng.int(1, 9) : rng.int(1, 25);
    b = t - a * x0;
    d = t - c * x0;
    if (b === d || b === 0 || d === 0 || Math.abs(b) > 30 || Math.abs(d) > 30) continue;
    break;
  }
  const L = fmt.linear(a, b, 'x');
  const R = fmt.linear(c, d, 'x');
  const lhsEx = sqEx(ex.linear(a, b, 'x'));
  const rhsEx = sqEx(ex.linear(c, d, 'x'));
  const steps: SolutionStep[] = [
    step(r`Cada radical está solo en su lado. Eleva al cuadrado ambos lados.`, r`${L} = ${R}`),
    step(
      r`Junta los términos con $x$ en un lado y los números en el otro.`,
      r`${fmt.coef(a - c, 'x')} = ${d - b}`,
      { prompt: r`¿Qué número multiplica a $x$ después de juntar los términos?`, answer: ans.num(a - c) },
    ),
    step(r`Divide entre el coeficiente de $x$.`, r`x = ${x0}`),
  ];
  if (none) {
    steps.push(
      step(
        r`Verifica: con $x = ${x0}$, el radicando vale $${fmt.paren(a)} \cdot ${fmt.paren(x0)} ${fmt.signed(b)} = ${t}$, que es **negativo**: no existe la raíz cuadrada real. Es una solución extraña.`,
        r`\text{La ecuación no tiene solución.}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Verifica: con $x = ${x0}$ ambos radicandos valen $${t}$, que no es negativo.`,
        r`${sq(String(t))} = ${sq(String(t))} \;${CHECK}`,
      ),
    );
  }
  return {
    variant: 'dos-radicales',
    statement: r`Resuelve la ecuación: $${sq(L)} = ${sq(R)}$. Si no tiene solución, indícalo.`,
    answer: none ? ans.noSolution({ label: 'x' }) : ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: 90,
    hints: [
      r`Si dos raíces cuadradas son iguales, sus radicandos son iguales. Eleva al cuadrado ambos lados.`,
      r`Después de resolver, sustituye en el radicando: no puede quedar negativo.`,
    ],
    solution: steps,
  };
}

/** √(x + a) + √(x + b) = c: hay que aislar un radical y elevar al cuadrado dos veces. */
function sumaRadicales(rng: Rng): Problem {
  let u = 5, v = 2, a = -3, b = 2, x0 = 4;
  for (let i = 0; i < 4000; i++) {
    u = rng.int(1, 7);
    v = rng.int(1, 7);
    if (u === v) continue;
    x0 = rng.int(-4, 12);
    a = u * u - x0;
    b = v * v - x0;
    if (Math.abs(a) > 9 || Math.abs(b) > 9 || a === 0 || b === 0 || a === b) continue;
    break;
  }
  const c = u + v;
  const A = fmt.linear(1, a, 'x');
  const B = fmt.linear(1, b, 'x');
  const num = c * c + b - a; // 2c · v
  return {
    variant: 'dos-radicales',
    statement: r`Resuelve la ecuación: $${sq(A)} + ${sq(B)} = ${c}$.`,
    answer: ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: `${sqEx(ex.linear(1, a, 'x'))} + ${sqEx(ex.linear(1, b, 'x'))}`, rhs: String(c), var: 'x' },
    seconds: 220,
    hints: [
      r`Aísla uno de los radicales (pasa el otro al lado derecho) y eleva al cuadrado: el lado derecho es un binomio al cuadrado.`,
      r`Los términos $x$ se cancelan y el otro radical queda solo. Aíslalo y eleva al cuadrado otra vez.`,
    ],
    solution: [
      step(r`Aísla un radical pasando el otro al lado derecho.`, `${sq(A)} = ${c} - ${sq(B)}`),
      step(
        r`Eleva al cuadrado ambos lados; en el derecho desarrolla $(${c} - ${sq(B)})^2$.`,
        r`${A} = ${c * c} - ${2 * c}${sq(B)} + ${B}`,
      ),
      step(
        r`Los términos $x$ se cancelan. Reúne los números y deja el radical solo.`,
        r`${2 * c}${sq(B)} = ${num} \;\Rightarrow\; ${sq(B)} = ${v}`,
        { prompt: r`¿A cuánto es igual $${sq(B)}$?`, answer: ans.num(v) },
      ),
      step(r`Eleva al cuadrado otra vez y despeja $x$.`, r`${B} = ${v * v} \;\Rightarrow\; x = ${x0}`),
      step(
        r`Verifica en la ecuación original.`,
        r`${sq(`${x0} ${fmt.signed(a)}`)} + ${sq(`${x0} ${fmt.signed(b)}`)} = ${sq(String(u * u))} + ${sq(String(v * v))} = ${u} + ${v} = ${c} \;${CHECK}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: raíces cúbicas                                                 */
/* -------------------------------------------------------------------------- */

function cubica(rng: Rng, level: Level): Problem {
  if (level === 3 || (level === 2 && rng.bool(0.4))) {
    // ∛(x² + px + q) = k  →  x² + px + q = k³  (dos soluciones, ambas válidas)
    let r1 = 3, r2 = -2, k = 2;
    for (let i = 0; i < 500; i++) {
      r1 = rng.intNZ(-6, 6);
      r2 = rng.intNZ(-6, 6);
      k = rng.intNZ(-3, 3);
      if (r1 !== r2 && Math.abs(k) >= 1 && !(level === 2 && k === 1)) break;
    }
    const pcoef = -(r1 + r2);
    const qcoef = k * k * k + r1 * r2;
    const inner = fmt.quadratic(1, pcoef, qcoef, 'x');
    const innerEx = ex.quadratic(1, pcoef, qcoef, 'x');
    const k3 = k * k * k;
    const { steps: qsteps, roots } = quadSteps(1, pcoef, qcoef - k3, 'x');
    return {
      variant: 'cubica',
      statement: r`Resuelve la ecuación: $${cb(inner)} = ${k}$.`,
      answer: ans.set([r1, r2], { label: 'x' }),
      oracle: { kind: 'roots', lhs: cbEx(innerEx), rhs: String(k), var: 'x' },
      seconds: 150,
      hints: [
        r`Para eliminar una raíz cúbica, eleva al cubo ambos lados.`,
        r`Queda una ecuación cuadrática. Con raíces de índice impar no aparecen soluciones extrañas, pero conviene comprobar.`,
      ],
      solution: [
        step(r`Eleva al cubo ambos lados para eliminar la raíz cúbica.`, r`${inner} = ${fmt.paren(k)}^{3} = ${k3}`, {
          prompt: r`¿Cuánto vale $${fmt.paren(k)}^3$?`,
          answer: ans.num(k3),
        }),
        step(r`Pasa todo a un lado para obtener una ecuación cuadrática.`, r`${fmt.quadratic(1, pcoef, qcoef - k3, 'x')} = 0`),
        ...qsteps,
        step(
          r`Comprueba. A diferencia de la raíz cuadrada, la cúbica sí admite radicandos negativos y el cubo no introduce soluciones extrañas: las dos sirven.`,
          roots.map((t) => r`x = ${fmt.num(t)}:\; ${cb(fmt.terms([[1, `${fmt.paren(t)}^{2}`], [pcoef * t.toNumber(), ''], [qcoef, '']]))} = ${cb(String(k3))} = ${k}`).join(r` \qquad `),
        ),
      ],
    };
  }

  // ∛(ax + b) = c  (nivel 1: x + b; nivel 2: ax + b ± k)
  let a = 1, b = 0, c = 2, x0 = 5, k = 0;
  for (let i = 0; i < 2000; i++) {
    a = level === 1 ? 1 : rng.int(2, 5);
    c = rng.intNZ(-4, 4);
    x0 = rng.intNZ(-9, 9);
    b = c * c * c - a * x0;
    k = level === 1 ? 0 : rng.intNZ(-6, 6);
    if (b === 0 || Math.abs(b) > 40) continue;
    break;
  }
  const m = c + k;
  const inner = fmt.linear(a, b, 'x');
  const innerEx = ex.linear(a, b, 'x');
  const c3 = c * c * c;
  const lhs = k === 0 ? cb(inner) : fmt.terms([[1, cb(inner)], [k, '']]);
  const lhsEx = k === 0 ? cbEx(innerEx) : `${cbEx(innerEx)}${k > 0 ? ` + ${k}` : ` - ${-k}`}`;
  const steps: SolutionStep[] = [];
  if (k !== 0) {
    steps.push(step(r`Aísla el radical: ${k > 0 ? `resta $${k}$` : `suma $${-k}$`} en ambos lados.`, r`${cb(inner)} = ${c}`));
  }
  steps.push(
    step(r`Eleva al cubo ambos lados para eliminar la raíz cúbica.`, r`${inner} = ${fmt.paren(c)}^{3} = ${c3}`, {
      prompt: r`¿Cuánto vale $${fmt.paren(c)}^3$?`,
      answer: ans.num(c3),
    }),
    step(r`Despeja $x$.`, a === 1 ? r`x = ${c3} ${fmt.signed(-b)} = ${x0}` : r`${fmt.coef(a, 'x')} = ${c3 - b} \;\Rightarrow\; x = ${x0}`),
    step(
      r`Verifica en la ecuación original. (Con índice impar la raíz admite radicandos negativos y no aparecen soluciones extrañas, pero es buen hábito comprobar.)`,
      k === 0
        ? r`${cb(String(a * x0 + b))} = ${c} \;${CHECK}`
        : r`${cb(String(a * x0 + b))} ${fmt.signed(k)} = ${c} ${fmt.signed(k)} = ${m} \;${CHECK}`,
    ),
  );
  return {
    variant: 'cubica',
    statement: r`Resuelve la ecuación: $${lhs} = ${m}$.`,
    answer: ans.set([x0], { label: 'x' }),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: String(m), var: 'x' },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`${k === 0 ? 'La raíz ya está sola.' : 'Primero deja la raíz sola en un lado.'} Para eliminar una raíz cúbica, eleva ambos lados al cubo.`,
      r`El cubo de un número negativo es negativo: $(-2)^3 = -8$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/radicales',

  lesson: {
    intro: r`En una **ecuación con radicales** la incógnita está dentro de una raíz. Para resolverla, aíslas el radical y elevas ambos lados a la potencia que lo cancela: al cuadrado para una raíz cuadrada, al cubo para una raíz cúbica. Elevar al cuadrado puede introducir soluciones que no cumplen la ecuación original, así que verificar es parte obligatoria del método.`,

    visual: {
      text: r`Resolvamos $\sqrt{x + 2} = x$. La curva \azul{azul} es el lado izquierdo, $y = \sqrt{x+2}$, y la recta \naranja{naranja} es el lado derecho, $y = x$. Se cruzan en un solo punto \verde{verde}: $x = 2$.

Al elevar al cuadrado se obtiene $x + 2 = x^2$, con soluciones $x = 2$ y $x = -1$. ¿De dónde sale la extra? Elevar al cuadrado no distingue $\sqrt{x+2}$ de $-\sqrt{x+2}$. La curva \rojo{roja punteada}, $y = -\sqrt{x+2}$, también cruza la recta, justo en $x = -1$ (punto \rojo{rojo}). Esa intersección no pertenece a la ecuación original: es la solución extraña.`,
      figures: [
        {
          figure: graph({
            x: [-3, 6],
            y: [-3, 5],
            equalAspect: true,
            fns: [
              { expr: 'sqrt(x + 2)', color: 'azul', label: r`\sqrt{x+2}` },
              { expr: '-sqrt(x + 2)', color: 'rojo', dashed: true },
              { expr: 'x', color: 'naranja', label: r`y = x` },
            ],
            points: [
              { x: 2, y: 2, color: 'verde', label: r`x = 2` },
              { x: -1, y: -1, color: 'rojo', open: true, label: r`x = -1` },
            ],
            alt: `Una curva azul, la raíz cuadrada de equis más dos, y una recta naranja, y igual a equis. Se cruzan en el punto verde de coordenadas dos, dos. La rama inferior punteada roja cruza la recta en el punto menos uno, menos uno, que no pertenece a la ecuación.`,
          }),
          caption: r`La ecuación solo se cumple donde se cruzan \azul{$\sqrt{x+2}$} y \naranja{$y = x$}: en $x = 2$. El punto \rojo{$x = -1$} viene de la rama negativa.`,
        },
        {
          figure: table({
            headers: [r`Candidato`, r`$\sqrt{x + 2}$`, r`$x$`, r`¿Sirve?`],
            rows: [
              [r`$x = 2$`, r`$\sqrt{4} = 2$`, r`$2$`, r`Sí: $2 = 2$`],
              [r`$x = -1$`, r`$\sqrt{1} = 1$`, r`$-1$`, r`No: $1 \neq -1$`],
            ],
            alt: `Tabla que sustituye los dos candidatos. Con equis igual a dos ambos lados valen dos. Con equis igual a menos uno el lado izquierdo vale uno y el derecho menos uno, así que no sirve.`,
          }),
          caption: r`Verificar en la ecuación **original** separa la solución de la extraña.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación con radicales tiene la incógnita atrapada dentro de una raíz. Para liberarla, lo primero es dejar la raíz sola en un lado de la ecuación. ' +
        'Después elevas los dos lados a la potencia del índice: si es una raíz cuadrada, al cuadrado; si es cúbica, al cubo. La raíz desaparece y queda una ecuación que ya sabes resolver. ' +
        'Pero hay una trampa. Elevar al cuadrado no distingue entre un número y su opuesto, porque tres al cuadrado y menos tres al cuadrado dan lo mismo. ' +
        'Por eso, a veces aparece una solución que en realidad no sirve. La llamamos solución extraña. ' +
        'Así que, al final, siempre sustituye cada solución en la ecuación original. Recuerda además que una raíz cuadrada nunca es negativa. ' +
        'Con la raíz cúbica no pasa esto, porque el cubo sí distingue los signos. ' +
        'Resumiendo: aísla, eleva, resuelve y verifica.',
      mnemonic: 'Aísla, eleva, resuelve y verifica: una raíz cuadrada nunca es negativa.',
      selfTalk: 'Explica con tus palabras por qué elevar al cuadrado puede producir una solución falsa, pero elevar al cubo no.',
    },

    reading: {
      text: r`**Definición.** Una ecuación con radicales es aquella en la que la incógnita aparece en un radicando, por ejemplo $\sqrt{2x + 3} = x$ o $\sqrt[3]{x - 1} = 2$.

**Procedimiento.**

1. **Aísla** el radical en un lado de la ecuación (si hay dos radicales, aísla uno).
2. **Eleva** ambos lados a la potencia del índice $n$: $(\sqrt[n]{A})^n = A$ (para $n$ par, con $A \ge 0$).
3. **Resuelve** la ecuación resultante (lineal o cuadrática). Si queda otro radical, repite los pasos 1 y 2.
4. **Verifica** cada candidato en la ecuación original.

**Notas.**

- Si $n$ es **par**, elevar a la potencia puede introducir **soluciones extrañas**: si $a = b$ entonces $a^2 = b^2$, pero no al revés ($a^2 = b^2$ también ocurre con $a = -b$). Por eso la verificación es obligatoria.
- Si $n$ es **impar**, elevar al cubo (o a otra potencia impar) es reversible y no produce soluciones extrañas.
- Una raíz cuadrada es siempre $\ge 0$: una ecuación como $\sqrt{A} = -3$ no tiene solución.
- Al elevar al cuadrado una expresión como $x - c$, desarrolla el binomio: $(x - c)^2 = x^2 - 2cx + c^2$.`,
      terms: [
        { term: 'Radicando', def: r`Expresión que está dentro del radical: en $\sqrt{x + 2}$ es $x + 2$.` },
        { term: 'Solución extraña', def: r`Valor que sale de resolver la ecuación ya sin radicales, pero no satisface la ecuación original.` },
        { term: 'Índice', def: r`Número que indica el tipo de raíz: $2$ para raíz cuadrada, $3$ para cúbica.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve con el deslizador $c$ la ecuación $\sqrt{x + 2} = x - c$. La curva \azul{azul} es la raíz, la recta \naranja{naranja} es $y = x - c$ y la curva \rojo{roja punteada} es la rama negativa. Mueve $c$ y **predice** antes de cada cambio: ¿cuántas veces cruza la recta a la curva azul? Observa el punto \verde{verde} (solución) y el punto \rojo{rojo} (candidato extraño, que está en la rama negativa). Con $c = 1$, resuelve la ecuación a mano elevando al cuadrado, y confirma que obtienes los mismos dos candidatos que la gráfica. ¿Cuál de los dos tiene la recta por debajo del eje $x$?`,
      explore: {
        params: [{ name: 'c', label: r`c`, min: -1, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [-3, 8],
          y: [-4, 6],
          fns: [
            { expr: 'sqrt(x + 2)', color: 'azul' },
            { expr: '-sqrt(x + 2)', color: 'rojo', dashed: true },
            { expr: 'x - c', color: 'naranja' },
          ],
          points: [
            { x: '((2c + 1) + sqrt(4c + 9))/2', y: '(1 + sqrt(4c + 9))/2', color: 'verde', label: r`\text{solución}` },
            { x: '((2c + 1) - sqrt(4c + 9))/2', y: '(1 - sqrt(4c + 9))/2', color: 'rojo', open: true, label: r`\text{extraña}` },
          ],
          alt: `Curva azul de la raíz cuadrada de equis más dos, su rama inferior punteada roja y una recta naranja que se desplaza con el deslizador. El punto verde es la solución y el punto rojo hueco es la solución extraña.`,
        }),
        readouts: [
          { label: r`Solución $x$`, expr: '((2c + 1) + sqrt(4c + 9))/2', decimals: 2 },
          { label: r`Candidato extraño $x$`, expr: '((2c + 1) - sqrt(4c + 9))/2', decimals: 2 },
        ],
        prompt: r`El punto \verde{verde} es la solución de $\sqrt{x+2} = x - c$. El punto \rojo{rojo} aparece al elevar al cuadrado, pero está en la rama \rojo{negativa}.`,
      },
    },

    formulas: [
      r`\left(\sqrt[n]{A}\right)^{n} = A`,
      r`\sqrt{A} = B \;\Rightarrow\; A = B^{2} \ \text{y}\ B \ge 0`,
      r`(x - c)^{2} = x^{2} - 2cx + c^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{x + 2} = x \;\Rightarrow\; x = 2$ o $x = -1$ (se dan las dos como solución)`,
        right: r`Solo $x = 2$; $x = -1$ no cumple la ecuación original.`,
        why: r`Al elevar al cuadrado puede entrar una solución extraña. Para $x = -1$: $\sqrt{1} = 1 \neq -1$. Verifica siempre.`,
      },
      {
        wrong: r`$\sqrt{x + 2} = x - 1 \;\Rightarrow\; x + 2 = x^2 - 1$`,
        right: r`$x + 2 = (x - 1)^2 = x^2 - 2x + 1$`,
        why: r`Elevar al cuadrado un binomio no es elevar cada término: $(a - b)^2 \neq a^2 - b^2$. Faltan el término del medio y el signo correcto.`,
      },
      {
        wrong: r`$\sqrt{x + 3} + 4 = 9 \;\Rightarrow\; x + 3 + 16 = 81$`,
        right: r`$\sqrt{x + 3} = 5 \;\Rightarrow\; x + 3 = 25$`,
        why: r`Antes de elevar al cuadrado hay que dejar el radical **solo**. Si no, se eleva al cuadrado una suma, que no se reparte.`,
      },
    ],

    realWorld: r`Las raíces cuadradas aparecen en la rapidez de caída libre, en el período de un péndulo ($T = 2\pi\sqrt{L/g}$) y en la distancia entre dos puntos; despejar la variable dentro del radical lleva a estas ecuaciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['aislar', 'dos-radicales', 'cubica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'extrana':
        return extrana(rng, level);
      case 'dos-radicales':
        return dosRadicales(rng, level);
      case 'cubica':
        return cubica(rng, level);
      default:
        return aislar(rng, level);
    }
  },
});
