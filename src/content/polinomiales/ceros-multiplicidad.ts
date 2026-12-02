/**
 * Ceros de un polinomio factorizado, multiplicidad y comportamiento de la gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { ChoiceOption, Level, Problem, Rng } from '@/core/types';
import { factorTex, factoredTex, factoredExpr, polyFromZeros, linFactor, type Zero } from './_polinomiales-b';

const VARIANTS = ['ceros', 'multiplicidad', 'cruza-toca', 'grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

function sortZeros(z: Zero[]): Zero[] {
  return [...z].sort((a, b) => a.root.cmp(b.root));
}

/** Ceros distintos: enteros en [-5, 5] y, si se pide, algún racional p/q con q ∈ {2, 3}. */
function pickRoots(rng: Rng, count: number, opts: { zeroOk: boolean; frac: number; span?: number }): Frac[] {
  const span = opts.span ?? 5;
  for (let i = 0; i < 200; i++) {
    const roots: Frac[] = [];
    for (let k = 0; k < count; k++) {
      if (k < opts.frac) {
        const q = rng.pick([2, 3]);
        const p = rng.intNZ(-span, span);
        roots.push(Frac.of(p, q));
      } else {
        roots.push(Frac.of(opts.zeroOk ? rng.int(-span, span) : rng.intNZ(-span, span)));
      }
    }
    const keys = new Set(roots.map((x) => x.toExpr()));
    const fracsOk = roots.slice(0, opts.frac).every((x) => x.d > 1);
    if (keys.size === count && fracsOk) return roots;
  }
  return [Frac.of(-2), Frac.of(1), Frac.of(3)].slice(0, count);
}

