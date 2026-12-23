/**
 * Cónicas desplazadas: completar cuadrados para llegar a la forma estándar y hallar centro o vértice.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { fr, shiftTex, sqTex, type Num } from './_conicas-a';

const VARIANTS = ['parabola', 'elipse', 'hiperbola', 'forma-estandar'] as const;
type Variant = (typeof VARIANTS)[number];

const nz = (rng: Rng, lo: number, hi: number): number => rng.intNZ(lo, hi);

/* -------------------------------------------------------------------------- */
/*  Elipses e hipérbolas:  C1 (x − h)² + C2 (y − k)² = L                        */
/* -------------------------------------------------------------------------- */

interface Central {
  kind: 'elipse' | 'hiperbola';
  C1: number;
  C2: number;
  h: Frac;
  k: Frac;
  L: number;
}

const dxOf = (c: Central): number => c.L / Math.abs(c.C1);
const dyOf = (c: Central): number => c.L / Math.abs(c.C2);

/** Coeficientes de la ecuación general C1 x² + C2 y² + D x + E y + F = 0. */
function coefs(c: Central): { D: Frac; E: Frac; F: Frac } {
  const D = c.h.mul(c.C1).mul(-2);
  const E = c.k.mul(c.C2).mul(-2);
  const F = c.h.mul(c.h).mul(c.C1).add(c.k.mul(c.k).mul(c.C2)).sub(c.L);
  return { D, E, F };
}

