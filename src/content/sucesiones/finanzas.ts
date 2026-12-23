/**
 * Matemáticas financieras: valor futuro y valor presente de una anualidad ordinaria
 * y pago de un préstamo con mensualidades iguales.
 */
import { defineTopic, r, ans, step, fmt, graph, table, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['valor-futuro', 'valor-presente', 'pago-prestamo', 'intereses'] as const;
type Variant = (typeof VARIANTS)[number];

/** Periodos por año (m) → palabras para el enunciado. */
const FREQ: Record<number, { per: string; adv: string }> = {
  1: { per: 'año', adv: 'anualmente' },
  2: { per: 'semestre', adv: 'semestralmente' },
  4: { per: 'trimestre', adv: 'trimestralmente' },
  12: { per: 'mes', adv: 'mensualmente' },
};

/** Tasas anuales (en %) con las que i = j/m es un decimal exacto y corto. */
const RATES: Record<number, number[]> = {
  1: [3, 4, 5, 6, 7, 8, 10, 12],
  2: [4, 5, 6, 7, 8, 9, 10],
  4: [4, 5, 6, 7, 8, 10, 12],
  12: [3, 4.8, 6, 7.2, 9, 10.8, 12, 6.6, 8.4],
};
const RATES3: Record<number, number[]> = {
  1: [5.5, 6.5, 7.5, 8.5, 9.5],
  2: [4.5, 5.5, 6.5, 7.5, 8.5],
  4: [4.5, 5.5, 6.5, 7.5, 9.5],
  12: [4.2, 5.4, 7.8, 9.6, 11.4, 13.2],
};

/** Cantidad con separador de miles: `1{,}500`. */
const peso = (n: number): string => fmt.thousands(n);
/** Pesos en modo matemático para el enunciado. */
const pm = (n: number): string => `$${peso(n)}$ pesos`;
/** Cantidad con centavos y separador de miles. */
const cents = (x: number): string => {
  const [a, b] = x.toFixed(2).split('.');
  return `${fmt.thousands(Number(a))}.${b}`;
};
/** Decimal limpio (sin ruido de coma flotante). */
const dec = (x: number): string => fmt.num(Number(x.toFixed(8)));

interface Plan {
  /** Pago periódico (o monto del préstamo). */
  amount: number;
  j: number;
  m: number;
  years: number;
  /** Tasa por periodo. */
  i: number;
  /** Número de periodos. */
  n: number;
  /** (1 + i)^n */
  grow: number;
  /** (1 + i)^(-n) */
  disc: number;
}

/** Evita respuestas cuyo redondeo caiga justo en un empate. */
const safe = (v: number, places: number): boolean => {
  const s = v * 10 ** places;
  return Math.abs(s - Math.floor(s) - 0.5) > 0.02;
};

function makePlan(rng: Rng, level: Level, loan: boolean): Plan {
  for (let tries = 0; tries < 200; tries++) {
    const m = level === 1 ? 1 : level === 2 ? rng.pick([12, 12, 4, 2]) : rng.pick([12, 12, 4, 2, 1]);
    const j = level === 3 && rng.bool(0.6) ? rng.pick(RATES3[m]) : rng.pick(RATES[m]);
    const years =
      level === 1 ? rng.int(3, 6) : level === 2 ? rng.int(2, 8) : loan ? rng.int(5, 20) : rng.int(3, 15);
    let amount: number;
    if (loan) {
      amount =
        level === 1
          ? rng.int(2, 12) * 5000
          : level === 2
            ? rng.int(2, 20) * 10000
            : rng.int(5, 90) * 10000;
    } else {
      amount = level === 1 ? rng.int(1, 10) * 500 : level === 2 ? rng.int(2, 30) * 100 : rng.int(3, 90) * 50;
    }
    const i = Math.round(j * 10) / (1000 * m);
    const n = m * years;
    const grow = (1 + i) ** n;
    const disc = (1 + i) ** -n;
    const fv = (amount * (grow - 1)) / i;
    const pv = (amount * (1 - disc)) / i;
    const pay = (amount * i) / (1 - disc);
    const ok = loan ? safe(pay, 2) : safe(fv, 0) && safe(pv, 0);
    if (ok) return { amount, j, m, years, i, n, grow, disc };
  }
  const i = 0.005;
  return { amount: 1000, j: 6, m: 12, years: 5, i, n: 60, grow: (1 + i) ** 60, disc: (1 + i) ** -60 };
}

/** Descripción de la tasa en el enunciado. */
function rateText(p: Plan): string {
  return p.m === 1 ? r`$${fmt.num(p.j)}\%$ anual` : r`$${fmt.num(p.j)}\%$ anual capitalizable ${FREQ[p.m].adv}`;
}

/** Primer paso común: tasa por periodo y número de periodos. */
function identify(p: Plan) {
  const iTxt = dec(p.i);
  const text =
    p.m === 1
      ? r`Identifica los datos. Los pagos y el interés son anuales, así que la tasa por periodo es $i = ${fmt.num(p.j / 100)}$ y el número de periodos es $n = ${p.years}$.`
      : r`Identifica los datos. La tasa por periodo es la tasa anual entre los $${p.m}$ periodos de un año, y el número de periodos es $m \cdot t$ (periodos por año por años).`;
  const math =
    p.m === 1
      ? r`i = ${iTxt}, \qquad n = ${p.n}`
      : r`i = \frac{${dec(p.j / 100)}}{${p.m}} = ${iTxt}, \qquad n = ${p.m} \cdot ${p.years} = ${p.n}`;
  return step(text, math, { prompt: r`¿Cuántos periodos $n$ hay en total?`, answer: ans.num(p.n) });
}

const POWER_NOTE = 'Usa la calculadora y no redondees la potencia antes del final: un error pequeño ahí se multiplica por el pago.';

/* -------------------------------------------------------------------------- */
/*  Valor futuro                                                               */
/* -------------------------------------------------------------------------- */

function valorFuturo(rng: Rng, level: Level): Problem {
  const p = makePlan(rng, level, false);
  const { amount: R, i, n, grow } = p;
  const fv = (R * (grow - 1)) / i;
  const iTxt = dec(i);
  const who = rng.pick(NAMES);
  const per = FREQ[p.m].per;
  const ctx = rng.pick([
    `${who} deposita ${pm(R)} al final de cada ${per} en una cuenta que paga ${rateText(p)}. ¿Cuánto habrá en la cuenta justo después del último depósito, al cabo de ${p.years} años?`,
    `Para un fondo de retiro, ${who} aporta ${pm(R)} al final de cada ${per}. El fondo rinde ${rateText(p)}. ¿Cuánto habrá acumulado después de ${p.years} años de aportaciones?`,
    `Una empresa separa ${pm(R)} al final de cada ${per} en una inversión que rinde ${rateText(p)}. ¿Cuál es el valor de la inversión al terminar el año ${p.years}, luego del último pago?`,
  ]);
  return {
    variant: 'valor-futuro',
    statement: `${ctx} Redondea al peso.`,
    answer: ans.rounded(fv, 0, { unit: 'pesos' }),
    oracle: { kind: 'value', expr: `${R}*((1+${iTxt})^${n}-1)/${iTxt}` },
    seconds: level === 1 ? 90 : 120,
    calc: true,
    hints: [
      r`Los depósitos se hacen al final de cada periodo: es una anualidad ordinaria y se pide su valor futuro, $V_f = R\,\dfrac{(1+i)^{n} - 1}{i}$.`,
      r`Antes de sustituir, calcula $i$ y $n$ con la tasa y los años que da el enunciado.`,
    ],
    solution: [
      identify(p),
      step(
        r`Los pagos son iguales y al final de cada periodo, y se pide cuánto habrá al terminar: es el **valor futuro** de una anualidad ordinaria. Sustituye $R = ${peso(R)}$, $i$ y $n$.`,
        r`V_f = R\,\frac{(1+i)^{n} - 1}{i} = ${peso(R)}\cdot\frac{(1 + ${iTxt})^{${n}} - 1}{${iTxt}}`,
      ),
      step(`Calcula la potencia. ${POWER_NOTE}`, r`(1 + ${iTxt})^{${n}} \approx ${fmt.dec(grow, 6)}`, {
        prompt: r`¿Cuánto vale $(1 + ${iTxt})^{${n}}$? Redondea a 4 decimales.`,
        answer: ans.rounded(grow, 4),
      }),
      step(
        r`Resta $1$, divide entre $i$ y multiplica por el pago. Redondea solo al final.`,
        r`V_f \approx ${cents(fv)} \approx ${peso(Math.round(fv))}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Valor presente                                                             */
/* -------------------------------------------------------------------------- */

function valorPresente(rng: Rng, level: Level): Problem {
  const p = makePlan(rng, level, false);
  const { amount: R, i, n, disc } = p;
  const pv = (R * (1 - disc)) / i;
  const iTxt = dec(i);
  const who = rng.pick(NAMES);
  const per = FREQ[p.m].per;
  const ctx = rng.pick([
    `Un contrato pagará ${pm(R)} al final de cada ${per} durante ${p.years} años. Si el dinero rinde ${rateText(p)}, ¿cuál es el valor presente de todos esos pagos?`,
    `${who} quiere retirar ${pm(R)} al final de cada ${per} durante ${p.years} años y dejar la cuenta en cero. La cuenta paga ${rateText(p)}. ¿Cuánto debe depositar hoy?`,
    `Un seguro pagará una pensión de ${pm(R)} al final de cada ${per} durante ${p.years} años. Con una tasa de ${rateText(p)}, ¿cuánto vale hoy esa pensión?`,
  ]);
  return {
    variant: 'valor-presente',
    statement: `${ctx} Redondea al peso.`,
    answer: ans.rounded(pv, 0, { unit: 'pesos' }),
    oracle: { kind: 'value', expr: `${R}*(1-(1+${iTxt})^(-${n}))/${iTxt}` },
    seconds: level === 1 ? 90 : 120,
    calc: true,
    hints: [
      r`Se pide cuánto valen hoy pagos futuros iguales: es el valor presente, $V_p = R\,\dfrac{1 - (1+i)^{-n}}{i}$.`,
      r`El exponente es negativo: $(1+i)^{-n} = \dfrac{1}{(1+i)^{n}}$. Calcula primero $i$ y $n$.`,
    ],
    solution: [
      identify(p),
      step(
        r`Se pide el valor de los pagos **hoy**: es el **valor presente** de una anualidad ordinaria. Sustituye $R = ${peso(R)}$, $i$ y $n$.`,
        r`V_p = R\,\frac{1 - (1+i)^{-n}}{i} = ${peso(R)}\cdot\frac{1 - (1 + ${iTxt})^{-${n}}}{${iTxt}}`,
      ),
      step(`Calcula la potencia con exponente negativo. ${POWER_NOTE}`, r`(1 + ${iTxt})^{-${n}} \approx ${fmt.dec(disc, 6)}`, {
        prompt: r`¿Cuánto vale $(1 + ${iTxt})^{-${n}}$? Redondea a 4 decimales.`,
        answer: ans.rounded(disc, 4),
      }),
      step(
        r`Réstalo de $1$, divide entre $i$ y multiplica por el pago. Redondea solo al final.`,
        r`V_p \approx ${cents(pv)} \approx ${peso(Math.round(pv))}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Pago de un préstamo                                                        */
/* -------------------------------------------------------------------------- */

function pagoPrestamo(rng: Rng, level: Level): Problem {
  const p = makePlan(rng, level, true);
  const { amount: L, i, n, disc } = p;
  const pay = (L * i) / (1 - disc);
  const iTxt = dec(i);
  const per = FREQ[p.m].per;
  const who = rng.pick(NAMES);
  const ctx = rng.pick([
    `${who} pide un préstamo de ${pm(L)} con una tasa de ${rateText(p)}. Lo liquidará con pagos iguales al final de cada ${per} durante ${p.years} años. ¿De cuánto es cada pago?`,
    `Un banco presta ${pm(L)} a ${rateText(p)}. El préstamo se paga con ${p.years} años de pagos iguales, uno al final de cada ${per}. Calcula el pago.`,
    `Para comprar un auto, ${who} financia ${pm(L)} a una tasa de ${rateText(p)} y pagará una cantidad fija al final de cada ${per} durante ${p.years} años. ¿Cuánto paga cada ${per}?`,
  ]);
  const numer = L * i;
  return {
    variant: 'pago-prestamo',
    statement: `${ctx} Redondea al centavo.`,
    answer: ans.rounded(pay, 2, { unit: 'pesos' }),
    oracle: { kind: 'value', expr: `${L}*${iTxt}/(1-(1+${iTxt})^(-${n}))` },
    seconds: level === 1 ? 100 : 130,
    calc: true,
    hints: [
      r`El monto del préstamo es el valor presente de todos los pagos, $V_p = R\,\dfrac{1 - (1+i)^{-n}}{i}$. Despeja $R$.`,
      r`Con $V_p = ${peso(L)}$: $R = \dfrac{V_p\, i}{1 - (1+i)^{-n}}$. Calcula primero $i$ y $n$.`,
    ],
    solution: [
      identify(p),
      step(
        r`El préstamo es el valor presente de los pagos. Despejando el pago $R$ de $V_p = R\,\dfrac{1 - (1+i)^{-n}}{i}$ y sustituyendo $V_p = ${peso(L)}$:`,
        r`R = \frac{V_p\, i}{1 - (1+i)^{-n}} = \frac{${peso(L)}\cdot ${iTxt}}{1 - (1 + ${iTxt})^{-${n}}}`,
      ),
      step(`Calcula la potencia con exponente negativo. ${POWER_NOTE}`, r`(1 + ${iTxt})^{-${n}} \approx ${fmt.dec(disc, 6)}`, {
        prompt: r`¿Cuánto vale $(1 + ${iTxt})^{-${n}}$? Redondea a 4 decimales.`,
        answer: ans.rounded(disc, 4),
      }),
      step(
        r`Calcula el numerador y el denominador y divide. Redondea al centavo solo al final.`,
        r`R \approx \frac{${dec(Number(numer.toFixed(6)))}}{${fmt.dec(1 - disc, 6)}} \approx ${cents(pay)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Intereses ganados por una anualidad                                        */
/* -------------------------------------------------------------------------- */

function intereses(rng: Rng, level: Level): Problem {
  const p = makePlan(rng, level, false);
  const { amount: R, i, n, grow } = p;
  const fv = (R * (grow - 1)) / i;
  const iTxt = dec(i);
  const per = FREQ[p.m].per;
  const who = rng.pick(NAMES);
  const total = n * R;
  const gain = fv - total;
  return {
    variant: 'intereses',
    statement: `${who} ahorra ${pm(R)} al final de cada ${per} durante ${p.years} años en una cuenta que paga ${rateText(p)}. Del dinero que habrá al final, ¿cuánto corresponde a intereses? Redondea al peso.`,
    answer: ans.rounded(gain, 0, { unit: 'pesos' }),
    oracle: { kind: 'value', expr: `${R}*((1+${iTxt})^${n}-1)/${iTxt}-${n}*${R}` },
    seconds: 130,
    calc: true,
    hints: [
      r`Los intereses son lo que hay al final menos lo que se depositó: $V_f - nR$.`,
      r`Calcula el valor futuro $V_f = R\,\dfrac{(1+i)^{n} - 1}{i}$ y resta el total de los $n$ depósitos.`,
    ],
    solution: [
      identify(p),
      step(
        r`Calcula el **valor futuro** de la anualidad. ${POWER_NOTE}`,
        r`V_f = ${peso(R)}\cdot\frac{(1 + ${iTxt})^{${n}} - 1}{${iTxt}} \approx ${cents(fv)}`,
        { prompt: r`¿Cuánto vale el valor futuro $V_f$ del ahorro? Redondea al peso.`, answer: ans.rounded(fv, 0) },
      ),
      step(r`Calcula cuánto se depositó en total: $n$ depósitos de $${peso(R)}$.`, r`nR = ${n} \cdot ${peso(R)} = ${peso(total)}`, {
        prompt: r`¿Cuánto se depositó en total?`,
        answer: ans.num(total),
      }),
      step(
        r`Los intereses son la diferencia entre lo acumulado y lo depositado.`,
        r`I = V_f - nR \approx ${cents(fv)} - ${peso(total)} \approx ${peso(Math.round(gain))}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const EXAMPLE_FV = (n: number): number => (100 * (1.1 ** n - 1)) / 0.1;

export default defineTopic({
  id: 'sucesiones/finanzas',

  lesson: {
    intro: r`Una **anualidad** es una serie de pagos iguales hechos a intervalos regulares: el ahorro de cada mes, las mensualidades de un préstamo o una pensión. Como cada pago gana interés compuesto durante un tiempo distinto, hay fórmulas que los suman todos de una vez. Con ellas calculas cuánto habrás juntado (**valor futuro**), cuánto valen hoy pagos futuros (**valor presente**) y de cuánto es el pago de un préstamo.`,

    visual: {
      text: r`Imagina ahorrar $100$ al final de cada año con una tasa de $10\%$ anual. La primera figura compara dos cosas: la línea \azul{azul} punteada es lo que depositaste ($100$ por año) y la curva \verde{verde} es lo que hay en la cuenta. La zona \naranja{naranja} entre ambas son los **intereses**, y crece cada vez más rápido porque el dinero ya ganado también gana intereses.

La tabla explica de dónde sale la curva: cada depósito crece durante los años que le quedan antes del final. Los primeros depósitos ganan más porque trabajan más tiempo, y el último no gana nada. Sumar los cinco valores da el valor futuro, y la fórmula lo hace de un golpe:

$$\verde{V_f} = \azul{R}\,\frac{(1+\rojo{i})^{\morado{n}} - 1}{\rojo{i}}$$

Aquí \azul{$R$} es cada depósito, \rojo{$i$} la tasa por periodo y \morado{$n$} el número de periodos. En el ejemplo, $\azul{R = 100}$, $\rojo{i = 0.1}$ y $\morado{n = 5}$ dan $\verde{V_f = 610.51}$.`,
      figures: [
        {
          figure: graph({
            x: [0, 6],
            y: [0, 700],
            fns: [
              { expr: '100*(1.1^x-1)/0.1', color: 'verde', domain: [0, 5] },
              { expr: '100*x', color: 'azul', dashed: true, domain: [0, 5] },
            ],
            points: [1, 2, 3, 4, 5].map((k) => ({ x: k, y: EXAMPLE_FV(k), color: 'verde' as const })),
            areas: [{ expr: '100*(1.1^x-1)/0.1', expr2: '100*x', from: 0, to: 5, color: 'naranja' }],
            labels: [{ x: 1.2, y: 330, text: r`\naranja{\text{intereses}}` }],
            xLabel: r`\text{años}`,
            yLabel: r`\text{pesos}`,
            alt: 'Una curva verde que sube cada vez más rápido y una recta azul punteada que sube de forma constante. Entre las dos hay una región naranja que representa los intereses y que se ensancha hacia la derecha. Al final de cinco años la curva está en seiscientos diez y la recta en quinientos.',
          }),
          caption: r`Saldo \verde{verde} contra depósitos acumulados \azul{azul}: el área \naranja{naranja} son los intereses.`,
        },
        {
          figure: table({
            headers: [r`Depósito`, r`Años que gana intereses`, r`Valor al final del año 5`],
            rows: [
              [r`Año 1`, r`$4$`, r`$100\,(1.1)^{4} = 146.41$`],
              [r`Año 2`, r`$3$`, r`$100\,(1.1)^{3} = 133.10$`],
              [r`Año 3`, r`$2$`, r`$100\,(1.1)^{2} = 121.00$`],
              [r`Año 4`, r`$1$`, r`$100\,(1.1) = 110.00$`],
              [r`Año 5`, r`$0$`, r`$100$`],
              [r`**Total**`, r``, r`$\verde{610.51}$`],
            ],
            alt: 'Tabla con los cinco depósitos de cien pesos. El del año uno gana intereses durante cuatro años y vale ciento cuarenta y seis con cuarenta y uno al final. Cada depósito siguiente vale menos, hasta el del año cinco que vale cien. La suma es seiscientos diez con cincuenta y uno.',
          }),
          caption: r`Cada depósito crece según el tiempo que le queda; el total es $\verde{V_f}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una anualidad es una serie de pagos iguales: uno cada mes, cada trimestre o cada año. Imagina que ahorras la misma cantidad al final de cada mes. Cada depósito gana intereses desde que lo haces, así que el primero trabaja mucho tiempo y el último casi nada. La fórmula del valor futuro suma todos esos depósitos, ya con sus intereses. ' +
        'Antes de usarla, dos preparativos. Primero, la tasa de cada periodo: divides la tasa anual entre el número de periodos que hay en un año. Segundo, el total de periodos: multiplicas los años por los periodos de cada año. ' +
        'Entonces elevas uno más la tasa a ese total de periodos, le restas uno, lo divides entre la tasa y multiplicas por el pago. ' +
        'Si lo que quieres saber es cuánto valen hoy esos pagos futuros, usas el valor presente, donde la potencia lleva exponente negativo. Y para un préstamo, despejas el pago a partir del valor presente. ' +
        'Un cuidado final: la tasa que entra a la fórmula es la del periodo, nunca la anual.',
      mnemonic: 'Primero la tasa del periodo y el total de periodos; después, la fórmula.',
      selfTalk: 'Explica con tus palabras por qué el primer depósito de una anualidad gana más intereses que el último y cómo se refleja eso en la fórmula.',
    },

    reading: {
      text: r`**Definición.** Una **anualidad ordinaria** es una sucesión de $n$ pagos iguales $R$, hechos al final de cada periodo, con interés compuesto a una tasa $i$ por periodo. Si la tasa nominal anual es $j$ (en forma decimal) y se capitaliza $m$ veces al año, durante $t$ años:

$$i = \frac{j}{m}, \qquad n = m\,t.$$

**Valor futuro** (monto): suma de los pagos con sus intereses al final del último periodo. Cada pago $R$ crece $(1+i)^{n-k}$ y la suma es geométrica:

$$V_f = R\,\frac{(1+i)^{n} - 1}{i}.$$

**Valor presente**: lo que valen hoy los $n$ pagos, descontando cada uno. Se relaciona con el valor futuro por $V_f = V_p\,(1+i)^{n}$:

$$V_p = R\,\frac{1 - (1+i)^{-n}}{i}.$$

**Préstamo con pagos iguales.** El monto prestado $V_p$ es el valor presente de los pagos. Despejando $R$:

$$R = \frac{V_p\, i}{1 - (1+i)^{-n}}.$$

**Procedimiento.**

1. Identifica $R$ (o $V_p$ si es un préstamo), $j$, $m$ y $t$.
2. Calcula $i = j/m$ y $n = m\,t$. La tasa va en forma decimal: $6\% = 0.06$.
3. Elige la fórmula: ¿se pide cuánto habrá al final ($V_f$), cuánto valen hoy los pagos ($V_p$) o el pago de un préstamo ($R$)?
4. Sustituye, calcula la potencia con la calculadora y redondea solo al final.

**Notas.**

- Las fórmulas suponen $i > 0$ y pagos al **final** de cada periodo.
- El total pagado en $n$ pagos es $nR$; los intereses de una anualidad de ahorro son $V_f - nR$.`,
      terms: [
        { term: 'Anualidad', def: r`Serie de pagos iguales hechos a intervalos regulares de tiempo.` },
        { term: 'Tasa por periodo', def: r`Tasa de interés que se aplica en cada periodo de capitalización: $i = j/m$.` },
        { term: 'Valor futuro', def: r`Cantidad que se acumula al final de una anualidad, contando los intereses de cada pago.` },
        { term: 'Valor presente', def: r`Cantidad que hoy equivale a una serie de pagos futuros.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: la curva verde es el saldo de una cuenta con depósitos de $R$ pesos al final de cada año y una tasa de $j\%$ anual, y la recta azul es lo que has depositado. **Predice** antes de mover cada deslizador. 1) Con $R = 200$ y $n = 10$ años, sube la tasa $j$ de $1$ a $12$: ¿llegan los intereses a superar lo depositado? Calcula en papel qué pasa con $j = 12$ y $n = 12$. 2) Fija $j = 6$ y duplica $R$: ¿cuánto cambia el valor futuro? 3) Fija $R = 200$ y $j = 6$, y compara $n = 5$ con $n = 10$: ¿el valor futuro se duplica? Escribe con tus palabras qué pasa con los intereses cuando el tiempo crece.`,
      explore: {
        params: [
          { name: 'a', label: 'R', min: 100, max: 500, step: 100, value: 200 },
          { name: 'k', label: r`j\%`, min: 1, max: 12, step: 1, value: 6 },
          { name: 'n', label: 'n', min: 1, max: 10, step: 1, value: 10 },
        ],
        graph: graph({
          x: [0, 11],
          y: [0, 9500],
          fns: [
            { expr: 'a*((1+k/100)^x-1)/(k/100)', color: 'verde', domain: [0, 10] },
            { expr: 'a*x', color: 'azul', dashed: true, domain: [0, 10] },
          ],
          points: [{ x: 'n', y: 'a*((1+k/100)^n-1)/(k/100)', color: 'naranja' }],
          vlines: [{ at: 'n', color: 'gris', dashed: true }],
          xLabel: r`\text{años}`,
          yLabel: r`\text{pesos}`,
          alt: 'Una curva verde con el saldo de la cuenta, una recta azul punteada con lo depositado y un punto naranja sobre la curva en el año elegido con el deslizador.',
        }),
        readouts: [
          { label: r`Valor futuro $V_f$`, expr: 'a*((1+k/100)^n-1)/(k/100)', decimals: 2 },
          { label: r`Total depositado $nR$`, expr: 'a*n', decimals: 0 },
          { label: r`Intereses $V_f - nR$`, expr: 'a*((1+k/100)^n-1)/(k/100)-a*n', decimals: 2 },
        ],
        prompt: r`Mueve \morado{$n$}, \rojo{$j\%$} y \azul{$R$}. Observa cómo el punto \naranja{naranja} se separa de la recta \azul{azul} de depósitos.`,
      },
    },

    formulas: [
      r`i = \frac{j}{m}, \qquad n = m\,t`,
      r`V_f = R\,\frac{(1+i)^{n} - 1}{i}`,
      r`V_p = R\,\frac{1 - (1+i)^{-n}}{i}`,
      r`R = \frac{V_p\, i}{1 - (1+i)^{-n}}`,
    ],

    mistakes: [
      {
        wrong: r`Pagos mensuales con $6\%$ anual: $i = 0.06$`,
        right: r`$i = \dfrac{0.06}{12} = 0.005$`,
        why: r`La fórmula necesita la tasa de cada periodo. Si los pagos son mensuales, divide la tasa anual entre $12$ (entre $4$ si son trimestrales, entre $2$ si son semestrales).`,
      },
      {
        wrong: r`Pagos mensuales durante $5$ años: $n = 5$`,
        right: r`$n = 12 \cdot 5 = 60$`,
        why: r`$n$ cuenta pagos, no años. Multiplica los años por los periodos de cada año; así $i$ y $n$ quedan en la misma unidad de tiempo.`,
      },
      {
        wrong: r`Usar $V_f = R\,\dfrac{(1+i)^{n} - 1}{i}$ para saber de cuánto es la mensualidad de un préstamo`,
        right: r`$R = \dfrac{V_p\, i}{1 - (1+i)^{-n}}$`,
        why: r`Un préstamo recibido hoy es un valor **presente**: lo que se debe hoy equivale a todos los pagos futuros. Pregúntate si el dato es lo que hay hoy o lo que habrá al final.`,
      },
    ],

    realWorld: r`Las mensualidades de una hipoteca o de un auto, el ahorro para el retiro y las pensiones se calculan con estas fórmulas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'valor-presente':
        return valorPresente(rng, level);
      case 'pago-prestamo':
        return pagoPrestamo(rng, level);
      case 'intereses':
        return intereses(rng, level);
      default:
        return valorFuturo(rng, level);
    }
  },
});
