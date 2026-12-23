/**
 * Exponente cero y exponentes negativos: evaluar potencias numéricas y simplificar expresiones
 * algebraicas escribiendo el resultado solo con exponentes positivos.
 */
import { defineTopic, r, ans, step, fmt, table, graph, Frac, lcm, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  fac,
  term,
  evalRatio,
  norm,
  powTerm,
  ratioExpr,
  ratioTex,
  termExpr,
  termTex,
  randomRatio,
  combineSteps,
  powerStep,
  monomialAnswer,
  VAR_LETTERS,
  type Factor,
  type RatioCfg,
  type Term,
} from './_exponentes-a';

const VARIANTS = ['numerico', 'reescribir', 'simplificar', 'exponente-equivalente'] as const;
type Variant = (typeof VARIANTS)[number];

const ASSUME = r`Supón que las variables son distintas de cero.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: valor numérico                                                 */
/* -------------------------------------------------------------------------- */

interface Pw {
  tex: string;
  ex: string;
  val: Frac;
}

/** Potencia numérica `base^e` con su LaTeX, su sintaxis del motor y su valor. */
function pw(base: Frac, e: number): Pw {
  const btex = base.isInt() ? (base.n < 0 ? `(${base.n})` : `${base.n}`) : `\\left(${base.toLatex()}\\right)`;
  const bex = base.isInt() && base.n >= 0 ? `${base.n}` : `(${base.toExpr()})`;
  return { tex: `${btex}^{${e}}`, ex: `${bex}^(${e})`, val: base.pow(e) };
}

const F = (n: number, d = 1): Frac => Frac.of(n, d);

const pv = (v: string, n: number): string => (n === 1 ? v : `${v}^{${n}}`);

/** `b^{n}` sin escribir el exponente 1. */
const pp = (b: number, n: number): string => (n === 1 ? `${b}` : `${b}^{${n}}`);

function numerico(rng: Rng, level: Level): Problem {
  const kinds =
    level === 1 ? ['neg', 'neg', 'neg', 'zero'] : level === 2 ? ['negneg', 'fracbase', 'recip', 'mezcla'] : ['suma', 'cociente', 'inverso-suma'];
  const kind = rng.pick(kinds);
  let tex = '';
  let ex = '';
  let val = F(1);
  let steps: SolutionStep[] = [];
  let hints: string[] = [];
  let seconds = 40;

  switch (kind) {
    case 'zero': {
      const b = rng.intNZ(-99, 99, [1, -1]);
      const p = pw(F(b), 0);
      tex = p.tex;
      ex = p.ex;
      val = p.val;
      hints = [r`Recuerda qué vale cualquier número distinto de cero elevado a la $0$.`];
      steps = [
        step(r`La base es $${b}$, que es distinta de cero. Para toda base distinta de cero, el exponente $0$ da $1$: $a^{0} = 1$.`),
        step(r`Aplica la regla. No importa qué tan grande o negativa sea la base.`, r`${p.tex} = 1`),
      ];
      break;
    }
    case 'neg': {
      const b = rng.pick([2, 3, 4, 5, 10]);
      const n = b === 10 ? rng.int(1, 3) : b === 2 ? rng.int(2, 5) : rng.int(1, 3);
      const p = pw(F(b), -n);
      tex = p.tex;
      ex = p.ex;
      val = p.val;
      hints = [r`Un exponente negativo indica el inverso: $a^{-n} = \frac{1}{a^{n}}$.`, r`Calcula primero la potencia con el exponente ya positivo.`];
      const bn = b ** n;
      steps =
        n === 1
          ? [
              step(r`Un exponente negativo no vuelve negativo el número: indica el **inverso**. Escribe la potencia con exponente positivo en el denominador.`, r`${b}^{-1} = \frac{1}{${b}}`),
              step(r`El resultado es el inverso de $${b}$: el $1$ dividido entre $${b}$.`, r`${b}^{-1} = \frac{1}{${b}}`),
            ]
          : [
              step(r`Un exponente negativo no vuelve negativo el número: indica el **inverso**. Escribe la potencia con exponente positivo en el denominador.`, r`${b}^{-${n}} = \frac{1}{${pp(b, n)}}`),
              step(r`Calcula la potencia del denominador.`, r`${pp(b, n)} = ${bn}`, { prompt: r`¿Cuánto vale $${pp(b, n)}$?`, answer: ans.num(bn) }),
              step(r`Escribe el resultado.`, r`${b}^{-${n}} = \frac{1}{${bn}}`),
            ];
      seconds = 35;
      break;
    }
    case 'negneg': {
      const b = rng.pick([2, 3, 4, 5]);
      const n = b === 2 ? rng.int(2, 4) : rng.int(2, 3);
      const base = F(-b);
      const p = pw(base, -n);
      tex = p.tex;
      ex = p.ex;
      val = p.val;
      const bn = (-b) ** n;
      hints = [r`Pasa la potencia al denominador con exponente positivo: $a^{-n} = \frac{1}{a^{n}}$. La base negativa se queda entre paréntesis.`, r`Una base negativa elevada a un exponente par da positivo; a uno impar, negativo.`];
      steps = [
        step(r`Un exponente negativo indica el inverso. La base completa, $${-b}$ con su signo, pasa al denominador con exponente positivo.`, r`(${-b})^{-${n}} = \frac{1}{(${-b})^{${n}}}`),
        step(r`Calcula la potencia. ${n % 2 === 0 ? 'Con exponente par el resultado es positivo.' : 'Con exponente impar el resultado es negativo.'}`, r`(${-b})^{${n}} = ${bn}`, { prompt: r`¿Cuánto vale $(${-b})^{${n}}$?`, answer: ans.num(bn) }),
        step(r`Escribe el resultado como fracción.`, r`\frac{1}{${bn}} = ${fmt.frac(1, bn)}`),
      ];
      seconds = 50;
      break;
    }
    case 'fracbase': {
      let a = 2;
      let b = 3;
      for (let i = 0; i < 50; i++) {
        a = rng.int(2, 5);
        b = rng.int(2, 5);
        if (a !== b && gcd(a, b) === 1) break;
      }
      const n = rng.int(1, 3);
      const p = pw(F(a, b), -n);
      tex = p.tex;
      ex = p.ex;
      val = p.val;
      hints = [r`Una fracción con exponente negativo se invierte y el exponente pasa a positivo: $\left(\frac{a}{b}\right)^{-n} = \left(\frac{b}{a}\right)^{n}$.`];
      steps = [
        step(r`Un exponente negativo sobre una fracción invierte la fracción: el numerador y el denominador se intercambian y el exponente queda positivo.`, r`\left(\frac{${a}}{${b}}\right)^{-${n}} = ${n === 1 ? r`\frac{${b}}{${a}}` : r`\left(\frac{${b}}{${a}}\right)^{${n}}`}`),
        ...(n === 1
          ? [step(r`Ese es el resultado: una fracción irreducible, porque $${a}$ y $${b}$ no tienen factores comunes.`, r`\frac{${b}}{${a}}`)]
          : [
              step(r`Eleva el numerador y el denominador al exponente.`, r`\frac{${pp(b, n)}}{${pp(a, n)}}`, { prompt: r`¿Cuánto vale $${pp(b, n)}$?`, answer: ans.num(b ** n) }),
              step(r`Calcula.`, r`\frac{${b ** n}}{${a ** n}}`),
            ]),
      ];
      seconds = 55;
      break;
    }
    case 'recip': {
      const b = rng.pick([2, 3, 4, 5]);
      const n = b === 2 ? rng.int(2, 4) : rng.int(2, 3);
      const k = rng.bool(0.5) ? 1 : rng.int(2, 6);
      const p = pw(F(b), -n);
      tex = k === 1 ? r`\frac{1}{${p.tex}}` : r`\frac{${k}}{${p.tex}}`;
      ex = `${k}/${p.ex}`;
      val = F(k * b ** n);
      hints = [r`Una potencia con exponente negativo en el denominador «sube» al numerador con exponente positivo: $\frac{1}{a^{-n}} = a^{n}$.`];
      steps = [
        step(r`El factor $${b}^{-${n}}$ está en el denominador con exponente negativo: al pasar al numerador su exponente se vuelve positivo.`, k === 1 ? r`\frac{1}{${b}^{-${n}}} = ${pp(b, n)}` : r`\frac{${k}}{${b}^{-${n}}} = ${k} \cdot ${pp(b, n)}`),
        step(r`Calcula la potencia.`, r`${pp(b, n)} = ${b ** n}`, { prompt: r`¿Cuánto vale $${pp(b, n)}$?`, answer: ans.num(b ** n) }),
        ...(k === 1 ? [] : [step(r`Multiplica.`, r`${k} \cdot ${b ** n} = ${k * b ** n}`)]),
      ];
      if (k === 1) steps.push(step(r`El resultado es la potencia ya calculada.`, r`\frac{1}{${b}^{-${n}}} = ${b ** n}`));
      seconds = 45;
      break;
    }
    case 'mezcla': {
      const b = rng.intNZ(-9, 9, [1, -1]);
      const c = rng.pick([2, 3, 4, 5]);
      const n = rng.int(2, 3);
      const p0 = pw(F(b), 0);
      const p1 = pw(F(c), -n);
      const plus = rng.bool(0.6);
      tex = r`${p0.tex} ${plus ? '+' : '-'} ${p1.tex}`;
      ex = `${p0.ex} ${plus ? '+' : '-'} ${p1.ex}`;
      val = plus ? p0.val.add(p1.val) : p0.val.sub(p1.val);
      hints = [r`Evalúa cada potencia por separado: $a^{0} = 1$ y $a^{-n} = \frac{1}{a^{n}}$.`, r`Después suma o resta las fracciones con denominador común.`];
      const d = c ** n;
      steps = [
        step(r`Evalúa cada potencia por separado. Con exponente $0$ da $1$; con exponente negativo, el inverso.`, r`${p0.tex} = 1, \qquad ${c}^{-${n}} = \frac{1}{${d}}`, { prompt: r`¿Cuánto vale $${pp(c, n)}$?`, answer: ans.num(d) }),
        step(r`Sustituye y efectúa la ${plus ? 'suma' : 'resta'} con denominador común $${d}$.`, plus ? r`1 + \frac{1}{${d}} = \frac{${d}}{${d}} + \frac{1}{${d}} = \frac{${d + 1}}{${d}}` : r`1 - \frac{1}{${d}} = \frac{${d}}{${d}} - \frac{1}{${d}} = \frac{${d - 1}}{${d}}`),
      ];
      seconds = 70;
      break;
    }
    case 'suma': {
      let a = 2;
      let b = 3;
      for (let i = 0; i < 50; i++) {
        [a, b] = rng.distinctInts(2, 2, 6) as [number, number];
        if (a !== b) break;
      }
      const e1 = rng.int(1, 2);
      const e2 = e1 === 1 ? 2 : rng.int(1, 2);
      const p1 = pw(F(a), -e1);
      const p2 = pw(F(b), -e2);
      const plus = rng.bool(0.65);
      tex = r`${p1.tex} ${plus ? '+' : '-'} ${p2.tex}`;
      ex = `${p1.ex} ${plus ? '+' : '-'} ${p2.ex}`;
      val = plus ? p1.val.add(p2.val) : p1.val.sub(p2.val);
      const d1 = a ** e1;
      const d2 = b ** e2;
      const L = lcm(d1, d2);
      const n1 = L / d1;
      const n2 = L / d2;
      const total = plus ? n1 + n2 : n1 - n2;
      hints = [r`Reescribe cada potencia con exponente positivo en el denominador.`, r`Para sumar o restar fracciones necesitas un denominador común.`];
      steps = [
        step(r`Reescribe cada potencia con exponente positivo: $a^{-n} = \frac{1}{a^{n}}$.`, r`${p1.tex} ${plus ? '+' : '-'} ${p2.tex} = \frac{1}{${d1}} ${plus ? '+' : '-'} \frac{1}{${d2}}`, e1 === 2 ? { prompt: r`¿Cuánto vale $${a}^{2}$?`, answer: ans.num(d1) } : { prompt: r`¿Cuánto vale $${b}^{2}$?`, answer: ans.num(d2) }),
        step(r`Busca el denominador común: el mínimo común múltiplo de $${d1}$ y $${d2}$ es $${L}$. Convierte cada fracción.`, r`\frac{${n1}}{${L}} ${plus ? '+' : '-'} \frac{${n2}}{${L}} = \frac{${total}}{${L}}`, { prompt: r`¿Cuál es el mínimo común múltiplo de $${d1}$ y $${d2}$?`, answer: ans.num(L) }),
        step(r`Simplifica la fracción si se puede.`, r`\frac{${total}}{${L}} = ${fmt.num(val)}`),
      ];
      seconds = 90;
      break;
    }
    case 'cociente': {
      const [a, b] = rng.distinctInts(2, 2, 5) as [number, number];
      const e1 = rng.int(1, 3);
      const e2 = rng.int(2, 3);
      const p1 = pw(F(a), -e1);
      const p2 = pw(F(b), -e2);
      tex = r`\frac{${p1.tex}}{${p2.tex}}`;
      ex = `${p1.ex}/${p2.ex}`;
      val = p1.val.div(p2.val);
      hints = [r`Un factor con exponente negativo cambia de lado de la barra de fracción y su exponente se vuelve positivo.`];
      steps = [
        step(r`Cada factor con exponente negativo cambia de lado de la barra y su exponente queda positivo: el de arriba baja y el de abajo sube.`, r`\frac{${a}^{-${e1}}}{${b}^{-${e2}}} = \frac{${pp(b, e2)}}{${pp(a, e1)}}`),
        step(r`Calcula las potencias.`, r`\frac{${b ** e2}}{${a ** e1}}`, { prompt: r`¿Cuánto vale $${pp(b, e2)}$?`, answer: ans.num(b ** e2) }),
        step(r`Simplifica la fracción.`, r`\frac{${b ** e2}}{${a ** e1}} = ${fmt.num(val)}`),
      ];
      seconds = 75;
      break;
    }
    default: {
      let a = 2;
      let b = 3;
      for (let i = 0; i < 50; i++) {
        [a, b] = rng.distinctInts(2, 2, 6) as [number, number];
        if (a !== b) break;
      }
      const p1 = pw(F(a), -1);
      const p2 = pw(F(b), -1);
      tex = r`\left(${p1.tex} + ${p2.tex}\right)^{-1}`;
      ex = `(${p1.ex} + ${p2.ex})^(-1)`;
      const inner = p1.val.add(p2.val);
      val = inner.inv();
      hints = [r`Resuelve primero el paréntesis: escribe cada potencia como fracción y súmalas.`, r`Un exponente $-1$ sobre un número es su inverso (se «voltea» la fracción).`];
      steps = [
        step(r`Primero el paréntesis. Escribe cada potencia con exponente positivo y suma las fracciones.`, r`${a}^{-1} + ${b}^{-1} = \frac{1}{${a}} + \frac{1}{${b}} = \frac{${b}}{${a * b}} + \frac{${a}}{${a * b}} = ${fmt.num(inner)}`, { prompt: r`¿Cuánto vale $\frac{1}{${a}} + \frac{1}{${b}}$?`, answer: ans.frac(inner) }),
        step(r`El exponente $-1$ de afuera pide el inverso del resultado: se intercambian numerador y denominador.`, r`\left(${fmt.num(inner)}\right)^{-1} = ${fmt.num(val)}`),
      ];
      seconds = 100;
    }
  }

  return {
    variant: 'numerico',
    statement: r`Calcula el valor de la expresión. Escribe la respuesta como entero o como fracción irreducible. $$${tex}$$`,
    answer: ans.frac(val),
    oracle: { kind: 'value', expr: ex },
    solution: steps,
    hints,
    seconds,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reescribir con exponentes positivos                            */
/* -------------------------------------------------------------------------- */

function reescribir(rng: Rng, level: Level): Problem {
  const letters = rng.pickN(VAR_LETTERS, 4);
  let N: Term = term(1);
  let D: Term | null = null;

  const coefPair = (): [number, number] => {
    for (let i = 0; i < 60; i++) {
      const a = rng.int(1, 6);
      const b = rng.int(2, 7);
      if (gcd(a, b) === 1 && a !== b) return [a, b];
    }
    return [1, 2];
  };

  if (level === 1) {
    const k = rng.int(1, 6);
    if (rng.bool(0.5)) N = term(1, { [letters[0]!]: -k });
    else {
      N = term(1);
      D = term(1, { [letters[0]!]: -k });
    }
  } else if (level === 2) {
    if (rng.bool(0.5)) {
      // monomio con coeficiente: 5a^{-3}b^{2}
      N = term(rng.int(2, 9) * (rng.bool(0.2) ? -1 : 1), { [letters[0]!]: -rng.int(1, 5), [letters[1]!]: rng.int(1, 5) });
    } else {
      const [a, b] = coefPair();
      const useCoef = rng.bool(0.5);
      N = term(useCoef ? a : 1, { [letters[0]!]: rng.int(1, 5) * (rng.bool(0.6) ? -1 : 1) });
      D = term(useCoef ? b : 1, { [letters[1]!]: -rng.int(1, 5) });
    }
  } else {
    const [a, b] = coefPair();
    const nE: Record<string, number> = { [letters[0]!]: -rng.int(1, 5), [letters[1]!]: rng.int(1, 4) };
    const dE: Record<string, number> = { [letters[2]!]: -rng.int(1, 5) };
    // Con probabilidad 0.3 aparece un factor con exponente 0 arriba; si no, a veces una segunda letra abajo.
    if (rng.bool(0.3)) nE[letters[3]!] = 0;
    else if (rng.bool(0.5)) dE[letters[3]!] = rng.int(1, 4);
    N = term(rng.bool(0.8) ? a : 1, nE);
    D = term(rng.bool(0.8) ? b : 1, dE);
  }

  const numer = [fac(N)];
  const denom = D ? [fac(D)] : [];
  const res = norm(evalRatio(numer, denom));
  const orig = ratioExpr(numer, denom, 'raw');
  const zeroVars = Object.keys(N.e).filter((v) => N.e[v] === 0).concat(D ? Object.keys(D.e).filter((v) => D!.e[v] === 0) : []);

  // Filas de la explicación: una por cada factor que cambia.
  const rows: string[] = [];
  const first: { v: string; k: number }[] = [];
  for (const v of Object.keys(N.e).sort()) {
    const k = N.e[v]!;
    if (k < 0) {
      rows.push(r`${v}^{${k}} = \frac{1}{${pv(v, -k)}}`);
      first.push({ v, k: -k });
    } else if (k === 0) rows.push(r`${v}^{0} = 1`);
  }
  if (D)
    for (const v of Object.keys(D.e).sort()) {
      const k = D.e[v]!;
      if (k < 0) {
        rows.push(r`\frac{1}{${v}^{${k}}} = ${pv(v, -k)}`);
        first.push({ v, k: -k });
      } else if (k === 0) rows.push(r`${v}^{0} = 1`);
    }
  const hasCoef = !N.c.equals(1) || (D !== null && !D.c.equals(1));

  const text = [
    r`Un factor con exponente negativo **cambia de lado** de la barra de fracción y su exponente se vuelve positivo: $a^{-n} = \frac{1}{a^{n}}$ y $\frac{1}{a^{-n}} = a^{n}$.`,
    zeroVars.length ? r`Todo factor distinto de cero elevado a la $0$ vale $1$ y desaparece.` : '',
    hasCoef ? r`Los coeficientes numéricos no tienen exponente negativo, así que se quedan donde están.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const steps = [
    step(text, rows.join(r`, \qquad `), { prompt: r`¿Con qué exponente positivo queda $${first[0]!.v}$ al cambiar de lado?`, answer: ans.num(first[0]!.k) }),
    step(r`Reúne todo: arriba lo que quedó arriba (o subió) y abajo lo que quedó abajo (o bajó).`, termTex(res, 'pos')),
  ];

  const hints = [
    r`Un exponente negativo indica que el factor está «en el piso equivocado»: pásalo al otro lado de la barra y cambia el signo de su exponente.`,
  ];
  if (hasCoef) hints.push(r`Los números (coeficientes) no se mueven: solo se mueven los factores que tienen exponente negativo.`);

  return {
    variant: 'reescribir',
    statement: r`Reescribe la expresión usando solo exponentes positivos. ${ASSUME} $$${ratioTex(numer, denom, 'raw')}$$`,
    answer: ans.expr(termExpr(res, 'pos'), { form: 'positive-exponents' }),
    oracle: { kind: 'equiv', expr: orig },
    solution: steps,
    hints,
    seconds: level === 1 ? 35 : level === 2 ? 60 : 90,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: simplificar combinando leyes                                   */
/* -------------------------------------------------------------------------- */

function simplificar(rng: Rng, level: Level): Problem {
  // Caso especial (nivel 1-2): cociente con más exponente abajo, sin exponentes negativos escritos.
  if (level <= 2 && rng.bool(level === 1 ? 0.45 : 0.25)) {
    const cfg: RatioCfg = {
      numer: 1,
      denom: 1,
      nVars: level === 1 ? 1 : 2,
      maxVarsPerTerm: level === 1 ? 1 : 2,
      maxExp: 8,
      coefMax: 12,
      coefChance: level === 1 ? 0 : 0.7,
      negChance: 0.2,
      coefMode: 'any',
      positiveNet: false,
    };
    for (let i = 0; i < 100; i++) {
      const rt = randomRatio(rng, cfg);
      const res = norm(rt.result);
      const vars = Object.keys(res.e);
      if (!vars.some((v) => res.e[v]! < 0)) continue;
      const orig = ratioExpr(rt.numer, rt.denom, 'raw');
      const { answer, oracle } = monomialAnswer(res, orig);
      const steps = combineSteps(rt.numer.map((f) => f.t), rt.denom.map((f) => f.t), true);
      return {
        variant: 'simplificar',
        statement: r`Simplifica la expresión. ${ASSUME} $$${ratioTex(rt.numer, rt.denom, 'raw')}$$ Escribe el resultado como una sola fracción con exponentes positivos: da el coeficiente numérico (entero o fracción irreducible) y el exponente de cada variable, según esté arriba o abajo.`,
        answer,
        answerLatex: termTex(res, 'pos'),
        oracle,
        solution: steps,
        hints: [
          r`En un cociente de la misma base se restan los exponentes (arriba menos abajo). Si el resultado es negativo, el factor queda en el denominador.`,
          r`Simplifica también la fracción formada por los coeficientes.`,
        ],
        seconds: level === 1 ? 50 : 80,
      };
    }
  }

  let cfg: RatioCfg;
  if (level === 1) {
    cfg = { numer: 2, denom: 0, nVars: 1, maxVarsPerTerm: 1, maxExp: 6, signed: true, coefMax: 6, coefChance: 0.3, negChance: 0, coefMode: 'int', positiveNet: false, needNeg: true };
  } else if (level === 2) {
    const q = rng.bool(0.5);
    cfg = { numer: q ? 1 : 2, denom: q ? 1 : 0, nVars: 2, maxVarsPerTerm: 2, maxExp: 5, signed: true, coefMax: 8, coefChance: 0.7, negChance: 0.2, coefMode: 'any', positiveNet: false, allowZero: true, needNeg: true };
  } else {
    cfg = { numer: 2, denom: 1, nVars: 2, maxVarsPerTerm: 2, maxExp: 4, signed: true, powers: [1, 2, 3, -1, -2], coefMax: 5, coefChance: 0.6, negChance: 0.2, coefMode: 'any', positiveNet: false, allowZero: true, needNeg: true };
  }
  const rt = randomRatio(rng, cfg);
  const { numer, denom } = rt;
  const res = norm(rt.result);
  const net = rt.result;
  const needsRewrite = Object.values(net.e).some((k) => k <= 0);
  const raised = [...numer.map((f) => ({ f, side: 'num' as const })), ...denom.map((f) => ({ f, side: 'den' as const }))];
  const pre: SolutionStep[] = raised.some((x) => x.f.n !== 1) ? [powerStep(raised.map((x) => ({ ...x, f: x.f })))] : [];
  const nT = numer.map((f) => powTerm(f.t, f.n));
  const dT = denom.map((f) => powTerm(f.t, f.n));
  const steps = [...pre, ...combineSteps(nT, dT, needsRewrite)];
  const hasQ = denom.length > 0;
  const hints: string[] = [];
  if (pre.length) hints.push(r`Resuelve primero las potencias de afuera: el exponente de afuera multiplica a cada exponente de adentro (y eleva el coeficiente).`);
  hints.push(hasQ ? r`Suma los exponentes de la misma letra en el numerador, réstale los del denominador, y al final reescribe lo negativo con exponentes positivos.` : r`Suma los exponentes de cada letra y al final reescribe lo negativo con exponentes positivos.`);
  if (Object.values(net.e).some((k) => k === 0)) hints.push(r`Si una letra queda con exponente $0$, vale $1$ y ya no aparece en el resultado.`);
  return {
    variant: 'simplificar',
    statement: r`Simplifica la expresión y escribe el resultado solo con exponentes positivos. ${ASSUME} $$${ratioTex(numer, denom, 'raw')}$$`,
    answer: ans.expr(termExpr(res, 'pos'), { form: 'positive-exponents' }),
    oracle: { kind: 'equiv', expr: ratioExpr(numer, denom, 'raw') },
    solution: steps,
    hints,
    seconds: level === 1 ? 50 : level === 2 ? 90 : 140,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: exponente equivalente                                          */
/* -------------------------------------------------------------------------- */

function exponenteEquivalente(rng: Rng, level: Level): Problem {
  const base = rng.pick(['x', 'a', 'b', 'p', 't', 'y', 'z'] as const);
  const u = rng.pick(['n', 'k'] as const);
  const P = (e: number | string): string => (e === 1 ? base : `${base}^{${e}}`);
  const kinds =
    level === 1 ? ['inv', 'inv-neg', 'cociente-menor'] : level === 2 ? ['cociente-menor', 'prod-neg', 'pot-neg', 'inv-neg'] : ['cociente-neg', 'pot-neg-ext', 'prodquot-neg'];
  const kind = rng.pick(kinds);

  let lhs = '';
  let lhsEx = '';
  let R = 0;
  let answer = 0;
  let steps: SolutionStep[] = [];
  const three = (law: string, lawMath: string, eqMath: string, askQ: string, askA: number, solveText: string, solveMath: string): SolutionStep[] => [
    step(law, lawMath),
    step(r`Si dos potencias de la misma base son iguales, sus exponentes son iguales. Plantea la ecuación.`, eqMath, { prompt: askQ, answer: ans.num(askA) }),
    step(solveText, solveMath),
  ];

  for (let i = 0; i < 300; i++) {
    switch (kind) {
      case 'inv': {
        const k = rng.int(2, 8);
        answer = -k;
        R = -k;
        lhs = r`\frac{1}{${P(k)}}`;
        lhsEx = `1/2^${k}`;
        steps = [
          step(r`Un exponente negativo indica el inverso: $a^{-n} = \frac{1}{a^{n}}$. Lee esa igualdad de derecha a izquierda.`, r`\frac{1}{${P(k)}} = ${P(`-${k}`)}`),
          step(r`Compara con $${P(u)}$: el exponente es $${-k}$.`, r`${u} = ${-k}`),
        ];
        break;
      }
      case 'inv-neg': {
        const k = rng.int(2, 8);
        answer = k;
        R = k;
        lhs = r`\frac{1}{${P(`-${k}`)}}`;
        lhsEx = `1/2^(-${k})`;
        steps = [
          step(r`Un factor con exponente negativo en el denominador sube al numerador y su exponente se vuelve positivo: $\frac{1}{a^{-n}} = a^{n}$.`, r`\frac{1}{${P(`-${k}`)}} = ${P(k)}`),
          step(r`Compara con $${P(u)}$.`, r`${u} = ${k}`),
        ];
        break;
      }
      case 'cociente-menor': {
        const a = rng.int(1, 6);
        const b = a + rng.int(1, 6);
        answer = a - b;
        R = answer;
        lhs = r`\frac{${P(a)}}{${P(b)}}`;
        lhsEx = `2^${a}/2^${b}`;
        steps = three(r`En un cociente de la misma base se restan los exponentes: el de arriba menos el de abajo (aunque el resultado sea negativo).`, r`\frac{${P(a)}}{${P(b)}} = ${base}^{${a} - ${b}}`, r`${u} = ${a} - ${b}`, r`¿Cuánto vale $${a} - ${b}$?`, answer, r`Calcula.`, r`${u} = ${answer}`);
        break;
      }
      case 'prod-neg': {
        const a = rng.int(2, 8);
        const w = rng.int(2, 8);
        answer = -a - w;
        R = -(a + w);
        // x^{-a} · x^{n} = x^{R} → n = R + a
        answer = R + a;
        lhs = r`${P(`-${a}`)} \cdot ${P(u)}`;
        lhsEx = `2^(-${a})*2^n`;
        steps = three(r`Al multiplicar potencias de la misma base se suman los exponentes.`, r`${base}^{-${a} + ${u}} = ${P(R)}`, r`-${a} + ${u} = ${R}`, r`¿Cuánto vale $${R} + ${a}$?`, answer, r`Despeja $${u}$ sumando $${a}$ en ambos lados.`, r`${u} = ${R} + ${a} = ${answer}`);
        break;
      }
      case 'pot-neg': {
        const b = rng.int(2, 4);
        answer = -rng.int(2, 5);
        R = answer * b;
        lhs = r`\left(${P(u)}\right)^{${b}}`;
        lhsEx = `(2^n)^${b}`;
        steps = three(r`En una potencia de una potencia se multiplican los exponentes.`, r`${P(`${u} \\cdot ${b}`)} = ${P(R)}`, r`${b}${u} = ${R}`, r`¿Cuánto vale $${R} \div ${b}$?`, answer, r`Despeja $${u}$ dividiendo entre $${b}$.`, r`${u} = \frac{${R}}{${b}} = ${answer}`);
        break;
      }
      case 'cociente-neg': {
        const q = rng.int(2, 6);
        answer = rng.int(2, 8);
        R = answer + q;
        lhs = r`\frac{${P(u)}}{${P(`-${q}`)}}`;
        lhsEx = `2^n/2^(-${q})`;
        steps = three(r`En un cociente de la misma base se restan los exponentes. Resta un exponente negativo: $${u} - (-${q}) = ${u} + ${q}$.`, r`${base}^{${u} - (-${q})} = ${P(`${u} + ${q}`)}`, r`${u} + ${q} = ${R}`, r`¿Cuánto vale $${R} - ${q}$?`, answer, r`Despeja $${u}$ restando $${q}$.`, r`${u} = ${R} - ${q} = ${answer}`);
        break;
      }
      case 'pot-neg-ext': {
        const b = rng.int(2, 4);
        answer = -rng.int(2, 6) * rng.sign();
        R = answer * -b;
        lhs = r`\left(${P(u)}\right)^{-${b}}`;
        lhsEx = `(2^n)^(-${b})`;
        steps = three(r`En una potencia de una potencia se multiplican los exponentes, también si el de afuera es negativo.`, r`${P(`${u} \\cdot (-${b})`)} = ${P(R)}`, r`-${b}${u} = ${R}`, r`¿Cuánto vale $${R} \div (-${b})$?`, answer, r`Despeja $${u}$ dividiendo entre $-${b}$.`, r`${u} = \frac{${R}}{-${b}} = ${answer}`);
        break;
      }
      default: {
        const p = rng.int(2, 6);
        const d = rng.int(2, 6);
        answer = rng.int(1, 8) * rng.sign();
        R = answer - p - d;
        lhs = r`\frac{${P(u)} \cdot ${P(`-${p}`)}}{${P(d)}}`;
        lhsEx = `2^n*2^(-${p})/2^${d}`;
        steps = three(r`Arriba, en el producto, se suman los exponentes; luego, en el cociente, se resta el de abajo.`, r`${base}^{${u} + (-${p}) - ${d}} = ${P(`${u} - ${p + d}`)} = ${P(R)}`, r`${u} - ${p + d} = ${R}`, r`¿Cuánto vale $-${p} - ${d}$?`, -(p + d), r`Despeja $${u}$ sumando $${p + d}$ en ambos lados.`, r`${u} = ${R} + ${p + d} = ${answer}`);
      }
    }
    if (answer !== 0 && Math.abs(answer) <= 12 && Math.abs(R) <= 26) break;
  }

  return {
    variant: 'exponente-equivalente',
    statement: r`Halla el valor de $${u}$ que hace verdadera la igualdad. Supón que $${base} \neq 0$ y $${base} \neq \pm 1$. $$${lhs} = ${P(R)}$$`,
    answer: ans.num(answer),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: `2^(${R})`, var: 'n' },
    solution: steps,
    hints: [
      r`Aplica la ley que corresponde (suma, resta o multiplica exponentes) para dejar una sola potencia de $${base}$ en el lado izquierdo, respetando los signos negativos.`,
      r`Cuando las bases son iguales, los exponentes también son iguales: plantea una ecuación para $${u}$.`,
    ],
    seconds: level === 1 ? 40 : level === 2 ? 65 : 95,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/exponentes-cero-negativos',

  lesson: {
    intro: r`Los exponentes pueden ser cero o negativos, y las leyes que ya conoces siguen funcionando igual. Todo número distinto de cero elevado a la $0$ vale $1$, y un exponente negativo **no** hace negativo al número: indica su **inverso**, $a^{-n} = \frac{1}{a^{n}}$. Con estas dos ideas puedes escribir cualquier expresión usando solo exponentes positivos.`,

    visual: {
      text: r`En la primera tabla baja por las potencias de $2$: cada vez que el \azul{exponente} baja una unidad, el \verde{valor} se **divide entre 2**. Sigue el patrón y llegas a $2^{0} = 1$ y después a $2^{-1} = \frac{1}{2}$, $2^{-2} = \frac{1}{4}$… no hay nada «extraño»: es el mismo patrón. La gráfica de $y = 2^{x}$ lo confirma: pasa por el punto \rojo{$(0, 1)$}, y a la izquierda los valores se acercan a $0$ pero **siguen siendo positivos**. La tercera tabla muestra el truco de la barra de fracción: un factor con exponente negativo \naranja{cambia de lado} y su exponente se vuelve positivo.`,
      figures: [
        {
          figure: table({
            headers: [r`Potencia`, r`Valor`, r`Paso`],
            rows: [
              [r`$2^{\azul{3}}$`, r`$\verde{8}$`, r``],
              [r`$2^{\azul{2}}$`, r`$\verde{4}$`, r`$\div 2$`],
              [r`$2^{\azul{1}}$`, r`$\verde{2}$`, r`$\div 2$`],
              [r`$2^{\azul{0}}$`, r`$\verde{1}$`, r`$\div 2$`],
              [r`$2^{\azul{-1}}$`, r`$\verde{\frac{1}{2}}$`, r`$\div 2$`],
              [r`$2^{\azul{-2}}$`, r`$\verde{\frac{1}{4}}$`, r`$\div 2$`],
              [r`$2^{\azul{-3}}$`, r`$\verde{\frac{1}{8}}$`, r`$\div 2$`],
            ],
            alt: `Tabla de potencias de dos con exponente de tres a menos tres. El valor baja de ocho a cuatro, dos, uno, un medio, un cuarto y un octavo; en cada renglón se divide entre dos.`,
          }),
          caption: r`Un exponente menos, valor entre $2$: así $2^{0} = 1$ y $2^{-n} = \frac{1}{2^{n}}$.`,
        },
        {
          figure: graph({
            x: [-3.5, 3.5],
            y: [-1, 9],
            fns: [{ expr: '2^x', color: 'azul', label: r`y = 2^{x}` }],
            points: [
              { x: -3, y: 0.125, color: 'rojo' },
              { x: -2, y: 0.25, color: 'rojo' },
              { x: -1, y: 0.5, color: 'rojo' },
              { x: 0, y: 1, color: 'rojo', label: r`(0, 1)` },
              { x: 1, y: 2, color: 'rojo' },
              { x: 2, y: 4, color: 'rojo' },
              { x: 3, y: 8, color: 'rojo' },
            ],
            alt: `Gráfica de y igual a dos a la equis: una curva azul creciente que pasa por el punto cero coma uno, con puntos rojos en los exponentes enteros de menos tres a tres. A la izquierda la curva se acerca al eje horizontal sin tocarlo.`,
          }),
          caption: r`A la izquierda de $x = 0$ los valores $2^{-1}, 2^{-2}, 2^{-3}$ son pequeños pero positivos.`,
        },
        {
          figure: table({
            headers: [r`Antes`, r`Después`, r`Qué pasó`],
            rows: [
              [r`$x^{\naranja{-3}}$`, r`$\dfrac{1}{x^{\naranja{3}}}$`, r`Baja al \naranja{denominador}`],
              [r`$\dfrac{1}{y^{\naranja{-2}}}$`, r`$y^{\naranja{2}}$`, r`Sube al \naranja{numerador}`],
              [r`$\dfrac{a^{\naranja{-2}}}{b^{\naranja{-4}}}$`, r`$\dfrac{b^{\naranja{4}}}{a^{\naranja{2}}}$`, r`Cada uno cambia de lado`],
              [r`$3x^{\naranja{-2}}$`, r`$\dfrac{3}{x^{\naranja{2}}}$`, r`El $3$ \rojo{no} se mueve`],
            ],
            alt: `Tabla con cuatro ejemplos de cómo un factor con exponente negativo cambia de lado de la barra de fracción y su exponente se vuelve positivo; el coeficiente numérico no se mueve.`,
          }),
          caption: r`Solo cambia de lado el factor que tiene el exponente negativo, con su exponente ya positivo.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una escalera de potencias de dos. Dos al cubo es ocho, dos al cuadrado es cuatro, dos a la uno es dos. Cada vez que bajas un escalón, el número se divide entre dos. ' +
        'Sigue bajando: dos a la cero tiene que ser uno, porque uno es dos entre dos. Por eso, cualquier número distinto de cero elevado a la cero vale uno. ' +
        'Y si sigues, dos a la menos uno es un medio, dos a la menos dos es un cuarto. ' +
        'Un exponente negativo no hace negativo al número. Lo que hace es mandarlo al otro piso de la fracción: lo que estaba arriba con exponente negativo baja, y lo que estaba abajo con exponente negativo sube, y en los dos casos el exponente se vuelve positivo. ' +
        'Un detalle importante: solo se mueve el factor que tiene el exponente negativo. Si hay un tres multiplicando, el tres se queda donde está. ' +
        'Y las leyes de siempre siguen valiendo: al multiplicar se suman exponentes y al dividir se restan, aunque el resultado salga negativo.',
      mnemonic: 'Exponente negativo: cambia de piso y el exponente se vuelve positivo.',
      selfTalk: 'Explica en voz alta por qué cualquier número distinto de cero elevado a la cero vale uno, usando la escalera de potencias.',
    },

    reading: {
      text: r`**Definición.** Para $a \neq 0$ y $n$ entero positivo:

$$a^{0} = 1, \qquad a^{-n} = \frac{1}{a^{n}}.$$

La expresión $0^{0}$ no se define, y $0^{-n}$ tampoco (habría que dividir entre cero).

**Consecuencias.**

1. $\dfrac{1}{a^{-n}} = a^{n}$: un factor con exponente negativo cambia de lado de la barra y su exponente se vuelve positivo.
2. $\left(\dfrac{a}{b}\right)^{-n} = \left(\dfrac{b}{a}\right)^{n}$, con $a, b \neq 0$.
3. Las leyes de los exponentes siguen valiendo para todos los enteros: $a^{m} \cdot a^{n} = a^{m+n}$, $\dfrac{a^{m}}{a^{n}} = a^{m-n}$, $(a^{m})^{n} = a^{mn}$.

**Procedimiento para escribir con exponentes positivos.**

1. Aplica las leyes para sumar, restar o multiplicar exponentes de cada letra (con las letras distintas de cero).
2. Una letra que queda con exponente $0$ vale $1$ y desaparece.
3. Una letra que queda con exponente negativo cambia de lado de la barra con exponente positivo.
4. Los coeficientes numéricos no se mueven y se simplifican como fracciones.

**Notas.**

- $(-3)^{0} = 1$, pero $-3^{0} = -(3^{0}) = -1$: el exponente solo afecta a lo que está pegado a él.
- $2^{-3} = \frac{1}{8}$, no $-8$: el signo del exponente no cambia el signo del número.
- En $3x^{-2}$ el exponente solo afecta a la $x$: es $\dfrac{3}{x^{2}}$, no $\dfrac{1}{3x^{2}}$.`,
      terms: [
        { term: 'Inverso multiplicativo', def: r`El número que, multiplicado por $a$, da $1$. El inverso de $a \neq 0$ es $\frac{1}{a}$.` },
        { term: 'Exponente cero', def: r`Para $a \neq 0$, $a^{0} = 1$.` },
        { term: 'Exponente negativo', def: r`Para $a \neq 0$, $a^{-n} = \frac{1}{a^{n}}$: la potencia del inverso de $a$.` },
      ],
    },

    kinesthetic: {
      activity: r`En una hoja, escribe la columna $3^{4}, 3^{3}, 3^{2}, 3, 3^{0}$ con sus valores ($81, 27, \dots$) y **divide entre 3** en cada paso hacia abajo. Sigue dos renglones más allá del $3^{0}$ y **predice** el valor de $3^{-1}$ y de $3^{-2}$ antes de calcularlos. Después usa el deslizador $n$: la curva \azul{azul} es $x^{-n}$ y la \rojo{roja} punteada es $\frac{1}{x^{n}}$. Mueve $n$ de $0$ a $4$ y responde: ¿qué le pasa a la curva cuando $n = 0$? ¿Las dos curvas siempre coinciden?`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 0, max: 4, step: 1, value: 2 }],
        graph: graph({
          x: [-3, 3],
          y: [-4, 4],
          fns: [
            { expr: 'x^(-n)', color: 'azul' },
            { expr: '1/x^n', color: 'rojo', dashed: true },
          ],
          alt: `Dos curvas que coinciden: la azul es x elevada a menos n y la roja punteada es uno entre x elevada a n. Para n igual a cero ambas son la recta horizontal y igual a uno.`,
        }),
        readouts: [
          { label: r`$2^{-n}$`, expr: '2^(-n)', decimals: 4 },
          { label: r`$\dfrac{1}{2^{n}}$`, expr: '1/2^n', decimals: 4 },
        ],
        prompt: r`Compara las dos curvas y las dos lecturas: $x^{-n}$ y $\frac{1}{x^{n}}$ valen lo mismo para cualquier $x \neq 0$. Pon $n = 0$ y observa qué recta queda.`,
      },
    },

    formulas: [r`a^{0} = 1 \quad (a \neq 0)`, r`a^{-n} = \dfrac{1}{a^{n}}`, r`\dfrac{1}{a^{-n}} = a^{n}`, r`\left(\dfrac{a}{b}\right)^{-n} = \left(\dfrac{b}{a}\right)^{n}`],

    mistakes: [
      {
        wrong: r`$2^{-3} = -8$`,
        right: r`$2^{-3} = \dfrac{1}{8}$`,
        why: r`El signo del exponente no cambia el signo del número: solo indica que hay que tomar el inverso. Un número positivo con exponente negativo sigue siendo positivo.`,
      },
      {
        wrong: r`$5^{0} = 0$`,
        right: r`$5^{0} = 1$`,
        why: r`Piensa en la escalera de potencias: $5^{1} = 5$ y al bajar un escalón se divide entre $5$, así que $5^{0} = 5 \div 5 = 1$. Cualquier base distinta de cero da $1$.`,
      },
      {
        wrong: r`$3x^{-2} = \dfrac{1}{3x^{2}}$`,
        right: r`$3x^{-2} = \dfrac{3}{x^{2}}$`,
        why: r`El exponente $-2$ pertenece solo a la $x$, no al $3$. Solo se mueve el factor con exponente negativo; el coeficiente se queda arriba.`,
      },
    ],

    realWorld: r`Los prefijos del sistema métrico usan exponentes negativos: un milímetro es $10^{-3}$ metros y un micrómetro es $10^{-6}$ metros. También aparecen en fórmulas de física y finanzas, como el valor presente $P(1 + i)^{-n}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'reescribir':
        return reescribir(rng, level);
      case 'simplificar':
        return simplificar(rng, level);
      case 'exponente-equivalente':
        return exponenteEquivalente(rng, level);
      default:
        return numerico(rng, level);
    }
  },
});
