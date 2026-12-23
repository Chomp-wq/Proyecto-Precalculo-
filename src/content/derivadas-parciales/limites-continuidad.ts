/**
 * Límites y continuidad en dos variables: calcular, comparar trayectorias y completar funciones.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['calcular', 'trayectoria', 'decidir', 'continuidad'] as const;
type Variant = (typeof VARIANTS)[number];

const lim = (a: number, b: number, body: string): string => r`\lim_{(x, y) \to (${a}, ${b})} ${body}`;
const frac = (n: string, d: string): string => r`\dfrac{${n}}{${d}}`;
/** «+ k·factor·cociente» con el signo bien puesto. */
const plus = (k: number, factor: string, quotient: string): string => r`${k < 0 ? '-' : '+'} ${fmt.coef(Math.abs(k), factor)} \cdot ${quotient}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: calcular un límite                                             */
/* -------------------------------------------------------------------------- */

function directo(rng: Rng): Problem {
  let a = 1, b = 2, c = 1, k = 3, den = 1, num = 1;
  for (let i = 0; i < 60; i++) {
    a = rng.intNZ(-3, 3);
    b = rng.intNZ(-3, 3);
    c = rng.intNZ(-4, 4);
    k = rng.int(1, 6);
    num = a * a + c * b;
    den = a + b + k;
    if (num !== 0 && den !== 0) break;
  }
  const value = Frac.of(num, den);
  const numTex = fmt.terms([[1, 'x^{2}'], [c, 'y']]);
  const denTex = fmt.terms([[1, 'x'], [1, 'y'], [k, '']]);
  return {
    variant: 'calcular',
    statement: r`Calcula $$${lim(a, b, frac(numTex, denTex))}$$ Escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'limit', f: `(x^2 + (${c})*(${b} + x - (${a})))/(x + (${b} + x - (${a})) + ${k})`, at: a },
    seconds: 45,
    hints: [r`La función es un cociente de polinomios. Si el denominador no se anula en el punto, puedes sustituir.`],
    solution: [
      step(r`Revisa el denominador en el punto: no es cero, así que la función es continua ahí.`, r`${a} ${fmt.signed(b)} + ${k} = ${den}`, { prompt: r`¿Cuánto vale el denominador en el punto?`, answer: ans.num(den) }),
      step(r`En un punto de continuidad el límite es el valor de la función: sustituye $x = ${a}$, $y = ${b}$ en el numerador.`, r`(${a})^{2} ${fmt.signed(c)}\,(${b}) = ${num}`),
      step(r`Divide.`, r`L = ${fmt.num(value)}`),
    ],
  };
}

function factorizar(rng: Rng): Problem {
  const kind = rng.pick(['cuadrados', 'cubos', 'trinomio'] as const);
  if (kind === 'cuadrados') {
    const c = rng.int(2, 5);
    const b = rng.intNZ(-4, 4);
    const a = c * b;
    const numTex = r`x^{2} - ${c * c}y^{2}`;
    const denTex = r`x - ${c}y`;
    const value = 2 * c * b;
    return {
      variant: 'calcular',
      statement: r`Calcula $$${lim(a, b, frac(numTex, denTex))}$$`,
      answer: ans.num(value),
      oracle: { kind: 'limit', f: `(x^2 - ${c * c}*(${b})^2)/(x - ${c}*(${b}))`, at: a },
      seconds: 60,
      hints: [r`Al sustituir sale $\frac{0}{0}$. Factoriza el numerador como diferencia de cuadrados.`],
      solution: [
        step(r`Al sustituir obtienes $\frac{0}{0}$: hay que simplificar antes.`),
        step(r`Factoriza la diferencia de cuadrados y cancela el factor común (vale porque cerca del punto, fuera de la recta $x = ${c}y$, no es cero).`, r`\frac{(x - ${c}y)(x + ${c}y)}{x - ${c}y} = x + ${c}y`),
        step(r`Ahora sí se puede sustituir.`, r`L = ${a} + ${c}\,(${b}) = ${value}`, { prompt: r`¿Cuánto vale $x + ${c}y$ en el punto?`, answer: ans.num(value) }),
      ],
    };
  }
  const a = rng.intNZ(-5, 5);
  if (kind === 'cubos') {
    const s = rng.int(1, 4);
    const value = 3 * s * a * a;
    const numTex = fmt.terms([[s, 'x^{3}'], [-s, 'y^{3}']]);
    return {
      variant: 'calcular',
      statement: r`Calcula $$${lim(a, a, frac(numTex, 'x - y'))}$$`,
      answer: ans.num(value),
      oracle: { kind: 'limit', f: `${s}*(x^3 - (${a})^3)/(x - (${a}))`, at: a },
      seconds: 60,
      hints: [r`Sale $\frac{0}{0}$. Usa la diferencia de cubos: $x^{3} - y^{3} = (x - y)(x^{2} + xy + y^{2})$.`],
      solution: [
        step(r`Al sustituir obtienes $\frac{0}{0}$: factoriza la diferencia de cubos.`, r`x^{3} - y^{3} = (x - y)(x^{2} + xy + y^{2})`),
        step(r`Cancela $x - y$, que no es cero fuera de la recta $y = x$.`, r`L = \lim_{(x, y) \to (${a}, ${a})} ${s === 1 ? '' : s}\left(x^{2} + xy + y^{2}\right)`),
        step(r`Sustituye.`, r`L = ${value}`, { prompt: r`¿Cuánto vale el límite?`, answer: ans.num(value) }),
      ],
    };
  }
  const k = rng.intNZ(-4, 4, [-1]);
  const value = (1 + k) * a;
  const numTex = fmt.terms([[1, 'x^{2}'], [k - 1, 'xy'], [-k, 'y^{2}']]);
  return {
    variant: 'calcular',
    statement: r`Calcula $$${lim(a, a, frac(numTex, 'x - y'))}$$`,
    answer: ans.num(value),
    oracle: { kind: 'limit', f: `(x^2 + (${k - 1})*x*(${a}) - (${k})*(${a})^2)/(x - (${a}))`, at: a },
    seconds: 75,
    hints: [r`Sale $\frac{0}{0}$, así que $x - y$ es factor del numerador. Factoriza el trinomio.`],
    solution: [
      step(r`Al sustituir obtienes $\frac{0}{0}$: busca el factor $x - y$ en el numerador.`, r`${numTex} = (x - y)(${fmt.terms([[1, 'x'], [k, 'y']])})`),
      step(r`Cancela $x - y$ (fuera de la recta $y = x$ no es cero).`, r`L = \lim_{(x, y) \to (${a}, ${a})} \left(${fmt.terms([[1, 'x'], [k, 'y']])}\right)`),
      step(r`Sustituye.`, r`L = ${value}`, { prompt: r`¿Cuánto vale el límite?`, answer: ans.num(value) }),
    ],
  };
}

