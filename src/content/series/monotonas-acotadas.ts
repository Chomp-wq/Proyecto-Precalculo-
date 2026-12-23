/**
 * Sucesiones monótonas y acotadas: decidir si una sucesión es monótona y acotada, hallar sus cotas
 * y aplicar el teorema de la sucesión monótona (incluido el límite de sucesiones recursivas).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['monotonia', 'cotas', 'limite-recursivo', 'teorema'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Factor `(cn + d)` entre paréntesis (sin ellos si es solo `n`). */
const par = (c: number, d: number): string => (c === 1 && d === 0 ? 'n' : `(${Poly.of(c, d).toLatex('n')})`);

/** Base de una potencia en LaTeX. */
const base = (f: Frac): string => (f.isInt() && f.sign() > 0 ? `${f.n}` : f.isInt() ? fmt.paren(f) : r`\left(${fmt.num(f)}\right)`);

/** Coeficiente delante de una potencia: `-`, `` o `3 \cdot `. */
const lead = (c: number): string => (c === 1 ? '' : c === -1 ? '-' : `${c} \\cdot `);

/** `\frac{n}{d}` con su valor reducido; sin barra si el denominador es 1 y sin repetir si ya está reducida. */
function quo(n: number, d: number): string {
  if (d === 1) return `${n}`;
  const q = F(n, d);
  return q.n === n && q.d === d && n > 0 ? r`\frac{${n}}{${d}}` : r`\frac{${n}}{${d}} = ${fmt.num(q)}`;
}

/** Tres tipos de clasificación posibles de monotonía. */
const MONO = [r`Creciente`, r`Decreciente`, r`No es monótona`, r`Constante`];

