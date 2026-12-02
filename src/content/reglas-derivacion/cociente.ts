/**
 * Regla del cociente: derivar cocientes de funciones, (u/v)' = (u'v - uv')/v², y simplificar.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { POS_DOMAIN, alignedRows, bigFracTex, dList, parTex, pt, ptAdd, ptEvalInt, ptMul, ptNeg, randTerms, sumEx, sumTex, wrapTex, type PT } from './_reglas-a';

const VARIANTS = ['polinomios', 'con-e-o-raiz', 'en-un-punto', 'plantear'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Numerador de la regla del cociente: u'v - uv'. */
const quotientNum = (u: PT[], v: PT[]): PT[] => ptAdd(ptMul(dList(u), v), ptNeg(ptMul(u, dList(v))));

/** Denominador v² en LaTeX (sin desarrollar si v tiene varios términos). */
function denSquare(v: PT[]): string {
  return v.length === 1 ? sumTex(ptMul(v, v)) : String.raw`${parTex(v)}^{2}`;
}

const lead = (rng: Rng, fx: string): string => {
  const k = rng.pick([0, 1, 2]);
  const tail = r` Escribe $f'(x)$ como una sola fracción, con el numerador simplificado.`;
  if (k === 0) return r`Usa la regla del cociente para derivar $f(x) = ${fx}$.${tail}`;
  if (k === 1) return r`Deriva $f(x) = ${fx}$.${tail}`;
  return r`Halla $f'(x)$ si $f(x) = ${fx}$.${tail}`;
};

/* -------------------------------------------------------------------------- */
/*  Pares de polinomios (u, v)                                                 */
/* -------------------------------------------------------------------------- */

const positiveLead = (list: PT[]): PT[] => list.map((t, k) => (k === 0 ? { ...t, c: t.c.abs() } : t));

