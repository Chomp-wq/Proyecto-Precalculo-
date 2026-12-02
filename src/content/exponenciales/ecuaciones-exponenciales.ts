/**
 * Ecuaciones exponenciales: igualar bases, tomar logaritmos (con base cualquiera o con e)
 * y ecuaciones de tipo cuadrático en b^x.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { intPowerOf } from './_exponenciales-b';

const VARIANTS = ['igualar-bases', 'tomar-logaritmos', 'con-e', 'tipo-cuadratico'] as const;
type Variant = (typeof VARIANTS)[number];

/** `s^e` en LaTeX, sin exponente 1 explícito. */
const powS = (s: number, e: number): string => (e === 1 ? `${s}` : `${s}^{${e}}`);

/** Base `s^m` (m con signo) para mostrar: `8` o `\left(\frac{1}{8}\right)`. */
function baseTex(s: number, m: number): string {
  return m > 0 ? `${s ** m}` : r`\left(\frac{1}{${s ** -m}}\right)`;
}

/** Base `s^m` en sintaxis del motor. */
function baseEx(s: number, m: number): string {
  return m > 0 ? `${s ** m}` : `1/${s ** -m}`;
}

/** Número `s^n` (n con signo) para mostrar como lado derecho. */
function numTex(s: number, n: number): string {
  return n > 0 ? `${s ** n}` : r`\frac{1}{${s ** -n}}`;
}

/** Fracción reducida (con denominador positivo) como `Frac`. */
const F = (n: number, d: number): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Variante 1: igualar bases                                                  */
/* -------------------------------------------------------------------------- */

