/**
 * Estrategia para probar series: reconocer la forma de a_n, elegir la prueba adecuada y aplicarla.
 */
import { defineTopic, r, ans, step, fmt, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import { F, convDiv, fr, nPowTex, sumTex } from './_series-b';

const VARIANTS = ['elige-prueba', 'conclusion', 'suma'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Catálogo de pruebas                                                        */
/* -------------------------------------------------------------------------- */

type TId = 'div' | 'geo' | 'p' | 'int' | 'cmp' | 'alt' | 'rat' | 'root';

const NAME: Record<TId, string> = {
  div: 'Prueba de la divergencia',
  geo: 'Serie geométrica',
  p: 'Serie p',
  int: 'Prueba de la integral',
  cmp: 'Pruebas de comparación',
  alt: 'Serie alternante',
  rat: 'Prueba de la razón',
  root: 'Prueba de la raíz',
};

/** Cuándo sí se usa cada una (verdadero siempre; sirve para descartar). */
const WHEN: Record<TId, string> = {
  div: r`detecta divergencia cuando $a_n \not\to 0$; si $a_n \to 0$ no concluye nada`,
  geo: r`solo aplica si $a_n = a\,r^{n}$ (cada término es el anterior por una constante)`,
  p: r`solo aplica si $a_n = \frac{1}{n^{p}}$ con $p$ constante`,
  int: r`exige $a_n = f(n)$ con $f$ positiva, continua y decreciente, y una integral que se pueda calcular`,
  cmp: r`sirve cuando $a_n$ es positivo y se parece a una serie conocida (geométrica o $p$)`,
  alt: r`exige signos que se alternan y, además, que $b_n$ sea decreciente con $b_n \to 0$ (si $b_n \not\to 0$ no concluye convergencia: ahí manda la divergencia)`,
  rat: r`conviene con factoriales o con exponenciales $c^{n}$; si $L = 1$ no concluye`,
  root: r`conviene cuando todo el término está elevado a la $n$`,
};

/* -------------------------------------------------------------------------- */
/*  Familias de series                                                         */
/* -------------------------------------------------------------------------- */

interface Inst {
  a: string;
  n0: number;
  test: TId;
  conv: boolean;
  /** Pruebas candidatas a distractor (ninguna es la mejor ni se puede aplicar bien). */
  distract: TId[];
  /** Por qué la forma de a_n sugiere esa prueba (RichText). */
  why: string;
  /** Hipótesis y cómo se verifican (RichText). */
  hyp: string;
  /** Cálculo clave, en LaTeX. */
  calc: string;
  ask: { prompt: string; answer: SimpleAnswer };
  /** Conclusión (RichText). */
  concl: string;
}

interface Fam {
  lvl: 1 | 2 | 3;
  make: (rng: Rng) => Inst;
}

const c1 = (x: number): string => (x === 1 ? '' : String(x));

const nFor = (k: number): number => {
  let n = 1;
  while (n * (n + 1) < k) n++;
  return n;
};

const COMMON_DIST: TId[] = ['geo', 'p', 'alt', 'int'];

const FAMS: Fam[] = [
  /* ---------------- divergencia ---------------- */
  {
    lvl: 1,
    make: (rng) => {
      const al = rng.int(1, 5);
      const ga = rng.int(2, 6);
      const be = rng.int(1, 6);
      const de = rng.int(1, 6);
      const L = F(al, ga);
      return {
        a: fr(`${al === 1 ? '' : al}n + ${be}`, `${ga}n + ${de}`),
        n0: 1,
        test: 'div',
        conv: false,
        distract: ['alt', 'p', 'geo', 'int'],
        why: r`$a_n$ es un cociente de polinomios del mismo grado: sus términos se acercan a un número distinto de $0$ (el cociente de los coeficientes principales).`,
        hyp: r`La prueba de la divergencia no pide hipótesis: solo hay que calcular $\lim a_n$. Divide numerador y denominador entre $n$.`,
        calc: r`\lim_{n\to\infty} a_n = \lim_{n\to\infty} \frac{${al} + ${be}/n}{${ga} + ${de}/n} = ${fmt.frac(al, ga)}`,
        ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} a_n$?`, answer: ans.frac(L) },
        concl: r`Como $\lim a_n = ${fmt.num(L)} \ne 0$, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 2,
    make: (rng) => {
      const k = rng.int(1, 8);
      return {
        a: fr('n', r`\sqrt{n^{2} + ${k}}`),
        n0: 1,
        test: 'div',
        conv: false,
        distract: ['alt', 'p', 'geo', 'int'],
        why: r`El numerador y el denominador crecen igual de rápido ($\sqrt{n^{2} + ${k}} \approx n$): los términos se acercan a un número distinto de $0$.`,
        hyp: r`La prueba de la divergencia no pide hipótesis: solo hay que calcular $\lim a_n$. Divide numerador y denominador entre $n$.`,
        calc: r`\lim_{n\to\infty} a_n = \lim_{n\to\infty} \frac{1}{\sqrt{1 + ${k}/n^{2}}} = 1`,
        ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} a_n$?`, answer: ans.num(1) },
        concl: r`Como $\lim a_n = 1 \ne 0$, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 2,
    make: (rng) => {
      const k = rng.int(1, 5);
      return {
        a: r`(-1)^{n}\,${fr('n', `n + ${k}`)}`,
        n0: 1,
        test: 'div',
        conv: false,
        distract: ['alt', 'geo', 'p', 'int'],
        why: r`Aunque los signos alternan, el tamaño $|a_n| = \frac{n}{n + ${k}}$ se acerca a $1$: los términos no se acercan a $0$.`,
        hyp: r`La prueba de la serie alternante exigiría $b_n \to 0$ y aquí falla; la prueba de la divergencia no pide hipótesis: solo hay que ver que $a_n \not\to 0$.`,
        calc: r`\lim_{n\to\infty} |a_n| = \lim_{n\to\infty} \frac{1}{1 + ${k}/n} = 1 \ne 0`,
        ask: { prompt: r`¿A qué valor tiende $|a_n|$?`, answer: ans.num(1) },
        concl: r`Como $|a_n| \to 1$, $a_n$ no tiende a $0$ (oscila cerca de $1$ y $-1$), y la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 3,
    make: () => ({
      a: r`\left(1 + \frac{1}{n}\right)^{n}`,
      n0: 1,
      test: 'div',
      conv: false,
      distract: ['geo', 'p', 'alt', 'int'],
      why: r`Los términos son $\left(1 + \frac{1}{n}\right)^{n}$, que se acerca a $e$, no a $0$.`,
      hyp: r`La prueba de la divergencia no pide hipótesis: solo hay que calcular $\lim a_n$.`,
      calc: r`\lim_{n\to\infty} \left(1 + \frac{1}{n}\right)^{n} = e \ne 0`,
      ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} a_n$?`, answer: ans.exact('e') },
      concl: r`Como $\lim a_n = e \ne 0$, la serie **diverge**.`,
    }),
  },
  /* ---------------- serie geométrica ---------------- */
  {
    lvl: 1,
    make: (rng) => {
      const conv = rng.bool(0.6);
      let c = 2;
      let d = 3;
      for (let i = 0; i < 100; i++) {
        c = rng.int(2, 9);
        d = rng.int(2, 9);
        if (c !== d && (conv ? c < d : c > d)) break;
      }
      if (conv ? c >= d : c <= d) [c, d] = conv ? [2, 3] : [3, 2];
      const rr = F(c, d);
      return {
        a: fr(`${c}^{n}`, `${d}^{n}`),
        n0: 1,
        test: 'geo',
        conv,
        distract: conv ? ['p', 'alt', 'int', 'div'] : ['p', 'alt', 'int'],
        why: r`$a_n = \frac{${c}^{n}}{${d}^{n}} = \left(\frac{${c}}{${d}}\right)^{n}$ es una potencia $n$-ésima de un número fijo.`,
        hyp: r`Una serie geométrica $\sum r^{n}$ converge si $|r| < 1$ y diverge si $|r| \ge 1$. Aquí $r = \frac{${c}}{${d}}$.`,
        calc: r`r = \frac{${c}}{${d}}${rr.d === d ? '' : ` = ${fmt.num(rr)}`}${conv ? r` < 1` : r` > 1`}`,
        ask: { prompt: r`¿Cuál es la razón $r$ de la serie geométrica (como fracción simplificada)?`, answer: ans.frac(rr) },
        concl: conv ? r`Como $|r| < 1$, la serie **converge**.` : r`Como $|r| > 1$, la serie **diverge**.`,
      };
    },
  },
  /* ---------------- serie p ---------------- */
  {
    lvl: 1,
    make: (rng) => {
      const p = rng.pick([F(2), F(3), F(3, 2), F(5, 2), F(4), F(1), F(1, 2), F(1, 3), F(2, 3)]);
      const conv = p.cmp(1) > 0;
      return {
        a: fr('1', nPowTex(p)),
        n0: 1,
        test: 'p',
        conv,
        distract: ['geo', 'alt', 'div', 'rat'],
        why: r`$a_n = \frac{1}{${nPowTex(p)}}$ es uno entre $n$ elevado a una constante.`,
        hyp: r`Una serie $p$, $\sum \frac{1}{n^{p}}$, converge si $p > 1$ y diverge si $p \le 1$. Aquí $p = ${fmt.num(p)}$.`,
        calc: r`p = ${fmt.num(p)} ${conv ? '> 1' : p.equals(1) ? '= 1' : '< 1'}`,
        ask: { prompt: r`¿Cuánto vale el exponente $p$?`, answer: ans.frac(p) },
        concl: conv ? r`Como $p > 1$, la serie **converge**.` : r`Como $p \le 1$, la serie **diverge**.`,
      };
    },
  },
  /* ---------------- razón ---------------- */
  {
    lvl: 2,
    make: (rng) => {
      const c = rng.int(2, 6);
      return {
        a: fr(`${c}^{n}`, 'n!'),
        n0: 1,
        test: 'rat',
        conv: true,
        distract: ['geo', 'p', 'alt', 'div'],
        why: r`El término tiene un **factorial**, $n!$, y una exponencial $${c}^{n}$: el cociente $\frac{a_{n+1}}{a_n}$ los simplifica.`,
        hyp: r`Los términos son positivos (distintos de $0$), así que se puede dividir. Con $c^{n+1} = c\cdot c^{n}$ y $(n+1)! = (n+1)\,n!$ casi todo se cancela.`,
        calc: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{${c}^{n+1}}{(n+1)!}\cdot\frac{n!}{${c}^{n}} = \frac{${c}}{n+1} \to 0`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$?`, answer: ans.num(0) },
        concl: r`Como $L = 0 < 1$, la serie **converge** (absolutamente).`,
      };
    },
  },
  {
    lvl: 2,
    make: (rng) => {
      const c = rng.int(2, 5);
      const k = rng.int(2, 3);
      return {
        a: fr(`n^{${k}}`, `${c}^{n}`),
        n0: 1,
        test: 'rat',
        conv: true,
        distract: ['geo', 'p', 'alt', 'div'],
        why: r`El término mezcla una potencia de $n$ con una exponencial $${c}^{n}$ en el denominador: el cociente $\frac{a_{n+1}}{a_n}$ elimina la exponencial.`,
        hyp: r`Los términos son positivos, así que se puede dividir. Usa $${c}^{n+1} = ${c}\cdot ${c}^{n}$.`,
        calc: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(n+1)^{${k}}}{${c}^{n+1}}\cdot\frac{${c}^{n}}{n^{${k}}} = \frac{1}{${c}}\left(1 + \frac{1}{n}\right)^{${k}} \to \frac{1}{${c}}`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$?`, answer: ans.frac(1, c) },
        concl: r`Como $L = \frac{1}{${c}} < 1$, la serie **converge** (absolutamente).`,
      };
    },
  },
  {
    lvl: 3,
    make: () => ({
      a: fr('n!', '(2n)!'),
      n0: 1,
      test: 'rat',
      conv: true,
      distract: ['geo', 'p', 'alt', 'div'],
      why: r`Aparecen **factoriales** $n!$ y $(2n)!$: el cociente $\frac{a_{n+1}}{a_n}$ los simplifica.`,
      hyp: r`Los términos son positivos. Usa $(n+1)! = (n+1)\,n!$ y $(2n+2)! = (2n+2)(2n+1)(2n)!$.`,
      calc: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(n+1)!}{(2n+2)!}\cdot\frac{(2n)!}{n!} = \frac{n+1}{(2n+2)(2n+1)} = \frac{1}{2(2n+1)} \to 0`,
      ask: { prompt: r`¿Cuánto vale $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$?`, answer: ans.num(0) },
      concl: r`Como $L = 0 < 1$, la serie **converge** (absolutamente).`,
    }),
  },
  {
    lvl: 3,
    make: (rng) => {
      const c = rng.int(1, 4);
      const conv = c < Math.E;
      return {
        a: fr(`${c === 1 ? '' : `${c}^{n}\\,`}n!`, 'n^{n}'),
        n0: 1,
        test: 'rat',
        conv,
        distract: conv ? ['geo', 'p', 'alt', 'div'] : ['geo', 'p', 'alt', 'int'],
        why: r`El término combina un **factorial** con $n^{n}$: el cociente $\frac{a_{n+1}}{a_n}$ los simplifica y deja $\left(\frac{n}{n+1}\right)^{n}$.`,
        hyp: r`Los términos son positivos, así que se puede dividir. Usa $(n+1)! = (n+1)\,n!$ y $(n+1)^{n+1} = (n+1)(n+1)^{n}$.`,
        calc: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{${c}}{\left(1 + \frac{1}{n}\right)^{n}} \to \frac{${c}}{e}`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$? (valor exacto)`, answer: ans.exact(c === 1 ? '1/e' : `${c}/e`) },
        concl: conv ? r`Como $L = \frac{${c}}{e} \approx ${fmt.dec(c / Math.E, 2)} < 1$, la serie **converge** (absolutamente).` : r`Como $L = \frac{${c}}{e} \approx ${fmt.dec(c / Math.E, 2)} > 1$, la serie **diverge**.`,
      };
    },
  },
  /* ---------------- raíz ---------------- */
  {
    lvl: 2,
    make: (rng) => {
      const conv = rng.bool(0.6);
      let al = 1;
      let ga = 2;
      for (let i = 0; i < 100; i++) {
        al = rng.int(1, 5);
        ga = rng.int(1, 6);
        if (al !== ga && (conv ? al < ga : al > ga)) break;
      }
      if (conv ? al >= ga : al <= ga) [al, ga] = conv ? [1, 2] : [2, 1];
      const be = rng.int(1, 5);
      const de = rng.int(1, 5);
      const L = F(al, ga);
      return {
        a: r`\left(${fr(`${al === 1 ? '' : al}n + ${be}`, `${ga === 1 ? '' : ga}n + ${de}`)}\right)^{n}`,
        n0: 1,
        test: 'root',
        conv,
        distract: conv ? ['geo', 'p', 'alt', 'div'] : ['geo', 'p', 'alt', 'int'],
        why: r`Todo el término está elevado a la $n$: la raíz $n$-ésima deshace la potencia.`,
        hyp: r`La base es positiva, así que $\sqrt[n]{|a_n|}$ es la base. Divide numerador y denominador entre $n$ para calcular el límite.`,
        calc: r`\sqrt[n]{|a_n|} = \frac{${al === 1 ? '' : al}n + ${be}}{${ga === 1 ? '' : ga}n + ${de}} \to ${fmt.frac(al, ga)}`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \sqrt[n]{|a_n|}$?`, answer: ans.frac(L) },
        concl: conv ? r`Como $L = ${fmt.num(L)} < 1$, la serie **converge** (absolutamente).` : r`Como $L = ${fmt.num(L)} > 1$, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 3,
    make: () => ({
      a: r`\left(\frac{n}{n+1}\right)^{n^{2}}`,
      n0: 1,
      test: 'root',
      conv: true,
      distract: ['geo', 'p', 'alt', 'div'],
      why: r`Todo el término está elevado a una potencia de $n$ (a $n^{2}$): la raíz $n$-ésima deja $\left(\frac{n}{n+1}\right)^{n}$.`,
      hyp: r`La base es positiva, así que $\sqrt[n]{|a_n|} = \left(\frac{n}{n+1}\right)^{n}$.`,
      calc: r`\sqrt[n]{|a_n|} = \left(\frac{n}{n+1}\right)^{n} = \frac{1}{\left(1 + \frac{1}{n}\right)^{n}} \to \frac{1}{e}`,
      ask: { prompt: r`¿Cuánto vale $L = \lim \sqrt[n]{|a_n|}$? (valor exacto)`, answer: ans.exact('1/e') },
      concl: r`Como $L = \frac{1}{e} \approx 0.37 < 1$, la serie **converge** (absolutamente).`,
    }),
  },
  /* ---------------- serie alternante ---------------- */
  {
    lvl: 2,
    make: (rng) => {
      const k = rng.int(1, 6);
      return {
        a: fr(`(-1)^{n}`, `n + ${k}`),
        n0: 1,
        test: 'alt',
        conv: true,
        distract: ['p', 'geo', 'int', 'rat'],
        why: r`Los términos alternan de signo: $a_n = (-1)^{n} b_n$ con $b_n = \frac{1}{n + ${k}} > 0$.`,
        hyp: r`Hay que ver que $b_n$ es decreciente y que $b_n \to 0$. El denominador $n + ${k}$ crece, así que $b_n$ decrece; y $b_n \to 0$.`,
        calc: r`b_n = \frac{1}{n + ${k}}, \quad b_{n+1} < b_n, \quad \lim_{n\to\infty} b_n = 0`,
        ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} b_n$?`, answer: ans.num(0) },
        concl: r`Se cumplen las dos condiciones de la serie alternante: la serie **converge** (condicionalmente, pues $\sum \frac{1}{n + ${k}}$ diverge).`,
      };
    },
  },
  {
    lvl: 2,
    make: (rng) => {
      const k = rng.int(3, 12);
      const N = nFor(k);
      return {
        a: fr(`(-1)^{n}\\,n`, `n^{2} + ${k}`),
        n0: 1,
        test: 'alt',
        conv: true,
        distract: ['p', 'geo', 'int', 'rat'],
        why: r`Los términos alternan de signo: $a_n = (-1)^{n} b_n$ con $b_n = \frac{n}{n^{2} + ${k}} > 0$.`,
        hyp: r`Hay que ver que $b_n \to 0$ y que $b_n$ es decreciente: $b_{n+1} \le b_n$ equivale a $${k} \le n(n+1)$, que se cumple desde $n \ge ${N}$ (basta desde cierto $n$).`,
        calc: r`\lim_{n\to\infty} \frac{n}{n^{2} + ${k}} = \lim_{n\to\infty} \frac{1/n}{1 + ${k}/n^{2}} = 0`,
        ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} b_n$?`, answer: ans.num(0) },
        concl: r`Se cumplen las dos condiciones de la serie alternante: la serie **converge**.`,
      };
    },
  },
  {
    lvl: 3,
    make: () => ({
      a: fr(r`(-1)^{n}\,\ln n`, 'n'),
      n0: 2,
      test: 'alt',
      conv: true,
      distract: ['p', 'geo', 'int', 'rat'],
      why: r`Los términos alternan de signo: $a_n = (-1)^{n} b_n$ con $b_n = \frac{\ln n}{n} > 0$.`,
      hyp: r`Hay que ver que $b_n \to 0$ (por l'Hôpital) y que $b_n$ es decreciente: $\left(\frac{\ln x}{x}\right)' = \frac{1 - \ln x}{x^{2}} < 0$ si $x > e$, es decir, desde $n \ge 3$.`,
      calc: r`\lim_{x\to\infty} \frac{\ln x}{x} = \lim_{x\to\infty} \frac{1}{x} = 0`,
      ask: { prompt: r`¿Cuánto vale $\lim_{n\to\infty} b_n$?`, answer: ans.num(0) },
      concl: r`Se cumplen las dos condiciones de la serie alternante: la serie **converge**.`,
    }),
  },
  /* ---------------- comparación ---------------- */
  {
    lvl: 2,
    make: (rng) => {
      const al = rng.int(1, 5);
      const ga = rng.int(1, 5);
      const be = rng.int(1, 6);
      const de = rng.int(1, 6);
      const L = F(al, ga);
      return {
        a: fr(`${al === 1 ? '' : al}n + ${be}`, `${ga === 1 ? '' : ga}n^{3} + ${de}`),
        n0: 1,
        test: 'cmp',
        conv: true,
        distract: ['rat', 'geo', 'alt', 'div'],
        why: r`$a_n$ es un cociente de polinomios positivos: para $n$ grande se parece a $\frac{${c1(al)}n}{${c1(ga)}n^{3}} = \frac{${fmt.frac(al, ga)}}{n^{2}}$. Se compara con la serie $p$ de $b_n = \frac{1}{n^{2}}$.`,
        hyp: r`Comparación en el límite: $a_n > 0$, $b_n > 0$ y $L = \lim \frac{a_n}{b_n}$ debe ser positivo y finito. $\sum \frac{1}{n^{2}}$ converge ($p = 2 > 1$).`,
        calc: r`L = \lim_{n\to\infty} \frac{a_n}{1/n^{2}} = \lim_{n\to\infty} \frac{${c1(al)}n^{3} + ${c1(be)}n^{2}}{${ga === 1 ? '' : ga}n^{3} + ${de}} = ${fmt.num(L)}`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \frac{a_n}{b_n}$ con $b_n = \frac{1}{n^{2}}$?`, answer: ans.frac(L) },
        concl: r`Como $0 < L < \infty$ y $\sum \frac{1}{n^{2}}$ converge, la serie **converge**.`,
      };
    },
  },
  {
    lvl: 2,
    make: (rng) => {
      const al = rng.int(1, 5);
      const ga = rng.int(1, 5);
      const be = rng.int(1, 6);
      const de = rng.int(1, 6);
      const L = F(al, ga);
      return {
        a: fr(`${al === 1 ? '' : al}n + ${be}`, `${ga === 1 ? '' : ga}n^{2} + ${de}`),
        n0: 1,
        test: 'cmp',
        conv: false,
        distract: ['rat', 'geo', 'alt', 'div'],
        why: r`$a_n$ es un cociente de polinomios positivos: para $n$ grande se parece a $\frac{${c1(al)}n}{${c1(ga)}n^{2}} = \frac{${fmt.frac(al, ga)}}{n}$. Se compara con la serie armónica, $b_n = \frac{1}{n}$.`,
        hyp: r`Comparación en el límite: $a_n > 0$, $b_n > 0$ y $L = \lim \frac{a_n}{b_n}$ debe ser positivo y finito. $\sum \frac{1}{n}$ diverge ($p = 1$).`,
        calc: r`L = \lim_{n\to\infty} \frac{a_n}{1/n} = \lim_{n\to\infty} \frac{${c1(al)}n^{2} + ${c1(be)}n}{${ga === 1 ? '' : ga}n^{2} + ${de}} = ${fmt.num(L)}`,
        ask: { prompt: r`¿Cuánto vale $L = \lim \frac{a_n}{b_n}$ con $b_n = \frac{1}{n}$?`, answer: ans.frac(L) },
        concl: r`Como $0 < L < \infty$ y $\sum \frac{1}{n}$ diverge, la serie **diverge**.`,
      };
    },
  },
  {
    lvl: 3,
    make: (rng) => {
      const c = rng.int(1, 3);
      return {
        a: fr(c === 1 ? r`\sen^{2} n` : r`${c} + \cos n`, 'n^{2}'),
        n0: 1,
        test: 'cmp',
        conv: true,
        distract: ['rat', 'geo', 'alt', 'div'],
        why: r`El numerador está acotado y el denominador es $n^{2}$: $a_n$ queda por debajo de un múltiplo de $\frac{1}{n^{2}}$, una serie $p$ conocida.`,
        hyp: c === 1
          ? r`Comparación directa: $0 \le \sen^{2} n \le 1$, así que $0 \le a_n \le \frac{1}{n^{2}}$, y $\sum \frac{1}{n^{2}}$ converge ($p = 2 > 1$).`
          : r`Comparación directa: $-1 \le \cos n \le 1$ da $${c - 1} \le ${c} + \cos n \le ${c + 1}$, así que $0 < a_n \le \frac{${c + 1}}{n^{2}}$, y $\sum \frac{${c + 1}}{n^{2}}$ converge ($p = 2 > 1$).`,
        calc: c === 1 ? r`0 \le \frac{\sen^{2} n}{n^{2}} \le \frac{1}{n^{2}}` : r`0 < \frac{${c} + \cos n}{n^{2}} \le \frac{${c + 1}}{n^{2}}`,
        ask: { prompt: r`¿Converge o diverge la serie de comparación $\sum \frac{${c === 1 ? 1 : c + 1}}{n^{2}}$?`, answer: convDiv(true) },
        concl: r`Como $0 \le a_n \le b_n$ y $\sum b_n$ converge, la serie **converge**.`,
      };
    },
  },
  /* ---------------- integral ---------------- */
  {
    lvl: 3,
    make: (rng) => {
      const q = rng.pick([1, 1, 2, 3]);
      const conv = q > 1;
      return {
        a: fr('1', `n\\,(\\ln n)${q === 1 ? '' : `^{${q}}`}`),
        n0: 2,
        test: 'int',
        conv,
        distract: ['p', 'geo', 'alt', 'rat'],
        why: r`$a_n = f(n)$ con $f(x) = \frac{1}{x\,(\ln x)${q === 1 ? '' : `^{${q}}`}}$, que se integra con la sustitución $u = \ln x$.`,
        hyp: r`Para $x \ge 2$, $f$ es positiva, continua y decreciente (el denominador crece), así que la prueba de la integral aplica.`,
        calc: r`\int_{2}^{\infty} \frac{\dd x}{x\,(\ln x)${q === 1 ? '' : `^{${q}}`}} = \int_{\ln 2}^{\infty} u^{-${q}}\,\dd u ${conv ? r`= \left[\frac{u^{${1 - q}}}{${1 - q}}\right]_{\ln 2}^{\infty}` : r`= \left[\ln u\right]_{\ln 2}^{\infty}`}`,
        ask: { prompt: r`¿Converge o diverge la integral impropia $\int_{2}^{\infty} f(x)\,\dd x$?`, answer: convDiv(conv) },
        concl: conv
          ? r`La integral converge (con $q = ${q} > 1$, $u^{${1 - q}} \to 0$), así que la serie **converge**.`
          : r`La integral diverge ($\ln u \to \infty$), así que la serie **diverge**.`,
      };
    },
  },
];

