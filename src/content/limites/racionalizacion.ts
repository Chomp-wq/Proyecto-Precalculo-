/**
 * Límites 0/0 con radicales (multiplicar por el conjugado) y con fracciones compuestas.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { f, limAns, limTex, substPoly } from './_limites-a';

const VARIANTS = ['conjugado-numerador', 'conjugado-denominador', 'dos-raices', 'fraccion-compuesta'] as const;
type Variant = (typeof VARIANTS)[number];

/** Coeficiente delante de un paréntesis: vacío si 1, «-» si −1. */
const cf = (m: number): string => (m === 1 ? '' : m === -1 ? '-' : `${m}`);

/** Cadena `\frac{nv}{dv} = reducida`, sin repetir si ya es la forma final. */
function fracChain(nv: number, dv: number): string {
  if (dv === 1) return fmt.num(nv);
  const raw = r`\frac{${nv}}{${dv}}`;
  const reduced = fmt.frac(nv, dv);
  return raw === reduced ? raw : `${raw} = ${reduced}`;
}

/** Valor c·√k (c racional) en LaTeX y en sintaxis del motor. */
function radValue(c: Frac, k: number): { tex: string; expr: string } {
  const sign = c.sign() < 0 ? '-' : '';
  const n = Math.abs(c.n);
  const d = c.d;
  const top = n === 1 ? r`\sqrt{${k}}` : r`${n}\sqrt{${k}}`;
  const tex = d === 1 ? `${sign}${top}` : r`${sign}\frac{${top}}{${d}}`;
  const etop = n === 1 ? `sqrt(${k})` : `${n}sqrt(${k})`;
  const expr = d === 1 ? `${sign}${etop}` : `${sign}${etop}/${d}`;
  return { tex, expr };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: conjugado en el numerador                                      */
/* -------------------------------------------------------------------------- */

function conjugadoNumerador(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-6, 12);
    const m = level === 1 ? 1 : rng.pick([1, 2, 3, -1, -2]);
    const irrational = level === 3 && rng.bool(0.6);
    const reversed = level >= 2 && rng.bool(0.4);
    let R2: number; // radicando en x = a
    let rootTex: string;
    let rootExpr: string;
    if (irrational) {
      R2 = rng.pick([2, 3, 5, 6, 7, 10]);
      rootTex = r`\sqrt{${R2}}`;
      rootExpr = `sqrt(${R2})`;
    } else {
      const s = rng.int(2, level === 1 ? 5 : 7);
      R2 = s * s;
      rootTex = `${s}`;
      rootExpr = `${s}`;
    }
    const c = R2 - m * a;
    if (Math.abs(c) > 40) continue;
    const u = Poly.of(m, c);
    const uTex = u.toLatex();
    const xa = fmt.linear(1, -a);
    const sigma = reversed ? -1 : 1;
    const numTex = reversed ? r`${rootTex} - \sqrt{${uTex}}` : r`\sqrt{${uTex}} - ${rootTex}`;
    const conjTex = r`\sqrt{${uTex}} + ${rootTex}`;
    const numExpr = reversed ? `${rootExpr} - sqrt(${u.toExpr()})` : `sqrt(${u.toExpr()}) - ${rootExpr}`;
    const mm = sigma * m; // numerador tras multiplicar: mm·(x − a)
    // Límite: mm / (2·raíz)
    const sVal = irrational ? null : Math.round(Math.sqrt(R2));
    let L: Frac | null = null;
    let answer;
    let Ltex: string;
    let denAtA: string;
    let Lexpr: string | null = null;
    if (sVal !== null) {
      L = f(mm, 2 * sVal);
      answer = limAns(L);
      Ltex = fmt.num(L);
      denAtA = `${2 * sVal}`;
    } else {
      const coef = f(mm, 2 * R2);
      const rv = radValue(coef, R2);
      Lexpr = rv.expr;
      answer = ans.exact(rv.expr);
      Ltex = rv.tex;
      denAtA = r`2\sqrt{${R2}}`;
    }
    const radAtA = irrational ? r`\sqrt{${R2}}` : `${sVal}`;
    const stepsMid: SolutionStep[] = [
      step(
        r`Sustituye $x = ${a}$: el radical vale ${irrational ? r`$\sqrt{${R2}}$` : `$${sVal}$`} y la resta del numerador da $0$, igual que el denominador. Es la forma $\frac{0}{0}$: hay que **racionalizar** el numerador.`,
        r`\frac{${reversed ? r`${rootTex} - \sqrt{${substPoly(u, a)}}` : r`\sqrt{${substPoly(u, a)}} - ${rootTex}`}}{${substPoly(Poly.of(1, -a), a)}} = \frac{0}{0}`,
      ),
      step(
        r`Multiplica numerador y denominador por el **conjugado** del numerador, $${conjTex}$: el mismo binomio con el signo central cambiado. Así el numerador se vuelve una diferencia de cuadrados, $(A - B)(A + B) = A^2 - B^2$, y desaparece la raíz.`,
        r`\frac{${numTex}}{${xa}} \cdot \frac{${conjTex}}{${conjTex}} = \frac{${reversed ? r`${irrational ? R2 : R2} - \left(${uTex}\right)` : r`\left(${uTex}\right) - ${R2}`}}{(${xa})\left(${conjTex}\right)}`,
        {
          prompt: r`Simplifica el numerador $${reversed ? `${R2} - (${uTex})` : `(${uTex}) - ${R2}`}$ (combina los números).`,
          answer: ans.expr(reversed ? Poly.of(-m, R2 - c).toExpr() : Poly.of(m, c - R2).toExpr(), { form: 'simplified' }),
        },
      ),
      step(
        r`El numerador simplificado es un múltiplo de $(${xa})$: sácalo como factor común y cancélalo con el del denominador (puedes hacerlo porque $x \neq ${a}$).`,
        r`\frac{${cf(mm)}(${xa})}{(${xa})\left(${conjTex}\right)} = \frac{${mm}}{${conjTex}}`,
      ),
      step(
        r`Ahora sustituye $x = ${a}$: el radical vale ${irrational ? r`$\sqrt{${R2}}$` : `$${sVal}$`}, así que el denominador es $${radAtA} + ${radAtA} = ${denAtA}$ y ya no se anula.`,
        irrational ? r`= \frac{${mm}}{${denAtA}} = ${Ltex}` : r`= ${fracChain(mm, 2 * sVal!)}`,
      ),
    ];
    return {
      variant: 'conjugado-numerador',
      statement: r`Calcula $${limTex('x', a, r`\frac{${numTex}}{${xa}}`)}$. ${irrational ? 'Escribe el valor exacto (con radical, sin decimales).' : 'Escribe el resultado como entero o fracción simplificada.'}`,
      answer,
      oracle: { kind: 'limit', f: `(${numExpr})/(${Poly.of(1, -a).toExpr()})`, at: a },
      seconds: level === 1 ? 90 : 130,
      hints: [
        r`Sustituir da $\frac{0}{0}$ y aquí no hay nada que factorizar. Multiplica numerador y denominador por el conjugado del numerador.`,
        r`El conjugado de $${numTex}$ es $${conjTex}$ (cambia solo el signo central). En el numerador queda un cuadrado menos otro cuadrado: no desarrolles el denominador.`,
      ],
      solution: stepsMid,
    };
  }
  throw new Error('racionalizacion: conjugado-numerador');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: conjugado en el denominador                                    */
