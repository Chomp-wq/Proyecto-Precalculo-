/**
 * Cambio de variables en integrales múltiples: jacobiano de una transformación y su uso.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, val, valAns, type Surd } from './_integrales-multiples-b';

const VARIANTS = ['calcular', 'inverso', 'paralelogramo', 'elipse'] as const;
type Variant = (typeof VARIANTS)[number];

const J = r`\frac{\partial(x,y)}{\partial(u,v)}`;

/** Matriz 2×2 con su determinante escrito como vmatrix. */
const vm = (a: string, b: string, c: string, d: string): string => r`\begin{vmatrix} ${a} & ${b} \\ ${c} & ${d} \end{vmatrix}`;

const lin = (a: number, b: number, v: [string, string] = ['u', 'v']): string => fmt.terms([[a, v[0]], [b, v[1]]]);

function matrix(rng: Rng, level: Level): [number, number, number, number] {
  for (let i = 0; i < 100; i++) {
    const m = (): number => (level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5));
    const [a, b, c, d] = [m(), m(), m(), m()];
    const det = a * d - b * c;
    if (det !== 0 && Math.abs(det) > 1) return [a, b, c, d];
  }
  return [2, 1, 1, 3];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: calcular el jacobiano                                          */
/* -------------------------------------------------------------------------- */

interface Map2 {
  x: string;
  y: string;
  /** Parciales x_u, x_v, y_u, y_v en LaTeX. */
  d: [string, string, string, string];
  /** Desarrollo del determinante. */
  work: string;
  res: string;
  resTex: string;
}

function transformation(rng: Rng, level: Level): Map2 {
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  if (level === 1) {
    const [p, q, s, t] = matrix(rng, level);
    const det = p * t - q * s;
    return {
      x: lin(p, q),
      y: lin(s, t),
      d: [`${p}`, `${q}`, `${s}`, `${t}`],
      work: r`(${p})(${t}) - (${q})(${s})`,
      res: `${det}`,
      resTex: `${det}`,
    };
  }
  const kind = rng.pick(level === 2 ? ['cuad', 'producto', 'mixta'] : ['cuad', 'cociente', 'polar', 'exp']);
  if (kind === 'cuad') {
    return {
      x: fmt.terms([[a, 'u^{2}'], [-a, 'v^{2}']]),
      y: fmt.coef(2 * b, 'uv'),
      d: [fmt.coef(2 * a, 'u'), fmt.coef(-2 * a, 'v'), fmt.coef(2 * b, 'v'), fmt.coef(2 * b, 'u')],
      work: r`(${fmt.coef(2 * a, 'u')})(${fmt.coef(2 * b, 'u')}) - (${fmt.coef(-2 * a, 'v')})(${fmt.coef(2 * b, 'v')})`,
      res: `${4 * a * b}*(u^2 + v^2)`,
      resTex: r`${4 * a * b}\left(u^{2} + v^{2}\right)`,
    };
  }
  if (kind === 'producto') {
    // x = a u v, y = b u + c v
    const c = rng.intNZ(-5, 5);
    return {
      x: fmt.coef(a, 'uv'),
      y: fmt.terms([[b, 'u'], [c, 'v']]),
      d: [fmt.coef(a, 'v'), fmt.coef(a, 'u'), `${b}`, `${c}`],
      work: r`(${fmt.coef(a, 'v')})(${c}) - (${fmt.coef(a, 'u')})(${b})`,
      res: ex.terms([[a * c, 'v'], [-a * b, 'u']]),
      resTex: fmt.terms([[a * c, 'v'], [-a * b, 'u']]),
    };
  }
  if (kind === 'mixta') {
    // x = u + a v², y = b v + u
    return {
      x: fmt.terms([[1, 'u'], [a, 'v^{2}']]),
      y: fmt.terms([[1, 'u'], [b, 'v']]),
      d: ['1', fmt.coef(2 * a, 'v'), '1', `${b}`],
      work: r`(1)(${b}) - (${fmt.coef(2 * a, 'v')})(1)`,
      res: ex.terms([[-2 * a, 'v'], [b, '']]),
      resTex: fmt.terms([[b, ''], [-2 * a, 'v']]),
    };
  }
  if (kind === 'cociente') {
    return {
      x: r`\frac{${fmt.coef(a, 'u')}}{v}`,
      y: fmt.coef(b, 'v'),
      d: [r`\frac{${a}}{v}`, r`-\frac{${fmt.coef(a, 'u')}}{v^{2}}`, '0', `${b}`],
      work: r`\left(\frac{${a}}{v}\right)(${b}) - \left(-\frac{${fmt.coef(a, 'u')}}{v^{2}}\right)(0)`,
      res: `${a * b}/v`,
      resTex: r`\frac{${a * b}}{v}`,
    };
  }
  if (kind === 'polar') {
    return {
      x: r`${fmt.coef(a, 'u')}\cos v`,
      y: r`${fmt.coef(b, 'u')}\sen v`,
      d: [fmt.coef(a, r`\cos v`), r`-${fmt.coef(a, 'u')}\sen v`, fmt.coef(b, r`\sen v`), r`${fmt.coef(b, 'u')}\cos v`],
      work: r`${fmt.coef(a * b, 'u')}\cos^{2} v + ${fmt.coef(a * b, 'u')}\sen^{2} v`,
      res: ex.coef(a * b, 'u'),
      resTex: fmt.coef(a * b, 'u'),
    };
  }
  return {
    x: r`${a === 1 ? '' : a}e^{u}\cos v`,
    y: r`${a === 1 ? '' : a}e^{u}\sen v`,
    d: [r`${a === 1 ? '' : a}e^{u}\cos v`, r`-${a === 1 ? '' : a}e^{u}\sen v`, r`${a === 1 ? '' : a}e^{u}\sen v`, r`${a === 1 ? '' : a}e^{u}\cos v`],
    work: r`${a === 1 ? '' : a * a}e^{2u}\left(\cos^{2} v + \sen^{2} v\right)`,
    res: a === 1 ? 'e^(2u)' : `${a * a}*e^(2u)`,
    resTex: r`${a === 1 ? '' : a * a}e^{2u}`,
  };
}

