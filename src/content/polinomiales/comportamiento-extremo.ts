/**
 * Comportamiento en los extremos de un polinomio: lo decide el término dominante
 * (grado par o impar y signo del coeficiente principal).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['limites', 'termino-dominante', 'desde-grafica', 'escoger-polinomio'] as const;
type Variant = (typeof VARIANTS)[number];
type Style = 'desc' | 'asc' | 'shuffled' | 'factored';

const INF = r`\infty`;
const NINF = r`-\infty`;

/** `x^{k}` como cuerpo de un término. */
const body = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);

interface Shown {
  P: Poly;
  /** LaTeX de la función tal como se muestra. */
  tex: string;
  /** Pasos para hallar el término dominante cuando la función está factorizada (LaTeX), si aplica. */
  dominantProduct?: string;
}

/** Comportamiento en los extremos de un polinomio. */
function ends(P: Poly): { right: 'inf' | '-inf'; left: 'inf' | '-inf' } {
  const right = P.lead.sign() > 0 ? 'inf' : '-inf';
  const flip = (v: 'inf' | '-inf'): 'inf' | '-inf' => (v === 'inf' ? '-inf' : 'inf');
  return { right, left: P.degree % 2 === 0 ? right : flip(right) };
}

const inf = (v: 'inf' | '-inf'): string => (v === 'inf' ? INF : NINF);

/** Término dominante en LaTeX. */
const dominantTex = (P: Poly): string => fmt.terms([[P.lead, body(P.degree)]]);
/** Término dominante en sintaxis del motor. */
const dominantEx = (P: Poly): string => P.coef(P.degree).equals(1) ? (P.degree === 1 ? 'x' : `x^${P.degree}`) : Poly.monomial(P.lead, P.degree).toExpr();

/* -------------------------------------------------------------------------- */
/*  Generación de polinomios                                                   */
/* -------------------------------------------------------------------------- */

/** Polinomio expandido de grado `deg` con coeficiente principal `lead` y al menos dos términos más. */
function expanded(rng: Rng, deg: number, lead: number, style: Style): Shown {
  let P = Poly.monomial(lead, deg);
  for (let i = 0; i < 100; i++) {
    const coefs: number[] = [];
    for (let k = 0; k < deg; k++) coefs.push(rng.bool(0.35) ? 0 : rng.intNZ(-9, 9));
    if (coefs.filter((c) => c !== 0).length < 2) continue;
    P = Poly.monomial(lead, deg);
    coefs.forEach((c, k) => {
      if (c !== 0) P = P.add(Poly.monomial(c, k));
    });
    break;
  }
  const items: [number, number][] = [];
  for (let k = 0; k <= deg; k++) if (!P.coef(k).isZero()) items.push([k, P.coef(k).toNumber()]);
  let ordered = [...items].sort((x, y) => y[0] - x[0]);
  if (style === 'asc') ordered = [...items].sort((x, y) => x[0] - y[0]);
  if (style === 'shuffled') {
    ordered = rng.shuffle(items);
    if (ordered[0][0] === deg) ordered.push(ordered.shift() as [number, number]);
  }
  return { P, tex: fmt.terms(ordered.map(([k, c]): [number, string] => [c, body(k)])) };
}