/* -------------------------------------------------------------------------- */

function conjugadoDenominador(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-6, 12);
    const m = level === 3 ? rng.pick([1, 2, 3]) : 1;
    const d = level === 1 ? 1 : rng.pick([1, 2, 3, -2, 4]);
    const s = rng.int(2, 6);
    const R2 = s * s;
    const c = R2 - m * a;
    if (Math.abs(c) > 40) continue;
    const u = Poly.of(m, c);
    const uTex = u.toLatex();
    const xa = fmt.linear(1, -a);
    const num = Poly.of(d, -d * a);
    const denTex = r`\sqrt{${uTex}} - ${s}`;
    const conjTex = r`\sqrt{${uTex}} + ${s}`;
    const L = f(2 * s * d, m);
    return {
      variant: 'conjugado-denominador',
      statement: r`Calcula $${limTex('x', a, r`\frac{${num.toLatex()}}{${denTex}}`)}$. Escribe el resultado como entero o fracción simplificada.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: `(${num.toExpr()})/(sqrt(${u.toExpr()}) - ${s})`, at: a },
      seconds: level === 1 ? 90 : 130,
      hints: [
        r`Al sustituir $x = ${a}$ el denominador vale $0$ y el numerador también. Multiplica numerador y denominador por el conjugado del **denominador**.`,
        r`El conjugado de $${denTex}$ es $${conjTex}$. En el denominador, $(\sqrt{${uTex}})^2 - ${R2}$ se simplifica y muestra el factor $(${xa})$.`,
      ],
      solution: [
        step(
          r`Sustituye $x = ${a}$: la raíz vale $${s}$, el denominador da $0$ y el numerador también. Es $\frac{0}{0}$, y ahora el radical está en el denominador: se racionaliza ese denominador.`,
          r`\frac{${substPoly(num, a)}}{\sqrt{${substPoly(u, a)}} - ${s}} = \frac{0}{0}`,
        ),
        step(
          r`Multiplica numerador y denominador por el **conjugado del denominador**, $${conjTex}$. El denominador queda $A^2 - B^2$ y se elimina la raíz.`,
          r`\frac{${num.toLatex()}}{${denTex}} \cdot \frac{${conjTex}}{${conjTex}} = \frac{(${num.toLatex()})\left(${conjTex}\right)}{${uTex} - ${R2}}`,
          {
            prompt: r`Simplifica el denominador $(${uTex}) - ${R2}$.`,
            answer: ans.expr(Poly.of(m, c - R2).toExpr(), { form: 'simplified' }),
          },
        ),
        step(
          r`Factoriza el numerador y el denominador para mostrar el factor $(${xa})$, y cancélalo (es válido porque $x \neq ${a}$).`,
          m === 1
            ? r`\frac{${cf(d)}(${xa})\left(${conjTex}\right)}{(${xa})} = ${cf(d)}\left(${conjTex}\right)`
            : r`\frac{${cf(d)}(${xa})\left(${conjTex}\right)}{${m}(${xa})} = \frac{${cf(d)}\left(${conjTex}\right)}{${m}}`,
        ),
        step(
          r`Sustituye $x = ${a}$: la raíz vale $${s}$, así que $\sqrt{${uTex}} + ${s} = ${2 * s}$.`,
          m === 1 ? r`= ${d === 1 ? '' : `${d} \\cdot `}${2 * s}${d === 1 ? '' : ` = ${2 * s * d}`}` : r`= \frac{${d} \cdot ${2 * s}}{${m}} = ${fracChain(2 * s * d, m)}`,
        ),
      ],
    };
  }
  throw new Error('racionalizacion: conjugado-denominador');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dos radicales en el numerador                                  */
/* -------------------------------------------------------------------------- */

function dosRaices(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const a = rng.intNZ(-5, 8);
    const s = rng.int(2, level === 2 ? 4 : 6);
    const R2 = s * s;
    const m1 = rng.pick([1, 2, 3]);
    const m2 = level === 2 ? rng.pick([-1, -2]) : rng.pick([-3, -2, -1, 1, 2]);
    if (m1 === m2) continue;
    const c1 = R2 - m1 * a;
    const c2 = R2 - m2 * a;
    if (Math.abs(c1) > 30 || Math.abs(c2) > 30) continue;
    const u1 = Poly.of(m1, c1);
    const u2 = Poly.of(m2, c2);
    const L = f(m1 - m2, 2 * s);
    if (L.isZero()) continue;
    const xa = fmt.linear(1, -a);
    const k = m1 - m2;
    const numTex = r`\sqrt{${u1.toLatex()}} - \sqrt{${u2.toLatex()}}`;
    const conjTex = r`\sqrt{${u1.toLatex()}} + \sqrt{${u2.toLatex()}}`;
    return {
      variant: 'dos-raices',
      statement: r`Calcula $${limTex('x', a, r`\frac{${numTex}}{${xa}}`)}$. Escribe el resultado como entero o fracción simplificada.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: `(sqrt(${u1.toExpr()}) - sqrt(${u2.toExpr()}))/(${Poly.of(1, -a).toExpr()})`, at: a },
      seconds: 140,
      hints: [
        r`Al sustituir, los dos radicales valen lo mismo y su resta da $0$. Multiplica por el conjugado: $${conjTex}$.`,
        r`El numerador se vuelve $(${u1.toLatex()}) - (${u2.toLatex()})$: cuidado al restar el segundo polinomio completo.`,
      ],
      solution: [
        step(
          r`Sustituye $x = ${a}$: los dos radicales valen $${s}$, el numerador da $0$ y el denominador también. Es $\frac{0}{0}$.`,
          r`\frac{\sqrt{${substPoly(u1, a)}} - \sqrt{${substPoly(u2, a)}}}{${substPoly(Poly.of(1, -a), a)}} = \frac{${s} - ${s}}{0} = \frac{0}{0}`,
        ),
        step(
          r`Multiplica numerador y denominador por el conjugado del numerador, $${conjTex}$. En el numerador queda un cuadrado menos otro cuadrado.`,
          r`\frac{(${u1.toLatex()}) - (${u2.toLatex()})}{(${xa})\left(${conjTex}\right)}`,
          {
            prompt: r`Simplifica $(${u1.toLatex()}) - (${u2.toLatex()})$.`,
            answer: ans.expr(u1.sub(u2).toExpr(), { form: 'simplified' }),
          },
        ),
        step(
          k === 1
            ? r`El numerador es exactamente $(${xa})$. Cancélalo con el del denominador.`
            : r`El numerador es $${u1.sub(u2).toLatex()} = ${cf(k)}(${xa})$. Cancela $(${xa})$ con el del denominador.`,
          r`\frac{${cf(k)}(${xa})}{(${xa})\left(${conjTex}\right)} = \frac{${k}}{${conjTex}}`,
        ),
        step(
          r`Sustituye $x = ${a}$: cada radical vale $${s}$, así que el denominador es $${s} + ${s} = ${2 * s}$.`,
          r`= ${fracChain(k, 2 * s)}`,
        ),
      ],
    };
  }
  throw new Error('racionalizacion: dos-raices');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: fracciones compuestas                                          */
