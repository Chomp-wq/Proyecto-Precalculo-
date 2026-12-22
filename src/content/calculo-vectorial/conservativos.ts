/**
 * Campos conservativos, función potencial y teorema fundamental de las integrales de línea.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, diff, toExpr, equivalent } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { clean, evalP, exP, m, pd, rc, subst, texP, vtex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['decidir', 'potencial', 'teorema-fundamental', 'parametro'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  ¿Cuáles son conservativos?                                                 */
/* -------------------------------------------------------------------------- */

interface Candidate {
  p: string;
  q: string;
  tex: string;
  py: string;
  qx: string;
  ok: boolean;
}

function polyCandidate(rng: Rng, level: Level, ok: boolean): Candidate {
  const c = () => rc(rng, 4);
  const f: MP = clean(
    level === 1
      ? rng.pick([[m(c(), 1, 1), m(c(), 2)], [m(c(), 2), m(c(), 1, 1), m(c(), 0, 2)], [m(c(), 1, 1), m(c(), 0, 1)]])
      : rng.pick([[m(c(), 2, 1), m(c(), 0, 2)], [m(c(), 1, 2), m(c(), 3)], [m(c(), 2, 2), m(c(), 1)], [m(c(), 3, 1), m(c(), 1, 1)]]),
  );
  const P = pd(f, 0);
  let Q = pd(f, 1);
  if (!ok) {
    // Se rompe la igualdad de las parciales cruzadas alterando un término de Q que depende de x.
    const i = Q.findIndex((t) => t.e[0] > 0);
    const bump = rng.pick([-3, -2, -1, 1, 2, 3]);
    Q = i >= 0 ? clean(Q, [{ c: bump, e: Q[i].e }]) : clean(Q, [m(bump, 1)]);
  }
  return { p: exP(P), q: exP(Q), tex: `${vtex([texP(P), texP(Q)])}`, py: texP(pd(P, 1)), qx: texP(pd(Q, 0)), ok: texP(pd(P, 1)) === texP(pd(Q, 0)) };
}

/** Campos con funciones trascendentes para el nivel 3. */
function transCandidate(rng: Rng, ok: boolean): Candidate {
  const k = rng.int(2, 5);
  const list: [string, string, string, string, string, string][] = ok
    ? [
        [r`\cos y + ${k}x`, r`-x\sen y`, `cos(y) + ${k}x`, '-x*sin(y)', r`-\sen y`, r`-\sen y`],
        [r`${k}y e^{${k}xy}`, r`${k}x e^{${k}xy}`, `${k}y*e^(${k}x*y)`, `${k}x*e^(${k}x*y)`, r`${k}(1 + ${k}xy)e^{${k}xy}`, r`${k}(1 + ${k}xy)e^{${k}xy}`],
        [r`e^{x}\sen y`, r`e^{x}\cos y + ${k}y`, 'e^x*sin(y)', `e^x*cos(y) + ${k}y`, r`e^{x}\cos y`, r`e^{x}\cos y`],
      ]
    : [
        [r`\cos y + ${k}x`, r`x\sen y`, `cos(y) + ${k}x`, 'x*sin(y)', r`-\sen y`, r`\sen y`],
        [r`e^{x}\cos y`, r`e^{x}\sen y + ${k}y`, 'e^x*cos(y)', `e^x*sin(y) + ${k}y`, r`-e^{x}\sen y`, r`e^{x}\sen y`],
        [r`${k}y\cos x`, r`\sen x`, `${k}y*cos(x)`, 'sin(x)', r`${k}\cos x`, r`\cos x`],
      ];
  const [pt, qt, p, q, py, qx] = rng.pick(list);
  return { p, q, tex: vtex([pt, qt]), py, qx, ok };
}

function decidir(rng: Rng, level: Level): Problem {
  const good = rng.int(1, 3);
  let cands: Candidate[] = [];
  for (let i = 0; i < 100; i++) {
    cands = [0, 1, 2, 3].map((k) => {
      const ok = k < good;
      return level === 3 && k % 2 === 0 ? transCandidate(rng, ok) : polyCandidate(rng, level === 1 ? 1 : 2, ok);
    });
    if (new Set(cands.map((c) => c.tex)).size === 4 && cands.every((c, k) => c.ok === k < good)) break;
  }
  const options = cands.map((c) => r`$\mathbf{F} = ${c.tex}$`);
  return {
    variant: 'decidir',
    statement: r`Selecciona **todos** los campos que son conservativos en todo el plano.`,
    answer: ans.multichoice(options, cands.map((_, k) => k).filter((k) => cands[k].ok)),
    solution: [
      step(r`Todos están definidos en todo $\R^2$ (simplemente conexo), así que $\mathbf{F} = \langle P, Q \rangle$ es conservativo exactamente cuando $P_y = Q_x$.`),
      ...cands.map((c) =>
        step(
          c.ok ? r`En este campo las parciales cruzadas coinciden: es conservativo.` : r`En este campo las parciales cruzadas son distintas: **no** es conservativo.`,
          r`\mathbf{F} = ${c.tex}: \quad P_y = ${c.py}, \quad Q_x = ${c.qx}`,
        ),
      ),
    ],
    hints: [r`Deriva la primera componente respecto a $y$ y la segunda respecto a $x$, y compara.`],
    seconds: 120,
  };
}

