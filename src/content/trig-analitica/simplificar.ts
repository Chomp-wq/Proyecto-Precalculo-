/**
 * Simplificar expresiones trigonométricas con las identidades fundamentales y álgebra de fracciones.
 */
import { defineTopic, r, ans, step, fmt, graph, table } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { FN_VEC, fnEx, fnTex, sinCosTex, type Fn } from './_trig-analitica-a';

const VARIANTS = ['convertir-seno-coseno', 'pitagorica', 'fracciones'] as const;
type Variant = (typeof VARIANTS)[number];

const ALL: readonly Fn[] = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
const RECIPROCAL: Record<Fn, Fn> = { sin: 'csc', csc: 'sin', cos: 'sec', sec: 'cos', tan: 'cot', cot: 'tan' };

/** `\sen x`, `\cos^{2} x`… (atajos con el argumento x). */
const t = (f: Fn, pow = 1): string => fnTex(f, 'x', pow);
/** `sin(x)`, `cos(x)^2`… en sintaxis del motor. */
const e = (f: Fn, pow = 1): string => fnEx(f, 'x', pow);

const kEx = (k: number, body: string): string => (k === 1 ? body : `${k}${body}`);

/** Enunciado con la expresión destacada. */
const withDisplay = (intro: string, latex: string): string => `${intro}\n\n$$${latex}$$`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: pasar todo a seno y coseno y cancelar                          */
/* -------------------------------------------------------------------------- */

interface Factor {
  f: Fn;
  p: number;
}

/** Nodos aproximados del árbol del motor (para que copiar el enunciado no pase por «simplificado»). */
const nodesOf = (list: Factor[]): number => list.reduce((n, x) => n + (x.p === 1 ? 2 : 4), 0) + (list.length - 1);

function singleFunction(a: number, b: number): { f: Fn; k: number } | null {
  for (const f of ALL) {
    const [va, vb] = FN_VEC[f];
    for (const k of [1, 2]) if (a === k * va && b === k * vb) return { f, k };
  }
  return null;
}

/** Cada función como fracción de seno y coseno, ya elevada a su exponente. */
function rewrite(x: Factor): string {
  const [a, b] = FN_VEC[x.f];
  return sinCosTex(a * x.p, b * x.p);
}