/* -------------------------------------------------------------------------- */

function fraccionCompuesta(rng: Rng, level: Level): Problem {
  type T = 'simple' | 'multiplo' | 'incremental' | 'cociente';
  const types: T[] = level === 1 ? ['simple', 'incremental'] : level === 2 ? ['simple', 'multiplo', 'incremental'] : ['multiplo', 'cociente', 'simple'];
  for (let i = 0; i < 300; i++) {
    const t = rng.pick(types);
    if (t === 'simple') {
      // (1/(x+c) − 1/d)/(x − a), con d = a + c ≥ 2
      const a = rng.int(2, 8);
      const c = level === 1 ? 0 : rng.int(-6, 6);
      const d = a + c;
      if (d < 2) continue;
      const den = Poly.of(1, c);
      const L = f(-1, d * d);
      const xa = fmt.linear(1, -a);
      const x1 = den.toLatex();
      const comb = Poly.of(-1, a); // d − (x + c) = a − x
      const big = r`\frac{\frac{1}{${x1}} - \frac{1}{${d}}}{${xa}}`;
      return {
        variant: 'fraccion-compuesta',
        statement: r`Calcula $${limTex('x', a, big)}$. Escribe el resultado como entero o fracción simplificada.`,
        answer: limAns(L),
        oracle: { kind: 'limit', f: `(1/(${den.toExpr()}) - 1/${d})/(${Poly.of(1, -a).toExpr()})`, at: a },
        seconds: 110,
        hints: [
          r`Combina las dos fracciones del numerador en una sola, usando como denominador común el producto $${d}\left(${x1}\right)$.`,
          r`El numerador de esa fracción combinada es $-(${xa})$: cancela ese factor con el del denominador.`,
        ],
        solution: [
          step(
            r`Sustituye $x = ${a}$: el numerador es $\frac{1}{${d}} - \frac{1}{${d}} = 0$ y el denominador también. Es $\frac{0}{0}$; hay que simplificar la fracción compuesta.`,
          ),
          step(
            r`Combina las fracciones del numerador con denominador común $${d}\left(${x1}\right)$.`,
            r`\frac{1}{${x1}} - \frac{1}{${d}} = \frac{${d} - (${x1})}{${d}\left(${x1}\right)} = \frac{${comb.toLatex()}}{${d}\left(${x1}\right)}`,
            { prompt: r`¿Cuánto vale $${d} - (${x1})$, simplificado?`, answer: ans.expr(comb.toExpr(), { form: 'simplified' }) },
          ),
          step(
            r`Dividir entre $(${xa})$ es multiplicar por $\frac{1}{${xa}}$. Observa que $${comb.toLatex()} = -(${xa})$, así que ese factor se cancela (porque $x \neq ${a}$).`,
            r`\frac{-(${xa})}{${d}\left(${x1}\right)(${xa})} = \frac{-1}{${d}\left(${x1}\right)}`,
          ),
          step(
            r`Ahora sustituye $x = ${a}$.`,
            r`= \frac{-1}{${d}\left(${substPoly(den, a)}\right)} = \frac{-1}{${d * d}} = ${fmt.num(L)}`,
          ),
        ],
      };
    }
    if (t === 'incremental') {
      // (1/(a + h) − 1/a)/h → −1/a²
      const a = rng.int(2, 9);
      const L = f(-1, a * a);
      const plus = `${a} + h`;
      return {
        variant: 'fraccion-compuesta',
        statement: r`Calcula $${limTex('h', 0, r`\frac{\frac{1}{${plus}} - \frac{1}{${a}}}{h}`)}$. Escribe el resultado como entero o fracción simplificada.`,
        answer: limAns(L),
        oracle: { kind: 'limit', f: `(1/(${a} + h) - 1/${a})/h`, var: 'h', at: 0 },
        seconds: 100,
        hints: [
          r`Combina las dos fracciones del numerador: denominador común $${a}\,(${plus})$.`,
          r`Verás que el numerador combinado es $-h$; cancélalo con la $h$ del denominador.`,
        ],
        solution: [
          step(r`Con $h = 0$ el numerador vale $\frac{1}{${a}} - \frac{1}{${a}} = 0$ y el denominador también: $\frac{0}{0}$. Hay que simplificar la fracción compuesta.`),
          step(
            r`Combina las fracciones del numerador con denominador común $${a}\,(${plus})$.`,
            r`\frac{1}{${plus}} - \frac{1}{${a}} = \frac{${a} - (${plus})}{${a}\,(${plus})} = \frac{-h}{${a}\,(${plus})}`,
            { prompt: r`¿Cuánto vale $${a} - (${plus})$, simplificado?`, answer: ans.expr('-h', { form: 'simplified' }) },
          ),
          step(
            r`Divide entre $h$ (es multiplicar por $\frac{1}{h}$) y cancela la $h$ (válido porque $h \neq 0$).`,
            r`\frac{-h}{${a}\,(${plus})\,h} = \frac{-1}{${a}\,(${plus})}`,
          ),
          step(r`Sustituye $h = 0$.`, r`= \frac{-1}{${a} \cdot ${a}} = ${fmt.num(L)}`),
        ],
      };
    }
    if (t === 'multiplo') {
      // (p/(x+c) − q)/(x − a), con p/(a+c) = q y d = a + c ≥ 2
      const d = rng.pick([2, 3, 4, 5]);
      const q = rng.intNZ(-4, 4, [1, -1]);
      const p = q * d;
      const a = rng.intNZ(-5, 6);
      const c = d - a;
      if (Math.abs(c) > 12) continue;
      const den = Poly.of(1, c);
      const L = f(-q, d);
      const xa = fmt.linear(1, -a);
      const x1 = den.toLatex();
      const comb = Poly.of(-q, q * a); // p − q(x + c)
      return {
        variant: 'fraccion-compuesta',
        statement: r`Calcula $${limTex('x', a, r`\frac{\frac{${p}}{${x1}} ${fmt.signed(-q)}}{${xa}}`)}$. Escribe el resultado como entero o fracción simplificada.`,
        answer: limAns(L),
        oracle: { kind: 'limit', f: `(${p}/(${den.toExpr()}) - (${q}))/(${Poly.of(1, -a).toExpr()})`, at: a },
        seconds: 120,
        hints: [
          r`Escribe el numerador como una sola fracción con denominador $${x1}$: $\frac{${p}}{${x1}} ${fmt.signed(-q)} = \frac{${p} ${fmt.signed(-q)}(${x1})}{${x1}}$.`,
          r`Verás que el numerador combinado es un múltiplo de $(${xa})$; cancélalo.`,
        ],
        solution: [
          step(r`Sustituye $x = ${a}$: la fracción del numerador vale $${q}$, así que el numerador da $${q} ${fmt.signed(-q)} = 0$, igual que el denominador. Es $\frac{0}{0}$.`),
          step(
            r`Escribe el numerador como una sola fracción, con denominador $${x1}$.`,
            r`\frac{${p}}{${x1}} ${fmt.signed(-q)} = \frac{${p} - ${fmt.paren(q)}(${x1})}{${x1}} = \frac{${comb.toLatex()}}{${x1}}`,
            { prompt: r`Simplifica $${p} - ${fmt.paren(q)}(${x1})$.`, answer: ans.expr(comb.toExpr(), { form: 'simplified' }) },
          ),
          step(
            r`El numerador es $${comb.toLatex()} = ${cf(-q)}(${xa})$. Al dividir entre $(${xa})$, ese factor se cancela (porque $x \neq ${a}$).`,
            r`\frac{${cf(-q)}(${xa})}{(${x1})(${xa})} = \frac{${-q}}{${x1}}`,
          ),
          step(r`Sustituye $x = ${a}$.`, r`= \frac{${-q}}{${substPoly(den, a)}} = ${fracChain(-q, d)}`),
        ],
      };
    }
    // cociente: (x/(x+c) − a/d)/(x − a) = c / (d (x + c)), con d = a + c ≥ 2
    const a = rng.int(1, 6);
    const c = rng.intNZ(-6, 6);
    const d = a + c;
    if (d < 2) continue;
    const L = f(c, d * d);
    const den = Poly.of(1, c);
    const x1 = den.toLatex();
    const xa = fmt.linear(1, -a);
    const comb = Poly.of(c, -a * c); // d·x − a(x + c)
    return {
      variant: 'fraccion-compuesta',
      statement: r`Calcula $${limTex('x', a, r`\frac{\frac{x}{${x1}} - \frac{${a}}{${d}}}{${xa}}`)}$. Escribe el resultado como entero o fracción simplificada.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: `(x/(${den.toExpr()}) - ${a}/${d})/(${Poly.of(1, -a).toExpr()})`, at: a },
      seconds: 160,
      hints: [
        r`Combina las dos fracciones del numerador con denominador común $${d}\left(${x1}\right)$ y desarrolla el numerador con cuidado.`,
        r`El numerador combinado es un múltiplo de $(${xa})$; cancélalo con el denominador.`,
      ],
      solution: [
        step(r`Sustituye $x = ${a}$: $\frac{${a}}{${d}} - \frac{${a}}{${d}} = 0$ en el numerador, y el denominador también. Es $\frac{0}{0}$.`),
        step(
          r`Combina las fracciones del numerador con denominador común $${d}\left(${x1}\right)$.`,
          r`\frac{x}{${x1}} - \frac{${a}}{${d}} = \frac{${fmt.coef(d, 'x')} - ${a === 1 ? '' : a}(${x1})}{${d}\left(${x1}\right)} = \frac{${comb.toLatex()}}{${d}\left(${x1}\right)}`,
          { prompt: r`Simplifica $${fmt.coef(d, 'x')} - ${a === 1 ? '' : a}(${x1})$.`, answer: ans.expr(comb.toExpr(), { form: 'simplified' }) },
        ),
        step(
          c === 1 ? r`El numerador es exactamente $(${xa})$: al dividir entre $(${xa})$ se cancela ese factor (porque $x \neq ${a}$).` : r`El numerador es $${comb.toLatex()} = ${cf(c)}(${xa})$. Al dividir entre $(${xa})$ se cancela ese factor (porque $x \neq ${a}$).`,
          r`\frac{${cf(c)}(${xa})}{${d}\left(${x1}\right)(${xa})} = \frac{${c}}{${d}\left(${x1}\right)}`,
        ),
        step(
          r`Sustituye $x = ${a}$.`,
          r`= \frac{${c}}{${d}\left(${substPoly(den, a)}\right)} = ${fracChain(c, d * d)}`,
        ),
      ],
    };
  }
  throw new Error('racionalizacion: fraccion-compuesta');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/racionalizacion',

  lesson: {
    intro: r`A veces el $\frac{0}{0}$ nace de una raíz (como en $\frac{\sqrt{x} - 2}{x - 4}$) o de una fracción dentro de otra, y factorizar no basta. Para las raíces se multiplica por el **conjugado**: convierte una resta de raíces en una resta de cuadrados y deja a la vista el factor $(x - a)$. Para las fracciones compuestas se combinan las fracciones pequeñas en una sola. Después se cancela y se sustituye.`,

    visual: {
      text: r`En la primera gráfica, $f(x) = \frac{\sqrt{x} - 2}{x - 4}$ tiene un \rojo{hueco} en $x = 4$, pero fuera de ese punto coincide con la curva \azul{$y = \frac{1}{\sqrt{x} + 2}$}: es lo que resulta al multiplicar por el conjugado y cancelar. El límite es la altura del hueco, \verde{$\frac{1}{4}$}.

La tabla sigue el proceso con colores: el \naranja{conjugado} se multiplica arriba y abajo, el numerador se vuelve $x - 4$, y ese \rojo{factor común} se cancela. La tercera gráfica muestra el mismo fenómeno con una fracción compuesta.`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [0, 0.6],
            grid: true,
            fns: [{ expr: '1/(sqrt(x) + 2)', color: 'azul', domain: [0, 10] }],
            points: [{ x: 4, y: 0.25, color: 'rojo', open: true }],
            hlines: [{ at: 0.25, dashed: true, color: 'verde' }],
            vlines: [{ at: 4, dashed: true, color: 'rojo' }],
            alt: `Curva azul decreciente que parte de un valor cercano a medio, con un hueco rojo en el punto cuatro coma un cuarto y una línea horizontal punteada verde a esa altura.`,
          }),
          caption: r`La gráfica de $\frac{\sqrt{x} - 2}{x - 4}$ es la curva \azul{$\frac{1}{\sqrt{x} + 2}$} con un \rojo{hueco} en $x = 4$. Límite: \verde{$\frac{1}{4}$}.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Expresión`],
            rows: [
              [r`Original`, r`$\frac{\sqrt{x} - 2}{x - 4}$`],
              [r`Multiplicar por el \naranja{conjugado}`, r`$\frac{\sqrt{x} - 2}{x - 4} \cdot \frac{\naranja{\sqrt{x} + 2}}{\naranja{\sqrt{x} + 2}} = \frac{x - 4}{(x - 4)(\naranja{\sqrt{x} + 2})}$`],
              [r`Cancelar el \rojo{factor común}`, r`$\frac{\rojo{(x - 4)}}{\rojo{(x - 4)}(\sqrt{x} + 2)} = \frac{1}{\sqrt{x} + 2}$`],
              [r`Sustituir $x = 4$`, r`$\frac{1}{2 + 2} = \verde{\frac{1}{4}}$`],
            ],
            alt: `Tabla con los pasos para racionalizar el numerador: multiplicar por el conjugado, cancelar el factor común y sustituir.`,
          }),
          caption: r`El producto $(\sqrt{x} - 2)(\sqrt{x} + 2) = x - 4$ elimina la raíz y revela el factor $(x - 4)$.`,
        },
        {
          figure: graph({
            x: [0, 6],
            y: [-1.2, 0.4],
            grid: true,
            fns: [{ expr: '-1/(2x)', color: 'azul', domain: [0.4, 6] }],
            points: [{ x: 2, y: -0.25, color: 'rojo', open: true }],
            hlines: [{ at: -0.25, dashed: true, color: 'verde' }],
            vlines: [{ at: 2, dashed: true, color: 'rojo' }],
            alt: `Curva azul que sube desde valores negativos grandes hacia cero, con un hueco rojo en x igual a dos, a la altura menos un cuarto.`,
          }),
          caption: r`Para la fracción compuesta $\frac{\frac{1}{x} - \frac{1}{2}}{x - 2}$ se obtiene la curva \azul{$-\frac{1}{2x}$} con un \rojo{hueco} en $x = 2$. Límite: \verde{$-\frac{1}{4}$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay dos situaciones nuevas donde sale cero entre cero y factorizar no ayuda. La primera: una resta con una raíz cuadrada. La herramienta se llama conjugado. El conjugado de una resta es la misma resta pero con signo más. ' +
        'Si multiplicas una resta por su conjugado, obtienes la diferencia de los cuadrados, y la raíz desaparece. ' +
        'Pero no puedes multiplicar solo arriba. Tienes que multiplicar arriba y abajo por lo mismo, para no cambiar el valor. ' +
        'Después de multiplicar, aparece el factor equis menos a. Lo cancelas y sustituyes. ' +
        'La segunda situación es una fracción dentro de otra. Ahí, junta las fracciones pequeñas del numerador con un denominador común. Verás que el numerador resultante tiene el factor equis menos a. Cancélalo y sustituye. ' +
        'En los dos casos, el truco es hacer aparecer el factor que causa el cero entre cero.',
      mnemonic: 'Con raíces, multiplica arriba y abajo por el conjugado; con fracciones, junta y cancela.',
      selfTalk: 'Explica por qué al multiplicar una resta de raíces por su conjugado desaparecen las raíces, y por qué hay que multiplicar también el denominador.',
    },

    reading: {
      text: r`**Conjugado.** El conjugado de $A - B$ es $A + B$ (y viceversa). Su producto es una diferencia de cuadrados: $(A - B)(A + B) = A^2 - B^2$. Si $A$ o $B$ es una raíz cuadrada, el producto no tiene esa raíz.

**Procedimiento con radicales.**

1. Sustituye $x = a$. Si obtienes $\frac{0}{0}$ y hay una resta con raíz en el numerador (o en el denominador), continúa.
2. Multiplica numerador y denominador por el conjugado de la expresión con raíz. Es multiplicar por $1$, así que el valor no cambia.
3. Desarrolla solo la parte del conjugado: $(\sqrt{u} - c)(\sqrt{u} + c) = u - c^2$. Deja el otro producto indicado.
4. Factoriza: lo que queda del lado de la raíz es un múltiplo de $(x - a)$. Cancélalo (válido porque $x \neq a$).
5. Sustituye $x = a$.

**Procedimiento con fracciones compuestas.**

1. Combina las fracciones del numerador (o del denominador) en una sola, con denominador común.
2. Escribe el cociente como multiplicación por el recíproco.
3. Identifica y cancela el factor $(x - a)$ (o $h$), y sustituye.

**Notas.**

- No se multiplica solo el numerador: el mismo factor debe aparecer arriba y abajo.
- El conjugado cambia solo el signo **central**: el conjugado de $\sqrt{x} - 2$ es $\sqrt{x} + 2$.
- Un límite como $\lim_{h \to 0} \frac{\frac{1}{a + h} - \frac{1}{a}}{h}$ es un cociente incremental: es la pendiente de la tangente a $\frac{1}{x}$.`,
      terms: [
        { term: 'Conjugado', def: r`Para $A - B$ es $A + B$. Su producto es $A^2 - B^2$.` },
        { term: 'Racionalizar', def: r`Eliminar un radical de un numerador o denominador multiplicando por el conjugado.` },
        { term: 'Fracción compuesta', def: r`Fracción cuyo numerador o denominador contiene otras fracciones.` },
      ],
    },

    kinesthetic: {
      activity: r`**1)** Con la exploración, elige $s = 2$ y mira dónde está el hueco de $\frac{\sqrt{x} - s}{x - s^2}$. **Predice** su altura y compárala con la lectura. **2)** Con $s = 3$ predice antes de mover: ¿en qué $x$ está el hueco y a qué altura? **3)** En papel, calcula con la calculadora $\frac{\sqrt{x} - 3}{x - 9}$ para $x = 8.9,\ 8.99,\ 9.01,\ 9.1$ y compara con tu predicción. **4)** Racionaliza a mano $\frac{\sqrt{x} - 3}{x - 9}$ multiplicando arriba y abajo por el conjugado, y verifica que obtienes la misma altura. **5)** Describe qué regla relaciona $s$ con la altura del hueco.`,
      explore: {
        params: [{ name: 's', label: 's', min: 1, max: 4, step: 1, value: 2 }],
        graph: graph({
          x: [0, 18],
          y: [0, 1],
          grid: true,
          fns: [{ expr: '1/(sqrt(x) + s)', color: 'azul', domain: [0, 18] }],
          points: [{ x: 's^2', y: '1/(2*s)', color: 'rojo', open: true }],
          vlines: [{ at: 's^2', dashed: true, color: 'rojo' }],
          alt: `Curva azul decreciente de la función uno entre raíz de x más s, con un hueco rojo en x igual a s al cuadrado, a la altura un medio de s.`,
        }),
        readouts: [
          { label: r`Posición del hueco $x = s^2$`, expr: 's^2', decimals: 0 },
          { label: r`Límite $\frac{1}{2s}$`, expr: '1/(2*s)', decimals: 3 },
        ],
        prompt: r`La función $\frac{\sqrt{x} - s}{x - s^2}$ equivale a \azul{$\frac{1}{\sqrt{x} + s}$} salvo en el \rojo{hueco}. Observa cómo la altura del hueco depende de $s$.`,
      },
    },

    formulas: [
      r`(A - B)(A + B) = A^2 - B^2`,
      r`(\sqrt{u} - c)(\sqrt{u} + c) = u - c^2`,
      r`\lim_{x \to a} \frac{\sqrt{x} - \sqrt{a}}{x - a} = \frac{1}{2\sqrt{a}}\ \ (a > 0)`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{\sqrt{x} - 2}{x - 4} \cdot (\sqrt{x} + 2) = \frac{x - 4}{x - 4} = 1$ (multiplico solo el numerador)`,
        right: r`$\frac{\sqrt{x} - 2}{x - 4} \cdot \frac{\sqrt{x} + 2}{\sqrt{x} + 2} = \frac{x - 4}{(x - 4)(\sqrt{x} + 2)}$`,
        why: r`Multiplicar solo arriba cambia el valor de la fracción. Hay que multiplicar numerador **y** denominador por la misma expresión (es multiplicar por $1$).`,
      },
      {
        wrong: r`$(\sqrt{x} - 2)(\sqrt{x} + 2) = x - 2$`,
        right: r`$(\sqrt{x} - 2)(\sqrt{x} + 2) = x - 4$`,
        why: r`En $A^2 - B^2$ también se eleva al cuadrado el segundo término: $2^2 = 4$, no $2$.`,
      },
      {
        wrong: r`$\frac{1}{x} - \frac{1}{2} = \frac{1}{x - 2}$`,
        right: r`$\frac{1}{x} - \frac{1}{2} = \frac{2 - x}{2x}$`,
        why: r`Las fracciones no se restan restando denominadores. Usa denominador común: $\frac{1}{x} - \frac{1}{2} = \frac{2}{2x} - \frac{x}{2x}$.`,
      },
    ],

    realWorld: r`Derivar $\sqrt{x}$ o $\frac{1}{x}$ a partir de la definición exige exactamente estas técnicas. También aparecen al simplificar fórmulas con distancias o velocidades que incluyen raíces antes de evaluarlas en un punto problemático.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['conjugado-numerador', 'conjugado-denominador', 'fraccion-compuesta'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'conjugado-denominador':
        return conjugadoDenominador(rng, level);
      case 'dos-raices':
        return dosRaices(rng, level === 1 ? 2 : level);
      case 'fraccion-compuesta':
        return fraccionCompuesta(rng, level);
      default:
        return conjugadoNumerador(rng, level);
    }
  },
});
