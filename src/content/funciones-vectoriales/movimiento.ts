/**
 * Movimiento en el espacio: velocidad, rapidez, aceleración, posición y proyectiles.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, NAMES, isPerfectSquare } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer } from '@/core/types';
import { BR, angTex } from './_funciones-vectoriales';

const VARIANTS = ['cinematica', 'posicion', 'proyectil', 'rapidez-minima'] as const;
type Variant = (typeof VARIANTS)[number];

const V = r`\mathbf{v}`;
const A = r`\mathbf{a}`;

const QUADS: [number, number, number][] = [
  [1, 2, 2],
  [2, 3, 6],
  [1, 4, 8],
  [4, 4, 7],
  [2, 6, 9],
  [6, 6, 7],
];

const lengthAns = (n: number): SimpleAnswer => (isPerfectSquare(n) ? ans.num(Math.sqrt(n)) : ans.exact(ex.sqrt(n)));
const sqSum = (v: number[]): string => v.map((x) => `${fmt.paren(x)}^{2}`).join(' + ');

/* -------------------------------------------------------------------------- */
/*  Variante 1: velocidad, rapidez y aceleración                               */
/* -------------------------------------------------------------------------- */

interface Kin {
  tex: string[];
  expr: string[];
  vTex: string[];
  aTex: string[];
  v: (string | number)[];
  a: (string | number)[];
  vTexAt: string[];
  aTexAt: string[];
  speedSq: number;
  t0: { tex: string; value: number };
}

function polyKin(rng: Rng, level: Level): Kin {
  const t0 = rng.pick([1, 2, -1]);
  let v: number[];
  if (level === 1) {
    const q = rng.pick(QUADS);
    v = rng.shuffle(q).map((x) => x * rng.sign());
  } else {
    v = [rng.intNZ(-7, 7), rng.intNZ(-7, 7), rng.intNZ(-7, 7)];
  }
  const cubicAt = level === 1 ? -1 : rng.int(0, 2);
  const tex: string[] = [];
  const expr: string[] = [];
  const vTex: string[] = [];
  const aTex: string[] = [];
  const a: number[] = [];
  for (let i = 0; i < 3; i++) {
    const c2 = rng.intNZ(-3, 3);
    const c3 = i === cubicAt ? rng.intNZ(-2, 2) : 0;
    const c1 = v[i]! - 2 * c2 * t0 - 3 * c3 * t0 * t0;
    tex.push(fmt.terms([[c3, 't^{3}'], [c2, 't^{2}'], [c1, 't']]));
    expr.push(ex.terms([[c3, 't^3'], [c2, 't^2'], [c1, 't']]));
    vTex.push(fmt.terms([[3 * c3, 't^{2}'], [2 * c2, 't'], [c1, '']]));
    aTex.push(fmt.terms([[6 * c3, 't'], [2 * c2, '']]));
    a.push(2 * c2 + 6 * c3 * t0);
  }
  return {
    tex,
    expr,
    vTex,
    aTex,
    v,
    a,
    vTexAt: v.map(String),
    aTexAt: a.map(String),
    speedSq: v.reduce((s, x) => s + x * x, 0),
    t0: { tex: `${t0}`, value: t0 },
  };
}

function helixKin(rng: Rng): Kin {
  const R = rng.int(2, 5);
  const w = rng.int(2, 3);
  const c = rng.intNZ(-6, 6);
  const q = rng.int(1, 4);
  const t0 = (q * Math.PI) / (2 * w);
  const cs = [1, 0, -1, 0][q % 4]!;
  const sn = [0, 1, 0, -1][q % 4]!;
  const v = [-R * w * sn, R * w * cs, c];
  const a = [-R * w * w * cs, -R * w * w * sn, 0];
  return {
    tex: [r`${R}\cos ${w}t`, r`${R}\sen ${w}t`, fmt.coef(c, 't')],
    expr: [`${R}cos(${w}t)`, `${R}sen(${w}t)`, ex.coef(c, 't')],
    vTex: [r`${-R * w}\sen ${w}t`, r`${R * w}\cos ${w}t`, `${c}`],
    aTex: [r`${-R * w * w}\cos ${w}t`, r`${-R * w * w}\sen ${w}t`, '0'],
    v,
    a,
    vTexAt: v.map(String),
    aTexAt: a.map(String),
    speedSq: R * R * w * w + c * c,
    t0: { tex: fmt.pi(q, 2 * w), value: t0 },
  };
}

