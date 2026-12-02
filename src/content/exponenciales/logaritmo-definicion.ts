/**
 * Definición de logaritmo: pasar de forma exponencial a logarítmica y viceversa,
 * evaluar logaritmos exactos y despejar incógnitas con la definición.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { baseTex, logEx, logTex, powTex } from './_exponenciales-a';

const VARIANTS = ['convertir', 'evaluar', 'despejar', 'identidades'] as const;
type Variant = (typeof VARIANTS)[number];

interface Triple {
  b: Frac;
  x: Frac;
  y: Frac;
  /** Si y es fraccionario: b = c^q, x = c^p con y = p/q. */
  c?: number;
  q?: number;
  p?: number;
}

/** log_b(x) = y exacto, con x = b^y. */
function triple(rng: Rng, level: Level): Triple {
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      const b = rng.pick([2, 3, 4, 5, 10]);
      const y = rng.int(2, 4);
      if (b ** y > 1000) continue;
      return { b: Frac.of(b), x: Frac.of(b ** y), y: Frac.of(y) };
    }
    if (level === 2) {
      const b = rng.pick([Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(5), Frac.of(6), Frac.of(10), Frac.of(1, 2), Frac.of(1, 3)]);
      const y = rng.pick([-3, -2, -1, 2, 3, 4]);
      const x = b.pow(y);
      if (x.n > 1000 || x.d > 1000) continue;
      return { b, x, y: Frac.of(y) };
    }
    const c = rng.pick([2, 3, 5]);
    const q = rng.pick([2, 3]);
    const p = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    if (gcd(Math.abs(p), q) !== 1) continue;
    const b = c ** q;
    const x = Frac.of(c).pow(p);
    if (b > 130 || x.n > 700 || x.d > 700) continue;
    return { b: Frac.of(b), x, y: Frac.of(p, q), c, q, p };
  }
  return { b: Frac.of(2), x: Frac.of(8), y: Frac.of(3) };
}