function pickInst(rng: Rng, level: Level): Inst {
  const pool = FAMS.filter((f) => (level === 1 ? f.lvl === 1 : level === 2 ? f.lvl <= 2 : f.lvl >= 2));
  return rng.pick(pool).make(rng);
}

/** Opciones de prueba: la correcta primero y tres distractores. */
function testOptions(rng: Rng, inst: Inst): { options: string[]; correct: number } {
  const ds = rng.pickN(inst.distract, 3).map((t) => NAME[t]);
  const options = [NAME[inst.test], ...ds];
  return { options, correct: 0 };
}

/** Pasos de la solución de una serie del catálogo. */
function stepsFor(inst: Inst, others: TId[]) {
  return [
    step(
      r`Observa la forma de $a_n$: ${inst.why} La prueba adecuada es **${NAME[inst.test]}**.`,
      undefined,
    ),
    step(r`Comprueba que se puede usar y aplícala. ${inst.hyp}`, inst.calc, inst.ask),
    step(inst.concl),
    ...(others.length
      ? [
          step(`Las otras opciones no encajan:\n\n${others.map((t) => `- **${NAME[t]}**: ${WHEN[t]}.`).join('\n')}`),
        ]
      : []),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2                                                            */
/* -------------------------------------------------------------------------- */

function eligePrueba(rng: Rng, level: Level): Problem {
  const inst = pickInst(rng, level);
  const { options } = testOptions(rng, inst);
  const others = options.slice(1).map((o) => (Object.keys(NAME) as TId[]).find((k) => NAME[k] === o)!);
  return {
    variant: 'elige-prueba',
    statement: r`Para estudiar la convergencia de la serie $${sumTex(inst.a, inst.n0)}$, ¿cuál es la prueba (o el tipo de serie) más adecuada para empezar?`,
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Mira la forma de $a_n$ antes de calcular: ¿hay factoriales? ¿una potencia $n$-ésima? ¿signos que alternan? ¿un cociente de polinomios?`,
      r`Descarta primero las que no aplican: la serie $p$ y la geométrica tienen formas muy concretas; la prueba de la serie alternante exige signos alternados.`,
    ],
    solution: stepsFor(inst, others),
  };
}

function conclusion(rng: Rng, level: Level): Problem {
  const inst = pickInst(rng, level);
  const { options } = testOptions(rng, inst);
  const others = options.slice(1).map((o) => (Object.keys(NAME) as TId[]).find((k) => NAME[k] === o)!);
  return {
    variant: 'conclusion',
    statement: r`Decide si la serie $${sumTex(inst.a, inst.n0)}$ converge o diverge: elige la prueba adecuada y da la conclusión.`,
    answer: ans.multi([
      [r`Prueba adecuada`, ans.choice(options, 0)],
      [r`La serie`, convDiv(inst.conv)],
    ]),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
    hints: [
      r`Primero reconoce la forma de $a_n$ y elige la prueba; después verifica sus hipótesis y calcula.`,
      r`Recuerda que la prueba de la divergencia solo detecta divergencia: si $a_n \to 0$ no concluye.`,
    ],
    solution: stepsFor(inst, others),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: suma de la serie                                               */
/* -------------------------------------------------------------------------- */

function suma(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? 'geo' : rng.pick(level === 2 ? ['geo', 'geo', 'despl', 'tel'] : ['despl', 'tel', 'tel', 'dos', 'geo']);
  if (kind === 'tel') return sumaTelescopica(rng, level);
  if (kind === 'dos') return sumaDos(rng);
  return sumaGeometrica(rng, level, kind === 'despl');
}

function sumaGeometrica(rng: Rng, level: Level, shifted: boolean): Problem {
  const diverges = level >= 2 && !shifted && rng.bool(0.25);
  let c = 2;
  let d = 3;
  for (let i = 0; i < 100; i++) {
    c = rng.int(1, 7);
    d = rng.int(2, 9);
    if (c < d && gcd(c, d) === 1 && (!shifted || c >= 2)) break;
  }
  const neg = !shifted && !diverges && level >= 2 && rng.bool(0.4);
  let A = shifted ? c : rng.pick(level === 1 ? [1, 2, 3, 4, 5] : [2, 3, 4, 5, 6, 8, 9]);
  const n0 = rng.pick([0, 1]);
  if (diverges) {
    // razón mayor que 1 (positiva): la suma crece sin límite
    const hi = rng.int(3, 7);
    const lo = rng.int(2, hi - 1);
    c = hi;
    d = lo;
  }
  const rr = diverges ? F(c, d) : neg ? F(-c, d) : F(c, d);
  const a1 = F(A).mul(rr.pow(n0));
  const total = diverges ? null : a1.div(F(1).sub(rr));
  const termTex = shifted
    ? fr(`${c}^{n+1}`, `${d}^{n}`)
    : r`${A === 1 ? '' : A}\left(${neg ? '-' : ''}\frac{${c}}{${d}}\right)^{n}`;
  const termEx = shifted ? `${c}^(n+1)/${d}^n` : `${A}*(${rr.toExpr()})^n`;
  const rTex = fmt.num(rr);
  void A;
  A = A | 0;

  const stepsList = [
    step(
      shifted
        ? r`Reescribe el término para ver que es geométrico: $\frac{${c}^{n+1}}{${d}^{n}} = ${c}\cdot\left(\frac{${c}}{${d}}\right)^{n}$. Es de la forma $a\,r^{n}$ con $a = ${c}$ y $r = \frac{${c}}{${d}}$.`
        : r`Reconoce una serie geométrica $\sum A\,r^{n}$ con $A = ${A}$ y $r = ${rTex}$.`,
      r`a_n = ${A}\cdot ${bs(rr)}^{n}`,
      { prompt: r`¿Cuál es la razón $r$?`, answer: ans.frac(rr) },
    ),
    step(
      r`El primer término de la serie (en $n = ${n0}$) es $${A}${n0 === 0 ? '' : `\\cdot ${bs(rr)}`}$.`,
      r`\text{primer término} = ${fmt.num(a1)}`,
      { prompt: r`¿Cuánto vale el primer término (el de $n = ${n0}$)?`, answer: ans.frac(a1) },
    ),
  ];
  if (diverges) {
    stepsList.push(step(r`Como $r = ${rTex} > 1$ (es decir, $|r| \ge 1$), los términos crecen y la serie **diverge a infinito**: la respuesta es «inf».`));
  } else {
    stepsList.push(
      step(
        r`Como $|r| = ${fmt.num(rr.abs())} < 1$, la serie converge y su suma es $\frac{\text{primer término}}{1 - r}$.`,
        r`S = \frac{${fmt.num(a1)}}{1 - ${fmt.paren(rr)}} = \frac{${fmt.num(a1)}}{${fmt.num(F(1).sub(rr))}} = ${fmt.num(total!)}`,
      ),
    );
  }

  return {
    variant: 'suma',
    statement: r`Decide si la serie $${sumTex(termTex, n0)}$ converge. Si converge, halla su suma (entero o fracción simplificada); si diverge, escribe inf.`,
    answer: diverges ? ans.special('inf') : ans.frac(total!),
    oracle: diverges ? undefined : { kind: 'sum', term: termEx, from: n0, to: 'inf' },
    seconds: 100,
    hints: [
      r`Es una serie geométrica: $a\,r^{n}$. Identifica la razón $r$ y el primer término, que depende de dónde empieza la suma.`,
      r`Si $|r| < 1$, la suma es $\frac{\text{primer término}}{1 - r}$; si $|r| \ge 1$, diverge.`,
    ],
    traps:
      !diverges && n0 === 1 && !rr.equals(1)
        ? [{ answer: A === 0 ? '0' : F(A).div(F(1).sub(rr)).toExpr(), message: r`Usaste $\frac{A}{1 - r}$, que es la suma cuando la serie empieza en $n = 0$. Aquí empieza en $n = 1$: el primer término es $A\,r$.` }]
        : undefined,
    solution: stepsList,
  };
}

/** Número entre paréntesis si es negativo o fracción (para bases de potencias). */
function bs(f: Frac): string {
  return f.isInt() && f.n >= 0 ? String(f.n) : r`\left(${fmt.num(f)}\right)`;
}

function sumaTelescopica(rng: Rng, level: Level): Problem {
  const k = rng.int(2, 3);
  const c = rng.pick([1, k + 1]);
  const H = Array.from({ length: k }, (_, i) => F(1, i + 1)).reduce((s, x) => s.add(x), F(0));
  const total = H.mul(c).div(k);
  const termTex = fr(String(c), `n(n + ${k})`);
  const harmTex = Array.from({ length: k }, (_, i) => fmt.frac(1, i + 1)).join(' + ');
  const outTex = Array.from({ length: k }, (_, i) => fmt.frac(1, i + 1)).length;
  void outTex;

  return {
    variant: 'suma',
    statement: r`Decide si la serie $${sumTex(termTex, 1)}$ converge. Si converge, halla su suma (entero o fracción simplificada); si diverge, escribe inf.`,
    answer: ans.frac(total),
    oracle: { kind: 'sum', term: `${c}/(n*(n + ${k}))`, from: 1, to: 'inf' },
    seconds: 150,
    hints: [
      r`Descompón $\frac{1}{n(n+${k})}$ en fracciones parciales: se cancelan términos al sumar (serie telescópica).`,
      r`Escribe la suma parcial $S_N$ y mira qué términos sobreviven; después toma el límite cuando $N \to \infty$.`,
    ],
    solution: [
      step(
        k === 1
          ? r`Descompón en fracciones parciales: $\frac{1}{n(n+1)} = \frac{1}{n} - \frac{1}{n+1}$.`
          : r`Descompón en fracciones parciales: $\frac{1}{n(n+${k})} = \frac{1}{${k}}\left(\frac{1}{n} - \frac{1}{n+${k}}\right)$.`,
        k === 1
          ? r`a_n = \frac{1}{n} - \frac{1}{n+1}`
          : r`a_n = ${c === 1 ? '' : `${c}\\cdot `}\frac{1}{${k}}\left(\frac{1}{n} - \frac{1}{n+${k}}\right) = ${fmt.frac(c, k)}\left(\frac{1}{n} - \frac{1}{n+${k}}\right)`,
        { prompt: r`¿Cuánto vale el coeficiente que multiplica a $\left(\frac{1}{n} - \frac{1}{n+${k}}\right)$?`, answer: ans.frac(c, k) },
      ),
      step(
        r`En la suma parcial se cancelan los términos intermedios (serie telescópica): sobreviven los primeros $${k}$ términos positivos y los últimos $${k}$ negativos.`,
        r`S_N = ${fmt.frac(c, k)}\left[\left(${harmTex}\right) - \left(\frac{1}{N+1} + \cdots + \frac{1}{N+${k}}\right)\right]`,
      ),
      step(
        r`Cuando $N \to \infty$, los últimos $${k}$ términos tienden a $0$ y la serie converge a lo que queda.`,
        r`S = ${fmt.frac(c, k)}\left(${harmTex}\right) = ${fmt.frac(c, k)}\cdot ${fmt.num(H)} = ${fmt.num(total)}`,
        { prompt: r`¿Cuánto vale $${harmTex}$?`, answer: ans.frac(H) },
      ),
    ],
  };
}

function sumaDos(rng: Rng): Problem {
  let c = 2;
  let d = 3;
  let e = 6;
  for (let i = 0; i < 100; i++) {
    e = rng.int(5, 9);
    c = rng.int(2, e - 2);
    d = rng.int(c + 1, e - 1);
    if (c < d && d < e) break;
  }
  const s1 = F(c).div(F(e).sub(c));
  const s2 = F(d).div(F(e).sub(d));
  const total = s1.add(s2);
  const rc = F(c, e);
  const rd = F(d, e);

  return {
    variant: 'suma',
    statement: r`Decide si la serie $${sumTex(fr(`${c}^{n} + ${d}^{n}`, `${e}^{n}`), 1)}$ converge. Si converge, halla su suma (entero o fracción simplificada); si diverge, escribe inf.`,
    answer: ans.frac(total),
    oracle: { kind: 'sum', term: `(${c}^n + ${d}^n)/${e}^n`, from: 1, to: 'inf' },
    seconds: 150,
    hints: [
      r`Separa la fracción en dos: $\frac{${c}^{n} + ${d}^{n}}{${e}^{n}} = \left(\frac{${c}}{${e}}\right)^{n} + \left(\frac{${d}}{${e}}\right)^{n}$.`,
      r`Cada parte es una serie geométrica que empieza en $n = 1$: su suma es $\frac{r}{1 - r}$ si $|r| < 1$. Suma los dos resultados (las series convergentes se pueden sumar).`,
    ],
    solution: [
      step(
        r`Separa el término en dos geométricos.`,
        r`\frac{${c}^{n} + ${d}^{n}}{${e}^{n}} = \left(\frac{${c}}{${e}}\right)^{n} + \left(\frac{${d}}{${e}}\right)^{n}`,
      ),
      step(
        r`Las dos son geométricas con $|r| < 1$ ($r_1 = ${fmt.num(rc)}$ y $r_2 = ${fmt.num(rd)}$) y empiezan en $n = 1$: convergen, y cada suma es $\frac{r}{1 - r}$.`,
        r`S_1 = \frac{${fmt.num(rc)}}{1 - ${fmt.num(rc)}} = ${fmt.num(s1)}, \qquad S_2 = \frac{${fmt.num(rd)}}{1 - ${fmt.num(rd)}} = ${fmt.num(s2)}`,
        { prompt: r`¿Cuánto vale $S_1 = \frac{${fmt.num(rc)}}{1 - ${fmt.num(rc)}}$?`, answer: ans.frac(s1) },
      ),
      step(
        r`Como las dos series convergen, la serie original converge y su suma es la suma de las dos.`,
        r`S = ${fmt.num(s1)} + ${fmt.num(s2)} = ${fmt.num(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series/estrategia',

  lesson: {
    intro: r`Ante una serie no se empieza calculando: se **mira su forma** y se elige la prueba que mejor encaja. Primero, ¿los términos tienden a $0$? Después, ¿es una serie conocida (geométrica, $p$, telescópica)? ¿Alterna de signo? ¿Tiene factoriales o potencias $n$-ésimas? ¿Se parece a una serie conocida? Elegir bien ahorra cálculos, y verificar las hipótesis evita conclusiones falsas.`,

    visual: {
      text: r`La primera tabla relaciona la **forma** de $a_n$ con la prueba. Los nombres en \rojo{rojo} son pruebas que solo detectan divergencia o que descartan; los en \verde{verde} son las que concluyen convergencia o divergencia con una condición clara.

La segunda tabla da un **orden** sugerido: de lo más rápido a lo más elaborado. Empieza por \rojo{la divergencia}, pasa a las series \verde{conocidas}, y deja la integral para el final.`,
      figures: [
        {
          figure: table({
            headers: [r`Forma de $a_n$`, r`Prueba`, r`Ejemplo`],
            rows: [
              [r`$a_n \not\to 0$`, r`\rojo{Divergencia}`, r`$\frac{n}{n+1}$`],
              [r`$a\,r^{n}$`, r`\verde{Geométrica}`, r`$\frac{2^{n}}{3^{n}}$`],
              [r`$\frac{1}{n^{p}}$`, r`\verde{Serie $p$}`, r`$\frac{1}{n\sqrt{n}}$`],
              [r`$(-1)^{n} b_n$`, r`\verde{Serie alternante}`, r`$\frac{(-1)^{n}}{n}$`],
              [r`$n!$, $c^{n}$`, r`\verde{Razón}`, r`$\frac{3^{n}}{n!}$`],
              [r`$(\;\cdot\;)^{n}$`, r`\verde{Raíz}`, r`$\left(\frac{n}{2n+1}\right)^{n}$`],
              [r`se parece a $p$ o geométrica`, r`\verde{Comparación}`, r`$\frac{3n+1}{n^{3}+n}$`],
              [r`$f(n)$ fácil de integrar`, r`\verde{Integral}`, r`$\frac{1}{n\ln n}$`],
            ],
            alt: `Tabla que relaciona la forma del término con la prueba: si no tiende a cero, divergencia; potencia de un número, geométrica; uno entre n a la p, serie p; signos alternados, serie alternante; factoriales o exponenciales, razón; todo elevado a la n, raíz; parecida a una serie conocida, comparación; función fácil de integrar, integral.`,
          }),
          caption: r`Primero la forma de $a_n$, después la prueba.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Pregunta`, r`Si la respuesta es sí…`],
            rows: [
              ['1', r`¿$a_n \to 0$?`, r`Si **no**: \rojo{diverge}. Si sí, sigue.`],
              ['2', r`¿Es geométrica, $p$ o telescópica?`, r`Aplica su regla y termina.`],
              ['3', r`¿Los signos alternan?`, r`Serie alternante (y absoluta/condicional).`],
              ['4', r`¿Factoriales o $c^{n}$? ¿Todo a la $n$?`, r`Razón o raíz.`],
              ['5', r`¿Se parece a una serie conocida?`, r`Comparación directa o en el límite.`],
              ['6', r`¿Es $f(n)$ con $f$ fácil de integrar?`, r`Prueba de la integral.`],
            ],
            alt: `Tabla con seis pasos para elegir la prueba: primero ver si los términos tienden a cero, luego si es geométrica, p o telescópica, luego si alterna, luego factoriales o potencias n-ésimas, luego si se parece a una serie conocida y por último la prueba de la integral.`,
          }),
          caption: r`Recorre los pasos en orden; usa la primera prueba que concluya.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando te dan una serie, no empieces calculando: primero mira su forma. Hazte las preguntas en este orden. Una: ¿los términos tienden a cero? Si no, la serie diverge y terminaste. Dos: ¿es una serie conocida? Si es una potencia de un número fijo, es geométrica; si es uno entre n elevado a una constante, es una serie pe; si los términos se cancelan, es telescópica. Tres: ¿los signos se alternan? Entonces usa la prueba de la serie alternante. Cuatro: ¿hay factoriales, o todo el término está elevado a la n? Usa la razón o la raíz. Cinco: si se parece a una serie pe o geométrica, pero con términos de más, compara. Y si es una función fácil de integrar, como uno entre n por logaritmo de n, usa la prueba de la integral. Recuerda: verificar las hipótesis es tan importante como el cálculo, porque una prueba mal elegida no te dice nada.',
      mnemonic: 'Primero el límite; luego conocidas; luego signos; luego factoriales o potencias; luego comparar; al final integrar.',
      selfTalk: 'Explica en voz alta qué prueba usarías para una serie con factoriales, cuál para una con signos alternados y por qué la prueba de la razón no sirve para uno entre n al cuadrado.',
    },

    reading: {
      text: r`**Marco general.** Para decidir si $\sum a_n$ converge, se elige una prueba según la forma de $a_n$ y se **verifican sus hipótesis**.

**Procedimiento sugerido.**

1. **Divergencia.** Si $\lim a_n \ne 0$ (o no existe), la serie diverge. Si $a_n \to 0$, no se concluye nada.
2. **Series conocidas.** Geométrica $\sum r^{n}$: converge si $|r| < 1$. Serie $p$: $\sum \frac{1}{n^{p}}$ converge si $p > 1$. Telescópica: se calcula $S_N$ y su límite.
3. **Alternante.** Si $a_n = (-1)^{n} b_n$ con $b_n$ decreciente y $b_n \to 0$, converge. Para absoluta o condicional, se estudia también $\sum |a_n|$.
4. **Razón o raíz.** $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$ o $L = \lim \sqrt[n]{|a_n|}$: $L < 1$ converge absolutamente; $L > 1$ diverge; $L = 1$ no concluye.
5. **Comparación.** Para $a_n > 0$ parecida a una serie conocida: directa ($a_n \le b_n$ con $\sum b_n$ convergente, o $a_n \ge b_n$ con $\sum b_n$ divergente) o en el límite ($0 < L < \infty$).
6. **Integral.** Si $a_n = f(n)$ con $f$ positiva, continua y decreciente, $\sum a_n$ y $\int^{\infty} f$ se comportan igual.

**Notas.** Si una prueba no concluye ($a_n \to 0$ en la divergencia, $L = 1$ en razón y raíz), eso no significa nada sobre la serie: prueba otra. Una serie puede admitir varias pruebas; elige la más sencilla.`,
      terms: [
        { term: 'Prueba no concluyente', def: r`Prueba cuyo resultado no decide la convergencia (por ejemplo, $L = 1$ en la razón): hay que usar otra.` },
        { term: 'Hipótesis de una prueba', def: r`Condiciones que debe cumplir la serie para que la prueba valga (positividad, decrecimiento, signos alternados…).` },
      ],
    },

    kinesthetic: {
      activity: r`Haz un **juego de clasificación** con papel. Escribe en tarjetas estas seis series: $\sum \frac{n}{n+1}$, $\sum \frac{2^{n}}{n!}$, $\sum \frac{(-1)^{n}}{\sqrt{n}}$, $\sum \frac{1}{n^{3}}$, $\sum \left(\frac{n}{2n+1}\right)^{n}$ y $\sum \frac{1}{n\ln n}$. **Antes de calcular nada**, anota en cada tarjeta la prueba que usarías y por qué (la forma de $a_n$). Después resuelve cada una y comprueba tu elección. Por último, inventa dos series nuevas que se resuelvan con la razón y con la comparación en el límite, e intercámbialas con alguien para que adivine la prueba.`,
    },

    formulas: [
      r`a_n \not\to 0 \;\Rightarrow\; \sum a_n \text{ diverge}`,
      r`\sum r^{n}: |r| < 1 \text{ converge}; \qquad \sum \frac{1}{n^{p}}: p > 1 \text{ converge}`,
      r`L = \lim \left|\frac{a_{n+1}}{a_n}\right| \text{ o } \lim \sqrt[n]{|a_n|}: \; L < 1 \text{ converge}, \; L > 1 \text{ diverge}`,
      r`0 < \lim \frac{a_n}{b_n} < \infty \;\Rightarrow\; \sum a_n \text{ y } \sum b_n \text{ hacen lo mismo}`,
    ],

    mistakes: [
      {
        wrong: r`«$\frac{1}{n} \to 0$, así que $\sum \frac{1}{n}$ converge».`,
        right: r`Si $a_n \to 0$, la prueba de la divergencia **no concluye**; $\sum \frac{1}{n}$ diverge (serie $p$ con $p = 1$).`,
        why: r`La divergencia solo detecta divergencia: $a_n \to 0$ es necesario para converger, pero no suficiente.`,
      },
      {
        wrong: r`«Para $\sum \frac{1}{n^{2}}$ la razón da $L = 1$, así que converge».`,
        right: r`Con $L = 1$ la razón no concluye; usa la serie $p$ ($p = 2 > 1$).`,
        why: r`Con series $p$ y cocientes de polinomios, la razón y la raíz siempre dan $L = 1$: no sirven. Úsalas con factoriales y exponenciales.`,
      },
      {
        wrong: r`«Aplico la prueba de la integral a $\sum \frac{(-1)^{n}}{n}$ con $f(x) = \frac{(-1)^{x}}{x}$».`,
        right: r`Verifica las hipótesis: $f$ debe ser positiva, continua y decreciente; esta serie es alternante.`,
        why: r`Si no se cumplen las hipótesis, la prueba no vale. Para series alternantes usa la prueba de la serie alternante.`,
      },
    ],

    realWorld: r`Antes de aproximar numéricamente una suma infinita hay que saber que converge; elegir la prueba adecuada decide si se resuelve en una línea o en una hoja, y los sistemas de álgebra simbólica siguen una estrategia parecida.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'conclusion':
        return conclusion(rng, level);
      case 'suma':
        return suma(rng, level);
      default:
        return eligePrueba(rng, level);
    }
  },
});