function quotientPair(rng: Rng, level: Level): { u: PT[]; v: PT[] } {
  for (let i = 0; i < 200; i++) {
    let u: PT[];
    let v: PT[];
    if (level === 1) {
      u = randTerms(rng, [1, 0], 6);
      v = positiveLead(randTerms(rng, [1, 0], 6));
    } else if (level === 2) {
      const s = rng.int(0, 3);
      if (s === 0) {
        u = randTerms(rng, rng.pick([[2, 1, 0], [2, 0], [2, 1]]), 5);
        v = positiveLead(randTerms(rng, [1, 0], 5));
      } else if (s === 1) {
        u = randTerms(rng, [1, 0], 5);
        v = [pt(1, 2), pt(rng.int(1, 6), 0)];
      } else if (s === 2) {
        u = [pt(rng.pick([1, 1, 2, 3]), rng.pick([2, 3]))];
        v = positiveLead(randTerms(rng, [1, 0], 5));
      } else {
        u = randTerms(rng, [2, 0], 5);
        v = positiveLead(randTerms(rng, [1, 0], 4));
      }
    } else {
      u = randTerms(rng, rng.pick([[2, 1, 0], [2, 1], [3, 0], [3, 1], [2, 0], [3, 2]]), 5);
      v = rng.bool(0.5) ? [pt(1, 2), pt(rng.int(1, 5), 0)] : [pt(1, 2), pt(rng.intNZ(-3, 3), 1), pt(rng.int(3, 7), 0)];
    }
    const N = quotientNum(u, v);
    if (N.length === 0) continue;
    if (level >= 2 && N.length < 2) continue;
    // sin factores comunes evidentes con v (raíces enteras de v que anulen N)
    let cancels = false;
    for (let a = -8; a <= 8; a++) {
      if (ptEvalInt(v, f(a)).isZero() && ptEvalInt(N, f(a)).isZero()) cancels = true;
    }
    if (cancels) continue;
    if (v.length === 1) continue;
    if (v.length > 1 && v.every((t) => t.c.isInt()) && v.map((t) => Math.abs(t.c.n)).reduce((g, x) => gcd(g, x)) > 1) continue;
    return { u, v };
  }
  return { u: [pt(1, 1), pt(1, 0)], v: [pt(1, 1), pt(-2, 0)] };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomios                                                     */
/* -------------------------------------------------------------------------- */

function polinomios(rng: Rng, level: Level): Problem {
  const { u, v } = quotientPair(rng, level);
  const du = dList(u);
  const dv = dList(v);
  const N = quotientNum(u, v);
  const den = denSquare(v);
  return {
    variant: 'polinomios',
    statement: lead(rng, r`\frac{${sumTex(u)}}{${sumTex(v)}}`),
    answer: ans.expr(`(${sumEx(N)})/(${sumEx(v)})^2`, { form: 'single-fraction' }),
    oracle: { kind: 'derivative', f: `(${sumEx(u)})/(${sumEx(v)})` },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 160,
    hints: [
      r`Regla del cociente: $\left(\dfrac{u}{v}\right)' = \dfrac{u'\,v - u\,v'}{v^{2}}$. Cuida el orden: primero la derivada del numerador por el denominador, y se **resta**.`,
      r`Deriva $u$ y $v$ por separado, sustituye todo en la fórmula y desarrolla el numerador. El denominador se deja como $v^{2}$.`,
    ],
    solution: [
      step(r`Es un cociente. Llama $u$ al numerador y $v$ al denominador.`, r`u = ${sumTex(u)}, \qquad v = ${sumTex(v)}`),
      step(r`Deriva el numerador y el denominador por separado.`, r`u' = ${sumTex(du)}, \qquad v' = ${sumTex(dv)}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(sumEx(dv)),
      }),
      step(
        r`Aplica la regla del cociente: derivada del numerador por el denominador, **menos** numerador por derivada del denominador, todo entre el denominador al cuadrado.`,
        r`f'(x) = \frac{u'\,v - u\,v'}{v^{2}} = \frac{${parTex(du)}\cdot ${parTex(v)} - ${parTex(u)}\cdot ${parTex(dv)}}{${den}}`,
      ),
      step(
        r`Desarrolla el numerador (con cuidado al restar el segundo producto) y reduce los términos semejantes. El denominador se queda como $v^{2}$.`,
        r`f'(x) = ${bigFracTex(N, den)}`,
        { prompt: r`¿Cuánto vale $u'\,v$ evaluado en $x = 0$?`, answer: ans.frac(ptEvalInt(ptMul(du, v), f(0))) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: con e^x o con raíz                                             */
/* -------------------------------------------------------------------------- */

interface Fam {
  fTex: string;
  fEx: string;
  uTex: string;
  vTex: string;
  duTex: string;
  dvTex: string;
  duAns: string;
  setup: string;
  /** Paso intermedio opcional (texto y fórmula) antes del resultado. */
  mid?: { text: string; math: string };
  resTex: string;
  resEx: string;
  pos?: boolean;
}

type Kind = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

function family(rng: Rng, level: Level, kind: Kind): Fam {
  const cPool = level === 1 ? [1] : level === 2 ? [1, 1, 2, 3] : [2, 3, 4, 5, -2, -3];
  const c = f(rng.pick(cPool));
  const eC = fmt.coef(c, 'e^{x}');
  const eCEx = ex.coef(c, 'e^x');
  switch (kind) {
    case 'A': {
      // c e^x / (x + b)
      const b = rng.intNZ(-4, 4);
      const lin = fmt.linear(1, b);
      const inner = fmt.linear(1, b - 1);
      const num = b === 1 ? fmt.coef(c, r`x\,e^{x}`) : r`${eC}\left(${inner}\right)`;
      return {
        fTex: r`\frac{${eC}}{${lin}}`,
        fEx: `(${eCEx})/(${ex.linear(1, b)})`,
        uTex: eC,
        vTex: lin,
        duTex: eC,
        dvTex: '1',
        duAns: eCEx,
        setup: r`\frac{${wrapTex(eC)}\cdot \left(${lin}\right) - ${wrapTex(eC)}\cdot 1}{\left(${lin}\right)^{2}}`,
        mid: {
          text: r`Saca el factor común $${eC}$ en el numerador y reduce lo que queda dentro del paréntesis.`,
          math: r`\frac{${eC}\left[\left(${lin}\right) - 1\right]}{\left(${lin}\right)^{2}} = \frac{${num}}{\left(${lin}\right)^{2}}`,
        },
        resTex: r`\frac{${num}}{\left(${lin}\right)^{2}}`,
        resEx: `(${b === 1 ? ex.coef(c, 'x*e^x') : `${eCEx}*(${ex.linear(1, b - 1)})`})/(${ex.linear(1, b)})^2`,
      };
    }
    case 'B': {
      // c e^x / x^n
      const n = rng.int(2, 4);
      const xn = `x^{${n}}`;
      const xp = n === 2 ? 'x' : `x^{${n - 1}}`;
      const dvB = fmt.coef(n, xp);
      const body = fmt.coef(c, r`e^{x}\left(x - ${n}\right)`);
      return {
        fTex: r`\frac{${eC}}{${xn}}`,
        fEx: `(${eCEx})/(x^${n})`,
        uTex: eC,
        vTex: xn,
        duTex: eC,
        dvTex: dvB,
        duAns: eCEx,
        setup: r`\frac{${wrapTex(eC)}\cdot ${xn} - ${wrapTex(eC)}\cdot ${dvB}}{\left(${xn}\right)^{2}}`,
        mid: {
          text: r`Saca el factor común $${fmt.coef(c, `e^{x}${xp}`)}$ del numerador, desarrolla $\left(${xn}\right)^{2} = x^{${2 * n}}$ y cancela potencias de $x$.`,
          math: r`\frac{${fmt.coef(c, `e^{x}${xp}`)}\left(x - ${n}\right)}{x^{${2 * n}}} = \frac{${body}}{x^{${n + 1}}}`,
        },
        resTex: r`\frac{${body}}{x^{${n + 1}}}`,
        resEx: `(${ex.coef(c, `e^x*(x - ${n})`)})/x^${n + 1}`,
      };
    }
    case 'C': {
      // c x^m / e^x
      const m = rng.int(1, 4);
      const xm = m === 1 ? 'x' : `x^{${m}}`;
      const xm1 = m === 1 ? '' : m === 2 ? 'x' : `x^{${m - 1}}`;
      const uT = fmt.coef(c, xm);
      const duT = fmt.coef(c.mul(m), xm1);
      const body = c.equals(1) && xm1 === '' ? `${m} - x` : fmt.coef(c, `${xm1}\\left(${m} - x\\right)`);
      const diffT = fmt.terms([[c.mul(m), xm1], [c.neg(), xm]]);
      return {
        fTex: r`\frac{${uT}}{e^{x}}`,
        fEx: `(${ex.coef(c, m === 1 ? 'x' : `x^${m}`)})/e^x`,
        uTex: uT,
        vTex: 'e^{x}',
        duTex: duT,
        dvTex: 'e^{x}',
        duAns: ex.coef(c.mul(m), m === 1 ? '' : m === 2 ? 'x' : `x^${m - 1}`),
        setup: r`\frac{${wrapTex(duT)}\cdot e^{x} - ${wrapTex(uT)}\cdot e^{x}}{\left(e^{x}\right)^{2}}`,
        mid: {
          text: r`Saca $e^{x}$ como factor común en el numerador y simplifica $\frac{e^{x}}{\left(e^{x}\right)^{2}} = \frac{1}{e^{x}}$.`,
          math: r`\frac{e^{x}\left(${diffT}\right)}{\left(e^{x}\right)^{2}} = \frac{${diffT}}{e^{x}} = \frac{${body}}{e^{x}}`,
        },
        resTex: r`\frac{${body}}{e^{x}}`,
        resEx: `(${ex.coef(c, `${m === 1 ? '' : m === 2 ? 'x*' : `x^${m - 1}*`}(${m} - x)`)})/e^x`,
      };
    }
    case 'D': {
      // c √x / (x + a)
      const cc = f(rng.pick([1, 1, 3, 5, -1, -3]));
      const a = rng.int(1, 5);
      const cS = fmt.coef(cc, r`\sqrt{x}`);
      const dif = cc.sign() > 0 ? (cc.equals(1) ? `${a} - x` : fmt.coef(cc, `\\left(${a} - x\\right)`)) : cc.equals(-1) ? `x - ${a}` : fmt.coef(cc.abs(), `\\left(x - ${a}\\right)`);
      const duD = cc.equals(1) ? r`\frac{1}{2\sqrt{x}}` : cc.equals(-1) ? r`-\frac{1}{2\sqrt{x}}` : r`${cc.sign() < 0 ? '-' : ''}\frac{${cc.abs().n}}{2\sqrt{x}}`;
      return {
        fTex: r`\frac{${cS}}{x + ${a}}`,
        fEx: `(${ex.coef(cc, 'sqrt(x)')})/(x + ${a})`,
        uTex: cS,
        vTex: `x + ${a}`,
        duTex: duD,
        dvTex: '1',
        duAns: `${cc.n}/(2*sqrt(x))`,
        setup: r`\frac{${wrapTex(duD)}\left(x + ${a}\right) - ${wrapTex(cS)}\cdot 1}{\left(x + ${a}\right)^{2}}`,
        mid: {
          text: r`Escribe el numerador con denominador común $2\sqrt{x}$ (recuerda que $\sqrt{x}\cdot\sqrt{x} = x$) y reduce.`,
          math: r`${wrapTex(duD)}\left(x + ${a}\right) - ${wrapTex(cS)} = \frac{${fmt.terms([[cc, `\\left(x + ${a}\\right)`], [cc.mul(-2), 'x']])}}{2\sqrt{x}} = \frac{${dif}}{2\sqrt{x}}`,
        },
        resTex: r`\frac{${dif}}{2\sqrt{x}\left(x + ${a}\right)^{2}}`,
        resEx: `(${cc.sign() > 0 ? ex.coef(cc, `(${a} - x)`) : ex.coef(cc.abs(), `(x - ${a})`)})/(2*sqrt(x)*(x + ${a})^2)`,
        pos: true,
      };
    }
    case 'E': {
      // (x + a) / √x
      const a = rng.intNZ(-5, 5);
      const lin = fmt.linear(1, a);
      return {
        fTex: r`\frac{${lin}}{\sqrt{x}}`,
        fEx: `(${ex.linear(1, a)})/sqrt(x)`,
        uTex: lin,
        vTex: r`\sqrt{x}`,
        duTex: '1',
        dvTex: r`\frac{1}{2\sqrt{x}}`,
        duAns: '1',
        setup: r`\frac{1\cdot \sqrt{x} - \left(${lin}\right)\cdot \frac{1}{2\sqrt{x}}}{\left(\sqrt{x}\right)^{2}}`,
        mid: {
          text: r`Escribe el numerador con denominador común $2\sqrt{x}$ y recuerda que $\left(\sqrt{x}\right)^{2} = x$.`,
          math: r`\frac{\sqrt{x} - \frac{${lin}}{2\sqrt{x}}}{x} = \frac{\frac{2x - \left(${lin}\right)}{2\sqrt{x}}}{x} = \frac{${fmt.linear(1, -a)}}{2x\sqrt{x}}`,
        },
        resTex: r`\frac{${fmt.linear(1, -a)}}{2x\sqrt{x}}`,
        resEx: `(${ex.linear(1, -a)})/(2*x*sqrt(x))`,
        pos: true,
      };
    }
    case 'F': {
      // (x² + a) / e^x
      const a = rng.intNZ(-5, 5);
      const uT = fmt.terms([[1, 'x^{2}'], [a, '']]);
      const res = fmt.terms([[-1, 'x^{2}'], [2, 'x'], [-a, '']]);
      return {
        fTex: r`\frac{${uT}}{e^{x}}`,
        fEx: `(${ex.terms([[1, 'x^2'], [a, '']])})/e^x`,
        uTex: uT,
        vTex: 'e^{x}',
        duTex: '2x',
        dvTex: 'e^{x}',
        duAns: '2x',
        setup: r`\frac{2x\cdot e^{x} - \left(${uT}\right)\cdot e^{x}}{\left(e^{x}\right)^{2}}`,
        mid: {
          text: r`Saca $e^{x}$ como factor común en el numerador y simplifica $\frac{e^{x}}{\left(e^{x}\right)^{2}} = \frac{1}{e^{x}}$.`,
          math: r`\frac{e^{x}\left[2x - \left(${uT}\right)\right]}{\left(e^{x}\right)^{2}} = \frac{2x - \left(${uT}\right)}{e^{x}} = \frac{${res}}{e^{x}}`,
        },
        resTex: r`\frac{${res}}{e^{x}}`,
        resEx: `(${ex.terms([[-1, 'x^2'], [2, 'x'], [-a, '']])})/e^x`,
      };
    }
    default: {
      // G: c e^x / (x² + a), a > 0
      const a = rng.int(1, 5);
      const v = `x^{2} + ${a}`;
      const body = fmt.coef(c, r`e^{x}\left(x^{2} - 2x + ${a}\right)`);
      return {
        fTex: r`\frac{${eC}}{${v}}`,
        fEx: `(${eCEx})/(x^2 + ${a})`,
        uTex: eC,
        vTex: v,
        duTex: eC,
        dvTex: '2x',
        duAns: eCEx,
        setup: r`\frac{${wrapTex(eC)}\left(${v}\right) - ${wrapTex(eC)}\cdot 2x}{\left(${v}\right)^{2}}`,
        mid: {
          text: r`Saca el factor común $${eC}$ en el numerador y reduce lo que queda dentro del corchete.`,
          math: r`\frac{${eC}\left[\left(${v}\right) - 2x\right]}{\left(${v}\right)^{2}} = \frac{${body}}{\left(${v}\right)^{2}}`,
        },
        resTex: r`\frac{${body}}{\left(${v}\right)^{2}}`,
        resEx: `(${ex.coef(c, `e^x*(x^2 - 2*x + ${a})`)})/(x^2 + ${a})^2`,
      };
    }
  }
}

function conERaiz(rng: Rng, level: Level): Problem {
  const kinds: Kind[] = level === 1 ? ['A', 'B', 'C'] : level === 2 ? ['A', 'B', 'C', 'D', 'E'] : ['D', 'E', 'F', 'G', 'A', 'C'];
  const fam = family(rng, level, rng.pick(kinds));
  return {
    variant: 'con-e-o-raiz',
    statement: lead(rng, fam.fTex),
    answer: ans.expr(fam.resEx, { form: 'single-fraction', domain: fam.pos ? POS_DOMAIN : undefined }),
    oracle: { kind: 'derivative', f: fam.fEx },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Regla del cociente: $\left(\dfrac{u}{v}\right)' = \dfrac{u'\,v - u\,v'}{v^{2}}$. Recuerda que $\left(e^{x}\right)' = e^{x}$ y $\left(\sqrt{x}\right)' = \frac{1}{2\sqrt{x}}$.`,
      r`Al simplificar, busca un factor común en el numerador (por ejemplo $e^{x}$) y cancélalo con el denominador cuando se pueda.`,
    ],
    solution: [
      step(r`Es un cociente. Llama $u$ al numerador y $v$ al denominador.`, r`u = ${fam.uTex}, \qquad v = ${fam.vTex}`),
      step(r`Deriva cada uno por separado.`, r`u' = ${fam.duTex}, \qquad v' = ${fam.dvTex}`, {
        prompt: r`¿Cuál es $u'$?`,
        answer: ans.expr(fam.duAns, { domain: fam.pos ? POS_DOMAIN : undefined }),
      }),
      step(r`Sustituye en la regla del cociente: $\dfrac{u'v - uv'}{v^{2}}$.`, r`f'(x) = ${fam.setup}`),
      ...(fam.mid ? [step(fam.mid.text, fam.mid.math)] : []),
      step(r`Escribe el resultado como una sola fracción simplificada.`, r`f'(x) = ${fam.resTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // con e^x, en a ∈ {0, 1}
    const a = rng.pick([0, 1]);
    const tail = a === 0 ? 'Escribe tu respuesta como entero o como fracción simplificada.' : 'Da el valor exacto (usa e, no una aproximación decimal).';
    if (rng.bool()) {
      // f = e^x / v
      const v = positiveLead(randTerms(rng, rng.pick([[1, 0], [2, 0], [2, 1, 0]]), 4));
      const va = ptEvalInt(v, f(a));
      const dva = ptEvalInt(dList(v), f(a));
      if (va.isZero() || va.equals(dva)) return enUnPunto(rng, level);
      const k = va.sub(dva).div(va.mul(va));
      return {
        variant: 'en-un-punto',
        statement: r`Si $f(x) = \dfrac{e^{x}}{${sumTex(v)}}$, calcula $f'(${a})$. ${tail}`,
        answer: a === 0 ? ans.frac(k) : ans.exact(ex.terms([[k, 'e']])),
        oracle: { kind: 'value', expr: toExpr(diff(`e^x/(${sumEx(v)})`, 'x')), at: { x: a } },
        seconds: 120,
        hints: [r`Con $u = e^{x}$ y $v = ${sumTex(v)}$ calcula primero $u(${a})$, $u'(${a})$, $v(${a})$ y $v'(${a})$.`, r`Recuerda que $e^{0} = 1$. No aproximes $e$.`],
        solution: [
          step(r`Aplica la regla del cociente evaluada en $x = ${a}$ con $u = e^{x}$ y $v = ${sumTex(v)}$.`, r`f'(${a}) = \frac{u'(${a})\,v(${a}) - u(${a})\,v'(${a})}{\left[v(${a})\right]^{2}}`),
          step(
            r`Calcula los valores que necesitas (recuerda que $u = u' = e^{x}$).`,
            alignedRows([
              [`u(${a}) = u'(${a})`, a === 0 ? '1' : 'e'],
              [`v(${a})`, fmt.num(va)],
              [`v'(${a})`, fmt.num(dva)],
            ]),
            { prompt: r`¿Cuánto vale $v'(${a})$?`, answer: ans.frac(dva) },
          ),
          step(
            r`Sustituye y simplifica.`,
            r`f'(${a}) = \frac{${a === 0 ? '1' : 'e'}\cdot ${fmt.paren(va)} - ${a === 0 ? '1' : 'e'}\cdot ${fmt.paren(dva)}}{${fmt.paren(va)}^{2}} = ${a === 0 ? fmt.num(k) : fmt.terms([[k, 'e']])}`,
          ),
        ],
      };
    }
    // f = u / e^x
    const u = randTerms(rng, rng.pick([[1, 0], [2, 0], [2, 1], [2, 1, 0], [3]]), 5);
    const ua = ptEvalInt(u, f(a));
    const dua = ptEvalInt(dList(u), f(a));
    const k = dua.sub(ua); // f'(a) = (u'(a) - u(a)) / e^a
    if (k.isZero()) return enUnPunto(rng, level);
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = \dfrac{${sumTex(u)}}{e^{x}}$, calcula $f'(${a})$. ${tail}`,
      answer: a === 0 ? ans.frac(k) : ans.exact(`${k.toExpr()}/e`),
      oracle: { kind: 'value', expr: toExpr(diff(`(${sumEx(u)})/e^x`, 'x')), at: { x: a } },
      seconds: 120,
      hints: [r`Con $u = ${sumTex(u)}$ y $v = e^{x}$ calcula $u(${a})$, $u'(${a})$, $v(${a})$ y $v'(${a})$. Recuerda que $e^{0} = 1$.`, r`No aproximes $e$: deja el resultado con $e$ en el denominador.`],
      solution: [
        step(r`Aplica la regla del cociente evaluada en $x = ${a}$ con $u = ${sumTex(u)}$ y $v = e^{x}$ (donde $v = v' = e^{x}$).`, r`f'(${a}) = \frac{u'(${a})\,v(${a}) - u(${a})\,v'(${a})}{\left[v(${a})\right]^{2}}`),
        step(
          r`Calcula los valores.`,
          alignedRows([
            [`u(${a})`, fmt.num(ua)],
            [`u'(${a})`, fmt.num(dua)],
            [`v(${a}) = v'(${a})`, a === 0 ? '1' : 'e'],
          ]),
          { prompt: r`¿Cuánto vale $u'(${a})$?`, answer: ans.frac(dua) },
        ),
        step(
          r`Sustituye. Como $v = v'$, el numerador es $v\,(u' - u)$ y se cancela un factor $v$ con el denominador.`,
          a === 0 ? r`f'(0) = \frac{${fmt.paren(dua)}\cdot 1 - ${fmt.paren(ua)}\cdot 1}{1^{2}} = ${fmt.num(k)}` : r`f'(1) = \frac{${fmt.paren(dua)}\,e - ${fmt.paren(ua)}\,e}{e^{2}} = \frac{${fmt.num(k)}}{e}`,
        ),
      ],
    };
  }
  const { u, v } = quotientPair(rng, level);
  let a = rng.intNZ(-3, 3);
  for (let i = 0; i < 30 && ptEvalInt(v, f(a)).isZero(); i++) a = rng.intNZ(-3, 3);
  if (ptEvalInt(v, f(a)).isZero()) a = 0;
  const A = f(a);
  const du = dList(u);
  const dv = dList(v);
  const ua = ptEvalInt(u, A);
  const dua = ptEvalInt(du, A);
  const va = ptEvalInt(v, A);
  const dva = ptEvalInt(dv, A);
  const numer = dua.mul(va).sub(ua.mul(dva));
  const value = numer.div(va.mul(va));
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = \dfrac{${sumTex(u)}}{${sumTex(v)}}$, calcula $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: toExpr(diff(`(${sumEx(u)})/(${sumEx(v)})`, 'x')), at: { x: a } },
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`No necesitas simplificar la derivada: usa $f'(a) = \dfrac{u'(a)\,v(a) - u(a)\,v'(a)}{\left[v(a)\right]^{2}}$ con los valores en $x = ${a}$.`,
      r`Calcula primero $u(${a})$, $u'(${a})$, $v(${a})$ y $v'(${a})$; cuida los signos con los números negativos.`,
    ],
    solution: [
      step(
        r`Identifica $u$ y $v$ y escribe la regla del cociente evaluada en $x = ${a}$.`,
        r`u = ${sumTex(u)},\ v = ${sumTex(v)}, \qquad f'(${a}) = \frac{u'(${a})\,v(${a}) - u(${a})\,v'(${a})}{\left[v(${a})\right]^{2}}`,
      ),
      step(
        r`Calcula los cuatro valores (para $u'$ y $v'$ deriva primero).`,
        alignedRows([
          [`u(${a})`, fmt.num(ua)],
          [`u'(${a})`, fmt.num(dua)],
          [`v(${a})`, fmt.num(va)],
          [`v'(${a})`, fmt.num(dva)],
        ]),
        { prompt: r`¿Cuánto vale $v(${a})$?`, answer: ans.frac(va) },
      ),
      step(
        r`Sustituye y calcula. El numerador es $u'v - uv'$ y el denominador $v^{2}$.`,
        va.mul(va).equals(1)
          ? r`f'(${a}) = \frac{${fmt.paren(dua)}\cdot ${fmt.paren(va)} - ${fmt.paren(ua)}\cdot ${fmt.paren(dva)}}{${fmt.paren(va)}^{2}} = ${fmt.num(numer)}`
          : r`f'(${a}) = \frac{${fmt.paren(dua)}\cdot ${fmt.paren(va)} - ${fmt.paren(ua)}\cdot ${fmt.paren(dva)}}{${fmt.paren(va)}^{2}} = \frac{${fmt.num(numer)}}{${fmt.num(va.mul(va))}} = ${fmt.num(value)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear la regla                                              */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const { u, v } = quotientPair(rng, level);
  const du = dList(u);
  const dv = dList(v);
  const P = (l: PT[]): string => parTex(l);
  const den2 = denSquare(v);
  const correct = r`\frac{${P(du)}\cdot ${P(v)} - ${P(u)}\cdot ${P(dv)}}{${den2}}`;
  const options = [
    correct,
    r`\frac{${P(u)}\cdot ${P(dv)} - ${P(du)}\cdot ${P(v)}}{${den2}}`,
    r`\frac{${P(du)}\cdot ${P(v)} - ${P(u)}\cdot ${P(dv)}}{${P(v)}}`,
    r`\frac{${P(du)}\cdot ${P(v)} + ${P(u)}\cdot ${P(dv)}}{${den2}}`,
  ].map((s) => `$${s}$`);
  return {
    variant: 'plantear',
    statement: r`Al derivar $f(x) = \dfrac{${sumTex(u)}}{${sumTex(v)}}$ con la regla del cociente, ¿cuál es el planteamiento correcto (todavía sin simplificar)?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [r`Escribe la regla: $\left(\dfrac{u}{v}\right)' = \dfrac{u'\,v - u\,v'}{v^{2}}$ y calcula $u'$ y $v'$ antes de comparar.`],
    solution: [
      step(r`Identifica las partes y derívalas: $u$ es el numerador y $v$ el denominador.`, r`u = ${sumTex(u)}, \quad u' = ${sumTex(du)}, \qquad v = ${sumTex(v)}, \quad v' = ${sumTex(dv)}`),
      step(
        r`La regla del cociente tiene tres ingredientes: el numerador empieza con $u'v$ (derivada de arriba por abajo), luego se **resta** $uv'$ (arriba por la derivada de abajo), y todo se divide entre $v^{2}$ (el denominador **al cuadrado**).`,
        r`f'(x) = \frac{u'\,v - u\,v'}{v^{2}} = ${correct}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/cociente',

  lesson: {
    intro: r`Cuando una función es una fracción cuyo numerador y denominador dependen de $x$, se deriva con la **regla del cociente**: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$. El numerador resta dos productos y el denominador es el denominador original al cuadrado. Después de aplicarla, casi siempre hay que desarrollar y simplificar el numerador para dejar una sola fracción limpia.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{x}{x^{2}+1}$ y la \rojo{roja} es su derivada $f'(x) = \frac{1 - x^{2}}{\left(x^{2}+1\right)^{2}}$, que sale de la regla del cociente. Donde $f$ alcanza su máximo ($x = 1$) y su mínimo ($x = -1$) la tangente es horizontal, y ahí la curva roja cruza el eje: vale $0$.

En la regla del cociente el numerador es $\azul{u'v} - \rojo{uv'}$. La tabla muestra por qué el **orden** importa: con $f(x) = \frac{x}{x+1}$, que es creciente, la derivada debe ser positiva.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-1, 1],
            fns: [
              { expr: 'x/(x^2+1)', color: 'azul', label: r`f(x)` },
              { expr: '(1 - x^2)/(x^2+1)^2', color: 'rojo', label: r`f'(x)` },
            ],
            points: [
              { x: 1, y: 0.5, color: 'azul' },
              { x: -1, y: -0.5, color: 'azul' },
              { x: 1, y: 0, color: 'rojo' },
              { x: -1, y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul con un máximo en uno coma un medio y un mínimo en menos uno coma menos un medio, y curva roja, su derivada, que cruza el eje horizontal justo en equis igual a menos uno y a uno.',
          }),
          caption: r`Donde $f$ (azul) tiene su máximo y su mínimo, $f'$ (roja) vale $0$.`,
        },
        {
          figure: table({
            headers: [r`Planteamiento`, r`Resultado para $f(x) = \frac{x}{x+1}$`, r`¿Coincide con la gráfica?`],
            rows: [
              [r`$\dfrac{\azul{u'v} - \rojo{uv'}}{v^{2}} = \dfrac{1\cdot(x+1) - x\cdot 1}{(x+1)^{2}}$`, r`$\dfrac{1}{(x+1)^{2}} > 0$`, r`Sí: $f$ es creciente`],
              [r`$\dfrac{uv' - u'v}{v^{2}}$ (orden invertido)`, r`$-\dfrac{1}{(x+1)^{2}} < 0$`, r`No: daría decreciente`],
            ],
            alt: 'Tabla que compara dos planteamientos de la regla del cociente para equis entre equis más uno. El correcto da un resultado positivo, que concuerda con una función creciente; el de orden invertido da un resultado negativo, que no concuerda.',
          }),
          caption: r`Si el signo del resultado contradice lo que ves en la gráfica, revisa el orden del numerador.`,
        },
      ],
    },

    auditory: {
      script:
        'La regla del cociente sirve cuando tienes una fracción donde arriba y abajo hay funciones de equis. A la parte de arriba la llamamos u y a la de abajo, v. ' +
        'La derivada es: derivada de arriba por abajo, menos arriba por derivada de abajo, todo dividido entre abajo al cuadrado. ' +
        'Dicho como rima para recordarlo: abajo por derivada de arriba, menos arriba por derivada de abajo, entre abajo al cuadrado. ' +
        'Presta atención a dos detalles. El orden: siempre se empieza con la derivada de arriba, porque el menos hace que cambiar el orden cambie el signo del resultado. ' +
        'Y el denominador: es el denominador original elevado al cuadrado, no su derivada. ' +
        'Después de sustituir, desarrollas el numerador con cuidado al restar, juntas términos semejantes y, si puedes, factorizas o cancelas. ' +
        'Si abajo tienes solo una potencia de equis o un número, a veces es más fácil reescribir y evitar la regla.',
      mnemonic: 'Abajo por derivada de arriba, menos arriba por derivada de abajo, entre abajo al cuadrado.',
      selfTalk: '¿Cómo le explicarías a un amigo por qué el orden de los dos productos importa en la regla del cociente, y por qué el denominador va al cuadrado?',
    },

    reading: {
      text: r`**Regla del cociente.** Si $u$ y $v$ son derivables y $v(x) \neq 0$, entonces $\frac{u}{v}$ es derivable en $x$ y

$$\frac{d}{dx}\left[\frac{u(x)}{v(x)}\right] = \frac{u'(x)\,v(x) - u(x)\,v'(x)}{\left[v(x)\right]^{2}}.$$

**Procedimiento.**

1. Identifica $u$ (numerador) y $v$ (denominador).
2. Calcula $u'$ y $v'$ por separado.
3. Sustituye en $\frac{u'v - uv'}{v^{2}}$ respetando el orden y los paréntesis.
4. Desarrolla el numerador (el signo menos afecta a todo el segundo producto), reduce términos semejantes y, si se puede, factoriza o cancela.
5. Deja el denominador como $v^{2}$ (no hace falta desarrollarlo).

**Notas.**

- En general $\left(\frac{u}{v}\right)' \neq \frac{u'}{v'}$.
- Si $u = c$ es constante, $\left(\frac{c}{v}\right)' = -\frac{c\,v'}{v^{2}}$.
- Si el denominador es una constante o un monomio (por ejemplo $\frac{x^{3}+2x}{x}$), suele ser más fácil dividir término a término y derivar con la regla de la potencia.
- La derivada solo existe donde $v(x) \neq 0$.`,
      terms: [
        { term: 'Regla del cociente', def: r`Fórmula $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$ para derivar fracciones de funciones.` },
        { term: 'Denominador al cuadrado', def: r`El denominador original $v$ elevado al cuadrado; no se deriva.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = \frac{x + a}{x^{2} + 1}$. Mueve $c$ para recorrer la curva \azul{azul} y observa la tangente \verde{verde}: su pendiente es la altura de la curva \rojo{roja}, $f'(c)$. Después **busca** valores de $c$ para los que la tangente sea horizontal. ¿Qué vale entonces el numerador $u'v - uv'$? Cambia $a$ y observa cómo se mueven esos puntos. ¿Cuántos puntos de tangente horizontal encuentras con $a = 0$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 0 },
          { name: 'c', label: 'c', min: -3, max: 3, step: 0.5, value: 0 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-3, 3],
          fns: [
            { expr: '(x + a)/(x^2 + 1)', color: 'azul', label: r`f(x)` },
            { expr: '(1 - 2*a*x - x^2)/(x^2 + 1)^2', color: 'rojo', label: r`f'(x)` },
            { expr: '(c + a)/(c^2 + 1) + (1 - 2*a*c - c^2)/(c^2 + 1)^2*(x - c)', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'c', y: '(c + a)/(c^2 + 1)', color: 'azul' },
            { x: 'c', y: '(1 - 2*a*c - c^2)/(c^2 + 1)^2', color: 'rojo' },
          ],
          alt: 'Curva azul del cociente de equis más a entre equis cuadrada más uno, su derivada en rojo y una recta tangente verde punteada en el punto de abscisa c. Un punto rojo marca el valor de la derivada.',
        }),
        readouts: [
          { label: r`Pendiente de la tangente $f'(c)$`, expr: '(1 - 2*a*c - c^2)/(c^2 + 1)^2', decimals: 3 },
          { label: r`Numerador $u'v - uv'$ en $x = c$`, expr: '1*(c^2 + 1) - (c + a)*2*c', decimals: 3 },
        ],
        prompt: r`Cuando la tangente \verde{verde} es horizontal, el punto \rojo{rojo} está sobre el eje y el numerador vale $0$. Encuentra esos valores de $c$.`,
      },
    },

    formulas: [r`\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}`, r`\left(\frac{c}{v}\right)' = -\frac{c\,v'}{v^{2}}`, r`\left(\frac{1}{x}\right)' = -\frac{1}{x^{2}}`],

    mistakes: [
      {
        wrong: r`$\left(\dfrac{x^{2}}{x}\right)' = \dfrac{2x}{1} = 2x$`,
        right: r`$\left(\dfrac{x^{2}}{x}\right)' = \dfrac{2x\cdot x - x^{2}\cdot 1}{x^{2}} = 1$`,
        why: r`La derivada de un cociente no es el cociente de las derivadas. Comprueba con $\frac{x^{2}}{x} = x$, cuya derivada es $1$.`,
      },
      {
        wrong: r`$\left(\dfrac{x}{x+1}\right)' = \dfrac{x\cdot 1 - 1\cdot(x+1)}{(x+1)^{2}} = -\dfrac{1}{(x+1)^{2}}$`,
        right: r`$\left(\dfrac{x}{x+1}\right)' = \dfrac{1\cdot(x+1) - x\cdot 1}{(x+1)^{2}} = \dfrac{1}{(x+1)^{2}}$`,
        why: r`El numerador empieza con $u'v$ (derivada de arriba por abajo). Con el orden invertido el signo sale al revés; $\frac{x}{x+1}$ es creciente, así que la derivada debe ser positiva.`,
      },
      {
        wrong: r`$2x(x-3) - (x^{2}+1) = 2x^{2} - 6x - x^{2} + 1$`,
        right: r`$2x(x-3) - (x^{2}+1) = 2x^{2} - 6x - x^{2} - 1 = x^{2} - 6x - 1$`,
        why: r`El signo menos afecta a todo el paréntesis: $-(x^{2}+1) = -x^{2} - 1$. Escribe el segundo producto entre paréntesis antes de restar.`,
      },
    ],

    realWorld: r`La concentración de un medicamento en la sangre suele modelarse con un cociente como $C(t) = \frac{t}{t^{2}+1}$; su derivada, obtenida con la regla del cociente, dice cuándo la concentración sube, baja o llega a su máximo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'con-e-o-raiz':
        return conERaiz(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'plantear':
        return plantear(rng, level);
      default:
        return polinomios(rng, level);
    }
  },
});
