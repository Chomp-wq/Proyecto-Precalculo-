/**
 * Integrales triples en coordenadas cilíndricas: plantear los límites, convertir desde
 * rectangulares y evaluar.
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SpaceSpec } from '@/core/types';
import { F, angTex, angEx, val, valAns, mono, mpTex, mpEx, integrate, antiderivative, constantOf, collect, type MP } from './_integrales-multiples-b';

const VARIANTS = ['plantear-limites', 'evaluar', 'desde-rectangulares'] as const;
type Variant = (typeof VARIANTS)[number];

/* El radio se guarda como la variable «x» de los polinomios auxiliares. */
/* «9 - r^2» se lee mejor que «-r^2 + 9». */
const rT = (p: MP): string => mpTex(p).replace(/x/g, 'r').replace(/^-r\^\{2\} \+ (\d+)$/, '$1 - r^{2}');
const rE = (p: MP): string => mpEx(p).replace(/x/g, 'r').replace(/^-r\^2 \+ (\d+)$/, '$1 - r^2');

const c = (n: number): MP => collect([mono(n)]);

/* -------------------------------------------------------------------------- */
/*  Sólidos de revolución alrededor del eje z                                  */
/* -------------------------------------------------------------------------- */

type Kind = 'cilindro' | 'copa' | 'domo' | 'cono' | 'entre';

interface Solid {
  kind: Kind;
  /** Radio de la sombra. */
  R: number;
  lo: MP;
  hi: MP;
  /** z inferior y superior escritos en rectangulares. */
  loRect: string;
  hiRect: string;
  /** Descripción verbal. */
  desc: string;
}

function solid(kind: Kind, rng: Rng): Solid {
  const R = rng.int(1, kind === 'cilindro' ? 4 : 3);
  const R2 = R * R;
  if (kind === 'cilindro') {
    const h = rng.int(1, 6);
    return {
      kind,
      R,
      lo: c(0),
      hi: c(h),
      loRect: '0',
      hiRect: `${h}`,
      desc: r`dentro del cilindro $x^{2} + y^{2} = ${R2}$, entre los planos $z = 0$ y $z = ${h}$`,
    };
  }
  if (kind === 'copa') {
    return {
      kind,
      R,
      lo: [mono(1, 2)],
      hi: c(R2),
      loRect: 'x^{2} + y^{2}',
      hiRect: `${R2}`,
      desc: r`entre el paraboloide $z = x^{2} + y^{2}$ y el plano $z = ${R2}$`,
    };
  }
  if (kind === 'domo') {
    return {
      kind,
      R,
      lo: c(0),
      hi: collect([mono(R2), mono(-1, 2)]),
      loRect: '0',
      hiRect: `${R2} - x^{2} - y^{2}`,
      desc: r`entre el paraboloide $z = ${R2} - x^{2} - y^{2}$ y el plano $z = 0$`,
    };
  }
  if (kind === 'cono') {
    return {
      kind,
      R,
      lo: [mono(1, 1)],
      hi: c(R),
      loRect: r`\sqrt{x^{2} + y^{2}}`,
      hiRect: `${R}`,
      desc: r`entre el cono $z = \sqrt{x^{2} + y^{2}}$ y el plano $z = ${R}$`,
    };
  }
  return {
    kind: 'entre',
    R,
    lo: [mono(1, 2)],
    hi: collect([mono(2 * R2), mono(-1, 2)]),
    loRect: 'x^{2} + y^{2}',
    hiRect: `${2 * R2} - x^{2} - y^{2}`,
    desc: r`entre los paraboloides $z = x^{2} + y^{2}$ y $z = ${2 * R2} - x^{2} - y^{2}$`,
  };
}

const kindFor = (rng: Rng, level: Level): Kind =>
  rng.pick<Kind>(level === 1 ? ['cilindro', 'copa', 'domo'] : level === 2 ? ['copa', 'domo', 'cono'] : ['cono', 'entre', 'domo', 'copa']);

interface Part {
  t1: Frac;
  /** Condición en rectangulares, como texto adicional del enunciado. */
  cond: string;
}
const PARTS: Part[] = [
  { t1: F(2), cond: '' },
  { t1: F(1), cond: r`, en la parte con $y \ge 0$` },
  { t1: F(1, 2), cond: r`, en la parte con $x \ge 0$ y $y \ge 0$` },
];

