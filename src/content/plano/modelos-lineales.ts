/**
 * Modelos lineales: construir un modelo a partir del valor inicial y la razón de cambio, o de dos datos;
 * interpretar el coeficiente y el término independiente; y usar el modelo para predecir.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, NAMES, plural } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['construir', 'dos-datos', 'interpretar', 'predecir'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Contextos                                                                  */
/* -------------------------------------------------------------------------- */

type Range = [lo: number, hi: number, step: number];

interface Ctx {
  /** Letra de la variable dependiente y de la independiente. */
  dep: string;
  indep: string;
  /** Unidades de la dependiente (texto y símbolo para fórmulas). */
  unitDep: string;
  unitTex: string;
  /** Unidad de la independiente, en plural. */
  unitIndep: string;
  b: Range;
  m: Range;
  /** La cantidad disminuye. */
  dec: boolean;
  /** Admite pendientes con medios. */
  half: boolean;
  /** Mínimo valor aceptable de la dependiente (para que el modelo tenga sentido). */
  floor: number;
  depNp: string;
  indepNp: string;
  setting(name: string): string;
  initial(name: string, b: number): string;
  rate(name: string, k: number, total: number): string;
  at(n: number): string;
  evalQ(name: string, n: number): string;
  solveQ(name: string, v: number): string;
  bMeaning: string;
  mMeaning: string;
}

/** Cantidad con su unidad en LaTeX. */
function amt(ctx: Ctx, n: number | Frac): string {
  const v = fmt.num(n);
  if (ctx.unitTex === '%') return `$${v}\\ \\%$`;
  if (ctx.unitTex === '°C') return `$${v}^\\circ\\text{C}$`;
  return `$${v}\\ \\text{${ctx.unitTex}}$`;
}

const every = (k: number, one: string, many: string): string => (k === 1 ? one : many.replace('#', String(k)));

