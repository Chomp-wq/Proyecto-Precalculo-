/**
 * Serie binomial: (1 + x)^k = Σ C(k, n) xⁿ para |x| < 1, con k real.
 * Desarrollo de (1 + a·x^m)^k, coeficientes binomiales generalizados, radio de convergencia
 * y aproximación de raíces y recíprocos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, fact, numAns, taylorOracleOk, termsEx, termsTex } from './_series-potencias-b';

const VARIANTS = ['primeros-terminos', 'coeficiente-binomial', 'radio', 'aproximacion'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Ayudas                                                                     */
/* -------------------------------------------------------------------------- */

/** Coeficiente binomial generalizado C(k, n) = k(k−1)…(k−n+1) / n!. */
function binom(k: Frac, n: number): Frac {
  let p = Frac.ONE;
  for (let i = 0; i < n; i++) p = p.mul(k.sub(i));
  return p.div(fact(n));
}

/** Numerador k(k−1)…(k−n+1). */
function fallingProduct(k: Frac, n: number): Frac {
  let p = Frac.ONE;
  for (let i = 0; i < n; i++) p = p.mul(k.sub(i));
  return p;
}

/** Los factores k, k−1, … en LaTeX: `\frac{1}{2}\cdot\left(-\frac{1}{2}\right)\cdot\ldots`. */
function fallingTex(k: Frac, n: number): string {
  const parts: string[] = [];
  for (let i = 0; i < n; i++) parts.push(fmt.paren(k.sub(i)));
  return parts.join(r` \cdot `);
}

/** (1 + u)^k con `base` ya escrita (`1 + 2x`, `1.1`…), con la forma de raíz o fracción cuando conviene. */
function powTex(k: Frac, base: string): string {
  const key = k.toString();
  switch (key) {
    case '-1': return r`\frac{1}{${base}}`;
    case '-2': return r`\frac{1}{(${base})^{2}}`;
    case '-3': return r`\frac{1}{(${base})^{3}}`;
    case '1/2': return r`\sqrt{${base}}`;
    case '-1/2': return r`\frac{1}{\sqrt{${base}}}`;
    case '1/3': return r`\sqrt[3]{${base}}`;
    case '-1/3': return r`\frac{1}{\sqrt[3]{${base}}}`;
    default: return r`(${base})^{${fmt.num(k)}}`;
  }
}

const mono = (m: number): string => (m === 1 ? 'x' : `x^{${m}}`);
const monoEx = (m: number): string => (m === 1 ? 'x' : `x^${m}`);

/** 1 + a·x^m en LaTeX y en sintaxis del motor. */
const baseTex = (a: Frac, m: number): string => fmt.terms([[1, ''], [a, mono(m)]]);
const baseEx = (a: Frac, m: number): string => ex.terms([[1, ''], [a, monoEx(m)]]);

/** (1 + a x^m)^k en sintaxis del motor. */
const powEx = (k: Frac, a: Frac, m: number): string => `(${baseEx(a, m)})^${ex.paren(k)}`;

const pw = (b: string, n: number): string => (n === 1 ? b : `${b}^{${n}}`);