function figureOf(s: Solid): SpaceSpec {
  const m = s.R * 1.1;
  const circle = (z: number) => ({ x: `${s.R}cos(t)`, y: `${s.R}sin(t)`, z: `${z}`, t: [0, 6.2832] as [number, number], color: 'rojo' as const });
  const surf = (p: MP): string => {
    const e = mpEx(p);
    return e === 'x' ? 'sqrt(x^2 + y^2)' : e.replace(/x\^2/g, '(x^2 + y^2)');
  };
  const zAt = (p: MP): number => p.reduce((acc, t) => acc.add(t.c.mul(F(s.R).pow(t.e[0]))), F(0)).toNumber();
  const zAt0 = (p: MP): number => constantOf(p.filter((t) => t.e[0] === 0)).toNumber();
  const top = Math.max(zAt(s.hi), zAt0(s.hi), 1);
  return space({
    x: [-m, m],
    y: [-m, m],
    z: [0, top * 1.05],
    surfaces: [
      { expr: surf(s.lo), color: 'verde' },
      { expr: surf(s.hi), color: 'azul' },
    ],
    curves: [circle(zAt(s.lo)), circle(zAt(s.hi))],
    alt: 'Sólido de revolución alrededor del eje z, con una superficie inferior verde, una superior azul y circunferencias rojas en la orilla.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: plantear los límites                                           */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const s = solid(kindFor(rng, level), rng);
  const part = level === 1 ? PARTS[0]! : rng.pick(PARTS);
  const where =
    s.kind === 'entre'
      ? 'Las dos superficies se cortan donde el piso y el techo valen lo mismo: iguala sus expresiones en $r$.'
      : s.kind === 'cilindro'
        ? r`La sombra es el disco que delimita el cilindro.`
        : r`La sombra llega hasta donde las dos superficies se cortan.`;
  return {
    variant: 'plantear-limites',
    statement: r`El sólido $E$ está ${s.desc}${part.cond}. Descríbelo en coordenadas cilíndricas: $$0 \le \theta \le \beta, \quad 0 \le r \le R, \quad g(r) \le z \le h(r)$$`,
    answer: ans.multi([
      [r`$\beta$`, ans.exact(angEx(part.t1))],
      [r`$R$`, ans.num(s.R)],
      [r`$g(r)$`, ans.expr(rE(s.lo), { vars: ['r'] })],
      [r`$h(r)$`, ans.expr(rE(s.hi), { vars: ['r'] })],
    ]),
    seconds: level === 1 ? 80 : 110,
    hints: [r`Escribe las superficies en cilíndricas: agrupa $x$ con $y$ y usa la distancia al eje $z$, que es $r$.`, where],
    solution: [
      step(r`Traduce las superficies: $x^{2} + y^{2} = r^{2}$. El piso y el techo de $E$ quedan en función de $r$.`, r`${rT(s.lo)} \le z \le ${rT(s.hi)}`, {
        prompt: r`¿Cuál es el techo $h(r)$?`,
        answer: ans.expr(rE(s.hi), { vars: ['r'] }),
      }),
      step(where, r`0 \le r \le ${s.R}`, { prompt: r`¿Cuál es el radio máximo $R$?`, answer: ans.num(s.R) }),
      step(
        part.cond ? r`La condición sobre los signos de $x$ y $y$ limita el ángulo.` : r`No hay restricción sobre $x$ ni $y$: se da la vuelta completa.`,
        r`0 \le \theta \le ${angTex(part.t1)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Integrandos f(r, z)                                                        */
/* -------------------------------------------------------------------------- */

interface Integrand {
  p: MP;
  rect: string;
  cyl: string;
}

function integrand(rng: Rng, level: Level, s: Solid): Integrand {
  const k = rng.int(1, 6);
  const kinds = level === 1 ? ['const', 'z'] : s.kind === 'entre' ? ['const', 'r2'] : ['z', 'r2', 'r', 'const'];
  const kind = rng.pick(kinds);
  if (kind === 'z') return { p: [mono(k, 0, 0, 1)], rect: fmt.coef(k, 'z'), cyl: fmt.coef(k, 'z') };
  if (kind === 'r2') return { p: [mono(k, 2)], rect: fmt.coef(k, r`\left(x^{2} + y^{2}\right)`), cyl: fmt.coef(k, 'r^{2}') };
  if (kind === 'r') return { p: [mono(k, 1)], rect: fmt.coef(k, r`\sqrt{x^{2} + y^{2}}`), cyl: fmt.coef(k, 'r') };
  return { p: [mono(k)], rect: `${k}`, cyl: `${k}` };
}

interface Solved {
  res: Frac;
  setup: string;
  steps: Problem['solution'];
}

function solveCyl(s: Solid, f: Integrand, t1: Frac): Solved {
  const withR: MP = collect(f.p.map((t) => ({ c: t.c, e: [t.e[0] + 1, t.e[1], t.e[2]] as [number, number, number] })));
  const inner = integrate(withR, 'z', s.lo, s.hi);
  const rInt = integrate(inner, 'x', c(0), c(s.R));
  const radial = constantOf(rInt);
  const res = radial.mul(t1);
  const lo = rT(s.lo);
  const hi = rT(s.hi);
  const fac = rT(withR);
  const facW = withR.length > 1 ? r`\left(${fac}\right)` : fac;
  const setup = r`\int_{0}^{${angTex(t1)}}\int_{0}^{${s.R}}\int_{${lo}}^{${hi}} ${facW}\,dz\,dr\,d\theta`;
  const zAnti = rT(antiderivative(withR, 'z'));
  const steps = [
    step(r`Integra en $z$ (la variable $r$ es constante aquí).`, r`\left[${zAnti}\right]_{z=${lo}}^{z=${hi}} = ${rT(inner)}`, {
      prompt: r`¿Qué función de $r$ queda después de integrar en $z$?`,
      answer: ans.expr(rE(inner), { vars: ['r'] }),
    }),
    step(r`Integra en $r$.`, r`\left[${rT(antiderivative(inner, 'x'))}\right]_{0}^{${s.R}} = ${fmt.num(radial)}`, {
      prompt: r`¿Cuánto vale la integral en $r$?`,
      answer: ans.frac(radial.n, radial.d),
    }),
    step(r`Nada depende de $\theta$: la última integral multiplica por $${angTex(t1)}$.`, val([[res, 1]], true).tex),
  ];
  return { res, setup, steps };
}

/* El integrando no depende de θ: el oráculo integra en z y r y multiplica por el ancho en θ. */
const oracleCyl = (s: Solid, f: Integrand, t1: Frac) => ({
  kind: 'multi-integral' as const,
  f: `(${rE(f.p)})*r*(${angEx(t1)})`,
  vars: ['z', 'r'],
  limits: [[rE(s.lo), rE(s.hi)], [0, s.R]] as [number | string, number | string][],
});

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar                                                        */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const s = solid(kindFor(rng, level), rng);
  const part = level === 1 ? PARTS[0]! : rng.pick(PARTS);
  const f = integrand(rng, level, s);
  const sol = solveCyl(s, f, part.t1);
  const volume = f.cyl === '1';
  return {
    variant: 'evaluar',
    statement: volume
      ? r`Calcula, con coordenadas cilíndricas, el volumen del sólido $E$ que está ${s.desc}${part.cond}. Da el valor exacto.`
      : r`Calcula $\displaystyle\iiint_E ${f.rect}\,dV$, donde $E$ está ${s.desc}${part.cond}. Usa coordenadas cilíndricas y da el valor exacto.`,
    figure: figureOf(s),
    answer: valAns([[sol.res, 1]], true),
    oracle: oracleCyl(s, f, part.t1),
    traps: [],
    seconds: level === 1 ? 150 : 200,
    hints: [r`Usa $x^{2} + y^{2} = r^{2}$ y recuerda que $dV = r\,dz\,dr\,d\theta$.`, r`$z$ va de $${rT(s.lo)}$ a $${rT(s.hi)}$; halla el radio donde se cierra el sólido.`],
    solution: [
      step(r`Convierte a cilíndricas: $z$ de $${rT(s.lo)}$ a $${rT(s.hi)}$, $r$ de $0$ a $${s.R}$, y $dV = r\,dz\,dr\,d\theta$. El integrando es $${f.cyl}$.`, sol.setup),
      ...sol.steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: convertir desde rectangulares                                  */
/* -------------------------------------------------------------------------- */

function desdeRect(rng: Rng, level: Level): Problem {
  const s = solid(rng.pick<Kind>(level === 1 ? ['cilindro', 'domo'] : level === 2 ? ['copa', 'domo', 'cono'] : ['cono', 'copa', 'entre']), rng);
  const part = level === 1 ? PARTS[rng.int(1, 2)]! : rng.pick(PARTS);
  const f = integrand(rng, level, s);
  const sol = solveCyl(s, f, part.t1);
  const R = s.R;
  const root = r`\sqrt{${R * R} - x^{2}}`;
  const full = part.t1.equals(2);
  const xLo = part.t1.equals(F(1, 2)) ? '0' : `${-R}`;
  const yLo = full ? `-${root}` : '0';
  const rectInt = r`\int_{${xLo}}^{${R}}\int_{${yLo}}^{${root}}\int_{${s.loRect}}^{${s.hiRect}} ${f.rect}\,dz\,dy\,dx`;
  return {
    variant: 'desde-rectangulares',
    statement: r`Calcula convirtiendo a coordenadas cilíndricas y da el valor exacto: $$${rectInt}$$`,
    answer: valAns([[sol.res, 1]], true),
    oracle: oracleCyl(s, f, part.t1),
    traps: [],
    seconds: level === 1 ? 190 : 240,
    hints: [
      r`Los límites de $x$ y $y$ describen la sombra: ¿qué parte de un disco de radio $${R}$ es?`,
      r`Cambia $x^{2} + y^{2}$ por $r^{2}$ y $dz\,dy\,dx$ por $r\,dz\,dr\,d\theta$.`,
    ],
    solution: [
      step(
        r`La sombra es ${full ? 'el disco completo' : part.t1.equals(1) ? 'la mitad superior del disco' : 'el cuarto de disco del primer cuadrante'} de radio $${R}$: $0 \le r \le ${R}$, $0 \le \theta \le ${angTex(part.t1)}$.`,
        r`E:\ ${rT(s.lo)} \le z \le ${rT(s.hi)}`,
      ),
      step(r`Reescribe la integral, con $dV = r\,dz\,dr\,d\theta$.`, sol.setup),
      ...sol.steps,
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/triples-cilindricas',
  lesson: {
    intro: r`Las coordenadas cilíndricas son las polares $(r, \theta)$ en el plano, más la altura $z$. Convienen cuando el sólido es redondo alrededor de un eje: cilindros, conos y paraboloides. El elemento de volumen es $dV = r\,dz\,dr\,d\theta$.`,
    visual: {
      text: r`Un punto se ubica con tres datos: gira un ángulo $\theta$, camina \rojo{$r$} alejándote del eje y sube \azul{$z$}. Un pedacito de volumen es una cajita curva con lados \rojo{$\Delta r$}, $r\,\Delta\theta$ y \azul{$\Delta z$}, así que $\Delta V \approx r\,\Delta r\,\Delta\theta\,\Delta z$. En la figura, el paraboloide \azul{azul} tapa al disco del piso: para cada punto de la sombra, \azul{$z$} sube del piso hasta $4 - r^{2}$.`,
      figures: [
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 4.2],
            surfaces: [{ expr: '4 - x^2 - y^2', color: 'azul' }],
            curves: [{ x: '2cos(t)', y: '2sin(t)', z: '0', t: [0, 6.2832], color: 'rojo' }],
            vectors: [{ from: [1, 0, 0], to: [1, 0, 3], color: 'naranja', label: 'z' }],
            alt: 'Cúpula azul en forma de paraboloide sobre una circunferencia roja de radio dos, con una flecha naranja vertical que sube del piso a la superficie.',
          }),
          caption: r`Radio máximo \rojo{2}; la flecha \naranja{naranja} va de $z = 0$ al paraboloide.`,
        },
      ],
    },
    auditory: {
      script:
        'Piensa en un pastel redondo. Para describir dónde está una cereza dentro del pastel, dices tres cosas: qué tan lejos está del centro, hacia dónde está girada y a qué altura está. Eso son las coordenadas cilíndricas. ' +
        'Para integrar, primero subes desde el piso del sólido hasta su techo, luego te alejas del centro hasta la orilla y por último das la vuelta. ' +
        'No olvides el factor de radio en el elemento de volumen, igual que en las coordenadas polares: los pedacitos lejanos del centro son más grandes. ' +
        'Cada vez que veas equis al cuadrado más ye al cuadrado, cámbialo por erre al cuadrado. Y si la figura tiene simetría alrededor del eje vertical, casi seguro las cilíndricas te ahorran mucho trabajo.',
      mnemonic: 'Altura, radio y vuelta, y un radio extra en el volumen.',
      selfTalk: '¿Qué tiene de especial un sólido para que te convenga usar cilíndricas en vez de rectangulares?',
    },
    reading: {
      text: r`**Cambio a cilíndricas.** Con $x = r\cos\theta$, $y = r\sen\theta$, $z = z$ se tiene $dV = r\,dz\,dr\,d\theta$ y, para una región $E = \{\alpha \le \theta \le \beta,\ h_1(\theta) \le r \le h_2(\theta),\ u_1(r,\theta) \le z \le u_2(r,\theta)\}$,
$$\iiint_E f\,dV = \int_{\alpha}^{\beta}\int_{h_1}^{h_2}\int_{u_1}^{u_2} f(r\cos\theta, r\sen\theta, z)\,r\,dz\,dr\,d\theta$$

**Procedimiento.**

1. Encuentra la sombra del sólido en el plano $xy$ y descríbela en polares.
2. Escribe el piso y el techo como funciones de $r$ y $\theta$.
3. Convierte el integrando usando $x^{2} + y^{2} = r^{2}$.
4. Multiplica por $r$ e integra en el orden $z$, $r$, $\theta$.

**Notas.**

- El radio máximo suele ser donde las superficies se cortan: iguala sus alturas.
- El cono $z = \sqrt{x^{2} + y^{2}}$ es $z = r$; el paraboloide $z = x^{2} + y^{2}$ es $z = r^{2}$.
- El volumen se obtiene con $f = 1$.`,
      terms: [{ term: 'Coordenadas cilíndricas', def: r`Terna $(r, \theta, z)$: polares en el plano y la altura.` }],
    },
    kinesthetic: {
      activity: r`Mira el corte del sólido por un semiplano que sale del eje $z$: es la región bajo $z = h - r^{2}$. Mueve $h$ y **predice** hasta qué radio llega. Luego calcula a mano el volumen con $h = 4$ usando $2\pi\int_{0}^{2} r\,(4 - r^{2})\,dr$ y compara con la mitad del volumen del cilindro de radio $2$ y altura $4$.`,
      explore: {
        params: [{ name: 'h', label: 'h', min: 1, max: 4, step: 0.5, value: 4 }],
        graph: graph({
          x: [-0.3, 2.5],
          y: [-0.3, 4.5],
          fns: [{ expr: 'h - x^2', color: 'azul', domain: [0, 2.2] }],
          areas: [{ expr: 'h - x^2', from: 0, to: 'sqrt(h)', color: 'azul' }],
          points: [{ x: 'sqrt(h)', y: 0, color: 'rojo' }],
          xLabel: 'r',
          yLabel: 'z',
          alt: 'Medio corte del sólido: región bajo una parábola que baja de la altura h hasta cortar el eje horizontal en raíz de h.',
        }),
        readouts: [
          { label: r`Radio máximo $\sqrt{h}$`, expr: 'sqrt(h)', decimals: 2 },
          { label: r`Volumen $\frac{\pi h^{2}}{2}$`, expr: 'pi*h^2/2', decimals: 2 },
        ],
        prompt: r`¿Qué pasa con el volumen si duplicas la altura $h$?`,
      },
    },
    formulas: [r`x = r\cos\theta,\ y = r\sen\theta,\ z = z`, r`dV = r\,dz\,dr\,d\theta`],
    mistakes: [
      { wrong: r`$dV = dz\,dr\,d\theta$`, right: r`$dV = r\,dz\,dr\,d\theta$`, why: r`Se pierde el factor $r$ del área polar.` },
      { wrong: r`El cono $z = \sqrt{x^{2} + y^{2}}$ es $z = r^{2}$`, right: r`Es $z = r$`, why: r`$\sqrt{x^{2} + y^{2}} = r$; la que vale $r^{2}$ es la suma sin raíz.` },
      { wrong: r`En $z = r^{2}$ y $z = 9$: $0 \le r \le 9$`, right: r`$0 \le r \le 3$`, why: r`El radio máximo sale de $r^{2} = 9$.` },
    ],
    realWorld: r`Tanques, tubos, columnas y piezas torneadas son sólidos de revolución: sus masas y momentos se calculan en cilíndricas.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'evaluar') return evaluar(rng, level);
    if (v === 'desde-rectangulares') return desdeRect(rng, level);
    return plantear(rng, level);
  },
});