/* -------------------------------------------------------------------------- */
/*  Hallar el potencial                                                        */
/* -------------------------------------------------------------------------- */

/** Potenciales con todas las variables presentes en términos mixtos. */
function potentialPoly(rng: Rng, level: Level): MP {
  const c = () => rc(rng, 5);
  if (level === 1) return rng.pick([[m(c(), 1, 1), m(c(), 2)], [m(c(), 1, 1), m(c(), 0, 2)], [m(c(), 2, 1)], [m(c(), 1, 2), m(c(), 1)]]);
  if (level === 2) {
    return rng.pick([
      [m(c(), 2, 1), m(c(), 0, 3)],
      [m(c(), 1, 2), m(c(), 3), m(c(), 0, 1)],
      [m(c(), 3, 1), m(c(), 0, 2), m(c(), 1)],
      [m(c(), 2, 2), m(c(), 1, 1), m(c(), 0, 1)],
    ]);
  }
  return rng.pick([
    [m(c(), 1, 1, 1), m(c(), 2), m(c(), 0, 0, 2)],
    [m(c(), 2, 1), m(c(), 0, 1, 2), m(c(), 0, 0, 1)],
    [m(c(), 1, 2), m(c(), 1, 0, 1), m(c(), 0, 0, 3)],
    [m(c(), 2, 0, 1), m(c(), 0, 3), m(c(), 0, 1, 1)],
  ]);
}

function potencial(rng: Rng, level: Level): Problem {
  const f = potentialPoly(rng, level);
  const three = level === 3;
  const vs = three ? ['x', 'y', 'z'] : ['x', 'y'];
  const F = vs.map((_, i) => pd(f, i));
  const fx = exP(f);
  // Comprobación simbólica independiente: cada parcial de f reproduce el campo.
  vs.forEach((v, i) => {
    if (!equivalent(toExpr(diff(fx, v)), exP(F[i]))) throw new Error(`Potencial incorrecto: ${fx}`);
  });
  const args = three ? '(x, y, z)' : '(x, y)';
  const first = clean(f.filter((t) => t.e[0] > 0));
  const rest = clean(f.filter((t) => t.e[0] === 0));
  const gy = clean(rest.filter((t) => t.e[1] > 0));
  const hz = clean(rest.filter((t) => t.e[1] === 0));
  const gName = three ? 'g(y, z)' : 'g(y)';
  return {
    variant: 'potencial',
    statement: r`El campo $\mathbf{F}${args} = ${vtex(F.map(texP))}$ es conservativo. Halla una función potencial $f$, es decir, una con $\nabla f = \mathbf{F}$.`,
    answer: ans.potential(fx, { vars: vs }),
    solution: [
      step(r`Como $f_x = P$, integra $P$ respecto a $x$. La «constante» de integración puede depender de las otras variables.`, r`f = \int \left(${texP(F[0])}\right) \dd x = ${first.length ? `${texP(first)} + ` : ''}${gName}`, {
        prompt: r`Integra $${texP(F[0])}$ respecto a $x$ (sin la constante).`,
        answer: ans.potential(exP(first), { vars: vs }),
      }),
      step(r`Deriva ese resultado respecto a $y$ e iguálalo a $Q$; así se conoce la derivada de $g$.`, r`f_y = ${texP(pd(first, 1))} + g_y = ${texP(F[1])} \;\Rightarrow\; g_y = ${texP(pd(rest, 1))}`),
      step(
        three ? r`Integra respecto a $y$; aparece una función de $z$, que se determina con $f_z = R$.` : r`Integra respecto a $y$ para recuperar $g$.`,
        three ? r`g = ${gy.length ? `${texP(gy)} + ` : ''}h(z), \qquad h'(z) = ${texP(pd(hz, 2))} \;\Rightarrow\; h = ${texP(hz)} + C` : r`g(y) = ${texP(rest)} + C`,
      ),
      step(r`Reúne todo. Cualquier valor de $C$ da un potencial válido.`, r`f${args} = ${texP(f)} + C`),
    ],
    hints: [r`Empieza integrando $P$ respecto a $x$ y deja una función desconocida de las otras variables.`, 'No sumes los resultados de integrar cada componente por separado: los términos compartidos se repetirían.'],
    seconds: three ? 200 : 140,
  };
}

