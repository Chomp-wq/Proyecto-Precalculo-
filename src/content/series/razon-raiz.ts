/**
 * Pruebas de la razón y de la raíz: L = lím |a_{n+1}/a_n| y L = lím ⁿ√|a_n|.
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, Frac, gcd } from '@/content/kit';
import type { ChoiceAnswer, Level, NumberAnswer, Problem, Rng } from '@/core/types';
import { F, sumTex } from './_series-b';

const VARIANTS = ['razon', 'raiz', 'elige'] as const;
type Variant = (typeof VARIANTS)[number];
type Test = 'razon' | 'raiz';

const CONCL = ['Converge absolutamente', 'Diverge', 'La prueba no concluye'];
const conclAns = (i: 0 | 1 | 2): ChoiceAnswer => ans.choice(CONCL, i, { fixedOrder: true });

/* -------------------------------------------------------------------------- */
/*  Familias de series                                                         */
/* -------------------------------------------------------------------------- */

interface Inst {
  /** a_n en LaTeX (sin el factor de signo). */
  a: string;
  n0: number;
  /** Desarrollo del cociente (o de la raíz) hasta su forma simplificada, en LaTeX. */
  chain: string;
  /** Explicación de las simplificaciones (RichText). */
  how: string;
  /** Por qué el límite vale lo que vale (RichText). */
  limWhy: string;
  /** Expresión simplificada en sintaxis del motor (para el oráculo). */
  ratEx: string;
  /** Valor de la expresión simplificada en n = 1 (es |a_2/a_1| o |a_1|). */
  at1: Frac;
  /** Límite: respuesta, LaTeX y valor numérico. */
  L: NumberAnswer;
  lTex: string;
  lVal: number;
  /** L racional (para el error típico de invertir el cociente). */
  lFrac?: Frac;
  /** Nota extra cuando L = 1. */
  note?: string;
  noOracle?: boolean;
}

interface Fam {
  lvl: 1 | 2 | 3;
  test: Test;
  /** Sirve en la variante «elige» (la prueba conveniente es clara y L ≠ 1). */
  elige?: boolean;
  /** Por qué conviene esa prueba (RichText). */
  why: string;
  make: (rng: Rng) => Inst;
}

const INF = Infinity;

function rational(f: Frac): Pick<Inst, 'L' | 'lTex' | 'lVal' | 'lFrac'> {
  return { L: f.isZero() ? ans.num(0) : ans.frac(f), lTex: fmt.num(f), lVal: f.toNumber(), lFrac: f };
}
const infinite = (): Pick<Inst, 'L' | 'lTex' | 'lVal'> => ({ L: ans.special('inf'), lTex: r`\infty`, lVal: INF });
const exactL = (expr: string, tex: string, val: number): Pick<Inst, 'L' | 'lTex' | 'lVal'> => ({ L: ans.exact(expr), lTex: tex, lVal: val });

const nk = (k: number): string => (k === 1 ? 'n' : `n^{${k}}`);

/** Dos enteros coprimos c, d ≥ 2 con c ≠ d. */
function coprime(rng: Rng, lo = 2, hi = 7): { c: number; d: number } {
  for (let i = 0; i < 100; i++) {
    const c = rng.int(lo, hi - 2);
    const d = rng.int(lo, hi);
    if (c !== d && gcd(c, d) === 1) return { c, d };
  }
  return { c: 2, d: 3 };
}