const generalTexC = (c: Central): string => {
  const { D, E, F } = coefs(c);
  return `${fmt.terms([[c.C1, 'x^{2}'], [c.C2, 'y^{2}'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
};

/** Forma estándar en LaTeX con denominadores y centro dados (permite construir distractores). */
function stdTexC(c: Central, dx: number, dy: number, h: Frac, k: Frac): string {
  const tx = `\\frac{${sqTex('x', h)}}{${dx}}`;
  const ty = `\\frac{${sqTex('y', k)}}{${dy}}`;
  if (c.kind === 'elipse') return `${tx} + ${ty} = 1`;
  return c.C1 > 0 ? `${tx} - ${ty} = 1` : `${ty} - ${tx} = 1`;
}
const stdOf = (c: Central): string => stdTexC(c, dxOf(c), dyOf(c), c.h, c.k);

/** Eje mayor (elipse) o transversal (hipérbola) horizontal. */
const isHoriz = (c: Central): boolean => (c.kind === 'elipse' ? dxOf(c) > dyOf(c) : c.C1 > 0);
/** a² (denominador del semieje que lleva a los vértices). */
const a2Of = (c: Central): number => (c.kind === 'elipse' ? Math.max(dxOf(c), dyOf(c)) : c.C1 > 0 ? dxOf(c) : dyOf(c));
const aOf = (c: Central): number => Math.round(Math.sqrt(a2Of(c)));

/** Vértice «positivo»: derecho si el eje es horizontal, superior si es vertical. */
function vertexOf(c: Central): [Frac, Frac] {
  return isHoriz(c) ? [c.h.add(aOf(c)), c.k] : [c.h, c.k.add(aOf(c))];
}

const PAIRS_1: [number, number][] = [[16, 4], [4, 16], [36, 9], [9, 36], [36, 4], [4, 36]];
const PAIRS_2: [number, number][] = [[9, 4], [4, 9], [16, 9], [9, 16], [25, 9], [9, 25], [25, 4], [4, 25], [16, 4], [4, 16]];
const PAIRS_3: [number, number][] = [[9, 4], [4, 9], [16, 9], [9, 16], [25, 9], [9, 25], [25, 4], [4, 25], [25, 16], [16, 25]];

/**
 * Construye una elipse o hipérbola desplazada. (a2, b2) son los denominadores del término
 * positivo y del otro; en la elipse son los de x y y en ese orden.
 */
function makeCentral(rng: Rng, kind: 'elipse' | 'hiperbola', level: Level): Central {
  const pairs = level === 1 ? PAIRS_1 : level === 2 ? PAIRS_2 : PAIRS_3;
  const [p1, p2] = rng.pick(pairs);
  const vertical = rng.bool();
  const L = lcm(p1, p2);
  let C1: number, C2: number;
  if (kind === 'elipse') {
    C1 = L / p1;
    C2 = L / p2;
  } else if (!vertical) {
    C1 = L / p1;
    C2 = -L / p2;
  } else {
    C1 = -L / p2;
    C2 = L / p1;
  }
  const range = level === 1 ? 5 : 4;
  for (let i = 0; i < 60; i++) {
    let h = Frac.of(nz(rng, -range, range));
    let k = Frac.of(nz(rng, -range, range));
    if (level === 3) {
      if (C1 % 4 === 0 && rng.bool()) h = Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2);
      if (C2 % 4 === 0 && rng.bool()) k = Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2);
    }
    const c: Central = { kind, C1, C2, h, k, L };
    const { D, E, F } = coefs(c);
    if (D.isInt() && E.isInt() && F.isInt()) return c;
  }
  return { kind, C1, C2, h: Frac.of(1), k: Frac.of(-1), L };
}

/** Pasos para completar cuadrados en C1 x² + C2 y² + D x + E y + F = 0 hasta la forma estándar. */
function centralSteps(c: Central, vertexPrompt: boolean): SolutionStep[] {
  const { D, E, F } = coefs(c);
  const { C1, C2, h, k, L } = c;
  const inX = fmt.terms([[1, 'x^{2}'], [h.mul(-2), 'x']]);
  const inY = fmt.terms([[1, 'y^{2}'], [k.mul(-2), 'y']]);
  const fullX = fmt.terms([[1, 'x^{2}'], [h.mul(-2), 'x'], [h.mul(h), '']]);
  const fullY = fmt.terms([[1, 'y^{2}'], [k.mul(-2), 'y'], [k.mul(k), '']]);
  const addX = h.mul(h).mul(C1);
  const addY = k.mul(k).mul(C2);
  const horiz = isHoriz(c);
  const a = aOf(c);
  const [vx, vy] = vertexOf(c);
  const name = c.kind === 'elipse' ? 'elipse' : 'hipérbola';
  const steps: SolutionStep[] = [
    step(
      r`Agrupa los términos en $x$ y los términos en $y$ en el lado izquierdo, y pasa la constante al lado derecho.`,
      r`${fmt.terms([[C1, 'x^{2}'], [D, 'x'], [C2, 'y^{2}'], [E, 'y']])} = ${fmt.num(F.neg())}`,
    ),
    step(
      r`Saca como factor común el coeficiente de $x^2$ en el grupo de $x$ y el de $y^2$ en el grupo de $y$, para que dentro de cada paréntesis los cuadrados tengan coeficiente $1$.`,
      r`${fmt.terms([[C1, `(${inX})`], [C2, `(${inY})`]])} = ${fmt.num(F.neg())}`,
    ),
    step(
      r`Completa el cuadrado en cada paréntesis: suma el cuadrado de la mitad del coeficiente lineal, es decir, $${fmt.num(h.mul(h))}$ en el de $x$ y $${fmt.num(k.mul(k))}$ en el de $y$. Como cada paréntesis está multiplicado por su coeficiente, a la derecha se suman $${fmt.paren(C1)} \cdot ${fmt.paren(h.mul(h))}$ y $${fmt.paren(C2)} \cdot ${fmt.paren(k.mul(k))}$.`,
      r`${fmt.terms([[C1, `(${fullX})`], [C2, `(${fullY})`]])} = ${fmt.num(F.neg())} ${fmt.signed(addX)} ${fmt.signed(addY)} = ${L}`,
      { prompt: r`Al completar los dos cuadrados, ¿qué número queda del lado derecho antes de dividir?`, answer: ans.num(L) },
    ),
    step(
      r`Cada paréntesis es un trinomio cuadrado perfecto: factorízalo.`,
      r`${fmt.terms([[C1, sqTex('x', h)], [C2, sqTex('y', k)]])} = ${L}`,
    ),
    step(
      r`Divide ambos lados entre $${L}$ para que el lado derecho sea $1$. Esta es la forma estándar y de ella se lee el centro $(h, k)$: lo que se resta en cada paréntesis.`,
      stdOf(c),
      { prompt: r`¿Cuál es el centro de la ${name}?`, answer: ans.tuple([h, k]) },
    ),
  ];
  if (vertexPrompt) {
    steps.push(
      step(
        c.kind === 'elipse'
          ? r`El denominador mayor es $a^2 = ${a2Of(c)}$, así que $a = ${a}$ y el eje mayor es ${horiz ? 'horizontal' : 'vertical'}. Los vértices están a $a$ unidades del centro sobre ese eje; el ${horiz ? 'de la derecha' : 'de arriba'} es:`
          : r`El término positivo es ${horiz ? '$(x - h)^2$' : '$(y - k)^2$'}, así que $a^2 = ${a2Of(c)}$ y $a = ${a}$. Los vértices están a $a$ unidades del centro, ${horiz ? 'a los lados' : 'arriba y abajo'}; el ${horiz ? 'de la derecha' : 'de arriba'} es:`,
        horiz ? r`V = (h + a,\ k) = ${fmt.point(vx, vy)}` : r`V = (h,\ k + a) = ${fmt.point(vx, vy)}`,
      ),
    );
  }
  return steps;
}

function centralProblem(rng: Rng, level: Level, kind: 'elipse' | 'hiperbola'): Problem {
  const c = makeCentral(rng, kind, level);
  const horiz = isHoriz(c);
  const [vx, vy] = vertexOf(c);
  const vLabel = horiz ? r`Vértice derecho` : r`Vértice superior`;
  const nm = kind === 'elipse' ? 'elipse' : 'hipérbola';
  return {
    variant: kind,
    statement: r`La ecuación $${generalTexC(c)}$ representa una ${nm}. Complétala a cuadrados para hallar su centro y su ${horiz ? 'vértice de la derecha' : 'vértice de arriba'}.`,
    answer: ans.multi([
      [r`Centro`, ans.tuple([c.h, c.k])],
      [vLabel, ans.tuple([vx, vy])],
    ]),
    answerLatex: r`C = ${fmt.point(c.h, c.k)}, \quad V = ${fmt.point(vx, vy)}`,
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Agrupa los términos en $x$, los términos en $y$, y pasa la constante al otro lado. Luego saca factor común el coeficiente de cada cuadrado.`,
      r`Dentro de cada paréntesis suma la mitad del coeficiente lineal al cuadrado, **y a la derecha suma lo mismo multiplicado por el factor que está afuera**.`,
    ],
    solution: centralSteps(c, true),
  };
}

