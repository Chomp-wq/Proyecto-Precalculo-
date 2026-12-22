/**
 * Volúmenes por secciones transversales conocidas: V = ∫ A(x) dx, donde A es el área de la sección
 * (cuadrados, semicírculos y triángulos) construida sobre un segmento de longitud s(x) de la base.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import {
  bodyTex, bracketTex, capRegion, chordRegion, defInt, fr, linesRegion, regionFigure, regionPhrase, rootsRegion, validRegion,
  type Dir, type Region,
} from './_aplicaciones-integral-b';

const VARIANTS = ['cuadrados', 'semicirculos', 'triangulos', 'base-circular'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Formas de sección                                                          */
/* -------------------------------------------------------------------------- */

type Shape = 'cuadrado' | 'semicirculo' | 'equilatero' | 'rect-cateto' | 'rect-hipotenusa';

interface ShapeInfo {
  /** Descripción para el enunciado. */
  phrase: string;
  /** Explicación del área en términos de s. */
  why: string;
  /** Cadena de igualdades para A. */
  areaTex: string;
  /** Factor que multiplica a s² en LaTeX (vacío para 1) y en sintaxis del motor. */
  factorTex: string;
  factorExpr: string;
  /** Parte racional del factor (el factor es q, qπ o q√3). */
  q: Frac;
  /** Irracional del factor. */
  irr: '' | 'pi' | 'sqrt3';
}

const SHAPES: Record<Shape, ShapeInfo> = {
  cuadrado: {
    phrase: 'cuadrados con un lado en la base',
    why: r`Un cuadrado de lado $s$ tiene área $s^{2}$.`,
    areaTex: r`A = s \cdot s = s^{2}`,
    factorTex: '',
    factorExpr: '1',
    q: fr(1),
    irr: '',
  },
  semicirculo: {
    phrase: 'semicírculos con el diámetro en la base',
    why: r`El diámetro del semicírculo es $s$, así que su radio es $\frac{s}{2}$ y su área es la mitad de $\pi r^{2}$.`,
    areaTex: r`A = \frac{1}{2}\,\pi \left( \frac{s}{2} \right)^{2} = \frac{\pi}{8}\,s^{2}`,
    factorTex: r`\frac{\pi}{8}`,
    factorExpr: 'pi/8',
    q: fr(1, 8),
    irr: 'pi',
  },
  equilatero: {
    phrase: 'triángulos equiláteros con un lado en la base',
    why: r`Un triángulo equilátero de lado $s$ tiene altura $\frac{\sqrt{3}}{2}\,s$, y su área es base por altura entre dos.`,
    areaTex: r`A = \frac{1}{2}\cdot s \cdot \frac{\sqrt{3}}{2}\,s = \frac{\sqrt{3}}{4}\,s^{2}`,
    factorTex: r`\frac{\sqrt{3}}{4}`,
    factorExpr: 'sqrt(3)/4',
    q: fr(1, 4),
    irr: 'sqrt3',
  },
  'rect-cateto': {
    phrase: 'triángulos rectángulos isósceles con un cateto en la base',
    why: r`Los dos catetos miden $s$; uno es la base y el otro la altura, así que el área es base por altura entre dos.`,
    areaTex: r`A = \frac{1}{2}\cdot s \cdot s = \frac{1}{2}\,s^{2}`,
    factorTex: r`\frac{1}{2}`,
    factorExpr: '1/2',
    q: fr(1, 2),
    irr: '',
  },
  'rect-hipotenusa': {
    phrase: 'triángulos rectángulos isósceles con la hipotenusa en la base',
    why: r`La hipotenusa mide $s$ y la altura sobre ella es la mitad de la hipotenusa, $\frac{s}{2}$ (el triángulo es isósceles).`,
    areaTex: r`A = \frac{1}{2}\cdot s \cdot \frac{s}{2} = \frac{1}{4}\,s^{2}`,
    factorTex: r`\frac{1}{4}`,
    factorExpr: '1/4',
    q: fr(1, 4),
    irr: '',
  },
};

/** Valor exacto (sintaxis del motor) de c·irr, con c racional. */
function valueExpr(c: Frac, irr: ShapeInfo['irr']): string {
  if (irr === 'pi') return ex.pi(c);
  if (irr === 'sqrt3') {
    const n = c.n === 1 ? '' : String(c.n);
    return c.d === 1 ? `${n}sqrt(3)` : `${n}sqrt(3)/${c.d}`;
  }
  return c.toExpr();
}

