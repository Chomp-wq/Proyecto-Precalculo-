/**
 * Crecimiento y decaimiento exponencial: dy/dt = ky  ⇒  y = y₀ e^{kt}.
 * Hallar k, evaluar la cantidad, hallar el tiempo y usar la proporcionalidad de la razón de cambio.
 */
import { defineTopic, r, ans, step, fmt, graph } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['constante-k', 'valor-futuro', 'tiempo-necesario', 'razon-proporcional'] as const;
type Variant = (typeof VARIANTS)[number];

interface Ctx {
  /** Sujeto con artículo, en singular. */
  subj: string;
  /** Qué se cuenta o se mide (para «$y$ es …»). */
  what: string;
  /** Unidad de la cantidad (texto plano) y su nombre corto. */
  qn: string;
  /** Tiempo: nombre plural y abreviatura. */
  tn: string;
  tu: string;
}

const GROW: Ctx[] = [
  { subj: 'Un cultivo de bacterias', what: 'el número de bacterias', qn: 'bacterias', tn: 'horas', tu: 'h' },
  { subj: 'Una población de peces en un lago', what: 'el número de peces', qn: 'peces', tn: 'meses', tu: 'mes' },
  { subj: 'Una colonia de levaduras', what: 'el número de células', qn: 'células', tn: 'días', tu: 'día' },
  { subj: 'Una ciudad', what: 'el número de habitantes', qn: 'habitantes', tn: 'años', tu: 'año' },
  { subj: 'Un ahorro con capitalización continua', what: 'el saldo en pesos', qn: 'pesos', tn: 'años', tu: 'año' },
];

const DECAY: Ctx[] = [
  { subj: 'Una muestra de un isótopo radiactivo', what: 'su masa en gramos', qn: 'gramos', tn: 'días', tu: 'día' },
  { subj: 'Un medicamento en la sangre', what: 'su cantidad en miligramos', qn: 'miligramos', tn: 'horas', tu: 'h' },
  { subj: 'Una muestra de un material radiactivo', what: 'su masa en gramos', qn: 'gramos', tn: 'años', tu: 'año' },
  { subj: 'La cafeína en el cuerpo', what: 'su cantidad en miligramos', qn: 'miligramos', tn: 'horas', tu: 'h' },
];

const GROW_EVENT: Record<number, string> = {
  2: 'se duplica',
  3: 'se triplica',
  4: 'se cuadruplica',
  5: 'se vuelve cinco veces mayor',
  10: 'se vuelve diez veces mayor',
};
const DECAY_EVENT: Record<number, string> = {
  2: 'se reduce a la mitad',
  3: 'se reduce a la tercera parte',
  4: 'se reduce a la cuarta parte',
  5: 'se reduce a la quinta parte',
  10: 'se reduce a la décima parte',
};

const DE = r`\frac{dy}{dt} = ky`;
const ODE_STEP = step(
  r`Una cantidad cuya razón de cambio es proporcional a ella misma, $${DE}$, tiene como solución $y = y_0 e^{kt}$: al derivarla, $y' = k\,y_0 e^{kt} = ky$. Aquí $y_0$ es la cantidad inicial.`,
  r`y(t) = y_0\, e^{kt}`,
);

/** Número decimal con el redondeo justo para mostrar y calificar. */
const dec = (x: number, d: number): number => Math.round(x * 10 ** d) / 10 ** d;

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar la constante k                                          */
/* -------------------------------------------------------------------------- */

