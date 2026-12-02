/**
 * Valor absoluto y distancia: evaluar expresiones con barras, calcular la distancia entre
 * dos números de la recta, reconocer expresiones de igual valor y ordenar por valor absoluto.
 */
import { defineTopic, r, ans, step, fmt, ex, numberline } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['evaluar', 'distancia', 'reconocer', 'ordenar'] as const;
type Variant = (typeof VARIANTS)[number];

/** Barras de valor absoluto con tamaño ajustable. */
const bars = (s: string): string => String.raw`\left|${s}\right|`;
const barsEx = (s: string): string => `abs(${s})`;
const N = (n: number): string => fmt.num(n);
const P = (n: number): string => fmt.paren(n);

/** «a ± b» en LaTeX y en sintaxis del motor, con su valor. */
interface Inner {
  tex: string;
  ex: string;
  val: number;
}

function inner(a: number, b: number, op: '+' | '-'): Inner {
  return {
    tex: `${N(a)} ${op} ${P(b)}`,
    ex: `${ex.num(a)} ${op} ${ex.paren(b)}`,
    val: op === '+' ? a + b : a - b,
  };
}

/** Dos enteros no nulos de valor absoluto ≤ max, con operación al azar y resultado no nulo. */
function pickInner(rng: Rng, max: number, op?: '+' | '-'): Inner {
  for (let i = 0; i < 100; i++) {
    const a = rng.intNZ(-max, max);
    const b = rng.intNZ(-max, max);
    const o = op ?? (rng.bool() ? '-' : '+');
    const x = inner(a, b, o);
    if (x.val !== 0) return x;
  }
  return inner(5, -3, '-');
}

/** Pregunta de práctica guiada sobre un número entero. */
const askNum = (prompt: string, v: number) => ({ prompt, answer: ans.num(v) });

const plural = (n: number, one: string, many: string): string => (Math.abs(n) === 1 ? one : many);

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar                                                        */
/* -------------------------------------------------------------------------- */

interface Built {
  tex: string;
  ex: string;
  value: number;
  steps: SolutionStep[];
  hint: string;
}

/** Paso «calcula lo de adentro». */
const insideStep = (x: Inner, which = ''): SolutionStep =>
  step(
    r`Las barras actúan como un paréntesis: primero calcula lo que hay adentro${which}.`,
    r`${x.tex} = ${N(x.val)}`,
    askNum(r`¿Cuánto vale $${x.tex}$?`, x.val),
  );

/** Paso «quita el signo». */
const absStep = (v: number): SolutionStep =>
  step(
    r`Aplica el valor absoluto: es la distancia al $0$, así que ${v < 0 ? 'el resultado pierde el signo negativo' : 'un número positivo no cambia'}.`,
    r`${bars(N(v))} = ${N(Math.abs(v))}`,
  );

function buildLevel1(rng: Rng): Built {
  const kind = rng.pick(['abs', 'neg', 'sum', 'dif'] as const);
  const a = rng.intNZ(-9, 9);
  let b = rng.intNZ(-9, 9, [a, -a]);
  if (kind === 'abs' || kind === 'neg') {
    const aa = a > 0 && rng.bool(0.75) ? -a : a; // casi siempre negativo
    const va = Math.abs(aa);
    if (kind === 'abs') {
      return {
        tex: bars(N(aa)),
        ex: barsEx(ex.num(aa)),
        value: va,
        hint: r`Piensa en la distancia de ese número al $0$ en la recta numérica.`,
        steps: [
          step(
            r`El valor absoluto de un número es su distancia al $0$ en la recta numérica. Ubica $${N(aa)}$: está a ${va} ${plural(va, 'unidad', 'unidades')} del $0$.`,
            undefined,
            undefined,
            numberline({
              range: [-10, 10],
              intervals: [{ from: Math.min(0, aa), to: Math.max(0, aa), fromClosed: true, toClosed: true, color: 'verde' }],
              points: [{ x: aa, label: N(aa), color: 'azul' }],
              alt: `Recta numérica con el punto ${aa < 0 ? 'menos ' + va : va} y un segmento verde que lo une con el cero.`,
            }),
          ),
          step(r`Una distancia nunca es negativa, así que el resultado es positivo.`, r`${bars(N(aa))} = ${va}`),
        ],
      };
    }
    return {
      tex: `-${bars(N(aa))}`,
      ex: `-${barsEx(ex.num(aa))}`,
      value: -va,
      hint: r`El signo menos de afuera no está dentro de las barras: primero el valor absoluto y después el signo.`,
      steps: [
        step(r`Calcula primero el valor absoluto, que es lo que está entre barras.`, r`${bars(N(aa))} = ${va}`, askNum(r`¿Cuánto vale $${bars(N(aa))}$?`, va)),
        step(r`El signo menos está **fuera** de las barras, así que se aplica después y el resultado es negativo.`, r`-${bars(N(aa))} = -${va}`),
      ],
    };
  }
  // sum / dif: al menos uno negativo para que las barras importen
  const aa = a > 0 ? -a : a;
  if (b < 0 && rng.bool(0.5)) b = -b;
  const va = Math.abs(aa);
  const vb = Math.abs(b);
  const sum = kind === 'sum';
  return {
    tex: `${bars(N(aa))} ${sum ? '+' : '-'} ${bars(N(b))}`,
    ex: `${barsEx(ex.num(aa))} ${sum ? '+' : '-'} ${barsEx(ex.num(b))}`,
    value: sum ? va + vb : va - vb,
    hint: r`Calcula cada valor absoluto por separado y luego suma o resta.`,
    steps: [
      step(
        r`Calcula cada valor absoluto por separado.`,
        r`${bars(N(aa))} = ${va}, \qquad ${bars(N(b))} = ${vb}`,
        askNum(r`¿Cuánto vale $${bars(N(b))}$?`, vb),
      ),
      step(r`Ahora haz la ${sum ? 'suma' : 'resta'} con los resultados.`, r`${va} ${sum ? '+' : '-'} ${vb} = ${N(sum ? va + vb : va - vb)}`),
    ],
  };
}

