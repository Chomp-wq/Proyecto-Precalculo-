/**
 * El número e e interés compuesto: A = P(1 + r/n)^(nt) y capitalización continua A = P·e^(rt).
 */
import { defineTopic, r, ans, step, fmt, graph, table, roundTo, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { pctTex } from './_exponenciales-a';

const VARIANTS = ['compuesto', 'continuo', 'capital-inicial', 'aproximar-e'] as const;
type Variant = (typeof VARIANTS)[number];

const FREQ: Record<number, string> = {
  1: 'anualmente',
  2: 'semestralmente',
  4: 'trimestralmente',
  12: 'mensualmente',
  52: 'semanalmente',
  365: 'diariamente',
};

/** `P` en pesos para el enunciado: `$8{,}000$ pesos`. */
const pesos = (n: number): string => r`$${fmt.thousands(n)}$ pesos`;
/** Cantidad en LaTeX con separador de miles y dos decimales. */
const money2 = (v: number): string => fmt.money(roundTo(v, 2)).replace('\\$', '');

interface Scenario {
  P: number;
  pct: number;
  rate: number;
  n: number;
  /** Años (puede ser fraccionario). */
  t: number;
  /** Si el plazo se da en meses, cuántos. */
  months: number | null;
  name: string;
}

function scenario(rng: Rng, level: Level, opts: { compound: boolean }): Scenario {
  const P = rng.pick([1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000]);
  const pct = level === 1 ? rng.pick([2, 3, 4, 5, 6, 8]) : rng.pick([2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8]);
  const rate = roundTo(pct / 100, 4);
  let n = 1;
  let t = 5;
  let months: number | null = null;
  if (level === 1) {
    n = opts.compound ? rng.pick([1, 2, 4]) : 1;
    t = rng.int(2, 10);
  } else if (level === 2) {
    n = opts.compound ? rng.pick([2, 4, 12, 12, 52, 365]) : 1;
    t = rng.int(3, 20);
  } else {
    n = opts.compound ? rng.pick([2, 4, 12, 52]) : 1;
    months = 6 * rng.int(3, 17);
    t = months / 12;
  }
  return { P, pct, rate, n, t, months, name: rng.pick(NAMES) };
}

function timePhrase(sc: Scenario): string {
  return sc.months !== null ? `${sc.months} meses` : `${sc.t} ${sc.t === 1 ? 'año' : 'años'}`;
}

/** Línea de la solución que convierte meses a años (solo si hace falta). */
function monthsStep(sc: Scenario) {
  if (sc.months === null) return [];
  return [
    step(
      r`El plazo está en meses y la tasa es anual, así que conviértelo a años: divide entre $12$.`,
      r`t = \frac{${sc.months}}{12} = ${fmt.num(sc.t)}\ \text{años}`,
      { prompt: r`¿Cuántos años son $${sc.months}$ meses?`, answer: ans.num(sc.t) },
    ),
  ];
}

/** `\frac{r}{n}` sin dividir entre 1. */
const perPeriod = (rate: number, n: number): string => (n === 1 ? fmt.num(rate) : r`\frac{${fmt.num(rate)}}{${n}}`);
/** Exponente `n·t` sin multiplicar por 1. */
const expoTex = (n: number, t: number): string => (n === 1 ? fmt.num(t) : r`${n} \cdot ${fmt.num(t)}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: monto con interés compuesto                                    */
/* -------------------------------------------------------------------------- */

function compuesto(rng: Rng, level: Level): Problem {
  const sc = scenario(rng, level, { compound: true });
  const { P, pct, rate, n, t } = sc;
  const nt = roundTo(n * t, 6);
  const A = P * Math.pow(1 + rate / n, nt);
  const sub = r`A = ${fmt.thousands(P)}\left(1 + ${perPeriod(rate, n)}\right)^{${expoTex(n, t)}}`;

  const askSub =
    n === 1
      ? { prompt: r`¿Cuánto vale $1 + r$?`, answer: ans.num(roundTo(1 + rate, 6)) }
      : { prompt: r`¿Cuánto vale el exponente $n \cdot t$?`, answer: ans.num(nt) };

  return {
    variant: 'compuesto',
    statement: r`${sc.name} deposita ${pesos(P)} en una cuenta que paga $${pctTex(rate)}$ de interés anual, capitalizado ${FREQ[n]}. ¿Cuánto dinero habrá en la cuenta después de ${timePhrase(sc)}? No redondees hasta el final y da la respuesta con dos decimales.`,
    answer: ans.rounded(A, 2, { unit: 'pesos' }),
    calc: true,
    oracle: { kind: 'value', expr: `${P}*(1+${rate}/${n})^(${n}*${t})` },
    seconds: 90,
    hints: [
      r`Usa $A = P\left(1 + \frac{r}{n}\right)^{nt}$ con la tasa en decimal: $${pctTex(rate)} = ${fmt.num(rate)}$.`,
      sc.months !== null
        ? r`El tiempo $t$ va en años: convierte los meses dividiendo entre $12$.`
        : n === 1
          ? r`Capitalizar ${FREQ[n]} significa $n = 1$ vez al año.`
          : r`Capitalizar ${FREQ[n]} significa $n = ${n}$ veces al año.`,
    ],
    solution: [
      step(
        r`Identifica los datos. La tasa se usa en forma decimal: $r = ${pctTex(rate)} = ${fmt.num(rate)}$. Capitalizar ${FREQ[n]} significa $n = ${n}$ ${n === 1 ? 'vez' : 'veces'} al año.`,
        r`P = ${fmt.thousands(P)},\quad r = ${fmt.num(rate)},\quad n = ${n}`,
      ),
      ...monthsStep(sc),
      step(
        r`Escribe la fórmula del interés compuesto: el capital se multiplica por $1 + \frac{r}{n}$ en cada uno de los $nt$ periodos.`,
        r`A = P\left(1 + \frac{r}{n}\right)^{nt}`,
      ),
      step(r`Sustituye los datos.`, sub, askSub),
      step(
        r`Calcula con la calculadora, sin redondear los pasos intermedios: un redondeo temprano se amplifica al elevar a la potencia $${fmt.num(nt)}$.`,
        r`A = ${fmt.thousands(P)}\left(1 + ${perPeriod(rate, n)}\right)^{${fmt.num(nt)}} \approx ${money2(A)}`,
      ),
      step(r`En la cuenta habrá aproximadamente $${money2(A)}$ pesos.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: capitalización continua                                        */
/* -------------------------------------------------------------------------- */

function continuo(rng: Rng, level: Level): Problem {
  const sc = scenario(rng, level, { compound: false });
  const { P, rate, t } = sc;
  const rt = roundTo(rate * t, 6);
  const A = P * Math.exp(rt);
  const askInterest = level === 3;
  const interest = A - P;
  const target = askInterest ? interest : A;

  return {
    variant: 'continuo',
    statement: r`${sc.name} invierte ${pesos(P)} en una cuenta que paga $${pctTex(rate)}$ anual con capitalización continua. ${
      askInterest ? `¿Cuánto interés habrá ganado después de ${timePhrase(sc)}?` : `¿Cuánto dinero habrá después de ${timePhrase(sc)}?`
    } Da la respuesta con dos decimales.`,
    answer: ans.rounded(target, 2, { unit: 'pesos' }),
    calc: true,
    oracle: { kind: 'value', expr: askInterest ? `${P}*e^(${rate}*${t})-${P}` : `${P}*e^(${rate}*${t})` },
    seconds: 80,
    hints: [
      r`Con capitalización continua se usa $A = Pe^{rt}$, con $r$ en decimal y $t$ en años.`,
      askInterest ? r`El interés es lo que se ganó: el monto final $A$ menos el capital inicial $P$.` : r`Calcula primero el exponente $rt$ y luego $e^{rt}$ con la calculadora.`,
    ],
    solution: [
      step(
        r`Identifica los datos. La tasa en decimal es $r = ${pctTex(rate)} = ${fmt.num(rate)}$.`,
        r`P = ${fmt.thousands(P)},\quad r = ${fmt.num(rate)}`,
      ),
      ...monthsStep(sc),
      step(
        r`Con capitalización continua el monto es $A = Pe^{rt}$: el capital crece por el factor $e^{rt}$.`,
        r`A = Pe^{rt} = ${fmt.thousands(P)}\, e^{${fmt.num(rate)} \cdot ${fmt.num(t)}}`,
        { prompt: r`¿Cuánto vale el exponente $rt$?`, answer: ans.num(rt) },
      ),
      step(
        r`Calcula el exponente y evalúa $e^{${fmt.num(rt)}}$ con la calculadora.`,
        r`A = ${fmt.thousands(P)}\, e^{${fmt.num(rt)}} \approx ${money2(A)}`,
      ),
      ...(askInterest
        ? [
            step(
              r`Piden el interés ganado: es el monto final menos el capital inicial.`,
              r`${money2(A)} - ${money2(P)} = ${money2(interest)}`,
            ),
          ]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: capital inicial necesario                                      */
/* -------------------------------------------------------------------------- */

function capitalInicial(rng: Rng, level: Level): Problem {
  const continuous = level === 1 ? false : level === 2 ? rng.bool(0.4) : true;
  const sc = scenario(rng, level, { compound: !continuous });
  const n = continuous ? 0 : sc.n;
  const { rate, t } = sc;
  const goal = rng.pick([10000, 15000, 20000, 25000, 30000, 50000, 80000, 100000]);
  const factor = continuous ? Math.exp(rate * t) : Math.pow(1 + rate / n, n * t);
  const P = goal / factor;
  const nt = roundTo(n * t, 6);
  const rt = roundTo(rate * t, 6);

  const how = continuous
    ? r`con capitalización continua`
    : r`capitalizado ${FREQ[n]}`;

  const steps = [
    step(
      r`Parte de la fórmula ${continuous ? r`$A = Pe^{rt}$` : r`$A = P\left(1 + \frac{r}{n}\right)^{nt}$`} y sustituye lo que conoces. La incógnita ahora es $P$. La tasa en decimal es $r = ${fmt.num(rate)}$.`,
      continuous
        ? r`${fmt.thousands(goal)} = P\, e^{${fmt.num(rate)} \cdot ${fmt.num(t)}}`
        : r`${fmt.thousands(goal)} = P\left(1 + ${perPeriod(rate, n)}\right)^{${expoTex(n, t)}}`,
      continuous
        ? { prompt: r`¿Cuánto vale el exponente $rt$?`, answer: ans.num(rt) }
        : n === 1
          ? { prompt: r`¿Cuánto vale $1 + r$?`, answer: ans.num(roundTo(1 + rate, 6)) }
          : { prompt: r`¿Cuánto vale el exponente $n \cdot t$?`, answer: ans.num(nt) },
    ),
    step(
      r`Despeja $P$: divide ambos lados entre el factor de crecimiento.`,
      continuous
        ? r`P = \frac{${fmt.thousands(goal)}}{e^{${fmt.num(rt)}}}`
        : r`P = \frac{${fmt.thousands(goal)}}{\left(1 + ${perPeriod(rate, n)}\right)^{${fmt.num(nt)}}}`,
    ),
    step(
      r`Calcula con la calculadora, sin redondear antes del final, y redondea al centavo.`,
      r`P \approx ${money2(P)}`,
    ),
  ];
  const withMonths = [...monthsStep(sc), ...steps];

  return {
    variant: 'capital-inicial',
    statement: r`${sc.name} quiere tener ${pesos(goal)} dentro de ${timePhrase(sc)}. Una cuenta paga $${pctTex(rate)}$ anual ${how}. ¿Cuánto debe depositar hoy? Da la respuesta con dos decimales.`,
    answer: ans.rounded(P, 2, { unit: 'pesos' }),
    calc: true,
    oracle: {
      kind: 'value',
      expr: continuous ? `${goal}/e^(${rate}*${t})` : `${goal}/(1+${rate}/${n})^(${n}*${t})`,
    },
    seconds: 100,
    hints: [
      continuous ? r`Usa $A = Pe^{rt}$, pero ahora $A$ es conocido y la incógnita es $P$.` : r`Usa $A = P\left(1 + \frac{r}{n}\right)^{nt}$, pero ahora $A$ es conocido y la incógnita es $P$.`,
      r`Para despejar $P$ divide $A$ entre el factor de crecimiento.`,
    ],
    solution: withMonths,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: aproximar e                                                    */
/* -------------------------------------------------------------------------- */

function aproximarE(rng: Rng, level: Level): Problem {
  const n =
    level === 1 ? rng.pick([2, 4, 5, 10]) : level === 2 ? rng.pick([100, 200, 500, 1000]) : rng.pick([10000, 20000, 50000, 100000, 1000000]);
  const value = Math.pow(1 + 1 / n, n);
  const inv = 1 / n;
  return {
    variant: 'aproximar-e',
    statement: r`Imagina una cuenta que paga $100\%$ de interés anual, capitalizado $n$ veces al año. Un depósito de $1$ peso se convierte, después de un año, en $\left(1 + \frac{1}{n}\right)^{n}$ pesos. Calcula esta cantidad para $n = ${fmt.thousands(n)}$. Redondea a cuatro decimales.`,
    answer: ans.rounded(value, 4),
    calc: true,
    oracle: { kind: 'value', expr: `(1+1/${n})^${n}` },
    seconds: 50,
    hints: [
      r`Sustituye $n = ${fmt.thousands(n)}$ en $\left(1 + \frac{1}{n}\right)^{n}$ y evalúa con la calculadora, sin redondear antes del final.`,
    ],
    solution: [
      step(
        r`Con $r = 100\% = 1$, $t = 1$ y $P = 1$, la fórmula $A = P\left(1 + \frac{r}{n}\right)^{nt}$ se reduce a $\left(1 + \frac{1}{n}\right)^{n}$. Sustituye $n = ${fmt.thousands(n)}$.`,
        r`\left(1 + \frac{1}{${fmt.thousands(n)}}\right)^{${fmt.thousands(n)}}`,
        { prompt: r`¿Cuánto vale $\frac{1}{${fmt.thousands(n)}}$ como decimal?`, answer: ans.num(inv) },
      ),
      step(
        r`Suma dentro del paréntesis y eleva con la calculadora.`,
        r`\left(1 + ${fmt.num(inv)}\right)^{${fmt.thousands(n)}} \approx ${fmt.dec(value, 4)}`,
      ),
      step(
        r`Observa que al aumentar $n$ el resultado se acerca a $e \approx 2.71828$, pero nunca lo supera: dividir el año en más partes ayuda cada vez menos.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/numero-e',

  lesson: {
    intro: r`El número $e \approx 2.71828$ aparece cuando el interés se capitaliza cada vez con más frecuencia: dividir el año en más partes da un poco más de dinero, pero el resultado no crece sin límite. Con $n$ capitalizaciones al año el monto es $A = P\left(1 + \frac{r}{n}\right)^{nt}$, y con capitalización continua es $A = Pe^{rt}$.`,

    visual: {
      text: r`La tabla muestra qué pasa con $\left(1 + \frac{1}{n}\right)^{n}$, el monto en pesos de un depósito de $1$ peso al $100\%$ anual, cuando \azul{$n$ crece}: el resultado sube cada vez más despacio y se acerca a \rojo{$e \approx 2.71828$}.

La gráfica compara \azul{una cuenta con interés anual} y \rojo{una con capitalización continua}, ambas con $1000$ pesos al $5\%$ anual. La roja siempre va arriba, pero la diferencia es pequeña. En la fórmula, cada letra tiene su papel:

$$A = \azul{P}\left(1 + \frac{\rojo{r}}{\verde{n}}\right)^{\verde{n}\,\naranja{t}} \qquad\qquad A = \azul{P}\,e^{\rojo{r}\,\naranja{t}}$$

\azul{$P$} es el capital inicial, \rojo{$r$} la tasa anual en decimal, \verde{$n$} cuántas veces al año se capitaliza y \naranja{$t$} los años.`,
      figures: [
        {
          figure: table({
            headers: [r`$n$ (veces al año)`, r`$\left(1 + \frac{1}{n}\right)^{n}$`],
            rows: [
              ['1', '2.0000'],
              ['2', '2.2500'],
              ['4', '2.4414'],
              ['12', '2.6130'],
              ['365', '2.7146'],
              ['10 000', '2.7181'],
              ['1 000 000', '2.7183'],
            ],
            alt: `Tabla de valores de uno más uno entre n, elevado a n: para n igual a 1 vale 2; para 2, 2.25; para 4, 2.4414; para 12, 2.6130; para 365, 2.7146; para 10 mil, 2.7181; y para un millón, 2.7183.`,
          }),
          caption: r`Al aumentar $n$ los valores se acercan a $e \approx 2.71828$.`,
        },
        {
          figure: graph({
            x: [0, 20],
            y: [0, 3000],
            fns: [
              { expr: '1000*1.05^x', color: 'azul', label: r`\text{anual}` },
              { expr: '1000*e^(0.05*x)', color: 'rojo', label: r`\text{continua}` },
            ],
            xLabel: r`\text{años}`,
            yLabel: r`\text{pesos}`,
            alt: `Dos curvas crecientes que parten de mil pesos. La azul, con interés anual al cinco por ciento, queda un poco por debajo de la roja, con capitalización continua, y tras veinte años llegan la azul a unos dos mil seiscientos cincuenta pesos y la roja a unos dos mil setecientos.`,
          }),
          caption: r`Mismo capital y misma tasa: la capitalización \rojo{continua} gana un poco más que la \azul{anual}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que depositas un peso en un banco que te paga cien por ciento de interés al año. Si paga una sola vez, al final, terminas con dos pesos. Pero si paga dos veces, el interés del primer pago también gana interés, y terminas con dos pesos veinticinco centavos. Con pagos cada mes llegas a dos sesenta y uno, y con pagos cada día, a dos setenta y uno. ' +
        'Cada vez que divides el año en más partes ganas un poquito más, pero no sin límite: el resultado se acerca a un número muy especial, dos punto siete uno ocho dos ocho, al que llamamos e. ' +
        'Cuando el interés se calcula en cada instante, hablamos de capitalización continua. El dinero final es el capital inicial multiplicado por e elevado a la tasa por el tiempo. ' +
        'Si el interés se paga un número de veces al año, usa uno más la tasa entre ese número, todo elevado al número de pagos por los años. Y recuerda: la tasa siempre va en decimal. Cinco por ciento es cero punto cero cinco.',
      mnemonic: 'Más pagos al año, más dinero, pero con un tope: el número e.',
      selfTalk: '¿Por qué el dinero final no crece sin límite aunque capitalices el interés mil veces al año? Explícalo con tus palabras.',
    },

    reading: {
      text: r`**Definición.** El número $e$ es el valor al que se acerca $\left(1 + \frac{1}{n}\right)^{n}$ cuando $n$ crece sin límite:
$$e = \lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^{n} \approx 2.71828.$$
Es un número irracional, y es la base de las funciones exponencial y logaritmo naturales.

**Interés compuesto.** Si se invierte un capital $P$ a una tasa anual $r$ (en forma decimal), capitalizada $n$ veces al año durante $t$ años, el monto es
$$A = P\left(1 + \frac{r}{n}\right)^{nt}.$$
**Capitalización continua.** Cuando $n \to \infty$, el monto es
$$A = Pe^{rt}.$$

**Procedimiento.**

1. Convierte la tasa a decimal ($4.5\% = 0.045$) y el tiempo a años.
2. Identifica $P$, $r$, $n$ y $t$, y elige la fórmula.
3. Sustituye y calcula con la calculadora, **sin redondear** los pasos intermedios.
4. Redondea solo la respuesta final (al centavo, si es dinero).

**Notas.**

- Capitalizar anual, semestral, trimestral, mensual, semanal y diaria significa $n = 1, 2, 4, 12, 52$ y $365$.
- Para los mismos $P$, $r$ y $t$, el monto aumenta con $n$, pero nunca supera al de la capitalización continua.
- El interés ganado es $A - P$.
- Si se conoce $A$ y se busca $P$, se divide $A$ entre el factor de crecimiento.`,
      terms: [
        { term: 'Capital', def: r`Cantidad inicial depositada o invertida, $P$.` },
        { term: 'Capitalización', def: r`Momento en que el interés ganado se suma al capital para generar nuevo interés.` },
        { term: 'Número e', def: r`Constante irracional $e \approx 2.71828$, límite de $\left(1 + \frac{1}{n}\right)^{n}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con $1000$ pesos y los deslizadores de la exploración, **predice y comprueba**. 1) Deja $r = 0.06$ y $n = 1$ y lee cuánto hay a los $10$ años. 2) Sube $n$ a $2$, $4$ y $12$ y anota cuánto cambia: ¿ganas mucho o poco con cada aumento? 3) Compara con la curva de capitalización continua: ¿puede la curva azul rebasarla? 4) Cambia $r$ y busca el valor para el que, con $n = 12$, el monto a los $10$ años pase de $2000$. Escribe qué descubriste sobre el efecto de capitalizar más seguido.`,
      explore: {
        params: [
          { name: 'n', label: 'n', min: 1, max: 52, step: 1, value: 1 },
          { name: 'r', label: 'r', min: 0.02, max: 0.1, step: 0.01, value: 0.06 },
        ],
        graph: graph({
          x: [0, 20],
          y: [0, 8000],
          fns: [
            { expr: '1000*(1+r/n)^(n*x)', color: 'azul' },
            { expr: '1000*e^(r*x)', color: 'rojo', dashed: true },
          ],
          xLabel: r`\text{años}`,
          yLabel: r`\text{pesos}`,
          alt: `Curva azul del monto con interés compuesto n veces al año y curva roja punteada con capitalización continua, ambas crecientes desde mil pesos.`,
        }),
        readouts: [
          { label: r`Compuesto, a los 10 años`, expr: '1000*(1+r/n)^(n*10)', decimals: 2 },
          { label: r`Continuo, a los 10 años`, expr: '1000*e^(r*10)', decimals: 2 },
        ],
        prompt: r`Sube \verde{$n$} y observa cómo la curva \azul{azul} se acerca a la \rojo{roja} sin pasarla.`,
      },
    },

    formulas: [
      r`A = P\left(1 + \frac{r}{n}\right)^{nt}`,
      r`A = Pe^{rt}`,
      r`e = \lim_{n \to \infty}\left(1 + \frac{1}{n}\right)^{n} \approx 2.71828`,
    ],

    mistakes: [
      {
        wrong: r`Con $5\%$ anual: $A = P\left(1 + \frac{5}{12}\right)^{12t}$`,
        right: r`$A = P\left(1 + \frac{0.05}{12}\right)^{12t}$`,
        why: r`La tasa debe ir en decimal: $5\% = 0.05$. Con $5$ el resultado sale absurdamente grande.`,
      },
      {
        wrong: r`$A = P\left(1 + \frac{r}{n}\right)^{t}$`,
        right: r`$A = P\left(1 + \frac{r}{n}\right)^{nt}$`,
        why: r`Hay $n$ capitalizaciones cada año, así que el número total de periodos es $nt$, no $t$.`,
      },
      {
        wrong: r`Redondear $1 + \frac{0.05}{12}$ a $1.004$ y después elevar a la $72$`,
        right: r`Dejar la expresión completa en la calculadora y redondear solo el resultado final`,
        why: r`Un error pequeño en la base se multiplica al elevarlo a una potencia grande y cambia varios pesos del resultado.`,
      },
    ],

    realWorld: r`Las cuentas de ahorro, los créditos y las inversiones calculan el interés con estas fórmulas; la capitalización continua es el modelo ideal que las otras se aproximan cuando el interés se calcula muy a menudo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'continuo':
        return continuo(rng, level);
      case 'capital-inicial':
        return capitalInicial(rng, level);
      case 'aproximar-e':
        return aproximarE(rng, level);
      default:
        return compuesto(rng, level);
    }
  },
});