function conjugado(rng: Rng): Problem {
  const kind = rng.pick(['origen-abajo', 'origen-arriba', 'recta'] as const);
  if (kind !== 'recta') {
    const k = rng.int(1, 7);
    const s = rng.int(1, 5);
    const arriba = kind === 'origen-arriba';
    const root = r`\sqrt{x^{2} + y^{2} + ${k * k}} - ${k}`;
    const quad = fmt.terms([[s, 'x^{2}'], [s, 'y^{2}']]);
    const value = arriba ? Frac.of(2 * k * s) : Frac.of(1, 2 * k * s);
    const body = arriba ? frac(quad, root) : frac(root, quad);
    const rootEx = `(sqrt(5x^2 + ${k * k}) - ${k})`;
    return {
      variant: 'calcular',
      statement: r`Calcula $$${lim(0, 0, body)}$$ Escribe el resultado como entero o fracción simplificada.`,
      answer: ans.frac(value),
      oracle: { kind: 'limit', f: arriba ? `${s}*5x^2/${rootEx}` : `${rootEx}/(${s}*5x^2)`, at: 0 },
      seconds: 100,
      hints: [r`Sale $\frac{0}{0}$ y hay una raíz: multiplica arriba y abajo por el conjugado $\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}$.`],
      solution: [
        step(r`Al sustituir sale $\frac{0}{0}$. Multiplica por el conjugado; el producto de la raíz por su conjugado elimina la raíz.`, r`\left(${root}\right)\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right) = x^{2} + y^{2}`),
        step(
          r`Cancela $x^{2} + y^{2}$, que no es cero fuera del origen.`,
          arriba ? r`L = \lim_{(x, y) \to (0, 0)} ${fmt.coef(s, r`\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right)`)}` : r`L = \lim_{(x, y) \to (0, 0)} \frac{1}{${fmt.coef(s, r`\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right)`)}}`,
          { prompt: r`En el origen, ¿cuánto vale $\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}$?`, answer: ans.num(2 * k) },
        ),
        step(r`Sustituye.`, r`L = ${fmt.num(value)}`),
      ],
    };
  }
  const d = rng.int(2, 6);
  const c = rng.intNZ(-5, 5);
  const total = d * d - c;
  const a = rng.intNZ(-4, 4);
  const b = total - a;
  const value = Frac.of(1, 2 * d);
  const rootIn = fmt.terms([[1, 'x'], [1, 'y'], [c, '']]);
  const denTex = fmt.terms([[1, 'x'], [1, 'y'], [-total, '']]);
  return {
    variant: 'calcular',
    statement: r`Calcula $$${lim(a, b, frac(r`\sqrt{${rootIn}} - ${d}`, denTex))}$$ Escribe el resultado como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'limit', f: `(sqrt(x + (${b}) + (${c})) - ${d})/(x + (${b}) - (${total}))`, at: a },
    seconds: 100,
    hints: [r`El numerador y el denominador se anulan en el punto. Multiplica por el conjugado de la raíz.`],
    solution: [
      step(r`Al sustituir sale $\frac{0}{0}$. Multiplica por el conjugado $\sqrt{${rootIn}} + ${d}$.`, r`\left(\sqrt{${rootIn}} - ${d}\right)\left(\sqrt{${rootIn}} + ${d}\right) = ${denTex}`),
      step(r`Cancela el factor común.`, r`L = \lim_{(x, y) \to (${a}, ${b})} \frac{1}{\sqrt{${rootIn}} + ${d}}`, {
        prompt: r`En el punto, ¿cuánto vale $\sqrt{${rootIn}} + ${d}$?`,
        answer: ans.num(2 * d),
      }),
      step(r`Sustituye.`, r`L = ${fmt.num(value)}`),
    ],
  };
}

function calcular(rng: Rng, level: Level): Problem {
  if (level === 1) return directo(rng);
  if (level === 2) return factorizar(rng);
  return conjugado(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: el límite a lo largo de una trayectoria                        */
/* -------------------------------------------------------------------------- */

function trayectoriaRecta(rng: Rng): Problem {
  let a = 1, b = 1, m = 2;
  let diff = false;
  for (let i = 0; i < 60; i++) {
    a = rng.intNZ(-5, 5);
    b = rng.int(1, 4);
    m = rng.intNZ(-4, 4);
    diff = rng.bool(0.3);
    if (!diff || 1 - m * m !== 0) break;
  }
  const value = diff ? Frac.of(a * (1 - m * m), 1 + b * m * m) : Frac.of(a * m, 1 + b * m * m);
  const num = diff ? fmt.terms([[a, 'x^{2}'], [-a, 'y^{2}']]) : fmt.terms([[a, 'xy']]);
  const den = fmt.terms([[1, 'x^{2}'], [b, 'y^{2}']]);
  const line = fmt.linear(m, 0, 'x');
  const fEx = diff ? `(${a})*(x^2 - ((${m})x)^2)/(x^2 + ${b}*((${m})x)^2)` : `(${a})*x*((${m})x)/(x^2 + ${b}*((${m})x)^2)`;
  const numSub = diff ? fmt.coef(a * (1 - m * m), 'x^{2}') : fmt.coef(a * m, 'x^{2}');
  return {
    variant: 'trayectoria',
    statement: r`Calcula el límite de $f(x, y) = ${frac(num, den)}$ cuando $(x, y) \to (0, 0)$ **a lo largo de la recta** $y = ${line}$. Escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'limit', f: fEx, at: 0 },
    seconds: 60,
    hints: [r`Sobre la recta, $y = ${line}$. Sustituye y queda un límite de una sola variable.`],
    solution: [
      step(r`Sobre la recta cambia $y$ por $${line}$: ahora solo queda $x$.`, r`f(x, ${line}) = \frac{${numSub}}{${fmt.coef(1 + b * m * m, 'x^{2}')}}`, {
        prompt: r`En el denominador queda $x^{2}$ multiplicada por un número. ¿Cuál es?`,
        answer: ans.num(1 + b * m * m),
      }),
      step(r`Para $x \ne 0$ se cancela $x^{2}$ y el cociente es constante.`, r`L = ${fmt.num(value)}`),
    ],
  };
}

