/**
 * Aplicaciones de las integrales dobles: volumen, masa, centro de masa y valor promedio.
 */
import { defineTopic, r, ans, step, fmt, graph, space, ex, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  factorTex, iterate, mono, nice, P, polyTex, regionFigure, regionOracle, regionTex, shape, sumEx, sumTex, term,
  type Shape, type Term,
} from './_integrales-multiples-a';

const VARIANTS = ['volumen', 'masa', 'centro-masa', 'valor-promedio'] as const;
type Variant = (typeof VARIANTS)[number];

interface Reg {
  g: Shape;
  /** Descripción para el enunciado. */
  desc: string;
  area: Frac;
}

const one: Term[] = [term(1, 0, 0)];

function withArea(g: Shape, desc: string): Reg {
  return { g, desc, area: iterate(one, g).value };
}

function rectangle(a: number, b: number): Reg {
  return withArea(shape('x', 0, a, P(0), Poly.constant(b), []), r`el rectángulo $[0, ${a}] \times [0, ${b}]$`);
}
function triangle(a: number, b: number): Reg {
  const hyp = Poly.constant(b).sub(mono(Frac.of(b, a), 1));
  return withArea(shape('x', 0, a, P(0), hyp, []), r`el triángulo de vértices $(0, 0)$, $(${a}, 0)$ y $(0, ${b})$`);
}
function underParabola(a: number): Reg {
  return withArea(shape('x', 0, a, P(0), mono(1, 2), []), r`la región acotada por $y = x^{2}$, $y = 0$ y $x = ${a}$`);
}
function lineParabola(k: number): Reg {
  return withArea(shape('x', 0, k, mono(1, 2), mono(k, 1), []), r`la región acotada por $y = x^{2}$ y $y = ${fmt.coef(k, 'x')}$`);
}

/** «de» seguido de la región, con la contracción «del». */
const deLa = (desc: string) => (desc.startsWith('el ') ? `del ${desc.slice(3)}` : `de ${desc}`);

function pickRegion(rng: Rng, level: Level): Reg {
  if (level === 1) return rectangle(rng.int(1, 6), rng.int(1, 4));
  if (level === 2) return rng.bool(0.75) ? triangle(rng.int(1, 4), rng.int(1, 4)) : rectangle(rng.int(2, 5), rng.int(2, 4));
  return rng.pick([underParabola(rng.int(1, 2)), lineParabola(rng.int(1, 3)), triangle(rng.int(2, 6), rng.int(2, 6))]);
}

/** Resolución de una integral doble en dos pasos: interior y exterior. */
function intSteps(name: string, f: Term[], g: Shape, askInner: boolean) {
  const res = iterate(f, g);
  const inner = step(
    r`Calcula $${name}$: integra primero respecto a $y$ (con $x$ constante) y evalúa los límites.`,
    r`${name} = ${regionTex(f, g)} = \int_{${fmt.num(g.a)}}^{${fmt.num(g.b)}} \left(${res.inner.toLatex('x')}\right)dx`,
    askInner ? { prompt: r`¿Cuánto vale la integral interior para $${name}$ (en función de $x$)?`, answer: ans.expr(res.inner.toExpr('x'), { vars: ['x'] }) } : undefined,
  );
  const outer = step(
    r`Integra respecto a $x$ y evalúa.`,
    r`${name} = \left[${res.G.toLatex('x')}\right]_{${fmt.num(g.a)}}^{${fmt.num(g.b)}} = ${fmt.num(res.value)}`,
  );
  return { res, steps: [inner, outer] };
}

const withX = (f: Term[]): Term[] => f.map((t) => ({ ...t, i: t.i + 1 }));
const withY = (f: Term[]): Term[] => f.map((t) => ({ ...t, j: t.j + 1 }));

function density(rng: Rng, level: Level): Term[] {
  const k = rng.int(1, 6);
  if (level === 1) return rng.pick([[term(k, 1, 0)], [term(k, 0, 1)], [term(k, 1, 1)], [term(k, 1, 0), term(rng.int(1, 5), 0, 0)]]);
  if (level === 2) return rng.pick([[term(k, 1, 0)], [term(k, 0, 1)], [term(k, 1, 0), term(k, 0, 1)], [term(k, 1, 1)], [term(k, 0, 0), term(rng.int(1, 4), 1, 0)]]);
  return rng.pick([[term(k, 1, 0)], [term(k, 0, 1)], [term(k, 1, 1)], [term(k, 2, 0)], [term(k, 1, 0), term(rng.int(1, 4), 0, 1)]]);
}