/* -------------------------------------------------------------------------- */
/*  Bases                                                                      */
/* -------------------------------------------------------------------------- */

interface Base {
  v: Dir;
  a: number;
  b: number;
  /** s(v)² como polinomio. */
  s2: Poly;
  /** s(v) en LaTeX y en sintaxis del motor (para el oráculo). */
  sTex: string;
  sExpr: string;
  /** Descripción de la base para el enunciado (sin punto final). */
  phrase: string;
  /** Cálculo de s en la solución. */
  sLine: string;
  /** ¿Los límites hay que hallarlos? Texto y fórmula del paso. */
  limitText: string;
  limitMath: string;
  deriveLimits: boolean;
  figure: Figure;
  /** Para hints. */
  hintS: string;
  /** s (no al cuadrado) como polinomio, solo en bases limitadas por curvas. */
  s1?: Poly;
}

function curveBase(reg: Region, v: Dir): Base {
  const hgt = reg.f.sub(reg.g);
  const hasG = reg.kind === 'curvas';
  const first = v === 'x' ? 'arriba' : 'a la derecha';
  const second = v === 'x' ? 'abajo' : 'a la izquierda';
  const mid = (reg.a + reg.b) / 2;
  return {
    v,
    a: reg.a,
    b: reg.b,
    s2: hgt.pow(2),
    sTex: hgt.toLatex(v),
    sExpr: `((${reg.f.toExpr(v)}) - (${reg.g.toExpr(v)}))`,
    phrase: `la región limitada por ${regionPhrase(reg, v)}`,
    sLine: hasG
      ? r`s = ${reg.f.toLatex(v)} - ${bodyTex(reg.g, v)} = ${hgt.toLatex(v)}`
      : r`s = ${reg.f.toLatex(v)}`,
    limitText:
      reg.kind === 'curvas'
        ? r`Los límites son los valores de $${v}$ donde se cortan las curvas: iguala las dos expresiones y resuelve.`
        : reg.kind === 'raices'
          ? r`Los límites son los valores de $${v}$ donde la curva toca el eje: resuelve $${reg.f.toLatex(v)} = 0$.`
          : r`Los límites son los de la región: $${v}$ va de $${reg.a}$ a $${reg.b}$.`,
    limitMath:
      reg.kind === 'curvas'
        ? r`${reg.f.toLatex(v)} = ${reg.g.toLatex(v)} \;\Rightarrow\; ${hgt.toLatex(v)} = 0 \;\Rightarrow\; ${v} = ${reg.a}\ \text{ o }\ ${v} = ${reg.b}`
        : reg.kind === 'raices'
          ? r`${reg.f.toLatex(v)} = 0 \;\Rightarrow\; ${v} = ${reg.a}\ \text{ o }\ ${v} = ${reg.b}`
          : r`${reg.a} \le ${v} \le ${reg.b}`,
    deriveLimits: reg.kind !== 'lineas',
    figure: regionFigure(reg, v, {
      slice: mid,
      sliceLabel: r`s`,
      alt:
        v === 'x'
          ? `Región sombreada que sirve de base, limitada por ${hasG ? 'dos curvas' : 'una curva y el eje horizontal'}, con un segmento vertical naranja que marca la longitud s sobre la que se construye una sección.`
          : `Región rayada en horizontal que sirve de base, limitada por ${hasG ? 'dos curvas' : 'una curva y el eje vertical'}, con un segmento horizontal naranja que marca la longitud s sobre la que se construye una sección.`,
    }),
    hintS: reg.kind === 'curvas' ? `s es la curva de ${first} menos la de ${second}` : `s es la longitud de la franja que cruza la región`,
    s1: hgt,
  };
}

