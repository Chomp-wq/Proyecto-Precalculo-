/**
 * Regla de la cadena en varias variables, con diagramas de árbol.
 */
import { defineTopic, r, ans, step, fmt, ex, graph } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { asInt, at2, d, mono, toEx, toTex, value, wave, type Mono, type Term } from './_derivadas-parciales-b';

const VARIANTS = ['una-variable', 'dos-variables', 'datos', 'arbol'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

const st = (c: number, s = 0, t = 0): Term => ({ c, m: { s, t } as Mono });
const withFn = (c: number, g: 'exp' | 'sin', k: number, s = 0): Term => ({ c, m: { s }, g, u: [st(k, 0, 1)] });

function outer(rng: Rng, level: Level): Term[] {
  const a = rng.intNZ(-4, 4);
  const b = rng.intNZ(-4, 4);
  if (level === 1) {
    return rng.pick([
      [mono(a, 2, 0), mono(b, 0, 2)],
      [mono(a, 1, 1), mono(b, 1, 0)],
      [mono(a, 2, 0), mono(b, 0, 1)],
      [mono(a, 1, 1), mono(b, 0, 2)],
    ]);
  }
  return rng.pick([
    [mono(a, 2, 1), mono(b, 0, 2)],
    [mono(a, 1, 2), mono(b, 2, 0)],
    [mono(a, 3, 0), mono(b, 1, 1)],
    [mono(a, 2, 2), mono(b, 0, 1)],
  ]);
}

/** `derivada = valor`, sin repetir cuando la derivada ya es ese número. */
const evaluated = (tex: string, v: number): string => (tex === `${v}` ? tex : `${tex} = ${v}`);

/** Aritmética de la regla: a·b + c·d, con los negativos entre paréntesis. */
const products = (pairs: [number, number][]): string => pairs.map(([a, b]) => r`${fmt.paren(a)}${fmt.paren(b) === `${b}` ? r` \cdot ${b}` : fmt.paren(b)}`).join(' + ');

/* -------------------------------------------------------------------------- */
/*  Variante 1: una variable independiente                                     */
/* -------------------------------------------------------------------------- */

function numerica(rng: Rng, level: 1 | 2): Problem {
  let f: Term[] = [mono(1, 2, 0), mono(1, 0, 2)];
  let gx: Term[] = [st(2, 0, 1)];
  let gy: Term[] = [st(1, 0, 2)];
  let t0 = 1;
  let res = 0;
  for (let i = 0; i < 80; i++) {
    f = outer(rng, level);
    if (level === 1) {
      gx = [st(rng.intNZ(-3, 3), 0, 1), st(rng.intNZ(-4, 4))];
      gy = [st(rng.pick([1, 1, 2, -1]), 0, 2), st(rng.int(-3, 3))].filter((t) => t.c !== 0);
      t0 = rng.intNZ(-2, 2);
    } else {
      gx = [withFn(rng.pick([1, 2, -1, 3]), 'exp', rng.pick([2, 3, -1, -2, 4]))];
      gy = [withFn(rng.pick([1, -1, 2]), 'sin', rng.int(2, 4)), st(rng.intNZ(-3, 3))];
      t0 = 0;
    }
    const x0 = value(gx, { t: t0 });
    const y0 = value(gy, { t: t0 });
    const at = { x: x0, y: y0 };
    const v = value(d(f, 'x'), at) * value(d(gx, 't'), { t: t0 }) + value(d(f, 'y'), at) * value(d(gy, 't'), { t: t0 });
    if (v !== 0 && Math.abs(v) <= 300 && Math.abs(x0) <= 12 && Math.abs(y0) <= 12) {
      res = Math.round(v);
      break;
    }
  }
  const x0 = Math.round(value(gx, { t: t0 }));
  const y0 = Math.round(value(gy, { t: t0 }));
  const fx = d(f, 'x');
  const fy = d(f, 'y');
  const zx = Math.round(value(fx, { x: x0, y: y0 }));
  const zy = Math.round(value(fy, { x: x0, y: y0 }));
  const dx = d(gx, 't');
  const dy = d(gy, 't');
  const xt = Math.round(value(dx, { t: t0 }));
  const yt = Math.round(value(dy, { t: t0 }));
  const composed = toEx(f, { x: `(${toEx(gx)})`, y: `(${toEx(gy)})` });

  return {
    variant: 'una-variable',
    statement: r`Sea $z = ${toTex(f)}$, con $x = ${toTex(gx)}$ y $y = ${toTex(gy)}$. Calcula $\dfrac{dz}{dt}$ en $t = ${t0}$.`,
    answer: ans.num(res),
    oracle: { kind: 'derivative', f: composed, var: 't', at: t0 },
    traps:
      zx * xt !== res && zy * yt !== 0
        ? [{ answer: String(zx * xt), message: r`Solo seguiste la rama de $x$. También $y$ depende de $t$: suma $\frac{\partial z}{\partial y}\frac{dy}{dt}$.` }]
        : undefined,
    seconds: level === 1 ? 110 : 150,
    hints: [r`El árbol tiene dos ramas: $\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}$.`, r`Antes de sustituir, calcula cuánto valen $x$ y $y$ cuando $t = ${t0}$.`],
    solution: [
      step(r`Dibuja el árbol: $z$ depende de $x$ y de $y$, y cada una depende de $t$. Hay dos caminos de $z$ a $t$.`, r`\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}`),
      step(r`Halla el punto $(x, y)$ que corresponde a $t = ${t0}$.`, r`x = ${x0}, \qquad y = ${y0}`),
      step(r`Deriva $z$ parcialmente y evalúa en $${at2(x0, y0)}$.`, r`\frac{\partial z}{\partial x} = ${evaluated(toTex(fx), zx)}, \qquad \frac{\partial z}{\partial y} = ${evaluated(toTex(fy), zy)}`, {
        prompt: r`¿Cuánto vale $\frac{\partial z}{\partial x}$ en $(x, y) = ${at2(x0, y0)}$?`,
        answer: ans.num(zx),
      }),
      step(r`Deriva las funciones de $t$ y evalúa en $t = ${t0}$.`, r`\frac{dx}{dt} = ${evaluated(toTex(dx), xt)}, \qquad \frac{dy}{dt} = ${evaluated(toTex(dy), yt)}`),
      step(r`Multiplica a lo largo de cada camino y suma los dos.`, r`\frac{dz}{dt} = ${products([[zx, xt], [zy, yt]])} = ${res}`),
    ],
  };
}

interface Composite {
  z: string;
  x: string;
  y: string;
  zEx: string;
  fx: string;
  fy: string;
  dx: string;
  dy: string;
  res: string;
  resTex: string;
}

function composite(rng: Rng): Composite {
  const kind = rng.pick(['trig', 'trig2', 'exp', 'prod', 'suma'] as const);
  if (kind === 'trig') {
    const c = rng.pick([1, 2, 3, 4, 5, -1, -2, -3]);
    return {
      z: fmt.terms([[c, 'x^{2}y']]),
      x: r`\cos t`,
      y: r`\sen t`,
      zEx: `${c}*cos(t)^2*sin(t)`,
      fx: fmt.terms([[2 * c, 'xy']]),
      fy: fmt.terms([[c, 'x^{2}']]),
      dx: r`-\sen t`,
      dy: r`\cos t`,
      res: `${-2 * c}cos(t)*sin(t)^2 + ${c}cos(t)^3`.replace(/\b1cos/g, 'cos').replace('+ -', '- '),
      resTex: fmt.terms([[-2 * c, r`\cos t\,\sen^{2} t`], [c, r`\cos^{3} t`]]),
    };
  }
  if (kind === 'trig2') {
    const a = rng.pick([2, 3, 4, 5, 6, -1, -2, -3]);
    const b = rng.pick([1, 2, 3, -4].filter((v) => v !== a));
    const k = 2 * (b - a);
    return {
      z: fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']]),
      x: r`\cos t`,
      y: r`\sen t`,
      zEx: `${a}*cos(t)^2 + (${b})*sin(t)^2`,
      fx: fmt.terms([[2 * a, 'x']]),
      fy: fmt.terms([[2 * b, 'y']]),
      dx: r`-\sen t`,
      dy: r`\cos t`,
      res: `${k}sin(t)*cos(t)`,
      resTex: fmt.terms([[k, r`\sen t\,\cos t`]]),
    };
  }
  if (kind === 'exp') {
    const a = rng.intNZ(-6, 6);
    const b = rng.pick([1, 2, 3, -1, -2]);
    const inner = fmt.terms([[b, 't^{2}'], [a * b, 't']]);
    const factor = fmt.terms([[2 * b, 't'], [a * b, '']]);
    return {
      z: r`e^{xy}`,
      x: fmt.linear(1, a, 't'),
      y: fmt.coef(b, 't'),
      zEx: `exp((t + (${a}))*(${b}*t))`,
      fx: r`y e^{xy}`,
      fy: r`x e^{xy}`,
      dx: '1',
      dy: `${b}`,
      res: `(${ex.linear(2 * b, a * b, 't')})exp(${ex.terms([[b, 't^2'], [a * b, 't']])})`,
      resTex: r`\left(${factor}\right) e^{${inner}}`,
    };
  }
  if (kind === 'prod') {
    const m = rng.int(2, 5);
    const k = rng.int(2, 6);
    const g = rng.pick(['sin', 'cos'] as const);
    const name = g === 'sin' ? r`\sen` : r`\cos`;
    const dname = g === 'sin' ? r`\cos` : r`\sen`;
    const sign = g === 'sin' ? 1 : -1;
    const dg = g === 'sin' ? 'cos' : 'sin';
    return {
      z: 'xy',
      x: `t^{${m}}`,
      y: r`${name}(${k}t)`,
      zEx: `t^${m}*${g}(${k}t)`,
      fx: 'y',
      fy: 'x',
      dx: fmt.terms([[m, m === 2 ? 't' : `t^{${m - 1}}`]]),
      dy: fmt.terms([[sign * k, r`${dname}(${k}t)`]]),
      res: `${m}t${m === 2 ? '' : `^${m - 1}`}*${g}(${k}t) ${sign > 0 ? '+' : '-'} ${k}t^${m}*${dg}(${k}t)`,
      resTex: fmt.terms([[m, r`${m === 2 ? 't' : `t^{${m - 1}}`} ${name}(${k}t)`], [sign * k, r`t^{${m}} ${dname}(${k}t)`]]),
    };
  }
  const k = rng.pick([2, 3, 4, -1, -2, -3]);
  const m = rng.int(2, 4);
  return {
    z: 'x^{2} + y^{2}',
    x: fmt.terms([[1, `e^{${fmt.coef(k, 't')}}`]]),
    y: `t^{${m}}`,
    zEx: `exp(${k}t)^2 + (t^${m})^2`,
    fx: '2x',
    fy: '2y',
    dx: fmt.terms([[k, `e^{${fmt.coef(k, 't')}}`]]),
    dy: fmt.terms([[m, m === 2 ? 't' : `t^{${m - 1}}`]]),
    res: `${2 * k}exp(${2 * k}t) + ${2 * m}t^${2 * m - 1}`,
    resTex: fmt.terms([[2 * k, `e^{${fmt.coef(2 * k, 't')}}`], [2 * m, `t^{${2 * m - 1}}`]]),
  };
}

function enFuncionDeT(rng: Rng): Problem {
  const c = composite(rng);
  return {
    variant: 'una-variable',
    statement: r`Sea $z = ${c.z}$, con $x = ${c.x}$ y $y = ${c.y}$. Usa la regla de la cadena para expresar $\dfrac{dz}{dt}$ en función de $t$.`,
    answer: ans.expr(c.res, { vars: ['t'] }),
    answerLatex: c.resTex,
    oracle: { kind: 'derivative', f: c.zEx, var: 't' },
    seconds: 170,
    hints: [r`$\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}$. Al final sustituye $x$ y $y$ en términos de $t$.`],
    solution: [
      step(r`Hay dos caminos en el árbol, uno por $x$ y otro por $y$.`, r`\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}`),
      step(r`Deriva $z$ respecto a cada variable intermedia.`, r`\frac{\partial z}{\partial x} = ${c.fx}, \qquad \frac{\partial z}{\partial y} = ${c.fy}`),
      step(r`Deriva $x$ y $y$ respecto a $t$.`, r`\frac{dx}{dt} = ${c.dx}, \qquad \frac{dy}{dt} = ${c.dy}`),
      step(r`Suma los dos productos, escribe todo en términos de $t$ y simplifica.`, r`\frac{dz}{dt} = ${c.resTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: dos variables independientes                                   */
/* -------------------------------------------------------------------------- */

function dosVariables(rng: Rng, level: Level): Problem {
  const wrt = rng.pick(['s', 't'] as const);
  const otherV = wrt === 's' ? 't' : 's';
  let f: Term[] = [mono(1, 2, 0), mono(1, 0, 2)];
  let gx: Term[] = [st(1, 1, 0), st(1, 0, 1)];
  let gy: Term[] = [st(1, 1, 0), st(-1, 0, 1)];
  let s0 = 1;
  let t0 = 2;
  let res = 8 as number;
  for (let i = 0; i < 100; i++) {
    const ff = outer(rng, level === 1 ? 1 : 2);
    let X: Term[];
    let Y: Term[];
    s0 = rng.intNZ(-2, 2);
    t0 = rng.intNZ(-2, 2);
    if (level === 1) {
      X = [st(rng.intNZ(-3, 3), 1, 0), st(rng.intNZ(-3, 3), 0, 1)];
      Y = [st(rng.intNZ(-3, 3), 1, 0), st(rng.intNZ(-3, 3), 0, 1)];
    } else if (level === 2) {
      X = [st(rng.pick([1, 2, -1]), 1, 1)];
      Y = rng.pick([
        [st(1, 2, 0), st(rng.intNZ(-3, 3), 0, 1)],
        [st(rng.intNZ(-3, 3), 1, 0), st(1, 0, 2)],
        [st(1, 2, 0), st(-1, 0, 2)],
      ]);
    } else {
      t0 = 0;
      s0 = rng.intNZ(-3, 3);
      X = [withFn(rng.pick([1, -1, 2]), 'exp', rng.pick([2, 3, -1, -2]), 1)];
      Y = rng.pick([
        [st(rng.intNZ(-3, 3), 1, 0), withFn(1, 'sin', rng.int(2, 4))],
        [st(1, 2, 0), withFn(1, 'sin', rng.int(2, 4))],
      ]);
    }
    const at = { s: s0, t: t0 };
    const p = { x: value(X, at), y: value(Y, at) };
    const v = value(d(ff, 'x'), p) * value(d(X, wrt), at) + value(d(ff, 'y'), p) * value(d(Y, wrt), at);
    if (asInt(v) !== null && v !== 0 && Math.abs(v) <= 400 && Math.abs(p.x) <= 12 && Math.abs(p.y) <= 12) {
      f = ff;
      gx = X;
      gy = Y;
      res = Math.round(v);
      break;
    }
    if (i === 99) {
      s0 = 1;
      t0 = 2;
      res = wrt === 's' ? 2 * 3 + 2 * -1 : 2 * 3 - 2 * -1;
    }
  }
  const at = { s: s0, t: t0 };
  const x0 = Math.round(value(gx, at));
  const y0 = Math.round(value(gy, at));
  const fx = d(f, 'x');
  const fy = d(f, 'y');
  const zx = Math.round(value(fx, { x: x0, y: y0 }));
  const zy = Math.round(value(fy, { x: x0, y: y0 }));
  const xw = d(gx, wrt);
  const yw = d(gy, wrt);
  const xv = Math.round(value(xw, at));
  const yv = Math.round(value(yw, at));
  const wrong = zx * Math.round(value(d(gx, otherV), at)) + zy * Math.round(value(d(gy, otherV), at));
  const composed = toEx(f, { x: `(${toEx(gx)})`, y: `(${toEx(gy)})` });
  const P = r`\frac{\partial z}{\partial ${wrt}}`;

  return {
    variant: 'dos-variables',
    statement: r`Sea $z = ${toTex(f)}$, con $x = ${toTex(gx)}$ y $y = ${toTex(gy)}$. Calcula $\dfrac{\partial z}{\partial ${wrt}}$ en $(s, t) = ${at2(s0, t0)}$.`,
    answer: ans.num(res),
    oracle: { kind: 'partial', f: composed, wrt: [wrt], at },
    traps:
      wrong !== res
        ? [{ answer: String(wrong), message: r`Usaste las derivadas respecto a $${otherV}$. Para $${P}$ todas las derivadas de $x$ y $y$ son respecto a $${wrt}$.` }]
        : undefined,
    seconds: level === 1 ? 130 : level === 2 ? 160 : 190,
    hints: [r`$${P} = \frac{\partial z}{\partial x}\frac{\partial x}{\partial ${wrt}} + \frac{\partial z}{\partial y}\frac{\partial y}{\partial ${wrt}}$.`, r`Calcula primero $x$ y $y$ en $(s, t) = ${at2(s0, t0)}$.`],
    solution: [
      step(r`En el árbol, $z$ se ramifica en $x$ y $y$, y cada una en $s$ y $t$. Sigue los dos caminos que terminan en $${wrt}$.`, r`${P} = \frac{\partial z}{\partial x}\frac{\partial x}{\partial ${wrt}} + \frac{\partial z}{\partial y}\frac{\partial y}{\partial ${wrt}}`),
      step(r`Halla el punto $(x, y)$ para $(s, t) = ${at2(s0, t0)}$.`, r`x = ${x0}, \qquad y = ${y0}`),
      step(r`Evalúa las parciales de $z$ en $(x, y) = ${at2(x0, y0)}$.`, r`\frac{\partial z}{\partial x} = ${evaluated(toTex(fx), zx)}, \qquad \frac{\partial z}{\partial y} = ${evaluated(toTex(fy), zy)}`, {
        prompt: r`¿Cuánto vale $\frac{\partial z}{\partial x}$ en $(x, y) = ${at2(x0, y0)}$?`,
        answer: ans.num(zx),
      }),
      step(r`Deriva $x$ y $y$ respecto a $${wrt}$, con $${otherV}$ constante, y evalúa.`, r`\frac{\partial x}{\partial ${wrt}} = ${evaluated(toTex(xw), xv)}, \qquad \frac{\partial y}{\partial ${wrt}} = ${evaluated(toTex(yw), yv)}`),
      step(r`Multiplica a lo largo de cada camino y suma.`, r`${P} = ${products([[zx, xv], [zy, yv]])} = ${res}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a partir de datos                                              */
/* -------------------------------------------------------------------------- */

function datos(rng: Rng, level: Level): Problem {
  const n = (): number => rng.intNZ(-6, 6);
  const inter = level === 3 ? ['x', 'y', 'z'] : ['x', 'y'];
  const out = level === 3 ? 'w' : 'z';
  const indep = level === 1 ? ['t'] : ['s', 't'];
  const wrt = rng.pick(indep);
  const gname: Record<string, string> = { x: 'g', y: 'h', z: 'k' };
  const s0 = rng.int(1, 5);
  const t0 = rng.int(1, 5);
  const pt = level === 1 ? `${t0}` : `${s0}, ${t0}`;
  let P: number[] = [];
  let outerD: number[] = [];
  let innerD: number[][] = [];
  let res = 0;
  for (let i = 0; i < 50; i++) {
    P = inter.map(() => rng.int(-5, 5));
    outerD = inter.map(n);
    innerD = inter.map(() => indep.map(n));
    res = inter.reduce((sum, _, k) => sum + outerD[k]! * innerD[k]![indep.indexOf(wrt)]!, 0);
    if (res !== 0) break;
  }
  const point = P.join(', ');
  const iw = indep.indexOf(wrt);
  const fval = rng.intNZ(-9, 9);
  const lines: string[] = [];
  inter.forEach((v, k) => {
    const g = gname[v]!;
    const parts = [r`$${g}(${pt}) = ${P[k]}$`];
    indep.forEach((u, j) => {
      parts.push(level === 1 ? r`$${g}'(${pt}) = ${innerD[k]![j]}$` : r`$${g}_{${u}}(${pt}) = ${innerD[k]![j]}$`);
    });
    lines.push(`- ${parts.join(', ')}`);
  });
  lines.push(`- ${[r`$f(${point}) = ${fval}$`, ...inter.map((v, k) => r`$f_{${v}}(${point}) = ${outerD[k]}$`)].join(', ')}`);
  const deriv = level === 1 ? r`\frac{dz}{dt}` : r`\frac{\partial ${out}}{\partial ${wrt}}`;
  const where = level === 1 ? `t = ${t0}` : `(s, t) = (${s0}, ${t0})`;
  const fargs = inter.join(', ');
  const defs = inter.map((v) => `${v} = ${gname[v]}(${indep.join(', ')})`).join(r`,\ `);
  const terms = inter.map((v, k) => [outerD[k]!, innerD[k]![iw]!] as [number, number]);
  const formula = inter
    .map((v) => (level === 1 ? r`\frac{\partial z}{\partial ${v}}\frac{d${v}}{dt}` : r`\frac{\partial ${out}}{\partial ${v}}\frac{\partial ${v}}{\partial ${wrt}}`))
    .join(' + ');
  const otherIdx = level === 1 ? -1 : 1 - iw;
  const wrong = otherIdx < 0 ? terms[0]![0] * terms[0]![1] : inter.reduce((sum, _, k) => sum + outerD[k]! * innerD[k]![otherIdx]!, 0);

  return {
    variant: 'datos',
    statement: r`Sean $${out} = f(${fargs})$ y $${defs}$, funciones con derivadas continuas. Se sabe que:

${lines.join('\n')}

Calcula $${deriv}$ en $${where}$.`,
    answer: ans.num(res),
    oracle: { kind: 'value', expr: terms.map(([a, b]) => `(${a})*(${b})`).join(' + ') },
    traps:
      wrong !== res
        ? [{ answer: String(wrong), message: otherIdx < 0 ? r`Falta el camino que pasa por $y$.` : r`Usaste las derivadas respecto a la otra variable independiente.` }]
        : undefined,
    seconds: level === 1 ? 80 : level === 2 ? 110 : 140,
    hints: [r`Dibuja el árbol y escribe la fórmula antes de buscar los números. No todos los datos se usan.`],
    solution: [
      step(r`Suma un producto por cada variable intermedia (${inter.map((v) => `$${v}$`).join(', ')}).`, r`${deriv} = ${formula}`),
      step(r`Las parciales de $f$ se evalúan en el punto intermedio, que sale de las funciones de adentro.`, r`(${fargs}) = (${point})`),
      step(r`Toma las derivadas de afuera en ese punto y las de adentro respecto a $${wrt}$.`, inter.map((v, k) => r`f_{${v}} = ${outerD[k]},\ ${gname[v]}${level === 1 ? "'" : `_{${wrt}}`} = ${innerD[k]![iw]}`).join(r`; \quad `), {
        prompt: r`¿Cuánto vale el primer producto, el del camino por $x$?`,
        answer: ans.num(terms[0]![0] * terms[0]![1]),
      }),
      step(r`Multiplica a lo largo de cada camino y suma.`, r`${deriv} = ${products(terms)} = ${res}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la fórmula a partir del árbol                           */
/* -------------------------------------------------------------------------- */

const P_ = (a: string, b: string): string => r`\frac{\partial ${a}}{\partial ${b}}`;
const D_ = (a: string, b: string): string => r`\frac{d${a}}{d${b}}`;
const opt = (s: string): string => `$${s}$`;

function arbol(rng: Rng, level: Level): Problem {
  const z = rng.pick(['z', 'w', 'u', 'T']);
  const [x, y] = rng.pick([['x', 'y'], ['p', 'q'], ['a', 'b']]) as [string, string];
  const [s, t] = rng.pick([['s', 't'], ['u', 'v'], ['r', r`\theta`]].filter((pair) => pair[0] !== z)) as [string, string];
  let setup: string;
  let target: string;
  let correct: string;
  let wrongs: string[];
  let paths: string;

  if (level === 1) {
    setup = r`$${z} = f(${x}, ${y})$, donde $${x} = g(${t})$ y $${y} = h(${t})$`;
    target = D_(z, t);
    correct = `${P_(z, x)}${D_(x, t)} + ${P_(z, y)}${D_(y, t)}`;
    wrongs = [
      `${P_(z, x)}${D_(x, t)}`,
      `${P_(z, x)}${D_(y, t)} + ${P_(z, y)}${D_(x, t)}`,
      `${P_(z, x)} + ${P_(z, y)}`,
    ];
    paths = r`Hay dos caminos de $${z}$ a $${t}$: por $${x}$ y por $${y}$.`;
  } else if (level === 2 || rng.bool()) {
    const three = level === 3;
    const vars = three ? [x, y, 'm'] : [x, y];
    const wrt = rng.pick([s, t]);
    const other = wrt === s ? t : s;
    const chain = (list: string[], v: string): string => list.map((i) => `${P_(z, i)}${P_(i, v)}`).join(' + ');
    setup = r`$${z} = f(${vars.join(', ')})$, donde ${vars.map((v) => `$${v}$`).join(', ')} dependen de $${s}$ y $${t}$`;
    target = P_(z, wrt);
    correct = chain(vars, wrt);
    wrongs = [chain(vars, other), chain(vars.slice(0, vars.length - 1), wrt), vars.map((i) => P_(z, i)).join(' + ')];
    paths = r`Hay un camino a $${wrt}$ por cada variable intermedia: ${vars.map((v) => `$${v}$`).join(', ')}.`;
  } else {
    // Árbol desigual: x solo depende de t; y depende de s y de t.
    setup = r`$${z} = f(${x}, ${y})$, donde $${x} = g(${t})$ y $${y} = h(${s}, ${t})$`;
    if (rng.bool()) {
      target = P_(z, t);
      correct = `${P_(z, x)}${D_(x, t)} + ${P_(z, y)}${P_(y, t)}`;
      wrongs = [`${P_(z, y)}${P_(y, t)}`, `${P_(z, x)}${D_(x, t)} + ${P_(z, y)}${P_(y, s)}`, `${P_(z, x)}${D_(x, t)}`];
      paths = r`Tanto $${x}$ como $${y}$ dependen de $${t}$: hay dos caminos.`;
    } else {
      target = P_(z, s);
      correct = `${P_(z, y)}${P_(y, s)}`;
      wrongs = [`${P_(z, x)}${D_(x, t)} + ${P_(z, y)}${P_(y, s)}`, `${P_(z, y)}${P_(y, t)}`, `${P_(z, x)}${P_(y, s)}`];
      paths = r`Solo $${y}$ depende de $${s}$: hay un único camino, porque $${x}$ no cambia al variar $${s}$.`;
    }
  }

  return {
    variant: 'arbol',
    statement: r`Sea ${setup}, todas con derivadas continuas. ¿Cuál es la fórmula correcta para $${target}$?`,
    answer: ans.choice([opt(correct), ...wrongs.map(opt)], 0),
    seconds: level === 1 ? 45 : 60,
    hints: [r`Dibuja el árbol. Cada camino que llega a la variable pedida aporta un producto de derivadas.`],
    solution: [
      step(r`Dibuja el árbol: arriba la función, en medio las variables intermedias y abajo las independientes. ${paths}`),
      step(r`Multiplica las derivadas a lo largo de cada camino y suma los caminos. Usa $\partial$ cuando la función depende de varias variables y $d$ cuando depende de una sola.`, r`${target} = ${correct}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

const treeAlt = 'Diagrama de árbol: zeta arriba, equis y ye en medio, y abajo las variables de las que dependen.';

export default defineTopic({
  id: 'derivadas-parciales/regla-cadena',

  lesson: {
    intro: r`Muchas veces una función depende de variables que a su vez dependen de otras: la temperatura depende de la posición y la posición depende del tiempo. La **regla de la cadena** dice cómo derivar en ese caso: se sigue cada camino de dependencia, se multiplican sus derivadas y se suman todos los caminos. Un **diagrama de árbol** evita olvidar alguno.`,

    visual: {
      text: r`Mira el primer árbol. De $z$ salen dos ramas, a $x$ y a $y$, y ambas terminan en $t$. Sigue el camino \azul{azul} y multiplica sus dos derivadas; haz lo mismo con el \verde{verde}; al final suma:

$$\frac{dz}{dt} = \azul{\frac{\partial z}{\partial x}\frac{dx}{dt}} + \verde{\frac{\partial z}{\partial y}\frac{dy}{dt}}$$

En el segundo árbol hay dos variables abajo. Para $\frac{\partial z}{\partial s}$ solo sigues las ramas que terminan en $s$.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-1, 7],
            axes: false,
            grid: false,
            segments: [
              { from: [0, 5.6], to: [-2.5, 3.5], color: 'azul' },
              { from: [-2.5, 2.8], to: [-0.3, 0.7], color: 'azul' },
              { from: [0, 5.6], to: [2.5, 3.5], color: 'verde' },
              { from: [2.5, 2.8], to: [0.3, 0.7], color: 'verde' },
            ],
            labels: [
              { x: 0, y: 6.1, text: 'z' },
              { x: -2.5, y: 3.1, text: 'x', color: 'azul' },
              { x: 2.5, y: 3.1, text: 'y', color: 'verde' },
              { x: 0, y: 0.2, text: 't' },
              { x: -2.2, y: 4.9, text: r`\partial z/\partial x`, color: 'azul' },
              { x: 2.2, y: 4.9, text: r`\partial z/\partial y`, color: 'verde' },
              { x: -2.3, y: 1.4, text: r`dx/dt`, color: 'azul' },
              { x: 2.3, y: 1.4, text: r`dy/dt`, color: 'verde' },
            ],
            alt: treeAlt,
          }),
          caption: r`Una variable independiente: dos caminos de $z$ a $t$.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-1, 7],
            axes: false,
            grid: false,
            segments: [
              { from: [0, 5.6], to: [-3, 3.5], color: 'azul' },
              { from: [0, 5.6], to: [3, 3.5], color: 'verde' },
              { from: [-3, 2.7], to: [-4.5, 0.7], color: 'naranja' },
              { from: [-3, 2.7], to: [-1.5, 0.7], color: 'gris' },
              { from: [3, 2.7], to: [1.5, 0.7], color: 'naranja' },
              { from: [3, 2.7], to: [4.5, 0.7], color: 'gris' },
            ],
            labels: [
              { x: 0, y: 6.1, text: 'z' },
              { x: -3, y: 3.1, text: 'x', color: 'azul' },
              { x: 3, y: 3.1, text: 'y', color: 'verde' },
              { x: -4.5, y: 0.2, text: 's', color: 'naranja' },
              { x: -1.5, y: 0.2, text: 't' },
              { x: 1.5, y: 0.2, text: 's', color: 'naranja' },
              { x: 4.5, y: 0.2, text: 't' },
            ],
            alt: 'Diagrama de árbol con dos ramas, equis y ye; cada una se divide en las variables ese y te.',
          }),
          caption: r`Para derivar respecto a $\naranja{s}$, usa solo los caminos que acaban en $\naranja{s}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una excursión. La temperatura depende de dónde estás, y dónde estás depende de la hora. ¿Qué tan rápido cambia la temperatura que sientes? ' +
        'Cambia por dos motivos: porque te mueves hacia el este y porque te mueves hacia el norte. Cada motivo es un camino. En cada camino multiplicas dos cosas: cuánto cambia la temperatura por cada metro en esa dirección, y cuántos metros avanzas en esa dirección por cada minuto. ' +
        'Después sumas los dos caminos. Esa es toda la regla: multiplica a lo largo de cada camino y suma los caminos. ' +
        'Si las variables de abajo son dos, por ejemplo ese y te, eliges cuál te piden y sigues solamente los caminos que terminan en ella, dejando quieta a la otra. ' +
        'Antes de calcular, dibuja un árbol pequeño: la función arriba, las variables intermedias en medio y las independientes abajo.',
      mnemonic: 'Multiplica a lo largo de cada rama y suma las ramas.',
      selfTalk: 'Explica en voz alta por qué la regla de la cadena en dos variables tiene una suma y la de una variable no.',
    },

    reading: {
      text: r`**Una variable independiente.** Si $z = f(x, y)$ es diferenciable y $x = g(t)$, $y = h(t)$ son derivables:

$$\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}.$$

**Varias variables independientes.** Si $x = g(s, t)$ y $y = h(s, t)$:

$$\frac{\partial z}{\partial s} = \frac{\partial z}{\partial x}\frac{\partial x}{\partial s} + \frac{\partial z}{\partial y}\frac{\partial y}{\partial s},$$

y de forma análoga para $t$.

**Procedimiento.**

1. Dibuja el árbol de dependencias.
2. Marca todos los caminos que llegan a la variable pedida.
3. Multiplica las derivadas de cada camino y suma.
4. Si piden un valor, calcula primero $x$ y $y$ en el punto; las parciales de $f$ se evalúan ahí.

**Notas.**

- Se escribe $d$ cuando la función depende de una sola variable y $\partial$ cuando depende de varias.
- Con más variables intermedias hay más términos, uno por cada una.`,
      terms: [
        { term: 'Variable intermedia', def: r`Variable de la que depende la función y que a su vez depende de otra, como $x$ y $y$.` },
        { term: 'Variable independiente', def: r`Variable del nivel más bajo del árbol, como $t$ o $s$.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí $z = xy$ con $x = t + 1$ y $y = t^{2}$. Coloca $a$ (el valor de $t$) en $1$ y calcula a mano los dos caminos: $\frac{\partial z}{\partial x}\frac{dx}{dt}$ y $\frac{\partial z}{\partial y}\frac{dy}{dt}$. Compara con las lecturas y con la inclinación de la tangente. Después busca un valor de $a$ distinto de cero donde los dos caminos casi se cancelen.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -1.5, max: 1, step: 0.05, value: 0.5 }],
        graph: graph({
          x: [-2.5, 2],
          y: [-3, 4],
          fns: [
            { expr: '(x+1)*x^2', color: 'morado' },
            { expr: '(a+1)*a^2 + (3a^2 + 2a)*(x - a)', color: 'naranja' },
          ],
          points: [{ x: 'a', y: '(a+1)*a^2', color: 'rojo' }],
          alt: 'La curva de zeta como función de te, con su recta tangente en el valor elegido.',
        }),
        readouts: [
          { label: r`Camino por $x$: $y \cdot 1$`, expr: 'a^2', decimals: 2 },
          { label: r`Camino por $y$: $x \cdot 2t$`, expr: '(a+1)*2a', decimals: 2 },
          { label: r`Suma $dz/dt$`, expr: '3a^2 + 2a', decimals: 2 },
        ],
        prompt: r`La pendiente de la tangente \naranja{naranja} es la suma de los dos caminos.`,
      },
    },

    formulas: [
      r`\frac{dz}{dt} = \frac{\partial z}{\partial x}\frac{dx}{dt} + \frac{\partial z}{\partial y}\frac{dy}{dt}`,
      r`\frac{\partial z}{\partial s} = \frac{\partial z}{\partial x}\frac{\partial x}{\partial s} + \frac{\partial z}{\partial y}\frac{\partial y}{\partial s}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{dz}{dt} = \dfrac{\partial z}{\partial x}\dfrac{dx}{dt}$`,
        right: r`$\dfrac{dz}{dt} = \dfrac{\partial z}{\partial x}\dfrac{dx}{dt} + \dfrac{\partial z}{\partial y}\dfrac{dy}{dt}$`,
        why: r`Se olvidó una rama. El árbol muestra que $z$ también cambia a través de $y$.`,
      },
      {
        wrong: r`Evaluar $f_x$ en $(s, t)$.`,
        right: r`Evaluar $f_x$ en $(x, y) = (g(s, t), h(s, t))$.`,
        why: r`$f$ es función de $x$ y $y$: primero hay que saber a qué punto $(x, y)$ corresponden los valores de $s$ y $t$.`,
      },
    ],

    realWorld: r`Permite calcular cómo cambia en el tiempo una cantidad que depende de varias otras, como el volumen de un gas cuando varían a la vez su presión y su temperatura.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'una-variable':
        return level === 3 ? enFuncionDeT(rng) : numerica(rng, level);
      case 'dos-variables':
        return dosVariables(rng, level);
      case 'datos':
        return datos(rng, level);
      default:
        return arbol(rng, level);
    }
  },
});