const FAMS: Fam[] = [
  /* ======================= prueba de la razón ======================= */
  {
    lvl: 1,
    test: 'razon',
    why: r`el término tiene $n$ en la base y una exponencial $c^{n}$: al dividir $a_{n+1}$ entre $a_n$ la exponencial se simplifica.`,
    make: (rng) => {
      const c = rng.int(2, 5);
      const k = rng.pick([1, 1, 2]);
      return {
        a: r`\frac{${nk(k)}}{${c}^{n}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(n+1)${k === 1 ? '' : `^{${k}}`}}{${c}^{n+1}} \cdot \frac{${c}^{n}}{${nk(k)}} = \frac{1}{${c}}\left(1 + \frac{1}{n}\right)${k === 1 ? '' : `^{${k}}`}`,
        how: r`Escribe $a_{n+1}$ cambiando $n$ por $n+1$ y recuerda que $${c}^{n+1} = ${c}\cdot ${c}^{n}$, así que la exponencial se cancela casi toda.`,
        limWhy: r`Como $1 + \frac{1}{n} \to 1$, el límite es $\frac{1}{${c}} \cdot 1${k === 1 ? '' : `^{${k}}`} = \frac{1}{${c}}$.`,
        ratEx: `(1 + 1/n)^${k}/${c}`,
        at1: F(2 ** k, c),
        ...rational(F(1, c)),
      };
    },
  },
  {
    lvl: 1,
    test: 'razon',
    elige: true,
    why: r`el término tiene un **factorial**, $n!$: al dividir $a_{n+1}$ entre $a_n$ se simplifica con $(n+1)! = (n+1)\,n!$.`,
    make: (rng) => {
      const c = rng.int(2, 6);
      return {
        a: r`\frac{${c}^{n}}{n!}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{${c}^{n+1}}{(n+1)!} \cdot \frac{n!}{${c}^{n}} = \frac{${c}}{n+1}`,
        how: r`Usa $${c}^{n+1} = ${c}\cdot ${c}^{n}$ y $(n+1)! = (n+1)\cdot n!$: casi todo se cancela.`,
        limWhy: r`El denominador $n + 1$ crece sin límite, así que $\frac{${c}}{n+1} \to 0$.`,
        ratEx: `${c}/(n + 1)`,
        at1: F(c, 2),
        ...rational(F(0)),
      };
    },
  },
  {
    lvl: 2,
    test: 'razon',
    elige: true,
    why: r`el término tiene un **factorial**, $n!$: al dividir $a_{n+1}$ entre $a_n$ se simplifica con $(n+1)! = (n+1)\,n!$.`,
    make: (rng) => {
      const c = rng.int(2, 6);
      return {
        a: r`\frac{n!}{${c}^{n}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(n+1)!}{${c}^{n+1}} \cdot \frac{${c}^{n}}{n!} = \frac{n+1}{${c}}`,
        how: r`Usa $${c}^{n+1} = ${c}\cdot ${c}^{n}$ y $(n+1)! = (n+1)\cdot n!$: casi todo se cancela.`,
        limWhy: r`El numerador $n + 1$ crece sin límite, así que $\frac{n+1}{${c}} \to \infty$.`,
        ratEx: `(n + 1)/${c}`,
        at1: F(2, c),
        ...infinite(),
      };
    },
  },
  {
    lvl: 2,
    test: 'razon',
    why: r`el término mezcla potencias con exponente $n$ y un factor $n$: al dividir $a_{n+1}$ entre $a_n$ las potencias se simplifican.`,
    make: (rng) => {
      const { c, d } = coprime(rng, 2, 7);
      return {
        a: r`\frac{${c}^{n}}{${d}^{n}\,n}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{${c}^{n+1}}{${d}^{n+1}(n+1)} \cdot \frac{${d}^{n}\,n}{${c}^{n}} = \frac{${c}}{${d}} \cdot \frac{n}{n+1}`,
        how: r`Separa $${c}^{n+1} = ${c}\cdot ${c}^{n}$ y $${d}^{n+1} = ${d}\cdot ${d}^{n}$; las potencias se cancelan y queda $\frac{n}{n+1}$.`,
        limWhy: r`Como $\frac{n}{n+1} \to 1$, el límite es $\frac{${c}}{${d}}$.`,
        ratEx: `${c}*n/(${d}*(n + 1))`,
        at1: F(c, 2 * d),
        ...rational(F(c, d)),
      };
    },
  },
  {
    lvl: 2,
    test: 'razon',
    why: r`el término lleva una exponencial $c^{n}$ en el denominador: al dividir $a_{n+1}$ entre $a_n$ se simplifica.`,
    make: (rng) => {
      const c = rng.int(2, 5);
      const k = rng.int(1, 6);
      return {
        a: r`\frac{n^{2} + ${k}}{${c}^{n}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(n+1)^{2} + ${k}}{${c}^{n+1}} \cdot \frac{${c}^{n}}{n^{2} + ${k}} = \frac{1}{${c}} \cdot \frac{(n+1)^{2} + ${k}}{n^{2} + ${k}}`,
        how: r`Usa $${c}^{n+1} = ${c}\cdot ${c}^{n}$: la exponencial se cancela y queda un cociente de polinomios.`,
        limWhy: r`Un cociente de polinomios del mismo grado tiende al cociente de sus coeficientes principales: $\frac{(n+1)^{2} + ${k}}{n^{2} + ${k}} \to 1$. El límite es $\frac{1}{${c}}$.`,
        ratEx: `((n + 1)^2 + ${k})/(${c}*(n^2 + ${k}))`,
        at1: F(4 + k, c * (1 + k)),
        ...rational(F(1, c)),
      };
    },
  },
  {
    lvl: 3,
    test: 'razon',
    elige: true,
    why: r`el término tiene **factoriales** $(2n)!$ y $(n!)^{2}$: el cociente $\frac{a_{n+1}}{a_n}$ los simplifica casi por completo.`,
    make: (rng) => {
      const c = rng.pick([2, 3, 4, 5, 6, 8]);
      return {
        a: r`\frac{(2n)!}{${c}^{n}\,(n!)^{2}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{(2n+2)!}{${c}^{n+1}\,((n+1)!)^{2}} \cdot \frac{${c}^{n}\,(n!)^{2}}{(2n)!} = \frac{(2n+2)(2n+1)}{${c}\,(n+1)^{2}} = \frac{2(2n+1)}{${c}\,(n+1)}`,
        how: r`Usa $(2n+2)! = (2n+2)(2n+1)(2n)!$ y $(n+1)! = (n+1)\,n!$; además $(2n+2) = 2(n+1)$, así que un factor $n+1$ se cancela.`,
        limWhy: r`Divide numerador y denominador entre $n$: $\frac{2(2n+1)}{n+1} \to 4$. El límite es $\frac{4}{${c}}${F(4, c).isInt() ? ` = ${fmt.num(F(4, c))}` : F(4, c).d === c ? '' : ` = ${fmt.num(F(4, c))}`}$.`,
        ratEx: `2*(2n + 1)/(${c}*(n + 1))`,
        at1: F(3, c),
        ...rational(F(4, c)),
        note: c === 4 ? r`Con $L = 1$ esta prueba no decide. (De hecho, los términos $\frac{(2n)!}{4^{n}(n!)^{2}}$ se parecen a $\frac{1}{\sqrt{\pi n}}$ y la serie diverge, pero la razón no lo detecta.)` : undefined,
      };
    },
  },
  {
    lvl: 3,
    test: 'razon',
    elige: true,
    why: r`el término combina un **factorial** con $n^{n}$: el cociente $\frac{a_{n+1}}{a_n}$ los simplifica y deja una forma conocida.`,
    make: (rng) => {
      const c = rng.int(1, 4);
      return {
        a: r`\frac{${c === 1 ? '' : `${c}^{n}\\,`}n!}{n^{n}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = ${c === 1 ? '' : `${c}\\,`}\frac{(n+1)!}{(n+1)^{n+1}} \cdot \frac{n^{n}}{n!} = ${c === 1 ? '' : `${c}\\,`}\left(\frac{n}{n+1}\right)^{n} = \frac{${c}}{\left(1 + \frac{1}{n}\right)^{n}}`,
        how: r`Usa $(n+1)! = (n+1)\,n!$ y $(n+1)^{n+1} = (n+1)\,(n+1)^{n}$: el factor $n+1$ se cancela y queda $\left(\frac{n}{n+1}\right)^{n}$.`,
        limWhy: r`Como $\left(1 + \frac{1}{n}\right)^{n} \to e$, el límite es $\frac{${c}}{e}$.`,
        ratEx: `${c}/(1 + 1/n)^n`,
        at1: F(c, 2),
        ...exactL(c === 1 ? '1/e' : `${c}/e`, r`\frac{${c}}{e}`, c / Math.E),
      };
    },
  },
  {
    lvl: 2,
    test: 'razon',
    why: r`el término es una expresión con $n$ sin exponenciales ni factoriales (aquí la prueba no ayuda).`,
    make: (rng) => {
      const p = rng.pick([1, 2]);
      return {
        a: r`\frac{1}{${nk(p)}}`,
        n0: 1,
        chain: r`\left|\frac{a_{n+1}}{a_n}\right| = \frac{1/(n+1)${p === 1 ? '' : `^{${p}}`}}{1/${nk(p)}} = \left(\frac{n}{n+1}\right)${p === 1 ? '' : `^{${p}}`}`,
        how: r`Divide fracciones: invierte la de abajo y multiplica.`,
        limWhy: r`Como $\frac{n}{n+1} \to 1$, el límite es $1$.`,
        ratEx: `(n/(n + 1))^${p}`,
        at1: F(1, 2 ** p),
        ...rational(F(1)),
        note: r`Con $L = 1$ la prueba no decide. Fíjate: $\sum \frac{1}{n}$ diverge y $\sum \frac{1}{n^{2}}$ converge, y las dos dan $L = 1$; se necesita otra prueba (aquí, una serie $p$).`,
      };
    },
  },
  /* ======================= prueba de la raíz ======================= */
  {
    lvl: 1,
    test: 'raiz',
    elige: true,
    why: r`todo el término está elevado a la $n$: la raíz $n$-ésima deshace la potencia.`,
    make: (rng) => {
      const al = rng.int(1, 2);
      const ga = al + rng.int(1, 4);
      const be = rng.int(1, 5);
      const de = rng.int(1, 5);
      return {
        a: r`\left(\frac{${al === 1 ? '' : al}n + ${be}}{${ga}n + ${de}}\right)^{n}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \sqrt[n]{\left(\frac{${al === 1 ? '' : al}n + ${be}}{${ga}n + ${de}}\right)^{n}} = \frac{${al === 1 ? '' : al}n + ${be}}{${ga}n + ${de}}`,
        how: r`La base es positiva, así que $\sqrt[n]{x^{n}} = x$.`,
        limWhy: r`Divide numerador y denominador entre $n$: $\frac{${al} + ${be}/n}{${ga} + ${de}/n} \to ${fmt.frac(al, ga)}$.`,
        ratEx: `(${al}n + ${be})/(${ga}n + ${de})`,
        at1: F(al + be, ga + de),
        ...rational(F(al, ga)),
      };
    },
  },
  {
    lvl: 2,
    test: 'raiz',
    elige: true,
    why: r`todo el término está elevado a la $n$: la raíz $n$-ésima deshace la potencia.`,
    make: (rng) => {
      let al = rng.int(1, 5);
      let ga = rng.int(1, 6);
      for (let i = 0; i < 30 && al === ga; i++) ga = rng.int(1, 6);
      if (al === ga) ga = al + 1;
      const be = rng.int(1, 5);
      const de = rng.int(1, 5);
      return {
        a: r`\left(\frac{${al === 1 ? '' : al}n + ${be}}{${ga === 1 ? '' : ga}n + ${de}}\right)^{n}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \frac{${al === 1 ? '' : al}n + ${be}}{${ga === 1 ? '' : ga}n + ${de}}`,
        how: r`La base es positiva, así que $\sqrt[n]{x^{n}} = x$.`,
        limWhy: r`Divide numerador y denominador entre $n$: $\frac{${al} + ${be}/n}{${ga} + ${de}/n} \to ${fmt.frac(al, ga)}$.`,
        ratEx: `(${al}n + ${be})/(${ga}n + ${de})`,
        at1: F(al + be, ga + de),
        ...rational(F(al, ga)),
      };
    },
  },
  {
    lvl: 3,
    test: 'raiz',
    why: r`todo el término está elevado a la $n$: la raíz $n$-ésima deshace la potencia.`,
    make: (rng) => {
      const al = rng.int(1, 4);
      const be = rng.int(1, 4);
      const de = rng.int(be + 1, be + 4);
      return {
        a: r`\left(\frac{${al === 1 ? '' : al}n + ${be}}{${al === 1 ? '' : al}n + ${de}}\right)^{n}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \frac{${al === 1 ? '' : al}n + ${be}}{${al === 1 ? '' : al}n + ${de}}`,
        how: r`La base es positiva, así que $\sqrt[n]{x^{n}} = x$.`,
        limWhy: r`Divide numerador y denominador entre $n$: $\frac{${al} + ${be}/n}{${al} + ${de}/n} \to \frac{${al}}{${al}} = 1$.`,
        ratEx: `(${al}n + ${be})/(${al}n + ${de})`,
        at1: F(al + be, al + de),
        ...rational(F(1)),
        note: r`Con $L = 1$ la prueba no decide. (Aquí los términos tienden a $e^{${fmt.frac(be - de, al)}} \ne 0$, así que la serie diverge por la prueba de la divergencia; pero eso se ve con otra herramienta.)`,
      };
    },
  },
  {
    lvl: 1,
    test: 'raiz',
    why: r`el término es una expresión elevada a la $n$: la raíz $n$-ésima la simplifica.`,
    make: (rng) => {
      const c = rng.int(2, 6);
      return {
        a: r`\frac{${c}^{n}}{n^{n}}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \sqrt[n]{\frac{${c}^{n}}{n^{n}}} = \frac{${c}}{n}`,
        how: r`Como $\frac{${c}^{n}}{n^{n}} = \left(\frac{${c}}{n}\right)^{n}$, la raíz $n$-ésima deja $\frac{${c}}{n}$.`,
        limWhy: r`El denominador $n$ crece sin límite, así que $\frac{${c}}{n} \to 0$.`,
        ratEx: `${c}/n`,
        at1: F(c),
        ...rational(F(0)),
      };
    },
  },
  {
    lvl: 2,
    test: 'raiz',
    why: r`el término tiene una exponencial $c^{n}$ en el denominador: la raíz $n$-ésima la convierte en $c$.`,
    make: (rng) => {
      const c = rng.int(2, 5);
      const k = rng.int(1, 3);
      return {
        a: r`\frac{${nk(k)}}{${c}^{n}}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \frac{\left(n^{1/n}\right)${k === 1 ? '' : `^{${k}}`}}{${c}}`,
        how: k === 1 ? r`$\sqrt[n]{n} = n^{1/n}$ y $\sqrt[n]{${c}^{n}} = ${c}$.` : r`$\sqrt[n]{n^{${k}}} = \left(n^{1/n}\right)^{${k}}$ y $\sqrt[n]{${c}^{n}} = ${c}$.`,
        limWhy: r`Es un límite conocido que $n^{1/n} \to 1$ cuando $n \to \infty$; entonces el límite es $\frac{1}{${c}}$.`,
        ratEx: `n^(${k}/n)/${c}`,
        at1: F(1, c),
        noOracle: true,
        ...rational(F(1, c)),
      };
    },
  },
  {
    lvl: 2,
    test: 'raiz',
    why: r`el término es una expresión elevada a la $n$: la raíz $n$-ésima la simplifica.`,
    make: (rng) => {
      const c = rng.int(2, 6);
      return {
        a: r`\frac{n^{n}}{${c}^{n}}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \sqrt[n]{\frac{n^{n}}{${c}^{n}}} = \frac{n}{${c}}`,
        how: r`Como $\frac{n^{n}}{${c}^{n}} = \left(\frac{n}{${c}}\right)^{n}$, la raíz $n$-ésima deja $\frac{n}{${c}}$.`,
        limWhy: r`El numerador $n$ crece sin límite, así que $\frac{n}{${c}} \to \infty$.`,
        ratEx: `n/${c}`,
        at1: F(1, c),
        ...infinite(),
      };
    },
  },
  {
    lvl: 3,
    test: 'raiz',
    elige: true,
    why: r`todo el término está elevado a la $n$ (o a $n^{2}$): la raíz $n$-ésima deshace la potencia y deja un límite conocido.`,
    make: (rng) => {
      const c = rng.int(1, 4);
      const base = r`\left(1 + \frac{1}{n}\right)`;
      return {
        a: c === 1 ? r`${base}^{n^{2}}` : r`\frac{${base}^{n^{2}}}{${c}^{n}}`,
        n0: 1,
        chain: c === 1 ? r`\sqrt[n]{|a_n|} = ${base}^{n}` : r`\sqrt[n]{|a_n|} = \frac{${base}^{n}}{${c}}`,
        how: c === 1 ? r`$\sqrt[n]{\left(1 + \frac{1}{n}\right)^{n^{2}}} = \left(1 + \frac{1}{n}\right)^{n}$.` : r`$\sqrt[n]{\left(1 + \frac{1}{n}\right)^{n^{2}}} = \left(1 + \frac{1}{n}\right)^{n}$ y $\sqrt[n]{${c}^{n}} = ${c}$.`,
        limWhy: c === 1 ? r`Como $\left(1 + \frac{1}{n}\right)^{n} \to e$, el límite es $e$.` : r`Como $\left(1 + \frac{1}{n}\right)^{n} \to e$, el límite es $\frac{e}{${c}}$.`,
        ratEx: c === 1 ? `(1 + 1/n)^n` : `(1 + 1/n)^n/${c}`,
        at1: F(2, c),
        ...exactL(c === 1 ? 'e' : `e/${c}`, c === 1 ? 'e' : r`\frac{e}{${c}}`, Math.E / c),
      };
    },
  },
  {
    lvl: 3,
    test: 'raiz',
    elige: true,
    why: r`todo el término está elevado a una potencia de $n$: la raíz $n$-ésima la deshace y deja un límite conocido.`,
    make: (rng) => {
      const c = rng.int(1, 3);
      return {
        a: r`\left(\frac{n}{n+1}\right)^{${c === 1 ? '' : c}n^{2}}`,
        n0: 1,
        chain: r`\sqrt[n]{|a_n|} = \left(\frac{n}{n+1}\right)^{${c === 1 ? '' : c}n} = \left[\frac{1}{\left(1 + \frac{1}{n}\right)^{n}}\right]${c === 1 ? '' : `^{${c}}`}`,
        how: r`$\sqrt[n]{x^{${c === 1 ? '' : c}n^{2}}} = x^{${c === 1 ? '' : c}n}$, y $\frac{n}{n+1} = \frac{1}{1 + 1/n}$.`,
        limWhy: r`Como $\left(1 + \frac{1}{n}\right)^{n} \to e$, el límite es $\left(\frac{1}{e}\right)${c === 1 ? '' : `^{${c}}`} = \frac{1}{e${c === 1 ? '' : `^{${c}}`}}$.`,
        ratEx: `(1/(1 + 1/n)^n)^${c}`,
        at1: F(1, 2 ** c),
        ...exactL(c === 1 ? '1/e' : `1/e^${c}`, r`\frac{1}{e${c === 1 ? '' : `^{${c}}`}}`, 1 / Math.E ** c),
      };
    },
  },
];

