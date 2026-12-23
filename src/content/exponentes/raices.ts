/**
 * Raíces cuadradas y n-ésimas: evaluar raíces exactas de números, decidir cuándo una raíz no es un
 * número real y ubicar una raíz no exacta entre dos enteros consecutivos.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['evaluar', 'real-o-no', 'entre-enteros'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Ayudas de notación                                                         */
/* -------------------------------------------------------------------------- */

/** `\sqrt{x}` o `\sqrt[n]{x}`. */
const radTex = (idx: number, inner: string): string => (idx === 2 ? `\\sqrt{${inner}}` : `\\sqrt[${idx}]{${inner}}`);
/** `sqrt(x)` o `root(n, x)` (sintaxis del motor). */
const radEx = (idx: number, inner: string): string => (idx === 2 ? `sqrt(${inner})` : `root(${idx}, ${inner})`);
const ordinal = (idx: number): string => ({ 2: 'al cuadrado', 3: 'al cubo', 4: 'a la cuarta', 5: 'a la quinta', 6: 'a la sexta' })[idx] ?? `a la ${idx}`;
const indexWord = (idx: number): string => (idx === 2 ? 'la raíz cuadrada' : idx === 3 ? 'la raíz cúbica' : `la raíz de índice ${idx}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar                                                        */
/* -------------------------------------------------------------------------- */

interface Single {
  idx: number;
  /** Valor de la raíz (sin el signo de afuera). */
  k: Frac;
  /** Signo menos escrito afuera de la raíz. */
  outer: boolean;
  /** Mostrar el radicando como decimal. */
  decimal?: boolean;
}

const radicandOf = (s: Single): Frac => s.k.pow(s.idx);
const valueOf = (s: Single): Frac => (s.outer ? s.k.neg() : s.k);

function radicandTex(s: Single): string {
  const R = radicandOf(s);
  return s.decimal ? fmt.num(R.toNumber()) : R.toLatex();
}
const singleTex = (s: Single): string => `${s.outer ? '-' : ''}${radTex(s.idx, radicandTex(s))}`;
const singleEx = (s: Single): string => `${s.outer ? '-' : ''}${radEx(s.idx, `(${radicandOf(s).toExpr()})`)}`;
const kTex = (k: Frac, decimal?: boolean): string => (decimal ? fmt.num(k.toNumber()) : k.toLatex());
const kAnswer = (k: Frac, decimal?: boolean) => (decimal ? ans.num(k.toNumber()) : ans.frac(k));

/** Pasos para evaluar una sola raíz (con el signo de afuera si lo hay). */
function singleSteps(s: Single, tag = ''): SolutionStep[] {
  const R = radicandOf(s);
  const Rt = radicandTex(s);
  const negOdd = R.sign() < 0;
  const base = negOdd ? s.k : s.k; // k conserva el signo (negativo si la raíz impar de un negativo)
  const kt = kTex(base, s.decimal);
  const powTex = s.k.isInt() || s.decimal ? `${fmt.paren(s.k)}^{${s.idx}}` : `\\left(${s.k.toLatex()}\\right)^{${s.idx}}`;
  const shown = s.decimal ? `${s.k.sign() < 0 ? `(${kt})` : kt}^{${s.idx}} = ${Rt}` : `${powTex} = ${Rt}`;
  const why =
    s.idx === 2
      ? r`Busca el número **no negativo** que, elevado al cuadrado, da $${Rt}$.`
      : negOdd
        ? r`Busca el número que, elevado ${ordinal(s.idx)}, da $${Rt}$. Como el índice es impar, la raíz de un número negativo sí existe y es negativa.`
        : r`Busca el número **no negativo** que, elevado ${ordinal(s.idx)}, da $${Rt}$.`;
  const out: SolutionStep[] = [
    step(
      `${tag}${why}`,
      shown,
      { prompt: r`¿Qué número elevado ${ordinal(s.idx)} da $${Rt}$?`, answer: kAnswer(s.k, s.decimal) },
    ),
  ];
  const root = radTex(s.idx, Rt);
  if (s.outer) {
    out.push(
      step(
        r`El signo menos de afuera no está dentro de la raíz: primero se calcula la raíz y luego se cambia el signo.`,
        r`-${root} = -(${kt}) = ${kTex(valueOf(s).abs().neg(), s.decimal)}`,
      ),
    );
  } else {
    out.push(step(r`Entonces ${indexWord(s.idx)} de $${Rt}$ es ese número.`, r`${root} = ${kt}`));
  }
  return out;
}

function coprimePair(rng: Rng, maxP: number, maxQ: number): [number, number] {
  for (let i = 0; i < 100; i++) {
    const p = rng.int(1, maxP);
    const q = rng.int(2, maxQ);
    if (p !== q && gcd(p, q) === 1) return [p, q];
  }
  return [2, 3];
}

function evaluar(rng: Rng, level: Level): Problem {
  const base: { s: Single | null; custom?: Problem } = { s: null };
  const kinds =
    level === 1
      ? ['sq', 'sq', 'cubo']
      : level === 2
        ? ['impar-neg', 'cuarta', 'quinta', 'menos-raiz', 'fraccion', 'decimal']
        : ['suma', 'dentro', 'anidada', 'fraccion-neg'];
  const kind = rng.pick(kinds);

  switch (kind) {
    case 'sq':
      base.s = { idx: 2, k: Frac.of(rng.int(2, level === 1 ? 12 : 15)), outer: false };
      break;
    case 'cubo':
      base.s = { idx: 3, k: Frac.of(rng.int(2, 6)), outer: false };
      break;
    case 'impar-neg': {
      const idx = rng.pick([3, 3, 5]);
      base.s = { idx, k: Frac.of(-rng.int(2, idx === 3 ? 6 : 3)), outer: false };
      break;
    }
    case 'cuarta':
      base.s = { idx: 4, k: Frac.of(rng.int(2, 4)), outer: false };
      break;
    case 'quinta':
      base.s = { idx: 5, k: Frac.of(rng.int(2, 3)), outer: false };
      break;
    case 'menos-raiz': {
      const idx = rng.pick([2, 2, 3, 4]);
      base.s = { idx, k: Frac.of(rng.int(2, idx === 2 ? 12 : idx === 3 ? 5 : 3)), outer: true };
      break;
    }
    case 'fraccion': {
      const idx = rng.pick([2, 2, 3]);
      const [p, q] = coprimePair(rng, idx === 2 ? 7 : 4, idx === 2 ? 9 : 5);
      base.s = { idx, k: Frac.of(p, q), outer: false };
      break;
    }
    case 'decimal': {
      const idx = rng.pick([2, 2, 3]);
      const k = idx === 2 ? Frac.of(rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13]), 10) : Frac.of(rng.int(1, 5), 10);
      base.s = { idx, k, outer: false, decimal: true };
      break;
    }
    case 'fraccion-neg': {
      const [p, q] = coprimePair(rng, 4, 5);
      base.s = { idx: 3, k: Frac.of(-p, q), outer: false };
      break;
    }
    default:
      break;
  }

  if (base.s) {
    const s = base.s;
    const val = valueOf(s);
    return {
      variant: 'evaluar',
      statement: r`Calcula el valor exacto de la raíz.${s.decimal ? ' Escribe la respuesta como decimal.' : ' Escribe la respuesta como entero o como fracción irreducible.'} $$${singleTex(s)}$$`,
      answer: kAnswer(val, s.decimal),
      oracle: { kind: 'value', expr: singleEx(s) },
      solution: singleSteps(s),
      hints: [
        r`Pregúntate: ¿qué número, elevado ${ordinal(s.idx)}, da el número que está dentro de la raíz?`,
        s.idx === 2 || s.idx === 4 ? r`Con índice par, la raíz es el valor **no negativo**: $\sqrt{9} = 3$, no $-3$.` : r`Con índice impar, el signo del resultado es el del número de adentro.`,
      ],
      seconds: level === 1 ? 25 : 45,
    };
  }

  if (kind === 'suma') {
    // dos raíces combinadas con +, − o ·
    const a: Single = { idx: 2, k: Frac.of(rng.int(2, 12)), outer: false };
    const idx2 = rng.pick([3, 3, 4]);
    const kk = idx2 === 3 ? rng.int(2, 5) * (rng.bool(0.5) ? -1 : 1) : rng.int(2, 3);
    const b: Single = { idx: idx2, k: Frac.of(kk), outer: false };
    const op = rng.pick(['+', '-', r`\cdot`] as const);
    const va = valueOf(a);
    const vb = valueOf(b);
    const val = op === '+' ? va.add(vb) : op === '-' ? va.sub(vb) : va.mul(vb);
    const exOp = op === r`\cdot` ? '*' : op;
    if (op === r`\cdot` && Math.abs(val.n) > 200) return evaluar(rng, level);
    const opName = op === '+' ? 'Suma' : op === '-' ? 'Resta' : 'Multiplica';
    const sym = op === r`\cdot` ? r`\cdot` : op;
    return {
      variant: 'evaluar',
      statement: r`Calcula el valor exacto de la expresión. $$${singleTex(a)} ${sym} ${singleTex(b).startsWith('-') ? `(${singleTex(b)})` : singleTex(b)}$$`,
      answer: ans.frac(val),
      oracle: { kind: 'value', expr: `${singleEx(a)} ${exOp} (${singleEx(b)})` },
      solution: [
        ...singleSteps(a, r`**Primera raíz.** `),
        ...singleSteps(b, r`**Segunda raíz.** `),
        step(r`${opName} los dos valores.`, r`${fmt.num(va)} ${sym} ${fmt.paren(vb)} = ${fmt.num(val)}`),
      ],
      hints: [
        r`Calcula cada raíz por separado antes de ${op === '+' ? 'sumar' : op === '-' ? 'restar' : 'multiplicar'}.`,
        r`Cuidado con los signos: una raíz cúbica de un número negativo es negativa.`,
      ],
      seconds: 80,
    };
  }

  if (kind === 'dentro') {
    const triples: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [20, 21, 29]];
    const [a, b, c] = rng.pick(triples);
    const [x, y] = rng.bool() ? [a, b] : [b, a];
    const sumForm = rng.bool(0.6);
    const inner = sumForm ? `${x * x} + ${y * y}` : `${c * c} - ${x * x}`;
    const innerVal = sumForm ? x * x + y * y : c * c - x * x;
    const k = sumForm ? c : y;
    return {
      variant: 'evaluar',
      statement: r`Calcula el valor exacto. $$\sqrt{${inner}}$$`,
      answer: ans.num(k),
      oracle: { kind: 'value', expr: `sqrt(${inner})` },
      solution: [
        step(r`Una raíz funciona como un paréntesis: **primero** se hace la operación que está dentro. (No se puede sacar la raíz de cada sumando por separado.)`, r`\sqrt{${inner}} = \sqrt{${innerVal}}`, { prompt: r`¿Cuánto vale $${inner}$?`, answer: ans.num(innerVal) }),
        step(r`Busca el número no negativo que, elevado al cuadrado, da $${innerVal}$.`, r`${k}^{2} = ${innerVal}`),
        step(r`Entonces la raíz vale ese número.`, r`\sqrt{${innerVal}} = ${k}`),
      ],
      hints: [r`Efectúa primero la operación que está bajo el signo de raíz.`, r`El resultado de esa operación es un cuadrado perfecto.`],
      seconds: 60,
    };
  }

  if (kind === 'anidada') {
    const pick = rng.pick([
      { outer: 2, inner: 2, k: rng.int(2, 3) },
      { outer: 3, inner: 2, k: rng.int(2, 3) },
      { outer: 2, inner: 3, k: rng.int(2, 3) },
    ]);
    const mid = pick.k ** pick.outer; // valor de la raíz interior
    const inside = mid ** pick.inner; // radicando interior
    return {
      variant: 'evaluar',
      statement: r`Calcula el valor exacto. $$${radTex(pick.outer, radTex(pick.inner, String(inside)))}$$`,
      answer: ans.num(pick.k),
      oracle: { kind: 'value', expr: radEx(pick.outer, radEx(pick.inner, String(inside))) },
      solution: [
        step(r`Empieza por la raíz de adentro.`, `${radTex(pick.inner, String(inside))} = ${mid}`, { prompt: r`¿Cuánto vale $${radTex(pick.inner, String(inside))}$?`, answer: ans.num(mid) }),
        step(r`Sustituye y calcula la raíz de afuera.`, `${radTex(pick.outer, String(mid))} = ${pick.k}`),
      ],
      hints: [r`Resuelve primero la raíz que está más adentro.`],
      seconds: 60,
    };
  }

  // Respaldo (no debería llegar aquí)
  return evaluar(rng, 1);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿es un número real?                                            */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  real: boolean;
  /** Valor si es real y exacto. */
  value?: number;
  /** Por qué (para la solución). */
  why: string;
}

function realCand(rng: Rng, level: Level): Cand {
  const kind = rng.pick(level === 1 ? ['sq', 'sq', 'cubo-neg'] : level === 2 ? ['sq', 'cubo-neg', 'cuarta', 'menos', 'quinta-neg', 'cero'] : ['cubo-neg', 'cuarta', 'menos', 'cuad-neg', 'quinta-neg', 'menos-cuarta']);
  switch (kind) {
    case 'sq': {
      const k = rng.int(2, 12);
      return { tex: radTex(2, String(k * k)), real: true, value: k, why: r`índice par y radicando positivo: es real y vale $${k}$` };
    }
    case 'cubo-neg': {
      const k = rng.int(2, 5);
      return { tex: radTex(3, `-${k ** 3}`), real: true, value: -k, why: r`índice impar: la raíz de un negativo sí existe y vale $${-k}$` };
    }
    case 'quinta-neg': {
      const k = rng.int(1, 3) === 1 ? 2 : 3;
      return { tex: radTex(5, `-${k ** 5}`), real: true, value: -k, why: r`índice impar: es real y vale $${-k}$` };
    }
    case 'cuarta': {
      const k = rng.int(2, 3);
      return { tex: radTex(4, String(k ** 4)), real: true, value: k, why: r`índice par y radicando positivo: es real y vale $${k}$` };
    }
    case 'menos': {
      const k = rng.int(2, 10);
      return { tex: `-${radTex(2, String(k * k))}`, real: true, value: -k, why: r`el signo menos está **afuera**: es $-(${k}) = ${-k}$, un número real` };
    }
    case 'menos-cuarta': {
      const k = rng.int(2, 3);
      return { tex: `-${radTex(4, String(k ** 4))}`, real: true, value: -k, why: r`el signo menos está **afuera** de la raíz: vale $${-k}$` };
    }
    case 'cuad-neg': {
      const k = rng.int(2, 6);
      return { tex: radTex(2, `(-${k})^{2}`), real: true, value: k, why: r`el radicando es $(-${k})^{2} = ${k * k}$, positivo: vale $${k}$` };
    }
    default:
      return { tex: radTex(rng.pick([2, 3, 4]), '0'), real: true, value: 0, why: r`$0$ elevado a cualquier potencia es $0$, así que la raíz vale $0$` };
  }
}

function nonRealCand(rng: Rng, level: Level): Cand {
  const kind = rng.pick(level === 1 ? ['sq'] : level === 2 ? ['sq', 'cuarta', 'sexta'] : ['sq', 'cuarta', 'cuad-neg', 'sexta']);
  switch (kind) {
    case 'cuarta': {
      const k = rng.int(2, 3);
      return { tex: radTex(4, `-${k ** 4}`), real: false, why: r`índice par y radicando negativo: **no es real**` };
    }
    case 'sexta': {
      const k = rng.int(2, 3);
      return { tex: radTex(6, `-${k ** 6}`), real: false, why: r`índice par y radicando negativo: **no es real**` };
    }
    case 'cuad-neg': {
      const k = rng.int(2, 5);
      return { tex: radTex(2, `-${k}^{2}`), real: false, why: r`el radicando es $-${k}^{2} = -${k * k}$ (el exponente solo afecta al $${k}$), negativo con índice par: **no es real**` };
    }
    default: {
      const k = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const n = rng.bool(0.6) ? k * k : rng.pick([5, 7, 10, 11, 13, 15, 17, 20]);
      return { tex: radTex(2, `-${n}`), real: false, why: r`índice par y radicando negativo: **no es real**` };
    }
  }
}

function realONo(rng: Rng, level: Level): Problem {
  const multi = level === 3 || (level === 2 && rng.bool(0.3));
  const used = new Set<string>();
  const take = (make: () => Cand): Cand => {
    for (let i = 0; i < 200; i++) {
      const c = make();
      if (!used.has(c.tex)) {
        used.add(c.tex);
        return c;
      }
    }
    throw new Error('realONo: opciones repetidas');
  };

  let list: Cand[];
  if (!multi) {
    list = [take(() => nonRealCand(rng, level)), take(() => realCand(rng, level)), take(() => realCand(rng, level)), take(() => realCand(rng, level))];
  } else {
    const nReal = rng.int(2, 3);
    list = [];
    for (let i = 0; i < nReal; i++) list.push(take(() => realCand(rng, level)));
    for (let i = nReal; i < 5; i++) list.push(take(() => nonRealCand(rng, level)));
  }
  list = rng.shuffle(list);
  const options = list.map((c) => `$${c.tex}$`);
  const correctIdx = multi ? list.map((c, i) => (c.real ? i : -1)).filter((i) => i >= 0) : [list.findIndex((c) => !c.real)];
  const firstReal = list.find((c) => c.real && c.value !== undefined)!;

  const lines = list.map((c) => `- $${c.tex}$: ${c.why}.`).join('\n');
  const steps: SolutionStep[] = [
    step(r`Recuerda la regla. Con **índice par** (raíz cuadrada, cuarta, sexta…) el radicando debe ser mayor o igual que $0$ para que el resultado sea real. Con **índice impar** (cúbica, quinta…) siempre existe una raíz real, aunque el radicando sea negativo.`),
    step(
      r`Clasifica cada expresión revisando el índice y el signo del radicando (después de calcular lo que haya adentro):

${lines}`,
      undefined,
      { prompt: r`¿Cuánto vale $${firstReal.tex}$?`, answer: ans.num(firstReal.value!) },
    ),
    step(
      multi
        ? r`Son números reales: ${list.filter((c) => c.real).map((c) => `$${c.tex}$`).join(', ')}.`
        : r`La única que no es un número real es la que tiene índice par y radicando negativo.`,
      multi ? undefined : r`${list.find((c) => !c.real)!.tex} \notin \R`,
    ),
  ];

  return {
    variant: 'real-o-no',
    statement: multi
      ? r`Selecciona **todas** las expresiones que son números reales.`
      : r`¿Cuál de las siguientes expresiones **no** es un número real?`,
    answer: multi ? ans.multichoice(options, correctIdx) : ans.choice(options, correctIdx[0]!),
    solution: steps,
    hints: [
      r`Fíjate en el índice de cada raíz: ¿es par o impar? Con índice par el radicando no puede ser negativo.`,
      level >= 2 ? r`Cuidado con los signos: un menos **afuera** de la raíz no es lo mismo que un número negativo **adentro**.` : r`Una raíz cuadrada de un número negativo no es un número real: ningún número real elevado al cuadrado da negativo.`,
    ],
    seconds: multi ? 70 : 40,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: entre dos enteros consecutivos                                 */
/* -------------------------------------------------------------------------- */

function entreEnteros(rng: Rng, level: Level): Problem {
  let idx = 2;
  let neg = false;
  if (level === 2) idx = rng.pick([2, 3, 3]);
  if (level === 3) {
    idx = rng.pick([3, 4, 4]);
    neg = idx === 3 && rng.bool(0.5);
  }
  let N = 50;
  let lo = 7;
  for (let i = 0; i < 100; i++) {
    N = idx === 2 ? rng.int(2, 150) : idx === 3 ? rng.int(2, 150) : rng.int(17, 700);
    let m = 1;
    while ((m + 1) ** idx <= N) m++;
    if (m ** idx === N) continue; // raíz exacta: no sirve
    lo = m;
    break;
  }
  const hi = lo + 1;
  const mn = neg ? -hi : lo;
  const mx = neg ? -lo : hi;
  const radicand = neg ? -N : N;
  const rTex = radTex(idx, String(radicand));
  const powLo = lo ** idx;
  const powHi = hi ** idx;

  const chain = neg
    ? r`(${-hi})^{${idx}} = ${-powHi} < ${-N} < ${-powLo} = (${-lo})^{${idx}}`
    : r`${lo}^{${idx}} = ${powLo} < ${N} < ${powHi} = ${hi}^{${idx}}`;
  const steps: SolutionStep[] = [
    step(
      r`Busca dos **potencias perfectas** consecutivas (de exponente ${idx}) entre las que quede $${radicand}$.`,
      chain,
      { prompt: neg ? r`¿Cuál es el entero más pequeño $m$ tal que $m^{${idx}}$ es menor que $${radicand}$?` : r`¿Cuál es el entero más grande cuya potencia ${ordinal(idx)} no pasa de $${N}$?`, answer: ans.num(neg ? -hi : lo) },
    ),
    step(
      r`La raíz ${idx === 2 ? 'cuadrada' : idx === 3 ? 'cúbica' : 'cuarta'} conserva el orden, así que se puede aplicar a cada lado de la desigualdad: las raíces de los extremos son enteros.`,
      r`${mn} < ${rTex} < ${mx}`,
    ),
    step(r`Por lo tanto, $${rTex}$ está entre $${mn}$ y $${mx}$. No es exacta porque $${radicand}$ no es una potencia perfecta.`),
  ];

  return {
    variant: 'entre-enteros',
    statement: r`El número $${rTex}$ no es exacto: está entre dos enteros consecutivos. ¿Cuáles son?`,
    answer: ans.multi([
      [r`Entero menor`, ans.num(mn)],
      [r`Entero mayor`, ans.num(mx)],
    ]),
    answerLatex: r`${mn} < ${rTex} < ${mx}`,
    solution: steps,
    hints: [
      r`Escribe las potencias ${idx === 2 ? 'cuadradas' : idx === 3 ? 'cúbicas' : 'cuartas'} de los enteros cercanos ($${idx === 2 ? '1, 4, 9, 16, 25\\dots' : idx === 3 ? '1, 8, 27, 64, 125\\dots' : '1, 16, 81, 256, 625\\dots'}$) y ve entre cuáles queda $${radicand}$.`,
      neg ? r`Con números negativos, el orden se invierte al compararlos: $-64 < -30 < -27$.` : r`Si $a < b$ (positivos), entonces $\sqrt[n]{a} < \sqrt[n]{b}$.`,
    ],
    seconds: level === 1 ? 45 : 70,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/raices',

  lesson: {
    intro: r`La **raíz n-ésima** de un número $a$ es el número que, elevado a la $n$, da $a$: la raíz deshace la potencia, igual que la resta deshace la suma. Por ejemplo, $\sqrt{49} = 7$ porque $7^{2} = 49$ y $\sqrt[3]{-8} = -2$ porque $(-2)^{3} = -8$. Con índice par solo existen raíces reales de números no negativos; con índice impar existen para cualquier número real.`,

    visual: {
      text: r`Cada raíz es una pregunta sobre una gráfica: ¿en qué valor de $x$ la curva alcanza cierta altura? En la primera figura, la parábola \azul{$y = x^{2}$} alcanza la altura \naranja{$9$} en dos puntos, $x = 3$ y $x = -3$; el símbolo $\sqrt{9}$ se queda solo con el punto de la derecha, el \verde{no negativo}: $\sqrt{9} = 3$. En la segunda figura la altura \naranja{$-4$} queda **debajo** de toda la parábola: ningún $x$ real da $x^{2} = -4$, así que $\sqrt{-4}$ no es un número real. En la tercera, la curva \azul{$y = x^{3}$} sí cruza la altura \naranja{$-8$}, en $x = \rojo{-2}$: por eso $\sqrt[3]{-8} = \rojo{-2}$ existe.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-2, 14],
            fns: [{ expr: 'x^2', color: 'azul', label: r`y = x^{2}` }],
            hlines: [{ at: 9, color: 'naranja', dashed: true }],
            points: [
              { x: 3, y: 9, color: 'verde', label: r`(3, 9)` },
              { x: -3, y: 9, color: 'gris', label: r`(-3, 9)` },
            ],
            alt: `Parábola azul y igual a x al cuadrado con una recta horizontal punteada naranja en y igual a nueve. La recta corta la parábola en dos puntos: tres coma nueve, en verde, y menos tres coma nueve, en gris.`,
          }),
          caption: r`$x^{2} = 9$ tiene dos soluciones, pero $\sqrt{9}$ es solo la no negativa: \verde{$3$}.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-8, 10],
            fns: [{ expr: 'x^2', color: 'azul', label: r`y = x^{2}` }],
            hlines: [{ at: -4, color: 'naranja', dashed: true }],
            alt: `Parábola azul y igual a x al cuadrado, siempre por encima del eje horizontal, y una recta punteada naranja en y igual a menos cuatro que no toca la parábola.`,
          }),
          caption: r`La recta \naranja{$y = -4$} no toca la parábola: $\sqrt{-4}$ no es real.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-12, 12],
            fns: [{ expr: 'x^3', color: 'azul', label: r`y = x^{3}` }],
            hlines: [{ at: -8, color: 'naranja', dashed: true }],
            points: [{ x: -2, y: -8, color: 'rojo', label: r`(-2, -8)` }],
            alt: `Curva cúbica azul que cruza una recta horizontal punteada naranja en y igual a menos ocho en el punto rojo menos dos coma menos ocho.`,
          }),
          caption: r`La cúbica sí cruza \naranja{$y = -8$}, en $x = \rojo{-2}$: $\sqrt[3]{-8} = -2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una raíz es una pregunta: ¿qué número, elevado a cierta potencia, me da este resultado? La raíz cuadrada de cuarenta y nueve es siete, porque siete al cuadrado es cuarenta y nueve. La raíz cúbica de menos ocho es menos dos, porque menos dos al cubo es menos ocho. ' +
        'Hay una diferencia importante entre raíces de índice par y de índice impar. Con índice par, como la raíz cuadrada, el número de adentro no puede ser negativo, porque ningún número real elevado a una potencia par da un resultado negativo. Por eso la raíz cuadrada de menos nueve no es un número real. ' +
        'Con índice impar, como la raíz cúbica, no hay problema: un número negativo elevado al cubo sigue siendo negativo, así que la raíz cúbica de un negativo existe y es negativa. ' +
        'Y un detalle más: el signo de raíz cuadrada siempre te da el valor que no es negativo. La raíz cuadrada de dieciséis es cuatro, no menos cuatro. Si quieres el negativo, pones un signo menos afuera de la raíz.',
      mnemonic: 'Índice par, adentro no negativo; índice impar, cualquier número. El signo de raíz da el valor no negativo.',
      selfTalk: 'Explica en voz alta por qué la raíz cúbica de menos ocho sí es un número real y la raíz cuadrada de menos ocho no.',
    },

    reading: {
      text: r`**Definición.** Sea $n \ge 2$ un entero. La **raíz n-ésima** de $a$ es el número real $b$ tal que $b^{n} = a$ (si $n$ es par, el que además cumple $b \ge 0$), y se escribe $b = \sqrt[n]{a}$. En $\sqrt[n]{a}$, $n$ es el **índice** y $a$ el **radicando**; si no se escribe índice, es $2$ (raíz cuadrada).