/** Polinomio factorizado con el grado de la paridad pedida y el signo pedido (nivel 3). */
function factored(rng: Rng, even: boolean, positive: boolean): Shown {
  for (let i = 0; i < 1000; i++) {
    const c = rng.pick([1, 1, -1, 2, -2, 3, -3]);
    const ORDER = ['xpow', 'plus', 'minus', 'quad'] as const;
    const picked = rng.pickN([...ORDER], rng.pick([2, 3]));
    const kinds = ORDER.filter((k) => picked.includes(k));
    if (!kinds.includes('plus') && !kinds.includes('minus')) continue;
    let P = Poly.constant(c);
    let tex = c === 1 ? '' : c === -1 ? '-' : `${c}`;
    const dom: string[] = [];
    let ok = true;
    for (const kind of kinds) {
      if (kind === 'xpow') {
        const e = rng.int(1, 2);
        P = P.mul(Poly.monomial(1, e));
        tex += body(e);
        dom.push(body(e));
      } else if (kind === 'plus') {
        const rt = rng.intNZ(-5, 5);
        const m = rng.int(1, 3);
        const f = fmt.terms([[1, 'x'], [-rt, '']]);
        P = P.mul(Poly.of(1, -rt).pow(m));
        tex += m === 1 ? `(${f})` : `(${f})^{${m}}`;
        dom.push(m === 1 ? 'x' : `x^{${m}}`);
      } else if (kind === 'minus') {
        const rt = rng.intNZ(-5, 5);
        const m = rng.int(1, 3);
        const f = fmt.terms([[rt, ''], [-1, 'x']]);
        P = P.mul(Poly.of(-1, rt).pow(m));
        tex += m === 1 ? `(${f})` : `(${f})^{${m}}`;
        dom.push(m === 1 ? '(-x)' : `(-x)^{${m}}`);
      } else {
        const kq = rng.int(1, 9);
        const m = rng.int(1, 2);
        P = P.mul(Poly.of(1, 0, kq).pow(m));
        tex += m === 1 ? `(x^{2} + ${kq})` : `(x^{2} + ${kq})^{${m}}`;
        dom.push(m === 1 ? 'x^{2}' : `(x^{2})^{${m}}`);
      }
    }
    if (P.degree < 3 || P.degree > 7) ok = false;
    if (!ok) continue;
    if ((P.degree % 2 === 0) !== even || (P.lead.sign() > 0) !== positive) continue;
    const cTex = c === 1 ? '' : c === -1 ? '-1 \\cdot ' : `${c} \\cdot `;
    const dominantProduct = `${cTex}${dom.join(' \\cdot ')}`;
    return { P, tex, dominantProduct };
  }
  return { P: Poly.of(-2, 0, 0, 8), tex: r`-2(x^{3} - 4)` }; // red de seguridad (no se espera llegar aquí)
}

/** Polinomio de la paridad y el signo pedidos, con la presentación del nivel. */
function polyFor(rng: Rng, level: Level, even: boolean, positive: boolean): Shown {
  if (level === 3) return factored(rng, even, positive);
  const deg = level === 1 ? (even ? rng.pick([2, 4]) : rng.pick([3, 5])) : even ? rng.pick([2, 4, 6]) : rng.pick([3, 5, 7]);
  const lead = (positive ? 1 : -1) * rng.int(1, level === 1 ? 3 : 5);
  const style: Style = level === 1 ? 'desc' : rng.pick(['asc', 'shuffled'] as const);
  return expanded(rng, deg, lead, style);
}

/* -------------------------------------------------------------------------- */
/*  Pasos comunes                                                              */
/* -------------------------------------------------------------------------- */

function dominantSteps(S: Shown, level: Level): SolutionStep[] {
  const { P } = S;
  const n = P.degree;
  if (S.dominantProduct) {
    return [
      step(
        r`La función está factorizada. El término dominante es el producto de los términos dominantes de cada factor: eso te da el grado (suma de los exponentes) y el coeficiente principal.`,
        r`${S.dominantProduct} = ${dominantTex(P)}`,
        { prompt: r`¿Cuál es el grado de $f$?`, answer: ans.num(n) },
      ),
    ];
  }
  return [
    step(
      level === 1
        ? r`El término dominante es el de **mayor exponente**, no el que aparece primero. Aquí es el de grado $${n}$.`
        : r`El término dominante es el de **mayor exponente**, aunque no esté escrito al principio. Busca la potencia más alta de $x$.`,
      r`${dominantTex(P)}`,
      { prompt: r`¿Cuál es el grado de $f$?`, answer: ans.num(n) },
    ),
  ];
}