/** log base `b` de `a` con números (NaN si no está definido). */
function lg(b: number, a: number): number {
  if (!(b > 0) || b === 1 || !(a > 0)) return NaN;
  return Math.log(a) / Math.log(b);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: convertir entre formas                                         */
/* -------------------------------------------------------------------------- */

function convertir(rng: Rng, level: Level): Problem {
  const t = triple(rng, level);
  const B = t.b.toNumber();
  const X = t.x.toNumber();
  const Y = t.y.toNumber();
  const bT = fmt.num(t.b);
  const xT = fmt.num(t.x);
  const yT = fmt.num(t.y);
  const expForm = r`${baseTex(t.b)}^{${yT}} = ${xT}`;
  const logForm = r`${logTex(bT, xT)} = ${yT}`;
  const toExp = rng.bool();

  const num = (v: Frac): number => v.toNumber();
  void num;

  let correct: string;
  let pool: { tex: string; ok: boolean; valid: boolean }[];
  if (toExp) {
    correct = expForm;
    const E = (base: Frac, ex: string, exV: number, bV: number, res: string, resV: number) => ({
      tex: r`${baseTex(base)}^{${ex}} = ${res}`,
      ok: Math.abs(Math.pow(bV, exV) - resV) < 1e-9,
      valid: Number.isFinite(Math.pow(bV, exV)),
    });
    pool = [
      E(t.x, yT, Y, X, bT, B), // x^y = b
      E(t.y, bT, B, Y, xT, X), // y^b = x
      E(t.b, xT, X, B, yT, Y), // b^x = y
      E(t.x, bT, B, X, yT, Y), // x^b = y
      E(t.y, xT, X, Y, bT, B), // y^x = b
      { tex: r`${fmt.paren(t.b)} \cdot ${fmt.paren(t.y)} = ${xT}`, ok: Math.abs(B * Y - X) < 1e-9, valid: true },
    ];
  } else {
    correct = logForm;
    pool = [
      { tex: r`${logTex(xT, bT)} = ${yT}`, ok: Math.abs(lg(X, B) - Y) < 1e-9, valid: Number.isFinite(lg(X, B)) },
      { tex: r`${logTex(yT, xT)} = ${bT}`, ok: Math.abs(lg(Y, X) - B) < 1e-9, valid: Number.isFinite(lg(Y, X)) },
      { tex: r`${logTex(bT, yT)} = ${xT}`, ok: Math.abs(lg(B, Y) - X) < 1e-9, valid: Number.isFinite(lg(B, Y)) },
      { tex: r`${logTex(xT, yT)} = ${bT}`, ok: Math.abs(lg(X, Y) - B) < 1e-9, valid: Number.isFinite(lg(X, Y)) },
      { tex: r`${logTex(bT, xT)} = ${fmt.num(t.y.neg())}`, ok: Math.abs(lg(B, X) + Y) < 1e-9, valid: true },
      { tex: r`${logTex(yT, bT)} = ${xT}`, ok: Math.abs(lg(Y, B) - X) < 1e-9, valid: Number.isFinite(lg(Y, B)) },
    ];
  }
  const good = pool.filter((p) => !p.ok && p.tex !== correct);
  const preferred = good.filter((p) => p.valid);
  const picked: string[] = [];
  for (const p of [...preferred, ...good]) {
    if (picked.length >= 3) break;
    if (!picked.includes(p.tex)) picked.push(p.tex);
  }
  const options = [correct, ...picked].map((s) => r`$${s}$`);

  const roles = r`\text{base} = ${bT}, \quad \text{exponente} = ${yT}, \quad \text{resultado} = ${xT}`;
  return {
    variant: 'convertir',
    statement: toExp
      ? r`¿Cuál es la forma exponencial de $${logForm}$?`
      : r`¿Cuál es la forma logarítmica de $${expForm}$?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`En $\log_{b}(x) = y$, el logaritmo es un **exponente**: $y$ es el exponente al que se eleva la base $b$ para obtener $x$.`,
    ],
    solution: [
      step(
        toExp
          ? r`Identifica cada parte de $${logForm}$: la **base** del logaritmo es $${bT}$, el valor del logaritmo $${yT}$ es el **exponente**, y el argumento $${xT}$ es el **resultado** de la potencia.`
          : r`Identifica cada parte de $${expForm}$: la base de la potencia es $${bT}$, el exponente es $${yT}$ y el resultado es $${xT}$.`,
        roles,
      ),
      step(
        r`Recuerda la equivalencia: $\log_{b}(x) = y \iff b^{y} = x$. La base se queda como base y el logaritmo vale el exponente.`,
        r`${logTex(bT, xT)} = ${yT} \iff ${expForm}`,
      ),
      step(
        r`Comprueba el resultado: la potencia tiene que dar el argumento.`,
        r`${baseTex(t.b)}^{${yT}} = ${xT}`,
        { prompt: r`¿Cuánto vale $${powTex(t.b, yT)}$?`, answer: ans.frac(t.x) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar logaritmos exactos                                     */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const t = triple(rng, level);
  const bT = fmt.num(t.b);
  const xT = fmt.num(t.x);
  const yT = fmt.num(t.y);
  const bNum = t.b.isInt() ? t.b.toNumber() : null;
  const y = t.y;

  const steps = [
    step(
      r`Llama $y$ al valor del logaritmo. Por definición, $y$ es el exponente al que hay que elevar la base $${bT}$ para obtener $${xT}$.`,
      r`${logTex(bT, xT)} = y \iff ${baseTex(t.b)}^{y} = ${xT}`,
    ),
  ];
  if (t.c !== undefined) {
    const { c, q, p } = t as Required<Triple>;
    const bPow = r`${c}^{${q}}`;
    steps.push(
      step(
        r`Escribe la base y el argumento como potencias del mismo número $${c}$.`,
        r`${bT} = ${bPow}, \qquad ${xT} = ${powTex(c, p)}`,
        p === 1
          ? { prompt: r`¿A qué potencia de $${c}$ es igual $${bT}$?`, answer: ans.num(q) }
          : { prompt: r`¿Con qué exponente se escribe $${xT}$ como potencia de $${c}$?`, answer: ans.num(p) },
      ),
      step(
        r`Sustituye en $b^{y} = x$ y aplica $\left(a^{m}\right)^{n} = a^{mn}$.`,
        r`\left(${bPow}\right)^{y} = ${c}^{${q}y} = ${powTex(c, p)}`,
      ),
      step(
        r`Si dos potencias de la misma base son iguales, sus exponentes son iguales. Despeja $y$.`,
        r`${q}y = ${p} \;\Rightarrow\; y = ${fmt.num(y)}`,
      ),
    );
  } else if (y.sign() > 0) {
    const k = y.toNumber();
    const chain = Array(k).fill(bT).map((s) => (t.b.isInt() ? s : r`\left(${s}\right)`)).join(r` \cdot `);
    steps.push(
      step(
        r`Descompón $${xT}$ como producto de la base: cuenta cuántas veces aparece $${bT}$ como factor.`,
        r`${xT} = ${chain} = ${baseTex(t.b)}^{${k}}`,
        { prompt: r`¿Cuántas veces aparece $${bT}$ como factor?`, answer: ans.num(k) },
      ),
      step(r`El exponente es el valor del logaritmo.`, r`${logTex(bT, xT)} = ${k}`),
    );
  } else {
    const k = -y.toNumber();
    const down = t.b.pow(k);
    steps.push(
      step(
        r`Como $${xT}$ es menor que $1$, el exponente es negativo. Escribe $${xT}$ como el recíproco de una potencia de la base: $b^{-n} = \frac{1}{b^{n}}$.`,
        r`${xT} = \frac{1}{${fmt.num(down)}} = ${baseTex(t.b)}^{-${k}}`,
        { prompt: r`¿Cuánto vale $${powTex(t.b, k)}$?`, answer: ans.frac(down) },
      ),
      step(r`El exponente es el valor del logaritmo.`, r`${logTex(bT, xT)} = ${fmt.num(y)}`),
    );
  }

  void bNum;
  return {
    variant: 'evaluar',
    statement: r`Evalúa $${logTex(bT, xT)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(y),
    oracle: { kind: 'value', expr: logEx(t.b, t.x.toExpr()) },
    seconds: level === 3 ? 90 : 50,
    hints: [
      r`Pregúntate: ¿a qué exponente hay que elevar $${bT}$ para obtener $${xT}$?`,
      t.c !== undefined
        ? r`Escribe $${bT}$ y $${xT}$ como potencias de $${t.c}$ e iguala los exponentes.`
        : y.sign() > 0
          ? r`Descompón $${xT}$ en factores iguales a $${bT}$ y cuéntalos.`
          : r`Un resultado menor que $1$ indica exponente negativo: $b^{-n} = \frac{1}{b^{n}}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: despejar con la definición                                     */
/* -------------------------------------------------------------------------- */

function despejar(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? rng.pick(['arg', 'arg', 'base']) : rng.pick(['arg', 'base', 'lineal']);
  if (kind === 'base') return despejarBase(rng, level);
  if (kind === 'lineal') return despejarLineal(rng, level);
  return despejarArg(rng, level);
}

function despejarArg(rng: Rng, level: Level): Problem {
  const t = triple(rng, level);
  const bT = fmt.num(t.b);
  const yT = fmt.num(t.y);
  const xT = fmt.num(t.x);
  const lhs = `ln(x)/ln(${t.b.toExpr()})`;
  return {
    variant: 'despejar',
    statement: r`Halla el valor de $x$ si $${logTex(bT, 'x')} = ${yT}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(t.x),
    oracle: { kind: 'roots', lhs, rhs: t.y.toExpr(), var: 'x' },
    seconds: level === 3 ? 90 : 55,
    hints: [
      r`Pasa la ecuación a forma exponencial: $\log_{b}(x) = y \iff b^{y} = x$.`,
      t.y.sign() < 0 ? r`Un exponente negativo invierte la base.` : t.c !== undefined ? r`El exponente fraccionario es una raíz seguida de una potencia: $b^{m/n} = \left(\sqrt[n]{b}\right)^{m}$.` : r`Calcula la potencia.`,
    ],
    solution: [
      step(
        r`Escribe la ecuación en forma exponencial: la base $${bT}$ se eleva al valor del logaritmo $${yT}$ y da el argumento.`,
        r`x = ${baseTex(t.b)}^{${yT}}`,
      ),
      step(
        t.y.sign() < 0
          ? r`Un exponente negativo invierte la base: $b^{-n} = \frac{1}{b^{n}}$. Calcula la potencia.`
          : t.c !== undefined
            ? r`Calcula: el denominador del exponente es la raíz y el numerador es la potencia.`
            : r`Calcula la potencia.`,
        r`x = ${xT}`,
        { prompt: r`¿Cuánto vale $x$?`, answer: ans.frac(t.x) },
      ),
      step(r`El argumento de un logaritmo debe ser positivo y $${xT}$ lo es, así que es solución válida.`),
    ],
  };
}

function despejarBase(rng: Rng, level: Level): Problem {
  let b = 3;
  let y = 4;
  for (let i = 0; i < 100; i++) {
    b = rng.int(2, 10);
    y = level === 1 ? rng.int(2, 3) : rng.pick([2, 3, 4, -1, -2, -3]);
    if (level === 1 && b ** y > 200) continue;
    if (Math.abs(y) >= 3 && b > 6) continue;
    break;
  }
  const x = Frac.of(b).pow(y);
  const xT = fmt.num(x);
  return {
    variant: 'despejar',
    statement: r`Halla la base $b$ si $\log_{b}\left(${xT}\right) = ${y}$.`,
    answer: ans.num(b),
    oracle: { kind: 'roots', lhs: `ln(${x.toExpr()})/ln(b)`, rhs: `${y}`, var: 'b' },
    seconds: 70,
    hints: [
      r`Escribe la ecuación en forma exponencial: $\log_{b}(x) = y \iff b^{y} = x$.`,
      r`Busca un número positivo que elevado a $${y}$ dé $${xT}$.`,
    ],
    solution: [
      step(
        r`Pasa a forma exponencial: la base desconocida $b$ elevada al valor del logaritmo da el argumento.`,
        r`b^{${y}} = ${xT}`,
      ),
      step(
        r`Para despejar $b$, eleva ambos lados a la potencia inversa del exponente: $\left(b^{${y}}\right)^{${fmt.num(Frac.of(1, y))}} = b$.`,
        r`b = \left(${xT}\right)^{${fmt.num(Frac.of(1, y))}}`,
        { prompt: r`¿A qué potencia elevas ambos lados?`, answer: ans.frac(1, y) },
      ),
      step(
        r`Calcula. Recuerda que una base de logaritmo debe ser positiva (y distinta de $1$).`,
        r`b = ${b}`,
      ),
    ],
  };
}

function despejarLineal(rng: Rng, level: Level): Problem {
  let b = 2;
  let y = 3;
  let a = 2;
  let c = 1;
  let xv = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    b = rng.pick([2, 3, 4, 5]);
    y = level === 2 ? rng.int(2, 3) : rng.pick([2, 3, -1, -2]);
    a = level === 2 ? 1 : rng.pick([2, 3, 4, -1, -2, -3]);
    c = rng.intNZ(-8, 8);
    const arg = Frac.of(b).pow(y);
    xv = arg.sub(c).div(a);
    if (arg.n > 200 || arg.d > 30) continue;
    if (xv.isZero()) continue;
    if (level === 2 && !xv.isInt()) continue;
    if (level === 3 && xv.d > 6) continue;
    break;
  }
  const arg = Frac.of(b).pow(y);
  const inner = fmt.linear(a, c, 'x');
  const argExpr = `${a === 1 ? '' : a === -1 ? '-' : a}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
  return {
    variant: 'despejar',
    statement: r`Resuelve $${logTex(b, inner)} = ${y}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(xv),
    oracle: { kind: 'roots', lhs: `ln(${argExpr})/ln(${b})`, rhs: `${y}`, var: 'x' },
    seconds: 100,
    hints: [
      r`Pasa a forma exponencial: el argumento es igual a la base elevada a $${y}$.`,
      r`Después resuelve la ecuación lineal que queda.`,
    ],
    solution: [
      step(
        r`Pasa a forma exponencial: la base $${b}$ elevada al valor del logaritmo es igual al argumento.`,
        r`${inner} = ${b}^{${y}}`,
      ),
      step(r`Calcula la potencia.`, r`${inner} = ${fmt.num(arg)}`, { prompt: r`¿Cuánto vale $${powTex(b, y)}$?`, answer: ans.frac(arg) }),
      step(
        r`Despeja $x$: pasa el término constante al otro lado y divide entre el coeficiente de $x$.`,
        a === 1 ? r`x = ${fmt.num(arg)} ${fmt.signed(-c)} = ${fmt.num(xv)}` : r`x = \frac{${fmt.num(arg)} ${fmt.signed(-c)}}{${a}} = ${fmt.num(xv)}`,
      ),
      step(
        r`Comprueba que el argumento sea positivo: con $x = ${fmt.num(xv)}$ vale $${fmt.num(arg)}$, mayor que cero, así que la solución es válida.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: identidades de la definición                                   */
/* -------------------------------------------------------------------------- */

interface Term {
  tex: string;
  expr: string;
  value: number;
  why: string;
}

function makeTerm(rng: Rng, kind: 'pot' | 'inv' | 'uno' | 'base'): Term {
  const b = rng.pick([2, 3, 5, 7, 10]);
  if (kind === 'pot') {
    const k = rng.pick([-4, -3, -2, 2, 3, 4, 5, 6, 7]);
    return {
      tex: r`\log_{${b}}\left(${b}^{${k}}\right)`,
      expr: `log_${b}(${b}^(${k}))`,
      value: k,
      why: r`$\log_{b}\left(b^{k}\right) = k$: el logaritmo devuelve el exponente.`,
    };
  }
  if (kind === 'inv') {
    const m = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 15]);
    return {
      tex: r`${b}^{\log_{${b}}(${m})}`,
      expr: `${b}^(log_${b}(${m}))`,
      value: m,
      why: r`$b^{\log_{b}(m)} = m$: elevar la base a su propio logaritmo devuelve el argumento.`,
    };
  }
  if (kind === 'uno') {
    return { tex: r`\log_{${b}}(1)`, expr: `log_${b}(1)`, value: 0, why: r`$\log_{b}(1) = 0$, porque $b^{0} = 1$.` };
  }
  return { tex: r`\log_{${b}}(${b})`, expr: `log_${b}(${b})`, value: 1, why: r`$\log_{b}(b) = 1$, porque $b$ elevada a la primera potencia es $b$.` };
}

function identidades(rng: Rng, level: Level): Problem {
  const kinds: ('pot' | 'inv' | 'uno' | 'base')[] =
    level === 1 ? [rng.pick(['pot', 'inv', 'uno', 'base'])] : level === 2 ? [rng.pick(['pot', 'inv']), rng.pick(['uno', 'base', 'pot'])] : [rng.pick(['pot', 'inv']), rng.pick(['pot', 'inv']), rng.pick(['uno', 'base'])];
  let terms: Term[] = [];
  for (let i = 0; i < 50; i++) {
    terms = kinds.map((k) => makeTerm(rng, k));
    if (new Set(terms.map((t) => t.tex)).size === terms.length) break;
  }
  const signs = terms.map((_, i) => (i === 0 ? 1 : rng.sign()));
  const value = terms.reduce((s, t, i) => s + signs[i]! * t.value, 0);
  const exprTex = terms.map((t, i) => (i === 0 ? t.tex : `${signs[i] === 1 ? '+' : '-'} ${t.tex}`)).join(' ');
  const expr = terms.map((t, i) => (i === 0 ? t.expr : `${signs[i] === 1 ? '+' : '-'} ${t.expr}`)).join(' ');
  const single = terms.length === 1;

  const steps = terms.map((t, i) =>
    step(
      single ? r`Aplica esa idea: ${t.why}` : r`Término ${i + 1}: ${t.why}`,
      r`${t.tex} = ${t.value}`,
      !single && i === 0 ? { prompt: r`¿Cuánto vale $${t.tex}$?`, answer: ans.num(t.value) } : undefined,
    ),
  );
  if (single) {
    steps.unshift(
      step(
        r`Recuerda la definición: $\log_{b}(x)$ es el exponente al que hay que elevar $b$ para obtener $x$.`,
        r`\log_{b}(x) = y \iff b^{y} = x`,
      ),
    );
  }
  if (!single) {
    steps.push(
      step(
        r`Combina los resultados, respetando los signos.`,
        r`${terms.map((t, i) => (i === 0 ? fmt.num(t.value) : `${signs[i] === 1 ? '+' : '-'} ${fmt.paren(t.value)}`)).join(' ')} = ${value}`,
      ),
    );
  }

  return {
    variant: 'identidades',
    statement: r`Evalúa $${exprTex}$ usando la definición de logaritmo, sin calculadora.`,
    answer: ans.num(value),
    oracle: { kind: 'value', expr },
    seconds: single ? 30 : 70,
    hints: [
      r`Recuerda que $\log_{b}(x)$ es el exponente al que se eleva $b$ para obtener $x$. ¿Qué exponente da exactamente $b^{k}$?`,
      r`Casos útiles: $\log_{b}(1) = 0$, $\log_{b}(b) = 1$ y $b^{\log_{b}(m)} = m$.`,
    ],
    solution: steps.length >= 2 ? steps : [...steps, step(r`Ese es el valor de la expresión.`, r`${value}`)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/logaritmo-definicion',

  lesson: {
    intro: r`El **logaritmo** es el exponente: $\log_{b}(x)$ responde a la pregunta «¿a qué potencia hay que elevar $b$ para obtener $x$?». Escribimos $\log_{b}(x) = y$ cuando $b^{y} = x$. Es la operación inversa de la potencia y permite despejar exponentes.`,

    visual: {
      text: r`En la tabla, cada fila dice lo mismo de dos maneras. Mira los colores: la \azul{base} es la misma en las dos formas, el \rojo{exponente} de la potencia es el valor del logaritmo y el \verde{resultado} de la potencia es el argumento del logaritmo.

$$\azul{b}^{\,\rojo{y}} = \verde{x} \quad\Longleftrightarrow\quad \log_{\azul{b}}\left(\verde{x}\right) = \rojo{y}$$

En la gráfica, la curva \azul{azul} es $y = 2^{x}$ y la \rojo{roja} es $y = \log_{2}(x)$. Son reflejo una de otra respecto a la recta punteada $y = x$: el punto \azul{$(3, 8)$} de la azul se convierte en el punto \rojo{$(8, 3)$} de la roja, porque $2^{3} = 8$ y $\log_{2}(8) = 3$.`,
      figures: [
        {
          figure: table({
            headers: [r`Forma exponencial`, r`Forma logarítmica`],
            rows: [
              [r`$2^{3} = 8$`, r`$\log_{2}(8) = 3$`],
              [r`$10^{2} = 100$`, r`$\log_{10}(100) = 2$`],
              [r`$5^{0} = 1$`, r`$\log_{5}(1) = 0$`],
              [r`$2^{-3} = \frac{1}{8}$`, r`$\log_{2}\left(\frac{1}{8}\right) = -3$`],
            ],
            alt: `Tabla con cuatro filas. En cada una, una potencia a la izquierda y el logaritmo equivalente a la derecha: dos al cubo es ocho, diez al cuadrado es cien, cinco a la cero es uno y dos a la menos tres es un octavo.`,
          }),
          caption: r`La base se queda como base; el logaritmo vale lo que vale el exponente.`,
        },
        {
          figure: graph({
            x: [-3, 10],
            y: [-3, 10],
            equalAspect: true,
            fns: [
              { expr: '2^x', color: 'azul', label: r`y = 2^{x}` },
              { expr: 'log_2(x)', color: 'rojo', label: r`y = \log_{2}(x)` },
              { expr: 'x', color: 'gris', dashed: true },
            ],
            points: [
              { x: 3, y: 8, color: 'azul', label: r`(3, 8)` },
              { x: 8, y: 3, color: 'rojo', label: r`(8, 3)` },
            ],
            alt: `Curva azul de dos a la equis y curva roja del logaritmo base dos, simétricas respecto a la recta punteada y igual a equis. El punto tres coma ocho está en la azul y el ocho coma tres en la roja.`,
          }),
          caption: r`Intercambiar $x$ y $y$ convierte $2^{x}$ en $\log_{2}(x)$: las gráficas son simétricas respecto a $y = x$.`,
        },
      ],
    },

    auditory: {
      script:
        'El logaritmo responde siempre a la misma pregunta: ¿a qué exponente tengo que elevar la base para obtener cierto número? Por ejemplo, el logaritmo base dos de ocho pregunta: ¿a qué potencia elevo el dos para llegar al ocho? Dos, cuatro, ocho: el dos se multiplicó tres veces, así que la respuesta es tres. ' +
        'Fíjate que el logaritmo es un exponente, no una división ni una multiplicación. La base del logaritmo es la misma base de la potencia, el valor del logaritmo es el exponente, y el número de adentro es el resultado. ' +
        'Si quieres evaluar un logaritmo, escribe el número de adentro como potencia de la base. Si el número es una fracción, el exponente es negativo. ' +
        'Y ojo con dos cosas: el número de adentro siempre debe ser positivo, porque una base positiva nunca da un resultado negativo o cero; y la base no puede ser uno. ' +
        'Dos casos que conviene memorizar: el logaritmo de uno es cero, y el logaritmo de la base es uno.',
      mnemonic: 'El logaritmo es un exponente disfrazado.',
      selfTalk: '¿Cómo le explicarías a alguien, sin usar símbolos, qué significa el logaritmo base tres de veintisiete y por qué vale tres?',
    },

    reading: {
      text: r`**Definición.** Sean $b > 0$, $b \neq 1$ y $x > 0$. El **logaritmo de $x$ en base $b$** es el único número $y$ tal que $b^{y} = x$:
$$\log_{b}(x) = y \iff b^{y} = x.$$
Así, el logaritmo es un exponente; es la función inversa de $f(x) = b^{x}$.

**Procedimiento para evaluar $\log_{b}(x)$.**

1. Plantea $\log_{b}(x) = y$, es decir, $b^{y} = x$.
2. Escribe $x$ como potencia de $b$ (o, si hace falta, escribe $b$ y $x$ como potencias de una misma base $c$).
3. Si $b^{y} = b^{k}$, entonces $y = k$.

**Propiedades que resultan de la definición.**

- $\log_{b}(1) = 0$, porque $b^{0} = 1$.
- $\log_{b}(b) = 1$, porque $b$ elevada a la primera potencia es $b$.
- $\log_{b}\left(b^{k}\right) = k$ para todo real $k$.
- $b^{\log_{b}(m)} = m$ para todo $m > 0$.

**Notas.**

- El argumento debe ser positivo: no existen $\log_{b}(0)$ ni logaritmos de números negativos, porque $b^{y} > 0$ siempre.
- La base debe ser positiva y distinta de $1$ (con $b = 1$, la potencia $1^{y}$ solo da $1$).
- Un logaritmo puede ser negativo (si $0 < x < 1$ con $b > 1$) o fraccionario.`,
      terms: [
        { term: 'Logaritmo', def: r`Exponente al que hay que elevar la base $b$ para obtener $x$: $\log_{b}(x) = y \iff b^{y} = x$.` },
        { term: 'Base', def: r`El número $b > 0$, $b \neq 1$, que se eleva a un exponente.` },
        { term: 'Argumento', def: r`El número positivo $x$ dentro del logaritmo.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores fija una base $b$ y un exponente $k$. El punto \azul{azul} es $(k, b^{k})$ y el \rojo{rojo} es $(b^{k}, k)$. 1) **Predice** dónde estará el punto rojo antes de mover nada y compruébalo. 2) Para $b = 2$, busca el valor de $k$ que hace que el punto azul sea $(3, 8)$: ¿cuánto vale $\log_{2}(8)$? 3) Pon $k$ negativo y observa que $b^{k}$ queda entre $0$ y $1$: ¿cuánto vale entonces el logaritmo? 4) Intenta que el punto rojo tenga $x$ negativa o cero. ¿Se puede? Explica por qué.`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: 1.5, max: 3, step: 0.5, value: 2 },
          { name: 'k', label: 'k', min: -2, max: 2, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-3, 10],
          y: [-3, 10],
          equalAspect: true,
          fns: [
            { expr: 'b^x', color: 'azul' },
            { expr: 'ln(x)/ln(b)', color: 'rojo' },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          points: [
            { x: 'k', y: 'b^k', color: 'azul' },
            { x: 'b^k', y: 'k', color: 'rojo' },
          ],
          alt: `Gráficas de la exponencial de base b en azul y de su logaritmo en rojo, simétricas respecto a la recta punteada y igual a equis, con un punto sobre cada una intercambiando sus coordenadas.`,
        }),
        readouts: [
          { label: r`Potencia $b^{k}$`, expr: 'b^k', decimals: 3 },
          { label: r`Logaritmo $\log_{b}(b^{k})$`, expr: 'ln(b^k)/ln(b)', decimals: 3 },
        ],
        prompt: r`El punto \azul{azul} $(k, b^{k})$ y el \rojo{rojo} $(b^{k}, k)$ intercambian sus coordenadas: la ordenada del rojo es el logaritmo.`,
      },
    },

    formulas: [
      r`\log_{b}(x) = y \iff b^{y} = x \qquad (b > 0,\ b \neq 1,\ x > 0)`,
      r`\log_{b}(1) = 0, \qquad \log_{b}(b) = 1`,
      r`\log_{b}\left(b^{k}\right) = k, \qquad b^{\log_{b}(m)} = m`,
    ],

    mistakes: [
      {
        wrong: r`$\log_{2}(8) = \frac{8}{2} = 4$`,
        right: r`$\log_{2}(8) = 3$, porque $2^{3} = 8$`,
        why: r`El logaritmo no es una división: es un exponente. Pregúntate a qué potencia hay que elevar la base para llegar al argumento.`,
      },
      {
        wrong: r`$\log_{3}(81) = 4 \iff 4^{3} = 81$`,
        right: r`$\log_{3}(81) = 4 \iff 3^{4} = 81$`,
        why: r`La base del logaritmo es la base de la potencia y el valor del logaritmo es el exponente. Comprueba siempre que la potencia dé el argumento.`,
      },
      {
        wrong: r`$\log_{2}(-8) = -3$`,
        right: r`$\log_{2}(-8)$ no está definido`,
        why: r`Una potencia de base positiva nunca es negativa: $2^{y}$ no puede valer $-8$ para ningún $y$. El argumento de un logaritmo debe ser positivo.`,
      },
    ],

    realWorld: r`Los logaritmos convierten multiplicaciones en sumas y permiten despejar exponentes: se usan para medir el pH, la intensidad de un sismo y el sonido, y para calcular cuánto tarda una inversión en duplicarse.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'evaluar':
        return evaluar(rng, level);
      case 'despejar':
        return despejar(rng, level);
      case 'identidades':
        return identidades(rng, level);
      default:
        return convertir(rng, level);
    }
  },
});
