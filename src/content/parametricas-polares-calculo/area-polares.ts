/**
 * Áreas en coordenadas polares: A = ½ ∫ r² dθ y A = ½ ∫ (r_ext² − r_int²) dθ.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { fitWindow, linspace } from './_parametricas-polares-calculo';

const VARIANTS = ['sector-espiral', 'cardioide-limacon', 'rosa', 'entre-curvas'] as const;
type Variant = (typeof VARIANTS)[number];

const TWO_PI = 2 * Math.PI;
const PI = String.raw`\pi`;

/** Figura con una o varias curvas polares (cada una con su función de JS para fijar la ventana). */
function polarFigure(
  curves: { expr: string; f: (th: number) => number; color: 'azul' | 'rojo' | 'verde' | 'naranja'; theta?: [number, number] }[],
  alt: string,
  extra: Partial<GraphSpec> = {},
): GraphSpec {
  const xs: number[] = [0];
  const ys: number[] = [0];
  for (const c of curves) {
    const [t1, t2] = c.theta ?? [0, TWO_PI];
    for (const t of linspace(t1, t2, 240)) {
      const rr = c.f(t);
      xs.push(rr * Math.cos(t));
      ys.push(rr * Math.sin(t));
    }
  }
  const w = fitWindow(xs, ys, { minSpan: 4, square: true });
  return graph({
    x: w.x,
    y: w.y,
    equalAspect: true,
    polar: curves.map((c) => ({ r: c.expr, theta: c.theta ?? [0, TWO_PI], color: c.color })),
    alt,
    ...extra,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: sectores y espirales                                           */
/* -------------------------------------------------------------------------- */

function sectorEspiral(rng: Rng, level: Level): Problem {
  if (level === 1) return sectorCircular(rng);
  if (level === 2) return rng.bool(0.6) ? espiralLineal(rng) : espiralFermat(rng);
  return rng.bool(0.5) ? espiralExp(rng) : espiralLineal(rng);
}

/** r = a, α ≤ θ ≤ β. */
function sectorCircular(rng: Rng): Problem {
  const a = rng.int(2, 6);
  const [d1, d2] = rng.pick([[0, 90], [0, 60], [30, 90], [0, 120], [45, 135], [0, 45], [60, 180], [90, 270]] as [number, number][]);
  const A = Frac.of(a * a * (d2 - d1), 360);
  const t1 = fmt.pi(Frac.of(d1, 180));
  const t2 = fmt.pi(Frac.of(d2, 180));
  const fig = polarFigure([{ expr: `${a}`, f: () => a, color: 'azul', theta: [(d1 * Math.PI) / 180, (d2 * Math.PI) / 180] }], 'Arco de circunferencia azul con centro en el origen, entre los dos ángulos del enunciado.', {
    segments: [
      { from: [0, 0], to: [a * Math.cos((d1 * Math.PI) / 180), a * Math.sin((d1 * Math.PI) / 180)], color: 'gris', dashed: true },
      { from: [0, 0], to: [a * Math.cos((d2 * Math.PI) / 180), a * Math.sin((d2 * Math.PI) / 180)], color: 'gris', dashed: true },
    ],
  });
  return {
    variant: 'sector-espiral',
    statement: r`Calcula el área de la región encerrada por la curva $r = ${a}$ y los rayos $\theta = ${t1}$ y $\theta = ${t2}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(A, 'pi')),
    oracle: { kind: 'integral', f: `(1/2)*(${a})^2`, var: 'theta', a: d1 === 0 ? 0 : `${d1}pi/180`, b: `${d2}pi/180` },
    seconds: 90,
    hints: [
      r`En polares, $A = \dfrac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta$: cada rebanada es un sector circular de radio $r$ y ángulo $d\theta$.`,
      r`Aquí $r = ${a}$ es constante: el integrando es constante.`,
    ],
    solution: [
      step(
        r`El área de una región barrida por el radio vector se obtiene sumando sectores muy delgados, cada uno de área $\frac{1}{2}r^{2}\,d\theta$.`,
        r`A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta`,
      ),
      step(r`Sustituye $r = ${a}$ y los ángulos dados.`, r`A = \frac{1}{2}\int_{${t1 === '0' ? '0' : t1}}^{${t2}} ${a * a}\,d\theta`, { prompt: r`¿Cuánto vale $r^{2}$?`, answer: ans.num(a * a) }),
      step(r`Integra una constante: la constante por la longitud del intervalo.`, r`A = \frac{${a * a}}{2}\left(${t2} - ${d1 === 0 ? '0' : '(' + t1 + ')'}\right) = ${fmt.terms([[A, PI]])}`),
      step(r`Comprobación: es la fracción $\frac{${d2 - d1}^\circ}{360^\circ}$ del área del círculo completo, $\pi\cdot${a}^{2}$.`),
    ],
  };
}

/** r = kθ, θ1π ≤ θ ≤ θ2π. */
function espiralLineal(rng: Rng): Problem {
  const k = rng.int(1, 3);
  const [m1, m2] = rng.pick([[0, 1], [0, 2], [1, 2], [1, 3]] as [number, number][]);
  const c = Frac.of(k * k * (m2 ** 3 - m1 ** 3), 6);
  const kTex = k === 1 ? '' : String(k);
  const fig = polarFigure(
    [{ expr: `${k}*theta`, f: (t) => k * t, color: 'azul', theta: [m1 * Math.PI, m2 * Math.PI] }],
    'Espiral azul que gira en sentido contrario a las manecillas del reloj y se aleja del origen.',
  );
  return {
    variant: 'sector-espiral',
    statement: r`Calcula el área de la región barrida por el radio vector de la espiral $r = ${kTex}\theta$ al variar $\theta$ de $${m1 === 0 ? '0' : fmt.pi(m1)}$ a $${fmt.pi(m2)}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(c, 'pi^3')),
    oracle: { kind: 'integral', f: `(1/2)*(${k}*theta)^2`, var: 'theta', a: `${m1}pi`, b: `${m2}pi` },
    seconds: 120,
    hints: [
      r`$A = \dfrac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta$ con $r = ${kTex}\theta$, así que $r^{2} = ${k * k === 1 ? '' : k * k}\theta^{2}$.`,
      r`La antiderivada de $\theta^{2}$ es $\dfrac{\theta^{3}}{3}$.`,
    ],
    solution: [
      step(r`Usa la fórmula del área en polares.`, r`A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta`),
      step(r`Eleva $r$ al cuadrado y plantea la integral.`, r`A = \frac{1}{2}\int_{${m1 === 0 ? '0' : fmt.pi(m1)}}^{${fmt.pi(m2)}} ${k * k === 1 ? '' : k * k}\theta^{2}\,d\theta`, {
        prompt: r`¿Cuánto vale el coeficiente de $\theta^{2}$ en $r^{2}$?`,
        answer: ans.num(k * k),
      }),
      step(r`Integra: $\int \theta^{2}\,d\theta = \frac{\theta^{3}}{3}$.`, r`A = \frac{${k * k}}{2}\left[\frac{\theta^{3}}{3}\right]_{${m1 === 0 ? '0' : fmt.pi(m1)}}^{${fmt.pi(m2)}} = \frac{${k * k}}{6}\left(${m2 === 1 ? '' : `${m2}^{3}`}${PI}^{3}${m1 === 0 ? '' : ` - ${m1 === 1 ? '' : `${m1}^{3}`}${PI}^{3}`}\right)`),
      step(r`Simplifica.`, r`A = ${fmt.terms([[c, String.raw`\pi^{3}`]])}`),
    ],
  };
}

/** r² = kθ (espiral de Fermat), 0 ≤ θ ≤ mπ. */
function espiralFermat(rng: Rng): Problem {
  const k = rng.int(1, 4);
  const m = rng.int(1, 2); // a lo más una vuelta completa: el radio vector no se traslapa
  const A = Frac.of(k * m * m, 4);
  const fig = polarFigure(
    [{ expr: `sqrt(${k}*theta)`, f: (t) => Math.sqrt(k * t), color: 'azul', theta: [0, m * Math.PI] }],
    'Espiral azul que sale del origen y gira en sentido contrario a las manecillas del reloj, alejándose cada vez más despacio.',
  );
  return {
    variant: 'sector-espiral',
    statement: r`Calcula el área de la región barrida por el radio vector de la curva $r = \sqrt{${k === 1 ? '' : k}\theta}$ al variar $\theta$ de $0$ a $${fmt.pi(m)}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(A, 'pi^2')),
    oracle: { kind: 'integral', f: `(1/2)*(${k}*theta)`, var: 'theta', a: 0, b: `${m}pi` },
    seconds: 110,
    hints: [
      r`Aquí no hace falta calcular la raíz: $r^{2} = ${k === 1 ? '' : k}\theta$.`,
      r`$A = \dfrac{1}{2}\int_{0}^{${fmt.pi(m)}} r^{2}\,d\theta$.`,
    ],
    solution: [
      step(r`Usa la fórmula del área en polares.`, r`A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta`),
      step(r`Al elevar al cuadrado, la raíz desaparece: $r^{2} = ${k === 1 ? '' : k}\theta$.`, r`A = \frac{1}{2}\int_{0}^{${fmt.pi(m)}} ${k === 1 ? '' : k}\theta\,d\theta`, {
        prompt: r`¿Cuánto vale $r^{2}$ cuando $\theta = 1$?`,
        answer: ans.num(k),
      }),
      step(r`Integra: $\int \theta\,d\theta = \frac{\theta^{2}}{2}$.`, r`A = \frac{${k}}{2}\left[\frac{\theta^{2}}{2}\right]_{0}^{${fmt.pi(m)}} = \frac{${k}}{4}\left(${m === 1 ? '' : `${m}^{2}`}${String.raw`\pi^{2}`}\right)`),
      step(r`Simplifica.`, r`A = ${fmt.terms([[A, String.raw`\pi^{2}`]])}`),
    ],
  };
}

/** r = c e^θ, 0 ≤ θ ≤ b. */
function espiralExp(rng: Rng): Problem {
  const c = rng.int(1, 3);
  const b = rng.int(1, 2);
  const f = Frac.of(c * c, 4);
  const body = `e^{${2 * b}} - 1`;
  const bodyEx = `e^${2 * b} - 1`;
  const exact = f.equals(1) ? bodyEx : `(${f.toExpr()})*(${bodyEx})`;
  const fig = polarFigure(
    [{ expr: `${c}*e^theta`, f: (t) => c * Math.exp(t), color: 'azul', theta: [0, b] }],
    'Espiral azul que sale del eje horizontal y gira alejándose cada vez más rápido del origen.',
  );
  return {
    variant: 'sector-espiral',
    statement: r`Calcula el área de la región barrida por el radio vector de la curva $r = ${c === 1 ? '' : c}e^{\theta}$ al variar $\theta$ de $0$ a $${b}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(exact),
    oracle: { kind: 'integral', f: `(1/2)*(${c}*e^theta)^2`, var: 'theta', a: 0, b },
    seconds: 150,
    hints: [
      r`$r^{2} = ${c * c === 1 ? '' : c * c}e^{2\theta}$. Recuerda que $\int e^{2\theta}\,d\theta = \dfrac{e^{2\theta}}{2}$.`,
      r`Evalúa en $\theta = ${b}$ y en $\theta = 0$ (donde $e^{0} = 1$).`,
    ],
    solution: [
      step(r`Usa la fórmula del área en polares y eleva al cuadrado.`, r`A = \frac{1}{2}\int_{0}^{${b}} ${c * c === 1 ? '' : c * c}e^{2\theta}\,d\theta`, {
        prompt: r`¿Cuánto vale el coeficiente que multiplica a $e^{2\theta}$ en $r^{2}$?`,
        answer: ans.num(c * c),
      }),
      step(r`Integra: $\int e^{2\theta}\,d\theta = \frac{e^{2\theta}}{2}$.`, r`A = \frac{${c * c}}{2}\left[\frac{e^{2\theta}}{2}\right]_{0}^{${b}} = \frac{${c * c}}{4}\left(e^{${2 * b}} - e^{0}\right)`),
      step(r`Simplifica, con $e^{0} = 1$.`, r`A = ${fmt.coef(f, String.raw`\left(${body}\right)`)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cardioides y caracoles (sin lazo)                              */
/* -------------------------------------------------------------------------- */

function cardioideLimacon(rng: Rng, level: Level): Problem {
  const trig = rng.pick(['cos', 'sin'] as const);
  const cos = trig === 'cos';
  const T = cos ? String.raw`\cos\theta` : String.raw`\sen\theta`;
  let a = rng.int(1, 5);
  let b = a;
  if (level >= 2) {
    a = rng.int(2, 5);
    b = rng.int(1, a - 1);
  }
  if (level === 1) {
    a = rng.int(1, 4);
    b = a;
  }
  const kind = level === 3 ? rng.pick(['mitad', 'cuarto', 'cuarto']) : 'completa';
  const rEx = ex.terms([[a, ''], [b, `${trig}(theta)`]]);
  const rTex = fmt.terms([[a, ''], [b, T]]);
  const curveName = a === b ? 'cardioide' : 'caracol';
  const full = Frac.of(2 * a * a + b * b, 2);
  const f = `(1/2)*(${rEx})^2`;
  let answer: ReturnType<typeof ans.exact>;
  let lim: [string, string, number | string, number | string];
  let region: string;
  let integralTex: string;
  let A: { pi: Frac; k: number };
  if (kind === 'completa') {
    A = { pi: full, k: 0 };
    lim = ['0', TWO_PI.toString(), 0, '2pi'];
    region = r`la región encerrada por ${a === b ? 'la cardioide' : 'el caracol'} $r = ${rTex}$`;
    integralTex = r`\int_{0}^{2\pi}`;
  } else if (kind === 'mitad') {
    // Para cos: 0 ≤ θ ≤ π (mitad superior); para sen: −π/2 ≤ θ ≤ π/2 (mitad derecha). El resultado es el mismo.
    A = { pi: Frac.of(2 * a * a + b * b, 4), k: 0 };
    lim = cos ? ['0', Math.PI.toString(), 0, 'pi'] : ['-pi/2', 'pi/2', '-pi/2', 'pi/2'];
    region = r`la región que barre el radio vector de la curva $r = ${rTex}$ cuando $\theta$ va de $${cos ? '0' : String.raw`-\frac{\pi}{2}`}$ a $${cos ? PI : String.raw`\frac{\pi}{2}`}$`;
    integralTex = cos ? r`\int_{0}^{\pi}` : r`\int_{-\pi/2}^{\pi/2}`;
  } else {
    A = { pi: Frac.of(2 * a * a + b * b, 8), k: a * b };
    lim = ['0', (Math.PI / 2).toString(), 0, 'pi/2'];
    region = r`la región que barre el radio vector de la curva $r = ${rTex}$ cuando $\theta$ va de $0$ a $\frac{\pi}{2}$`;
    integralTex = r`\int_{0}^{\pi/2}`;
  }
  answer = ans.exact(ex.terms([[A.k, ''], [A.pi, 'pi']]));
  const fig = polarFigure(
    [{ expr: rEx, f: (t) => a + b * (cos ? Math.cos(t) : Math.sin(t)), color: 'azul' }],
    `${curveName === 'cardioide' ? 'Cardioide' : 'Caracol'} azul, una curva cerrada con forma de corazón redondeado.`,
  );
  const expand = r`(${rTex})^{2} = ${fmt.terms([[a * a, ''], [2 * a * b, T], [b * b, cos ? String.raw`\cos^{2}\theta` : String.raw`\sen^{2}\theta`]])}`;
  const reduce = cos ? r`\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}` : r`\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}`;
  const sign = cos ? '+' : '-';
  const sq = fmt.terms([[Frac.of(2 * a * a + b * b, 2), ''], [2 * a * b, T], [Frac.of(cos ? b * b : -(b * b), 2), String.raw`\cos 2\theta`]]);
  const antider = cos
    ? r`\frac{${2 * a * a + b * b}}{2}\theta + ${2 * a * b === 1 ? '' : 2 * a * b}\sen\theta + \frac{${b * b}}{4}\sen 2\theta`
    : r`\frac{${2 * a * a + b * b}}{2}\theta - ${2 * a * b === 1 ? '' : 2 * a * b}\cos\theta - \frac{${b * b}}{4}\sen 2\theta`;
  void sign;
  void antider;
  return {
    variant: 'cardioide-limacon',
    statement: r`Calcula el área de ${region}. Da el valor exacto.`,
    figure: fig,
    answer,
    oracle: { kind: 'integral', f, var: 'theta', a: lim[2], b: lim[3] },
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`$A = \dfrac{1}{2}\int r^{2}\,d\theta$. Desarrolla $(${rTex})^{2}$ antes de integrar.`,
      r`El término cuadrático se reduce con $${reduce}$.`,
    ],
    solution: [
      step(r`Usa la fórmula del área en polares.`, r`A = \frac{1}{2}${integralTex} r^{2}\,d\theta = \frac{1}{2}${integralTex} (${rTex})^{2}\,d\theta`),
      step(r`Desarrolla el cuadrado.`, expand, {
        prompt: r`¿Cuánto vale el coeficiente del término $${T}$ en el desarrollo?`,
        answer: ans.num(2 * a * b),
      }),
      step(r`Reduce la potencia del trigonométrico con $${reduce}$ y junta términos.`, r`(${rTex})^{2} = ${sq}`),
      step(r`Integra término a término y evalúa en los límites.`, kind === 'completa'
        ? r`\int_{0}^{2\pi}(${rTex})^{2}\,d\theta = ${fmt.terms([[Frac.of(2 * a * a + b * b, 2).mul(2), PI]])}\ \text{(solo sobrevive el término constante)}`
        : kind === 'mitad'
          ? r`\int (${rTex})^{2}\,d\theta = ${fmt.terms([[Frac.of(2 * a * a + b * b, 2), PI]])}\ \text{(los términos trigonométricos valen } 0 \text{ en los extremos)}`
          : r`\int_{0}^{\pi/2}(${rTex})^{2}\,d\theta = ${fmt.terms([[Frac.of(2 * a * a + b * b, 4), PI], [2 * a * b, '']])}`),
      step(r`Multiplica por $\frac{1}{2}$.`, r`A = ${fmt.terms([[A.k, ''], [A.pi, PI]])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pétalos de una rosa                                            */
/* -------------------------------------------------------------------------- */

function rosa(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : rng.pick([2, 3, 4, 5]);
  const a = rng.int(2, 6);
  const todos = level === 3;
  const petals = n % 2 === 1 ? n : 2 * n;
  const one = Frac.of(a * a, 4 * n);
  const total = Frac.of(a * a, n % 2 === 1 ? 4 : 2);
  const cos = level !== 3 || rng.bool();
  const trig = cos ? 'cos' : 'sin';
  const T = cos ? String.raw`\cos` : String.raw`\sen`;
  const cf = a * a === 4 ? '' : String(fmt.num(Frac.of(a * a, 4)));
  const rTex = `${a}${T} ${n}\\theta`;
  const lo = cos ? `-pi/${2 * n}` : '0';
  const hi = cos ? `pi/${2 * n}` : `pi/${n}`;
  const loTex = cos ? String.raw`-\frac{\pi}{${2 * n}}` : '0';
  const hiTex = cos ? String.raw`\frac{\pi}{${2 * n}}` : String.raw`\frac{\pi}{${n}}`;
  const fig = polarFigure(
    [
      { expr: `${a}*${trig}(${n}*theta)`, f: (t) => a * (cos ? Math.cos(n * t) : Math.sin(n * t)), color: 'azul' },
    ],
    `Rosa azul de ${petals} pétalos con centro en el origen.`,
  );
  const statement = todos
    ? r`Calcula el área total encerrada por la rosa $r = ${rTex}$ (todos sus pétalos). Da el valor exacto.`
    : level === 1
      ? r`Calcula el área de un pétalo de la rosa $r = ${rTex}$, el que está entre $\theta = ${loTex}$ y $\theta = ${hiTex}$. Da el valor exacto.`
      : cos
        ? r`Calcula el área del pétalo de la rosa $r = ${rTex}$ que está centrado en el eje polar ($\theta = 0$). Da el valor exacto.`
        : r`Calcula el área del primer pétalo de la rosa $r = ${rTex}$ (el que empieza en $\theta = 0$). Da el valor exacto.`;
  return {
    variant: 'rosa',
    statement,
    figure: fig,
    answer: ans.exact(ex.coef(todos ? total : one, 'pi')),
    oracle: { kind: 'integral', f: `(1/2)*(${a}*${trig}(${n}*theta))^2`, var: 'theta', a: lo, b: hi },
    ...(todos
      ? { oracle: [{ kind: 'integral' as const, f: `(1/2)*(${a}*${trig}(${n}*theta))^2*${petals}`, var: 'theta', a: lo, b: hi }] }
      : {}),
    seconds: level === 1 ? 140 : 190,
    hints: [
      r`El pétalo va de un cero de $r$ al siguiente. Resuelve $${T} ${n}\theta = 0$ para hallar los límites${level === 1 ? ' (aquí ya te los dan)' : ''}.`,
      r`$A = \dfrac{1}{2}\int r^{2}\,d\theta$, con $${T}^{2} ${n}\theta = \dfrac{1 ${cos ? '+' : '-'} \cos ${2 * n}\theta}{2}$.${todos ? ` Luego multiplica por el número de pétalos (${petals}).` : ''}`,
    ],
    solution: [
      step(
        cos
          ? r`Un pétalo termina donde $r = 0$: $\cos ${n}\theta = 0$ cuando $${n}\theta = \pm\frac{\pi}{2}$, es decir $\theta = ${loTex}$ y $\theta = ${hiTex}$.`
          : r`Un pétalo termina donde $r = 0$: $\sen ${n}\theta = 0$ cuando $${n}\theta = 0$ o $\pi$, es decir $\theta = 0$ y $\theta = ${hiTex}$.`,
        r`\theta \in \left[${loTex},\ ${hiTex}\right]`,
        { prompt: r`¿Cuántos pétalos tiene la rosa $r = ${rTex}$?`, answer: ans.num(petals) },
      ),
      step(
        r`Plantea el área de un pétalo y reduce $${T}^{2}$ con la identidad del ángulo doble.`,
        r`A_{1} = \frac{1}{2}\int_{${loTex}}^{${hiTex}} ${a * a}${T}^{2} ${n}\theta\,d\theta = ${cf}\int_{${loTex}}^{${hiTex}} \left(1 ${cos ? '+' : '-'} \cos ${2 * n}\theta\right)d\theta`,
      ),
      step(
        r`Integra y evalúa: el término con coseno aporta $0$ al evaluar en los extremos, y solo queda la longitud del intervalo, $\frac{\pi}{${n}}$.`,
        r`A_{1} = ${cf}\left[\theta ${cos ? '+' : '-'} \frac{\sen ${2 * n}\theta}{${2 * n}}\right]_{${loTex}}^{${hiTex}} = ${fmt.terms([[one, PI]])}`,
      ),
      ...(todos
        ? [step(r`Como hay $${petals}$ pétalos iguales, multiplica.`, r`A = ${petals}\cdot ${fmt.terms([[one, PI]])} = ${fmt.terms([[total, PI]])}`)]
        : [step(r`El área de un pétalo es $${fmt.terms([[one, PI]])}$.`)]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: entre dos curvas                                               */
/* -------------------------------------------------------------------------- */

type Fam = 'A' | 'B' | 'C';

function entreCurvas(rng: Rng, level: Level): Problem {
  const fam: Fam = level === 2 ? rng.pick(['A', 'C'] as Fam[]) : rng.pick(['A', 'B', 'C'] as Fam[]);
  const s = rng.int(1, 3); // escala
  switch (fam) {
    case 'A':
      return famA(s);
    case 'B':
      return famB(s);
    default:
      return famC(s + 0);
  }
}

const sc = (k: number, body: string): string => (k === 1 ? body : `${k}${body}`);

/** Dentro de r = 2c cos θ y fuera de r = c. */
function famA(c: number): Problem {
  const A1 = Frac.of(c * c, 3);
  const A2 = Frac.of(c * c, 2);
  const fig = polarFigure(
    [
      { expr: `${2 * c}*cos(theta)`, f: (t) => 2 * c * Math.cos(t), color: 'azul' },
      { expr: `${c}`, f: () => c, color: 'rojo' },
    ],
    'Una circunferencia azul que pasa por el origen y está sobre el lado derecho, y una circunferencia roja centrada en el origen. Se cortan en dos puntos rojos, uno arriba y otro abajo del eje horizontal.',
    { points: [{ x: c / 2, y: (c * Math.sqrt(3)) / 2, color: 'rojo' }, { x: c / 2, y: -(c * Math.sqrt(3)) / 2, color: 'rojo' }] },
  );
  const ca = `${c}`;
  return {
    variant: 'entre-curvas',
    statement: r`Calcula el área de la región que está dentro de la circunferencia $r = ${sc(2 * c, String.raw`\cos\theta`)}$ y fuera de la circunferencia $r = ${ca}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.terms([[A1, 'pi'], [A2, 'sqrt(3)']])),
    oracle: { kind: 'integral', f: `(1/2)*((${2 * c}*cos(theta))^2 - (${c})^2)`, var: 'theta', a: '-pi/3', b: 'pi/3' },
    seconds: 240,
    hints: [
      r`El área entre dos curvas polares es $A = \dfrac{1}{2}\int \left(r_{\text{ext}}^{2} - r_{\text{int}}^{2}\right)d\theta$. Primero halla dónde se cortan: iguala los dos radios.`,
      r`Con $\cos^{2}\theta = \dfrac{1 + \cos 2\theta}{2}$ el integrando queda como una suma de una constante y $\cos 2\theta$.`,
    ],
    solution: [
      step(
        r`Busca los ángulos donde las curvas se cortan: iguala los radios.`,
        r`${sc(2 * c, String.raw`\cos\theta`)} = ${ca} \;\Longrightarrow\; \cos\theta = \frac{1}{2} \;\Longrightarrow\; \theta = \pm\frac{\pi}{3}`,
        { prompt: r`¿Cuál es el valor positivo de $\theta$ donde se cortan? (escribe $\pi$ como pi)`, answer: ans.exact('pi/3') },
      ),
      step(
        r`Entre $-\frac{\pi}{3}$ y $\frac{\pi}{3}$ la circunferencia $r = ${sc(2 * c, String.raw`\cos\theta`)}$ es la exterior y $r = ${ca}$ la interior. Plantea el área.`,
        r`A = \frac{1}{2}\int_{-\pi/3}^{\pi/3} \left[\left(${sc(2 * c, String.raw`\cos\theta`)}\right)^{2} - ${ca}^{2}\right]d\theta`,
      ),
      step(
        r`Simplifica el integrando con $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$.`,
        r`\frac{1}{2}\left(${4 * c * c}\cos^{2}\theta - ${c * c}\right) = ${fmt.coef(Frac.of(c * c, 2), String.raw`\left(1 + 2\cos 2\theta\right)`)}`,
      ),
      step(
        r`Integra y evalúa. Como $\int (1 + 2\cos 2\theta)\,d\theta = \theta + \sen 2\theta$:`,
        r`A = ${fmt.coef(Frac.of(c * c, 2), String.raw`\left[\theta + \sen 2\theta\right]_{-\pi/3}^{\pi/3}`)} = ${fmt.coef(Frac.of(c * c, 2), String.raw`\left(\frac{2\pi}{3} + \sqrt{3}\right)`)}`,
      ),
      step(r`Distribuye.`, r`A = ${fmt.terms([[A1, PI], [A2, String.raw`\sqrt{3}`]])}`),
    ],
  };
}

/** Dentro de r = 3a sen θ y fuera de r = a(1 + sen θ). */
function famB(a: number): Problem {
  const fig = polarFigure(
    [
      { expr: `${3 * a}*sin(theta)`, f: (t) => 3 * a * Math.sin(t), color: 'azul' },
      { expr: `${a}*(1 + sin(theta))`, f: (t) => a * (1 + Math.sin(t)), color: 'rojo' },
    ],
    'Una circunferencia azul que pasa por el origen y está sobre el lado superior, y una cardioide roja. Se cortan en dos puntos rojos, uno a cada lado del eje vertical.',
    { points: [{ x: (3 * a * Math.sqrt(3)) / 4, y: (3 * a) / 4, color: 'rojo' }, { x: -(3 * a * Math.sqrt(3)) / 4, y: (3 * a) / 4, color: 'rojo' }] },
  );
  const a2 = a * a;
  return {
    variant: 'entre-curvas',
    statement: r`Calcula el área de la región que está dentro de la circunferencia $r = ${sc(3 * a, String.raw`\sen\theta`)}$ y fuera de la cardioide $r = ${a === 1 ? '' : a}(1 + \sen\theta)$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.coef(a2, 'pi')),
    oracle: { kind: 'integral', f: `(1/2)*((${3 * a}*sin(theta))^2 - (${a}*(1 + sin(theta)))^2)`, var: 'theta', a: 'pi/6', b: '5pi/6' },
    seconds: 300,
    hints: [
      r`Iguala los radios para hallar los ángulos de intersección: $${sc(3 * a, String.raw`\sen\theta`)} = ${a === 1 ? '' : a}(1 + \sen\theta)$.`,
      r`Al restar los cuadrados desarrolla $(1 + \sen\theta)^{2}$ y reduce $\sen^{2}\theta = \dfrac{1 - \cos 2\theta}{2}$.`,
    ],
    solution: [
      step(
        r`Busca los ángulos donde se cortan.`,
        r`${sc(3 * a, String.raw`\sen\theta`)} = ${a === 1 ? '' : a}(1 + \sen\theta) \;\Longrightarrow\; 2\sen\theta = 1 \;\Longrightarrow\; \theta = \frac{\pi}{6},\ \frac{5\pi}{6}`,
        { prompt: r`¿Cuánto vale $\sen\theta$ en los puntos de intersección?`, answer: ans.frac(1, 2) },
      ),
      step(
        r`Entre esos ángulos la circunferencia es la curva exterior. Plantea el área.`,
        r`A = \frac{1}{2}\int_{\pi/6}^{5\pi/6} \left[\left(${sc(3 * a, String.raw`\sen\theta`)}\right)^{2} - \left(${a === 1 ? '' : a}(1 + \sen\theta)\right)^{2}\right]d\theta`,
      ),
      step(
        r`Simplifica el integrando y reduce $\sen^{2}\theta$ con el ángulo doble.`,
        r`\frac{1}{2}${a2 === 1 ? '' : a2}\left(8\sen^{2}\theta - 2\sen\theta - 1\right) = ${fmt.coef(a2, String.raw`\left(\frac{3}{2} - 2\cos 2\theta - \sen\theta\right)`)}`,
      ),
      step(
        r`Integra y evalúa entre $\frac{\pi}{6}$ y $\frac{5\pi}{6}$. Los términos con $\sqrt{3}$ se cancelan.`,
        r`A = ${fmt.coef(a2, String.raw`\left[\frac{3\theta}{2} - \sen 2\theta + \cos\theta\right]_{\pi/6}^{5\pi/6}`)} = ${fmt.coef(a2, String.raw`\left(\pi + \sqrt{3} - \sqrt{3}\right)`)} = ${fmt.terms([[a2, PI]])}`,
      ),
    ],
  };
}

/** Dentro de la cardioide r = a(1 + cos θ) y fuera de r = a. */
function famC(a: number): Problem {
  const fig = polarFigure(
    [
      { expr: `${a}*(1 + cos(theta))`, f: (t) => a * (1 + Math.cos(t)), color: 'azul' },
      { expr: `${a}`, f: () => a, color: 'rojo' },
    ],
    'Una cardioide azul con la punta en el origen y una circunferencia roja centrada en el origen. Se cortan en dos puntos rojos, uno arriba y otro abajo sobre el eje vertical.',
    { points: [{ x: 0, y: a, color: 'rojo' }, { x: 0, y: -a, color: 'rojo' }] },
  );
  const a2 = a * a;
  return {
    variant: 'entre-curvas',
    statement: r`Calcula el área de la región que está dentro de la cardioide $r = ${a === 1 ? '' : a}(1 + \cos\theta)$ y fuera de la circunferencia $r = ${a}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(ex.terms([[2 * a2, ''], [Frac.of(a2, 4), 'pi']])),
    oracle: { kind: 'integral', f: `(1/2)*((${a}*(1 + cos(theta)))^2 - (${a})^2)`, var: 'theta', a: '-pi/2', b: 'pi/2' },
    seconds: 260,
    hints: [
      r`Iguala los radios: $${a === 1 ? '' : a}(1 + \cos\theta) = ${a}$ da los ángulos de intersección.`,
      r`Al desarrollar $(1 + \cos\theta)^{2} - 1 = 2\cos\theta + \cos^{2}\theta$ y reduce $\cos^{2}\theta = \dfrac{1 + \cos 2\theta}{2}$.`,
    ],
    solution: [
      step(
        r`Busca los ángulos donde se cortan.`,
        r`${a === 1 ? '' : a}(1 + \cos\theta) = ${a} \;\Longrightarrow\; \cos\theta = 0 \;\Longrightarrow\; \theta = \pm\frac{\pi}{2}`,
        { prompt: r`¿Cuál es el valor positivo de $\theta$ donde se cortan? (escribe $\pi$ como pi)`, answer: ans.exact('pi/2') },
      ),
      step(
        r`Entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$ la cardioide es la curva exterior. Plantea el área.`,
        r`A = \frac{1}{2}\int_{-\pi/2}^{\pi/2} \left[\left(${a === 1 ? '' : a}(1 + \cos\theta)\right)^{2} - ${a}^{2}\right]d\theta`,
      ),
      step(
        r`Simplifica el integrando: $(1 + \cos\theta)^{2} - 1 = 2\cos\theta + \cos^{2}\theta$, y con el ángulo doble:`,
        r`\frac{${a2}}{2}\left(2\cos\theta + \cos^{2}\theta\right) = ${fmt.coef(a2, String.raw`\left(\cos\theta + \frac{1}{4} + \frac{\cos 2\theta}{4}\right)`)}`,
      ),
      step(
        r`Integra y evalúa entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$.`,
        r`A = ${fmt.coef(a2, String.raw`\left[\sen\theta + \frac{\theta}{4} + \frac{\sen 2\theta}{8}\right]_{-\pi/2}^{\pi/2}`)} = ${fmt.coef(a2, String.raw`\left(2 + \frac{\pi}{4}\right)`)}`,
      ),
      step(r`Distribuye.`, r`A = ${fmt.terms([[2 * a2, ''], [Frac.of(a2, 4), PI]])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'parametricas-polares-calculo/area-polares',

  lesson: {
    intro: r`En polares el área no se arma con rectángulos sino con **sectores**: al girar el radio vector $d\theta$, barre un sector de área $\frac{1}{2}r^{2}\,d\theta$. Sumar todos da $A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta$. Para la región entre dos curvas se resta el sector interior al exterior.`,

    visual: {
      text: r`En la primera figura, el radio vector (segmentos \naranja{naranjas}) gira un ángulo pequeño $d\theta$ sobre la curva \azul{azul}. El sector delgado que barre es casi un triángulo de altura $\naranja{r}$ y base $\naranja{r}\,d\theta$, así que su área es $\frac{1}{2}\naranja{r}^{2}\,d\theta$. Sumando:

$$A = \frac{1}{2}\int_{\alpha}^{\beta} \naranja{r}^{2}\,d\theta.$$

En la segunda figura, un pétalo de la rosa (en \rojo{rojo}) se barre desde un cero de $r$ hasta el siguiente: esos ceros son los límites. En la tercera, la región entre dos curvas se obtiene restando: sector de la curva \azul{exterior} menos sector de la \rojo{interior}.`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-1, 5],
            equalAspect: true,
            polar: [{ r: '2*(1 + cos(theta))', theta: [0, 3.1416], color: 'azul' }],
            segments: [
              { from: [0, 0], to: [3.232, 1.866], color: 'naranja' },
              { from: [0, 0], to: [2.112, 2.517], color: 'naranja', label: 'r' },
              { from: [3.232, 1.866], to: [2.112, 2.517], color: 'gris' },
            ],
            alt: 'Mitad superior de una cardioide azul. Dos segmentos naranjas parten del origen hacia dos puntos de la curva muy cercanos entre sí, y forman un sector muy delgado cuyo borde exterior es un segmento gris.',
          }),
          caption: r`Sector delgado: $dA \approx \frac{1}{2}\,\naranja{r}\cdot\naranja{r}\,d\theta$.`,
        },
        {
          figure: graph({
            x: [-1.5, 1.5],
            y: [-1.5, 1.5],
            equalAspect: true,
            polar: [
              { r: 'cos(3*theta)', theta: [0, 6.2832], color: 'azul' },
              { r: 'cos(3*theta)', theta: [-0.5236, 0.5236], color: 'rojo' },
            ],
            segments: [
              { from: [0, 0], to: [1.3, 0.75055], color: 'gris', dashed: true },
              { from: [0, 0], to: [1.3, -0.75055], color: 'gris', dashed: true },
            ],
            alt: 'Rosa azul de tres pétalos. El pétalo que apunta hacia la derecha está resaltado en rojo y dos rayos punteados desde el origen marcan su inicio y su fin, a treinta grados por arriba y por abajo del eje horizontal.',
          }),
          caption: r`El pétalo \rojo{rojo} de $r = \cos 3\theta$ va de $-\frac{\pi}{6}$ a $\frac{\pi}{6}$, donde $r = 0$.`,
        },
        {
          figure: graph({
            x: [-1.5, 3],
            y: [-2, 2],
            equalAspect: true,
            polar: [
              { r: '2*cos(theta)', theta: [-1.5708, 1.5708], color: 'azul' },
              { r: '1', theta: [0, 6.2832], color: 'rojo' },
            ],
            points: [
              { x: 0.5, y: 0.866, color: 'verde' },
              { x: 0.5, y: -0.866, color: 'verde' },
            ],
            alt: 'Una circunferencia azul a la derecha del origen, que pasa por el origen, y una circunferencia roja centrada en el origen. Se cortan en dos puntos verdes, uno arriba y otro abajo del eje horizontal.',
          }),
          caption: r`Región dentro de la circunferencia \azul{azul} y fuera de la \rojo{roja}: $A = \frac{1}{2}\int \left(\azul{r_{\text{ext}}}^{2} - \rojo{r_{\text{int}}}^{2}\right)d\theta$ entre los puntos \verde{verdes}.`,
        },
      ],
    },

    auditory: {
      script:
        'Para medir un área en coordenadas polares, imagina un reloj con una manecilla de longitud variable. Cuando la manecilla gira un ángulo pequeñito, barre un sector, parecido a una rebanada de pizza muy delgada. ' +
        'El área de una rebanada es un medio por el radio al cuadrado por el ángulo. Si sumas todas las rebanadas, o sea, si integras, obtienes un medio de la integral del radio al cuadrado respecto al ángulo. ' +
        'Lo importante es decidir entre qué ángulos gira la manecilla. Para una curva cerrada que se recorre una vez, suele ser de cero a dos pi. Para un pétalo de una rosa, vas de un ángulo donde el radio es cero hasta el siguiente. ' +
        'Si la región queda entre dos curvas, primero encuentra dónde se cruzan igualando los radios. Luego resta rebanada exterior menos rebanada interior, pero resta los cuadrados de los radios, no el cuadrado de la resta. ' +
        'Y casi siempre aparece un coseno o un seno al cuadrado: lo conviertes con la fórmula del ángulo doble.',
      mnemonic: 'Un medio, erre al cuadrado, de theta; y entre dos curvas, exterior al cuadrado menos interior al cuadrado.',
      selfTalk: '¿Por qué en el área polar aparece un medio y el radio al cuadrado? ¿Y por qué se restan los cuadrados de los radios, no el cuadrado de su resta?',
    },

    reading: {
      text: r`**Definición.** Sea $r = f(\theta)$ continua y no negativa en $[\alpha, \beta]$, con $\beta - \alpha \le 2\pi$. El área de la región barrida por el radio vector es

$$A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta = \frac{1}{2}\int_{\alpha}^{\beta} \left[f(\theta)\right]^{2}d\theta.$$

Si $r_{\text{ext}} \ge r_{\text{int}} \ge 0$ en $[\alpha, \beta]$, el área entre las dos curvas es

$$A = \frac{1}{2}\int_{\alpha}^{\beta} \left(r_{\text{ext}}^{2} - r_{\text{int}}^{2}\right)d\theta.$$

**Procedimiento.**

1. Determina los límites $\alpha$ y $\beta$: el intervalo de $\theta$ que recorre la región (una vuelta completa, un pétalo entre dos ceros de $r$, o los ángulos de intersección de dos curvas).
2. Eleva $r$ al cuadrado (resta los cuadrados si son dos curvas).
3. Reduce las potencias trigonométricas: $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$, $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$.
4. Integra y evalúa; multiplica por $\frac{1}{2}$.

**Notas.**

- Intersecciones: iguala los radios para hallar los ángulos, y revisa aparte si ambas curvas pasan por el polo (ahí se cruzan aunque los ángulos no coincidan).
- Por simetría, el área de una región simétrica es el doble de la de una mitad.
- Una rosa $r = a\cos n\theta$ o $r = a\sen n\theta$ tiene $n$ pétalos si $n$ es impar y $2n$ si es par, y cada pétalo mide $\frac{\pi a^{2}}{4n}$.`,
      terms: [
        { term: 'Sector polar', def: r`Región barrida por el radio vector al girar un ángulo $d\theta$: su área es $\frac{1}{2}r^{2}\,d\theta$.` },
        { term: 'Área entre curvas polares', def: r`$A = \frac{1}{2}\int \left(r_{\text{ext}}^{2} - r_{\text{int}}^{2}\right)d\theta$ entre los ángulos de intersección.` },
        { term: 'Pétalo', def: r`Lóbulo de una rosa: la porción de la curva entre dos ceros consecutivos de $r$.` },
      ],
    },

    kinesthetic: {
      activity: r`Gira el radio vector de la rosa $r = a\cos n\theta$ con el deslizador $\theta$ y mira cómo crece el área barrida. 1) Con $n = 3$ y $a = 2$, lleva $\theta$ hasta el borde del pétalo ($\theta = \frac{\pi}{6} \approx 0.52$) y anota el área barrida; **predice** qué fracción del área de un pétalo es y compárala con la lectura «Área de un pétalo». 2) Cambia $n$ a $2$: ¿cuántos pétalos ves y cuánto vale el área de uno? 3) Duplica $a$: ¿por qué factor se multiplican las áreas?`,
      explore: {
        params: [
          { name: 'k', label: r`\theta`, min: 0, max: Math.PI, step: Math.PI / 24, value: Math.PI / 12 },
          { name: 'a', label: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'n', label: 'n', min: 1, max: 5, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          equalAspect: true,
          polar: [{ r: 'a*cos(n*theta)', theta: [0, 6.2832], color: 'azul' }],
          segments: [{ from: [0, 0], to: ['a*cos(n*k)*cos(k)', 'a*cos(n*k)*sin(k)'], color: 'naranja' }],
          points: [{ x: 'a*cos(n*k)*cos(k)', y: 'a*cos(n*k)*sin(k)', color: 'rojo' }],
          alt: 'Rosa azul con n pétalos. Un segmento naranja une el origen con un punto rojo de la curva que se mueve al cambiar el ángulo.',
        }),
        readouts: [
          { label: r`Área barrida de $0$ a $\theta$: $\frac{a^{2}}{4}\left(\theta + \frac{\sen 2n\theta}{2n}\right)$`, expr: 'a^2/4*(k + sin(2*n*k)/(2*n))', decimals: 3 },
          { label: r`Área de un pétalo $\frac{\pi a^{2}}{4n}$`, expr: 'pi*a^2/(4*n)', decimals: 3 },
        ],
        prompt: r`El segmento \naranja{naranja} es el radio vector en el ángulo $\theta$. El área barrida desde $\theta = 0$ llega a la mitad del pétalo cuando el radio vector llega al borde del pétalo.`,
      },
    },

    formulas: [
      r`A = \frac{1}{2}\int_{\alpha}^{\beta} r^{2}\,d\theta`,
      r`A = \frac{1}{2}\int_{\alpha}^{\beta} \left(r_{\text{ext}}^{2} - r_{\text{int}}^{2}\right)d\theta`,
      r`\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}, \qquad \sen^{2}\theta = \frac{1 - \cos 2\theta}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$A = \displaystyle\int_{\alpha}^{\beta} r^{2}\,d\theta$`,
        right: r`$A = \dfrac{1}{2}\displaystyle\int_{\alpha}^{\beta} r^{2}\,d\theta$`,
        why: r`Falta el factor $\frac{1}{2}$: viene del área de un sector, $\frac{1}{2}r^{2}\,d\theta$ (como el área de un círculo, $\frac{1}{2}r^{2}\cdot 2\pi = \pi r^{2}$). Úsalo siempre.`,
      },
      {
        wrong: r`$A = \dfrac{1}{2}\displaystyle\int \left(r_{\text{ext}} - r_{\text{int}}\right)^{2}d\theta$`,
        right: r`$A = \dfrac{1}{2}\displaystyle\int \left(r_{\text{ext}}^{2} - r_{\text{int}}^{2}\right)d\theta$`,
        why: r`Se restan las **áreas** de los sectores (los cuadrados de los radios), no los radios. $(a - b)^{2} \neq a^{2} - b^{2}$.`,
      },
      {
        wrong: r`Área de un pétalo de $r = \cos 3\theta$: $\frac{1}{2}\int_{0}^{2\pi} \cos^{2} 3\theta\,d\theta$`,
        right: r`$\frac{1}{2}\int_{-\pi/6}^{\pi/6} \cos^{2} 3\theta\,d\theta$`,
        why: r`Integrar de $0$ a $2\pi$ recorre la rosa entera (la de $r = \cos 3\theta$ se traza dos veces), así que no da el área de un solo pétalo. Para un pétalo, los límites son dos ceros consecutivos de $r$.`,
      },
    ],

    realWorld: r`El área polar sirve para calcular la zona que cubre una antena direccional, el campo de visión de un radar o un sensor que gira, y para medir superficies con simetría radial (como los pétalos de un patrón de radiación).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['sector-espiral', 'cardioide-limacon', 'rosa'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'cardioide-limacon':
        return cardioideLimacon(rng, level);
      case 'rosa':
        return rosa(rng, level);
      case 'entre-curvas':
        return entreCurvas(rng, level);
      default:
        return sectorEspiral(rng, level);
    }
  },
});