function buildLevel2(rng: Rng): Built {
  const kind = rng.pick(['inside', 'kabs', 'cmenos', 'dosabs'] as const);
  if (kind === 'inside') {
    const x = pickInner(rng, 12);
    return {
      tex: bars(x.tex),
      ex: barsEx(x.ex),
      value: Math.abs(x.val),
      hint: r`Calcula lo que hay dentro de las barras y después quita el signo.`,
      steps: [insideStep(x), absStep(x.val)],
    };
  }
  if (kind === 'kabs') {
    const x = pickInner(rng, 9);
    const k = rng.int(2, 5);
    const v = Math.abs(x.val);
    return {
      tex: `${k}${bars(x.tex)}`,
      ex: `${k}*${barsEx(x.ex)}`,
      value: k * v,
      hint: r`El número que está pegado a las barras multiplica al valor absoluto, después de calcularlo.`,
      steps: [insideStep(x), absStep(x.val), step(r`Multiplica por $${k}$.`, r`${k} \cdot ${v} = ${k * v}`)],
    };
  }
  if (kind === 'cmenos') {
    const x = pickInner(rng, 9);
    const c = rng.int(2, 12);
    const v = Math.abs(x.val);
    return {
      tex: `${c} - ${bars(x.tex)}`,
      ex: `${c} - ${barsEx(x.ex)}`,
      value: c - v,
      hint: r`Resuelve primero el valor absoluto; la resta de afuera va al final.`,
      steps: [insideStep(x), absStep(x.val), step(r`Termina la resta de afuera.`, r`${c} - ${v} = ${N(c - v)}`)],
    };
  }
  const x = pickInner(rng, 9);
  let y = pickInner(rng, 9);
  for (let i = 0; i < 20 && y.tex === x.tex; i++) y = pickInner(rng, 9);
  const vx = Math.abs(x.val);
  const vy = Math.abs(y.val);
  return {
    tex: `${bars(x.tex)} + ${bars(y.tex)}`,
    ex: `${barsEx(x.ex)} + ${barsEx(y.ex)}`,
    value: vx + vy,
    hint: r`Calcula lo de adentro de cada par de barras, quita los signos y al final suma.`,
    steps: [
      step(
        r`Calcula lo que hay dentro de cada par de barras.`,
        r`${x.tex} = ${N(x.val)}, \qquad ${y.tex} = ${N(y.val)}`,
        askNum(r`¿Cuánto vale $${y.tex}$?`, y.val),
      ),
      step(r`Aplica el valor absoluto a cada resultado.`, r`${bars(N(x.val))} = ${vx}, \qquad ${bars(N(y.val))} = ${vy}`),
      step(r`Suma.`, r`${vx} + ${vy} = ${vx + vy}`),
    ],
  };
}