function igualarBases(rng: Rng, level: Level): Problem {
  let s = 2, m = 2, n = 5, p = 1, q = 1, rr = 0, t = 1;
  let x = F(1, 1);
  for (let i = 0; i < 600; i++) {
    s = rng.pick([2, 2, 3, 3, 5]);
    const capE = s === 2 ? 8 : s === 3 ? 5 : 4;
    const capM = s === 2 ? 4 : s === 3 ? 3 : 2;
    if (level < 3) {
      m = rng.int(1, capM);
      if (level === 1) {
        if (rng.bool(0.6)) {
          p = 1;
          q = rng.intNZ(-4, 4);
        } else {
          p = rng.int(2, 3);
          q = 0;
        }
      } else {
        p = rng.intNZ(-3, 4);
        q = rng.intNZ(-5, 5);
      }
      const x0 = rng.intNZ(-4, 4);
      n = m * (p * x0 + q);
      if (n === 0 || Math.abs(n) > capE) continue;
      if (level === 1 && n < 0) continue;
      if (level === 2 && n < 0 && rng.bool(0.5)) continue;
      rr = 0;
      t = 1;
      x = F(x0, 1);
    } else {
      m = rng.intNZ(-capM, capM);
      n = rng.intNZ(-capM, capM);
      if (m === n) continue;
      p = rng.intNZ(-3, 3);
      q = rng.int(-4, 4);
      rr = rng.intNZ(-3, 3);
      t = rng.int(-4, 4);
      const den = m * p - n * rr;
      if (den === 0) continue;
      x = F(n * t - m * q, den);
      if (x.d > 3 || Math.abs(x.n) > 12 || x.isZero()) continue;
      if (Math.abs(m * p) > 9 || Math.abs(n * rr) > 9) continue;
    }
    break;
  }

  const linL = fmt.linear(p, q);
  const exL = ex.linear(p, q);
  const hasRightVar = rr !== 0;
  const linR = fmt.linear(rr, t);
  const bL = baseTex(s, m);
  const lhsTex = r`${bL}^{${linL}}`;
  const rhsTex = hasRightVar ? r`${baseTex(s, n)}^{${linR}}` : numTex(s, n);
  const lhsEx = `(${baseEx(s, m)})^(${exL})`;
  const rhsEx = hasRightVar ? `(${baseEx(s, n)})^(${ex.linear(rr, t)})` : `${ex.frac(n > 0 ? s ** n : 1, n > 0 ? 1 : s ** -n)}`;

  // Exponentes tras aplicar (a^m)^k = a^{mk}
  const mp = m * p;
  const mq = m * q;
  const nr = n * rr;
  const nt = hasRightVar ? n * t : n;
  const exLeft = fmt.linear(mp, mq);
  const exRight = hasRightVar ? fmt.linear(nr, nt) : `${n}`;
  const coefX = mp - nr; // coeficiente de x al juntar
  const constR = nt - mq; // constante al lado derecho

  const wrapBase = (k: number, lin: string): string => (k === 1 ? `${s}^{${lin}}` : r`\left(${s}^{${k}}\right)^{${lin}}`);
  const rewritten = hasRightVar ? r`${wrapBase(m, linL)} = ${wrapBase(n, linR)}` : r`${wrapBase(m, linL)} = ${powS(s, n)}`;

  const asPow = (k: number): string => `$${numTex(s, k)} = ${powS(s, k)}$`;
  const parts: string[] = [];
  if (m !== 1) parts.push(asPow(m));
  if (!hasRightVar || n !== 1) {
    if (n !== 1) parts.push(asPow(n));
  }
  const what = hasRightVar ? 'las dos bases' : 'la base y el lado derecho';
  const firstText = parts.length
    ? r`Escribe ${what} como potencias de una misma base, $${s}$: ${parts.join(' y ')}.`
    : r`Los dos lados ya son potencias de $${s}$.`;
  const steps = [];
  steps.push(
    step(
      firstText,
      rewritten,
      !hasRightVar && n !== 1
        ? { prompt: r`¿A qué exponente hay que elevar $${s}$ para obtener $${numTex(s, n)}$?`, answer: ans.num(n) }
        : undefined,
    ),
  );
  if (m !== 1 || (hasRightVar && n !== 1)) {
    steps.push(
      step(
        r`Aplica la ley de la potencia de una potencia, $(a^{m})^{k} = a^{mk}$, multiplicando los exponentes.`,
        hasRightVar ? r`${s}^{${exLeft}} = ${s}^{${exRight}}` : r`${s}^{${exLeft}} = ${s}^{${n}}`,
        m !== 1
          ? { prompt: r`¿Cuál es el exponente del lado izquierdo, ya multiplicado?`, answer: ans.expr(ex.linear(mp, mq), { form: 'expanded' }) }
          : { prompt: r`¿Cuál es el exponente del lado derecho, ya multiplicado?`, answer: ans.expr(ex.linear(nr, nt), { form: 'expanded' }) },
      ),
    );
  }
  steps.push(
    step(
      r`Con las bases iguales (positivas y distintas de $1$), la función exponencial es inyectiva: las potencias son iguales solo si los exponentes lo son.`,
      r`${exLeft} = ${exRight}`,
    ),
  );
  if (hasRightVar) {
    steps.push(
      step(
        r`Reúne los términos con $x$ a un lado y los números al otro.`,
        r`${fmt.coef(coefX, 'x')} = ${constR}`,
        { prompt: r`¿Cuánto vale el coeficiente de $x$ al reunirlos (izquierda menos derecha)?`, answer: ans.num(coefX) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Pasa el número al lado derecho.`,
        r`${fmt.coef(coefX, 'x')} = ${constR}`,
        { prompt: r`¿A cuánto es igual $${fmt.coef(coefX, 'x')}$?`, answer: ans.num(constR) },
      ),
    );
  }
  if (coefX !== 1) {
    steps.push(
      step(
        coefX === -1 ? r`Cambia el signo de ambos lados para despejar $x$.` : r`Divide entre el coeficiente de $x$.`,
        coefX === -1 ? r`x = ${fmt.num(x)}` : r`x = \frac{${constR}}{${coefX}} = ${fmt.num(x)}`,
      ),
    );
  }
  const e0 = p * x.n + q;
  if (x.isInt() && !hasRightVar && e0 !== 1 && e0 !== 0) {
    steps.push(
      step(
        r`Comprueba sustituyendo en la ecuación original: el exponente vale $${e0}$.`,
        r`${bL}^{${e0}} = ${numTex(s, n)}`,
      ),
    );
  }

  return {
    variant: 'igualar-bases',
    statement: r`Resuelve la ecuación $${lhsTex} = ${rhsTex}$ igualando las bases.`,
    answer: ans.frac(x.n, x.d),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 170,
    hints: [
      r`Escribe cada base (y el número del lado derecho) como potencia de un mismo número primo, y usa $(a^{m})^{k} = a^{mk}$.`,
      r`Si $b^{u} = b^{v}$, con $b > 0$ y $b \neq 1$, entonces $u = v$. Luego resuelve la ecuación lineal.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: tomar logaritmos (base cualquiera)                             */
/* -------------------------------------------------------------------------- */

const PRIMES = [2, 3, 5, 7];

function tomarLogaritmos(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // a^{px} = b^{x + k}
    let a = 2, b = 3, p = 1, k = 1;
    for (let i = 0; i < 100; i++) {
      [a, b] = rng.pickN(PRIMES, 2);
      p = rng.int(1, 3);
      k = rng.intNZ(-4, 5);
      if (a ** p === b) continue;
      break;
    }
    const val = (k * Math.log(b)) / (p * Math.log(a) - Math.log(b));
    const eqL = r`${a}^{${fmt.coef(p, 'x')}}`;
    const eqR = r`${b}^{${fmt.linear(1, k)}}`;
    const exactTex = r`\frac{${fmt.coef(k, `\\ln ${b}`)}}{${fmt.coef(p, `\\ln ${a}`)} - \ln ${b}}`;
    return {
      variant: 'tomar-logaritmos',
      statement: r`Resuelve $${eqL} = ${eqR}$. Escribe el valor exacto de $x$ usando logaritmos naturales ($\ln$).`,
      answer: ans.exact(exactAdjust(k, a, b, p)),
      oracle: { kind: 'roots', lhs: `${a}^(${ex.coef(p, 'x')})`, rhs: `${b}^(x + ${k})`, var: 'x' },
      seconds: 150,
      hints: [
        r`Las bases $${a}$ y $${b}$ no se pueden igualar: toma $\ln$ de ambos lados y baja los exponentes con $\ln(b^{u}) = u\ln b$.`,
        r`Después reúne los términos con $x$ en un lado, factoriza $x$ y divide.`,
      ],
      solution: [
        step(r`Toma el logaritmo natural de ambos lados.`, r`\ln\left(${eqL}\right) = \ln\left(${eqR}\right)`),
        step(
          r`Baja los exponentes con la ley de la potencia, $\ln\left(b^{u}\right) = u\,\ln b$.`,
          r`${fmt.coef(p, 'x')}\,\ln ${a} = \left(${fmt.linear(1, k)}\right)\ln ${b}`,
        ),
        step(
          r`Distribuye en el lado derecho y reúne los términos con $x$ a la izquierda.`,
          r`x\left(${fmt.coef(p, `\\ln ${a}`)} - \ln ${b}\right) = ${fmt.coef(k, `\\ln ${b}`)}`,
        ),
        step(
          r`Divide entre el paréntesis (que no es cero, porque $${powS(a, p)} \neq ${b}$).`,
          r`x = ${exactTex} \approx ${fmt.dec(val, 3)}`,
        ),
      ],
    };
  }

  // Niveles 1 y 2
  let b = 2, c = 10, pcoef = 1, q = 0, a = 1;
  let form: 'simple' | 'coef' = 'simple';
  for (let i = 0; i < 200; i++) {
    b = rng.pick([2, 3, 5, 7]);
    form = level === 2 && rng.bool(0.5) ? 'coef' : 'simple';
    if (form === 'simple') {
      c = rng.int(2, 60);
      pcoef = level === 1 ? 1 : rng.intNZ(-3, 4);
      q = level === 1 ? 0 : rng.intNZ(-4, 4);
      if (intPowerOf(c, b) !== null || c === b) continue;
    } else {
      a = rng.int(2, 6);
      const R = rng.int(2, 30);
      c = a * R;
      pcoef = 1;
      q = rng.intNZ(-3, 3);
      if (intPowerOf(R, b) !== null || R === b) continue;
    }
    break;
  }
  if (form === 'simple') {
    const lin = fmt.linear(pcoef, q);
    const exLin = ex.linear(pcoef, q);
    const base = r`${b}^{${lin}} = ${c}`;
    const rhsExact = `ln(${c})/ln(${b})`; // = px + q
    const val = (Math.log(c) / Math.log(b) - q) / pcoef;
    const solved = solveFor({ ex: rhsExact, tx: r`\frac{\ln ${c}}{\ln ${b}}` }, q, pcoef);
    const answerExpr = solved.ex;
    const lp = /[+-] /.test(lin) ? r`\left(${lin}\right)` : lin;
    const moveQ = q > 0 ? r`resta $${q}$` : r`suma $${-q}$`;
    return {
      variant: 'tomar-logaritmos',
      statement: r`Resuelve $${base}$. Escribe el valor exacto de $x$ usando logaritmos naturales ($\ln$).`,
      answer: ans.exact(answerExpr),
      oracle: { kind: 'roots', lhs: `${b}^(${exLin})`, rhs: `${c}`, var: 'x' },
      seconds: level === 1 ? 60 : 100,
      hints: [
        r`Como $${c}$ no es una potencia entera de $${b}$, no se pueden igualar las bases: toma $\ln$ en ambos lados.`,
        r`Usa $\ln\left(b^{u}\right) = u\,\ln b$ para bajar el exponente y luego despeja $x$.`,
      ],
      solution: [
        step(r`Toma el logaritmo natural de ambos lados (los dos son positivos).`, r`\ln\left(${b}^{${lin}}\right) = \ln ${c}`),
        step(r`Baja el exponente con la ley de la potencia.`, r`${lp}\,\ln ${b} = \ln ${c}`),
        step(
          r`Divide entre $\ln ${b}$.`,
          r`${lin} = \frac{\ln ${c}}{\ln ${b}}`,
          { prompt: r`¿Cuánto vale $${lin}$? Escribe el valor exacto con $\ln$.`, answer: ans.exact(rhsExact) },
        ),
        ...(pcoef === 1 && q === 0
          ? []
          : [
              step(
                q !== 0 && pcoef !== 1
                  ? r`En ambos lados ${moveQ} y divide entre $${pcoef}$ para despejar $x$.`
                  : q !== 0
                    ? r`En ambos lados ${moveQ} para despejar $x$.`
                    : r`Divide entre $${pcoef}$ para despejar $x$.`,
                r`x = ${solved.tx}`,
              ),
            ]),
        step(r`El valor exacto es el de arriba; en decimales, $x \approx ${fmt.dec(val, 3)}$.`),
      ],
    };
  }

  // forma con coeficiente: a·b^{x+q} = c
  const R = c / a;
  const lin = fmt.linear(1, q);
  const val = Math.log(R) / Math.log(b) - q;
  const answerExpr = `ln(${R})/ln(${b}) ${q > 0 ? '-' : '+'} ${Math.abs(q)}`;
  return {
    variant: 'tomar-logaritmos',
    statement: r`Resuelve $${a} \cdot ${b}^{${lin}} = ${c}$. Escribe el valor exacto de $x$ usando logaritmos naturales ($\ln$).`,
    answer: ans.exact(answerExpr),
    oracle: { kind: 'roots', lhs: `${a}*${b}^(x ${q > 0 ? '+' : '-'} ${Math.abs(q)})`, rhs: `${c}`, var: 'x' },
    seconds: 110,
    hints: [
      r`Primero aísla la potencia: divide ambos lados entre $${a}$, así la exponencial queda sola.`,
      r`Luego toma $\ln$ en ambos lados, baja el exponente y despeja $x$.`,
    ],
    solution: [
      step(r`Aísla la potencia dividiendo ambos lados entre $${a}$.`, r`${b}^{${lin}} = ${R}`, {
        prompt: r`¿A cuánto es igual $${b}^{${lin}}$?`,
        answer: ans.num(R),
      }),
      step(r`Toma el logaritmo natural de ambos lados y baja el exponente.`, r`\left(${lin}\right)\ln ${b} = \ln ${R}`),
      step(r`Divide entre $\ln ${b}$.`, r`${lin} = \frac{\ln ${R}}{\ln ${b}}`),
      step(q > 0 ? r`Resta $${q}$ en ambos lados.` : r`Suma $${-q}$ en ambos lados.`, r`x = \frac{\ln ${R}}{\ln ${b}} ${fmt.signed(-q)}`),
      step(r`Este es el valor exacto; en decimales, $x \approx ${fmt.dec(val, 3)}$.`),
    ],
  };
}

/** Respuesta exacta de `a^{px} = b^{x + k}` en sintaxis del motor. */
function exactAdjust(k: number, a: number, b: number, p: number): string {
  const den = p === 1 ? `ln(${a}) - ln(${b})` : `${p}*ln(${a}) - ln(${b})`;
  const num = k === 1 ? `ln(${b})` : k === -1 ? `-ln(${b})` : `${k}*ln(${b})`;
  return `(${num})/(${den})`;
}

/**
 * Valor exacto de x en `p·x + q = L` (es decir, x = (L - q)/p), con el signo ya colocado
 * delante cuando p es negativo. `ex` en sintaxis del motor, `tx` en LaTeX.
 */
function solveFor(L: { ex: string; tx: string }, q: number, p: number): { ex: string; tx: string } {
  const abs = Math.abs(p);
  let numEx: string;
  let numTx: string;
  if (p > 0) {
    numEx = q === 0 ? L.ex : `${L.ex} ${q > 0 ? '-' : '+'} ${Math.abs(q)}`;
    numTx = q === 0 ? L.tx : r`${L.tx} ${fmt.signed(-q)}`;
  } else {
    numEx = q === 0 ? `-${L.ex}` : `${q} - ${L.ex}`;
    numTx = q === 0 ? `-${L.tx}` : `${q} - ${L.tx}`;
  }
  if (abs === 1) return { ex: numEx, tx: numTx };
  const simple = !/[ /]/.test(numEx);
  return { ex: simple ? `${numEx}/${abs}` : `(${numEx})/${abs}`, tx: r`\frac{${numTx}}{${abs}}` };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuaciones con e                                               */
/* -------------------------------------------------------------------------- */

function conE(rng: Rng, level: Level): Problem {
  let A = 1, pc = 1, q = 0, d = 0, R = 2;
  for (let i = 0; i < 100; i++) {
    R = rng.int(2, 40);
    if (level === 1) {
      A = 1;
      pc = rng.pick([1, 2, 3, -1, -2]);
      q = 0;
      d = 0;
    } else if (level === 2) {
      A = rng.bool(0.5) ? rng.int(2, 6) : 1;
      pc = rng.intNZ(-3, 4);
      q = A === 1 ? rng.intNZ(-4, 4) : 0;
      d = 0;
    } else {
      A = rng.int(2, 6);
      pc = rng.intNZ(-3, 4);
      q = rng.bool(0.4) ? rng.intNZ(-3, 3) : 0;
      d = rng.intNZ(-9, 9);
    }
    break;
  }
  const c = A * R + d;
  const expTex = fmt.linear(pc, q);
  const expEx = ex.linear(pc, q);
  const leftTex = r`${A === 1 ? '' : `${A}`}e^{${expTex}}${d === 0 ? '' : ` ${fmt.signed(d)}`}`;
  const leftEx = `${A === 1 ? '' : `${A}*`}e^(${expEx})${d === 0 ? '' : ` ${d > 0 ? '+' : '-'} ${Math.abs(d)}`}`;
  const val = (Math.log(R) - q) / pc;

  // x = (ln R - q)/pc
  const lnPart = `ln(${R})`;
  const solved = solveFor({ ex: lnPart, tx: r`\ln ${R}` }, q, pc);
  const exprEx = solved.ex;
  const exprTexAns = solved.tx;
  const moveQ = q > 0 ? r`resta $${q}$` : r`suma $${-q}$`;

  const steps = [];
  if (d !== 0) {
    steps.push(step(r`Pasa $${d}$ al otro lado para dejar la parte exponencial sola.`, r`${A === 1 ? '' : `${A}`}e^{${expTex}} = ${c - d}`));
  }
  if (A !== 1) {
    steps.push(
      step(r`Divide ambos lados entre $${A}$ para que quede solo la exponencial.`, r`e^{${expTex}} = ${R}`, {
        prompt: r`¿A cuánto es igual $e^{${expTex}}$?`,
        answer: ans.num(R),
      }),
    );
  }
  steps.push(
    step(
      r`Toma $\ln$ en ambos lados. Como $\ln$ es la inversa de $e^{x}$, $\ln\left(e^{u}\right) = u$.`,
      r`${expTex} = \ln ${R}`,
      steps.length === 0 ? { prompt: r`¿A qué es igual $${expTex}$? Escríbelo con $\ln$.`, answer: ans.exact(lnPart) } : undefined,
    ),
  );
  if (!(pc === 1 && q === 0)) {
    steps.push(
      step(
        q !== 0 && pc !== 1
          ? r`En ambos lados ${moveQ} y divide entre $${pc}$.`
          : q !== 0
            ? r`En ambos lados ${moveQ}.`
            : r`Divide entre $${pc}$.`,
        r`x = ${exprTexAns}`,
      ),
    );
  }
  steps.push(step(r`Este es el valor exacto; en decimales, $x \approx ${fmt.dec(val, 3)}$.`));
  if (steps.length < 2) steps.unshift(step(r`La ecuación ya tiene la exponencial sola.`, r`${leftTex} = ${c}`));

  return {
    variant: 'con-e',
    statement: r`Resuelve $${leftTex} = ${c}$. Escribe el valor exacto de $x$ usando $\ln$.`,
    answer: ans.exact(exprEx),
    oracle: { kind: 'roots', lhs: leftEx, rhs: `${c}`, var: 'x' },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: [
      r`Deja la exponencial $e^{\cdots}$ sola en un lado y luego aplica $\ln$ a ambos lados: $\ln\left(e^{u}\right) = u$.`,
      r`Despeja $x$ al final.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tipo cuadrático                                                */
/* -------------------------------------------------------------------------- */

function tipoCuadratico(rng: Rng, level: Level): Problem {
  type Kind = 'potencias' | 'e' | 'una-valida-b' | 'una-valida-e' | 'logs-b';
  const kind: Kind =
    level === 1
      ? 'potencias'
      : level === 2
        ? rng.pick(['potencias', 'potencias', 'e'] as const)
        : rng.pick(['una-valida-b', 'una-valida-e', 'logs-b', 'e'] as const);
  let b = 2;
  let u1 = 2, u2 = 4;
  let isE = kind === 'e' || kind === 'una-valida-e';
  for (let i = 0; i < 300; i++) {
    isE = kind === 'e' || kind === 'una-valida-e';
    b = isE ? 0 : rng.pick([2, 2, 3, 5]);
    if (kind === 'potencias') {
      const cap = b === 2 ? 4 : b === 3 ? 3 : 2;
      const [k1, k2] = rng.distinctInts(2, level === 1 ? 1 : 0, cap);
      u1 = b ** k1;
      u2 = b ** k2;
    } else if (kind === 'e') {
      [u1, u2] = rng.distinctInts(2, 2, 9);
    } else if (kind === 'una-valida-b') {
      const cap = b === 2 ? 4 : b === 3 ? 3 : 2;
      u1 = b ** rng.int(1, cap);
      u2 = -rng.int(1, 6);
    } else if (kind === 'una-valida-e') {
      u1 = rng.int(2, 9);
      u2 = -rng.int(1, 6);
    } else {
      // logs-b: raíces enteras positivas que no son potencias de b
      [u1, u2] = rng.distinctInts(2, 2, 9);
      if (intPowerOf(u1, b) !== null && intPowerOf(u2, b) !== null) continue;
      if (intPowerOf(u1, b) !== null || intPowerOf(u2, b) !== null) continue;
    }
    if (u1 + u2 === 0) continue;
    break;
  }
  [u1, u2] = [Math.min(u1, u2), Math.max(u1, u2)];
  const bLab = isE ? 'e' : `${b}`;
  const B = -(u1 + u2);
  const C = u1 * u2;
  const eqTex = fmt.terms([[1, `${bLab}^{2x}`], [B, `${bLab}^{x}`], [C, '']]) + ' = 0';
  const sgn = (v: number): string => (v < 0 ? '-' : '+');
  const eqEx = `${bLab}^(2*x) ${sgn(B)} ${Math.abs(B)}*${bLab}^x ${sgn(C)} ${Math.abs(C)}`;
  const factored = r`\left(u ${fmt.signed(-u1)}\right)\left(u ${fmt.signed(-u2)}\right) = 0`;
  const quadU = fmt.terms([[1, 'u^{2}'], [B, 'u'], [C, '']]) + ' = 0';

  const valid = [u1, u2].filter((u) => u > 0).sort((a, c) => a - c);
  const xs = valid.map((u) => (isE ? `ln(${u})` : intPowerOf(u, b) !== null ? `${intPowerOf(u, b)}` : `ln(${u})/ln(${b})`));
  const xsTex = valid.map((u) => (isE ? r`\ln ${u}` : intPowerOf(u, b) !== null ? `${intPowerOf(u, b)}` : r`\frac{\ln ${u}}{\ln ${b}}`));
  const hasLn = xs.some((v) => v.includes('ln'));

  const steps = [
    step(
      r`Observa que $${bLab}^{2x} = \left(${bLab}^{x}\right)^{2}$. Sustituye $u = ${bLab}^{x}$ (siempre $u > 0$) para obtener una ecuación cuadrática en $u$.`,
      quadU,
    ),
    step(r`Resuelve la cuadrática; aquí se factoriza.`, factored, {
      prompt: r`¿Cuáles son las soluciones de la ecuación en $u$?`,
      answer: ans.set([u1, u2], { label: 'u' }),
    }),
  ];
  if (valid.length < 2) {
    const bad = [u1, u2].find((u) => u <= 0)!;
    steps.push(
      step(
        r`Descarta $u = ${bad}$: $${bLab}^{x}$ es siempre positivo, así que nunca puede valer $${bad}$.`,
        r`${bLab}^{x} = ${valid[0]}`,
      ),
    );
  } else {
    steps.push(step(r`Regresa a $x$: ambas soluciones son positivas, así que sirven las dos.`, r`${bLab}^{x} = ${valid[0]} \quad \text{o} \quad ${bLab}^{x} = ${valid[1]}`));
  }
  if (isE) {
    steps.push(step(r`Toma $\ln$ en cada ecuación, porque $\ln\left(e^{x}\right) = x$.`, `${valid.map((u, i) => `x = ${xsTex[i]}`).join(r`, \qquad `)}`));
  } else if (valid.every((u) => intPowerOf(u, b) !== null)) {
    steps.push(
      step(
        r`Escribe cada valor como potencia de $${b}$ e iguala exponentes.`,
        valid
          .map((u) => {
            const k = intPowerOf(u, b)!;
            return k === 1 ? r`${b}^{x} = ${b} \Rightarrow x = 1` : r`${u} = ${b}^{${k}} \Rightarrow x = ${k}`;
          })
          .join(r`, \qquad `),
      ),
    );
  } else {
    steps.push(
      step(
        r`Los valores no son potencias enteras de $${b}$: toma $\ln$ y despeja $x$.`,
        valid.map((u) => r`x = \frac{\ln ${u}}{\ln ${b}}`).join(r`, \qquad `),
      ),
    );
  }

  return {
    variant: 'tipo-cuadratico',
    statement: r`Resuelve $${eqTex}$. Escribe todas las soluciones reales${hasLn ? r` (déjalas en forma exacta con $\ln$)` : ''}.`,
    answer: ans.set(xs, { label: 'x' }),
    oracle: { kind: 'roots', lhs: eqEx, rhs: '0', var: 'x' },
    seconds: level === 1 ? 110 : 160,
    hints: [
      r`Reconoce que $${bLab}^{2x} = \left(${bLab}^{x}\right)^{2}$ y sustituye $u = ${bLab}^{x}$.`,
      r`Resuelve la cuadrática en $u$. Recuerda que $${bLab}^{x} > 0$ para todo $x$, así que descarta valores de $u$ que no sean positivos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/ecuaciones-exponenciales',

  lesson: {
    intro: r`En una **ecuación exponencial** la incógnita está en el exponente, como en $2^{x} = 8$. Hay tres estrategias: **igualar las bases** cuando ambos lados se pueden escribir como potencias del mismo número, **tomar logaritmos** cuando no se puede, y **sustituir** $u = b^{x}$ cuando la ecuación tiene forma cuadrática. Cada una usa que la exponencial es inyectiva y que el logaritmo deshace al exponente.`,

    visual: {
      text: r`Resolver una ecuación exponencial es buscar dónde se cruzan dos gráficas. En la primera figura, la curva \azul{azul} $y = 2^{x}$ corta a la recta \rojo{roja} $y = 8$ en $x = 3$: como $8 = 2^{3}$, basta **igualar bases**. En la segunda, la curva \azul{azul} $y = 3^{x}$ corta a $y = 20$, pero $20$ no es potencia entera de $3$: el cruce cae entre $2$ y $3$, y se encuentra **tomando logaritmos**:

$$3^{x} = 20 \quad\Longrightarrow\quad x = \frac{\ln \rojo{20}}{\ln \azul{3}} \approx 2.727$$

La tabla de la tercera figura resume cuándo usar cada método.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-2, 16],
            fns: [{ expr: '2^x', color: 'azul', label: r`y = 2^{x}` }],
            hlines: [{ at: 8, color: 'rojo', label: r`y = 8` }],
            vlines: [{ at: 3, color: 'gris', dashed: true }],
            points: [{ x: 3, y: 8, color: 'morado', label: r`(3,\,8)` }],
            alt: `Curva azul de dos a la equis creciente y una recta horizontal roja en y igual a ocho. Se cruzan en el punto tres coma ocho, marcado en morado.`,
          }),
          caption: r`La solución de $2^{x} = 8$ es la coordenada $x$ del cruce: $x = 3$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-5, 40],
            fns: [{ expr: '3^x', color: 'azul', label: r`y = 3^{x}` }],
            hlines: [{ at: 20, color: 'rojo', label: r`y = 20` }],
            vlines: [{ at: Math.log(20) / Math.log(3), color: 'gris', dashed: true }],
            points: [{ x: Math.log(20) / Math.log(3), y: 20, color: 'morado', label: r`x \approx 2.727` }],
            alt: `Curva azul de tres a la equis y recta horizontal roja en y igual a veinte. Se cruzan en un punto cuya coordenada x es aproximadamente dos coma setecientos veintisiete.`,
          }),
          caption: r`El cruce de $3^{x} = 20$ no cae en un entero: $x = \frac{\ln 20}{\ln 3} \approx 2.727$.`,
        },
        {
          figure: table({
            headers: [r`Situación`, r`Método`, r`Ejemplo`],
            rows: [
              [r`Ambos lados son potencias de una misma base`, r`Igualar bases y exponentes`, r`$4^{x} = 32$`],
              [r`Los lados no se pueden escribir con la misma base`, r`Tomar $\ln$ y bajar el exponente`, r`$3^{x} = 20$`],
              [r`Aparece $b^{2x}$ y $b^{x}$ juntas`, r`Sustituir $u = b^{x}$`, r`$2^{2x} - 6\cdot 2^{x} + 8 = 0$`],
            ],
            alt: `Tabla con tres situaciones, el método que corresponde a cada una y un ejemplo.`,
          }),
          caption: r`Primero decide el método según la forma de la ecuación.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación exponencial es una ecuación donde la incógnita vive en el exponente. Por ejemplo, dos elevado a equis es igual a ocho. Hay tres caminos. ' +
        'El primero: igualar bases. Si los dos lados se pueden escribir como potencias del mismo número, como ocho es dos al cubo, entonces los exponentes tienen que ser iguales, y resuelves una ecuación sencilla. ' +
        'El segundo: cuando no se puede, como en tres elevado a equis igual a veinte, usas logaritmos. Aplicas logaritmo natural a los dos lados, el exponente baja como un factor, y despejas: equis es logaritmo natural de veinte entre logaritmo natural de tres. ' +
        'El tercero: si ves la misma exponencial al cuadrado y a la primera potencia, cambias esa exponencial por una letra nueva, resuelves la cuadrática, y regresas. ' +
        'Un detalle importante: una exponencial nunca es negativa ni cero, así que si te sale ese valor, lo descartas.',
      mnemonic: 'Mismas bases, igualo exponentes; bases distintas, logaritmo a los dos lados.',
      selfTalk: '¿Cómo decides, al ver una ecuación exponencial, si conviene igualar bases, tomar logaritmos o hacer una sustitución? Explícalo con un ejemplo de cada una.',
    },

    reading: {
      text: r`**Idea central.** Si $b > 0$ y $b \neq 1$, la función $b^{x}$ es inyectiva y su inversa es $\log_b$. De ahí salen las dos reglas básicas:

$$b^{u} = b^{v} \iff u = v \qquad\qquad b^{x} = c \iff x = \log_b c = \frac{\ln c}{\ln b}\quad (c > 0).$$

**Procedimiento.**

1. **Aísla** la expresión exponencial (suma o resta términos, divide entre el coeficiente).
2. Si ambos lados se escriben como potencias de la misma base, usa $(a^{m})^{k} = a^{mk}$ e **iguala los exponentes**; resuelve la ecuación resultante.
3. Si no, **toma el logaritmo** (natural o común) de ambos lados, baja los exponentes con $\ln\left(b^{u}\right) = u\ln b$ y despeja la incógnita.
4. Si aparecen $b^{2x}$ y $b^{x}$, **sustituye** $u = b^{x}$, resuelve la cuadrática y regresa con $b^{x} = u$.

**Notas.**

- Como $b^{x} > 0$ siempre, $b^{x} = c$ no tiene solución si $c \leq 0$: descarta los valores $u \leq 0$ de la sustitución.
- Con base $e$: $e^{u} = c \iff u = \ln c$.
- Solo se puede tomar logaritmo de un lado positivo, y de una expresión completa: $\ln(a + b) \neq \ln a + \ln b$.`,
      terms: [
        { term: 'Ecuación exponencial', def: r`Ecuación en la que la incógnita aparece en un exponente.` },
        { term: 'Inyectividad', def: r`Propiedad de $b^{x}$: si $b^{u} = b^{v}$ entonces $u = v$ (para $b > 0$, $b \neq 1$).` },
        { term: 'Sustitución $u = b^{x}$', def: r`Cambio de variable que convierte $b^{2x} + B\,b^{x} + C = 0$ en una cuadrática en $u$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$ (la base) y el deslizador $c$ (el número al que debe igualarse $b^{x}$). El punto \morado{morado} marca la solución de $b^{x} = c$. Haz esto: 1) con $b = 2$ lleva $c$ a $8$ y a $16$ y anota la solución; ¿por qué son enteros? 2) con $b = 2$ pon $c = 10$ y **predice** entre qué dos enteros queda $x$; compruébalo; 3) deja $c$ fija y aumenta $b$: ¿la solución crece o disminuye? 4) compara la lectura de $x$ con $\ln c \div \ln b$.`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: 2, max: 5, step: 0.5, value: 2 },
          { name: 'c', label: 'c', min: 1, max: 30, step: 1, value: 8 },
        ],
        graph: graph({
          x: [-1, 6],
          y: [-2, 32],
          fns: [{ expr: 'b^x', color: 'azul' }],
          hlines: [{ at: 'c', color: 'rojo' }],
          vlines: [{ at: 'ln(c)/ln(b)', color: 'gris', dashed: true }],
          points: [{ x: 'ln(c)/ln(b)', y: 'c', color: 'morado' }],
          alt: `Curva azul de b elevado a x, recta horizontal roja a la altura c y un punto morado donde se cruzan; su coordenada x es la solución de la ecuación.`,
        }),
        readouts: [
          { label: r`Solución $x = \ln c \div \ln b$`, expr: 'ln(c)/ln(b)', decimals: 3 },
          { label: r`Comprobación $b^{x}$`, expr: 'b^(ln(c)/ln(b))', decimals: 3 },
        ],
        prompt: r`La curva \azul{azul} es $b^{x}$ y la recta \rojo{roja} es $y = c$. Observa que la lectura de comprobación siempre vuelve a dar $c$.`,
      },
    },

    formulas: [
      r`b^{u} = b^{v} \iff u = v \quad (b > 0,\ b \neq 1)`,
      r`b^{x} = c \iff x = \frac{\ln c}{\ln b} \quad (c > 0)`,
      r`e^{u} = c \iff u = \ln c \quad (c > 0)`,
      r`\ln\left(b^{u}\right) = u\,\ln b`,
    ],

    mistakes: [
      {
        wrong: r`$2^{x} = 10 \Rightarrow x = \dfrac{10}{2} = 5$`,
        right: r`$2^{x} = 10 \Rightarrow x = \dfrac{\ln 10}{\ln 2} \approx 3.32$`,
        why: r`La base no multiplica a $x$: está *elevada* a $x$, así que no se deshace dividiendo. Se deshace con un logaritmo. Comprueba: $2^{5} = 32 \neq 10$.`,
      },
      {
        wrong: r`$2^{x} + 1 = 9 \Rightarrow x\ln 2 + \ln 1 = \ln 9$`,
        right: r`$2^{x} + 1 = 9 \Rightarrow 2^{x} = 8 \Rightarrow x = 3$`,
        why: r`$\ln(a + b) \neq \ln a + \ln b$. Primero **aísla** la exponencial (resta $1$) y solo entonces toma el logaritmo.`,
      },
      {
        wrong: r`$2^{x} = -4 \Rightarrow x = \dfrac{\ln(-4)}{\ln 2}$`,
        right: r`$2^{x} = -4$ no tiene solución real`,
        why: r`Una exponencial con base positiva siempre es positiva, y $\ln$ no está definido para números negativos. En una sustitución $u = b^{x}$ descarta los valores $u \leq 0$.`,
      },
    ],

    realWorld: r`Las preguntas «¿en cuánto tiempo se duplica una población?» o «¿cuándo alcanzará mi inversión cierta cantidad?» se reducen a una ecuación exponencial: el tiempo que buscas está en el exponente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tomar-logaritmos':
        return tomarLogaritmos(rng, level);
      case 'con-e':
        return conE(rng, level);
      case 'tipo-cuadratico':
        return tipoCuadratico(rng, level);
      default:
        return igualarBases(rng, level);
    }
  },
});