function constanteK(rng: Rng, level: Level): Problem {
  const decay = rng.bool(0.45);
  const c = rng.pick(decay ? DECAY : GROW);
  const choices = level === 1 ? [2] : level === 2 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5];
  const m = rng.pick(choices);
  // En el nivel 3 el intervalo entre las dos observaciones hace el papel de T.
  const T = level === 1 ? rng.int(2, 6) : level === 2 ? rng.int(2, 9) : rng.int(2, 6);
  const verb = decay ? 'decae' : 'crece';
  const sign = decay ? '-' : '';
  const ratioEx = decay ? `1/${m}` : String(m);
  const kEx = `${sign}ln(${m})/${T}`;
  const kTex = r`${sign}\frac{\ln ${m}}{${T}}`;

  let statement: string;
  let step2: string;
  let step2math: string;
  const T2 = T;
  if (level < 3) {
    const event = (decay ? DECAY_EVENT : GROW_EVENT)[m];
    statement = r`${c.subj} ${verb} de modo que su razón de cambio es proporcional a la cantidad presente: $${DE}$, donde $y$ es ${c.what} y $t$ se mide en ${c.tn}. Si ${event} en $${T}$ ${c.tn}, halla $k$ en forma exacta.`;
    step2 = r`El dato dice que en $t = ${T}$ la cantidad ${decay ? `es $\\frac{1}{${m}}$ de la inicial` : `es $${m}$ veces la inicial`}: $y(${T}) = ${decay ? r`\frac{1}{${m}}` : m}\,y_0$. Sustituye en la solución.`;
    step2math = r`y_0\, e^{${T}k} = ${decay ? r`\frac{1}{${m}}` : m}\, y_0`;
  } else {
    // Dos datos que no empiezan en t = 0.
    const t1 = rng.int(1, 3);
    const t2 = t1 + T;
    const base = rng.pick([100, 200, 250, 400, 500, 800, 1000]);
    const y1 = decay ? base * m : base;
    const y2 = decay ? base : base * m;
    statement = r`${c.subj} ${verb} de modo que $${DE}$, donde $y$ es ${c.what} y $t$ se mide en ${c.tn}. Se observa que $y(${t1}) = ${y1}$ y que $y(${t2}) = ${y2}$. Halla $k$ en forma exacta.`;
    step2 = r`Usa los dos datos: $y(${t1}) = ${y1}$ y $y(${t2}) = ${y2}$. Divide la segunda ecuación entre la primera para eliminar $y_0$: el cociente es $\frac{${y2}}{${y1}}$, y las exponenciales dan $e^{k(${t2} - ${t1})}$.`;
    step2math = r`\frac{y_0 e^{${fmt.coef(t2, 'k')}}}{y_0 e^{${fmt.coef(t1, 'k')}}} = e^{${T2}k} = ${decay ? r`\frac{1}{${m}}` : m}`;
  }
  const lnStep = step(
    r`Aplica logaritmo natural a ambos lados (así $\ln e^{u} = u$) ${decay ? 'y recuerda que $\\ln\\frac{1}{' + m + '} = -\\ln ' + m + '$' : ''}.`,
    decay ? r`${T2}k = \ln\frac{1}{${m}} = -\ln ${m}` : r`${T2}k = \ln ${m}`,
  );
  const traps = decay
    ? [{ answer: `ln(${m})/${T2}`, message: r`La cantidad **disminuye**, así que $k$ debe ser **negativa**: $k = -\frac{\ln ${m}}{${T2}}$.` }]
    : [{ answer: `ln(${m})*${T2}`, message: r`De $e^{${T2}k} = ${m}$ resulta $${T2}k = \ln ${m}$: hay que **dividir** $\ln ${m}$ entre $${T2}$, no multiplicar.` }];
  traps.push({ answer: `${m}/${T2}`, message: r`No se puede igualar el exponente con el número: de $e^{${T2}k} = ${decay ? r`\frac{1}{${m}}` : m}$ no se obtiene $${T2}k = ${decay ? r`\frac{1}{${m}}` : m}$. Hay que aplicar el logaritmo natural a ambos lados.` });

  return {
    variant: 'constante-k',
    statement,
    answer: ans.exact(kEx),
    oracle: { kind: 'roots', lhs: `e^(k*${T2})`, rhs: ratioEx, var: 'k' },
    traps,
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`La solución es $y = y_0 e^{kt}$. Sustituye el dato del enunciado para obtener una ecuación con $e^{k\cdot(\text{tiempo})}$.`,
      r`Despeja el exponente aplicando $\ln$ a ambos lados: $\ln e^{u} = u$.`,
    ],
    solution: [
      ODE_STEP,
      step(step2, step2math),
      step(r`Simplifica: divide entre $y_0$ (que no es cero).`, r`e^{${T2}k} = ${decay ? r`\frac{1}{${m}}` : m}`, {
        prompt: r`¿A qué es igual $e^{${T2}k}$?`,
        answer: decay ? ans.frac(1, m) : ans.num(m),
      }),
      lnStep,
      step(r`Despeja $k$ dividiendo entre $${T2}$.${decay ? ' El signo negativo indica decaimiento.' : ' El signo positivo indica crecimiento.'}`, r`k = ${kTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cantidad en un instante                                        */
/* -------------------------------------------------------------------------- */

function valorFuturo(rng: Rng, level: Level): Problem {
  const decay = level >= 2 && rng.bool(0.4);
  const c = rng.pick(decay ? DECAY : GROW);
  const y0 = rng.pick([100, 150, 200, 250, 400, 500, 800, 1000, 1500, 2000, 5000]);

  if (level === 1) {
    // k·t = n: valor exacto y₀ eⁿ.
    const k = rng.pick([0.05, 0.1, 0.2, 0.25, 0.5]);
    const n = rng.pick([2, 3]);
    const t = dec(n / k, 4);
    const exact = `${y0}e^${n}`;
    return {
      variant: 'valor-futuro',
      statement: r`${c.subj} cambia con $${DE}$, donde $y$ es ${c.what}, $t$ está en ${c.tn} y $k = ${fmt.num(k)}$. Si al inicio hay $${y0}$, ¿cuánto habrá después de $${t}$ ${c.tn}? Escribe el valor exacto.`,
      answer: ans.exact(exact),
      oracle: { kind: 'value', expr: `${y0}*e^${n}` },
      seconds: 80,
      hints: [r`La solución es $y(t) = y_0 e^{kt}$ con $y_0 = ${y0}$.`, r`Calcula primero el exponente $kt$; en este caso es un entero.`],
      solution: [
        ODE_STEP,
        step(r`Sustituye $y_0 = ${y0}$, $k = ${fmt.num(k)}$ y $t = ${t}$.`, r`y(${t}) = ${y0}\, e^{${fmt.num(k)} \cdot ${t}}`),
        step(r`Calcula el exponente.`, r`${fmt.num(k)} \cdot ${t} = ${n}`, { prompt: r`¿Cuánto vale $kt$?`, answer: ans.num(n) }),
        step(r`El valor exacto es $y_0 e^{${n}}$.`, r`y(${t}) = ${y0}\, e^{${n}}`),
      ],
    };
  }

  if (level === 2) {
    const k = dec((decay ? -1 : 1) * rng.int(2, 15) / 100, 2);
    let t = 5;
    for (let i = 0; i < 50; i++) {
      t = rng.int(2, 15);
      if (Math.abs(k * t) >= 0.4 && Math.abs(k * t) <= 2.5) break;
    }
    const val = y0 * Math.exp(k * t);
    return {
      variant: 'valor-futuro',
      statement: r`${c.subj} cambia con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Si $k = ${fmt.num(k)}$ y al inicio hay $${y0}$, ¿cuánto habrá después de $${t}$ ${c.tn}? Redondea al entero más cercano.`,
      answer: ans.rounded(val, 0),
      oracle: { kind: 'value', expr: `${y0}*e^(${k}*${t})` },
      calc: true,
      seconds: 90,
      hints: [r`La solución es $y(t) = y_0 e^{kt}$. Identifica $y_0$, $k$ y $t$.`, r`Calcula $kt$ y usa la tecla de $e^{x}$ de la calculadora.`],
      solution: [
        ODE_STEP,
        step(r`Sustituye $y_0 = ${y0}$, $k = ${fmt.num(k)}$ y $t = ${t}$.`, r`y(${t}) = ${y0}\, e^{${fmt.num(k)} \cdot ${t}}`),
        step(r`Calcula el exponente.`, r`kt = ${fmt.num(k)} \cdot ${t} = ${fmt.num(dec(k * t, 4))}`, { prompt: r`¿Cuánto vale $kt$?`, answer: ans.num(dec(k * t, 4)) }),
        step(r`Evalúa con calculadora y redondea.`, r`y(${t}) = ${y0}\, e^{${fmt.num(dec(k * t, 4))}} \approx ${Math.round(val)}`),
      ],
    };
  }

  // Nivel 3: la constante sale de un dato (se duplica, triplica… en T) y se pide otro instante.
  const m = rng.pick(decay ? [2, 3, 4] : [2, 3, 4, 5]);
  const T = rng.int(2, 6);
  const t = T * rng.int(1, 3) + rng.int(1, T - 1);
  const factor = decay ? 1 / m : m;
  const val = y0 * Math.pow(factor, t / T);
  const event = (decay ? DECAY_EVENT : GROW_EVENT)[m];
  const kTex = r`${decay ? '-' : ''}\frac{\ln ${m}}{${T}}`;
  return {
    variant: 'valor-futuro',
    statement: r`${c.subj} cambia con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Al inicio hay $${y0}$ y ${event} cada $${T}$ ${c.tn}. ¿Cuánto habrá después de $${t}$ ${c.tn}? Redondea al entero más cercano.`,
    answer: ans.rounded(val, 0),
    oracle: { kind: 'value', expr: `${y0}*e^(${decay ? '-' : ''}ln(${m})/${T}*${t})` },
    calc: true,
    seconds: 150,
    hints: [r`Primero halla $k$ con el dato de $${T}$ ${c.tn}: de $e^{${T}k} = ${decay ? `\\frac{1}{${m}}` : m}$ sale $k$.`, r`Después usa $y(t) = y_0 e^{kt}$ con $t = ${t}$.`],
    solution: [
      ODE_STEP,
      step(r`Halla $k$: en $${T}$ ${c.tn} la cantidad se multiplica por $${decay ? `\\frac{1}{${m}}` : m}$, así que $e^{${T}k} = ${decay ? `\\frac{1}{${m}}` : m}$ y, tomando logaritmo natural,`, r`k = ${kTex}`, {
        prompt: r`¿Cuánto vale $k$ aproximadamente? (redondea a 4 decimales)`,
        answer: ans.rounded(((decay ? -1 : 1) * Math.log(m)) / T, 4),
      }),
      step(r`Sustituye en la solución con $y_0 = ${y0}$ y $t = ${t}$.`, r`y(${t}) = ${y0}\, e^{${kTex} \cdot ${t}}`),
      step(r`Evalúa con calculadora (usa el valor de $k$ sin redondear) y redondea al entero más cercano.`, r`y(${t}) \approx ${Math.round(val)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tiempo necesario                                               */
/* -------------------------------------------------------------------------- */

function tiempoNecesario(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const c = rng.pick(GROW);
    const k = rng.pick([0.05, 0.1, 0.2, 0.25, 0.04]);
    const n = Math.round(1 / k);
    return {
      variant: 'tiempo-necesario',
      statement: r`${c.subj} cambia con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Si $k = ${fmt.num(k)}$, ¿en cuánto tiempo se duplica la cantidad? Escribe el valor exacto.`,
      answer: ans.exact(`${n}ln(2)`, { unit: c.tn }),
      oracle: { kind: 'roots', lhs: `e^(${k}*t)`, rhs: '2', var: 't' },
      seconds: 80,
      hints: [r`Duplicarse significa $y(t) = 2y_0$. Sustituye en $y = y_0 e^{kt}$.`, r`Divide entre $y_0$ y aplica $\ln$ a ambos lados.`],
      solution: [
        ODE_STEP,
        step(r`Se duplica cuando $y(t) = 2y_0$.`, r`y_0\, e^{${fmt.num(k)}t} = 2y_0`),
        step(r`Divide entre $y_0$.`, r`e^{${fmt.num(k)}t} = 2`, { prompt: r`¿A qué es igual $e^{${fmt.num(k)}t}$?`, answer: ans.num(2) }),
        step(r`Aplica logaritmo natural a ambos lados.`, r`${fmt.num(k)}\,t = \ln 2`),
        step(r`Despeja $t$: dividir entre $${fmt.num(k)}$ equivale a multiplicar por $${n}$.`, r`t = \frac{\ln 2}{${fmt.num(k)}} = ${n}\ln 2`),
      ],
    };
  }

  if (level === 2) {
    const c = rng.pick(GROW);
    const k = dec(rng.int(2, 12) / 100, 2);
    const y0 = rng.pick([100, 200, 250, 400, 500, 800, 1000, 2000]);
    const ratio = rng.pick([2, 3, 4, 5, 8, 10]);
    const target = y0 * ratio;
    const t = Math.log(ratio) / k;
    return {
      variant: 'tiempo-necesario',
      statement: r`${c.subj} cambia con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Si $k = ${fmt.num(k)}$ y al inicio hay $${y0}$, ¿cuánto tiempo, en ${c.tn}, pasa hasta que haya $${target}$? Redondea a un decimal.`,
      answer: ans.rounded(t, 1, { unit: c.tn }),
      oracle: { kind: 'value', expr: `ln(${ratio})/${k}` },
      calc: true,
      seconds: 100,
      hints: [r`Plantea $y_0 e^{kt} = ${target}$ con $y_0 = ${y0}$ y $k = ${fmt.num(k)}$.`, r`Divide entre $y_0$, aplica $\ln$ y despeja $t$.`],
      solution: [
        ODE_STEP,
        step(r`Iguala la solución al valor buscado.`, r`${y0}\, e^{${fmt.num(k)}t} = ${target}`),
        step(r`Divide entre $${y0}$.`, r`e^{${fmt.num(k)}t} = ${ratio}`, { prompt: r`¿A qué es igual $e^{${fmt.num(k)}t}$?`, answer: ans.num(ratio) }),
        step(r`Aplica logaritmo natural y despeja $t$.`, r`t = \frac{\ln ${ratio}}{${fmt.num(k)}}`),
        step(r`Calcula con calculadora.`, r`t \approx ${fmt.dec(t, 1)}\ \text{${c.tn}}`),
      ],
    };
  }

  // Nivel 3: vida media y fracción restante.
  const c = rng.pick(DECAY);
  const T = rng.pick([3, 4, 5, 6, 8, 10, 12, 20, 30]);
  const rem = rng.pick([10, 20, 30, 40, 5, 15]);
  const p = rem / 100;
  const t = (T * Math.log(p)) / Math.log(0.5);
  return {
    variant: 'tiempo-necesario',
    statement: r`${c.subj} decae con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Su vida media es de $${T}$ ${c.tn} (tiempo en que se reduce a la mitad). ¿Cuánto tiempo, en ${c.tn}, pasa hasta que quede el $${rem}\%$ de la cantidad inicial? Redondea a un decimal.`,
    answer: ans.rounded(t, 1, { unit: c.tn }),
    oracle: { kind: 'value', expr: `ln(${p})/(-ln(2)/${T})` },
    calc: true,
    seconds: 150,
    hints: [r`Con la vida media halla $k$: en $${T}$ ${c.tn} la cantidad es $\frac{1}{2}y_0$, así que $e^{${T}k} = \frac{1}{2}$.`, r`Luego pide que $y(t) = ${fmt.num(p)}\,y_0$ y despeja $t$.`],
    solution: [
      ODE_STEP,
      step(r`Halla $k$ con la vida media: $y(${T}) = \frac{1}{2}y_0$, es decir $e^{${T}k} = \frac{1}{2}$.`, r`k = \frac{\ln\frac{1}{2}}{${T}} = -\frac{\ln 2}{${T}}`, {
        prompt: r`¿Cuánto vale $k$ aproximadamente? (4 decimales)`,
        answer: ans.rounded(-Math.log(2) / T, 4),
      }),
      step(r`Queda el $${rem}\%$ cuando $y(t) = ${fmt.num(p)}\,y_0$. Divide entre $y_0$.`, r`e^{kt} = ${fmt.num(p)}`),
      step(r`Aplica logaritmo natural y despeja $t$ (ambos, $\ln ${fmt.num(p)}$ y $k$, son negativos, así que $t$ sale positivo).`, r`t = \frac{\ln ${fmt.num(p)}}{k} = \frac{${T}\ln ${fmt.num(p)}}{-\ln 2}`),
      step(r`Calcula con calculadora.`, r`t \approx ${fmt.dec(t, 1)}\ \text{${c.tn}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: la razón de cambio es proporcional a la cantidad               */
/* -------------------------------------------------------------------------- */

function razonProporcional(rng: Rng, level: Level): Problem {
  const decay = level === 3;
  const c = rng.pick(decay ? DECAY : GROW);
  const P = rng.pick([50, 100, 200, 250, 400, 500, 800, 1000]);
  const Rr = rng.int(2, 30);
  let Q: number;
  if (level === 1) Q = P * rng.int(2, 5);
  else Q = 10 * rng.int(2, 120);
  if (Q === P) Q = 2 * P;
  const rate = (Rr * Q) / P;
  const val = decay ? -rate : rate;
  const kNum = Rr / P;
  const timeUnit = c.tn.replace(/s$/, '').replace(/^mese$/, 'mes');
  const unit = `${c.qn} por ${timeUnit}`;
  const verb = decay ? 'decae' : 'crece';
  return {
    variant: 'razon-proporcional',
    statement: r`${c.subj} ${verb} con $${DE}$, donde $y$ es ${c.what} y $t$ está en ${c.tn}. Cuando $y = ${P}$, la cantidad ${decay ? 'disminuye' : 'aumenta'} a razón de $${Rr}$ ${c.qn} por ${timeUnit}. ¿Cuánto vale $\frac{dy}{dt}$ cuando $y = ${Q}$?${decay ? ' Escríbelo con su signo.' : ''}`,
    answer: ans.num(val, { unit }),
    oracle: { kind: 'value', expr: `${val < 0 ? '-' : ''}${Rr}*${Q}/${P}` },
    seconds: 90,
    traps: decay ? [{ answer: String(rate), message: r`La cantidad **disminuye**, así que $\frac{dy}{dt}$ es **negativa**.` }] : [],
    hints: [r`La razón de cambio es proporcional a la cantidad: $\frac{dy}{dt} = ky$. Con el primer dato puedes hallar $k$.`, r`Usa ese $k$ con el nuevo valor de $y$.`],
    solution: [
      step(r`La razón de cambio es $\frac{dy}{dt} = ky$. Con el primer dato calcula $k$${decay ? ' (sale negativa porque la cantidad disminuye)' : ''}.`, r`${decay ? '-' : ''}${Rr} = k \cdot ${P}`),
      step(r`Despeja $k$.`, r`k = ${decay ? '-' : ''}\frac{${Rr}}{${P}} = ${decay ? '-' : ''}${fmt.num(kNum)}`, {
        prompt: r`¿Cuánto vale $k$?`,
        answer: ans.num(decay ? -kNum : kNum),
      }),
      step(r`Sustituye el nuevo valor de $y$ en $\frac{dy}{dt} = ky$.`, r`\frac{dy}{dt} = ${fmt.paren(decay ? -kNum : kNum)} \cdot ${Q} = ${fmt.num(val)}`),
      step(r`Interpreta: cuando $y = ${Q}$, la cantidad ${decay ? 'disminuye' : 'aumenta'} a razón de $${fmt.num(Math.abs(val))}$ ${c.qn} por ${timeUnit}. Es proporcional al tamaño actual: ${Q > P ? 'más cantidad, cambio más rápido' : 'menos cantidad, cambio más lento'}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/crecimiento-exponencial',

  lesson: {
    intro: r`Hay cantidades que crecen o decaen a una rapidez **proporcional a lo que hay**: mientras más bacterias, más rápido se reproducen; mientras más material radiactivo, más átomos se desintegran por día. Eso se escribe $\frac{dy}{dt} = ky$ y su solución es $y = y_0 e^{kt}$. El signo de $k$ dice si crece ($k > 0$) o decae ($k < 0$), y con un dato y el logaritmo natural se encuentra $k$.`,

    visual: {
      text: r`En la primera gráfica, la curva \azul{azul} es $\azul{y = 2e^{0.5t}}$. Mira el segmento \naranja{naranja}: es la tangente en $t = 2$. Su pendiente es $\naranja{k\,y}$ con $\naranja{k = 0.5}$: a mayor altura de la curva, más inclinada es la tangente, y eso es justo $\frac{dy}{dt} = ky$. La segunda gráfica muestra un decaimiento, $\azul{y = 10e^{-0.5t}}$. La línea \verde{verde} marca la mitad de la cantidad inicial, y el punto \rojo{rojo} dice cuándo se alcanza: la **vida media** $\frac{\ln 2}{0.5} \approx 1.39$.`,
      figures: [
        {
          figure: graph({
            x: [0, 4.5],
            y: [0, 20],
            xLabel: 't',
            yLabel: 'y',
            fns: [{ expr: '2*e^(0.5x)', color: 'azul', label: r`y = 2e^{0.5t}` }],
            segments: [{ from: [1, '2*e^(0.5*2) + 0.5*2*e^(0.5*2)*(1 - 2)'], to: [3, '2*e^(0.5*2) + 0.5*2*e^(0.5*2)*(3 - 2)'], color: 'naranja' }],
            points: [
              { x: 0, y: 2, color: 'verde', label: r`y_0 = 2` },
              { x: 2, y: '2*e', color: 'rojo' },
            ],
            alt: `Curva azul que crece cada vez más rápido, empieza en dos. En el punto rojo de t igual a dos se dibuja una recta tangente naranja, cuya pendiente es la mitad de la altura de la curva.`,
          }),
          caption: r`Crecimiento: $k > 0$. La pendiente (\naranja{naranja}) es $k\,y$, así que crece con $y$.`,
        },
        {
          figure: graph({
            x: [0, 6],
            y: [0, 11],
            xLabel: 't',
            yLabel: 'y',
            fns: [{ expr: '10*e^(-0.5x)', color: 'azul', label: r`y = 10e^{-0.5t}` }],
            hlines: [{ at: 5, color: 'verde', dashed: true, label: r`\frac{y_0}{2}` }],
            vlines: [{ at: 1.3863, color: 'rojo', dashed: true }],
            points: [{ x: 1.3863, y: 5, color: 'rojo', label: r`t \approx 1.39` }],
            alt: `Curva azul decreciente que empieza en diez. Una línea verde punteada en cinco marca la mitad de la cantidad inicial y el punto rojo donde la curva la cruza, cerca de t igual a uno punto treinta y nueve.`,
          }),
          caption: r`Decaimiento: $k < 0$. La curva baja y nunca llega a $0$; la \verde{mitad} se alcanza en la vida media.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un cultivo de bacterias. Cada bacteria se divide, así que mientras más bacterias hay, más rápido aparecen nuevas. Eso quiere decir que la rapidez de cambio es proporcional a la cantidad que hay en ese momento. ' +
        'En lenguaje de derivadas: de ye entre de te es igual a ka por ye. La solución es una exponencial: ye de te es ye cero por e elevado a ka por te. ' +
        'Si ka es positiva, la cantidad crece; si ka es negativa, decae, como una sustancia radiactiva. ' +
        'Para encontrar ka usas un dato. Por ejemplo, si la cantidad se duplica en cuatro horas, planteas e elevado a cuatro ka igual a dos, aplicas logaritmo natural, y ka es logaritmo natural de dos entre cuatro. ' +
        'La idea central: rapidez proporcional a la cantidad, solución exponencial, y el logaritmo natural sirve para despejar el exponente.',
      mnemonic: 'Cambio proporcional a lo que hay: exponencial. Para bajar el exponente, logaritmo natural.',
      selfTalk: 'Explica en voz alta por qué una población que se duplica cada cierto tiempo tiene k positiva, y cómo calcularías k usando el logaritmo natural.',
    },

    reading: {
      text: r`**Definición.** Una cantidad $y(t)$ **cambia exponencialmente** si su razón de cambio es proporcional a ella misma:

$$\frac{dy}{dt} = ky, \qquad k \text{ constante}.$$

La solución con cantidad inicial $y(0) = y_0$ es

$$y(t) = y_0\, e^{kt}.$$

Si $k > 0$ hay crecimiento; si $k < 0$, decaimiento.

**Procedimiento.**

1. Identifica la cantidad $y$, el tiempo $t$ y la cantidad inicial $y_0$.
2. Con un dato $y(t_1) = y_1$ plantea $y_0 e^{kt_1} = y_1$, es decir $e^{kt_1} = \frac{y_1}{y_0}$.
3. Aplica $\ln$ a ambos lados: $k = \frac{1}{t_1}\ln\frac{y_1}{y_0}$.
4. Con $k$ conocida, evalúa $y(t)$ o despeja $t$ aplicando de nuevo $\ln$.

**Notas.**

- Tiempo de duplicación (si $k > 0$): $t_d = \frac{\ln 2}{k}$. Vida media (si $k < 0$): $t_{1/2} = \frac{\ln 2}{|k|}$.
- Con dos datos en tiempos $t_1 < t_2$: $k = \frac{1}{t_2 - t_1}\ln\frac{y_2}{y_1}$.
- La rapidez $\frac{dy}{dt} = ky$ no es constante: crece (o decrece) con $y$.`,
      terms: [
        { term: 'Razón de cambio proporcional', def: r`Situación en que $\frac{dy}{dt} = ky$: la rapidez de cambio es un múltiplo constante de la cantidad.` },
        { term: 'Constante de proporcionalidad', def: r`El número $k$; su signo indica crecimiento o decaimiento.` },
        { term: 'Vida media', def: r`Tiempo en que una cantidad que decae se reduce a la mitad: $\frac{\ln 2}{|k|}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $k$ y observa la curva $y = 3e^{kt}$. **Predice** antes de moverlo: ¿qué forma tendrá con $k = 0$? ¿y con $k$ negativa? Luego: 1) encuentra un valor de $k$ para que la cantidad en $t = 5$ sea aproximadamente el doble de la inicial (la lectura del valor en $t = 5$ te ayuda); 2) compara la «rapidez inicial» $3k$ con la inclinación de la curva en $t = 0$. ¿Qué valor de $k$ da una curva horizontal? ¿Qué le pasa a la rapidez inicial cuando $k$ cambia de signo?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -0.5, max: 0.5, step: 0.05, value: 0.3 }],
        graph: graph({
          x: [0, 5],
          y: [0, 40],
          xLabel: 't',
          yLabel: 'y',
          fns: [{ expr: '3*e^(k*x)', color: 'azul' }],
          points: [{ x: 0, y: 3, color: 'verde' }],
          alt: `Curva azul y igual a tres por e elevado a k por t, que sale del punto verde en tres y crece, es plana o decrece según el valor de k.`,
        }),
        readouts: [
          { label: r`Rapidez inicial $3k$`, expr: '3k', decimals: 2 },
          { label: r`Valor en $t = 5$: $3e^{5k}$`, expr: '3*e^(5k)', decimals: 2 },
        ],
        prompt: r`La curva parte siempre del punto \verde{$(0, 3)$}. Con $k > 0$ sube, con $k = 0$ es horizontal y con $k < 0$ baja sin llegar a cero.`,
      },
    },

    formulas: [
      r`\frac{dy}{dt} = ky \;\Longrightarrow\; y(t) = y_0\, e^{kt}`,
      r`k = \frac{1}{t_1}\ln\frac{y_1}{y_0}`,
      r`t_{\text{duplicación}} = \frac{\ln 2}{k} \qquad t_{1/2} = \frac{\ln 2}{|k|}`,
    ],

    mistakes: [
      {
        wrong: r`«Se duplica en 4 horas, entonces $k = \frac{2}{4}$.»`,
        right: r`$e^{4k} = 2 \Rightarrow k = \frac{\ln 2}{4}$`,
        why: r`El dato se sustituye en $y_0 e^{kt}$, y $k$ está en el exponente: hay que aplicar $\ln$ para bajarlo. No se divide el factor entre el tiempo.`,
      },
      {
        wrong: r`«La masa se reduce a la mitad en $T$ años: $k = \frac{\ln 2}{T}$.»`,
        right: r`$k = -\frac{\ln 2}{T}$`,
        why: r`Si la cantidad **decae**, $k$ es negativa. Compruébalo: $e^{kT} = \frac{1}{2}$ y $\ln\frac{1}{2} = -\ln 2$.`,
      },
      {
        wrong: r`$e^{kt} = 3 \;\Rightarrow\; kt = 3$`,
        right: r`$e^{kt} = 3 \;\Rightarrow\; kt = \ln 3$`,
        why: r`Para sacar el exponente aplica el logaritmo natural a **ambos** lados: $\ln e^{u} = u$.`,
      },
    ],

    realWorld: r`Este modelo describe el crecimiento de poblaciones y de cultivos, la desintegración radiactiva (como en la datación con carbono 14), la eliminación de un medicamento del cuerpo y el interés con capitalización continua.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'valor-futuro':
        return valorFuturo(rng, level);
      case 'tiempo-necesario':
        return tiempoNecesario(rng, level);
      case 'razon-proporcional':
        return razonProporcional(rng, level);
      default:
        return constanteK(rng, level);
    }
  },
});