function convertir(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 4 : 3;
  let list: Factor[] = [];
  let a = 0;
  let b = 0;
  let target: { f: Fn; k: number } | null = null;
  for (let i = 0; i < 400; i++) {
    const fns = rng.pickN(ALL, count);
    list = fns.map((f) => ({ f, p: level === 1 ? 1 : rng.bool(level === 2 ? 0.3 : 0.4) ? 2 : 1 }));
    // Sin parejas de recíprocas (sen·csc…): el ejercicio debe obligar a reescribir.
    if (fns.some((f) => fns.includes(RECIPROCAL[f]))) continue;
    a = list.reduce((s, x) => s + FN_VEC[x.f][0] * x.p, 0);
    b = list.reduce((s, x) => s + FN_VEC[x.f][1] * x.p, 0);
    target = singleFunction(a, b);
    if (!target) continue;
    const ansNodes = target.k === 1 ? 2 : 4;
    if (nodesOf(list) <= 1.6 * ansNodes + 4) continue; // copiar el enunciado no debe aceptarse
    if (level === 1 && target.k !== 1) continue;
    break;
  }
  if (!target) {
    list = [
      { f: 'tan', p: 1 },
      { f: 'csc', p: 1 },
      { f: 'cos', p: 2 },
    ];
    a = 0;
    b = 1;
    target = { f: 'cos', k: 1 };
  }
  const orig = list.map((x) => e(x.f, x.p)).join('*');
  const origTex = list.map((x) => t(x.f, x.p)).join(' ');
  const result = e(target.f, target.k);
  const resultTex = t(target.f, target.k);

  // Exponentes reunidos antes de cancelar.
  let ns = 0;
  let nc = 0;
  let ds = 0;
  let dc = 0;
  for (const x of list) {
    const [va, vb] = FN_VEC[x.f];
    ns += Math.max(va * x.p, 0);
    nc += Math.max(vb * x.p, 0);
    ds += Math.max(-va * x.p, 0);
    dc += Math.max(-vb * x.p, 0);
  }
  const part = (s: number, c: number): string => {
    const items = [s > 0 ? t('sin', s) : '', c > 0 ? t('cos', c) : ''].filter(Boolean);
    return items.length ? items.join(' ') : '1';
  };
  const combined = ds + dc > 0 ? `\\frac{${part(ns, nc)}}{${part(ds, dc)}}` : part(ns, nc);
  const net = sinCosTex(a, b);
  const askSin = a !== 0;
  const alreadyTarget = (target.f === 'sin' || target.f === 'cos') && net === t(target.f, target.k);

  const solution: SolutionStep[] = [
    step(
      r`Escribe cada función con seno y coseno, usando las identidades recíprocas y de cociente: $\tan = \frac{\sen}{\cos}$, $\cot = \frac{\cos}{\sen}$, $\sec = \frac{1}{\cos}$, $\csc = \frac{1}{\sen}$.`,
      list.map(rewrite).join(r` \cdot `),
    ),
    step(r`Multiplica las fracciones: arriba van todos los numeradores y abajo todos los denominadores.`, combined),
    step(
      r`Cancela los factores iguales de arriba y abajo (resta los exponentes de $\sen x$ y de $\cos x$). Para eso se necesita que lo que cancelas no valga cero.`,
      net,
      {
        prompt: askSin
          ? r`¿Con qué exponente queda $\sen x$? (Si queda abajo, el exponente es negativo.)`
          : r`¿Con qué exponente queda $\cos x$? (Si queda abajo, el exponente es negativo.)`,
        answer: ans.num(askSin ? a : b),
      },
    ),
  ];
  if (!alreadyTarget) {
    solution.push(step(r`Reconoce el resultado con las identidades de cociente y recíprocas.`, `${net} = ${resultTex}`));
  }

  return {
    variant: 'convertir-seno-coseno',
    statement: withDisplay(
      r`Simplifica hasta que quede una sola función trigonométrica (con su exponente, si lo tiene).`,
      origTex,
    ),
    answer: ans.expr(result, { form: 'simplified' }),
    answerLatex: resultTex,
    oracle: { kind: 'equiv', expr: orig },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Reescribe cada función con seno y coseno: $\tan x = \frac{\sen x}{\cos x}$, $\cot x = \frac{\cos x}{\sen x}$, $\sec x = \frac{1}{\cos x}$, $\csc x = \frac{1}{\sen x}$.`,
      r`Multiplica las fracciones y cancela los factores que se repiten arriba y abajo.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: identidades pitagóricas                                        */
/* -------------------------------------------------------------------------- */

interface Built {
  orig: string;
  origTex: string;
  result: string;
  resultTex: string;
  solution: SolutionStep[];
  form: 'simplified' | 'single-fraction';
  hints: string[];
  seconds: number;
}

/** Pares (P, Q) con P² + Q² = 1; T = P/Q y S = 1/Q. */
function pairs(rng: Rng): { P: Fn; Q: Fn; T: Fn; S: Fn } {
  return rng.bool() ? { P: 'sin', Q: 'cos', T: 'tan', S: 'sec' } : { P: 'cos', Q: 'sin', T: 'cot', S: 'csc' };
}

const exponentAsk = (what: string, value: number) => ({
  prompt: r`¿Con qué exponente queda ${what}?`,
  answer: ans.num(value),
});

function pitagorica(rng: Rng, level: Level): Problem {
  const { P, Q, T, S } = pairs(rng);
  const k = level === 1 ? 1 : level === 2 ? (rng.bool(0.4) ? rng.int(2, 4) : 1) : rng.int(2, 5);
  const identity = `${t(P, 2)} + ${t(Q, 2)} = 1`;
  const pool =
    level === 1 ? ['A', 'C', 'D', 'E', 'G'] : level === 2 ? ['A', 'B', 'C', 'D', 'E', 'F', 'G'] : ['B', 'C', 'D', 'E', 'F', 'H', 'G'];
  const tpl = rng.pick(pool);
  const kt = (body: string): string => (k === 1 ? body : `${k}${body}`);
  const kNum = (body: string): string => (k === 1 ? body : `${k}\\left(${body}\\right)`);
  const kE = (body: string): string => (k === 1 ? body : `${k}*(${body})`);
  let b: Built;

  switch (tpl) {
    case 'A': {
      b = {
        orig: `${kE(`1 - ${e(Q, 2)}`)}/${e(P)}`,
        origTex: `\\frac{${kNum(`1 - ${t(Q, 2)}`)}}{${t(P)}}`,
        result: kEx(k, e(P)),
        resultTex: kt(t(P)),
        form: 'simplified',
        seconds: 50,
        hints: [
          r`Despeja de la identidad pitagórica $${identity}$ lo que aparece en el numerador.`,
          r`Cuando el numerador y el denominador tienen un factor igual, se cancela.`,
        ],
        solution: [
          step(
            r`De la identidad pitagórica $${identity}$ se despeja $1 - ${t(Q, 2)} = ${t(P, 2)}$. Sustituye en el numerador.`,
            `\\frac{${kt(t(P, 2))}}{${t(P)}}`,
            exponentAsk(r`$${t(P)}$ en el numerador`, 2),
          ),
          step(
            r`Cancela un factor $${t(P)}$ de arriba con el de abajo (donde $${t(P)} \neq 0$).`,
            `${kt(t(P))}`,
          ),
        ],
      };
      break;
    }
    case 'B': {
      b = {
        orig: `${kE(`1 - ${e(Q, 2)}`)}/(${e(P)}*${e(Q)})`,
        origTex: `\\frac{${kNum(`1 - ${t(Q, 2)}`)}}{${t(P)} ${t(Q)}}`,
        result: kEx(k, e(T)),
        resultTex: kt(t(T)),
        form: 'simplified',
        seconds: 70,
        hints: [
          r`Sustituye el numerador con la identidad pitagórica $${identity}$.`,
          r`Cancela lo que se repita y reconoce el cociente que queda: $\tan x = \frac{\sen x}{\cos x}$ y $\cot x = \frac{\cos x}{\sen x}$.`,
        ],
        solution: [
          step(
            r`De la identidad $${identity}$ se obtiene $1 - ${t(Q, 2)} = ${t(P, 2)}$. Sustituye en el numerador.`,
            `\\frac{${kt(t(P, 2))}}{${t(P)} ${t(Q)}}`,
            exponentAsk(r`$${t(P)}$ en el numerador`, 2),
          ),
          step(r`Cancela un factor $${t(P)}$ de arriba con el de abajo.`, `\\frac{${kt(t(P))}}{${t(Q)}}`),
          step(r`Reconoce la identidad de cociente.`, `${kt(`\\frac{${t(P)}}{${t(Q)}}`)} = ${kt(t(T))}`),
        ],
      };
      break;
    }
    case 'C': {
      b = {
        orig: `${kE(`${e(S, 2)} - 1`)}/${e(T)}`,
        origTex: `\\frac{${kNum(`${t(S, 2)} - 1`)}}{${t(T)}}`,
        result: kEx(k, e(T)),
        resultTex: kt(t(T)),
        form: 'simplified',
        seconds: 60,
        hints: [
          r`Hay una identidad pitagórica que relaciona $${t(S, 2)}$ con $${t(T, 2)}$.`,
          r`De $1 + ${t(T, 2)} = ${t(S, 2)}$ despeja $${t(S, 2)} - 1$.`,
        ],
        solution: [
          step(
            r`De la identidad pitagórica $1 + ${t(T, 2)} = ${t(S, 2)}$ se despeja $${t(S, 2)} - 1 = ${t(T, 2)}$. Sustituye en el numerador.`,
            `\\frac{${kt(t(T, 2))}}{${t(T)}}`,
            exponentAsk(r`$${t(T)}$ en el numerador`, 2),
          ),
          step(r`Cancela un factor $${t(T)}$ de arriba con el de abajo.`, kt(t(T))),
        ],
      };
      break;
    }
    case 'D': {
      b = {
        orig: `${k === 1 ? '' : `${k}*`}${e(Q)}*(1 + ${e(T, 2)})`,
        origTex: `${kt(t(Q))}\\left(1 + ${t(T, 2)}\\right)`,
        result: kEx(k, e(S)),
        resultTex: kt(t(S)),
        form: 'simplified',
        seconds: 70,
        hints: [
          r`Primero cambia $1 + ${t(T, 2)}$ usando una identidad pitagórica.`,
          r`Escribe $${t(S)}$ como $\frac{1}{${t(Q)}}$ y cancela.`,
        ],
        solution: [
          step(r`Usa la identidad pitagórica $1 + ${t(T, 2)} = ${t(S, 2)}$.`, `${kt(t(Q))} ${t(S, 2)}`),
          step(
            r`Escribe $${t(S)} = \frac{1}{${t(Q)}}$ (identidad recíproca) para cambiar a $${t(Q)}$.`,
            `${kt(t(Q))} \\cdot \\frac{1}{${t(Q, 2)}}`,
            exponentAsk(r`$${t(Q)}$ en el denominador`, 2),
          ),
          step(r`Cancela un factor $${t(Q)}$ y reconoce la recíproca.`, `${k === 1 ? '' : `${k}`}\\frac{1}{${t(Q)}} = ${kt(t(S))}`),
        ],
      };
      break;
    }
    case 'E': {
      b = {
        orig: `${k === 1 ? '' : `${k}*`}(1 - ${e(P)})*(1 + ${e(P)})/${e(Q)}`,
        origTex: `\\frac{${k === 1 ? '' : `${k}`}(1 - ${t(P)})(1 + ${t(P)})}{${t(Q)}}`,
        result: kEx(k, e(Q)),
        resultTex: kt(t(Q)),
        form: 'simplified',
        seconds: 70,
        hints: [
          r`El numerador es un producto de binomios conjugados: $(a - b)(a + b) = a^2 - b^2$.`,
          r`Después usa la identidad pitagórica $${identity}$.`,
        ],
        solution: [
          step(
            r`El numerador es una diferencia de cuadrados: $(1 - ${t(P)})(1 + ${t(P)}) = 1 - ${t(P, 2)}$.`,
            `\\frac{${kNum(`1 - ${t(P, 2)}`)}}{${t(Q)}}`,
          ),
          step(
            r`De la identidad $${identity}$ se despeja $1 - ${t(P, 2)} = ${t(Q, 2)}$.`,
            `\\frac{${kt(t(Q, 2))}}{${t(Q)}}`,
            exponentAsk(r`$${t(Q)}$ en el numerador`, 2),
          ),
          step(r`Cancela un factor $${t(Q)}$ (donde $${t(Q)} \neq 0$).`, kt(t(Q))),
        ],
      };
      break;
    }
    case 'F': {
      b = {
        orig: `${k === 1 ? '' : `${k}*`}${e(P, 2)}/(1 - ${e(P, 2)})`,
        origTex: `\\frac{${kt(t(P, 2))}}{1 - ${t(P, 2)}}`,
        result: kEx(k, e(T, 2)),
        resultTex: kt(t(T, 2)),
        form: 'simplified',
        seconds: 80,
        hints: [
          r`Cambia el denominador $1 - ${t(P, 2)}$ con la identidad pitagórica.`,
          r`Al final aparece el cociente $\frac{${t(P)}}{${t(Q)}}$ elevado al cuadrado.`,
        ],
        solution: [
          step(
            r`De $${identity}$ se despeja $1 - ${t(P, 2)} = ${t(Q, 2)}$. Sustituye en el denominador.`,
            `\\frac{${kt(t(P, 2))}}{${t(Q, 2)}}`,
            exponentAsk(r`$${t(Q)}$ en el denominador`, 2),
          ),
          step(
            r`Agrupa en una sola potencia y reconoce la identidad de cociente.`,
            `${k === 1 ? '' : `${k}`}\\left(\\frac{${t(P)}}{${t(Q)}}\\right)^{2} = ${kt(t(T, 2))}`,
          ),
        ],
      };
      break;
    }
    case 'H': {
      b = {
        orig: `${kE(`1 - ${e(Q, 2)}`)}/(1 - ${e(P, 2)})`,
        origTex: `\\frac{${kNum(`1 - ${t(Q, 2)}`)}}{1 - ${t(P, 2)}}`,
        result: kEx(k, e(T, 2)),
        resultTex: kt(t(T, 2)),
        form: 'simplified',
        seconds: 80,
        hints: [
          r`La identidad pitagórica $${identity}$ sirve para cambiar tanto el numerador como el denominador.`,
          r`Escribe el cociente de cuadrados como el cuadrado de un cociente.`,
        ],
        solution: [
          step(
            r`De $${identity}$ se obtiene $1 - ${t(Q, 2)} = ${t(P, 2)}$ y $1 - ${t(P, 2)} = ${t(Q, 2)}$. Sustituye arriba y abajo.`,
            `\\frac{${kt(t(P, 2))}}{${t(Q, 2)}}`,
            exponentAsk(r`$${t(Q)}$ en el denominador`, 2),
          ),
          step(
            r`Agrupa en una sola potencia y reconoce la identidad de cociente.`,
            `${k === 1 ? '' : `${k}`}\\left(\\frac{${t(P)}}{${t(Q)}}\\right)^{2} = ${kt(t(T, 2))}`,
          ),
        ],
      };
      break;
    }
    default: {
      // G: k·P² + k·Q² = k
      const c = rng.int(2, 9);
      const order = rng.bool();
      const first = order ? P : Q;
      const second = order ? Q : P;
      return {
        variant: 'pitagorica',
        statement: withDisplay(
          r`Simplifica la expresión hasta obtener un número.`,
          `${c}${t(first, 2)} + ${c}${t(second, 2)}`,
        ),
        answer: ans.num(c),
        oracle: { kind: 'value', expr: `${c}*${e(first, 2)} + ${c}*${e(second, 2)}`, at: { x: 0.7 } },
        seconds: 35,
        hints: [r`Saca el factor común ${c} y mira lo que queda entre paréntesis.`],
        solution: [
          step(r`Saca el factor común $${c}$.`, `${c}\\left(${t(first, 2)} + ${t(second, 2)}\\right)`, {
            prompt: r`¿Cuánto vale $${t(first, 2)} + ${t(second, 2)}$?`,
            answer: ans.num(1),
          }),
          step(r`Usa la identidad pitagórica $${t(first, 2)} + ${t(second, 2)} = 1$.`, `${c} \\cdot 1 = ${c}`),
        ],
      };
    }
  }

  return {
    variant: 'pitagorica',
    statement: withDisplay(
      r`Simplifica la expresión. Escribe el resultado como una sola función trigonométrica (con su coeficiente y su exponente, si los tiene).`,
      b.origTex,
    ),
    answer: ans.expr(b.result, { form: b.form }),
    answerLatex: b.resultTex,
    oracle: { kind: 'equiv', expr: b.orig },
    seconds: b.seconds,
    hints: b.hints,
    solution: b.solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: álgebra de fracciones con trigonometría                        */
/* -------------------------------------------------------------------------- */

function fracciones(rng: Rng, level: Level): Problem {
  const { P, Q } = pairs(rng);
  const pool = level === 2 ? ['suma-conjugados', 'cancelar-factor', 'diferencia-cuadrados', 'suma-cruzada'] : ['resta-conjugados', 'cancelar-factor', 'suma-cruzada', 'suma-conjugados'];
  const kind = rng.pick(pool);
  const U = P; // función que hace de «letra» en estas plantillas
  const V = Q; // la otra

  if (kind === 'suma-conjugados') {
    // 1/(1 − U) + 1/(1 + U) = 2/V²
    return {
      variant: 'fracciones',
      statement: withDisplay(
        r`Combina en una sola fracción y simplifica. El resultado debe quedar como una sola fracción, con el denominador sin sumas ni restas.`,
        `\\frac{1}{1 - ${t(U)}} + \\frac{1}{1 + ${t(U)}}`,
      ),
      answer: ans.expr(`2/${e(V, 2)}`, { form: 'single-fraction' }),
      answerLatex: `\\frac{2}{${t(V, 2)}}`,
      oracle: { kind: 'equiv', expr: `1/(1 - ${e(U)}) + 1/(1 + ${e(U)})` },
      seconds: 100,
      hints: [
        r`Suma las fracciones con denominador común: el denominador común es $(1 - ${t(U)})(1 + ${t(U)})$.`,
        r`El denominador es una diferencia de cuadrados; después usa $${t(P, 2)} + ${t(Q, 2)} = 1$.`,
      ],
      solution: [
        step(
          r`Usa como denominador común el producto de los dos denominadores y suma los numeradores.`,
          `\\frac{(1 + ${t(U)}) + (1 - ${t(U)})}{(1 - ${t(U)})(1 + ${t(U)})}`,
          { prompt: r`¿Cuánto vale el numerador $(1 + ${t(U)}) + (1 - ${t(U)})$?`, answer: ans.num(2) },
        ),
        step(r`En el numerador, $${t(U)}$ se cancela con $-${t(U)}$; el denominador es una diferencia de cuadrados.`, `\\frac{2}{1 - ${t(U, 2)}}`),
        step(
          r`De $${t(P, 2)} + ${t(Q, 2)} = 1$ se despeja $1 - ${t(U, 2)} = ${t(V, 2)}$.`,
          `\\frac{2}{${t(V, 2)}}`,
        ),
      ],
    };
  }

  if (kind === 'resta-conjugados') {
    // 1/(1 + U) − 1/(1 − U) = −2U / V²
    return {
      variant: 'fracciones',
      statement: withDisplay(
        r`Combina en una sola fracción y simplifica. El resultado debe quedar como una sola fracción, con el denominador sin sumas ni restas.`,
        `\\frac{1}{1 + ${t(U)}} - \\frac{1}{1 - ${t(U)}}`,
      ),
      answer: ans.expr(`-2${e(U)}/${e(V, 2)}`, { form: 'single-fraction' }),
      answerLatex: `-\\frac{2${t(U)}}{${t(V, 2)}}`,
      oracle: { kind: 'equiv', expr: `1/(1 + ${e(U)}) - 1/(1 - ${e(U)})` },
      seconds: 120,
      hints: [
        r`Usa como denominador común $(1 + ${t(U)})(1 - ${t(U)})$ y cuida el signo al restar el segundo numerador.`,
        r`El denominador es $1 - ${t(U, 2)}$, que se reemplaza con la identidad pitagórica.`,
      ],
      solution: [
        step(
          r`Usa como denominador común el producto de los dos denominadores. Al restar, el segundo numerador va entre paréntesis.`,
          `\\frac{(1 - ${t(U)}) - (1 + ${t(U)})}{(1 + ${t(U)})(1 - ${t(U)})}`,
        ),
        step(
          r`Reduce el numerador: $1 - ${t(U)} - 1 - ${t(U)}$. El denominador es una diferencia de cuadrados.`,
          `\\frac{-2${t(U)}}{1 - ${t(U, 2)}}`,
          { prompt: r`En el numerador, ¿cuál es el coeficiente de $${t(U)}$ después de reducir?`, answer: ans.num(-2) },
        ),
        step(
          r`De $${t(P, 2)} + ${t(Q, 2)} = 1$ se despeja $1 - ${t(U, 2)} = ${t(V, 2)}$.`,
          `-\\frac{2${t(U)}}{${t(V, 2)}}`,
        ),
      ],
    };
  }

  if (kind === 'suma-cruzada') {
    // U/(1 + V) + (1 + V)/U = 2/U
    return {
      variant: 'fracciones',
      statement: withDisplay(
        r`Combina en una sola fracción y simplifica. El resultado debe quedar como una sola fracción, con el denominador sin sumas ni restas.`,
        `\\frac{${t(U)}}{1 + ${t(V)}} + \\frac{1 + ${t(V)}}{${t(U)}}`,
      ),
      answer: ans.expr(`2/${e(U)}`, { form: 'single-fraction' }),
      answerLatex: `\\frac{2}{${t(U)}}`,
      oracle: { kind: 'equiv', expr: `${e(U)}/(1 + ${e(V)}) + (1 + ${e(V)})/${e(U)}` },
      seconds: 150,
      hints: [
        r`El denominador común es $(1 + ${t(V)})\,${t(U)}$. Desarrolla el cuadrado del numerador.`,
        r`Agrupa $${t(U, 2)} + ${t(V, 2)}$ y reemplázalo por $1$; luego factoriza el numerador.`,
      ],
      solution: [
        step(
          r`Usa como denominador común el producto de los dos denominadores.`,
          `\\frac{${t(U, 2)} + (1 + ${t(V)})^{2}}{${t(U)}(1 + ${t(V)})}`,
        ),
        step(
          r`Desarrolla el cuadrado y agrupa $${t(U, 2)} + ${t(V, 2)}$.`,
          `\\frac{(${t(U, 2)} + ${t(V, 2)}) + 1 + 2${t(V)}}{${t(U)}(1 + ${t(V)})}`,
          { prompt: r`¿Cuánto vale $${t(U, 2)} + ${t(V, 2)}$?`, answer: ans.num(1) },
        ),
        step(r`Reduce el numerador: $1 + 1 + 2${t(V)}$, y saca factor común $2$.`, `\\frac{2(1 + ${t(V)})}{${t(U)}(1 + ${t(V)})}`),
        step(r`Cancela el factor $1 + ${t(V)}$ (donde no vale cero).`, `\\frac{2}{${t(U)}}`),
      ],
    };
  }

  if (kind === 'diferencia-cuadrados') {
    // (1 − U²)/(1 + U) = 1 − U
    return {
      variant: 'fracciones',
      statement: withDisplay(r`Simplifica la expresión.`, `\\frac{1 - ${t(U, 2)}}{1 + ${t(U)}}`),
      answer: ans.expr(`1 - ${e(U)}`, { form: 'simplified' }),
      answerLatex: `1 - ${t(U)}`,
      oracle: { kind: 'equiv', expr: `(1 - ${e(U, 2)})/(1 + ${e(U)})` },
      seconds: 60,
      hints: [r`Factoriza el numerador como una diferencia de cuadrados.`],
      solution: [
        step(
          r`El numerador es una diferencia de cuadrados: $1 - ${t(U, 2)} = (1 - ${t(U)})(1 + ${t(U)})$.`,
          `\\frac{(1 - ${t(U)})(1 + ${t(U)})}{1 + ${t(U)}}`,
        ),
        step(r`Cancela el factor $1 + ${t(U)}$ de arriba con el de abajo (donde no vale cero).`, `1 - ${t(U)}`),
      ],
    };
  }

  // cancelar-factor: (p·u² + b·u + c)/(u + s) = p·u + q, con numerador = (p·u + q)(u + s)
  let p = 1;
  let q = 1;
  let s = 1;
  for (let i = 0; i < 100; i++) {
    p = level === 2 ? 1 : rng.int(2, 3);
    q = rng.intNZ(-4, 4);
    s = rng.intNZ(-3, 3);
    if (p * s + q !== 0 || level === 2) break;
  }
  const u: Fn = rng.pick(['sin', 'cos', 'tan'] as const);
  const a2 = p;
  const b1 = p * s + q;
  const c0 = q * s;
  const numTex = fmt.terms([[a2, t(u, 2)], [b1, t(u)], [c0, '']]);
  const numEx = ex2([[a2, e(u, 2)], [b1, e(u)], [c0, '']]);
  const denTex = fmt.terms([[1, t(u)], [s, '']]);
  const denEx = ex2([[1, e(u)], [s, '']]);
  const resTex = fmt.terms([[p, t(u)], [q, '']]);
  const resEx = ex2([[p, e(u)], [q, '']]);
  const factorTex = `(${fmt.terms([[p, t(u)], [q, '']])})(${denTex})`;
  return {
    variant: 'fracciones',
    statement: withDisplay(r`Simplifica la expresión.`, `\\frac{${numTex}}{${denTex}}`),
    answer: ans.expr(resEx, { form: 'simplified' }),
    answerLatex: resTex,
    oracle: { kind: 'equiv', expr: `(${numEx})/(${denEx})` },
    seconds: 100,
    hints: [
      r`Llama $y = ${t(u)}$: el numerador queda como un trinomio en $y$. Factorízalo.`,
      r`Uno de los factores del numerador es igual al denominador.`,
    ],
    solution: [
      step(
        r`Llama $y = ${t(u)}$. El numerador es $${fmt.terms([[a2, 'y^{2}'], [b1, 'y'], [c0, '']])}$ y el denominador es $${fmt.terms([[1, 'y'], [s, '']])}$. Factoriza el numerador: uno de sus factores es el denominador.`,
        `${numTex} = ${factorTex}`,
        { prompt: r`En el otro factor $(${p === 1 ? '' : p}y + q)$, ¿cuánto vale $q$?`, answer: ans.num(q) },
      ),
      step(
        r`Cancela el factor $${denTex}$ de arriba con el de abajo (donde no vale cero).`,
        `\\frac{${factorTex}}{${denTex}} = ${resTex}`,
      ),
    ],
  };
}

/** `ex.terms` pero para cuerpos que ya son expresiones del motor. */
function ex2(list: [number, string][]): string {
  return list
    .filter(([c]) => c !== 0)
    .map(([c, body], i) => {
      const mag = Math.abs(c);
      const core = body === '' ? `${mag}` : mag === 1 ? body : `${mag}${body}`;
      return i === 0 ? (c < 0 ? `-${core}` : core) : `${c < 0 ? '-' : '+'} ${core}`;
    })
    .join(' ');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/simplificar',

  lesson: {
    intro: r`Simplificar una expresión trigonométrica es reescribirla con menos funciones y menos operaciones, sin cambiar su valor. Las herramientas son las identidades fundamentales (recíprocas, de cociente y pitagóricas) y el álgebra de siempre: factorizar, sumar fracciones y cancelar. Si no sabes por dónde empezar, pasa todo a seno y coseno y trabaja con ellos como si fueran letras.`,

    visual: {
      text: r`En el triángulo de la primera figura, la hipotenusa \azul{vale 1}, el cateto \naranja{horizontal} es $\cos\theta$ y el cateto \verde{vertical} es $\sen\theta$. Por Pitágoras, los cuadrados de los catetos suman el cuadrado de la hipotenusa:

$$\verde{\sen^{2}\theta} + \naranja{\cos^{2}\theta} = \azul{1}$$

De esa igualdad salen las otras pitagóricas al dividir entre $\cos^2$ o entre $\sen^2$. En la segunda figura, la curva \azul{azul} es $\tan x\cos x$ y la \rojo{roja} punteada es $\sen x$: son la misma curva, salvo los huecos donde $\tan x$ no existe. Eso es simplificar: otra forma de escribir lo mismo.`,
      figures: [
        {
          figure: graph({
            x: [-0.2, 1.3],
            y: [-0.2, 1.2],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 1.5708], color: 'gris' }],
            segments: [
              { from: [0, 0], to: ['cos(0.9)', 0], color: 'naranja', label: r`\cos\theta` },
              { from: ['cos(0.9)', 0], to: ['cos(0.9)', 'sin(0.9)'], color: 'verde', label: r`\sen\theta` },
              { from: [0, 0], to: ['cos(0.9)', 'sin(0.9)'], color: 'azul', label: r`1` },
            ],
            points: [{ x: 'cos(0.9)', y: 'sin(0.9)', color: 'rojo' }],
            alt: `Cuarto de círculo unitario con un triángulo rectángulo: la hipotenusa azul de longitud uno, el cateto horizontal naranja que mide coseno de theta y el cateto vertical verde que mide seno de theta.`,
          }),
          caption: r`Pitágoras en el círculo unitario: $\verde{\sen^2\theta} + \naranja{\cos^2\theta} = \azul{1}$.`,
        },
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-1.6, 1.6],
            piTicks: true,
            fns: [
              { expr: 'tan(x)*cos(x)', color: 'azul' },
              { expr: 'sin(x)', color: 'rojo', dashed: true },
            ],
            points: [
              { x: 'pi/2', y: 1, open: true, color: 'azul' },
              { x: '-pi/2', y: -1, open: true, color: 'azul' },
            ],
            alt: `Dos curvas que coinciden: la gráfica de tangente de x por coseno de x y la gráfica de seno de x, con huecos en menos pi medios y pi medios para la primera.`,
          }),
          caption: r`\azul{$\tan x\cos x$} y \rojo{$\sen x$} dan la misma gráfica; solo cambia que la primera no existe en $x = \pm\frac{\pi}{2}$.`,
        },
        {
          figure: table({
            headers: [r`Tipo`, r`Identidades`],
            rows: [
              [r`Recíprocas`, r`$\csc x = \frac{1}{\sen x}$, $\sec x = \frac{1}{\cos x}$, $\cot x = \frac{1}{\tan x}$`],
              [r`Cociente`, r`$\tan x = \frac{\sen x}{\cos x}$, $\cot x = \frac{\cos x}{\sen x}$`],
              [r`Pitagóricas`, r`$\sen^2 x + \cos^2 x = 1$, $1 + \tan^2 x = \sec^2 x$, $1 + \cot^2 x = \csc^2 x$`],
            ],
            alt: `Tabla con las identidades recíprocas, de cociente y pitagóricas.`,
          }),
          caption: r`Las tres familias de identidades que usarás para simplificar.`,
        },
      ],
    },

    auditory: {
      script:
        'Simplificar una expresión trigonométrica es como ordenar un cuarto: todo lo que tenías sigue ahí, pero ahora cabe en menos espacio. ' +
        'Tienes tres herramientas. Primera: las identidades recíprocas. La secante es uno entre el coseno, y la cosecante es uno entre el seno. ' +
        'Segunda: las de cociente. La tangente es el seno entre el coseno, y la cotangente es el coseno entre el seno. ' +
        'Tercera: las pitagóricas. Seno al cuadrado más coseno al cuadrado siempre da uno. Y de ahí salen las otras dos: uno más tangente al cuadrado es secante al cuadrado, y uno más cotangente al cuadrado es cosecante al cuadrado. ' +
        'Cuando no sepas por dónde empezar, convierte todo a seno y coseno. Después multiplica las fracciones y cancela lo que se repita arriba y abajo. ' +
        'Si hay sumas de fracciones, busca un denominador común. Y si ves un uno menos coseno al cuadrado, piensa enseguida en seno al cuadrado.',
      mnemonic: 'Si dudas, todo a seno y coseno; después, álgebra de fracciones.',
      selfTalk: '¿Cómo le explicarías a alguien por qué uno menos coseno al cuadrado se puede cambiar por seno al cuadrado?',
    },

    reading: {
      text: r`**Definición.** Simplificar una expresión trigonométrica es encontrar otra expresión equivalente, con menos operaciones o menos funciones distintas, válida en todos los valores donde la original está definida.

**Identidades que se usan.**

- Recíprocas: $\csc x = \frac{1}{\sen x}$, $\sec x = \frac{1}{\cos x}$, $\cot x = \frac{1}{\tan x}$.
- De cociente: $\tan x = \frac{\sen x}{\cos x}$, $\cot x = \frac{\cos x}{\sen x}$.
- Pitagóricas: $\sen^2 x + \cos^2 x = 1$, $1 + \tan^2 x = \sec^2 x$, $1 + \cot^2 x = \csc^2 x$.

**Procedimiento.**

1. Busca una identidad pitagórica: $1 - \cos^2 x$ se reemplaza por $\sen^2 x$, y $\sec^2 x - 1$ por $\tan^2 x$.
2. Si no hay una identidad evidente, escribe todo en términos de $\sen x$ y $\cos x$.
3. Aplica álgebra: suma fracciones con denominador común, factoriza (diferencia de cuadrados, factor común) y cancela factores iguales.
4. Reconoce el resultado y escríbelo con una sola función cuando sea posible.

**Notas.**

- Solo se cancelan **factores**, nunca términos de una suma: $\frac{\sen x + \cos x}{\cos x} \neq \sen x + 1$.
- Cada cancelación supone que el factor no vale cero; la expresión simplificada puede estar definida en puntos donde la original no lo está.
- $\sen^2 x$ significa $(\sen x)^2$.`,
      terms: [
        { term: 'Identidad', def: r`Igualdad que se cumple para todos los valores de la variable donde ambos lados están definidos.` },
        { term: 'Identidad pitagórica', def: r`Cualquiera de $\sen^2 x + \cos^2 x = 1$, $1 + \tan^2 x = \sec^2 x$ y $1 + \cot^2 x = \csc^2 x$.` },
        { term: 'Expresión equivalente', def: r`Expresión que vale lo mismo que la original en todos los puntos donde ambas están definidas.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ y observa tres curvas: $\sen^2(x + a)$ en \verde{verde}, $\cos^2(x + a)$ en \naranja{naranja} y su suma en \azul{azul}. **Predice** antes de mover: ¿qué forma tendrá la suma? Luego recorre todo el deslizador y comprueba tu predicción. Después contesta: ¿qué pasa con la suma cuando cambias $a$? ¿Por qué las lecturas de abajo suman siempre lo mismo? Por último, escribe a mano una expresión que simplifique a $1$ usando esta identidad, por ejemplo $5\sen^2 x + 5\cos^2 x$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 0.25, value: 0 }],
        graph: graph({
          x: [-6.6, 6.6],
          y: [-0.3, 1.5],
          piTicks: true,
          fns: [
            { expr: 'sin(x + a)^2', color: 'verde' },
            { expr: 'cos(x + a)^2', color: 'naranja' },
            { expr: 'sin(x + a)^2 + cos(x + a)^2', color: 'azul' },
          ],
          alt: `Tres curvas: seno cuadrado y coseno cuadrado desplazados a unidades, y su suma, que es la recta horizontal y igual a uno.`,
        }),
        readouts: [
          { label: r`$\sen^2 a$`, expr: 'sin(a)^2', decimals: 3 },
          { label: r`$\cos^2 a$`, expr: 'cos(a)^2', decimals: 3 },
          { label: r`$\sen^2 a + \cos^2 a$`, expr: 'sin(a)^2 + cos(a)^2', decimals: 3 },
        ],
        prompt: r`Mueve $a$: las curvas \verde{verde} y \naranja{naranja} se desplazan, pero la suma \azul{azul} no se mueve.`,
      },
    },

    formulas: [
      r`\sen^2 x + \cos^2 x = 1`,
      r`1 + \tan^2 x = \sec^2 x`,
      r`1 + \cot^2 x = \csc^2 x`,
      r`\tan x = \frac{\sen x}{\cos x}, \quad \cot x = \frac{\cos x}{\sen x}`,
      r`\sec x = \frac{1}{\cos x}, \quad \csc x = \frac{1}{\sen x}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{\sen x + \cos x}{\cos x} = \sen x + 1$`,
        right: r`$\frac{\sen x + \cos x}{\cos x} = \tan x + 1$`,
        why: r`Se canceló $\cos x$ solo en un término. Un denominador divide a toda la suma: separa en dos fracciones, $\frac{\sen x}{\cos x} + \frac{\cos x}{\cos x}$, y cancela solo factores.`,
      },
      {
        wrong: r`$1 - \cos^2 x = \sen x$`,
        right: r`$1 - \cos^2 x = \sen^2 x$`,
        why: r`De $\sen^2 x + \cos^2 x = 1$ se despeja el cuadrado completo. Al sustituir, conserva el exponente 2.`,
      },
      {
        wrong: r`$\frac{1}{\sen x + \cos x} = \csc x + \sec x$`,
        right: r`$\frac{1}{\sen x + \cos x}$ no se puede separar así`,
        why: r`El recíproco de una suma no es la suma de los recíprocos. Las identidades recíprocas se aplican a una función, no a una suma de funciones.`,
      },
    ],

    realWorld: r`En cálculo, casi toda derivada o integral con funciones trigonométricas se prepara simplificando primero con estas identidades; y en física sirven para reconocer que dos fórmulas distintas describen la misma onda.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['convertir-seno-coseno', 'pitagorica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'pitagorica':
        return pitagorica(rng, level);
      case 'fracciones':
        return fracciones(rng, level === 1 ? 2 : level);
      default:
        return convertir(rng, level);
    }
  },
});
