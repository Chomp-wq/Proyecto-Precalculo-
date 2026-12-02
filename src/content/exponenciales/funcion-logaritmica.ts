/**
 * Funciones logarítmicas: dominio, asíntota vertical, reconocimiento de gráficas
 * y logaritmos común (base 10) y natural (base e).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { logTex } from './_exponenciales-a';

const VARIANTS = ['dominio', 'asintota', 'desde-grafica', 'comun-natural'] as const;
type Variant = (typeof VARIANTS)[number];

/** Una notación de logaritmo: base entera, común (`log`) o natural (`ln`). */
interface LogKind {
  tex: (arg: string) => string;
  ex: (arg: string) => string;
  /** Base como texto para las explicaciones. */
  base: string;
}

function pickLog(rng: Rng, allowOther = true): LogKind {
  const v = rng.pick(allowOther ? ['2', '3', '5', '10', 'e', '4'] : ['2', '3', '5', '4']);
  if (v === '10') return { tex: (a) => r`\log(${a})`, ex: (a) => `log(${a})`, base: '10' };
  if (v === 'e') return { tex: (a) => r`\ln(${a})`, ex: (a) => `ln(${a})`, base: 'e' };
  return { tex: (a) => logTex(v, a), ex: (a) => `log_${v}(${a})`, base: v };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: dominio                                                        */
/* -------------------------------------------------------------------------- */

function dominio(rng: Rng, level: Level): Problem {
  const lg = pickLog(rng);
  if (level === 3) return dominioCuadratica(rng, lg);

  let a = 1;
  let c = 3;
  for (let i = 0; i < 100; i++) {
    a = level === 1 ? 1 : rng.pick([2, 3, 4, 5, -1, -2, -3]);
    c = rng.intNZ(-9, 9);
    if (level === 2 && Frac.of(-c, a).isInt() && rng.bool(0.6)) continue;
    break;
  }
  const k = level === 2 && rng.bool(0.5) ? rng.intNZ(-4, 4) : 0;
  const edge = Frac.of(-c, a);
  const inner = fmt.linear(a, c, 'x');
  const fTex = r`${lg.tex(inner)}${k === 0 ? '' : ` ${fmt.signed(k)}`}`;
  const value = a > 0 ? ex.interval(edge, 'inf') : ex.interval('-inf', edge);
  const ineq = a > 0 ? r`x > ${fmt.num(edge)}` : r`x < ${fmt.num(edge)}`;

  const steps = [
    step(
      r`El argumento de un logaritmo debe ser **positivo**, así que el dominio son los $x$ que cumplen esta desigualdad.`,
      r`${inner} > 0`,
    ),
    step(
      a === 1
        ? r`Despeja $x$ pasando el término constante al otro lado.`
        : a > 0
          ? r`Despeja $x$: pasa el término constante al otro lado y divide entre $${a}$ (positivo, la desigualdad no cambia).`
          : r`Despeja $x$: pasa el término constante al otro lado y divide entre $${a}$. Al dividir entre un **negativo**, la desigualdad se invierte.`,
      ineq,
      { prompt: r`¿Cuál es el valor frontera de $x$ (el número que aparece en la desigualdad)?`, answer: ans.frac(edge) },
    ),
    step(
      r`Escribe el conjunto solución como intervalo. El extremo es abierto porque en $x = ${fmt.num(edge)}$ el argumento vale $0$ y $\log(0)$ no está definido.`,
      r`\text{Dom}(f) = ${a > 0 ? fmt.interval(edge, 'inf') : fmt.interval('-inf', edge)}`,
    ),
  ];
  return {
    variant: 'dominio',
    statement: r`Halla el dominio de $f(x) = ${fTex}$. Escríbelo en notación de intervalos.`,
    answer: ans.interval(value),
    seconds: level === 1 ? 45 : 75,
    hints: [
      r`Solo se pueden calcular logaritmos de números positivos: pide que el argumento sea mayor que $0$.`,
      a < 0 ? r`Al dividir una desigualdad entre un número negativo, el sentido de la desigualdad se invierte.` : r`El extremo no se incluye: con argumento $0$ el logaritmo no existe.`,
    ],
    solution: steps,
  };
}

function dominioCuadratica(rng: Rng, lg: LogKind): Problem {
  let [r1, r2] = rng.distinctInts(2, -6, 6);
  if (r1! > r2!) [r1, r2] = [r2, r1];
  const lead = rng.pick([1, -1]);
  const p = Poly.fromRoots([r1!, r2!], lead);
  const arg = p.toLatex('x');
  const k = rng.bool(0.4) ? rng.intNZ(-3, 3) : 0;
  const fTex = r`${lg.tex(arg)}${k === 0 ? '' : ` ${fmt.signed(k)}`}`;
  const outside = lead === 1;
  const value = outside ? `(-inf, ${r1}) U (${r2}, inf)` : `(${r1}, ${r2})`;
  const shown = outside ? fmt.union(fmt.interval('-inf', r1!), fmt.interval(r2!, 'inf')) : fmt.interval(r1!, r2!);
  const line = numberline({
    range: [r1! - 3, r2! + 3],
    intervals: outside
      ? [
          { from: '-inf', to: r1!, color: 'verde' },
          { from: r2!, to: 'inf', color: 'verde' },
        ]
      : [{ from: r1!, to: r2!, color: 'verde' }],
    points: [
      { x: r1!, open: true, color: 'rojo' },
      { x: r2!, open: true, color: 'rojo' },
    ],
    alt: outside
      ? `Recta numérica con círculos abiertos en ${r1} y ${r2}; está sombreado a la izquierda de ${r1} y a la derecha de ${r2}.`
      : `Recta numérica con círculos abiertos en ${r1} y ${r2}; está sombreado el tramo entre los dos.`,
  });
  return {
    variant: 'dominio',
    statement: r`Halla el dominio de $f(x) = ${fTex}$. Escríbelo en notación de intervalos.`,
    answer: ans.interval(value),
    seconds: 120,
    hints: [
      r`El argumento debe ser positivo: resuelve la desigualdad cuadrática $${arg} > 0$.`,
      r`Encuentra primero las raíces del polinomio y estudia el signo en cada tramo (la parábola abre hacia ${outside ? 'arriba' : 'abajo'}).`,
    ],
    solution: [
      step(r`El argumento debe ser positivo.`, r`${arg} > 0`),
      step(
        r`Halla las raíces del polinomio, que dividen la recta en tramos donde el signo no cambia.`,
        r`${arg} = ${lead === -1 ? '-' : ''}(x ${fmt.signed(-r1!)})(x ${fmt.signed(-r2!)}) = 0 \;\Rightarrow\; x = ${r1},\ x = ${r2}`,
        { prompt: r`¿Cuáles son las raíces del polinomio?`, answer: ans.set([r1!, r2!], { label: 'x' }) },
      ),
      step(
        outside
          ? r`La parábola abre hacia arriba (coeficiente de $x^{2}$ positivo), así que es positiva **fuera** de las raíces.`
          : r`La parábola abre hacia abajo (coeficiente de $x^{2}$ negativo), así que es positiva **entre** las raíces.`,
        undefined,
        undefined,
        line,
      ),
      step(r`Los extremos son abiertos porque ahí el argumento vale $0$.`, r`\text{Dom}(f) = ${shown}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: asíntota vertical                                              */
/* -------------------------------------------------------------------------- */

function asintota(rng: Rng, level: Level): Problem {
  const lg = pickLog(rng);
  if (level === 1) {
    const c = rng.intNZ(-8, 8);
    const h = -c;
    return {
      variant: 'asintota',
      statement: r`Halla la ecuación de la asíntota vertical de $f(x) = ${lg.tex(fmt.linear(1, c, 'x'))}$.`,
      answer: ans.eq('x', `${h}`, 'explicit'),
      seconds: 40,
      hints: [r`La asíntota vertical está donde el argumento se hace $0$: ahí el logaritmo "se va" a $-\infty$.`],
      solution: [
        step(
          r`La gráfica de $\log$ se acerca a una recta vertical cuando el argumento tiende a $0$. Iguala el argumento a cero.`,
          r`${fmt.linear(1, c, 'x')} = 0`,
        ),
        step(r`Despeja $x$. La asíntota vertical es la recta $x = ${h}$.`, r`x = ${h}`, { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(h) }),
      ],
    };
  }
  if (level === 2) {
    const h = rng.intNZ(-6, 6);
    const A = rng.pick([2, 3, -1, -2, 4]);
    const k = rng.intNZ(-5, 5);
    const fTex = r`${fmt.coef(A, lg.tex(fmt.linear(1, -h, 'x')))} ${fmt.signed(k)}`;
    return {
      variant: 'asintota',
      statement: r`Halla la ecuación de la asíntota vertical de $f(x) = ${fTex}$.`,
      answer: ans.eq('x', `${h}`, 'explicit'),
      seconds: 55,
      hints: [
        r`El coeficiente $${A}$ y el desplazamiento vertical $${k}$ no cambian dónde está la asíntota: solo cuenta el argumento del logaritmo.`,
        r`Iguala el argumento a $0$.`,
      ],
      solution: [
        step(
          r`La asíntota vertical depende solo del argumento: ni el factor $${A}$ ni el término $${k}$ la mueven. Iguala el argumento a cero.`,
          r`${fmt.linear(1, -h, 'x')} = 0`,
        ),
        step(r`Despeja $x$. La asíntota vertical es la recta $x = ${h}$.`, r`x = ${h}`, { prompt: r`¿Cuánto vale $x$?`, answer: ans.num(h) }),
      ],
    };
  }
  // Nivel 3: asíntota y punto con argumento 1 de f(x) = log(mx + c) + k
  let m = 2;
  let c = 1;
  for (let i = 0; i < 100; i++) {
    m = rng.pick([2, 3, 4, -2, -3]);
    c = rng.intNZ(-7, 7);
    if (Frac.of(-c, m).isInt() && rng.bool(0.7)) continue;
    break;
  }
  const k = rng.intNZ(-4, 4);
  const asy = Frac.of(-c, m);
  const x1 = Frac.of(1 - c, m);
  const inner = fmt.linear(m, c, 'x');
  return {
    variant: 'asintota',
    statement: r`Sea $f(x) = ${lg.tex(inner)} ${fmt.signed(k)}$. Halla la asíntota vertical y el punto de la gráfica en el que el argumento del logaritmo vale $1$.`,
    answer: ans.multi([
      [r`Asíntota vertical: $x =$`, ans.frac(asy)],
      [r`Punto de la gráfica donde el argumento es $1$`, ans.tuple([x1, k])],
    ]),
    seconds: 120,
    hints: [
      r`La asíntota está donde el argumento vale $0$. El punto pedido está donde vale $1$: ahí el logaritmo vale $0$ en cualquier base.`,
      r`Con el $x$ encontrado, el valor de $f$ es el desplazamiento vertical $${k}$.`,
    ],
    solution: [
      step(r`La asíntota vertical está donde el argumento se hace $0$.`, r`${inner} = 0 \;\Rightarrow\; x = ${fmt.num(asy)}`, {
        prompt: r`¿Cuánto vale $x$ en la asíntota?`,
        answer: ans.frac(asy),
      }),
      step(
        r`Ahora iguala el argumento a $1$, porque $\log_{b}(1) = 0$ en cualquier base.`,
        r`${inner} = 1 \;\Rightarrow\; x = ${fmt.num(x1)}`,
        { prompt: r`¿Cuánto vale $x$ cuando el argumento es $1$?`, answer: ans.frac(x1) },
      ),
      step(
        r`En ese punto el logaritmo vale $0$, así que $f(x) = 0 ${fmt.signed(k)} = ${k}$.`,
        r`\left(${fmt.num(x1)},\ ${k}\right)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: fórmula a partir de la gráfica                                 */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const b = rng.pick(level === 1 ? [2, 3] : [2, 3, 4]);
  const h = level === 1 ? rng.int(0, 3) : rng.int(-3, 3);
  const k = level === 1 ? 0 : rng.int(-2, 2);
  const flip = level === 3;
  const sgn = flip ? -1 : 1;
  const x1 = h + 1;
  const x2 = h + b;
  const y2 = k + sgn;
  const asyLabel = r`x = ${h}`;
  const expr = `${flip ? '-' : ''}log_${b}(${ex.linear(1, -h, 'x')})${k === 0 ? '' : ` ${k < 0 ? '-' : '+'} ${Math.abs(k)}`}`;
  const fTex = `${flip ? '-' : ''}${logTex(b, fmt.linear(1, -h, 'x'))}${k === 0 ? '' : ` ${fmt.signed(k)}`}`;
  const parent = `${flip ? '-' : ''}`;

  const steps = [
    step(r`Lee la asíntota vertical: la recta punteada es $x = ${h}$. En $f(x) = ${flip ? '\\pm ' : ''}\log_{b}(x - h) + k$ la asíntota es $x = h$, así que $h = ${h}$.`, r`h = ${h}`),
    step(
      r`El punto en el que el argumento vale $1$ tiene ordenada $k$, porque $\log_{b}(1) = 0$. Es el punto $(h + 1, k) = (${x1}, ${k})$.`,
      r`k = ${k}`,
      { prompt: r`¿Cuánto vale $k$?`, answer: ans.num(k) },
    ),
    step(
      flip
        ? r`El otro punto es $(${x2}, ${y2})$. Allí el argumento vale $${x2} - ${fmt.paren(h)} = ${b}$ y la ordenada menos $k$ es $-1$: como la fórmula lleva un signo menos, $\log_{b}(${b}) = 1$. Esto solo ocurre si la base es igual al argumento.`
        : r`El otro punto es $(${x2}, ${y2})$. Allí el argumento vale $${x2} - ${fmt.paren(h)} = ${b}$ y la ordenada menos $k$ es $1$, así que $\log_{b}(${b}) = 1$. Esto solo ocurre si la base es igual al argumento.`,
      r`\log_{b}(${b}) = 1 \;\Rightarrow\; b = ${b}`,
      { prompt: r`¿Cuánto vale la base $b$?`, answer: ans.num(b) },
    ),
    step(r`Escribe la función.`, r`f(x) = ${fTex}`),
  ];
  void parent;

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica es la de una función ${flip ? `$f(x) = -\\log_{b}(x - h) + k$` : `$f(x) = \\log_{b}(x - h) + k$`}, con $b$ entero mayor que $1$. Los puntos marcados están sobre cruces de la cuadrícula. Escribe la fórmula de $f(x)$.`,
    figure: graph({
      x: [Math.min(-2, h - 3), h + b + 4],
      y: [k - 4, k + 4],
      fns: [{ expr: expr.replace(/\blog_(\d)/g, 'log_$1'), color: 'azul' }],
      vlines: [{ at: h, color: 'naranja', dashed: true, label: asyLabel }],
      points: [
        { x: x1, y: k, color: 'rojo', label: fmt.point(x1, k) },
        { x: x2, y: y2, color: 'rojo', label: fmt.point(x2, y2) },
      ],
      alt: `Curva azul logarítmica ${flip ? 'decreciente' : 'creciente'} a la derecha de una asíntota vertical punteada en x igual a ${h}, con dos puntos rojos marcados sobre ella en cruces de la cuadrícula.`,
    }),
    answer: ans.expr(expr, { vars: ['x'], domain: { x: [h + 0.3, h + 30] } }),
    seconds: 110,
    hints: [
      r`El punto con ordenada $k$ es donde el argumento vale $1$, a una unidad de la asíntota.`,
      r`En el segundo punto, el argumento es la base $b$ y el logaritmo vale ${flip ? '$-1$' : '$1$'} respecto a $k$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: logaritmo común y natural                                      */
/* -------------------------------------------------------------------------- */

function comunNatural(rng: Rng, level: Level): Problem {
  const natural = rng.bool();
  const mode = level === 3 ? rng.pick(['resolver', 'combinar']) : level === 2 ? rng.pick(['evaluar', 'resolver']) : 'evaluar';
  if (mode === 'resolver') return resolverComunNatural(rng, natural);
  if (mode === 'combinar') return combinarComunNatural(rng);

  const bT = natural ? 'e' : '10';
  const bEx = natural ? 'e' : '10';
  const name = natural ? r`\ln` : r`\log`;
  const fnEx = natural ? 'ln' : 'log';
  let k = 2;
  let shape = 'pow';
  if (level === 1) {
    k = natural ? rng.int(2, 6) : rng.int(2, 4);
  } else {
    k = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    shape = rng.pick(['pow', 'inv', 'root']);
  }
  let argTex: string;
  let argEx: string;
  let value: Frac;
  if (shape === 'root') {
    const q = rng.pick([2, 3]);
    argTex = natural ? (q === 2 ? r`\sqrt{e}` : r`\sqrt[3]{e}`) : q === 2 ? r`\sqrt{10}` : r`\sqrt[3]{10}`;
    argEx = q === 2 ? `sqrt(${bEx})` : `root(3, ${bEx})`;
    value = Frac.of(1, q);
    argTex = argTex;
  } else if (shape === 'inv') {
    const m = Math.abs(k) === 1 ? 2 : Math.abs(k);
    argTex = natural ? r`\frac{1}{e^{${m}}}` : r`\frac{1}{${10 ** m}}`;
    argEx = natural ? `1/e^${m}` : `1/${10 ** m}`;
    value = Frac.of(-m);
  } else {
    argTex = natural ? (k === 1 ? 'e' : `e^{${k}}`) : k === 1 ? '10' : k > 0 ? `${10 ** k}` : r`\frac{1}{${10 ** -k}}`;
    argEx = natural ? (k === 1 ? 'e' : `e^(${k})`) : k === 1 ? '10' : k > 0 ? `${10 ** k}` : `1/${10 ** -k}`;
    value = Frac.of(k);
    if (natural && level === 1 && k === 1) {
      argTex = 'e^{2}';
      argEx = 'e^(2)';
      value = Frac.of(2);
    }
  }
  const baseNote = natural
    ? r`$\ln$ es el logaritmo **natural**: base $e \approx 2.718$.`
    : r`$\log$ sin base escrita es el logaritmo **común**: base $10$.`;
  const steps = [
    step(baseNote + r` Recuerda que $${name}(x) = y$ significa $${bT}^{y} = x$.`, r`${name}(x) = y \iff ${bT}^{y} = x`),
    step(
      natural && shape === 'pow' ? r`El argumento ya está escrito como potencia de $e$: fíjate en su exponente.` : r`Escribe el argumento como potencia de ${natural ? '$e$' : '$10$'}.`,
      natural && shape === 'pow' ? undefined : r`${argTex} = ${bT}^{${fmt.num(value)}}`,
      { prompt: r`¿A qué exponente hay que elevar $${bT}$ para obtener $${argTex}$?`, answer: ans.frac(value) },
    ),
    step(r`El logaritmo es ese exponente.`, r`${name}\left(${argTex}\right) = ${fmt.num(value)}`),
  ];
  return {
    variant: 'comun-natural',
    statement: r`Evalúa $${name}\left(${argTex}\right)$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: `${fnEx}(${argEx})` },
    seconds: 45,
    hints: [
      natural ? r`Recuerda que $\ln$ es el logaritmo en base $e$: ¿a qué exponente hay que elevar $e$ para obtener ese número?` : r`Recuerda que $\log$ es el logaritmo en base $10$: ¿a qué exponente hay que elevar $10$ para obtener ese número?`,
    ],
    solution: steps,
  };
}

function resolverComunNatural(rng: Rng, natural: boolean): Problem {
  if (natural) {
    const c = rng.pick([Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(-1), Frac.of(-2), Frac.of(1, 2), Frac.of(5)]);
    const cT = fmt.num(c);
    const eT = c.equals(1) ? 'e' : r`e^{${cT}}`;
    return {
      variant: 'comun-natural',
      statement: r`Resuelve $\ln(x) = ${cT}$. Escribe la solución exacta.`,
      answer: ans.exact(`e^(${c.toExpr()})`),
      oracle: { kind: 'roots', lhs: 'ln(x)', rhs: c.toExpr(), var: 'x' },
      seconds: 50,
      hints: [r`$\ln$ es el logaritmo en base $e$: $\ln(x) = c \iff e^{c} = x$.`],
      solution: [
        step(
          r`El logaritmo natural tiene base $e$. Pasa la ecuación a forma exponencial: la base $e$ elevada al valor del logaritmo da el argumento.`,
          r`\ln(x) = ${cT} \iff x = e^{${cT}}`,
        ),
        step(r`El valor exacto es una potencia de $e$; no hace falta aproximarlo.`, r`x = ${eT}`),
      ],
    };
  }
  const c = rng.pick([-3, -2, -1, 2, 3, 4]);
  const x = Frac.of(10).pow(c);
  return {
    variant: 'comun-natural',
    statement: r`Resuelve $\log(x) = ${c}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(x),
    oracle: { kind: 'roots', lhs: 'log(x)', rhs: `${c}`, var: 'x' },
    seconds: 45,
    hints: [r`$\log$ sin base es el logaritmo en base $10$: $\log(x) = c \iff 10^{c} = x$.`],
    solution: [
      step(
        r`El logaritmo común tiene base $10$. Pasa la ecuación a forma exponencial.`,
        r`\log(x) = ${c} \iff x = 10^{${c}}`,
      ),
      step(
        c < 0 ? r`Un exponente negativo invierte la base: calcula el recíproco.` : r`Calcula la potencia.`,
        r`x = ${fmt.num(x)}`,
        { prompt: r`¿Cuánto vale $x$?`, answer: ans.frac(x) },
      ),
    ],
  };
}

function combinarComunNatural(rng: Rng): Problem {
  const a = rng.int(2, 5);
  const b = rng.int(2, 6);
  const m = rng.pick([1, 2, 3]);
  const n = rng.pick([1, 2, 3]);
  const sign = rng.sign();
  const value = m * a + sign * n * b;
  const t1 = `${m === 1 ? '' : m}\\log\\left(10^{${a}}\\right)`;
  const t2 = `${n === 1 ? '' : n}\\ln\\left(e^{${b}}\\right)`;
  return {
    variant: 'comun-natural',
    statement: r`Evalúa $${t1} ${sign === 1 ? '+' : '-'} ${t2}$ sin calculadora.`,
    answer: ans.num(value),
    oracle: { kind: 'value', expr: `${m}*log(10^${a}) ${sign === 1 ? '+' : '-'} ${n}*ln(e^${b})` },
    seconds: 70,
    hints: [r`$\log$ tiene base $10$ y $\ln$ tiene base $e$. Recuerda que $\log_{c}\left(c^{k}\right) = k$.`],
    solution: [
      step(
        r`El logaritmo común ($\log$, base $10$) de $10^{${a}}$ es el exponente $${a}$.`,
        r`\log\left(10^{${a}}\right) = ${a}`,
        { prompt: r`¿Cuánto vale $\log\left(10^{${a}}\right)$?`, answer: ans.num(a) },
      ),
      step(r`El logaritmo natural ($\ln$, base $e$) de $e^{${b}}$ es el exponente $${b}$.`, r`\ln\left(e^{${b}}\right) = ${b}`),
      step(
        r`Sustituye y calcula respetando los coeficientes y el signo.`,
        r`${m === 1 ? '' : `${m} \\cdot `}${a} ${sign === 1 ? '+' : '-'} ${n === 1 ? '' : `${n} \\cdot `}${b} = ${value}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/funcion-logaritmica',

  lesson: {
    intro: r`La **función logarítmica** $f(x) = \log_{b}(x)$ es la inversa de $b^{x}$. Solo se define para $x > 0$, pasa por $(1, 0)$ y tiene una asíntota vertical en $x = 0$. Hay dos bases tan comunes que tienen nombre propio: $\log$ (base $10$) y $\ln$ (base $e$).`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $y = \log_{2}(x)$ y la \rojo{roja} es $y = \log_{1/2}(x)$. Las dos pasan por \morado{$(1, 0)$} y se pegan a la recta \naranja{$x = 0$} sin tocarla. La azul sube (base mayor que $1$) y la roja baja (base entre $0$ y $1$). Siempre pasan por $(b, 1)$: el punto \azul{$(2, 1)$} es de la azul.

En la segunda figura, la curva \verde{verde} es $y = \log_{2}(x - 3) + 1$: la azul movida \verde{3 a la derecha} y \verde{1 arriba}. La asíntota se movió con ella a \naranja{$x = 3$}, y el punto de ordenada $1$ ahora está en $(4, 1)$.

$$f(x) = \log_{b}(x - \naranja{h}) + \verde{k} \qquad \text{dominio: } x > \naranja{h} \qquad \text{asíntota: } x = \naranja{h}$$`,
      figures: [
        {
          figure: graph({
            x: [-1, 9],
            y: [-4, 4],
            fns: [
              { expr: 'log_2(x)', color: 'azul', label: r`\log_{2}(x)` },
              { expr: 'log_(1/2)(x)', color: 'rojo', label: r`\log_{1/2}(x)` },
            ],
            vlines: [{ at: 0, color: 'naranja', dashed: true, label: r`x = 0` }],
            points: [
              { x: 1, y: 0, color: 'morado', label: r`(1, 0)` },
              { x: 2, y: 1, color: 'azul', label: r`(2, 1)` },
            ],
            alt: `Dos curvas logarítmicas a la derecha del eje vertical. La azul, de base dos, sube; la roja, de base un medio, baja. Las dos pasan por el punto uno coma cero y se acercan al eje vertical sin tocarlo.`,
          }),
          caption: r`Base $b > 1$: crece. Base $0 < b < 1$: decrece. Siempre pasa por \morado{$(1, 0)$}.`,
        },
        {
          figure: graph({
            x: [-2, 11],
            y: [-3, 5],
            fns: [
              { expr: 'log_2(x)', color: 'azul', label: r`\log_{2}(x)` },
              { expr: 'log_2(x-3)+1', color: 'verde', label: r`\log_{2}(x-3)+1` },
            ],
            vlines: [{ at: 3, color: 'naranja', dashed: true, label: r`x = 3` }],
            points: [{ x: 4, y: 1, color: 'verde', label: r`(4, 1)` }],
            alt: `Curva azul del logaritmo base dos y su copia verde, desplazada tres unidades a la derecha y una hacia arriba, con una asíntota vertical punteada naranja en x igual a tres.`,
          }),
          caption: r`Desplazar \verde{3 a la derecha} mueve la asíntota a \naranja{$x = 3$} y el dominio a $x > 3$.`,
        },
      ],
    },

    auditory: {
      script:
        'La función logaritmo es la inversa de la exponencial. Si la exponencial te dice cuánto vale una potencia, el logaritmo te dice cuál era el exponente. ' +
        'Pero hay una regla de oro: solo puedes sacar el logaritmo de números positivos. Cero y los negativos no tienen logaritmo. Por eso el dominio de la función es todo lo que está a la derecha de cero, y la gráfica se pega al eje vertical sin tocarlo nunca. Esa recta se llama asíntota vertical. ' +
        'Todas las gráficas logarítmicas pasan por el punto uno coma cero, porque el logaritmo de uno es cero en cualquier base. Si la base es mayor que uno, la curva sube lentamente; si está entre cero y uno, baja. ' +
        'Si dentro del logaritmo hay equis menos tres, la curva se corre tres lugares a la derecha, y la asíntota y el dominio se mueven con ella. Para hallarlos, pide que lo de adentro sea mayor que cero. ' +
        'Y dos nombres especiales: log, sin base, es el logaritmo en base diez; ele ene es el logaritmo natural, en base e.',
      mnemonic: 'Lo de adentro del logaritmo siempre debe ser mayor que cero.',
      selfTalk: '¿Cómo encontrarías el dominio y la asíntota de un logaritmo cuyo argumento es dos equis menos seis? Explícalo paso a paso en voz alta.',
    },

    reading: {
      text: r`**Definición.** La función logarítmica de base $b$ ($b > 0$, $b \neq 1$) es $f(x) = \log_{b}(x)$, la inversa de $g(x) = b^{x}$. Su dominio es $(0, \infty)$ y su rango es $\R$.

**Propiedades de $f(x) = \log_{b}(x)$.**

- Pasa por $(1, 0)$ y por $(b, 1)$.
- Tiene una asíntota vertical en $x = 0$.
- Si $b > 1$ es creciente; si $0 < b < 1$ es decreciente.
- Es la reflexión de $y = b^{x}$ respecto a la recta $y = x$.

**Notación especial.** $\log(x) = \log_{10}(x)$ (logaritmo **común**) y $\ln(x) = \log_{e}(x)$ (logaritmo **natural**), con $e \approx 2.71828$.

**Transformaciones.** Para $f(x) = a\log_{b}(x - h) + k$, el dominio es $x > h$ y la asíntota vertical es $x = h$; $k$ desplaza verticalmente y $a < 0$ refleja la gráfica respecto al eje $x$.

**Procedimiento para el dominio de $\log_{b}(g(x))$.**

1. Plantea $g(x) > 0$.
2. Resuelve la desigualdad (al multiplicar o dividir entre un negativo, el sentido se invierte).
3. Escribe la solución en notación de intervalos.

**Notas.**

- Los extremos del dominio son abiertos: en ellos el argumento vale $0$.
- La asíntota vertical es la recta $x = x_0$ donde $g(x_0) = 0$ y el dominio empieza.
- Un desplazamiento vertical o un factor $a$ no cambian el dominio ni la asíntota.`,
      terms: [
        { term: 'Logaritmo común', def: r`$\log(x) = \log_{10}(x)$.` },
        { term: 'Logaritmo natural', def: r`$\ln(x) = \log_{e}(x)$, con $e \approx 2.71828$.` },
        { term: 'Asíntota vertical', def: r`Recta vertical $x = x_0$ a la que se acerca la gráfica sin tocarla; en $\log_{b}(x - h)$ es $x = h$.` },
      ],
    },

    kinesthetic: {
      activity: r`Arma $f(x) = \log_{b}(x - h) + k$ con los deslizadores. Los puntos rojos son $(h + 1, k)$ y $(h + b, k + 1)$. 1) **Predice** cómo cambia la curva al subir $b$ y compruébalo: ¿crece más rápido o más lento? 2) Mueve $h$ y observa la recta punteada: ¿qué le pasa al dominio? 3) Mueve $k$: ¿se mueve la asíntota? 4) Coloca la asíntota en $x = -2$ y haz que la curva pase por $(0, 1)$: ¿qué valores de $b$, $h$ y $k$ usaste?`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: 1.5, max: 5, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: -3, max: 3, step: 1, value: 0 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-6, 10],
          y: [-6, 6],
          fns: [{ expr: 'ln(x-h)/ln(b)+k', color: 'azul' }],
          vlines: [{ at: 'h', color: 'naranja', dashed: true }],
          points: [
            { x: 'h+1', y: 'k', color: 'rojo' },
            { x: 'h+b', y: 'k+1', color: 'rojo' },
          ],
          alt: `Gráfica de la función logaritmo de base b de x menos h, más k, con su asíntota vertical punteada en x igual a h y dos puntos rojos sobre la curva.`,
        }),
        readouts: [
          { label: r`Asíntota $x = h$`, expr: 'h', decimals: 0 },
          { label: r`Ordenada de $(h+1,\,k)$`, expr: 'k', decimals: 0 },
          { label: r`Abscisa de $(h+b,\,k+1)$`, expr: 'h+b', decimals: 1 },
        ],
        prompt: r`La asíntota \naranja{punteada} siempre está en $x = h$; $k$ solo sube o baja la curva.`,
      },
    },

    formulas: [
      r`\text{Dom}\left(\log_{b}(x)\right) = (0, \infty), \qquad \text{asíntota } x = 0`,
      r`f(x) = a\log_{b}(x - h) + k \;\Rightarrow\; x > h,\ \ x = h`,
      r`\log(x) = \log_{10}(x), \qquad \ln(x) = \log_{e}(x)`,
    ],

    mistakes: [
      {
        wrong: r`El dominio de $\log(x - 3)$ es $[3, \infty)$`,
        right: r`El dominio es $(3, \infty)$`,
        why: r`En $x = 3$ el argumento vale $0$ y $\log(0)$ no existe. La desigualdad es estricta: $x - 3 > 0$.`,
      },
      {
        wrong: r`La asíntota de $\log_{2}(x + 3)$ es $x = 3$`,
        right: r`La asíntota es $x = -3$`,
        why: r`Iguala el argumento a $0$: $x + 3 = 0$ da $x = -3$. La gráfica se mueve 3 unidades a la **izquierda**.`,
      },
      {
        wrong: r`$\log(100) = 10$`,
        right: r`$\log(100) = 2$`,
        why: r`$\log$ sin base es base $10$ y el logaritmo es un exponente: $10^{2} = 100$, así que vale $2$, no $10$.`,
      },
    ],

    realWorld: r`El logaritmo común y el natural aparecen en las escalas de pH, de sismos (Richter) y de sonido, y en cualquier fenómeno donde importan los órdenes de magnitud y no las diferencias absolutas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'asintota':
        return asintota(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'comun-natural':
        return comunNatural(rng, level);
      default:
        return dominio(rng, level);
    }
  },
});