function trayectoriaGeneral(rng: Rng): Problem {
  const a = rng.intNZ(-5, 5);
  const b = rng.int(1, 4);
  const c = rng.int(1, 4);
  const kind = rng.pick(['producto', 'cuadrado-y', 'mixto'] as const);
  const den = fmt.terms([[b, 'x^{2}'], [c, 'y^{2}']]);
  const denM = fmt.terms([[b, ''], [c, 'm^{2}']]);
  const denMex = ex.terms([[b, ''], [c, 'm^2']]);
  const num =
    kind === 'producto' ? fmt.terms([[a, 'xy']]) : kind === 'cuadrado-y' ? fmt.terms([[a, 'y^{2}']]) : fmt.terms([[1, 'x^{2}'], [a, 'xy']]);
  const numM = kind === 'producto' ? fmt.terms([[a, 'm']]) : kind === 'cuadrado-y' ? fmt.terms([[a, 'm^{2}']]) : fmt.terms([[1, ''], [a, 'm']]);
  const numMex = kind === 'producto' ? ex.terms([[a, 'm']]) : kind === 'cuadrado-y' ? ex.terms([[a, 'm^2']]) : ex.terms([[1, ''], [a, 'm']]);
  const exprF =
    kind === 'producto' ? `(${a})*m/(${b} + ${c}*m^2)` : kind === 'cuadrado-y' ? `(${a})*m^2/(${b} + ${c}*m^2)` : `(1 + (${a})*m)/(${b} + ${c}*m^2)`;
  return {
    variant: 'trayectoria',
    statement: r`Calcula el límite de $f(x, y) = ${frac(num, den)}$ cuando $(x, y) \to (0, 0)$ a lo largo de la recta $y = mx$. Escribe tu respuesta en términos de $m$.`,
    answer: ans.expr(`(${numMex})/(${denMex})`, { vars: ['m'] }),
    oracle: { kind: 'equiv', expr: exprF, vars: ['m'] },
    seconds: 70,
    hints: [r`Sustituye $y = mx$ y saca factor común $x^{2}$ arriba y abajo.`],
    solution: [
      step(r`Sustituye $y = mx$.`, r`f(x, mx) = \frac{x^{2}\left(${numM}\right)}{x^{2}\left(${denM}\right)}`),
      step(r`Cancela $x^{2}$ (con $x \ne 0$).`, r`L = \frac{${numM}}{${denM}}`, {
        prompt: r`¿Cuánto vale el límite si $m = 1$?`,
        answer: ans.frac(Frac.of(kind === 'producto' || kind === 'cuadrado-y' ? a : 1 + a, b + c)),
      }),
      step(r`El resultado depende de la pendiente $m$: al cambiar de recta cambia el valor, así que el límite de dos variables no existe.`, r`L(m) = \frac{${numM}}{${denM}}`),
    ],
  };
}