/* -------------------------------------------------------------------------- */
/*  Parábolas: (s − cs)² = 4p (l − cl)                                         */
/* -------------------------------------------------------------------------- */

interface Par {
  /** 'v': (x − h)² = 4p(y − k).  'h': (y − k)² = 4p(x − h). */
  o: 'v' | 'h';
  A: number;
  p: Frac;
  /** Vértice. */
  vx: number;
  vy: number;
}

function makePar(rng: Rng, level: Level): Par {
  const o = rng.pick(['v', 'h'] as const);
  const range = level === 1 ? 5 : level === 2 ? 7 : 5;
  const vx = nz(rng, -range, range);
  const vy = nz(rng, -range, range);
  if (level === 1) return { o, A: 1, p: Frac.of(rng.sign() * rng.int(1, 3)), vx, vy };
  if (level === 2) return { o, A: 1, p: Frac.of(rng.sign() * rng.int(1, 5)), vx, vy };
  return { o, A: rng.pick([2, 3]), p: Frac.of(rng.sign() * rng.pick([1, 2, 3, 4, 5]), 2), vx, vy };
}

const parParts = (q: Par) => {
  const s = q.o === 'v' ? 'x' : 'y';
  const l = q.o === 'v' ? 'y' : 'x';
  const cs = q.o === 'v' ? q.vx : q.vy;
  const cl = q.o === 'v' ? q.vy : q.vx;
  const four = q.p.mul(4); // 4p (entero)
  const D = -2 * q.A * cs;
  const E = -q.A * four.toNumber();
  const F = q.A * cs * cs + q.A * four.toNumber() * cl;
  return { s, l, cs, cl, four, D, E, F };
};

