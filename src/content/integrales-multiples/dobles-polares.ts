/**
 * Integrales dobles en coordenadas polares: convertir la región y el integrando, y evaluar.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['plantear-limites', 'evaluar', 'desde-rectangulares', 'region-curva'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Ángulo f·π (f racional). */
const angTex = (f: Frac): string => (f.isZero() ? '0' : fmt.pi(f.n, f.d));
const angEx = (f: Frac): string => (f.isZero() ? '0' : ex.pi(f.n, f.d));

/** Valor c · π^p · cuerpo, en LaTeX y en sintaxis del motor. */
interface Val {
  tex: string;
  expr: string;
}

function value(c: Frac, withPi: boolean, body?: Val): Val {
  const num = Math.abs(c.n);
  const sign = c.sign() < 0 ? '-' : '';
  const factors = [...(withPi ? [r`\pi`] : []), ...(body ? [r`\left(${body.tex}\right)`] : [])];
  let tex: string;
  if (factors.length === 0) tex = fmt.num(c);
  else {
    const top = `${num === 1 ? '' : num}${num === 1 ? '' : r`\,`}${factors.join(r`\,`)}`;
    tex = c.d === 1 ? `${sign}${top}` : r`${sign}\frac{${top}}{${c.d}}`;
  }
  const parts = [...(withPi ? ['pi'] : []), ...(body ? [`(${body.expr})`] : [])];
  const expr =
    parts.length === 0 ? c.toExpr() : c.equals(1) ? parts.join('*') : `(${c.toExpr()})*${parts.join('*')}`;
  return { tex, expr };
}

const numAns = (v: Val, c: Frac, exact: boolean) => (exact ? ans.exact(v.expr) : ans.frac(c.n, c.d));

/* -------------------------------------------------------------------------- */
/*  Sectores de anillo                                                         */
/* -------------------------------------------------------------------------- */

interface Sector {
  t0: Frac;
  t1: Frac;
  /** Condición en coordenadas rectangulares ('' si es la vuelta completa). */
  cond: string;
}

const AXIS_SECTORS: Sector[] = [
  { t0: F(0), t1: F(1, 2), cond: r`x \ge 0,\ y \ge 0` },
  { t0: F(1, 2), t1: F(1), cond: r`x \le 0,\ y \ge 0` },
  { t0: F(1), t1: F(3, 2), cond: r`x \le 0,\ y \le 0` },
  { t0: F(3, 2), t1: F(2), cond: r`x \ge 0,\ y \le 0` },
  { t0: F(0), t1: F(1), cond: r`y \ge 0` },
  { t0: F(1), t1: F(2), cond: r`y \le 0` },
  { t0: F(1, 2), t1: F(3, 2), cond: r`x \le 0` },
];
const FULL: Sector = { t0: F(0), t1: F(2), cond: '' };
const SLANT_SECTORS: Sector[] = [
  { t0: F(0), t1: F(1, 4), cond: r`0 \le y \le x` },
  { t0: F(1, 4), t1: F(1, 2), cond: r`0 \le x \le y` },
  { t0: F(0), t1: F(1, 3), cond: r`0 \le y \le \sqrt{3}\,x` },
  { t0: F(1, 4), t1: F(3, 4), cond: r`y \ge |x|` },
  { t0: F(0), t1: F(3, 4), cond: r`y \ge 0,\ y \ge -x` },
];

function regionDesc(s: Sector, r1: number, r2: number): string {
  const base = r1 === 0 ? r`x^{2} + y^{2} \le ${r2 * r2}` : r`${r1 * r1} \le x^{2} + y^{2} \le ${r2 * r2}`;
  return s.cond ? `${base},\\ ${s.cond}` : base;
}

function sectorFigure(s: Sector, r1: number, r2: number): GraphSpec {
  const t0 = s.t0.toNumber() * Math.PI;
  const t1 = s.t1.toNumber() * Math.PI;
  const m = r2 * 1.25;
  const arc = (rad: number) => ({ x: `${rad}cos(t)`, y: `${rad}sin(t)`, t: [t0, t1] as [number, number], color: 'azul' as const });
  const rays = s.cond
    ? [t0, t1].map((t) => ({
        from: [r1 * Math.cos(t), r1 * Math.sin(t)] as [number, number],
        to: [r2 * Math.cos(t), r2 * Math.sin(t)] as [number, number],
        color: 'azul' as const,
      }))
    : [];
  const mid = (t0 + t1) / 2;
  return graph({
    x: [-m, m],
    y: [-m, m],
    equalAspect: true,
    parametric: r1 === 0 ? [arc(r2)] : [arc(r1), arc(r2)],
    segments: [
      ...rays,
      { from: [r1 * Math.cos(mid), r1 * Math.sin(mid)], to: [r2 * Math.cos(mid), r2 * Math.sin(mid)], color: 'naranja', arrow: true },
    ],
    alt: 'Región limitada por arcos de circunferencia centrados en el origen, con un segmento radial naranja que la cruza hacia afuera.',
  });
}

