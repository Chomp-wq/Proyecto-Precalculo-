/**
 * Sumas geométricas finitas e infinitas: S_n = a₁(1 − rⁿ)/(1 − r), S = a₁/(1 − r) si |r| < 1,
 * y su aplicación a los decimales periódicos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['finita', 'infinita', 'decimal-periodico', 'convergencia'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Base de una potencia en LaTeX: negativos y fracciones entre paréntesis. */
const bs = (f: Frac): string => (f.isInt() ? fmt.paren(f) : r`\left(${fmt.num(f)}\right)`);

/** Lista de términos separados por comas: `3, 6, 12, \ldots`. */
const listTex = (terms: Frac[]): string => `${terms.map((t) => fmt.num(t)).join(', ')}, \\ldots`;

/** Serie escrita con signos: `12 - 8 + \frac{16}{3} + \cdots`. */
function seriesTex(terms: Frac[]): string {
  let s = fmt.num(terms[0]);
  for (let i = 1; i < terms.length; i++) {
    const t = terms[i];
    s += ` ${t.sign() < 0 ? '-' : '+'} ${fmt.num(t.abs())}`;
  }
  return `${s} + \\cdots`;
}

type Flavor = 'k-1' | 'k0' | 'k1';

/** Notación sigma de c·rᵏ (con exponente k − 1, k o k). */
function sigmaTex(c: Frac, rr: Frac, flavor: Flavor, end: number | 'inf'): string {
  const start = flavor === 'k0' ? 0 : 1;
  const exponent = flavor === 'k-1' ? 'k - 1' : 'k';
  const top = end === 'inf' ? r`\infty` : String(end);
  return r`\sum_{k=${start}}^{${top}} ${bs(c)} \cdot ${bs(rr)}^{${exponent}}`;
}

/** Primer término, razón y número de términos de la suma en sigma. */
function sigmaData(c: Frac, rr: Frac, flavor: Flavor, end: number): { a1: Frac; N: number } {
  if (flavor === 'k1') return { a1: c.mul(rr), N: end };
  if (flavor === 'k0') return { a1: c, N: end + 1 };
  return { a1: c, N: end };
}

/** Texto que muestra cómo se obtiene el primer término a partir de la notación sigma. */
function firstTermTex(c: Frac, rr: Frac, flavor: Flavor, a1: Frac): string {
  if (flavor === 'k1') return r`a_1 = ${bs(c)} \cdot ${bs(rr)} = ${fmt.num(a1)}`;
  return r`a_1 = ${bs(c)} \cdot ${bs(rr)}^{0} = ${fmt.num(a1)}`;
}

/** Razón como cociente de dos términos (sin dividir entre 1). */
function ratioTex(t1: Frac, t0: Frac, rr: Frac): string {
  return t0.equals(F(1)) ? r`r = ${fmt.num(rr)}` : r`r = \frac{${fmt.num(t1)}}{${fmt.num(t0)}} = ${fmt.num(rr)}`;
}

