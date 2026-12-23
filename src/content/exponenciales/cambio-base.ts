/**
 * Fórmula de cambio de base: evaluar logaritmos de cualquier base con ln o log,
 * calcular valores exactos con potencias comunes, encadenar logaritmos y reconocer la fórmula.
 */
import { defineTopic, r, ans, step, fmt, graph, table, gcd, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { logTex, lnTex, logEx, dec, intPowerOf } from './_exponenciales-b';

const VARIANTS = ['decimal', 'potencias', 'cadena', 'reconocer-formula'] as const;
type Variant = (typeof VARIANTS)[number];

const ln = Math.log;

/** `s^e` sin exponente 1 explícito. */
const powOf = (s: number, e: number): string => (e === 1 ? `${s}` : `${s}^{${e}}`);
/** `\\ln(s^k)` (sin exponente 1). */
const lnPow = (s: number, k: number): string => (k === 1 ? r`\ln ${s}` : r`\ln\left(${s}^{${k}}\right)`);
/** `k \\ln s` con coeficiente limpio. */
const kLn = (s: number, k: number): string => fmt.coef(k, r`\ln ${s}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar con la calculadora                                     */
/* -------------------------------------------------------------------------- */

function decimal(rng: Rng, level: Level): Problem {
  let bTex = '2';
  let bEx = '2';
  let bVal = 2;
  let aTex = '10';
  let aEx = '10';
  let aVal = 10;
  let mode: 'normal' | 'arg-decimal' | 'base-fraccion' = 'normal';
  for (let i = 0; i < 300; i++) {
    mode = 'normal';
    if (level === 1) {
      const b = rng.pick([2, 3, 5, 7]);
      const a = rng.int(2, 30);
      if (a === b || intPowerOf(a, b) !== null) continue;
      [bTex, bEx, bVal, aTex, aEx, aVal] = [`${b}`, `${b}`, b, `${a}`, `${a}`, a];
    } else if (level === 2) {
      const b = rng.pick([2, 3, 4, 5, 6, 7, 8, 9]);
      const a = rng.int(2, 200);
      if (a === b || intPowerOf(a, b) !== null) continue;
      [bTex, bEx, bVal, aTex, aEx, aVal] = [`${b}`, `${b}`, b, `${a}`, `${a}`, a];
    } else {
      mode = rng.pick(['arg-decimal', 'base-fraccion', 'normal'] as const);
      if (mode === 'arg-decimal') {
        const b = rng.pick([2, 3, 4, 5, 6, 7, 9]);
        const a = rng.int(1, 9) / 10;
        [bTex, bEx, bVal, aTex, aEx, aVal] = [`${b}`, `${b}`, b, fmt.num(a), `${a}`, a];
      } else if (mode === 'base-fraccion') {
        const q = rng.int(2, 5);
        const a = rng.int(2, 60);
        if (intPowerOf(a, q) !== null) continue;
        [bTex, bEx, bVal, aTex, aEx, aVal] = [r`\frac{1}{${q}}`, `1/${q}`, 1 / q, `${a}`, `${a}`, a];
      } else {
        const b = rng.int(11, 25);
        const a = rng.int(2, 400);
        if (a === b || intPowerOf(a, b) !== null) continue;
        [bTex, bEx, bVal, aTex, aEx, aVal] = [`${b}`, `${b}`, b, `${a}`, `${a}`, a];
      }
    }
    const value = ln(aVal) / ln(bVal);
    // La cadena redondeada de la solución debe coincidir con el valor redondeado final.
    const shown = roundTo(roundTo(ln(aVal), 5) / roundTo(ln(bVal), 5), 3);
    if (shown !== roundTo(value, 3)) continue;
    break;
  }

  const lnA = ln(aVal);
  const lnB = ln(bVal);
  const value = lnA / lnB;
  const bTexLn = lnTex(bTex);

  let sanity: string;
  if (bVal > 1 && aVal > 1) {
    const k = Math.floor(value);
    sanity = r`Comprueba que es razonable: elevar la base $${bTex}$ al exponente $${k}$ da $${bVal ** k}$ y al exponente $${k + 1}$ da $${bVal ** (k + 1)}$. Como $${aTex}$ queda entre esos dos números, el logaritmo debe estar entre $${k}$ y $${k + 1}$.`;
  } else if (bVal > 1) {
    sanity = r`Comprueba que es razonable: $${aTex}$ está entre $0$ y $1$ y la base es mayor que $1$, así que el logaritmo debe ser negativo.`;
  } else {
    sanity = r`Comprueba que es razonable: la base está entre $0$ y $1$ y $${aTex}$ es mayor que $1$, así que el logaritmo debe ser negativo.`;
  }

  return {
    variant: 'decimal',
    statement: r`Calcula $${logTex(bTex, aTex)}$. Redondea el resultado a tres decimales.`,
    answer: ans.rounded(value, 3),
    oracle: { kind: 'value', expr: logEx(bEx, aEx) },
    calc: true,
    seconds: mode === 'normal' && level < 3 ? 60 : 90,
    hints: [
      r`Tu calculadora no tiene una tecla para base $${bTex}$. Usa la fórmula de cambio de base: $\log_b(a) = \frac{\ln a}{\ln b}$.`,
      r`El número dentro del logaritmo va arriba y la base va abajo. No redondees hasta el final.`,
    ],
    solution: [
      step(
        r`Cambia de base para usar el logaritmo natural: el argumento va en el numerador y la base en el denominador.`,
        r`${logTex(bTex, aTex)} = \frac{${lnTex(aTex)}}{${bTexLn}}`,
      ),
      step(
        r`Calcula cada logaritmo natural con la calculadora, conservando varios decimales.`,
        r`${lnTex(aTex)} \approx ${dec(lnA, 5)}, \qquad ${bTexLn} \approx ${dec(lnB, 5)}`,
        { prompt: r`¿Cuánto vale $${lnTex(aTex)}$ redondeado a cuatro decimales?`, answer: ans.rounded(lnA, 4) },
      ),
      step(
        r`Divide los dos valores y redondea solo al final, a tres decimales.`,
        r`\frac{${dec(lnA, 5)}}{${dec(lnB, 5)}} \approx ${dec(value, 3)}`,
      ),
      step(sanity),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor exacto cuando base y argumento son potencias de un mismo número */
/* -------------------------------------------------------------------------- */

function potencias(rng: Rng, level: Level): Problem {
  let s = 2, m = 2, n = 3;
  let negArg = false;
  let fracBase = false;
  for (let i = 0; i < 300; i++) {
    s = rng.pick([2, 2, 3, 5]);
    const capN = s === 2 ? 6 : s === 3 ? 4 : 3;
    const capM = s === 2 ? 4 : s === 3 ? 3 : 2;
    m = rng.int(1, capM);
    n = rng.int(1, capN);
    negArg = false;
    fracBase = false;
    if (n === m) continue;
    if (level === 1) {
      // Resultado entero y positivo, con base que no es el propio s casi siempre.
      if (n % m !== 0) continue;
      if (m === 1 && rng.bool(0.6)) continue;
    } else if (level === 2) {
      if (n % m === 0) continue;
    } else {
      negArg = rng.bool(0.6);
      fracBase = !negArg || rng.bool(0.3);
      if (n % m === 0 && rng.bool(0.7)) continue;
    }
    break;
  }
  const B = s ** m;
  const A = s ** n;
  const eA = negArg ? -n : n; // exponente de s en el argumento
  const eB = fracBase ? -m : m; // exponente de s en la base
  const v = Frac2(eA, eB);
  const bTex = fracBase ? r`\frac{1}{${B}}` : `${B}`;
  const aTex = negArg ? r`\frac{1}{${A}}` : `${A}`;
  const bEx = fracBase ? `1/${B}` : `${B}`;
  const aEx = negArg ? `1/${A}` : `${A}`;
  // Si el argumento (o la base) es el propio s no hay nada que reescribir.
  const askA = eA !== 1;
  const exps: string[] = [];
  if (eA !== 1) exps.push(r`${aTex} = ${powOf(s, eA)}`);
  if (eB !== 1) exps.push(r`${bTex} = ${powOf(s, eB)}`);
  const rawFrac = r`\frac{${eA}}{${eB}}`;
  const redFrac = fmt.frac(v.n, v.d);

  return {
    variant: 'potencias',
    statement: r`Usa la fórmula de cambio de base para hallar el valor exacto de $${logTex(bTex, aTex)}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(v.n, v.d),
    oracle: { kind: 'value', expr: logEx(bEx, aEx) },
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`Cambia de base: $\log_b(a) = \frac{\ln a}{\ln b}$. Luego escribe el argumento y la base como potencias de un mismo número.`,
      r`Usa $\ln\left(${s}^{k}\right) = k\,\ln ${s}$ en el numerador y en el denominador, y simplifica.`,
    ],
    solution: [
      step(
        r`Cambia de base: el logaritmo del argumento entre el logaritmo de la base.`,
        r`${logTex(bTex, aTex)} = \frac{${lnTex(aTex)}}{${lnTex(bTex)}}`,
      ),
      step(
        r`Escribe el argumento y la base como potencias de $${s}$.`,
        exps.join(r`, \qquad `),
        askA
          ? { prompt: r`¿A qué exponente hay que elevar $${s}$ para obtener $${aTex}$?`, answer: ans.num(eA) }
          : { prompt: r`¿A qué exponente hay que elevar $${s}$ para obtener $${bTex}$?`, answer: ans.num(eB) },
      ),
      step(
        r`Saca los exponentes con la ley de la potencia, $\ln\left(${s}^{k}\right) = k\,\ln ${s}$.`,
        r`\frac{${lnPow(s, eA)}}{${lnPow(s, eB)}} = \frac{${kLn(s, eA)}}{${kLn(s, eB)}}`,
      ),
      step(
        r`Como $\ln ${s} \neq 0$, se cancela y queda un cociente de enteros, que simplificas.`,
        Math.abs(eB) === 1 ? r`${fmt.num(v.n)}` : rawFrac === redFrac ? rawFrac : r`${rawFrac} = ${redFrac}`,
        { prompt: r`¿Cuál es el valor del logaritmo, simplificado?`, answer: ans.frac(v.n, v.d) },
      ),
    ],
  };
}