/** Genera (a, b, c, d) para a_n = (an + b)/(cn + d) con ad ≠ bc y denominador positivo. */
function ratio(rng: Rng, level: Level): { a: number; b: number; c: number; d: number } {
  for (let i = 0; i < 100; i++) {
    const c = level === 1 ? 1 : rng.int(1, 3);
    const d = level === 1 ? rng.int(1, 3) : rng.int(0, 4);
    const a = rng.intNZ(-5, 5);
    const b = rng.int(-5, 5);
    if (a * d === b * c) continue;
    if (gcd(gcd(Math.abs(a), Math.abs(b)), gcd(c, d)) > 1) continue;
    return { a, b, c, d };
  }
  return { a: 2, b: 1, c: 1, d: 2 };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ¿creciente, decreciente o ninguna?                              */
/* -------------------------------------------------------------------------- */

function monoRacional(rng: Rng, level: Level): Problem {
  const { a, b, c, d } = ratio(rng, level);
  const k = a * d - b * c;
  const inc = k > 0;
  const den1 = Poly.of(c, c + d);
  const den0 = Poly.of(c, d);
  return {
    variant: 'monotonia',
    statement: r`¿Cómo es la sucesión $a_n = \dfrac{${Poly.of(a, b).toLatex('n')}}{${den0.toLatex('n')}}$ (con $n \ge 1$)?`,
    answer: ans.choice(MONO, inc ? 0 : 1),
    seconds: 100,
    hints: [
      r`Calcula $a_{n+1} - a_n$: sustituye $n$ por $n + 1$ y resta con denominador común.`,
      r`Los denominadores son positivos para $n \ge 1$, así que el signo de la diferencia es el del numerador.`,
    ],
    solution: [
      step(
        r`Para ver si sube o baja, compara cada término con el siguiente: escribe $a_{n+1}$ sustituyendo $n$ por $n + 1$.`,
        r`a_{n+1} = \frac{${Poly.of(a, a + b).toLatex('n')}}{${den1.toLatex('n')}}`,
      ),
      step(
        r`Resta $a_{n+1} - a_n$ con denominador común. En el numerador los términos con $n$ y $n^{2}$ se cancelan y solo queda $ad - bc$.`,
        r`a_{n+1} - a_n = \frac{${a} \cdot ${fmt.paren(d)} - ${fmt.paren(b)} \cdot ${c}}{${par(c, c + d)}${par(c, d)}} = \frac{${k}}{${par(c, c + d)}${par(c, d)}}`,
        { prompt: r`¿Cuánto vale el numerador $${a} \cdot ${fmt.paren(d)} - ${fmt.paren(b)} \cdot ${c}$?`, answer: ans.num(k) },
      ),
      step(
        r`Para $n \ge 1$ los dos factores del denominador son positivos, así que el signo de $a_{n+1} - a_n$ es el de $${k}$, que es ${inc ? 'positivo' : 'negativo'}.`,
        inc ? r`a_{n+1} - a_n > 0` : r`a_{n+1} - a_n < 0`,
      ),
      step(inc ? r`Cada término es mayor que el anterior: la sucesión es **creciente**.` : r`Cada término es menor que el anterior: la sucesión es **decreciente**.`),
    ],
  };
}

function monoNoMonotona(rng: Rng): Problem {
  // a_n = n/(n² + k).  k = 1: decreciente.  k ≥ 3 (y no de la forma m(m+1)): sube y luego baja.
  const ks = [1, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14, 15];
  const k = rng.pick(ks);
  const aN = (n: number): Frac => F(n, n * n + k);
  let n0 = 1;
  while (n0 * (n0 + 1) <= k) n0++;
  const diff = `\\frac{${k} - n(n + 1)}{\\left((n + 1)^{2} + ${k}\\right)\\left(n^{2} + ${k}\\right)}`;
  const common = step(
    r`Compara $a_{n+1}$ con $a_n$: resta con denominador común y desarrolla el numerador $(n + 1)(n^{2} + ${k}) - n\left((n + 1)^{2} + ${k}\right)$.`,
    r`a_{n+1} - a_n = ${diff}`,
  );
  const base1: Pick<Problem, 'variant' | 'statement' | 'seconds' | 'hints'> = {
    variant: 'monotonia',
    statement: r`¿Cómo es la sucesión $a_n = \dfrac{n}{n^{2} + ${k}}$ (con $n \ge 1$)?`,
    seconds: 150,
    hints: [
      r`Calcula $a_{n+1} - a_n$ y estudia el signo del numerador $${k} - n(n + 1)$ para distintos valores de $n$.`,
      r`Si el signo del numerador cambia al aumentar $n$, la sucesión no es monótona. Prueba con $n = 1$ y con un $n$ más grande.`,
    ],
  };
  if (k === 1) {
    return {
      ...base1,
      answer: ans.choice(MONO, 1),
      solution: [
        common,
        step(
          r`El denominador es positivo. En el numerador, $n(n + 1) \ge 2$ para todo $n \ge 1$, así que $1 - n(n + 1) \le -1 < 0$.`,
          r`a_{n+1} - a_n < 0 \quad \text{para todo } n \ge 1`,
          { prompt: r`¿Cuánto vale el numerador $1 - n(n + 1)$ cuando $n = 1$?`, answer: ans.num(-1) },
        ),
        step(r`Cada término es menor que el anterior: la sucesión es **decreciente**.`),
      ],
    };
  }
  return {
    ...base1,
    answer: ans.choice(MONO, 2),
    solution: [
      common,
      step(
        r`Para $n = 1$ el numerador es $${k} - 1 \cdot 2 = ${k - 2}$, positivo: $a_{2} > a_{1}$. Comprueba con los términos.`,
        r`a_{1} = ${fmt.num(aN(1))} < a_{2} = ${fmt.num(aN(2))}`,
        { prompt: r`¿Cuánto vale el numerador $${k} - 1 \cdot 2$?`, answer: ans.num(k - 2) },
      ),
      step(
        r`Pero cuando $n$ crece, $n(n + 1)$ supera a $${k}$ y el numerador se vuelve negativo. Con $n = ${n0}$ el numerador es $${k} - ${n0 * (n0 + 1)} = ${k - n0 * (n0 + 1)}$: ahora $a_{${n0 + 1}} < a_{${n0}}$.`,
        r`a_{${n0}} = ${fmt.num(aN(n0))} > a_{${n0 + 1}} = ${fmt.num(aN(n0 + 1))}`,
      ),
      step(r`La sucesión primero sube y después baja: **no es monótona** (ni creciente ni decreciente).`),
    ],
  };
}

function monoGeometrica(rng: Rng, level: Level): Problem {
  const pool = level === 2 ? [F(1, 2), F(1, 3), F(2, 3), F(2), F(3), F(3, 2)] : [F(-1, 2), F(-2), F(-3, 2), F(-2, 3), F(1, 2), F(2), F(3, 4), F(5, 4)];
  const rr = rng.pick(pool);
  const cf = rng.pick([1, 2, 3, -1, -2, -3]);
  const dr = rr.sub(1);
  let idx: number;
  if (rr.sign() < 0) idx = 2;
  else if ((rr.cmp(1) > 0) === cf > 0) idx = 0;
  else idx = 1;
  const grows = rr.cmp(1) > 0;
  return {
    variant: 'monotonia',
    statement: r`¿Cómo es la sucesión $a_n = ${lead(cf)}${base(rr)}^{n}$ (con $n \ge 1$)?`,
    answer: ans.choice(MONO, idx),
    seconds: 70,
    hints: [
      r`Calcula $a_{n+1} - a_n$ y saca factor común $${lead(cf)}${base(rr)}^{n}$.`,
      rr.sign() < 0 ? r`Con razón negativa, los términos cambian de signo en cada paso.` : r`Con razón positiva, la potencia $r^{n}$ siempre es positiva: el signo lo deciden $c$ y $r - 1$.`,
    ],
    solution: [
      step(
        r`Resta dos términos consecutivos y saca factor común $r^{n}$ (aquí $r = ${fmt.num(rr)}$).`,
        r`a_{n+1} - a_n = ${lead(cf)}${base(rr)}^{n}\left(${fmt.num(rr)} - 1\right) = ${lead(cf)}${base(rr)}^{n} \cdot ${fmt.paren(dr)}`,
        { prompt: r`¿Cuánto vale $r - 1$?`, answer: ans.frac(dr) },
      ),
      rr.sign() < 0
        ? step(
            r`Como $r < 0$, la potencia $r^{n}$ alterna de signo, y con ella la diferencia $a_{n+1} - a_n$: unas veces es positiva y otras negativa. Los términos mismos alternan de signo, así que suben y bajan.`,
            r`a_1 = ${fmt.num(rr.mul(cf))},\quad a_2 = ${fmt.num(rr.mul(rr).mul(cf))},\quad a_3 = ${fmt.num(rr.mul(rr).mul(rr).mul(cf))}`,
          )
        : step(
            r`Como $r > 0$, $r^{n} > 0$. El signo de la diferencia es el de $${cf}$ por el de $r - 1$, que es ${dr.sign() > 0 ? 'positivo' : 'negativo'} (la razón ${grows ? 'es mayor que $1$' : 'está entre $0$ y $1$'}).`,
            idx === 0 ? r`a_{n+1} - a_n > 0` : r`a_{n+1} - a_n < 0`,
          ),
      step(
        idx === 2
          ? r`La sucesión **no es monótona**.`
          : idx === 0
            ? r`La sucesión es **creciente**.`
            : r`La sucesión es **decreciente**.`,
      ),
    ],
  };
}

function monotonia(rng: Rng, level: Level): Problem {
  if (level === 1) return monoRacional(rng, level);
  if (level === 2) return rng.pick([monoRacional, monoGeometrica, monoNoMonotona])(rng, level);
  return rng.pick([monoNoMonotona, monoGeometrica, monoRacional, monoNoMonotona])(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cotas (ínfimo y supremo)                                       */
/* -------------------------------------------------------------------------- */

function cotas(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return cotasGeometrica(rng);
  const { a, b, c, d } = ratio(rng, level);
  const k = a * d - b * c;
  const inc = k > 0;
  const a1 = F(a + b, c + d);
  const lim = F(a, c);
  const lo = inc ? a1 : lim;
  const hi = inc ? lim : a1;
  const f = `(${a}*n + ${b})/(${c}*n + ${d})`;
  const oLimit = (part: number): Oracle => ({ kind: 'limit', f, var: 'n', at: 'inf', part });
  const oFirst = (part: number): Oracle => ({ kind: 'value', expr: `(${a + b})/(${c + d})`, part });
  const den1 = Poly.of(c, c + d);
  return {
    variant: 'cotas',
    statement: r`Para la sucesión $a_n = \dfrac{${Poly.of(a, b).toLatex('n')}}{${Poly.of(c, d).toLatex('n')}}$ (con $n \ge 1$), halla la **mayor cota inferior** y la **menor cota superior** de sus términos. Escribe cada una como entero o fracción simplificada.`,
    answer: ans.multi([
      [r`Mayor cota inferior`, ans.frac(lo)],
      [r`Menor cota superior`, ans.frac(hi)],
    ]),
    oracle: inc ? [oFirst(0), oLimit(1)] : [oLimit(0), oFirst(1)],
    seconds: 150,
    hints: [
      r`Primero decide si la sucesión crece o decrece, con el signo de $a_{n+1} - a_n$. Después, el primer término es una cota por un lado y el límite lo es por el otro.`,
      r`El límite de un cociente de polinomios del mismo grado es el cociente de los coeficientes principales.`,
    ],
    solution: [
      step(
        r`Decide si es creciente o decreciente. Al restar $a_{n+1} - a_n$ el numerador queda $ad - bc$ y el denominador es positivo.`,
        r`a_{n+1} - a_n = \frac{${a} \cdot ${fmt.paren(d)} - ${fmt.paren(b)} \cdot ${c}}{${par(c, c + d)}${par(c, d)}} = \frac{${k}}{${par(c, c + d)}${par(c, d)}}`,
        { prompt: r`Al restar $a_{n+1} - a_n$ con denominador $${par(c, c + d)}${par(c, d)}$, ¿qué número queda en el numerador?`, answer: ans.num(k) },
      ),
      step(
        inc
          ? r`La diferencia es positiva: la sucesión es **creciente**. Entonces el primer término es el menor de todos.`
          : r`La diferencia es negativa: la sucesión es **decreciente**. Entonces el primer término es el mayor de todos.`,
        r`a_1 = ${quo(a + b, c + d)}`,
        { prompt: r`¿Cuánto vale $a_1$?`, answer: ans.frac(a1) },
      ),
      step(
        r`Los términos se acercan a su límite, que es el cociente de los coeficientes principales (divide entre $n$).`,
        r`\lim_{n \to \infty} a_n = ${quo(a, c)}`,
      ),
      step(
        inc
          ? r`Como la sucesión crece hacia $${fmt.num(lim)}$ sin alcanzarlo, todos los términos son menores que $${fmt.num(lim)}$ y esa es la menor cota superior. La mayor cota inferior es el primer término, $${fmt.num(a1)}$.`
          : r`Como la sucesión decrece hacia $${fmt.num(lim)}$ sin alcanzarlo, todos los términos son mayores que $${fmt.num(lim)}$ y esa es la mayor cota inferior. La menor cota superior es el primer término, $${fmt.num(a1)}$.`,
        r`${fmt.num(lo)} \le a_n \le ${fmt.num(hi)}`,
      ),
    ],
  };
}

function cotasGeometrica(rng: Rng): Problem {
  const rr = rng.pick([F(1, 2), F(1, 3), F(2, 3), F(3, 4), F(1, 4)]);
  const cf = rng.pick([2, 3, 4, 5, 6, -2, -3, -4, -5, -6]);
  const a1 = rr.mul(cf);
  const pos = cf > 0;
  const lo = pos ? F(0) : a1;
  const hi = pos ? a1 : F(0);
  const f = `(${cf})*(${rr.toExpr()})^n`;
  const oLimit = (part: number): Oracle => ({ kind: 'limit', f, var: 'n', at: 'inf', part });
  const oFirst = (part: number): Oracle => ({ kind: 'value', expr: `(${cf})*(${rr.toExpr()})`, part });
  return {
    variant: 'cotas',
    statement: r`Para la sucesión $a_n = ${cf} \cdot ${base(rr)}^{n}$ (con $n \ge 1$), halla la **mayor cota inferior** y la **menor cota superior** de sus términos. Escribe cada una como entero o fracción simplificada.`,
    answer: ans.multi([
      [r`Mayor cota inferior`, ans.frac(lo)],
      [r`Menor cota superior`, ans.frac(hi)],
    ]),
    oracle: pos ? [oLimit(0), oFirst(1)] : [oFirst(0), oLimit(1)],
    seconds: 120,
    hints: [
      r`Como $0 < r < 1$, las potencias $r^{n}$ se hacen cada vez más pequeñas. El signo de $${cf}$ decide si la sucesión baja o sube.`,
      r`Una cota es el primer término; la otra es el límite.`,
    ],
    solution: [
      step(
        r`La razón es $r = ${fmt.num(rr)}$, entre $0$ y $1$, así que $r^{n}$ decrece hacia $0$. Como el factor $${cf}$ es ${pos ? 'positivo' : 'negativo'}, la sucesión es ${pos ? '**decreciente**' : '**creciente**'}.`,
        r`a_{n+1} - a_n = ${cf} \cdot ${base(rr)}^{n}\left(${fmt.num(rr)} - 1\right) ${pos ? '<' : '>'} 0`,
      ),
      step(
        r`El primer término es ${pos ? 'el mayor' : 'el menor'} de todos.`,
        r`a_1 = ${cf} \cdot ${base(rr)} = ${fmt.num(a1)}`,
        { prompt: r`¿Cuánto vale $a_1$?`, answer: ans.frac(a1) },
      ),
      step(r`Como $r^{n} \to 0$, los términos se acercan a $0$ sin alcanzarlo.`, r`\lim_{n \to \infty} a_n = 0`),
      step(
        pos
          ? r`Todos los términos son positivos y menores o iguales que $a_1$: la mayor cota inferior es $0$ y la menor cota superior es $a_1$.`
          : r`Todos los términos son negativos y mayores o iguales que $a_1$: la mayor cota inferior es $a_1$ y la menor cota superior es $0$.`,
        r`${fmt.num(lo)} \le a_n \le ${fmt.num(hi)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: límite de una sucesión recursiva (teorema monótona + acotada)   */
/* -------------------------------------------------------------------------- */

function recLineal(rng: Rng, level: Level): Problem {
  const pairs: [number, number][] = level === 1 ? [[1, 2], [1, 2], [1, 3]] : [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]];
  const [u, v] = rng.pick(pairs);
  const s = rng.int(1, 6);
  const m = F(u, v);
  const L = F(s).div(F(1).sub(m));
  let a1 = 0;
  for (let i = 0; i < 50; i++) {
    a1 = level === 1 ? rng.int(-3, 2) : rng.int(-4, 12);
    if (!F(a1).equals(L) && !(level === 1 && F(a1).cmp(L) >= 0)) break;
  }
  const below = F(a1).cmp(L) < 0;
  const oneMinus = F(1).sub(m);
  return {
    variant: 'limite-recursivo',
    statement: r`La sucesión definida por $a_1 = ${a1}$ y $a_{n+1} = ${fmt.frac(u, v)}\,a_n + ${s}$ es monótona y acotada, así que converge. Halla su límite. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(L),
    oracle: { kind: 'roots', lhs: `(${u}/${v})*L + ${s}`, rhs: 'L', var: 'L' },
    seconds: 100,
    hints: [
      r`Si $a_n \to L$, entonces también $a_{n+1} \to L$. Sustituye $L$ en lugar de $a_n$ y de $a_{n+1}$ en la fórmula de recurrencia.`,
      r`Queda una ecuación lineal en $L$: agrupa los términos con $L$ de un lado y despeja.`,
    ],
    solution: [
      step(
        r`Como la sucesión converge a un número $L$, tanto $a_n$ como $a_{n+1}$ tienden a $L$. Pasa al límite en la recurrencia.`,
        r`L = ${fmt.frac(u, v)}\,L + ${s}`,
      ),
      step(
        r`Agrupa los términos con $L$ y factoriza.`,
        r`L\left(1 - ${fmt.frac(u, v)}\right) = ${s}`,
        { prompt: r`¿Cuánto vale $1 - ${fmt.frac(u, v)}$?`, answer: ans.frac(oneMinus) },
      ),
      step(r`Despeja $L$: dividir entre $${fmt.num(oneMinus)}$ equivale a multiplicar por su inverso, $${fmt.num(oneMinus.inv())}$.`, r`L = ${s} \cdot ${fmt.paren(oneMinus.inv())} = ${fmt.num(L)}`),
      step(
        r`Comprobación: como $a_{n+1} - L = ${fmt.frac(u, v)}\,(a_n - L)$, la distancia a $L$ se reduce por el factor $${fmt.frac(u, v)}$ sin cambiar de signo. Con $a_1 = ${a1}$, que está ${below ? 'por debajo' : 'por encima'} de $${fmt.num(L)}$, la sucesión es ${below ? 'creciente y acotada superiormente' : 'decreciente y acotada inferiormente'} por $${fmt.num(L)}$, y converge a él.`,
      ),
    ],
  };
}

function recRaiz(rng: Rng, level: Level): Problem {
  const L0 = rng.int(2, 5);
  const k = L0 * L0 - L0;
  const decreasing = level === 3;
  const a1 = decreasing ? rng.int(L0 + 1, L0 + 4) : rng.int(1, L0 - 1);
  const other = 1 - L0;
  return {
    variant: 'limite-recursivo',
    statement: r`La sucesión definida por $a_1 = ${a1}$ y $a_{n+1} = \sqrt{${k} + a_n}$ es monótona y acotada, así que converge. Halla su límite.`,
    answer: ans.num(L0),
    oracle: { kind: 'roots', lhs: `sqrt(${k} + L)`, rhs: 'L', var: 'L' },
    seconds: 130,
    hints: [
      r`Si $a_n \to L$, entonces $a_{n+1} \to L$ y, como la raíz es continua, $L = \sqrt{${k} + L}$.`,
      r`Eleva al cuadrado, pasa todo a un lado y resuelve la ecuación cuadrática. Descarta la solución que no puede ser el límite (los términos son positivos).`,
    ],
    solution: [
      step(
        r`Como converge a $L$, pasa al límite en la recurrencia (la raíz cuadrada es continua).`,
        r`L = \sqrt{${k} + L}`,
      ),
      step(
        r`Eleva al cuadrado y pasa todo a un lado para tener una ecuación cuadrática.`,
        r`L^{2} - L - ${k} = 0 \quad\Longrightarrow\quad (L - ${L0})(L + ${L0 - 1}) = 0`,
        { prompt: r`Resuelve $L^{2} - L - ${k} = 0$.`, answer: ans.set([L0, other], { label: 'L' }) },
      ),
      step(
        r`Las soluciones son $L = ${L0}$ y $L = ${other}$. Todos los términos son positivos (son raíces), así que el límite no puede ser $${other}$.`,
        r`L = ${L0}`,
      ),
      step(
        decreasing
          ? r`Comprobación: con $a_1 = ${a1} > ${L0}$ la sucesión es decreciente y está acotada inferiormente por $${L0}$ (si $a_n > ${L0}$, entonces $a_{n+1} = \sqrt{${k} + a_n} > \sqrt{${k} + ${L0}} = ${L0}$). Por el teorema de la sucesión monótona converge, y su límite es $${L0}$.`
          : r`Comprobación: con $a_1 = ${a1} < ${L0}$ la sucesión es creciente y está acotada superiormente por $${L0}$ (si $a_n < ${L0}$, entonces $a_{n+1} = \sqrt{${k} + a_n} < \sqrt{${k} + ${L0}} = ${L0}$). Por el teorema de la sucesión monótona converge, y su límite es $${L0}$.`,
      ),
    ],
  };
}

function recHeron(rng: Rng): Problem {
  const k = rng.pick([2, 3, 5, 6, 7, 10]);
  const a1 = Math.ceil(Math.sqrt(k)) + rng.int(0, 2);
  return {
    variant: 'limite-recursivo',
    statement: r`La sucesión definida por $a_1 = ${a1}$ y $a_{n+1} = \dfrac{1}{2}\left(a_n + \dfrac{${k}}{a_n}\right)$ es decreciente y está acotada inferiormente por $0$, así que converge. Halla su límite (valor exacto).`,
    answer: ans.exact(`sqrt(${k})`),
    oracle: { kind: 'roots', lhs: `(L + ${k}/L)/2`, rhs: 'L', var: 'L' },
    seconds: 150,
    hints: [
      r`Si $a_n \to L$, entonces $a_{n+1} \to L$ también. Sustituye $L$ en los dos lados de la recurrencia (con $L \neq 0$).`,
      r`Multiplica por $2L$ para quitar denominadores y despeja $L^{2}$.`,
    ],
    solution: [
      step(r`Pasa al límite en la recurrencia: tanto $a_n$ como $a_{n+1}$ tienden a $L$.`, r`L = \frac{1}{2}\left(L + \frac{${k}}{L}\right)`),
      step(
        r`Multiplica ambos lados por $2L$ (el límite no es $0$: todos los términos son mayores que $\sqrt{${k}}$, como muestra la desigualdad entre la media aritmética y la geométrica) y simplifica.`,
        r`2L^{2} = L^{2} + ${k} \quad\Longrightarrow\quad L^{2} = ${k}`,
        { prompt: r`¿Cuánto vale $L^{2}$?`, answer: ans.num(k) },
      ),
      step(
        r`Como los términos son positivos, el límite es la raíz positiva.`,
        r`L = \sqrt{${k}}`,
      ),
      step(
        r`Esta sucesión es el método de Newton para aproximar $\sqrt{${k}}$: con $a_1 = ${a1}$ los términos bajan hacia $\sqrt{${k}} \approx ${Math.sqrt(k).toFixed(3)}$ sin pasarse.`,
      ),
    ],
  };
}

function limiteRecursivo(rng: Rng, level: Level): Problem {
  if (level === 1) return recLineal(rng, level);
  if (level === 2) return rng.pick([recLineal, recRaiz])(rng, level);
  return rng.pick([recRaiz, recHeron, recLineal])(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: qué dice el teorema                                            */
/* -------------------------------------------------------------------------- */

const TEO_OPTS = [
  r`Converge: es monótona y está acotada`,
  r`Diverge: es monótona y no está acotada`,
  r`El teorema no se aplica a toda la sucesión: no es monótona`,
  r`Converge: está acotada`,
];

function teorema(rng: Rng, level: Level): Problem {
  type Case = { tex: string; idx: number; steps: SolutionStep[] };
  const makers: (() => Case)[] = [
    // converge: k/(n + d)
    () => {
      const k = rng.intNZ(-6, 6, [1, -1]);
      const d = rng.int(0, 4);
      const pos = k > 0;
      const a1 = F(k, 1 + d);
      return {
        tex: r`\dfrac{${k}}{${Poly.of(1, d).toLatex('n')}}`,
        idx: 0,
        steps: [
          step(
            r`**¿Monótona?** El denominador crece con $n$, así que $\frac{${k}}{n + ${d}}$ ${pos ? 'se hace cada vez más pequeña (decreciente)' : 'sube hacia $0$ (creciente), porque el numerador es negativo'}.`,
            r`a_1 = ${fmt.num(a1)}`,
            { prompt: r`¿Cuánto vale $a_1$?`, answer: ans.frac(a1) },
          ),
          step(
            r`**¿Acotada?** ${pos ? `Es positiva y no supera $a_1$: $0 < a_n \\le ${fmt.num(a1)}$.` : `Es negativa y no baja de $a_1$: $${fmt.num(a1)} \\le a_n < 0$.`}`,
          ),
          step(r`Es monótona y acotada: por el teorema de la sucesión monótona, **converge**.`),
        ],
      };
    },
    // converge: A − B/n (creciente, acotada por A)
    () => {
      const A = rng.intNZ(-4, 6, [0]);
      const B = rng.int(1, 5);
      return {
        tex: r`${A} - \dfrac{${B}}{n}`,
        idx: 0,
        steps: [
          step(
            r`**¿Monótona?** $\frac{${B}}{n}$ decrece, así que al restarlo la sucesión **crece**.`,
            r`a_1 = ${A} - ${B} = ${A - B}`,
            { prompt: r`¿Cuánto vale $a_1$?`, answer: ans.num(A - B) },
          ),
          step(r`**¿Acotada?** Siempre se resta algo positivo, así que $a_n < ${A}$; y como crece, $a_n \ge a_1 = ${A - B}$.`),
          step(r`Es monótona y acotada: por el teorema de la sucesión monótona, **converge**.`),
        ],
      };
    },
    // diverge: a n + b creciente no acotada
    () => {
      const a = rng.int(1, 4);
      const b = rng.intNZ(-5, 5);
      const sgn = rng.bool() ? 1 : -1;
      const A = sgn * a;
      return {
        tex: Poly.of(A, b).toLatex('n'),
        idx: 1,
        steps: [
          step(
            r`**¿Monótona?** $a_{n+1} - a_n = ${A}$, que es ${A > 0 ? 'positivo' : 'negativo'}: la sucesión es ${A > 0 ? 'creciente' : 'decreciente'}.`,
            r`a_{n+1} - a_n = ${A}`,
            { prompt: r`¿Cuánto vale $a_{n+1} - a_n$?`, answer: ans.num(A) },
          ),
          step(r`**¿Acotada?** No: los términos ${A > 0 ? 'crecen' : 'decrecen'} sin límite, así que ninguna cota ${A > 0 ? 'superior' : 'inferior'} los contiene.`),
          step(r`Una sucesión monótona que no está acotada **diverge**.`),
        ],
      };
    },
    // diverge: n² + k
    () => {
      const k = rng.intNZ(-6, 6);
      return {
        tex: `n^{2} ${k < 0 ? '-' : '+'} ${Math.abs(k)}`,
        idx: 1,
        steps: [
          step(
            r`**¿Monótona?** $a_{n+1} - a_n = (n + 1)^{2} - n^{2} = 2n + 1 > 0$ para todo $n \ge 1$: es creciente.`,
            r`a_{n+1} - a_n = 2n + 1`,
            { prompt: r`¿Cuánto vale $a_{2} - a_{1}$?`, answer: ans.num(3) },
          ),
          step(r`**¿Acotada?** No: $n^{2}$ crece sin límite, así que no hay cota superior.`),
          step(r`Es monótona pero no está acotada: **diverge**.`),
        ],
      };
    },
    // no aplica: (-1)^n (a n + b)/(c n + d)
    () => {
      const a = rng.int(1, 4);
      const c = rng.int(a + 1, a + 3);
      return {
        tex: r`(-1)^{n}\,\dfrac{${fmt.coef(a, 'n')}}{${fmt.coef(c, 'n')} + 1}`,
        idx: 2,
        steps: [
          step(
            r`**¿Monótona?** El factor $(-1)^{n}$ cambia el signo en cada término, así que los términos saltan de positivos a negativos: no es creciente ni decreciente.`,
            r`a_1 = ${fmt.num(F(-a, c + 1))},\quad a_2 = ${fmt.num(F(2 * a, 2 * c + 1))},\quad a_3 = ${fmt.num(F(-3 * a, 3 * c + 1))}`,
          ),
          step(r`**¿Acotada?** Sí: el valor absoluto de la fracción es menor que $1$.`),
          step(r`Como no es monótona, el teorema de la sucesión monótona **no se aplica** (estar acotada no basta: de hecho esta sucesión oscila y no converge).`),
        ],
      };
    },
    // no aplica: n/(n² + k)  (acotada, no monótona; sí converge, por otro camino)
    () => {
      const k = rng.pick([3, 4, 5, 7, 8, 9]);
      let n0 = 1;
      while (n0 * (n0 + 1) <= k) n0++;
      const aN = (n: number): Frac => F(n, n * n + k);
      return {
        tex: r`\dfrac{n}{n^{2} + ${k}}`,
        idx: 2,
        steps: [
          step(
            r`**¿Monótona?** Sube al principio y luego baja: compara los términos.`,
            r`a_1 = ${fmt.num(aN(1))} < a_2 = ${fmt.num(aN(2))}, \qquad a_{${n0}} = ${fmt.num(aN(n0))} > a_{${n0 + 1}} = ${fmt.num(aN(n0 + 1))}`,
          ),
          step(r`**¿Acotada?** Sí: $0 < a_n < 1$.`),
          step(r`No es monótona desde $n = 1$, así que el teorema **no se aplica** a toda la sucesión. (Sí converge, a $0$: se ve con el límite del cociente, o aplicando el teorema solo a partir del término en que ya siempre baja.)`),
        ],
      };
    },
  ];
  const pool = level === 1 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 1, 5];
  const maker = makers[rng.pick(pool)]!;
  const cs = maker();
  return {
    variant: 'teorema',
    statement: r`Considera la sucesión $a_n = ${cs.tex}$ con $n \ge 1$. ¿Qué conclusión se obtiene con el teorema de la sucesión monótona?`,
    answer: ans.choice(TEO_OPTS, cs.idx),
    seconds: 90,
    hints: [
      r`Revisa por separado si la sucesión es monótona y si está acotada.`,
      r`El teorema dice: monótona **y** acotada implica convergente. Si es monótona y no acotada, diverge. Si no es monótona, el teorema no se aplica.`,
    ],
    solution: cs.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const UP_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: `3 - 2/${i + 1}`, color: 'azul' as const }));
const BUMP_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: `${i + 1}/(${i + 1}^2 + 3)`, color: 'rojo' as const }));
const REC_POINTS = Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: `s/(1 - m) + (a - s/(1 - m))*m^${i}`, color: 'azul' as const }));

