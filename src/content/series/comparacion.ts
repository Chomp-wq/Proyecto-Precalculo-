/**
 * Pruebas de comparación: comparación directa y comparación en el límite.
 * (Series de términos positivos; las series de referencia son la geométrica y la serie p.)
 */
import { defineTopic, r, ans, step, fmt, plural, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { ChoiceAnswer, Level, Problem, Rng } from '@/core/types';
import { F, fr, fracAns, nPowEx, nPowTex, polyEx, polyTex, sumTex, convDiv, type PT } from './_series-b';

const VARIANTS = ['directa', 'limite', 'elige-serie'] as const;
type Variant = (typeof VARIANTS)[number];

const CONCLUSION = ['Converge', 'Diverge', 'La prueba no concluye'];
const concl = (i: 0 | 1): ChoiceAnswer => ans.choice(CONCLUSION, i, { fixedOrder: true });

/* -------------------------------------------------------------------------- */
/*  Variante 1: comparación directa                                            */
/* -------------------------------------------------------------------------- */

/** Resultado de la comparación directa. */
type Out = 'conv' | 'div' | 'incA' | 'incB';

interface Fam {
  /** a_n y b_n en LaTeX. */
  a: string;
  b: string;
  /** Primer índice de la serie. */
  n0: number;
  /** Relación que cumplen los términos para todo n ≥ n0. */
  rel: 'le' | 'ge';
  /** ¿Converge la serie de comparación? */
  bConv: boolean;
  /** Por qué converge o diverge Σ b_n (RichText). */
  bWhy: string;
  /** Por qué se cumple la desigualdad (RichText). */
  ineq: string;
}

const pSeries = (p: string, conv: boolean, mult = ''): string =>
  conv
    ? r`${mult ? `Es ${mult} veces` : 'Es'} una serie $p$ con $p = ${p} > 1$, así que $\sum b_n$ **converge**.`
    : r`Es la serie armónica${mult ? ` multiplicada por $${mult}$` : ''} (serie $p$ con $p = 1$), así que $\sum b_n$ **diverge**.`;

interface Entry {
  lvl: 1 | 2 | 3;
  out: Out;
  make: (rng: Rng) => Fam;
}

const ENTRIES: Entry[] = [
  /* --- convergen: a_n ≤ b_n y Σ b_n converge --- */
  {
    lvl: 1,
    out: 'conv',
    make: (rng) => {
      const p = rng.pick([2, 3]);
      const k = rng.int(1, 9);
      return {
        a: fr('1', r`n^{${p}} + ${k}`),
        b: fr('1', `n^{${p}}`),
        n0: 1,
        rel: 'le',
        bConv: true,
        bWhy: pSeries(String(p), true),
        ineq: r`El denominador de $a_n$ es mayor que el de $b_n$ (le sumas $${k}$ a $n^{${p}}$), y una fracción con el mismo numerador y un denominador mayor es menor.`,
      };
    },
  },
  {
    lvl: 1,
    out: 'conv',
    make: (rng) => {
      const c = rng.int(2, 5);
      const k = rng.int(1, 6);
      return {
        a: fr('1', r`${c}^{n} + ${k}`),
        b: fr('1', `${c}^{n}`),
        n0: 1,
        rel: 'le',
        bConv: true,
        bWhy: r`Como $b_n = \left(\frac{1}{${c}}\right)^{n}$, es una serie geométrica con $r = \frac{1}{${c}}$ y $|r| < 1$, así que $\sum b_n$ **converge**.`,
        ineq: r`El denominador de $a_n$ es ${plural(k, 'unidad', 'unidades')} mayor que el de $b_n$, así que $a_n$ es menor.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'conv',
    make: (rng) => {
      const k = rng.int(1, 8);
      return {
        a: fr('n', r`n^{3} + ${k}`),
        b: fr('1', 'n^{2}'),
        n0: 1,
        rel: 'le',
        bConv: true,
        bWhy: pSeries('2', true),
        ineq: r`Como $n^{3} + ${k} > n^{3}$, se tiene $\frac{n}{n^{3} + ${k}} < \frac{n}{n^{3}} = \frac{1}{n^{2}}$.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'conv',
    make: (rng) => {
      const c = rng.pick([2, 3]);
      return {
        a: fr(r`${c} + \cos n`, 'n^{2}'),
        b: fr(String(c + 1), 'n^{2}'),
        n0: 1,
        rel: 'le',
        bConv: true,
        bWhy: pSeries('2', true, String(c + 1)),
        ineq: r`Como $\cos n \le 1$, el numerador cumple $${c} + \cos n \le ${c + 1}$; el denominador es el mismo. Además $a_n > 0$ porque $\cos n \ge -1$ da $${c} + \cos n \ge ${c - 1} > 0$.`,
      };
    },
  },
  {
    lvl: 3,
    out: 'conv',
    make: () => ({
      a: fr('1', 'n!'),
      b: fr('1', '2^{n-1}'),
      n0: 1,
      rel: 'le',
      bConv: true,
      bWhy: r`Como $b_n = \left(\frac{1}{2}\right)^{n-1}$, es una serie geométrica con $r = \frac{1}{2}$ y $|r| < 1$, así que $\sum b_n$ **converge**.`,
      ineq: r`Para $n \ge 1$, $n! = 1 \cdot 2 \cdot 3 \cdots n \ge 1 \cdot 2 \cdot 2 \cdots 2 = 2^{n-1}$ (en cada factor desde el segundo, $k \ge 2$), así que $\frac{1}{n!} \le \frac{1}{2^{n-1}}$.`,
    }),
  },
  {
    lvl: 3,
    out: 'conv',
    make: () => ({
      a: fr(r`\ln n`, 'n^{3}'),
      b: fr('1', 'n^{2}'),
      n0: 2,
      rel: 'le',
      bConv: true,
      bWhy: pSeries('2', true),
      ineq: r`Para $n \ge 2$ se cumple $0 < \ln n < n$, así que $\frac{\ln n}{n^{3}} < \frac{n}{n^{3}} = \frac{1}{n^{2}}$.`,
    }),
  },
  {
    lvl: 3,
    out: 'conv',
    make: () => ({
      a: fr(r`\sen^{2} n`, 'n^{2}'),
      b: fr('1', 'n^{2}'),
      n0: 1,
      rel: 'le',
      bConv: true,
      bWhy: pSeries('2', true),
      ineq: r`Como $0 \le \sen^{2} n \le 1$, se tiene $0 \le \frac{\sen^{2} n}{n^{2}} \le \frac{1}{n^{2}}$.`,
    }),
  },
  /* --- divergen: a_n ≥ b_n y Σ b_n diverge --- */
  {
    lvl: 1,
    out: 'div',
    make: (rng) => {
      const c = rng.int(2, 4);
      return {
        a: fr('1', `${c}n - 1`),
        b: fr('1', `${c}n`),
        n0: 1,
        rel: 'ge',
        bConv: false,
        bWhy: r`Como $\sum \frac{1}{${c}n} = \frac{1}{${c}}\sum \frac{1}{n}$, es un múltiplo de la serie armónica (serie $p$ con $p = 1$), así que $\sum b_n$ **diverge**.`,
        ineq: r`El denominador de $a_n$ es una unidad menor que el de $b_n$, así que $a_n$ es mayor (y positivo, pues $${c}n - 1 \ge ${c - 1} > 0$).`,
      };
    },
  },
  {
    lvl: 1,
    out: 'div',
    make: () => ({
      a: fr('1', r`\sqrt{n}`),
      b: fr('1', 'n'),
      n0: 1,
      rel: 'ge',
      bConv: false,
      bWhy: pSeries('1', false),
      ineq: r`Para $n \ge 1$, $\sqrt{n} \le n$, así que $\frac{1}{\sqrt{n}} \ge \frac{1}{n}$.`,
    }),
  },
  {
    lvl: 2,
    out: 'div',
    make: (rng) => {
      const k = rng.int(1, 6);
      return {
        a: fr(`n + ${k}`, 'n^{2}'),
        b: fr('1', 'n'),
        n0: 1,
        rel: 'ge',
        bConv: false,
        bWhy: pSeries('1', false),
        ineq: r`Como $n + ${k} > n$, se tiene $\frac{n + ${k}}{n^{2}} > \frac{n}{n^{2}} = \frac{1}{n}$.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'div',
    make: (rng) => {
      const k = rng.int(1, 5);
      return {
        a: fr('1', r`\sqrt{n + ${k}}`),
        b: fr('1', `n + ${k}`),
        n0: 1,
        rel: 'ge',
        bConv: false,
        bWhy: r`$\sum \frac{1}{n + ${k}}$ es la serie armónica sin sus primeros $${k}$ términos: quitar o agregar un número finito de términos no cambia si diverge, así que $\sum b_n$ **diverge**.`,
        ineq: r`Para $n \ge 1$ se tiene $n + ${k} \ge 1$, y un número mayor o igual que $1$ cumple $\sqrt{n + ${k}} \le n + ${k}$; al invertir, $\frac{1}{\sqrt{n + ${k}}} \ge \frac{1}{n + ${k}}$.`,
      };
    },
  },
  {
    lvl: 3,
    out: 'div',
    make: () => ({
      a: fr(r`\ln n`, 'n'),
      b: fr('1', 'n'),
      n0: 3,
      rel: 'ge',
      bConv: false,
      bWhy: pSeries('1', false),
      ineq: r`Para $n \ge 3$ se cumple $\ln n \ge \ln 3 > 1$, así que $\frac{\ln n}{n} > \frac{1}{n}$.`,
    }),
  },
  {
    lvl: 3,
    out: 'div',
    make: () => ({
      a: fr('1', r`\ln n`),
      b: fr('1', 'n'),
      n0: 2,
      rel: 'ge',
      bConv: false,
      bWhy: pSeries('1', false),
      ineq: r`Para $n \ge 2$ se cumple $0 < \ln n < n$, y al invertir $\frac{1}{\ln n} > \frac{1}{n}$.`,
    }),
  },
  /* --- no concluye: a_n ≤ b_n pero Σ b_n diverge --- */
  {
    lvl: 1,
    out: 'incA',
    make: (rng) => {
      const k = rng.int(1, 5);
      return {
        a: fr('1', `n + ${k}`),
        b: fr('1', 'n'),
        n0: 1,
        rel: 'le',
        bConv: false,
        bWhy: pSeries('1', false),
        ineq: r`El denominador de $a_n$ es mayor que el de $b_n$, así que $a_n < b_n$.`,
      };
    },
  },
  {
    lvl: 1,
    out: 'incA',
    make: (rng) => {
      const k = rng.int(1, 6);
      return {
        a: fr('1', r`n^{2} + ${k}`),
        b: fr('1', 'n'),
        n0: 1,
        rel: 'le',
        bConv: false,
        bWhy: pSeries('1', false),
        ineq: r`Para $n \ge 1$, $n^{2} + ${k} > n$, así que $\frac{1}{n^{2} + ${k}} < \frac{1}{n}$.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'incA',
    make: (rng) => {
      const k = rng.int(1, 6);
      return {
        a: fr('n', r`n^{2} + ${k}`),
        b: fr('1', 'n'),
        n0: 1,
        rel: 'le',
        bConv: false,
        bWhy: pSeries('1', false),
        ineq: r`Como $n^{2} + ${k} > n^{2}$, se tiene $\frac{n}{n^{2} + ${k}} < \frac{n}{n^{2}} = \frac{1}{n}$.`,
      };
    },
  },
  {
    lvl: 3,
    out: 'incA',
    make: () => ({
      a: fr(r`\ln n`, 'n^{2}'),
      b: fr('1', 'n'),
      n0: 2,
      rel: 'le',
      bConv: false,
      bWhy: pSeries('1', false),
      ineq: r`Para $n \ge 2$ se cumple $0 < \ln n < n$, así que $\frac{\ln n}{n^{2}} < \frac{n}{n^{2}} = \frac{1}{n}$.`,
    }),
  },
  /* --- no concluye: a_n ≥ b_n pero Σ b_n converge --- */
  {
    lvl: 1,
    out: 'incB',
    make: (rng) => {
      const c = rng.int(2, 3);
      return {
        a: fr('1', `${c}^{n} - 1`),
        b: fr('1', `${c}^{n}`),
        n0: 1,
        rel: 'ge',
        bConv: true,
        bWhy: r`Como $b_n = \left(\frac{1}{${c}}\right)^{n}$, es una serie geométrica con $r = \frac{1}{${c}}$ y $|r| < 1$, así que $\sum b_n$ **converge**.`,
        ineq: r`El denominador de $a_n$ es una unidad menor que el de $b_n$ (y positivo), así que $a_n > b_n$.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'incB',
    make: (rng) => {
      const k = rng.int(1, 3);
      return {
        a: fr('1', r`n^{2} - ${k}`),
        b: fr('1', 'n^{2}'),
        n0: 2,
        rel: 'ge',
        bConv: true,
        bWhy: pSeries('2', true),
        ineq: r`Para $n \ge 2$ se tiene $0 < n^{2} - ${k} < n^{2}$, así que $\frac{1}{n^{2} - ${k}} > \frac{1}{n^{2}}$.`,
      };
    },
  },
  {
    lvl: 2,
    out: 'incB',
    make: () => ({
      a: fr('1', r`\sqrt{n}`),
      b: fr('1', r`n\sqrt{n}`),
      n0: 1,
      rel: 'ge',
      bConv: true,
      bWhy: r`Como $n\sqrt{n} = n^{3/2}$, es una serie $p$ con $p = \frac{3}{2} > 1$, así que $\sum b_n$ **converge**.`,
      ineq: r`Para $n \ge 1$, $\sqrt{n} \le n\sqrt{n}$, así que $\frac{1}{\sqrt{n}} \ge \frac{1}{n\sqrt{n}}$.`,
    }),
  },
  {
    lvl: 2,
    out: 'incB',
    make: () => ({
      a: fr('n + 1', 'n^{3}'),
      b: fr('1', 'n^{2}'),
      n0: 1,
      rel: 'ge',
      bConv: true,
      bWhy: pSeries('2', true),
      ineq: r`Como $\frac{n + 1}{n^{3}} = \frac{1}{n^{2}} + \frac{1}{n^{3}}$, $a_n$ es $b_n$ más una cantidad positiva: $a_n > b_n$.`,
    }),
  },
];

const OPT_DIRECT = [
  r`Converge, porque $0 \le a_n \le b_n$ y $\sum b_n$ converge`,
  r`Diverge, porque $a_n \ge b_n \ge 0$ y $\sum b_n$ diverge`,
  r`No se puede concluir: $a_n \le b_n$, pero $\sum b_n$ diverge`,
  r`No se puede concluir: $a_n \ge b_n$, pero $\sum b_n$ converge`,
];
const OUT_INDEX: Record<Out, number> = { conv: 0, div: 1, incA: 2, incB: 3 };

function directa(rng: Rng, level: Level): Problem {
  const out = rng.pick<Out>(['conv', 'div', 'incA', 'incB']);
  const pool = ENTRIES.filter((e) => e.out === out && (level === 1 ? e.lvl === 1 : level === 2 ? e.lvl <= 2 : e.lvl >= 2));
  const fam = rng.pick(pool).make(rng);
  const relTex = fam.rel === 'le' ? r`\le` : r`\ge`;

  const finalText = {
    conv: r`Como $0 \le a_n \le b_n$ para todo $n \ge ${fam.n0}$ y $\sum b_n$ **converge**, la comparación directa dice que $\sum a_n$ **converge**.`,
    div: r`Como $a_n \ge b_n \ge 0$ para todo $n \ge ${fam.n0}$ y $\sum b_n$ **diverge**, la comparación directa dice que $\sum a_n$ **diverge**.`,
    incA: r`Tener $a_n \le b_n$ solo ayuda cuando $\sum b_n$ converge. Aquí $\sum b_n$ diverge: que $a_n$ sea menor que algo infinito no dice nada. **Esta comparación no permite concluir** (otra prueba, como la comparación en el límite, sí podría).`,
    incB: r`Tener $a_n \ge b_n$ solo ayuda cuando $\sum b_n$ diverge. Aquí $\sum b_n$ converge: que $a_n$ sea mayor que algo finito no dice nada. **Esta comparación no permite concluir** (otra prueba, como la comparación en el límite, sí podría).`,
  }[out];

  return {
    variant: 'directa',
    statement: r`Se quiere estudiar la serie $${sumTex(r`a_n`, fam.n0)}$ con $a_n = ${fam.a}$ usando la prueba de comparación directa con la serie $${sumTex(r`b_n`, fam.n0)}$, donde $b_n = ${fam.b}$. ¿Qué se puede concluir?`,
    answer: ans.choice(OPT_DIRECT, OUT_INDEX[out]),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Primero decide si $\sum b_n$ converge o diverge: ¿es geométrica o es una serie $p$?`,
      r`Después compara $a_n$ con $b_n$ para $n \ge ${fam.n0}$: ¿cuál es mayor? La prueba solo concluye si $a_n \le b_n$ con $\sum b_n$ convergente, o si $a_n \ge b_n$ con $\sum b_n$ divergente.`,
    ],
    solution: [
      step(r`Primero identifica cómo se comporta la serie de comparación $\sum b_n$, con $b_n = ${fam.b}$.`, undefined, {
        prompt: r`¿Converge o diverge $\sum b_n$?`,
        answer: convDiv(fam.bConv),
      }),
      step(fam.bWhy),
      step(r`Compara $a_n$ con $b_n$ término a término, para $n \ge ${fam.n0}$. ${fam.ineq}`, r`${fam.a} ${relTex} ${fam.b}`, {
        prompt: r`Para $n \ge ${fam.n0}$, ¿qué relación se cumple entre $a_n$ y $b_n$?`,
        answer: ans.choice([r`$a_n \le b_n$`, r`$a_n \ge b_n$`, r`$a_n = b_n$`], fam.rel === 'le' ? 0 : 1, { fixedOrder: true }),
      }),
      step(finalText),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: comparación en el límite (se calcula L)                        */
/* -------------------------------------------------------------------------- */

/** Resultado «converge/diverge» de una serie p con exponente p (racional). */
const pConv = (p: Frac): boolean => p.cmp(1) > 0;

function limitePoly(rng: Rng, level: Level): Problem {
  let s = F(1);
  let m = F(2);
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      s = F(rng.pick([0, 1]));
      m = F(rng.pick([2, 3]));
    } else if (level === 2) {
      s = F(rng.pick([1, 2]));
      m = F(rng.pick([2, 3, 4]));
    } else {
      s = rng.pick([F(1, 2), F(1), F(3, 2), F(2)]);
      m = rng.pick([F(3, 2), F(2), F(5, 2), F(3), F(4)]);
    }
    if (m.sub(s).cmp(0) > 0 && m.sub(s).cmp(Frac.of(7, 2)) <= 0 && m.sub(s).cmp(Frac.of(1, 2)) >= 0) break;
  }
  const p = m.sub(s);
  let alpha = rng.int(1, 6);
  let gamma = rng.int(1, 6);
  for (let i = 0; i < 50 && level >= 2 && alpha === gamma; i++) gamma = rng.int(1, 6);
  if (level >= 2 && alpha === gamma) gamma = alpha + 1;
  const beta = rng.int(1, 7);
  const delta = rng.int(1, 7);
  // En el nivel 3 un término puede restar, siempre que el coeficiente principal lo supere (términos positivos).
  const sb = level === 3 && alpha > beta && rng.bool(0.35) ? -beta : beta;
  const sd = level === 3 && gamma > delta && rng.bool(0.35) ? -delta : delta;

  const num: PT[] = s.isZero() ? [{ c: alpha, e: s }] : [{ c: alpha, e: s }, { c: sb, e: F(0) }];
  const den: PT[] = [{ c: gamma, e: m }, { c: sd, e: F(0) }];
  // Cociente a_n / b_n = n^p · a_n
  const numR: PT[] = s.isZero() ? [{ c: alpha, e: m }] : [{ c: alpha, e: m }, { c: sb, e: p }];
  const a = fr(polyTex(num), polyTex(den));
  const b = fr('1', nPowTex(p));
  const L = F(alpha, gamma);
  const conv = pConv(p);
  const concIdx = conv ? 0 : 1;
  const pTex = fmt.num(p);

  return {
    variant: 'limite',
    statement: r`Para decidir si $${sumTex('a_n')}$ con $a_n = ${a}$ converge, se aplica la comparación en el límite con $${sumTex('b_n')}$, donde $b_n = ${b}$. Calcula $L = \lim_{n\to\infty} \frac{a_n}{b_n}$ (como entero o fracción simplificada) y concluye.`,
    answer: ans.multi([
      [r`$L =$`, fracAns(L)],
      [r`Conclusión sobre $\sum a_n$`, concl(concIdx)],
    ]),
    oracle: { kind: 'limit', f: `(${polyEx(num)})/(${polyEx(den)})*${nPowEx(p)}`, var: 'n', at: 'inf', part: 0 },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      r`Escribe $\frac{a_n}{b_n}$ como una sola fracción multiplicando $a_n$ por $${nPowTex(p)}$ (el inverso de $b_n$).`,
      r`Para $n$ grande, en el numerador y en el denominador solo importa el término de mayor potencia; los demás se vuelven despreciables.`,
    ],
    traps: alpha === gamma ? undefined : [
      { answer: [F(gamma, alpha).toExpr(), concIdx], message: r`Invertiste el cociente: $L$ es el límite de $\frac{a_n}{b_n}$, con el coeficiente de $a_n$ arriba.` },
    ],
    solution: [
      step(
        r`La serie de comparación $\sum b_n$ es una serie $p$ con $p = ${pTex}$, ${conv ? 'y como $p > 1$ **converge**' : p.equals(1) ? 'la serie armónica, que **diverge**' : 'y como $p \\le 1$ **diverge**'}. Ambas series tienen términos positivos.`,
      ),
      step(
        r`Forma el cociente $\frac{a_n}{b_n}$: dividir entre $b_n$ es multiplicar por $${nPowTex(p)}$.`,
        r`\frac{a_n}{b_n} = ${a} \cdot ${nPowTex(p)} = ${fr(polyTex(numR), polyTex(den))}`,
      ),
      step(
        r`Para $n$ muy grande dominan los términos de mayor potencia (el resto, al dividir entre ella, tiende a $0$). Arriba y abajo la mayor potencia es $${nPowTex(m)}$.`,
        r`L = \lim_{n\to\infty} ${fr(polyTex(numR), polyTex(den))} = ${gamma === 1 ? String(alpha) : fr(String(alpha), String(gamma))}${gamma === 1 || gcd(alpha, gamma) === 1 ? '' : r` = ${fmt.num(L)}`}`,
        { prompt: r`¿Cuál es la mayor potencia de $n$ en el denominador de $\frac{a_n}{b_n}$ (exponente)?`, answer: ans.frac(m) },
      ),
      step(
        r`Como $0 < L < \infty$, las dos series hacen lo mismo. $\sum b_n$ ${conv ? 'converge' : 'diverge'}, por lo tanto $\sum a_n$ **${conv ? 'converge' : 'diverge'}**.`,
      ),
    ],
  };
}

function limiteExp(rng: Rng, level: Level): Problem {
  let u = 2;
  let v = 3;
  for (let i = 0; i < 100; i++) {
    u = rng.int(2, 5);
    v = rng.int(2, 5);
    if (u !== v && gcd(u, v) === 1) break;
  }
  if (u === v || gcd(u, v) !== 1) [u, v] = [2, 3];
  // En el nivel 2 la serie de comparación casi siempre converge.
  if (u > v && level === 2 && rng.bool(0.7)) [u, v] = [v, u];
  const alpha = rng.int(1, 5);
  let gamma = rng.int(1, 5);
  for (let i = 0; i < 50 && gamma === alpha; i++) gamma = rng.int(1, 5);
  if (gamma === alpha) gamma = alpha + 1;
  const beta = rng.int(1, 6);
  const delta = rng.int(1, 6);
  const L = F(alpha, gamma);
  const conv = u < v;
  const concIdx = conv ? 0 : 1;
  // Coeficiente por potencia: «2\cdot 3^{n}» (nunca «23^{n}», que se leería como 23).
  const cpow = (c: number, base: number): string => (c === 1 ? `${base}^{n}` : r`${c}\cdot ${base}^{n}`);
  const a = fr(`${cpow(alpha, u)} + ${beta}`, `${cpow(gamma, v)} + ${delta}`);
  const ratio = r`\left(\frac{${u}}{${v}}\right)^{n}`;

  return {
    variant: 'limite',
    statement: r`Para decidir si $${sumTex('a_n')}$ con $a_n = ${a}$ converge, se aplica la comparación en el límite con la serie $${sumTex('b_n')}$, donde $b_n = ${ratio}$. Calcula $L = \lim_{n\to\infty} \frac{a_n}{b_n}$ (como entero o fracción simplificada) y concluye.`,
    answer: ans.multi([
      [r`$L =$`, fracAns(L)],
      [r`Conclusión sobre $\sum a_n$`, concl(concIdx)],
    ]),
    oracle: { kind: 'limit', f: `(${alpha} + ${beta}/${u}^n)/(${gamma} + ${delta}/${v}^n)`, var: 'n', at: 'inf', part: 0 },
    seconds: 130,
    hints: [
      r`Divide $a_n$ entre $b_n$ y multiplica numerador y denominador por lo necesario para que solo queden términos del tipo $\frac{\text{constante}}{\text{base}^n}$.`,
      r`Recuerda que $\frac{c}{k^{n}} \to 0$ cuando $k > 1$.`,
    ],
    traps: [
      { answer: [F(gamma, alpha).toExpr(), concIdx], message: r`Invertiste el cociente: $L$ es el límite de $\frac{a_n}{b_n}$, con el coeficiente de $a_n$ arriba.` },
    ],
    solution: [
      step(
        r`La serie de comparación es geométrica con $r = \frac{${u}}{${v}}$: ${conv ? 'como $|r| < 1$, **converge**' : 'como $r > 1$, **diverge**'}. Ambas series tienen términos positivos.`,
      ),
      step(
        r`Forma el cociente $\frac{a_n}{b_n}$ y divide numerador y denominador entre $${u}^{n}\cdot ${v}^{n}$.`,
        r`\frac{a_n}{b_n} = \frac{(${cpow(alpha, u)} + ${beta})\,${v}^{n}}{${u}^{n}\,(${cpow(gamma, v)} + ${delta})} = \frac{${alpha} + \frac{${beta}}{${u}^{n}}}{${gamma} + \frac{${delta}}{${v}^{n}}}`,
      ),
      step(
        r`Cuando $n \to \infty$, $\frac{${beta}}{${u}^{n}} \to 0$ y $\frac{${delta}}{${v}^{n}} \to 0$ porque las bases son mayores que $1$.`,
        r`L = \frac{${alpha} + 0}{${gamma} + 0} = ${fmt.num(L)}`,
        { prompt: r`¿A qué valor tiende $\frac{${beta}}{${u}^{n}}$ cuando $n \to \infty$?`, answer: ans.num(0) },
      ),
      step(
        r`Como $0 < L < \infty$, las dos series hacen lo mismo. $\sum b_n$ ${conv ? 'converge' : 'diverge'}, por lo tanto $\sum a_n$ **${conv ? 'converge' : 'diverge'}**.`,
      ),
    ],
  };
}

function limite(rng: Rng, level: Level): Problem {
  return level >= 2 && rng.bool(0.3) ? limiteExp(rng, level) : limitePoly(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir la serie p adecuada para la comparación en el límite    */
/* -------------------------------------------------------------------------- */

function eligeSerie(rng: Rng, level: Level): Problem {
  const radical = level >= 2 && rng.bool(level === 2 ? 0.5 : 0.7);
  let a: string;
  let p: Frac;
  let behave: string;
  let denBehave: string;
  let denExp: Frac;

  if (!radical) {
    let s = 1;
    let m = 3;
    for (let i = 0; i < 100; i++) {
      s = rng.int(1, level === 1 ? 2 : 3);
      m = rng.int(2, level === 1 ? 4 : 5);
      if (m - s >= 1 && m - s <= 3) break;
    }
    const alpha = rng.int(1, 5);
    const gamma = rng.int(1, 5);
    const beta = rng.int(1, 6);
    const j = rng.int(1, m - 1);
    const delta = rng.int(1, 5);
    const eps = rng.int(1, 7);
    const sd = level === 3 && gamma > delta && rng.bool(0.4) ? -delta : delta;
    const num: PT[] = [{ c: alpha, e: F(s) }, { c: beta, e: F(0) }];
    const den: PT[] = [{ c: gamma, e: F(m) }, { c: sd, e: F(j) }, { c: eps, e: F(0) }];
    a = fr(polyTex(num), polyTex(den));
    p = F(m - s);
    denExp = F(m);
    behave = r`el numerador se parece a $${polyTex([{ c: alpha, e: F(s) }])}$ y el denominador a $${polyTex([{ c: gamma, e: F(m) }])}$`;
    denBehave = r`\frac{${polyTex([{ c: alpha, e: F(s) }])}}{${polyTex([{ c: gamma, e: F(m) }])}}`;
  } else {
    let s = F(1);
    let m = 4;
    for (let i = 0; i < 100; i++) {
      s = level === 2 ? F(rng.pick([0, 1, 2])) : rng.pick([F(0), F(1, 2), F(1), F(3, 2), F(2)]);
      m = rng.int(3, 7);
      if (F(m, 2).sub(s).cmp(0) > 0 && F(m, 2).sub(s).cmp(3) <= 0) break;
    }
    const alpha = rng.int(1, 5);
    const gamma = rng.int(2, 7);
    const beta = rng.int(1, 6);
    const delta = rng.int(1, 7);
    const num: PT[] = s.isZero() ? [{ c: alpha, e: s }] : [{ c: alpha, e: s }, { c: beta, e: F(0) }];
    const rad = polyTex([{ c: gamma, e: F(m) }, { c: delta, e: F(0) }]);
    a = fr(polyTex(num), r`\sqrt{${rad}}`);
    p = F(m, 2).sub(s);
    denExp = F(m, 2);
    behave = r`el numerador se parece a $${polyTex([{ c: alpha, e: s }])}$ y el denominador a $\sqrt{${polyTex([{ c: gamma, e: F(m) }])}} = \sqrt{${gamma}}\,${nPowTex(denExp)}$`;
    denBehave = '';
  }
  const conv = pConv(p);
  const concIdx = conv ? 0 : 1;
  const pTex = fmt.num(p);

  return {
    variant: 'elige-serie',
    statement: r`Para estudiar $${sumTex('a_n')}$ con $a_n = ${a}$ mediante la comparación en el límite, se busca una serie $p$, $b_n = \frac{1}{n^{p}}$, tal que $\frac{a_n}{b_n}$ tienda a un número positivo. Halla ese valor de $p$ (entero o fracción simplificada) y concluye sobre $\sum a_n$.`,
    answer: ans.multi([
      [r`$p =$`, fracAns(p)],
      [r`Conclusión sobre $\sum a_n$`, concl(concIdx)],
    ]),
    seconds: 110,
    hints: [
      radical
        ? r`Para $n$ grande, $a_n$ se comporta como el cociente de los términos de mayor potencia. Un radical cuenta como una potencia fraccionaria: $\sqrt{n^{m}} = n^{m/2}$.`
        : r`Para $n$ grande, $a_n$ se comporta como el cociente de los términos de mayor potencia del numerador y del denominador.`,
      r`Si $a_n$ se parece a $\frac{c}{n^{p}}$, esa serie $p$ es la que debes comparar.`,
    ],
    solution: [
      step(
        r`Para $n$ grande solo importan los términos de mayor potencia: ${behave}.`,
        undefined,
        { prompt: radical ? r`¿Con qué potencia de $n$ se comporta el denominador (exponente)?` : r`¿Cuál es la mayor potencia de $n$ en el denominador?`, answer: ans.frac(denExp) },
      ),
      step(
        radical
          ? r`Al dividir, $a_n$ se comporta como una constante entre $${nPowTex(p)}$: el exponente es la potencia del denominador menos la del numerador.`
          : r`Al dividir, $a_n$ se comporta como $${denBehave}$, que es una constante entre $${nPowTex(p)}$: el exponente es la potencia del denominador menos la del numerador.`,
        r`p = ${fmt.num(p)}`,
      ),
      step(
        r`Con $b_n = \frac{1}{${nPowTex(p)}}$ el cociente $\frac{a_n}{b_n}$ tiende a una constante positiva, así que $\sum a_n$ y $\sum b_n$ hacen lo mismo. La serie $p$ con $p = ${pTex}$ ${conv ? 'tiene $p > 1$: **converge**' : p.equals(1) ? 'es la armónica: **diverge**' : 'tiene $p \\le 1$: **diverge**'}.`,
      ),
      step(r`Por la comparación en el límite, $\sum a_n$ **${conv ? 'converge' : 'diverge'}**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series/comparacion',

  lesson: {
    intro: r`A veces no sabes sumar una serie, pero sí puedes **compararla** con otra cuyo comportamiento ya conoces. Si los términos de tu serie quedan por debajo de los de una serie convergente, la tuya converge; si quedan por encima de los de una divergente, la tuya diverge. Cuando la desigualdad no sale, la comparación en el límite mira el cociente de los términos. Las series de referencia son la geométrica y la serie $p$.`,

    visual: {
      text: r`En la primera figura, los puntos \rojo{rojos} son los términos de $b_n = \frac{1}{n^{2}}$ (una serie que sabes que converge) y los \azul{azules} son los de $a_n = \frac{1}{n^{2} + 1}$. Fíjate: cada punto \azul{azul} queda **debajo** de su compañero \rojo{rojo}, es decir $0 < \azul{a_n} \le \rojo{b_n}$. Si la suma de lo de arriba es finita, la de abajo también lo es.

La tabla resume los cuatro casos posibles. Solo dos permiten concluir: «por debajo de una convergente» y «por encima de una divergente». En los otros dos, la desigualdad apunta hacia el lado que no informa.`,
      figures: [
        {
          figure: graph({
            x: [0, 9],
            y: [0, 1.15],
            fns: [
              { expr: '1/x^2', color: 'rojo', domain: [1, 9], label: r`b_n` },
              { expr: '1/(x^2 + 1)', color: 'azul', domain: [1, 9], label: r`a_n` },
            ],
            points: [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [
              { x: n, y: `1/${n}^2`, color: 'rojo' as const },
              { x: n, y: `1/(${n}^2 + 1)`, color: 'azul' as const },
            ]),
            xLabel: 'n',
            alt: `Dos sucesiones de puntos que bajan hacia cero. Los puntos rojos, de b sub n igual a uno entre n al cuadrado, quedan siempre por encima de los azules, de a sub n igual a uno entre n al cuadrado más uno.`,
          }),
          caption: r`Cada término \azul{azul} es menor que el \rojo{rojo} del mismo $n$: $\azul{a_n} \le \rojo{b_n}$.`,
        },
        {
          figure: table({
            headers: [r`Desigualdad`, r`$\sum b_n$`, r`¿Qué pasa con $\sum a_n$?`],
            rows: [
              [r`$0 \le a_n \le b_n$`, 'converge', 'converge'],
              [r`$a_n \ge b_n \ge 0$`, 'diverge', 'diverge'],
              [r`$0 \le a_n \le b_n$`, 'diverge', 'no se sabe'],
              [r`$a_n \ge b_n \ge 0$`, 'converge', 'no se sabe'],
            ],
            alt: `Tabla de cuatro casos de la comparación directa. Menor o igual que una serie convergente: converge. Mayor o igual que una divergente: diverge. Menor que una divergente o mayor que una convergente: no se sabe.`,
          }),
          caption: r`Solo «por debajo de una convergente» y «por encima de una divergente» concluyen.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en dos pilas infinitas de monedas. Si cada moneda de tu pila es más delgada que la moneda que ocupa el mismo lugar en otra pila que ya sabes que tiene altura finita, entonces tu pila también tiene altura finita. Eso es la comparación directa: si los términos de tu serie son positivos y menores o iguales que los de una serie convergente, tu serie converge. Y al revés: si son mayores o iguales que los de una serie divergente, tu serie diverge. Cuidado con la dirección. Ser más pequeño que algo infinito no te dice nada, y ser más grande que algo finito tampoco. Cuando la desigualdad es incómoda, usas la comparación en el límite: divides, término a término, tu serie entre la de comparación. Si ese cociente se acerca a un número positivo, las dos series hacen lo mismo: o ambas convergen o ambas divergen. Tus series de referencia favoritas son la geométrica y la serie pe.',
      mnemonic: 'Más chica que una finita, finita; más grande que una infinita, infinita.',
      selfTalk: 'Explica en voz alta por qué la serie de uno entre n más uno no se puede decidir comparándola directamente con la serie armónica, aunque cada término sea menor.',
    },

    reading: {
      text: r`**Comparación directa.** Sean $\sum a_n$ y $\sum b_n$ series con $0 \le a_n \le b_n$ para todo $n \ge N$.

- Si $\sum b_n$ converge, entonces $\sum a_n$ converge.
- Si $\sum a_n$ diverge, entonces $\sum b_n$ diverge. De forma equivalente: si $a_n \ge b_n \ge 0$ y $\sum b_n$ diverge, $\sum a_n$ diverge.

**Comparación en el límite.** Sean $a_n > 0$ y $b_n > 0$, y $L = \lim_{n\to\infty} \frac{a_n}{b_n}$.

- Si $0 < L < \infty$, ambas series convergen o ambas divergen.
- Si $L = 0$ y $\sum b_n$ converge, $\sum a_n$ converge.
- Si $L = \infty$ y $\sum b_n$ diverge, $\sum a_n$ diverge.

**Procedimiento.**

1. Comprueba que los términos son positivos.
2. Elige una serie conocida $\sum b_n$ (geométrica o serie $p$) que se parezca a $a_n$ para $n$ grande: toma los términos de mayor potencia.
3. Verifica la desigualdad (directa) o calcula $L$ (en el límite).
4. Concluye citando las hipótesis.

**Notas.** Las pruebas valen si la condición se cumple desde cierto $N$: los primeros términos no importan. Si la desigualdad apunta en el sentido que no informa, no se concluye nada: prueba otra comparación.`,
      terms: [
        { term: 'Serie de comparación', def: r`Serie $\sum b_n$ de comportamiento conocido (geométrica o serie $p$) con la que se compara $\sum a_n$.` },
        { term: 'Comparación en el límite', def: r`Prueba que usa $L = \lim \frac{a_n}{b_n}$: con $0 < L < \infty$ las dos series se comportan igual.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $a$ cambia la serie \azul{$a_n = \frac{1}{n^{2} + a}$} y compárala con \rojo{$b_n = \frac{1}{n^{2}}$}. Primero **predice**: si $a = 0$, ¿cómo se ven las dos curvas? Luego mueve $a$ hasta $6$ y observa el cociente $\frac{a_n}{b_n}$ para $n = 10$. Después, sin la herramienta, toma $\frac{1}{n^{2}}$ y $\frac{1}{n}$ y escribe los primeros cinco términos de cada una: ¿qué serie queda por debajo? ¿Sirve eso para decidir si $\sum \frac{1}{n^{2}}$ converge? Anota qué pasaría si la serie de arriba divergiera.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 6, step: 1, value: 2 }],
        graph: graph({
          x: [0, 9],
          y: [0, 1.15],
          fns: [
            { expr: '1/x^2', color: 'rojo', domain: [1, 9], label: r`b_n` },
            { expr: '1/(x^2 + a)', color: 'azul', domain: [1, 9], label: r`a_n` },
          ],
          points: [
            { x: 1, y: '1', color: 'rojo' },
            { x: 1, y: '1/(1 + a)', color: 'azul' },
            { x: 2, y: '1/4', color: 'rojo' },
            { x: 2, y: '1/(4 + a)', color: 'azul' },
            { x: 3, y: '1/9', color: 'rojo' },
            { x: 3, y: '1/(9 + a)', color: 'azul' },
          ],
          xLabel: 'n',
          alt: `Curva roja de uno entre n al cuadrado y curva azul de uno entre n al cuadrado más a, con puntos marcados en n igual a uno, dos y tres. La azul queda por debajo de la roja.`,
        }),
        readouts: [
          { label: r`$b_{3} - a_{3}$`, expr: '1/9 - 1/(9 + a)', decimals: 4 },
          { label: r`Cociente $\frac{a_{10}}{b_{10}}$`, expr: '100/(100 + a)', decimals: 3 },
        ],
        prompt: r`Mueve $a$. La curva \azul{azul} nunca pasa por encima de la \rojo{roja}, y el cociente $\frac{a_n}{b_n}$ se acerca a $1$ al crecer $n$.`,
      },
    },

    formulas: [
      r`0 \le a_n \le b_n,\ \sum b_n \text{ converge} \;\Rightarrow\; \sum a_n \text{ converge}`,
      r`a_n \ge b_n \ge 0,\ \sum b_n \text{ diverge} \;\Rightarrow\; \sum a_n \text{ diverge}`,
      r`L = \lim_{n\to\infty} \frac{a_n}{b_n},\ 0 < L < \infty \;\Rightarrow\; \sum a_n \text{ y } \sum b_n \text{ hacen lo mismo}`,
    ],

    mistakes: [
      {
        wrong: r`«$\frac{1}{n + 1} \le \frac{1}{n}$ y $\sum \frac{1}{n}$ diverge, así que $\sum \frac{1}{n + 1}$ diverge».`,
        right: r`Con esa desigualdad no se concluye nada; para decidir usa la comparación en el límite con $\frac{1}{n}$ ($L = 1$).`,
        why: r`Estar por debajo de una serie divergente no informa: hay series más pequeñas que convergen y otras que divergen. Para concluir divergencia necesitas estar por **encima** de una divergente.`,
      },
      {
        wrong: r`«Como $L = \lim \frac{a_n}{b_n} = 0$, las dos series hacen lo mismo».`,
        right: r`Solo si $0 < L < \infty$. Con $L = 0$ únicamente se concluye si $\sum b_n$ converge.`,
        why: r`Con $L = 0$, $a_n$ es mucho menor que $b_n$: eso ayuda si $b_n$ converge, pero no si diverge.`,
      },
      {
        wrong: r`«$\frac{1}{n^{2} - 1} \le \frac{1}{n^{2}}$, y la segunda converge, así que la primera converge».`,
        right: r`$\frac{1}{n^{2} - 1} \ge \frac{1}{n^{2}}$ para $n \ge 2$, así que la comparación directa no concluye (con la del límite sí).`,
        why: r`Restar al denominador lo hace **más pequeño**, y la fracción más grande. Prueba con un valor, como $n = 2$: $\frac{1}{3} > \frac{1}{4}$.`,
      },
    ],

    realWorld: r`Comparar con una serie conocida es la forma habitual de comprobar que una suma infinita es finita sin calcularla, por ejemplo al verificar que las probabilidades de un modelo suman un valor finito.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'limite':
        return limite(rng, level);
      case 'elige-serie':
        return eligeSerie(rng, level);
      default:
        return directa(rng, level);
    }
  },
});