/** Fracción reducida n/d como objeto simple (d ≠ 0). */
function Frac2(n: number, d: number): { n: number; d: number } {
  const g = gcd(Math.abs(n), Math.abs(d)) || 1;
  const sgn = d < 0 ? -1 : 1;
  return { n: (sgn * n) / g, d: (sgn * d) / g };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cadena de logaritmos                                           */
/* -------------------------------------------------------------------------- */

function cadena(rng: Rng, level: Level): Problem {
  let s = 2, m = 1, n = 5;
  let mids: number[] = [3];
  for (let i = 0; i < 300; i++) {
    s = rng.pick([2, 3]);
    const capN = s === 2 ? 6 : 4;
    const capM = s === 2 ? 3 : 2;
    m = level === 1 ? 1 : rng.int(1, capM);
    n = rng.int(2, capN);
    if (n === m) continue;
    if (level >= 2 && m === 1 && rng.bool(0.5)) continue;
    const pool = [3, 5, 6, 7, 10, 11, 13].filter((b) => intPowerOf(b, s) === null);
    mids = level === 3 ? rng.pickN(pool, 2) : [rng.pick(pool)];
    break;
  }
  const a = s ** m;
  const c = s ** n;
  const v = Frac2(n, m);
  // Eslabones a → b → (d →) c, escritos como logaritmos.
  const nodes = [a, ...mids, c];
  const links: [number, number][] = [];
  for (let i = 0; i < nodes.length - 1; i++) links.push([nodes[i], nodes[i + 1]]); // log_{base}(arg): base = nodes[i], arg = nodes[i+1]
  const order = level === 3 ? rng.shuffle(links.map((_, i) => i)) : links.map((_, i) => i);
  const shownLinks = order.map((i) => links[i]);
  const exprTex = shownLinks.map(([b, x]) => logTex(b, x)).join(r` \cdot `);
  const exprEx = shownLinks.map(([b, x]) => logEx(b, x)).join('*');
  const fracs = shownLinks.map(([b, x]) => r`\frac{\ln ${x}}{\ln ${b}}`).join(r` \cdot `);

  return {
    variant: 'cadena',
    statement: r`Calcula el valor exacto de $${exprTex}$ sin calculadora. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(v.n, v.d),
    oracle: { kind: 'value', expr: exprEx },
    seconds: level === 3 ? 150 : 100,
    hints: [
      r`Escribe cada logaritmo como cociente de logaritmos naturales: $\log_b(a) = \frac{\ln a}{\ln b}$.`,
      r`Fíjate en qué se cancela: lo que está arriba en un factor aparece abajo en otro.`,
    ],
    solution: [
      step(r`Cambia cada factor a logaritmos naturales (argumento arriba, base abajo).`, r`${exprTex} = ${fracs}`),
      step(
        level === 3
          ? r`Los factores se pueden multiplicar en cualquier orden. Cada $\ln$ del numerador se cancela con el mismo $\ln$ del denominador de otro factor; al final solo quedan $\ln ${c}$ arriba y $\ln ${a}$ abajo.`
          : r`Cada $\ln ${mids[0]}$ aparece una vez arriba y una vez abajo, así que se cancela; solo sobreviven el $\ln$ del denominador de la base $${a}$ y el del numerador de $${c}$.`,
        r`= \frac{\ln ${c}}{\ln ${a}} = ${logTex(a, c)}`,
      ),
      step(
        r`Escribe $${c}$ y $${a}$ como potencias de $${s}$ y saca los exponentes: $\ln\left(${s}^{k}\right) = k\,\ln ${s}$.`,
        r`\frac{${lnPow(s, n)}}{${lnPow(s, m)}} = \frac{${kLn(s, n)}}{${kLn(s, m)}}`,
      ),
      step(
        r`Cancela $\ln ${s}$ y simplifica.`,
        m === 1 ? r`${fmt.num(v.n)}` : r`\frac{${n}}{${m}}` === fmt.frac(v.n, v.d) ? r`\frac{${n}}{${m}}` : r`\frac{${n}}{${m}} = ${fmt.frac(v.n, v.d)}`,
        { prompt: r`¿Cuánto vale $${logTex(a, c)}$?`, answer: ans.frac(v.n, v.d) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la fórmula                                           */
/* -------------------------------------------------------------------------- */

function reconocerFormula(rng: Rng, level: Level): Problem {
  const key = rng.pick([r`\ln`, r`\log`]);
  const keyName = key === r`\ln` ? 'logaritmo natural' : 'logaritmo común (base 10)';
  let a = 7, b = 3;
  let opts: string[] = [];
  let correct = '';
  let reversed = false;
  for (let i = 0; i < 200; i++) {
    b = rng.int(2, level === 1 ? 6 : 9);
    a = rng.int(2, level === 1 ? 12 : 30);
    if (a === b) continue;
    reversed = level === 3;
    const vals = reversed
      ? [ln(a) / ln(b), ln(b) / ln(a), ln(a) - ln(b), Math.log10(a / b)]
      : [ln(a) / ln(b), ln(b) / ln(a), ln(a) - ln(b), ln(a) / b];
    // Todos los distractores deben valer algo distinto de la respuesta correcta.
    if (vals.slice(1).some((d) => Math.abs(d - vals[0]) < 1e-6)) continue;
    if (reversed) {
      correct = logTex(b, a);
      opts = [logTex(b, a), logTex(a, b), r`\log_{10}\left(\frac{${a}}{${b}}\right)`, r`\ln ${a} - \ln ${b}`];
    } else {
      correct = r`\frac{${key} ${a}}{${key} ${b}}`;
      opts = [correct, r`\frac{${key} ${b}}{${key} ${a}}`, r`${key} ${a} - ${key} ${b}`, r`\frac{${key} ${a}}{${b}}`];
    }
    break;
  }
  const choices = opts.map((o) => `$${o}$`);

  if (reversed) {
    return {
      variant: 'reconocer-formula',
      statement: r`Sea $x = \dfrac{\ln ${a}}{\ln ${b}}$. ¿Cuál de estas expresiones es igual a $x$?`,
      answer: ans.choice(choices, 0),
      seconds: 45,
      hints: [r`En la fórmula de cambio de base, el argumento del logaritmo va en el numerador y la base va en el denominador.`],
      solution: [
        step(r`Recuerda la fórmula de cambio de base: el argumento va arriba y la base abajo.`, r`\log_b(a) = \frac{\ln a}{\ln b}`),
        step(
          r`En $x$, el número de arriba es $${a}$ y el de abajo es $${b}$: el argumento es $${a}$ y la base es $${b}$.`,
          r`x = ${logTex(b, a)}`,
        ),
        step(
          r`Las demás opciones no coinciden: $${logTex(a, b)}$ intercambia base y argumento (es el recíproco), y $\ln ${a} - \ln ${b}$ o $\log_{10}\left(\frac{${a}}{${b}}\right)$ son logaritmos de un cociente, no un cociente de logaritmos.`,
        ),
      ],
    };
  }

  return {
    variant: 'reconocer-formula',
    statement: r`Quieres calcular $${logTex(b, a)}$ con una calculadora que solo tiene la tecla de ${keyName}. ¿Cuál de estas expresiones debes calcular?`,
    answer: ans.choice(choices, 0),
    seconds: 40,
    hints: [r`Cambio de base: $\log_b(a) = \dfrac{\log_c a}{\log_c b}$. ¿Qué número va arriba: la base o el argumento?`],
    solution: [
      step(r`Aplica la fórmula de cambio de base con la tecla que tienes: arriba, el logaritmo del argumento; abajo, el logaritmo de la base.`, r`\log_b(a) = \frac{${key} a}{${key} b}`),
      step(
        r`Aquí el argumento es $${a}$ y la base es $${b}$.`,
        r`${logTex(b, a)} = ${correct}`,
      ),
      step(
        r`Descarta las demás: el cociente invertido calcula $${logTex(a, b)}$; la resta y el cociente con un número suelto no son logaritmos en base $${b}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const lnTxt = (v: number): string => dec(Math.log(v), 4);
const quo = (a: number, b: number): string => dec(Math.log(a) / Math.log(b), 4);

export default defineTopic({
  id: 'exponenciales/cambio-base',

  lesson: {
    intro: r`Tu calculadora solo trae dos teclas de logaritmo: $\log$ (base $10$) y $\ln$ (base $e$). La **fórmula de cambio de base** convierte un logaritmo en cualquier base en un cociente de dos logaritmos que sí puedes teclear. También sirve, sin calculadora, para comparar y simplificar logaritmos de bases distintas.`,

    visual: {
      text: r`Mira las tres curvas de la primera figura: son $\log_2 x$ (\azul{azul}), $\log_3 x$ (\rojo{roja}) y $\log_{10} x$ (\verde{verde}). Tienen la misma forma, solo que más o menos estiradas. Eso es el cambio de base: cada una es $\ln x$ dividido entre una constante, $\ln \azul{2}$, $\ln \rojo{3}$ o $\ln \verde{10}$.

$$\log_{\azul{b}}(a) = \frac{\ln a}{\ln \azul{b}}$$

La base \azul{b} va **abajo** y el argumento $a$ va **arriba**. En $x = 8$ puedes leer los tres valores a la vez. La tabla de la segunda figura muestra el cálculo completo en tres ejemplos.`,
      figures: [
        {
          figure: graph({
            x: [0, 12],
            y: [-2, 4],
            fns: [
              { expr: 'ln(x)/ln(2)', color: 'azul', label: r`\log_2 x` },
              { expr: 'ln(x)/ln(3)', color: 'rojo', label: r`\log_3 x` },
              { expr: 'ln(x)/ln(10)', color: 'verde', label: r`\log_{10} x` },
            ],
            vlines: [{ at: 8, color: 'gris', dashed: true }],
            points: [
              { x: 8, y: 3, color: 'azul', label: r`3` },
              { x: 8, y: Math.log(8) / Math.log(3), color: 'rojo', label: r`1.893` },
              { x: 8, y: Math.log(8) / Math.log(10), color: 'verde', label: r`0.903` },
            ],
            xLabel: 'x',
            alt: `Tres curvas logarítmicas que cruzan el eje x en uno: la azul de base dos, la roja de base tres y la verde de base diez. Una recta punteada en x igual a ocho marca los valores tres, uno punto ochocientos noventa y tres, y cero punto novecientos tres.`,
          }),
          caption: r`En $x = 8$: $\log_2 8 = \frac{\ln 8}{\ln 2} = 3$ (\azul{azul}), $\log_3 8 \approx 1.893$ (\rojo{roja}) y $\log_{10} 8 \approx 0.903$ (\verde{verde}). Cambiar de base solo reescala la curva.`,
        },
        {
          figure: table({
            headers: [r`Logaritmo`, r`$\ln$ del argumento`, r`$\ln$ de la base`, r`Cociente`],
            rows: [
              [r`$\log_2 10$`, `$${lnTxt(10)}$`, `$${lnTxt(2)}$`, `$${quo(10, 2)}$`],
              [r`$\log_3 20$`, `$${lnTxt(20)}$`, `$${lnTxt(3)}$`, `$${quo(20, 3)}$`],
              [r`$\log_5 7$`, `$${lnTxt(7)}$`, `$${lnTxt(5)}$`, `$${quo(7, 5)}$`],
            ],
            alt: `Tabla con tres logaritmos en distintas bases, el logaritmo natural de su argumento, el de su base y el cociente que da el resultado.`,
          }),
          caption: r`Primero el $\ln$ del argumento (arriba), luego el $\ln$ de la base (abajo); el cociente es el resultado.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que necesitas medir algo, pero tu regla solo trae centímetros y pulgadas. Si hace falta otra unidad, conviertes. Con los logaritmos pasa lo mismo: tu calculadora solo tiene logaritmo en base diez y logaritmo natural. ' +
        'Para calcular un logaritmo en otra base, por ejemplo logaritmo base dos de diez, lo conviertes. Escribes el logaritmo natural del número, arriba, dividido entre el logaritmo natural de la base, abajo. ' +
        'El número que está dentro del logaritmo va arriba. La base va abajo. Da igual si usas el natural o el común, siempre que uses el mismo en los dos. ' +
        'Tecleas, divides, y listo: el resultado es unas tres punto tres dos. Para saber si vas bien, piensa que dos al cubo es ocho y dos a la cuarta es dieciséis, así que el logaritmo base dos de diez debe estar entre tres y cuatro.',
      mnemonic: 'El argumento sube y la base baja: logaritmo del número entre logaritmo de la base.',
      selfTalk: '¿Cómo le explicarías a alguien, con tus palabras, qué número va arriba y cuál abajo al cambiar de base, y cómo comprobarías que tu resultado es razonable?',
    },

    reading: {
      text: r`**Fórmula de cambio de base.** Si $a > 0$, $b > 0$, $b \neq 1$ y $c > 0$, $c \neq 1$, entonces

$$\log_b(a) = \frac{\log_c(a)}{\log_c(b)}.$$

Las elecciones usuales son $c = e$ (logaritmo natural) o $c = 10$ (logaritmo común), porque están en la calculadora.

**Justificación.** Sea $y = \log_b(a)$. Por definición $b^{y} = a$. Al aplicar $\log_c$ en ambos lados y usar la ley de la potencia, $y\,\log_c(b) = \log_c(a)$. Como $b \neq 1$, $\log_c(b) \neq 0$ y se puede dividir.

**Procedimiento.**

1. Verifica que la base sea positiva y distinta de $1$, y que el argumento sea positivo.
2. Escribe el logaritmo del argumento en el numerador y el logaritmo de la base en el denominador, con la misma base $c$ en ambos.
3. Calcula y divide; redondea solo al final.

**Notas.**

- El resultado no depende de la base $c$ elegida.
- Si $a \neq 1$ y $b \neq 1$: $\log_b(a) = \dfrac{1}{\log_a(b)}$.
- Cadena: $\log_a(b)\cdot\log_b(c) = \log_a(c)$.
- Si base y argumento son potencias de un mismo número, el resultado es un cociente de exponentes.`,
      terms: [
        { term: 'Cambio de base', def: r`Igualdad $\log_b(a) = \frac{\log_c(a)}{\log_c(b)}$ que expresa un logaritmo en cualquier base mediante logaritmos de otra base.` },
        { term: 'Logaritmo natural', def: r`Logaritmo de base $e \approx 2.71828$; se escribe $\ln$.` },
        { term: 'Logaritmo común', def: r`Logaritmo de base $10$; se escribe $\log$ sin subíndice.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $b$ (la base) y $n$ (el argumento). Antes de cada cambio, **predice** el valor de $\log_b(n)$ y compruébalo en las lecturas. Haz tres cosas: 1) fija $b = 2$ y encuentra un valor de $n$ para el que $\log_2 n$ sea un entero; 2) elige $b = 5$ y $n = 12$ y compara la lectura con $\ln n \div \ln b$ y con $\log n \div \log b$; 3) cambia $b$ sin tocar $n$ y observa cómo se estira la curva. ¿Qué pasa con los dos cocientes cuando cambias de base?`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: 2, max: 10, step: 1, value: 2 },
          { name: 'n', label: 'n', min: 1, max: 20, step: 1, value: 8 },
        ],
        graph: graph({
          x: [0, 22],
          y: [-3, 6],
          fns: [{ expr: 'ln(x)/ln(b)', color: 'azul' }],
          vlines: [{ at: 'n', color: 'gris', dashed: true }],
          points: [{ x: 'n', y: 'ln(n)/ln(b)', color: 'rojo' }],
          alt: `Curva azul y igual a logaritmo de x en base b, con un punto rojo en x igual a n que marca el valor de logaritmo base b de n.`,
        }),
        readouts: [
          { label: r`$\log_b(n)$ = $\ln n \div \ln b$`, expr: 'ln(n)/ln(b)', decimals: 4 },
          { label: r`$\log n \div \log b$ (base 10)`, expr: 'log(n)/log(b)', decimals: 4 },
          { label: r`$\ln n$`, expr: 'ln(n)', decimals: 4 },
          { label: r`$\ln b$`, expr: 'ln(b)', decimals: 4 },
        ],
        prompt: r`El punto \rojo{rojo} está en $(n, \log_b n)$. Cambia $b$ y observa que los dos cocientes de las lecturas siempre coinciden.`,
      },
    },

    formulas: [
      r`\log_b(a) = \frac{\ln a}{\ln b} = \frac{\log a}{\log b}`,
      r`\log_b(a) = \frac{1}{\log_a(b)}`,
      r`\log_a(b)\cdot\log_b(c) = \log_a(c)`,
    ],

    mistakes: [
      {
        wrong: r`$\log_3(11) = \dfrac{\ln 3}{\ln 11}$`,
        right: r`$\log_3(11) = \dfrac{\ln 11}{\ln 3}$`,
        why: r`Se invirtió el cociente. El argumento (el número dentro del logaritmo) va arriba y la base va abajo. Un truco: $\log_3(11)$ es mayor que $1$, así que el cociente también debe ser mayor que $1$.`,
      },
      {
        wrong: r`$\dfrac{\ln 11}{\ln 3} = \ln\left(\dfrac{11}{3}\right)$`,
        right: r`$\dfrac{\ln 11}{\ln 3} \neq \ln\left(\dfrac{11}{3}\right)$`,
        why: r`El cociente de dos logaritmos no es el logaritmo de un cociente. La ley del cociente dice $\ln 11 - \ln 3 = \ln\left(\frac{11}{3}\right)$, que es una **resta**.`,
      },
      {
        wrong: r`$\ln 11 \approx 2.4$ y $\ln 3 \approx 1.1$, así que $\log_3(11) \approx 2.18$`,
        right: r`$\dfrac{2.397895}{1.098612} \approx 2.183$`,
        why: r`Redondear los logaritmos a pocos decimales antes de dividir acumula error. Guarda varios decimales (o usa la memoria de la calculadora) y redondea solo el resultado final.`,
      },
    ],

    realWorld: r`Las preguntas «¿cuántas veces hay que duplicar?» o «¿cuánto tarda una inversión en triplicarse?» piden logaritmos en bases como $2$ o $3$, que la calculadora no tiene; en computación, $\log_2 N$ da el número de bits necesarios para distinguir $N$ opciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencias':
        return potencias(rng, level);
      case 'cadena':
        return cadena(rng, level);
      case 'reconocer-formula':
        return reconocerFormula(rng, level);
      default:
        return decimal(rng, level);
    }
  },
});