const parGeneral = (q: Par): string => {
  const { s, l, D, E, F } = parParts(q);
  return `${fmt.terms([[q.A, `${s}^{2}`], [D, s], [E, l], [F, '']])} = 0`;
};

/** Forma estándar con vértice (cs, cl) y valor 4p dado. */
const parStd = (s: string, l: string, cs: Num, cl: Num, four: Num): string =>
  `${sqTex(s, cs)} = ${fmt.terms([[fr(four), `(${shiftTex(l, cl)})`]])}`;

const parFocus = (q: Par): [Frac, Frac] => (q.o === 'v' ? [Frac.of(q.vx), Frac.of(q.vy).add(q.p)] : [Frac.of(q.vx).add(q.p), Frac.of(q.vy)]);

function parSteps(q: Par, withFocus: boolean): SolutionStep[] {
  const { s, l, cs, cl, four, D, E, F } = parParts(q);
  const A = q.A;
  const c0 = F / A; // cs² + 4p·cl
  const steps: SolutionStep[] = [
    step(
      r`Deja en el lado izquierdo los términos en $${s}$ (el que está al cuadrado) y pasa los demás al lado derecho.`,
      r`${fmt.terms([[A, `${s}^{2}`], [D, s]])} = ${fmt.terms([[-E, l], [-F, '']])}`,
    ),
  ];
  if (A !== 1) {
    steps.push(
      step(
        r`Divide ambos lados entre $${A}$ para que $${s}^2$ tenga coeficiente $1$.`,
        r`${fmt.terms([[1, `${s}^{2}`], [D / A, s]])} = ${fmt.terms([[-E / A, l], [-c0, '']])}`,
      ),
    );
  }
  steps.push(
    step(
      r`Completa el cuadrado: suma a ambos lados el cuadrado de la mitad del coeficiente de $${s}$, es decir, $${fmt.paren(-cs)}^2 = ${cs * cs}$.`,
      r`${fmt.terms([[1, `${s}^{2}`], [-2 * cs, s], [cs * cs, '']])} = ${fmt.terms([[four, l], [-c0, '']])} + ${cs * cs}`,
      { prompt: r`Para completar el cuadrado en $${s}$, ¿qué número sumas a ambos lados?`, answer: ans.num(cs * cs) },
    ),
    step(
      r`Factoriza el trinomio cuadrado perfecto de la izquierda y, a la derecha, simplifica y saca factor común el coeficiente de $${l}$ para llegar a la forma $(${s} - ${q.o === 'v' ? 'h' : 'k'})^2 = 4p(${l} - ${q.o === 'v' ? 'k' : 'h'})$.`,
      parStd(s, l, cs, cl, four),
    ),
    step(
      r`Lee el vértice: es el punto $(h, k)$ formado por lo que se resta dentro de cada paréntesis.`,
      r`V = ${fmt.point(q.vx, q.vy)}`,
      { prompt: r`¿Cuál es el vértice?`, answer: ans.tuple([q.vx, q.vy]) },
    ),
  );
  if (withFocus) {
    const [fx, fy] = parFocus(q);
    steps.push(
      step(
        r`Compara con $4p$: $4p = ${fmt.num(four)}$, así que $p = ${fmt.num(q.p)}$. El foco está a $p$ unidades del vértice, sobre el eje de simetría (${q.o === 'v' ? 'vertical' : 'horizontal'}).`,
        q.o === 'v' ? r`F = (h,\ k + p) = ${fmt.point(fx, fy)}` : r`F = (h + p,\ k) = ${fmt.point(fx, fy)}`,
      ),
    );
  }
  return steps;
}