function behaviorSteps(P: Poly): SolutionStep[] {
  const n = P.degree;
  const c = P.lead;
  const e = ends(P);
  const even = n % 2 === 0;
  return [
    step(
      r`Para $x$ muy grande y positivo, $${dominantTex(P)}$ es ${c.sign() > 0 ? 'positivo' : 'negativo'} (coeficiente ${c.sign() > 0 ? 'positivo' : 'negativo'}) y crece en magnitud más rápido que los demás términos, así que $f$ se comporta como él.`,
      r`x \to \infty \ \Rightarrow\ f(x) \to ${inf(e.right)}`,
      { prompt: r`¿Hacia dónde va $f(x)$ cuando $x \to \infty$?`, answer: ans.special(e.right) },
    ),
    step(
      even
        ? r`Con exponente **par**, $x^{${n}}$ es positivo también cuando $x$ es negativo: el extremo izquierdo va en la **misma** dirección que el derecho.`
        : r`Con exponente **impar**, $x^{${n}}$ cambia de signo cuando $x$ es negativo: el extremo izquierdo va en la dirección **contraria** a la del derecho.`,
      r`x \to -\infty \ \Rightarrow\ f(x) \to ${inf(e.left)}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: límites en los extremos                                        */
/* -------------------------------------------------------------------------- */

function limites(rng: Rng, level: Level): Problem {
  const S = polyFor(rng, level, rng.bool(), rng.bool());
  const e = ends(S.P);
  return {
    variant: 'limites',
    statement: r`Determina el comportamiento en los extremos de $f(x) = ${S.tex}$. Escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»).`,
    answer: ans.multi([
      [r`Cuando $x \to \infty$, $f(x) \to$`, ans.special(e.right)],
      [r`Cuando $x \to -\infty$, $f(x) \to$`, ans.special(e.left)],
    ]),
    answerLatex: r`x \to \infty:\ ${inf(e.right)}; \quad x \to -\infty:\ ${inf(e.left)}`,
    seconds: level === 3 ? 110 : 60,
    hints: [
      r`Solo importa el término dominante: el de mayor grado. Fíjate en su exponente (¿par o impar?) y en el signo de su coeficiente.`,
      S.dominantProduct
        ? r`Para hallar el grado y el signo, multiplica los términos dominantes de todos los factores.`
        : r`Con exponente par los dos extremos van en la misma dirección; con exponente impar, en direcciones opuestas.`,
    ],
    solution: [...dominantSteps(S, level), ...behaviorSteps(S.P)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: término dominante                                              */
/* -------------------------------------------------------------------------- */

function terminoDominante(rng: Rng, level: Level): Problem {
  const S = polyFor(rng, level, rng.bool(), rng.bool());
  const { P } = S;
  const e = ends(P);
  return {
    variant: 'termino-dominante',
    statement: S.dominantProduct
      ? r`El comportamiento en los extremos de $f(x) = ${S.tex}$ es el de su término dominante $ax^n$. Escribe ese término ya multiplicado y simplificado.`
      : r`El comportamiento en los extremos de $f(x) = ${S.tex}$ es el de su término dominante $ax^n$. Escribe ese término.`,
    answer: ans.expr(dominantEx(P), { form: 'simplified' }),
    answerLatex: dominantTex(P),
    seconds: level === 3 ? 90 : 35,
    hints: [
      r`El término dominante es el de mayor exponente de $x$ (el grado del polinomio).`,
      S.dominantProduct
        ? r`Multiplica el término dominante de cada factor: los exponentes se suman y los coeficientes se multiplican.`
        : r`No importa en qué orden esté escrito el polinomio: busca la potencia más alta.`,
    ],
    solution: [
      ...dominantSteps(S, level),
      step(
        r`Como el grado es $${P.degree}$ (${P.degree % 2 === 0 ? 'par' : 'impar'}) y el coeficiente es $${fmt.num(P.lead)}$, la función va a $${inf(e.right)}$ cuando $x \to \infty$ y a $${inf(e.left)}$ cuando $x \to -\infty$.`,
        r`\text{término dominante: } ${dominantTex(P)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer en la gráfica                                        */
/* -------------------------------------------------------------------------- */

const COMBOS = [
  r`Grado par y coeficiente principal positivo`,
  r`Grado par y coeficiente principal negativo`,
  r`Grado impar y coeficiente principal positivo`,
  r`Grado impar y coeficiente principal negativo`,
];

function desdeGrafica(rng: Rng, level: Level): Problem {
  let P = Poly.of(1, 0, -1);
  const degs = level === 1 ? [2, 3] : level === 2 ? [2, 3, 4] : [3, 4, 5];
  for (let i = 0; i < 1000; i++) {
    const deg = rng.pick(degs);
    const roots = Array.from({ length: deg }, () => rng.int(-3, 3));
    const lead = rng.pick([1, -1, Frac.of(1, 2), Frac.of(-1, 2), 2, -2]);
    const Q = Poly.fromRoots(roots, lead);
    let mid = 0;
    for (let x = -3.5; x <= 3.5; x += 0.05) mid = Math.max(mid, Math.abs(Q.evalNum(x)));
    if (mid > 11 || mid < 2) continue;
    if (Math.abs(Q.evalNum(5)) < 15 || Math.abs(Q.evalNum(-5)) < 15) continue;
    P = Q;
    break;
  }
  const even = P.degree % 2 === 0;
  const pos = P.lead.sign() > 0;
  const idx = (even ? 0 : 2) + (pos ? 0 : 1);
  const e = ends(P);
  const win = { x: [-5, 5] as [number, number], y: [-12, 12] as [number, number] };

  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra la gráfica de una función polinomial. Según su comportamiento en los extremos, ¿qué se puede afirmar sobre su grado y su coeficiente principal?`,
    figure: graph({ ...win, fns: [{ expr: P.toExpr(), color: 'azul' }], alt: `Gráfica azul de una función polinomial en un plano de menos cinco a cinco, con sus dos extremos saliendo de la ventana.` }),
    answer: ans.choice(COMBOS, idx, { fixedOrder: true }),
    seconds: 45,
    hints: [
      r`Compara hacia dónde van el extremo izquierdo y el derecho: ¿en la misma dirección o en direcciones opuestas?`,
      r`Mira solo el extremo derecho: si sube, el coeficiente principal es positivo; si baja, es negativo.`,
    ],
    solution: [
      step(
        r`Mira los dos extremos de la gráfica. El extremo izquierdo va hacia ${e.left === 'inf' ? 'arriba' : 'abajo'} y el derecho hacia ${e.right === 'inf' ? 'arriba' : 'abajo'}.`,
        r`x \to -\infty:\ ${inf(e.left)}, \qquad x \to \infty:\ ${inf(e.right)}`,
      ),
      step(
        r`Si los dos extremos van en la misma dirección, el grado es par; si van en direcciones opuestas, es impar.`,
        undefined,
        { prompt: r`¿Los dos extremos van en la misma dirección? (verdadero o falso)`, answer: ans.trueFalse(even) },
      ),
      step(
        r`El extremo derecho decide el signo: si sube, $a_n > 0$; si baja, $a_n < 0$.`,
        undefined,
        { prompt: r`¿El extremo derecho va hacia arriba? (verdadero o falso)`, answer: ans.trueFalse(pos) },
      ),
      step(r`Conclusión: **${COMBOS[idx].toLowerCase()}**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: escoger el polinomio                                           */
/* -------------------------------------------------------------------------- */

function escogerPolinomio(rng: Rng, level: Level): Problem {
  const target = rng.int(0, 3); // 0: par/+, 1: par/−, 2: impar/+, 3: impar/−
  let shown: Shown[] = [];
  for (let i = 0; i < 50; i++) {
    shown = [0, 1, 2, 3].map((k) => polyFor(rng, level, k < 2, k % 2 === 0));
    if (new Set(shown.map((s) => s.tex)).size === 4) break;
  }
  const even = target < 2;
  const pos = target % 2 === 0;
  const S = shown[target];
  const e = ends(S.P);
  const options = shown.map((s) => r`$f(x) = ${s.tex}$`);
  const order = [target, ...[0, 1, 2, 3].filter((k) => k !== target)];

  return {
    variant: 'escoger-polinomio',
    statement: r`Una función polinomial $f$ cumple que $f(x) \to ${inf(e.left)}$ cuando $x \to -\infty$ y que $f(x) \to ${inf(e.right)}$ cuando $x \to \infty$. ¿Cuál de las siguientes funciones puede ser $f$?`,
    answer: ans.choice(order.map((k) => options[k]), 0),
    seconds: level === 3 ? 100 : 60,
    hints: [
      r`Primero decide qué debe cumplir el término dominante: ¿grado par o impar? ¿coeficiente positivo o negativo?`,
      r`Luego busca en cada opción el término de mayor grado (en las factorizadas, multiplica los términos dominantes de los factores).`,
    ],
    solution: [
      step(
        r`Los extremos van en ${even ? 'la **misma** dirección' : 'direcciones **opuestas**'}, así que el grado debe ser ${even ? 'par' : 'impar'}.`,
        undefined,
        { prompt: r`¿El grado debe ser par? (verdadero o falso)`, answer: ans.trueFalse(even) },
      ),
      step(
        r`El extremo derecho va hacia ${e.right === 'inf' ? 'arriba' : 'abajo'}, así que el coeficiente principal debe ser ${pos ? 'positivo' : 'negativo'}.`,
      ),
      step(
        r`Halla el término dominante de cada opción y compara. Solo una tiene grado ${even ? 'par' : 'impar'} y coeficiente ${pos ? 'positivo' : 'negativo'}: la que tiene término dominante $${dominantTex(S.P)}$.`,
        r`f(x) = ${S.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/comportamiento-extremo',

  lesson: {
    intro: r`Cuando $x$ es muy grande (positivo o negativo), un polinomio se comporta como su **término dominante**, el de mayor grado: los demás términos pesan cada vez menos. Por eso basta mirar el **grado** (par o impar) y el **signo del coeficiente principal** para saber hacia dónde se van los extremos de la gráfica, sin graficar nada.`,

    visual: {
      text: r`Fíjate en las dos primeras figuras. Con grado **par** (figura de la izquierda) los dos extremos apuntan hacia el mismo lado: ambos arriba si el coeficiente principal es positivo (curva \azul{azul}) y ambos abajo si es negativo (curva \rojo{roja}). Con grado **impar** (la siguiente) los extremos apuntan hacia lados opuestos: con coeficiente positivo la gráfica sube hacia la derecha (curva \verde{verde}) y con negativo baja hacia la derecha (curva \rojo{roja}).

La tabla de abajo resume los cuatro casos. Para recordarlo, piensa en $x^2$ (una «U») y en $x^3$ (una «S» que sube), y en lo que pasa al multiplicarlas por un número negativo: se voltean.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-8, 8],
            fns: [
              { expr: 'x^4/16 - x^2/2', color: 'azul', label: r`a > 0` },
              { expr: '-x^4/16 + x^2/2', color: 'rojo', label: r`a < 0` },
            ],
            alt: `Dos curvas simétricas respecto del eje x, ambas de grado cuatro: la azul tiene los dos extremos hacia arriba y la roja tiene los dos extremos hacia abajo.`,
          }),
          caption: r`Grado par: los dos extremos van al mismo lado. Coeficiente positivo (\azul{azul}): arriba. Negativo (\rojo{rojo}): abajo.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-8, 8],
            fns: [
              { expr: 'x^3/8 - x', color: 'verde', label: r`a > 0` },
              { expr: '-x^3/8 + x', color: 'rojo', label: r`a < 0` },
            ],
            alt: `Dos curvas de grado tres: la verde baja a la izquierda y sube a la derecha, y la roja sube a la izquierda y baja a la derecha.`,
          }),
          caption: r`Grado impar: los extremos van a lados opuestos. Positivo (\verde{verde}): baja a la izquierda, sube a la derecha. Negativo (\rojo{rojo}): al revés.`,
        },
        {
          figure: table({
            headers: ['', 'Coeficiente principal positivo', 'Coeficiente principal negativo'],
            rows: [
              ['**Grado par**', 'Izquierda sube, derecha sube', 'Izquierda baja, derecha baja'],
              ['**Grado impar**', 'Izquierda baja, derecha sube', 'Izquierda sube, derecha baja'],
            ],
            alt: `Tabla de los cuatro casos de comportamiento en los extremos según el grado sea par o impar y el coeficiente principal sea positivo o negativo.`,
          }),
          caption: r`Los cuatro casos. El coeficiente principal decide el extremo derecho; la paridad del grado decide si el izquierdo es igual u opuesto.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando equis se hace enorme, en positivo o en negativo, todos los términos de un polinomio crecen, pero el de mayor potencia crece muchísimo más rápido y se lleva el protagonismo. A ese término le llamamos el término dominante. ' +
        'Para saber hacia dónde se van los extremos de la gráfica, basta con mirar dos cosas de ese término. Primero, el exponente. Si es par, los dos extremos apuntan hacia el mismo lado, como en una uve. Si es impar, apuntan hacia lados contrarios, como en una ese. Segundo, el signo del coeficiente. Si es positivo, el extremo derecho sube. Si es negativo, el extremo derecho baja. ' +
        'Con eso ya tienes todo. Por ejemplo, menos dos equis a la cuarta: exponente par, así que los dos extremos van juntos, y coeficiente negativo, así que los dos van hacia abajo. Y recuerda: el término dominante no es el primero que ves, sino el de mayor exponente.',
      mnemonic: 'El exponente dice si los extremos son iguales o contrarios; el signo, a dónde va el de la derecha.',
      selfTalk: 'Sin dibujar nada, ¿cómo decides hacia dónde van los dos extremos de menos tres equis al cubo más cien equis cuadrada? Explícalo en voz alta, paso a paso.',
    },

    reading: {
      text: r`**Definición.** Sea $f(x) = a_n x^n + a_{n-1}x^{n-1} + \cdots + a_1 x + a_0$ con $a_n \neq 0$. El **grado** es $n$, el **coeficiente principal** es $a_n$ y $a_n x^n$ es el **término dominante**.

**Propiedad.** Para $|x|$ muy grande, $f(x)$ se comporta como $a_n x^n$: la gráfica de $f$ y la de $a_n x^n$ terminan yendo hacia el mismo lado. Por eso:

- $n$ par y $a_n > 0$: $f(x) \to \infty$ cuando $x \to \infty$ y cuando $x \to -\infty$.
- $n$ par y $a_n < 0$: $f(x) \to -\infty$ en ambos extremos.
- $n$ impar y $a_n > 0$: $f(x) \to -\infty$ cuando $x \to -\infty$ y $f(x) \to \infty$ cuando $x \to \infty$.
- $n$ impar y $a_n < 0$: $f(x) \to \infty$ cuando $x \to -\infty$ y $f(x) \to -\infty$ cuando $x \to \infty$.

**Procedimiento.**

1. Localiza el término de mayor exponente (si el polinomio está factorizado, multiplica los términos dominantes de los factores).
2. Decide si su exponente es par o impar y el signo de su coeficiente.
3. Aplica la tabla anterior.

**Notas.**

- El término dominante es el de mayor exponente, no el que se escribe primero.
- Los coeficientes de los demás términos no cambian el comportamiento en los extremos, aunque sean muy grandes: lo que decide es la potencia más alta.
- El comportamiento en los extremos no dice cuántos ceros ni cuántos «picos» tiene la gráfica en el centro.`,
      terms: [
        { term: 'Término dominante', def: r`El término de mayor grado, $a_n x^n$, que determina el comportamiento de $f$ cuando $|x|$ es muy grande.` },
        { term: 'Coeficiente principal', def: r`El coeficiente $a_n$ del término de mayor grado.` },
        { term: 'Comportamiento en los extremos', def: r`Hacia dónde se va $f(x)$ cuando $x \to \infty$ y cuando $x \to -\infty$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración, donde $f(x) = s \cdot \frac{x^n}{4} + bx$. **Predice** antes de mover cada control. 1) Con $n = 2$ y $s = 1$, ¿hacia dónde van los extremos? Cambia $n$ a $3$, $4$ y $5$: ¿qué dos patrones aparecen según $n$ sea par o impar? 2) Cambia $s$ a $-1$: ¿qué extremos se voltean? 3) Ahora mueve $b$ al máximo y al mínimo: ¿cambia el centro de la gráfica? ¿Cambian los extremos? 4) Escribe una regla que prediga el extremo izquierdo y el derecho a partir de $n$ y de $s$, y pruébala con tres combinaciones nuevas.`,
      explore: {
        params: [
          { name: 'n', label: r`n \text{ (grado)}`, min: 2, max: 5, step: 1, value: 3 },
          { name: 's', label: r`\text{signo de } a_n`, min: -1, max: 1, step: 2, value: 1 },
          { name: 'b', label: r`b`, min: -6, max: 6, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-12, 12],
          fns: [{ expr: 's*x^n/4 + b*x', color: 'azul' }],
          alt: `Gráfica azul de la función s por x elevada a n entre cuatro, más b por x, en un plano de menos cuatro a cuatro.`,
        }),
        readouts: [
          { label: r`Grado $n$`, expr: 'n', decimals: 0 },
          { label: r`Signo del coeficiente principal`, expr: 's', decimals: 0 },
        ],
        prompt: r`Cambia $n$ y $s$ y observa hacia dónde van los dos extremos de la curva. Después mueve $b$: solo cambia el centro, los extremos siguen igual.`,
      },
    },

    formulas: [
      r`f(x) = a_n x^n + a_{n-1}x^{n-1} + \cdots + a_0, \quad a_n \neq 0`,
      r`n \text{ par},\ a_n > 0:\ f(x) \to \infty \text{ cuando } x \to \pm\infty`,
      r`n \text{ par},\ a_n < 0:\ f(x) \to -\infty \text{ cuando } x \to \pm\infty`,
      r`n \text{ impar},\ a_n > 0:\ f(x) \to -\infty \text{ si } x \to -\infty,\ \ f(x) \to \infty \text{ si } x \to \infty`,
      r`n \text{ impar},\ a_n < 0:\ f(x) \to \infty \text{ si } x \to -\infty,\ \ f(x) \to -\infty \text{ si } x \to \infty`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = 100x^2 - x^3$: «como $100x^2$ es enorme, $f(x) \to \infty$ cuando $x \to \infty$»`,
        right: r`$f(x) \to -\infty$ cuando $x \to \infty$`,
        why: r`Manda la potencia más alta, no el coeficiente más grande: $-x^3$ termina superando a $100x^2$ (para $x > 100$). Lee el signo y el exponente del término de mayor grado.`,
      },
      {
        wrong: r`En $f(x) = 5 + 3x - 2x^2$, el término dominante es $5$`,
        right: r`El término dominante es $-2x^2$`,
        why: r`El término dominante es el de **mayor exponente**, no el primero que aparece escrito. Reordena el polinomio de mayor a menor grado si te ayuda.`,
      },
      {
        wrong: r`$f(x) = -x^4$: «cuando $x \to -\infty$, $f(x) \to \infty$ porque $x$ es negativo»`,
        right: r`$f(x) \to -\infty$ cuando $x \to -\infty$ (y cuando $x \to \infty$)`,
        why: r`Un exponente par vuelve positivo a $x^4$ aunque $x$ sea negativo; el signo menos del coeficiente entonces hace que $f$ sea negativa en ambos extremos.`,
      },
    ],

    realWorld: r`Al ajustar un polinomio a datos (ventas, población, altura) conviene revisar su comportamiento en los extremos: un modelo cúbico con coeficiente negativo, por ejemplo, termina dando valores negativos, algo imposible para una población.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'termino-dominante':
        return terminoDominante(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'escoger-polinomio':
        return escogerPolinomio(rng, level);
      default:
        return limites(rng, level);
    }
  },
});