/** Línea del cálculo de C(k, n): `\binom{k}{n} = \frac{k(k-1)}{n!} = …`. */
function binomLine(k: Frac, n: number): string {
  const kt = fmt.num(k);
  const num = fallingTex(k, n);
  return r`\binom{${kt}}{${n}} = \frac{${num}}{${n}!} = ${fmt.num(binom(k, n))}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: primeros cuatro términos                                       */
/* -------------------------------------------------------------------------- */

function primerosTerminos(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    let k: Frac;
    let a: Frac;
    let m: number;
    if (level === 1) {
      k = rng.pick([F(-2), F(-3), F(1, 2), F(-1, 2)]);
      a = F(1);
      m = 1;
    } else if (level === 2) {
      k = rng.pick([F(-2), F(-3), F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(3, 2), F(-3, 2)]);
      m = rng.pick([1, 1, 2]);
      a = F(rng.pick([1, -1, 2, -2, 3, -3]));
      if (a.equals(1) && m === 1) continue;
    } else {
      k = rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(3, 2), F(-3, 2), F(2, 3), F(-2, 3), F(1, 4), F(-1, 4)]);
      m = rng.pick([1, 2, 3]);
      a = rng.pick([F(2), F(-2), F(3), F(-3), F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(-1), F(1)]);
    }
    const cs = [0, 1, 2, 3].map((p) => binom(k, p).mul(a.pow(p)));
    const terms = cs.map((c, p) => ({ c, k: m * p }));
    const fExpr = powEx(k, a, m);
    if (!taylorOracleOk(fExpr, 3 * m)) continue;
    const uTex = fmt.coef(a, mono(m));
    const uPar = /^[a-z]$/.test(uTex) ? uTex : `(${uTex})`;
    // Errores previstos.
    const traps: NonNullable<Problem['traps']> = [];
    const noFact = [0, 1, 2, 3].map((p) => ({ c: fallingProduct(k, p).mul(a.pow(p)), k: m * p }));
    if (termsEx(noFact) !== termsEx(terms)) {
      traps.push({
        answer: termsEx(noFact),
        message: r`Olvidaste dividir entre el factorial: el coeficiente de $u^{n}$ es $\frac{k(k-1)\cdots(k-n+1)}{n!}$.`,
      });
    }
    if (!a.equals(1)) {
      const noPow = [0, 1, 2, 3].map((p) => ({ c: binom(k, p).mul(a), k: m * p }));
      noPow[0] = { c: Frac.ONE, k: 0 };
      if (termsEx(noPow) !== termsEx(terms)) {
        traps.push({
          answer: termsEx(noPow),
          message: r`Al sustituir $u = ${uTex}$, el coeficiente $a = ${fmt.num(a)}$ también se eleva a la potencia: $u^{n}$ lleva $a^{n}$.`,
        });
      }
    }
    const rawTerms = fmt.terms([
      [1, ''],
      [cs[1].div(a), pw(uPar, 1)],
      [cs[2].div(a.pow(2)), pw(uPar, 2)],
      [cs[3].div(a.pow(3)), pw(uPar, 3)],
    ]);
    return {
      variant: 'primeros-terminos',
      statement: r`Desarrolla $f(x) = ${powTex(k, baseTex(a, m))}$ como serie binomial y escribe los primeros cuatro términos (hasta $${mono(3 * m)}$).`,
      answer: ans.expr(termsEx(terms), { form: 'expanded' }),
      oracle: { kind: 'taylor', f: fExpr, at: 0, degree: 3 * m },
      solution: [
        step(
          r`Escribe la función como $(1 + u)^{k}$ para identificar el exponente $k$ y el valor de $u$.`,
          r`f(x) = (1 + u)^{k}, \qquad k = ${fmt.num(k)}, \quad u = ${uTex}`,
        ),
        step(
          r`Calcula los coeficientes binomiales $\binom{k}{n} = \frac{k(k-1)\cdots(k-n+1)}{n!}$ para $n = 1, 2, 3$.`,
          r`\begin{aligned} ${[1, 2, 3].map((n) => binomLine(k, n)).join(' \\\\ ')} \end{aligned}`,
          { prompt: r`¿Cuánto vale $\binom{${fmt.num(k)}}{2}$?`, answer: numAns(binom(k, 2)) },
        ),
        ...(a.equals(1) && m === 1
          ? [step(r`Sustituye en $(1+u)^{k} = 1 + \binom{k}{1}u + \binom{k}{2}u^{2} + \binom{k}{3}u^{3} + \cdots$ con $u = x$.`, r`f(x) = ${termsTex(terms)} + \cdots`)]
          : [
              step(
                r`Sustituye en $(1+u)^{k} = 1 + \binom{k}{1}u + \binom{k}{2}u^{2} + \binom{k}{3}u^{3} + \cdots$, escribiendo $u$ entre paréntesis.`,
                r`f(x) = ${rawTerms} + \cdots`,
              ),
              step(r`Calcula las potencias de $u$ y multiplica por los coeficientes.`, r`f(x) = ${termsTex(terms)} + \cdots`),
            ]),
      ],
      hints: [
        r`Usa $(1 + u)^{k} = 1 + ku + \frac{k(k-1)}{2!}u^{2} + \frac{k(k-1)(k-2)}{3!}u^{3} + \cdots$ con $k = ${fmt.num(k)}$ y $u = ${uTex}$.`,
        r`Para el término de $u^{2}$: $\frac{k(k-1)}{2!} = \frac{${fallingTex(k, 2)}}{2}$.`,
      ],
      traps,
      seconds: level === 1 ? 110 : level === 2 ? 150 : 210,
    };
  }
  throw new Error('primeros-terminos: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: coeficiente binomial                                           */
/* -------------------------------------------------------------------------- */

function coeficienteBinomial(rng: Rng, level: Level): Problem {
  const ks = level === 1 ? [F(1, 2), F(-1, 2), F(-2), F(1, 3)] : [F(1, 2), F(-1, 2), F(3, 2), F(-3, 2), F(1, 3), F(-1, 3), F(2, 3), F(-2, 3), F(1, 4), F(-1, 4)];
  const k = rng.pick(ks);
  const n = level === 1 ? rng.pick([2, 3]) : level === 2 ? rng.pick([3, 4, 5]) : rng.pick([3, 4, 5]);
  const c = binom(k, n);
  const kt = fmt.num(k);
  const num = fallingProduct(k, n);
  const common = {
    variant: 'coeficiente-binomial',
    hints: [
      r`Multiplica $n$ factores que bajan de uno en uno, empezando en $k = ${kt}$: $k,\ k-1,\ k-2,\ \ldots$`,
      r`Después divide entre $${n}! = ${fact(n)}$.`,
    ],
  };
  if (level < 3) {
    const wrong = num; // sin dividir entre n!
    return {
      ...common,
      statement: r`Calcula el coeficiente binomial $\binom{${kt}}{${n}}$ que aparece en la serie binomial de $(1 + x)^{${kt}}$. Escríbelo como entero o fracción simplificada.`,
      answer: numAns(c),
      oracle: { kind: 'value', expr: `${Array.from({ length: n }, (_, i) => ex.paren(k.sub(i))).join('*')}/${fact(n)}`, at: {} },
      solution: [
        step(
          r`Recuerda la definición del coeficiente binomial generalizado.`,
          r`\binom{k}{n} = \frac{k(k-1)(k-2)\cdots(k-n+1)}{n!}`,
        ),
        step(
          r`El numerador tiene $${n}$ factores que bajan de uno en uno, empezando en $k = ${kt}$.`,
          r`${fallingTex(k, n)} = ${fmt.num(num)}`,
          { prompt: r`¿Cuánto vale el numerador $${fallingTex(k, n)}$?`, answer: numAns(num) },
        ),
        step(r`Divide entre $${n}! = ${fact(n)}$ y simplifica.`, r`\binom{${kt}}{${n}} = \frac{${fmt.num(num)}}{${fact(n)}} = ${fmt.num(c)}`),
      ],
      traps: !wrong.equals(c) ? [{ answer: wrong.toExpr(), message: r`Ese es solo el numerador. Falta dividir entre $${n}! = ${fact(n)}$.` }] : [],
      seconds: level === 1 ? 60 : 90,
    };
  }
  // Nivel 3: coeficiente de x^n en (1 + a x)^k.
  const a = rng.pick([F(2), F(-2), F(3), F(-3), F(1, 2), F(-1, 2)]);
  const total = c.mul(a.pow(n));
  const wrongNoPow = c.mul(a);
  return {
    ...common,
    statement: r`¿Cuál es el coeficiente de $x^{${n}}$ en la serie binomial de $f(x) = ${powTex(k, baseTex(a, 1))}$? Escríbelo como entero o fracción simplificada.`,
    answer: numAns(total),
    oracle: { kind: 'value', expr: `${Array.from({ length: n }, (_, i) => ex.paren(k.sub(i))).join('*')}/${fact(n)}*${ex.paren(a)}^${n}`, at: {} },
    solution: [
      step(r`La función es $(1 + u)^{k}$ con $k = ${kt}$ y $u = ${fmt.coef(a, 'x')}$. El término en $u^{${n}}$ es $\binom{k}{${n}}\,u^{${n}}$.`),
      step(
        r`Calcula $\binom{${kt}}{${n}}$ con $\frac{k(k-1)\cdots(k-${n - 1})}{${n}!}$.`,
        r`\binom{${kt}}{${n}} = \frac{${fallingTex(k, n)}}{${n}!} = ${fmt.num(c)}`,
        { prompt: r`¿Cuánto vale $\binom{${kt}}{${n}}$?`, answer: numAns(c) },
      ),
      step(
        r`Eleva $u$ a la potencia ${n}: $(${fmt.coef(a, 'x')})^{${n}} = ${fmt.coef(a.pow(n), `x^{${n}}`)}$. El coeficiente de $x^{${n}}$ es el producto.`,
        r`${fmt.paren(c)} \cdot ${fmt.paren(a.pow(n))} = ${fmt.num(total)}`,
      ),
    ],
    traps: !wrongNoPow.equals(total) ? [{ answer: wrongNoPow.toExpr(), message: r`El número $${fmt.num(a)}$ también se eleva a la potencia ${n}: $(${fmt.coef(a, 'x')})^{${n}}$ tiene coeficiente $${fmt.paren(a)}^{${n}}$.` }] : [],
    seconds: 130,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: radio de convergencia                                          */
/* -------------------------------------------------------------------------- */

function radio(rng: Rng, level: Level): Problem {
  const k = rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(-1), F(-2), F(-3), F(3, 2), F(-3, 2), F(2, 3)]);
  let a: Frac;
  let m: number;
  if (level === 1) {
    m = 1;
    a = F(rng.pick([2, 3, 4, 5, -2, -3]));
  } else if (level === 2) {
    m = rng.pick([1, 2]);
    a = m === 1 ? rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(1, 4), F(-1, 3), F(-3), F(4)]) : F(rng.pick([4, 9, -4, -9, 16]));
  } else {
    m = rng.pick([1, 2, 2]);
    a = m === 1 ? rng.pick([F(2, 3), F(-3, 2), F(3, 4), F(-2, 5)]) : rng.pick([F(1, 4), F(-1, 9), F(1, 16), F(4, 9), F(-9, 4), F(1, 25)]);
  }
  const abs = a.abs();
  const inv = abs.inv(); // 1/|a|
  let R: Frac;
  if (m === 1) R = inv;
  else {
    const sn = Math.round(Math.sqrt(inv.n));
    const sd = Math.round(Math.sqrt(inv.d));
    if (sn * sn !== inv.n || sd * sd !== inv.d) throw new Error('radio: raíz no racional');
    R = Frac.of(sn, sd);
  }
  const uTex = fmt.coef(a, mono(m));
  const traps: NonNullable<Problem['traps']> = [];
  if (!abs.equals(R)) {
    traps.push({ answer: abs.toExpr(), message: r`Invertiste el cociente: la desigualdad $|u| < 1$ da $|x|${m === 1 ? '' : `^{${m}}`} < \frac{1}{|a|}$, no $|a|$.` });
  }
  if (m === 2 && !inv.equals(R)) {
    traps.push({ answer: inv.toExpr(), message: r`Te falta sacar la raíz cuadrada: de $x^{2} < ${fmt.num(inv)}$ se obtiene $|x| < ${fmt.num(R)}$.` });
  }
  return {
    variant: 'radio',
    statement: r`Halla el radio de convergencia de la serie binomial de $f(x) = ${powTex(k, baseTex(a, m))}$. Escríbelo como entero o fracción simplificada.`,
    answer: numAns(R),
    oracle: m === 1 ? { kind: 'power-series', coef: `(${a.toExpr()})^n`, center: 0 } : undefined,
    solution: [
      step(
        r`La serie binomial de $(1 + u)^{k}$ converge cuando $|u| < 1$. Aquí $k = ${fmt.num(k)}$ no es un entero no negativo, así que la serie es infinita y su radio en $u$ es $1$.`,
        r`f(x) = (1 + u)^{${fmt.num(k)}}, \qquad u = ${uTex}`,
      ),
      step(
        r`Sustituye $u$ en la condición $|u| < 1$ y despeja.`,
        r`\left|${uTex}\right| < 1`,
        {
          prompt: r`Despejando, $|x|${m === 1 ? '' : `^{${m}}`} < c$. ¿Cuánto vale $c$?`,
          answer: numAns(inv),
        },
      ),
      step(
        m === 1 ? r`La condición ya está despejada: $|x|$ debe ser menor que ese número, que es el radio.` : r`Saca la raíz cuadrada de ambos lados. El número que queda es el radio.`,
        m === 1 ? r`|x| < ${fmt.num(inv)} \;\Longrightarrow\; R = ${fmt.num(R)}` : r`|x| < \sqrt{${fmt.num(inv)}} = ${fmt.num(R)} \;\Longrightarrow\; R = ${fmt.num(R)}`,
      ),
    ],
    hints: [
      r`La serie binomial de $(1+u)^{k}$ converge cuando $|u| < 1$. ¿Qué es $u$ aquí?`,
      m === 1 ? r`Resuelve $\left|${uTex}\right| < 1$ para $|x|$.` : r`Resuelve $\left|${uTex}\right| < 1$: primero para $x^{2}$ y luego saca la raíz cuadrada.`,
    ],
    traps,
    seconds: level === 1 ? 60 : 90,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: aproximar una raíz o un recíproco                              */
/* -------------------------------------------------------------------------- */

function aproximacion(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const k = level === 1 ? rng.pick([F(1, 2), F(-1, 2), F(-1)]) : rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(-1), F(-2)]);
    const xs = level === 1 ? [F(1, 10), F(-1, 10), F(1, 5), F(-1, 5), F(1, 20), F(-1, 20)] : level === 2 ? [F(1, 10), F(-1, 10), F(1, 20), F(-1, 20), F(1, 5), F(-1, 5), F(1, 50)] : [F(1, 10), F(-1, 10), F(3, 10), F(-3, 10), F(1, 5), F(-1, 5)];
    const x = rng.pick(xs);
    const nTerms = level === 3 ? 4 : 3;
    const cs = Array.from({ length: nTerms }, (_, p) => binom(k, p));
    let T = Frac.ZERO;
    cs.forEach((c, p) => {
      T = T.add(c.mul(x.pow(p)));
    });
    const exact = (1 + x.toNumber()) ** k.toNumber();
    if (Math.abs(T.toNumber() - exact) < 3e-5) continue;
    const num = (1 + x.toNumber()).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    const xDec = fmt.num(x.toNumber());
    const termsTx = fmt.terms(cs.map((c, p) => [c.mul(x.pow(p)), ''] as const));
    const subs = cs
      .map((c, p) => (p === 0 ? '1' : r`${fmt.signed(c)}\cdot ${fmt.paren(x.toNumber())}${p === 1 ? '' : `^{${p}}`}`))
      .join(' ');
    const seriesTx = fmt.terms([[1, ''], ...cs.slice(1).map((c, j) => [c, pw('x', j + 1)] as const)]);
    return {
      variant: 'aproximacion',
      statement: r`Usa los primeros ${nTerms === 3 ? 'tres' : 'cuatro'} términos de la serie binomial de $(1 + x)^{${fmt.num(k)}}$ para aproximar $${powTex(k, num)}$. Redondea a 5 decimales.`,
      answer: ans.rounded(T.toNumber(), 5),
      oracle: { kind: 'value', expr: ex.terms([[1, ''], ...cs.slice(1).map((c, j) => [c, `x^${j + 1}`] as const)]), at: { x: x.toNumber() } },
      solution: [
        step(
          r`Escribe el número como $1 + x$ para identificar $x$.`,
          r`${num} = 1 + ${fmt.paren(x.toNumber())} \;\Rightarrow\; x = ${xDec}`,
        ),
        step(
          r`Escribe la serie binomial con $k = ${fmt.num(k)}$.`,
          r`(1 + x)^{${fmt.num(k)}} \approx ${seriesTx}`,
          { prompt: r`¿Cuánto vale $\binom{${fmt.num(k)}}{2}$?`, answer: numAns(cs[2]) },
        ),
        step(r`Sustituye $x = ${xDec}$ y suma los términos.`, r`${subs} = ${termsTx} = ${fmt.num(T)}`),
        step(r`Redondea a 5 decimales.`, r`${powTex(k, num)} \approx ${fmt.dec(T.toNumber(), 5)}`),
      ],
      hints: [
        r`Escribe $${num}$ como $1 + x$: ¿cuánto vale $x$? Como $|x|$ es pequeño, los primeros términos dan una buena aproximación.`,
        r`Los coeficientes son $1$, $k$, $\frac{k(k-1)}{2}$${nTerms === 4 ? r` y $\frac{k(k-1)(k-2)}{6}$` : ''}, con $k = ${fmt.num(k)}$.`,
      ],
      seconds: level === 1 ? 120 : level === 2 ? 150 : 200,
      calc: true,
    };
  }
  throw new Error('aproximacion: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/binomial',

  lesson: {
    intro: r`La **serie binomial** extiende el teorema del binomio a cualquier exponente real $k$: $(1+x)^{k} = 1 + kx + \frac{k(k-1)}{2!}x^{2} + \cdots$. Si $k$ es un entero no negativo, la suma se corta y es el binomio de siempre; si $k$ es negativo o fraccionario, la suma nunca termina y vale cuando $|x| < 1$. Con ella se desarrollan raíces y recíprocos como $\sqrt{1+x}$ o $\frac{1}{(1+x)^{2}}$ y se aproximan números como $\sqrt{1.1}$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sqrt{1+x}$. El polinomio \rojo{$1 + \frac{x}{2}$} se pega a ella cerca de $x = 0$; al agregar el término de $x^{2}$, \verde{$1 + \frac{x}{2} - \frac{x^{2}}{8}$} se acerca más, y con el de $x^{3}$, \naranja{$1 + \frac{x}{2} - \frac{x^{2}}{8} + \frac{x^{3}}{16}$} todavía más. Fuera de $|x| < 1$ la serie deja de representar a la función.

La tabla muestra cómo cambia el desarrollo con el exponente. Observa que los coeficientes salen siempre de la misma regla: multiplicas $k$ por $k-1$, por $k-2$… y divides entre el factorial. Para $k = -1$ obtienes la serie geométrica de siempre: $1 - x + x^{2} - \cdots$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 2],
            y: [0, 2],
            fns: [
              { expr: 'sqrt(1 + x)', color: 'azul', label: r`\sqrt{1+x}` },
              { expr: '1 + x/2', color: 'rojo' },
              { expr: '1 + x/2 - x^2/8', color: 'verde' },
              { expr: '1 + x/2 - x^2/8 + x^3/16', color: 'naranja' },
            ],
            alt: 'La curva azul de la raíz cuadrada de uno más x, con tres polinomios: una recta roja, una parábola verde y una cúbica naranja, que se acercan a la curva cerca de x igual a cero.',
          }),
          caption: r`Cada término agregado (\rojo{1}, \verde{2}, \naranja{3}) mejora la aproximación de \azul{$\sqrt{1+x}$} cerca de $0$.`,
        },
        {
          figure: table({
            headers: [r`$k$`, r`$(1+x)^{k}$`, r`Serie binomial`],
            rows: [
              [r`$-1$`, r`$\frac{1}{1+x}$`, r`$1 - x + x^{2} - x^{3} + \cdots$`],
              [r`$-2$`, r`$\frac{1}{(1+x)^{2}}$`, r`$1 - 2x + 3x^{2} - 4x^{3} + \cdots$`],
              [r`$\frac{1}{2}$`, r`$\sqrt{1+x}$`, r`$1 + \frac{1}{2}x - \frac{1}{8}x^{2} + \frac{1}{16}x^{3} - \cdots$`],
              [r`$-\frac{1}{2}$`, r`$\frac{1}{\sqrt{1+x}}$`, r`$1 - \frac{1}{2}x + \frac{3}{8}x^{2} - \frac{5}{16}x^{3} + \cdots$`],
              [r`$\frac{1}{3}$`, r`$\sqrt[3]{1+x}$`, r`$1 + \frac{1}{3}x - \frac{1}{9}x^{2} + \frac{5}{81}x^{3} - \cdots$`],
            ],
            alt: 'Tabla con cinco exponentes k, la función uno más x elevada a k, y los primeros términos de su serie binomial.',
          }),
          caption: r`Los coeficientes son $1,\ k,\ \frac{k(k-1)}{2!},\ \frac{k(k-1)(k-2)}{3!},\ \ldots$ en todos los renglones.`,
        },
      ],
    },

    auditory: {
      script:
        'La serie binomial responde a esta pregunta: cómo se desarrolla uno más equis elevado a un exponente cualquiera, que llamaremos ka. ' +
        'Si ka es un entero positivo, ya conoces el resultado y se acaba. Si ka es negativo o fraccionario, la suma nunca termina. ' +
        'La receta es siempre la misma. El primer término es uno. El segundo es ka por equis. El tercero es ka por ka menos uno, entre dos factorial, por equis al cuadrado. ' +
        'El cuarto es ka por ka menos uno por ka menos dos, entre tres factorial, por equis al cubo. ' +
        'Cada coeficiente se arma multiplicando números que van bajando de uno en uno, y dividiendo entre el factorial. ' +
        'Por ejemplo, la raíz cuadrada de uno más equis empieza con uno, más un medio de equis, menos un octavo de equis al cuadrado. ' +
        'Esto funciona cuando equis está entre menos uno y uno. Y si en lugar de equis tienes dos equis, sustituyes y también elevas el dos.',
      mnemonic: 'Baja de uno en uno arriba, factorial abajo.',
      selfTalk: 'Explica con tus palabras cómo se arma el coeficiente del tercer término de la serie binomial y por qué solo funciona cuando equis está entre menos uno y uno.',
    },

    reading: {
      text: r`**Definición.** Para $k$ real y $n$ entero no negativo, el *coeficiente binomial generalizado* es

$$\binom{k}{n} = \frac{k(k-1)(k-2)\cdots(k-n+1)}{n!}, \qquad \binom{k}{0} = 1.$$

La **serie binomial** es

$$(1+x)^{k} = \sum_{n=0}^{\infty} \binom{k}{n} x^{n} = 1 + kx + \frac{k(k-1)}{2!}x^{2} + \frac{k(k-1)(k-2)}{3!}x^{3} + \cdots, \qquad |x| < 1.$$

**Procedimiento para desarrollar $(1 + a x^{m})^{k}$.**

1. Identifica $k$ y $u = a x^{m}$.
2. Calcula $\binom{k}{n}$ para los valores de $n$ que necesites.
3. Sustituye en $\sum \binom{k}{n} u^{n}$ con $u$ entre paréntesis.
4. Simplifica: $u^{n} = a^{n} x^{mn}$.
5. La serie converge cuando $|u| < 1$, es decir, $|x| < \left(\frac{1}{|a|}\right)^{1/m}$.

**Notas.**

- Si $k$ es un entero no negativo, $\binom{k}{n} = 0$ para $n > k$ y la serie es el polinomio del teorema del binomio; en ese caso vale para todo $x$.
- Si $k$ no es un entero no negativo, el radio de convergencia es $1$. Los extremos dependen de $k$: la serie converge en $x = 1$ si $k > -1$, y en $x = -1$ si $k \ge 0$.
- La serie del caso $k = -1$ es la serie geométrica $1 - x + x^{2} - \cdots$.
- Para aproximar $\sqrt[q]{c}$ con $c$ cercano a $1$, escribe $c = 1 + x$ con $|x|$ pequeño.`,
      terms: [
        { term: 'Coeficiente binomial generalizado', def: r`El número $\binom{k}{n} = \frac{k(k-1)\cdots(k-n+1)}{n!}$, definido para cualquier $k$ real.` },
        { term: 'Serie binomial', def: r`La serie $\sum \binom{k}{n}x^{n}$ que representa a $(1+x)^{k}$ para $|x| < 1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración con $(1+x)^{k}$ (azul) y su polinomio de grado 2 (rojo). 1) **Predice** y comprueba: si $k = 2$, ¿qué coeficiente tiene $x^{3}$ en la serie? ¿Se encimarán las curvas? 2) Pon $k = 0.5$ y mira cuánto se separan las curvas cerca de $x = 1$ y cerca de $x = -1$. 3) Pon $k = -1$ y observa por qué la curva sube sin límite cuando $x$ se acerca a $-1$. 4) Con lápiz, calcula $\binom{0.5}{3}$ multiplicando tres factores que bajan de uno en uno y compáralo con la lectura del coeficiente de $x^{3}$.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -2, max: 3, step: 0.5, value: 0.5 }],
        graph: graph({
          x: [-1, 2],
          y: [-1, 5],
          fns: [
            { expr: '(1 + x)^k', color: 'azul' },
            { expr: '1 + k*x + k*(k-1)/2*x^2', color: 'rojo' },
          ],
          alt: 'La curva azul de uno más x elevado a k y, en rojo, su parábola de aproximación de grado dos, que se pega a la curva cerca de x igual a cero.',
        }),
        readouts: [
          { label: r`Coeficiente de $x^{2}$: $\frac{k(k-1)}{2}$`, expr: 'k*(k-1)/2', decimals: 3 },
          { label: r`Coeficiente de $x^{3}$: $\frac{k(k-1)(k-2)}{6}$`, expr: 'k*(k-1)*(k-2)/6', decimals: 3 },
        ],
        prompt: r`Compara la curva \azul{azul} con la parábola \rojo{roja}. ¿Con qué valores de $k$ coinciden exactamente?`,
      },
    },

    formulas: [
      r`(1+x)^{k} = \sum_{n=0}^{\infty} \binom{k}{n} x^{n}, \quad |x| < 1`,
      r`\binom{k}{n} = \frac{k(k-1)\cdots(k-n+1)}{n!}`,
      r`\sqrt{1+x} = 1 + \frac{x}{2} - \frac{x^{2}}{8} + \frac{x^{3}}{16} - \cdots`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{1+x} = 1 + \frac{x}{2} + \frac{1}{2}\cdot\left(-\frac{1}{2}\right)x^{2} + \cdots = 1 + \frac{x}{2} - \frac{1}{4}x^{2} + \cdots$`,
        right: r`$\sqrt{1+x} = 1 + \frac{x}{2} + \frac{\frac{1}{2}\left(-\frac{1}{2}\right)}{2!}x^{2} + \cdots = 1 + \frac{x}{2} - \frac{1}{8}x^{2} + \cdots$`,
        why: r`Se olvidó dividir entre $n!$. El numerador $k(k-1)\cdots$ siempre va dividido entre el factorial del exponente.`,
      },
      {
        wrong: r`$\dfrac{1}{1+2x} = 1 - 2x + x^{2} - x^{3} + \cdots$`,
        right: r`$\dfrac{1}{1+2x} = 1 - 2x + 4x^{2} - 8x^{3} + \cdots$`,
        why: r`Al sustituir $u = 2x$, el $2$ también se eleva a la potencia: $u^{n} = 2^{n}x^{n}$. Escribe $u$ entre paréntesis antes de elevarlo.`,
      },
      {
        wrong: r`La serie de $(1+2x)^{1/2}$ converge para $|x| < 1$.`,
        right: r`Converge para $|x| < \frac{1}{2}$.`,
        why: r`La serie binomial converge cuando $|u| < 1$, y aquí $u = 2x$. El radio en $x$ es $\frac{1}{|a|}$, no $1$.`,
      },
    ],

    realWorld: r`Los físicos usan $(1+x)^{k} \approx 1 + kx$ para simplificar fórmulas, por ejemplo en relatividad ($\frac{1}{\sqrt{1 - v^{2}/c^{2}}} \approx 1 + \frac{v^{2}}{2c^{2}}$ si $v$ es mucho menor que $c$), y las calculadoras la usan para raíces.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'coeficiente-binomial':
        return coeficienteBinomial(rng, level);
      case 'radio':
        return radio(rng, level);
      case 'aproximacion':
        return aproximacion(rng, level);
      default:
        return primerosTerminos(rng, level);
    }
  },
});
