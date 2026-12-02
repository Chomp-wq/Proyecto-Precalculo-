/**
 * Notación científica: pasar de decimal a científica y al revés, y multiplicar o dividir
 * números en notación científica (con o sin contexto).
 */
import { defineTopic, r, ans, step, fmt, graph, table, NAMES } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['a-cientifica', 'a-decimal', 'operar', 'problema'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Formato                                                                    */
/* -------------------------------------------------------------------------- */

/** Número `digits × 10^exp10` (digits entero positivo) como decimal, con miles separados por espacio fino. */
function decimalStr(digits: number, exp10: number): string {
  const s = String(digits);
  let intPart: string;
  let frac = '';
  if (exp10 >= 0) intPart = s + '0'.repeat(exp10);
  else if (-exp10 < s.length) {
    intPart = s.slice(0, s.length + exp10);
    frac = s.slice(s.length + exp10);
  } else {
    intPart = '0';
    frac = '0'.repeat(-exp10 - s.length) + s;
  }
  const grouped = intPart.length >= 5 ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : intPart;
  return frac ? `${grouped}.${frac}` : grouped;
}

/** Valor numérico exacto (el double más cercano) de `digits × 10^exp10`. */
const valueOf = (digits: number, exp10: number): number => Number(`${digits}e${exp10}`);

/** `10^{n}` (nunca con exponente 1: se escribe `10`). */
const ten = (n: number): string => (n === 1 ? '10' : `10^{${n}}`);

/** Coeficiente `d[0].d[1..]` a partir de las cifras. */
const coefOf = (digits: number): number => Number(`${String(digits)[0]}.${String(digits).slice(1) || '0'}`);

/** Cifras significativas aleatorias, sin cero al final: 4, 45, 405, 125… */
function randomDigits(rng: Rng, len: number): number {
  for (let i = 0; i < 100; i++) {
    let s = String(rng.int(1, 9));
    for (let k = 1; k < len; k++) s += String(rng.int(0, 9));
    if (len > 1 && s.endsWith('0')) continue;
    return Number(s);
  }
  return len === 1 ? 4 : 45;
}

const sciTex = (c: number, n: number): string => r`${fmt.num(c)} \times ${ten(n)}`;

const PARTS_LABELS = [r`Coeficiente $c$`, r`Exponente $n$`] as const;

/** Respuesta `c × 10^n` en dos campos. */
function sciAnswer(c: number, n: number) {
  return ans.multi([
    [PARTS_LABELS[0], ans.num(c)],
    [PARTS_LABELS[1], ans.num(n)],
  ]);
}

const FORMAT = r`Da el coeficiente $c$ y el exponente $n$ de $c \times 10^{n}$, con $1 \le c < 10$.`;
const FORMAT_RES = r`Escribe el resultado en notación científica: da el coeficiente $c$ y el exponente $n$ de $c \times 10^{n}$, con $1 \le c < 10$.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: decimal → científica                                           */
/* -------------------------------------------------------------------------- */

function aCientifica(rng: Rng, level: Level): Problem {
  let digits = 45;
  let n = 5;
  let shownTex = '';
  let unnormalized: { s: number; k: number } | null = null;

  for (let i = 0; i < 100; i++) {
    const len = level === 1 ? rng.int(1, 2) : level === 2 ? rng.int(2, 3) : rng.int(2, 3);
    digits = randomDigits(rng, len);
    if (level === 1) n = rng.int(3, 8);
    else if (level === 2) n = rng.bool(0.4) ? rng.int(3, 9) : -rng.int(2, 8);
    else n = rng.bool(0.5) ? rng.int(4, 11) : -rng.int(3, 9);
    if (Math.abs(n) < 2) continue;
    if (n - (String(digits).length - 1) < -6) continue; // a lo más 6 decimales
    unnormalized = null;
    if (level === 3 && rng.bool(0.5)) {
      // «34.5 × 10^k»: el coeficiente no está entre 1 y 10
      const s = rng.pick([-2, -1, 1, 2]);
      const k = n - s;
      if (k === 0 || k === 1) continue;
      unnormalized = { s, k };
      shownTex = r`${decimalStr(digits, s - (String(digits).length - 1))} \times ${ten(k)}`;
    } else {
      shownTex = decimalStr(digits, n - (String(digits).length - 1));
    }
    break;
  }
  const len = String(digits).length;
  const c = coefOf(digits);
  const moves = Math.abs(n);
  const dir = n > 0 ? 'izquierda' : 'derecha';

  const steps: SolutionStep[] = [];
  if (unnormalized) {
    const { s, k } = unnormalized;
    const a = decimalStr(digits, s - (len - 1));
    steps.push(
      step(
        r`El coeficiente $${a}$ no está entre $1$ y $10$. Primero escríbelo en notación científica: deja una sola cifra antes del punto y compensa con una potencia de $10$.`,
        r`${a} = ${fmt.num(c)} \times ${ten(s)}`,
        { prompt: r`¿Qué número queda como coeficiente (entre $1$ y $10$)?`, answer: ans.num(c) },
      ),
      step(
        r`Sustituye y junta las potencias de $10$: al multiplicar, los exponentes se **suman**.`,
        r`${fmt.num(c)} \times ${ten(s)} \times ${ten(k)} = ${fmt.num(c)} \times 10^{${s} + ${fmt.paren(k)}}`,
      ),
      step(r`Efectúa la suma de los exponentes.`, r`${sciTex(c, n)}`, { prompt: r`¿Cuánto vale $${s} + ${fmt.paren(k)}$?`, answer: ans.num(n) }),
    );
  } else {
    const dec = decimalStr(digits, n - (len - 1));
    steps.push(
      step(
        r`Busca el coeficiente: mueve el punto decimal hasta dejar **una sola cifra distinta de cero** antes del punto. Aquí el coeficiente es $${fmt.num(c)}$.`,
        r`${dec} \;\longrightarrow\; ${fmt.num(c)}`,
        { prompt: r`¿Qué coeficiente $c$ (entre $1$ y $10$) obtienes?`, answer: ans.num(c) },
      ),
      step(
        r`Cuenta cuántos lugares moviste el punto: ${moves} hacia la ${dir}. ${n > 0 ? 'El número original es **mayor** que $10$, así que el exponente es positivo.' : 'El número original es **menor** que $1$, así que el exponente es negativo.'}`,
        r`\text{${moves} lugares a la ${dir}} \;\Rightarrow\; n = ${n}`,
        { prompt: r`¿Cuál es el exponente $n$ de la potencia de $10$?`, answer: ans.num(n) },
      ),
      step(r`Escribe el resultado.`, r`${dec} = ${sciTex(c, n)}`),
    );
  }

  const oracleExpr = unnormalized ? `${digits}*10^(${unnormalized.s - (len - 1)})*10^(${unnormalized.k})` : `${digits}*10^(${n - (len - 1)})`;
  const oracle: Oracle[] = [
    { kind: 'value', expr: `(${oracleExpr})/10^(${n})`, part: 0 },
    { kind: 'value', expr: `ln((${oracleExpr})/(${fmt.num(c)}))/ln(10)`, part: 1 },
  ];

  return {
    variant: 'a-cientifica',
    statement: r`Escribe en notación científica el número $$${shownTex}$$ ${FORMAT}`,
    answer: sciAnswer(c, n),
    answerLatex: sciTex(c, n),
    oracle,
    solution: steps,
    hints: [
      r`Mueve el punto decimal hasta que quede una sola cifra distinta de cero antes de él. Ese número es el coeficiente.`,
      n > 0 ? r`Cuenta los lugares que moviste el punto: ese número es el exponente, positivo porque el número original era grande.` : r`Cuenta los lugares que moviste el punto: ese número es el exponente, negativo porque el número original era pequeño (menor que $1$).`,
    ],
    seconds: level === 1 ? 40 : level === 2 ? 55 : 80,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: científica → decimal                                           */
/* -------------------------------------------------------------------------- */

function aDecimal(rng: Rng, level: Level): Problem {
  let digits = 45;
  let n = 4;
  for (let i = 0; i < 100; i++) {
    const len = level === 1 ? rng.int(1, 2) : level === 2 ? rng.int(1, 3) : rng.int(2, 3);
    digits = randomDigits(rng, len);
    if (level === 1) n = rng.int(3, 6);
    else if (level === 2) n = -rng.int(2, 5);
    else n = rng.bool(0.5) ? rng.int(5, 7) : -rng.int(3, 5);
    // El número completo no debe quedar con demasiados ceros.
    const exp10 = n - (String(digits).length - 1);
    if (Math.abs(n) >= 2 && exp10 >= -5 && n + 1 <= 8) break;
  }
  const len = String(digits).length;
  const c = coefOf(digits);
  const exp10 = n - (len - 1);
  const dec = decimalStr(digits, exp10);
  const value = valueOf(digits, exp10);
  const moves = Math.abs(n);
  const dir = n > 0 ? 'derecha' : 'izquierda';
  const tenValue = n > 0 ? decimalStr(1, n) : `0.${'0'.repeat(moves - 1)}1`;

  const steps: SolutionStep[] = [
    step(
      n > 0
        ? r`$${ten(n)}$ es un $1$ seguido de $${n}$ ceros: $${tenValue}$. Multiplicar por esa potencia mueve el punto decimal $${n}$ lugares a la **derecha**.`
        : r`$${ten(n)}$ es $\frac{1}{${ten(moves)}} = ${tenValue}$. Multiplicar por esa potencia mueve el punto decimal $${moves}$ lugares a la **izquierda**.`,
      r`${sciTex(c, n)} = ${fmt.num(c)} \times ${tenValue}`,
      { prompt: r`¿Cuántos lugares y hacia dónde debes mover el punto? (Escribe solo el número de lugares.)`, answer: ans.num(moves) },
    ),
    step(
      r`Mueve el punto ${moves} lugares a la ${dir}${n > 0 && len - 1 < moves ? ' y completa con ceros los lugares que falten' : n < 0 ? ' y completa con ceros los lugares que falten' : ''}.`,
      r`${sciTex(c, n)} = ${dec}`,
    ),
  ];

  return {
    variant: 'a-decimal',
    statement: r`Escribe en forma decimal (sin potencias de $10$ ni espacios entre las cifras): $$${sciTex(c, n)}$$`,
    answer: ans.num(value),
    answerLatex: dec,
    oracle: { kind: 'value', expr: `${fmt.num(c)}*10^(${n})` },
    solution: steps,
    hints: [
      n > 0 ? r`El exponente es positivo: el número es grande. Mueve el punto decimal tantos lugares a la derecha como indica el exponente.` : r`El exponente es negativo: el número es menor que $1$. Mueve el punto decimal tantos lugares a la izquierda como indica el exponente.`,
      r`Cuando no haya más cifras, completa con ceros.`,
    ],
    seconds: level === 1 ? 35 : 50,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3 y 4: multiplicar y dividir                                      */
/* -------------------------------------------------------------------------- */

interface Op {
  op: 'mul' | 'div';
  /** Coeficientes en décimas (a10 = 10·a). */
  a10: number;
  b10: number;
  n1: number;
  n2: number;
  /** Coeficiente sin normalizar. */
  raw: number;
  /** Coeficiente normalizado y exponente final. */
  coef: number;
  exp: number;
  /** +1 si hubo que dividir el coeficiente entre 10; -1 si hubo que multiplicarlo por 10; 0 si ya estaba normalizado. */
  shift: number;
}

const bad = (n: number): boolean => n === 0 || n === 1;

/** Calcula coeficiente y exponente normalizados de `a × 10^n1  (op)  b × 10^n2`. Devuelve null si el coeficiente no es exacto con ≤ 2 decimales. */
function buildOp(op: 'mul' | 'div', a10: number, b10: number, n1: number, n2: number): Op | null {
  let raw: number;
  let coef: number;
  let exp: number;
  let shift = 0;
  if (op === 'mul') {
    const P = a10 * b10; // valor × 100
    raw = Number(`${P}e-2`);
    exp = n1 + n2;
    if (raw >= 10) {
      coef = Number(`${P}e-3`);
      exp += 1;
      shift = 1;
    } else coef = raw;
  } else {
    if ((a10 * 100) % b10 !== 0) return null;
    const R = (a10 * 100) / b10; // valor × 100
    raw = Number(`${R}e-2`);
    exp = n1 - n2;
    if (raw < 1) {
      coef = Number(`${R}e-1`);
      exp -= 1;
      shift = -1;
    } else coef = raw;
  }
  if (String(coef).replace('.', '').length > 4) return null;
  return { op, a10, b10, n1, n2, raw, coef, exp, shift };
}

/** ¿Algún exponente que se muestra vale 0 o 1 (o el resultado)? */
function badExponents(o: Op): boolean {
  const e0 = o.op === 'mul' ? o.n1 + o.n2 : o.n1 - o.n2;
  return bad(o.n1) || bad(o.n2) || bad(e0) || bad(o.exp);
}

/** Coeficientes (en décimas) según el nivel; null si no se logra una combinación válida. */
function pickCoefs(rng: Rng, level: Level, op: 'mul' | 'div'): { a10: number; b10: number } {
  for (let i = 0; i < 500; i++) {
    const a10 = rng.int(12, 98);
    let b10: number;
    if (op === 'mul') b10 = level === 3 && rng.bool(0.5) ? rng.int(12, 98) : 10 * rng.int(2, 9);
    else b10 = level === 3 && rng.bool(0.3) ? rng.int(12, 50) : 10 * rng.int(2, 9);
    if (a10 % 10 === 0) continue;
    if (op === 'div' && (a10 * 100) % b10 !== 0) continue;
    const o = buildOp(op, a10, b10, 2, 2);
    if (!o) continue;
    // Nivel 1: sin normalizar. Nivel 2-3: casi siempre hay que normalizar.
    if (level === 1 && o.shift !== 0) continue;
    if (level >= 2 && o.shift === 0 && rng.bool(0.7)) continue;
    if (op === 'div' && o.raw === 1) continue;
    return { a10, b10 };
  }
  throw new Error('pickCoefs: sin combinación válida');
}

function makeOp(rng: Rng, level: Level): Op {
  for (let attempt = 0; attempt < 500; attempt++) {
    const op: 'mul' | 'div' = rng.bool(0.5) ? 'mul' : 'div';
    const { a10, b10 } = pickCoefs(rng, level, op);
    const n1 = level === 3 && rng.bool(0.6) ? -rng.int(2, 9) : rng.int(2, 9);
    const n2 = level === 3 ? rng.pick([-1, 1]) * rng.int(2, 9) : rng.int(2, 7);
    const o = buildOp(op, a10, b10, n1, n2);
    if (!o || badExponents(o)) continue;
    return o;
  }
  throw new Error('makeOp: sin combinación válida');
}

function opSteps(o: Op, intro?: SolutionStep): SolutionStep[] {
  const a = o.a10 / 10;
  const b = o.b10 / 10;
  const mul = o.op === 'mul';
  const e0 = mul ? o.n1 + o.n2 : o.n1 - o.n2;
  const rawTxt = fmt.num(o.raw);
  const steps: SolutionStep[] = [];
  if (intro) steps.push(intro);
  steps.push(
    step(
      mul
        ? r`Multiplica los coeficientes y, por otro lado, **suma** los exponentes de $10$ (porque $10^{m} \cdot 10^{n} = 10^{m+n}$).`
        : r`Divide los coeficientes y, por otro lado, **resta** los exponentes de $10$ (porque $\frac{10^{m}}{10^{n}} = 10^{m-n}$).`,
      mul
        ? r`(${fmt.num(a)} \cdot ${fmt.num(b)}) \times 10^{${o.n1} + ${fmt.paren(o.n2)}}`
        : r`\frac{${fmt.num(a)}}{${fmt.num(b)}} \times 10^{${o.n1} - ${fmt.paren(o.n2)}}`,
    ),
    step(
      r`Calcula el coeficiente y el exponente.`,
      r`${rawTxt} \times ${ten(e0)}`,
      { prompt: mul ? r`¿Cuánto vale $${fmt.num(a)} \cdot ${fmt.num(b)}$?` : r`¿Cuánto vale $${fmt.num(a)} \div ${fmt.num(b)}$?`, answer: ans.num(o.raw) },
    ),
  );
  if (o.shift === 1) {
    steps.push(
      step(
        r`El coeficiente $${rawTxt}$ es mayor o igual que $10$, así que todavía no está en notación científica. Córrelo un lugar a la izquierda (divídelo entre $10$) y compensa subiendo el exponente en $1$.`,
        r`${rawTxt} \times ${ten(e0)} = ${fmt.num(o.coef)} \times ${ten(o.exp)}`,
        { prompt: r`¿Cuál es el exponente final?`, answer: ans.num(o.exp) },
      ),
    );
  } else if (o.shift === -1) {
    steps.push(
      step(
        r`El coeficiente $${rawTxt}$ es menor que $1$, así que todavía no está en notación científica. Córrelo un lugar a la derecha (multiplícalo por $10$) y compensa bajando el exponente en $1$.`,
        r`${rawTxt} \times ${ten(e0)} = ${fmt.num(o.coef)} \times ${ten(o.exp)}`,
        { prompt: r`¿Cuál es el exponente final?`, answer: ans.num(o.exp) },
      ),
    );
  } else {
    steps.push(step(r`El coeficiente ya está entre $1$ y $10$: el resultado está en notación científica.`, r`${sciTex(o.coef, o.exp)}`));
  }
  return steps;
}

function opOracle(o: Op): Oracle[] {
  const a = o.a10 / 10;
  const b = o.b10 / 10;
  const total = o.op === 'mul' ? `(${a}*10^(${o.n1}))*(${b}*10^(${o.n2}))` : `(${a}*10^(${o.n1}))/(${b}*10^(${o.n2}))`;
  return [
    { kind: 'value', expr: `(${total})/10^(${o.exp})`, part: 0 },
    { kind: 'value', expr: `ln((${total})/(${o.coef}))/ln(10)`, part: 1 },
  ];
}

function operar(rng: Rng, level: Level): Problem {
  const o = makeOp(rng, level);
  const a = fmt.num(o.a10 / 10);
  const b = fmt.num(o.b10 / 10);
  const expr =
    o.op === 'mul'
      ? r`(${a} \times ${ten(o.n1)})(${b} \times ${ten(o.n2)})`
      : r`\frac{${a} \times ${ten(o.n1)}}{${b} \times ${ten(o.n2)}}`;
  return {
    variant: 'operar',
    statement: r`Calcula${o.op === 'mul' ? ' el producto' : ' el cociente'}. $$${expr}$$ ${FORMAT_RES}`,
    answer: sciAnswer(o.coef, o.exp),
    answerLatex: sciTex(o.coef, o.exp),
    oracle: opOracle(o),
    solution: opSteps(o),
    hints: [
      o.op === 'mul' ? r`Multiplica los coeficientes entre sí y suma los exponentes de $10$.` : r`Divide los coeficientes entre sí y resta los exponentes de $10$.`,
      r`Al final revisa que el coeficiente esté entre $1$ y $10$; si no, corre el punto y ajusta el exponente.`,
    ],
    seconds: level === 1 ? 50 : level === 2 ? 75 : 100,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: problemas con contexto                                         */
/* -------------------------------------------------------------------------- */

function problema(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const template = rng.pick(['lote', 'celdas', 'fibra', 'archivo'] as const);
  const op: 'mul' | 'div' = template === 'lote' || template === 'celdas' ? 'mul' : 'div';
  let o: Op | null = null;
  for (let attempt = 0; attempt < 500 && !o; attempt++) {
    const { a10, b10 } = pickCoefs(rng, level, op);
    let n1: number;
    let n2: number;
    switch (template) {
      case 'lote': // masa de cada grano a·10^n1 (pequeña) y número de granos b·10^n2
        n1 = -rng.int(2, 6);
        n2 = rng.int(3, 8);
        break;
      case 'celdas':
        n1 = rng.int(3, 8);
        n2 = rng.int(2, 6);
        break;
      case 'fibra': // longitud total a·10^n1 (n1 negativo) y segmento b·10^n2 mucho más pequeño
        n1 = -rng.int(2, 4);
        n2 = n1 - rng.int(2, 6);
        break;
      default: // archivo a·10^n1 bytes y rapidez b·10^n2 bytes/s
        n1 = rng.int(6, 11);
        n2 = rng.int(2, n1 - 2);
    }
    const c = buildOp(op, a10, b10, n1, n2);
    if (c && !badExponents(c)) o = c;
  }
  if (!o) throw new Error('problema: sin combinación válida');

  const a = fmt.num(o.a10 / 10);
  const b = fmt.num(o.b10 / 10);
  let text: string;
  let plan: SolutionStep;
  switch (template) {
    case 'lote':
      text = r`Cada grano de arena tiene una masa de $${a} \times ${ten(o.n1)}$ gramos y ${name} tiene un lote de $${b} \times ${ten(o.n2)}$ granos. ¿Cuál es la masa total del lote, en gramos?`;
      plan = step(r`Para la masa total hay que **multiplicar** la masa de cada grano por el número de granos.`, r`(${a} \times ${ten(o.n1)})(${b} \times ${ten(o.n2)})`);
      break;
    case 'celdas':
      text = r`Una pastilla de memoria tiene $${a} \times ${ten(o.n1)}$ celdas y ${name} usa $${b} \times ${ten(o.n2)}$ pastillas en un equipo. ¿Cuántas celdas hay en total?`;
      plan = step(r`Para el total hay que **multiplicar** las celdas por pastilla por el número de pastillas.`, r`(${a} \times ${ten(o.n1)})(${b} \times ${ten(o.n2)})`);
      break;
    case 'fibra':
      text = r`Una fibra mide $${a} \times ${ten(o.n1)}$ metros y se corta en segmentos iguales de $${b} \times ${ten(o.n2)}$ metros cada uno. ¿Cuántos segmentos salen?`;
      plan = step(r`Para saber cuántos segmentos caben hay que **dividir** la longitud total entre la longitud de cada segmento.`, r`\frac{${a} \times ${ten(o.n1)}}{${b} \times ${ten(o.n2)}}`);
      break;
    default:
      text = r`${name} descarga un archivo de $${a} \times ${ten(o.n1)}$ bytes con una conexión que transfiere $${b} \times ${ten(o.n2)}$ bytes por segundo. ¿Cuántos segundos tarda la descarga?`;
      plan = step(r`El tiempo es el tamaño del archivo **dividido** entre la rapidez de transferencia.`, r`\frac{${a} \times ${ten(o.n1)}}{${b} \times ${ten(o.n2)}}`);
  }
  return {
    variant: 'problema',
    statement: `${text} ${FORMAT_RES}`,
    answer: sciAnswer(o.coef, o.exp),
    answerLatex: sciTex(o.coef, o.exp),
    oracle: opOracle(o),
    solution: opSteps(o, plan),
    hints: [
      r`Decide primero si hay que multiplicar o dividir, y plantea la operación con los dos números en notación científica.`,
      r`Opera los coeficientes por un lado y los exponentes de $10$ por otro; al final ajusta para que el coeficiente quede entre $1$ y $10$.`,
    ],
    seconds: level === 1 ? 70 : 100,
    calc: true,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/notacion-cientifica',

  lesson: {
    intro: r`La **notación científica** escribe números muy grandes o muy pequeños como $c \times 10^{n}$, con $1 \le c < 10$ y $n$ un entero. El exponente $n$ dice cuántos lugares hay que correr el punto decimal, y las leyes de los exponentes hacen que multiplicar y dividir sea tan fácil como operar los coeficientes por un lado y los exponentes por otro.`,

    visual: {
      text: r`En la primera tabla mira el recorrido del punto decimal. En $45\,000\,000$ el punto sale del final y avanza \azul{7 lugares a la izquierda} hasta quedar después del $4$: por eso el exponente es $\azul{7}$ (positivo, el número es grande). En $0.00032$ el punto avanza \rojo{4 lugares a la derecha} hasta quedar después del $3$: el exponente es $\rojo{-4}$ (negativo, el número es menor que $1$). La segunda tabla muestra que cada potencia de $10$ es un $1$ con tantos ceros como indica el exponente. En la tercera, los \azul{coeficientes} se multiplican por un lado y los \rojo{exponentes} se suman por otro.`,
      figures: [
        {
          figure: table({
            headers: [r`Número`, r`Recorrido del punto`, r`Notación científica`],
            rows: [
              [r`$45\,000\,000$`, r`\azul{7 lugares a la izquierda}`, r`$4.5 \times 10^{\azul{7}}$`],
              [r`$0.00032$`, r`\rojo{4 lugares a la derecha}`, r`$3.2 \times 10^{\rojo{-4}}$`],
              [r`$6\,300$`, r`\azul{3 lugares a la izquierda}`, r`$6.3 \times 10^{\azul{3}}$`],
            ],
            alt: `Tabla con tres números y su notación científica. Cuarenta y cinco millones: el punto se mueve siete lugares a la izquierda, cuatro punto cinco por diez a la siete. Treinta y dos cienmilésimos: cuatro lugares a la derecha, tres punto dos por diez a la menos cuatro. Seis mil trescientos: tres lugares a la izquierda, seis punto tres por diez a la tres.`,
          }),
          caption: r`A la izquierda: exponente positivo (número grande). A la derecha: exponente negativo (número pequeño).`,
        },
        {
          figure: table({
            headers: [r`Potencia`, r`Número`],
            rows: [
              [r`$10^{\azul{3}}$`, r`$1\,\azul{000}$ (tres ceros)`],
              [r`$10^{\azul{6}}$`, r`$1\,\azul{000}\,\azul{000}$ (seis ceros)`],
              [r`$10^{\rojo{-1}}$`, r`$0.1$`],
              [r`$10^{\rojo{-3}}$`, r`$0.001$ (el $1$ en el tercer lugar decimal)`],
            ],
            alt: `Tabla de potencias de diez: diez a la tres es mil, con tres ceros; diez a la seis es un millón, con seis ceros; diez a la menos uno es cero punto uno; diez a la menos tres es cero punto cero cero uno.`,
          }),
          caption: r`Exponente positivo: tantos ceros como indica. Exponente negativo: el $1$ queda en ese lugar decimal.`,
        },
        {
          figure: table({
            headers: [r`Operación`, r`Coeficientes`, r`Potencias de 10`, r`Resultado`],
            rows: [
              [r`$(3 \times 10^{4})(2 \times 10^{5})$`, r`\azul{$3 \cdot 2 = 6$}`, r`\rojo{$10^{4+5} = 10^{9}$}`, r`$6 \times 10^{9}$`],
              [r`$\dfrac{8 \times 10^{7}}{2 \times 10^{3}}$`, r`\azul{$8 \div 2 = 4$}`, r`\rojo{$10^{7-3} = 10^{4}$}`, r`$4 \times 10^{4}$`],
            ],
            alt: `Tabla con un producto y un cociente en notación científica. En el producto se multiplican los coeficientes tres por dos igual seis y se suman los exponentes cuatro más cinco igual nueve. En el cociente se dividen ocho entre dos igual cuatro y se restan siete menos tres igual cuatro.`,
          }),
          caption: r`Coeficientes por un lado, potencias de $10$ por otro.`,
        },
      ],
    },

    auditory: {
      script:
        'La notación científica es una forma corta de escribir números enormes o diminutos. Se escribe un número entre uno y diez, multiplicado por una potencia de diez. ' +
        'Por ejemplo, cuarenta y cinco millones es cuatro punto cinco por diez a la siete. El exponente cuenta cuántos lugares corres el punto decimal. ' +
        'Si el número original es grande, el punto se corre hacia la izquierda y el exponente es positivo. Si el número es menor que uno, el punto se corre hacia la derecha y el exponente es negativo. ' +
        'Para multiplicar dos números en notación científica, multiplicas los números de adelante y sumas los exponentes de diez. Para dividir, divides los de adelante y restas los exponentes. ' +
        'Al final revisa algo importante: el número de adelante debe quedar entre uno y diez. Si te salió, por ejemplo, doce, lo conviertes en uno punto dos y subes el exponente en una unidad. ' +
        'Si te salió cero punto cinco, lo conviertes en cinco y bajas el exponente en una unidad.',
      mnemonic: 'Grande, exponente positivo; pequeño, exponente negativo. Y el número de adelante, siempre entre uno y diez.',
      selfTalk: 'Explica en voz alta cómo decides si el exponente de diez es positivo o negativo, usando un número grande y uno pequeño como ejemplo.',
    },

    reading: {
      text: r`**Definición.** Un número positivo $N$ está en notación científica si se escribe como

$$N = c \times 10^{n}, \qquad 1 \le c < 10, \quad n \in \Z.$$

Para un número negativo se antepone el signo: $-c \times 10^{n}$.

**De decimal a científica.**

1. Mueve el punto decimal hasta dejar una sola cifra distinta de cero antes de él; esa cifra con lo que sigue es el coeficiente $c$.
2. Cuenta cuántos lugares lo moviste. Si fue a la izquierda, $n$ es positivo; si fue a la derecha, $n$ es negativo.

**De científica a decimal.** Si $n > 0$, mueve el punto $n$ lugares a la derecha; si $n < 0$, mueve el punto $|n|$ lugares a la izquierda. Completa con ceros cuando falten cifras.

**Producto y cociente.**

$$(a \times 10^{m})(b \times 10^{n}) = (ab) \times 10^{m+n}, \qquad \frac{a \times 10^{m}}{b \times 10^{n}} = \frac{a}{b} \times 10^{m-n}.$$

Después de operar, **normaliza**: si el coeficiente resulta $\ge 10$, divídelo entre $10$ y suma $1$ al exponente; si resulta $< 1$, multiplícalo por $10$ y resta $1$ al exponente.

**Notas.**

- $10^{-n} = \dfrac{1}{10^{n}}$, por eso los exponentes negativos dan números menores que $1$.
- $45 \times 10^{3}$ no está en notación científica (el coeficiente no está entre $1$ y $10$): es $4.5 \times 10^{4}$.
- El número $0$ no se puede escribir en notación científica.`,
      terms: [
        { term: 'Coeficiente (mantisa)', def: r`El factor $c$ de $c \times 10^{n}$; cumple $1 \le c < 10$.` },
        { term: 'Orden de magnitud', def: r`El exponente $n$ de la potencia de $10$: indica «qué tan grande» es el número.` },
        { term: 'Normalizar', def: r`Ajustar coeficiente y exponente para que el coeficiente quede entre $1$ y $10$ sin cambiar el valor del número.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $c$ y $n$ **construye** números: la curva \azul{azul} es $y = c \cdot 10^{x}$ y el punto \rojo{rojo} marca el número $c \times 10^{n}$. Antes de mover, **predice**: si dejas $c = 4.5$ y pasas $n$ de $2$ a $3$, ¿por cuánto se multiplica el número? Comprueba con la lectura numérica. Luego consigue $0.045$, $450$ y $45\,000$ moviendo solo $n$ (¿qué le pasa al punto decimal en cada caso?). Por último, elige tú un número y escríbelo en notación científica en una hoja; verifica con los deslizadores.`,
      explore: {
        params: [
          { name: 'c', label: 'c', min: 1, max: 9.9, step: 0.1, value: 4.5 },
          { name: 'n', label: 'n', min: -2, max: 2, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-80, 1100],
          fns: [{ expr: 'c*10^x', color: 'azul' }],
          points: [{ x: 'n', y: 'c*10^n', color: 'rojo' }],
          alt: `Curva azul y igual a c por diez a la equis, creciente, y un punto rojo sobre ella en equis igual a n. El punto sube o baja diez veces por cada unidad que cambia n.`,
        }),
        readouts: [
          { label: r`Número $c \times 10^{n}$`, expr: 'c*10^n', decimals: 3 },
          { label: r`Lugares que se mueve el punto`, expr: 'abs(n)', decimals: 0 },
        ],
        prompt: r`Mueve \rojo{$n$} una unidad: el número se multiplica (o divide) entre $10$. Mueve $c$: el número cambia, pero no su orden de magnitud mientras $c$ siga entre $1$ y $10$.`,
      },
    },

    formulas: [
      r`N = c \times 10^{n}, \quad 1 \le c < 10, \; n \in \Z`,
      r`(a \times 10^{m})(b \times 10^{n}) = ab \times 10^{m+n}`,
      r`\dfrac{a \times 10^{m}}{b \times 10^{n}} = \dfrac{a}{b} \times 10^{m-n}`,
      r`10^{-n} = \dfrac{1}{10^{n}}`,
    ],

    mistakes: [
      {
        wrong: r`$45\,000 = 45 \times 10^{3}$`,
        right: r`$45\,000 = 4.5 \times 10^{4}$`,
        why: r`En notación científica el coeficiente debe estar entre $1$ y $10$. $45 \times 10^{3}$ vale lo mismo, pero no está normalizado: corre el punto una vez más y sube el exponente.`,
      },
      {
        wrong: r`$0.0032 = 3.2 \times 10^{3}$`,
        right: r`$0.0032 = 3.2 \times 10^{-3}$`,
        why: r`Un número menor que $1$ tiene exponente negativo: el punto se corre a la derecha. Si el exponente fuera positivo, el número sería mayor que $1$.`,
      },
      {
        wrong: r`$(2 \times 10^{3})(6 \times 10^{4}) = 12 \times 10^{12}$`,
        right: r`$(2 \times 10^{3})(6 \times 10^{4}) = 1.2 \times 10^{8}$`,
        why: r`Los exponentes de $10$ se **suman** ($3 + 4 = 7$), no se multiplican; después $12 \times 10^{7}$ se normaliza a $1.2 \times 10^{8}$.`,
      },
    ],

    realWorld: r`Los científicos usan notación científica para cantidades extremas: la distancia de la Tierra al Sol es de aproximadamente $1.5 \times 10^{8}$ kilómetros y la masa de un electrón, de aproximadamente $9.11 \times 10^{-31}$ kilogramos. Las calculadoras la muestran como «E».`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'a-decimal':
        return aDecimal(rng, level);
      case 'operar':
        return operar(rng, level);
      case 'problema':
        return problema(rng, level);
      default:
        return aCientifica(rng, level);
    }
  },
});

