/**
 * Escalas logarítmicas: pH, magnitud de Richter y decibeles.
 * pH = −log[H⁺] · M = log(I/I₀) · β = 10·log(I/I₀), con I₀ = 10⁻¹² W/m².
 */
import { defineTopic, r, ans, step, fmt, graph, table } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { dec } from './_exponenciales-b';

const VARIANTS = ['ph', 'richter', 'decibeles', 'razon-intensidades'] as const;
type Variant = (typeof VARIANTS)[number];

const log10 = Math.log10;

/** `a × 10^{-n}` en LaTeX. */
const sciNeg = (a: number, n: number): string => r`${a} \times 10^{-${n}}`;

/** `10^{k}` sin exponente 1 explícito. */
const p10 = (k: number | string): string => (String(k) === '1' ? '10' : r`10^{${k}}`);

/** Clasifica un pH en palabras. */
const phWord = (v: number): string => (v < 7 ? 'ácida' : v > 7 ? 'básica' : 'neutra');

/* -------------------------------------------------------------------------- */
/*  Variante 1: pH                                                             */
/* -------------------------------------------------------------------------- */

function ph(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const n = rng.int(1, 12);
    return {
      variant: 'ph',
      statement: r`En una disolución, la concentración de iones de hidrógeno es $[\mathrm{H}^{+}] = 10^{-${n}}\ \text{mol/L}$. Usa $\text{pH} = -\log[\mathrm{H}^{+}]$ para hallar su pH.`,
      answer: ans.num(n),
      oracle: { kind: 'value', expr: `-log(10^(-${n}))` },
      seconds: 40,
      hints: [
        r`Sustituye $[\mathrm{H}^{+}]$ y recuerda que $\log 10^{k} = k$.`,
        r`Cuidado con el signo: el pH lleva un signo menos delante del logaritmo.`,
      ],
      solution: [
        step(r`Sustituye la concentración en la definición de pH.`, r`\text{pH} = -\log\left(10^{-${n}}\right)`),
        step(
          r`El logaritmo de base $10$ de $10^{k}$ es $k$, así que $\log\left(10^{-${n}}\right) = -${n}$.`,
          r`\text{pH} = -(-${n}) = ${n}`,
          { prompt: r`¿Cuánto vale $\log\left(10^{-${n}}\right)$?`, answer: ans.num(-n) },
        ),
        step(r`El pH vale $${n}$: la disolución es ${phWord(n)}${n === 7 ? '' : n < 7 ? ' (pH menor que $7$)' : ' (pH mayor que $7$)'}.`),
      ],
    };
  }

  if (level === 2) {
    const a = rng.int(2, 9);
    const n = rng.int(2, 11);
    const l = log10(a);
    const v = n - l;
    return {
      variant: 'ph',
      statement: r`Un jugo tiene $[\mathrm{H}^{+}] = ${sciNeg(a, n)}\ \text{mol/L}$. Calcula su pH y redondea a dos decimales.`,
      answer: ans.rounded(v, 2),
      oracle: { kind: 'value', expr: `-log(${a}*10^(-${n}))` },
      calc: true,
      seconds: 90,
      hints: [
        r`Separa el logaritmo del producto: $\log(a\cdot 10^{-n}) = \log a + \log 10^{-n}$.`,
        r`Usa la calculadora solo para $\log ${a}$; la parte de la potencia de $10$ sale sin calculadora.`,
      ],
      solution: [
        step(r`Sustituye en la definición de pH.`, r`\text{pH} = -\log\left(${sciNeg(a, n)}\right)`),
        step(
          r`Separa con la ley del producto. El logaritmo de $10^{-${n}}$ es $-${n}$.`,
          r`\text{pH} = -\log ${a} - \left(-${n}\right) = ${n} - \log ${a}`,
          { prompt: r`¿Cuánto vale $\log\left(10^{-${n}}\right)$?`, answer: ans.num(-n) },
        ),
        step(
          r`Con la calculadora, $\log ${a} \approx ${dec(l, 4)}$. Resta y redondea a dos decimales.`,
          r`\text{pH} \approx ${n} - ${dec(l, 4)} \approx ${dec(v, 2)}`,
        ),
        step(r`Como el pH es ${v < 7 ? 'menor' : 'mayor'} que $7$, la disolución es ${phWord(v)}.`),
      ],
    };
  }

  // Nivel 3: de pH a [H+] = a × 10^{-n}, con 1 ≤ a < 10
  const n = rng.int(2, 8);
  const t = rng.int(1, 9); // décimas
  const p = n - t / 10; // pH con un decimal
  const pTxt = dec(p, 1);
  const a = 10 ** (t / 10);
  return {
    variant: 'ph',
    statement: r`Una bebida tiene $\text{pH} = ${pTxt}$. Su concentración se escribe $[\mathrm{H}^{+}] = a \times 10^{-n}\ \text{mol/L}$ con $1 \le a < 10$ y $n$ entero. Halla $a$ y redondea a dos decimales.`,
    answer: ans.rounded(a, 2),
    oracle: { kind: 'roots', lhs: `-log(a*10^(-${n}))`, rhs: `${pTxt}`, var: 'a' },
    calc: true,
    seconds: 150,
    hints: [
      r`De $\text{pH} = -\log[\mathrm{H}^{+}]$ despeja la concentración: $[\mathrm{H}^{+}] = 10^{-\text{pH}}$.`,
      r`Escribe el exponente $-${pTxt}$ como $(\text{algo entre } 0 \text{ y } 1) - n$ para separar $10^{-n}$.`,
    ],
    solution: [
      step(r`Pasa a forma exponencial: $-\log[\mathrm{H}^{+}] = ${pTxt}$ equivale a $\log[\mathrm{H}^{+}] = -${pTxt}$.`, r`[\mathrm{H}^{+}] = 10^{-${pTxt}}`),
      step(
        r`Para que $a$ quede entre $1$ y $10$, descompón el exponente usando el entero $n = ${n}$: $-${pTxt} = ${dec(t / 10, 1)} - ${n}$.`,
        r`[\mathrm{H}^{+}] = 10^{${dec(t / 10, 1)}} \cdot 10^{-${n}}`,
        { prompt: r`¿Cuánto vale $n$?`, answer: ans.num(n) },
      ),
      step(
        r`Con la calculadora, $a = 10^{${dec(t / 10, 1)}}$. Redondea a dos decimales.`,
        r`a \approx ${dec(a, 4)} \approx ${dec(a, 2)}`,
      ),
      step(r`Comprobación: $-\log\left(${dec(a, 2)} \times 10^{-${n}}\right) \approx ${n} - ${dec(log10(a), 2)} \approx ${pTxt}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: Richter                                                        */
/* -------------------------------------------------------------------------- */

function richter(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const m = rng.int(2, 8);
    return {
      variant: 'richter',
      statement: r`La magnitud de un sismo es $M = \log\dfrac{I}{I_0}$, donde $I$ es la intensidad medida e $I_0$ una intensidad de referencia. Un sismo tiene $I = 10^{${m}}\, I_0$. ¿Cuál es su magnitud?`,
      answer: ans.num(m),
      oracle: { kind: 'value', expr: `log(10^${m})` },
      seconds: 40,
      hints: [r`Calcula primero el cociente $\dfrac{I}{I_0}$.`, r`$\log 10^{k} = k$.`],
      solution: [
        step(r`Calcula el cociente de intensidades.`, r`\frac{I}{I_0} = 10^{${m}}`),
        step(r`Sustituye en la fórmula; el logaritmo de base $10$ de $10^{${m}}$ es $${m}$.`, r`M = \log 10^{${m}} = ${m}`),
      ],
    };
  }

  if (level === 2) {
    const a = rng.int(2, 9);
    const n = rng.int(3, 8);
    const l = log10(a);
    const v = n + l;
    return {
      variant: 'richter',
      statement: r`La magnitud de un sismo es $M = \log\dfrac{I}{I_0}$. Un sismo tiene una intensidad $I = ${a} \times 10^{${n}}\, I_0$. Calcula su magnitud y redondea a un decimal.`,
      answer: ans.rounded(v, 1),
      oracle: { kind: 'value', expr: `log(${a}*10^${n})` },
      calc: true,
      seconds: 80,
      hints: [r`Sustituye $\dfrac{I}{I_0} = ${a} \times 10^{${n}}$ y separa el logaritmo del producto.`, r`$\log 10^{${n}} = ${n}$ sin calculadora; usa la calculadora para $\log ${a}$.`],
      solution: [
        step(r`Calcula el cociente y sustitúyelo en la fórmula.`, r`M = \log\left(${a} \times 10^{${n}}\right)`),
        step(
          r`Separa con la ley del producto.`,
          r`M = \log ${a} + \log 10^{${n}} = \log ${a} + ${n}`,
          { prompt: r`¿Cuánto vale $\log 10^{${n}}$?`, answer: ans.num(n) },
        ),
        step(r`Con la calculadora, $\log ${a} \approx ${dec(l, 4)}$. Suma y redondea a un decimal.`, r`M \approx ${dec(l, 4)} + ${n} \approx ${dec(v, 1)}`),
      ],
    };
  }

  // Nivel 3: comparar dos sismos
  const m2 = rng.int(30, 65) / 10;
  const d = rng.pick([1, 1.5, 2, 2.5, 3]);
  const m1 = Math.round((m2 + d) * 10) / 10;
  const ratio = 10 ** d;
  const integer = Number.isInteger(d);
  const dTxt = fmt.num(d);
  return {
    variant: 'richter',
    statement: r`Con $M = \log\dfrac{I}{I_0}$, un sismo tuvo magnitud $${dec(m1, 1)}$ y otro, $${dec(m2, 1)}$. ¿Cuántas veces mayor fue la intensidad del primero que la del segundo? ${integer ? 'Escribe un número entero.' : 'Redondea a un decimal.'}`,
    answer: integer ? ans.num(ratio) : ans.rounded(ratio, 1),
    oracle: { kind: 'value', expr: `10^(${dec(m1, 1)}-${dec(m2, 1)})` },
    calc: !integer,
    seconds: 120,
    hints: [
      r`Resta las dos magnitudes: $M_1 - M_2 = \log\dfrac{I_1}{I_0} - \log\dfrac{I_2}{I_0}$, y usa la ley del cociente.`,
      r`Te queda $\log\dfrac{I_1}{I_2}$ igualado a la diferencia de magnitudes; pasa a forma exponencial.`,
    ],
    solution: [
      step(
        r`Resta las magnitudes. Con la ley del cociente, $I_0$ se cancela.`,
        r`M_1 - M_2 = \log\frac{I_1}{I_0} - \log\frac{I_2}{I_0} = \log\frac{I_1}{I_2}`,
      ),
      step(
        r`Calcula la diferencia de magnitudes.`,
        r`\log\frac{I_1}{I_2} = ${dec(m1, 1)} - ${dec(m2, 1)} = ${dTxt}`,
        { prompt: r`¿Cuánto vale $M_1 - M_2$?`, answer: ans.num(d) },
      ),
      step(
        r`Pasa a forma exponencial: $\log A = k$ equivale a $A = 10^{k}$.`,
        integer ? r`\frac{I_1}{I_2} = ${ratio === 10 ? '' : `${p10(dTxt)} = `}${ratio}` : r`\frac{I_1}{I_2} = 10^{${dTxt}} \approx ${dec(ratio, 1)}`,
      ),
      step(r`El primer sismo fue ${integer ? '' : 'aproximadamente '}$${integer ? ratio : dec(ratio, 1)}$ veces más intenso que el segundo.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: decibeles                                                      */
/* -------------------------------------------------------------------------- */

function decibeles(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const n = rng.int(2, 11);
    const v = 10 * (12 - n);
    return {
      variant: 'decibeles',
      statement: r`El nivel de intensidad de un sonido es $\beta = 10\log\dfrac{I}{I_0}$ decibeles (dB), con $I_0 = 10^{-12}\ \text{W/m}^2$. Un sonido tiene $I = 10^{-${n}}\ \text{W/m}^2$. ¿Cuál es su nivel en decibeles?`,
      answer: ans.num(v, { unit: 'dB' }),
      oracle: { kind: 'value', expr: `10*log(10^(-${n})/10^(-12))` },
      seconds: 70,
      hints: [r`Primero calcula el cociente $\dfrac{I}{I_0}$ con las leyes de los exponentes.`, r`Si el cociente es $10^{k}$, entonces $\log 10^{k} = k$.`],
      solution: [
        step(
          r`Calcula el cociente de intensidades: al dividir potencias de $10$ se restan los exponentes.`,
          r`\frac{I}{I_0} = \frac{10^{-${n}}}{10^{-12}} = ${p10(12 - n)}`,
          { prompt: r`¿Cuál es el exponente de $10$ en el cociente?`, answer: ans.num(12 - n) },
        ),
        step(r`Sustituye en la fórmula y evalúa el logaritmo.`, r`\beta = 10\log ${p10(12 - n)} = 10 \cdot ${12 - n} = ${v}`),
        step(r`El nivel es de $${v}$ dB.`),
      ],
    };
  }

  if (level === 2) {
    const a = rng.int(2, 9);
    const n = rng.int(3, 10);
    const l = log10(a);
    const v = 10 * (l + 12 - n);
    return {
      variant: 'decibeles',
      statement: r`Con $\beta = 10\log\dfrac{I}{I_0}$ y $I_0 = 10^{-12}\ \text{W/m}^2$, calcula el nivel en decibeles de un sonido de intensidad $I = ${sciNeg(a, n)}\ \text{W/m}^2$. Redondea a un decimal.`,
      answer: ans.rounded(v, 1, { unit: 'dB' }),
      oracle: { kind: 'value', expr: `10*log(${a}*10^(-${n})/10^(-12))` },
      calc: true,
      seconds: 100,
      hints: [r`Escribe $\dfrac{I}{I_0} = ${a} \times 10^{${12 - n}}$ antes de tomar el logaritmo.`, r`Separa $\log\left(${a} \times 10^{${12 - n}}\right) = \log ${a} + ${12 - n}$ y multiplica todo por $10$.`],
      solution: [
        step(
          r`Calcula el cociente $\dfrac{I}{I_0}$.`,
          r`\frac{I}{I_0} = \frac{${sciNeg(a, n)}}{10^{-12}} = ${a} \times 10^{${12 - n}}`,
          { prompt: r`¿Cuál es el exponente de $10$ en el cociente?`, answer: ans.num(12 - n) },
        ),
        step(r`Sustituye y separa con la ley del producto.`, r`\beta = 10\left(\log ${a} + ${12 - n}\right)`),
        step(
          r`Con la calculadora, $\log ${a} \approx ${dec(l, 4)}$. Calcula y redondea a un decimal.`,
          r`\beta \approx 10\left(${dec(l, 4)} + ${12 - n}\right) \approx ${dec(v, 1)}\ \text{dB}`,
        ),
      ],
    };
  }

  // Nivel 3: cuántos dB sube el nivel al multiplicar la intensidad por k
  const k = rng.pick([2, 3, 4, 5, 6, 8]);
  const v = 10 * log10(k);
  const esMaquina = rng.bool();
  const tail = esMaquina
    ? k === 2
      ? 'se enciende otra máquina idéntica (la intensidad total se duplica)'
      : `se encienden más máquinas idénticas hasta tener ${k} funcionando (la intensidad total se multiplica por ${k})`
    : `se conectan altavoces idénticos hasta tener ${k}, todos al mismo volumen (la intensidad total se multiplica por ${k})`;
  const inicio = esMaquina ? 'En un taller funciona una máquina' : 'Un altavoz emite un sonido';
  return {
    variant: 'decibeles',
    statement: r`${inicio}. Luego ${tail}. Usando $\beta = 10\log\dfrac{I}{I_0}$, ¿cuántos decibeles aumenta el nivel de sonido? Redondea a dos decimales.`,
    answer: ans.rounded(v, 2, { unit: 'dB' }),
    oracle: { kind: 'value', expr: `10*log(${k})` },
    calc: true,
    seconds: 110,
    hints: [
      r`Llama $I$ a la intensidad inicial; la final es $${k}I$. Resta los dos niveles.`,
      r`$\beta_2 - \beta_1 = 10\left(\log\dfrac{${k}I}{I_0} - \log\dfrac{I}{I_0}\right)$; usa la ley del cociente.`,
    ],
    solution: [
      step(
        r`Resta el nivel final menos el inicial. Con la ley del cociente, $I$ e $I_0$ se cancelan y solo queda el factor $${k}$.`,
        r`\beta_2 - \beta_1 = 10\log\frac{${k}I}{I_0} - 10\log\frac{I}{I_0} = 10\log ${k}`,
      ),
      step(
        r`Calcula $\log ${k}$ con la calculadora.`,
        r`\log ${k} \approx ${dec(log10(k), 4)}`,
        { prompt: r`¿Cuánto vale $\log ${k}$? (cuatro decimales)`, answer: ans.rounded(log10(k), 4) },
      ),
      step(
        r`Multiplica por $10$ y redondea a dos decimales.`,
        r`\beta_2 - \beta_1 \approx 10 \cdot ${dec(log10(k), 4)} \approx ${dec(v, 2)}\ \text{dB}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: razón de intensidades a partir de niveles en dB                */
/* -------------------------------------------------------------------------- */

const SONIDOS: [string, number][] = [
  ['un susurro', 30],
  ['una biblioteca', 40],
  ['una conversación normal', 60],
  ['una aspiradora', 70],
  ['tráfico intenso', 80],
  ['una licuadora', 90],
  ['un concierto de rock', 110],
  ['el despegue de un avión cercano', 120],
];

function razonIntensidades(rng: Rng, level: Level): Problem {
  let b1 = 60;
  let b2 = 30;
  let n1 = 'una conversación normal';
  let n2 = 'un susurro';
  let named = false;
  if (level === 1) {
    named = true;
    for (let i = 0; i < 200; i++) {
      const [s1, s2] = rng.pickN(SONIDOS, 2);
      if (s1[1] === s2[1]) continue;
      const hi = s1[1] > s2[1] ? s1 : s2;
      const lo = s1[1] > s2[1] ? s2 : s1;
      if (hi[1] - lo[1] > 60) continue;
      [n1, b1] = hi;
      [n2, b2] = lo;
      break;
    }
  } else {
    b2 = rng.int(2, 9) * 5 + 10; // 20 a 55
    const dd = level === 2 ? rng.pick([5, 15, 25, 35, 45]) : rng.int(6, 38);
    b1 = b2 + dd;
  }
  const d = b1 - b2;
  const e = d / 10;
  const ratio = 10 ** e;
  const integer = Number.isInteger(e);
  const subj1 = named ? n1 : `un sonido A de $${b1}$ dB`;
  const subj2 = named ? n2 : `un sonido B de $${b2}$ dB`;
  return {
    variant: 'razon-intensidades',
    statement: r`Con $\beta = 10\log\dfrac{I}{I_0}$, ${named ? `${n1} y ${n2} producen niveles de $${b1}$ dB y $${b2}$ dB` : `se comparan ${subj1} y ${subj2}`}. ¿Cuántas veces mayor es la intensidad ${named ? 'del primero' : 'de A'} que la ${named ? 'del segundo' : 'de B'}? ${integer ? 'Escribe un número entero.' : 'Redondea a un decimal.'}`,
    answer: integer ? ans.num(ratio) : ans.rounded(ratio, 1),
    oracle: { kind: 'value', expr: `10^((${b1}-${b2})/10)` },
    calc: !integer,
    seconds: 110,
    hints: [
      r`Resta los niveles: $\beta_1 - \beta_2 = 10\left(\log\dfrac{I_1}{I_0} - \log\dfrac{I_2}{I_0}\right)$. Así $I_0$ desaparece.`,
      r`Despeja $\log\dfrac{I_1}{I_2}$ y pasa a forma exponencial con base $10$.`,
    ],
    solution: [
      step(
        r`Resta los niveles y usa la ley del cociente: $I_0$ se cancela.`,
        r`\beta_1 - \beta_2 = 10\log\frac{I_1}{I_0} - 10\log\frac{I_2}{I_0} = 10\log\frac{I_1}{I_2}`,
      ),
      step(
        r`Sustituye la diferencia de niveles y despeja el logaritmo.`,
        r`${b1} - ${b2} = 10\log\frac{I_1}{I_2} \quad\Longrightarrow\quad \log\frac{I_1}{I_2} = ${fmt.num(e)}`,
        { prompt: r`¿Cuánto vale $\log\dfrac{I_1}{I_2}$?`, answer: ans.num(e) },
      ),
      step(
        r`Pasa a forma exponencial.`,
        integer ? r`\frac{I_1}{I_2} = ${ratio === 10 ? '' : `${p10(fmt.num(e))} = `}${ratio}` : r`\frac{I_1}{I_2} = 10^{${fmt.num(e)}} \approx ${dec(ratio, 1)}`,
      ),
      step(r`La intensidad del primer sonido es ${integer ? '' : 'aproximadamente '}$${integer ? ratio : dec(ratio, 1)}$ veces la del segundo.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/escalas-logaritmicas',

  lesson: {
    intro: r`Algunas cantidades abarcan rangos enormes: un sonido fuerte puede tener billones de veces la intensidad de uno apenas audible. Una **escala logarítmica** las comprime: en lugar de la cantidad, se informa su logaritmo. Así, **sumar $1$ a la escala equivale a multiplicar la cantidad por $10$**. Con esa idea funcionan el pH (acidez), la escala de Richter (sismos) y los decibeles (sonido).`,

    visual: {
      text: r`La curva \azul{azul} es $y = \log x$. Mira los puntos \rojo{rojos}: para pasar de $x = 1$ a $10$, a $100$ y a $1000$, la cantidad se multiplica por $10$ cada vez, pero la altura solo sube \rojo{$1$} cada vez ($0, 1, 2, 3$). Eso es lo que hace una escala logarítmica: convierte **multiplicar** en **sumar**.

$$\azul{y} = \log \rojo{x} \qquad\Longrightarrow\qquad \log 10^{\rojo{k}} = \azul{k}$$

La tabla resume las tres escalas del tema; en todas aparece el mismo logaritmo de base $10$.`,
      figures: [
        {
          figure: graph({
            x: [-80, 1100],
            y: [-1, 4],
            fns: [{ expr: 'log(x)', color: 'azul', domain: [0.4, 1100] }],
            points: [
              { x: 1, y: 0, color: 'rojo', label: r`(1,\,0)` },
              { x: 10, y: 1, color: 'rojo', label: r`(10,\,1)` },
              { x: 100, y: 2, color: 'rojo', label: r`(100,\,2)` },
              { x: 1000, y: 3, color: 'rojo', label: r`(1000,\,3)` },
            ],
            alt: `Curva azul del logaritmo base diez que sube cada vez más despacio. Cuatro puntos rojos marcan que en x igual a uno la altura es cero, en diez es uno, en cien es dos y en mil es tres.`,
          }),
          caption: r`Cada vez que $x$ se multiplica por $10$, la altura sube $1$.`,
        },
        {
          figure: table({
            headers: [r`Escala`, r`Fórmula`, r`Qué significa subir $1$ en la escala`],
            rows: [
              [r`pH`, r`$\text{pH} = -\log[\mathrm{H}^{+}]$`, r`La concentración de $\mathrm{H}^{+}$ se divide entre $10$ (menos ácido).`],
              [r`Richter`, r`$M = \log\dfrac{I}{I_0}$`, r`La intensidad se multiplica por $10$.`],
              [r`Decibeles`, r`$\beta = 10\log\dfrac{I}{I_0}$`, r`Subir $10$ dB multiplica la intensidad por $10$.`],
            ],
            alt: `Tabla con tres escalas logarítmicas: pH, Richter y decibeles, su fórmula y el efecto de subir una unidad en cada escala.`,
          }),
          caption: r`El pH lleva un signo menos: a más acidez, menor pH.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que tienes que comparar el ruido de un susurro con el de un avión despegando. El avión tiene miles de millones de veces más intensidad. Con números tan distintos, es incómodo trabajar. Por eso se usan escalas logarítmicas: en vez de la cantidad, se reporta su logaritmo, que cuenta cuántas veces se multiplicó por diez. ' +
        'La clave es esta: subir un punto en la escala significa multiplicar la cantidad por diez. Subir dos puntos significa multiplicar por cien. ' +
        'En la escala de Richter, la magnitud es el logaritmo de la intensidad dividida entre una intensidad de referencia. Un sismo de magnitud siete es diez veces más intenso que uno de magnitud seis. ' +
        'En el pe hache, se usa el logaritmo de la concentración de iones de hidrógeno, pero con signo negativo. Por eso, a más ácido, menor pe hache. ' +
        'En los decibeles, se multiplica el logaritmo por diez. Entonces, diez decibeles más equivale a diez veces más intensidad. ' +
        'Para comparar dos mediciones, resta las escalas y pasa a forma exponencial.',
      mnemonic: 'Un punto más en la escala, diez veces más cantidad; en decibeles, diez puntos más, diez veces más.',
      selfTalk: 'Explica con tus palabras por qué un sismo de magnitud siete no es solo un poco más fuerte que uno de magnitud seis.',
    },

    reading: {
      text: r`**Definición.** Una *escala logarítmica* asigna a una cantidad positiva $Q$ el valor $\log\dfrac{Q}{Q_0}$ (o un múltiplo suyo), donde $Q_0$ es una cantidad de referencia. El logaritmo es de base $10$.

**Las tres escalas.**

1. **pH** (acidez): $\text{pH} = -\log[\mathrm{H}^{+}]$, con $[\mathrm{H}^{+}]$ en mol/L. Una disolución es ácida si $\text{pH} < 7$, neutra si $\text{pH} = 7$ y básica si $\text{pH} > 7$.
2. **Magnitud de un sismo**: $M = \log\dfrac{I}{I_0}$, donde $I$ es la intensidad medida por el sismógrafo e $I_0$ una intensidad de referencia.
3. **Nivel de intensidad sonora**: $\beta = 10\log\dfrac{I}{I_0}$ decibeles (dB), con $I_0 = 10^{-12}\ \text{W/m}^2$ (umbral de audición).

**Procedimiento.**

1. Si te dan la cantidad, **sustituye** en la fórmula y evalúa el logaritmo (separa $\log(a\cdot 10^{n}) = \log a + n$).
2. Si te dan la escala y quieres la cantidad, **pasa a forma exponencial**: $\log A = k \iff A = 10^{k}$.
3. Para **comparar** dos valores, resta las escalas: $\log\dfrac{I_1}{I_0} - \log\dfrac{I_2}{I_0} = \log\dfrac{I_1}{I_2}$, así $\dfrac{I_1}{I_2} = 10^{\,M_1 - M_2}$ (en decibeles, $10^{(\beta_1 - \beta_2)/10}$).

**Notas.**

- Una diferencia de $1$ en pH o magnitud corresponde a un factor $10$; una diferencia de $10$ dB, también a un factor $10$.
- Si la intensidad se multiplica por $k$, el nivel en decibeles aumenta $10\log k$ (con $k = 2$, unos $3.01$ dB).
- La magnitud de Richter compara intensidades medidas; la *energía* liberada crece aproximadamente $31.6$ veces por cada unidad de magnitud.`,
      terms: [
        { term: 'Escala logarítmica', def: r`Escala que informa el logaritmo de una cantidad; sumar una unidad equivale a multiplicar la cantidad por un factor fijo.` },
        { term: 'Decibel (dB)', def: r`Unidad del nivel de intensidad sonora: $\beta = 10\log\dfrac{I}{I_0}$.` },
        { term: 'pH', def: r`Medida de acidez: $-\log[\mathrm{H}^{+}]$.` },
      ],
    },

    kinesthetic: {
      activity: r`Antes de mover nada, **predice**: si la magnitud de un sismo sube de $a$ a $b$, ¿cuántas veces aumenta la intensidad? Usa los deslizadores $a$ y $b$ (dos magnitudes) para colocar los puntos \rojo{rojo} y \morado{morado} sobre la curva $I/I_0 = 10^{M}$. 1) Pon $a = 2$ y $b = 3$ y lee la lectura «veces mayor». 2) Sube $b$ a $3.5$ y luego a $4$: observa cómo la intensidad se dispara aunque la magnitud sube poco. 3) Deja $b - a = 1$ y cambia $a$: ¿el factor cambia? 4) Prueba $b - a = 0.5$. Anota cuál es la regla que descubriste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 0.5, value: 3 },
        ],
        graph: graph({
          // Margen a la izquierda del eje para que quepan las cinco cifras de 10000.
          x: [-0.9, 5],
          y: [-1000, 11000],
          fns: [{ expr: '10^x', color: 'azul' }],
          points: [
            { x: 'a', y: '10^a', color: 'rojo' },
            { x: 'b', y: '10^b', color: 'morado' },
          ],
          vlines: [
            { at: 'a', color: 'rojo', dashed: true },
            { at: 'b', color: 'morado', dashed: true },
          ],
          // Rótulo corto: «magnitud M» tapaba los números del eje x en 360 px.
          xLabel: r`M`,
          yLabel: r`I / I_0`,
          alt: `Curva azul exponencial que representa la intensidad relativa en función de la magnitud. Dos puntos, uno rojo y otro morado, se mueven sobre la curva según las dos magnitudes elegidas.`,
        }),
        readouts: [
          { label: r`Diferencia de magnitud $b - a$`, expr: 'b - a', decimals: 1 },
          { label: r`Veces mayor $= 10^{\,b - a}$`, expr: '10^(b - a)', decimals: 2 },
        ],
        prompt: r`El punto \morado{morado} (magnitud $b$) y el punto \rojo{rojo} (magnitud $a$) están sobre $I/I_0 = 10^{M}$. Observa que el cociente de sus alturas es $10^{\,b-a}$: solo depende de la diferencia $b - a$.`,
      },
    },

    formulas: [
      r`\text{pH} = -\log[\mathrm{H}^{+}]`,
      r`M = \log\frac{I}{I_0}`,
      r`\beta = 10\log\frac{I}{I_0}, \quad I_0 = 10^{-12}\ \text{W/m}^2`,
      r`M_1 - M_2 = \log\frac{I_1}{I_2} \;\Rightarrow\; \frac{I_1}{I_2} = 10^{\,M_1 - M_2}`,
    ],

    mistakes: [
      {
        wrong: r`$[\mathrm{H}^{+}] = 10^{-3} \Rightarrow \text{pH} = \log 10^{-3} = -3$`,
        right: r`$\text{pH} = -\log 10^{-3} = -(-3) = 3$`,
        why: r`El pH lleva un signo menos delante del logaritmo; por eso el pH de una disolución común es positivo. Escribe siempre la fórmula completa antes de sustituir.`,
      },
      {
        wrong: r`«Un sismo de magnitud $7$ es $\frac{7}{6}$ veces más intenso que uno de magnitud $6$.»`,
        right: r`$\dfrac{I_1}{I_2} = 10^{7 - 6} = 10$ veces más intenso`,
        why: r`La escala es logarítmica: no se dividen las magnitudes, se **restan** y se usa la diferencia como exponente de $10$.`,
      },
      {
        wrong: r`«Si la intensidad se duplica, el nivel en dB se duplica (de $60$ a $120$ dB).»`,
        right: r`Al duplicar $I$, el nivel sube $10\log 2 \approx 3.01$ dB: de $60$ a unos $63$ dB`,
        why: r`El nivel es proporcional al **logaritmo** de la intensidad, no a la intensidad. Multiplicar $I$ por $k$ **suma** $10\log k$ dB.`,
      },
    ],

    realWorld: r`Los geólogos comparan sismos con la escala de Richter, los químicos miden la acidez con el pH y los ingenieros acústicos regulan el ruido en decibeles: en las tres, una diferencia pequeña en el número oculta un cambio enorme en la cantidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'richter':
        return richter(rng, level);
      case 'decibeles':
        return decibeles(rng, level);
      case 'razon-intensidades':
        return razonIntensidades(rng, level);
      default:
        return ph(rng, level);
    }
  },
});