/** Círculo, semicírculo o elipse centrados en el origen; secciones perpendiculares al eje x. */
function roundBase(kind: 'circulo' | 'semicirculo' | 'elipse', A: number, B: number): Base {
  const a = -A;
  const b = A;
  let s2: Poly;
  let sTex: string;
  let sExpr: string;
  let phrase: string;
  let sLine: string;
  let upper: string;
  let implicit: string;
  const A2 = A * A;
  if (kind === 'circulo') {
    s2 = Poly.of(-4, 0, 4 * A2);
    sTex = r`2\sqrt{${A2} - x^{2}}`;
    sExpr = `2*sqrt(${A2} - x^2)`;
    phrase = `el círculo $x^{2} + y^{2} = ${A2}$`;
    sLine = r`y = \pm\sqrt{${A2} - x^{2}} \;\Rightarrow\; s = 2\sqrt{${A2} - x^{2}}`;
    upper = `sqrt(${A2} - x^2)`;
    implicit = `x^2 + y^2 - ${A2}`;
  } else if (kind === 'semicirculo') {
    s2 = Poly.of(-1, 0, A2);
    sTex = r`\sqrt{${A2} - x^{2}}`;
    sExpr = `sqrt(${A2} - x^2)`;
    phrase = r`la región semicircular $x^{2} + y^{2} \le ${A2}$, $y \ge 0$`;
    sLine = r`y = \sqrt{${A2} - x^{2}} \;\Rightarrow\; s = \sqrt{${A2} - x^{2}} \quad (\text{de } y = 0 \text{ a la curva})`;
    upper = `sqrt(${A2} - x^2)`;
    implicit = `x^2 + y^2 - ${A2}`;
  } else {
    const k = fr(4 * B * B, A2);
    const root = r`\sqrt{${A2} - x^{2}}`;
    const half2 = fr(B, A);
    const full2 = fr(2 * B, A);
    s2 = Poly.of(k.neg(), 0, k.mul(A2));
    sTex = fmt.coef(full2, root);
    sExpr = `(${full2.toExpr()})*sqrt(${A2} - x^2)`;
    phrase = `la región interior a la elipse $\\frac{x^{2}}{${A2}} + ${B === 1 ? 'y^{2}' : `\\frac{y^{2}}{${B * B}}`} = 1$`;
    sLine = r`y = \pm ${fmt.coef(half2, root)} \;\Rightarrow\; s = ${fmt.coef(full2, root)}`;
    upper = `(${half2.toExpr()})*sqrt(${A2} - x^2)`;
    implicit = `x^2/${A2} + y^2/${B * B} - 1`;
  }
  const half = kind === 'semicirculo';
  const ymax = kind === 'elipse' ? B : A;
  const sliceX = A / 2;
  const sliceTop = half ? A * 0 + Math.sqrt(A2 - sliceX * sliceX) : kind === 'elipse' ? (B / A) * Math.sqrt(A2 - sliceX * sliceX) : Math.sqrt(A2 - sliceX * sliceX);
  const sliceBot = half ? 0 : -sliceTop;
  const figure = graph({
    x: [-A - 1, A + 1],
    y: [half ? -1 : -ymax - 1, ymax + 1],
    equalAspect: true,
    implicit: half ? [] : [{ expr: implicit, color: 'azul' }],
    fns: half ? [{ expr: upper, color: 'azul', domain: [-A, A] }] : [],
    areas: [{ expr: upper, expr2: half ? '0' : `-(${upper})`, from: -A, to: A, color: 'azul' }],
    segments: [{ from: [sliceX, sliceBot], to: [sliceX, sliceTop], color: 'naranja', label: r`s` }],
    alt: `${kind === 'circulo' ? 'Círculo' : kind === 'elipse' ? 'Elipse' : 'Semicírculo'} sombreado centrado en el origen, con un segmento vertical naranja que cruza la región y marca la longitud s sobre la que se construye una sección.`,
  });
  return {
    v: 'x',
    a,
    b,
    s2,
    sTex,
    sExpr,
    phrase,
    sLine,
    limitText: r`La base se extiende horizontalmente desde $x = ${a}$ hasta $x = ${b}$.`,
    limitMath: r`${a} \le x \le ${b}`,
    deriveLimits: true,
    figure,
    hintS: kind === 'semicirculo' ? 's es la altura de la región en cada x' : 's es el largo del segmento que cruza la región: de la parte de abajo a la de arriba',
  };
}

/* -------------------------------------------------------------------------- */
/*  Generación                                                                 */
/* -------------------------------------------------------------------------- */

