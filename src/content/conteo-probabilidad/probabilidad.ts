/**
 * Probabilidad de un evento: resultados igualmente probables (casos favorables
 * entre casos posibles), dos dados, complemento («al menos uno») y probabilidad
 * con combinaciones.
 */
import { defineTopic, r, ans, step, fmt, table, Frac, gcd, comb, isPrime } from '@/content/kit';
import type { Level, Problem, Rng, Figure } from '@/core/types';

const VARIANTS = ['uniforme', 'dos-dados', 'complemento', 'con-conteo'] as const;
type Variant = (typeof VARIANTS)[number];

/** `\frac{f}{t}` y, si se puede reducir, `= \frac{f'}{t'}`. */
function fracChain(f: number, t: number): string {
  const g = gcd(f, t);
  const raw = r`\frac{${fmt.thousands(f)}}{${fmt.thousands(t)}}`;
  return g === 1 ? raw : `${raw} = ${r`\frac{${fmt.thousands(f / g)}}{${fmt.thousands(t / g)}}`}`;
}

/** Conjunto en LaTeX: `\{1, 2, 3\}`. */
function setTex(items: (number | string)[]): string {
  return String.raw`\{${items.join(', ')}\}`;
}

const instruction = r`Escribe la respuesta como fracción simplificada.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: resultados igualmente probables                                */
/* -------------------------------------------------------------------------- */

const LETTER_WORDS_L1 = ['CALCULO', 'ECUACION', 'FUNCION', 'DERIVADA', 'INTEGRAL', 'TRIANGULO'];
const LETTER_WORDS_L2 = ['MATEMATICAS', 'ESTADISTICA', 'PROBABILIDAD', 'PRECALCULO', 'LOGARITMO', 'POLINOMIO'];
const VOWELS = 'AEIOU';

interface UniformCase {
  statement: string;
  /** Descripción del espacio muestral (paso 1). */
  space: string;
  total: number;
  /** Texto con los casos favorables (paso 2). */
  favorableText: string;
  favorable: number;
}

function diceCase(rng: Rng, level: Level): UniformCase {
  const N = level === 1 ? 6 : level === 2 ? rng.pick([6, 8, 10]) : rng.pick([8, 10, 12, 20]);
  const all = Array.from({ length: N }, (_, i) => i + 1);
  type Ev = { q: string; pred: (v: number) => boolean };
  const evs: Ev[] = [];
  if (level === 1) {
    const t = rng.int(2, 5);
    evs.push({ q: 'sea un número par', pred: (v) => v % 2 === 0 });
    evs.push({ q: 'sea un número impar', pred: (v) => v % 2 === 1 });
    evs.push({ q: `sea mayor que ${t}`, pred: (v) => v > t });
    evs.push({ q: `sea menor que ${t + 1}`, pred: (v) => v < t + 1 });
    evs.push({ q: 'sea múltiplo de 3', pred: (v) => v % 3 === 0 });
  } else {
    const t = rng.int(2, N - 2);
    const m = rng.pick([3, 4, 5]);
    evs.push({ q: `sea mayor que ${t}`, pred: (v) => v > t });
    evs.push({ q: `sea menor o igual que ${t}`, pred: (v) => v <= t });
    evs.push({ q: `sea múltiplo de ${m}`, pred: (v) => v % m === 0 });
    evs.push({ q: 'sea un número primo', pred: (v) => isPrime(v) });
    evs.push({ q: 'sea un cuadrado perfecto', pred: (v) => Number.isInteger(Math.sqrt(v)) });
    if (level === 3) evs.push({ q: `sea un divisor de ${N}`, pred: (v) => N % v === 0 });
    if (level === 3) evs.push({ q: `no sea múltiplo de ${m}`, pred: (v) => v % m !== 0 });
  }
  let ev = rng.pick(evs);
  for (let i = 0; i < 40; i++) {
    const f = all.filter(ev.pred).length;
    if (f >= 1 && f < N && !(level >= 2 && 2 * f === N && rng.bool(0.8))) break;
    ev = rng.pick(evs);
  }
  const fav = all.filter(ev.pred);
  const die = N === 6 ? 'un dado justo de seis caras' : `un dado justo de ${N} caras, numeradas del 1 al ${N}`;
  return {
    statement: `Se lanza ${die}. ¿Cuál es la probabilidad de que el resultado ${ev.q}? ${instruction}`,
    space: `Hay $${N}$ resultados posibles, $1, 2, \\ldots, ${N}$, todos igualmente probables.`,
    total: N,
    favorableText: `Los resultados que cumplen son $${setTex(fav)}$.`,
    favorable: fav.length,
  };
}

function tokenCase(rng: Rng, level: Level): UniformCase {
  const N = level === 1 ? rng.int(10, 12) : level === 2 ? rng.int(12, 20) : rng.int(20, 30);
  const all = Array.from({ length: N }, (_, i) => i + 1);
  type Ev = { q: string; pred: (v: number) => boolean };
  const m = rng.pick([2, 3, 4, 5]);
  const [a, b] = rng.pick([[2, 3], [2, 5], [3, 5]] as const);
  const evs: Ev[] = [
    { q: `sea múltiplo de ${m}`, pred: (v) => v % m === 0 },
    { q: 'sea un número primo', pred: (v) => isPrime(v) },
    { q: 'sea un cuadrado perfecto', pred: (v) => Number.isInteger(Math.sqrt(v)) },
  ];
  if (level >= 2) {
    const t = rng.int(Math.floor(N / 2), N - 3);
    evs.push({ q: `sea mayor que ${t}`, pred: (v) => v > t });
  }
  if (level === 3) evs.push({ q: `sea múltiplo de ${a} o de ${b}`, pred: (v) => v % a === 0 || v % b === 0 });
  if (level === 3) evs.push({ q: `no sea múltiplo de ${m}`, pred: (v) => v % m !== 0 });
  let ev = rng.pick(evs);
  for (let i = 0; i < 40; i++) {
    const f = all.filter(ev.pred).length;
    if (f >= 1 && f < N && (level >= 2 ? 2 * f !== N : true)) break;
    ev = rng.pick(evs);
  }
  const fav = all.filter(ev.pred);
  return {
    statement: `Una urna contiene ${N} fichas numeradas del 1 al ${N}. Se saca una ficha al azar. ¿Cuál es la probabilidad de que el número ${ev.q}? ${instruction}`,
    space: `Hay $${N}$ fichas, todas con la misma probabilidad de salir: $${N}$ resultados posibles.`,
    total: N,
    favorableText: `Los números que cumplen son $${setTex(fav)}$.`,
    favorable: fav.length,
  };
}

function marbleCase(rng: Rng, level: Level): UniformCase {
  const colors = ['rojas', 'azules', 'verdes', 'amarillas'];
  const nColors = level === 1 ? 2 : level === 2 ? 3 : rng.pick([3, 4]);
  const names = colors.slice(0, nColors);
  const singular: Record<string, string> = { rojas: 'roja', azules: 'azul', verdes: 'verde', amarillas: 'amarilla' };
  let counts: number[] = [];
  for (let i = 0; i < 40; i++) {
    counts = names.map(() => rng.int(1, level === 1 ? 5 : 6));
    const t = counts.reduce((x, y) => x + y, 0);
    if (t >= 6 && t <= (level === 1 ? 10 : 18)) break;
  }
  const total = counts.reduce((x, y) => x + y, 0);
  const pairEvent = level >= 2 && rng.bool(0.6);
  let idx: number[];
  let q: string;
  if (pairEvent) {
    idx = rng.pickN([...names.keys()], 2).sort((x, y) => x - y);
    q = `sea ${singular[names[idx[0]]]} o ${singular[names[idx[1]]]}`;
  } else {
    idx = [rng.int(0, nColors - 1)];
    q = `sea ${singular[names[idx[0]]]}`;
  }
  const fav = idx.reduce((s, i) => s + counts[i], 0);
  const listing = fmt.list(names.map((c, i) => `${counts[i]} ${c}`));
  return {
    statement: `Una bolsa contiene ${total} canicas: ${listing}. Se saca una canica al azar. ¿Cuál es la probabilidad de que ${q}? ${instruction}`,
    space: `En total hay $${counts.join(' + ')} = ${total}$ canicas, todas con la misma probabilidad de salir: $${total}$ resultados posibles.`,
    total,
    favorableText:
      idx.length === 1
        ? `Hay $${fav}$ canicas ${names[idx[0]]}.`
        : `Las canicas que cumplen son ${fmt.list(idx.map((i) => `$${counts[i]}$ ${names[i]}`))}: $${idx.map((i) => counts[i]).join(' + ')} = ${fav}$ canicas.`,
    favorable: fav,
  };
}

function letterCase(rng: Rng, level: Level): UniformCase {
  const word = rng.pick(level === 1 ? LETTER_WORDS_L1 : LETTER_WORDS_L2);
  const letters = [...word];
  const counts = new Map<string, number>();
  for (const ch of letters) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const vowels = letters.filter((c) => VOWELS.includes(c)).length;
  const repeated = [...counts.entries()].filter(([, c]) => c >= 2).map(([ch]) => ch);
  const kind = level >= 2 && repeated.length > 0 && rng.bool(0.5) ? 'letra' : rng.pick(['vocal', 'consonante']);
  let q: string;
  let fav: number;
  let favText: string;
  if (kind === 'letra') {
    const ch = rng.pick(repeated);
    fav = counts.get(ch) ?? 0;
    q = `sea la letra ${ch}`;
    favText = `La letra $${ch}$ aparece $${fav}$ veces en la palabra, así que hay $${fav}$ casos favorables.`;
  } else if (kind === 'vocal') {
    fav = vowels;
    q = 'sea una vocal';
    const vs = letters.filter((c) => VOWELS.includes(c));
    favText = `Las vocales de la palabra son ${vs.join(', ')}: $${fav}$ casos favorables (cada aparición cuenta).`;
  } else {
    fav = letters.length - vowels;
    q = 'sea una consonante';
    const cs = letters.filter((c) => !VOWELS.includes(c));
    favText = `Las consonantes de la palabra son ${cs.join(', ')}: $${fav}$ casos favorables (cada aparición cuenta).`;
  }
  return {
    statement: `Se escribe cada letra de la palabra ${word} en una tarjeta idéntica y se saca una tarjeta al azar. ¿Cuál es la probabilidad de que la letra ${q}? ${instruction}`,
    space: `La palabra tiene $${letters.length}$ letras (se cuentan las repetidas), cada una en su propia tarjeta: $${letters.length}$ resultados igualmente probables.`,
    total: letters.length,
    favorableText: favText,
    favorable: fav,
  };
}

function uniforme(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['dado', 'dado', 'fichas', 'canicas', 'letras'] as const);
  let c: UniformCase;
  if (kind === 'dado') c = diceCase(rng, level);
  else if (kind === 'fichas') c = tokenCase(rng, level);
  else if (kind === 'canicas') c = marbleCase(rng, level);
  else c = letterCase(rng, level);

  const f = Frac.of(c.favorable, c.total);
  return {
    variant: 'uniforme',
    statement: c.statement,
    answer: ans.frac(f.n, f.d),
    oracle: { kind: 'value', expr: `${c.favorable}/${c.total}` },
    seconds: 45,
    hints: [
      r`Cuando todos los resultados son igualmente probables, $P = \dfrac{\text{casos favorables}}{\text{casos posibles}}$.`,
      r`Cuenta con cuidado cuántos resultados cumplen la condición y cuántos hay en total.`,
    ],
    solution: [
      step(r`Cuenta los casos posibles. ${c.space}`, r`n(S) = ${c.total}`),
      step(
        r`Cuenta los casos favorables, es decir, los resultados que cumplen lo que se pide. ${c.favorableText}`,
        r`n(A) = ${c.favorable}`,
        { prompt: r`¿Cuántos casos favorables hay?`, answer: ans.num(c.favorable) },
      ),
      step(
        r`La probabilidad es casos favorables entre casos posibles. Simplifica la fracción si se puede.`,
        r`P(A) = \frac{n(A)}{n(S)} = ${fracChain(c.favorable, c.total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: dos dados                                                      */
/* -------------------------------------------------------------------------- */

function sumTable(): Figure {
  const faces = [1, 2, 3, 4, 5, 6];
  return table({
    headers: [r`\azul{Dado 1} \ \rojo{Dado 2}`, ...faces.map((f) => r`\rojo{${f}}`)],
    rows: faces.map((a) => [r`\azul{${a}}`, ...faces.map((b) => `${a + b}`)]),
    alt: `Tabla de sumas de dos dados. Las filas son el resultado del primer dado, de uno a seis, las columnas el del segundo dado, y cada casilla contiene la suma de ambos. Hay treinta y seis casillas.`,
  });
}

function waysSum(s: number): number {
  return s < 2 || s > 12 ? 0 : 6 - Math.abs(s - 7);
}

interface DiceEvent {
  q: string;
  pred: (a: number, b: number) => boolean;
  bySum: boolean;
}

function dosDados(rng: Rng, level: Level): Problem {
  const evs: DiceEvent[] = [];
  if (level === 1) {
    const s = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 11]);
    evs.push({ q: `la suma de los resultados sea ${s}`, pred: (a, b) => a + b === s, bySum: true });
  } else if (level === 2) {
    const s = rng.int(4, 9);
    evs.push({ q: `la suma de los resultados sea mayor que ${s}`, pred: (a, b) => a + b > s, bySum: true });
    evs.push({ q: `la suma de los resultados sea menor o igual que ${s}`, pred: (a, b) => a + b <= s, bySum: true });
    evs.push({ q: 'la suma de los resultados sea un múltiplo de 3', pred: (a, b) => (a + b) % 3 === 0, bySum: true });
    evs.push({ q: 'los dos dados muestren el mismo número', pred: (a, b) => a === b, bySum: false });
  } else {
    const p = rng.pick([6, 12]);
    evs.push({ q: 'la suma de los resultados sea un número primo', pred: (a, b) => isPrime(a + b), bySum: true });
    evs.push({ q: `el producto de los resultados sea ${p}`, pred: (a, b) => a * b === p, bySum: false });
    evs.push({ q: 'el producto de los resultados sea un número impar', pred: (a, b) => (a * b) % 2 === 1, bySum: false });
    evs.push({ q: 'los resultados difieran exactamente en 2', pred: (a, b) => Math.abs(a - b) === 2, bySum: false });
    evs.push({ q: 'los resultados difieran exactamente en 3', pred: (a, b) => Math.abs(a - b) === 3, bySum: false });
  }
  const ev = rng.pick(evs);

  const pairs: [number, number][] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (ev.pred(a, b)) pairs.push([a, b]);
  const fav = pairs.length;
  const f = Frac.of(fav, 36);

  let detail: string;
  let mathDetail: string;
  if (ev.bySum) {
    const sums = [...new Set(pairs.map(([a, b]) => a + b))].sort((x, y) => x - y);
    detail = `Cuenta cuántas formas hay de obtener cada suma que cumple: ${sums.map((s) => `la suma $${s}$ sale de $${waysSum(s)}$ ${waysSum(s) === 1 ? 'forma' : 'formas'}`).join('; ')}.`;
    mathDetail = sums.length === 1 ? r`n(A) = ${fav}` : r`${sums.map((s) => waysSum(s)).join(' + ')} = ${fav}`;
  } else {
    detail = `Lista las parejas (primer dado, segundo dado) que cumplen: ${pairs.map(([a, b]) => `$(${a}, ${b})$`).join(', ')}.`;
    mathDetail = r`n(A) = ${fav}`;
  }

  return {
    variant: 'dos-dados',
    statement: `Se lanzan dos dados justos de seis caras, uno rojo y otro azul. ¿Cuál es la probabilidad de que ${ev.q}? ${instruction}`,
    figure: level === 1 ? sumTable() : undefined,
    answer: ans.frac(f.n, f.d),
    oracle: { kind: 'value', expr: `${fav}/36` },
    seconds: 70,
    hints: [
      r`Cada dado tiene $6$ resultados; los dos dados juntos tienen $6 \cdot 6$ resultados, todos igualmente probables (el dado rojo y el azul se distinguen).`,
      ev.bySum
        ? r`Cuenta de cuántas formas se obtiene cada suma: por ejemplo, la suma $7$ se obtiene de $6$ formas.`
        : r`Lista las parejas (resultado del dado rojo, resultado del dado azul) que cumplen la condición y cuéntalas.`,
    ],
    solution: [
      step(
        r`Cuenta los casos posibles. Cada dado tiene $6$ resultados, así que por el principio de multiplicación hay $6 \cdot 6 = 36$ parejas, todas igualmente probables (los dados se distinguen: $(2, 5)$ y $(5, 2)$ son resultados distintos).`,
        r`n(S) = 6 \cdot 6 = 36`,
        undefined,
        ev.bySum ? sumTable() : undefined,
      ),
      step(r`Cuenta los casos favorables. ${detail}`, mathDetail, {
        prompt: r`¿Cuántos casos favorables hay?`,
        answer: ans.num(fav),
      }),
      step(
        r`Divide los casos favorables entre los posibles y simplifica.`,
        r`P(A) = \frac{n(A)}{n(S)} = ${fracChain(fav, 36)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: complemento                                                    */
/* -------------------------------------------------------------------------- */

const DIRECT_CONTEXTS: [string, string][] = [
  ['La probabilidad de que un autobús llegue a tiempo es', 'el autobús **no** llegue a tiempo'],
  ['La probabilidad de que mañana llueva es', 'mañana **no** llueva'],
  ['La probabilidad de que una pieza salga defectuosa es', 'la pieza **no** salga defectuosa'],
  ['La probabilidad de que un equipo gane su próximo partido es', 'el equipo **no** gane su próximo partido'],
  ['La probabilidad de que un estudiante apruebe el examen es', 'el estudiante **no** apruebe el examen'],
];

function complemento(rng: Rng, level: Level): Problem {
  // Nivel 1: complemento directo. Niveles 2 y 3: «al menos uno» y casos con dados.
  if (level === 1) {
    const [lead, neg] = rng.pick(DIRECT_CONTEXTS);
    if (rng.bool(0.6)) {
      const b = rng.int(5, 12);
      let a = rng.int(1, b - 1);
      for (let i = 0; i < 40 && gcd(a, b) !== 1; i++) a = rng.int(1, b - 1);
      if (gcd(a, b) !== 1) a = 1;
      const f = Frac.of(b - a, b);
      return {
        variant: 'complemento',
        statement: `${lead} $\\frac{${a}}{${b}}$. ¿Cuál es la probabilidad de que ${neg}? ${instruction}`,
        answer: ans.frac(f.n, f.d),
        oracle: { kind: 'value', expr: `1 - ${a}/${b}` },
        seconds: 40,
        hints: [
          r`El evento y su complemento no pueden ocurrir a la vez, y uno de los dos ocurre siempre: sus probabilidades suman $1$.`,
          r`Resta de $1$ la probabilidad dada, escribiendo $1$ como una fracción con el mismo denominador.`,
        ],
        solution: [
          step(
            r`El evento «no ocurre» es el **complemento** del evento «ocurre». Como uno de los dos siempre sucede, sus probabilidades suman $1$.`,
            r`P(\text{no ocurre}) = 1 - P(\text{ocurre})`,
          ),
          step(
            r`Escribe $1$ con el denominador $${b}$ y resta.`,
            r`1 - \frac{${a}}{${b}} = \frac{${b}}{${b}} - \frac{${a}}{${b}} = \frac{${b - a}}{${b}}`,
            { prompt: r`¿Cuánto vale $${b} - ${a}$?`, answer: ans.num(b - a) },
          ),
          step(r`La probabilidad pedida es $${f.toLatex()}$.`),
        ],
      };
    }
    const x = rng.pick([5, 8, 12, 15, 18, 22, 27, 35, 38, 42, 45, 55, 62, 65, 72, 85, 88]);
    const p = x / 100;
    const q = (100 - x) / 100;
    return {
      variant: 'complemento',
      statement: `${lead} $${p}$. ¿Cuál es la probabilidad de que ${neg}? Escribe la respuesta como número decimal.`,
      answer: ans.num(q),
      oracle: { kind: 'value', expr: `1 - ${p}` },
      seconds: 35,
      hints: [
        r`El evento y su complemento no pueden ocurrir a la vez y uno de los dos ocurre siempre: sus probabilidades suman $1$.`,
        r`Calcula $1 - ${p}$.`,
      ],
      solution: [
        step(
          r`El evento «no ocurre» es el **complemento** del evento «ocurre». Como uno de los dos siempre sucede, sus probabilidades suman $1$.`,
          r`P(\text{no ocurre}) = 1 - P(\text{ocurre})`,
        ),
        step(r`Resta.`, r`1 - ${p} = ${q}`, { prompt: r`¿Cuánto vale $1 - ${p}$?`, answer: ans.num(q) }),
        step(r`La probabilidad pedida es $${q}$.`),
      ],
    };
  }

  const kind = rng.pick(
    level === 2
      ? (['moneda', 'dados', 'adivinar', 'suma'] as const)
      : (['moneda', 'dados', 'adivinar', 'hijos', 'suma'] as const),
  );

  if (kind === 'suma') {
    const low = rng.bool();
    const s = low ? rng.int(3, 5) : rng.int(9, 11);
    const opposite = low ? `la suma sea menor que ${s}` : `la suma sea mayor que ${s}`;
    const q = low ? `la suma de los resultados sea al menos ${s}` : `la suma de los resultados sea a lo más ${s}`;
    const compSums = low
      ? Array.from({ length: s - 2 }, (_, i) => i + 2)
      : Array.from({ length: 12 - s }, (_, i) => s + 1 + i);
    const comp = compSums.reduce((acc, v) => acc + waysSum(v), 0);
    const fav = 36 - comp;
    const f = Frac.of(fav, 36);
    return {
      variant: 'complemento',
      statement: `Se lanzan dos dados justos de seis caras. ¿Cuál es la probabilidad de que ${q}? ${instruction}`,
      answer: ans.frac(f.n, f.d),
      oracle: { kind: 'value', expr: `1 - ${comp}/36` },
      seconds: 80,
      hints: [
        r`Es más corto contar el complemento («${opposite}»), que tiene pocos casos.`,
        r`Hay $36$ resultados posibles en total; resta de $1$ la probabilidad del complemento.`,
      ],
      solution: [
        step(
          r`Contar directamente las sumas que cumplen sería largo. Es más fácil usar el **complemento**: ${opposite}. Hay $36$ resultados posibles en total.`,
          r`P(A) = 1 - P(A^{c})`,
        ),
        step(
          r`Cuenta los casos del complemento: ${compSums.map((v) => `la suma $${v}$ sale de $${waysSum(v)}$ ${waysSum(v) === 1 ? 'forma' : 'formas'}`).join('; ')}.`,
          r`${compSums.map((v) => waysSum(v)).join(' + ')} = ${comp}`,
          { prompt: r`¿Cuántos casos tiene el complemento?`, answer: ans.num(comp) },
        ),
        step(
          r`Resta de $1$ la probabilidad del complemento.`,
          r`P(A) = 1 - \frac{${comp}}{36} = \frac{${36 - comp}}{36} = ${f.toLatex()}`,
        ),
      ],
    };
  }

  // «Al menos uno» con n intentos independientes y b resultados igualmente probables por intento.
  let a: number; // casos «fallidos» por intento
  let b: number; // casos totales por intento
  let n: number;
  let statement: string;
  let none: string; // descripción de «ninguno»
  let trial: string;
  if (kind === 'moneda') {
    n = level === 2 ? rng.int(3, 4) : rng.int(5, 6);
    const side = rng.pick(['cara', 'cruz']);
    a = 1;
    b = 2;
    statement = `Se lanza una moneda justa ${n} veces. ¿Cuál es la probabilidad de obtener **al menos una ${side}**? ${instruction}`;
    none = `ninguna ${side}, es decir, todas las veces sale ${side === 'cara' ? 'cruz' : 'cara'}`;
    trial = `cada lanzamiento tiene $2$ resultados (cara o cruz)`;
  } else if (kind === 'dados') {
    n = level === 2 ? 2 : rng.int(3, 4);
    const face = rng.int(1, 6);
    a = 5;
    b = 6;
    statement = `Se lanzan ${n} dados justos de seis caras. ¿Cuál es la probabilidad de que **al menos un dado** muestre un ${face}? ${instruction}`;
    none = `ningún dado muestra un ${face}, es decir, cada dado muestra uno de los otros $5$ números`;
    trial = `cada dado tiene $6$ resultados`;
  } else if (kind === 'adivinar') {
    n = level === 2 ? 3 : rng.int(3, 4);
    a = 3;
    b = 4;
    statement = `Un examen tiene ${n} preguntas de opción múltiple con $4$ opciones cada una, y solo una opción es correcta. Si respondes todas al azar, ¿cuál es la probabilidad de acertar **al menos una**? ${instruction}`;
    none = `fallar todas, es decir, en cada pregunta elegir una de las $3$ opciones incorrectas`;
    trial = `cada pregunta tiene $4$ opciones`;
  } else {
    n = rng.int(4, 5);
    a = 1;
    b = 2;
    statement = `Una familia tiene ${n} hijos. Suponiendo que todas las combinaciones posibles de niños y niñas son igualmente probables, ¿cuál es la probabilidad de que **al menos uno** sea niña? ${instruction}`;
    none = `ninguna niña, es decir, todos los hijos son niños`;
    trial = `cada hijo tiene $2$ posibilidades (niño o niña)`;
  }

  const B = b ** n;
  const A = a ** n;
  const f = Frac.of(B - A, B);
  const prodB = Array(n).fill(b).join(' \\cdot ');
  const prodA = Array(n).fill(a).join(' \\cdot ');

  return {
    variant: 'complemento',
    statement,
    answer: ans.frac(f.n, f.d),
    oracle: { kind: 'value', expr: `1 - (${a}/${b})^${n}` },
    seconds: 90,
    hints: [
      r`«Al menos uno» agrupa muchos casos. Su complemento es «ninguno», que es un solo caso fácil de contar.`,
      r`Cuenta cuántos resultados hay en total y cuántos de ellos son «ninguno»; luego usa $P(A) = 1 - P(A^{c})$.`,
    ],
    solution: [
      step(
        r`Contar todos los casos de «al menos uno» sería largo. Usa el **complemento**: lo contrario de «al menos uno» es **${none}**.`,
        r`P(\text{al menos uno}) = 1 - P(\text{ninguno})`,
      ),
      step(
        r`Cuenta los casos posibles: ${trial}, y se repite $${n}$ veces. Por el principio de multiplicación:`,
        r`n(S) = ${prodB} = ${B}`,
      ),
      step(
        r`Cuenta los casos de «ninguno»: en cada intento hay $${a}$ ${a === 1 ? 'opción que cumple' : 'opciones que cumplen'}, y se repite $${n}$ veces.`,
        r`n(\text{ninguno}) = ${prodA} = ${A}`,
        { prompt: r`¿Cuántos casos tiene «ninguno»?`, answer: ans.num(A) },
      ),
      step(
        r`Resta de $1$ la probabilidad de «ninguno».`,
        r`P(\text{al menos uno}) = 1 - \frac{${A}}{${B}} = \frac{${B - A}}{${B}}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: probabilidad con combinaciones                                 */
/* -------------------------------------------------------------------------- */

function conConteo(rng: Rng, level: Level): Problem {
  const kind = rng.pick(
    level === 1 ? (['canicas', 'comite'] as const) : (['canicas', 'comite', 'loteria'] as const),
  );

  if (kind === 'loteria') {
    const k = level === 2 ? 3 : rng.int(4, 5);
    const n = level === 2 ? rng.int(8, 12) : rng.int(12, 20);
    const total = comb(n, k);
    return {
      variant: 'con-conteo',
      statement: `En una lotería se eligen ${k} números distintos de entre los del 1 al ${n}, sin importar el orden. Compras un boleto con ${k} números. ¿Cuál es la probabilidad de que tu boleto sea el ganador? ${instruction}`,
      answer: ans.frac(1, total),
      oracle: { kind: 'value', expr: `1/(${n}!/(${k}!*${n - k}!))` },
      seconds: 80,
      hints: [
        r`Los casos posibles son todas las formas de elegir $${k}$ números de entre $${n}$, sin importar el orden: una combinación.`,
        r`Solo un boleto es el ganador, así que hay un solo caso favorable.`,
      ],
      solution: [
        step(
          r`Cuenta los casos posibles: las formas de elegir $${k}$ números de $${n}$, sin importar el orden.`,
          r`\binom{${n}}{${k}} = ${fmt.thousands(total)}`,
          { prompt: r`¿Cuánto vale $\binom{${n}}{${k}}$?`, answer: ans.num(total) },
        ),
        step(r`Solo hay $1$ caso favorable: el boleto ganador. Todos los boletos son igualmente probables.`),
        step(
          r`Divide los casos favorables entre los posibles.`,
          r`P = \frac{1}{\binom{${n}}{${k}}} = \frac{1}{${fmt.thousands(total)}}`,
        ),
      ],
    };
  }

  // Dos tipos de elementos, se eligen k al azar.
  const k = level === 1 ? 2 : level === 2 ? rng.int(2, 3) : 3;
  const mixed = level === 3;
  const j = mixed ? rng.int(1, k - 1) : k; // cuántos del tipo A
  const nb = k - j;
  const a = rng.int(Math.max(j, 2), level === 1 ? 5 : 7);
  const b = nb === 0 ? rng.int(2, level === 1 ? 3 : 6) : rng.int(Math.max(nb, 2), level === 1 ? 3 : 6);
  const n = a + b;
  const favA = comb(a, j);
  const favB = nb > 0 ? comb(b, nb) : 1;
  const fav = favA * favB;
  const total = comb(n, k);
  const f = Frac.of(fav, total);

  let statement: string;
  let nounA: string;
  let nounB: string;
  if (kind === 'canicas') {
    nounA = 'rojas';
    nounB = 'azules';
    statement = `Una bolsa tiene ${a} canicas rojas y ${b} azules. Se sacan ${k} canicas al mismo tiempo, al azar. ¿Cuál es la probabilidad de que ${mixed ? `salgan exactamente ${j} ${j === 1 ? 'roja' : 'rojas'} y ${nb} ${nb === 1 ? 'azul' : 'azules'}` : `las ${k} sean rojas`}? ${instruction}`;
  } else {
    nounA = 'de primer año';
    nounB = 'de segundo año';
    statement = `Un club tiene ${a} estudiantes de primer año y ${b} de segundo año. Se elige al azar una comisión de ${k} personas. ¿Cuál es la probabilidad de que ${mixed ? `la comisión tenga exactamente ${j} ${j === 1 ? 'persona' : 'personas'} de primer año y ${nb} de segundo año` : `las ${k} personas sean de primer año`}? ${instruction}`;
  }

  const steps = [
    step(
      r`Cuenta los casos posibles: las formas de elegir $${k}$ de los $${n}$ elementos, sin importar el orden.`,
      r`\binom{${n}}{${k}} = ${fmt.thousands(total)}`,
      { prompt: r`¿Cuánto vale $\binom{${n}}{${k}}$?`, answer: ans.num(total) },
    ),
  ];
  if (mixed) {
    steps.push(
      step(
        r`Cuenta los casos favorables en dos etapas: elige $${j}$ de las $${a}$ ${nounA} y $${nb}$ de las $${b}$ ${nounB}. Las etapas se multiplican.`,
        r`\binom{${a}}{${j}} \cdot \binom{${b}}{${nb}} = ${favA} \cdot ${favB} = ${fav}`,
        { prompt: r`¿Cuánto vale $\binom{${a}}{${j}}$?`, answer: ans.num(favA) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Cuenta los casos favorables: las $${k}$ elegidas deben salir de las $${a}$ ${nounA}, así que se eligen $${k}$ de $${a}$.`,
        r`\binom{${a}}{${k}} = ${fav}`,
      ),
    );
  }
  steps.push(
    step(
      r`Divide los casos favorables entre los posibles y simplifica.`,
      r`P = ${fracChain(fav, total)}`,
    ),
  );

  return {
    variant: 'con-conteo',
    statement,
    answer: ans.frac(f.n, f.d),
    oracle: {
      kind: 'value',
      expr: mixed
        ? `(${a}!/(${j}!*${a - j}!))*(${b}!/(${nb}!*${b - nb}!))/(${n}!/(${k}!*${n - k}!))`
        : `(${a}!/(${k}!*${a - k}!))/(${n}!/(${k}!*${n - k}!))`,
    },
    seconds: 100,
    hints: [
      r`Todos los grupos de $${k}$ son igualmente probables: usa $P = \dfrac{\text{grupos favorables}}{\text{grupos posibles}}$ y cuenta ambos con combinaciones.`,
      mixed
        ? r`Para los favorables, elige por separado cuántos de cada tipo y multiplica las combinaciones.`
        : r`Para los favorables, todas las elegidas deben salir del mismo tipo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/probabilidad',

  lesson: {
    intro: r`La **probabilidad** de un evento mide qué tan posible es que ocurra, con un número de $0$ (imposible) a $1$ (seguro). Cuando todos los resultados son igualmente probables, se calcula dividiendo los casos favorables entre los casos posibles. Y si contar el evento es difícil, a veces es más fácil contar lo contrario y restar de $1$: es el complemento.`,

    visual: {
      text: r`En la primera tabla están los $6$ resultados de un dado. Los \azul{pares} son los casos favorables del evento «sale par»; los \rojo{impares} son el resto. Hay \azul{3} favorables entre $6$ posibles:

$$P(\text{par}) = \frac{\azul{3}}{6} = \frac{1}{2}$$

La segunda tabla muestra los $8$ resultados de lanzar tres monedas. El evento «al menos una cara» tiene muchos casos (los \azul{7} en azul), pero su complemento, «ninguna cara», tiene uno solo: \rojo{SSS}. Por eso es más fácil restar:

$$P(\text{al menos una cara}) = 1 - P(\rojo{\text{ninguna}}) = 1 - \frac{\rojo{1}}{8} = \frac{\azul{7}}{8}$$`,
      figures: [
        {
          figure: table({
            headers: [r`$1$`, r`$2$`, r`$3$`, r`$4$`, r`$5$`, r`$6$`],
            rows: [[r`\rojo{impar}`, r`\azul{par}`, r`\rojo{impar}`, r`\azul{par}`, r`\rojo{impar}`, r`\azul{par}`]],
            alt: `Tabla con los seis resultados de un dado. Los resultados dos, cuatro y seis están marcados como pares y los resultados uno, tres y cinco como impares.`,
          }),
          caption: r`\azul{3} resultados pares entre $6$ posibles: $\frac{3}{6} = \frac{1}{2}$.`,
        },
        {
          figure: table({
            headers: [r`1.ª`, r`2.ª`, r`3.ª`, r`¿Al menos una cara?`],
            rows: [
              [r`C`, r`C`, r`C`, r`\azul{sí}`],
              [r`C`, r`C`, r`S`, r`\azul{sí}`],
              [r`C`, r`S`, r`C`, r`\azul{sí}`],
              [r`C`, r`S`, r`S`, r`\azul{sí}`],
              [r`S`, r`C`, r`C`, r`\azul{sí}`],
              [r`S`, r`C`, r`S`, r`\azul{sí}`],
              [r`S`, r`S`, r`C`, r`\azul{sí}`],
              [r`\rojo{S}`, r`\rojo{S}`, r`\rojo{S}`, r`\rojo{no}`],
            ],
            alt: `Tabla con los ocho resultados de lanzar tres monedas, donde C es cara y S es cruz. Siete resultados tienen al menos una cara y solo el resultado de tres cruces no la tiene.`,
          }),
          caption: r`Solo \rojo{1} de los $8$ resultados no tiene caras: $1 - \frac{1}{8} = \frac{7}{8}$.`,
        },
      ],
    },

    auditory: {
      script:
        'La probabilidad es un número que dice qué tan posible es que algo ocurra. Va de cero, cuando es imposible, a uno, cuando es seguro. ' +
        'Si todos los resultados tienen las mismas posibilidades, como las caras de un dado justo, se cuenta así: casos favorables entre casos posibles. ' +
        'Por ejemplo, al lanzar un dado, ¿qué tan probable es que salga un número par? Los resultados posibles son seis. Los favorables son tres: el dos, el cuatro y el seis. Entonces la probabilidad es tres entre seis, o sea un medio. ' +
        'Fíjate: se divide entre todos los resultados posibles, no entre los que no cumplen. ' +
        'Hay un truco importante. A veces es más fácil contar lo contrario. Si quieres la probabilidad de que salga al menos una cara en tres lanzamientos de moneda, piensa en lo opuesto: que no salga ninguna cara. Eso solo pasa de una forma entre ocho. Entonces la respuesta es uno menos un octavo, o sea siete octavos. ' +
        'Un evento y su contrario siempre suman uno.',
      mnemonic: 'Favorables entre posibles. Y si cuesta contarlo, uno menos lo contrario.',
      selfTalk: 'Explica con tus palabras por qué, para calcular la probabilidad de «al menos una cara», conviene contar primero «ninguna cara».',
    },

    reading: {
      text: r`**Definición.** Un experimento aleatorio tiene un **espacio muestral** $S$, el conjunto de sus resultados posibles. Un **evento** $A$ es un subconjunto de $S$. Si los $n(S)$ resultados son **igualmente probables**, la probabilidad del evento es

$$P(A) = \frac{n(A)}{n(S)} = \frac{\text{casos favorables}}{\text{casos posibles}}.$$

**Complemento.** El complemento $A^{c}$ de $A$ es el evento «$A$ no ocurre». Como siempre ocurre exactamente uno de los dos,

$$P(A) + P(A^{c}) = 1 \quad\Longrightarrow\quad P(A^{c}) = 1 - P(A).$$

**Procedimiento.**

1. Verifica que los resultados sean igualmente probables y define el espacio muestral.
2. Cuenta los casos posibles $n(S)$ (con el principio de multiplicación, permutaciones o combinaciones si hace falta).
3. Cuenta los casos favorables $n(A)$.
4. Divide y simplifica. Si $A$ es difícil de contar (por ejemplo, «al menos uno»), calcula $P(A^{c})$ y resta de $1$.

**Notas.**

- Siempre $0 \leq P(A) \leq 1$; $P(A) = 0$ si $A$ es imposible y $P(S) = 1$.
- Que haya dos resultados no significa que cada uno tenga probabilidad $\frac{1}{2}$: debe haber igualdad de probabilidades. Por ejemplo, las sumas de dos dados no son igualmente probables; los $36$ pares ordenados sí lo son.
- Lo contrario de «al menos uno» es «ninguno».
- La probabilidad se escribe como fracción, decimal o porcentaje.`,
      terms: [
        { term: 'Espacio muestral', def: r`Conjunto de todos los resultados posibles de un experimento: $S$.` },
        { term: 'Evento', def: r`Conjunto de resultados que cumplen una condición; un subconjunto de $S$.` },
        { term: 'Complemento', def: r`El evento $A^{c}$: «$A$ no ocurre». Su probabilidad es $1 - P(A)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Consigue dos dados (o dos monedas). **Predice** primero la probabilidad de que la suma de los dos dados sea $7$ y anótala como fracción. Luego lanza los dados $30$ veces y anota cuántas veces sale suma $7$: compara la frecuencia con tu predicción. Después haz una tabla de $6 \times 6$ con las sumas de todos los pares posibles y cuenta los casos favorables: ¿coincide con tu predicción? Para terminar, estima la probabilidad de «al menos un $6$» en dos dados contando primero los casos de «ningún $6$» y restando de $36$. Verifica lanzando los dados otras $30$ veces.`,
    },

    formulas: [
      r`P(A) = \dfrac{n(A)}{n(S)}`,
      r`0 \leq P(A) \leq 1`,
      r`P(A^{c}) = 1 - P(A)`,
    ],

    mistakes: [
      {
        wrong: r`Bolsa con $3$ canicas rojas y $5$ azules: $P(\text{roja}) = \frac{3}{5}$.`,
        right: r`$P(\text{roja}) = \frac{3}{8}$.`,
        why: r`Los casos posibles son **todas** las canicas ($3 + 5 = 8$), no solo las que no son rojas. Divide entre el total.`,
      },
      {
        wrong: r`Suma de dos dados: hay $11$ sumas posibles (de $2$ a $12$), así que $P(\text{suma } 7) = \frac{1}{11}$.`,
        right: r`$P(\text{suma } 7) = \frac{6}{36} = \frac{1}{6}$.`,
        why: r`Las sumas no son igualmente probables: el $7$ sale de $6$ formas y el $2$ solo de una. Cuenta las $36$ parejas, que sí tienen la misma probabilidad.`,
      },
      {
        wrong: r`Tres monedas: $P(\text{al menos una cara}) = \frac{3}{8}$.`,
        right: r`$1 - \frac{1}{8} = \frac{7}{8}$.`,
        why: r`«Al menos una» incluye una, dos o tres caras. Es más seguro contar el complemento («ninguna cara») y restar de $1$.`,
      },
    ],

    realWorld: r`La probabilidad sirve para evaluar riesgos y tomar decisiones: seguros, pronósticos del clima, pruebas médicas, juegos de azar y control de calidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'dos-dados':
        return dosDados(rng, level);
      case 'complemento':
        return complemento(rng, level);
      case 'con-conteo':
        return conConteo(rng, level);
      default:
        return uniforme(rng, level);
    }
  },
});