function cinematica(rng: Rng, level: Level): Problem {
  const k = level === 3 ? helixKin(rng) : polyKin(rng, level);
  const v = k.v as number[];
  const a = k.a as number[];
  const oracle: Oracle[] = [
    ...[0, 1, 2].map((i) => ({ kind: 'derivative' as const, f: k.expr[i]!, var: 't', at: k.t0.value, part: 0, component: i })),
    { kind: 'value', expr: `sqrt(${v.map((x) => `(${x})^2`).join(' + ')})`, at: {}, part: 1 },
    ...[0, 1, 2].map((i) => ({ kind: 'derivative' as const, f: k.expr[i]!, var: 't', order: 2, at: k.t0.value, part: 2, component: i })),
  ];
  return {
    variant: 'cinematica',
    statement: r`Una partícula tiene posición $${BR}(t) = ${angTex(k.tex)}$. Halla su velocidad, su rapidez y su aceleración en $t = ${k.t0.tex}$.`,
    answer: ans.multi([
      [r`Velocidad $${V}(${k.t0.tex})$`, ans.vector(v)],
      [r`Rapidez $|${V}(${k.t0.tex})|$`, lengthAns(k.speedSq)],
      [r`Aceleración $${A}(${k.t0.tex})$`, ans.vector(a)],
    ]),
    oracle,
    seconds: level === 1 ? 120 : level === 2 ? 150 : 180,
    hints: [r`La velocidad es la primera derivada de la posición y la aceleración es la segunda.`, r`La rapidez es la magnitud de la velocidad.`],
    solution: [
      step(r`La velocidad es la derivada de la posición.`, r`${V}(t) = ${BR}'(t) = ${angTex(k.vTex)}`),
      step(r`La aceleración es la derivada de la velocidad.`, r`${A}(t) = ${V}'(t) = ${angTex(k.aTex)}`),
      step(r`Sustituye $t = ${k.t0.tex}$ en la velocidad.`, r`${V}(${k.t0.tex}) = ${angTex(k.vTexAt)}`, {
        prompt: r`Escribe $${V}(${k.t0.tex})$.`,
        answer: ans.vector(v),
      }),
      step(r`La rapidez es la magnitud de ese vector (un número, sin dirección).`, r`|${V}(${k.t0.tex})| = \sqrt{${sqSum(v)}} = ${fmt.sqrt(k.speedSq)}`),
      step(r`Sustituye $t = ${k.t0.tex}$ en la aceleración.`, r`${A}(${k.t0.tex}) = ${angTex(k.aTexAt)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de la aceleración a la posición                                */
/* -------------------------------------------------------------------------- */

interface Accel {
  aTex: string;
  aExpr: string;
  /** v(t) y r(t) en LaTeX. */
  vTex: string;
  rTex: string;
  rAt: string;
  rAtTex: string;
  v0: number;
  r0: number;
}

function polyAccel(rng: Rng, level: Level, T: number): Accel {
  const v0 = rng.int(-6, 6);
  const r0 = rng.int(-6, 6);
  const kind = level === 1 ? 0 : rng.pick([0, 1, 1, 2]);
  const c = rng.intNZ(-3, 3);
  if (kind === 0) {
    const acc = 2 * c;
    const at = r0 + v0 * T + c * T * T;
    return {
      aTex: `${acc}`,
      aExpr: `${acc}`,
      vTex: fmt.terms([[acc, 't'], [v0, '']]),
      rTex: fmt.terms([[c, 't^{2}'], [v0, 't'], [r0, '']]),
      rAt: `${at}`,
      rAtTex: `${at}`,
      v0,
      r0,
    };
  }
  const n = kind === 1 ? 1 : 2;
  const acc = c * (n + 1) * (n + 2);
  const at = r0 + v0 * T + c * T ** (n + 2);
  const pw = n === 1 ? 't' : 't^{2}';
  return {
    aTex: fmt.coef(acc, pw),
    aExpr: ex.coef(acc, n === 1 ? 't' : 't^2'),
    vTex: fmt.terms([[c * (n + 2), `t^{${n + 1}}`], [v0, '']]),
    rTex: fmt.terms([[c, `t^{${n + 2}}`], [v0, 't'], [r0, '']]),
    rAt: `${at}`,
    rAtTex: `${at}`,
    v0,
    r0,
  };
}

function trigAccels(rng: Rng): Accel[] {
  const A1 = rng.intNZ(-4, 4);
  const B = rng.intNZ(-4, 4);
  const C = rng.intNZ(-2, 2);
  const vx = rng.int(-4, 4);
  const vy = rng.int(-4, 4);
  const rx = rng.int(-5, 5);
  const ry = rng.int(-5, 5);
  const rz = rng.int(-5, 5);
  const xA: Accel = {
    aTex: fmt.coef(A1, r`\cos t`),
    aExpr: ex.coef(A1, 'cos(t)'),
    vTex: fmt.terms([[A1, r`\sen t`], [vx, '']]),
    rTex: fmt.terms([[-A1, r`\cos t`], [vx, 't'], [rx + A1, '']]),
    rAt: ex.terms([[rx + 2 * A1, ''], [vx, 'pi']]),
    rAtTex: fmt.terms([[rx + 2 * A1, ''], [vx, r`\pi`]]),
    v0: vx,
    r0: rx,
  };
  const yA: Accel = {
    aTex: fmt.coef(B, r`\sen t`),
    aExpr: ex.coef(B, 'sen(t)'),
    vTex: fmt.terms([[-B, r`\cos t`], [vy + B, '']]),
    rTex: fmt.terms([[-B, r`\sen t`], [vy + B, 't'], [ry, '']]),
    rAt: ex.terms([[ry, ''], [vy + B, 'pi']]),
    rAtTex: fmt.terms([[ry, ''], [vy + B, r`\pi`]]),
    v0: vy,
    r0: ry,
  };
  const zA: Accel = {
    aTex: fmt.coef(6 * C, 't'),
    aExpr: ex.coef(6 * C, 't'),
    vTex: fmt.coef(3 * C, 't^{2}'),
    rTex: fmt.terms([[C, 't^{3}'], [rz, '']]),
    rAt: ex.terms([[rz, ''], [C, 'pi^3']]),
    rAtTex: fmt.terms([[rz, ''], [C, r`\pi^{3}`]]),
    v0: 0,
    r0: rz,
  };
  return [xA, yA, zA];
}

function posicion(rng: Rng, level: Level): Problem {
  const T = level === 1 ? rng.int(1, 4) : rng.int(1, 3);
  const comps = level === 3 ? rng.shuffle(trigAccels(rng)) : [polyAccel(rng, level, T), polyAccel(rng, level, T), polyAccel(rng, level, T)];
  // En el nivel 2 al menos una aceleración debe depender de t.
  for (let i = 0; i < 40 && level === 2 && comps.every((c) => !c.aTex.includes('t')); i++) comps[0] = polyAccel(rng, 2, T);
  const TT = level === 3 ? { tex: r`\pi`, expr: 'pi' } : { tex: `${T}`, expr: `${T}` };
  const v0 = comps.map((c) => c.v0);
  const r0 = comps.map((c) => c.r0);
  return {
    variant: 'posicion',
    statement: r`Una partícula parte de $${BR}(0) = ${fmt.vec(...r0)}$ con velocidad $${V}(0) = ${fmt.vec(...v0)}$ y tiene aceleración $${A}(t) = ${angTex(comps.map((c) => c.aTex))}$. ¿En qué punto está en $t = ${TT.tex}$? Da valores exactos.`,
    answer: ans.tuple(comps.map((c) => c.rAt)),
    // r(T) = r₀ + v₀T + ∫₀ᵀ (T − t)·a(t) dt, comprobación independiente de las antiderivadas.
    oracle: comps.map((c, i) => ({
      kind: 'integral' as const,
      f: `((${TT.expr}) - t)*(${c.aExpr}) + (${c.v0}) + (${c.r0})/(${TT.expr})`,
      var: 't',
      a: 0,
      b: TT.expr,
      component: i,
    })),
    seconds: level === 1 ? 110 : level === 2 ? 160 : 210,
    hints: [
      r`Integra la aceleración para obtener la velocidad y usa $${V}(0)$ para hallar la constante.`,
      r`Integra la velocidad para obtener la posición y usa $${BR}(0)$. Al final sustituye $t = ${TT.tex}$.`,
    ],
    solution: [
      step(r`Integra la aceleración; las constantes se eligen para que $${V}(0)$ sea el dado.`, r`${V}(t) = ${angTex(comps.map((c) => c.vTex))}`),
      step(r`Integra la velocidad; ahora las constantes se eligen con $${BR}(0)$.`, r`${BR}(t) = ${angTex(comps.map((c) => c.rTex))}`),
      step(r`Sustituye $t = ${TT.tex}$.`, r`${BR}(${TT.tex}) = \left(${comps.map((c) => c.rAtTex).join(r`,\ `)}\right)`, {
        prompt: r`¿Cuál es la coordenada $x$ en $t = ${TT.tex}$?`,
        answer: level === 3 ? ans.exact(comps[0]!.rAt) : ans.num(Number(comps[0]!.rAt)),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: proyectiles                                                    */
/* -------------------------------------------------------------------------- */

const G = 9.8;
const d1 = (x: number): number => Math.round(x * 10) / 10;

const objects = ['una pelota', 'un balón', 'una piedra', 'una flecha', 'un paquete'];

function proyectil(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const obj = rng.pick(objects);
  const gravity = r`Usa $g = 9.8\ \text{m/s}^2$ y desprecia la resistencia del aire.`;

  if (level === 1) {
    const k = rng.int(1, 5);
    const h = d1(4.9 * k * k);
    const v = rng.int(5, 30);
    return {
      variant: 'proyectil',
      statement: r`${name} lanza ${obj} horizontalmente a $${v}\ \text{m/s}$ desde una altura de $${h}\ \text{m}$. ¿Cuánto tarda en llegar al suelo y a qué distancia horizontal cae? ${gravity}`,
      answer: ans.multi([
        [r`Tiempo de vuelo`, ans.num(k, { unit: 's' })],
        [r`Distancia horizontal`, ans.num(v * k, { unit: 'm' })],
      ]),
      oracle: [
        { kind: 'roots', lhs: `${h} - 4.9t^2`, rhs: '0', var: 't', part: 0 },
        { kind: 'value', expr: `${v}*sqrt(${h}/4.9)`, at: {}, part: 1 },
      ],
      calc: true,
      seconds: 100,
      hints: [r`La velocidad inicial vertical es cero: $y(t) = ${h} - 4.9t^{2}$.`, r`Horizontalmente no hay aceleración: $x(t) = ${v}t$.`],
      solution: [
        step(r`Plantea la posición: la aceleración es $\langle 0, -9.8 \rangle$, la velocidad inicial es horizontal y la altura inicial es $${h}$.`, r`${BR}(t) = \left\langle ${v}t,\ ${h} - 4.9t^{2} \right\rangle`),
        step(r`Llega al suelo cuando la altura es cero.`, r`${h} - 4.9t^{2} = 0 \;\Rightarrow\; t^{2} = ${k * k} \;\Rightarrow\; t = ${k}\ \text{s}`, {
          prompt: r`¿Cuántos segundos tarda en llegar al suelo?`,
          answer: ans.num(k),
        }),
        step(r`La distancia horizontal es $x$ en ese instante.`, r`x(${k}) = ${v} \cdot ${k} = ${v * k}\ \text{m}`),
      ],
    };
  }

  if (level === 2) {
    const theta = rng.pick([20, 25, 30, 35, 40, 45, 50, 55, 60, 65]);
    const v = rng.int(12, 45);
    const rad = (theta * Math.PI) / 180;
    const vx = v * Math.cos(rad);
    const vy = v * Math.sin(rad);
    const H = (vy * vy) / (2 * G);
    const R = (v * v * Math.sin(2 * rad)) / G;
    const T = (2 * vy) / G;
    return {
      variant: 'proyectil',
      statement: r`${name} lanza ${obj} desde el suelo a $${v}\ \text{m/s}$ con un ángulo de $${theta}^\circ$ respecto a la horizontal. Calcula la altura máxima y el alcance horizontal, redondeados a un decimal. ${gravity}`,
      answer: ans.multi([
        [r`Altura máxima`, ans.rounded(H, 1, { unit: 'm' })],
        [r`Alcance horizontal`, ans.rounded(R, 1, { unit: 'm' })],
      ]),
      oracle: [
        { kind: 'value', expr: `(${v}*sin(${theta}*pi/180))^2/19.6`, at: {}, part: 0 },
        { kind: 'value', expr: `${v}^2*sin(2*${theta}*pi/180)/9.8`, at: {}, part: 1 },
      ],
      calc: true,
      seconds: 180,
      hints: [
        r`Separa la velocidad inicial: $v_x = ${v}\cos ${theta}^\circ$ y $v_y = ${v}\sen ${theta}^\circ$.`,
        r`La altura máxima ocurre cuando la velocidad vertical es cero; el alcance, cuando vuelve a $y = 0$.`,
      ],
      solution: [
        step(r`Descompón la velocidad inicial en sus partes horizontal y vertical.`, r`v_x = ${v}\cos ${theta}^\circ \approx ${fmt.dec(vx, 3)}, \qquad v_y = ${v}\sen ${theta}^\circ \approx ${fmt.dec(vy, 3)}`),
        step(r`La altura es máxima cuando $y'(t) = v_y - 9.8t = 0$.`, r`t = \frac{v_y}{9.8} \approx ${fmt.dec(T / 2, 3)}\ \text{s}, \qquad y_{\text{máx}} = \frac{v_y^{2}}{2 \cdot 9.8} \approx ${fmt.dec(H, 1)}\ \text{m}`, {
          prompt: r`¿Cuál es la velocidad vertical en el punto más alto?`,
          answer: ans.num(0),
        }),
        step(r`Vuelve al suelo al doble de ese tiempo (sube y baja tardan lo mismo).`, r`t_{\text{vuelo}} \approx ${fmt.dec(T, 3)}\ \text{s}`),
        step(r`Multiplica la velocidad horizontal por el tiempo de vuelo.`, r`x = v_x\,t_{\text{vuelo}} \approx ${fmt.dec(R, 1)}\ \text{m}`),
      ],
    };
  }

  const k = rng.int(1, 4);
  const T = k + rng.int(1, 4);
  const h = d1(4.9 * T * (T - k));
  const vx = rng.int(4, 20);
  const vy = d1(4.9 * k);
  const vyEnd = d1(vy - G * T);
  const speed = Math.sqrt(vx * vx + vyEnd * vyEnd);
  return {
    variant: 'proyectil',
    statement: r`${name} lanza ${obj} desde lo alto de un edificio de $${h}\ \text{m}$ con velocidad inicial $${V}(0) = \langle ${vx},\ ${vy} \rangle\ \text{m/s}$ (horizontal, vertical). Calcula el tiempo de vuelo, la distancia horizontal y la rapidez con que golpea el suelo (redondea la rapidez a un decimal). ${gravity}`,
    answer: ans.multi([
      [r`Tiempo de vuelo`, ans.num(T, { unit: 's' })],
      [r`Distancia horizontal`, ans.num(vx * T, { unit: 'm' })],
      [r`Rapidez al impactar`, ans.rounded(speed, 1, { unit: 'm/s' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: `${h} + ${vy}t - 4.9t^2`, rhs: '0', var: 't', part: 0 },
      { kind: 'value', expr: `${vx}*${T}`, at: {}, part: 1 },
      { kind: 'value', expr: `sqrt(${vx}^2 + (${vy} - 9.8*${T})^2)`, at: {}, part: 2 },
    ],
    calc: true,
    seconds: 220,
    hints: [
      r`La altura es $y(t) = ${h} + ${vy}t - 4.9t^{2}$. ¿Cuándo vale cero? Solo sirve la raíz positiva.`,
      r`La rapidez al impactar usa las dos componentes de la velocidad en ese instante.`,
    ],
    solution: [
      step(r`Plantea la posición a partir de la altura inicial y la velocidad inicial.`, r`${BR}(t) = \left\langle ${vx}t,\ ${h} + ${vy}t - 4.9t^{2} \right\rangle`),
      step(r`Resuelve $y(t) = 0$. Divide entre $-4.9$ y factoriza; la raíz negativa no tiene sentido físico.`, r`t^{2} - ${k === 1 ? '' : k}t - ${T * (T - k)} = 0 \;\Rightarrow\; (t - ${T})(t + ${T - k}) = 0 \;\Rightarrow\; t = ${T}\ \text{s}`, {
        prompt: r`¿Cuál es la raíz positiva de $y(t) = 0$?`,
        answer: ans.num(T),
      }),
      step(r`La distancia horizontal es $x$ al llegar.`, r`x(${T}) = ${vx} \cdot ${T} = ${vx * T}\ \text{m}`),
      step(r`Calcula la velocidad en ese instante y su magnitud.`, r`${V}(${T}) = \langle ${vx},\ ${vy} - 9.8 \cdot ${T} \rangle = \langle ${vx},\ ${vyEnd} \rangle, \qquad |${V}(${T})| \approx ${fmt.dec(speed, 1)}\ \text{m/s}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rapidez mínima                                                 */
/* -------------------------------------------------------------------------- */

function rapidezMinima(rng: Rng, level: Level): Problem {
  let tex: string[];
  let vel: [number, number][]; // [coef de t, término independiente] de cada componente de v
  let tStar: number;
  if (level === 1) {
    const p = rng.int(1, 8);
    const c1 = rng.intNZ(-5, 5);
    const c2 = rng.intNZ(-5, 5);
    const parts: { tex: string; vel: [number, number] }[] = [
      { tex: fmt.terms([[1, 't^{2}'], [-2 * p, 't']]), vel: [2, -2 * p] },
      { tex: fmt.coef(c1, 't'), vel: [0, c1] },
      { tex: fmt.coef(c2, 't'), vel: [0, c2] },
    ];
    const s = rng.shuffle(parts);
    tex = s.map((x) => x.tex);
    vel = s.map((x) => x.vel);
    tStar = p;
  } else {
    let p = 1;
    let beta = 0;
    let alpha = 1;
    let t2 = 2; // 2·t*
    for (let i = 0; i < 100; i++) {
      alpha = rng.pick([1, -1, 2, -2]);
      t2 = level === 2 ? 2 * rng.int(1, 5) : 2 * rng.int(0, 4) + 1;
      p = rng.intNZ(-6, 6);
      const num = t2 * (1 + alpha * alpha) - 2 * p;
      if (num % alpha === 0 && num !== 0) {
        beta = num / alpha;
        break;
      }
    }
    if (beta === 0) {
      alpha = 1;
      t2 = 2;
      p = 3;
      beta = -2;
    }
    const c = rng.intNZ(-6, 6);
    const parts: { tex: string; vel: [number, number] }[] = [
      { tex: fmt.terms([[1, 't^{2}'], [-2 * p, 't']]), vel: [2, -2 * p] },
      { tex: fmt.terms([[alpha, 't^{2}'], [-beta, 't']]), vel: [2 * alpha, -beta] },
      { tex: fmt.coef(c, 't'), vel: [0, c] },
    ];
    const s = rng.shuffle(parts);
    tex = s.map((x) => x.tex);
    vel = s.map((x) => x.vel);
    tStar = t2 / 2;
  }
  // |v|² = A t² + B t + C
  const qa = vel.reduce((s, [m]) => s + m * m, 0);
  const qb = vel.reduce((s, [m, n]) => s + 2 * m * n, 0);
  const qc = vel.reduce((s, [, n]) => s + n * n, 0);
  const minSq = qa * tStar * tStar + qb * tStar + qc;
  // minSq puede ser fraccionario solo en teoría; con t* = n/2 y coeficientes pares resulta entero.
  const vTex = vel.map(([m, n]) => fmt.linear(m, n, 't'));
  const tAns = Number.isInteger(tStar) ? ans.num(tStar) : ans.frac(2 * tStar, 2);
  const speedAns: SimpleAnswer = Number.isInteger(minSq) ? lengthAns(minSq) : ans.exact(`sqrt(${Math.round(minSq * 4)})/2`);
  const minTex = Number.isInteger(minSq) ? fmt.sqrt(minSq) : fmt.sqrtFrac(Math.round(minSq * 4), 4);
  const quad = fmt.quadratic(qa, qb, qc, 't');
  return {
    variant: 'rapidez-minima',
    statement: r`La posición de un dron es $${BR}(t) = ${angTex(tex)}$. ¿En qué instante $t$ es mínima su rapidez y cuál es esa rapidez mínima?`,
    answer: ans.multi([
      [r`Instante $t$`, tAns],
      [r`Rapidez mínima`, speedAns],
    ]),
    oracle: [
      { kind: 'roots', lhs: ex.terms([[2 * qa, 't'], [qb, '']]), rhs: '0', var: 't', part: 0 },
      { kind: 'value', expr: `sqrt(${vel.map(([m, n]) => `(${m}*t + (${n}))^2`).join(' + ')})`, at: { t: tStar }, part: 1 },
    ],
    seconds: level === 1 ? 130 : 180,
    hints: [
      r`Es más fácil minimizar la rapidez al cuadrado, $|${V}(t)|^{2}$, que la rapidez.`,
      r`Te queda un polinomio cuadrático en $t$: su mínimo está donde la derivada es cero.`,
    ],
    solution: [
      step(r`Deriva para obtener la velocidad.`, r`${V}(t) = ${angTex(vTex)}`),
      step(r`Calcula el cuadrado de la rapidez (la raíz crece junto con su interior, así que ambos tienen el mínimo en el mismo $t$).`, r`f(t) = |${V}(t)|^{2} = ${quad}`, {
        prompt: r`Escribe $|${V}(t)|^{2}$ desarrollado.`,
        answer: ans.expr(ex.quadratic(qa, qb, qc, 't'), { vars: ['t'] }),
      }),
      step(r`Deriva e iguala a cero. Como el coeficiente de $t^{2}$ es positivo, es un mínimo.`, r`f'(t) = ${fmt.linear(2 * qa, qb, 't')} = 0 \;\Rightarrow\; t = ${Number.isInteger(tStar) ? tStar : fmt.frac(2 * tStar, 2)}`),
      step(r`Evalúa la rapidez en ese instante.`, r`|${V}|_{\text{mín}} = ${minTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/movimiento',

  lesson: {
    intro: r`Si $${BR}(t)$ es la posición de un objeto, su **velocidad** es $${V} = ${BR}'$, su **rapidez** es $|${V}|$ y su **aceleración** es $${A} = ${V}'$. Integrando se recorre el camino al revés: de la aceleración a la velocidad y de la velocidad a la posición. Con esto se describe, por ejemplo, el vuelo de un balón.`,

    visual: {
      text: r`Mira la trayectoria \azul{azul} de un proyectil. En varios puntos está dibujada la velocidad en \naranja{naranja}: siempre es tangente a la curva y se hace casi horizontal en la cima. La aceleración \rojo{roja} siempre apunta hacia abajo y mide lo mismo.

$$\naranja{${V}(t)} = ${BR}'(t), \qquad \rojo{${A}} = \langle 0, -9.8 \rangle$$

En la segunda figura, para $${BR}(t) = \langle t, t^{2} \rangle$, compara: la velocidad crece en tamaño y gira; la aceleración es constante.`,
      figures: [
        {
          figure: graph({
            x: [-2, 48],
            y: [-7, 18],
            parametric: [{ x: '14*t', y: '14*t - 4.9*t^2', t: [0, 2.857], color: 'azul' }],
            segments: [
              { from: [0, 0], to: [5.6, 5.6], color: 'naranja', arrow: true },
              { from: [20, 10], to: [25.6, 10], color: 'naranja', arrow: true },
              { from: [40, 0], to: [45.6, -5.6], color: 'naranja', arrow: true },
              { from: [20, 10], to: [20, 6], color: 'rojo', arrow: true },
            ],
            points: [
              { x: 0, y: 0, color: 'azul' },
              { x: 20, y: 10, color: 'azul' },
              { x: 40, y: 0, color: 'azul' },
            ],
            alt: 'Trayectoria parabólica azul con flechas naranjas tangentes al inicio, en la cima y al final, y una flecha roja hacia abajo en la cima.',
          }),
          caption: r`En la cima la \naranja{velocidad} es horizontal, pero la \rojo{aceleración} sigue hacia abajo.`,
        },
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 8],
            parametric: [{ x: 't', y: 't^2', t: [0, 2.5], color: 'azul' }],
            segments: [
              { from: [1, 1], to: [2, 3], color: 'naranja', arrow: true },
              { from: [1, 1], to: [1, 3], color: 'rojo', arrow: true },
              { from: [2, 4], to: [3, 8], color: 'naranja', arrow: true },
              { from: [2, 4], to: [2, 6], color: 'rojo', arrow: true },
            ],
            points: [
              { x: 1, y: 1, color: 'azul' },
              { x: 2, y: 4, color: 'azul' },
            ],
            alt: 'Parábola azul con flechas naranjas de velocidad cada vez más largas y flechas rojas de aceleración iguales y verticales.',
          }),
          caption: r`\naranja{$\langle 1, 2t \rangle$} cambia; \rojo{$\langle 0, 2 \rangle$} no.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un coche. El punto donde está es la posición. Qué tan rápido y hacia dónde va es la velocidad, una flecha. El número que marca el velocímetro es la rapidez: solo el tamaño de esa flecha, sin dirección. ' +
        'La aceleración dice cómo cambia la flecha de la velocidad, ya sea en tamaño o en dirección. Por eso al dar vuelta a rapidez constante también hay aceleración. ' +
        'Derivando vas de posición a velocidad y de velocidad a aceleración. Integrando regresas, y en cada regreso necesitas un dato de partida. ' +
        'En un proyectil, la gravedad jala siempre hacia abajo y nada empuja hacia los lados: horizontalmente avanza parejo y verticalmente sube, se detiene y cae. ' +
        'Para saber cuánto tarda en caer, pregunta cuándo la altura vale cero.',
      mnemonic: 'Derivo para bajar de posición a velocidad y aceleración; integro para regresar.',
      selfTalk: '¿Cómo puede un objeto tener aceleración si su rapidez no cambia?',
    },

    reading: {
      text: r`**Definiciones.** Para la posición $${BR}(t)$:

- Velocidad $${V}(t) = ${BR}'(t)$; rapidez $v(t) = |${V}(t)|$.
- Aceleración $${A}(t) = ${V}'(t) = ${BR}''(t)$.

**Reconstrucción.** $${V}(t) = ${V}(0) + \int_{0}^{t} ${A}(u)\,\dd u$ y $${BR}(t) = ${BR}(0) + \int_{0}^{t} ${V}(u)\,\dd u$.

**Proyectiles.** Sin resistencia del aire, $${A} = \langle 0, -g\rangle$ con $g \approx 9.8\ \text{m/s}^{2}$. Con rapidez inicial $v_0$, ángulo $\theta$ y altura $h$:
$$${BR}(t) = \left\langle v_0 \cos\theta\; t,\ \ h + v_0 \sen\theta\; t - \tfrac{1}{2}g t^{2} \right\rangle.$$

**Procedimiento.**

1. La altura es máxima cuando la velocidad vertical es cero.
2. El impacto ocurre cuando la altura es cero (raíz positiva).
3. La distancia horizontal es $x$ en ese instante.

**Notas.** Desde el suelo y a la misma altura de llegada, el alcance es $\dfrac{v_0^{2}\sen 2\theta}{g}$, máximo en $\theta = 45^\circ$. Esa fórmula no vale si se lanza desde una altura.`,
      terms: [
        { term: 'Velocidad', def: r`Derivada de la posición; vector con dirección y tamaño.` },
        { term: 'Rapidez', def: r`Magnitud de la velocidad; un número no negativo.` },
        { term: 'Alcance', def: r`Distancia horizontal que recorre un proyectil hasta caer.` },
      ],
    },

    kinesthetic: {
      activity: r`Lanza un proyectil virtual desde el suelo. Primero **predice**: ¿qué ángulo da el mayor alcance? ¿Y la mayor altura? Mueve el ángulo $a$ (en grados) y la rapidez $v$. Busca dos ángulos distintos que den el mismo alcance y anota cuánto suman. Verifica uno de tus casos calculando a mano el tiempo de vuelo.`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: 15, max: 75, step: 5, value: 45 },
          { name: 'v', label: 'v', min: 10, max: 20, step: 1, value: 18 },
        ],
        graph: graph({
          x: [-2, 45],
          y: [-3, 22],
          parametric: [{ x: 'v*cos(a*pi/180)*t', y: 'v*sin(a*pi/180)*t - 4.9*t^2', t: [0, 4], color: 'azul' }],
          points: [{ x: 'v^2*sin(2*a*pi/180)/9.8', y: 0, color: 'rojo' }],
          alt: 'Trayectoria parabólica que cambia con el ángulo y la rapidez; un punto rojo marca dónde cae.',
        }),
        readouts: [
          { label: r`Alcance (m)`, expr: 'v^2*sin(2*a*pi/180)/9.8', decimals: 1 },
          { label: r`Altura máxima (m)`, expr: '(v*sin(a*pi/180))^2/19.6', decimals: 1 },
          { label: r`Tiempo de vuelo (s)`, expr: '2*v*sin(a*pi/180)/9.8', decimals: 2 },
        ],
        prompt: r`El punto \rojo{rojo} es donde cae el proyectil.`,
      },
    },

    formulas: [
      r`\mathbf{v} = \mathbf{r}', \quad \mathbf{a} = \mathbf{r}''`,
      r`\text{rapidez} = |\mathbf{v}(t)|`,
      r`\mathbf{v}(t) = \mathbf{v}(0) + \int_0^t \mathbf{a}(u)\,\dd u`,
      r`\mathbf{r}(t) = \left\langle v_0\cos\theta\,t,\ h + v_0\sen\theta\,t - \tfrac12 g t^2 \right\rangle`,
    ],

    mistakes: [
      {
        wrong: r`La rapidez es $\langle 3, -4, 0 \rangle$`,
        right: r`La rapidez es $\sqrt{9 + 16 + 0} = 5$`,
        why: r`Se confunde velocidad (un vector) con rapidez (su magnitud).`,
      },
      {
        wrong: r`Si $${A} = \langle 0, -9.8 \rangle$, entonces $${V}(t) = \langle 0, -9.8t \rangle$`,
        right: r`$${V}(t) = ${V}(0) + \langle 0, -9.8t \rangle$`,
        why: r`Se olvidó la constante de integración, que es la velocidad inicial.`,
      },
      {
        wrong: r`En la cima de la trayectoria la aceleración es cero`,
        right: r`En la cima la velocidad vertical es cero; la aceleración sigue siendo $\langle 0, -9.8 \rangle$`,
        why: r`La gravedad actúa todo el tiempo, también cuando el objeto deja de subir.`,
      },
    ],

    realWorld: r`Se usa para calcular tiros deportivos, planear la trayectoria de un dron o simular el movimiento en videojuegos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'posicion':
        return posicion(rng, level);
      case 'proyectil':
        return proyectil(rng, level);
      case 'rapidez-minima':
        return rapidezMinima(rng, level);
      default:
        return cinematica(rng, level);
    }
  },
});