const concIdx = (lVal: number): 0 | 1 | 2 => (!Number.isFinite(lVal) || lVal > 1 + 1e-9 ? 1 : lVal < 1 - 1e-9 ? 0 : 2);

function pool(test: Test, level: Level, elige = false): Fam[] {
  return FAMS.filter((f) => f.test === test && (!elige || f.elige) && (level === 1 ? f.lvl === 1 : level === 2 ? f.lvl <= 2 : f.lvl >= 2));
}

/** Opcionalmente le pone el factor de signo (−1)^n. */
const withSign = (a: string, signed: boolean): string => (signed ? r`(-1)^{n}\,${a}` : a);

function limTexFor(test: Test): string {
  return test === 'razon' ? r`L = \lim_{n\to\infty} \left|\frac{a_{n+1}}{a_n}\right|` : r`L = \lim_{n\to\infty} \sqrt[n]{|a_n|}`;
}

/** Pasos de la solución comunes a las tres variantes. */
function stepsFor(test: Test, inst: Inst, signed: boolean): ReturnType<typeof step>[] {
  const idx = concIdx(inst.lVal);
  const abs = signed ? r`Se toma el valor absoluto, así que el signo $(-1)^{n}$ no influye. ` : '';
  const askText =
    test === 'razon'
      ? r`¿Cuánto vale $\left|\frac{a_{n+1}}{a_n}\right|$, ya simplificado, cuando $n = 1$?`
      : r`¿Cuánto vale $\sqrt[n]{|a_n|}$, ya simplificado, cuando $n = 1$?`;
  const first =
    test === 'razon'
      ? step(
          r`Forma el cociente $\left|\frac{a_{n+1}}{a_n}\right|$ (los términos son distintos de cero, así que se puede dividir). ${abs}${inst.how}`,
          inst.chain,
          { prompt: askText, answer: ans.frac(inst.at1) },
        )
      : step(r`Calcula la raíz $n$-ésima de $|a_n|$. ${abs}${inst.how}`, inst.chain, { prompt: askText, answer: ans.frac(inst.at1) });
  const second = step(r`Calcula el límite. ${inst.limWhy}`, r`${limTexFor(test)} = ${inst.lTex}`);
  const last =
    idx === 0
      ? step(r`Como $L = ${inst.lTex} < 1$, la serie **converge absolutamente**.`)
      : idx === 1
        ? step(r`Como $L = ${inst.lTex}${Number.isFinite(inst.lVal) ? ' > 1' : ''}$${Number.isFinite(inst.lVal) ? '' : ' (infinito)'}, la serie **diverge**.`)
        : step(r`Como $L = 1$, la prueba **no concluye**. ${inst.note ?? ''}`);
  return [first, second, last];
}