function baseRegion(rng: Rng, level: Level): Region {
  for (let i = 0; i < 300; i++) {
    let reg: Region;
    if (level === 1) {
      const t = rng.int(0, 2);
      if (t === 0) reg = linesRegion(Poly.monomial(rng.int(1, 2), rng.pick([1, 2])), 0, rng.int(1, 3));
      else if (t === 1) {
        const R = rng.int(1, 2);
        reg = rootsRegion(-R, R);
      }
      else reg = chordRegion(0, rng.int(2, 3));
    } else if (level === 2) {
      const t = rng.int(0, 3);
      const a = rng.int(-1, 1);
      const b = a + rng.int(2, 3);
      if (t === 0) {
        reg = linesRegion(Poly.of(rng.pick([-1, 1, 1, 2]), rng.int(-3, 3), rng.int(1, 5)), rng.int(0, 1), rng.int(2, 3));
      } else if (t === 1) {
        const R = rng.int(1, 3);
        reg = rootsRegion(-R, R);
      } else if (t === 2) {
        reg = chordRegion(a, b);
      } else {
        reg = rootsRegion(a, b);
      }
    } else {
      const t = rng.int(0, 3);
      const a = rng.int(-1, 1);
      const b = a + rng.int(2, 3);
      if (t === 0) reg = chordRegion(a, b, rng.pick([fr(2), fr(1, 2)]));
      else if (t === 1) reg = rootsRegion(-rng.int(1, 2), rng.int(1, 2), rng.pick([fr(2), fr(1, 2), fr(3)]));
      else if (t === 2) reg = capRegion(rng.int(1, 2), rng.int(3, 4));
      else reg = linesRegion(Poly.of(rng.pick([1, 2]), rng.int(-2, 1), rng.int(-2, 2), rng.int(1, 4)), rng.int(0, 1), rng.int(2, 3));
    }
    if (validRegion(reg, -9)) return reg;
  }
  return chordRegion(0, 2);
}

function roundOf(rng: Rng, level: Level): Base {
  if (level === 1) return roundBase('circulo', rng.int(1, 2), 0);
  if (level === 2) return rng.bool(0.6) ? roundBase('circulo', rng.int(1, 4), 0) : roundBase('semicirculo', rng.int(1, 4), 0);
  const A = rng.int(2, 4);
  const B = rng.pick([1, 2, 3, 4].filter((q) => q !== A));
  return rng.bool(0.25) ? roundBase('circulo', rng.int(2, 5), 0) : roundBase('elipse', A, B);
}

/** Valor c·irr en LaTeX. */
function valueTex(c: Frac, irr: ShapeInfo['irr']): string {
  if (irr === 'pi') return fmt.pi(c);
  if (irr === 'sqrt3') {
    const n = c.n === 1 ? '' : String(c.n);
    return c.d === 1 ? r`${n}\sqrt{3}` : r`\frac{${n}\sqrt{3}}{${c.d}}`;
  }
  return fmt.num(c);
}

