/**
 * Funciones de dos y tres variables: evaluar, hallar el dominio y el rango.
 */
import { defineTopic, r, ans, step, fmt, ex, tex, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['evaluar', 'puntos-dominio', 'frontera-dominio', 'rango'] as const;
type Variant = (typeof VARIANTS)[number];

/** Término «(x - h)^2» en LaTeX (o `x^{2}` si h = 0). */
const sqTex = (v: string, h: number): string => (h === 0 ? `${v}^{2}` : `(${fmt.linear(1, -h, v)})^{2}`);
/** Lo mismo en sintaxis del motor. */
const sqEx = (v: string, h: number): string => (h === 0 ? `${v}^2` : `(${ex.linear(1, -h, v)})^2`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar                                                        */
/* -------------------------------------------------------------------------- */

function evaluarPolinomio(rng: Rng): Problem {
  let a = 2, b = -1, c = 3, p = 2, q = -1;
  for (let i = 0; i < 50; i++) {
    a = rng.intNZ(-4, 4);
    b = rng.intNZ(-4, 4);
    c = rng.intNZ(-6, 6);
    p = rng.intNZ(-3, 3);
    q = rng.intNZ(-3, 3);
    if (a * p * p * q + b * p * q + c !== 0) break;
  }
  const t1 = a * p * p * q;
  const t2 = b * p * q;
  const value = t1 + t2 + c;
  const fTex = fmt.terms([[a, 'x^{2}y'], [b, 'xy'], [c, '']]);
  return {
    variant: 'evaluar',
    statement: r`Sea $f(x, y) = ${fTex}$. Calcula $f(${p}, ${q})$.`,
    answer: ans.num(value),
    oracle: { kind: 'value', expr: ex.terms([[a, 'x^2*y'], [b, 'x*y'], [c, '']]), at: { x: p, y: q } },
    seconds: 45,
    hints: [r`El primer número del par sustituye a $x$ y el segundo a $y$. Encierra entre paréntesis los números negativos.`],
    solution: [
      step(r`Sustituye $x = ${p}$ y $y = ${q}$ en todas las apariciones, con paréntesis.`, r`f(${p}, ${q}) = ${a}\,(${p})^{2}(${q}) ${fmt.signed(b)}\,(${p})(${q}) ${fmt.signed(c)}`),
      step(r`Calcula cada término por separado: primero la potencia y después los productos.`, r`f(${p}, ${q}) = ${fmt.num(t1)} ${fmt.signed(t2)} ${fmt.signed(c)}`, {
        prompt: r`¿Cuánto vale el primer término, $${a}\,x^{2}y$, en $(x, y) = (${p}, ${q})$?`,
        answer: ans.num(t1),
      }),
      step(r`Suma los términos.`, r`f(${p}, ${q}) = ${fmt.num(value)}`),
    ],
  };
}

function evaluarCociente(rng: Rng): Problem {
  let p = 3, q = 1, a = 2, b = 1;
  for (let i = 0; i < 60; i++) {
    p = rng.intNZ(-5, 5);
    q = rng.intNZ(-5, 5);
    a = rng.intNZ(-4, 4);
    b = rng.int(1, 4);
    if (p + a * q !== 0 && p !== q && p * p + b * q * q < 120) break;
  }
  const nume = p * p + b * q * q;
  const den = p + a * q === 0 ? 1 : p + a * q;
  const value = Frac.of(nume, den);
  const numTex = fmt.terms([[1, 'x^{2}'], [b, 'y^{2}']]);
  const denTex = fmt.terms([[1, 'x'], [a, 'y']]);
  return {
    variant: 'evaluar',
    statement: r`Sea $f(x, y) = \dfrac{${numTex}}{${denTex}}$. Calcula $f(${p}, ${q})$ y escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: `(x^2 + ${b}y^2)/(x + (${a})*y)`, at: { x: p, y: q } },
    seconds: 70,
    hints: [r`Calcula por separado el numerador y el denominador con $x = ${p}$, $y = ${q}$, y al final simplifica.`],
    solution: [
      step(r`Sustituye en el numerador.`, r`(${p})^{2} + ${b}\,(${q})^{2} = ${nume}`, { prompt: r`¿Cuánto vale el numerador?`, answer: ans.num(nume) }),
      step(r`Sustituye en el denominador. Si diera $0$, el punto no estaría en el dominio.`, r`(${p}) ${fmt.signed(a)}\,(${q}) = ${den}`, { prompt: r`¿Cuánto vale el denominador?`, answer: ans.num(den) }),
      step(r`Divide y simplifica.`, r`f(${p}, ${q}) = ${fmt.num(value)}`),
    ],
  };
}

const QUADS: [number, number, number, number][] = [
  [1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 10, 11, 15],
];

function evaluarTres(rng: Rng): Problem {
  const [a0, b0, c0, n] = rng.pick(QUADS);
  const perm = rng.shuffle([a0, b0, c0]).map((v) => v * rng.sign());
  const [p, q, s] = perm as [number, number, number];
  const k = rng.int(1, 6);
  const m = rng.intNZ(-4, 4);
  const prod = p * q;
  const value = Frac.of(prod + m * s, n + k);
  if (value.isZero()) return evaluarTres(rng);
  const numTex = fmt.terms([[1, 'xy'], [m, 'z']]);
  return {
    variant: 'evaluar',
    statement: r`Sea $g(x, y, z) = \dfrac{${numTex}}{${k} + \sqrt{x^{2} + y^{2} + z^{2}}}$. Calcula $g(${p}, ${q}, ${s})$ y escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: `(x*y + (${m})*z)/(${k} + sqrt(x^2 + y^2 + z^2))`, at: { x: p, y: q, z: s } },
    seconds: 100,
    hints: [r`Con tres variables se hace igual: el orden del punto es $(x, y, z)$. Calcula primero lo que está dentro de la raíz.`],
    solution: [
      step(r`Calcula lo de dentro de la raíz: todos los cuadrados salen positivos.`, r`(${p})^{2} + (${q})^{2} + (${s})^{2} = ${n * n}, \qquad \sqrt{${n * n}} = ${n}`, { prompt: r`¿Cuánto vale la raíz?`, answer: ans.num(n) }),
      step(r`Calcula el numerador con cuidado de los signos.`, r`(${p})(${q}) ${fmt.signed(m)}\,(${s}) = ${prod + m * s}`),
      step(r`El denominador es $${k} + ${n} = ${n + k}$. Divide y simplifica.`, r`g(${p}, ${q}, ${s}) = ${fmt.num(value)}`),
    ],
  };
}

function evaluar(rng: Rng, level: Level): Problem {
  if (level === 1) return evaluarPolinomio(rng);
  if (level === 2) return evaluarCociente(rng);
  return evaluarTres(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿qué puntos están en el dominio?                               */
/* -------------------------------------------------------------------------- */

interface Region {
  fTex: string;
  condTex: string;
  whyTex: string;
  inside: (x: number, y: number) => boolean;
  /** Puntos sobre la frontera (o donde falla alguna condición). */
  edge: [number, number][];
}

function region(rng: Rng, level: Level): Region {
  if (level === 1) {
    const m = rng.intNZ(-2, 2);
    const b = rng.int(-3, 3);
    const root = rng.bool();
    const g = (x: number, y: number): number => y - m * x - b;
    const lin = fmt.linear(m, b, 'x');
    const edge: [number, number][] = [-2, -1, 0, 1, 2].map((x) => [x, m * x + b]);
    return root
      ? {
          fTex: r`\sqrt{y - (${lin})}`,
          condTex: r`y - (${lin}) \ge 0`,
          whyTex: r`Lo que está dentro de una raíz cuadrada no puede ser negativo (puede ser cero).`,
          inside: (x, y) => g(x, y) >= 0,
          edge,
        }
      : {
          fTex: r`\ln\bigl(y - (${lin})\bigr)`,
          condTex: r`y - (${lin}) > 0`,
          whyTex: r`El logaritmo solo acepta números estrictamente positivos: el cero queda fuera.`,
          inside: (x, y) => g(x, y) > 0,
          edge,
        };
  }
  if (level === 2) {
    const n = rng.pick([5, 10, 13, 25]);
    const pts: Record<number, [number, number][]> = {
      5: [[1, 2], [-2, 1], [2, -1], [-1, -2]],
      10: [[1, 3], [-3, 1], [3, -1], [-1, -3]],
      13: [[2, 3], [-3, 2], [3, -2], [-2, -3]],
      25: [[3, 4], [-4, 3], [0, 5], [-5, 0], [4, -3]],
    };
    const kind = rng.pick(['raiz', 'log', 'inverso'] as const);
    const sum = 'x^{2} + y^{2}';
    if (kind === 'raiz') {
      return {
        fTex: r`\sqrt{${n} - x^{2} - y^{2}}`,
        condTex: r`${sum} \le ${n}`,
        whyTex: r`El radicando debe ser mayor o igual que cero: $${n} - x^{2} - y^{2} \ge 0$.`,
        inside: (x, y) => x * x + y * y <= n,
        edge: pts[n]!,
      };
    }
    if (kind === 'log') {
      return {
        fTex: r`\ln\left(x^{2} + y^{2} - ${n}\right)`,
        condTex: r`${sum} > ${n}`,
        whyTex: r`El argumento del logaritmo debe ser positivo: $x^{2} + y^{2} - ${n} > 0$.`,
        inside: (x, y) => x * x + y * y > n,
        edge: pts[n]!,
      };
    }
    return {
      fTex: r`\dfrac{1}{\sqrt{${n} - x^{2} - y^{2}}}`,
      condTex: r`${sum} < ${n}`,
      whyTex: r`El radicando debe ser positivo: no puede ser negativo y, como está en el denominador, tampoco cero.`,
      inside: (x, y) => x * x + y * y < n,
      edge: pts[n]!,
    };
  }
  const k = rng.int(-2, 2);
  if (rng.bool()) {
    const c = rng.int(-3, 1);
    const inner = fmt.terms([[1, 'y'], [-1, 'x^{2}'], [-c, '']]);
    const par = fmt.terms([[1, 'x^{2}'], [c, '']]);
    return {
      fTex: r`\dfrac{\sqrt{${inner}}}{${fmt.linear(1, -k, 'x')}}`,
      condTex: r`y \ge ${par} \quad\text{y}\quad x \ne ${k}`,
      whyTex: r`Hay dos condiciones a la vez: el radicando no puede ser negativo y el denominador no puede ser cero.`,
      inside: (x, y) => y - x * x - c >= 0 && x !== k,
      edge: [[k, k * k + c + 2], [1, 1 + c], [-1, 1 + c], [2, 4 + c], [-2, 4 + c], [0, c]],
    };
  }
  const s = rng.sign();
  const xy = s === 1 ? 'xy' : '-xy';
  return {
    fTex: r`\ln(${xy}) + \dfrac{1}{${fmt.linear(1, -(k || 1), 'x')}}`,
    condTex: r`${xy} > 0 \quad\text{y}\quad x \ne ${k || 1}`,
    whyTex: r`El logaritmo exige un argumento positivo y la fracción exige un denominador distinto de cero.`,
    inside: (x, y) => s * x * y > 0 && x !== (k || 1),
    edge: [[k || 1, s * (k || 1)], [k || 1, s * 2 * (k || 1)], [0, 2], [3, 0], [-2, 0], [0, -1]],
  };
}

function puntosDominio(rng: Rng, level: Level): Problem {
  let reg = region(rng, level);
  let points: [number, number][] = [];
  let correct: number[] = [];
  for (let i = 0; i < 100; i++) {
    const chosen: [number, number][] = [];
    const add = (p: [number, number]): void => {
      if (!chosen.some((q) => q[0] === p[0] && q[1] === p[1])) chosen.push(p);
    };
    add(rng.pick(reg.edge));
    const want = (inside: boolean, count: number): void => {
      let got = 0;
      for (let j = 0; j < 80 && got < count; j++) {
        const p: [number, number] = [rng.int(-4, 4), rng.int(-5, 5)];
        const before = chosen.length;
        if (reg.inside(p[0], p[1]) === inside) add(p);
        if (chosen.length > before) got++;
      }
    };
    want(true, 2);
    want(false, 2);
    points = rng.shuffle(chosen);
    correct = points.map((p, j) => (reg.inside(p[0], p[1]) ? j : -1)).filter((j) => j >= 0);
    if (points.length === 5 && correct.length >= 1 && correct.length < 5) break;
    reg = region(rng, level);
  }
  const labels = points.map((p) => `$${fmt.point(p[0], p[1])}$`);
  const yes = correct.map((j) => labels[j]!);
  const no = labels.filter((_, j) => !correct.includes(j));
  return {
    variant: 'puntos-dominio',
    statement: r`Sea $f(x, y) = ${reg.fTex}$. Selecciona **todos** los puntos que pertenecen al dominio de $f$.`,
    answer: ans.multichoice(labels, correct),
    seconds: level === 1 ? 60 : level === 2 ? 80 : 110,
    hints: [
      r`Primero escribe qué condición debe cumplir $(x, y)$ para que la fórmula dé un número real.`,
      r`Después prueba cada punto en la condición. Pon especial atención a los que dan exactamente cero.`,
    ],
    solution: [
      step(reg.whyTex, reg.condTex),
      step(r`Sustituye cada punto en la condición. La cumplen: ${fmt.list(yes)}.`, undefined, {
        prompt: r`¿El punto $${fmt.point(points[0]![0], points[0]![1])}$ cumple la condición?`,
        answer: ans.trueFalse(correct.includes(0)),
      }),
      step(r`No la cumplen: ${fmt.list(no)}. El dominio está formado solo por los puntos que sí la cumplen.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la frontera del dominio                                        */
/* -------------------------------------------------------------------------- */

function fronteraRecta(rng: Rng): Problem {
  const m = rng.intNZ(-5, 5);
  const b = rng.intNZ(-7, 7);
  const c = rng.pick([1, 1, 2, 3]);
  const kind = rng.pick(['raiz-mayor', 'raiz-menor', 'log-mayor', 'log-menor'] as const);
  const mayor = kind.endsWith('mayor');
  const root = kind.startsWith('raiz');
  const cy = fmt.coef(c, 'y');
  const lin = fmt.linear(c * m, c * b, 'x');
  const rest = fmt.terms([[-c * m, 'x'], [-c * b, '']]);
  const inner = mayor ? r`${cy} ${rest.startsWith('-') ? rest : `+ ${rest}`}` : r`${lin} - ${cy}`;
  const fTex = root ? r`\sqrt{${inner}}` : r`\ln\left(${inner}\right)`;
  const op = root ? (mayor ? r`\ge` : r`\le`) : mayor ? '>' : '<';
  const g = ex.linear(m, b, 'x');
  return {
    variant: 'frontera-dominio',
    statement: r`El dominio de $f(x, y) = ${fTex}$ es el conjunto de puntos con $y ${op} g(x)$. Escribe la expresión $g(x)$.`,
    answer: ans.expr(g, { vars: ['x'] }),
    oracle: { kind: 'equiv', expr: `(${ex.linear(c * m, c * b, 'x')})/${c}`, vars: ['x'] },
    seconds: 60,
    hints: [r`Plantea la condición: lo de dentro ${root ? 'de la raíz debe ser mayor o igual que cero' : 'del logaritmo debe ser positivo'}. Luego despeja $y$.`],
    solution: [
      step(
        root ? r`El radicando no puede ser negativo.` : r`El argumento del logaritmo debe ser positivo.`,
        r`${inner} ${root ? r`\ge` : '>'} 0`,
      ),
      step(
        r`Deja el término con $y$ solo de un lado${c === 1 ? '' : r` y divide entre $${c}$ (es positivo, así que el sentido no cambia)`}.`,
        r`y ${op} ${tex(g)}`,
        { prompt: r`Al despejar $y$, ¿cuál es el coeficiente de $x$?`, answer: ans.num(m) },
      ),
      step(r`Por tanto la frontera del dominio es la recta $y = g(x)$${root ? ', que sí pertenece al dominio' : ', que no pertenece al dominio'}.`, r`g(x) = ${tex(g)}`),
    ],
  };
}

function fronteraCirculo(rng: Rng): Problem {
  const R = rng.int(2, 9);
  const h = rng.intNZ(-4, 4);
  const onX = rng.bool();
  const kind = rng.pick(['raiz', 'log-dentro', 'log-fuera'] as const);
  const xs = sqTex('x', onX ? h : 0);
  const ys = sqTex('y', onX ? 0 : h);
  const n = R * R;
  const inside = r`${n} - ${xs} - ${ys}`;
  const outside = r`${xs} + ${ys} - ${n}`;
  const fTex = kind === 'raiz' ? r`\sqrt{${inside}}` : kind === 'log-dentro' ? r`\ln\left(${inside}\right)` : r`\ln\left(${outside}\right)`;
  const lhs = `${sqEx('x', onX ? h : 0)} + ${sqEx('y', onX ? 0 : h)}`;
  const condOp = kind === 'raiz' ? r`\le` : kind === 'log-dentro' ? '<' : '>';
  const where = kind === 'log-fuera' ? 'fuera' : 'dentro';
  return {
    variant: 'frontera-dominio',
    statement: r`La frontera del dominio de $f(x, y) = ${fTex}$ es una circunferencia. Escribe su ecuación.`,
    answer: ans.eq(lhs, String(n), 'implicit', ['x', 'y']),
    seconds: 60,
    hints: [r`La frontera está donde lo de dentro ${kind === 'raiz' ? 'de la raíz' : 'del logaritmo'} vale exactamente cero.`],
    solution: [
      step(
        kind === 'raiz' ? r`El radicando no puede ser negativo.` : r`El argumento del logaritmo debe ser positivo.`,
        r`${kind === 'log-fuera' ? outside : inside} ${kind === 'raiz' ? r`\ge` : '>'} 0`,
      ),
      step(r`Reordena dejando los cuadrados juntos.`, r`${xs} + ${ys} ${condOp} ${n}`, { prompt: r`¿Cuál es el radio de la circunferencia frontera?`, answer: ans.num(R) }),
      step(
        r`La frontera se obtiene con la igualdad. Es una circunferencia de radio $${R}$ y el dominio está ${where} de ella${kind === 'raiz' ? ', borde incluido' : ', sin el borde'}.`,
        r`${xs} + ${ys} = ${n}`,
      ),
    ],
  };
}

function fronteraParabola(rng: Rng): Problem {
  const a = rng.pick([1, -1, 2, -2]);
  const b = rng.intNZ(-4, 4);
  const c = rng.int(-5, 5);
  const enX = rng.bool();
  const indep = enX ? 'x' : 'y';
  const dep = enX ? 'y' : 'x';
  const gTex = fmt.terms([[a, `${indep}^{2}`], [b, indep], [c, '']]);
  const g = ex.terms([[a, `${indep}^2`], [b, indep], [c, '']]);
  const root = rng.bool();
  const inner = fmt.terms([[1, dep], [-a, `${indep}^{2}`], [-b, indep], [-c, '']]);
  const fTex = root ? r`\sqrt{${inner}}` : r`\ln\left(${inner}\right)`;
  const op = root ? r`\ge` : '>';
  return {
    variant: 'frontera-dominio',
    statement: r`El dominio de $f(x, y) = ${fTex}$ es el conjunto de puntos con $${dep} ${op} g(${indep})$. Escribe la expresión $g(${indep})$.`,
    answer: ans.expr(g, { vars: [indep] }),
    seconds: 75,
    hints: [r`Escribe la condición que debe cumplir lo de dentro ${root ? 'de la raíz' : 'del logaritmo'} y despeja $${dep}$.`],
    solution: [
      step(root ? r`El radicando no puede ser negativo.` : r`El argumento del logaritmo debe ser positivo.`, r`${inner} ${op} 0`),
      step(r`Pasa al otro lado todos los términos que no tienen $${dep}$, cambiándoles el signo.`, r`${dep} ${op} ${gTex}`, {
        prompt: r`¿Cuál es el coeficiente de $${indep}^{2}$ en $g(${indep})$?`,
        answer: ans.num(a),
      }),
      step(r`La frontera es la parábola $${dep} = g(${indep})$, ${root ? 'que forma parte del dominio' : 'que no forma parte del dominio'}.`, r`g(${indep}) = ${gTex}`),
    ],
  };
}

function fronteraDominio(rng: Rng, level: Level): Problem {
  if (level === 1) return fronteraRecta(rng);
  if (level === 2) return fronteraCirculo(rng);
  return fronteraParabola(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rango                                                          */
/* -------------------------------------------------------------------------- */

interface Range {
  fTex: string;
  value: string;
  latex: string;
  hint: string;
  solution: Problem['solution'];
  name: string;
}

function rangoDatos(rng: Rng, level: Level): Range {
  if (level === 1) {
    const c = rng.intNZ(-9, 9);
    const up = rng.bool();
    const a = rng.int(1, 4);
    const b = rng.int(1, 4);
    const s = up ? 1 : -1;
    const fTex = fmt.terms([[c, ''], [s * a, 'x^{2}'], [s * b, 'y^{2}']]);
    const value = up ? ex.interval(c, 'inf', true, false) : ex.interval('-inf', c, false, true);
    const latex = up ? fmt.interval(c, 'inf', true, false) : fmt.interval('-inf', c, false, true);
    const q = fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']]);
    return {
      name: 'f(x, y)',
      fTex,
      value,
      latex,
      hint: r`¿Qué valores puede tomar $${q}$? Luego mira qué le hace el resto de la fórmula.`,
      solution: [
        step(r`Los cuadrados nunca son negativos, y juntos pueden tomar cualquier valor desde $0$ en adelante.`, r`${q} \ge 0`),
        step(
          up ? r`Al sumar $${c}$, el valor más pequeño es $${c}$ (en el origen) y no hay máximo.` : r`El signo menos voltea los valores: el más grande es $${c}$ (en el origen) y no hay mínimo.`,
          up ? r`f(x, y) \ge ${c}` : r`f(x, y) \le ${c}`,
          { prompt: r`¿Cuánto vale $f(0, 0)$?`, answer: ans.num(c) },
        ),
        step(r`El rango es el conjunto de valores alcanzados.`, latex),
      ],
    };
  }
  if (level === 2) {
    const R = rng.int(2, 6);
    const c = rng.int(-6, 6);
    const n = R * R;
    const kind = rng.pick(['semiesfera', 'semiesfera-neg', 'campana'] as const);
    if (kind === 'campana') {
      const k = rng.int(2, 8);
      const fTex = fmt.terms([[k, 'e^{-x^{2} - y^{2}}'], [c, '']]);
      const value = ex.interval(c, c + k, false, true);
      const latex = fmt.interval(c, c + k, false, true);
      return {
        name: 'f(x, y)',
        fTex,
        value,
        latex,
        hint: r`El exponente $-x^{2} - y^{2}$ es $0$ en el origen y puede ser tan negativo como quieras. ¿Qué le pasa a la exponencial?`,
        solution: [
          step(r`El exponente es menor o igual que cero, así que la exponencial queda entre $0$ (sin alcanzarlo) y $1$ (en el origen).`, r`0 < e^{-x^{2} - y^{2}} \le 1`),
          step(r`Multiplica por $${k}$${c === 0 ? '' : r` y suma $${c}$`}.`, r`${c} < f(x, y) \le ${c + k}`, { prompt: r`¿Cuál es el valor máximo de $f$?`, answer: ans.num(c + k) }),
          step(r`El extremo inferior no se alcanza y el superior sí.`, latex),
        ],
      };
    }
    const s = kind === 'semiesfera' ? 1 : -1;
    const root = r`\sqrt{${n} - x^{2} - y^{2}}`;
    const fTex = c === 0 ? (s === 1 ? root : `-${root}`) : `${c} ${s === 1 ? '+' : '-'} ${root}`;
    const lo = s === 1 ? c : c - R;
    const hi = s === 1 ? c + R : c;
    const latex = fmt.interval(lo, hi, true, true);
    return {
      name: 'f(x, y)',
      fTex,
      value: ex.interval(lo, hi, true, true),
      latex,
      hint: r`Primero averigua entre qué valores se mueve la raíz dentro del dominio.`,
      solution: [
        step(r`En el dominio $x^{2} + y^{2} \le ${n}$, el radicando va de $0$ (en el borde) a $${n}$ (en el origen).`, r`0 \le ${root} \le ${R}`, { prompt: r`¿Cuál es el valor más grande de la raíz?`, answer: ans.num(R) }),
        step(s === 1 ? r`Se suma la raíz${c === 0 ? '' : r` a $${c}$`}.` : r`La raíz va restando${c === 0 ? '' : r` a $${c}$`}, así que los extremos se invierten.`, r`${lo} \le f(x, y) \le ${hi}`),
        step(r`Ambos extremos se alcanzan.`, latex),
      ],
    };
  }
  const k = rng.int(2, 9);
  const kind = rng.pick(['reciproco', 'logaritmo', 'esfera'] as const);
  if (kind === 'reciproco') {
    const m = rng.int(1, 12);
    const top = Frac.of(m, k);
    const latex = r`\left(0, ${fmt.num(top)}\right]`;
    return {
      name: 'f(x, y)',
      fTex: r`\dfrac{${m}}{x^{2} + y^{2} + ${k}}`,
      value: ex.interval(0, top, false, true),
      latex,
      hint: r`¿Cuál es el denominador más pequeño posible? ¿Qué pasa con la fracción cuando el denominador crece sin límite?`,
      solution: [
        step(r`El denominador es al menos $${k}$ y puede ser tan grande como quieras.`, r`x^{2} + y^{2} + ${k} \ge ${k}`),
        step(r`La fracción es máxima cuando el denominador es mínimo, en el origen.`, r`f(0, 0) = ${fmt.num(top)}`, { prompt: r`¿Cuál es el valor máximo de $f$?`, answer: ans.frac(top) }),
        step(r`Al alejarte del origen, $f$ se acerca a $0$ pero siempre es positiva.`, latex),
      ],
    };
  }
  if (kind === 'logaritmo') {
    const c = rng.int(-5, 5);
    const fTex = c === 0 ? r`\ln\left(x^{2} + y^{2} + ${k}\right)` : r`\ln\left(x^{2} + y^{2} + ${k}\right) ${fmt.signed(c)}`;
    const low = c === 0 ? `ln(${k})` : `ln(${k}) ${c > 0 ? '+' : '-'} ${Math.abs(c)}`;
    const lowTex = c === 0 ? r`\ln ${k}` : r`\ln ${k} ${fmt.signed(c)}`;
    const latex = r`\left[${lowTex}, \infty\right)`;
    return {
      name: 'f(x, y)',
      fTex,
      value: `[${low}, inf)`,
      latex,
      hint: r`El logaritmo es creciente: el valor más pequeño de $f$ aparece con el argumento más pequeño.`,
      solution: [
        step(r`El argumento es al menos $${k}$ (en el origen) y no tiene tope.`, r`x^{2} + y^{2} + ${k} \ge ${k}`),
        step(r`Como el logaritmo es creciente, el mínimo de $f$ está en el origen y no hay máximo.`, r`f(x, y) \ge ${lowTex}`, {
          prompt: r`¿Cuál es el valor más pequeño del argumento del logaritmo?`,
          answer: ans.num(k),
        }),
        step(r`El rango empieza en ese mínimo, que sí se alcanza.`, latex),
      ],
    };
  }
  const R = rng.int(2, 9);
  const m = rng.intNZ(-3, 3);
  const root = r`\sqrt{${R * R} - x^{2} - y^{2} - z^{2}}`;
  const lo = m > 0 ? 0 : m * R;
  const hi = m > 0 ? m * R : 0;
  const latex = fmt.interval(lo, hi, true, true);
  return {
    name: 'g(x, y, z)',
    fTex: fmt.terms([[m, root]]),
    value: ex.interval(lo, hi, true, true),
    latex,
    hint: r`Con tres variables el razonamiento es el mismo: averigua primero entre qué valores se mueve la raíz.`,
    solution: [
      step(r`El dominio es la bola $x^{2} + y^{2} + z^{2} \le ${R * R}$. En ella la raíz va de $0$ a $${R}$.`, r`0 \le ${root} \le ${R}`, {
        prompt: r`¿Cuál es el valor más grande de la raíz?`,
        answer: ans.num(R),
      }),
      step(m === 1 ? r`La función es la raíz misma.` : r`Multiplica la desigualdad por $${m}$${m < 0 ? ' (al ser negativo, se voltea)' : ''}.`, r`${lo} \le g(x, y, z) \le ${hi}`),
      step(r`Ambos extremos se alcanzan.`, latex),
    ],
  };
}

function rango(rng: Rng, level: Level): Problem {
  const d = rangoDatos(rng, level);
  return {
    variant: 'rango',
    statement: r`Halla el rango de $${d.name} = ${d.fTex}$. Escríbelo en notación de intervalos.`,
    answer: ans.interval(d.value),
    answerLatex: d.latex,
    seconds: level === 1 ? 50 : level === 2 ? 70 : 90,
    hints: [d.hint],
    solution: d.solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/funciones-varias-variables',

  lesson: {
    intro: r`Una función de dos variables recibe un **par** de números $(x, y)$ y devuelve un solo número $z = f(x, y)$; una de tres variables recibe una terna $(x, y, z)$. Sirven para describir cantidades que dependen de varias cosas a la vez, como la temperatura de cada punto de una placa. El **dominio** reúne las entradas permitidas y el **rango**, los valores que salen.`,

    visual: {
      text: r`El dominio de una función de dos variables ya no es un intervalo: es una **región del plano**. Para $f(x, y) = \sqrt{4 - x^{2} - y^{2}}$ es el disco \azul{azul}: todos los puntos con $\azul{x^{2} + y^{2} \le 4}$. La circunferencia \rojo{roja} es la frontera, donde el radicando vale cero.

La segunda figura es la gráfica $z = f(x, y)$: sobre cada punto del disco se levanta una altura. Forman media esfera: la altura más baja es $0$ (en el borde) y la más alta es $2$ (sobre el origen). Ese intervalo de alturas es el rango, $[0, 2]$.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-3, 3],
            equalAspect: true,
            areas: [{ expr: 'sqrt(4 - x^2)', expr2: '-sqrt(4 - x^2)', from: -2, to: 2, color: 'azul' }],
            implicit: [{ expr: 'x^2 + y^2 - 4', color: 'rojo' }],
            points: [
              { x: 1, y: 1, label: r`f = \sqrt{2}`, color: 'verde' },
              { x: 3, y: 1, label: r`\text{fuera}`, color: 'naranja', open: true },
            ],
            alt: 'Disco sombreado de radio dos centrado en el origen. Un punto verde está dentro del disco y un punto naranja hueco está fuera.',
          }),
          caption: r`El punto \verde{verde} $(1, 1)$ está en el dominio; el \naranja{naranja} $(3, 1)$ no, porque daría $\sqrt{-6}$.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 2.5],
            surfaces: [{ expr: 'sqrt(4 - x^2 - y^2)', color: 'azul' }],
            points: [{ at: [0, 0, 2], label: r`(0, 0, 2)`, color: 'rojo' }],
            alt: 'Media esfera de radio dos apoyada en el plano xy, con su punto más alto marcado sobre el origen.',
          }),
          caption: r`Las alturas van de $0$ a $2$: ese es el rango.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una máquina que pide dos ingredientes y entrega un solo resultado. Le das equis y ye, y te devuelve un número. ' +
        'Por ejemplo, la temperatura de una mesa depende de qué tan a la derecha y qué tan al fondo pongas el termómetro. ' +
        'Evaluar es fácil: el primer número del par va en el lugar de equis y el segundo en el lugar de ye. ' +
        'Para el dominio pregúntate qué parejas están prohibidas. Recuerda los tres avisos de siempre: no dividir entre cero, no sacar raíz cuadrada de un negativo y no pedir logaritmo de cero o de un negativo. ' +
        'La diferencia es que ahora las parejas permitidas forman una región del plano, como un disco o medio plano. ' +
        'Y para el rango pregúntate qué resultados pueden salir: cuál es el más pequeño, cuál el más grande y si de verdad se alcanzan. Dominio son las entradas, rango son las salidas.',
      mnemonic: 'Dominio: lo que puede entrar. Rango: lo que puede salir.',
      selfTalk: '¿Por qué el dominio de una función de dos variables es una región del plano y no un intervalo?',
    },

    reading: {
      text: r`**Definición.** Una función de dos variables $f$ asigna a cada par $(x, y)$ de un conjunto $D \subseteq \R^{2}$ un único número real $f(x, y)$. Con tres variables, $D \subseteq \R^{3}$. El conjunto $D$ es el **dominio** y el **rango** es $\{f(P) : P \in D\}$. La **gráfica** de $f(x, y)$ es la superficie $z = f(x, y)$.

**Procedimiento.**

1. **Evaluar:** sustituye cada variable por su número, en el orden del punto y con paréntesis.
2. **Dominio:** si no se indica, es el mayor conjunto donde la fórmula da un número real. Impón denominadores distintos de $0$, radicandos de índice par $\ge 0$ y argumentos de logaritmo $> 0$; todas las condiciones a la vez.
3. **Frontera:** cambia la desigualdad por igualdad y decide si esos puntos entran.
4. **Rango:** acota las partes de la fórmula (por ejemplo $x^{2} + y^{2} \ge 0$) y comprueba qué extremos se alcanzan.

**Notas.**

- Con $\ge$ o $\le$ la frontera pertenece al dominio; con $>$ o $<$, no.
- La función de tres variables no se puede graficar en el espacio de tres dimensiones, pero su dominio sí: es una región del espacio.`,
      terms: [
        { term: 'Dominio', def: r`Conjunto de entradas $(x, y)$ o $(x, y, z)$ para las que la función está definida.` },
        { term: 'Rango', def: r`Conjunto de todos los valores que toma la función.` },
        { term: 'Frontera', def: r`Borde de una región; en los dominios suele ser donde una condición pasa a ser igualdad.` },
      ],
    },

    kinesthetic: {
      activity: r`La circunferencia marca la frontera del dominio de $f(x, y) = \sqrt{a - x^{2} - y^{2}}$. Mueve el punto con $p$ y $q$ hasta que quede dentro, sobre el borde y fuera, y observa el radicando. **Predice** antes de mover $a$: ¿qué le pasa al disco si $a$ aumenta? ¿Qué puntos entran? Termina diciendo con tus palabras cuál es el rango en función de $a$.`,
      explore: {
        params: [
          { name: 'a', min: 1, max: 16, step: 1, value: 4 },
          { name: 'p', min: -4, max: 4, step: 0.5, value: 1 },
          { name: 'q', min: -4, max: 4, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-4.5, 4.5],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - a', color: 'rojo' }],
          areas: [{ expr: 'sqrt(a - x^2)', expr2: '-sqrt(a - x^2)', from: '-sqrt(a)', to: 'sqrt(a)', color: 'azul' }],
          points: [{ x: 'p', y: 'q', label: r`(p, q)`, color: 'verde' }],
          alt: 'Disco sombreado centrado en el origen cuyo tamaño depende de a, y un punto que se mueve con p y q.',
        }),
        readouts: [
          { label: r`Radicando $a - p^{2} - q^{2}$ (si es negativo, el punto está fuera)`, expr: 'a - p^2 - q^2', decimals: 2 },
          { label: r`Valor máximo $\sqrt{a}$`, expr: 'sqrt(a)', decimals: 3 },
        ],
        prompt: r`Encuentra dos puntos distintos donde el radicando valga exactamente $0$.`,
      },
    },

    formulas: [r`\sqrt{g(x, y)}: \ g(x, y) \ge 0`, r`\ln g(x, y): \ g(x, y) > 0`, r`\dfrac{h}{g(x, y)}: \ g(x, y) \ne 0`],

    mistakes: [
      {
        wrong: r`Si $f(x, y) = x - 2y$, entonces $f(3, 5) = 5 - 2\cdot 3 = -1$`,
        right: r`$f(3, 5) = 3 - 2\cdot 5 = -7$`,
        why: r`El par está ordenado: el primer número es $x$ y el segundo es $y$.`,
      },
      {
        wrong: r`El dominio de $\ln(9 - x^{2} - y^{2})$ es $x^{2} + y^{2} \le 9$`,
        right: r`Es $x^{2} + y^{2} < 9$`,
        why: r`$\ln 0$ no existe: con un logaritmo la frontera queda fuera.`,
      },
    ],

    realWorld: r`Los mapas del tiempo son funciones de dos variables (temperatura o presión en cada lugar), y el volumen de un cilindro, $V(r, h) = \pi r^{2}h$, depende de su radio y de su altura.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'puntos-dominio':
        return puntosDominio(rng, level);
      case 'frontera-dominio':
        return fronteraDominio(rng, level);
      case 'rango':
        return rango(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