const CONTEXTS: Ctx[] = [
  {
    dep: 'C', indep: 'x', unitDep: 'pesos', unitTex: 'pesos', unitIndep: 'kilómetros', b: [20, 50, 5], m: [5, 15, 1], dec: false, half: true, floor: 0,
    depNp: 'el costo total del viaje', indepNp: 'los kilómetros recorridos',
    setting: () => 'En una ciudad, el costo de un viaje en taxi depende linealmente de los kilómetros recorridos.',
    initial(_n, b) { return `Un taxi cobra un banderazo de ${amt(this, b)}`; },
    rate(_n, k, total) { return `y ${amt(this, total)} por cada ${every(k, 'kilómetro recorrido', '# kilómetros recorridos')}`; },
    at: (n) => `después de ${plural(n, 'kilómetro')}`,
    evalQ: (_n, n) => `¿Cuánto cuesta un viaje de ${plural(n, 'kilómetro')}?`,
    solveQ(_n, v) { return `¿Cuántos kilómetros se recorrieron si el viaje costó ${amt(this, v)}?`; },
    bMeaning: 'el costo antes de recorrer algún kilómetro (el banderazo), en pesos',
    mMeaning: 'lo que aumenta el costo por cada kilómetro adicional, en pesos por kilómetro',
  },
  {
    dep: 'C', indep: 't', unitDep: 'pesos', unitTex: 'pesos', unitIndep: 'meses', b: [300, 900, 50], m: [200, 600, 50], dec: false, half: false, floor: 0,
    depNp: 'el costo total acumulado', indepNp: 'los meses transcurridos',
    setting: (n) => `${n} se inscribe en un gimnasio y su gasto total crece linealmente con los meses.`,
    initial(_n, b) { return `El gimnasio cobra ${amt(this, b)} de inscripción`; },
    rate(_n, k, total) { return `y ${amt(this, total)} ${every(k, 'cada mes', 'cada # meses')}`; },
    at: (n) => `después de ${plural(n, 'mes', 'meses')}`,
    evalQ: (name, n) => `¿Cuánto habrá pagado ${name} en total después de ${plural(n, 'mes', 'meses')}?`,
    solveQ(name, v) { return `¿Cuántos meses lleva inscrito ${name} si ya pagó ${amt(this, v)} en total?`; },
    bMeaning: 'lo que se paga al inscribirse, antes de cubrir alguna mensualidad, en pesos',
    mMeaning: 'lo que se paga por cada mes adicional (la mensualidad), en pesos por mes',
  },
  {
    dep: 'V', indep: 't', unitDep: 'litros', unitTex: 'litros', unitIndep: 'minutos', b: [200, 600, 50], m: [5, 20, 5], dec: true, half: false, floor: 20,
    depNp: 'el volumen de agua en la cisterna', indepNp: 'el tiempo transcurrido',
    setting: () => 'Una cisterna se vacía con una bomba que extrae agua a un ritmo constante.',
    initial(_n, b) { return `La cisterna contiene ${amt(this, b)}`; },
    rate(_n, k, total) { return `y se vacía ${every(k, `a razón de ${amt(this, total)} por minuto`, `${amt(this, total)} cada # minutos`)}`; },
    at: (n) => `a los ${plural(n, 'minuto')}`,
    evalQ: (_n, n) => `¿Cuántos litros quedan a los ${plural(n, 'minuto')}?`,
    solveQ(_n, v) { return `¿Después de cuántos minutos quedan ${amt(this, v)} en la cisterna?`; },
    bMeaning: 'el volumen de agua al empezar, en litros',
    mMeaning: 'lo que disminuye el volumen de agua por cada minuto que pasa, en litros por minuto',
  },
  {
    dep: 'h', indep: 't', unitDep: 'cm', unitTex: 'cm', unitIndep: 'semanas', b: [10, 40, 5], m: [2, 6, 1], dec: false, half: true, floor: 0,
    depNp: 'la altura de la planta', indepNp: 'las semanas transcurridas',
    setting: (n) => `${n} compra una planta y registra su crecimiento, que es aproximadamente constante.`,
    initial(_n, b) { return `La planta medía ${amt(this, b)} al comprarla`; },
    rate(_n, k, total) { return `y crece ${amt(this, total)} ${every(k, 'cada semana', 'cada # semanas')}`; },
    at: (n) => `después de ${plural(n, 'semana')}`,
    evalQ: (_n, n) => `¿Cuánto medirá la planta después de ${plural(n, 'semana')}?`,
    solveQ(_n, v) { return `¿Cuántas semanas pasan hasta que la planta mida ${amt(this, v)}?`; },
    bMeaning: 'la altura de la planta al comprarla, en centímetros',
    mMeaning: 'lo que crece la planta cada semana, en centímetros por semana',
  },
  {
    dep: 'A', indep: 't', unitDep: 'pesos', unitTex: 'pesos', unitIndep: 'semanas', b: [200, 800, 50], m: [50, 200, 10], dec: false, half: false, floor: 0,
    depNp: 'el dinero ahorrado', indepNp: 'las semanas transcurridas',
    setting: (n) => `${n} lleva el registro de sus ahorros.`,
    initial(n, b) { return `${n} tiene ahorrados ${amt(this, b)}`; },
    rate(_n, k, total) { return `y agrega ${amt(this, total)} ${every(k, 'cada semana', 'cada # semanas')}`; },
    at: (n) => `después de ${plural(n, 'semana')}`,
    evalQ: (name, n) => `¿Cuánto habrá ahorrado ${name} después de ${plural(n, 'semana')}?`,
    solveQ(name, v) { return `¿Cuántas semanas tardará ${name} en reunir ${amt(this, v)}?`; },
    bMeaning: 'el dinero que ya había ahorrado al empezar, en pesos',
    mMeaning: 'lo que aumenta el ahorro cada semana, en pesos por semana',
  },
  {
    dep: 'B', indep: 't', unitDep: '%', unitTex: '%', unitIndep: 'minutos', b: [80, 100, 10], m: [2, 6, 1], dec: true, half: false, floor: 10,
    depNp: 'el porcentaje de batería del dron', indepNp: 'los minutos de vuelo',
    setting: (n) => `${n} vuela un dron cuya batería se descarga a un ritmo constante.`,
    initial(_n, b) { return `La batería marcaba ${amt(this, b)} al despegar`; },
    rate(_n, k, total) { return `y se descarga ${amt(this, total)} ${every(k, 'cada minuto', 'cada # minutos')}`; },
    at: (n) => `a los ${plural(n, 'minuto')} de vuelo`,
    evalQ: (_n, n) => `¿Qué porcentaje de batería queda a los ${plural(n, 'minuto')} de vuelo?`,
    solveQ(_n, v) { return `¿A los cuántos minutos de vuelo la batería marca ${amt(this, v)}?`; },
    bMeaning: 'el porcentaje de batería al despegar',
    mMeaning: 'lo que disminuye la batería cada minuto, en puntos porcentuales por minuto',
  },
  {
    dep: 'T', indep: 't', unitDep: '°C', unitTex: '°C', unitIndep: 'minutos', b: [70, 95, 5], m: [2, 5, 1], dec: true, half: true, floor: 30,
    depNp: 'la temperatura de la sopa', indepNp: 'los minutos transcurridos',
    setting: () => 'Durante los primeros minutos, una sopa recién servida se enfría a un ritmo aproximadamente constante.',
    initial(_n, b) { return `La sopa se sirve a ${amt(this, b)}`; },
    rate(_n, k, total) { return `y se enfría ${amt(this, total)} ${every(k, 'cada minuto', 'cada # minutos')}`; },
    at: (n) => `a los ${plural(n, 'minuto')}`,
    evalQ: (_n, n) => `¿A qué temperatura estará la sopa a los ${plural(n, 'minuto')}?`,
    solveQ(_n, v) { return `¿Después de cuántos minutos estará la sopa a ${amt(this, v)}?`; },
    bMeaning: 'la temperatura de la sopa al servirla, en grados Celsius',
    mMeaning: 'lo que baja la temperatura cada minuto, en grados Celsius por minuto',
  },
  {
    dep: 'L', indep: 't', unitDep: 'cm', unitTex: 'cm', unitIndep: 'horas', b: [20, 30, 2], m: [2, 4, 1], dec: true, half: true, floor: 2,
    depNp: 'la longitud de la vela', indepNp: 'las horas que lleva encendida',
    setting: () => 'Una vela se consume a un ritmo constante mientras permanece encendida.',
    initial(_n, b) { return `Una vela nueva mide ${amt(this, b)}`; },
    rate(_n, k, total) { return `y se consume ${amt(this, total)} ${every(k, 'cada hora', 'cada # horas')}`; },
    at: (n) => `después de ${plural(n, 'hora')}`,
    evalQ: (_n, n) => `¿Cuánto mide la vela después de ${plural(n, 'hora')} encendida?`,
    solveQ(_n, v) { return `¿Cuántas horas lleva encendida la vela si mide ${amt(this, v)}?`; },
    bMeaning: 'la longitud de la vela antes de encenderla, en centímetros',
    mMeaning: 'lo que disminuye la longitud de la vela cada hora, en centímetros por hora',
  },
];
const pickRange = (rng: Rng, [lo, hi, st]: Range): number => lo + st * rng.int(0, Math.floor((hi - lo) / st));

/** Contexto, valor inicial b y razón de cambio m (positiva; el signo lo da `ctx.dec`). */
function setup(rng: Rng, level: Level, half = false): { ctx: Ctx; b: number; m: Frac; s: 1 | -1; name: string; tMax: number } {
  for (let i = 0; i < 300; i++) {
    const ctx = rng.pick(level === 1 ? CONTEXTS.filter((c) => !c.dec) : CONTEXTS);
    if (half && !ctx.half) continue;
    const b = pickRange(rng, ctx.b);
    let m = Frac.of(pickRange(rng, ctx.m));
    if (half) m = m.add(Frac.of(1, 2));
    const s: 1 | -1 = ctx.dec ? -1 : 1;
    // Mayor valor de la variable independiente con el que el modelo tiene sentido.
    const tMax = ctx.dec ? Math.floor((b - ctx.floor) / m.toNumber()) : 12;
    if (tMax < 4) continue;
    return { ctx, b, m, s, name: rng.pick(NAMES), tMax };
  }
  throw new Error('modelos-lineales: no se pudo preparar el contexto');
}

/** Modelo `dep = b ± m·indep` en LaTeX y en sintaxis del motor. */
function model(ctx: Ctx, b: number, m: Frac, s: 1 | -1, swap = false): { tex: string; expr: string; rhsTex: string } {
  const list: [Frac | number, string][] = swap ? [[m.mul(s).toNumber(), ctx.indep], [b, '']] : [[b, ''], [m.mul(s).toNumber(), ctx.indep]];
  const rhsTex = fmt.terms(list);
  return { tex: `${ctx.dep} = ${rhsTex}`, expr: ex.terms(list), rhsTex };
}

/** «de» + grupo nominal, con la contracción «del». */
const de = (np: string): string => (np.startsWith('el ') ? `del ${np.slice(3)}` : `de ${np}`);

const varsText = (ctx: Ctx): string => `${ctx.depNp}, $${ctx.dep}$ (en ${ctx.unitDep}), en términos ${de(ctx.indepNp)}, $${ctx.indep}$`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: construir el modelo                                            */
/* -------------------------------------------------------------------------- */

function construir(rng: Rng, level: Level): Problem {
  const { ctx, b, m, s, name } = setup(rng, level);
  const k = level === 3 ? rng.pick([2, 5, 10]) : 1;
  const total = m.mul(k);
  const mod = model(ctx, b, m, s);

  const steps = [
    step(
      r`El **valor inicial** es lo que vale ${ctx.depNp} cuando $${ctx.indep} = 0$: aquí es $${fmt.num(b)}$. Será el término independiente del modelo.`,
    ),
  ];
  if (k > 1) {
    steps.push(
      step(
        r`La **razón de cambio** es lo que cambia ${ctx.depNp} por **una** unidad ${de(ctx.indepNp)}: divide el cambio entre las $${k}$ unidades.`,
        r`m = ${s < 0 ? '-' : ''}\frac{${fmt.num(total)}}{${k}} = ${fmt.num(m.mul(s).toNumber())}`,
        { prompt: r`¿Cuánto cambia (con su signo) por cada unidad ${de(ctx.indepNp)}?`, answer: ans.num(m.mul(s).toNumber()) },
      ),
    );
  } else {
    steps.push(
      step(
        r`La **razón de cambio** es el cambio por cada unidad ${de(ctx.indepNp)}: aquí vale $${fmt.num(m.toNumber())}$ por unidad. ${ctx.dec ? 'Como la cantidad **disminuye**, la pendiente es negativa.' : 'Como la cantidad **aumenta**, la pendiente es positiva.'}`,
        undefined,
        { prompt: r`¿Cuál es la pendiente del modelo (con su signo)?`, answer: ans.num(m.mul(s).toNumber()) },
      ),
    );
  }
  steps.push(
    step(
      r`Un modelo lineal tiene la forma $y = mx + b$ con $b$ el valor inicial y $m$ la razón de cambio${ctx.dec ? ' (negativa aquí)' : ''}.`,
      r`${mod.tex}`,
    ),
  );

  return {
    variant: 'construir',
    statement: r`${ctx.setting(name)} ${ctx.initial(name, b)} ${ctx.rate(name, k, total.toNumber())}. Escribe una ecuación que exprese ${varsText(ctx)}.`,
    answer: ans.eq(ctx.dep, mod.expr, 'explicit', [ctx.indep]),
    answerLatex: mod.tex,
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`Busca dos datos: el valor inicial (cuando $${ctx.indep} = 0$) y cuánto cambia por cada unidad.`,
      r`El valor inicial va solo; la razón de cambio multiplica a $${ctx.indep}$. Si la cantidad disminuye, la razón de cambio es negativa.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: modelo a partir de dos datos                                   */
/* -------------------------------------------------------------------------- */

function dosDatos(rng: Rng, level: Level): Problem {
  const { ctx, b, m, s, name, tMax } = setup(rng, level, level === 3);
  let t1 = 1;
  let t2 = 3;
  const hi = Math.min(tMax, level === 1 ? 5 : 10);
  if (level === 3) {
    // Con pendientes de medios, los tiempos pares dan valores enteros.
    const evens: number[] = [];
    for (let t = 2; t <= hi; t += 2) evens.push(t);
    [t1, t2] = rng.pickN(evens, 2).sort((a, c) => a - c);
  } else {
    t1 = rng.int(1, hi - 1);
    t2 = rng.int(t1 + 1, hi);
  }
  const mm = m.mul(s);
  const v1 = mm.mul(t1).add(b);
  const v2 = mm.mul(t2).add(b);
  const mod = model(ctx, b, m, s);
  const dt = t2 - t1;
  const dv = v2.sub(v1);
  const depShort = ctx.depNp;
  const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

  return {
    variant: 'dos-datos',
    statement: r`${ctx.setting(name)} ${cap(ctx.at(t1))}, ${depShort} es ${amt(ctx, v1)}, y ${ctx.at(t2)}, es ${amt(ctx, v2)}. Escribe una ecuación lineal que exprese ${varsText(ctx)}.`,
    answer: ans.eq(ctx.dep, mod.expr, 'explicit', [ctx.indep]),
    answerLatex: mod.tex,
    seconds: level === 3 ? 160 : 120,
    calc: level === 3,
    hints: [
      r`Cada dato es un punto $(${ctx.indep}, ${ctx.dep})$. Calcula la pendiente con los dos puntos: cambio de $${ctx.dep}$ entre cambio de $${ctx.indep}$.`,
      r`Después sustituye la pendiente y uno de los puntos en $${ctx.dep} = m${ctx.indep} + b$ para hallar $b$.`,
    ],
    solution: [
      step(
        r`Los datos son los puntos $${fmt.point(t1, v1)}$ y $${fmt.point(t2, v2)}$. La razón de cambio es la pendiente entre ellos.`,
        dt === 1 ? r`m = \frac{${fmt.num(v2)} - ${fmt.paren(v1)}}{${t2} - ${t1}} = ${fmt.num(mm.toNumber())}` : r`m = \frac{${fmt.num(v2)} - ${fmt.paren(v1)}}{${t2} - ${t1}} = \frac{${fmt.num(dv)}}{${dt}} = ${fmt.num(mm.toNumber())}`,
        { prompt: r`¿Cuál es la razón de cambio $m$?`, answer: ans.num(mm.toNumber()) },
      ),
      step(
        r`Sustituye $m$ y el primer punto en $${ctx.dep} = m${ctx.indep} + b$ y despeja $b$, el valor inicial.`,
        r`${fmt.num(v1)} = ${fmt.paren(mm.toNumber())}(${t1}) + b \quad\Rightarrow\quad b = ${fmt.num(v1)} ${mm.mul(t1).sign() >= 0 ? '-' : '+'} ${fmt.num(mm.mul(t1).abs())} = ${b}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: ans.num(b) },
      ),
      step(r`Escribe el modelo con $m$ y $b$.`, r`${mod.tex}`),
      step(
        r`Interpretación: $b = ${b}$ es el valor inicial, el de $${ctx.dep}$ cuando $${ctx.indep} = 0$, y $m = ${fmt.num(mm.toNumber())}$ es cuánto ${ctx.dec ? 'disminuye' : 'aumenta'} $${ctx.dep}$ por cada unidad que aumenta $${ctx.indep}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: interpretar los coeficientes                                   */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  const { ctx, b, m, s, name } = setup(rng, level);
  const askM = rng.bool();
  const mod = model(ctx, b, m, s, level === 3);
  const mAbs = fmt.num(m.toNumber());
  const lit = (value: number | Frac): string => `el valor de $${ctx.dep}$ cuando $${ctx.indep} = ${fmt.num(value)}$`;
  const correct = askM ? ctx.mMeaning : ctx.bMeaning;
  const options = askM
    ? [ctx.mMeaning, ctx.bMeaning, lit(m), lit(1)]
    : [ctx.bMeaning, ctx.mMeaning, lit(b), lit(1)];
  // Evita opciones repetidas (p. ej. si m = 1).
  const unique = options.filter((o, i) => options.indexOf(o) === i);
  const finalOptions = unique.length >= 3 ? unique : [...unique, `la mitad del valor de $${ctx.dep}$ cuando $${ctx.indep} = 0$`];
  const target = askM ? r`el coeficiente de $${ctx.indep}$` : r`el término independiente (el número que no multiplica a $${ctx.indep}$)`;

  return {
    variant: 'interpretar',
    statement: r`${ctx.setting(name)} Un modelo para ${ctx.depNp} es $${mod.tex}$, donde $${ctx.dep}$ está en ${ctx.unitDep} y $${ctx.indep}$ son ${ctx.unitIndep}. ¿Qué representa ${target}?`,
    answer: ans.choice(finalOptions, 0),
    seconds: 50,
    hints: [
      r`Compara con $y = mx + b$: $b$ es el valor cuando $x = 0$ y $m$ es lo que cambia $y$ por cada unidad de $x$.`,
      r`Fíjate en las unidades: una razón de cambio se mide en unidades de $${ctx.dep}$ por cada unidad de $${ctx.indep}$.`,
    ],
    solution: [
      step(
        r`Compara el modelo con la forma $y = mx + b$: aquí $m = ${fmt.num(m.mul(s).toNumber())}$ y $b = ${b}$.`,
        r`${mod.tex}`,
      ),
      step(
        askM
          ? r`El coeficiente de $${ctx.indep}$ es la **pendiente**, la razón de cambio: cuánto cambia $${ctx.dep}$ por cada unidad que aumenta $${ctx.indep}$. Aquí ${ctx.dec ? `disminuye $${mAbs}$` : `aumenta $${mAbs}$`} por unidad (y se mide en ${ctx.unitDep} por unidad).`
          : r`El término independiente es el valor de $${ctx.dep}$ cuando $${ctx.indep} = 0$: el **valor inicial**. Sustituye: $${ctx.dep} = ${b}$ cuando $${ctx.indep} = 0$.`,
      ),
      step(r`Por lo tanto representa ${correct}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: predecir con el modelo                                         */
/* -------------------------------------------------------------------------- */

function predecir(rng: Rng, level: Level): Problem {
  const { ctx, b, m, s, name, tMax } = setup(rng, level);
  const mm = m.mul(s);
  const mod = model(ctx, b, m, s);
  const k = level === 3 ? rng.pick([2, 5]) : 1;
  const unit = ctx.unitIndep;

  if (level === 1) {
    // Evaluar el modelo.
    const x0 = rng.int(2, Math.min(tMax, 10));
    const value = mm.mul(x0).add(b);
    const prod = mm.mul(x0);
    return {
      variant: 'predecir',
      statement: r`${ctx.setting(name)} Un modelo para ${ctx.depNp} es $${mod.tex}$, donde $${ctx.dep}$ está en ${ctx.unitDep} y $${ctx.indep}$ son ${ctx.unitIndep}. ${ctx.evalQ(name, x0)}`,
      answer: ans.num(value.toNumber(), { unit: ctx.unitDep }),
      oracle: { kind: 'value', expr: mod.expr, at: { [ctx.indep]: x0 } },
      seconds: 50,
      calc: false,
      hints: [r`Sustituye el valor dado de $${ctx.indep}$ en el modelo y calcula.`, r`Primero multiplica $${fmt.num(mm.toNumber())} \cdot ${x0}$ y después suma el valor inicial.`],
      solution: [
        step(r`Sustituye $${ctx.indep} = ${x0}$ en el modelo.`, r`${ctx.dep} = ${fmt.terms([[b, ''], [mm.toNumber(), `(${x0})`]])}`),
        step(r`Calcula el producto.`, r`${ctx.dep} = ${fmt.terms([[b, ''], [prod, '']])}`, { prompt: r`¿Cuánto vale $${fmt.num(mm.toNumber())} \cdot ${x0}$?`, answer: ans.num(prod.toNumber()) }),
        step(r`Suma: el resultado es $${fmt.num(value)}$ ${ctx.unitDep}.`, r`${ctx.dep} = ${fmt.num(value)}`),
      ],
    };
  }

  // Niveles 2 y 3: resolver para la variable independiente.
  const x0 = rng.int(3, Math.min(tMax, 12));
  const target = mm.mul(x0).add(b);
  if (level === 2) {
    const rest = target.sub(b);
    return {
      variant: 'predecir',
      statement: r`${ctx.setting(name)} Un modelo para ${ctx.depNp} es $${mod.tex}$, donde $${ctx.dep}$ está en ${ctx.unitDep} y $${ctx.indep}$ son ${ctx.unitIndep}. ${ctx.solveQ(name, target.toNumber())}`,
      answer: ans.num(x0, { unit }),
      oracle: { kind: 'roots', lhs: mod.expr, rhs: ex.num(target), var: ctx.indep },
      seconds: 90,
      hints: [r`Escribe una ecuación igualando el modelo al valor dado y despeja $${ctx.indep}$.`, r`Resta el valor inicial en ambos lados y luego divide entre la razón de cambio.`],
      solution: [
        step(r`Iguala el modelo al valor dado.`, r`${fmt.terms([[b, ''], [mm.toNumber(), ctx.indep]])} = ${fmt.num(target)}`),
        step(
          r`Resta $${b}$ a ambos lados para dejar solo el término con $${ctx.indep}$.`,
          r`${fmt.coef(mm.toNumber(), ctx.indep)} = ${fmt.num(rest)}`,
          { prompt: r`¿Cuánto vale $${fmt.num(target)} - ${b}$?`, answer: ans.num(rest.toNumber()) },
        ),
        step(r`Divide entre el coeficiente de $${ctx.indep}$.`, r`${ctx.indep} = \frac{${fmt.num(rest)}}{${fmt.num(mm.toNumber())}} = ${x0}`),
        step(r`La respuesta es $${x0}$ ${unit}.`),
      ],
    };
  }

  // Nivel 3: construir el modelo con la razón dada por varias unidades y luego resolver.
  const total = m.mul(k);
  const rest = target.sub(b);
  return {
    variant: 'predecir',
    statement: r`${ctx.setting(name)} ${ctx.initial(name, b)} ${ctx.rate(name, k, total.toNumber())}. ${ctx.solveQ(name, target.toNumber())}`,
    answer: ans.num(x0, { unit }),
    oracle: { kind: 'roots', lhs: mod.expr, rhs: ex.num(target), var: ctx.indep },
    seconds: 150,
    calc: true,
    hints: [
      r`Primero obtén el modelo: valor inicial y razón de cambio **por unidad**.`,
      r`Después iguala el modelo al valor que te dan y despeja $${ctx.indep}$.`,
    ],
    solution: [
      step(
        k > 1 ? r`Razón de cambio por unidad: divide el cambio entre las $${k}$ unidades.` : r`La razón de cambio por unidad es la dada.`,
        k > 1 ? r`m = \frac{${fmt.num(total.mul(s))}}{${k}} = ${fmt.num(mm.toNumber())}` : r`m = ${fmt.num(mm.toNumber())}`,
        { prompt: r`¿Cuál es la razón de cambio por unidad (con su signo)?`, answer: ans.num(mm.toNumber()) },
      ),
      step(r`El modelo, con valor inicial $${b}$, es:`, r`${mod.tex}`),
      step(r`Iguala el modelo al valor pedido y resta $${b}$ en ambos lados.`, r`${fmt.coef(mm.toNumber(), ctx.indep)} = ${fmt.num(target)} - ${fmt.paren(b)} = ${fmt.num(rest)}`),
      step(r`Divide entre el coeficiente de $${ctx.indep}$.`, r`${ctx.indep} = \frac{${fmt.num(rest)}}{${fmt.num(mm.toNumber())}} = ${x0}`, { prompt: r`¿Cuánto vale $${ctx.indep}$?`, answer: ans.num(x0) }),
      step(r`La respuesta es $${x0}$ ${unit}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/modelos-lineales',

  lesson: {
    intro: r`Muchas situaciones cambian a un ritmo constante: un taxi que cobra por kilómetro, una cisterna que se vacía, un ahorro semanal. Su gráfica es una recta y su ecuación $y = mx + b$ tiene un significado concreto: la pendiente $m$ es la **razón de cambio** (cuánto cambia $y$ por cada unidad de $x$) y la intersección $b$ es el **valor inicial** (el valor de $y$ cuando $x = 0$). Con ese modelo puedes predecir valores que no mediste.`,

    visual: {
      text: r`La gráfica muestra el costo de un taxi: $C = \rojo{20} + \verde{8}x$, con $x$ los kilómetros. El punto \rojo{rojo} es el **valor inicial**: el banderazo de \rojo{20} pesos, que se paga aun sin recorrer nada. El triángulo muestra la **razón de cambio**: por cada \naranja{1} kilómetro adicional el costo sube \verde{8} pesos.

Con el modelo se predice: para $x = 5$ km, $C = 20 + 8 \cdot 5 = 60$ pesos (el punto \morado{morado}). La segunda figura es una cisterna que se vacía: ahora la pendiente es negativa, porque la cantidad **disminuye**.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [0, 90],
            fns: [{ expr: '20 + 8x', color: 'azul', domain: [0, 8] }],
            segments: [
              { from: [2, 36], to: [3, 36], color: 'naranja', label: r`1` },
              { from: [3, 36], to: [3, 44], color: 'verde', label: r`8` },
            ],
            points: [
              { x: 0, y: 20, color: 'rojo', label: r`(0, 20)` },
              { x: 5, y: 60, color: 'morado', label: r`(5, 60)` },
            ],
            xLabel: r`x\ (\text{km})`,
            yLabel: r`C\ (\text{pesos})`,
            alt: `Gráfica de una recta que parte de veinte pesos en el eje vertical y sube ocho pesos por cada kilómetro. Un punto rojo marca el valor inicial veinte y un punto morado marca sesenta pesos a los cinco kilómetros.`,
          }),
          caption: r`Valor inicial \rojo{20}; razón de cambio \verde{8} pesos por km. Predicción: 5 km cuestan \morado{60} pesos.`,
        },
        {
          figure: graph({
            x: [-1, 11],
            y: [0, 220],
            fns: [{ expr: '200 - 20x', color: 'azul', domain: [0, 10] }],
            segments: [
              { from: [2, 160], to: [3, 160], color: 'naranja', label: r`1` },
              { from: [3, 160], to: [3, 140], color: 'verde', label: r`-20` },
            ],
            points: [
              { x: 0, y: 200, color: 'rojo', label: r`(0, 200)` },
              { x: 10, y: 0, color: 'morado', label: r`(10, 0)` },
            ],
            xLabel: r`t\ (\text{min})`,
            yLabel: r`V\ (\text{litros})`,
            alt: `Gráfica de una recta que baja desde doscientos litros en el eje vertical, veinte litros menos por cada minuto, hasta llegar a cero a los diez minutos.`,
          }),
          caption: r`$V = 200 - 20t$: valor inicial \rojo{200}; razón de cambio \verde{$-20$} litros por minuto; se vacía a los \morado{10} minutos.`,
        },
      ],
    },

    auditory: {
      script:
        'Un modelo lineal cuenta una historia con dos números. El primero es el valor inicial: cuánto había al empezar, antes de que pasara nada. Es el punto donde la recta cruza el eje vertical. ' +
        'El segundo es la razón de cambio: cuánto cambia la cantidad por cada unidad más de tiempo, de distancia o de lo que sea. Es la pendiente. Si la cantidad crece, la pendiente es positiva; si disminuye, es negativa. ' +
        'Por ejemplo, un taxi cobra veinte pesos de banderazo y ocho pesos por kilómetro. El costo es veinte más ocho por la distancia. Veinte es el valor inicial y ocho es la razón de cambio, en pesos por kilómetro. ' +
        'Si te dan dos datos en lugar de esos números, calcula primero la pendiente restando las cantidades y dividiendo entre la diferencia de tiempos; después, con uno de los datos, encuentra el valor inicial. ' +
        'Y no olvides las unidades: la razón de cambio siempre se lee como unidades de una cosa por unidad de la otra.',
      mnemonic: 'Valor inicial: dónde empiezas. Razón de cambio: cuánto cambia por cada paso. Las unidades de la pendiente son «de esto por cada aquello».',
      selfTalk: 'Inventa una situación de tu vida diaria que se pueda modelar con una recta. Explica en voz alta qué significan el valor inicial y la razón de cambio, con sus unidades.',
    },

    reading: {
      text: r`**Definición.** Un **modelo lineal** es una relación entre dos cantidades de la forma $y = mx + b$, donde:

- $m$ es la **razón de cambio** (la pendiente): el cambio de $y$ por cada unidad que aumenta $x$. Sus unidades son «unidades de $y$ por unidad de $x$». Es positiva si $y$ aumenta y negativa si disminuye.
- $b$ es el **valor inicial**: el valor de $y$ cuando $x = 0$ (la intersección con el eje $y$).

**Procedimiento (construir el modelo).**

1. Identifica las variables y sus unidades (qué es $x$ y qué es $y$).
2. Si te dan el valor inicial y la razón de cambio, escribe $y = b + mx$ directamente. Si la razón se da por varias unidades, divide para obtenerla por una unidad.
3. Si te dan dos datos $(x_1, y_1)$ y $(x_2, y_2)$, calcula $m = \dfrac{y_2 - y_1}{x_2 - x_1}$ y luego $b = y_1 - m x_1$.
4. Para **predecir**, sustituye el valor conocido y resuelve la ecuación que resulte.

**Notas.**

- El modelo solo es válido en el rango donde la situación realmente es lineal (por ejemplo, una cisterna no puede tener volumen negativo).
- Cuando $x = 0$ no tiene sentido en el contexto, $b$ es solo un valor de extrapolación.
- La intersección con el eje $x$ ($y = 0$) indica, en una cantidad que disminuye, cuándo se agota.`,
      terms: [
        { term: 'Razón de cambio', def: r`Cambio de una cantidad por cada unidad de la otra; en una recta es la pendiente $m$.` },
        { term: 'Valor inicial', def: r`Valor de $y$ cuando $x = 0$; es la intersección $b$ con el eje $y$.` },
        { term: 'Modelo lineal', def: r`Ecuación $y = mx + b$ que describe una situación con ritmo de cambio constante.` },
      ],
    },

    kinesthetic: {
      activity: r`Elige una situación de tu día a día con cambio constante (el saldo de tu celular, el nivel de una botella que vacías, una tarifa de transporte). Anota dos mediciones reales (usa unidades que den números pequeños para que quepan en los deslizadores, como decenas de pesos), calcula con ellas la razón de cambio y el valor inicial, y escribe tu modelo. Luego usa el deslizador para reproducirlo: ajusta $b$ y $m$ hasta que la recta pase por tus dos datos. **Predice** el valor para un tercer momento y compáralo con una medición real. ¿Qué pasa con la recta cuando $m$ es negativa?`,
      explore: {
        params: [
          { name: 'b', label: r`b\ (\text{valor inicial})`, min: 0, max: 20, step: 1, value: 10 },
          { name: 'm', label: r`m\ (\text{razón de cambio})`, min: -3, max: 3, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-1, 10],
          y: [-32, 52],
          fns: [{ expr: 'm*x + b', color: 'azul', domain: [0, 10] }],
          segments: [
            { from: [4, 'b + 4*m'], to: [5, 'b + 4*m'], color: 'naranja' },
            { from: [5, 'b + 4*m'], to: [5, 'b + 5*m'], color: 'verde' },
          ],
          points: [
            { x: 0, y: 'b', color: 'rojo' },
            { x: 8, y: 'b + 8*m', color: 'morado' },
          ],
          alt: `Recta azul y = m x + b para x entre cero y diez. Un punto rojo marca el valor inicial b en el eje vertical, un triángulo muestra el cambio por cada unidad y un punto morado marca el valor cuando x vale ocho.`,
        }),
        readouts: [
          { label: r`Valor inicial $b$`, expr: 'b', decimals: 0 },
          { label: r`Razón de cambio $m$`, expr: 'm', decimals: 1 },
          { label: r`Valor cuando $x = 8$ (punto morado)`, expr: 'b + 8*m', decimals: 1 },
        ],
        prompt: r`El punto \rojo{rojo} es el valor inicial $b$. En el triángulo, por cada \naranja{1} unidad de $x$ la cantidad cambia \verde{$m$}. Fija $b$ y mueve $m$; luego fija $m$ y mueve $b$. ¿Cuándo vale cero el valor en $x = 8$?`,
      },
    },

    formulas: [
      r`y = mx + b`,
      r`m = \frac{y_2 - y_1}{x_2 - x_1} \qquad b = y_1 - m x_1`,
    ],

    mistakes: [
      {
        wrong: r`Una cisterna con $500$ litros pierde $20$ litros por minuto: $V = 500 + 20t$.`,
        right: r`$V = 500 - 20t$`,
        why: r`Si la cantidad disminuye, la razón de cambio es negativa. Pregúntate: ¿al avanzar el tiempo, la cantidad sube o baja?`,
      },
      {
        wrong: r`Taxi: banderazo $\$30$ y $\$9$ por km: $C = 30x + 9$.`,
        right: r`$C = 30 + 9x$`,
        why: r`Se intercambian los papeles. La razón de cambio (lo que se paga **por cada** kilómetro) multiplica a $x$; el valor inicial (lo que se paga aunque $x = 0$) va solo.`,
      },
      {
        wrong: r`Con $(2, 14)$ y $(5, 26)$: $b = 14$, porque es el primer dato.`,
        right: r`$m = \frac{26 - 14}{5 - 2} = 4$ y $b = 14 - 4 \cdot 2 = 6$`,
        why: r`El valor inicial es el valor en $x = 0$, no el primer dato que te dan. Hay que calcular la pendiente y luego «regresar» hasta $x = 0$.`,
      },
    ],

    realWorld: r`Los planes de telefonía, las tarifas de transporte, la depreciación de un auto y el llenado de un tinaco se modelan con rectas; con la razón de cambio y el valor inicial se pueden hacer presupuestos y pronósticos rápidos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'dos-datos':
        return dosDatos(rng, level);
      case 'interpretar':
        return interpretar(rng, level);
      case 'predecir':
        return predecir(rng, level);
      default:
        return construir(rng, level);
    }
  },
});