function sectionProblem(base: Base, shape: Shape, variant: Variant, level: Level): Problem {
  const { v, a, b } = base;
  const info = SHAPES[shape];
  const S2 = base.s2;
  const K = defInt(S2, a, b);
  const c = K.mul(info.q);
  const F = S2.integ();
  const Fb = F.eval(b);
  const Fa = F.eval(a);
  const aTex = fmt.num(a);
  const bTex = fmt.num(b);
  const hasFactor = info.factorTex !== '';

  const statement = r`La base de un sólido es ${base.phrase}. Las secciones transversales perpendiculares al eje $${v}$ son ${info.phrase}. Calcula el volumen del sólido. Da el valor exacto.`;

  // Errores típicos por forma
  const traps: { answer: string; message: string }[] = [];
  const push = (k: Frac, irr: ShapeInfo['irr'], message: string): void => {
    if (k.isZero()) return;
    if (irr === info.irr && k.equals(c)) return;
    traps.push({ answer: valueExpr(k, irr), message });
  };
  switch (shape) {
    case 'cuadrado':
      if (base.s1) push(defInt(base.s1, a, b), '', r`Integraste $s$ en lugar de $s^{2}$: eso es el área de la base. El área de un cuadrado de lado $s$ es $s^{2}$.`);
      push(K.mul(fr(1, 2)), '', r`El área de un cuadrado de lado $s$ es $s^{2}$, no $\frac{s^{2}}{2}$ (esa es el área de un triángulo rectángulo con catetos $s$).`);
      break;
    case 'semicirculo':
      push(K.mul(fr(1, 4)), 'pi', r`Ese es el área de un círculo completo de diámetro $s$. La sección es solo **medio** círculo: $\frac{\pi}{8}\,s^{2}$.`);
      push(K.mul(fr(1, 2)), 'pi', r`Usaste $s$ como radio. El **diámetro** es $s$, así que el radio es $\frac{s}{2}$.`);
      break;
    case 'equilatero':
      push(K.mul(fr(1, 2)), 'sqrt3', r`Olvidaste el $\frac{1}{2}$ de «base por altura entre dos»: el área es $\frac{\sqrt{3}}{4}\,s^{2}$.`);
      push(K.mul(fr(1, 2)), '', r`La altura de un triángulo equilátero de lado $s$ no es $s$, sino $\frac{\sqrt{3}}{2}\,s$.`);
      break;
    case 'rect-cateto':
      push(K, '', r`Falta el $\frac{1}{2}$ del área del triángulo: base por altura entre dos.`);
      push(K.mul(fr(1, 4)), '', r`Con un cateto en la base, la altura mide $s$ (el otro cateto), no $\frac{s}{2}$: el área es $\frac{1}{2}\,s^{2}$.`);
      break;
    default:
      push(K.mul(fr(1, 2)), '', r`Con la hipotenusa en la base, la altura sobre ella no es $s$ sino $\frac{s}{2}$: el área es $\frac{1}{4}\,s^{2}$.`);
      push(K.mul(fr(1, 8)), '', r`Usaste $\frac{s}{2}$ también como base. La base es la hipotenusa completa $s$: $A = \frac{1}{2}\cdot s\cdot\frac{s}{2} = \frac{1}{4}\,s^{2}$.`);
      break;
  }

  const integralLine =
    r`${hasFactor ? '' : 'V = '}\int_{${aTex}}^{${bTex}} ${bodyTex(S2, v)} \,\dd ${v} = ${bracketTex(F.toLatex(v), a, b)} = ` +
    (Fa.isZero() ? '' : r`${fmt.num(Fb)} - ${fmt.paren(Fa)} = `) +
    fmt.num(K);

  const solution = [
    step(
      r`Corta el sólido con planos perpendiculares al eje $${v}$. En cada valor de $${v}$, la sección se construye sobre un segmento de la base de longitud $s$.`,
      base.sLine,
    ),
    step(
      base.limitText,
      base.limitMath,
      base.deriveLimits ? { prompt: r`¿Entre qué valores de $${v}$ está la base? Escríbelos separados por coma.`, answer: ans.set([a, b], { label: v }) } : undefined,
    ),
    step(
      r`${info.why} Expresa el área de la sección con $s$ y luego sustituye $s^{2}$.`,
      r`${info.areaTex}, \qquad s^{2} = \left( ${base.sTex} \right)^{2} = ${S2.toLatex(v)}`,
      { prompt: r`¿Cuánto vale $s^{2}$ ya desarrollado?`, answer: ans.expr(S2.toExpr(v), { form: 'expanded', vars: [v] }) },
    ),
    step(
      hasFactor
        ? r`El volumen es la integral del área, $V = \int A\,\dd ${v}$. Como $A$ es el factor de la forma por $s^{2}$, integra primero $s^{2}$ y evalúa en los límites.`
        : r`El volumen es la integral del área, $V = \int A\,\dd ${v}$, y aquí $A = s^{2}$. Integra y evalúa en los límites.`,
      integralLine,
      { prompt: r`¿Cuánto vale $\int_{${aTex}}^{${bTex}} s^{2}\,\dd ${v}$?`, answer: ans.frac(K) },
    ),
    ...(hasFactor
      ? [step(r`Multiplica por el factor de la forma y escribe el valor exacto.`, r`V = ${info.factorTex} \cdot ${fmt.paren(K)} = ${valueTex(c, info.irr)}`)]
      : []),
  ];

  return {
    variant,
    statement,
    figure: base.figure,
    answer: info.irr === '' ? ans.frac(c) : ans.exact(valueExpr(c, info.irr)),
    oracle: { kind: 'integral', f: `${info.factorExpr}*(${base.sExpr})^2`, var: v, a, b },
    traps,
    seconds: 100 + 30 * level,
    hints: [
      r`El volumen es $\int_{${aTex}}^{${bTex}} A\,\dd ${v}$, donde $A$ es el área de la sección. Primero halla la longitud $s$ del segmento de la base (${base.hintS}).`,
      r`${info.why} Escribe $A$ en términos de $s$ y después sustituye.`,
    ],
    solution,
  };
}