/* -------------------------------------------------------------------------- */
/*  Teorema fundamental                                                        */
/* -------------------------------------------------------------------------- */

function teorema(rng: Rng, level: Level): Problem {
  const three = level === 3;
  let f: MP = [];
  let A: number[] = [];
  let B: number[] = [];
  let fa = 0;
  let fb = 0;
  for (let i = 0; i < 100; i++) {
    f = potentialPoly(rng, level);
    A = [rng.int(-2, 2), rng.int(-2, 2), three ? rng.int(-2, 2) : 0];
    B = [rng.int(-2, 3), rng.int(-2, 3), three ? rng.int(-2, 3) : 0];
    if (A[0] === B[0] || A[1] === B[1] || (three && A[2] === B[2])) continue;
    fa = evalP(f, A[0], A[1], A[2]);
    fb = evalP(f, B[0], B[1], B[2]);
    if (fa !== fb && Math.abs(fb - fa) <= 150) break;
  }
  const vs = three ? ['x', 'y', 'z'] : ['x', 'y'];
  const dim = vs.length;
  const F = vs.map((_, i) => pd(f, i));
  const pt = (p: number[]) => `(${p.slice(0, dim).join(', ')})`;
  const d = B.map((v, i) => v - A[i]);
  const shapes = [r`t^{2}`, r`\sen\!\left(\tfrac{\pi t}{2}\right)`, r`t^{3}`];
  const comps = vs.map((_, i) => (d[i] === 0 ? `${A[i]}` : fmt.terms([[d[i], shapes[i]], [A[i], '']])));
  const by = { x: `${A[0]} + (${d[0]})t`, y: `${A[1]} + (${d[1]})t`, z: `${A[2]} + (${d[2]})t` };
  const oracleF = F.map((p, i) => `(${subst(exP(p), by)})*(${d[i]})`).join(' + ');
  const args = three ? '(x, y, z)' : '(x, y)';
  return {
    variant: 'teorema-fundamental',
    statement: r`Sea $\mathbf{F}${args} = ${vtex(F.map(texP))}$, un campo conservativo. Calcula $\displaystyle\int_C \mathbf{F} \cdot \dd\mathbf{r}$, donde $C$ es la curva $\mathbf{r}(t) = ${vtex(comps)}$ con $0 \le t \le 1$.`,
    answer: ans.num(fb - fa),
    // Por independencia de la trayectoria, el segmento recto debe dar el mismo valor.
    oracle: { kind: 'integral', f: oracleF, var: 't', a: 0, b: 1 },
    solution: [
      step(r`Como $\mathbf{F}$ es conservativo, no hace falta integrar sobre la curva: basta un potencial $f$ y sus valores en los extremos.`, r`\int_C \mathbf{F} \cdot \dd\mathbf{r} = f(\mathbf{r}(1)) - f(\mathbf{r}(0))`),
      step(r`Halla el potencial integrando las componentes (se comprueba derivando: $\nabla f = \mathbf{F}$).`, r`f${args} = ${texP(f)}`, { prompt: r`Da un potencial $f$ de $\mathbf{F}$.`, answer: ans.potential(exP(f), { vars: vs }) }),
      step(r`Evalúa la curva en $t = 0$ y $t = 1$ para saber los extremos.`, r`\mathbf{r}(0) = ${pt(A)}, \qquad \mathbf{r}(1) = ${pt(B)}`),
      step(r`Resta el potencial en el punto inicial al potencial en el punto final.`, r`f${pt(B)} - f${pt(A)} = ${fb} - ${fmt.paren(fa)} = ${fb - fa}`),
    ],
    hints: ['No parametrices la integral: busca primero una función potencial.', 'Solo importan los puntos inicial y final de la curva.'],
    seconds: three ? 180 : 130,
    traps: [{ answer: ex.num(fa - fb), message: 'El orden es final menos inicial.' }],
  };
}

/* -------------------------------------------------------------------------- */
/*  Parámetro para que sea conservativo                                        */
/* -------------------------------------------------------------------------- */