function generateInst(rng: Rng, level: Level, test: Test, elige: boolean): { inst: Inst; fam: Fam } {
  const p = pool(test, level, elige);
  for (let i = 0; i < 50; i++) {
    const fam = rng.pick(p);
    const inst = fam.make(rng);
    if (elige && concIdx(inst.lVal) === 2) continue;
    return { inst, fam };
  }
  const fam = p[0]!;
  return { inst: fam.make(rng), fam };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: aplicar una prueba                                        */
/* -------------------------------------------------------------------------- */

function aplica(rng: Rng, level: Level, test: Test): Problem {
  const { inst } = generateInst(rng, level, test, false);
  const signed = level >= 2 && rng.bool(0.35);
  const idx = concIdx(inst.lVal);
  const name = test === 'razon' ? 'la prueba de la razón' : 'la prueba de la raíz';
  const lbl = test === 'razon' ? r`$L = \lim_{n\to\infty} \left|\frac{a_{n+1}}{a_n}\right| =$` : r`$L = \lim_{n\to\infty} \sqrt[n]{|a_n|} =$`;
  const lFrac = inst.lFrac;
  const trap =
    lFrac && !lFrac.isZero() && !lFrac.equals(1)
      ? [{ answer: [lFrac.inv().toExpr(), idx] as (string | number)[], message: test === 'razon' ? r`Invertiste el cociente: es $\frac{a_{n+1}}{a_n}$ (el término siguiente arriba), no $\frac{a_n}{a_{n+1}}$.` : r`Revisa el cálculo: la raíz $n$-ésima de $\left(\frac{x}{y}\right)^{n}$ es $\frac{x}{y}$, no su inverso.` }]
      : undefined;

  return {
    variant: test,
    statement: r`Aplica ${name} a la serie $${sumTex(withSign(inst.a, signed), inst.n0)}$. Calcula $${limTexFor(test)}$ (entero, fracción simplificada o valor exacto; si es infinito, escribe inf) y concluye.`,
    answer: ans.multi([
      [lbl, inst.L],
      [r`Conclusión`, conclAns(idx)],
    ]),
    oracle: inst.noOracle ? undefined : { kind: 'limit', f: inst.ratEx, var: 'n', at: 'inf', part: 0 },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 170,
    hints:
      test === 'razon'
        ? [
            r`Escribe $a_{n+1}$ sustituyendo $n$ por $n+1$ y divide entre $a_n$. Simplifica antes de tomar el límite: $(n+1)! = (n+1)\,n!$ y $c^{n+1} = c\cdot c^{n}$.`,
            r`Si $L < 1$ la serie converge absolutamente; si $L > 1$ (o $\infty$) diverge; si $L = 1$ la prueba no concluye.`,
          ]
        : [
            r`Si todo el término está elevado a la $n$, la raíz $n$-ésima la deshace: $\sqrt[n]{x^{n}} = x$ para $x > 0$.`,
            r`Si $L < 1$ la serie converge absolutamente; si $L > 1$ (o $\infty$) diverge; si $L = 1$ la prueba no concluye.`,
          ],
    traps: trap as Problem['traps'],
    solution: stepsFor(test, inst, signed),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir la prueba                                               */
/* -------------------------------------------------------------------------- */

const TEST_OPTS = ['La prueba de la razón', 'La prueba de la raíz', 'Ninguna de las dos se puede aplicar'];

function elige(rng: Rng, level: Level): Problem {
  const test: Test = rng.pick<Test>(['razon', 'raiz']);
  const { inst, fam } = generateInst(rng, level, test, true);
  const signed = level >= 3 && rng.bool(0.3);
  const lbl = r`Valor de $L$ con esa prueba`;
  const tail = stepsFor(test, inst, signed);

  return {
    variant: 'elige',
    statement: r`Para decidir si converge la serie $${sumTex(withSign(inst.a, signed), inst.n0)}$ conviene una de estas dos pruebas: la de la razón ($L = \lim \left|\frac{a_{n+1}}{a_n}\right|$) o la de la raíz ($L = \lim \sqrt[n]{|a_n|}$). Elige la más conveniente y calcula su $L$ (entero, fracción simplificada o valor exacto; si es infinito, escribe inf).`,
    answer: ans.multi([
      [r`Prueba más conveniente`, ans.choice(TEST_OPTS, test === 'razon' ? 0 : 1, { fixedOrder: true })],
      [lbl, inst.L],
    ]),
    oracle: inst.noOracle ? undefined : { kind: 'limit', f: inst.ratEx, var: 'n', at: 'inf', part: 1 },
    seconds: 130,
    hints: [
      r`Mira cómo está escrito $a_n$: con factoriales ($n!$) la razón los simplifica; con una expresión entera elevada a la $n$, la raíz $n$-ésima la deshace.`,
      r`Después de elegir, calcula $L$ y recuerda: $L < 1$ converge absolutamente, $L > 1$ diverge.`,
    ],
    solution: [
      step(
        test === 'razon'
          ? r`Elige la **prueba de la razón**: ${fam.why} (La raíz $n$-ésima de un factorial es difícil de manejar.)`
          : r`Elige la **prueba de la raíz**: ${fam.why} (Con la razón, el cociente de dos potencias $n$-ésimas con bases distintas se complica.)`,
        undefined,
        { prompt: r`¿Qué prueba conviene aquí?`, answer: ans.choice(TEST_OPTS, test === 'razon' ? 0 : 1, { fixedOrder: true }) },
      ),
      ...tail,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series/razon-raiz',

  lesson: {
    intro: r`Las pruebas de la **razón** y de la **raíz** comparan la serie con una geométrica sin necesidad de elegir una serie de comparación. Se calcula un número $L$: con la razón, $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$; con la raíz, $L = \lim \sqrt[n]{|a_n|}$. Si $L < 1$ la serie converge absolutamente, si $L > 1$ diverge y si $L = 1$ la prueba no decide. Son ideales con factoriales y con potencias $n$-ésimas.`,

    visual: {
      text: r`Los puntos \azul{azules} son la razón $\frac{a_{n+1}}{a_n}$ de la serie $\sum \frac{n}{2^{n}}$, que vale $\frac{n+1}{2n}$. Al crecer $n$ se acercan a la recta \verde{verde}, $L = \frac{1}{2}$, que queda por debajo de la recta \rojo{roja} en $1$: la serie se comporta como una geométrica de razón $\frac{1}{2}$ y converge.

En la recta numérica ves la regla completa: si $L$ cae en la zona \verde{verde}, ($L < 1$), converge absolutamente; si cae en la zona \rojo{roja}, ($L > 1$), diverge; justo en $1$, \naranja{no se puede concluir}.`,
      figures: [
        {
          figure: graph({
            x: [0, 11],
            y: [0, 1.2],
            hlines: [
              { at: 1, color: 'rojo', dashed: true, label: r`1` },
              { at: 0.5, color: 'verde', label: r`L = \frac{1}{2}` },
            ],
            fns: [{ expr: '(x + 1)/(2x)', color: 'azul', domain: [1, 10], dashed: true }],
            points: Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: `(${i + 1} + 1)/(2*${i + 1})`, color: 'azul' as const })),
            xLabel: 'n',
            alt: `Puntos azules de la razón entre términos consecutivos de n entre dos a la n: empiezan en uno y bajan hacia una recta verde en un medio, siempre por debajo de una recta roja punteada en uno.`,
          }),
          caption: r`La razón \azul{$\frac{a_{n+1}}{a_n}$} se acerca a \verde{$L = \frac{1}{2}$}, menor que $1$: converge.`,
        },
        {
          figure: numberline({
            range: [0, 3],
            intervals: [
              { from: 0, to: 1, fromClosed: true, toClosed: false, color: 'verde' },
              { from: 1, to: 3, fromClosed: false, toClosed: true, color: 'rojo' },
            ],
            points: [{ x: 1, label: r`L = 1: no concluye`, color: 'naranja', open: true }],
            alt: `Recta numérica de cero a tres. De cero a uno, en verde, la serie converge absolutamente. De uno a tres, en rojo, diverge. En el uno, marcado en naranja, la prueba no concluye.`,
          }),
          caption: r`\verde{$L < 1$}: converge absolutamente. \rojo{$L > 1$}: diverge. \naranja{$L = 1$}: no concluye.`,
        },
      ],
    },

    auditory: {
      script:
        'Quieres saber si una suma infinita es finita, y los términos se parecen a una progresión geométrica. La prueba de la razón mira cuánto cambia cada término respecto al anterior: divides el término siguiente entre el término actual, tomas su tamaño, y miras a qué número se acerca ese cociente cuando n crece. Llama a ese número ele. Si ele es menor que uno, los términos disminuyen más rápido que los de una geométrica convergente, y la serie converge absolutamente. Si ele es mayor que uno, o infinito, los términos crecen, y la serie diverge. Si ele vale exactamente uno, la prueba no dice nada. La prueba de la raíz es parecida: sacas la raíz enésima del tamaño del término y miras su límite, con las mismas reglas. Sirve cuando todo el término está elevado a la n. Para recordarlo: con factoriales, usa la razón; con potencias enésimas, usa la raíz.',
      mnemonic: 'Factorial: razón. Elevado a la n: raíz. Ele menor que uno, converge; mayor que uno, diverge; igual a uno, ni idea.',
      selfTalk: 'Explica en voz alta por qué la prueba de la razón no sirve para decidir si converge la serie de uno entre n al cuadrado, y qué prueba usarías.',
    },

    reading: {
      text: r`**Prueba de la razón.** Sea $\sum a_n$ con $a_n \ne 0$ y $L = \lim_{n\to\infty} \left|\frac{a_{n+1}}{a_n}\right|$.

- Si $L < 1$, la serie converge absolutamente.
- Si $L > 1$ o $L = \infty$, la serie diverge.
- Si $L = 1$, la prueba no concluye.

**Prueba de la raíz.** Sea $L = \lim_{n\to\infty} \sqrt[n]{|a_n|}$. Las conclusiones son las mismas: $L < 1$ converge absolutamente; $L > 1$ o $L = \infty$ diverge; $L = 1$ no concluye.

**Procedimiento.**

1. Elige: razón si hay factoriales o un cociente de potencias con bases fijas; raíz si todo el término está elevado a la $n$.
2. Escribe y simplifica $\left|\frac{a_{n+1}}{a_n}\right|$ (usa $(n+1)! = (n+1)\,n!$ y $c^{n+1} = c\cdot c^{n}$) o $\sqrt[n]{|a_n|}$.
3. Calcula el límite $L$ y compáralo con $1$.

**Notas.** Con $L = 1$ pueden pasar ambas cosas: $\sum \frac{1}{n}$ diverge y $\sum \frac{1}{n^{2}}$ converge, y las dos dan $L = 1$ (con series $p$ o racionales, estas pruebas casi nunca sirven). Son límites útiles: $\left(1 + \frac{1}{n}\right)^{n} \to e$ y $n^{1/n} \to 1$.`,
      terms: [
        { term: 'Prueba de la razón', def: r`Criterio basado en $L = \lim \left|\frac{a_{n+1}}{a_n}\right|$: converge absolutamente si $L < 1$, diverge si $L > 1$.` },
        { term: 'Prueba de la raíz', def: r`Criterio basado en $L = \lim \sqrt[n]{|a_n|}$ con las mismas conclusiones que la razón.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $c$ estudias $a_n = \frac{n}{c^{n}}$, cuya razón es $\frac{n+1}{c\,n}$. **Predice**: ¿qué valor tendrá $L$ si $c = 2$? ¿Y si $c = 0.5$? Luego mueve $c$ y observa cómo la curva \azul{azul} se acerca a la recta \verde{verde} $L = \frac{1}{c}$. Busca: ¿para qué valores de $c$ queda $L$ por debajo de la recta \rojo{roja} de $1$ (converge)? ¿Qué pasa exactamente con $c = 1$? Anota qué serie es $a_n$ cuando $c = 1$ y qué sabes de ella.`,
      explore: {
        params: [{ name: 'c', label: 'c', min: 0.5, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [0, 13],
          y: [0, 4.5],
          hlines: [
            { at: 1, color: 'rojo', dashed: true, label: r`1` },
            { at: '1/c', color: 'verde', label: r`L` },
          ],
          fns: [{ expr: '(x + 1)/(c*x)', color: 'azul', domain: [1, 12], dashed: true }],
          points: [1, 2, 3, 4, 5, 6].map((n) => ({ x: n, y: `(${n} + 1)/(c*${n})`, color: 'azul' as const })),
          xLabel: 'n',
          alt: `Puntos azules de la razón entre términos consecutivos de n entre c a la n, que bajan hacia una recta verde en uno entre c, junto a una recta roja punteada en uno.`,
        }),
        readouts: [
          { label: r`$L = \frac{1}{c}$`, expr: '1/c', decimals: 3 },
          { label: r`Razón en $n = 10$`, expr: '11/(10*c)', decimals: 3 },
        ],
        prompt: r`Si la recta \verde{$L$} queda por debajo de la \rojo{roja} (en $1$), la serie converge absolutamente; si queda por encima, diverge; si coincide, la prueba no decide.`,
      },
    },

    formulas: [
      r`L = \lim_{n\to\infty} \left|\frac{a_{n+1}}{a_n}\right| \quad\text{o}\quad L = \lim_{n\to\infty} \sqrt[n]{|a_n|}`,
      r`L < 1 \Rightarrow \text{converge abs.}; \quad L > 1 \Rightarrow \text{diverge}; \quad L = 1 \Rightarrow \text{no concluye}`,
      r`(n+1)! = (n+1)\,n!`,
    ],

    mistakes: [
      {
        wrong: r`«Como $L = 1$, la serie converge».`,
        right: r`Con $L = 1$ la prueba **no concluye**.`,
        why: r`$\sum \frac{1}{n}$ y $\sum \frac{1}{n^{2}}$ dan $L = 1$, pero una diverge y la otra converge. Usa otra prueba (serie $p$, comparación…).`,
      },
      {
        wrong: r`«Razón: $\frac{a_n}{a_{n+1}}$».`,
        right: r`$\left|\frac{a_{n+1}}{a_n}\right|$: el término siguiente arriba.`,
        why: r`Invertir el cociente da el recíproco de $L$ y cambia la conclusión: con $L = \frac{1}{2}$ obtendrías $2$ y dirías que diverge.`,
      },
      {
        wrong: r`«$(n+1)! = n! + 1$».`,
        right: r`$(n+1)! = (n+1)\cdot n!$.`,
        why: r`El factorial multiplica: $(n+1)! = (n+1)\,n\,(n-1)\cdots 1$. Por eso $\frac{(n+1)!}{n!} = n + 1$.`,
      },
    ],

    realWorld: r`La prueba de la razón es la herramienta estándar para saber en qué valores de $x$ converge una serie de potencias, la base de las series de Taylor con las que las calculadoras evalúan $e^{x}$, $\sen x$ y $\ln x$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'raiz':
        return aplica(rng, level, 'raiz');
      case 'elige':
        return elige(rng, level);
      default:
        return aplica(rng, level, 'razon');
    }
  },
});