function curveProblem(rng: Rng, level: Level, variant: Variant, shape: Shape): Problem {
  const reg = baseRegion(rng, level);
  const v: Dir = level === 3 && rng.bool(0.35) ? 'y' : 'x';
  return sectionProblem(curveBase(reg, v), shape, variant, level);
}

function circular(rng: Rng, level: Level): Problem {
  const shapes: Shape[] = level === 1 ? ['cuadrado', 'semicirculo'] : ['cuadrado', 'semicirculo', 'equilatero', 'rect-cateto'];
  return sectionProblem(roundOf(rng, level), rng.pick(shapes), 'base-circular', level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/secciones-transversales',

  lesson: {
    intro: r`Si conoces el área $A(x)$ de cada rebanada de un sólido, su volumen es la suma de todas las rebanadas: $V = \int_a^b A(x)\,\dd x$. Cuando las secciones perpendiculares a un eje son cuadrados, semicírculos o triángulos construidos sobre un segmento $s$ de una región plana, el área $A$ se escribe con $s$, y $s$ sale de la región. Es la misma idea de los discos, pero con formas distintas al círculo.`,

    visual: {
      text: r`En la primera figura, la región azul es la base del sólido. Al cortar con un plano perpendicular al eje $x$, la sección se levanta sobre un segmento \naranja{$s$} de la base: su longitud es la curva de arriba menos la de abajo. En la segunda figura, el mismo \naranja{$s$} (aquí $s = 2$) se usa como lado o diámetro de cada forma: un \azul{cuadrado}, un \verde{semicírculo} o un \naranja{triángulo equilátero}, y cada una tiene un área distinta en términos de $s$.

El volumen se obtiene sumando áreas de rebanadas muy delgadas:

$$V = \int_a^b A(x)\,\dd x, \qquad \azul{s^{2}},\ \ \verde{\tfrac{\pi}{8}\,s^{2}},\ \ \naranja{\tfrac{\sqrt{3}}{4}\,s^{2}}$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 5],
            fns: [{ expr: '4 - x^2', color: 'azul', domain: [-2, 2] }],
            areas: [{ expr: '4 - x^2', from: -2, to: 2, color: 'azul' }],
            segments: [{ from: [1, 0], to: [1, 3], color: 'naranja', label: r`s` }],
            alt: 'Región azul bajo una parábola que abre hacia abajo, entre menos dos y dos. Un segmento vertical naranja en equis igual a uno, de altura tres, marca la longitud s sobre la que se levanta una sección.',
          }),
          caption: r`En cada $x$ la sección se levanta sobre el segmento \naranja{$s = 4 - x^{2}$} (aquí, en $x = 1$, mide $3$).`,
        },
        {
          figure: graph({
            x: [-0.5, 8.5],
            y: [-1.4, 2.6],
            axes: false,
            grid: false,
            equalAspect: true,
            areas: [
              { expr: '2', from: 0, to: 2, color: 'azul' },
              { expr: 'sqrt(1 - (x - 4)^2)', from: 3, to: 5, color: 'verde' },
              { expr: 'sqrt(3)*(1 - abs(x - 7))', from: 6, to: 8, color: 'naranja' },
            ],
            labels: [
              { x: 1, y: -0.7, text: r`s^{2}`, color: 'azul' },
              { x: 4, y: -0.7, text: r`\frac{\pi}{8}\,s^{2}`, color: 'verde' },
              { x: 7, y: -0.7, text: r`\frac{\sqrt{3}}{4}\,s^{2}`, color: 'naranja' },
            ],
            alt: 'Tres formas con la misma base de longitud dos: un cuadrado azul, un semicírculo verde y un triángulo equilátero naranja, con su área escrita debajo en términos de s.',
          }),
          caption: r`Con la misma base $s = 2$: cuadrado (área $4$), semicírculo (área $\frac{\pi}{2}$) y triángulo equilátero (área $\sqrt{3}$).`,
        },
        {
          figure: table({
            headers: [r`Sección sobre $s$`, r`Área $A$`],
            rows: [
              [r`Cuadrado de lado $s$`, r`$s^{2}$`],
              [r`Semicírculo de diámetro $s$`, r`$\frac{\pi}{8}\,s^{2}$`],
              [r`Triángulo equilátero de lado $s$`, r`$\frac{\sqrt{3}}{4}\,s^{2}$`],
              [r`Triángulo rectángulo isósceles, catetos $s$`, r`$\frac{1}{2}\,s^{2}$`],
              [r`Triángulo rectángulo isósceles, hipotenusa $s$`, r`$\frac{1}{4}\,s^{2}$`],
            ],
            alt: 'Tabla con el área de cada forma de sección en términos de s: cuadrado, semicírculo, triángulo equilátero y dos triángulos rectángulos isósceles.',
          }),
          caption: r`Todas son un factor por $s^{2}$: el factor es lo único que cambia.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un pan de caja que cortas en rebanadas muy delgadas. Si conoces el área de cada rebanada y su grosor, el volumen es la suma de todas esas rebanadas. Esa suma es una integral: la integral del área de la sección. ' +
        'En este tema las rebanadas tienen una forma conocida: cuadrados, semicírculos o triángulos. Todas se apoyan en un segmento de la región base, y llamaremos ese segmento ese. ' +
        'Si la sección es un cuadrado, su área es ese al cuadrado. Si es un semicírculo cuyo diámetro es ese, su radio es ese medios, y el área es pi entre ocho por ese al cuadrado. ' +
        'Si es un triángulo equilátero, el área es raíz de tres entre cuatro por ese al cuadrado. ' +
        'Y siempre el mismo plan: primero encuentra ese, la curva de arriba menos la de abajo. Después escribe el área de la forma. Por último, integra entre los límites de la región.',
      mnemonic: 'Halla ese, escribe el área, integra: ese al cuadrado por el factor de la forma.',
      selfTalk: '¿Cómo explicarías en voz alta por qué, en todas las formas, el área de la sección es un número fijo multiplicado por ese al cuadrado?',
    },

    reading: {
      text: r`**Definición.** Sea $S$ un sólido que se extiende entre $x = a$ y $x = b$. Si el área de la sección que produce un plano perpendicular al eje $x$ en el punto $x$ es $A(x)$, y $A$ es continua en $[a, b]$, el volumen de $S$ es

$$V = \int_a^b A(x)\,\dd x .$$

Los discos y las arandelas son el caso en que las secciones son círculos o anillos. Si los planos son perpendiculares al eje $y$, se integra respecto a $y$: $V = \int_c^d A(y)\,\dd y$.

**Procedimiento.**

1. Dibuja la base y un segmento perpendicular al eje de integración. Su longitud $s$ es la de la curva superior menos la inferior (o derecha menos izquierda).
2. Halla los límites de la región.
3. Escribe $A$ en términos de $s$, según la forma de la sección:
   - cuadrado de lado $s$: $A = s^{2}$;
   - semicírculo de diámetro $s$: $A = \frac{\pi}{8}\,s^{2}$;
   - triángulo equilátero de lado $s$: $A = \frac{\sqrt{3}}{4}\,s^{2}$;
   - triángulo rectángulo isósceles con catetos $s$: $A = \frac{1}{2}\,s^{2}$; con hipotenusa $s$: $A = \frac{1}{4}\,s^{2}$.
4. Sustituye $s$, desarrolla e integra entre los límites.

**Notas.**

- En una base circular $x^{2} + y^{2} = R^{2}$, el segmento que cruza la base mide $s = 2\sqrt{R^{2} - x^{2}}$ (de $y = -\sqrt{R^{2}-x^{2}}$ a $y = \sqrt{R^{2}-x^{2}}$); en un semicírculo, $s = \sqrt{R^{2} - x^{2}}$.
- Como $A$ es un múltiplo de $s^{2}$, basta calcular $\int s^{2}\,\dd x$ y multiplicar por el factor de la forma.`,
      terms: [
        { term: 'Sección transversal', def: r`Figura que resulta de cortar el sólido con un plano perpendicular a un eje.` },
        { term: 'Área de sección', def: r`Función $A(x)$ que da el área de la sección en cada posición $x$; el volumen es $\int A(x)\,\dd x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para desplazar la rebanada a lo largo de la base $y = 4 - x^{2}$. Anota cuánto mide $s$ en $a = -1.5$, $a = 0$ y $a = 1.5$. **Predice** antes de cada movimiento: ¿dónde es más grande el área de la sección? Compara las tres lecturas de área: ¿cuántas veces cabe el triángulo equilátero en el cuadrado con el mismo $s$ (cociente de áreas)? ¿Esa razón cambia al mover $a$? Descubre que todas las áreas son un factor fijo por $s^{2}$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -1.5, max: 1.5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-3, 3],
          y: [-1, 5],
          fns: [{ expr: '4 - x^2', color: 'azul', domain: [-2, 2] }],
          areas: [{ expr: '4 - x^2', from: -2, to: 2, color: 'azul' }],
          segments: [{ from: ['a', 0], to: ['a', '4 - a^2'], color: 'naranja', label: r`s` }],
          alt: 'Región azul bajo la parábola y igual cuatro menos equis al cuadrado, con un segmento vertical naranja de posición ajustable que marca la longitud s.',
        }),
        readouts: [
          { label: r`Longitud $s = 4 - a^{2}$`, expr: '4 - a^2', decimals: 2 },
          { label: r`Área del cuadrado $s^{2}$`, expr: '(4 - a^2)^2', decimals: 2 },
          { label: r`Área del semicírculo $\frac{\pi}{8}s^{2}$`, expr: 'pi/8*(4 - a^2)^2', decimals: 2 },
          { label: r`Área del triángulo equilátero $\frac{\sqrt{3}}{4}s^{2}$`, expr: 'sqrt(3)/4*(4 - a^2)^2', decimals: 2 },
        ],
        prompt: r`Mueve el segmento \naranja{$s$} y mira cómo las tres áreas crecen y se achican juntas: siempre son un factor fijo por $s^{2}$.`,
      },
    },

    formulas: [
      r`V = \int_a^b A(x)\,\dd x`,
      r`\text{Cuadrado: } A = s^{2} \qquad \text{Semicírculo: } A = \frac{\pi}{8}\,s^{2}`,
      r`\text{Equilátero: } A = \frac{\sqrt{3}}{4}\,s^{2}`,
      r`\text{Círculo } x^{2} + y^{2} = R^{2}: \; s = 2\sqrt{R^{2} - x^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`Secciones cuadradas sobre $s = 4 - x^{2}$: $V = \int_{-2}^{2} \left( 4 - x^{2} \right) \dd x$`,
        right: r`$V = \int_{-2}^{2} \left( 4 - x^{2} \right)^{2} \dd x$`,
        why: r`Eso es el área de la **base**, no el volumen. El área de la sección cuadrada es $s^{2}$, y hay que integrar $s^{2}$.`,
      },
      {
        wrong: r`Semicírculo de diámetro $s$: $A = \frac{\pi}{2}\,s^{2}$`,
        right: r`$A = \frac{1}{2}\,\pi \left( \frac{s}{2} \right)^{2} = \frac{\pi}{8}\,s^{2}$`,
        why: r`El dato es el **diámetro**, no el radio: el radio es $\frac{s}{2}$. Además es medio círculo, así que se multiplica por $\frac{1}{2}$.`,
      },
      {
        wrong: r`Base circular $x^{2} + y^{2} = 9$: $s = \sqrt{9 - x^{2}}$`,
        right: r`$s = 2\sqrt{9 - x^{2}}$`,
        why: r`El segmento que cruza el círculo va de $y = -\sqrt{9-x^{2}}$ a $y = \sqrt{9-x^{2}}$: mide el **doble**. Solo en un semicírculo $s = \sqrt{9 - x^{2}}$.`,
      },
    ],

    realWorld: r`Es la idea detrás de calcular el volumen de tierra en una excavación, de una presa o de un órgano en una tomografía: se suma el área de cada corte multiplicada por su grosor.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'semicirculos':
        return curveProblem(rng, level, 'semicirculos', 'semicirculo');
      case 'triangulos':
        return curveProblem(rng, level, 'triangulos', rng.pick<Shape>(['equilatero', 'rect-cateto', 'rect-hipotenusa']));
      case 'base-circular':
        return circular(rng, level);
      default:
        return curveProblem(rng, level, 'cuadrados', 'cuadrado');
    }
  },
});
