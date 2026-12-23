/**
 * Integrales de línea de funciones escalares (respecto a la longitud de arco).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, table, Frac, Poly, simplifySqrt } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { clean, compose, defInt, exP, m, rc, subst, texP, valEx, valTex, vtex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['segmento', 'arco-circulo', 'helice', 'parabola'] as const;
type Variant = (typeof VARIANTS)[number];

/** Respuesta k·√rad·π^pi. */
const value = (k: Frac, rad = 1, pi = 0) => (rad === 1 && pi === 0 ? ans.frac(k) : ans.exact(valEx(k, rad, pi)));

/* -------------------------------------------------------------------------- */
/*  Segmento de recta                                                          */
/* -------------------------------------------------------------------------- */

function segmento(rng: Rng, level: Level): Problem {
  const three = level === 3;
  let f: MP = [];
  let a = [0, 0, 0];
  let d = [3, 4, 0];
  let comps: Poly[] = [];
  let g = Poly.constant(0);
  let I = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      const [u, v] = rng.pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
      d = [u * rng.sign(), v * rng.sign(), 0];
      f = clean([m(rc(rng, 4), 1), m(rc(rng, 4), 0, 1), m(rng.int(0, 3))]);
    } else if (level === 2) {
      d = [rng.intNZ(-4, 4), rng.intNZ(-4, 4), 0];
      f = rng.pick([
        clean([m(rc(rng, 4), 1), m(rc(rng, 4), 0, 1)]),
        clean([m(rc(rng, 3), 1, 1)]),
        clean([m(rc(rng, 3), 2), m(rc(rng, 4), 0, 1)]),
      ]);
    } else {
      const q = rng.pick([[1, 2, 2], [2, 1, 2], [2, 3, 6], [1, 1, 1], [1, 2, 1]]);
      d = q.map((n) => n * rng.sign());
      f = rng.pick([
        clean([m(rc(rng, 3), 1, 1), m(rc(rng, 3), 0, 0, 1)]),
        clean([m(rc(rng, 3), 2), m(rc(rng, 3), 0, 1, 1)]),
        clean([m(rc(rng, 3), 1), m(rc(rng, 3), 0, 0, 2)]),
      ]);
    }
    a = [rng.int(-3, 3), rng.int(-3, 3), three ? rng.int(-2, 2) : 0];
    comps = a.map((v, k) => Poly.of(d[k], v));
    g = compose(f, comps);
    I = defInt(g, 0, 1);
    if (!I.isZero() && I.d <= 6 && g.degree >= 1 && Math.abs(I.n) <= 200) break;
  }
  const n = d.reduce((s, v) => s + v * v, 0);
  const root = simplifySqrt(n);
  const K = I.mul(root.coef);
  const b = a.map((v, k) => v + d[k]);
  const dim = three ? 3 : 2;
  const pt = (p: number[]) => `(${p.slice(0, dim).join(', ')})`;
  const names = three ? 'f(x, y, z)' : 'f(x, y)';
  const xyz = comps.slice(0, dim).map((p) => p.toLatex('t'));
  const oracleF = `(${subst(exP(f), { x: comps[0].toExpr('t'), y: comps[1].toExpr('t'), z: comps[2].toExpr('t') })})*sqrt(${n})`;
  return {
    variant: 'segmento',
    statement: r`Calcula $\displaystyle\int_C f \dd s$, donde $${names} = ${texP(f)}$ y $C$ es el segmento de recta de $${pt(a)}$ a $${pt(b)}$. Da el valor exacto.`,
    answer: value(K, root.radicand),
    oracle: { kind: 'integral', f: oracleF, var: 't', a: 0, b: 1 },
    solution: [
      step(r`Parametriza el segmento como punto inicial más $t$ veces el desplazamiento, con $0 \le t \le 1$.`, r`\mathbf{r}(t) = ${vtex(xyz)}`),
      step(
        r`El elemento de arco es $\dd s = \|\mathbf{r}'(t)\| \dd t$. Aquí la rapidez es constante: es la longitud del segmento.`,
        r`\dd s = \sqrt{${d.slice(0, dim).map((v) => `${fmt.paren(v)}^2`).join(' + ')}} \dd t = ${fmt.sqrt(n)} \dd t`,
        { prompt: r`¿Cuánto vale $\|\mathbf{r}'(t)\|^2$?`, answer: ans.num(n) },
      ),
      step(r`Sustituye la parametrización en $f$ para obtener el integrando en $t$.`, r`\int_C f \dd s = ${fmt.sqrt(n)} \int_0^1 \left(${g.toLatex('t')}\right) \dd t`),
      step(r`Integra entre 0 y 1.`, r`\int_0^1 \left(${g.toLatex('t')}\right) \dd t = ${I.toLatex()}`, { prompt: r`¿Cuánto vale la integral en $t$, sin el factor de longitud?`, answer: ans.frac(I) }),
      step(r`Multiplica por el factor de longitud.`, r`\int_C f \dd s = ${valTex(K, root.radicand)}`),
    ],
    hints: [
      r`Escribe $\mathbf{r}(t)$ con $0 \le t \le 1$ y calcula $\|\mathbf{r}'(t)\|$.`,
      'No olvides el factor de longitud: integrar respecto a la longitud de arco no es lo mismo que integrar respecto al parámetro.',
    ],
    seconds: level === 3 ? 150 : 120,
    traps:
      root.radicand !== 1 || root.coef !== 1
        ? [{ answer: I.toExpr(), message: r`Falta el factor $\|\mathbf{r}'(t)\|$: $\dd s$ no es lo mismo que $\dd t$.` }]
        : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*  Arcos de circunferencia                                                    */
/* -------------------------------------------------------------------------- */

interface Arc {
  /** Integrando (sin el coeficiente c). */
  f: MP;
  from: string;
  to: string;
  where: string;
  /** Exponente de R en el resultado (incluye el R de ds). */
  pow: number;
  base: Frac;
  pi: number;
  /** Integrando trigonométrico sin R, en LaTeX, y la identidad o sustitución que lo resuelve. */
  trig: string;
  how: string;
}

const ARCS: Record<Level, Arc[]> = {
  1: [
    { f: [m(1, 0, 1)], from: '0', to: 'pi', where: 'la mitad superior', pow: 2, base: Frac.of(2), pi: 0, trig: r`\sen t`, how: r`La antiderivada de $\sen t$ es $-\cos t$.` },
    { f: [m(1, 1)], from: '-pi/2', to: 'pi/2', where: 'la mitad derecha', pow: 2, base: Frac.of(2), pi: 0, trig: r`\cos t`, how: r`La antiderivada de $\cos t$ es $\sen t$.` },
    { f: [m(1, 1), m(1, 0, 1)], from: '0', to: 'pi/2', where: 'la parte del primer cuadrante', pow: 2, base: Frac.of(2), pi: 0, trig: r`\cos t + \sen t`, how: r`Integra término a término: $\cos t$ y $\sen t$ aportan 1 cada uno.` },
  ],
  2: [
    { f: [m(1, 1, 1)], from: '0', to: 'pi/2', where: 'la parte del primer cuadrante', pow: 3, base: Frac.of(1, 2), pi: 0, trig: r`\sen t \cos t`, how: r`Con $u = \sen t$, la integral es $\tfrac{1}{2}\sen^2 t$.` },
    { f: [m(1, 2)], from: '0', to: 'pi', where: 'la mitad superior', pow: 3, base: Frac.of(1, 2), pi: 1, trig: r`\cos^2 t`, how: r`Usa $\cos^2 t = \tfrac{1 + \cos 2t}{2}$.` },
    { f: [m(1, 0, 2)], from: '0', to: '2pi', where: 'una vuelta completa', pow: 3, base: Frac.of(1), pi: 1, trig: r`\sen^2 t`, how: r`Usa $\sen^2 t = \tfrac{1 - \cos 2t}{2}$.` },
    { f: [m(1, 0, 2)], from: '0', to: 'pi/2', where: 'la parte del primer cuadrante', pow: 3, base: Frac.of(1, 4), pi: 1, trig: r`\sen^2 t`, how: r`Usa $\sen^2 t = \tfrac{1 - \cos 2t}{2}$.` },
  ],
  3: [
    { f: [m(1, 2, 1)], from: '0', to: 'pi', where: 'la mitad superior', pow: 4, base: Frac.of(2, 3), pi: 0, trig: r`\cos^2 t \sen t`, how: r`Con $u = \cos t$, la antiderivada es $-\tfrac{1}{3}\cos^3 t$.` },
    { f: [m(1, 1, 2)], from: '-pi/2', to: 'pi/2', where: 'la mitad derecha', pow: 4, base: Frac.of(2, 3), pi: 0, trig: r`\cos t \sen^2 t`, how: r`Con $u = \sen t$, la antiderivada es $\tfrac{1}{3}\sen^3 t$.` },
    { f: [m(1, 1, 3)], from: '0', to: 'pi/2', where: 'la parte del primer cuadrante', pow: 5, base: Frac.of(1, 4), pi: 0, trig: r`\sen^3 t \cos t`, how: r`Con $u = \sen t$, la antiderivada es $\tfrac{1}{4}\sen^4 t$.` },
    { f: [m(1, 2, 2)], from: '0', to: '2pi', where: 'una vuelta completa', pow: 5, base: Frac.of(1, 4), pi: 1, trig: r`\sen^2 t \cos^2 t`, how: r`Usa $\sen^2 t \cos^2 t = \tfrac{1 - \cos 4t}{8}$.` },
  ],
};

const piTex = (s: string): string => s.replace(/^(-?)(\d*)pi(?:\/(\d))?$/, (_, sg, k, d) => (d ? r`${sg}\frac{${k}\pi}{${d}}` : r`${sg}${k}\pi`));

function arco(rng: Rng, level: Level): Problem {
  const A = rng.pick(ARCS[level]);
  const R = rng.int(level === 1 ? 2 : 1, level === 3 ? 3 : 5);
  const c = rng.int(level === 1 ? 1 : 2, 8);
  const f = A.f.map((t) => ({ c: t.c * c, e: t.e }));
  const K = A.base.mul(c * R ** A.pow);
  const factor = c * R ** A.pow;
  const cos = `${R === 1 ? '' : R}${r`\cos t`}`;
  const sin = `${R === 1 ? '' : R}${r`\sen t`}`;
  const oracleF = `(${subst(exP(f), { x: `${R}cos(t)`, y: `${R}sin(t)` })})*${R}`;
  const range = `${piTex(A.from)} \\le t \\le ${piTex(A.to)}`;
  return {
    variant: 'arco-circulo',
    statement: r`Calcula $\displaystyle\int_C (${texP(f)}) \dd s$, donde $C$ es ${A.where} de la circunferencia $x^2 + y^2 = ${R * R}$. Da el valor exacto.`,
    answer: value(K, 1, A.pi),
    oracle: { kind: 'integral', f: oracleF, var: 't', a: A.from, b: A.to },
    solution: [
      step(r`Parametriza el arco con el ángulo.`, r`x = ${cos}, \quad y = ${sin}, \qquad ${range}`),
      step(r`Calcula $\dd s$: la rapidez de una circunferencia recorrida con el ángulo es su radio.`, r`\dd s = \sqrt{(-${sin})^2 + (${cos})^2} \dd t = ${R === 1 ? '' : R} \dd t`, {
        prompt: r`¿Cuánto vale $\|\mathbf{r}'(t)\|$?`,
        answer: ans.num(R),
      }),
      step(r`Sustituye y saca las constantes: todos los factores del radio y el coeficiente quedan fuera.`, r`\int_C (${texP(f)}) \dd s = ${factor} \int_{${piTex(A.from)}}^{${piTex(A.to)}} \left(${A.trig}\right) \dd t`),
      step(A.how, r`\int_{${piTex(A.from)}}^{${piTex(A.to)}} \left(${A.trig}\right) \dd t = ${valTex(A.base, 1, A.pi)}`, {
        prompt: r`¿Cuánto vale la integral trigonométrica?`,
        answer: value(A.base, 1, A.pi),
      }),
      step(r`Multiplica por el factor de afuera.`, r`\int_C (${texP(f)}) \dd s = ${valTex(K, 1, A.pi)}`),
    ],
    hints: [r`Usa $x = R\cos t$, $y = R\sen t$; entonces $\dd s = R \dd t$.`, 'Revisa bien qué parte de la circunferencia se pide: de ahí salen los límites de t.'],
    seconds: level === 1 ? 90 : 150,
  };
}

/* -------------------------------------------------------------------------- */
/*  Hélices                                                                    */
/* -------------------------------------------------------------------------- */

function helice(rng: Rng, level: Level): Problem {
  const [R, h, L] = rng.pick(level === 1 ? [[3, 4, 5], [4, 3, 5]] : [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]]);
  const turns = rng.pick(level === 1 ? [1, 2] : [1, 2, 3, 4]);
  const T = `${turns === 1 ? '' : turns}pi`;
  const Ttex = turns === 1 ? r`\pi` : r`${turns}\pi`;
  const kind = level === 1 ? 'circ' : level === 2 ? 'z' : 'esfera';
  const c = rng.int(1, 6);
  const f: MP =
    kind === 'circ' ? [m(c, 2), m(c, 0, 2)] : kind === 'z' ? [m(c, 0, 0, 1)] : [m(c, 2), m(c, 0, 2), m(c, 0, 0, 2)];
  const cos = r`${R}\cos t`;
  const sin = r`${R}\sen t`;
  const fr = kind === 'circ' ? `${c * R * R}` : kind === 'z' ? fmt.coef(c * h, 't') : r`${c * R * R} + ${fmt.coef(c * h * h, 't^{2}')}`;
  let answer;
  let resultTex: string;
  let integralTex: string;
  if (kind === 'circ') {
    const K = Frac.of(c * R * R * L * turns);
    answer = value(K, 1, 1);
    resultTex = valTex(K, 1, 1);
    integralTex = valTex(Frac.of(c * R * R * turns), 1, 1);
  } else if (kind === 'z') {
    const inner = Frac.of(c * h * turns * turns, 2);
    const K = inner.mul(L);
    answer = value(K, 1, 2);
    resultTex = valTex(K, 1, 2);
    integralTex = valTex(inner, 1, 2);
  } else {
    const a = Frac.of(c * R * R * turns);
    const b = Frac.of(c * h * h * turns ** 3, 3);
    const A = a.mul(L);
    const B = b.mul(L);
    answer = ans.exact(`${valEx(A, 1, 1)} + ${valEx(B, 1, 3)}`);
    resultTex = `${valTex(A, 1, 1)} + ${valTex(B, 1, 3)}`;
    integralTex = `${valTex(a, 1, 1)} + ${valTex(b, 1, 3)}`;
  }
  const oracleF = `(${subst(exP(f), { x: `${R}cos(t)`, y: `${R}sin(t)`, z: `${h}t` })})*${L}`;
  return {
    variant: 'helice',
    statement: r`Calcula $\displaystyle\int_C (${texP(f)}) \dd s$, donde $C$ es la hélice $\mathbf{r}(t) = ${vtex([cos, sin, `${h}t`])}$ con $0 \le t \le ${Ttex}$. Da el valor exacto.`,
    answer,
    oracle: { kind: 'integral', f: oracleF, var: 't', a: 0, b: T },
    solution: [
      step(r`Deriva la parametrización.`, r`\mathbf{r}'(t) = ${vtex([r`-${sin}`, cos, `${h}`])}`),
      step(r`La rapidez es constante porque $\sen^2 t + \cos^2 t = 1$.`, r`\dd s = \sqrt{${R * R} + ${h * h}} \dd t = ${L} \dd t`, { prompt: r`¿Cuánto vale $\|\mathbf{r}'(t)\|$?`, answer: ans.num(L) }),
      step(r`Sustituye $x$, $y$, $z$ en la función para obtener el integrando.`, r`\int_C (${texP(f)}) \dd s = ${L} \int_0^{${Ttex}} \left(${fr}\right) \dd t`),
      step(r`Integra respecto a $t$ y evalúa.`, r`\int_0^{${Ttex}} \left(${fr}\right) \dd t = ${integralTex}`),
      step(r`Multiplica por la rapidez.`, r`\int_C (${texP(f)}) \dd s = ${resultTex}`),
    ],
    hints: [r`Calcula $\|\mathbf{r}'(t)\|$ primero: en una hélice sale constante.`],
    seconds: level === 3 ? 160 : 120,
  };
}