/** Cero: «x = 2». */
const zeroTex = (z: Frac): string => `x = ${fmt.num(z)}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar los ceros                                               */
/* -------------------------------------------------------------------------- */

function cerosVariant(rng: Rng, level: Level): Problem {
  const irreducible = level === 3 && rng.bool(0.6) ? rng.pick([1, 2, 4, 5, 9]) : 0;
  const count = level === 1 || irreducible ? 3 : rng.pick([3, 4]);
  const roots = pickRoots(rng, count, { zeroOk: level >= 2, frac: level === 1 ? 0 : level === 2 ? rng.int(0, 1) : 1 });
  const zeros: Zero[] = roots.map((root) => ({
    root,
    mult: level === 1 ? (rng.bool(0.35) ? 2 : 1) : rng.pick([1, 1, 2, 3]),
  }));
  const lead = level === 1 ? 1 : rng.pick([1, -1, 2, -2, 3]);
  const shown = level === 1 ? sortZeros(zeros) : rng.shuffle(zeros);
  const body = factoredTex(lead, shown);
  const bodyExpr = factoredExpr(lead, shown);
  const fTex = irreducible ? `${body}(x^{2} + ${irreducible})` : body;
  const fExpr = irreducible ? `${bodyExpr}*(x^2 + ${irreducible})` : bodyExpr;
  const sorted = sortZeros(zeros);
  const ask = sorted.find((z) => z.root.d > 1) ?? sorted.find((z) => !z.root.isZero()) ?? sorted[0];
  const askFactor = factorTex(ask.root, 1);
  const rows = rng.shuffle(shown).map((z) => `${z.root.isZero() ? 'x' : linFactor(z.root).toLatex()} = 0 &\\Rightarrow ${zeroTex(z.root)}`);

  return {
    variant: 'ceros',
    statement: r`Halla los ceros reales de $f(x) = ${fTex}$. Si hay más de uno, sepáralos con comas.`,
    answer: ans.set(sorted.map((z) => z.root), { label: 'x' }),
    oracle: { kind: 'roots', lhs: fExpr, rhs: '0' },
    seconds: level === 1 ? 40 : 70,
    hints: [
      r`Un producto vale cero solo cuando alguno de sus factores vale cero: iguala a cero cada factor que contenga a $x$.`,
      irreducible
        ? r`Un factor como $x^{2} + ${irreducible}$ nunca vale cero con números reales, así que no aporta ceros reales.`
        : r`Despeja $x$ en cada factor. Un factor como $x - 3$ se anula en $x = 3$ (el signo cambia).`,
    ],
    solution: [
      step(
        r`Usa la propiedad del producto cero: $f(x) = 0$ exactamente cuando algún factor es cero. El número que multiplica a todo${lead === 1 ? ' (aquí es 1)' : ''} nunca se anula, así que no aporta ceros.`,
      ),
      step(
        r`Iguala a cero cada factor que contiene a $x$ y despeja.`,
        r`\begin{aligned} ${rows.join(r` \\ `)} \end{aligned}`,
        { prompt: r`¿Para qué valor de $x$ se anula el factor $${askFactor}$?`, answer: ans.frac(ask.root.n, ask.root.d) },
      ),
      ...(irreducible
        ? [
            step(
              r`El factor $x^{2} + ${irreducible}$ no se anula nunca con números reales, porque $x^{2} \ge 0$ y entonces $x^{2} + ${irreducible} \ge ${irreducible}$. No aporta ceros reales.`,
            ),
          ]
        : []),
      step(
        r`Los ceros reales de $f$ son los valores que hallaste (cada uno se escribe una sola vez, aunque su factor esté elevado a una potencia).`,
        r`x = ${sorted.map((z) => fmt.num(z.root)).join(', ')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: multiplicidad de cada cero                                     */
/* -------------------------------------------------------------------------- */

interface Quad {
  roots: [number, number];
  pow: number;
}

function multiplicidadVariant(rng: Rng, level: Level): Problem {
  let lead = 1;
  let linear: Zero[] = [];
  let quad: Quad | null = null;
  let total = new Map<string, { root: Frac; mult: number }>();
  const add = (root: Frac, m: number) => {
    const key = root.toExpr();
    const cur = total.get(key);
    total.set(key, { root, mult: (cur?.mult ?? 0) + m });
  };

  for (let i = 0; i < 200; i++) {
    total = new Map();
    lead = level === 1 ? 1 : rng.pick([1, -1, 2, 3]);
    quad = null;
    linear = [];
    if (level < 3) {
      const roots = pickRoots(rng, 3, { zeroOk: level === 2, frac: level === 2 ? rng.int(0, 1) : 0 });
      linear = roots.map((root, k) => ({ root, mult: level === 1 ? (k === 0 ? 2 : rng.pick([1, 1, 3])) : rng.pick([1, 2, 3, 3]) }));
      if (level === 2 && !linear.some((z) => z.mult >= 3)) linear[0].mult = 3;
      if (new Set(linear.map((z) => z.mult)).size < 2) linear[1].mult = linear[0].mult === 1 ? 2 : 1;
    } else {
      // Un factor sin descomponer: x² − a² o un trinomio con dos ceros enteros, más factores lineales.
      const a = rng.int(2, 5);
      if (rng.bool(0.5)) quad = { roots: [-a, a], pow: 1 };
      else {
        const [p, q] = rng.distinctInts(2, -4, 4, [0]);
        quad = { roots: [Math.min(p, q), Math.max(p, q)], pow: rng.pick([1, 1, 2]) };
      }
      const overlap = rng.bool(0.7);
      const first = overlap ? Frac.of(rng.pick(quad.roots)) : Frac.of(rng.intNZ(-5, 5, quad.roots));
      linear = [{ root: first, mult: rng.pick([2, 2, 3]) }];
      if (rng.bool(0.6)) {
        const other = Frac.of(rng.intNZ(-5, 5, [...quad.roots, first.n]));
        linear.push({ root: other, mult: rng.pick([1, 2]) });
      }
    }
    for (const z of linear) add(z.root, z.mult);
    if (quad) for (const q of quad.roots) add(Frac.of(q), quad.pow);
    if (total.size >= 2 && total.size <= 4) break;
  }

  const zeros = [...total.values()].sort((a, b) => a.root.cmp(b.root));
  const parts = zeros.map(
    (z) => [r`Multiplicidad de $${zeroTex(z.root)}$`, ans.num(z.mult)] as [string, ReturnType<typeof ans.num>],
  );

  // Construcción del texto de f y de su expresión.
  const shownLinear = rng.shuffle(linear);
  let fTex = shownLinear.map((z) => factorTex(z.root, z.mult)).join('');
  if (quad) {
    const qp = Poly.fromRoots(quad.roots);
    const qTex = `(${qp.toLatex()})${quad.pow > 1 ? `^{${quad.pow}}` : ''}`;
    fTex = qTex + fTex;
  }
  fTex = (lead === 1 ? '' : lead === -1 ? '-' : `${lead}`) + fTex;

  const pick = zeros.reduce((best, z) => (z.mult > best.mult ? z : best), zeros[0]);
  const stepsFactor = quad
    ? step(
        r`Descompón por completo el factor que no está en forma lineal (busca dos números que den la suma y el producto que pide, o una diferencia de cuadrados).`,
        quad.roots[0] === -quad.roots[1]
          ? r`x^{2} - ${quad.roots[1] ** 2} = (x - ${quad.roots[1]})(x + ${quad.roots[1]})`
          : r`${Poly.fromRoots(quad.roots).toLatex()} = ${factorTex(Frac.of(quad.roots[0]), 1)}${factorTex(Frac.of(quad.roots[1]), 1)}`,
      )
    : null;
  const full = zeros.map((z) => factorTex(z.root, z.mult)).join('');
  return {
    variant: 'multiplicidad',
    statement: r`Sea $f(x) = ${fTex}$. Escribe la multiplicidad de cada uno de sus ceros.`,
    answer: ans.multi(parts),
    seconds: level === 3 ? 110 : 60,
    hints: [
      r`La multiplicidad de un cero es el exponente de su factor, una vez que todo está descompuesto en factores lineales.`,
      quad
        ? r`Si un mismo cero sale en dos factores distintos, suma sus exponentes.`
        : r`Un factor como $x - 3$ lleva exponente $1$ aunque no se escriba.`,
    ],
    solution: [
      ...(stepsFactor ? [stepsFactor] : []),
      step(
        quad
          ? r`Reescribe $f$ con todos los factores lineales y agrupa los factores iguales sumando sus exponentes.`
          : r`Todos los factores ya son lineales: cada exponente es la multiplicidad del cero de ese factor.`,
        r`f(x) = ${(lead === 1 ? '' : lead === -1 ? '-' : `${lead}`) + full}`,
        { prompt: r`¿Cuál es la multiplicidad del cero $${zeroTex(pick.root)}$?`, answer: ans.num(pick.mult) },
      ),
      step(
        r`Lee cada cero con su exponente.`,
        zeros.map((z) => r`${zeroTex(z.root)}:\ ${z.mult}`).join(r`, \quad `),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿en cuáles ceros cruza o toca?                                 */
/* -------------------------------------------------------------------------- */

function cruzaTocaVariant(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 4 : 3;
  let zeros: Zero[] = [];
  // 'cruza' (impar), 'toca' (par) o 'aplana' (impar ≥ 3)
  const mode: 'cruza' | 'toca' | 'aplana' = level === 1 ? 'cruza' : level === 2 ? rng.pick(['cruza', 'toca']) : rng.pick(['aplana', 'toca', 'cruza']);
  const good = (m: number) => (mode === 'toca' ? m % 2 === 0 : mode === 'cruza' ? m % 2 === 1 : m % 2 === 1 && m >= 3);
  for (let i = 0; i < 200; i++) {
    const roots = pickRoots(rng, count, { zeroOk: level >= 2, frac: level === 3 ? 1 : 0 });
    const pool = level === 1 ? [1, 1, 2] : [1, 2, 2, 3, 4];
    zeros = roots.map((root) => ({ root, mult: rng.pick(pool) }));
    const nGood = zeros.filter((z) => good(z.mult)).length;
    const total = zeros.reduce((s, z) => s + z.mult, 0);
    if (nGood >= 1 && nGood <= count - 1 && total <= 8) break;
  }
  zeros = sortZeros(zeros);
  const lead = level === 1 ? 1 : rng.pick([1, -1, 2]);
  const shown = rng.shuffle(zeros);
  const options = zeros.map((z) => r`$${zeroTex(z.root)}$`);
  const correct = zeros.map((z, i) => (good(z.mult) ? i : -1)).filter((i) => i >= 0);
  const what =
    mode === 'toca'
      ? r`**toca** el eje $x$ y regresa del mismo lado (sin cruzarlo)`
      : mode === 'cruza'
        ? r`**cruza** el eje $x$`
        : r`**cruza** el eje $x$ y se **aplana** al pasar (como $x^{3}$ en el origen)`;
  const fTex = factoredTex(lead, shown);
  const ask = zeros[0];
  return {
    variant: 'cruza-toca',
    statement: r`La función $f(x) = ${fTex}$ tiene ceros reales en ${zeros.map((z) => `$${zeroTex(z.root)}$`).join(', ')}. Selecciona **todos** los ceros en los que la gráfica de $f$ ${what}.`,
    answer: ans.multichoice(options, correct),
    seconds: 55,
    hints: [
      r`Fíjate en el exponente de cada factor: determina la multiplicidad de ese cero.`,
      mode === 'toca'
        ? r`Con multiplicidad par la gráfica no cambia de lado del eje $x$: toca y regresa.`
        : mode === 'cruza'
          ? r`Con multiplicidad impar la gráfica cambia de lado del eje $x$: cruza.`
          : r`Cruzar y aplanarse pasa con multiplicidad impar y de al menos $3$.`,
    ],
    solution: [
      step(
        r`Lee la multiplicidad de cada cero: es el exponente de su factor.`,
        zeros.map((z) => r`${zeroTex(z.root)}:\ ${z.mult}`).join(r`, \quad `),
        { prompt: r`¿Cuál es la multiplicidad de $${zeroTex(ask.root)}$?`, answer: ans.num(ask.mult) },
      ),
      step(
        r`Recuerda la regla: con multiplicidad **impar** la gráfica cruza el eje $x$ (si es $3$ o más, se aplana al cruzar); con multiplicidad **par** toca el eje y regresa.`,
      ),
      step(
        r`Los ceros que cumplen lo que se pide son:`,
        correct.map((i) => zeroTex(zeros[i].root)).join(', '),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

function niceCeil(v: number): number {
  const steps = [2, 4, 5, 10, 20, 40, 50, 100, 200, 400, 500, 1000, 2000, 5000, 10000];
  return steps.find((s) => s >= v) ?? Math.ceil(v);
}

function flipParity(m: number): number {
  return m === 1 ? 2 : m - 1;
}

function describe(sign: number, zs: Zero[]): string {
  const n = zs.reduce((s, z) => s + z.mult, 0);
  const left = (sign > 0) === (n % 2 === 0) ? 'arriba' : 'abajo';
  const right = sign > 0 ? 'arriba' : 'abajo';
  const parts = zs.map((z) => (z.mult % 2 === 0 ? 'toca el eje x y regresa' : z.mult === 1 ? 'cruza el eje x' : 'cruza el eje x aplanándose'));
  return `Curva que viene de ${left} a la izquierda, ${parts.join('; luego ')}, y termina hacia ${right} a la derecha.`;
}

function graficaVariant(rng: Rng, level: Level): Problem {
  const count = level === 1 ? rng.pick([2, 3]) : rng.pick([3, 3, 4]);
  const roots = pickRoots(rng, count, { zeroOk: true, frac: 0, span: 3 }).map((x) => x.toNumber()).sort((a, b) => a - b);
  let zeros: Zero[] = roots.map((v) => ({ root: Frac.of(v), mult: level === 1 ? rng.pick([1, 1, 2]) : rng.pick([1, 2, 3]) }));
  let a = level === 1 ? rng.pick([1, -1]) : rng.pick([1, -1, 2, -2]);
  for (let i = 0; i < 100; i++) {
    const total = zeros.reduce((s, z) => s + z.mult, 0);
    if (total >= 3 && total <= 7 && zeros.some((z) => z.mult === 1) && zeros.some((z) => z.mult >= 2)) break;
    zeros = roots.map((v) => ({ root: Frac.of(v), mult: level === 1 ? rng.pick([1, 1, 2]) : rng.pick([1, 2, 3]) }));
  }
  if (level === 1 && Math.abs(a) !== 1) a = 1;
  const i = rng.int(0, count - 1);
  let j = rng.int(0, count - 1);
  if (j === i) j = (i + 1) % count;

  const variants = [
    { sign: a, zs: zeros, ok: true },
    { sign: -a, zs: zeros, ok: false },
    { sign: a, zs: zeros.map((z, k) => (k === i ? { ...z, mult: flipParity(z.mult) } : z)), ok: false },
    { sign: a, zs: zeros.map((z, k) => (k === j ? { ...z, mult: flipParity(z.mult) } : z)), ok: false },
  ];
  const polys = variants.map((v) => polyFromZeros(v.sign, v.zs));
  const P0 = polys[0];
  const lo = roots[0];
  const hi = roots[roots.length - 1];
  let hump = 0;
  for (let t = 0; t <= 400; t++) {
    const x = lo + ((hi - lo) * t) / 400;
    hump = Math.max(hump, Math.abs(P0.evalNum(x)));
  }
  const Y = niceCeil(Math.max(2, hump * 1.4));
  const win = { x: [lo - 1.5, hi + 1.5] as [number, number], y: [-Y, Y] as [number, number] };
  const options: ChoiceOption[] = variants.map((v, k) => ({
    figure: graph({
      ...win,
      fns: [{ expr: polys[k].toExpr(), color: 'azul' }],
      points: v.zs.map((z) => ({ x: z.root.toNumber(), y: 0, color: 'rojo' as const })),
      alt: describe(v.sign, v.zs),
    }),
  }));
  const total = zeros.reduce((s, z) => s + z.mult, 0);
  const f0 = P0.eval(0);
  const fTex = factoredTex(a, zeros);
  return {
    variant: 'grafica',
    statement: r`¿Cuál de estas gráficas corresponde a $f(x) = ${fTex}$? (Las gráficas se muestran solo en la zona que importa: los extremos se salen de la ventana.)`,
    answer: ans.choice(options, 0),
    seconds: 80,
    hints: [
      r`Primero ubica los ceros y decide, por el exponente de cada factor, si en cada uno la gráfica cruza o toca el eje $x$.`,
      r`Luego mira el extremo derecho: depende del signo del coeficiente principal ($${fmt.num(P0.lead)}$). Y el izquierdo, de si el grado es par o impar.`,
    ],
    solution: [
      step(
        r`Ceros y multiplicidades: cada factor da un cero, y su exponente dice cómo se comporta la gráfica en él.`,
        zeros.map((z) => r`${zeroTex(z.root)}:\ ${z.mult}\ (${z.mult % 2 === 0 ? r`\text{toca}` : r`\text{cruza}`})`).join(r`, \quad `),
      ),
      step(
        r`El grado es la suma de las multiplicidades y el coeficiente principal es el que multiplica a todo.`,
        r`\text{grado} = ${zeros.map((z) => z.mult).join(' + ')} = ${total}, \qquad \text{coef. principal} = ${fmt.num(P0.lead)}`,
        { prompt: r`¿Cuál es el grado de $f$?`, answer: ans.num(total) },
      ),
      step(
        r`Extremos: con grado ${total % 2 === 0 ? 'par' : 'impar'} y coeficiente principal ${a > 0 ? 'positivo' : 'negativo'}, la gráfica ${
          total % 2 === 0
            ? a > 0
              ? 'sube en ambos extremos'
              : 'baja en ambos extremos'
            : a > 0
              ? 'baja a la izquierda y sube a la derecha'
              : 'sube a la izquierda y baja a la derecha'
        }.`,
      ),
      step(
        f0.isZero()
          ? r`Como $x = 0$ es uno de los ceros, la gráfica pasa por el origen.`
          : r`Comprobación rápida con la intersección con el eje $y$: sustituye $x = 0$.`,
        f0.isZero() ? r`f(0) = 0` : r`f(0) = ${fmt.num(f0)}`,
      ),
      step(r`La gráfica correcta es la que cumple todo lo anterior: cruza y toca donde corresponde, tiene esos extremos y pasa por $(0, ${fmt.num(f0)})$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/ceros-multiplicidad',

  lesson: {
    intro: r`Un **cero** de un polinomio es un número que lo vuelve cero: en la gráfica, es un punto donde la curva toca o cruza el eje $x$. Cuando el polinomio está factorizado, los ceros se leen directo de los factores, y el exponente de cada factor (su **multiplicidad**) dice qué hace la gráfica allí: con exponente impar cruza el eje, con exponente par toca y regresa.`,

    visual: {
      text: r`Mira primero la figura de las tres curvas: todas pasan por el origen, pero lo hacen distinto. La recta \azul{$y = x$} cruza de lado a lado; la parábola \rojo{$y = x^{2}$} toca el eje y regresa; la cúbica \verde{$y = x^{3}$} cruza, pero se aplana un instante al pasar. El exponente decide el comportamiento.

En la segunda figura aparece $f(x) = \azul{(x+2)}\rojo{(x-1)^{2}}\verde{(x-3)}$. Sus ceros son \azul{$-2$}, \rojo{$1$} y \verde{$3$}. En los dos de exponente $1$ (azul y verde) la curva cruza el eje; en el \rojo{rojo}, de exponente $2$, solo lo toca y rebota. Los extremos siguen la regla de grado y coeficiente principal: aquí el grado es $4$ y el coeficiente principal es positivo, así que la curva sube a ambos lados.`,
      figures: [
        {
          figure: graph({
            x: [-2, 2],
            y: [-3, 3],
            fns: [
              { expr: 'x', color: 'azul', label: r`x` },
              { expr: 'x^2', color: 'rojo', label: r`x^{2}` },
              { expr: 'x^3', color: 'verde', label: r`x^{3}` },
            ],
            points: [{ x: 0, y: 0, color: 'naranja' }],
            alt: `Tres curvas que pasan por el origen: una recta azul que cruza el eje x, una parábola roja que lo toca y regresa, y una cúbica verde que lo cruza aplanándose.`,
          }),
          caption: r`Exponente $1$: cruza. Exponente $2$: toca y regresa. Exponente $3$: cruza aplanándose.`,
        },
        {
          figure: graph({
            x: [-4, 5],
            y: [-20, 20],
            fns: [{ expr: '(x+2)*(x-1)^2*(x-3)', color: 'azul' }],
            points: [
              { x: -2, y: 0, color: 'azul', label: r`-2` },
              { x: 1, y: 0, color: 'rojo', label: r`1` },
              { x: 3, y: 0, color: 'verde', label: r`3` },
            ],
            alt: `Gráfica de un polinomio de grado cuatro con ceros en menos dos, uno y tres. Cruza el eje x en menos dos y en tres, y en uno lo toca y regresa. Sube en ambos extremos.`,
          }),
          caption: r`Cruza en \azul{$-2$} y en \verde{$3$} (multiplicidad $1$); toca en \rojo{$1$} (multiplicidad $2$).`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una corredora que avanza por una pista y la línea de meta es el eje horizontal. Un cero del polinomio es un punto donde la curva pisa esa línea. ' +
        'Cuando el polinomio viene factorizado, no hay que adivinar nada. Cada factor te regala un cero: lo que hace que ese factor valga cero. Ojo con el signo, porque el factor equis menos tres se anula cuando equis vale tres. ' +
        'Ahora viene lo importante: el exponente de cada factor. Eso se llama multiplicidad. Si el exponente es uno, o cualquier número impar, la curva cruza la línea, pasa de un lado al otro. ' +
        'Si el exponente es par, la curva solo la toca y rebota, como una pelota que bota en el suelo y vuelve a subir. ' +
        'Y si el exponente impar es tres o más, cruza, pero aplanándose un momento, como una escalera suave. ' +
        'Por último, el grado del polinomio es la suma de todos los exponentes.',
      mnemonic: 'Impar cruza, par rebota.',
      selfTalk: 'Sin mirar, explica con tus palabras por qué un factor elevado al cuadrado hace que la gráfica rebote en lugar de cruzar el eje.',
    },

    reading: {
      text: r`**Definición.** Un número $c$ es un **cero** de $f$ si $f(c) = 0$. Si $f(x) = (x - c)^{m}\,g(x)$ con $g(c) \neq 0$, se dice que $c$ es un cero de **multiplicidad** $m$.

Un polinomio completamente factorizado se escribe $f(x) = a\,(x - r_1)^{m_1}(x - r_2)^{m_2}\cdots(x - r_k)^{m_k}$. Su grado es $m_1 + m_2 + \cdots + m_k$ y su coeficiente principal es $a$.

**Procedimiento para bosquejar la gráfica.**

1. Iguala a cero cada factor y despeja: esos son los ceros.
2. Anota la multiplicidad de cada cero (el exponente de su factor).
3. Márcalos en el eje $x$. Si $m$ es impar, la gráfica cruza el eje; si es par, lo toca y regresa. Con $m \ge 3$ se aplana cerca del eje.
4. Determina los extremos con el grado y el signo de $a$.
5. Calcula $f(0)$ para ubicar la intersección con el eje $y$ y une todo con una curva suave.

**Notas.**

- Un factor como $x^{2} + 4$ no tiene ceros reales y no cambia el comportamiento de la gráfica en el eje $x$.
- Si un mismo cero aparece en varios factores, se suman los exponentes.
- Un polinomio de grado $n$ tiene como máximo $n$ ceros reales distintos.`,
      terms: [
        { term: 'Cero', def: r`Valor $c$ tal que $f(c) = 0$; en la gráfica, una intersección con el eje $x$.` },
        { term: 'Multiplicidad', def: r`Exponente $m$ del factor $(x - c)^{m}$ en la factorización completa de $f$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $m$ y $n$, que son los exponentes de los factores $(x-1)$ y $(x-3)$. Antes de cada cambio, **predice** si la curva va a cruzar o a rebotar en ese cero. Luego: 1) encuentra una combinación donde la curva solo toque el eje en $x = 1$ pero cruce en $x = 3$; 2) encuentra una donde toque en los dos; 3) mira qué pasa en un cero cuando el exponente es $3$. ¿Qué regla descubres sobre pares e impares? ¿Y sobre qué pasa en los extremos cuando cambia $m + n$?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 1, max: 4, step: 1, value: 2 },
          { name: 'n', label: 'n', min: 1, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-4, 5],
          y: [-20, 20],
          fns: [{ expr: '(x+2)*(x-1)^m*(x-3)^n', color: 'azul' }],
          points: [
            { x: -2, y: 0, color: 'rojo' },
            { x: 1, y: 0, color: 'rojo' },
            { x: 3, y: 0, color: 'rojo' },
          ],
          alt: `Gráfica de f de x igual a x más dos, por x menos uno elevado a m, por x menos tres elevado a n, con los tres ceros marcados en rojo sobre el eje x.`,
        }),
        readouts: [
          { label: r`Multiplicidad de $x = 1$`, expr: 'm', decimals: 0 },
          { label: r`Multiplicidad de $x = 3$`, expr: 'n', decimals: 0 },
          { label: r`Grado de $f$`, expr: '1 + m + n', decimals: 0 },
        ],
        prompt: r`Los ceros son $-2$, $1$ y $3$. Observa en cuáles la curva cruza el eje y en cuáles rebota al cambiar $m$ y $n$.`,
      },
    },

    formulas: [
      r`f(x) = a\,(x - r_1)^{m_1}(x - r_2)^{m_2}\cdots(x - r_k)^{m_k}`,
      r`\text{grado}(f) = m_1 + m_2 + \cdots + m_k`,
      r`m \text{ impar: cruza} \qquad m \text{ par: toca y regresa}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = (x + 3)(x - 2)$ tiene ceros $x = 3$ y $x = 2$`,
        right: r`Los ceros son $x = -3$ y $x = 2$`,
        why: r`El cero es el valor que hace cero al factor: $x + 3 = 0$ da $x = -3$. El signo del cero es el contrario al que aparece en el factor. Para comprobar, sustituye.`,
      },
      {
        wrong: r`«En $(x - 1)^{2}$ la gráfica cruza el eje $x$ en $x = 1$»`,
        right: r`«En $x = 1$ la gráfica toca el eje y regresa»`,
        why: r`Con exponente par el factor $(x-1)^{2}$ nunca es negativo, así que $f$ no cambia de signo en ese punto: no puede cruzar. Solo cruza cuando el exponente es impar.`,
      },
      {
        wrong: r`«$f(x) = (x - 1)^{2}(x + 2)^{3}$ tiene grado $2$ y $3$ ceros»`,
        right: r`Grado $5$ y dos ceros distintos ($1$ y $-2$)`,
        why: r`El grado suma los exponentes ($2 + 3 = 5$), pero cada cero se cuenta una vez como valor: la multiplicidad no crea ceros nuevos.`,
      },
    ],

    realWorld: r`Si un polinomio modela la ganancia de una empresa, sus ceros son los puntos de equilibrio. Una multiplicidad par indica que la ganancia llega a cero y vuelve a subir (o bajar) sin cambiar de signo: justo el caso en que «se empata» y no se pasa a pérdidas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['ceros', 'multiplicidad', 'cruza-toca', 'grafica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'multiplicidad':
        return multiplicidadVariant(rng, level);
      case 'cruza-toca':
        return cruzaTocaVariant(rng, level);
      case 'grafica':
        return graficaVariant(rng, level);
      default:
        return cerosVariant(rng, level);
    }
  },
});