function trayectoriaCurva(rng: Rng): Problem {
  const a = rng.intNZ(-5, 5);
  const b = rng.int(1, 5);
  const kind = rng.pick(['y=mx2', 'x=my2', 'y=mx3'] as const);
  let fTex: string;
  let curve: string;
  let result: string;
  let resultTex: string;
  let subst: string;
  let oracle: string;
  if (kind === 'x=my2') {
    fTex = frac(fmt.terms([[a, 'xy^{2}']]), fmt.terms([[1, 'x^{2}'], [b, 'y^{4}']]));
    curve = 'x = my^{2}';
    result = `(${ex.terms([[a, 'm']])})/(m^2 + ${b})`;
    resultTex = frac(fmt.terms([[a, 'm']]), r`m^{2} + ${b}`);
    subst = r`\frac{${fmt.coef(a, 'm')}\,y^{4}}{y^{4}\left(m^{2} + ${b}\right)}`;
    oracle = `(${a})*(m*1.7^2)*1.7^2/((m*1.7^2)^2 + ${b}*1.7^4)`;
  } else {
    const n = kind === 'y=mx2' ? 2 : 3;
    fTex = frac(fmt.terms([[a, `x^{${n}}y`]]), fmt.terms([[1, `x^{${2 * n}}`], [b, 'y^{2}']]));
    curve = `y = mx^{${n}}`;
    result = `(${ex.terms([[a, 'm']])})/(1 + ${ex.coef(b, 'm^2')})`;
    resultTex = frac(fmt.terms([[a, 'm']]), fmt.terms([[1, ''], [b, 'm^{2}']]));
    subst = r`\frac{${fmt.coef(a, 'm')}\,x^{${2 * n}}}{x^{${2 * n}}\left(${fmt.terms([[1, ''], [b, 'm^{2}']])}\right)}`;
    oracle = `(${a})*1.3^${n}*(m*1.3^${n})/(1.3^${2 * n} + ${b}*(m*1.3^${n})^2)`;
  }
  return {
    variant: 'trayectoria',
    statement: r`Calcula el límite de $f(x, y) = ${fTex}$ cuando $(x, y) \to (0, 0)$ a lo largo de la curva $${curve}$, con $m \ne 0$. Escribe tu respuesta en términos de $m$.`,
    answer: ans.expr(result, { vars: ['m'] }),
    oracle: { kind: 'equiv', expr: oracle, vars: ['m'] },
    seconds: 90,
    hints: [r`Sustituye la curva en $f$. Los exponentes están elegidos para que todos los términos queden del mismo grado.`],
    solution: [
      step(r`Sustituye $${curve}$ en la función y saca el factor común.`, subst),
      step(r`Cancela la potencia común (la variable no es cero antes de llegar al origen).`, r`L = ${resultTex}`, {
        prompt: r`¿Cuánto vale el límite si $m = 1$?`,
        answer: ans.frac(Frac.of(a, 1 + b)),
      }),
      step(r`El valor cambia según la curva elegida, así que el límite de $f$ en el origen no existe.`, r`L(m) = ${resultTex}`),
    ],
  };
}