/* -------------------------------------------------------------------------- */
/*  Parábolas                                                                  */
/* -------------------------------------------------------------------------- */

function parabola(rng: Rng, level: Level): Problem {
  // y = k x², f = c x: con u = 1 + 4k²x² la integral es c(m³ − 1)/(12k²), donde m = √(1 + 4k²X²).
  const q = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : rng.pick([2, 3, 4]); // q = 2k
  const mm = rng.int(2, level === 1 ? 5 : 7);
  const c = level === 1 ? rng.int(1, 3) : rng.int(1, 6);
  const k = Frac.of(q, 2);
  const root = simplifySqrt(mm * mm - 1);
  const X = Frac.of(root.coef, q);
  const Xtex = valTex(X, root.radicand);
  const Xex = valEx(X, root.radicand);
  const K = Frac.of(c * (mm ** 3 - 1), 3 * q * q);
  const y = k.equals(1) ? 'x^{2}' : k.d === 1 ? `${k.n}x^{2}` : r`\frac{${k.n === 1 ? '' : k.n}x^{2}}{${k.d}}`;
  const f = c === 1 ? 'x' : `${c}x`;
  const q2 = q * q;
  const rad = q2 === 1 ? '1 + x^{2}' : `1 + ${q2}x^{2}`;
  const du = 2 * q2;
  return {
    variant: 'parabola',
    statement: r`Calcula $\displaystyle\int_C ${f} \dd s$, donde $C$ es el arco de la parábola $y = ${y}$ desde $x = 0$ hasta $x = ${Xtex}$.`,
    answer: ans.frac(K),
    oracle: { kind: 'integral', f: `${c}x*sqrt(1 + ${q2}x^2)`, var: 'x', a: 0, b: Xex },
    solution: [
      step(r`Usa $x$ como parámetro: $\mathbf{r}(x) = \left\langle x,\; ${y} \right\rangle$.`, r`\dd s = \sqrt{1 + (y')^2} \dd x = \sqrt{${rad}} \dd x`),
      step(r`Arma la integral en $x$.`, r`\int_C ${f} \dd s = \int_0^{${Xtex}} ${f}\sqrt{${rad}} \dd x`),
      step(r`Haz la sustitución $u = ${rad}$, de modo que $\dd u = ${du}x \dd x$, y cambia los límites.`, r`u(0) = 1, \qquad u\left(${Xtex}\right) = ${mm * mm}`, {
        prompt: r`Si $u = ${rad}$, ¿cuánto vale $u$ en el límite superior, $x = ${Xtex}$?`,
        answer: ans.num(mm * mm),
      }),
      step(r`Integra la potencia $u^{1/2}$.`, r`\int_1^{${mm * mm}} ${Frac.of(c, du).toLatex()}\, u^{1/2} \dd u = ${Frac.of(c, du).toLatex()} \cdot \frac{2}{3}\left(${mm ** 3} - 1\right)`),
      step(r`Simplifica.`, r`\int_C ${f} \dd s = ${K.toLatex()}`),
    ],
    hints: [r`Toma $x$ como parámetro: $\dd s = \sqrt{1 + (y')^2} \dd x$.`, 'La raíz se resuelve con la sustitución de lo que está dentro.'],
    seconds: 150,
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/linea-escalares',
  lesson: {
    intro: r`La integral de línea $\int_C f \dd s$ suma los valores de una función a lo largo de una curva, pesando cada trocito por su **longitud** $\dd s$. Sirve para hallar la masa de un alambre de densidad variable o el área de una «cortina» levantada sobre la curva. Se calcula parametrizando: $\dd s = \|\mathbf{r}'(t)\| \dd t$.`,
    visual: {
      text: r`Imagina una cortina que sube desde la curva **azul** del suelo hasta la altura $\rojo{f(x, y)}$. Las varillas **rojas** muestran esa altura en varios puntos. La integral $\int_C \rojo{f} \azul{\dd s}$ es el área de la cortina: cada tira mide $\rojo{\text{alto}} \times \azul{\text{ancho}}$, y el ancho es un trocito de curva, no de eje $x$.`,
      figures: [
        {
          figure: space({
            x: [0, 2.5],
            y: [0, 2.5],
            z: [0, 4],
            curves: [
              { x: '2cos(t)', y: '2sin(t)', z: '0', t: [0, 1.5708], color: 'azul' },
              { x: '2cos(t)', y: '2sin(t)', z: '1 + 2sin(t)', t: [0, 1.5708], color: 'naranja' },
            ],
            vectors: [0, 0.3927, 0.7854, 1.1781, 1.5708].map((t) => ({
              from: [2 * Math.cos(t), 2 * Math.sin(t), 0] as [number, number, number],
              to: [2 * Math.cos(t), 2 * Math.sin(t), 1 + 2 * Math.sin(t)] as [number, number, number],
              color: 'rojo' as const,
            })),
            alt: 'Un cuarto de circunferencia azul en el suelo, con varillas rojas verticales cuya altura crece hasta una curva naranja.',
          }),
          caption: r`Cortina sobre un cuarto de circunferencia: la altura $\rojo{f} = 1 + y$ crece a lo largo de la curva.`,
        },
        {
          figure: table({
            headers: [r`Parámetro $t$`, r`Punto en $C$`, r`$\azul{\dd s}$`],
            rows: [
              [r`ángulo $t$`, r`$(2\cos t,\ 2\sen t)$`, r`$2 \dd t$`],
              [r`recta $0 \le t \le 1$`, r`$A + t(B - A)$`, r`$\|B - A\| \dd t$`],
            ],
            alt: 'Tabla con dos parametrizaciones típicas y su elemento de arco.',
          }),
          caption: r`Las dos parametrizaciones más usadas y cómo queda $\azul{\dd s}$ en cada una.`,
        },
      ],
    },
    auditory: {
      script: 'Piensa en una cerca que sigue un camino curvo, con postes de distinta altura. Quieres saber cuánta madera lleva. Cortas el camino en pedacitos; en cada uno multiplicas la altura por el largo del pedacito, y sumas todo. Eso es una integral de línea de una función escalar. La función es la altura y el largo del pedacito se llama diferencial de arco. Para calcularla, describes el camino con un parámetro, te preguntas qué tan rápido avanzas sobre él, y esa rapidez es el factor que convierte el diferencial del parámetro en longitud. Después sustituyes las coordenadas en la función y resuelves una integral común de una variable. Recuerda el orden: parametriza, mide la rapidez, sustituye e integra. Y si recorres la curva al revés, el resultado no cambia, porque las longitudes siempre son positivas.',
      mnemonic: 'Parametriza, rapidez, sustituye e integra.',
      selfTalk: '¿Por qué hace falta multiplicar por la rapidez al convertir la integral a un parámetro?',
    },
    reading: {
      text: r`**Definición.** Sea $C$ una curva suave parametrizada por $\mathbf{r}(t)$, $a \le t \le b$, recorrida una sola vez, y $f$ continua sobre $C$. La integral de línea de $f$ respecto a la longitud de arco es
$$\int_C f \dd s = \int_a^b f(\mathbf{r}(t)) \, \|\mathbf{r}'(t)\| \dd t.$$

**Procedimiento.**
1. Parametriza $C$ y fija el intervalo de $t$.
2. Calcula $\mathbf{r}'(t)$ y su norma $\|\mathbf{r}'(t)\|$.
3. Sustituye $x$, $y$, $z$ por las componentes de $\mathbf{r}(t)$ en $f$.
4. Integra respecto a $t$ de $a$ a $b$, con $a < b$.

**Notas.** El valor no depende de la parametrización ni del sentido del recorrido. Si $f = 1$ se obtiene la longitud de $C$. Si $f \ge 0$ es la densidad lineal de un alambre, la integral es su masa. Para una curva formada por tramos, se suman las integrales de cada tramo.`,
      terms: [
        { term: 'Elemento de arco', def: r`Longitud de un trocito de curva: $\dd s = \|\mathbf{r}'(t)\| \dd t$.` },
        { term: 'Curva suave', def: r`Curva con $\mathbf{r}'(t)$ continua y distinta de cero.` },
      ],
    },
    kinesthetic: {
      activity: r`Dibuja en papel un segmento del origen a $(3, 4)$ y divídelo en 5 partes iguales. En el centro de cada parte calcula $f = x + y$, multiplica por el largo de la parte y suma. Antes, predice el total. Compara con la integral exacta, $\frac{35}{2}$, y explica por qué salió igual. Luego mueve los deslizadores y observa cómo cambian la longitud y el total.`,
      explore: {
        params: [
          { name: 'a', min: 1, max: 6, step: 1, value: 3 },
          { name: 'b', min: 1, max: 6, step: 1, value: 4 },
        ],
        graph: graph({ x: [-1, 7], y: [-1, 7], equalAspect: true, segments: [{ from: [0, 0], to: ['a', 'b'], color: 'azul' }], points: [{ x: 'a', y: 'b', color: 'rojo' }], alt: 'Segmento azul del origen al punto rojo controlado por los deslizadores.' }),
        readouts: [
          { label: 'Longitud', expr: 'sqrt(a^2 + b^2)', decimals: 2 },
          { label: r`$\int_C (x + y)\dd s$`, expr: '(a + b)*sqrt(a^2 + b^2)/2', decimals: 2 },
        ],
        prompt: r`Compara los extremos $(1, 6)$ y $(3, 4)$: en ambos $a + b = 7$. ¿Coinciden las integrales? ¿De qué depende el resultado además de la longitud?`,
      },
    },
    formulas: [r`\int_C f \dd s = \int_a^b f(\mathbf{r}(t))\,\|\mathbf{r}'(t)\| \dd t`, r`\dd s = \sqrt{x'(t)^2 + y'(t)^2} \dd t`],
    mistakes: [
      { wrong: r`Escribir $\int_C f \dd s = \int_a^b f(\mathbf{r}(t)) \dd t$.`, right: r`$\int_C f \dd s = \int_a^b f(\mathbf{r}(t))\,\|\mathbf{r}'(t)\| \dd t$`, why: 'Falta la rapidez: sin ella el resultado cambiaría con la parametrización.' },
      { wrong: r`Usar $\dd s = \dd t$ en una circunferencia de radio $R$.`, right: r`$\dd s = R \dd t$`, why: 'Un ángulo pequeño abarca un arco más largo cuanto mayor es el radio.' },
    ],
    realWorld: 'Con ellas se calcula la masa y el centro de masa de cables y alambres, o el área de una pared curva de altura variable.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'segmento') return segmento(rng, level);
    if (v === 'arco-circulo') return arco(rng, level);
    if (v === 'helice') return helice(rng, level);
    return parabola(rng, level);
  },
});