function parabola(rng: Rng, level: Level): Problem {
  const q = makePar(rng, level);
  const [fx, fy] = parFocus(q);
  return {
    variant: 'parabola',
    statement:
      level === 1
        ? r`Completa cuadrados en $${parGeneral(q)}$ para hallar el vértice de la parábola.`
        : r`Completa cuadrados en $${parGeneral(q)}$ para hallar el vértice y el foco de la parábola.`,
    answer:
      level === 1
        ? ans.tuple([q.vx, q.vy])
        : ans.multi([
            [r`Vértice`, ans.tuple([q.vx, q.vy])],
            [r`Foco`, ans.tuple([fx, fy])],
          ]),
    answerLatex: level === 1 ? r`V = ${fmt.point(q.vx, q.vy)}` : r`V = ${fmt.point(q.vx, q.vy)}, \quad F = ${fmt.point(fx, fy)}`,
    seconds: level === 1 ? 120 : 170,
    hints: [
      r`Solo se completa el cuadrado en la variable que está al cuadrado (${q.o === 'v' ? '$x$' : '$y$'}); la otra variable queda como un término lineal.`,
      r`Después de factorizar, el lado derecho debe quedar como $4p$ por $(${q.o === 'v' ? 'y' : 'x'} - \text{número})$.`,
    ],
    solution: parSteps(q, level !== 1),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: forma estándar (opción múltiple)                               */
/* -------------------------------------------------------------------------- */

function formaEstandar(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['parabola', 'elipse', 'hiperbola'] as const);
  if (kind === 'parabola') {
    const q = makePar(rng, level === 3 ? 2 : level);
    const { s, l, cs, cl, four } = parParts(q);
    const correct = parStd(s, l, cs, cl, four);
    const optionTexts = [
      correct,
      parStd(s, l, -cs, -cl, four), // signos de h y k invertidos
      `${sqTex(l, cl)} = ${fmt.terms([[four, `(${shiftTex(s, cs)})`]])}`, // papeles de x e y intercambiados
      `${sqTex(s, cs)} = ${fmt.terms([[q.p, `(${shiftTex(l, cl)})`]])}`, // p en lugar de 4p
    ].map((t) => `$${t}$`);
    return {
      variant: 'forma-estandar',
      statement: r`La ecuación $${parGeneral(q)}$ representa una parábola. ¿Cuál es su forma estándar?`,
      answer: ans.choice(optionTexts, 0),
      answerLatex: correct,
      seconds: 150,
      hints: [
        r`Completa el cuadrado en ${s === 'x' ? '$x$' : '$y$'}: suma a ambos lados el cuadrado de la mitad del coeficiente lineal.`,
        r`Revisa los signos: lo que se resta dentro del paréntesis es la coordenada del vértice, y $4p$ es el factor que queda afuera del otro paréntesis.`,
      ],
      solution: parSteps(q, false),
    };
  }
  const c = makeCentral(rng, kind, level === 3 ? 2 : level);
  const dx = dxOf(c);
  const dy = dyOf(c);
  const correct = stdOf(c);
  const options = [
    correct,
    stdTexC(c, dx, dy, c.h.neg(), c.k.neg()), // signos del centro invertidos
    stdTexC(c, dy, dx, c.h, c.k), // denominadores intercambiados
    stdTexC(c, Math.round(Math.sqrt(dx)), Math.round(Math.sqrt(dy)), c.h, c.k), // a y b en lugar de a² y b²
  ].map((t) => `$${t}$`);
  return {
    variant: 'forma-estandar',
    statement: r`La ecuación $${generalTexC(c)}$ representa una ${kind === 'elipse' ? 'elipse' : 'hipérbola'}. ¿Cuál es su forma estándar?`,
    answer: ans.choice(options, 0),
    answerLatex: correct,
    seconds: 170,
    hints: [
      r`Agrupa $x$ con $x$ y $y$ con $y$, saca factor común y completa cuadrados. Al final divide para que el lado derecho sea $1$.`,
      r`Los denominadores son $a^2$ y $b^2$ (los cuadrados), y lo que se resta en cada paréntesis es la coordenada del centro.`,
    ],
    solution: centralSteps(c, false),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/conicas-desplazadas',

  lesson: {
    intro: r`Cuando el centro o el vértice de una cónica no está en el origen, su ecuación trae términos lineales ($x$, $y$) y no se ve dónde está la curva. **Completar cuadrados** convierte esa ecuación en la forma estándar desplazada, donde el centro o el vértice $(h, k)$ se lee directamente, lo que se resta dentro de cada paréntesis. Después, vértices, focos y asíntotas se calculan igual que en el origen y se corren $h$ y $k$.`,

    visual: {
      text: r`La elipse gris punteada está centrada en el origen: $\frac{x^2}{9} + \frac{y^2}{4} = 1$. La \azul{azul} es la misma elipse corrida \rojo{3} unidades a la derecha y \naranja{2} hacia arriba: su centro es $(\rojo{3}, \naranja{2})$. En la ecuación, el corrimiento aparece **dentro de los paréntesis**:

$$\frac{(x - \rojo{3})^2}{9} + \frac{(y - \naranja{2})^2}{4} = 1$$

Fíjate en el signo: lo que se **resta** es la coordenada del centro. Por eso $(x + 1)^2$ significa $h = -1$.

En la tabla ves cómo completar un cuadrado: tomas la mitad del coeficiente de $x$, la elevas al cuadrado, la sumas (y la compensas del otro lado) y el trinomio se vuelve $(x - h)^2$.`,
      figures: [
        {
          figure: graph({
            x: [-5, 8],
            y: [-4, 6],
            equalAspect: true,
            implicit: [
              { expr: 'x^2/9 + y^2/4 - 1', color: 'gris', dashed: true },
              { expr: '(x - 3)^2/9 + (y - 2)^2/4 - 1', color: 'azul' },
            ],
            segments: [
              { from: [0, 0], to: [3, 0], color: 'rojo', arrow: true, label: r`3` },
              { from: [3, 0], to: [3, 2], color: 'naranja', arrow: true, label: r`2` },
            ],
            points: [
              { x: 0, y: 0, color: 'gris' },
              { x: 3, y: 2, color: 'morado', label: r`(h, k) = (3, 2)` },
            ],
            alt: `Dos elipses iguales: una gris punteada con centro en el origen y una azul con centro en el punto tres coma dos. Una flecha roja de longitud tres y una flecha naranja de longitud dos muestran el corrimiento del centro.`,
          }),
          caption: r`El centro se corrió \rojo{3} a la derecha y \naranja{2} hacia arriba: $h = 3$, $k = 2$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Ejemplo con $x^2 - 6x$`],
            rows: [
              [r`Mitad del coeficiente de $x$`, r`$-6 \div 2 = -3$`],
              [r`Elévala al cuadrado`, r`$(-3)^2 = 9$`],
              [r`Súmala (y compénsala del otro lado)`, r`$x^2 - 6x + 9$`],
              [r`Factoriza`, r`$(x - 3)^2$`],
            ],
            alt: `Tabla con cuatro pasos para completar el cuadrado de x al cuadrado menos seis x: la mitad de menos seis es menos tres, su cuadrado es nueve, se suma nueve y el resultado se factoriza como x menos tres al cuadrado.`,
          }),
          caption: r`Completar el cuadrado: $x^2 + Bx$ se convierte en $\left(x + \frac{B}{2}\right)^2$ al sumar $\left(\frac{B}{2}\right)^2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una cónica con el centro en el origen tiene una ecuación muy limpia. Si la mueves de lugar, aparecen términos con equis sola y con ye sola, y ya no se ve dónde quedó. ' +
        'La forma estándar desplazada lo arregla: en lugar de equis aparece equis menos hache, y en lugar de ye, ye menos ka. El punto hache, ka es el centro, o el vértice si es una parábola. ' +
        'Para llegar ahí se completan cuadrados. Primero agrupa los términos con equis, y aparte los de ye, y manda el número suelto al otro lado. ' +
        'Después saca de cada grupo su coeficiente. Luego toma la mitad del coeficiente de equis, elévala al cuadrado y súmala dentro del paréntesis, pero también al otro lado, multiplicada por lo que está afuera. Haz lo mismo con ye. ' +
        'Factoriza, y si es una elipse o una hipérbola, divide para que a la derecha quede uno. ' +
        'Cuidado con el signo: equis más tres significa que el centro está en menos tres.',
      mnemonic: 'Lo que se resta dentro del paréntesis es la coordenada del centro: equis menos hache, ye menos ka.',
      selfTalk: '¿Por qué, al sumar un número dentro de un paréntesis que está multiplicado por algo, tienes que sumar al otro lado ese número multiplicado por el factor de afuera?',
    },

    reading: {
      text: r`**Definición.** Una cónica desplazada es una cónica cuyo centro (elipse, hipérbola) o vértice (parábola) está en un punto $(h, k)$ distinto del origen. Su ecuación se obtiene sustituyendo $x$ por $x - h$ y $y$ por $y - k$ en la ecuación estándar.

- Parábola con eje vertical: $(x - h)^2 = 4p(y - k)$; vértice $(h, k)$, foco $(h, k + p)$, directriz $y = k - p$. Con eje horizontal: $(y - k)^2 = 4p(x - h)$; foco $(h + p, k)$, directriz $x = h - p$.
- Elipse: $\dfrac{(x - h)^2}{a^2} + \dfrac{(y - k)^2}{b^2} = 1$ con $a > b$ (eje mayor horizontal); centro $(h, k)$, vértices $(h \pm a, k)$. Si el denominador mayor está bajo $(y - k)^2$, el eje mayor es vertical y los vértices son $(h, k \pm a)$.
- Hipérbola: $\dfrac{(x - h)^2}{a^2} - \dfrac{(y - k)^2}{b^2} = 1$; centro $(h, k)$, vértices $(h \pm a, k)$. Si el término positivo es el de $y$, los vértices son $(h, k \pm a)$.

**Procedimiento (completar cuadrados).**

1. Agrupa los términos en $x$ y los términos en $y$ a la izquierda; pasa la constante a la derecha.
2. Saca factor común el coeficiente de $x^2$ del grupo de $x$, y el de $y^2$ del grupo de $y$.
3. Dentro de cada paréntesis suma $\left(\frac{B}{2}\right)^2$, donde $B$ es el coeficiente lineal. A la derecha suma lo mismo **multiplicado por el factor que está afuera**.
4. Factoriza cada trinomio como $(x - h)^2$ y $(y - k)^2$.
5. En la elipse y la hipérbola divide entre el número de la derecha para obtener $1$. En la parábola, deja el cuadrado solo a un lado y saca factor común $4p$ del otro.
6. Lee $(h, k)$ y calcula vértices, focos, etc., sumando y restando a $h$ o a $k$.

**Notas.**

- En una parábola solo se completa el cuadrado en la variable que está al cuadrado.
- Si $x^2$ y $y^2$ tienen coeficiente distinto de $1$, el paso 2 es indispensable.
- Si el lado derecho de una elipse o hipérbola queda en $0$ o es negativo, la ecuación no representa una elipse o hipérbola usual: puede ser un punto, dos rectas o ningún punto.`,
      terms: [
        { term: 'Completar el cuadrado', def: r`Sumar $\left(\frac{B}{2}\right)^2$ a $x^2 + Bx$ para obtener el trinomio cuadrado perfecto $\left(x + \frac{B}{2}\right)^2$.` },
        { term: 'Forma estándar', def: r`Ecuación con los cuadrados $(x - h)^2$ y $(y - k)^2$ de la que se leen directamente el centro o el vértice y las longitudes $a$, $b$, $p$.` },
        { term: 'Centro', def: r`Punto $(h, k)$ medio de los vértices de una elipse o una hipérbola.` },
        { term: 'Traslación', def: r`Movimiento que corre toda la figura $h$ unidades en horizontal y $k$ en vertical sin cambiar su forma.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $h$ y $k$: la elipse azul se traslada y abajo ves cómo cambian los coeficientes de su ecuación general $4x^2 + 9y^2 + Dx + Ey + F = 0$. **Predice antes de mover.** 1) Con $h = 0$ y $k = 0$ anota $D$, $E$ y $F$; 2) mueve solo $h$ a $2$: ¿qué coeficiente cambió y cuánto?; 3) predice $D$, $E$ y $F$ para el centro $(-1, 3)$ y comprueba; 4) ¿puedes recuperar $h$ y $k$ mirando solo $D$ y $E$? Escribe las fórmulas $h = \dots$ y $k = \dots$. Descubrirás que completar cuadrados es deshacer lo que hace el corrimiento.`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 2 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-7, 7],
          equalAspect: true,
          implicit: [
            { expr: 'x^2/9 + y^2/4 - 1', color: 'gris', dashed: true },
            { expr: '(x - h)^2/9 + (y - k)^2/4 - 1', color: 'azul' },
          ],
          points: [{ x: 'h', y: 'k', color: 'rojo', label: r`(h, k)` }],
          alt: `Elipse azul que se traslada según los deslizadores h y k, con su centro marcado por un punto rojo, junto a la elipse gris punteada original centrada en el origen.`,
        }),
        readouts: [
          { label: r`$D$ (coeficiente de $x$)`, expr: '-8*h', decimals: 0 },
          { label: r`$E$ (coeficiente de $y$)`, expr: '-18*k', decimals: 0 },
          { label: r`$F$ (constante)`, expr: '4*h^2 + 9*k^2 - 36', decimals: 0 },
        ],
        prompt: r`La ecuación es $4(x - h)^2 + 9(y - k)^2 = 36$. Al desarrollarla, $D = -8h$, $E = -18k$ y $F = 4h^2 + 9k^2 - 36$. El centro \rojo{rojo} es $(h, k)$.`,
      },
    },

    formulas: [
      r`x^{2} + Bx + \left(\tfrac{B}{2}\right)^{2} = \left(x + \tfrac{B}{2}\right)^{2}`,
      r`(x - h)^{2} = 4p(y - k) \qquad V(h, k)`,
      r`\frac{(x - h)^{2}}{a^{2}} + \frac{(y - k)^{2}}{b^{2}} = 1 \qquad C(h, k)`,
      r`\frac{(x - h)^{2}}{a^{2}} - \frac{(y - k)^{2}}{b^{2}} = 1 \qquad C(h, k)`,
    ],

    mistakes: [
      {
        wrong: r`$4x^2 - 8x + 9y^2 = 32 \;\to\; 4(x^2 - 2x + 1) + 9y^2 = 32 + 1$`,
        right: r`$4(x^2 - 2x + 1) + 9y^2 = 32 + 4 \cdot 1$`,
        why: r`El $1$ que sumaste está dentro de un paréntesis que se multiplica por $4$, así que en realidad sumaste $4$. Al lado derecho debes sumar lo mismo: coeficiente por número añadido.`,
      },
      {
        wrong: r`$(x + 3)^2 + (y - 1)^2 = 4$ tiene centro $(3, 1)$`,
        right: r`El centro es $(-3, 1)$`,
        why: r`La forma es $(x - h)^2$. Como $x + 3 = x - (-3)$, resulta $h = -3$. Lo que se **resta** es la coordenada; el signo que ves está al revés.`,
      },
      {
        wrong: r`$(x - 2)^2 = 8y - 16$ tiene vértice $(2, -16)$`,
        right: r`$(x - 2)^2 = 8(y - 2)$: vértice $(2, 2)$`,
        why: r`Antes de leer $k$ hay que sacar factor común el coeficiente de $y$: $8y - 16 = 8(y - 2)$. Lo que se resta dentro del paréntesis es $k$, no el número suelto.`,
      },
    ],

    realWorld: r`Un puente colgante cuyo cable es una parábola no tiene el vértice en el origen de ningún plano: se coloca el sistema de coordenadas donde convenga y la ecuación queda desplazada. Lo mismo ocurre con órbitas elípticas, cuyo centro no es el origen del plano que se elija.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'elipse':
        return centralProblem(rng, level, 'elipse');
      case 'hiperbola':
        return centralProblem(rng, level, 'hiperbola');
      case 'forma-estandar':
        return formaEstandar(rng, level);
      default:
        return parabola(rng, level);
    }
  },
});