/* -------------------------------------------------------------------------- */
/*  Volumen                                                                    */
/* -------------------------------------------------------------------------- */

function volumen(rng: Rng, level: Level): Problem {
  let reg = rectangle(2, 1);
  let f: Term[] = [term(5, 0, 0), term(-1, 1, 0)];
  let statement = '';
  for (let i = 0; i < 100; i++) {
    const kind =
      level === 1 ? 'plano' : level === 2 ? rng.pick(['tetraedro', 'tetraedro', 'paraboloide']) : rng.pick(['bajo-curva', 'tetraedro-ecuacion', 'bajo-curva']);
    if (kind === 'plano') {
      const a = rng.int(1, 4);
      const b = rng.int(1, 4);
      const p = rng.int(1, 3);
      const q = rng.int(0, 2);
      const c = p * a + q * b + rng.int(0, 4);
      reg = rectangle(a, b);
      f = [term(c, 0, 0), term(-p, 1, 0), ...(q ? [term(-q, 0, 1)] : [])];
      statement = r`Halla el volumen del sólido que está debajo del plano $z = ${sumTex(f)}$ y arriba ${deLa(reg.desc)}.`;
    } else if (kind === 'paraboloide') {
      const a = rng.int(1, 3);
      const b = rng.int(1, 3);
      const k = rng.int(0, 4);
      reg = rectangle(a, b);
      f = [term(1, 2, 0), term(1, 0, 2), ...(k ? [term(k, 0, 0)] : [])];
      statement = r`Halla el volumen del sólido que está debajo de la superficie $z = ${sumTex(f)}$ y arriba ${deLa(reg.desc)}.`;
    } else if (kind === 'bajo-curva') {
      reg = rng.bool() ? lineParabola(rng.int(1, 3)) : underParabola(rng.int(1, 2));
      f = rng.pick([
        [term(rng.int(1, 6), 1, 0)],
        [term(rng.int(1, 6), 0, 1)],
        [term(rng.int(1, 4), 1, 0), term(rng.int(1, 4), 0, 1)],
        [term(rng.int(1, 6), 1, 1)],
        [term(rng.int(10, 14), 0, 0), term(-1, 0, 1)],
      ]);
      statement = r`Halla el volumen del sólido que está debajo de la superficie $z = ${sumTex(f)}$ y arriba ${deLa(reg.desc)}, en el plano $xy$.`;
    } else {
      const a = rng.int(1, 6);
      const b = rng.int(1, 6);
      const c = rng.int(1, 6);
      reg = triangle(a, b);
      f = [term(c, 0, 0), term(Frac.of(-c, a), 1, 0), term(Frac.of(-c, b), 0, 1)];
      const d = a * b * c;
      const plane = fmt.terms([[b * c, 'x'], [a * c, 'y'], [a * b, 'z']]);
      statement =
        kind === 'tetraedro'
          ? r`Halla el volumen del tetraedro acotado por los planos coordenados y el plano $z = ${sumTex(f)}$.`
          : r`Halla el volumen del tetraedro acotado por los planos $x = 0$, $y = 0$, $z = 0$ y $${plane} = ${d}$.`;
    }
    if (nice(iterate(f, reg.g).value, 60, 2000)) break;
  }
  const { res, steps } = intSteps('V', f, reg.g, true);
  const V = res.value;
  const areaOnly = reg.area;
  return {
    variant: 'volumen',
    statement: `${statement} Escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(V.n, V.d),
    oracle: regionOracle(sumEx(f), reg.g),
    traps: areaOnly.equals(V) ? [] : [{ answer: ex.frac(areaOnly.n, areaOnly.d), message: r`Ese es el área de la base, $\iint_D 1\,dA$. El volumen integra la altura: $\iint_D z\,dA$.` }],
    seconds: level === 1 ? 110 : level === 2 ? 180 : 230,
    hints: [
      r`El volumen bajo $z = f(x,y) \ge 0$ sobre $D$ es $V = \iint_D f\,dA$.`,
      r`Dibuja la base $D$ en el plano $xy$ para sacar los límites (si la base no se da, es donde $z = 0$ corta a los planos coordenados).`,
    ],
    solution: [
      step(
        r`La altura del sólido es $z = ${sumTex(f)}$ y la base $D$ se describe con $0 \le x \le ${fmt.num(reg.g.b)}$, $${polyTex(reg.g.lo, 'x')} \le y \le ${polyTex(reg.g.hi, 'x')}$.`,
        r`V = \iint_D \left(${sumTex(f)}\right)dA`,
        undefined,
        regionFigure(reg.g, 'Base del sólido en el plano equis ye, sombreada de azul.'),
      ),
      ...steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Masa                                                                       */
/* -------------------------------------------------------------------------- */

function masa(rng: Rng, level: Level): Problem {
  let reg = rectangle(2, 1);
  let rho: Term[] = [term(3, 1, 0)];
  for (let i = 0; i < 100; i++) {
    reg = pickRegion(rng, level);
    rho = density(rng, level);
    if (nice(iterate(rho, reg.g).value, 60, 2000)) break;
  }
  const { res, steps } = intSteps('m', rho, reg.g, true);
  const m = res.value;
  return {
    variant: 'masa',
    statement: r`Una lámina ocupa ${reg.desc} (medidas en metros). Su densidad es $\rho(x,y) = ${sumTex(rho)}\ \text{kg/m}^2$. Calcula su masa en kilogramos, como entero o fracción simplificada.`,
    answer: ans.frac(m.n, m.d, { unit: 'kg' }),
    oracle: regionOracle(sumEx(rho), reg.g),
    seconds: level === 1 ? 100 : level === 2 ? 160 : 220,
    hints: [
      r`La masa es la integral de la densidad: $m = \iint_D \rho(x,y)\,dA$.`,
      r`Plantea los límites con un dibujo de la lámina; integra primero en $y$.`,
    ],
    solution: [
      step(
        r`La densidad cambia de punto a punto, así que se suma integrando. La lámina es $0 \le x \le ${fmt.num(reg.g.b)}$, $${polyTex(reg.g.lo, 'x')} \le y \le ${polyTex(reg.g.hi, 'x')}$.`,
        r`m = \iint_D ${factorTex(rho)}\,dA`,
        undefined,
        regionFigure(reg.g, 'Lámina sombreada de azul en el plano equis ye.'),
      ),
      ...steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Centro de masa                                                             */
/* -------------------------------------------------------------------------- */

function centroMasa(rng: Rng, level: Level): Problem {
  let reg = rectangle(3, 2);
  let rho: Term[] = [term(1, 1, 0)];
  let m = Frac.of(1);
  let xb = Frac.of(2);
  let yb = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    reg = pickRegion(rng, level);
    const uniform = level === 2 ? rng.bool(0.2) : false;
    rho = uniform ? [term(rng.int(2, 9), 0, 0)] : density(rng, level);
    m = iterate(rho, reg.g).value;
    if (m.isZero()) continue;
    xb = iterate(withX(rho), reg.g).value.div(m);
    yb = iterate(withY(rho), reg.g).value.div(m);
    if (xb.d <= 60 && yb.d <= 60 && m.d <= 60 && Math.abs(m.n) <= 3000) break;
  }
  const rEx = sumEx(rho);
  const M = iterate(rho, reg.g);
  const My = iterate(withX(rho), reg.g);
  const Mx = iterate(withY(rho), reg.g);
  const oracleX = regionOracle(`x*(${rEx})/(${m.toExpr()})`, reg.g);
  const oracleY = regionOracle(`y*(${rEx})/(${m.toExpr()})`, reg.g);
  const integralStep = (name: string, f: Term[], v: Frac, ask: boolean, text: string) =>
    step(text, r`${name} = ${regionTex(f, reg.g)} = ${fmt.num(v)}`, ask ? { prompt: r`¿Cuánto vale $${name}$?`, answer: ans.frac(v.n, v.d) } : undefined);
  const solution = [
    integralStep('m', rho, M.value, true, r`Calcula la masa integrando la densidad sobre la lámina.`),
    integralStep('M_y', withX(rho), My.value, true, r`Momento respecto al eje $y$: la densidad por la distancia $x$ a ese eje.`),
    integralStep('M_x', withY(rho), Mx.value, false, r`Momento respecto al eje $x$: la densidad por la distancia $y$ a ese eje.`),
    step(
      r`El centro de masa es momento entre masa.`,
      r`\bar{x} = \frac{M_y}{m} = ${fmt.num(xb)}, \qquad \bar{y} = \frac{M_x}{m} = ${fmt.num(yb)}`,
      undefined,
      regionFigure(reg.g, 'Lámina sombreada de azul en el plano equis ye.'),
    ),
  ];
  const statementBase = r`Una lámina ocupa ${reg.desc} y tiene densidad $\rho(x,y) = ${sumTex(rho)}$.`;
  const hints = [
    r`$\bar{x} = \frac{1}{m}\iint_D x\,\rho\,dA$ y $\bar{y} = \frac{1}{m}\iint_D y\,\rho\,dA$, con $m = \iint_D \rho\,dA$.`,
    r`Cuidado con el cruce: $M_y$ (respecto al eje $y$) lleva $x$, y $M_x$ lleva $y$.`,
  ];
  if (level === 1) {
    const wantX = rng.bool();
    const v = wantX ? xb : yb;
    const other = wantX ? yb : xb;
    const mom = wantX ? My : Mx;
    const momF = wantX ? withX(rho) : withY(rho);
    const name = wantX ? 'M_y' : 'M_x';
    const coord = wantX ? r`\bar{x}` : r`\bar{y}`;
    return {
      variant: 'centro-masa',
      statement: r`${statementBase} Calcula la coordenada $${coord}$ de su centro de masa, como entero o fracción simplificada.`,
      answer: ans.frac(v.n, v.d),
      oracle: wantX ? oracleX : oracleY,
      traps: [
        ...(other.equals(v) ? [] : [{ answer: ex.frac(other.n, other.d), message: r`Calculaste la otra coordenada: $${coord}$ usa $${wantX ? 'x' : 'y'}\,\rho$ dentro de la integral.` }]),
        ...(mom.value.equals(v) || mom.value.equals(other) ? [] : [{ answer: ex.frac(mom.value.n, mom.value.d), message: r`Ese es el momento. Falta dividirlo entre la masa.` }]),
      ],
      seconds: 150,
      hints,
      solution: [
        integralStep('m', rho, M.value, true, r`Calcula la masa integrando la densidad sobre la lámina.`),
        integralStep(name, momF, mom.value, true, r`Calcula el momento: la densidad multiplicada por la coordenada $${wantX ? 'x' : 'y'}$.`),
        step(r`Divide el momento entre la masa.`, r`${coord} = \frac{${name}}{m} = ${fmt.num(v)}`),
      ],
    };
  }
  return {
    variant: 'centro-masa',
    statement: r`${statementBase} Calcula su centro de masa $(\bar{x}, \bar{y})$ con enteros o fracciones simplificadas.`,
    answer: ans.tuple([xb, yb]),
    traps: xb.equals(yb) ? [] : [{ answer: [ex.frac(yb.n, yb.d), ex.frac(xb.n, xb.d)], message: r`Intercambiaste las coordenadas: $\bar{x} = M_y/m$ y $\bar{y} = M_x/m$.` }],
    seconds: 240,
    hints,
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Valor promedio                                                             */
/* -------------------------------------------------------------------------- */

function promedio(rng: Rng, level: Level): Problem {
  let reg = rectangle(2, 2);
  let f: Term[] = [term(1, 1, 1)];
  let avg = Frac.of(1);
  for (let i = 0; i < 100; i++) {
    reg = pickRegion(rng, level);
    f =
      level === 1
        ? rng.pick([[term(rng.int(2, 8), 1, 1)], [term(rng.int(2, 6), 1, 0), term(rng.int(2, 6), 0, 1)], [term(3, 2, 0), term(rng.int(1, 9), 0, 0)], [term(rng.int(2, 9), 0, 1), term(rng.int(1, 9), 0, 0)]])
        : density(rng, level);
    avg = iterate(f, reg.g).value.div(reg.area);
    if (nice(avg, 40, 1000)) break;
  }
  const I = iterate(f, reg.g);
  const A = reg.area;
  const temp = rng.bool();
  return {
    variant: 'valor-promedio',
    statement: temp
      ? r`La temperatura en ${reg.desc} es $T(x,y) = ${sumTex(f)}$ grados. Calcula la temperatura promedio, como entero o fracción simplificada.`
      : r`Calcula el valor promedio de $f(x,y) = ${sumTex(f)}$ sobre ${reg.desc}. Escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(avg.n, avg.d),
    oracle: regionOracle(`(${sumEx(f)})/(${A.toExpr()})`, reg.g),
    traps: I.value.equals(avg) ? [] : [{ answer: ex.frac(I.value.n, I.value.d), message: r`Calculaste la integral, pero falta dividirla entre el área de la región.` }],
    seconds: level === 1 ? 110 : level === 2 ? 170 : 220,
    hints: [
      r`Valor promedio: $\displaystyle \frac{1}{A(D)}\iint_D f\,dA$.`,
      r`Calcula primero el área de la región (para rectángulos y triángulos usa geometría).`,
    ],
    solution: [
      step(
        r`Calcula el área de la región.`,
        r`A(D) = \iint_D 1\,dA = ${fmt.num(A)}`,
        { prompt: r`¿Cuánto vale el área de $D$, la región sobre la que se promedia?`, answer: ans.frac(A.n, A.d) },
        regionFigure(reg.g, 'Región sombreada de azul en el plano equis ye.'),
      ),
      step(r`Integra la función sobre la región, primero en $y$ y luego en $x$.`, r`\iint_D ${temp ? 'T' : 'f'}\,dA = ${regionTex(f, reg.g)} = ${fmt.num(I.value)}`, {
        prompt: r`¿Cuánto vale la integral doble?`,
        answer: ans.frac(I.value.n, I.value.d),
      }),
      step(r`Divide la integral entre el área.`, r`\text{promedio} = \frac{1}{A(D)}\iint_D ${temp ? 'T' : 'f'}\,dA = ${fmt.num(avg)}`),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/aplicaciones-dobles',
  lesson: {
    intro: r`La misma integral doble sirve para muchas cosas según lo que pongas dentro. Con la altura obtienes un volumen; con la densidad, una masa; con la densidad por la distancia a un eje, un momento; y dividiendo entre el área, un promedio. La técnica de cálculo es siempre la misma.`,
    visual: {
      text: r`En la primera figura, la densidad crece hacia la derecha: la lámina **azul** pesa más del lado derecho, y por eso el punto de equilibrio $\rojo{(\bar{x}, \bar{y})}$ se corre hacia allá. El centro geométrico, en **gris**, sería el equilibrio si la lámina fuera uniforme. En la segunda, la altura $z$ sobre la base convierte la integral en un **volumen**.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 3.5],
            y: [-0.5, 2.5],
            areas: [
              { expr: '2', from: 0, to: 3, color: 'azul' },
              { expr: '2', from: 1, to: 3, color: 'azul' },
              { expr: '2', from: 2, to: 3, color: 'azul' },
            ],
            segments: [
              { from: [0, 2], to: [3, 2], color: 'azul' },
              { from: [3, 0], to: [3, 2], color: 'azul' },
            ],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`(2, 1)` },
              { x: 1.5, y: 1, color: 'gris' },
            ],
            alt: 'Lámina rectangular azul más oscura hacia la derecha; el centro de masa rojo está a la derecha del centro geométrico gris.',
          }),
          caption: r`Con $\rho = kx$ en $[0,3] \times [0,2]$, el centro de masa rojo es $(2, 1)$.`,
        },
        {
          figure: space({
            x: [0, 2],
            y: [0, 2],
            z: [0, 4],
            surfaces: [{ expr: '4 - x - y', color: 'naranja' }],
            alt: 'Un plano inclinado naranja sobre una base cuadrada, que encierra un sólido entre la base y el plano.',
          }),
          caption: r`El volumen bajo $\naranja{z = 4 - x - y}$ es $\iint_D z\,dA$.`,
        },
      ],
    },
    auditory: {
      script: 'Piensa en una bandeja de comida. Si quieres saber cuánto cabe encima, sumas la altura en cada puntito de la base: eso es el volumen. Si la bandeja está hecha de un material más pesado en un lado, sumas la densidad en cada puntito: eso es la masa. Ahora imagina que quieres sostenerla con un solo dedo. El punto de equilibrio se llama centro de masa y se acerca al lado pesado. Para hallarlo, a cada pedacito lo multiplicas por su distancia a un eje, sumas todo y divides entre la masa. Y el promedio es todavía más sencillo: sumas los valores y divides entre el área. En todos los casos la herramienta es la misma integral doble; solo cambia lo que pones adentro.',
      mnemonic: 'La misma integral, distinto relleno.',
      selfTalk: '¿Qué le pasa al centro de masa cuando un lado de la lámina es más denso que el otro?',
    },
    reading: {
      text: r`Sea $D$ una región del plano.

**Volumen.** Si $f \ge 0$, el sólido bajo $z = f(x,y)$ sobre $D$ tiene volumen $V = \iint_D f\,dA$.

**Masa.** Una lámina con densidad $\rho(x,y)$ tiene masa $m = \iint_D \rho\,dA$.

**Momentos y centro de masa.** $M_y = \iint_D x\,\rho\,dA$ (respecto al eje $y$), $M_x = \iint_D y\,\rho\,dA$ (respecto al eje $x$) y
$$\bar{x} = \frac{M_y}{m}, \qquad \bar{y} = \frac{M_x}{m}$$

**Valor promedio.** $f_{\text{prom}} = \dfrac{1}{A(D)}\iint_D f\,dA$, donde $A(D) = \iint_D 1\,dA$.

**Procedimiento.**
1. Dibuja $D$ y plantea sus límites.
2. Decide qué integrando corresponde a la cantidad pedida.
3. Integra en el orden más cómodo.
4. Divide entre la masa o el área si hace falta.

**Notas.** Si $\rho$ es constante, el centro de masa coincide con el centroide y no depende de $\rho$. Un eje de simetría de la región y de la densidad contiene al centro de masa.`,
      terms: [
        { term: 'Momento', def: r`Integral de la densidad multiplicada por la distancia con signo a un eje.` },
        { term: 'Centro de masa', def: r`Punto $(\bar{x}, \bar{y})$ donde la lámina se equilibra.` },
      ],
    },
    kinesthetic: {
      activity: r`Recorta un triángulo de cartón y equilíbralo sobre la punta de un lápiz; marca el punto. Calcula su centroide con integrales y compara. Luego pega unas monedas cerca de un vértice, predice hacia dónde se moverá el punto de equilibrio y compruébalo. En la exploración, cambia cuánto aumenta la densidad y observa el centro de masa.`,
      explore: {
        params: [{ name: 'k', min: 0, max: 5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-0.5, 3.5],
          y: [-0.5, 2.5],
          areas: [{ expr: '2', from: 0, to: 3, color: 'azul' }],
          points: [
            { x: '(9/2 + 9k)/(3 + 9k/2)', y: 1, color: 'rojo' },
            { x: 1.5, y: 1, color: 'gris' },
          ],
          alt: 'Lámina rectangular azul con su centro geométrico gris y su centro de masa rojo, que se mueve a la derecha al aumentar la densidad.',
        }),
        readouts: [
          { label: r`$\bar{x}$ con $\rho = 1 + kx$`, expr: '(9/2 + 9k)/(3 + 9k/2)', decimals: 3 },
          { label: r`Masa`, expr: '6 + 9k', decimals: 1 },
        ],
        prompt: r`¿Dónde está el punto rojo con $k = 0$? ¿Puede llegar a pasar de $x = 2$ al aumentar $k$?`,
      },
    },
    formulas: [
      r`V = \iint_D f\,dA`,
      r`m = \iint_D \rho\,dA`,
      r`\bar{x} = \frac{1}{m}\iint_D x\,\rho\,dA, \quad \bar{y} = \frac{1}{m}\iint_D y\,\rho\,dA`,
      r`f_{\text{prom}} = \frac{1}{A(D)}\iint_D f\,dA`,
    ],
    mistakes: [
      { wrong: r`$\bar{x} = M_x/m$`, right: r`$\bar{x} = M_y/m$`, why: r`$M_y$ es el momento respecto al eje $y$, y la distancia a ese eje es $x$.` },
      { wrong: r`Promedio $= \iint_D f\,dA$`, right: r`Promedio $= \dfrac{1}{A(D)}\iint_D f\,dA$`, why: r`Sin dividir entre el área obtienes un total, no un promedio.` },
    ],
    realWorld: r`Se usan para calcular el peso de una placa de grosor desigual, dónde apoyar una pieza para que no se ladee o la temperatura media de una superficie.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'masa') return masa(rng, level);
    if (v === 'centro-masa') return centroMasa(rng, level);
    if (v === 'valor-promedio') return promedio(rng, level);
    return volumen(rng, level);
  },
});