function trayectoria(rng: Rng, level: Level): Problem {
  if (level === 1) return trayectoriaRecta(rng);
  if (level === 2) return trayectoriaGeneral(rng);
  return trayectoriaCurva(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿existe el límite? (valor o «no existe»)                       */
/* -------------------------------------------------------------------------- */

const ASK_LIMIT = r`Si el límite existe, escribe su valor; si no, responde «no existe».`;

function noExiste(rng: Rng, level: Level): Problem {
  let fTex: string;
  let paths: [string, string, string, string];
  if (level === 3) {
    const a = rng.intNZ(-6, 6);
    const b = rng.int(1, 5);
    const swap = rng.bool();
    const [u, v] = swap ? ['y', 'x'] : ['x', 'y'];
    fTex = frac(fmt.terms([[a, `${u}^{2}${v}`]]), fmt.terms([[1, `${u}^{4}`], [b, `${v}^{2}`]]));
    paths = [`las rectas $y = mx$ y los ejes`, '0', `la parábola $${v} = ${u}^{2}$`, fmt.num(Frac.of(a, 1 + b))];
  } else if (rng.bool()) {
    const a = rng.intNZ(-6, 6);
    const b = rng.int(1, level === 1 ? 1 : 5);
    fTex = frac(fmt.terms([[a, 'xy']]), fmt.terms([[1, 'x^{2}'], [b, 'y^{2}']]));
    paths = [r`el eje $x$ ($y = 0$)`, '0', r`la recta $y = x$`, fmt.num(Frac.of(a, 1 + b))];
  } else {
    const [a, b] = rng.pickN([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2) as [number, number];
    const d = level === 1 ? 1 : rng.int(1, 4);
    fTex = frac(fmt.terms([[a, 'x^{2}'], [b * d, 'y^{2}']]), fmt.terms([[1, 'x^{2}'], [d, 'y^{2}']]));
    paths = [r`el eje $x$ ($y = 0$)`, fmt.num(a), r`el eje $y$ ($x = 0$)`, fmt.num(b)];
  }
  const [p1, v1, p2, v2] = paths;
  return {
    variant: 'decidir',
    statement: r`Estudia $$${lim(0, 0, fTex)}$$ ${ASK_LIMIT}`,
    answer: ans.special('dne'),
    seconds: level === 3 ? 100 : 70,
    hints: [r`Acércate al origen por caminos distintos (los ejes, rectas${level === 3 ? ' y, si coinciden, parábolas' : ''}) y compara los resultados.`],
    solution: [
      step(r`Por ${p1} la función se acerca a $${v1}$.`, r`L_{1} = ${v1}`),
      step(r`Por ${p2} se acerca a $${v2}$.`, r`L_{2} = ${v2}`),
      step(r`Dos caminos dan valores distintos, así que el límite **no existe**.`, r`L_{1} \ne L_{2}`),
    ],
  };
}

function siExiste(rng: Rng, level: Level): Problem {
  const c = rng.intNZ(-7, 7);
  if (level === 2) {
    const s = rng.int(1, 4);
    const num = fmt.terms([[s, 'x^{4}'], [-s, 'y^{4}'], [c, 'x^{2}'], [c, 'y^{2}']]);
    return {
      variant: 'decidir',
      statement: r`Estudia $$${lim(0, 0, frac(num, 'x^{2} + y^{2}'))}$$ ${ASK_LIMIT}`,
      answer: ans.num(c),
      oracle: { kind: 'limit', f: `(${s}x^4 - ${s}*(2x)^4 + (${c})x^2 + (${c})*(2x)^2)/(x^2 + (2x)^2)`, at: 0 },
      seconds: 80,
      hints: [r`Antes de buscar caminos, intenta factorizar el numerador: ¿aparece $x^{2} + y^{2}$?`],
      solution: [
        step(r`Factoriza el numerador: la diferencia de cuartas potencias y los términos cuadráticos comparten el factor $x^{2} + y^{2}$.`, r`(x^{2} + y^{2})\left(${fmt.terms([[s, 'x^{2}'], [-s, 'y^{2}'], [c, '']])}\right)`),
        step(r`Cancela $x^{2} + y^{2}$, que no es cero fuera del origen.`, r`L = \lim_{(x, y) \to (0, 0)} \left(${fmt.terms([[s, 'x^{2}'], [-s, 'y^{2}'], [c, '']])}\right)`),
        step(r`Sustituye: el límite existe.`, r`L = ${c}`, { prompt: r`¿Cuánto vale el límite?`, answer: ans.num(c) }),
      ],
    };
  }
  const k = rng.intNZ(-6, 6);
  const onX = rng.bool();
  const cube = level === 3;
  const extra = cube ? (onX ? 'x^{3}' : 'y^{3}') : onX ? 'x^{2}y' : 'xy^{2}';
  const extraEx = cube ? (onX ? 'x^3' : '(2x)^3') : onX ? 'x^2*(2x)' : 'x*(2x)^2';
  const num = fmt.terms([[c, 'x^{2}'], [c, 'y^{2}'], [k, extra]]);
  const bounded = cube ? (onX ? r`\frac{x^{2}}{x^{2} + y^{2}}` : r`\frac{y^{2}}{x^{2} + y^{2}}`) : onX ? r`\frac{x^{2}}{x^{2} + y^{2}}` : r`\frac{y^{2}}{x^{2} + y^{2}}`;
  const vanishing = cube ? (onX ? 'x' : 'y') : onX ? 'y' : 'x';
  const rest = r`${fmt.coef(k, vanishing)} \cdot ${bounded}`;
  return {
    variant: 'decidir',
    statement: r`Estudia $$${lim(0, 0, frac(num, 'x^{2} + y^{2}'))}$$ ${ASK_LIMIT}`,
    answer: ans.num(c),
    oracle: { kind: 'limit', f: `((${c})x^2 + (${c})*(2x)^2 + (${k})*${extraEx})/(x^2 + (2x)^2)`, at: 0 },
    seconds: 100,
    hints: [r`Separa la fracción en dos: una parte se simplifica y la otra es «algo que tiende a cero» por «algo acotado».`],
    solution: [
      step(r`Separa la fracción en dos partes.`, r`${fmt.num(c)}\cdot\frac{x^{2} + y^{2}}{x^{2} + y^{2}} ${plus(k, vanishing, bounded)}`),
      step(
        r`La fracción restante está entre $0$ y $1$, porque el numerador nunca supera a $x^{2} + y^{2}$. Multiplicada por $${vanishing}$, que tiende a $0$, también tiende a $0$ (teorema del sándwich).`,
        r`0 \le ${bounded} \le 1 \ \Rightarrow\ ${rest} \to 0`,
        { prompt: r`¿A qué valor tiende $${rest}$?`, answer: ans.num(0) },
      ),
      step(r`Solo queda la constante: el límite existe.`, r`L = ${c}`),
    ],
  };
}

function decidir(rng: Rng, level: Level): Problem {
  return rng.bool(0.55) ? noExiste(rng, level) : siExiste(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor que hace continua a la función                           */
/* -------------------------------------------------------------------------- */

const PIECE = (body: string, cond: string, at: string): string =>
  r`$$f(x, y) = \begin{cases} ${body} & \text{si } ${cond} \\[6pt] c & \text{si } ${at} \end{cases}$$`;

function continuidad(rng: Rng, level: Level): Problem {
  const intro = r`¿Qué valor de $c$ hace que la función sea continua`;
  if (level === 1) {
    const k = rng.int(2, 5);
    const b = rng.intNZ(-5, 5);
    const a = k * b;
    const value = 2 * a;
    const num = r`x^{2} - ${k * k}y^{2}`;
    return {
      variant: 'continuidad',
      statement: r`${intro} en el punto $${fmt.point(a, b)}$? ${PIECE(frac(num, r`x - ${k}y`), r`x \ne ${k}y`, r`x = ${k}y`)}`,
      answer: ans.num(value),
      oracle: { kind: 'limit', f: `(x^2 - ${k * k}*(${b})^2)/(x - ${k}*(${b}))`, at: a },
      seconds: 70,
      hints: [r`Para que sea continua, $c$ debe ser igual al límite de la fórmula cuando te acercas a ese punto.`],
      solution: [
        step(r`Continuidad significa que el valor en el punto coincide con el límite.`, r`c = ${lim(a, b, frac(num, r`x - ${k}y`))}`),
        step(r`Factoriza y cancela.`, r`\frac{(x - ${k}y)(x + ${k}y)}{x - ${k}y} = x + ${k}y`, { prompt: r`¿Cuánto vale $x + ${k}y$ en el punto?`, answer: ans.num(value) }),
        step(r`Sustituye.`, r`c = ${value}`),
      ],
    };
  }
  if (level === 2) {
    const c = rng.intNZ(-8, 8);
    const k = rng.intNZ(-6, 6);
    const onX = rng.bool();
    const extra = onX ? 'x^{2}y' : 'xy^{2}';
    const num = fmt.terms([[c, 'x^{2}'], [c, 'y^{2}'], [k, extra]]);
    const piece = frac(num, 'x^{2} + y^{2}');
    const bounded = onX ? r`\frac{x^{2}}{x^{2} + y^{2}}` : r`\frac{y^{2}}{x^{2} + y^{2}}`;
    const v = onX ? 'y' : 'x';
    return {
      variant: 'continuidad',
      statement: r`${intro} en el origen? ${PIECE(piece, r`(x, y) \ne (0, 0)`, r`(x, y) = (0, 0)`)}`,
      answer: ans.num(c),
      oracle: { kind: 'limit', f: `((${c})x^2 + (${c})*(2x)^2 + (${k})*${onX ? 'x^2*(2x)' : 'x*(2x)^2'})/(x^2 + (2x)^2)`, at: 0 },
      seconds: 100,
      hints: [r`Necesitas $c = \lim_{(x, y) \to (0, 0)} f(x, y)$. Separa la fracción en una constante y un resto.`],
      solution: [
        step(r`Para que sea continua, $c$ debe ser el límite en el origen. Separa la fracción.`, r`f(x, y) = ${c} ${plus(k, v, bounded)}`),
        step(r`La última fracción está entre $0$ y $1$ y $${v} \to 0$: el producto tiende a $0$.`, r`${fmt.coef(k, v)}\cdot ${bounded} \to 0`, { prompt: r`¿A qué valor tiende $${fmt.coef(k, v)}\cdot ${bounded}$ cuando $(x, y) \to (0, 0)$?`, answer: ans.num(0) }),
        step(r`Entonces:`, r`c = ${c}`),
      ],
    };
  }
  const k = rng.int(2, 9);
  const s = rng.int(1, 4);
  const arriba = rng.bool();
  const root = r`\sqrt{x^{2} + y^{2} + ${k * k}} - ${k}`;
  const quad = fmt.terms([[s, 'x^{2}'], [s, 'y^{2}']]);
  const value = arriba ? Frac.of(2 * k * s) : Frac.of(1, 2 * k * s);
  const body = arriba ? frac(quad, root) : frac(root, quad);
  const rootEx = `(sqrt(5x^2 + ${k * k}) - ${k})`;
  return {
    variant: 'continuidad',
    statement: r`${intro} en el origen? Escribe el resultado como entero o fracción simplificada. ${PIECE(body, r`(x, y) \ne (0, 0)`, r`(x, y) = (0, 0)`)}`,
    answer: ans.frac(value),
    oracle: { kind: 'limit', f: arriba ? `${s}*5x^2/${rootEx}` : `${rootEx}/(${s}*5x^2)`, at: 0 },
    seconds: 120,
    hints: [r`$c$ es el límite en el origen. Multiplica por el conjugado de la raíz.`],
    solution: [
      step(r`Continuidad en el origen: $c$ debe ser igual al límite, que sale $\frac{0}{0}$. Multiplica por el conjugado.`, r`\left(${root}\right)\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right) = x^{2} + y^{2}`),
      step(
        r`Cancela $x^{2} + y^{2}$.`,
        arriba ? r`c = \lim ${fmt.coef(s, r`\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right)`)}` : r`c = \lim \frac{1}{${fmt.coef(s, r`\left(\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}\right)`)}}`,
        { prompt: r`En el origen, ¿cuánto vale $\sqrt{x^{2} + y^{2} + ${k * k}} + ${k}$?`, answer: ans.num(2 * k) },
      ),
      step(r`Sustituye.`, r`c = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/limites-continuidad',

  lesson: {
    intro: r`El **límite** de $f(x, y)$ en $(a, b)$ es el número al que se acerca la función cuando el punto $(x, y)$ se acerca a $(a, b)$ **por cualquier camino**. Como hay infinitos caminos, si dos de ellos dan valores distintos el límite no existe. Una función es **continua** en un punto cuando el límite existe y coincide con el valor de la función.`,

    visual: {
      text: r`Mira $f(x, y) = \dfrac{xy}{x^{2} + y^{2}}$ cerca del origen. A lo largo de la recta \azul{$y = 0$} vale $\azul{0}$; a lo largo de \verde{$y = x$} vale $\verde{\tfrac{1}{2}}$; y por \rojo{$y = -x$} vale $\rojo{-\tfrac{1}{2}}$. Cada recta es una altura distinta, aunque todas llegan al mismo punto.

En la superficie se ve como un pliegue: no hay un único valor al que ir en el centro. En una variable solo hay dos lados por donde acercarse; en dos variables hay infinitos caminos, y **todos** tienen que coincidir para que exista el límite.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-3, 3],
            equalAspect: true,
            fns: [
              { expr: '0', color: 'azul' },
              { expr: 'x', color: 'verde' },
              { expr: '-x', color: 'rojo' },
            ],
            labels: [
              { x: 3, y: 0.35, text: r`f = 0`, color: 'azul' },
              { x: 2.2, y: 2.6, text: r`f = \tfrac{1}{2}`, color: 'verde' },
              { x: -2.2, y: 2.6, text: r`f = -\tfrac{1}{2}`, color: 'rojo' },
            ],
            points: [{ x: 0, y: 0, color: 'naranja', open: true }],
            alt: 'Tres rectas que pasan por el origen, cada una con el valor constante que toma la función sobre ella: cero, un medio y menos un medio.',
          }),
          caption: r`Sobre cada recta la función es constante, y los valores no coinciden: el límite no existe.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [-0.8, 0.8],
            surfaces: [{ expr: 'x*y/(x^2 + y^2)', color: 'azul' }],
            curves: [
              { x: 't', y: '0', z: '0', t: [-2, 2], color: 'azul' },
              { x: 't', y: 't', z: '0.5', t: [-2, 2], color: 'verde' },
              { x: 't', y: '-t', z: '-0.5', t: [-2, 2], color: 'rojo' },
            ],
            alt: 'Superficie retorcida que sube en dos cuadrantes y baja en los otros dos, con tres rectas horizontales a alturas cero, un medio y menos un medio que llegan al centro.',
          }),
          caption: r`Al llegar al centro, cada camino trae su propia altura.`,
        },
      ],
    },

    auditory: {
      script:
        'Con una sola variable, para acercarte a un punto solo hay dos lados: por la izquierda o por la derecha. Con dos variables estás en un plano y puedes llegar por donde quieras: en línea recta, en curva, en espiral. ' +
        'El límite existe solo si todos esos caminos te llevan al mismo número. ' +
        'Por eso, para demostrar que no existe basta con encontrar dos caminos que den resultados distintos. Prueba los ejes, después una recta cualquiera, y si todo coincide, prueba una parábola. ' +
        'Ojo: que muchos caminos coincidan no demuestra que exista. Para demostrar que sí existe hay que usar otra cosa: sustituir si la función es continua, factorizar y cancelar, usar el conjugado cuando hay raíces, o encerrarla entre dos cantidades que van al mismo número. ' +
        'Y continua significa algo sencillo: el valor en el punto es justo el valor al que se acercaban los alrededores.',
      mnemonic: 'Dos caminos distintos, no hay límite. Muchos caminos iguales, todavía no hay prueba.',
      selfTalk: '¿Por qué encontrar dos caminos con valores distintos sí demuestra algo, y encontrar dos caminos con el mismo valor no?',
    },

    reading: {
      text: r`**Definición.** $\displaystyle\lim_{(x, y) \to (a, b)} f(x, y) = L$ si $f(x, y)$ puede hacerse tan cercana a $L$ como se quiera tomando $(x, y)$ suficientemente cerca de $(a, b)$, con $(x, y) \ne (a, b)$ en el dominio de $f$. La función es **continua** en $(a, b)$ si el límite existe y es igual a $f(a, b)$.

**Procedimiento.**

1. **Sustituye.** Los polinomios y cocientes con denominador no nulo son continuos: el límite es el valor.
2. Si sale $\frac{0}{0}$, **simplifica**: factoriza y cancela, o multiplica por el conjugado.
3. Si no se simplifica, **prueba trayectorias**: ejes, rectas $y = mx$, curvas como $y = x^{2}$. Dos valores distintos implican que el límite no existe.
4. Si todas coinciden y sospechas que existe, **acótalo** con el teorema del sándwich: por ejemplo $0 \le \dfrac{x^{2}}{x^{2} + y^{2}} \le 1$.

**Notas.**

- Las trayectorias nunca demuestran que un límite existe.
- Para que la continuidad valga en un punto "de hueco", define ahí $f(a, b) = L$; si el límite no existe, no hay forma de hacerla continua.`,
      terms: [
        { term: 'Trayectoria', def: r`Camino en el plano por el que $(x, y)$ se acerca al punto.` },
        { term: 'Función continua', def: r`Función cuyo límite en cada punto de su dominio coincide con su valor.` },
        { term: 'Teorema del sándwich', def: r`Si $g \le f \le h$ cerca del punto y $g$ y $h$ tienden a $L$, entonces $f$ también.` },
      ],
    },

    kinesthetic: {
      activity: r`Gira la recta \verde{$y = mx$} con el deslizador y observa la lectura: el valor de $f(x, y) = \dfrac{xy}{x^{2} + y^{2}}$ sobre toda la recta. **Predice** antes de moverla: ¿qué valor habrá con $m = 1$? ¿Y con $m = -1$? Busca la pendiente que da el valor más grande. Después responde: ¿puede $f$ tener límite en el origen?`,
      explore: {
        params: [{ name: 'm', min: -5, max: 5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-3, 3],
          equalAspect: true,
          fns: [{ expr: 'm*x', color: 'verde' }],
          points: [{ x: 0, y: 0, color: 'naranja', open: true }],
          alt: 'Recta que pasa por el origen cuya pendiente controla el deslizador.',
        }),
        readouts: [{ label: r`Valor de $f$ sobre la recta: $\dfrac{m}{1 + m^{2}}$`, expr: 'm/(1 + m^2)', decimals: 3 }],
        prompt: r`Encuentra dos pendientes distintas que den el mismo valor y dos que den valores contrarios.`,
      },
    },

    formulas: [r`\lim_{(x, y) \to (a, b)} f(x, y) = f(a, b) \quad \text{(continuidad)}`, r`0 \le \dfrac{x^{2}}{x^{2} + y^{2}} \le 1`],

    mistakes: [
      {
        wrong: r`«Por los dos ejes sale $0$, así que el límite es $0$»`,
        right: r`Con dos caminos no basta: hay que probar otros o dar una demostración.`,
        why: r`Para $\dfrac{xy}{x^{2} + y^{2}}$ los dos ejes dan $0$, pero la recta $y = x$ da $\tfrac{1}{2}$.`,
      },
      {
        wrong: r`Sustituir en $\dfrac{x^{2} - y^{2}}{x - y}$ en $(2, 2)$ y decir «$\tfrac{0}{0} = 0$»`,
        right: r`Se cancela $x - y$ y el límite es $4$`,
        why: r`$\tfrac{0}{0}$ no es un valor: es la señal de que hay que simplificar.`,
      },
    ],

    realWorld: r`La continuidad garantiza que un pequeño error al medir la posición produce un pequeño cambio en la temperatura o la presión calculada, lo que hace fiables las mediciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'trayectoria':
        return trayectoria(rng, level);
      case 'decidir':
        return decidir(rng, level);
      case 'continuidad':
        return continuidad(rng, level);
      default:
        return calcular(rng, level);
    }
  },
});
