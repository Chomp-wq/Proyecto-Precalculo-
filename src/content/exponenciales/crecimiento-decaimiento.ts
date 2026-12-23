/**
 * Modelos de crecimiento y decaimiento: población P0·e^(kt), vida media A0·(1/2)^(t/h)
 * y ley de enfriamiento de Newton T = Ts + (T0 − Ts)·e^(−kt).
 */
import { defineTopic, r, ans, step, fmt, graph, table, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { dec, thou } from './_exponenciales-b';

const VARIANTS = ['poblacion', 'vida-media', 'newton', 'plantear-modelo'] as const;
type Variant = (typeof VARIANTS)[number];

const ln = Math.log;

/** Valor entre `lo` y `hi` en pasos de `step`. */
function stepped(rng: Rng, lo: number, hi: number, st: number): number {
  const n = Math.round((hi - lo) / st);
  return roundTo(lo + st * rng.int(0, n), 6);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: población P(t) = P0 e^{kt}                                      */
/* -------------------------------------------------------------------------- */

interface PopCtx {
  who: string;
  noun: string;
  /** «Cuántas» o «Cuántos», según el género de `noun`. */
  qn: string;
  unit: string;
  p0: [number, number, number];
  k: [number, number, number];
}

const POP: PopCtx[] = [
  { who: 'Un cultivo de bacterias', noun: 'bacterias', qn: 'Cuántas', unit: 'horas', p0: [200, 2000, 100], k: [0.1, 0.4, 0.05] },
  { who: 'La población de un pueblo', noun: 'habitantes', qn: 'Cuántos', unit: 'años', p0: [10000, 90000, 5000], k: [0.01, 0.05, 0.005] },
  { who: 'Una población de peces en un lago', noun: 'peces', qn: 'Cuántos', unit: 'meses', p0: [500, 5000, 250], k: [0.03, 0.12, 0.01] },
  { who: 'Una colonia de levaduras', noun: 'células', qn: 'Cuántas', unit: 'horas', p0: [1000, 9000, 500], k: [0.1, 0.35, 0.05] },
];

function poblacion(rng: Rng, level: Level): Problem {
  const c = rng.pick(POP);
  const P0 = stepped(rng, c.p0[0], c.p0[1], c.p0[2]);
  const k = stepped(rng, c.k[0], c.k[1], c.k[2]);
  const P0t = thou(P0);

  if (level === 1) {
    // Valor de P(t)
    let t = 5;
    for (let i = 0; i < 100; i++) {
      t = rng.int(2, 12);
      if (k * t >= 0.5 && k * t <= 2.5 && Math.abs(roundTo(k * t, 6) - 1) > 1e-9) break;
    }
    const kt = roundTo(k * t, 6);
    const E = Math.exp(kt);
    const P = P0 * E;
    return {
      variant: 'poblacion',
      statement: r`${c.who} crece según el modelo $P(t) = ${P0t}\,e^{${fmt.num(k)}t}$, donde $t$ se mide en ${c.unit}. ¿${c.qn} ${c.noun} habrá después de $${t}$ ${c.unit}? Redondea al entero más cercano.`,
      answer: ans.rounded(P, 0),
      oracle: { kind: 'value', expr: `${P0}*e^(${k}*${t})` },
      calc: true,
      seconds: 60,
      hints: [r`Sustituye $t = ${t}$ en el modelo y calcula primero el exponente $k\,t$.`, r`Usa la tecla $e^{x}$ de la calculadora y multiplica por $${P0t}$.`],
      solution: [
        step(r`Sustituye $t = ${t}$ en el modelo.`, r`P(${t}) = ${P0t}\,e^{${fmt.num(k)}\cdot ${t}}`),
        step(r`Calcula el exponente.`, r`${fmt.num(k)}\cdot ${t} = ${fmt.num(kt)}`, { prompt: r`¿Cuánto vale el exponente $${fmt.num(k)}\cdot ${t}$?`, answer: ans.num(kt) }),
        step(r`Evalúa $e^{${fmt.num(kt)}}$ con la calculadora (varios decimales).`, r`e^{${fmt.num(kt)}} \approx ${dec(E, 4)}`, {
          prompt: r`¿Cuánto vale $e^{${fmt.num(kt)}}$ con cuatro decimales?`,
          answer: ans.rounded(E, 4),
        }),
        step(r`Multiplica por la población inicial y redondea al entero más cercano.`, r`P(${t}) \approx ${P0t}\cdot ${dec(E, 4)} \approx ${thou(Math.round(P))}`),
      ],
    };
  }

  if (level === 2) {
    // Tiempo para multiplicarse por un factor
    let f = 2;
    let t = 5;
    for (let i = 0; i < 100; i++) {
      f = rng.pick([2, 2, 3, 4, 5, 6, 8, 10]);
      t = ln(f) / k;
      if (t >= 2 && t <= 60) break;
    }
    const Q = P0 * f;
    const word = f === 2 ? 'se duplique' : f === 3 ? 'se triplique' : f === 4 ? 'se cuadruplique' : r`llegue a $${thou(Q)}$`;
    const ratio = Q / P0;
    return {
      variant: 'poblacion',
      statement: r`${c.who} crece según $P(t) = ${P0t}\,e^{${fmt.num(k)}t}$, con $t$ en ${c.unit}. ¿${c.unit === 'horas' ? 'Cuántas' : 'Cuántos'} ${c.unit} deben pasar para que la población ${word}? Redondea a un decimal.`,
      answer: ans.rounded(t, 1, { unit: c.unit }),
      oracle: { kind: 'roots', lhs: `${P0}*e^(${k}*t)`, rhs: `${Q}`, var: 't' },
      calc: true,
      seconds: 90,
      hints: [r`Plantea $P(t) = ${thou(Q)}$ y divide entre $${P0t}$ para dejar sola la exponencial.`, r`Toma $\ln$ en ambos lados: $\ln\left(e^{${fmt.num(k)}t}\right) = ${fmt.num(k)}t$.`],
      solution: [
        step(r`Plantea que la población llegue a $${thou(Q)}$.`, r`${P0t}\,e^{${fmt.num(k)}t} = ${thou(Q)}`),
        step(r`Divide entre $${P0t}$ para aislar la exponencial.`, r`e^{${fmt.num(k)}t} = ${ratio}`, { prompt: r`¿A qué número queda igualada $e^{${fmt.num(k)}t}$?`, answer: ans.num(ratio) }),
        step(r`Toma $\ln$ en ambos lados; $\ln$ y $e^{x}$ son inversas.`, r`${fmt.num(k)}\,t = \ln ${ratio} \approx ${dec(ln(ratio), 4)}`),
        step(r`Divide entre ${fmt.num(k)} y redondea.`, r`t = \frac{\ln ${ratio}}{${fmt.num(k)}} \approx ${dec(t, 1)}\ \text{${c.unit}}`),
      ],
    };
  }

  // Nivel 3: dos datos, hallar k y luego el tiempo para llegar a Q
  let ratio = 2;
  let t1 = 4;
  let f = 6;
  for (let i = 0; i < 300; i++) {
    ratio = rng.pick([1.5, 2, 2.5, 3]);
    t1 = rng.int(2, 10);
    f = rng.pick([4, 5, 6, 8, 10]);
    if (f <= ratio) continue;
    const P1 = P0 * ratio;
    if (!Number.isInteger(P1)) continue;
    break;
  }
  const P1 = P0 * ratio;
  const Q = P0 * f;
  const kk = ln(ratio) / t1;
  const t2 = ln(f) / kk;
  return {
    variant: 'poblacion',
    statement: r`${c.who} crece de forma exponencial, $P(t) = P_0 e^{kt}$. Al inicio hay $${P0t}$ ${c.noun} y después de $${t1}$ ${c.unit} hay $${thou(P1)}$. ¿${c.unit === 'horas' ? 'Cuántas' : 'Cuántos'} ${c.unit} después del inicio habrá $${thou(Q)}$ ${c.noun}? Redondea a un decimal.`,
    answer: ans.rounded(t2, 1, { unit: c.unit }),
    oracle: { kind: 'roots', lhs: `${P0}*e^(ln(${P1}/${P0})/${t1}*t)`, rhs: `${Q}`, var: 't' },
    calc: true,
    seconds: 150,
    hints: [
      r`Primero halla $k$: con $P_0 = ${P0t}$ y $P(${t1}) = ${thou(P1)}$, resuelve $e^{${t1}k} = \frac{${thou(P1)}}{${P0t}}$ con $\ln$.`,
      r`Con $k$ sin redondear, resuelve $P(t) = ${thou(Q)}$ con otro $\ln$. No redondees $k$ antes del final.`,
    ],
    solution: [
      step(r`Usa el dato de $t = ${t1}$ para hallar $k$.`, r`${P0t}\,e^{${t1}k} = ${thou(P1)} \;\Longrightarrow\; e^{${t1}k} = ${fmt.num(ratio)}`, {
        prompt: r`¿A qué número queda igualada $e^{${t1}k}$?`,
        answer: ans.num(ratio),
      }),
      step(r`Toma $\ln$ y despeja $k$ (guárdalo en la calculadora sin redondear).`, r`k = \frac{\ln ${fmt.num(ratio)}}{${t1}} \approx ${dec(kk, 4)}`),
      step(r`Ahora plantea $P(t) = ${thou(Q)}$ y aísla la exponencial.`, r`e^{kt} = ${f}`),
      step(r`Toma $\ln$ y despeja $t$.`, r`t = \frac{\ln ${f}}{k} \approx \frac{${dec(ln(f), 4)}}{${dec(kk, 4)}} \approx ${dec(t2, 1)}\ \text{${c.unit}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: vida media                                                     */
/* -------------------------------------------------------------------------- */

interface DecayCtx {
  name: string;
  h: number | null;
  unit: string;
  real: boolean;
}

const ISO: DecayCtx[] = [
  { name: 'el carbono-14', h: 5730, unit: 'años', real: true },
  { name: 'el yodo-131', h: 8, unit: 'días', real: true },
  { name: 'el estroncio-90', h: 29, unit: 'años', real: true },
  { name: 'el polonio-210', h: 138, unit: 'días', real: true },
  { name: 'una muestra de un isótopo', h: null, unit: 'días', real: false },
  { name: 'una muestra de un isótopo', h: null, unit: 'años', real: false },
];

function vidaMedia(rng: Rng, level: Level): Problem {
  const c = rng.pick(level === 1 ? ISO.filter((x) => x.h === null || x.h <= 29 || x.h === 5730) : ISO);
  const h = c.h ?? rng.pick([3, 4, 5, 6, 10, 12, 15, 20]);
  const hTxt = c.real ? r`aproximadamente $${thou(h)}$ ${c.unit}` : r`$${h}$ ${c.unit}`;
  const subject = c.name;
  const grid = h >= 1000 ? 100 : h >= 100 ? 10 : 1;

  if (level === 1) {
    const n = rng.int(2, 4);
    const m = rng.int(3, 15);
    const A0 = m * 2 ** n * (rng.bool(0.5) ? 5 : 1);
    const t = n * h;
    const A = A0 / 2 ** n;
    const chain: number[] = [A0];
    for (let i = 0; i < n; i++) chain.push(chain[i] / 2);
    return {
      variant: 'vida-media',
      statement: r`${subject.charAt(0).toUpperCase() + subject.slice(1)} tiene una vida media de ${hTxt}. Si la muestra inicial es de $${A0}$ g, ¿cuántos gramos quedan después de $${thou(t)}$ ${c.unit}?`,
      answer: ans.num(A, { unit: 'g' }),
      oracle: { kind: 'value', expr: `${A0}*(1/2)^(${t}/${h})` },
      seconds: 60,
      hints: [r`La vida media es el tiempo en que la cantidad se reduce a la mitad. ¿Cuántas vidas medias caben en $${thou(t)}$ ${c.unit}?`],
      solution: [
        step(r`Cuenta cuántas vidas medias han pasado: divide el tiempo entre la vida media.`, r`\frac{t}{h} = \frac{${thou(t)}}{${thou(h)}} = ${n}`, { prompt: r`¿Cuántas vidas medias han pasado?`, answer: ans.num(n) }),
        step(r`Cada vida media divide la cantidad entre $2$. Hazlo $${n}$ veces.`, chain.map((v) => `${v}`).join(r` \to `)),
        step(r`Con la fórmula: $A = A_0\left(\tfrac{1}{2}\right)^{t/h}$.`, r`A = ${A0}\left(\tfrac{1}{2}\right)^{${n}} = \frac{${A0}}{${2 ** n}} = ${A}\ \text{g}`),
      ],
    };
  }

  const mode = level === 2 ? rng.pick(['resta', 'tiempo']) : rng.pick(['tiempo', 'semivida']);

  if (mode === 'resta') {
    // A = A0 (1/2)^(t/h) con t/h no entero
    let t = h;
    let A0 = 100;
    for (let i = 0; i < 100; i++) {
      const nHalves = rng.int(5, 40) / 10;
      t = Math.max(grid, Math.round((nHalves * h) / grid) * grid);
      A0 = rng.pick([50, 80, 100, 120, 200, 250, 400]);
      if (Number.isInteger(t / h)) continue;
      break;
    }
    const e = t / h;
    const A = A0 * 0.5 ** e;
    return {
      variant: 'vida-media',
      statement: r`${subject.charAt(0).toUpperCase() + subject.slice(1)} tiene una vida media de ${hTxt}. La muestra inicial es de $${A0}$ mg. ¿Cuántos miligramos quedan después de $${thou(t)}$ ${c.unit}? Redondea a dos decimales.`,
      answer: ans.rounded(A, 2, { unit: 'mg' }),
      oracle: { kind: 'value', expr: `${A0}*(1/2)^(${t}/${h})` },
      calc: true,
      seconds: 90,
      hints: [r`La cantidad que queda es $A = A_0\left(\tfrac{1}{2}\right)^{t/h}$. Calcula primero $\frac{t}{h}$, que no es un entero.`, r`En la calculadora, escribe el exponente entre paréntesis: $0.5^{(t/h)}$.`],
      solution: [
        step(r`Calcula cuántas vidas medias han pasado.`, r`\frac{t}{h} = \frac{${thou(t)}}{${thou(h)}} \approx ${dec(e, 4)}`, { prompt: r`¿Cuántas vidas medias han pasado? Escribe $\frac{${thou(t)}}{${thou(h)}}$ con cuatro decimales.`, answer: ans.rounded(e, 4) }),
        step(r`Sustituye en $A = A_0\left(\tfrac{1}{2}\right)^{t/h}$.`, r`A = ${A0}\left(\tfrac{1}{2}\right)^{${dec(e, 4)}}`),
        step(r`Evalúa la potencia: es el factor que queda de la muestra.`, r`\left(\tfrac{1}{2}\right)^{${dec(e, 4)}} \approx ${dec(0.5 ** e, 4)}`, { prompt: r`¿Cuánto vale $\left(\tfrac{1}{2}\right)^{\frac{${thou(t)}}{${thou(h)}}}$ con cuatro decimales?`, answer: ans.rounded(0.5 ** e, 4) }),
        step(r`Multiplica y redondea a dos decimales.`, r`A \approx ${A0}\cdot ${dec(0.5 ** e, 4)} \approx ${dec(A, 2)}\ \text{mg}`),
      ],
    };
  }

  if (mode === 'tiempo') {
    // tiempo para que una muestra pase de A0 a A (razón que no es potencia de 2)
    let A0 = 100;
    let A = 30;
    for (let i = 0; i < 200; i++) {
      A0 = rng.pick([100, 200, 400, 500, 800, 1000]);
      A = rng.int(5, Math.floor(A0 * 0.8));
      const ratio = A0 / A;
      const l2 = Math.log2(ratio);
      if (Math.abs(l2 - Math.round(l2)) < 0.05) continue;
      if (A % 5 !== 0) continue;
      break;
    }
    const ratio = A0 / A;
    const t = (h * ln(ratio)) / ln(2);
    const d = h >= 1000 ? 0 : 1;
    return {
      variant: 'vida-media',
      statement: r`${subject.charAt(0).toUpperCase() + subject.slice(1)} tiene una vida media de ${hTxt}. ¿Cuánto tiempo debe pasar para que una muestra de $${A0}$ mg se reduzca a $${A}$ mg? Redondea ${d === 0 ? 'al entero más cercano' : 'a un decimal'}.`,
      answer: ans.rounded(t, d, { unit: c.unit }),
      oracle: { kind: 'roots', lhs: `${A0}*(1/2)^(t/${h})`, rhs: `${A}`, var: 't' },
      calc: true,
      seconds: 120,
      hints: [r`Plantea $${A0}\left(\tfrac{1}{2}\right)^{t/${thou(h)}} = ${A}$ y aísla la potencia dividiendo entre $${A0}$.`, r`Toma $\ln$ en ambos lados: $\ln\left(\tfrac{1}{2}\right) = -\ln 2$.`],
      solution: [
        step(r`Plantea la ecuación con $A = A_0\left(\tfrac{1}{2}\right)^{t/h}$.`, r`${A0}\left(\tfrac{1}{2}\right)^{t/${thou(h)}} = ${A}`),
        step(r`Divide entre ${A0} para aislar la potencia.`, r`\left(\tfrac{1}{2}\right)^{t/${thou(h)}} = \frac{${A}}{${A0}} = ${fmt.frac(A, A0)}`, {
          prompt: r`¿A qué fracción simplificada queda igualada la potencia?`,
          answer: ans.frac(A, A0),
        }),
        step(
          r`Toma $\ln$ y baja el exponente. Como $\ln\left(\tfrac{1}{2}\right) = -\ln 2$ y $\ln\left(${fmt.frac(A, A0)}\right) = -\ln\left(${fmt.frac(A0, A)}\right)$, el signo menos se cancela.`,
          r`\frac{t}{${thou(h)}}\,\ln 2 = \ln\left(${fmt.frac(A0, A)}\right)`,
        ),
        step(r`Despeja $t$ y calcula.`, r`t = ${thou(h)}\cdot\frac{${dec(ln(ratio), 4)}}{${dec(ln(2), 4)}} \approx ${d === 0 ? thou(Math.round(t)) : dec(t, 1)}\ \text{${c.unit}}`),
      ],
    };
  }

  // semivida: hallar h a partir de una medición
  let A0 = 100;
  let A1 = 60;
  let t1 = 10;
  for (let i = 0; i < 300; i++) {
    A0 = rng.pick([100, 200, 400, 500, 1000]);
    A1 = Math.round(A0 * (rng.int(35, 90) / 100));
    t1 = rng.int(4, 40);
    if (A1 % 5 !== 0 || A1 === A0 / 2 || A1 >= A0) continue;
    break;
  }
  const hh = (t1 * ln(2)) / ln(A0 / A1);
  const unit = rng.pick(['días', 'años']);
  return {
    variant: 'vida-media',
    statement: r`Una muestra de un isótopo radiactivo tiene $${A0}$ mg. Después de $${t1}$ ${unit} quedan $${A1}$ mg. ¿Cuál es su vida media? Redondea a un decimal.`,
    answer: ans.rounded(hh, 1, { unit }),
    oracle: { kind: 'roots', lhs: `${A0}*(1/2)^(${t1}/h)`, rhs: `${A1}`, var: 'h' },
    calc: true,
    seconds: 150,
    hints: [r`Plantea $${A0}\left(\tfrac{1}{2}\right)^{${t1}/h} = ${A1}$: ahora la incógnita $h$ está en el exponente.`, r`Aísla la potencia, toma $\ln$ y despeja $h$.`],
    solution: [
      step(r`Usa $A = A_0\left(\tfrac{1}{2}\right)^{t/h}$ con los datos del problema.`, r`${A0}\left(\tfrac{1}{2}\right)^{${t1}/h} = ${A1}`),
      step(r`Divide entre ${A0}.`, r`\left(\tfrac{1}{2}\right)^{${t1}/h} = ${fmt.frac(A1, A0)}`, { prompt: r`¿A qué fracción simplificada queda igualada la potencia?`, answer: ans.frac(A1, A0) }),
      step(r`Toma $\ln$ y baja el exponente; usa $\ln\left(\tfrac{1}{2}\right) = -\ln 2$ y $\ln\left(${fmt.frac(A1, A0)}\right) = -\ln\left(${fmt.frac(A0, A1)}\right)$.`, r`\frac{${t1}}{h}\,\ln 2 = \ln\left(${fmt.frac(A0, A1)}\right)`),
      step(r`Despeja $h$ y calcula.`, r`h = \frac{${t1}\,\ln 2}{\ln\left(${fmt.frac(A0, A1)}\right)} \approx \frac{${dec(t1 * ln(2), 4)}}{${dec(ln(A0 / A1), 4)}} \approx ${dec(hh, 1)}\ \text{${unit}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ley de enfriamiento de Newton                                  */
/* -------------------------------------------------------------------------- */

interface NewtonCtx {
  obj: string;
  kind: 'enfria' | 'calienta';
  T0: [number, number];
  Ts: [number, number];
  k: [number, number, number];
  place: string;
}

const NEWTON: NewtonCtx[] = [
  { obj: 'Una taza de café', kind: 'enfria', T0: [85, 95], Ts: [18, 24], k: [0.04, 0.1, 0.01], place: 'en una habitación' },
  { obj: 'Un pastel recién horneado', kind: 'enfria', T0: [160, 200], Ts: [20, 26], k: [0.03, 0.07, 0.01], place: 'en una cocina' },
  { obj: 'Una bebida que sale del refrigerador', kind: 'calienta', T0: [3, 7], Ts: [24, 32], k: [0.02, 0.06, 0.01], place: 'en un patio' },
  { obj: 'Un trozo de metal caliente', kind: 'enfria', T0: [120, 180], Ts: [20, 25], k: [0.05, 0.12, 0.01], place: 'en un taller' },
];

function newton(rng: Rng, level: Level): Problem {
  const c = rng.pick(NEWTON);
  const T0 = rng.int(c.T0[0], c.T0[1]);
  const Ts = rng.int(c.Ts[0], c.Ts[1]);
  const D = T0 - Ts; // diferencia inicial (con signo)
  const cooling = D > 0;
  const lawTex = r`T(t) = T_s + (T_0 - T_s)\,e^{-kt}`;
  const deg = (v: number): string => r`${fmt.num(v)}^\circ\text{C}`;
  const verb = cooling ? 'se enfría' : 'se calienta';

  if (level === 1) {
    const k = stepped(rng, c.k[0], c.k[1], c.k[2]);
    let t = 10;
    for (let i = 0; i < 100; i++) {
      t = rng.int(5, 40);
      if (k * t >= 0.4 && k * t <= 2.5 && Math.abs(roundTo(k * t, 6) - 1) > 1e-9) break;
    }
    const kt = roundTo(k * t, 6);
    const E = Math.exp(-kt);
    const T = Ts + D * E;
    return {
      variant: 'newton',
      statement: r`${c.obj} ${c.place} ${verb} según la ley de Newton, con temperatura inicial $${deg(T0)}$, temperatura ambiente $${deg(Ts)}$ y constante $k = ${fmt.num(k)}$ (con $t$ en minutos). ¿Qué temperatura tendrá a los $${t}$ minutos? Redondea a un decimal.`,
      answer: ans.rounded(T, 1, { unit: '°C' }),
      oracle: { kind: 'value', expr: `${Ts} + (${T0} - ${Ts})*e^(-${k}*${t})` },
      calc: true,
      seconds: 90,
      hints: [r`Usa $${lawTex}$ con $T_s = ${Ts}$, $T_0 = ${T0}$, $k = ${fmt.num(k)}$ y $t = ${t}$.`, r`Calcula primero $e^{-kt}$ y multiplícalo por $T_0 - T_s$; después suma $T_s$.`],
      solution: [
        step(r`Sustituye los datos en la ley de enfriamiento de Newton.`, r`T(${t}) = ${Ts} + (${T0} - ${Ts})\,e^{-${fmt.num(k)}\cdot ${t}}`),
        step(r`Simplifica la diferencia y el exponente.`, r`T(${t}) = ${Ts} + ${fmt.paren(D)}\,e^{-${fmt.num(kt)}}`, { prompt: r`¿Cuánto vale $T_0 - T_s$, la temperatura inicial menos la del ambiente?`, answer: ans.num(D) }),
        step(r`Evalúa $e^{-${fmt.num(kt)}}$ con la calculadora.`, r`e^{-${fmt.num(kt)}} \approx ${dec(E, 4)}`, { prompt: r`¿Cuánto vale $e^{-${fmt.num(kt)}}$ con cuatro decimales?`, answer: ans.rounded(E, 4) }),
        step(r`Multiplica, suma la temperatura ambiente y redondea a un decimal.`, r`T(${t}) \approx ${Ts} + ${fmt.paren(D)}\cdot ${dec(E, 4)} \approx ${dec(T, 1)}^\circ\text{C}`),
      ],
    };
  }

  if (level === 2) {
    const k = stepped(rng, c.k[0], c.k[1], c.k[2]);
    // Temperatura objetivo entera, a mitad de camino o más
    let Tg = Ts + Math.round(D / 2);
    let t = 10;
    for (let i = 0; i < 200; i++) {
      const frac = rng.int(15, 70) / 100;
      Tg = Math.round(Ts + D * frac);
      if (Math.sign(Tg - Ts) !== Math.sign(D) || Math.abs(Tg - Ts) >= Math.abs(D)) continue;
      t = ln(D / (Tg - Ts)) / k;
      if (t >= 4 && t <= 70) break;
    }
    const ratio = D / (Tg - Ts);
    return {
      variant: 'newton',
      statement: r`${c.obj} ${c.place} ${verb} según la ley de Newton, con temperatura inicial $${deg(T0)}$, temperatura ambiente $${deg(Ts)}$ y constante $k = ${fmt.num(k)}$ (con $t$ en minutos). ¿Cuántos minutos tardará en llegar a $${deg(Tg)}$? Redondea a un decimal.`,
      answer: ans.rounded(t, 1, { unit: 'minutos' }),
      oracle: { kind: 'roots', lhs: `${Ts} + (${T0} - ${Ts})*e^(-${k}*t)`, rhs: `${Tg}`, var: 't' },
      calc: true,
      seconds: 130,
      hints: [r`Plantea $T(t) = ${Tg}$ y resta $T_s$ en ambos lados para aislar la exponencial.`, r`Después divide entre $T_0 - T_s$, toma $\ln$ y despeja $t$.`],
      solution: [
        step(r`Sustituye en la ley de Newton e iguala a la temperatura buscada.`, r`${Ts} + ${fmt.paren(D)}\,e^{-${fmt.num(k)}t} = ${Tg}`),
        step(r`Resta la temperatura ambiente y divide entre $${D}$ para aislar la exponencial.`, r`e^{-${fmt.num(k)}t} = \frac{${Math.abs(Tg - Ts)}}{${Math.abs(D)}} = ${fmt.frac(Tg - Ts, D)}`, {
          prompt: r`¿A qué fracción simplificada queda igualada la exponencial?`,
          answer: ans.frac(Tg - Ts, D),
        }),
        step(r`Toma $\ln$ en ambos lados.`, r`-${fmt.num(k)}\,t = \ln\left(${fmt.frac(Tg - Ts, D)}\right)`),
        step(r`Despeja $t$: el cociente dentro del $\ln$ se invierte al cambiar el signo.`, r`t = \frac{\ln\left(${fmt.frac(D, Tg - Ts)}\right)}{${fmt.num(k)}} \approx \frac{${dec(ln(ratio), 4)}}{${fmt.num(k)}} \approx ${dec(t, 1)}\ \text{min}`),
      ],
    };
  }

  // Nivel 3: k desconocida; una medición y luego otro objetivo
  let t1 = 10;
  let T1 = 70;
  let T2 = 40;
  let t2 = 30;
  for (let i = 0; i < 500; i++) {
    const kTrue = stepped(rng, c.k[0], c.k[1], 0.005);
    t1 = rng.int(4, 15);
    T1 = Math.round(Ts + D * Math.exp(-kTrue * t1));
    const f2 = rng.int(8, 45) / 100;
    T2 = Math.round(Ts + D * f2);
    if (Math.sign(T1 - Ts) !== Math.sign(D) || Math.sign(T2 - Ts) !== Math.sign(D)) continue;
    if (Math.abs(T1 - Ts) >= Math.abs(D) || Math.abs(T2 - Ts) >= Math.abs(T1 - Ts) - 2) continue;
    t2 = (t1 * ln(D / (T2 - Ts))) / ln(D / (T1 - Ts));
    if (t2 < t1 + 3 || t2 > 120) continue;
    break;
  }
  const kk = ln(D / (T1 - Ts)) / t1;
  return {
    variant: 'newton',
    statement: r`${c.obj} ${c.place} ${verb} según la ley de Newton. Su temperatura inicial es $${deg(T0)}$ y la temperatura ambiente es $${deg(Ts)}$. Después de $${t1}$ minutos marca $${deg(T1)}$. ¿Cuántos minutos después del inicio marcará $${deg(T2)}$? Redondea a un decimal.`,
    answer: ans.rounded(t2, 1, { unit: 'minutos' }),
    oracle: { kind: 'roots', lhs: `${Ts} + (${T0} - ${Ts})*e^(-(ln((${T0} - ${Ts})/(${T1} - ${Ts}))/${t1})*t)`, rhs: `${T2}`, var: 't' },
    calc: true,
    seconds: 180,
    hints: [r`Primero halla $k$ con el dato $T(${t1}) = ${T1}$: aísla $e^{-${t1}k}$ y toma $\ln$.`, r`Con $k$ sin redondear, resuelve $T(t) = ${T2}$ de la misma manera.`],
    solution: [
      step(r`Usa el dato $T(${t1}) = ${T1}$ en la ley de Newton para hallar $k$.`, r`${Ts} + ${fmt.paren(D)}\,e^{-${t1}k} = ${T1}`),
      step(r`Aísla la exponencial.`, r`e^{-${t1}k} = \frac{${Math.abs(T1 - Ts)}}{${Math.abs(D)}} = ${fmt.frac(T1 - Ts, D)}`, { prompt: r`¿A qué fracción simplificada queda igualada la exponencial?`, answer: ans.frac(T1 - Ts, D) }),
      step(r`Toma $\ln$ y despeja $k$ (guárdalo sin redondear).`, r`k = \frac{\ln\left(${fmt.frac(D, T1 - Ts)}\right)}{${t1}} \approx ${dec(kk, 4)}`),
      step(r`Ahora plantea $T(t) = ${T2}$ y aísla la exponencial.`, r`e^{-kt} = \frac{${Math.abs(T2 - Ts)}}{${Math.abs(D)}} = ${fmt.frac(T2 - Ts, D)}`),
      step(r`Toma $\ln$ y despeja $t$.`, r`t = \frac{\ln\left(${fmt.frac(D, T2 - Ts)}\right)}{k} \approx \frac{${dec(ln(D / (T2 - Ts)), 4)}}{${dec(kk, 4)}} \approx ${dec(t2, 1)}\ \text{min}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear el modelo                                             */
/* -------------------------------------------------------------------------- */

function plantearModelo(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? rng.pick(['crece', 'decae']) : rng.pick(['crece', 'decae', 'vida-media']);

  if (kind === 'vida-media') {
    const h = rng.pick([3, 4, 5, 6, 8, 10, 12]);
    const unit = rng.pick(['horas', 'días', 'años']);
    const correct = r`A(t) = A_0\left(\tfrac{1}{2}\right)^{t/${h}}`;
    const opts = [correct, r`A(t) = A_0\left(\tfrac{1}{2}\right)^{${h}t}`, r`A(t) = A_0\,e^{-${h}t}`, r`A(t) = A_0\,e^{-t/${h}}`];
    return {
      variant: 'plantear-modelo',
      statement: r`La cantidad $A$ de una sustancia radiactiva tiene una vida media de $${h}$ ${unit} (con $t$ en ${unit}) y $A_0$ es la cantidad inicial. ¿Cuál modelo describe la cantidad que queda?`,
      answer: ans.choice(opts.map((o) => `$${o}$`), 0),
      seconds: 50,
      hints: [r`La vida media es el tiempo en que la cantidad se reduce a la mitad: cada $${h}$ ${unit} se multiplica por $\tfrac{1}{2}$.`],
      solution: [
        step(r`Cada vez que pasan $${h}$ ${unit}, la cantidad se multiplica por $\tfrac{1}{2}$. El número de periodos de $${h}$ ${unit} que han pasado es $\frac{t}{${h}}$.`, r`\left(\tfrac{1}{2}\right)^{t/${h}}`),
        step(r`Por tanto el modelo es el siguiente. Compruébalo con $t = ${h}$: da $A_0\cdot\tfrac{1}{2}$, la mitad, como debe ser.`, correct),
        step(r`Las otras opciones no cumplen esa prueba: con $t = ${h}$ dan $A_0\left(\tfrac{1}{2}\right)^{${h * h}}$, $A_0\,e^{-${h * h}}$ y $A_0\,e^{-1}$, que no valen $\tfrac{A_0}{2}$.`),
      ],
    };
  }

  const rate = rng.pick([2, 3, 4, 5, 6, 8, 12]);
  const dec2 = rate / 100;
  const unit = rng.pick(['hora', 'año', 'mes', 'día']);
  const unitPl = unit === 'mes' ? 'meses' : `${unit}s`;
  const sgn = kind === 'crece' ? '' : '-';
  const correct = r`P(t) = P_0\,e^{${sgn}${fmt.num(dec2)}t}`;
  const wrongSign = kind === 'crece' ? r`P(t) = P_0\,e^{-${fmt.num(dec2)}t}` : r`P(t) = P_0\,e^{${fmt.num(dec2)}t}`;
  const opts = [correct, wrongSign, r`P(t) = P_0\,e^{${sgn}${rate}t}`, r`P(t) = P_0\,(${fmt.num(dec2)})^{t}`];
  return {
    variant: 'plantear-modelo',
    statement: r`${kind === 'crece' ? 'Una población de bacterias crece' : 'La cantidad de una sustancia decae'} de forma continua a razón de $${rate}\%$ por ${unit}. Si $P_0$ es la cantidad inicial y $t$ se mide en ${unitPl}, ¿cuál es el modelo?`,
    answer: ans.choice(opts.map((o) => `$${o}$`), 0),
    seconds: 45,
    hints: [r`En el modelo $P_0e^{kt}$, $k$ es la tasa en forma decimal: ¿cuánto es $${rate}\%$? Y el signo de $k$ indica si crece o decae.`],
    solution: [
      step(r`En $P(t) = P_0\,e^{kt}$, $k$ es la tasa continua escrita como decimal: $${rate}\% = ${fmt.num(dec2)}$.`, r`k = ${fmt.num(dec2)}`),
      step(
        kind === 'crece' ? r`Como la cantidad **crece**, $k$ es positivo.` : r`Como la cantidad **decae**, $k$ es negativo.`,
        correct,
      ),
      step(
        r`Descarta: el signo opuesto describe lo contrario; $e^{${sgn}${rate}t}$ usa ${rate} en lugar de ${fmt.num(dec2)}; y $(${fmt.num(dec2)})^{t}$ no es un modelo continuo con tasa $${rate}\%$ (con $t = 0$ da $1$ pero con $t = 1$ queda $${fmt.num(dec2)}\,P_0$).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/crecimiento-decaimiento',

  lesson: {
    intro: r`Cuando una cantidad cambia a un ritmo proporcional a lo que ya hay, crece o decae de forma exponencial. Tres modelos cubren casi todo: la **población** $P_0e^{kt}$, la **vida media** $A_0\left(\tfrac{1}{2}\right)^{t/h}$ y la **ley de enfriamiento de Newton** $T_s + (T_0 - T_s)e^{-kt}$. Para hallar *cuánto* basta evaluar; para hallar *cuándo*, aíslas la exponencial y tomas $\ln$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} $P_0e^{kt}$ con $k > 0$ **crece** y la \rojo{roja} con $k < 0$ **decae**; las dos nacen en $(0, P_0)$. El punto \verde{verde} marca el **tiempo de duplicación** $\frac{\ln 2}{k}$, y el \naranja{naranja} el **tiempo para reducirse a la mitad** (vida media). En la segunda figura, el café se enfría hacia la temperatura ambiente \rojo{$T_s$}, a la que se acerca sin tocarla:

$$T(t) = \rojo{T_s} + (\azul{T_0} - \rojo{T_s})\,e^{-kt}$$

La tabla de la tercera figura resume qué significa cada letra.`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [0, 300],
            fns: [
              { expr: '100*e^(0.2*x)', color: 'azul', label: r`100e^{0.2t}` },
              { expr: '100*e^(-0.2*x)', color: 'rojo', label: r`100e^{-0.2t}` },
            ],
            vlines: [{ at: Math.log(2) / 0.2, color: 'gris', dashed: true }],
            points: [
              { x: 0, y: 100, color: 'morado', label: r`(0,\,100)` },
              { x: Math.log(2) / 0.2, y: 200, color: 'verde', label: r`\text{duplica}` },
              { x: Math.log(2) / 0.2, y: 50, color: 'naranja', label: r`\text{mitad}` },
            ],
            xLabel: 't',
            alt: `Dos curvas que parten del punto cero coma cien: la azul crece y la roja decae. En t igual a tres punto cuarenta y siete, la azul vale doscientos (se duplicó) y la roja vale cincuenta (se redujo a la mitad).`,
          }),
          caption: r`Con $k = 0.2$: crece hasta $200$ (duplicación) en $t = \frac{\ln 2}{0.2} \approx 3.47$; y decae hasta $50$ (mitad) en el mismo tiempo.`,
        },
        {
          figure: graph({
            x: [0, 40],
            y: [0, 100],
            fns: [{ expr: '20 + 70*e^(-0.1*x)', color: 'azul', label: r`T(t)` }],
            hlines: [{ at: 20, color: 'rojo', dashed: true, label: r`T_s = 20` }],
            points: [
              { x: 0, y: 90, color: 'morado', label: r`T_0 = 90` },
              { x: Math.log(2) / 0.1, y: 55, color: 'verde', label: r`55` },
            ],
            xLabel: 't',
            alt: `Curva azul decreciente que parte de noventa grados y se acerca a la recta roja punteada de veinte grados sin tocarla. En t igual a seis punto noventa y tres vale cincuenta y cinco.`,
          }),
          caption: r`Un café a $90^\circ$ en un cuarto a $20^\circ$ se acerca a $20^\circ$: la diferencia $T - T_s$ cae a la mitad cada $\frac{\ln 2}{k} \approx 6.9$ minutos.`,
        },
        {
          figure: table({
            headers: [r`Modelo`, r`Fórmula`, r`Qué significa`],
            rows: [
              [r`Población`, r`$P(t) = P_0e^{kt}$`, r`$P_0$ inicial; $k > 0$ crece, $k < 0$ decae`],
              [r`Vida media`, r`$A(t) = A_0\left(\tfrac{1}{2}\right)^{t/h}$`, r`$h$: tiempo en que queda la mitad; $k = \frac{\ln 2}{h}$`],
              [r`Newton`, r`$T(t) = T_s + (T_0 - T_s)e^{-kt}$`, r`$T_s$ ambiente; $T_0$ inicial; $k > 0$`],
            ],
            alt: `Tabla con los tres modelos, su fórmula y el significado de sus parámetros.`,
          }),
          caption: r`Identifica el modelo, saca los datos y decide si pides un valor (evaluar) o un tiempo (despejar con $\ln$).`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una cuenta de ahorro cuyo dinero crece más rápido mientras más tienes. Eso es crecimiento exponencial: lo que hay en cada momento es el dinero inicial por e elevado a una constante por el tiempo. Si la constante es positiva, crece; si es negativa, decae. ' +
        'La vida media es el tiempo que tarda una sustancia en reducirse a la mitad. Después de una vida media queda la mitad, después de dos queda un cuarto, después de tres un octavo. ' +
        'La ley de enfriamiento de Newton dice que un objeto caliente se acerca a la temperatura del ambiente, pero lo que decae exponencialmente es la diferencia con el ambiente, no la temperatura completa. ' +
        'Cuando te piden un valor, sustituyes y calculas. Cuando te piden un tiempo, dejas sola la exponencial, aplicas logaritmo natural a los dos lados y despejas.',
      mnemonic: 'Valor: sustituyo y calculo. Tiempo: aíslo la exponencial, aplico ln y despejo.',
      selfTalk: '¿Qué significa que una sustancia tenga vida media de diez días, y por qué la ley de Newton hace decaer la diferencia con el ambiente y no la temperatura? Explícalo con un ejemplo.',
    },

    reading: {
      text: r`**Modelos.**

- **Crecimiento o decaimiento exponencial:** $P(t) = P_0\,e^{kt}$. Si $k > 0$ hay crecimiento; si $k < 0$, decaimiento. El tiempo de duplicación es $\frac{\ln 2}{k}$.
- **Vida media $h$:** $A(t) = A_0\left(\tfrac{1}{2}\right)^{t/h} = A_0\,e^{-kt}$ con $k = \frac{\ln 2}{h}$.
- **Ley de enfriamiento de Newton:** $T(t) = T_s + (T_0 - T_s)\,e^{-kt}$ con $k > 0$, donde $T_s$ es la temperatura ambiente y $T_0$ la inicial. Sirve para enfriamiento y para calentamiento.

**Procedimiento.**

1. Identifica el modelo y escribe los datos: $P_0$ (o $A_0$, $T_0$), $k$ o $h$, $T_s$.
2. Si falta $k$, calcúlala con un dato adicional: sustituye y resuelve $e^{kt_1} = \frac{P_1}{P_0}$, de donde $k = \frac{1}{t_1}\ln\frac{P_1}{P_0}$. Guarda $k$ sin redondear.
3. Para hallar un **valor**, sustituye $t$ y evalúa.
4. Para hallar un **tiempo**, aísla la exponencial, toma $\ln$ en ambos lados y despeja $t$: por ejemplo, $P_0e^{kt} = Q \Rightarrow t = \frac{1}{k}\ln\frac{Q}{P_0}$.

**Notas.**

- En Newton, $T - T_s$ es la cantidad que decae; $T$ se acerca a $T_s$ pero no la alcanza.
- Una tasa del $5\%$ continua es $k = 0.05$, no $5$.
- Redondea solo al final.`,
      terms: [
        { term: 'Vida media', def: r`Tiempo que tarda una cantidad en reducirse a la mitad en un decaimiento exponencial.` },
        { term: 'Tiempo de duplicación', def: r`Tiempo en que una cantidad con crecimiento exponencial se duplica: $\frac{\ln 2}{k}$.` },
        { term: 'Ley de enfriamiento de Newton', def: r`Modelo en que la diferencia entre la temperatura de un objeto y la del ambiente decae exponencialmente.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ (la cantidad inicial), $k$ (la rapidez del cambio) y $s$ (con $s = 1$ crece; con $s = -1$ decae). **Predice** antes de cada cambio qué le pasa a la curva \azul{azul}. Haz esto: 1) con $s = 1$ y $k = 0.2$ lee el tiempo de duplicación y comprueba que el punto \verde{verde} está a esa altura $2a$; 2) pasa a $s = -1$ y observa que el punto cambia a $\frac{a}{2}$: ahora es la vida media; 3) duplica $k$: ¿qué pasa con el tiempo de duplicación? 4) cambia $a$ sin tocar $k$: ¿cambia el tiempo de duplicación?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 50, max: 200, step: 50, value: 100 },
          { name: 'k', label: 'k', min: 0.05, max: 0.3, step: 0.05, value: 0.2 },
          { name: 's', label: 's', min: -1, max: 1, step: 2, value: 1 },
        ],
        graph: graph({
          x: [0, 15],
          y: [0, 420],
          fns: [{ expr: 'a*e^(s*k*x)', color: 'azul' }],
          vlines: [{ at: 'ln(2)/k', color: 'gris', dashed: true }],
          points: [
            { x: 0, y: 'a', color: 'morado' },
            { x: 'ln(2)/k', y: 'a*2^s', color: 'verde' },
          ],
          xLabel: 't',
          alt: `Curva azul que parte de la cantidad inicial a y crece si s es uno o decae si s es menos uno. Un punto verde marca la cantidad doble o la mitad en el tiempo logaritmo natural de dos entre k.`,
        }),
        readouts: [
          { label: r`Tiempo de duplicación o de vida media $\frac{\ln 2}{k}$`, expr: 'ln(2)/k', decimals: 2 },
          { label: r`Cantidad en ese tiempo`, expr: 'a*2^s', decimals: 1 },
          { label: r`Cantidad en $t = 5$`, expr: 'a*e^(5*s*k)', decimals: 1 },
        ],
        prompt: r`La curva \azul{azul} es $a\,e^{skt}$. El punto \verde{verde} está en $t = \frac{\ln 2}{k}$: ahí la cantidad se duplicó ($s = 1$) o quedó en la mitad ($s = -1$).`,
      },
    },

    formulas: [
      r`P(t) = P_0\,e^{kt}`,
      r`A(t) = A_0\left(\tfrac{1}{2}\right)^{t/h} = A_0\,e^{-kt}, \quad k = \frac{\ln 2}{h}`,
      r`T(t) = T_s + (T_0 - T_s)\,e^{-kt}`,
      r`P_0e^{kt} = Q \;\Longrightarrow\; t = \frac{1}{k}\ln\frac{Q}{P_0}`,
    ],

    mistakes: [
      {
        wrong: r`«Crece $5\%$ continuo»: $P(t) = P_0\,e^{5t}$`,
        right: r`$P(t) = P_0\,e^{0.05t}$`,
        why: r`En el exponente la tasa va como decimal: $5\% = 0.05$. Con $k = 5$ la población se multiplicaría por $e^{5} \approx 148$ en una sola unidad de tiempo.`,
      },
      {
        wrong: r`Vida media $8$ días: $A(t) = A_0\,e^{-8t}$`,
        right: r`$A(t) = A_0\left(\tfrac{1}{2}\right)^{t/8}$, o bien $A_0\,e^{-kt}$ con $k = \frac{\ln 2}{8}$`,
        why: r`La vida media $h$ **no** es la constante $k$. Se relacionan por $k = \frac{\ln 2}{h}$. Prueba con $t = h$: debe quedar la mitad.`,
      },
      {
        wrong: r`Newton: $T(t) = T_0\,e^{-kt}$`,
        right: r`$T(t) = T_s + (T_0 - T_s)\,e^{-kt}$`,
        why: r`El objeto se enfría hacia la temperatura ambiente $T_s$, no hacia $0$. Lo que decae exponencialmente es $T - T_s$. Comprueba: cuando $t$ es grande, $T$ debe acercarse a $T_s$.`,
      },
    ],

    realWorld: r`El carbono-14 permite fechar restos de hasta decenas de miles de años; los médicos calculan dosis de isótopos con su vida media; y los forenses estiman la hora de una muerte con la ley de enfriamiento de Newton.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'vida-media':
        return vidaMedia(rng, level);
      case 'newton':
        return newton(rng, level);
      case 'plantear-modelo':
        return plantearModelo(rng, level);
      default:
        return poblacion(rng, level);
    }
  },
});
