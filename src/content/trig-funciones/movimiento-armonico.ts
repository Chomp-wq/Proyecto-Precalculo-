/**
 * Movimiento armónico simple: modelar fenómenos periódicos con senos y cosenos,
 * leyendo y escribiendo amplitud, periodo y frecuencia.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, NAMES } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer } from '@/core/types';

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Contextos                                                                  */
/* -------------------------------------------------------------------------- */

interface Ctx {
  /** Frase de apertura con el modelo ya escrito (LaTeX del lado derecho). */
  intro: (model: string) => string;
  /** Descripción para escribir el modelo (sin la forma de la función). */
  desc: string;
  unit: string;
  tWord: string;
  tUnit: string;
  fUnit: string;
}

const SMALL: Ctx[] = [
  {
    intro: (m) => r`El desplazamiento $y$ (en cm) de una masa colgada de un resorte, respecto a su posición de equilibrio, $t$ segundos después de soltarla es $y(t) = ${m}$.`,
    desc: 'Una masa colgada de un resorte oscila verticalmente',
    unit: 'cm',
    tWord: 'segundos',
    tUnit: 's',
    fUnit: 'Hz',
  },
  {
    intro: (m) => r`La posición horizontal $y$ (en cm) de la lenteja de un péndulo, medida desde el centro, $t$ segundos después de soltarla es $y(t) = ${m}$.`,
    desc: 'La lenteja de un péndulo oscila horizontalmente',
    unit: 'cm',
    tWord: 'segundos',
    tUnit: 's',
    fUnit: 'Hz',
  },
  {
    intro: (m) => r`Una boya sube y baja con las olas. Su altura $y$ (en cm) sobre el nivel medio del mar, $t$ segundos después de empezar a medir, es $y(t) = ${m}$.`,
    desc: 'Una boya sube y baja con las olas',
    unit: 'cm',
    tWord: 'segundos',
    tUnit: 's',
    fUnit: 'Hz',
  },
  {
    intro: (m) => r`El desplazamiento $y$ (en m) de una persona en un columpio, respecto al punto más bajo, $t$ segundos después de empezar a medir es $y(t) = ${m}$.`,
    desc: 'Una persona en un columpio se balancea',
    unit: 'm',
    tWord: 'segundos',
    tUnit: 's',
    fUnit: 'Hz',
  },
];

/** Contextos con línea media (la cantidad oscila alrededor de un valor distinto de cero). */
interface MidCtx {
  desc: string;
  qty: string;
  sym: string;
  unit: string;
  tWord: string;
  tUnit: string;
  periods: number[];
  /** Verbo de «empieza» en t = 0 para máximo y mínimo. */
  atMax: string;
  atMin: string;
}

const MID: MidCtx[] = [
  {
    desc: 'Una noria gira con velocidad constante',
    qty: 'La altura $h$',
    sym: 'h',
    unit: 'm',
    tWord: 'segundos',
    tUnit: 's',
    periods: [20, 30, 40, 60],
    atMax: 'En $t = 0$ una cabina está en el punto más alto',
    atMin: 'En $t = 0$ una cabina está en el punto más bajo',
  },
  {
    desc: 'En un puerto, el nivel del agua sube y baja con las mareas',
    qty: 'El nivel $h$',
    sym: 'h',
    unit: 'm',
    tWord: 'horas',
    tUnit: 'h',
    periods: [12],
    atMax: 'A las $t = 0$ h hay marea alta',
    atMin: 'A las $t = 0$ h hay marea baja',
  },
  {
    desc: 'En una ciudad, la temperatura a lo largo del día se aproxima con una función senoidal',
    qty: 'La temperatura $C$',
    sym: 'C',
    unit: '°C',
    tWord: 'horas',
    tUnit: 'h',
    periods: [24],
    atMax: 'A las $t = 0$ h la temperatura es la máxima',
    atMin: 'A las $t = 0$ h la temperatura es la mínima',
  },
];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** a/b·π (b = 1 se escribe sin denominador), como `n\pi/d` en LaTeX y en sintaxis del motor. */
const piTex = (x: Frac): string => fmt.pi(x);
const piEx = (x: Frac): string => ex.pi(x);

/** 1/π múltiplos: h/π con h racional, en LaTeX y motor. */
function overPi(h: Frac): { tex: string; expr: string } {
  const n = h.n;
  const d = h.d;
  return d === 1
    ? { tex: String.raw`\frac{${n}}{\pi}`, expr: `${n}/pi` }
    : { tex: String.raw`\frac{${n}}{${d}\pi}`, expr: `${n}/(${d}pi)` };
}

/** Cadena `1/T = …` sin pasos redundantes (T entero o fracción). */
function freqChain(T: Frac): string {
  const inv = T.inv();
  if (T.equals(1)) return '1';
  if (T.isInt()) return String.raw`\frac{1}{${T.n}}`;
  return String.raw`\frac{1}{${fmt.num(T)}} = ${fmt.num(inv)}`;
}

/** Valor sen/cos de un múltiplo de π/6 o π/4 como c·√s (c racional). */
interface Rad {
  c: Frac;
  s: number;
}