function parametro(rng: Rng, level: Level): Problem {
  const [p, q] = rng.pick(level === 1 ? [[1, 1], [2, 1], [1, 2]] : level === 2 ? [[2, 1], [1, 2], [2, 2], [3, 1], [1, 3]] : [[3, 2], [2, 3], [4, 1], [2, 2], [3, 3]]);
  // f = (c/den) x^p y^q; en el nivel 3 el coeficiente de P no es múltiplo del exponente.
  const c = rng.intNZ(-4, 4);
  const Pmono: MP = [m(c * p, p - 1, q)];
  const extraP: MP = [m(rc(rng, 4), level === 1 ? 0 : 2)];
  const extraQ: MP = [m(rc(rng, 4), 0, level === 1 ? 0 : 1)];
  const P = clean(Pmono, extraP);
  const mono = clean([m(1, p, q - 1)]);
  const k = c * q;
  const kTex = `k${texP(mono) === '1' ? '' : texP(mono)}`;
  const tail = texP(extraQ);
  const Qtex = `${kTex} ${tail.startsWith('-') ? `- ${tail.slice(1)}` : `+ ${tail}`}`;
  const Py = pd(P, 1);
  const factor = clean([m(1, p - 1, q - 1)]);
  const kFactor = texP(factor) === '1' ? '' : texP(factor);
  return {
    variant: 'parametro',
    statement: r`¿Para qué valor de $k$ el campo $\mathbf{F}(x, y) = ${vtex([texP(P), Qtex])}$ es conservativo?`,
    answer: ans.num(k),
    solution: [
      step(r`El campo está definido en todo el plano, así que es conservativo si y solo si $P_y = Q_x$.`),
      step(r`Deriva la primera componente respecto a $y$.`, `P_y = ${texP(Py)}`, { prompt: r`¿Cuál es $P_y$?`, answer: ans.expr(exP(Py), { vars: ['x', 'y'] }) }),
      step(r`Deriva la segunda componente respecto a $x$; el término que solo depende de $y$ desaparece.`, r`Q_x = ${fmt.coef(p, 'k')}${kFactor}`),
      step(r`Iguala ambas expresiones y despeja $k$.`, r`${texP(Py)} = ${fmt.coef(p, 'k')}${kFactor} \;\Rightarrow\; k = ${k}`),
    ],
    hints: [r`Calcula $P_y$ y $Q_x$ y haz que sean iguales para todo $(x, y)$.`],
    seconds: 90,
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/conservativos',
  lesson: {
    intro: r`Un campo $\mathbf{F}$ es **conservativo** cuando es el gradiente de una función: $\mathbf{F} = \nabla f$. A $f$ se le llama **potencial**. En esos campos el trabajo entre dos puntos no depende del camino: basta restar $f(B) - f(A)$. Esto ahorra parametrizar la curva, y explica por qué la energía potencial tiene sentido.`,
    visual: {
      text: r`Las curvas **naranjas** son de nivel del potencial $\naranja{f}$ y las flechas **azules** son $\azul{\mathbf{F} = \nabla f}$: siempre cortan las curvas en ángulo recto, hacia donde $f$ sube. Ir de un punto a otro equivale a subir de una altura a otra: solo cuentan las alturas inicial y final. En la segunda figura el campo **rojo** gira: ahí no hay «altura» posible.`,
      figures: [
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'y', q: 'x', color: 'azul' }, contours: { expr: 'x*y', levels: [-4, -2, -1, 1, 2, 4], color: 'naranja' }, segments: [{ from: [0.5, 0.5], to: [2, 2], color: 'verde' }], points: [{ x: 0.5, y: 0.5, label: 'A', color: 'verde' }, { x: 2, y: 2, label: 'B', color: 'verde' }], alt: 'Flechas azules perpendiculares a curvas de nivel naranjas, con dos puntos verdes A y B unidos por un segmento.' }),
          caption: r`Conservativo: $\mathbf{F} = \langle y, x \rangle = \nabla(\naranja{xy})$. De $A$ a $B$ el trabajo es $4 - 0.25 = 3.75$ por cualquier camino.`,
        },
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: '-y', q: 'x', color: 'rojo' }, alt: 'Flechas rojas que giran alrededor del origen.' }),
          caption: r`No conservativo: $\langle -y, x \rangle$ da trabajo positivo al rodear el origen y volver al punto de partida.`,
        },
      ],
    },
    auditory: {
      script: 'Piensa en subir una montaña. No importa si subes en línea recta o dando vueltas: la altura que ganas es la misma, porque solo depende de dónde empiezas y dónde terminas. Los campos conservativos funcionan igual. Hay una función, llamada potencial, que hace de altura, y el campo es su gradiente. Para saber si un campo del plano puede serlo, deriva la primera componente respecto a ye y la segunda respecto a equis. Si coinciden, y el dominio no tiene agujeros, es conservativo. Para hallar el potencial, integra la primera componente respecto a equis y agrega una función desconocida de ye. Después la descubres derivando y comparando con la segunda componente. Y al final, el trabajo es simplemente el potencial en la llegada menos el potencial en la salida.',
      mnemonic: 'Conservativo: llegada menos salida.',
      selfTalk: 'Explica con la montaña por qué el trabajo en una vuelta cerrada de un campo conservativo vale cero.',
    },
    reading: {
      text: r`**Definición.** $\mathbf{F}$ es conservativo en una región $D$ si existe $f$ con $\nabla f = \mathbf{F}$ en $D$.

**Teorema fundamental.** Si $\nabla f = \mathbf{F}$ es continuo y $C$ es una curva suave en $D$ de $A$ a $B$, entonces $\int_C \mathbf{F} \cdot \dd\mathbf{r} = f(B) - f(A)$. En particular, en una curva cerrada vale $0$.

**Criterio.** Sea $D$ abierta y **simplemente conexa** (sin agujeros) y $P$, $Q$, $R$ con derivadas parciales continuas. En el plano, $\mathbf{F} = \langle P, Q \rangle$ es conservativo si y solo si $P_y = Q_x$. En el espacio se requiere $P_y = Q_x$, $P_z = R_x$ y $Q_z = R_y$.

**Cómo hallar $f$.**
1. Integra $P$ respecto a $x$: $f = \int P \dd x + g(y, z)$.
2. Deriva respecto a $y$, iguala a $Q$ y despeja $g_y$.
3. Integra y, en el espacio, repite con $z$.

**Nota.** Si el dominio tiene agujeros, $P_y = Q_x$ no basta: $\left\langle \frac{-y}{x^2 + y^2}, \frac{x}{x^2 + y^2} \right\rangle$ lo cumple, pero al rodear el origen el trabajo es $2\pi$.`,
      terms: [
        { term: 'Potencial', def: r`Función $f$ con $\nabla f = \mathbf{F}$; es única salvo una constante en una región conexa.` },
        { term: 'Simplemente conexa', def: 'Región de una sola pieza y sin agujeros.' },
      ],
    },
    kinesthetic: {
      activity: r`Calcula a mano el trabajo de $\mathbf{F} = \langle y, x \rangle$ de $(0, 0)$ a $(1, 1)$ por tres caminos: la recta, la parábola $y = x^2$ y el camino en forma de L. Antes de calcular, predice si saldrán iguales. Repite con $\mathbf{F} = \langle -y, x \rangle$ y compara. Luego mueve el deslizador.`,
      explore: {
        params: [{ name: 'a', min: -2, max: 3, step: 1, value: 0 }],
        graph: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'y', q: 'a*x', color: 'morado' }, alt: 'Campo de flechas cuyo segundo componente depende del deslizador.' }),
        readouts: [{ label: r`$Q_x - P_y$`, expr: 'a - 1', decimals: 0 }],
        prompt: r`El campo es $\langle y,\; a x \rangle$. ¿Con qué valor de $a$ se anula $Q_x - P_y$? Observa cómo se ven las flechas en ese caso.`,
      },
    },
    formulas: [r`\int_C \nabla f \cdot \dd\mathbf{r} = f(B) - f(A)`, r`P_y = Q_x \quad (\text{región simplemente conexa})`],
    mistakes: [
      { wrong: r`Sumar $\int P \dd x + \int Q \dd y$ sin más.`, right: r`Integrar $P$, derivar respecto a $y$ y comparar con $Q$.`, why: 'Los términos que contienen las dos variables aparecen en ambas integrales y se contarían dos veces.' },
      { wrong: r`Concluir que $P_y = Q_x$ basta siempre.`, right: 'Se necesita además que la región no tenga agujeros.', why: 'Con un agujero puede haber circulación alrededor de él.' },
    ],
    realWorld: 'La gravedad y la fuerza electrostática son conservativas: por eso se puede hablar de energía potencial.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'decidir') return decidir(rng, level);
    if (v === 'potencial') return potencial(rng, level);
    if (v === 'teorema-fundamental') return teorema(rng, level);
    return parametro(rng, level);
  },
});