export default defineTopic({
  id: 'series/monotonas-acotadas',

  lesson: {
    intro: r`Una sucesión es **monótona** si siempre sube (creciente) o siempre baja (decreciente), y está **acotada** si todos sus términos caben entre dos números. El **teorema de la sucesión monótona** asegura que, si se cumplen las dos cosas, la sucesión converge, aunque todavía no sepas a dónde. Es la herramienta para garantizar que existe un límite.`,

    visual: {
      text: r`Los puntos \azul{azules} suben siempre: la sucesión es creciente. La recta \verde{verde} es un techo (cota superior) que ningún punto cruza, y la recta \naranja{naranja} es un piso (cota inferior). Si siempre subes y hay un techo, no puedes escapar: tienes que acabar asentándote en algún valor, el límite.

$$\naranja{m} \le a_1 \le a_2 \le a_3 \le \cdots \le \verde{M} \quad \Longrightarrow \quad a_n \text{ converge}$$

En la segunda figura los puntos \rojo{rojos} suben y luego bajan: están acotados, pero la sucesión completa no es monótona, así que el teorema no se le aplica directamente. Como desde $n = 2$ solo baja, sí sirve para esa cola: quitar los primeros términos no cambia el límite.`,
      figures: [
        {
          figure: graph({
            x: [0, 13],
            y: [0, 3.6],
            points: UP_POINTS,
            hlines: [
              { at: 3, color: 'verde', label: r`M = 3` },
              { at: 1, color: 'naranja', label: r`m = 1` },
            ],
            xLabel: 'n',
            alt: 'Doce puntos azules que suben de uno hacia tres sin cruzar una recta verde horizontal en tres; una recta naranja horizontal en uno pasa por el primer punto.',
          }),
          caption: r`$a_n = 3 - \frac{2}{n}$ es creciente y está entre \naranja{$m = 1$} y \verde{$M = 3$}: converge.`,
        },
        {
          figure: graph({
            x: [0, 13],
            y: [0, 0.4],
            points: BUMP_POINTS,
            xLabel: 'n',
            alt: 'Doce puntos rojos que suben hasta el segundo punto y luego bajan lentamente hacia cero.',
          }),
          caption: r`$a_n = \frac{n}{n^{2} + 3}$ está acotada, pero primero sube y luego baja: no es monótona.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que subes una escalera que nunca baja: cada escalón es igual o más alto que el anterior. A eso le llamamos una sucesión creciente. Si en cambio solo bajas, es decreciente. En cualquiera de los dos casos decimos que es monótona. ' +
        'Ahora imagina que hay un techo: por mucho que subas, nunca puedes pasar de cierta altura. A ese número le llamamos cota superior, y decimos que la sucesión está acotada. ' +
        'Aquí viene la idea importante. Si siempre subes y además hay un techo, no tienes adónde escapar. Tienes que ir acercándote a algún valor. Por eso la sucesión converge. Lo mismo pasa si siempre bajas y hay un piso. ' +
        'Ojo con dos cosas. Una: estar acotada no basta, porque una sucesión puede oscilar entre dos valores y nunca asentarse. Dos: el teorema te dice que el límite existe, pero no cuánto vale. ' +
        'Para calcularlo, en una sucesión recursiva se supone que el límite existe y se sustituye en la fórmula.',
      mnemonic: 'Siempre subes y hay techo: te asientas. Siempre bajas y hay piso: te asientas.',
      selfTalk: '¿Por qué una sucesión que solo sube y tiene un techo no puede seguir cambiando para siempre? Explícalo con tus palabras y di qué pasa si no hay techo.',
    },

    reading: {
      text: r`**Definiciones.** Una sucesión $(a_n)$ es **creciente** si $a_{n+1} \ge a_n$ para todo $n$, y **decreciente** si $a_{n+1} \le a_n$ para todo $n$; es **monótona** si es una de las dos. Está **acotada superiormente** si existe $M$ con $a_n \le M$ para todo $n$, **acotada inferiormente** si existe $m$ con $a_n \ge m$, y **acotada** si cumple ambas.

**Teorema de la sucesión monótona.** Toda sucesión monótona y acotada converge. Más precisamente: una sucesión creciente y acotada superiormente converge a su **menor cota superior**, y una decreciente y acotada inferiormente converge a su **mayor cota inferior**.

**Procedimiento.**

1. Para decidir la monotonía, estudia el signo de $a_{n+1} - a_n$; si $a_n > 0$, compara $\frac{a_{n+1}}{a_n}$ con $1$; si $a_n = f(n)$, estudia el signo de $f'(x)$.
2. Busca una cota: el primer término y el límite (si lo conoces) suelen serlo; en una sucesión recursiva se prueba por inducción.
3. Concluye: monótona y acotada implica convergente.
4. Si la sucesión es recursiva $a_{n+1} = g(a_n)$ y $g$ es continua, el límite $L$ cumple $L = g(L)$.

**Notas.**

- Toda sucesión convergente está acotada, pero no al revés: $(-1)^{n}$ está acotada y diverge.
- Una sucesión monótona no acotada diverge ($a_n \to \infty$ o $a_n \to -\infty$).
- El teorema asegura que el límite existe, no su valor; una cota superior cualquiera no es el límite.`,
      terms: [
        { term: 'Sucesión monótona', def: r`Sucesión creciente o decreciente: siempre sube o siempre baja (en sentido amplio).` },
        { term: 'Cota superior', def: r`Número $M$ tal que $a_n \le M$ para todo $n$.` },
        { term: 'Sucesión acotada', def: r`Sucesión con una cota superior y una cota inferior: sus términos caben en un intervalo.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, la sucesión $a_{n+1} = m\,a_n + s$ empieza en $a_1 = a$. Antes de mover los deslizadores, **predice** a dónde se va a asentar. 1) Pon $m = 0.5$, $s = 2$ y $a = 0$: lee el límite $L$ y comprueba que los puntos suben sin pasarse. 2) Cambia $a$ a un valor mayor que $L$: ¿la sucesión ahora sube o baja? ¿Hay un techo o un piso? 3) Cambia $m$: ¿qué pasa con la rapidez con que se acerca? 4) Verifica con el lector que $L = m\,L + s$.`,
      explore: {
        params: [
          { name: 'a', label: 'a_1', min: -4, max: 6, step: 1, value: 0 },
          { name: 'm', label: 'm', min: 0.2, max: 0.8, step: 0.1, value: 0.5 },
          { name: 's', label: 's', min: 1, max: 3, step: 1, value: 2 },
        ],
        graph: graph({
          x: [0, 11],
          y: [-8, 16],
          points: REC_POINTS,
          hlines: [{ at: 's/(1 - m)', color: 'verde', label: 'L' }],
          xLabel: 'n',
          alt: 'Diez puntos azules que se acercan a una recta verde horizontal, el límite de la sucesión recursiva, subiendo o bajando según el primer término.',
        }),
        readouts: [
          { label: r`Límite $L = \frac{s}{1 - m}$`, expr: 's/(1 - m)', decimals: 2 },
          { label: r`$a_2 = m\,a_1 + s$`, expr: 'm*a + s', decimals: 2 },
          { label: r`$m\,L + s$ (debe ser igual a $L$)`, expr: 'm*(s/(1 - m)) + s', decimals: 2 },
        ],
        prompt: r`Los puntos \azul{azules} son $a_n$ y la recta \verde{verde} es el límite $L$. ¿Los puntos quedan siempre entre $a_1$ y \verde{$L$}?`,
      },
    },

    formulas: [
      r`a_{n+1} - a_n \ge 0 \;\Rightarrow\; \text{creciente}`,
      r`\text{monótona y acotada} \;\Rightarrow\; \text{converge}`,
      r`a_{n+1} = g(a_n),\; a_n \to L \;\Rightarrow\; L = g(L)`,
    ],

    mistakes: [
      {
        wrong: r`$a_n = (-1)^{n}$ está acotada, así que converge.`,
        right: r`$(-1)^{n}$ está acotada pero diverge.`,
        why: r`El teorema pide que la sucesión sea **monótona y** acotada. Estar acotada solamente no basta: la sucesión puede oscilar sin asentarse.`,
      },
      {
        wrong: r`$a_n = \frac{n}{n + 1}$ es creciente y está acotada por $5$, así que converge a $5$.`,
        right: r`$a_n = \frac{n}{n + 1}$ converge a $1$, la menor cota superior.`,
        why: r`El límite es la **menor** cota superior, no cualquier cota. Que $5$ sea una cota no significa que la sucesión llegue a $5$.`,
      },
      {
        wrong: r`$a_{n+1} - a_n \to 0$, así que $a_n$ converge (por ejemplo $\sqrt{n}$).`,
        right: r`$\sqrt{n+1} - \sqrt{n} \to 0$ pero $\sqrt{n} \to \infty$.`,
        why: r`Que los términos consecutivos se acerquen entre sí no garantiza que converjan: pueden seguir creciendo, muy despacio, sin cota.`,
      },
    ],

    realWorld: r`Las poblaciones que crecen hacia un límite de recursos, o un algoritmo iterativo que mejora su estimación en cada paso (como el método de Newton), producen sucesiones monótonas y acotadas: el teorema garantiza que sí se estabilizan.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'cotas':
        return cotas(rng, level);
      case 'limite-recursivo':
        return limiteRecursivo(rng, level);
      case 'teorema':
        return teorema(rng, level);
      default:
        return monotonia(rng, level);
    }
  },
});