function sinCos(angle: Frac): { sin: Rad; cos: Rad } {
  const half = f(1, 2);
  const m = ((angle.mul(12).n % 24) + 24) % 24; // unidades de π/12 (el ángulo es múltiplo de π/6 o π/4: angle*12 es entero)
  let ref: number;
  let sn: boolean;
  let cn: boolean;
  if (m <= 6) [ref, sn, cn] = [m, false, false];
  else if (m <= 12) [ref, sn, cn] = [12 - m, false, true];
  else if (m <= 18) [ref, sn, cn] = [m - 12, true, true];
  else [ref, sn, cn] = [24 - m, true, false];
  const table0: Record<number, { sin: Rad; cos: Rad }> = {
    0: { sin: { c: f(0), s: 1 }, cos: { c: f(1), s: 1 } },
    2: { sin: { c: half, s: 1 }, cos: { c: half, s: 3 } },
    3: { sin: { c: half, s: 2 }, cos: { c: half, s: 2 } },
    4: { sin: { c: half, s: 3 }, cos: { c: half, s: 1 } },
    6: { sin: { c: f(1), s: 1 }, cos: { c: f(0), s: 1 } },
  };
  const t = table0[ref];
  return {
    sin: { c: sn ? t.sin.c.neg() : t.sin.c, s: t.sin.s },
    cos: { c: cn ? t.cos.c.neg() : t.cos.c, s: t.cos.s },
  };
}

/** c·√s a LaTeX y a sintaxis del motor. */
function radOut(c: Frac, s: number): { tex: string; expr: string; plain: boolean; c: Frac } {
  if (c.isZero()) return { tex: '0', expr: '0', plain: true, c };
  if (s === 1) return { tex: fmt.num(c), expr: c.toExpr(), plain: true, c };
  const neg = c.n < 0;
  const n = Math.abs(c.n);
  const d = c.d;
  const head = n === 1 ? '' : String(n);
  const sign = neg ? '-' : '';
  const tex = d === 1 ? `${sign}${head}\\sqrt{${s}}` : `${sign}\\frac{${head}\\sqrt{${s}}}{${d}}`;
  const expr = `${sign}${head}sqrt(${s})${d === 1 ? '' : `/${d}`}`;
  return { tex, expr, plain: false, c };
}