**Existencia y signo.**

1. Si $n$ es **par**, $\sqrt[n]{a}$ es un número real solo cuando $a \ge 0$, y por definición es la raíz **no negativa** (la raíz principal): $\sqrt{16} = 4$, no $\pm 4$.
2. Si $n$ es **impar**, $\sqrt[n]{a}$ es real para todo $a$ y tiene el mismo signo que $a$: $\sqrt[3]{-27} = -3$.

**Procedimiento para evaluar una raíz exacta.**

1. Revisa el índice y el signo del radicando: ¿la raíz es un número real?
2. Busca el número $b$ que, elevado a $n$, da el radicando (reconocer potencias perfectas ayuda: $1, 4, 9, 16, 25, \dots$; $1, 8, 27, 64, 125, \dots$).
3. Si hay un signo menos **afuera**, se aplica al resultado: $-\sqrt{25} = -5$.

**Notas.**

- Si el radicando no es una potencia perfecta, la raíz es un número real pero no es un entero ni una fracción; se puede ubicar entre enteros consecutivos: $7 < \sqrt{50} < 8$.
- Una raíz se comporta como un paréntesis: $\sqrt{9 + 16} = \sqrt{25} = 5$, pero $\sqrt{9} + \sqrt{16} = 7$.
- $\sqrt{a^{2}} = |a|$ (no siempre es $a$): $\sqrt{(-3)^{2}} = \sqrt{9} = 3$.
- $\sqrt{-9}$ no es un número real, pero $-\sqrt{9} = -3$ sí lo es.`,
      terms: [
        { term: 'Raíz n-ésima', def: r`El número $b$ con $b^{n} = a$ (si $n$ es par, el no negativo); se escribe $\sqrt[n]{a}$.` },
        { term: 'Índice', def: r`El número $n$ en $\sqrt[n]{a}$; indica a qué potencia se eleva la raíz para recuperar el radicando.` },
        { term: 'Radicando', def: r`El número $a$ que está dentro de la raíz.` },
        { term: 'Raíz principal', def: r`Para índice par, la raíz no negativa: $\sqrt{25} = 5$.` },
      ],
    },

    kinesthetic: {
      activity: r`Piensa cada raíz como un problema de **alturas**: la curva \azul{azul} es $y = x^{n}$ y la recta \verde{verde} es $y = k$. El punto \rojo{rojo} marca la raíz $\sqrt[n]{k}$ en el eje horizontal. **Predice** antes de mover: con $n = 2$ y $k = 16$, ¿dónde caerá el punto? Compruébalo. Luego sube $n$ a $4$ sin cambiar $k$: ¿la raíz crece o decrece? ¿Por qué? Por último, encuentra una pareja $(n, k)$ distinta de $(2, 16)$ para la que la raíz sea exactamente $2$ y otra para la que sea exactamente $3$.`,
      explore: {
        params: [
          { name: 'n', label: 'n', min: 2, max: 5, step: 1, value: 2 },
          { name: 'k', label: 'k', min: 1, max: 30, step: 1, value: 16 },
        ],
        graph: graph({
          x: [0, 5.6],
          y: [-1, 32],
          fns: [{ expr: 'x^n', color: 'azul' }],
          hlines: [{ at: 'k', color: 'verde', dashed: true }],
          segments: [{ from: ['k^(1/n)', 0], to: ['k^(1/n)', 'k'], color: 'rojo', dashed: true }],
          points: [{ x: 'k^(1/n)', y: 'k', color: 'rojo' }],
          alt: `Curva azul y igual a x elevada a n, para x no negativo, y una recta horizontal punteada verde en y igual a k. Un punto rojo marca donde se cruzan y una línea punteada roja baja hasta el eje horizontal, donde queda la raíz n-ésima de k.`,
        }),
        readouts: [
          { label: r`Raíz $n$-ésima de $k$`, expr: 'k^(1/n)', decimals: 3 },
          { label: r`Comprobación: (raíz)$^{n}$`, expr: '(k^(1/n))^n', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} está donde $x^{n}$ alcanza la altura \verde{$k$}: su abscisa es $\sqrt[n]{k}$. Observa la comprobación: elevar la raíz a la $n$ devuelve $k$.`,
      },
    },

    formulas: [
      r`\sqrt[n]{a} = b \iff b^{n} = a \;\; (\text{si } n \text{ es par, además } b \ge 0)`,
      r`n \text{ par: } \sqrt[n]{a} \in \R \iff a \ge 0 \;\; (\text{y } \sqrt[n]{a} \ge 0)`,
      r`n \text{ impar: } \sqrt[n]{a} \in \R \text{ para todo } a`,
      r`\sqrt{a^{2}} = |a|`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{16} = \pm 4$`,
        right: r`$\sqrt{16} = 4$`,
        why: r`El símbolo de raíz cuadrada da solo el valor **no negativo**. La ecuación $x^{2} = 16$ tiene dos soluciones ($4$ y $-4$), pero $\sqrt{16}$ es solo una: $4$. Si quieres el negativo, escribe $-\sqrt{16}$.`,
      },
      {
        wrong: r`$\sqrt{9 + 16} = \sqrt{9} + \sqrt{16} = 7$`,
        right: r`$\sqrt{9 + 16} = \sqrt{25} = 5$`,
        why: r`La raíz no se reparte sobre una suma. Se trata como un paréntesis: primero se calcula lo de adentro ($9 + 16 = 25$) y después se saca la raíz.`,
      },
      {
        wrong: r`«$\sqrt[3]{-8}$ no existe porque es la raíz de un negativo»`,
        right: r`$\sqrt[3]{-8} = -2$`,
        why: r`Solo las raíces de índice **par** de negativos no son reales. Con índice impar un negativo elevado al cubo sigue siendo negativo: $(-2)^{3} = -8$.`,
      },
    ],

    realWorld: r`Las raíces aparecen al calcular el lado de un cuadrado a partir de su área, la arista de un cubo a partir de su volumen o la longitud de una diagonal con el teorema de Pitágoras.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'real-o-no':
        return realONo(rng, level);
      case 'entre-enteros':
        return entreEnteros(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