function buildLevel3(rng: Rng): Built {
  const kind = rng.pick(['anid', 'coef', 'prod'] as const);
  if (kind === 'anid') {
    let b = 1;
    let c = 2;
    let a = 3;
    let d1 = -1;
    let v1 = 1;
    let d2 = 2;
    for (let i = 0; i < 100; i++) {
      b = rng.intNZ(-9, 9);
      c = rng.intNZ(-9, 9);
      d1 = b - c;
      if (d1 === 0) continue;
      v1 = Math.abs(d1);
      a = rng.intNZ(-12, 12);
      d2 = a - v1;
      if (d2 === 0) continue;
      if (d1 > 0 && rng.bool(0.7)) continue; // casi siempre un negativo adentro
      break;
    }
    const innerX = inner(b, c, '-');
    return {
      tex: bars(`${N(a)} - ${bars(innerX.tex)}`),
      ex: barsEx(`${ex.num(a)} - ${barsEx(innerX.ex)}`),
      value: Math.abs(d2),
      hint: r`Empieza por las barras más internas y trabaja hacia afuera, como con paréntesis anidados.`,
      steps: [
        step(
          r`Hay barras dentro de barras. Empieza por la parte más interna: calcula lo que está dentro del par interior.`,
          r`${innerX.tex} = ${N(d1)}`,
          askNum(r`¿Cuánto vale $${innerX.tex}$?`, d1),
        ),
        step(r`Aplica el valor absoluto del par interior.`, r`${bars(N(d1))} = ${v1}`),
        step(
          r`Ahora calcula lo que queda dentro del par exterior.`,
          r`${N(a)} - ${v1} = ${N(d2)}`,
          askNum(r`¿Cuánto vale $${N(a)} - ${v1}$?`, d2),
        ),
        absStep(d2),
      ],
    };
  }
  if (kind === 'coef') {
    const x = pickInner(rng, 9);
    const k = rng.int(2, 5);
    let c = rng.intNZ(-9, -2);
    if (rng.bool(0.25)) c = -c;
    const v = Math.abs(x.val);
    const w = Math.abs(c);
    const total = -k * v + w;
    return {
      tex: `-${k}${bars(x.tex)} + ${bars(N(c))}`,
      ex: `(-${k})*${barsEx(x.ex)} + ${barsEx(ex.num(c))}`,
      value: total,
      hint: r`Calcula cada valor absoluto primero; el $-${k}$ multiplica a todo el primer valor absoluto, signo incluido.`,
      steps: [
        insideStep(x, ' del primer par'),
        step(r`Aplica el valor absoluto en cada par de barras.`, r`${bars(N(x.val))} = ${v}, \qquad ${bars(N(c))} = ${w}`),
        step(r`Multiplica por el coeficiente $-${k}$.`, r`-${k} \cdot ${v} = ${N(-k * v)}`, askNum(r`¿Cuánto vale $-${k} \cdot ${v}$?`, -k * v)),
        step(r`Suma el último término.`, r`${N(-k * v)} + ${w} = ${N(total)}`),
      ],
    };
  }
  const x = pickInner(rng, 9);
  let y = pickInner(rng, 9);
  for (let i = 0; i < 20 && (y.tex === x.tex || Math.abs(y.val) === 1); i++) y = pickInner(rng, 9);
  const vx = Math.abs(x.val);
  const vy = Math.abs(y.val);
  return {
    tex: `${bars(x.tex)} \\cdot ${bars(y.tex)}`,
    ex: `${barsEx(x.ex)}*${barsEx(y.ex)}`,
    value: vx * vy,
    hint: r`Quita primero el signo en cada par de barras y después multiplica.`,
    steps: [
      step(
        r`Calcula lo que hay dentro de cada par de barras.`,
        r`${x.tex} = ${N(x.val)}, \qquad ${y.tex} = ${N(y.val)}`,
        askNum(r`¿Cuánto vale $${x.tex}$?`, x.val),
      ),
      step(r`Aplica el valor absoluto a cada resultado.`, r`${bars(N(x.val))} = ${vx}, \qquad ${bars(N(y.val))} = ${vy}`),
      step(r`Multiplica.`, r`${vx} \cdot ${vy} = ${vx * vy}`),
    ],
  };
}