function numAnswer(o: { c: Frac; plain: boolean; expr: string }, unit?: string): SimpleAnswer {
  return o.plain ? ans.frac(o.c, 1, unit ? { unit } : {}) : ans.exact(o.expr, unit ? { unit } : {});
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: leer amplitud, periodo y frecuencia                            */
/* -------------------------------------------------------------------------- */

function leerModelo(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(SMALL);
  const fn = rng.pick<'sin' | 'cos'>(['sin', 'cos']);
  const fnTex = fn === 'sin' ? r`\sen` : r`\cos`;
  const absA = rng.int(2, 9);
  const A = level === 3 && rng.bool(0.5) ? -absA : absA;
  // B = β·π (niveles 1 y 2) o B entero (nivel 3).
  const betaPool = level === 1 ? [f(1), f(2), f(3), f(4)] : level === 2 ? [f(1, 2), f(1, 3), f(1, 4), f(2, 3), f(3, 2), f(3, 4), f(1, 6)] : [];
  const integerB = level === 3 && rng.bool(0.65);
  let beta: Frac | null = null;
  let Bint = 0;
  if (level === 3 && !integerB) beta = rng.pick([f(1, 2), f(2, 3), f(3, 4), f(5, 6), f(3, 2), f(5, 4)]);
  else if (level < 3) beta = rng.pick(betaPool);
  else Bint = rng.pick([2, 3, 4, 5, 6]);

  const Bt = beta ? `${piTex(beta)}\\,t` : `${Bint}t`;
  const model = `${A < 0 ? '-' : ''}${absA}${fnTex}\\left(${Bt}\\right)`;
  const Bexpr = beta ? `(${piEx(beta)})` : `${Bint}`;

  let T: { tex: string; expr: string; value: number };
  let fr: { tex: string; expr: string; value: number };
  let Tans: SimpleAnswer;
  let fans: SimpleAnswer;
  let Bshown: string;
  if (beta) {
    const Tf = f(2).div(beta);
    const ff = beta.div(2);
    T = { tex: fmt.num(Tf), expr: Tf.toExpr(), value: Tf.toNumber() };
    fr = { tex: fmt.num(ff), expr: ff.toExpr(), value: ff.toNumber() };
    Tans = ans.frac(Tf, 1, { unit: ctx.tUnit });
    fans = ans.frac(ff, 1, { unit: ctx.fUnit });
    Bshown = piTex(beta);
  } else {
    const Tf = f(2, Bint);
    const h = f(Bint, 2);
    const op = overPi(h);
    T = { tex: fmt.pi(Tf), expr: ex.pi(Tf), value: (2 * Math.PI) / Bint };
    fr = { tex: op.tex, expr: op.expr, value: Bint / (2 * Math.PI) };
    Tans = ans.exact(ex.pi(Tf), { unit: ctx.tUnit });
    fans = ans.exact(op.expr, { unit: ctx.fUnit });
    Bshown = String(Bint);
  }

  const oracle: Oracle[] = [
    { kind: 'value', expr: `abs(${A})`, part: 0 },
    { kind: 'roots', lhs: `${fn}(${Bexpr}*(0.3 + u)) - ${fn}(${Bexpr}*0.3)`, rhs: '0', var: 'u', part: 1 },
    { kind: 'value', expr: `${Bexpr}/(2*pi)`, part: 2 },
  ];

  const exactNote = beta ? r`Escribe periodo y frecuencia como entero o fracción simplificada.` : r`Escribe periodo y frecuencia en forma exacta (con $\pi$).`;

  return {
    variant: 'leer-modelo',
    statement: r`${ctx.intro(model)} Halla la amplitud, el periodo y la frecuencia del movimiento. ${exactNote}`,
    answer: ans.multi([
      [r`Amplitud:`, ans.num(absA, { unit: ctx.unit })],
      [r`Periodo:`, Tans],
      [r`Frecuencia:`, fans],
    ]),
    oracle,
    seconds: level === 1 ? 75 : 110,
    hints: [
      r`En $y = A${fnTex}(Bt)$ la amplitud es $|A|$ (la distancia máxima al equilibrio, siempre positiva), el periodo es $T = \frac{2\pi}{B}$ y la frecuencia es $f = \frac{1}{T}$.`,
      r`Aquí $B = ${Bshown}$. Primero halla $T$ y después invierte para obtener $f$.`,
    ],
    solution: [
      step(
        r`Compara con la forma general $y = A${fnTex}(Bt)$: aquí $A = ${A}$ y $B = ${Bshown}$. La amplitud es la distancia máxima al equilibrio, así que es el **valor absoluto** de $A$.`,
        r`\text{amplitud} = |A| = |${A}| = ${absA}`,
        { prompt: r`¿Cuál es la amplitud?`, answer: ans.num(absA) },
      ),
      step(
        r`El periodo es el tiempo de un ciclo completo: el argumento $Bt$ debe recorrer $2\pi$, así que $T = \frac{2\pi}{B}$.`,
        beta
          ? r`T = \frac{2\pi}{${Bshown}} = ${T.tex}`
          : r`T = \frac{2\pi}{${Bint}} = ${T.tex}`,
        { prompt: r`¿Cuánto vale el periodo?`, answer: Tans },
      ),
      step(
        r`La frecuencia es el número de ciclos por unidad de tiempo, el inverso del periodo.`,
        beta ? r`f = \frac{1}{T} = ${freqChain(f(2).div(beta))}` : r`f = \frac{1}{T} = \frac{B}{2\pi} = ${fr.tex}`,
      ),
      step(
        r`Resultado: amplitud $${absA}$ ${ctx.unit}, periodo $${T.tex}$ ${ctx.tUnit} y frecuencia $${fr.tex}$ ${ctx.fUnit}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: escribir el modelo                                             */
/* -------------------------------------------------------------------------- */

function escribirModelo(rng: Rng, level: Level): Problem {
  if (level === 3) return escribirConLineaMedia(rng);
  const ctx = rng.pick(SMALL);
  const A = rng.int(2, 9);
  const startMax = rng.bool();
  const byFreq = level === 2;
  // Periodo T (en unidades de tiempo): L1 entero; L2 dado por frecuencia f.
  let T: Frac;
  let given: string;
  if (!byFreq) {
    T = f(rng.pick([2, 3, 4, 5, 6, 8, 10, 12]));
    given = r`El periodo es de $${fmt.num(T)}$ ${ctx.tWord}`;
  } else {
    const freq = rng.pick([f(1, 2), f(1, 3), f(1, 4), f(1, 5), f(2, 3), f(3, 4), f(2), f(3, 2)]);
    T = freq.inv();
    given = r`Su frecuencia es de $${fmt.num(freq)}$ Hz`;
  }
  const Bf = f(2).div(T); // B = Bf·π
  const fn = startMax ? 'cos' : 'sin';
  const fnTex = startMax ? r`\cos` : r`\sen`;
  const start = startMax ? 'En $t = 0$ está en su desplazamiento máximo (positivo)' : 'En $t = 0$ pasa por su posición de equilibrio moviéndose hacia la parte positiva';
  const model = `${A}${fn}((${piEx(Bf)})*t)`;
  const alt = startMax ? `${A}*sin((${piEx(Bf)})*t + pi/2)` : `${A}*cos((${piEx(Bf)})*t - pi/2)`;
  const modelTex = `${A}${fnTex}\\left(${piTex(Bf)}\\,t\\right)`;

  return {
    variant: 'escribir-modelo',
    statement: r`${ctx.desc}. Su amplitud es de $${A}$ ${ctx.unit}. ${given}. ${start}. Escribe la función $y(t)$ que describe su posición ($y$ en ${ctx.unit}, $t$ en ${ctx.tWord}).`,
    answer: ans.expr(model, { vars: ['t'] }),
    oracle: { kind: 'equiv', expr: alt, vars: ['t'] },
    seconds: 100,
    hints: [
      r`Elige coseno si empieza en un máximo y seno si empieza en el equilibrio subiendo. La amplitud es el coeficiente de adelante.`,
      byFreq
        ? r`El periodo es el inverso de la frecuencia, $T = \frac{1}{f}$; después usa $B = \frac{2\pi}{T}$.`
        : r`Usa $B = \frac{2\pi}{T}$ para el número que multiplica a $t$.`,
    ],
    solution: [
      step(
        startMax
          ? r`Como en $t = 0$ está en el máximo, conviene el **coseno** (vale $1$ en cero): $y = A\cos(Bt)$ con $A > 0$.`
          : r`Como en $t = 0$ está en el equilibrio y sube, conviene el **seno** (vale $0$ en cero y crece): $y = A\sen(Bt)$ con $A > 0$.`,
        startMax ? r`y(t) = A\cos(Bt)` : r`y(t) = A\sen(Bt)`,
      ),
      ...(byFreq
        ? [
            step(
              r`Si dan la frecuencia, el periodo es su inverso.`,
              r`T = \frac{1}{f} = ${fmt.num(T)}`,
              { prompt: r`¿Cuál es el periodo en ${ctx.tWord}?`, answer: ans.frac(T) },
            ),
          ]
        : []),
      step(
        r`La amplitud es $A = ${A}$. Para $B$, un ciclo completo ocurre cuando $Bt$ recorre $2\pi$ en un tiempo $T$.`,
        r`B = \frac{2\pi}{T} = \frac{2\pi}{${fmt.num(T)}} = ${piTex(Bf)}`,
        { prompt: r`¿Cuánto vale $B$? (escríbelo con $\pi$)`, answer: ans.exact(piEx(Bf)) },
      ),
      step(r`Sustituye $A$ y $B$ en la forma elegida.`, r`y(t) = ${modelTex}`),
    ],
  };
}

function escribirConLineaMedia(rng: Rng): Problem {
  const ctx = rng.pick(MID);
  const T = rng.pick(ctx.periods);
  const startMax = rng.bool();
  // Se elige la amplitud y la línea media; máximo y mínimo se deducen (enteros).
  const A = rng.int(2, 6);
  const c = rng.int(A + 1, A + 9);
  const mx = c + A;
  const mn = c - A;
  const Bf = f(2, T);
  const fnTex = r`\cos`;
  const sgn = startMax ? '+' : '-';
  const model = `${c} ${sgn} ${A}cos((${piEx(Bf)})*t)`;
  const alt = startMax ? `${c} + ${A}*sin((${piEx(Bf)})*t + pi/2)` : `${c} + ${A}*sin((${piEx(Bf)})*t - pi/2)`;
  const modelTex = `${c} ${sgn} ${A}${fnTex}\\left(${piTex(Bf)}\\,t\\right)`;
  const useVar = ctx.sym;

  return {
    variant: 'escribir-modelo',
    statement: r`${ctx.desc}. ${ctx.qty} (en ${ctx.unit}) oscila entre un mínimo de $${mn}$ y un máximo de $${mx}$, y completa un ciclo cada $${T}$ ${ctx.tWord}. ${startMax ? ctx.atMax : ctx.atMin}. Escribe la expresión de $${useVar}(t)$ en términos de $t$ (en ${ctx.tWord}) usando un coseno.`,
    answer: ans.expr(model, { vars: ['t'] }),
    oracle: { kind: 'equiv', expr: alt, vars: ['t'] },
    seconds: 150,
    hints: [
      r`La **línea media** es el promedio del máximo y del mínimo, y la amplitud es la mitad de su diferencia.`,
      startMax
        ? r`Empieza en el máximo: usa $c + A\cos(Bt)$. El periodo da $B = \frac{2\pi}{T}$.`
        : r`Empieza en el mínimo: el coseno debe ir con signo negativo, $c - A\cos(Bt)$. El periodo da $B = \frac{2\pi}{T}$.`,
    ],
    solution: [
      step(
        r`La función oscila alrededor de la línea media $c$ con amplitud $A$: el máximo es $c + A$ y el mínimo es $c - A$. Despeja con los datos.`,
        r`c = \frac{${mx} + ${mn}}{2} = ${c}, \qquad A = \frac{${mx} - ${mn}}{2} = ${A}`,
        { prompt: r`¿Cuánto vale la amplitud $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Un ciclo completo dura $T = ${T}$, así que $B = \frac{2\pi}{T}$.`,
        r`B = \frac{2\pi}{${T}} = ${piTex(Bf)}`,
        { prompt: r`En el modelo $${useVar}(t) = c \pm A\cos(Bt)$, ¿cuánto vale $B$? (escríbelo con $\pi$)`, answer: ans.exact(piEx(Bf)) },
      ),
      step(
        startMax
          ? r`En $t = 0$ está en el máximo y $\cos 0 = 1$, así que se usa $+A\cos(Bt)$.`
          : r`En $t = 0$ está en el mínimo, pero $\cos 0 = 1$ daría el máximo: se usa $-A\cos(Bt)$ para empezar abajo.`,
        r`${useVar}(t) = ${modelTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar el modelo en un instante                               */
/* -------------------------------------------------------------------------- */

function evaluarTiempo(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(SMALL);
  const fn = rng.pick<'sin' | 'cos'>(['sin', 'cos']);
  const fnTex = fn === 'sin' ? r`\sen` : r`\cos`;
  const betaPool = level === 1 ? [f(1, 2), f(1)] : level === 2 ? [f(1, 6), f(1, 4), f(1, 3), f(1, 2), f(2, 3)] : [f(1, 6), f(1, 4), f(1, 3), f(2, 3), f(3, 4), f(5, 6)];
  let beta = f(1, 2);
  let t = 1;
  let angle = f(1, 2);
  const absA = rng.int(2, 9);
  const A = level === 3 ? rng.sign() * absA : absA;
  let base: Rad = { c: f(1), s: 1 };
  for (let i = 0; i < 300; i++) {
    beta = rng.pick(betaPool);
    t = level === 1 ? rng.int(1, 5) : rng.int(1, 11);
    angle = beta.mul(t);
    if (![1, 2, 3, 4, 6].includes(angle.d)) continue;
    if (level >= 2 && angle.isInt()) continue;
    const sc = sinCos(angle);
    base = fn === 'sin' ? sc.sin : sc.cos;
    if (!base.c.isZero()) break;
  }
  const val = radOut(base.c.mul(A), base.s);
  const model = `${A < 0 ? '-' : ''}${absA}${fnTex}\\left(${piTex(beta)}\\,t\\right)`;
  const modelExpr = `${A}*${fn}((${piEx(beta)})*t)`;
  const angleTex = fmt.pi(angle);
  const baseOut = radOut(base.c, base.s);

  return {
    variant: 'evaluar-tiempo',
    statement: r`${ctx.intro(model)} ¿Cuánto vale $y$ cuando $t = ${t}$ ${ctx.tWord}? Escribe el valor exacto (en ${ctx.unit}).`,
    answer: numAnswer(val, ctx.unit),
    oracle: { kind: 'value', expr: `${A}*${fn}((${piEx(beta)})*${t})` },
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`Sustituye $t = ${t}$ en el argumento y simplifica el ángulo antes de evaluar.`,
      r`Usa los valores exactos de ${fn === 'sin' ? 'seno' : 'coseno'} en ángulos especiales (referencia y cuadrante).`,
    ],
    solution: [
      step(
        r`Sustituye $t = ${t}$ dentro del argumento y simplifica.`,
        r`${piTex(beta)} \cdot ${t} = ${angleTex}`,
        { prompt: r`¿Qué ángulo queda dentro ${fn === 'sin' ? 'del seno' : 'del coseno'}? (con $\pi$)`, answer: ans.exact(piEx(angle)) },
      ),
      step(
        r`Evalúa ${fn === 'sin' ? 'el seno' : 'el coseno'} en ese ángulo con valores exactos.`,
        `${fnTex}\\left(${angleTex}\\right) = ${baseOut.tex}`,
      ),
      step(
        r`Multiplica por el coeficiente $${A}$ de la función.`,
        r`y(${t}) = ${A} \cdot ${baseOut.c.n < 0 || baseOut.tex.includes('frac') ? `\\left(${baseOut.tex}\\right)` : baseOut.tex} = ${val.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: a partir de datos del fenómeno                                 */
/* -------------------------------------------------------------------------- */

function desdeDatos(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const objects = [
    (n: number, tau: number) => r`${name} observa un péndulo que completa $${n}$ oscilaciones en $${tau}$ segundos.`,
    (n: number, tau: number) => r`Una rueda de la fortuna da $${n}$ vueltas completas en $${tau}$ segundos.`,
    (n: number, tau: number) => r`Una masa en un resorte completa $${n}$ ciclos en $${tau}$ segundos.`,
    (n: number, tau: number) => r`Una cuerda de guitarra vibra $${n}$ veces en $${tau}$ segundos.`,
  ];
  let n = 5;
  let tau = 10;
  let sentence: string;
  let Tf: Frac;
  if (level === 3) {
    // revoluciones por minuto
    n = rng.pick([12, 15, 20, 30, 45, 72, 90]);
    tau = 60;
    Tf = f(60, n);
    sentence = rng.pick([
      r`Un ventilador gira a $${n}$ revoluciones por minuto.`,
      r`Un tocadiscos gira a $${n}$ revoluciones por minuto.`,
    ]);
  } else if (level === 1) {
    n = rng.int(2, 6);
    tau = n * rng.int(1, 5);
    Tf = f(tau, n);
    sentence = rng.pick(objects)(n, tau);
  } else {
    for (let i = 0; i < 100; i++) {
      n = rng.int(2, 9);
      tau = rng.int(2, 12);
      if (f(tau, n).d !== 1) break;
    }
    Tf = f(tau, n);
    sentence = rng.pick(objects)(n, tau);
  }
  const ff = Tf.inv();
  const Bf = f(2).div(Tf); // B = Bf·π
  const rpm = level === 3;
  const parts: [string, SimpleAnswer][] = [
    [r`Periodo:`, ans.frac(Tf, 1, { unit: 's' })],
    [r`Frecuencia:`, ans.frac(ff, 1, { unit: 'Hz' })],
  ];
  const oracle: Oracle[] = [
    { kind: 'value', expr: rpm ? `60/${n}` : `${tau}/${n}`, part: 0 },
    { kind: 'value', expr: rpm ? `${n}/60` : `${n}/${tau}`, part: 1 },
  ];
  if (level >= 2) {
    parts.push([r`$B$ en $y = A\cos(Bt)$:`, ans.exact(piEx(Bf))]);
    oracle.push({ kind: 'value', expr: rpm ? `2*pi*${n}/60` : `2*pi*${n}/${tau}`, part: 2 });
  }

  const cyc = rpm ? r`En un minuto (60 s) completa $${n}$ ciclos.` : '';
  return {
    variant: 'desde-datos',
    statement: r`${sentence} Halla su periodo (en segundos) y su frecuencia (en hercios, es decir, ciclos por segundo)${level >= 2 ? r`, y el valor de $B$ para modelar su posición con $y = A\cos(Bt)$` : ''}. Escribe ${level >= 2 ? r`el periodo y la frecuencia como entero o fracción simplificada, y $B$ como múltiplo de $\pi$` : r`los resultados como entero o fracción simplificada`}.`,
    answer: ans.multi(parts),
    oracle,
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`El periodo es el tiempo que dura **un** ciclo: tiempo total entre número de ciclos${rpm ? ' (recuerda que un minuto son 60 segundos)' : ''}.`,
      r`La frecuencia es el inverso del periodo${level >= 2 ? r` y $B = \frac{2\pi}{T}$` : ''}.`,
    ],
    solution: [
      step(
        rpm
          ? r`${cyc} Un ciclo dura entonces $\frac{60}{${n}}$ segundos: ese es el periodo.`
          : r`El periodo es el tiempo de un solo ciclo: se reparte el tiempo total entre los ciclos completados.`,
        rpm ? r`T = \frac{60}{${n}} = ${fmt.num(Tf)}\ \text{s}` : r`T = \frac{${tau}}{${n}} = ${fmt.num(Tf)}\ \text{s}`,
        { prompt: r`¿Cuál es el periodo en segundos?`, answer: ans.frac(Tf) },
      ),
      step(
        r`La frecuencia es el número de ciclos por segundo: el inverso del periodo.`,
        r`f = \frac{1}{T} = ${freqChain(Tf)}\ \text{Hz}`,
      ),
      ...(level >= 2
        ? [step(r`Para el modelo, el número $B$ que multiplica a $t$ cumple $B = \frac{2\pi}{T} = 2\pi f$.`, r`B = \frac{2\pi}{${fmt.num(Tf)}} = ${piTex(Bf)}`)]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const VARIANTS = ['leer-modelo', 'escribir-modelo', 'evaluar-tiempo', 'desde-datos'] as const;
type Variant = (typeof VARIANTS)[number];

export default defineTopic({
  id: 'trig-funciones/movimiento-armonico',

  lesson: {
    intro: r`Un columpio, un resorte que sube y baja, las mareas o la corriente de tu casa repiten su movimiento una y otra vez con un ritmo constante. Ese vaivén se modela con un seno o un coseno: $y = A\cos(Bt)$ o $y = A\sen(Bt)$. Tres números lo describen: la **amplitud** (qué tanto se aleja del centro), el **periodo** (cuánto dura un ciclo) y la **frecuencia** (cuántos ciclos hay por unidad de tiempo).`,

    visual: {
      text: r`En la primera gráfica, $y = 3\cos\left(\frac{\pi}{2}t\right)$ describe una masa en un resorte. La distancia \verde{vertical} del centro a un máximo es la \verde{amplitud}, $A = 3$. El tramo \naranja{horizontal} entre dos máximos consecutivos (puntos \rojo{rojos}) es el \naranja{periodo}, $T = 4$ s.

$$\verde{A} = 3 \qquad \naranja{T} = \frac{2\pi}{B} = \frac{2\pi}{\pi/2} = 4 \qquad f = \frac{1}{\naranja{T}} = \frac{1}{4}\ \text{Hz}$$

La segunda gráfica compara $B = \frac{\pi}{2}$ (\azul{azul}) con $B = \pi$ (\rojo{roja}): al duplicar $B$ el periodo se reduce a la mitad y en el mismo tiempo caben el doble de ciclos, es decir, la frecuencia se duplica. La tabla resume la relación entre $B$, $T$ y $f$.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 9],
            y: [-4.6, 4.2],
            xLabel: 't',
            yLabel: 'y',
            fns: [{ expr: '3cos(pi*x/2)', color: 'azul' }],
            hlines: [
              { at: 3, color: 'gris', dashed: true },
              { at: -3, color: 'gris', dashed: true },
            ],
            segments: [
              { from: [0, 0], to: [0, 3], color: 'verde', label: r`A = 3` },
              { from: [0, -3.8], to: [4, -3.8], color: 'naranja', label: r`T = 4` },
            ],
            points: [
              { x: 0, y: 3, color: 'rojo' },
              { x: 4, y: 3, color: 'rojo' },
              { x: 8, y: 3, color: 'rojo' },
            ],
            alt: 'Curva azul de un coseno con amplitud tres y periodo cuatro, entre dos rectas punteadas en y igual a tres y menos tres. Un segmento verde vertical mide la amplitud y un segmento naranja horizontal entre dos máximos consecutivos mide el periodo.',
          }),
          caption: r`\verde{Amplitud} $A = 3$: del centro al máximo. \naranja{Periodo} $T = 4$: entre dos máximos \rojo{consecutivos}.`,
        },
        {
          figure: graph({
            x: [-0.5, 9],
            y: [-1.6, 1.6],
            xLabel: 't',
            yLabel: 'y',
            fns: [
              { expr: 'cos(pi*x/2)', color: 'azul', label: r`B = \frac{\pi}{2}` },
              { expr: 'cos(pi*x)', color: 'rojo', label: r`B = \pi` },
            ],
            alt: 'Dos cosenos con la misma amplitud uno: el azul tiene periodo cuatro y el rojo periodo dos, así que en el mismo tiempo el rojo completa el doble de ciclos.',
          }),
          caption: r`Con $B = \pi$ (\rojo{roja}) el periodo es $2$ y hay el doble de ciclos que con $B = \frac{\pi}{2}$ (\azul{azul}, periodo $4$).`,
        },
        {
          figure: table({
            headers: [r`$B$`, r`Periodo $T = \frac{2\pi}{B}$`, r`Frecuencia $f = \frac{1}{T}$`],
            rows: [
              [r`$\frac{\pi}{2}$`, r`$4$ s`, r`$\frac{1}{4}$ Hz`],
              [r`$\pi$`, r`$2$ s`, r`$\frac{1}{2}$ Hz`],
              [r`$2\pi$`, r`$1$ s`, r`$1$ Hz`],
              [r`$4\pi$`, r`$\frac{1}{2}$ s`, r`$2$ Hz`],
            ],
            alt: 'Tabla con cuatro valores de B, su periodo y su frecuencia. A mayor B, menor periodo y mayor frecuencia.',
          }),
          caption: r`Más $B$: menos periodo y más frecuencia. $T$ y $f$ son inversos.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en alguien en un columpio. Va de un extremo al otro y regresa, una y otra vez, siempre con el mismo ritmo. Ese vaivén se describe con un seno o un coseno, y tres números lo resumen. ' +
        'El primero es la amplitud: qué tanto se aleja el columpio del centro. Es la altura de la onda. ' +
        'El segundo es el periodo: cuánto tarda en completar un vaivén entero. Se mide en segundos. ' +
        'El tercero es la frecuencia: cuántos vaivenes completa en cada segundo. El periodo y la frecuencia son inversos: si cada vaivén tarda dos segundos, hay medio vaivén por segundo. ' +
        'Para escribir la función, el número que multiplica al tiempo dentro del seno o del coseno se llama be, y cumple que el periodo es dos pi entre be. ' +
        'Si el columpio empieza en el extremo, usa coseno. Si empieza en el centro, usa seno.',
      mnemonic: 'Amplitud: lo alto. Periodo: lo largo. Frecuencia: cuántos por segundo, el inverso del periodo.',
      selfTalk: 'Explica con tus palabras qué significan amplitud, periodo y frecuencia en un columpio, y cómo se relacionan el periodo y la frecuencia.',
    },

    reading: {
      text: r`**Definición.** Un movimiento armónico simple se modela con
$$y(t) = A\cos(Bt) \qquad \text{o} \qquad y(t) = A\sen(Bt),$$
donde $t$ es el tiempo. Si la cantidad oscila alrededor de un valor $c$ distinto de cero, se suma esa **línea media**: $y(t) = c + A\cos(Bt)$.

- **Amplitud:** $|A|$, la distancia máxima a la posición de equilibrio (o a la línea media).
- **Periodo:** $T = \dfrac{2\pi}{|B|}$, el tiempo de un ciclo completo.
- **Frecuencia:** $f = \dfrac{1}{T} = \dfrac{|B|}{2\pi}$, el número de ciclos por unidad de tiempo. Si $t$ está en segundos, se mide en hercios (Hz $=$ ciclos por segundo). Se tiene $B = 2\pi f$.

**Procedimiento** para escribir un modelo:

1. Con el máximo y el mínimo, calcula la línea media $c = \frac{\text{máx} + \text{mín}}{2}$ y la amplitud $A = \frac{\text{máx} - \text{mín}}{2}$.
2. Con el periodo $T$ (o la frecuencia $f$), calcula $B = \frac{2\pi}{T} = 2\pi f$.
3. Elige la función según el estado en $t = 0$: máximo $\Rightarrow c + A\cos(Bt)$; mínimo $\Rightarrow c - A\cos(Bt)$; equilibrio subiendo $\Rightarrow c + A\sen(Bt)$; equilibrio bajando $\Rightarrow c - A\sen(Bt)$.
4. Verifica evaluando en $t = 0$ y en $t = T$: deben dar el mismo valor.

**Notas.**

- La amplitud no es la diferencia entre máximo y mínimo (eso es el doble de la amplitud).
- Las unidades de $B$ son radianes por unidad de tiempo; las de $f$, ciclos por unidad de tiempo.
- Con un desfase $c$ también se puede empezar en cualquier punto del ciclo: $y = A\sen(B(t - c))$.`,
      terms: [
        { term: 'Amplitud', def: r`Distancia máxima que la cantidad se aleja de su posición de equilibrio: $|A|$.` },
        { term: 'Periodo', def: r`Tiempo que dura un ciclo completo: $T = \frac{2\pi}{|B|}$.` },
        { term: 'Frecuencia', def: r`Número de ciclos por unidad de tiempo, $f = \frac{1}{T}$. Se mide en hercios (Hz) cuando el tiempo está en segundos.` },
        { term: 'Línea media', def: r`Valor central alrededor del cual oscila la función, $c = \frac{\text{máx} + \text{mín}}{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, el eje horizontal es el tiempo $t$ y la gráfica es $y = a\cos\left(\frac{2\pi}{p}t\right)$: $a$ es la amplitud y $p$ el periodo. 1) Pon $a = 2$ y $p = 4$ y localiza dos máximos consecutivos: ¿cuánto los separa? 2) **Predice** cómo se verá la gráfica con $p = 2$ antes de moverla; luego comprueba cuántos ciclos caben en $12$ s y compáralos con la frecuencia que muestra la lectura. 3) Fija $p$ y cambia $a$: ¿qué se mueve y qué se queda igual? 4) Escribe una regla que relacione el periodo con el número de ciclos que ves en $12$ s.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 5, step: 0.5, value: 2 },
          { name: 'p', label: 'p', min: 1, max: 6, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [0, 12],
          y: [-6.5, 6.5],
          xLabel: 't',
          yLabel: 'y',
          fns: [{ expr: 'a*cos(2*pi*x/p)', color: 'azul' }],
          segments: [
            { from: [0, 0], to: [0, 'a'], color: 'verde' },
            { from: [0, -6], to: ['p', -6], color: 'naranja' },
          ],
          points: [
            { x: 0, y: 'a', color: 'rojo' },
            { x: 'p', y: 'a', color: 'rojo' },
          ],
          alt: 'Coseno azul con amplitud a y periodo p. Un segmento verde vertical mide la amplitud en el origen, un segmento naranja horizontal en la parte baja mide el periodo, y dos puntos rojos marcan dos máximos consecutivos.',
        }),
        readouts: [
          { label: r`Amplitud $a$`, expr: 'a', decimals: 1 },
          { label: r`Periodo $p$`, expr: 'p', decimals: 1 },
          { label: r`Frecuencia $\frac{1}{p}$`, expr: '1/p', decimals: 3 },
          { label: r`$B = \frac{2\pi}{p}$`, expr: '2*pi/p', decimals: 3 },
        ],
        prompt: r`El segmento \verde{verde} es la amplitud y el \naranja{naranja} es el periodo. ¿Qué pasa con la frecuencia cuando el periodo se reduce a la mitad?`,
      },
    },

    formulas: [
      r`y = A\cos(Bt) \quad \text{o} \quad y = A\sen(Bt)`,
      r`T = \frac{2\pi}{|B|}`,
      r`f = \frac{1}{T} = \frac{|B|}{2\pi}, \qquad B = 2\pi f`,
      r`y = c + A\cos(Bt), \quad c = \frac{\text{máx} + \text{mín}}{2}, \quad A = \frac{\text{máx} - \text{mín}}{2}`,
    ],

    mistakes: [
      {
        wrong: r`En $y = 3\cos(2t)$ el periodo es $2$.`,
        right: r`$T = \frac{2\pi}{2} = \pi$`,
        why: r`El número que multiplica a $t$ es $B$, no el periodo. El periodo se obtiene con $T = \frac{2\pi}{B}$: un ciclo ocurre cuando el argumento $Bt$ recorre $2\pi$.`,
      },
      {
        wrong: r`Si el periodo es $4$ s, entonces la frecuencia es $4$ Hz.`,
        right: r`$f = \frac{1}{4}$ Hz`,
        why: r`Periodo y frecuencia son inversos, no iguales. Un ciclo que tarda $4$ s significa que en cada segundo se completa solo un cuarto de ciclo.`,
      },
      {
        wrong: r`Si la altura oscila entre $2$ m y $8$ m, la amplitud es $6$ m.`,
        right: r`La amplitud es $\frac{8 - 2}{2} = 3$ m.`,
        why: r`La amplitud se mide desde la línea media hasta un extremo, no de extremo a extremo. La diferencia entre máximo y mínimo es el **doble** de la amplitud.`,
      },
    ],

    realWorld: r`La corriente de los enchufes oscila con una frecuencia de $60$ Hz en México, y la nota La de un instrumento musical vibra a $440$ Hz. Las mareas, el péndulo de un reloj y la altura de una cabina de noria siguen el mismo modelo con distintos valores de amplitud, periodo y frecuencia.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'escribir-modelo':
        return escribirModelo(rng, level);
      case 'evaluar-tiempo':
        return evaluarTiempo(rng, level);
      case 'desde-datos':
        return desdeDatos(rng, level);
      default:
        return leerModelo(rng, level);
    }
  },
});
