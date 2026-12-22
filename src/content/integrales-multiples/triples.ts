/**
 * Integrales triples en coordenadas rectangulares: cajas, límites variables, tetraedros y sólidos
 * limitados por cilindros parabólicos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, lcm, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, mono, mpTex, mpEx, mpFactor, integrate, constantOf, antiderivative, collect, type MP, type V3 } from './_integrales-multiples-b';

const VARIANTS = ['caja', 'iterada', 'limites', 'solido'] as const;
type Variant = (typeof VARIANTS)[number];

interface Lim {
  v: V3;
  lo: MP;
  hi: MP;
}

const c = (n: number): MP => collect([mono(n)]);
const X = (k = 1): MP => [mono(k, 1)];

/** `\int..\int..\int f dz dy dx` con los límites dados de interior a exterior. */
const tripleTex = (f: MP, lims: Lim[]): string =>
  [...lims]
    .reverse()
    .map((l) => r`\int_{${mpTex(l.lo)}}^{${mpTex(l.hi)}}`)
    .join('') + ` ${mpFactor(f)}\\,${lims.map((l) => `d${l.v}`).join(r`\,`)}`;

interface Run {
  stages: MP[];
  value: Frac;
}

function run(f: MP, lims: Lim[]): Run {
  const stages: MP[] = [];
  let cur = f;
  for (const l of lims) {
    cur = integrate(cur, l.v, l.lo, l.hi);
    stages.push(cur);
  }
  return { stages, value: constantOf(cur) };
}

const nice = (v: Frac): boolean => !v.isZero() && v.d <= 120 && Math.abs(v.n) <= 4000;

const oracleOf = (f: MP, lims: Lim[]) => ({
  kind: 'multi-integral' as const,
  f: mpEx(f),
  vars: lims.map((l) => l.v),
  limits: lims.map((l) => [mpEx(l.lo), mpEx(l.hi)] as [string, string]),
});

