/**
 * Aplicaciones de las ecuaciones separables: mezclas, ley de enfriamiento de Newton
 * y trayectorias ortogonales.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { expEx, expTex } from './_ecuaciones-diferenciales-b';

const VARIANTS = ['mezcla', 'enfriamiento', 'trayectorias-ortogonales'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: mezclas (tanque con volumen constante)                         */
/* -------------------------------------------------------------------------- */

function mezcla(rng: Rng, level: Level): Problem {
  const pairs12: [number, number][] = [[100, 5], [100, 10], [200, 10], [50, 5], [200, 20], [100, 20], [80, 4], [150, 6], [250, 10], [60, 3], [200, 8]];
  const pairs3: [number, number][] = [[100, 3], [200, 6], [50, 3], [150, 9], [40, 3], [100, 7], [200, 14], [250, 15]];
  const [V, rate] = rng.pick(level === 3 ? pairs3 : pairs12);
  const k = Frac.of(rate, V);
  const kTex = fmt.frac(k.n, k.d);
  const c = level === 1 ? rng.int(1, 4) : rng.int(1, 6);
  const A = V * c; // cantidad límite de sal
  const inflow = rate * c; // gramos de sal que entran por minuto
  let c0 = 0;
  if (level >= 2) {
    for (let i = 0; i < 50; i++) {
      c0 = rng.int(0, level === 3 ? 7 : 5);
      if (c0 !== c) break;
    }
    if (c0 === c) c0 = 0;
  }
  const Q0 = V * c0;
  const ask: 'formula' | 'valor' = level === 3 ? 'valor' : 'formula';
  const T = rng.pick([10, 15, 20, 25, 30, 40, 50]);
  const tank = rng.pick(['Un tanque', 'Un depósito', 'Una cisterna']);

  const initial = Q0 === 0 ? 'agua pura' : r`una solución con $${Q0}$ g de sal disueltos`;
  const question = ask === 'formula' ? r`Halla $Q(t)$.` : r`¿Cuántos gramos de sal hay a los $${T}$ minutos? Redondea a un decimal.`;
  const statement = r`${tank} contiene $${V}$ L de ${initial}. Entra salmuera con $${c}$ g de sal por litro a razón de $${rate}$ L/min, y la mezcla, bien agitada, sale a la misma razón (el volumen se mantiene en $${V}$ L). Sea $Q(t)$ la cantidad de sal (en gramos) $t$ minutos después de empezar. ${question}`;

  const decay = expTex(k.neg(), 't');
  const finalTex = fmt.terms([[A, ''], [Q0 - A, decay]]);
  const finalEx = ex.terms([[A, ''], [Q0 - A, expEx(k.neg(), 't')]]);
  const value = A + (Q0 - A) * Math.exp(-k.toNumber() * T);

  const solution = [
    step(
      r`La sal cambia según lo que entra menos lo que sale. Entra $${rate} \cdot ${c}$ g por minuto; sale la concentración del tanque, $\frac{Q}{${V}}$ g/L, multiplicada por $${rate}$ L/min.`,
      r`\frac{dQ}{dt} = ${rate}\cdot ${c} - ${rate}\cdot\frac{Q}{${V}} = ${inflow} - ${kTex}\,Q`,
      { prompt: r`¿Cuántos gramos de sal entran por minuto?`, answer: ans.num(inflow) },
    ),
    step(
      r`Factoriza $${kTex}$ para ver la forma separable: como $${inflow} = ${kTex}\cdot ${A}$, queda $k(A - Q)$ con $A = ${A}$, la cantidad de sal que habría si el tanque tuviera la concentración de entrada.`,
      r`\frac{dQ}{dt} = ${kTex}\,(${A} - Q)`,
    ),
    step(
      r`Separa las variables (con $Q \neq ${A}$) e integra: la integral de $\frac{1}{${A} - Q}$ es $-\ln|${A} - Q|$.`,
      r`\int \frac{dQ}{${A} - Q} = \int ${kTex}\,dt \;\Rightarrow\; -\ln|${A} - Q| = ${kTex}\,t + C_1`,
    ),
    step(
      r`Multiplica por $-1$ y aplica la exponencial; las constantes se juntan en $C = \pm e^{-C_1}$.`,
      r`${A} - Q = C\,${decay}`,
    ),
    step(
      r`Usa la condición inicial $Q(0) = ${Q0}$: en $t = 0$ la exponencial vale $1$.`,
      r`${A} - ${Q0} = C \;\Rightarrow\; C = ${A - Q0}`,
      { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(A - Q0) },
    ),
    step(
      r`Despeja $Q$.`,
      r`Q(t) = ${finalTex}`,
    ),
  ];
  if (ask === 'valor') {
    solution.push(
      step(
        r`Evalúa en $t = ${T}$ con la calculadora y redondea a un decimal.`,
        r`Q(${T}) = ${fmt.terms([[A, ''], [Q0 - A, `e^{${fmt.num(k.mul(T).neg())}}`]])} \approx ${roundTo(value, 1)}`,
      ),
    );
  }

  return {
    variant: 'mezcla',
    statement,
    answer: ask === 'formula' ? ans.expr(finalEx, { vars: ['t'] }) : ans.rounded(value, 1, { unit: 'g' }),
    oracle:
      ask === 'formula'
        ? { kind: 'ode', residual: `y1 - ${inflow} + (${k.toExpr()})*y`, order: 1, indep: 't', initial: [{ x: 0, order: 0, value: Q0 }] }
        : { kind: 'value', expr: `${A} + (${Q0 - A})*e^(-(${k.toExpr()})*${T})` },
    seconds: ask === 'formula' ? 150 : 170,
    calc: ask === 'valor',
    hints: [
      r`Razón de cambio de $Q$ = (sal que entra) $-$ (sal que sale). La sal que sale depende de cuánta hay: concentración $\frac{Q}{${V}}$ por la razón de salida.`,
      r`La ecuación queda como $\frac{dQ}{dt} = k(A - Q)$: es separable. Integra y usa $Q(0)$ para hallar la constante.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ley de enfriamiento de Newton                                  */
/* -------------------------------------------------------------------------- */

function enfriamiento(rng: Rng, level: Level): Problem {
  const qs: [number, number][] = level === 1 ? [[1, 2]] : level === 2 ? [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4]] : [[1, 2], [1, 3], [2, 3], [3, 4]];
  let q = Frac.of(1, 2);
  let n = 2;
  let Ta = 20, D = 40, warming = false;
  for (let i = 0; i < 300; i++) {
    const [a, b] = rng.pick(qs);
    q = Frac.of(a, b);
    n = level === 3 ? rng.pick([2, 3]) : 2;
    warming = level >= 2 && rng.bool(0.35);
    Ta = warming ? rng.int(25, 35) : rng.int(15, 25);
    const s = rng.int(1, 12);
    D = b ** n * s * (warming ? -1 : 1);
    if (!warming && (D < 20 || D > 80)) continue;
    if (warming && (D > -12 || D < -30 || Ta + D < 2)) continue;
    break;
  }
  const t1 = rng.pick([5, 10, 15, 20, 30]);
  const T0 = Ta + D;
  const T1 = Frac.of(Ta).add(q.mul(D)).toNumber();
  const target = Frac.of(Ta).add(q.pow(n).mul(D)).toNumber();
  const ask: 'temperatura' | 'tiempo' = level === 3 && rng.bool() ? 'tiempo' : 'temperatura';
  const obj = warming
    ? rng.pick(['Un refresco recién sacado del refrigerador', 'Una botella de agua fría', 'Un trozo de mantequilla del refrigerador'])
    : rng.pick(['Una taza de café', 'Un pastel recién horneado', 'Una pieza de metal caliente']);
  const deg = (v: number): string => r`$${v}^\circ\text{C}$`;
  const qn = q.pow(n);
  const qTex = fmt.frac(q.n, q.d);
  const qnTex = fmt.frac(qn.n, qn.d);
  const question =
    ask === 'temperatura'
      ? r`¿Qué temperatura tendrá a los $${n * t1}$ minutos de haberse dejado ahí?`
      : r`¿A los cuántos minutos de haberse dejado ahí marcará ${deg(target)}?`;
  const statement = r`Según la ley de enfriamiento de Newton, la temperatura $T$ de un objeto cambia a una rapidez proporcional a la diferencia entre $T$ y la temperatura ambiente. ${obj} está a ${deg(T0)} cuando se deja en un cuarto a ${deg(Ta)}. Después de $${t1}$ minutos marca ${deg(T1)}. ${question}`;

  const solution = [
    step(
      r`La rapidez de cambio es proporcional a $T - ${Ta}$ (la diferencia con el ambiente, que mide $T_a = ${Ta}$). Así que se cumple $\frac{dT}{dt} = k\,(T - ${Ta})$ con $k$ constante.`,
      r`\frac{dT}{dt} = k\,(T - ${Ta})`,
    ),
    step(
      r`Separa variables e integra (con $T \neq ${Ta}$); al aplicar la exponencial, las constantes se juntan en $C = \pm e^{C_1}$.`,
      r`\int \frac{dT}{T - ${Ta}} = \int k\,dt \;\Rightarrow\; \ln|T - ${Ta}| = kt + C_1 \;\Rightarrow\; T - ${Ta} = C\,e^{kt}`,
    ),
    step(
      r`En $t = 0$ la temperatura es $${T0}$: así se obtiene $C$, la diferencia inicial con el ambiente.`,
      r`${T0} - ${Ta} = C \;\Rightarrow\; C = ${D}`,
      { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(D) },
    ),
    step(
      r`Usa el dato $T(${t1}) = ${T1}$ para saber por qué factor se multiplica la diferencia cada $${t1}$ minutos. No hace falta hallar $k$.`,
      r`${T1} - ${Ta} = ${D}\,e^{${t1}k} \;\Rightarrow\; e^{${t1}k} = ${qTex}`,
      { prompt: r`¿Cuánto vale $e^{${t1}k}$? Escríbelo como fracción simplificada.`, answer: ans.frac(q.n, q.d) },
    ),
  ];
  if (ask === 'temperatura') {
    solution.push(
      step(
        r`Como $${n * t1} = ${n}\cdot ${t1}$, el factor se aplica $${n}$ veces: $e^{${n * t1}k} = \left(e^{${t1}k}\right)^{${n}} = ${qnTex}$. Sustituye en $T = ${Ta} + C\,e^{kt}$.`,
        r`T(${n * t1}) = ${Ta} ${fmt.signed(D)}\cdot ${qnTex} = ${target}`,
      ),
    );
  } else {
    solution.push(
      step(
        r`Plantea $T = ${target}$ y despeja la exponencial.`,
        r`${target} - ${Ta} = ${D}\,e^{kt} \;\Rightarrow\; e^{kt} = ${qnTex}`,
        { prompt: r`¿Cuánto vale $e^{kt}$? Escríbelo como fracción simplificada.`, answer: ans.frac(qn.n, qn.d) },
      ),
      step(
        r`Como $e^{${t1}k} = ${qTex}$, se cumple $e^{kt} = \left(${qTex}\right)^{t/${t1}}$. Para igualar con $${qnTex} = \left(${qTex}\right)^{${n}}$ los exponentes deben coincidir.`,
        r`\frac{t}{${t1}} = ${n} \;\Rightarrow\; t = ${n * t1}`,
      ),
    );
  }

  const trapNoAmbient = String(D * qn.toNumber());
  const trapLinear = String(T0 + n * (T1 - T0));
  return {
    variant: 'enfriamiento',
    statement,
    answer: ask === 'temperatura' ? ans.num(target, { unit: '°C' }) : ans.num(n * t1, { unit: 'minutos' }),
    oracle: ask === 'temperatura' ? { kind: 'value', expr: `${Ta} + (${D})*(${q.toExpr()})^${n}` } : undefined,
    traps:
      ask === 'temperatura'
        ? [
            { answer: trapNoAmbient, message: r`Ese es el valor de $T - T_a$, la diferencia con el ambiente. La temperatura es $T = T_a + (T - T_a)$: falta sumar $${Ta}$.` },
            { answer: trapLinear, message: r`Supones que la temperatura cambia lo mismo en cada intervalo. No es así: lo que se multiplica por un factor constante es la *diferencia* con el ambiente.` },
          ]
        : undefined,
    seconds: ask === 'temperatura' ? 150 : 180,
    calc: false,
    hints: [
      r`La solución es $T = T_a + C\,e^{kt}$: la diferencia $T - T_a$ se multiplica por el mismo factor en intervalos de tiempo iguales.`,
      ask === 'temperatura'
        ? r`Calcula qué fracción de la diferencia inicial queda después de $${t1}$ minutos y aplícala varias veces.`
        : r`Calcula qué fracción de la diferencia inicial queda después de $${t1}$ minutos y ve cuántas veces hay que aplicarla para llegar a la diferencia pedida.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: trayectorias ortogonales                                       */
/* -------------------------------------------------------------------------- */

type FamKind = 'potencia' | 'parabola' | 'exponencial' | 'hiperbola' | 'circulo';

interface Fam {
  famTex: string;
  elimTex: string;
  slopeTex: string;
  slopeEx: string;
  perpTex: string;
  perpEx: string;
  sepTex: string;
  intTex: string;
  /** Lado izquierdo de la respuesta (LaTeX / motor) y su valor en el punto (null si es explícita). */
  lhsTex: string;
  lhsEx: string;
  at: (x0: number, y0: number) => { tex: string; value: Frac };
  explicit: boolean;
}

function family(kind: FamKind, n: number): Fam {
  const p = fmt.paren;
  switch (kind) {
    case 'potencia': {
      const ny = fmt.coef(n, 'y');
      return {
        famTex: n === 1 ? 'y = Cx' : `y = Cx^{${n}}`,
        elimTex: r`y = C${n === 1 ? 'x' : `x^{${n}}`} \;\Rightarrow\; y' = ${n === 1 ? 'C' : n === 2 ? '2Cx' : `${n}Cx^{${n - 1}}`},\quad C = \frac{y}{${n === 1 ? 'x' : `x^{${n}}`}} \;\Rightarrow\; y' = \frac{${ny}}{x}`,
        slopeTex: r`\frac{${ny}}{x}`,
        slopeEx: n === 1 ? 'y/x' : `${n}*y/x`,
        perpTex: r`-\frac{x}{${ny}}`,
        perpEx: n === 1 ? '-x/y' : `-x/(${n}*y)`,
        sepTex: r`${ny}\,dy = -x\,dx`,
        intTex: r`${n === 2 ? 'y^{2}' : r`\frac{${n === 1 ? '' : n}y^{2}}{2}`} = -\frac{x^{2}}{2} + K_1 \;\Rightarrow\; x^{2} + ${n === 1 ? '' : n}y^{2} = K`,
        lhsTex: fmt.terms([[1, 'x^{2}'], [n, 'y^{2}']]),
        lhsEx: ex.terms([[1, 'x^2'], [n, 'y^2']]),
        at: (x0, y0) => ({
          tex: r`${p(x0)}^{2} + ${n === 1 ? '' : n + r`\cdot `}${p(y0)}^{2}`,
          value: Frac.of(x0 * x0 + n * y0 * y0),
        }),
        explicit: false,
      };
    }
    case 'parabola':
      return {
        famTex: 'y^{2} = Cx',
        elimTex: r`y^{2} = Cx \;\Rightarrow\; 2yy' = C,\quad C = \frac{y^{2}}{x} \;\Rightarrow\; y' = \frac{y}{2x}`,
        slopeTex: r`\frac{y}{2x}`,
        slopeEx: 'y/(2*x)',
        perpTex: r`-\frac{2x}{y}`,
        perpEx: '-2*x/y',
        sepTex: r`y\,dy = -2x\,dx`,
        intTex: r`\frac{y^{2}}{2} = -x^{2} + K_1 \;\Rightarrow\; 2x^{2} + y^{2} = K`,
        lhsTex: '2x^{2} + y^{2}',
        lhsEx: '2x^2 + y^2',
        at: (x0, y0) => ({ tex: r`2\cdot ${p(x0)}^{2} + ${p(y0)}^{2}`, value: Frac.of(2 * x0 * x0 + y0 * y0) }),
        explicit: false,
      };
    case 'exponencial':
      return {
        famTex: 'y = Ce^{x}',
        elimTex: r`y' = Ce^{x} = y`,
        slopeTex: 'y',
        slopeEx: 'y',
        perpTex: r`-\frac{1}{y}`,
        perpEx: '-1/y',
        sepTex: r`y\,dy = -dx`,
        intTex: r`\frac{y^{2}}{2} = -x + K_1 \;\Rightarrow\; y^{2} + 2x = K`,
        lhsTex: 'y^{2} + 2x',
        lhsEx: 'y^2 + 2x',
        at: (x0, y0) => ({ tex: r`${p(y0)}^{2} + 2\cdot ${p(x0)}`, value: Frac.of(y0 * y0 + 2 * x0) }),
        explicit: false,
      };
    case 'hiperbola':
      return {
        famTex: 'xy = C',
        elimTex: r`xy = C \;\Rightarrow\; y + xy' = 0 \;\Rightarrow\; y' = -\frac{y}{x}`,
        slopeTex: r`-\frac{y}{x}`,
        slopeEx: '-y/x',
        perpTex: r`\frac{x}{y}`,
        perpEx: 'x/y',
        sepTex: r`y\,dy = x\,dx`,
        intTex: r`\frac{y^{2}}{2} = \frac{x^{2}}{2} + K_1 \;\Rightarrow\; y^{2} - x^{2} = K`,
        lhsTex: 'y^{2} - x^{2}',
        lhsEx: 'y^2 - x^2',
        at: (x0, y0) => ({ tex: r`${p(y0)}^{2} - ${p(x0)}^{2}`, value: Frac.of(y0 * y0 - x0 * x0) }),
        explicit: false,
      };
    default:
      return {
        famTex: 'x^{2} + y^{2} = C',
        elimTex: r`x^{2} + y^{2} = C \;\Rightarrow\; 2x + 2yy' = 0 \;\Rightarrow\; y' = -\frac{x}{y}`,
        slopeTex: r`-\frac{x}{y}`,
        slopeEx: '-x/y',
        perpTex: r`\frac{y}{x}`,
        perpEx: 'y/x',
        sepTex: r`\frac{dy}{y} = \frac{dx}{x}`,
        intTex: r`\ln|y| = \ln|x| + K_1 \;\Rightarrow\; |y| = e^{K_1}|x| \;\Rightarrow\; y = Kx`,
        lhsTex: 'y',
        lhsEx: 'y',
        at: (x0, y0) => ({ tex: '', value: Frac.of(y0, x0) }),
        explicit: true,
      };
  }
}

function trayectorias(rng: Rng, level: Level): Problem {
  const pools: Record<Level, [FamKind, number][]> = {
    1: [['potencia', 1], ['potencia', 2], ['exponencial', 0]],
    2: [['potencia', 1], ['potencia', 2], ['potencia', 3], ['parabola', 0], ['exponencial', 0], ['circulo', 0]],
    3: [['potencia', 2], ['potencia', 3], ['parabola', 0], ['exponencial', 0], ['hiperbola', 0], ['circulo', 0]],
  };
  const [kind, n] = rng.pick(pools[level]);
  const fam = family(kind, n);
  const lim = level === 3 ? 4 : 3;
  let x0 = 1, y0 = 2;
  for (let i = 0; i < 100; i++) {
    x0 = rng.intNZ(-lim, lim);
    y0 = rng.intNZ(-lim, lim);
    if (kind === 'hiperbola' && Math.abs(x0) === Math.abs(y0)) continue;
    if (kind === 'circulo' && level === 1 && y0 % x0 !== 0) continue;
    break;
  }
  const { tex: atTex, value: K } = fam.at(x0, y0);
  const answer = fam.explicit
    ? ans.eq('y', ex.coef(K, 'x'), 'explicit')
    : ans.eq(fam.lhsEx, ex.num(K.toNumber()));
  const finalTex = fam.explicit ? r`y = ${fmt.coef(K, 'x')}` : r`${fam.lhsTex} = ${fmt.num(K)}`;
  const format = fam.explicit
    ? r`Escríbela en la forma $y = \dots$`
    : r`Escribe su ecuación en $x$ e $y$, sin constantes arbitrarias.`;
  const dom = { x: [0.5, 3] as [number, number], y: [0.5, 3] as [number, number] };

  const solution = [
    step(
      r`Obtén la pendiente de la familia: deriva y elimina $C$ despejándola de la ecuación original.`,
      fam.elimTex,
      { prompt: r`¿Cuál es $y'$ de la familia (sin $C$)?`, answer: ans.expr(fam.slopeEx, { vars: ['x', 'y'], domain: dom }) },
    ),
    step(
      r`Una curva que corta en ángulo recto tiene pendiente igual al opuesto del recíproco: $m_\perp = -\frac{1}{m}$.`,
      r`y' = ${fam.perpTex}`,
      { prompt: r`¿Cuál es la pendiente $y'$ de la trayectoria ortogonal?`, answer: ans.expr(fam.perpEx, { vars: ['x', 'y'], domain: dom }) },
    ),
    step(r`Separa variables y obtén la familia de trayectorias ortogonales.`, fam.sepTex),
    step(r`Integra ambos lados y reúne las constantes en una sola.`, fam.intTex),
    step(
      r`Impón que la curva pase por $${fmt.point(x0, y0)}$ para hallar $K$.`,
      fam.explicit ? r`${y0} = K\cdot ${fmt.paren(x0)} \;\Rightarrow\; K = ${fmt.num(K)}` : r`K = ${atTex} = ${fmt.num(K)}`,
      { prompt: r`¿Cuánto vale $K$?`, answer: ans.frac(K.n, K.d) },
    ),
    step(r`La trayectoria ortogonal que pasa por $${fmt.point(x0, y0)}$ es:`, finalTex),
  ];

  return {
    variant: 'trayectorias-ortogonales',
    statement: r`Halla la trayectoria ortogonal (la curva que corta en ángulo recto a todas las curvas de la familia) a $${fam.famTex}$ que pasa por el punto $${fmt.point(x0, y0)}$. ${format}`,
    answer,
    oracle: { kind: 'through', points: [{ x: x0, y: y0 }] },
    seconds: 180,
    hints: [
      r`Primero encuentra la ecuación diferencial de la familia: deriva y elimina la constante $C$ usando la ecuación original.`,
      r`La pendiente de la trayectoria ortogonal es el opuesto del recíproco de la pendiente de la familia. Después separa variables.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/aplicaciones-separables',

  lesson: {
    intro: r`Muchos fenómenos siguen una regla de este tipo: la rapidez con que cambia una cantidad depende de la cantidad misma. Si puedes separar variables, integras y obtienes la fórmula. Aquí lo aplicas a tres situaciones clásicas: la sal en un tanque con mezcla, el enfriamiento de un objeto y las familias de curvas que se cruzan en ángulo recto.`,

    visual: {
      text: r`En la primera gráfica, la cantidad de sal \azul{$Q$} (curva azul) sube rápido al principio y cada vez más despacio, hasta acercarse a la cantidad límite \verde{$A = Vc$} (recta verde punteada). Tiene sentido: cuanto más cerca está \azul{$Q$} de \verde{$A$}, menos sal neta entra.

$$\frac{dQ}{dt} = k\,(\verde{A} - \azul{Q})$$

La segunda gráfica es el mismo patrón en sentido contrario: la temperatura \azul{$T$} de un objeto caliente baja hacia la temperatura ambiente \verde{$T_a$}, más rápido cuanto mayor es la diferencia.

$$\frac{dT}{dt} = k\,(\azul{T} - \verde{T_a}), \qquad k < 0$$

En la tercera, las curvas \azul{azules} son la familia $y = Cx^{2}$ y las \rojo{rojas} son elipses $x^{2} + 2y^{2} = K$. Donde se cruzan lo hacen en ángulo recto: son trayectorias ortogonales.`,
      figures: [
        {
          figure: graph({
            x: [0, 100],
            y: [0, 230],
            fns: [{ expr: '200 - 200*e^(-x/20)', color: 'azul', label: 'Q' }],
            hlines: [{ at: 200, color: 'verde', dashed: true, label: 'A' }],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            xLabel: 't',
            yLabel: 'Q',
            alt: `Curva azul que parte del origen, sube con rapidez decreciente y se acerca a una recta horizontal verde punteada a la altura doscientos.`,
          }),
          caption: r`La sal \azul{$Q(t)$} se acerca a \verde{$A$} sin pasarla: cada vez entra menos sal neta.`,
        },
        {
          figure: graph({
            x: [0, 60],
            y: [0, 100],
            fns: [{ expr: '20 + 70*e^(-x/15)', color: 'azul', label: 'T' }],
            hlines: [{ at: 20, color: 'verde', dashed: true, label: 'T_a' }],
            points: [{ x: 0, y: 90, color: 'rojo', label: 'T_0' }],
            xLabel: 't',
            yLabel: 'T',
            alt: `Curva azul que parte de noventa, baja con rapidez decreciente y se acerca a una recta horizontal verde punteada a la altura veinte.`,
          }),
          caption: r`La temperatura \azul{$T(t)$} baja desde \rojo{$T_0$} hacia \verde{$T_a$}; la diferencia $T - T_a$ se reduce por el mismo factor en tiempos iguales.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-3, 3],
            equalAspect: true,
            fns: [
              { expr: '0.25*x^2', color: 'azul' },
              { expr: '0.5*x^2', color: 'azul' },
              { expr: 'x^2', color: 'azul' },
            ],
            implicit: [
              { expr: 'x^2 + 2*y^2 - 2', color: 'rojo' },
              { expr: 'x^2 + 2*y^2 - 6', color: 'rojo' },
              { expr: 'x^2 + 2*y^2 - 12', color: 'rojo' },
            ],
            alt: `Tres parábolas azules que abren hacia arriba y tres elipses rojas centradas en el origen; cada elipse corta a las parábolas en ángulo recto.`,
          }),
          caption: r`Las parábolas \azul{$y = Cx^{2}$} y las elipses \rojo{$x^{2} + 2y^{2} = K$} se cortan en ángulo recto.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una bañera con la llave abierta y el desagüe abierto. El agua que hay cambia según lo que entra menos lo que sale. Eso es una ecuación diferencial: no dice cuánto vale algo, dice qué tan rápido cambia. ' +
        'En un tanque con sal pasa igual. Entra sal con la salmuera y sale sal mezclada con lo que ya había. Lo que sale depende de cuánta sal hay en ese momento, y eso es lo que permite separar las variables: pasas la cantidad a un lado, el tiempo al otro, e integras. ' +
        'El enfriamiento de Newton tiene la misma forma. Un objeto caliente se enfría más rápido cuanto mayor es la diferencia con el ambiente, así que se acerca al ambiente sin pasarlo nunca. En ambos casos aparece una exponencial que tiende a un valor límite. ' +
        'Por último, dos curvas son ortogonales si se cruzan en ángulo recto. Entonces sus pendientes son una la inversa de la otra, con el signo cambiado.',
      mnemonic: 'Entra menos sale; la diferencia con el ambiente manda; y en ángulo recto, la pendiente al revés y con signo contrario.',
      selfTalk: '¿Por qué, en el tanque y en el enfriamiento, la cantidad nunca rebasa su valor límite? Explícalo con tus palabras.',
    },

    reading: {
      text: r`**Mezclas.** Un tanque de volumen constante $V$ recibe una solución con concentración $c$ a razón $\rho$ (litros por minuto) y la mezcla bien agitada sale a la misma razón. Si $Q(t)$ es la cantidad de soluto,

$$\frac{dQ}{dt} = \rho c - \frac{\rho}{V}\,Q = k\,(A - Q), \qquad k = \frac{\rho}{V},\ A = Vc,$$

cuya solución es $Q(t) = A + (Q_0 - A)\,e^{-kt}$.

**Ley de enfriamiento de Newton.** La temperatura $T$ de un objeto en un ambiente a temperatura constante $T_a$ cumple $\frac{dT}{dt} = k\,(T - T_a)$, con $k < 0$ cuando el objeto se acerca al ambiente. Su solución es $T(t) = T_a + (T_0 - T_a)\,e^{kt}$.

**Trayectorias ortogonales.** Dos curvas son ortogonales en un punto si sus rectas tangentes son perpendiculares, es decir, $m_1 m_2 = -1$.

**Procedimiento.**

1. Plantea la ecuación diferencial (razón de cambio = entrada $-$ salida, o la regla de Newton).
2. Separa variables e integra.
3. Despeja la cantidad y usa la condición inicial para hallar la constante.

Para trayectorias ortogonales a una familia $F(x, y, C) = 0$:

1. Deriva y elimina $C$ para obtener $y' = f(x, y)$.
2. Resuelve $y' = -\dfrac{1}{f(x, y)}$ (separable).
3. Si pide la curva que pasa por un punto, sustituye el punto para hallar la constante.

**Notas.**

- Al separar se dividió entre $A - Q$ (o entre $T - T_a$); el caso constante $Q = A$ (o $T = T_a$) es una solución de equilibrio que ya queda incluida cuando $C = 0$.
- Si $f(x, y) = 0$ en algún punto, la ortogonal tiene tangente vertical allí; revisa esos puntos aparte.`,
      terms: [
        { term: 'Cantidad límite', def: r`Valor al que se acerca la solución cuando $t \to \infty$: $A = Vc$ en una mezcla, $T_a$ en el enfriamiento.` },
        { term: 'Trayectoria ortogonal', def: r`Curva que corta a cada miembro de una familia en ángulo recto.` },
        { term: 'Ley de enfriamiento de Newton', def: r`La rapidez de cambio de la temperatura es proporcional a la diferencia con la temperatura ambiente.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa los deslizadores para enfriar un objeto. 1) Predice: si subes la temperatura ambiente $T_a$ sin cambiar nada más, ¿hacia qué valor se acerca la curva? Compruébalo. 2) Pon $T_0$ por debajo de $T_a$ y observa cómo la curva *sube* hacia la recta verde. 3) Aumenta $k$ y mide con la lectura en cuánto cambia la temperatura a los 10 minutos. 4) Consigue que el objeto pase de $90$ a $50$ grados en alrededor de 10 minutos con $T_a = 20$: ¿qué valor de $k$ lo logra?`,
      explore: {
        params: [
          { name: 'a', label: 'T_0', min: 0, max: 100, step: 5, value: 90 },
          { name: 'b', label: 'T_a', min: 0, max: 40, step: 1, value: 20 },
          { name: 'k', label: 'k', min: 0.02, max: 0.4, step: 0.02, value: 0.1 },
        ],
        graph: graph({
          x: [0, 40],
          y: [-5, 110],
          fns: [{ expr: 'b + (a - b)*e^(-k*x)', color: 'azul' }],
          hlines: [{ at: 'b', color: 'verde', dashed: true }],
          points: [{ x: 0, y: 'a', color: 'rojo' }],
          xLabel: 't',
          yLabel: 'T',
          alt: `Curva azul que parte de la temperatura inicial y se acerca a una recta horizontal verde punteada que marca la temperatura ambiente.`,
        }),
        readouts: [
          { label: r`Diferencia inicial $T_0 - T_a$`, expr: 'a - b', decimals: 0 },
          { label: r`Temperatura a los 10 minutos`, expr: 'b + (a - b)*e^(-10*k)', decimals: 1 },
        ],
        prompt: r`La curva \azul{azul} es $T(t) = T_a + (T_0 - T_a)e^{-kt}$ (aquí $k > 0$ y el signo menos va en el exponente; equivale a la ley de Newton con constante $-k$) y la recta \verde{verde} es $T_a$. Observa hacia dónde se acerca y cómo cambia la rapidez con $k$.`,
      },
    },

    formulas: [
      r`Q(t) = A + (Q_0 - A)\,e^{-\frac{\rho}{V}t}, \qquad A = Vc`,
      r`\frac{dT}{dt} = k\,(T - T_a) \;\Rightarrow\; T(t) = T_a + (T_0 - T_a)\,e^{kt}`,
      r`m_{\perp} = -\frac{1}{m}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{dQ}{dt} = 5\cdot 3 - 5$ (se resta la razón de salida, sin la sal)`,
        right: r`$\frac{dQ}{dt} = 5\cdot 3 - 5\cdot\frac{Q}{100}$`,
        why: r`Lo que sale no son $5$ litros sino la sal que viene en esos litros: concentración actual $\frac{Q}{V}$ por la razón de salida.`,
      },
      {
        wrong: r`$\frac{dT}{dt} = kT$ (la temperatura ambiente no aparece)`,
        right: r`$\frac{dT}{dt} = k\,(T - T_a)$`,
        why: r`La rapidez depende de la *diferencia* con el ambiente. Con $kT$ la temperatura tendería a $0$, no a $T_a$.`,
      },
      {
        wrong: r`Pendiente ortogonal a $m$: $\frac{1}{m}$ o $-m$`,
        right: r`$-\frac{1}{m}$`,
        why: r`Las pendientes perpendiculares cumplen $m_1 m_2 = -1$. Hay que invertir **y** cambiar el signo. Comprueba con $m = 2$: la perpendicular es $-\frac{1}{2}$.`,
      },
    ],

    realWorld: r`Los ingenieros usan el modelo de mezclas para calcular cuánto contaminante hay en un lago o cuánto fármaco queda en el cuerpo, y la ley de Newton para estimar la hora de un fallecimiento o el tiempo de enfriar un horno. Las trayectorias ortogonales describen las líneas de campo de un imán o de flujo de un fluido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'enfriamiento':
        return enfriamiento(rng, level);
      case 'trayectorias-ortogonales':
        return trayectorias(rng, level);
      default:
        return mezcla(rng, level);
    }
  },
});