function evaluar(rng: Rng, level: Level): Problem {
  const b = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
  return {
    variant: 'evaluar',
    statement: r`Calcula el valor de $${b.tex}$.`,
    answer: ans.num(b.value),
    oracle: { kind: 'value', expr: b.ex },
    seconds: level === 1 ? 30 : level === 2 ? 50 : 80,
    hints: [b.hint, r`Recuerda: el valor absoluto es una distancia al $0$, nunca un número negativo.`],
    solution: b.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: distancia entre dos números                                    */
/* -------------------------------------------------------------------------- */

const CONTEXTS = ['temperatura', 'altitud', 'pisos'] as const;

function distancia(rng: Rng, level: Level): Problem {
  let a = 0;
  let b = 0;
  let ctx: (typeof CONTEXTS)[number] | null = null;
  if (level >= 2 && rng.bool(level === 2 ? 0.5 : 0.7)) ctx = rng.pick(CONTEXTS);

  for (let i = 0; i < 200; i++) {
    if (ctx === 'temperatura') {
      a = rng.int(-15, -1);
      b = rng.int(3, 32);
    } else if (ctx === 'altitud') {
      if (level === 3 && rng.bool()) {
        a = rng.int(-60, -30);
        b = rng.int(-25, -5);
      } else {
        a = rng.int(-45, -5);
        b = rng.int(5, 60);
      }
    } else if (ctx === 'pisos') {
      a = rng.int(-4, -1);
      b = rng.int(3, 15);
    } else if (level === 1) {
      a = rng.int(-8, 8);
      b = rng.int(-8, 8);
    } else if (level === 2) {
      a = rng.int(-15, 15);
      b = rng.int(-15, 15);
    } else {
      a = rng.int(-40, -3);
      b = rng.int(-40, 40);
    }
    if (Math.abs(a - b) < 2) continue;
    if (level === 1 && (a === 0 || b === 0)) continue;
    break;
  }
  if (!ctx && rng.bool()) [a, b] = [b, a];

  const d = Math.abs(a - b);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);

  let statement: string;
  let unit: string | undefined;
  switch (ctx) {
    case 'temperatura':
      statement = r`En una ciudad, la temperatura mínima de un día fue de $${N(lo)}\ ^\circ\text{C}$ y la máxima fue de $${N(hi)}\ ^\circ\text{C}$. ¿Cuántos grados separan las dos temperaturas?`;
      unit = 'grados';
      break;
    case 'altitud':
      statement = r`Con respecto al nivel del mar, un buceador está en la altura $${N(lo)}$ m y un dron, en la altura $${N(hi)}$ m. ¿Cuántos metros hay entre los dos en vertical?`;
      unit = 'm';
      break;
    case 'pisos':
      statement = r`Un edificio tiene sótanos, que se numeran con negativos: el piso $-1$ es el primer sótano. Un elevador está en el piso $${N(lo)}$ y sube al piso $${N(hi)}$. ¿Cuántos pisos recorre?`;
      unit = 'pisos';
      break;
    default:
      statement = r`¿Cuál es la distancia entre los números $${N(a)}$ y $${N(b)}$ en la recta numérica?`;
  }

  const first = ctx ? lo : a;
  const second = ctx ? hi : b;
  const diffShown = first - second;
  const fig = numberline({
    range: [lo - 2, hi + 2],
    intervals: [{ from: lo, to: hi, fromClosed: true, toClosed: true, color: 'verde' }],
    points: [
      { x: first, label: N(first), color: 'azul' },
      { x: second, label: N(second), color: 'rojo' },
    ],
    alt: `Recta numérica con los puntos ${first < 0 ? 'menos ' + Math.abs(first) : first} y ${second < 0 ? 'menos ' + Math.abs(second) : second} unidos por un segmento verde de longitud ${d}.`,
  });

  return {
    variant: 'distancia',
    statement,
    answer: ans.num(d, unit ? { unit } : {}),
    oracle: { kind: 'value', expr: `abs(${ex.num(first)} - ${ex.paren(second)})` },
    seconds: level === 1 ? 35 : 55,
    hints: [
      r`La distancia entre dos números es el valor absoluto de su diferencia: $|a - b|$.`,
      r`Resta los dos números en el orden que prefieras; el valor absoluto hace que el signo no importe. Cuidado al restar un negativo: $a - (-b) = a + b$.`,
    ],
    solution: [
      step(
        r`La distancia entre dos números $a$ y $b$ de la recta es el valor absoluto de su diferencia, $|a - b|$. Da lo mismo restar en un orden que en otro.`,
        r`d = ${bars(`${N(first)} - ${P(second)}`)}`,
      ),
      step(
        second < 0
          ? r`Calcula la resta de adentro. Como el segundo número es negativo, restarlo equivale a sumar su valor positivo.`
          : r`Calcula la resta de adentro.`,
        r`${N(first)} - ${P(second)} = ${N(diffShown)}`,
        askNum(r`¿Cuánto vale $${N(first)} - ${P(second)}$?`, diffShown),
      ),
      step(r`Aplica el valor absoluto: la distancia no puede ser negativa.`, r`d = ${bars(N(diffShown))} = ${d}`, undefined, fig),
      ...(unit ? [step(r`La respuesta es $${d}$ ${unit}.`)] : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer expresiones con el mismo valor                       */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  value: number;
}

function reconocer(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 100; attempt++) {
    const t = rng.int(2, 9);
    const sgn = rng.sign();
    /** |a − b| con distancia t. */
    const diffAbs = (): Cand => {
      const a0 = rng.int(-8, 8);
      const b0 = a0 - sgn * t;
      return { tex: bars(`${N(a0)} - ${P(b0)}`), value: Math.abs(a0 - b0) };
    };
    const diffNeg = (): Cand => {
      const c = diffAbs();
      return { tex: `-${c.tex}`, value: -c.value };
    };
    /** |m| − |k| = t */
    const absDiff = (): Cand => {
      const k = rng.int(1, 5);
      return { tex: `${bars(N(rng.sign() * (t + k)))} - ${bars(N(rng.sign() * k))}`, value: t };
    };
    /** Error típico: |t + k| + |−k| no vale t (vale t + 2k). */
    const sumTrap = (): Cand => {
      const k = rng.int(1, 4);
      return { tex: `${bars(N(t + k))} + ${bars(N(-k))}`, value: t + 2 * k };
    };

    const c1: Cand = { tex: bars(N(-t)), value: t };
    const c2: Cand = { tex: bars(N(t)), value: t };
    const c5: Cand = { tex: `-(${N(-t)})`, value: t };
    const w1: Cand = { tex: `-${bars(N(t))}`, value: -t };
    const w2: Cand = { tex: `-${bars(N(-t))}`, value: -t };

    let correctPool: Cand[];
    let wrongPool: Cand[];
    let total: number;
    if (level === 1) {
      correctPool = [c1, c2, c5];
      wrongPool = [w1, w2];
      total = 4;
    } else if (level === 2) {
      correctPool = [c1, c5, diffAbs(), diffAbs()];
      wrongPool = [w1, w2, diffNeg()];
      total = 5;
    } else {
      correctPool = [diffAbs(), absDiff(), c5, absDiff()];
      wrongPool = [w1, diffNeg(), sumTrap(), w2];
      total = 5;
    }
    const nCorrect = level === 1 ? 2 : rng.int(2, 3);
    const chosen: Cand[] = [];
    const seen = new Set<string>();
    for (const c of rng.shuffle(correctPool)) {
      if (chosen.length >= nCorrect) break;
      if (!seen.has(c.tex)) {
        seen.add(c.tex);
        chosen.push(c);
      }
    }
    const nWrong = total - chosen.length;
    const wrongs: Cand[] = [];
    for (const c of rng.shuffle(wrongPool)) {
      if (wrongs.length >= nWrong) break;
      if (!seen.has(c.tex)) {
        seen.add(c.tex);
        wrongs.push(c);
      }
    }
    if (chosen.length < 2 || wrongs.length < 2) continue;
    if (chosen.some((c) => c.value !== t) || wrongs.some((c) => c.value === t)) continue;

    const all = rng.shuffle([...chosen, ...wrongs]);
    const correctIdx = all.map((c, i) => (c.value === t ? i : -1)).filter((i) => i >= 0);
    const list = all.map((c) => `- $${c.tex} = ${N(c.value)}$`).join('\n');
    return {
      variant: 'reconocer',
      statement: r`Selecciona **todas** las expresiones cuyo valor es $${t}$.`,
      answer: ans.multichoice(
        all.map((c) => `$${c.tex}$`),
        correctIdx,
      ),
      seconds: 60,
      hints: [
        r`Calcula el valor de cada opción por separado, de adentro hacia afuera.`,
        r`Ojo con los signos que están **fuera** de las barras: no desaparecen al calcular el valor absoluto.`,
      ],
      solution: [
        step(`Evalúa cada opción: primero lo de adentro de las barras, luego el valor absoluto y al final las operaciones de afuera.\n\n${list}`),
        step(
          r`Valen $${t}$ las opciones: ${fmt.list(all.filter((c) => c.value === t).map((c) => `$${c.tex}$`))}. En las demás, el signo que está fuera de las barras o una suma de valores absolutos cambia el resultado.`,
        ),
      ],
    };
  }
  throw new Error('reconocer: no se pudo generar un ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ordenar                                                        */
/* -------------------------------------------------------------------------- */

function ordenar(rng: Rng, level: Level): Problem {
  if (level < 3) {
    const count = level === 1 ? 4 : 5;
    let nums: number[] = [];
    for (let i = 0; i < 100; i++) {
      nums = rng.distinctInts(count, -12, 12, [0]);
      if (new Set(nums.map(Math.abs)).size !== count) continue;
      // Que el orden por valor absoluto no coincida con el orden usual.
      const byAbs = [...nums].sort((x, y) => Math.abs(x) - Math.abs(y));
      const byVal = [...nums].sort((x, y) => x - y);
      if (byAbs.every((v, k) => v === byVal[k])) continue;
      if (nums.every((v) => v < 0) || nums.every((v) => v > 0)) continue;
      break;
    }
    const sorted = [...nums].sort((x, y) => Math.abs(x) - Math.abs(y));
    const minAbs = Math.abs(sorted[0]!);
    const shown = rng.shuffle(nums).map((v) => `$${N(v)}$`);
    return {
      variant: 'ordenar',
      statement: r`Ordena los números ${fmt.list(shown)} de **menor a mayor distancia al cero**, es decir, por su valor absoluto.`,
      answer: ans.order(sorted.map((v) => `$${N(v)}$`)),
      seconds: 50,
      hints: [
        r`Calcula el valor absoluto de cada número: es su distancia al $0$, sin importar el signo.`,
        r`Ordena por esas distancias, no por los números originales.`,
      ],
      solution: [
        step(
          r`El valor absoluto ignora el signo: mide qué tan lejos está cada número del $0$.`,
          nums.map((v) => r`${bars(N(v))} = ${Math.abs(v)}`).join(r`,\ \ `),
          askNum(r`¿Cuál es el menor de estos valores absolutos?`, minAbs),
        ),
        step(r`Ordena esas distancias de menor a mayor.`, sorted.map((v) => N(Math.abs(v))).join(' < ')),
        step(r`Escribe los números originales en ese orden.`, sorted.map((v) => N(v)).join(r`,\ `)),
      ],
    };
  }

  // Nivel 3: expresiones con valor absoluto, ordenadas por su valor.
  for (let attempt = 0; attempt < 200; attempt++) {
    const makers: (() => Cand)[] = [
      () => {
        const x = pickInner(rng, 9);
        return { tex: bars(x.tex), value: Math.abs(x.val) };
      },
      () => {
        const a = rng.intNZ(-9, 9);
        return { tex: `-${bars(N(a))}`, value: -Math.abs(a) };
      },
      () => {
        const a = rng.intNZ(-9, 9);
        const c = rng.int(1, 6);
        return { tex: `${bars(N(a))} - ${c}`, value: Math.abs(a) - c };
      },
      () => {
        const a = rng.intNZ(-9, 9);
        const b = rng.intNZ(-9, 9);
        return { tex: `${bars(N(a))} - ${bars(N(b))}`, value: Math.abs(a) - Math.abs(b) };
      },
    ];
    const items = rng.shuffle(makers).map((m) => m());
    if (new Set(items.map((c) => c.value)).size !== 4) continue;
    if (new Set(items.map((c) => c.tex)).size !== 4) continue;
    const sorted = [...items].sort((x, y) => x.value - y.value);
    const shown = rng.shuffle(items).map((c) => `$${c.tex}$`);
    return {
      variant: 'ordenar',
      statement: r`Ordena de menor a mayor los **valores** de estas expresiones: ${fmt.list(shown)}.`,
      answer: ans.order(sorted.map((c) => `$${c.tex}$`)),
      seconds: 90,
      hints: [
        r`Evalúa cada expresión: primero el valor absoluto y después las operaciones de afuera.`,
        r`Una expresión puede dar un número negativo si el signo menos está fuera de las barras.`,
      ],
      solution: [
        step(
          r`Evalúa cada expresión: primero lo que está entre barras y después las operaciones de afuera.`,
          items.map((c) => r`${c.tex} = ${N(c.value)}`).join(r`,\ \ `),
          askNum(r`¿Cuál es el valor más pequeño?`, sorted[0]!.value),
        ),
        step(r`Ordena los valores de menor a mayor.`, sorted.map((c) => N(c.value)).join(' < ')),
        step(r`Escribe las expresiones en ese orden.`, sorted.map((c) => c.tex).join(r` \;,\; `)),
      ],
    };
  }
  throw new Error('ordenar: no se pudo generar un ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/valor-absoluto',

  lesson: {
    intro: r`El **valor absoluto** de un número es su distancia al cero en la recta numérica, por eso nunca es negativo: $|-5| = |5| = 5$. La distancia entre dos números $a$ y $b$ es $|a - b|$, sin importar cuál quede a la izquierda. Esta idea vuelve en ecuaciones, desigualdades y, más adelante, en los límites.`,

    visual: {
      text: r`Mira la primera recta: el punto \rojo{$-5$} y el punto \azul{$5$} están a la **misma distancia** del $0$, cinco unidades. Por eso $\rojo{|-5|} = \azul{|5|} = 5$: el valor absoluto solo se fija en cuánto mide el segmento, no en hacia dónde apunta.

En la segunda recta, el segmento \verde{verde} une $-2$ con $4$ y mide $6$. Esa longitud es la distancia entre los dos números, y se calcula restando y quitando el signo:

$$d = \verde{|4 - (-2)|} = |6| = 6 \qquad\text{o también}\qquad \verde{|-2 - 4|} = |-6| = 6.$$`,
      figures: [
        {
          figure: numberline({
            range: [-8, 8],
            intervals: [
              { from: -5, to: 0, fromClosed: true, toClosed: true, color: 'rojo' },
              { from: 0, to: 5, fromClosed: true, toClosed: true, color: 'azul' },
            ],
            points: [
              { x: -5, label: '-5', color: 'rojo' },
              { x: 0, label: '0', color: 'gris' },
              { x: 5, label: '5', color: 'azul' },
            ],
            alt: 'Recta numérica con los puntos menos 5, 0 y 5. Un segmento rojo va de menos 5 a 0 y uno azul de 0 a 5; los dos miden lo mismo.',
          }),
          caption: r`\rojo{$-5$} y \azul{$5$} están a $5$ unidades del $0$: $|-5| = |5| = 5$.`,
        },
        {
          figure: numberline({
            range: [-6, 8],
            intervals: [{ from: -2, to: 4, fromClosed: true, toClosed: true, color: 'verde' }],
            points: [
              { x: -2, label: '-2', color: 'azul' },
              { x: 4, label: '4', color: 'rojo' },
            ],
            alt: 'Recta numérica con los puntos menos 2 y 4 unidos por un segmento verde de longitud 6.',
          }),
          caption: r`La distancia entre $-2$ y $4$ es la longitud del segmento \verde{verde}: $6$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás parado en el cero de la recta numérica y das pasos. Da cinco pasos a la derecha, o cinco a la izquierda: en los dos casos caminaste cinco pasos. Esa cantidad de pasos, sin importar hacia dónde, es el valor absoluto. ' +
        'Por eso el valor absoluto de menos cinco es cinco, y el de cinco también es cinco. Es una distancia, y una distancia nunca es negativa. ' +
        'Las barras funcionan como un paréntesis. Si adentro hay una operación, primero la resuelves, y después quitas el signo al resultado. Por ejemplo, tres menos ocho da menos cinco, y su valor absoluto es cinco. ' +
        'Cuidado con un signo menos que esté afuera de las barras: ese no se quita, se aplica después. Menos el valor absoluto de tres es menos tres. ' +
        'Y para medir la distancia entre dos números, réstalos y quítale el signo al resultado. No importa cuál restes primero.',
      mnemonic: 'Valor absoluto: distancia al cero. Primero resuelvo lo de adentro, luego quito el signo.',
      selfTalk: '¿Por qué el valor absoluto de menos siete y el de siete son iguales, y por qué la distancia entre dos números no depende del orden en que los restes?',
    },

    reading: {
      text: r`**Definición.** El valor absoluto de un número real $a$ es su distancia al $0$ en la recta numérica:

$$|a| = \begin{cases} a & \text{si } a \ge 0, \\ -a & \text{si } a < 0. \end{cases}$$

La distancia entre dos números reales $a$ y $b$ es $d(a, b) = |a - b|$.

**Procedimiento para evaluar.**

1. Resuelve lo que está dentro de las barras, igual que en un paréntesis (si hay barras anidadas, empieza por las más internas).
2. Quita el signo al resultado: si es negativo, cámbialo por su opuesto; si es positivo o cero, déjalo igual.
3. Continúa con las demás operaciones, respetando el orden de las operaciones.

**Notas.**

- $|a| \ge 0$ siempre, y $|a| = 0$ solo si $a = 0$.
- $|-a| = |a|$ y $|a - b| = |b - a|$: por eso la distancia no depende del orden.
- $|ab| = |a|\,|b|$, pero en general $|a + b| \ne |a| + |b|$: primero se calcula la suma y después se quita el signo.
- Un signo menos **fuera** de las barras no se elimina: $-|3| = -3$.`,
      terms: [
        { term: 'Valor absoluto', def: r`$|a|$: distancia de $a$ al $0$ en la recta numérica; siempre es mayor o igual que cero.` },
        { term: 'Distancia entre dos números', def: r`$|a - b|$: longitud del segmento de la recta numérica que une $a$ con $b$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ para colocar los dos puntos en la recta numérica y observa las lecturas. **Predice** antes de cada movimiento. Haz esto: 1) pon $a = -4$ y $b = 4$ y compara $|a|$ con $|b|$; 2) deja $a$ fijo y mueve $b$ hasta que la distancia $|a - b|$ valga $7$: ¿cuántas posiciones de $b$ lo logran?; 3) intercambia los valores de $a$ y $b$: ¿cambia la distancia?; 4) busca dos números **negativos** con distancia $3$. ¿Qué observas sobre $|a - b|$ y $|b - a|$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -8, max: 8, step: 1, value: -3 },
          { name: 'b', label: 'b', min: -8, max: 8, step: 1, value: 5 },
        ],
        graph: {
          type: 'graph',
          x: [-10.5, 10.5],
          y: [-1.2, 2],
          axes: false,
          grid: false,
          segments: [
            { from: [-10, 0], to: [10, 0], color: 'gris' },
            { from: ['a', 0.9], to: ['b', 0.9], color: 'verde' },
          ],
          points: [
            { x: 'a', y: 0, color: 'azul', label: r`a` },
            { x: 'b', y: 0, color: 'rojo', label: r`b` },
          ],
          labels: [-8, -4, 0, 4, 8].map((k) => ({ x: k, y: -0.6, text: String(k) })),
          alt: 'Recta numérica con dos puntos, a en azul y b en rojo, y encima un segmento verde que muestra la distancia entre ellos.',
        },
        readouts: [
          { label: r`$|a|$`, expr: 'abs(a)', decimals: 0 },
          { label: r`$|b|$`, expr: 'abs(b)', decimals: 0 },
          { label: r`Distancia $|a - b|$`, expr: 'abs(a - b)', decimals: 0 },
          { label: r`$|b - a|$`, expr: 'abs(b - a)', decimals: 0 },
        ],
        prompt: r`El segmento \verde{verde} mide $|a - b|$. Mueve $a$ y $b$ y comprueba que $|a - b|$ y $|b - a|$ siempre coinciden.`,
      },
    },

    formulas: [
      r`|a| = \begin{cases} a & a \ge 0 \\ -a & a < 0 \end{cases}`,
      r`d(a, b) = |a - b| = |b - a|`,
      r`|-a| = |a| \qquad |ab| = |a|\,|b|`,
    ],

    mistakes: [
      {
        wrong: r`$-|3| = 3$`,
        right: r`$-|3| = -3$`,
        why: r`El signo menos está **fuera** de las barras, así que el valor absoluto no lo toca: primero $|3| = 3$ y después se aplica el signo menos.`,
      },
      {
        wrong: r`$|3 - 8| = 3 - 8 = -5$`,
        right: r`$|3 - 8| = |-5| = 5$`,
        why: r`Quitar las barras sin calcular el valor absoluto deja un resultado negativo, y una distancia nunca lo es. Resuelve lo de adentro y después quita el signo.`,
      },
      {
        wrong: r`$|5 + (-9)| = |5| + |-9| = 14$`,
        right: r`$|5 + (-9)| = |-4| = 4$`,
        why: r`El valor absoluto no se reparte sobre una suma. Primero suma lo de adentro; después quita el signo al resultado.`,
      },
    ],

    realWorld: r`El error de una medición, la tolerancia de una pieza, la diferencia entre dos temperaturas o la distancia entre dos pisos de un edificio con sótanos se calculan con valor absoluto: importa cuánto se separan, no en qué sentido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'distancia':
        return distancia(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      case 'ordenar':
        return ordenar(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