/** Los tres pasos de integración, de adentro hacia afuera. */
function integrationSteps(f: MP, lims: Lim[], res: Run) {
  const [a, b, d] = lims as [Lim, Lim, Lim];
  const [s1, s2] = res.stages as [MP, MP, MP];
  const bar = (p: MP, l: Lim): string => r`\left[${mpTex(antiderivative(p, l.v))}\right]_{${l.v}=${mpTex(l.lo)}}^{${l.v}=${mpTex(l.hi)}}`;
  const vars = (p: MP): { vars: string[] } => {
    const used = (['x', 'y', 'z'] as V3[]).filter((_, i) => p.some((t) => t.e[i]! > 0));
    return { vars: used.length ? used : ['x'] };
  };
  const askOf = (p: MP) =>
    p.every((t) => t.e.every((k) => k === 0))
      ? ans.frac(constantOf(p).n, constantOf(p).d)
      : ans.expr(mpEx(p), vars(p));
  return [
    step(r`Integra primero en $${a.v}$; las otras variables se tratan como constantes.`, r`${bar(f, a)} = ${mpTex(s1)}`, {
      prompt: r`¿Cuál es el resultado de la integral interior (en $${a.v}$)?`,
      answer: askOf(s1),
    }),
    step(r`Ahora integra ese resultado en $${b.v}$.`, r`${bar(s1, b)} = ${mpTex(s2)}`, {
      prompt: r`¿Qué queda después de integrar en $${b.v}$?`,
      answer: askOf(s2),
    }),
    step(r`Por último integra en $${d.v}$, con límites constantes.`, r`${bar(s2, d)} = ${fmt.num(res.value)}`),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cajas                                                          */
/* -------------------------------------------------------------------------- */

function boxProblem(rng: Rng, level: Level, depth = 0): Problem {
  const k = rng.int(1, level === 1 ? 6 : 4);
  let f: MP;
  if (level === 1) {
    const e = rng.pick([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]]);
    f = [mono(k, e[0], e[1], e[2])];
  } else if (level === 2) {
    f = rng.pick([
      [mono(k, 1), mono(rng.intNZ(-3, 3), 0, 1), mono(rng.int(1, 3), 0, 0, 1)],
      [mono(k, 2, 1), mono(rng.intNZ(-4, 4), 0, 0, 1)],
      [mono(k, 1, 1, 2)],
      [mono(k, 0, 2), mono(rng.intNZ(-4, 4), 1, 0, 1)],
    ]);
  } else {
    f = rng.pick([
      [mono(k, 2), mono(rng.intNZ(-3, 3), 0, 1, 1)],
      [mono(k, 1, 2), mono(rng.intNZ(-3, 3), 0, 0, 2)],
      [mono(k, 2, 0, 1), mono(rng.intNZ(-4, 4), 0, 1)],
    ]);
  }
  f = collect(f);
  const bounds = (['x', 'y', 'z'] as V3[]).map((v) => {
    const lo = level === 1 ? 0 : level === 2 ? rng.int(0, 1) : rng.int(-2, 0);
    const hi = lo + rng.int(1, level === 1 ? 3 : 2);
    return { v, lo, hi };
  });
  const order = level === 1 ? ['z', 'y', 'x'] : rng.shuffle(['x', 'y', 'z']);
  const lims: Lim[] = order.map((v) => {
    const b = bounds.find((q) => q.v === v)!;
    return { v: v as V3, lo: c(b.lo), hi: c(b.hi) };
  });
  const res = run(f, lims);
  if (!nice(res.value) && depth < 40) return boxProblem(rng, level, depth + 1);
  const box = bounds.map((b) => `[${b.lo}, ${b.hi}]`).join(r` \times `);
  return {
    variant: 'caja',
    statement: r`Calcula $$${tripleTex(f, lims)}$$`,
    answer: ans.frac(res.value.n, res.value.d),
    oracle: oracleOf(f, lims),
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`La región es la caja $${box}$: integra de adentro hacia afuera.`,
      r`El primer diferencial, $d${lims[0]!.v}$, corresponde al signo de integral más interior.`,
    ],
    solution: integrationSteps(f, lims, res),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: límites variables                                              */
/* -------------------------------------------------------------------------- */

function iterada(rng: Rng, level: Level, depth = 0): Problem {
  const k = rng.int(1, level === 1 ? 12 : 8);
  const a = rng.int(1, level === 1 ? 3 : 2);
  const y = [mono(1, 0, 1)];
  const xy = [mono(1, 1), mono(1, 0, 1)];
  let f: MP;
  let lims: Lim[];
  if (level === 1) {
    f = rng.pick([[mono(k)], [mono(k, 1)]]);
    lims = [
      { v: 'z', lo: c(0), hi: rng.pick([X(1), y]) },
      { v: 'y', lo: c(0), hi: X(1) },
      { v: 'x', lo: c(0), hi: c(a) },
    ];
  } else if (level === 2) {
    f = rng.pick([[mono(k, 1)], [mono(k, 0, 1)], [mono(k, 0, 0, 1)], [mono(k, 1, 1)]]);
    lims = [
      { v: 'z', lo: c(0), hi: rng.pick([y, xy, X(2)]) },
      { v: 'y', lo: c(0), hi: rng.pick([X(1), X(2)]) },
      { v: 'x', lo: c(0), hi: c(a) },
    ];
  } else {
    f = rng.pick([[mono(k, 1)], [mono(k, 0, 1)], [mono(k, 0, 0, 1)]]);
    const top = rng.int(1, 3);
    lims = rng.bool()
      ? [
          { v: 'z', lo: c(0), hi: collect([mono(top), mono(-1, 1), mono(-1, 0, 1)]) },
          { v: 'y', lo: c(0), hi: collect([mono(top), mono(-1, 1)]) },
          { v: 'x', lo: c(0), hi: c(top) },
        ]
      : [
          { v: 'z', lo: y, hi: X(2) },
          { v: 'y', lo: [mono(1, 2)], hi: X(1) },
          { v: 'x', lo: c(0), hi: c(1) },
        ];
  }
  const res = run(f, lims);
  if (!nice(res.value) && depth < 40) return iterada(rng, level, depth + 1);
  return {
    variant: 'iterada',
    statement: r`Evalúa la integral iterada $$${tripleTex(f, lims)}$$`,
    answer: ans.frac(res.value.n, res.value.d),
    oracle: oracleOf(f, lims),
    seconds: level === 1 ? 110 : level === 2 ? 160 : 220,
    hints: [
      r`Empieza por la integral de adentro, en $${lims[0]!.v}$: sus límites pueden depender de las otras variables.`,
      r`Después de cada integral, esa variable ya no debe aparecer.`,
    ],
    solution: integrationSteps(f, lims, res),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: plantear los límites de un tetraedro                           */
/* -------------------------------------------------------------------------- */

function limites(rng: Rng, level: Level): Problem {
  const pick = (): number => rng.int(1, level === 1 ? 4 : 6);
  const inter: Record<V3, number> = { x: pick(), y: pick(), z: pick() };
  const d = lcm(lcm(inter.x, inter.y), inter.z);
  const co: Record<V3, number> = { x: d / inter.x, y: d / inter.y, z: d / inter.z };
  const planeTex = r`${fmt.terms([[co.x, 'x'], [co.y, 'y'], [co.z, 'z']])} = ${d}`;
  const order: V3[] = level === 3 ? rng.shuffle<V3>(['x', 'y', 'z']) : ['z', 'y', 'x'];
  const [u, v, w] = order as [V3, V3, V3];
  const mi: Record<V3, [number, number, number]> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  const M = (cf: Frac, name: V3) => mono(cf, ...mi[name]);
  // u = (d - co_v v - co_w w)/co_u ; v = (d - co_w w)/co_v ; w = inter_w
  const top1 = collect([mono(F(d, co[u])), M(F(-co[v], co[u]), v), M(F(-co[w], co[u]), w)]);
  const top2 = collect([mono(F(d, co[v])), M(F(-co[w], co[v]), w)]);
  const top1Vars = [v, w].sort();
  const gArgs = top1Vars.join(', ');
  const integralTex = r`\int_{0}^{c}\int_{0}^{h(${w})}\int_{0}^{g(${gArgs})} f\,d${u}\,d${v}\,d${w}`;
  return {
    variant: 'limites',
    statement: r`El sólido $E$ es el tetraedro del primer octante limitado por los planos coordenados y el plano $${planeTex}$. Escribe la integral $\iiint_E f\,dV$ en el orden $d${u}\,d${v}\,d${w}$: $$${integralTex}$$ Halla $g$, $h$ y $c$.`,
    answer: ans.multi([
      [r`$g(${gArgs})$ (límite de $${u}$)`, ans.expr(mpEx(top1), { vars: top1Vars })],
      [r`$h(${w})$ (límite de $${v}$)`, ans.expr(mpEx(top2), { vars: [w] })],
      [r`$c$ (límite de $${w}$)`, ans.num(inter[w])],
    ]),
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`La variable interior va del plano coordenado $${u} = 0$ al plano inclinado: despeja $${u}$.`,
      r`Para la sombra en el plano de $${v}$ y $${w}$, pon $${u} = 0$ en la ecuación del plano.`,
    ],
    solution: [
      step(r`Para $${u}$: entra por $${u} = 0$ y sale por el plano. Despeja $${u}$.`, r`0 \le ${u} \le ${mpTex(top1)}`, {
        prompt: r`Despeja $${u}$ de la ecuación del plano.`,
        answer: ans.expr(mpEx(top1), { vars: top1Vars }),
      }),
      step(r`Proyecta el sólido sobre el plano de $${v}$ y $${w}$ haciendo $${u} = 0$: queda el triángulo limitado por la recta $${fmt.terms([[co[v], v], [co[w], w]])} = ${d}$. Despeja $${v}$.`, r`0 \le ${v} \le ${mpTex(top2)}`, {
        prompt: r`¿Cuál es el límite superior de $${v}$?`,
        answer: ans.expr(mpEx(top2), { vars: [w] }),
      }),
      step(r`El límite exterior es el corte del plano con el eje $${w}$: haz $${u} = ${v} = 0$.`, r`0 \le ${w} \le ${inter[w]}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: sólidos con un cilindro parabólico                             */
/* -------------------------------------------------------------------------- */

function solido(rng: Rng, level: Level): Problem {
  if (level === 1 || (level === 2 && rng.bool())) {
    const s = rng.int(1, 4);
    const b = rng.int(1, 6);
    const h = s * s;
    const v = F(4 * b * s ** 3, 3);
    return {
      variant: 'solido',
      statement: r`Calcula el volumen del sólido limitado por el cilindro parabólico $z = ${h} - x^{2}$ y los planos $z = 0$, $y = 0$ y $y = ${b}$.`,
      figure: space({
        x: [-s - 0.5, s + 0.5],
        y: [0, b],
        z: [0, h + 0.5],
        surfaces: [{ expr: `${h} - x^2`, color: 'azul' }, { expr: '0', color: 'gris' }],
        alt: 'Superficie en forma de túnel parabólico sobre un piso plano.',
      }),
      answer: ans.frac(v.n, v.d),
      oracle: { kind: 'multi-integral', f: '1', vars: ['z', 'y', 'x'], limits: [[0, `${h} - x^2`], [0, b], [-s, s]] },
      seconds: 150,
      hints: [r`¿Dónde toca el cilindro al plano $z = 0$? De ahí salen los límites de $x$.`, r`El volumen es $\iiint_E 1\,dV$.`],
      solution: [
        step(r`El techo corta al piso cuando $${h} - x^{2} = 0$.`, r`x = \pm ${s}`),
        step(r`Plantea el volumen: $z$ va del piso al cilindro.`, r`V = \int_{${-s}}^{${s}}\int_{0}^{${b}}\int_{0}^{${h} - x^{2}} dz\,dy\,dx`),
        step(r`Integra en $z$ y en $y$.`, r`V = \int_{${-s}}^{${s}} ${fmt.coef(b, r`\left(${h} - x^{2}\right)`)}\,dx`, {
          prompt: r`¿Qué función de $x$ queda por integrar?`,
          answer: ans.expr(b === 1 ? `${h} - x^2` : `${b}*(${h} - x^2)`, { vars: ['x'] }),
        }),
        step(r`Integra en $x$ (la función es par, así que puedes duplicar la integral de $0$ a $${s}$).`, r`V = ${fmt.num(2 * b)}\left[${fmt.coef(h, 'x')} - \frac{x^{3}}{3}\right]_{0}^{${s}} = ${fmt.num(v)}`),
      ],
    };
  }
  const s = rng.int(1, level === 3 ? 3 : 4);
  const k = s * s;
  const dens = level === 3;
  const m = dens ? rng.int(1, 7) : rng.pick([1, 2, 3, 5]);
  const value = dens ? F(8 * m * s ** 7, 35) : F(8 * m * s ** 5, 15);
  const fTex = dens ? fmt.coef(m, 'y') : m === 1 ? '' : `${m}`;
  const fEx = dens ? ex.coef(m, 'y') : `${m}`;
  const what = dens
    ? r`la masa del sólido $E$ si su densidad es $\rho(x,y,z) = ${fTex}$`
    : m === 1
      ? r`el volumen del sólido $E$`
      : r`la masa del sólido $E$ si su densidad es constante e igual a $${m}$`;
  const inner = dens ? r`${fmt.coef(m, 'y')}\left(${k} - y\right)` : m === 1 ? r`\left(${k} - y\right)` : fmt.coef(m, r`\left(${k} - y\right)`);
  // Resultado de integrar en y, como polinomio en x.
  const afterY: MP = dens
    ? collect([mono(F(m * s ** 6, 6)), mono(F(-m * k, 2), 4), mono(F(m, 3), 6)])
    : collect([mono(F(m * k * k, 2)), mono(-m * k, 2), mono(F(m, 2), 4)]);
  const total = constantOf(integrate(afterY, 'x', c(-s), c(s)));
  return {
    variant: 'solido',
    statement: r`Sea $E$ el sólido limitado por el cilindro parabólico $y = x^{2}$ y los planos $z = 0$ y $y + z = ${k}$. Calcula ${what}.`,
    figure: space({
      x: [-s, s],
      y: [0, k],
      z: [0, k],
      surfaces: [{ expr: `${k} - y`, color: 'azul' }, { expr: '0', color: 'gris' }],
      curves: [{ x: 't', y: 't^2', z: '0', t: [-s, s], color: 'rojo' }, { x: 't', y: 't^2', z: `${k} - t^2`, t: [-s, s], color: 'rojo' }],
      alt: 'Un plano inclinado azul sobre un piso gris; dos curvas rojas en forma de parábola marcan las orillas del sólido.',
    }),
    answer: ans.frac(total.n, total.d),
    oracle: { kind: 'multi-integral', f: fEx, vars: ['z', 'y', 'x'], limits: [[0, `${k} - y`], ['x^2', k], [-s, s]] },
    traps: [{ answer: value.div(2).toExpr(), message: r`Integraste solo la mitad del sólido: $x$ va de $${-s}$ a $${s}$.` }],
    seconds: level === 3 ? 240 : 200,
    hints: [
      r`$z$ va del piso al plano $z = ${k} - y$. Los planos se cortan en la recta $y = ${k}$.`,
      r`La sombra en el plano $xy$ está entre la parábola $y = x^{2}$ y la recta $y = ${k}$.`,
    ],
    solution: [
      step(r`En el plano $xy$ la sombra está entre $y = x^{2}$ y $y = ${k}$ (donde el plano inclinado toca el piso), con $x$ de $${-s}$ a $${s}$.`, r`\int_{${-s}}^{${s}}\int_{x^{2}}^{${k}}\int_{0}^{${k} - y} ${fTex}\,dz\,dy\,dx`),
      step(r`Integra en $z$.`, r`\int_{${-s}}^{${s}}\int_{x^{2}}^{${k}} ${inner}\,dy\,dx`, {
        prompt: r`¿Qué función queda después de integrar en $z$?`,
        answer: ans.expr(dens ? `${ex.coef(m, 'y')}*(${k} - y)` : m === 1 ? `${k} - y` : `${m}*(${k} - y)`, { vars: ['y'] }),
      }),
      step(r`Integra en $y$ de $x^{2}$ a $${k}$.`, r`\int_{${-s}}^{${s}} \left(${mpTex(afterY)}\right)dx`, {
        prompt: r`¿Qué función de $x$ queda por integrar?`,
        answer: ans.expr(mpEx(afterY), { vars: ['x'] }),
      }),
      step(r`Integra en $x$.`, r`\left[${mpTex(antiderivative(afterY, 'x'))}\right]_{${-s}}^{${s}} = ${fmt.num(total)}`),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/triples',
  lesson: {
    intro: r`Una integral triple suma los valores de una función en los pedacitos de un sólido $E$. Si la función es $1$ obtienes el volumen, y si es una densidad obtienes la masa. Se calcula como tres integrales simples, una dentro de otra, y lo más importante es describir bien los límites.`,
    visual: {
      text: r`Para describir el sólido, primero atraviésalo con una flecha paralela al eje $z$: entra por una superficie y sale por otra. Esos son los límites de \azul{$z$}. Después mira la **sombra** del sólido en el plano $xy$: ahí se plantea una integral doble. En el tetraedro de la figura, la flecha entra por el piso $\azul{z} = 0$ y sale por el plano $\azul{z} = 4 - x - y$; la sombra es el triángulo \rojo{rojo} con $x + y \le 4$.`,
      figures: [
        {
          figure: space({
            x: [0, 4],
            y: [0, 4],
            z: [0, 4],
            surfaces: [{ expr: '4 - x - y', color: 'azul' }, { expr: '0', color: 'gris' }],
            curves: [{ x: 't', y: '4 - t', z: '0', t: [0, 4], color: 'rojo' }],
            vectors: [{ from: [1, 1, 0], to: [1, 1, 2], color: 'naranja', label: 'z' }],
            alt: 'Plano azul inclinado sobre un piso gris, con una flecha naranja vertical que sube del piso al plano y una recta roja en el piso.',
          }),
          caption: r`La flecha \naranja{naranja} muestra cómo se recorre $z$: del piso al plano.`,
        },
        {
          figure: graph({
            x: [-0.5, 5],
            y: [-0.5, 5],
            equalAspect: true,
            areas: [{ expr: '4 - x', from: 0, to: 4, color: 'rojo' }],
            fns: [{ expr: '4 - x', color: 'rojo', domain: [0, 4] }],
            alt: 'Triángulo rojo en el plano con vértices en el origen, cuatro en x y cuatro en y.',
          }),
          caption: r`La sombra: $0 \le y \le 4 - x$, $0 \le x \le 4$.`,
        },
      ],
    },
    auditory: {
      script:
        'Imagina que quieres pesar un queso con agujeros, donde cada parte pesa distinto. Lo cortas en cubitos diminutos, multiplicas la densidad de cada cubito por su volumen y sumas todo. Esa suma es una integral triple. ' +
        'Para calcularla, la haces por capas. Primero eliges un punto del piso y subes en línea recta: entras al sólido por abajo y sales por arriba. Eso te da los límites de la variable de adentro, que pueden depender de dónde estás parado. ' +
        'Después miras la sombra del sólido en el piso y la describes como en una integral doble. La última variable va entre dos números fijos, sin letras. ' +
        'Si los límites de afuera tienen letras, algo está mal. Y si la función es uno, lo que obtienes es simplemente el volumen.',
      mnemonic: 'De adentro hacia afuera: los límites de afuera no llevan letras.',
      selfTalk: '¿Por qué el límite más exterior tiene que ser un número y no puede depender de otra variable?',
    },
    reading: {
      text: r`**Definición.** Si $f$ es continua en el sólido $E = \{(x,y,z) : (x,y) \in D,\ u_1(x,y) \le z \le u_2(x,y)\}$, entonces
$$\iiint_E f\,dV = \iint_D \left[\int_{u_1(x,y)}^{u_2(x,y)} f(x,y,z)\,dz\right] dA$$

**Procedimiento.**

1. Dibuja el sólido y su sombra en un plano coordenado.
2. Encuentra las superficies de entrada y salida de la variable interior.
3. Describe la sombra $D$ como región de tipo I o II.
4. Integra de adentro hacia afuera.

**Notas.**

- El orden se puede cambiar; en total hay seis órdenes para $dx$, $dy$, $dz$.
- Cada límite solo puede depender de las variables que se integran después.
- En una caja $[a,b] \times [c,d] \times [p,q]$ todos los límites son constantes.
- El volumen es $V = \iiint_E 1\,dV$ y la masa es $\iiint_E \rho\,dV$.`,
      terms: [
        { term: 'Integral triple', def: r`Límite de sumas de $f$ por volumen de cajitas dentro de un sólido.` },
        { term: 'Sombra (proyección)', def: r`Región plana que ocupa el sólido visto a lo largo de un eje.` },
      ],
    },
    kinesthetic: {
      activity: r`Rebana el tetraedro $x + y + z \le 4$ a la altura $h$. Mueve el deslizador y observa el triángulo de la rebanada. Antes de mover, **predice** su área para $h = 2$. Luego explica por qué integrar esa área de $0$ a $4$ da el volumen, y calcúlalo a mano.`,
      explore: {
        params: [{ name: 'h', label: 'h', min: 0, max: 3.5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-0.5, 5],
          y: [-0.5, 5],
          equalAspect: true,
          fns: [{ expr: '4 - x', color: 'gris', domain: [0, 4] }, { expr: '4 - h - x', color: 'azul' }],
          areas: [{ expr: '4 - h - x', from: 0, to: '4 - h', color: 'azul' }],
          alt: 'Triángulo azul que se hace más pequeño al subir la altura h, dentro del triángulo gris de la base.',
        }),
        readouts: [{ label: r`Área de la rebanada $\frac{(4 - h)^{2}}{2}$`, expr: '(4 - h)^2/2', decimals: 2 }],
        prompt: r`¿Qué le pasa a la rebanada al subir? ¿Cuánto mide cuando $h$ se acerca a $4$?`,
      },
    },
    formulas: [r`\iiint_E f\,dV = \iint_D \int_{u_1(x,y)}^{u_2(x,y)} f\,dz\,dA`, r`V = \iiint_E dV`],
    mistakes: [
      {
        wrong: r`$\int_{0}^{1 - y}\int_{0}^{1}\int_{0}^{1} dz\,dy\,dx$`,
        right: r`Los límites de la integral exterior son constantes.`,
        why: r`El límite de una integral no puede depender de una variable que ya se integró o de la misma variable.`,
      },
      {
        wrong: r`Para el tetraedro: $0 \le x \le 4$, $0 \le y \le 4$, $0 \le z \le 4$`,
        right: r`$0 \le x \le 4$, $0 \le y \le 4 - x$, $0 \le z \le 4 - x - y$`,
        why: r`Con puras constantes se describe una caja, no el tetraedro.`,
      },
    ],
    realWorld: r`Con integrales triples se calculan masas, centros de masa y momentos de inercia de piezas sólidas, por ejemplo en ingeniería mecánica.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'caja') return boxProblem(rng, level);
    if (v === 'iterada') return iterada(rng, level);
    if (v === 'limites') return limites(rng, level);
    return solido(rng, level);
  },
});