/** Suma explícita de los N primeros términos (sintaxis del motor), para el oráculo. */
function explicitSum(a1: Frac, rr: Frac, N: number): string {
  return Array.from({ length: N }, (_, i) => `${ex.paren(a1)}*${ex.paren(rr)}^${i}`).join(' + ');
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma finita                                                    */
/* -------------------------------------------------------------------------- */

function finita(rng: Rng, level: Level): Problem {
  let rr = F(2);
  let n = 5;
  let c = 1;
  let format: 'lista' | Flavor = 'lista';
  if (level === 1) {
    const rn = rng.pick([2, 3]);
    rr = F(rn);
    n = rn === 2 ? rng.int(4, 7) : rng.int(4, 5);
    c = rng.int(1, 5);
  } else if (level === 2) {
    const rn = rng.pick([2, 3, 4, 5, -2, -3]);
    rr = F(rn);
    const cap: Record<number, number> = { 2: 9, 3: 7, 4: 6, 5: 5 };
    n = rng.int(4, cap[Math.abs(rn)]);
    format = rng.bool() ? 'lista' : 'k-1';
    c = format === 'lista' ? rng.intNZ(-6, 6) : rng.intNZ(-6, 6, [1, -1]);
  } else {
    rr = rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(2, 3), F(-2, 3), F(3, 2), F(-3, 2)]);
    n = rr.d === 3 ? rng.int(4, 5) : rng.int(4, 6);
    format = rng.pick<Flavor>(['k-1', 'k0', 'k1']);
    c = rng.intNZ(-6, 6, [1, -1]);
  }

  const cF = F(c);
  let a1 = cF;
  let N = n;
  let statement: string;
  let identify;
  if (format === 'lista') {
    const terms = [cF, cF.mul(rr), cF.mul(rr).mul(rr)];
    statement = r`Calcula la suma de los primeros $${n}$ términos de la sucesión geométrica $${listTex(terms)}$${rr.isInt() ? '' : r` Escribe la respuesta como entero o como fracción simplificada.`}`;
    identify = [
      step(
        r`Identifica el primer término y la razón: cada término se obtiene dividiendo entre el anterior. Se piden los primeros $${n}$ términos, así que el número de términos es $n = ${n}$.`,
        r`a_1 = ${fmt.num(terms[0])}, \qquad ${ratioTex(terms[1], terms[0], rr)}`,
        { prompt: r`¿Cuál es la razón común $r$?`, answer: ans.frac(rr) },
      ),
    ];
  } else {
    const d = sigmaData(cF, rr, format, n);
    a1 = d.a1;
    N = d.N;
    const start = format === 'k0' ? 0 : 1;
    statement = r`Calcula $${sigmaTex(cF, rr, format, n)}$.${rr.isInt() ? '' : r` Escribe la respuesta como entero o como fracción simplificada.`}`;
    identify = [
      step(
        r`Lee la suma: el primer término se obtiene con $k = ${start}$ y la razón es la base de la potencia.`,
        `${firstTermTex(cF, rr, format, a1)}, \\qquad r = ${fmt.num(rr)}`,
        { prompt: r`¿Cuánto vale el primer término $a_1$?`, answer: ans.frac(a1) },
      ),
      step(
        r`Cuenta los términos: $k$ toma todos los valores enteros de $${start}$ a $${n}$, es decir, $${n} - ${start} + 1$ valores.`,
        r`n = ${N}`,
        { prompt: r`¿Cuántos términos tiene la suma?`, answer: ans.num(N) },
      ),
    ];
  }

  const rN = rr.pow(N);
  const one = F(1);
  const S = a1.mul(one.sub(rN)).div(one.sub(rr));

  return {
    variant: 'finita',
    statement,
    answer: ans.frac(S),
    oracle: { kind: 'value', expr: explicitSum(a1, rr, N) },
    seconds: level === 1 ? 60 : level === 2 ? 100 : 150,
    calc: level >= 2,
    hints: [
      r`Necesitas tres datos: el primer término $a_1$, la razón $r$ y el número de términos $n$.`,
      r`Usa $S_n = a_1\,\dfrac{1 - r^{n}}{1 - r}$ y calcula la potencia $r^{n}$ antes de restar.`,
    ],
    solution: [
      ...identify,
      step(
        r`Como $r \neq 1$, la suma de los primeros $n$ términos es $S_n = a_1\,\dfrac{1 - r^{n}}{1 - r}$. Sustituye los datos.`,
        r`S_{${N}} = \frac{${fmt.paren(a1)}\left(1 - ${bs(rr)}^{${N}}\right)}{1 - ${bs(rr)}}`,
      ),
      step(
        r`Calcula primero la potencia de la razón.`,
        r`${bs(rr)}^{${N}} = ${fmt.num(rN)}`,
        { prompt: r`¿Cuánto vale $r^{${N}}$?`, answer: ans.frac(rN) },
      ),
      step(
        r`Resta en el numerador y en el denominador, multiplica y simplifica.`,
        r`S_{${N}} = \frac{${fmt.paren(a1)} \cdot ${bs(one.sub(rN))}}{${fmt.num(one.sub(rr))}} = ${fmt.num(S)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: serie infinita convergente                                     */
/* -------------------------------------------------------------------------- */

const RATIOS_2 = [F(1, 2), F(1, 3), F(2, 3), F(3, 4), F(-1, 2), F(-1, 3), F(-2, 3), F(-3, 4), F(2, 5), F(-2, 5), F(3, 5), F(-3, 5)];
const RATIOS_3 = [...RATIOS_2, F(4, 5), F(-4, 5), F(5, 6), F(-5, 6)];

function infinita(rng: Rng, level: Level): Problem {
  let rr = F(1, 2);
  let a1 = F(4);
  let format: 'lista' | Flavor = 'lista';
  let c = F(1);
  if (level === 1) {
    const q = rng.pick([2, 3, 4]);
    rr = F(1, q);
    a1 = F(q * q * rng.int(1, 3));
  } else if (level === 2) {
    rr = rng.pick(RATIOS_2);
    a1 = F(rr.d * rr.d * rng.int(1, 3) * rng.sign());
  } else {
    rr = rng.pick(RATIOS_3);
    format = rng.pick<Flavor>(['k-1', 'k0', 'k1']);
    c = F(rng.intNZ(-9, 9, [1, -1]));
    a1 = format === 'k1' ? c.mul(rr) : c;
  }
  const one = F(1);
  const den = one.sub(rr);
  const S = a1.div(den);

  let statement: string;
  let identify;
  if (format === 'lista') {
    const terms = [a1, a1.mul(rr), a1.mul(rr).mul(rr)];
    statement = r`Calcula la suma de la serie geométrica infinita $${seriesTex(terms)}$. Escribe la respuesta como entero o como fracción simplificada.`;
    identify = [
      step(
        r`Halla la razón dividiendo un término entre el anterior.`,
        r`${ratioTex(terms[1], terms[0], rr)}, \qquad a_1 = ${fmt.num(a1)}`,
        { prompt: r`¿Cuál es la razón común $r$?`, answer: ans.frac(rr) },
      ),
    ];
  } else {
    const start = format === 'k0' ? 0 : 1;
    statement = r`Calcula $${sigmaTex(c, rr, format, 'inf')}$. Escribe la respuesta como entero o como fracción simplificada.`;
    identify = [
      step(
        r`Lee la serie: el primer término se obtiene con $k = ${start}$ y la razón es la base de la potencia.`,
        `${firstTermTex(c, rr, format, a1)}, \\qquad r = ${fmt.num(rr)}`,
        { prompt: r`¿Cuánto vale el primer término $a_1$?`, answer: ans.frac(a1) },
      ),
    ];
  }

  return {
    variant: 'infinita',
    statement,
    answer: ans.frac(S),
    oracle: { kind: 'value', expr: `${ex.paren(a1)}*(1-${ex.paren(rr)}^200)/(1-${ex.paren(rr)})` },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`Una serie geométrica infinita tiene suma solo si $|r| < 1$; comprueba que se cumple con la razón que halles.`,
      r`Con $|r| < 1$, la suma es $S = \dfrac{a_1}{1 - r}$. Calcula primero $1 - r$.`,
    ],
    solution: [
      ...identify,
      step(
        r`La serie infinita tiene suma solo si $|r| < 1$. Aquí $|r| = ${fmt.num(rr.abs())} < 1$, así que converge.`,
        r`|r| = ${fmt.num(rr.abs())} < 1`,
      ),
      step(
        r`Calcula el denominador de la fórmula.`,
        r`1 - r = 1 - ${bs(rr)} = ${fmt.num(den)}`,
        { prompt: r`¿Cuánto vale $1 - r$?`, answer: ans.frac(den) },
      ),
      step(
        r`Aplica $S = \dfrac{a_1}{1 - r}$ y simplifica.`,
        r`S = \frac{${fmt.num(a1)}}{${fmt.num(den)}} = ${fmt.num(S)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: decimales periódicos                                           */
/* -------------------------------------------------------------------------- */

const pad = (n: number, k: number): string => String(n).padStart(k, '0');

function decimalPeriodico(rng: Rng, level: Level): Problem {
  type Kind = 'simple' | 'prefijo' | 'entero';
  let kind: Kind = 'simple';
  let k = 1;
  let block = 1;
  let prefix = 0;
  let whole = 0;
  if (level === 1) {
    k = 1;
    block = rng.int(1, 8);
  } else if (level === 2) {
    k = 2;
    block = rng.int(1, 98);
  } else {
    kind = rng.pick<Kind>(['prefijo', 'entero']);
    if (kind === 'prefijo') {
      k = rng.int(1, 2);
      prefix = rng.int(1, 9);
      block = k === 1 ? rng.int(1, 8) : rng.int(1, 98);
    } else {
      k = rng.int(2, 3);
      whole = rng.int(1, 5);
      block = rng.int(1, 10 ** k - 2);
    }
  }
  const blockStr = pad(block, k);
  const base = 10 ** k;
  const B = F(block, base - 1); // 0.\overline{bloque}
  let x = B;
  if (kind === 'prefijo') x = F(prefix, 10).add(B.div(10));
  if (kind === 'entero') x = B.add(whole);

  const dec =
    kind === 'prefijo'
      ? r`0.${prefix}\overline{${blockStr}}`
      : kind === 'entero'
        ? r`${whole}.\overline{${blockStr}}`
        : r`0.\overline{${blockStr}}`;
  const pureDec = r`0.\overline{${blockStr}}`;
  const terms = (k === 3 ? [0, 1] : [0, 1, 2]).map((i) => `0.${'0'.repeat(k * i)}${blockStr}`).join(' + ');
  const aRaw = r`\frac{${block}}{${base}}`;
  const rRaw = r`\frac{1}{${base}}`;
  const decimals = (kind === 'prefijo' ? String(prefix) : '') + blockStr.repeat(Math.ceil(16 / k));
  const oracleExpr = `${kind === 'entero' ? whole : 0}.${decimals}`;

  const pre =
    kind === 'prefijo'
      ? [
          step(
            r`Separa la parte que no se repite. Lo que sigue al primer decimal es $0.\overline{${blockStr}}$ corrido un lugar, es decir, dividido entre $10$.`,
            r`${dec} = \frac{${prefix}}{10} + \frac{1}{10} \cdot ${pureDec}`,
          ),
        ]
      : kind === 'entero'
        ? [
            step(
              r`Separa la parte entera: el decimal es $${whole}$ más la parte periódica.`,
              r`${dec} = ${whole} + ${pureDec}`,
            ),
          ]
        : [];

  const combine =
    kind === 'prefijo'
      ? [
          step(
            r`Sustituye el valor de la parte periódica y suma las fracciones.`,
            r`${dec} = \frac{${prefix}}{10} + \frac{1}{10} \cdot ${fmt.num(B)} = ${fmt.num(x)}`,
          ),
        ]
      : kind === 'entero'
        ? [
            step(
              r`Suma la parte entera a la fracción que obtuviste.`,
              r`${dec} = ${whole} + ${fmt.num(B)} = ${fmt.num(x)}`,
            ),
          ]
        : [];

  return {
    variant: 'decimal-periodico',
    statement: r`Escribe el decimal periódico $${dec}$ como una fracción simplificada, interpretándolo como una serie geométrica infinita.`,
    answer: ans.frac(x),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 150,
    hints: [
      r`Escribe la parte que se repite como suma de términos: cada repetición vale ${k === 1 ? '$10$' : `$${base}$`} veces menos que la anterior.`,
      r`Con $a_1$ y $r$ en fracciones, aplica $S = \dfrac{a_1}{1 - r}$. Multiplica numerador y denominador por $${base}$ para quitar las fracciones internas.`,
    ],
    solution: [
      ...pre,
      step(
        r`Escribe la parte periódica $${pureDec}$ como una suma infinita: cada repetición del bloque está ${k === 1 ? 'un lugar' : `${k} lugares`} más a la derecha, así que se multiplica por $${rRaw}$.`,
        r`${pureDec} = ${terms} + \cdots`,
        { prompt: r`¿Cuál es la razón común de la serie geométrica que forma $${pureDec}$?`, answer: ans.frac(1, base) },
      ),
      step(
        r`Identifica el primer término y la razón. Como $|r| < 1$, la serie tiene suma.`,
        r`a_1 = ${aRaw}, \qquad r = ${rRaw}`,
      ),
      step(
        r`Calcula $1 - r$.`,
        r`1 - r = 1 - ${rRaw} = \frac{${base - 1}}{${base}}`,
        { prompt: r`¿Cuánto vale $1 - r$? Escríbelo como fracción.`, answer: ans.frac(base - 1, base) },
      ),
      step(
        r`Aplica $S = \dfrac{a_1}{1 - r}$. Al dividir fracciones con el mismo denominador, quedan los numeradores.`,
        r`${pureDec} = \frac{${aRaw}}{\frac{${base - 1}}{${base}}} = \frac{${block}}{${base - 1}} = ${fmt.frac(block, base - 1)}`,
      ),
      ...combine,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿converge? (reconocer y justificar)                            */
/* -------------------------------------------------------------------------- */

const DIVERGENT_2 = [F(2), F(3), F(-2), F(-3), F(3, 2), F(-3, 2), F(5, 4), F(-4, 3), F(5, 3), F(-5, 2)];
const DIVERGENT_3 = [...DIVERGENT_2, F(1), F(-1)];

function convergencia(rng: Rng, level: Level): Problem {
  const converges = rng.bool();
  let rr = F(1, 2);
  let format: 'lista' | Flavor = 'lista';
  let c = F(1);
  if (level === 1) {
    rr = converges ? rng.pick([F(1, 2), F(1, 3), F(1, 4), F(-1, 2)]) : rng.pick([F(2), F(3), F(4), F(-2)]);
  } else if (level === 2) {
    rr = converges ? rng.pick(RATIOS_2) : rng.pick(DIVERGENT_2);
  } else {
    rr = converges ? rng.pick(RATIOS_3) : rng.pick(DIVERGENT_3);
    format = rng.pick<Flavor>(['k-1', 'k0', 'k1']);
  }
  let a1: Frac;
  if (format === 'lista') {
    a1 = F(rr.d * rr.d * rng.int(1, 3) * (level === 1 ? 1 : rng.sign()));
    if (level === 1) a1 = F(rng.int(1, 6) * rr.d * rr.d);
  } else {
    c = F(rng.intNZ(-9, 9, [1, -1]));
    a1 = format === 'k1' ? c.mul(rr) : c;
  }
  const one = F(1);
  const S = rr.abs().cmp(1) < 0 ? a1.div(one.sub(rr)) : null;

  let statement: string;
  if (format === 'lista') {
    const terms = [a1, a1.mul(rr), a1.mul(rr).mul(rr)];
    statement = r`¿Qué ocurre con la serie geométrica infinita $${seriesTex(terms)}$?`;
  } else {
    statement = r`¿Qué ocurre con la serie geométrica infinita $${sigmaTex(c, rr, format, 'inf')}$?`;
  }

  // Distractores: errores típicos al aplicar (o no) la fórmula.
  const wrongVals: Frac[] = [];
  const cand: (Frac | null)[] = converges
    ? [a1.div(one.add(rr)), a1.mul(one.sub(rr)), rr.isZero() ? null : a1.div(rr), a1.mul(rr).div(one.sub(rr)), a1.mul(2)]
    : [rr.equals(1) ? null : a1.div(one.sub(rr)), rr.equals(1) ? null : a1.div(rr.sub(1)), F(0), a1, a1.mul(2)];
  for (const v of cand) {
    if (v === null) continue;
    if (S !== null && v.equals(S)) continue;
    if (wrongVals.some((w) => w.equals(v))) continue;
    wrongVals.push(v);
  }
  const need = converges ? 2 : 3;
  const txtConv = (v: Frac): string => r`Converge, y su suma es $${fmt.num(v)}$`;
  const diverge = r`Diverge: no tiene suma`;
  const options = converges
    ? [txtConv(S as Frac), ...wrongVals.slice(0, need).map(txtConv), diverge]
    : [diverge, ...wrongVals.slice(0, need).map(txtConv)];

  const ratioStep = step(
    r`Halla la razón de la serie: es el número por el que se multiplica cada término para obtener el siguiente.`,
    format === 'lista'
      ? ratioTex(a1.mul(rr), a1, rr)
      : r`r = ${fmt.num(rr)}`,
    { prompt: r`¿Cuál es la razón común $r$?`, answer: ans.frac(rr) },
  );

  return {
    variant: 'convergencia',
    statement,
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 45 : 75,
    hints: [
      r`Halla la razón $r$ y compara su valor absoluto con $1$.`,
      r`Si $|r| < 1$ la serie converge a $\dfrac{a_1}{1 - r}$; si $|r| \geq 1$, los términos no se hacen pequeños y no hay suma.`,
    ],
    solution: converges
      ? [
          ratioStep,
          step(
            r`Una serie geométrica infinita converge cuando $|r| < 1$. Aquí $|r| = ${fmt.num(rr.abs())} < 1$.`,
            r`|r| = ${fmt.num(rr.abs())} < 1`,
          ),
          step(
            r`Como converge, su suma es $\dfrac{a_1}{1 - r}$ con $a_1 = ${fmt.num(a1)}$.`,
            r`S = \frac{${fmt.num(a1)}}{1 - ${bs(rr)}} = ${fmt.num(S as Frac)}`,
          ),
        ]
      : [
          ratioStep,
          step(
            r`Una serie geométrica infinita converge solo cuando $|r| < 1$. Aquí $|r| = ${fmt.num(rr.abs())} \geq 1$, así que no se cumple.`,
            r`|r| = ${fmt.num(rr.abs())} \geq 1`,
          ),
          step(
            rr.equals(1) || rr.equals(-1)
              ? r`Los términos ni siquiera se acercan a $0$ (valen siempre $\pm ${fmt.num(a1.abs())}$), así que las sumas parciales no se estabilizan: la serie **diverge**. La fórmula $\frac{a_1}{1 - r}$ no se puede aplicar.`
              : r`Los términos crecen en tamaño en lugar de acercarse a $0$, así que las sumas parciales no se estabilizan: la serie **diverge**. La fórmula $\frac{a_1}{1 - r}$ no se puede aplicar.`,
          ),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/series-geometricas',

  lesson: {
    intro: r`Una **serie geométrica** suma los términos de una sucesión en la que cada término es el anterior multiplicado por una misma **razón** $r$. Hay una fórmula para sumar los primeros $n$ términos sin escribirlos todos, y cuando $|r| < 1$ incluso la suma de infinitos términos se estabiliza en un valor fijo. Eso permite, por ejemplo, convertir un decimal periódico en una fracción.`,

    visual: {
      text: r`En la primera figura, los puntos son las sumas parciales $S_n$ de dos series que empiezan en $1$. Los \azul{puntos azules} tienen razón $r = \frac{1}{2}$: suben y se acercan cada vez más a la recta punteada \rojo{$S = 2$}. Los \verde{puntos verdes} tienen razón $r = -\frac{1}{2}$: saltan arriba y abajo, pero cada salto es menor y se acercan a $\frac{2}{3}$. En ambos casos $|r| < 1$ y la suma infinita existe:

$$S = \frac{\azul{a_1}}{1 - \rojo{r}}$$

La tabla muestra el mismo fenómeno con números: el término \azul{$a_n$} se hace casi $0$ y la suma parcial \verde{$S_n$} se pega a $2$. Para sumar solo $n$ términos usa $S_n = \azul{a_1}\,\dfrac{1 - \rojo{r}^{n}}{1 - \rojo{r}}$.`,
      figures: [
        {
          figure: graph({
            x: [0, 9],
            y: [0, 2.4],
            points: [
              ...Array.from({ length: 8 }, (_, i) => ({ x: i + 1, y: 2 * (1 - 0.5 ** (i + 1)), color: 'azul' as const })),
              ...Array.from({ length: 8 }, (_, i) => ({ x: i + 1, y: (1 - (-0.5) ** (i + 1)) / 1.5, color: 'verde' as const })),
            ],
            hlines: [
              { at: 2, color: 'rojo', dashed: true, label: r`S = 2` },
              { at: 2 / 3, color: 'rojo', dashed: true, label: r`S = \frac{2}{3}` },
            ],
            xLabel: r`n`,
            yLabel: r`S_n`,
            alt: `Dos grupos de puntos que representan sumas parciales. Los azules suben con rapidez decreciente y se acercan a la recta punteada de altura dos. Los verdes alternan arriba y abajo con saltos cada vez menores y se acercan a la recta punteada de altura dos tercios.`,
          }),
          caption: r`Sumas parciales con $a_1 = 1$: \azul{$r = \frac{1}{2}$} tiende a $2$ y \verde{$r = -\frac{1}{2}$} tiende a $\frac{2}{3}$.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`$a_n$`, r`$S_n$`],
            rows: [
              [r`$1$`, r`$\azul{1}$`, r`$\verde{1}$`],
              [r`$2$`, r`$\azul{\frac{1}{2}}$`, r`$\verde{\frac{3}{2}}$`],
              [r`$3$`, r`$\azul{\frac{1}{4}}$`, r`$\verde{\frac{7}{4}}$`],
              [r`$4$`, r`$\azul{\frac{1}{8}}$`, r`$\verde{\frac{15}{8}}$`],
              [r`$5$`, r`$\azul{\frac{1}{16}}$`, r`$\verde{\frac{31}{16}}$`],
              [r`$n$ muy grande`, r`$\azul{\approx 0}$`, r`$\verde{\approx 2}$`],
            ],
            alt: `Tabla con n, el término a sub n y la suma parcial S sub n para la serie uno, un medio, un cuarto, etcétera. Los términos se acercan a cero y las sumas parciales se acercan a dos.`,
          }),
          caption: r`Con $a_1 = 1$ y $r = \frac{1}{2}$: cada $S_n$ queda a $a_n$ de distancia de $2$ (por ejemplo, $2 - \frac{15}{8} = \frac{1}{8}$).`,
        },
      ],
    },

    auditory: {
      script:
        'Una serie geométrica es una suma en la que cada término se obtiene multiplicando el anterior por el mismo número, que llamamos la razón. ' +
        'Para sumar los primeros términos no hace falta escribirlos todos. Tomas el primer término, lo multiplicas por uno menos la razón elevada al número de términos, y todo eso lo divides entre uno menos la razón. Eso sí: la razón no puede ser uno, porque entonces dividirías entre cero. ' +
        'Ahora imagina que sigues sumando para siempre. Si la razón, sin importar su signo, es más pequeña que uno en tamaño, cada término es menor que el anterior y las sumas se van acercando a un valor fijo. Ese valor es el primer término dividido entre uno menos la razón. ' +
        'Si la razón es uno, o más grande que uno en tamaño, los términos no se encogen y la suma no se estabiliza: la serie no tiene suma. ' +
        'Por eso el decimal cero punto tres, tres, tres, que nunca termina, es una serie geométrica que vale exactamente un tercio.',
      mnemonic: 'Primero, uno menos la razón a la potencia, entre uno menos la razón. Infinita: solo si la razón cabe entre menos uno y uno.',
      selfTalk: '¿Por qué una suma de infinitos números puede dar un resultado finito cuando la razón es un medio, pero no cuando es dos?',
    },

    reading: {
      text: r`**Definición.** Una sucesión es geométrica si $a_{n+1} = r\,a_n$ para todo $n$, con razón $r \neq 0$. Su término general es $a_n = a_1 r^{n-1}$. La suma de sus primeros $n$ términos, $S_n = a_1 + a_1 r + \cdots + a_1 r^{n-1}$, es una **serie geométrica finita**.

**Suma finita.** Si $r \neq 1$,

$$S_n = a_1\,\frac{1 - r^{n}}{1 - r}.$$

Si $r = 1$, todos los términos son iguales y $S_n = n\,a_1$.

**Suma infinita.** La serie $a_1 + a_1 r + a_1 r^2 + \cdots$ converge si y solo si $|r| < 1$, y en ese caso

$$S = \sum_{k=0}^{\infty} a_1 r^{k} = \frac{a_1}{1 - r}.$$

Si $|r| \geq 1$ (con $a_1 \neq 0$) la serie diverge: no tiene suma.

**Procedimiento.**

1. Identifica $a_1$ (el primer término de la suma, no el coeficiente que aparece en la notación sigma) y $r$.
2. En una suma finita, cuenta los términos: de $k = s$ a $k = e$ hay $e - s + 1$.
3. En una suma infinita, comprueba primero que $|r| < 1$.
4. Sustituye en la fórmula y simplifica.

**Notas.**

- Un decimal periódico es una serie geométrica: $0.\overline{27} = \frac{27}{100} + \frac{27}{10000} + \cdots = \frac{27/100}{1 - 1/100} = \frac{27}{99} = \frac{3}{11}$.
- Una razón negativa hace que las sumas parciales alternen alrededor del valor límite.`,
      terms: [
        { term: 'Razón común', def: r`Cociente $r = \frac{a_{n+1}}{a_n}$ entre dos términos consecutivos de una sucesión geométrica.` },
        { term: 'Suma parcial', def: r`Suma de los primeros $n$ términos de una serie: $S_n = a_1 + a_2 + \cdots + a_n$.` },
        { term: 'Serie convergente', def: r`Serie cuyas sumas parciales se acercan a un número fijo $S$, llamado su suma.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: los puntos son las sumas parciales $S_n$ de la serie con primer término $a$ y razón $r$, y la recta punteada es $\frac{a}{1 - r}$. **Predice** antes de mover cada deslizador. 1) Pon $a = 2$ y busca la razón $r$ para que la suma infinita sea exactamente $4$. 2) Con $a = 1$, lleva $r$ hacia $0.9$: ¿qué pasa con la rapidez con que los puntos llegan a la recta? 3) Pon $r$ negativo y describe cómo se mueven los puntos. 4) Fíjate en la suma $S_{12}$ y en la suma infinita: ¿cuándo casi coinciden y cuándo no?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 2, step: 1, value: 1 },
          { name: 'k', label: 'r', min: -0.9, max: 0.9, step: 0.1, value: 0.5 },
        ],
        graph: graph({
          x: [0, 13],
          y: [-1, 21],
          points: Array.from({ length: 12 }, (_, i) => ({
            x: i + 1,
            y: `a*(1-k^${i + 1})/(1-k)`,
            color: 'azul' as const,
          })),
          hlines: [{ at: 'a/(1-k)', color: 'rojo', dashed: true, label: r`S` }],
          xLabel: r`n`,
          yLabel: r`S_n`,
          alt: `Doce puntos azules que son las sumas parciales de una serie geométrica y una recta punteada roja a la altura de la suma infinita.`,
        }),
        readouts: [
          { label: r`Suma infinita $\frac{a}{1 - r}$`, expr: 'a/(1-k)', decimals: 2 },
          { label: r`Suma parcial $S_{12}$`, expr: 'a*(1-k^12)/(1-k)', decimals: 2 },
        ],
        prompt: r`El deslizador \azul{$r$} es la razón. Observa cómo los puntos \azul{azules} se acercan a la recta \rojo{roja}.`,
      },
    },

    formulas: [
      r`a_n = a_1 r^{n-1}`,
      r`S_n = a_1\,\frac{1 - r^{n}}{1 - r} \quad (r \neq 1)`,
      r`S = \frac{a_1}{1 - r} \quad (|r| < 1)`,
    ],

    mistakes: [
      {
        wrong: r`$\displaystyle\sum_{k=1}^{5} 3 \cdot 2^{k}$ con $a_1 = 3$`,
        right: r`$a_1 = 3 \cdot 2^{1} = 6$`,
        why: r`El primer término se obtiene sustituyendo el primer valor de $k$, no tomando el coeficiente. Con $k = 1$ ya hay un factor $2$. Escribe siempre $a_1$ evaluando.`,
      },
      {
        wrong: r`$1 + 2 + 4 + 8 + \cdots = \dfrac{1}{1 - 2} = -1$`,
        right: r`La serie diverge: no tiene suma.`,
        why: r`La fórmula $\frac{a_1}{1 - r}$ solo vale si $|r| < 1$. Con $r = 2$ los términos crecen y la suma no se estabiliza. Comprueba la razón antes de aplicar la fórmula.`,
      },
      {
        wrong: r`$\displaystyle\sum_{k=0}^{4} 5 \cdot 3^{k}$ tiene $4$ términos`,
        right: r`Tiene $5$ términos ($k = 0, 1, 2, 3, 4$).`,
        why: r`De $k = s$ a $k = e$ hay $e - s + 1$ términos; si el índice empieza en $0$, hay uno más que el número de arriba.`,
      },
    ],

    realWorld: r`Las series geométricas sirven para calcular el valor de una serie de pagos con interés, el recorrido total de una pelota que rebota (cada rebote es una fracción del anterior) y para convertir decimales periódicos en fracciones exactas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'infinita':
        return infinita(rng, level);
      case 'decimal-periodico':
        return decimalPeriodico(rng, level);
      case 'convergencia':
        return convergencia(rng, level);
      default:
        return finita(rng, level);
    }
  },
});