function calcular(rng: Rng, level: Level): Problem {
  const t = transformation(rng, level);
  const [xu, xv, yu, yv] = t.d;
  const constant = !/[uv]/.test(t.res);
  return {
    variant: 'calcular',
    statement: r`Calcula el jacobiano $${J}$ de la transformación $$x = ${t.x}, \qquad y = ${t.y}$$`,
    answer: constant ? ans.num(Number(t.res)) : ans.expr(t.res, { vars: ['u', 'v'], domain: { v: [1, 4] } }),
    traps: [{ answer: `-(${t.res})`, message: r`Revisa el orden: es $x_u y_v - x_v y_u$, con $x$ en el primer renglón.` }],
    seconds: level === 1 ? 45 : 90,
    hints: [
      r`Calcula las cuatro parciales y colócalas así: primer renglón $x_u, x_v$; segundo, $y_u, y_v$.`,
      r`El determinante es $x_u\,y_v - x_v\,y_u$.`,
    ],
    solution: [
      step(r`Deriva $x$ y $y$ respecto a $u$ y a $v$.`, r`x_u = ${xu},\ x_v = ${xv},\ y_u = ${yu},\ y_v = ${yv}`),
      step(r`Acomoda las parciales en un determinante.`, r`${J} = ${vm(xu, xv, yu, yv)}`),
      step(r`Desarrolla y simplifica.`, r`${J} = ${t.work} = ${t.resTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: jacobiano de la transformación inversa                         */
/* -------------------------------------------------------------------------- */

function inverso(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool()) {
    // u = x y, v = y / x (x, y > 0): ∂(u,v)/∂(x,y) = 2y/x = 2v.
    const a = rng.int(1, 6);
    const b = rng.int(1, 6);
    const resEx = `1/(${2 * a}v)`;
    return {
      variant: 'inverso',
      statement: r`Para $x, y > 0$ sea $u = ${fmt.coef(a, 'xy')}$ y $v = \frac{${fmt.coef(b, 'y')}}{x}$. Halla $${J}$ en función de $v$.`,
      answer: ans.expr(resEx, { vars: ['v'], domain: { v: [1, 5] } }),
      traps: [{ answer: `${2 * a}v`, message: r`Ese es $\frac{\partial(u,v)}{\partial(x,y)}$: el pedido es su recíproco.` }],
      seconds: 130,
      hints: [r`Calcula primero $\frac{\partial(u,v)}{\partial(x,y)}$ y escríbelo en términos de $v$.`, r`Los jacobianos de una transformación y de su inversa son recíprocos.`],
      solution: [
        step(r`Calcula el jacobiano de $(u,v)$ respecto a $(x,y)$.`, r`\frac{\partial(u,v)}{\partial(x,y)} = ${vm(fmt.coef(a, 'y'), fmt.coef(a, 'x'), r`-\frac{${fmt.coef(b, 'y')}}{x^{2}}`, r`\frac{${b}}{x}`)} = \frac{${2 * a * b}y}{x}`, {
          prompt: r`¿Cuánto vale $\frac{\partial(u,v)}{\partial(x,y)}$ en función de $x$ y $y$?`,
          answer: ans.expr(`${2 * a * b}y/x`, { vars: ['x', 'y'], domain: { x: [1, 4] } }),
        }),
        step(r`Como $v = \frac{${fmt.coef(b, 'y')}}{x}$, se tiene $\frac{y}{x} = ${b === 1 ? 'v' : r`\frac{v}{${b}}`}$.`, r`\frac{\partial(u,v)}{\partial(x,y)} = ${fmt.coef(2 * a, 'v')}`),
        step(r`Toma el recíproco.`, r`${J} = \frac{1}{${fmt.coef(2 * a, 'v')}}`),
      ],
    };
  }
  const [a, b, c, d] = matrix(rng, level);
  const det = a * d - b * c;
  const res = Frac.of(1, det);
  return {
    variant: 'inverso',
    statement: r`Sea $u = ${lin(a, b, ['x', 'y'])}$ y $v = ${lin(c, d, ['x', 'y'])}$. Calcula el jacobiano $${J}$ de la transformación inversa. Escribe tu respuesta como fracción simplificada.`,
    answer: ans.frac(res.n, res.d),
    traps: [{ answer: `${det}`, message: r`Ese es $\frac{\partial(u,v)}{\partial(x,y)}$. El pedido es su recíproco.` }],
    seconds: level === 1 ? 50 : 80,
    hints: [r`Calcula $\frac{\partial(u,v)}{\partial(x,y)}$ directamente; no hace falta despejar $x$ y $y$.`, r`$${J} = 1 \Big/ \frac{\partial(u,v)}{\partial(x,y)}$.`],
    solution: [
      step(r`Las parciales de $u$ y $v$ son constantes.`, r`\frac{\partial(u,v)}{\partial(x,y)} = ${vm(`${a}`, `${b}`, `${c}`, `${d}`)} = ${det}`, {
        prompt: r`¿Cuánto vale $\frac{\partial(u,v)}{\partial(x,y)}$?`,
        answer: ans.num(det),
      }),
      step(r`El jacobiano de la inversa es el recíproco.`, r`${J} = ${fmt.num(res)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: integrar sobre un paralelogramo                                */
/* -------------------------------------------------------------------------- */

function paralelogramo(rng: Rng, level: Level, depth = 0): Problem {
  const [a, b, c, d] = level === 1 ? rng.pick<[number, number, number, number]>([[1, 1, 1, -1], [1, 2, 1, -1], [2, 1, 1, -1], [1, -1, 1, 2], [1, 1, -1, 2], [3, 1, 1, 1]]) : matrix(rng, 2);
  const det = a * d - b * c;
  const u0 = level === 3 ? rng.int(-2, 1) : 0;
  const v0 = level === 1 ? 0 : rng.int(0, 2);
  const u1 = u0 + rng.int(1, 4);
  const v1 = v0 + rng.int(1, 3);
  const m = level === 1 ? rng.int(0, 1) : rng.int(1, 2);
  const n = level === 1 ? 0 : level === 2 ? rng.int(0, 1) : rng.int(1, 2);
  const U = lin(a, b, ['x', 'y']);
  const V = lin(c, d, ['x', 'y']);
  const par = (s: string, k: number): string => (k === 0 ? '' : k === 1 ? r`\left(${s}\right)` : r`\left(${s}\right)^{${k}}`);
  const integrand = `${par(U, m)}${par(V, n)}` || '1';
  const Iu = F(u1 ** (m + 1) - u0 ** (m + 1), m + 1);
  const Iv = F(v1 ** (n + 1) - v0 ** (n + 1), n + 1);
  const res = Iu.mul(Iv).div(Math.abs(det));
  if ((res.isZero() || Math.abs(res.n) > 3000 || res.d > 100) && depth < 40) return paralelogramo(rng, level, depth + 1);
  const pw = (s: string, k: number): string => (k === 0 ? '1' : k === 1 ? s : `${s}^{${k}}`);
  const g = `${pw('u', m)}`;
  const h = pw('v', n);
  const guv = m === 0 && n === 0 ? '1' : [m ? g : '', n ? h : ''].filter(Boolean).join(r`\,`);
  const inv = fmt.frac(1, Math.abs(det));
  const oracleF = `${m ? `u^${m}` : '1'}*${n ? `v^${n}` : '1'}/${Math.abs(det)}`;
  return {
    variant: 'paralelogramo',
    statement: r`Sea $D$ el paralelogramo $${u0} \le ${U} \le ${u1}$, $${v0} \le ${V} \le ${v1}$. Calcula $\displaystyle\iint_D ${integrand}\,dA$ con un cambio de variables. Escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(res.n, res.d),
    oracle: { kind: 'multi-integral', f: oracleF, vars: ['u', 'v'], limits: [[u0, u1], [v0, v1]] },
    traps: [
      { answer: res.mul(Math.abs(det)).toExpr(), message: r`Falta el factor $\left|${J}\right|$ al cambiar $dA$.` },
      { answer: res.mul(det * det).toExpr(), message: r`Multiplicaste por $\frac{\partial(u,v)}{\partial(x,y)}$; para $dA$ se necesita su recíproco.` },
    ],
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Elige $u = ${U}$ y $v = ${V}$: el paralelogramo se vuelve un rectángulo.`,
      r`$dA = \left|${J}\right|\,du\,dv$, y $${J}$ es el recíproco de $\frac{\partial(u,v)}{\partial(x,y)}$.`,
    ],
    solution: [
      step(r`Toma $u = ${U}$ y $v = ${V}$. La región se convierte en el rectángulo $${u0} \le u \le ${u1}$, $${v0} \le v \le ${v1}$.`),
      step(r`Calcula el jacobiano de la inversa y toma su valor absoluto.`, r`\frac{\partial(u,v)}{\partial(x,y)} = ${vm(`${a}`, `${b}`, `${c}`, `${d}`)} = ${det} \;\Rightarrow\; \left|${J}\right| = ${inv}`, {
        prompt: r`¿Cuánto vale $\left|${J}\right|$?`,
        answer: ans.frac(1, Math.abs(det)),
      }),
      step(r`Reescribe la integral en $u$ y $v$.`, r`\iint_D ${integrand}\,dA = ${inv}\int_{${v0}}^{${v1}}\int_{${u0}}^{${u1}} ${guv}\,du\,dv`),
      step(r`Los límites son constantes, así que las dos integrales se separan.`, r`${inv}\left(${fmt.num(Iu)}\right)\left(${fmt.num(Iv)}\right) = ${fmt.num(res)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: integrales sobre una elipse                                    */
/* -------------------------------------------------------------------------- */

function elipse(rng: Rng, level: Level): Problem {
  const [a, b] = rng.distinctInts(2, level === 1 ? 2 : 1, 5) as [number, number];
  const k = rng.int(1, 6);
  const kind = level === 1 ? 'const' : level === 2 ? rng.pick(['x2', 'y2', 'const']) : rng.pick(['raiz', 'exp', 'x2', 'y2']);
  const over = (v: string, w: number): string => (w === 1 ? `${v}^{2}` : r`\frac{${v}^{2}}{${w * w}}`);
  const E = `${over('x', a)} + ${over('y', b)}`;
  const Eex = `x^2/${a * a} + y^2/${b * b}`;
  let rect: string;
  let rectEx: string;
  let uv: string;
  let polarInt: string;
  let inner: Surd[];
  let innerExpr: string | null = null;
  let innerTex: string;
  if (kind === 'const') {
    rect = `${k}`;
    rectEx = `${k}`;
    uv = `${k}`;
    polarInt = fmt.coef(k, 'r');
    inner = [[F(k, 2), 1]];
    innerTex = val(inner).tex;
  } else if (kind === 'x2' || kind === 'y2') {
    const w = kind === 'x2' ? a : b;
    const name = kind === 'x2' ? 'x' : 'y';
    rect = fmt.coef(k, `${name}^{2}`);
    rectEx = `${k}*${name}^2`;
    uv = fmt.coef(k * w * w, kind === 'x2' ? 'u^{2}' : 'v^{2}');
    polarInt = r`${fmt.coef(k * w * w, 'r^{3}')}\,${kind === 'x2' ? r`\cos^{2}\theta` : r`\sen^{2}\theta`}`;
    // ∫∫ r³ cos²θ = π/4
    inner = [[F(k * w * w, 8), 1]];
    innerTex = '';
  } else if (kind === 'raiz') {
    rect = fmt.coef(k, r`\sqrt{1 - ${over('x', a)} - ${over('y', b)}}`);
    rectEx = `${k}*sqrt(1 - ${Eex.replace(' + ', ' - ')})`;
    uv = fmt.coef(k, r`\sqrt{1 - u^{2} - v^{2}}`);
    polarInt = r`${fmt.coef(k, 'r')}\sqrt{1 - r^{2}}`;
    inner = [[F(k, 3), 1]];
    innerTex = val(inner).tex;
  } else {
    rect = fmt.coef(k, r`e^{${E}}`);
    rectEx = `${k}*e^(${Eex})`;
    uv = fmt.coef(k, r`e^{u^{2} + v^{2}}`);
    polarInt = fmt.coef(k, r`r\,e^{r^{2}}`);
    inner = [[F(k, 2), 1]];
    innerExpr = `${ex.coef(F(k, 2), '(e - 1)')}`;
    innerTex = fmt.coef(F(k, 2), r`\left(e - 1\right)`);
  }

  // Total = a·b·2π·(integral radial); en x², y² la parte angular vale π.
  const withSquare = kind === 'x2' || kind === 'y2';
  const coefTotal = withSquare ? F(k * a * b * (kind === 'x2' ? a * a : b * b), 4) : inner[0]![0].mul(2 * a * b);
  let tex: string;
  let answer: Problem['answer'];
  if (kind === 'exp') {
    const q = coefTotal;
    const expr = q.d === 1 ? `${q.n === 1 ? '' : `${q.n}*`}pi*(e - 1)` : `${q.n === 1 ? '' : `${q.n}*`}pi*(e - 1)/${q.d}`;
    answer = ans.exact(expr);
    const top = r`${q.n === 1 ? '' : q.n}\pi\left(e - 1\right)`;
    tex = q.d === 1 ? top : r`\frac{${top}}{${q.d}}`;
  } else {
    answer = valAns([[coefTotal, 1]], true);
    tex = val([[coefTotal, 1]], true).tex;
  }
  const desc = r`$D$ es la región dentro de la elipse $${E} = 1$`;
  const oracle = {
    kind: 'multi-integral' as const,
    f: rectEx,
    vars: ['y', 'x'],
    limits: [[`-${b}*sqrt(1 - x^2/${a * a})`, `${b}*sqrt(1 - x^2/${a * a})`], [-a, a]] as [number | string, number | string][],
  };
  const radialStep = withSquare
    ? step(
        r`Integra: $\int_0^1 r^{3}\,dr = \frac{1}{4}$ y $\int_0^{2\pi} ${kind === 'x2' ? r`\cos^{2}\theta` : r`\sen^{2}\theta`}\,d\theta = \pi$.`,
        r`${fmt.coef(a * b * k * (kind === 'x2' ? a * a : b * b), r`\cdot \frac{1}{4} \cdot \pi`)} = ${tex}`,
      )
    : step(
        kind === 'raiz'
          ? r`En $r$ usa $w = 1 - r^{2}$; la integral en $\theta$ vale $2\pi$.`
          : kind === 'exp'
            ? r`En $r$ usa $w = r^{2}$; la integral en $\theta$ vale $2\pi$.`
            : r`Integra en $r$ y multiplica por $2\pi$.`,
        r`${a * b} \cdot 2\pi \cdot ${innerTex} = ${tex}`,
        { prompt: r`¿Cuánto vale la integral en $r$, $\int_0^1 ${polarInt}\,dr$?`, answer: innerExpr ? ans.exact(innerExpr) : valAns(inner) },
      );
  return {
    variant: 'elipse',
    statement: r`Calcula $\displaystyle\iint_D ${rect}\,dA$, donde ${desc}. Usa un cambio de variables y da el valor exacto.`,
    answer,
    oracle,
    seconds: level === 1 ? 140 : 220,
    hints: [
      r`Con $x = ${fmt.coef(a, 'u')}$, $y = ${fmt.coef(b, 'v')}$ la elipse se convierte en el disco unitario.`,
      r`No olvides el jacobiano; después usa polares en el plano $uv$.`,
    ],
    solution: [
      step(r`Toma $x = ${fmt.coef(a, 'u')}$ y $y = ${fmt.coef(b, 'v')}$. La elipse se vuelve $u^{2} + v^{2} \le 1$.`),
      step(r`El jacobiano de este cambio es constante.`, r`${J} = ${vm(`${a}`, '0', '0', `${b}`)} = ${a * b}`, {
        prompt: r`¿Cuánto vale el jacobiano?`,
        answer: ans.num(a * b),
      }),
      step(r`Reescribe la integral y pasa a polares en el plano $uv$ ($du\,dv = r\,dr\,d\theta$).`, r`${a * b}\iint_{u^{2}+v^{2}\le 1} ${uv}\,du\,dv = ${a * b}\int_{0}^{2\pi}\int_{0}^{1} ${polarInt}\,dr\,d\theta`),
      radialStep,
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/jacobiano',
  lesson: {
    intro: r`Cambiar de variables convierte una región o una función complicada en una sencilla. Al hacerlo, las áreas se estiran o encogen, y el **jacobiano** mide ese factor. Por eso $dA = \left|${J}\right|\,du\,dv$, igual que en polares aparece el factor $r$.`,
    visual: {
      text: r`La transformación $x = 2u + v$, $y = u + 2v$ manda el cuadrado \azul{unitario} del plano $uv$ al paralelogramo \rojo{rojo}. El cuadrado mide $1$ y el paralelogramo mide $3$: justo el jacobiano
$$${J} = ${vm('2', '1', '1', '2')} = \rojo{3}$$
Los lados del paralelogramo salen de las columnas de la matriz: \verde{$(2, 1)$} y \naranja{$(1, 2)$}.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 3.5],
            y: [-0.5, 3.5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'azul' },
              { from: [1, 0], to: [1, 1], color: 'azul' },
              { from: [1, 1], to: [0, 1], color: 'azul' },
              { from: [0, 1], to: [0, 0], color: 'azul' },
              { from: [0, 0], to: [2, 1], color: 'verde', arrow: true },
              { from: [0, 0], to: [1, 2], color: 'naranja', arrow: true },
              { from: [2, 1], to: [3, 3], color: 'rojo' },
              { from: [1, 2], to: [3, 3], color: 'rojo' },
            ],
            alt: 'Un cuadrado azul de lado uno y un paralelogramo más grande con lados verde y naranja que salen del origen y bordes rojos.',
          }),
          caption: r`El cuadrado \azul{azul} crece al paralelogramo: su área se multiplica por $3$.`,
        },
      ],
    },
    auditory: {
      script:
        'Imagina un mapa dibujado en una tela elástica. Si la estiras, cada cuadrito cambia de tamaño. Para saber cuánta superficie tienes después, necesitas un número que diga cuánto creció cada pedacito. Ese número es el jacobiano. ' +
        'Se calcula con las derivadas parciales de las nuevas funciones, acomodadas en una tabla de dos por dos, y luego se toma el determinante: el producto de una diagonal menos el de la otra. ' +
        'En la integral se usa su valor absoluto, porque un área no puede ser negativa. ' +
        'Y ojo con el sentido: si conoces las variables nuevas en función de las viejas, calcula ese determinante y voltéalo, es decir, toma uno entre el resultado.',
      mnemonic: 'Cambias de variables, multiplica por el estiramiento.',
      selfTalk: '¿Por qué al pasar a polares aparece el radio, y cómo se relaciona eso con el jacobiano?',
    },
    reading: {
      text: r`**Definición.** Para $x = x(u,v)$, $y = y(u,v)$ con derivadas parciales continuas, el jacobiano es
$$${J} = ${vm(r`x_u`, r`x_v`, r`y_u`, r`y_v`)} = x_u y_v - x_v y_u$$

**Teorema de cambio de variables.** Si $f$ es continua, la transformación lleva de forma uno a uno (salvo quizá en la frontera) la región $S$ en $D$ y el jacobiano no se anula en el interior, entonces
$$\iint_D f(x,y)\,dA = \iint_S f(x(u,v), y(u,v))\,\left|${J}\right|\,du\,dv$$

**Procedimiento.**

1. Elige $u$ y $v$ para simplificar la región o la función.
2. Describe la nueva región $S$.
3. Calcula el jacobiano (o el inverso y toma el recíproco).
4. Sustituye e integra.

**Notas.** $\frac{\partial(u,v)}{\partial(x,y)}\cdot\frac{\partial(x,y)}{\partial(u,v)} = 1$. En tres variables, el jacobiano es un determinante $3 \times 3$; en esféricas vale $\rho^{2}\sen\phi$ en valor absoluto.`,
      terms: [{ term: 'Jacobiano', def: r`Determinante de las derivadas parciales de una transformación; mide el cambio de área o de volumen.` }],
    },
    kinesthetic: {
      activity: r`Con $x = au + v$, $y = bv$, mueve $a$ y $b$. **Predice** primero cómo cambiará el área del paralelogramo al duplicar $a$ o $b$. Después comprueba con el determinante $ab - 0$ y dibuja en papel el caso $a = 2$, $b = 3$.`,
      explore: {
        params: [
          { name: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'b', min: 0.5, max: 2.5, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-0.5, 3],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['a', 0], color: 'verde', arrow: true },
            { from: [0, 0], to: [1, 'b'], color: 'naranja', arrow: true },
            { from: ['a', 0], to: ['a+1', 'b'], color: 'rojo' },
            { from: [1, 'b'], to: ['a+1', 'b'], color: 'rojo' },
          ],
          alt: 'Paralelogramo con base horizontal de longitud a y altura b, formado a partir del cuadrado unitario.',
        }),
        readouts: [{ label: r`Área $= |ab|$`, expr: 'a*b', decimals: 2 }],
        prompt: r`¿El área cambia igual al mover \verde{$a$} que al mover \naranja{$b$}?`,
      },
    },
    formulas: [r`\frac{\partial(x,y)}{\partial(u,v)} = x_u y_v - x_v y_u`, r`dA = \left|\frac{\partial(x,y)}{\partial(u,v)}\right|du\,dv`],
    mistakes: [
      { wrong: r`$\iint_D f\,dA = \iint_S f\,du\,dv$`, right: r`$\iint_S f\,\left|${J}\right|\,du\,dv$`, why: r`Sin el jacobiano se ignora cómo cambian las áreas.` },
      { wrong: r`Con $u = x + y$, $v = x - y$: $dA = 2\,du\,dv$`, right: r`$dA = \frac{1}{2}\,du\,dv$`, why: r`$-2$ es $\frac{\partial(u,v)}{\partial(x,y)}$; se necesita el valor absoluto de su recíproco.` },
    ],
    realWorld: r`Se usa en gráficas por computadora, en mapas y en probabilidad para transformar variables aleatorias.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'inverso') return inverso(rng, level);
    if (v === 'paralelogramo') return paralelogramo(rng, level);
    if (v === 'elipse') return elipse(rng, level);
    return calcular(rng, level);
  },
});
