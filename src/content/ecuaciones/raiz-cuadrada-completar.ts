/**
 * Ecuaciones cuadráticas: propiedad de la raíz cuadrada y completar el cuadrado.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, gcd, simplifySqrt, quadraticRoots } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['propiedad-raiz', 'completar-monica', 'completar-general'] as const;
type Variant = (typeof VARIANTS)[number];

const noteExact = r`Escribe las soluciones en forma exacta (con los radicales simplificados). Si no tiene solución real, indícalo.`;

/** `(px + q)^2` en LaTeX y en sintaxis del motor (sin paréntesis si q = 0 y p = 1). */
function sqTex(p: number, q: number): string {
  if (q === 0 && p === 1) return 'x^{2}';
  return `(${fmt.linear(p, q)})^{2}`;
}
function sqEx(p: number, q: number): string {
  if (q === 0 && p === 1) return 'x^2';
  return `(${ex.linear(p, q)})^2`;
}

interface Sols {
  /** Soluciones reales (sintaxis del motor); vacío si no hay. */
  exprs: string[];
  /** Las mismas en LaTeX. */
  tex: string[];
  /** Radical simplificado √m = c√s (s = 1 si es racional). */
  c: number;
  s: number;
}

/** Soluciones de (px + q)² = m con m entero. */
function solveSquare(p: number, q: number, m: number): Sols {
  if (m < 0) return { exprs: [], tex: [], c: 0, s: 0 };
  const { coef: c, radicand: s } = simplifySqrt(m);
  if (s === 1) {
    const a = Frac.of(-q + c, p);
    const b = Frac.of(-q - c, p);
    return { exprs: [a.toExpr(), b.toExpr()], tex: [a.toLatex(), b.toLatex()], c, s };
  }
  const g = gcd(gcd(Math.abs(q), c), p);
  const P0 = -q / g;
  const C0 = c / g;
  const D0 = p / g;
  const mk = (sg: 1 | -1): [string, string] => {
    const numE = ex.terms([[P0, ''], [sg * C0, `sqrt(${s})`]]);
    const numL = fmt.terms([[P0, ''], [sg * C0, `\\sqrt{${s}}`]]);
    return D0 === 1 ? [numE, numL] : [`(${numE})/${D0}`, `\\frac{${numL}}{${D0}}`];
  };
  const [e1, l1] = mk(1);
  const [e2, l2] = mk(-1);
  return { exprs: [e1, e2], tex: [l1, l2], c, s };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: propiedad de la raíz cuadrada                                  */
/* -------------------------------------------------------------------------- */

function propiedadRaiz(rng: Rng, level: Level): Problem {
  type Shape = 'x2' | 'binomio' | 'ax2' | 'px' | 'aislar';
  const shapes: Shape[] = level === 1 ? ['x2', 'binomio'] : level === 2 ? ['x2', 'binomio', 'ax2'] : ['binomio', 'px', 'aislar', 'aislar'];
  const shape = rng.pick(shapes);

  let p = 1, q = 0, m = 4;
  let A = 1, C = 0, D = 0;
  const square = (n: number): number => n * n;
  const nonSquare = (): number => {
    for (let i = 0; i < 100; i++) {
      const v = rng.int(2, 60);
      if (!Number.isInteger(Math.sqrt(v))) return v;
    }
    return 7;
  };
  const wantNone = level >= 2 && rng.bool(0.18);
  const pickM = (): number => {
    if (wantNone) return -rng.int(1, 30);
    if (level === 1) return square(rng.int(1, 12));
    return rng.bool(0.25) ? square(rng.int(2, 12)) : nonSquare();
  };

  let stmtTex = '';
  let lhsEx = '';
  let rhsEx = '';

  if (shape === 'x2') {
    p = 1;
    q = 0;
    m = pickM();
    stmtTex = r`x^{2} = ${m}`;
    lhsEx = 'x^2';
    rhsEx = `${m}`;
  } else if (shape === 'binomio') {
    p = 1;
    q = rng.intNZ(-9, 9);
    m = pickM();
    stmtTex = r`${sqTex(1, q)} = ${m}`;
    lhsEx = sqEx(1, q);
    rhsEx = `${m}`;
  } else if (shape === 'ax2') {
    A = rng.int(2, 6);
    m = pickM();
    stmtTex = r`${A}x^{2} = ${A * m}`;
    lhsEx = `${A}*x^2`;
    rhsEx = `${A * m}`;
    p = 1;
    q = 0;
  } else if (shape === 'px') {
    p = rng.int(2, 4);
    q = rng.intNZ(-9, 9);
    m = pickM();
    stmtTex = r`${sqTex(p, q)} = ${m}`;
    lhsEx = sqEx(p, q);
    rhsEx = `${m}`;
  } else {
    // A(x + q)² + C = D  →  (x + q)² = m
    A = rng.pick([2, 3, 4, 5, -2, -3]);
    q = rng.intNZ(-8, 8);
    C = rng.intNZ(-9, 9);
    m = pickM();
    D = A * m + C;
    p = 1;
    stmtTex = r`${fmt.terms([[A, sqTex(1, q)], [C, '']])} = ${D}`;
    lhsEx = ex.terms([[A, sqEx(1, q)], [C, '']]);
    rhsEx = `${D}`;
  }

  const sol = solveSquare(p, q, m);
  const steps: SolutionStep[] = [];
  const sq = sqTex(p, q);

  if (shape === 'ax2') {
    steps.push(step(r`Aísla $x^2$: divide ambos lados entre $${A}$.`, r`x^{2} = ${m}`, { prompt: r`¿Cuánto vale $${A * m} \div ${A}$?`, answer: ans.num(m) }));
  } else if (shape === 'aislar') {
    steps.push(
      step(
        r`Aísla el cuadrado: ${C !== 0 ? r`${C > 0 ? 'resta' : 'suma'} $${Math.abs(C)}$ en ambos lados y luego ` : ''}divide entre $${A}$.`,
        r`${sq} = ${m}`,
        { prompt: r`¿Cuánto vale $\dfrac{${D} ${fmt.signed(-C)}}{${A}}$?`, answer: ans.num(m) },
      ),
    );
  }

  if (m < 0) {
    steps.push(
      step(r`Para aplicar la raíz cuadrada, el lado derecho debe ser mayor o igual que $0$. Aquí $${sq} = ${m}$ pide que un cuadrado sea **negativo**.`, r`${sq} = ${m}`),
      step(r`Un número real elevado al cuadrado nunca es negativo, así que la ecuación **no tiene solución real**.`),
    );
    return build(shape, stmtTex, lhsEx, rhsEx, ans.noSolution({ label: 'x' }), steps, level);
  }

  const lhsRoot = p === 1 && q === 0 ? 'x' : fmt.linear(p, q);
  const radTex = sol.s === 1 ? `${sol.c}` : fmt.sqrt(m);
  steps.push(
    step(
      r`Aplica la **propiedad de la raíz cuadrada**: si $u^2 = k$ con $k \geq 0$, entonces $u = \pm\sqrt{k}$. Recuerda los dos signos.`,
      sol.s === 1 ? r`${lhsRoot} = \pm\sqrt{${m}} = \pm ${sol.c}` : r`${lhsRoot} = \pm\sqrt{${m}}`,
      sol.s === 1 ? { prompt: r`¿Cuánto vale $\sqrt{${m}}$?`, answer: ans.num(sol.c) } : undefined,
    ),
  );
  if (sol.s !== 1 && sol.c !== 1) {
    steps.push(
      step(r`Simplifica el radical sacando los cuadrados perfectos.`, r`\sqrt{${m}} = ${radTex}`, { prompt: r`Simplifica $\sqrt{${m}}$.`, answer: ans.exact(ex.sqrt(m)) }),
    );
  }
  steps.push(
    step(
      p === 1 && q === 0
        ? r`Las soluciones son los dos valores opuestos.`
        : r`Despeja $x$ en cada caso (${q > 0 ? 'resta' : 'suma'} $${Math.abs(q)}$${p > 1 ? ` y divide entre $${p}$` : ''}) y simplifica.`,
      r`x = ${sol.tex[0]} \quad \text{o} \quad x = ${sol.tex[1]}`,
    ),
  );
  return build(shape, stmtTex, lhsEx, rhsEx, ans.set(sol.exprs, { label: 'x' }), steps, level);

  function build(sh: string, tex: string, l: string, rr: string, answer: Problem['answer'], solution: SolutionStep[], lv: Level): Problem {
    return {
      variant: 'propiedad-raiz',
      statement: r`Resuelve la ecuación $${tex}$. ${noteExact}`,
      answer,
      oracle: { kind: 'roots', lhs: l, rhs: rr, var: 'x' },
      seconds: lv === 1 ? 50 : lv === 2 ? 75 : 110,
      hints: [
        r`Primero deja el cuadrado ${sh === 'x2' || sh === 'binomio' || sh === 'px' ? 'solo en un lado' : 'aislado (sin números que lo multipliquen ni lo sumen)'}.`,
        r`Saca la raíz cuadrada de ambos lados, sin olvidar el $\pm$, y despeja $x$.`,
      ],
      solution,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: completar el cuadrado                                     */
/* -------------------------------------------------------------------------- */

function completar(rng: Rng, level: Level, general: boolean): Problem {
  let a = 1, b = 6, c = 2;
  for (let i = 0; i < 600; i++) {
    if (!general) {
      if (level === 1) {
        // Raíces enteras de la misma paridad: el método funciona y el resultado es racional.
        const r1 = rng.intNZ(-8, 8);
        const r2 = rng.intNZ(-8, 8);
        if (r1 === r2 || (r1 + r2) % 2 !== 0 || r1 + r2 === 0) continue;
        a = 1;
        b = -(r1 + r2);
        c = r1 * r2;
      } else {
        a = 1;
        b = level === 2 ? 2 * rng.intNZ(-5, 5) : rng.intNZ(-9, 9);
        c = rng.intNZ(-10, 10);
        const D = b * b - 4 * c;
        if (D === 0) continue;
        const wantNone = rng.bool(0.15);
        if (wantNone !== D < 0) continue;
        if (D > 0 && Number.isInteger(Math.sqrt(D)) && rng.bool(0.7)) continue;
      }
    } else if (level <= 2) {
      a = rng.pick([2, 3]);
      b = a * 2 * rng.intNZ(-4, 4);
      c = rng.intNZ(-9, 9);
      const D = b * b - 4 * a * c;
      if (D === 0) continue;
      if (D < 0 && rng.bool(0.7)) continue;
      if (D > 0 && Number.isInteger(Math.sqrt(D)) && rng.bool(0.7)) continue;
    } else {
      a = rng.int(2, 5);
      b = rng.intNZ(-9, 9);
      c = rng.intNZ(-9, 9);
      const D = b * b - 4 * a * c;
      if (D === 0) continue;
      if (D < 0 && rng.bool(0.8)) continue;
      if (D > 0 && Number.isInteger(Math.sqrt(D)) && rng.bool(0.7)) continue;
    }
    break;
  }

  const b1 = Frac.of(b, a);
  const c1 = Frac.of(c, a);
  const half = b1.div(2);
  const sq = half.mul(half);
  const rhs = sq.sub(c1);
  const stdTex = `${fmt.quadratic(a, b, c)} = 0`;
  const steps: SolutionStep[] = [];

  if (a !== 1) {
    steps.push(
      step(
        r`El coeficiente de $x^2$ debe ser $1$: divide **toda** la ecuación entre $${a}$.`,
        `${fmt.quadratic(1, b1, c1)} = 0`,
        { prompt: r`¿Cuál es el coeficiente de $x$ después de dividir entre $${a}$?`, answer: ans.frac(b1) },
      ),
    );
  }
  steps.push(
    step(
      r`Pasa el término independiente al lado derecho para dejar solo los términos con $x$ a la izquierda.`,
      `${fmt.terms([[1, 'x^{2}'], [b1, 'x']])} = ${fmt.num(c1.neg())}`,
    ),
    step(
      r`Completa el cuadrado: toma la **mitad** del coeficiente de $x$ (es $${fmt.num(half)}$) y elévala al cuadrado.`,
      r`\left(${fmt.num(half)}\right)^{2} = ${fmt.num(sq)}`,
      { prompt: r`¿Cuánto vale $\left(${fmt.num(half)}\right)^{2}$?`, answer: ans.frac(sq) },
    ),
    step(
      r`Suma ese número en **ambos** lados para que el lado izquierdo sea un trinomio cuadrado perfecto.`,
      `${fmt.terms([[1, 'x^{2}'], [b1, 'x'], [sq, '']])} = ${fmt.num(c1.neg())} ${fmt.signed(sq)}`,
    ),
    step(
      r`Factoriza el lado izquierdo como $\left(${fmt.linear(1, half)}\right)^{2}$ y suma los números del lado derecho.`,
      r`\left(${fmt.linear(1, half)}\right)^{2} = ${fmt.num(rhs)}`,
      { prompt: r`¿Cuánto vale $${fmt.num(c1.neg())} ${fmt.signed(sq)}$?`, answer: ans.frac(rhs) },
    ),
  );

  const stmt = r`Resuelve la ecuación $${stdTex}$ completando el cuadrado. ${noteExact}`;
  const base = {
    variant: general ? 'completar-general' : 'completar-monica',
    statement: stmt,
    oracle: { kind: 'roots' as const, lhs: ex.quadratic(a, b, c), rhs: '0', var: 'x' },
    seconds: general ? 180 : 130,
    hints: [
      r`Deja los términos con $x$ a la izquierda y suma a ambos lados el cuadrado de la mitad del coeficiente de $x$${a !== 1 ? ', después de dividir entre el coeficiente de $x^2$' : ''}.`,
      r`El lado izquierdo debe quedar como $(x + h)^2$; luego aplica la raíz cuadrada con $\pm$.`,
    ],
  };

  if (rhs.sign() < 0) {
    steps.push(
      step(r`Un cuadrado real nunca es negativo, pero el lado derecho es $${fmt.num(rhs)}$ (negativo). La ecuación **no tiene solución real**.`),
    );
    return { ...base, answer: ans.noSolution({ label: 'x' }), solution: steps };
  }

  const roots = quadraticRoots(a, b, c);
  const radTex = fmt.sqrtFrac(rhs.n, rhs.d);
  steps.push(
    step(
      r`Saca la raíz cuadrada de ambos lados, sin olvidar el $\pm$.`,
      r`${fmt.linear(1, half)} = \pm ${radTex}`,
    ),
    step(
      r`${half.sign() > 0 ? 'Resta' : 'Suma'} $${fmt.num(half.abs())}$ en ambos lados para despejar $x$.`,
      r`x = ${fmt.num(half.neg())} \pm ${radTex}`,
    ),
    step(half.isInt() && rhs.isInt() ? r`Escribe cada solución por separado.` : r`Escribe cada solución como una sola fracción.`, `x =${roots.roots[0].latex} \\quad \\text{o} \\quad x = ${roots.roots[1].latex}`),
  );
  return { ...base, answer: ans.set(roots.roots.map((x) => x.expr), { label: 'x' }), solution: steps };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/raiz-cuadrada-completar',

  lesson: {
    intro: r`Cuando una ecuación tiene la forma «algo al cuadrado igual a un número», se resuelve sacando raíz cuadrada en ambos lados, sin olvidar que hay **dos** soluciones: $\pm$. Completar el cuadrado es el truco que convierte cualquier cuadrática $x^2 + bx + c = 0$ en una de esas ecuaciones, sumando a ambos lados el número justo para que $x^2 + bx$ sea un cuadrado perfecto.`,

    visual: {
      text: r`Piensa en $x^2 + 6x$ como áreas. El cuadrado \azul{azul} tiene lado $x$ (área $x^2$). Las dos tiras \verde{verdes} miden $3$ por $x$ cada una (área $3x$ cada una, en total $6x$). Juntas forman un cuadrado grande al que **le falta una esquina**: un cuadrado \naranja{naranja} de $3 \times 3$. Esa esquina es la mitad de $6$ al cuadrado, $9$, y es lo que se suma para «completar el cuadrado»: $x^2 + 6x + \naranja{9} = (x + 3)^2$.

La segunda figura muestra el resultado de resolver $x^2 + 6x + 5 = 0$: al completar el cuadrado queda $(x + 3)^2 = 4$, es decir, $x + 3 = \pm 2$. La parábola tiene su vértice en $x = -3$ y las soluciones están a la misma distancia ($2$) a cada lado: $x = -3 \pm 2$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 11],
            y: [-1, 11],
            axes: false,
            grid: false,
            equalAspect: true,
            areas: [
              { expr: '5', expr2: '0', from: 0, to: 5, color: 'azul' },
              { expr: '5', expr2: '0', from: 5, to: 8, color: 'verde' },
              { expr: '8', expr2: '5', from: 0, to: 5, color: 'verde' },
              { expr: '8', expr2: '5', from: 5, to: 8, color: 'naranja' },
            ],
            labels: [
              { x: 2.5, y: 2.5, text: r`x^2`, color: 'azul' },
              { x: 6.5, y: 2.5, text: r`3x`, color: 'verde' },
              { x: 2.5, y: 6.5, text: r`3x`, color: 'verde' },
              { x: 6.5, y: 6.5, text: r`9`, color: 'naranja' },
            ],
            alt: `Un cuadrado azul de lado x, dos rectángulos verdes de tres por x pegados a su derecha y arriba, y un cuadrado naranja de tres por tres en la esquina que completa un cuadrado más grande de lado x más tres.`,
          }),
          caption: r`El área $x^2 + 6x$ más el cuadrado \naranja{$9$} forma el cuadrado de lado $x + 3$ (dibujado con $x = 5$ como ejemplo).`,
        },
        {
          figure: graph({
            x: [-8, 3],
            y: [-6, 12],
            fns: [{ expr: 'x^2 + 6x + 5', color: 'azul', label: r`y = x^2 + 6x + 5` }],
            vlines: [{ at: -3, color: 'verde', dashed: true, label: r`x = -3` }],
            points: [
              { x: -5, y: 0, color: 'rojo', label: r`(-5, 0)` },
              { x: -1, y: 0, color: 'rojo', label: r`(-1, 0)` },
              { x: -3, y: -4, color: 'naranja', label: r`(-3, -4)` },
            ],
            alt: `Parábola azul con vértice naranja en menos tres coma menos cuatro, que cruza el eje horizontal en los puntos rojos menos cinco y menos uno. Una línea vertical verde punteada marca el eje de simetría x igual a menos tres.`,
          }),
          caption: r`$(x + 3)^2 = 4$: las soluciones $-5$ y $-1$ están a $2$ unidades del centro $\verde{-3}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Empecemos por lo más fácil. Si algo al cuadrado es igual a nueve, ese algo puede ser tres o menos tres, porque los dos al cuadrado dan nueve. Por eso, al sacar raíz cuadrada en una ecuación, siempre hay dos signos: más y menos. Y si el número del otro lado es negativo, no hay solución real, porque ningún número real al cuadrado da negativo. ' +
        'Ahora, ¿qué pasa si la ecuación no viene como un cuadrado? Entonces lo construimos. Imagina equis cuadrada más seis equis. Es un cuadrado de lado equis y dos tiras de tres por equis. Si juntas todo, te falta una esquina de tres por tres, que vale nueve. Sumas nueve y obtienes un cuadrado perfecto: equis más tres, al cuadrado. ' +
        'La receta: toma la mitad del número que acompaña a la equis, elévala al cuadrado y súmala en los dos lados de la ecuación. Si el coeficiente de equis cuadrada no es uno, primero divide toda la ecuación entre él. Después, saca raíz cuadrada con más y menos, y despeja.',
      mnemonic: 'La mitad, al cuadrado, en los dos lados; después raíz con más y menos.',
      selfTalk: '¿Por qué hay que sumar el mismo número en ambos lados de la ecuación al completar el cuadrado, y qué pasaría si lo sumaras solo de un lado?',
    },

    reading: {
      text: r`**Propiedad de la raíz cuadrada.** Si $u^2 = k$, entonces:

- si $k > 0$, hay dos soluciones: $u = \sqrt{k}$ y $u = -\sqrt{k}$ (se escribe $u = \pm\sqrt{k}$);
- si $k = 0$, hay una solución: $u = 0$;
- si $k < 0$, no hay solución real.

Aquí $u$ puede ser cualquier expresión, como $x$ o $x - 3$ o $2x + 1$.

**Completar el cuadrado.** Para $x^2 + bx + c = 0$:

1. Pasa $c$ al lado derecho: $x^2 + bx = -c$.
2. Suma $\left(\dfrac{b}{2}\right)^2$ en **ambos** lados: $x^2 + bx + \left(\dfrac{b}{2}\right)^2 = -c + \left(\dfrac{b}{2}\right)^2$.
3. Factoriza el lado izquierdo: $\left(x + \dfrac{b}{2}\right)^2 = -c + \dfrac{b^2}{4}$.
4. Aplica la propiedad de la raíz cuadrada y despeja $x$.

Si $a \neq 1$ en $ax^2 + bx + c = 0$, primero divide toda la ecuación entre $a$.

**Notas.**

- Siempre hay que escribir el $\pm$; olvidarlo pierde una solución.
- Simplifica los radicales: $\sqrt{18} = 3\sqrt{2}$.
- Este método sirve siempre; de hecho, la fórmula general se obtiene completando el cuadrado en $ax^2 + bx + c = 0$.
- Después se usa para escribir cuadráticas como $a(x - h)^2 + k$ y para hallar el centro y el radio de una circunferencia.`,
      terms: [
        { term: 'Trinomio cuadrado perfecto', def: r`Trinomio que es el cuadrado de un binomio: $x^2 + bx + \left(\frac{b}{2}\right)^2 = \left(x + \frac{b}{2}\right)^2$.` },
        { term: 'Completar el cuadrado', def: r`Sumar el término que falta para que $x^2 + bx$ se convierta en un trinomio cuadrado perfecto.` },
        { term: 'Forma exacta', def: r`Solución escrita con radicales simplificados en lugar de un decimal aproximado.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la ecuación $(x - h)^2 = k$ con los deslizadores $h$ y $k$. Las soluciones son $x = h \pm \sqrt{k}$ y aparecen como los puntos \rojo{rojos} donde la parábola corta el eje. **Predice** antes de mover: si $h = 2$ y $k = 9$, ¿dónde estarán los puntos? Compruébalo. Luego haz tres experimentos: 1) pon $k = 0$: ¿cuántas soluciones hay y por qué?; 2) cambia $h$ y observa que el punto medio de las dos soluciones siempre es $h$; 3) busca $h$ y $k$ para que las soluciones sean exactamente $x = -1$ y $x = 5$, y escribe la ecuación $(x - h)^2 = k$ que lograste. Por último, desarrolla esa ecuación y llévala a la forma $x^2 + bx + c = 0$.`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 1 },
          { name: 'k', label: 'k', min: 0, max: 9, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-11, 22],
          fns: [{ expr: '(x - h)^2 - k', color: 'azul' }],
          vlines: [{ at: 'h', color: 'verde', dashed: true }],
          points: [
            { x: 'h + sqrt(k)', y: 0, color: 'rojo' },
            { x: 'h - sqrt(k)', y: 0, color: 'rojo' },
          ],
          alt: `Parábola azul con vértice en h coma menos k; una línea verde punteada marca el eje de simetría x igual a h y dos puntos rojos en el eje horizontal marcan las soluciones h más raíz de k y h menos raíz de k.`,
        }),
        readouts: [
          { label: r`Centro $h$`, expr: 'h', decimals: 0 },
          { label: r`Distancia $\sqrt{k}$ del centro a cada solución`, expr: 'sqrt(k)', decimals: 3 },
          { label: r`Solución mayor $h + \sqrt{k}$`, expr: 'h + sqrt(k)', decimals: 3 },
          { label: r`Solución menor $h - \sqrt{k}$`, expr: 'h - sqrt(k)', decimals: 3 },
        ],
        prompt: r`La curva \azul{$y = (x - h)^2 - k$} vale $0$ exactamente cuando $(x - h)^2 = k$. El centro es la línea \verde{verde}; las soluciones son los puntos \rojo{rojos}.`,
      },
    },

    formulas: [
      r`u^2 = k \;\Longrightarrow\; u = \pm\sqrt{k} \quad (k \geq 0)`,
      r`x^2 + bx + \left(\tfrac{b}{2}\right)^2 = \left(x + \tfrac{b}{2}\right)^2`,
      r`\sqrt{n^2 m} = n\sqrt{m} \quad (n \geq 0)`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 = 9 \;\Rightarrow\; x = 3$`,
        right: r`$x^2 = 9 \;\Rightarrow\; x = \pm 3$`,
        why: r`Tanto $3$ como $-3$ cumplen $x^2 = 9$. Al sacar la raíz de ambos lados hay que escribir $\pm$ para no perder una solución.`,
      },
      {
        wrong: r`$x^2 + 6x = 7 \;\Rightarrow\; (x + 3)^2 = 7$`,
        right: r`$x^2 + 6x + 9 = 7 + 9 \;\Rightarrow\; (x + 3)^2 = 16$`,
        why: r`Para completar el cuadrado se suma $\left(\frac{b}{2}\right)^2$ en **ambos** lados. Si lo sumas solo a la izquierda, cambias la ecuación.`,
      },
      {
        wrong: r`$2x^2 + 8x = 6 \;\Rightarrow\; 2x^2 + 8x + 16 = 6 + 16$`,
        right: r`$x^2 + 4x = 3 \;\Rightarrow\; (x + 2)^2 = 3 + 4 = 7$`,
        why: r`El método de completar el cuadrado requiere que el coeficiente de $x^2$ sea $1$. Divide **toda** la ecuación entre $2$ antes de calcular $\left(\frac{b}{2}\right)^2$.`,
      },
    ],

    realWorld: r`Completar el cuadrado permite hallar el punto más alto de una trayectoria, el centro de una circunferencia a partir de su ecuación o, más adelante en cálculo, integrar expresiones con cuadráticas. Y es el origen de la fórmula general que resuelve cualquier cuadrática.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['propiedad-raiz', 'completar-monica'] : [...VARIANTS]);
    switch (v) {
      case 'completar-monica':
        return completar(rng, level, false);
      case 'completar-general':
        return completar(rng, level === 1 ? 2 : level, true);
      default:
        return propiedadRaiz(rng, level);
    }
  },
});