function pickSector(rng: Rng, level: Level): { s: Sector; r1: number; r2: number } {
  if (level === 1) {
    const s = rng.pick([...AXIS_SECTORS, FULL]);
    return { s, r1: 0, r2: rng.int(1, 4) };
  }
  const s = rng.pick(level === 2 ? [...AXIS_SECTORS, FULL] : [...SLANT_SECTORS, ...AXIS_SECTORS]);
  const r2 = rng.int(2, 4);
  return { s, r1: rng.bool(level === 2 ? 0.55 : 0.6) ? rng.int(1, r2 - 1) : 0, r2 };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: plantear los límites                                           */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) {
    // Disco que pasa por el origen: x² + (y ∓ a)² ≤ a² o (x − a)² + y² ≤ a².
    const a = rng.int(1, 6);
    const up = rng.bool();
    const desc = up ? r`x^{2} + (y - ${a})^{2} \le ${a * a}` : r`x^{2} + (y + ${a})^{2} \le ${a * a}`;
    const k = up ? 2 * a : -2 * a;
    const rad = { tex: fmt.coef(k, r`\sen\theta`), expr: ex.coef(k, 'sin(theta)') };
    const t0 = up ? F(0) : F(1);
    const t1 = up ? F(1) : F(2);
    return {
      variant: 'plantear-limites',
      statement: r`Describe en coordenadas polares el disco $D$ dado por $${desc}$: $$\alpha \le \theta \le \beta, \qquad 0 \le r \le g(\theta)$$ Usa ángulos con $0 \le \theta \le 2\pi$.`,
      answer: ans.multi([
        [r`$g(\theta)$`, ans.expr(rad.expr, { vars: ['theta'] })],
        [r`$\alpha$`, ans.exact(angEx(t0))],
        [r`$\beta$`, ans.exact(angEx(t1))],
      ]),
      seconds: 130,
      hints: [
        r`Desarrolla el cuadrado y usa $x^{2} + y^{2} = r^{2}$, $y = r\sen\theta$.`,
        r`El disco está ${up ? 'arriba' : 'abajo'} del eje $x$: ¿qué ángulos apuntan hacia allá?`,
      ],
      solution: [
        step(r`Desarrolla la ecuación de la circunferencia frontera.`, r`x^{2} + y^{2} = ${fmt.coef(k, 'y')}`),
        step(r`Cambia a polares y divide entre $r$ (el origen queda incluido).`, r`r^{2} = ${fmt.coef(k, r`r\sen\theta`)} \;\Rightarrow\; r = ${rad.tex}`, {
          prompt: r`¿Cuál es la ecuación polar $r = g(\theta)$ de la frontera?`,
          answer: ans.expr(rad.expr, { vars: ['theta'] }),
        }),
        step(r`Como $r \ge 0$, se necesita $${fmt.coef(k, r`\sen\theta`)} \ge 0$: eso ocurre en el intervalo siguiente.`, r`${angTex(t0)} \le \theta \le ${angTex(t1)}`),
      ],
    };
  }
  const { s, r1, r2 } = pickSector(rng, level);
  return {
    variant: 'plantear-limites',
    statement: r`Describe en coordenadas polares la región $D = \{(x,y) : ${regionDesc(s, r1, r2)}\}$ en la forma $$a \le r \le b, \qquad \alpha \le \theta \le \beta$$ Usa ángulos con $0 \le \theta \le 2\pi$.`,
    answer: ans.multi([
      [r`$a$`, ans.num(r1)],
      [r`$b$`, ans.num(r2)],
      [r`$\alpha$`, ans.exact(angEx(s.t0))],
      [r`$\beta$`, ans.exact(angEx(s.t1))],
    ]),
    traps: [
      { answer: [String(r1 * r1), String(r2 * r2), angEx(s.t0), angEx(s.t1)], message: r`$x^{2} + y^{2} = r^{2}$: hay que sacar raíz cuadrada para obtener el radio.` },
    ].filter(() => r2 > 1),
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`$x^{2} + y^{2} = r^{2}$ da los límites del radio.`,
      r`Las condiciones sobre los signos de $x$ y $y$ (o sobre rectas por el origen) dan los límites del ángulo.`,
    ],
    solution: [
      step(r`Sustituye $x^{2} + y^{2} = r^{2}$ y saca raíz (el radio no es negativo).`, r`${r1} \le r \le ${r2}`, { prompt: r`¿Cuál es el radio mayor $b$?`, answer: ans.num(r2) }),
      step(
        s.cond ? r`Ubica en el plano la condición $${s.cond}$ y mide los ángulos desde el eje $x$ positivo.` : r`No hay condiciones sobre los signos: se da la vuelta completa.`,
        r`${angTex(s.t0)} \le \theta \le ${angTex(s.t1)}`,
        undefined,
        sectorFigure(s, r1, r2),
      ),
      step(r`La descripción polar es un «rectángulo» en las variables $r$ y $\theta$.`, r`D = \{(r,\theta) : ${r1} \le r \le ${r2},\ ${angTex(s.t0)} \le \theta \le ${angTex(s.t1)}\}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Integrandos radiales                                                       */
/* -------------------------------------------------------------------------- */

interface Radial {
  /** En rectangulares. */
  rect: { tex: string; expr: string };
  /** En polares (sin el factor r). */
  polar: { tex: string; expr: string };
  /** Integrando con el factor r. */
  withR: string;
  anti: string;
  /** Integral en r: coef · body. */
  coef: Frac;
  body?: Val;
}

function radial(rng: Rng, level: Level, r1: number, r2: number): Radial {
  const k = rng.int(1, 6);
  const kind =
    level === 1
      ? rng.pick(['const', 'cuad'])
      : level === 2
        ? rng.pick(['cuad', 'raiz', 'const', 'exp', 'cuarta'])
        : rng.pick(r1 > 0 ? ['raiz', 'inv', 'exp', 'cuarta'] : ['raiz', 'inv', 'exp', 'cuarta']);
  if (kind === 'const') {
    return { rect: { tex: `${k}`, expr: `${k}` }, polar: { tex: `${k}`, expr: `${k}` }, withR: fmt.coef(k, 'r'), anti: fmt.coef(F(k, 2), 'r^{2}'), coef: F(k * (r2 ** 2 - r1 ** 2), 2) };
  }
  if (kind === 'cuad') {
    return {
      rect: { tex: fmt.coef(k, r`\left(x^{2} + y^{2}\right)`), expr: `${k}*(x^2 + y^2)` },
      polar: { tex: fmt.coef(k, 'r^{2}'), expr: `${k}*r^2` },
      withR: fmt.coef(k, 'r^{3}'),
      anti: fmt.coef(F(k, 4), 'r^{4}'),
      coef: F(k * (r2 ** 4 - r1 ** 4), 4),
    };
  }
  if (kind === 'cuarta') {
    return {
      rect: { tex: fmt.coef(k, r`\left(x^{2} + y^{2}\right)^{2}`), expr: `${k}*(x^2 + y^2)^2` },
      polar: { tex: fmt.coef(k, 'r^{4}'), expr: `${k}*r^4` },
      withR: fmt.coef(k, 'r^{5}'),
      anti: fmt.coef(F(k, 6), 'r^{6}'),
      coef: F(k * (r2 ** 6 - r1 ** 6), 6),
    };
  }
  if (kind === 'raiz') {
    return {
      rect: { tex: fmt.coef(k, r`\sqrt{x^{2} + y^{2}}`), expr: `${k}*sqrt(x^2 + y^2)` },
      polar: { tex: fmt.coef(k, 'r'), expr: `${k}*r` },
      withR: fmt.coef(k, 'r^{2}'),
      anti: fmt.coef(F(k, 3), 'r^{3}'),
      coef: F(k * (r2 ** 3 - r1 ** 3), 3),
    };
  }
  if (kind === 'inv') {
    return {
      rect: { tex: r`\frac{${k}}{\sqrt{x^{2} + y^{2}}}`, expr: `${k}/sqrt(x^2 + y^2)` },
      polar: { tex: r`\frac{${k}}{r}`, expr: `${k}/r` },
      withR: `${k}`,
      anti: fmt.coef(k, 'r'),
      coef: F(k * (r2 - r1)),
    };
  }
  const neg = rng.bool();
  const e = (v: number): { tex: string; expr: string } =>
    v === 0 ? { tex: '1', expr: '1' } : v === 1 ? (neg ? { tex: 'e^{-1}', expr: 'e^(-1)' } : { tex: 'e', expr: 'e' }) : { tex: `e^{${neg ? '-' : ''}${v}}`, expr: `e^(${neg ? '-' : ''}${v})` };
  const hi = e(r2 * r2);
  const lo = e(r1 * r1);
  const body = neg ? { tex: `${lo.tex} - ${hi.tex}`, expr: `${lo.expr} - ${hi.expr}` } : { tex: `${hi.tex} - ${lo.tex}`, expr: `${hi.expr} - ${lo.expr}` };
  const sign = neg ? '-' : '';
  return {
    rect: { tex: fmt.coef(k, r`e^{${sign}\left(x^{2} + y^{2}\right)}`), expr: `${k}*e^(${sign}(x^2 + y^2))` },
    polar: { tex: fmt.coef(k, `e^{${sign}r^{2}}`), expr: `${k}*e^(${sign}r^2)` },
    withR: fmt.coef(k, r`r\,e^{${sign}r^{2}}`),
    anti: fmt.coef(F(neg ? -k : k, 2), `e^{${sign}r^{2}}`),
    coef: F(k, 2),
    body,
  };
}

/** Pasos y respuesta comunes para un integrando radial en un sector. */
function radialSolution(f: Radial, s: Sector, r1: number, r2: number) {
  const dt = s.t1.sub(s.t0);
  const total = f.coef.mul(dt);
  const ans_ = value(total, true, f.body);
  const inner = value(f.coef, false, f.body);
  const setup = r`\int_{${angTex(s.t0)}}^{${angTex(s.t1)}}\int_{${r1}}^{${r2}} ${f.withR}\,dr\,d\theta`;
  const steps = [
    step(r`Integra en $r$.`, r`\int_{${r1}}^{${r2}} ${f.withR}\,dr = \left[${f.anti}\right]_{${r1}}^{${r2}} = ${inner.tex}`, {
      prompt: r`¿Cuánto vale la integral en $r$?`,
      answer: f.body ? ans.exact(inner.expr) : ans.frac(f.coef.n, f.coef.d),
    }),
    step(r`Lo que queda no depende de $\theta$: multiplica por el ancho del intervalo angular, $${angTex(s.t1)} - ${s.t0.sign() < 0 ? r`\left(${angTex(s.t0)}\right)` : angTex(s.t0)} = ${angTex(dt)}$.`, ans_.tex),
  ];
  return { ans_, setup, steps };
}

function evaluar(rng: Rng, level: Level): Problem {
  const { s, r1: a, r2 } = pickSector(rng, level);
  // El integrando 1/r solo se usa lejos del origen.
  let r1 = a;
  const f0Level = level;
  let f = radial(rng, f0Level, r1, r2);
  if (f.rect.expr.includes('/sqrt') && r1 === 0) {
    r1 = rng.int(1, r2 - 1);
    f = { ...f, coef: f.coef.div(r2).mul(r2 - r1) };
  }
  const sol = radialSolution(f, s, r1, r2);
  const integrand = f.rect.tex;
  return {
    variant: 'evaluar',
    statement: r`Calcula $\displaystyle\iint_D ${integrand}\,dA$, donde $D = \{(x,y) : ${regionDesc(s, r1, r2)}\}$. Usa coordenadas polares y da el valor exacto.`,
    answer: ans.exact(sol.ans_.expr),
    oracle: {
      kind: 'multi-integral',
      f: `(${f.polar.expr})*r`,
      vars: ['r', 'theta'],
      limits: [[r1, r2], [angEx(s.t0), angEx(s.t1)]],
    },
    traps: [],
    seconds: level === 1 ? 90 : level === 2 ? 130 : 160,
    hints: [
      r`Usa $x^{2} + y^{2} = r^{2}$ y no olvides que $dA = r\,dr\,d\theta$.`,
      r`Radio de $${r1}$ a $${r2}$; decide el ángulo a partir de las condiciones sobre $x$ y $y$.`,
    ],
    solution: [
      step(
        r`Convierte la región, el integrando ($x^{2} + y^{2} = r^{2}$, así que queda $${f.polar.tex}$) y el área $dA = r\,dr\,d\theta$.`,
        sol.setup,
        undefined,
        sectorFigure(s, r1, r2),
      ),
      ...sol.steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: convertir una integral rectangular                             */
/* -------------------------------------------------------------------------- */

function desdeRect(rng: Rng, level: Level): Problem {
  const a = rng.int(1, level === 1 ? 4 : 3);
  const a2 = a * a;
  const shapeName =
    level === 1 ? rng.pick(['arriba', 'cuarto']) : level === 2 ? rng.pick(['arriba', 'cuarto', 'abajo', 'derecha']) : rng.pick(['abajo', 'derecha', 'disco', 'izquierda']);
  const horizontal = shapeName === 'derecha' || shapeName === 'izquierda';
  const u = horizontal ? 'y' : 'x';
  const v = horizontal ? 'x' : 'y';
  const root = { tex: r`\sqrt{${a2} - ${u}^{2}}`, expr: `sqrt(${a2} - ${u}^2)` };
  const neg = { tex: `-${root.tex}`, expr: `-${root.expr}` };
  const zero = { tex: '0', expr: '0' };
  const table: Record<string, { from: number; lo: Val; hi: Val; s: Sector }> = {
    arriba: { from: -a, lo: zero, hi: root, s: AXIS_SECTORS[4]! },
    cuarto: { from: 0, lo: zero, hi: root, s: AXIS_SECTORS[0]! },
    abajo: { from: -a, lo: neg, hi: zero, s: AXIS_SECTORS[5]! },
    derecha: { from: -a, lo: zero, hi: root, s: { t0: F(-1, 2), t1: F(1, 2), cond: r`x \ge 0` } },
    izquierda: { from: -a, lo: neg, hi: zero, s: AXIS_SECTORS[6]! },
    disco: { from: -a, lo: neg, hi: root, s: FULL },
  };
  const t = table[shapeName]!;
  const f = radial(rng, level === 3 ? (rng.bool() ? 2 : 3) : level, 0, a);
  if (f.rect.expr.includes('/sqrt')) return desdeRect(rng, level);
  const sol = radialSolution(f, t.s, 0, a);
  return {
    variant: 'desde-rectangulares',
    statement: r`Calcula convirtiendo a coordenadas polares y da el valor exacto: $$\int_{${t.from}}^{${a}}\int_{${t.lo.tex}}^{${t.hi.tex}} ${f.rect.tex}\,d${v}\,d${u}$$`,
    answer: ans.exact(sol.ans_.expr),
    oracle: {
      kind: 'multi-integral',
      f: f.rect.expr,
      vars: [v, u],
      limits: [[t.lo.expr, t.hi.expr], [t.from, a]],
    },
    seconds: level === 1 ? 130 : level === 2 ? 170 : 200,
    hints: [
      r`Los límites con raíz vienen de la circunferencia $x^{2} + y^{2} = ${a2}$. Dibuja qué parte del disco es la región.`,
      r`Al convertir, $d${v}\,d${u}$ se sustituye por $r\,dr\,d\theta$.`,
    ],
    solution: [
      step(r`Lee la región: $${v} = \pm\sqrt{${a2} - ${u}^{2}}$ es parte de la circunferencia de radio $${a}$.`, r`${t.from} \le ${u} \le ${a}, \quad ${t.lo.tex} \le ${v} \le ${t.hi.tex}`, undefined, sectorFigure(t.s, 0, a)),
      step(r`En polares la región es $0 \le r \le ${a}$, $${angTex(t.s.t0)} \le \theta \le ${angTex(t.s.t1)}$; el integrando es $${f.polar.tex}$ y $dA = r\,dr\,d\theta$.`, sol.setup),
      ...sol.steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: regiones limitadas por curvas polares                          */
/* -------------------------------------------------------------------------- */

function regionCurva(rng: Rng, level: Level): Problem {
  const curve = level === 1 ? 'circulo' : level === 2 ? rng.pick(['circulo', 'cardioide']) : rng.pick(['circulo', 'cardioide']);
  const trig = rng.bool() ? 'cos' : 'sin';
  const coord = trig === 'cos' ? 'x' : 'y';
  const trigT = trig === 'cos' ? r`\cos\theta` : r`\sen\theta`;
  const a = rng.int(1, level === 1 ? 5 : 3);
  const k = rng.int(1, level === 1 ? 6 : 4);
  const sg = curve === 'cardioide' ? rng.sign() : 1;
  const fk =
    level === 1
      ? 'const'
      : level === 2
        ? curve === 'circulo' ? rng.pick(['r', 'r2']) : 'const'
        : curve === 'circulo' ? rng.pick(['coord', 'r2']) : rng.pick(['r', 'coord']);

  const rad =
    curve === 'circulo'
      ? { tex: fmt.coef(2 * a, trigT), expr: ex.coef(2 * a, `${trig}(theta)`) }
      : {
          tex: fmt.coef(a, r`\left(1 ${sg > 0 ? '+' : '-'} ${trigT}\right)`),
          expr: `${a}*(1 ${sg > 0 ? '+' : '-'} ${trig}(theta))`,
        };
  const [t0, t1] =
    curve === 'cardioide' ? [F(0), F(2)] : trig === 'cos' ? [F(-1, 2), F(1, 2)] : [F(0), F(1)];

  const f = {
    const: { tex: `${k}`, expr: `${k}`, m: 1, pre: '' },
    r: { tex: fmt.coef(k, r`\sqrt{x^{2} + y^{2}}`), expr: `${k}*r`, m: 2, pre: '' },
    r2: { tex: fmt.coef(k, r`\left(x^{2} + y^{2}\right)`), expr: `${k}*r^2`, m: 3, pre: '' },
    coord: { tex: fmt.coef(k, coord), expr: `${k}*r*${trig}(theta)`, m: 2, pre: trigT },
  }[fk as 'const' | 'r' | 'r2' | 'coord'];

  let c: Frac;
  let withPi = true;
  if (curve === 'circulo') {
    if (fk === 'const') c = F(k * a * a);
    else if (fk === 'r') { c = F(32 * k * a ** 3, 9); withPi = false; }
    else if (fk === 'r2') c = F(3 * k * a ** 4, 2);
    else c = F(k * a ** 3);
  } else {
    if (fk === 'const') c = F(3 * k * a * a, 2);
    else if (fk === 'r') c = F(5 * k * a ** 3, 3);
    else c = F(sg * 5 * k * a ** 3, 4);
  }
  const res = value(c, withPi);

  // Integral en r: k r^(m+1)/(m+1) evaluada en r = g(θ).
  const p = f.m + 1;
  const innerCoef = F(k * (curve === 'circulo' ? (2 * a) ** p : a ** p), p);
  const base = curve === 'circulo' ? (p === 1 ? trigT : `${trig === 'cos' ? r`\cos` : r`\sen`}^{${p}}\\theta`) : r`\left(1 ${sg > 0 ? '+' : '-'} ${trigT}\right)^{${p}}`;
  const thetaIntegrand = `${fmt.coef(innerCoef, base)}${f.pre ? r`\,` + f.pre : ''}`;
  const baseEx = curve === 'circulo' ? `${trig}(theta)^${p}` : `(1 ${sg > 0 ? '+' : '-'} ${trig}(theta))^${p}`;
  const thetaEx = `(${innerCoef.toExpr()})*${baseEx}${fk === 'coord' ? `*${trig}(theta)` : ''}`;

  const identity =
    curve === 'circulo'
      ? fk === 'r'
        ? r`Para el cubo, separa un factor: $\cos^{3}\theta = (1 - \sen^{2}\theta)\cos\theta$ (o $\sen^{3}\theta = (1 - \cos^{2}\theta)\sen\theta$) y sustituye.`
        : fk === 'const'
          ? r`Usa la identidad del ángulo doble: $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$, $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$.`
          : r`Para la cuarta potencia aplica dos veces las identidades del ángulo doble; en este intervalo $\int \cos^{4}\theta\,d\theta$ y $\int \sen^{4}\theta\,d\theta$ valen $\frac{3\pi}{8}$.`
      : r`Desarrolla la potencia e integra en una vuelta completa: las potencias impares de seno y coseno dan $0$, la de grado 2 promedia $\frac{1}{2}$ y la de grado 4 promedia $\frac{3}{8}$.`;

  const graphSpec: GraphSpec = graph({
    x: curve === 'circulo' ? (trig === 'cos' ? [-a, 3 * a] : [-2 * a, 2 * a]) : trig === 'cos' ? [-2.5 * a, 2.5 * a] : [-2 * a, 2 * a],
    y: curve === 'circulo' ? (trig === 'sin' ? [-a, 3 * a] : [-2 * a, 2 * a]) : trig === 'sin' ? [-2.5 * a, 2.5 * a] : [-2 * a, 2 * a],
    equalAspect: true,
    polar: [{ r: rad.expr, theta: [t0.toNumber() * Math.PI, t1.toNumber() * Math.PI], color: 'azul' }],
    alt: curve === 'circulo' ? 'Circunferencia que pasa por el origen, dibujada en azul.' : 'Cardioide dibujada en azul, con su punta en el origen.',
  });

  return {
    variant: 'region-curva',
    statement: r`Sea $D$ la región encerrada por la curva polar $r = ${rad.tex}$. Calcula $\displaystyle\iint_D ${f.tex}\,dA$. Da el valor exacto.`,
    figure: graphSpec,
    answer: numAns(res, c, withPi),
    oracle: {
      kind: 'multi-integral',
      f: `(${f.expr})*r`,
      vars: ['r', 'theta'],
      limits: [[0, rad.expr], [angEx(t0), angEx(t1)]],
    },
    seconds: level === 1 ? 140 : level === 2 ? 190 : 240,
    hints: [
      r`El radio va desde el polo, $r = 0$, hasta la curva; busca qué ángulos recorren la curva una sola vez.`,
      r`Recuerda $dA = r\,dr\,d\theta$${fk === 'coord' ? r` y que $${coord} = r${trigT}$` : ''}.`,
    ],
    solution: [
      step(
        r`La curva se recorre una vez para $${angTex(t0)} \le \theta \le ${angTex(t1)}$, con $r$ desde $0$ hasta la curva.`,
        r`\int_{${angTex(t0)}}^{${angTex(t1)}}\int_{0}^{${rad.tex}} ${fk === 'coord' ? r`${fmt.coef(k, 'r^{2}')}\,${trigT}` : fmt.coef(k, f.m === 1 ? 'r' : `r^{${f.m}}`)}\,dr\,d\theta`,
      ),
      step(r`Integra en $r$ y evalúa en la curva.`, r`\int_{${angTex(t0)}}^{${angTex(t1)}} ${thetaIntegrand}\,d\theta`, {
        prompt: r`¿Qué función de $\theta$ queda para integrar?`,
        answer: ans.expr(thetaEx, { vars: ['theta'] }),
      }),
      step(r`Integra en $\theta$. ${identity}`, res.tex),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/dobles-polares',
  lesson: {
    intro: r`Cuando la región es un disco, un anillo o un sector, o el integrando contiene $x^{2} + y^{2}$, las coordenadas polares simplifican mucho el trabajo. Se sustituye $x = r\cos\theta$, $y = r\sen\theta$ y, muy importante, $dA = r\,dr\,d\theta$.`,
    visual: {
      text: r`En polares el plano se corta con **arcos** y **rayos**. Cada pieza pequeña es casi un rectángulo: su lado radial mide $\Delta r$ y su lado curvo mide $\naranja{r}\,\Delta\theta$. Las piezas lejanas al origen son más grandes, por eso su área es $\Delta A \approx \naranja{r}\,\Delta r\,\Delta\theta$. Ese $\naranja{r}$ es el factor que no se debe olvidar.`,
      figures: [
        {
          figure: graph({
            x: [-0.4, 3.4],
            y: [-0.4, 3.4],
            equalAspect: true,
            parametric: [1, 2, 3].map((k) => ({ x: `${k}cos(t)`, y: `${k}sin(t)`, t: [0, 1.5708] as [number, number], color: 'azul' as const })),
            segments: [0, 0.5236, 1.0472, 1.5708].map((t) => ({
              from: [0, 0] as [number, number],
              to: [3 * Math.cos(t), 3 * Math.sin(t)] as [number, number],
              color: 'gris' as const,
            })),
            arcs: [
              { cx: 0, cy: 0, r: 1, from: 0.5236, to: 1.0472, color: 'naranja' },
              { cx: 0, cy: 0, r: 3, from: 0.5236, to: 1.0472, color: 'naranja' },
            ],
            alt: 'Un cuarto de disco dividido por tres arcos y varios rayos; las piezas cercanas al origen son más chicas que las lejanas.',
          }),
          caption: r`Con el mismo $\Delta\theta$, el arco naranja lejano es tres veces más largo que el cercano.`,
        },
      ],
    },
    auditory: {
      script: 'Imagina una pizza. Para cortarla no usas líneas en cuadrícula: usas cortes que salen del centro y también círculos. Así funcionan las coordenadas polares. Cada pedacito se describe con la distancia al centro y con el ángulo. Ahora fíjate en algo importante. Un pedacito cerca del centro es pequeñísimo, y uno cerca de la orilla, con el mismo ángulo, es mucho más ancho. Por eso al sumar áreas hay que multiplicar por el radio. Ese radio extra es el detalle que más se olvida. Usa polares cuando veas discos, anillos o la suma de equis al cuadrado con ye al cuadrado. Cambia tres cosas: la región, la función y el diferencial de área. Si cambias solo dos, el resultado sale mal.',
      mnemonic: 'En polares, el área lleva una erre de regalo.',
      selfTalk: '¿De dónde sale el factor erre en el diferencial de área?',
    },
    reading: {
      text: r`**Cambio a polares.** Si $D = \{(r,\theta) : \alpha \le \theta \le \beta,\ h_1(\theta) \le r \le h_2(\theta)\}$ con $0 \le h_1 \le h_2$, $0 \le \beta - \alpha \le 2\pi$ y $f$ continua en $D$, entonces
$$\iint_D f(x,y)\,dA = \int_{\alpha}^{\beta}\int_{h_1(\theta)}^{h_2(\theta)} f(r\cos\theta, r\sen\theta)\,r\,dr\,d\theta$$

**Procedimiento.**
1. Dibuja la región y describe de dónde a dónde van $\theta$ y $r$.
2. Sustituye $x = r\cos\theta$, $y = r\sen\theta$, $x^{2} + y^{2} = r^{2}$.
3. Cambia $dA$ por $r\,dr\,d\theta$.
4. Integra primero en $r$ y luego en $\theta$.

**Notas.** Si los límites son constantes y el integrando no depende de $\theta$, la integral angular solo multiplica por $\beta - \alpha$. La circunferencia $x^{2} + y^{2} = 2ax$ es $r = 2a\cos\theta$, con $-\pi/2 \le \theta \le \pi/2$; la circunferencia $x^{2} + y^{2} = 2ay$ es $r = 2a\sen\theta$, con $0 \le \theta \le \pi$.`,
      terms: [{ term: 'Elemento de área polar', def: r`$dA = r\,dr\,d\theta$: el área de un pedazo de sector crece con la distancia al origen.` }],
    },
    kinesthetic: {
      activity: r`Calcula a mano el área de un cuarto de disco de radio $4$ en polares, primero olvidando el factor $r$ y luego incluyéndolo. Compara cada resultado con $\frac{1}{4}\pi\cdot 4^{2}$. Después mueve el deslizador y observa cómo crece el área de la pieza entre los radios $a$ y $a + 1$ con un ángulo fijo.`,
      explore: {
        params: [{ name: 'a', min: 0.5, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-0.5, 4.5],
          equalAspect: true,
          parametric: [
            { x: 'a*cos(t)', y: 'a*sin(t)', t: [0.3, 1.1], color: 'azul' },
            { x: '(a+1)cos(t)', y: '(a+1)sin(t)', t: [0.3, 1.1], color: 'azul' },
          ],
          segments: [
            { from: ['0.955336a', '0.29552a'], to: ['0.955336(a+1)', '0.29552(a+1)'], color: 'naranja' },
            { from: ['0.453596a', '0.891207a'], to: ['0.453596(a+1)', '0.891207(a+1)'], color: 'naranja' },
          ],
          alt: 'Pieza de anillo entre dos arcos y dos rayos, que se aleja del origen al mover el deslizador.',
        }),
        readouts: [{ label: r`Área de la pieza (ángulo de $0.8$ rad)`, expr: '0.4*(2a + 1)', decimals: 2 }],
        prompt: r`El ancho en $r$ y el ángulo no cambian. ¿Por qué aumenta el área al alejarte?`,
      },
    },
    formulas: [
      r`x = r\cos\theta, \quad y = r\sen\theta, \quad x^{2} + y^{2} = r^{2}`,
      r`dA = r\,dr\,d\theta`,
      r`\iint_D f\,dA = \int_{\alpha}^{\beta}\int_{h_1(\theta)}^{h_2(\theta)} f(r\cos\theta, r\sen\theta)\,r\,dr\,d\theta`,
    ],
    mistakes: [
      { wrong: r`$dA = dr\,d\theta$`, right: r`$dA = r\,dr\,d\theta$`, why: r`Un arco de ángulo $\Delta\theta$ a distancia $r$ mide $r\,\Delta\theta$, no $\Delta\theta$.` },
      { wrong: r`Para $x^{2} + y^{2} \le 9$: $0 \le r \le 9$`, right: r`$0 \le r \le 3$`, why: r`$x^{2} + y^{2}$ es $r^{2}$: el radio es la raíz cuadrada.` },
    ],
    realWorld: r`Antenas, tuberías, discos y campos de riego tienen forma circular; la integral $\int_{-\infty}^{\infty} e^{-x^{2}}\,dx$, base de la campana de la estadística, se calcula pasando a polares.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'evaluar') return evaluar(rng, level);
    if (v === 'desde-rectangulares') return desdeRect(rng, level);
    if (v === 'region-curva') return regionCurva(rng, level);
    return plantear(rng, level);
  },
});
