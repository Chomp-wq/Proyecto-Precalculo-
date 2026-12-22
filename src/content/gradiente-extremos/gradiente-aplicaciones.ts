/** Máxima razón de cambio y superficies de nivel. */
import { defineTopic, r, ans, step, fmt, ex, graph, space, gcd, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { evalP, exP, partial, ptex, surd, term, texP, vtex, type MPoly } from './_gradiente-extremos';

const VARIANTS = ['maxima-razon', 'plano-nivel', 'curva-nivel'] as const;
type Variant = (typeof VARIANTS)[number];

interface Setup {
  f: MPoly;
  p: number[];
  g: number[];
}

/** Elige función y punto hasta que el gradiente cumpla `ok` y no tenga ceros. */
function search(rng: Rng, three: boolean, make: () => MPoly, ok: (g: number[]) => boolean = () => true): Setup {
  for (let i = 0; i < 600; i++) {
    const f = make();
    const p = [rng.intNZ(-3, 3), rng.intNZ(-3, 3)];
    if (three) p.push(rng.intNZ(-2, 2));
    const vars = three ? (['x', 'y', 'z'] as const) : (['x', 'y'] as const);
    const g = vars.map((v) => evalP(partial(f, v), p[0], p[1], p[2]));
    if (g.every((n) => n !== 0 && Math.abs(n) <= 40) && ok(g)) return { f, p, g };
  }
  const f = [term(1, 2), term(1, 0, 2), ...(three ? [term(1, 0, 0, 2)] : [])];
  const p = three ? [1, 2, 2] : [3, 4];
  return { f, p, g: p.map((n) => 2 * n) };
}

function twoVar(rng: Rng, level: Level): () => MPoly {
  const c = (): number => rng.intNZ(-4, 4);
  return () =>
    level === 1
      ? rng.pick([
          [term(c(), 2), term(c(), 0, 2)],
          [term(c(), 2), term(c(), 0, 1)],
          [term(c(), 1, 1), term(c(), 0, 2)],
        ])
      : rng.pick([
          [term(c(), 2, 1), term(c(), 0, 2)],
          [term(c(), 3), term(c(), 1, 1)],
          [term(c(), 1, 2), term(c(), 1)],
          [term(c(), 2), term(c(), 1, 1), term(c(), 0, 3)],
        ]);
}

const partialsTex = (f: MPoly, vars: readonly ('x' | 'y' | 'z')[], name = 'f'): string =>
  vars.map((v) => `${name}_${v} = ${texP(partial(f, v))}`).join(r`, \qquad `);

/* -------------------------------------------------------------------------- */

function maximaRazon(rng: Rng, level: Level): Problem {
  const three = level === 3 && rng.bool(0.6);
  const down = level === 3 && (!three || rng.bool(0.5));
  const c = (): number => rng.intNZ(-3, 3);
  const make3 = (): MPoly =>
    rng.pick([
      [term(c(), 2, 1), term(c(), 0, 0, 2)],
      [term(c(), 1, 1), term(c(), 0, 1, 1), term(c(), 2)],
      [term(c(), 1, 1, 1), term(c(), 0, 2)],
    ]);
  const s = three
    ? search(rng, true, make3)
    : search(rng, false, twoVar(rng, level === 3 ? 2 : level), level === 1 ? (g) => isPerfectSquare(g[0] ** 2 + g[1] ** 2) : undefined);
  const vars = three ? (['x', 'y', 'z'] as const) : (['x', 'y'] as const);
  const n = s.g.reduce((a, b) => a + b * b, 0);
  const sign = down ? -1 : 1;
  const dir = s.g.map((x) => sign * x);
  const value = surd(sign, n);
  const u = dir.map((d) => `(${d})/sqrt(${n})`);
  const names = s.p.map((q, i) => `(${q} + ${u[i]}*t)`);
  const fname = three ? 'f(x, y, z)' : 'f(x, y)';
  const what = down ? 'disminuye' : 'aumenta';
  return {
    variant: 'maxima-razon',
    statement: r`Sea $${fname} = ${texP(s.f)}$. En el punto $${ptex(s.p)}$, ¿en qué dirección ${what} más rápido $f$ y cuál es la razón de cambio en esa dirección${down ? ' (con su signo)' : ''}? Da un vector en esa dirección y el valor exacto.`,
    answer: ans.multi([
      ['Vector en esa dirección', ans.direction(dir, { match: 'same-direction' })],
      ['Razón de cambio', value.rational ? ans.num(value.value) : ans.exact(value.expr)],
    ]),
    oracle: { kind: 'derivative', f: exP(s.f, [names[0], names[1], names[2] ?? '0']), var: 't', at: 0, part: 1 },
    seconds: three ? 160 : level === 1 ? 90 : 120,
    hints: [
      r`Como $D_{\mathbf u}f = \nabla f \cdot \mathbf u$, los valores extremos se dan en la dirección del gradiente o en la contraria.`,
      down ? r`Para bajar lo más rápido posible se camina en sentido contrario al gradiente, y la razón es negativa.` : r`Calcula el gradiente en el punto y después su magnitud.`,
    ],
    solution: [
      step(r`Calcula las derivadas parciales.`, partialsTex(s.f, vars)),
      step(r`Evalúalas en el punto para formar el gradiente.`, r`\nabla f${ptex(s.p)} = ${vtex(s.g)}`, {
        prompt: r`¿Cuánto vale $f_x$ en el punto?`,
        answer: ans.num(s.g[0]),
      }),
      step(
        down
          ? r`Como $D_{\mathbf u}f = \lVert \nabla f \rVert \cos\theta$, el valor más pequeño ocurre con $\theta = \pi$: en la dirección de $-\nabla f$.`
          : r`Como $D_{\mathbf u}f = \lVert \nabla f \rVert \cos\theta$, el valor más grande ocurre con $\theta = 0$: en la dirección de $\nabla f$.`,
        r`\text{dirección: } ${vtex(dir)}`,
      ),
      step(
        r`La razón de cambio en esa dirección es la magnitud del gradiente${down ? ' con signo negativo' : ''}.`,
        r`${down ? '-' : ''}\lVert \nabla f \rVert = ${down ? '-' : ''}\sqrt{${s.g.map((x) => `(${x})^{2}`).join(' + ')}} = ${value.latex}`,
      ),
    ],
    traps: [
      { answer: [dir.map((x) => String(-x)), value.expr], message: down ? r`Ese vector apunta hacia donde $f$ **sube** más rápido. Cambia su sentido.` : r`Ese vector apunta hacia donde $f$ **baja** más rápido. Usa $\nabla f$, no $-\nabla f$.` },
      { answer: [dir.map(String), String(sign * n)], message: r`Falta la raíz cuadrada: la magnitud es la raíz de la suma de los cuadrados.` },
    ],
  };
}

/** Divide entre el factor común y deja positivo el primer coeficiente. */
function normalize(coefs: number[], d: number): { coefs: number[]; d: number } {
  const common = [...coefs, d].reduce((a, b) => gcd(a, Math.abs(b)), 0) || 1;
  const s = (coefs[0] < 0 ? -1 : 1) * common;
  return { coefs: coefs.map((c) => c / s), d: d / s + 0 };
}

function linear(coefs: number[], names = ['x', 'y', 'z']): { tex: string; ex: string } {
  const list = coefs.map((c, i): [number, string] => [c, names[i]]);
  return { tex: fmt.terms(list), ex: ex.terms(list) };
}

const factor = (v: string, p: number): string => (p < 0 ? `(${v} + ${-p})` : `(${v} - ${p})`);

/** A(x − x₀) + B(y − y₀) + … sin unos ni signos dobles. */
function pointNormal(g: number[], p: number[]): string {
  const names = ['x', 'y', 'z'];
  return g
    .map((a, i) => {
      const sign = a < 0 ? (i ? '- ' : '-') : i ? '+ ' : '';
      return `${sign}${Math.abs(a) === 1 ? '' : Math.abs(a)}${factor(names[i], p[i])}`;
    })
    .join(' ');
}

function planoNivel(rng: Rng, level: Level): Problem {
  const c = (): number => rng.intNZ(-3, 3);
  const make = (): MPoly => {
    if (level === 1) return [term(rng.int(1, 4), 2), term(c(), 0, 2), term(c(), 0, 0, 2)];
    if (level === 2)
      return rng.pick([
        [term(c(), 1, 1), term(c(), 0, 1, 1), term(c(), 0, 0, 2)],
        [term(c(), 2), term(c(), 1, 1), term(c(), 0, 0, 2)],
        [term(c(), 2, 1), term(c(), 0, 0, 2), term(c(), 0, 1)],
      ]);
    return rng.pick([
      [term(c(), 1, 1, 1), term(c(), 2), term(c(), 0, 2)],
      [term(c(), 2, 0, 1), term(c(), 0, 3), term(c(), 1, 1)],
      [term(c(), 1, 2), term(c(), 0, 1, 2), term(c(), 1, 0, 1)],
    ]);
  };
  const s = search(rng, true, make);
  const k = evalP(s.f, s.p[0], s.p[1], s.p[2]);
  const d = s.g.reduce((a, g, i) => a + g * s.p[i], 0);
  const n = normalize(s.g, d);
  const lhs = linear(n.coefs);
  const names = ['x', 'y', 'z'];
  const pointForm = pointNormal(s.g, s.p);
  const traps: NonNullable<Problem['traps']> = [];
  if (n.d !== 0) traps.push({ answer: `${lhs.ex} = 0`, message: r`Ese plano es paralelo al correcto, pero pasa por el origen. Debe pasar por el punto dado.` });
  if (k !== n.d && k !== 0) traps.push({ answer: `${lhs.ex} = ${k}`, message: r`El número de la derecha no es la constante de la superficie: sale de sustituir el punto en el plano.` });
  return {
    variant: 'plano-nivel',
    statement: r`Halla el plano tangente a la superficie de nivel $${texP(s.f)} = ${k}$ en el punto $${ptex(s.p)}$. Escribe una ecuación del plano.`,
    answer: ans.eq(lhs.ex, String(n.d), 'implicit', ['x', 'y', 'z']),
    oracle: { kind: 'tangent', implicit: `${exP(s.f)} - (${k})`, at: { x: s.p[0], y: s.p[1], z: s.p[2] } },
    seconds: level === 1 ? 110 : 160,
    hints: [
      r`Llama $F(x, y, z)$ al lado izquierdo. El gradiente $\nabla F$ en el punto es perpendicular a la superficie: úsalo como vector normal.`,
      r`El plano con normal $\langle A, B, C \rangle$ que pasa por $(x_0, y_0, z_0)$ es $A(x - x_0) + B(y - y_0) + C(z - z_0) = 0$.`,
    ],
    solution: [
      step(r`La superficie es el nivel $${k}$ de $F(x, y, z) = ${texP(s.f)}$. Calcula sus parciales.`, partialsTex(s.f, ['x', 'y', 'z'], 'F')),
      step(r`Evalúa en el punto: ese gradiente es el vector normal del plano tangente.`, r`\nabla F${ptex(s.p)} = ${vtex(s.g)}`, {
        prompt: r`¿Cuánto vale $F_z$ en el punto?`,
        answer: ans.num(s.g[2]),
      }),
      step(r`Usa la forma punto y normal del plano.`, `${pointForm} = 0`),
      step(r`Desarrolla, pasa las constantes a la derecha y simplifica.`, `${lhs.tex} = ${n.d}`),
    ],
    traps,
  };
}

function curvaNivel(rng: Rng, level: Level): Problem {
  const s = search(rng, false, twoVar(rng, level === 1 ? 1 : 2));
  const [gx, gy] = s.g;
  const k = evalP(s.f, s.p[0], s.p[1]);
  const common = gcd(Math.abs(gx), Math.abs(gy));
  const base = [
    step(r`Calcula las derivadas parciales.`, partialsTex(s.f, ['x', 'y'])),
    step(r`Evalúa en el punto. El gradiente es perpendicular a la curva de nivel que pasa por ahí.`, r`\nabla f${ptex(s.p)} = ${vtex(s.g)}`, {
      prompt: r`¿Cuánto vale $f_y$ en el punto?`,
      answer: ans.num(gy),
    }),
  ];
  if (level < 3) {
    const t = [-gy / common, gx / common];
    return {
      variant: 'curva-nivel',
      statement: r`Sea $f(x, y) = ${texP(s.f)}$. En el punto $${ptex(s.p)}$, da un vector no nulo que indique una dirección en la que la razón de cambio de $f$ sea **cero**.`,
      answer: ans.direction(t),
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`La derivada direccional es $\nabla f \cdot \mathbf u$. ¿Qué relación deben tener dos vectores para que su producto punto sea cero?`,
        r`Un vector perpendicular a $\langle a, b \rangle$ es $\langle -b, a \rangle$.`,
      ],
      solution: [
        ...base,
        step(
          r`Se necesita $\nabla f \cdot \mathbf v = 0$: intercambia las componentes del gradiente y cambia el signo de una${common > 1 ? ' (y simplifica, porque solo importa la dirección)' : ''}. Es la dirección tangente a la curva de nivel.`,
          r`\mathbf v = ${vtex(t)}`,
        ),
      ],
      traps: [{ answer: s.g.map(String), message: r`Ese es el gradiente: en esa dirección $f$ cambia **más** rápido. Busca un vector perpendicular a él.` }],
    };
  }
  const d = gx * s.p[0] + gy * s.p[1];
  const n = normalize(s.g, d);
  const lhs = linear(n.coefs);
  return {
    variant: 'curva-nivel',
    statement: r`Sea $f(x, y) = ${texP(s.f)}$. Halla la recta tangente, en el punto $${ptex(s.p)}$, a la curva de nivel de $f$ que pasa por ese punto. Escribe una ecuación de la recta.`,
    answer: ans.eq(lhs.ex, String(n.d), 'implicit', ['x', 'y']),
    oracle: { kind: 'tangent', implicit: `${exP(s.f)} - (${k})`, at: { x: s.p[0], y: s.p[1] } },
    seconds: 130,
    hints: [
      r`El gradiente en el punto es un vector normal a la curva de nivel.`,
      r`La recta con normal $\langle A, B \rangle$ que pasa por $(x_0, y_0)$ es $A(x - x_0) + B(y - y_0) = 0$.`,
    ],
    solution: [
      step(r`La curva de nivel que pasa por el punto es $f(x, y) = f${ptex(s.p)}$.`, r`${texP(s.f)} = ${k}`),
      ...base,
      step(r`Usa el gradiente como normal de la recta.`, `${pointNormal(s.g, s.p)} = 0`),
      step(r`Desarrolla, pasa las constantes a la derecha y simplifica.`, `${lhs.tex} = ${n.d}`),
    ],
    traps: n.d !== 0 ? [{ answer: `${lhs.ex} = 0`, message: r`Esa recta pasa por el origen. Debe pasar por el punto dado.` }] : [],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'gradiente-extremos/gradiente-aplicaciones',

  lesson: {
    intro: r`El gradiente no solo sirve para calcular derivadas direccionales. Apunta hacia donde la función **crece más rápido**, su magnitud dice cuánto, y es **perpendicular** a las curvas y superficies de nivel. Esa última propiedad da de inmediato el plano tangente a una superficie como una esfera o un elipsoide.`,

    visual: {
      text: r`En la primera figura, las curvas \verde{verdes} son niveles de $f(x, y) = x^{2} + y^{2}$. En $(1, 1)$ la flecha \rojo{roja} (el gradiente, dibujado a la mitad) sale en ángulo recto respecto a la recta \azul{azul} tangente a la curva: hacia donde apunta la \rojo{roja} subes más rápido, y a lo largo de la \azul{azul} no cambias de nivel.

En el espacio pasa igual. La esfera \azul{azul} es el nivel $x^{2} + y^{2} + z^{2} = 9$ y en el punto $(1, 2, 2)$ el \rojo{gradiente} es normal al plano \naranja{naranja} tangente:

$$\rojo{\nabla F} = \langle 2, 4, 4 \rangle \quad\Longrightarrow\quad \naranja{x + 2y + 2z = 9}$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-2.5, 3],
            equalAspect: true,
            contours: { expr: 'x^2 + y^2', levels: [1, 2, 4, 6], color: 'verde' },
            fns: [{ expr: '2 - x', color: 'azul' }],
            segments: [{ from: [1, 1], to: [2, 2], color: 'rojo', arrow: true, label: r`\nabla f` }],
            points: [{ x: 1, y: 1, color: 'gris' }],
            alt: 'Curvas de nivel circulares. En el punto uno coma uno hay una recta azul tangente y una flecha roja perpendicular a ella que apunta hacia afuera.',
          }),
          caption: r`El \rojo{gradiente} es perpendicular a la \azul{tangente} de la curva de nivel.`,
        },
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 5],
            surfaces: [
              { expr: 'sqrt(9 - x^2 - y^2)', color: 'azul' },
              { expr: '(9 - x - 2y)/2', color: 'naranja' },
            ],
            vectors: [{ from: [1, 2, 2], to: [1.5, 3, 3], color: 'rojo' }],
            points: [{ at: [1, 2, 2], color: 'rojo' }],
            alt: 'Media esfera azul de radio tres, un plano naranja que la toca en el punto uno, dos, dos y una flecha roja perpendicular al plano.',
          }),
          caption: r`El \naranja{plano tangente} tiene como normal el \rojo{gradiente}.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa otra vez en un cerro y en su mapa de curvas de nivel. Si quieres subir lo más rápido posible, no caminas de lado: caminas derecho hacia arriba. Esa dirección es la del gradiente. ' +
        'Y la rapidez con la que subes es la longitud del gradiente. Para bajar lo más rápido, caminas exactamente al revés. ' +
        'Ahora imagina que caminas sin subir ni bajar, siguiendo una curva de nivel. En ese caso vas de lado respecto al gradiente, formando un ángulo recto. ' +
        'Por eso el gradiente es perpendicular a las curvas de nivel, y con tres variables es perpendicular a las superficies de nivel. ' +
        'Eso regala el plano tangente: el gradiente en el punto es el vector normal del plano. Solo multiplicas cada componente por la diferencia entre su variable y la coordenada del punto, sumas todo e igualas a cero.',
      mnemonic: 'El gradiente sube lo más posible y cruza los niveles en ángulo recto.',
      selfTalk: '¿Cómo explicarías por qué la razón de cambio es cero cuando caminas perpendicular al gradiente?',
    },

    reading: {
      text: r`**Propiedad.** Si $f$ es diferenciable y $\nabla f \neq \mathbf 0$, entonces $D_{\mathbf u}f = \lVert \nabla f \rVert \cos\theta$, donde $\theta$ es el ángulo entre $\nabla f$ y $\mathbf u$. Por lo tanto:

- La máxima razón de cambio es $\lVert \nabla f \rVert$, en la dirección de $\nabla f$.
- La mínima es $-\lVert \nabla f \rVert$, en la dirección de $-\nabla f$.
- Es cero en las direcciones perpendiculares a $\nabla f$.

**Superficies de nivel.** Si $P$ está en $F(x, y, z) = k$ y $\nabla F(P) \neq \mathbf 0$, el plano tangente en $P = (x_0, y_0, z_0)$ es

$$F_x(P)(x - x_0) + F_y(P)(y - y_0) + F_z(P)(z - z_0) = 0 .$$

**Procedimiento.**

1. Escribe la superficie como $F(x, y, z) = k$.
2. Calcula $\nabla F$ y evalúalo en $P$.
3. Sustituye en la ecuación del plano y simplifica.

**Nota.** En dos variables, la misma fórmula sin el término en $z$ da la recta tangente a una curva de nivel.`,
      terms: [
        { term: 'Superficie de nivel', def: r`Puntos donde $F(x, y, z)$ vale una constante $k$.` },
        { term: 'Vector normal', def: r`Vector perpendicular a una superficie o a su plano tangente.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí $f(x, y) = x^{2} + 2y^{2}$. Mueve el punto con los deslizadores $p$ y $q$. Antes de cada movimiento, **predice** hacia dónde apuntará la flecha \rojo{roja} y si se alargará. Comprueba que siempre corta en ángulo recto a la curva \verde{verde}. Encuentra un punto donde el gradiente sea horizontal y otro donde sea vertical, y busca dónde su longitud es casi cero.`,
      explore: {
        params: [
          { name: 'p', min: -2, max: 2, step: 0.25, value: 1 },
          { name: 'q', min: -2, max: 2, step: 0.25, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-4.5, 4.5],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + 2*y^2 - (p^2 + 2*q^2)', color: 'verde' }],
          segments: [{ from: ['p', 'q'], to: ['1.5*p', '2*q'], color: 'rojo', arrow: true }],
          points: [{ x: 'p', y: 'q', color: 'azul' }],
          alt: 'Elipse de nivel que pasa por el punto elegido y una flecha roja, el gradiente, perpendicular a ella.',
        }),
        readouts: [
          { label: r`$f_x = 2p$`, expr: '2*p', decimals: 2 },
          { label: r`$f_y = 4q$`, expr: '4*q', decimals: 2 },
          { label: r`Máxima razón $\lVert \nabla f \rVert$`, expr: 'sqrt(4*p^2 + 16*q^2)', decimals: 2 },
        ],
        prompt: r`La flecha \rojo{roja} es el gradiente, dibujado a la cuarta parte de su tamaño.`,
      },
    },

    formulas: [
      r`\max D_{\mathbf u}f = \lVert \nabla f \rVert \text{ en la dirección de } \nabla f`,
      r`\nabla F(P) \cdot \langle x - x_0, y - y_0, z - z_0 \rangle = 0`,
    ],

    mistakes: [
      {
        wrong: r`La máxima razón de cambio es el vector $\nabla f$`,
        right: r`La **dirección** es $\nabla f$; la **razón** es el número $\lVert \nabla f \rVert$`,
        why: r`Se confunden las dos preguntas: hacia dónde (un vector) y qué tan rápido (un número).`,
      },
      {
        wrong: r`Plano tangente a $x^{2} + y^{2} + z^{2} = 9$ en $(1, 2, 2)$: $2x(x - 1) + 2y(y - 2) + 2z(z - 2) = 0$`,
        right: r`$2(x - 1) + 4(y - 2) + 4(z - 2) = 0$`,
        why: r`El gradiente se evalúa en el punto **antes** de armar el plano; los coeficientes son números, no expresiones.`,
      },
    ],

    realWorld: r`El agua escurre por una ladera siguiendo la dirección de máximo descenso, y muchos algoritmos que entrenan programas de inteligencia artificial avanzan contra el gradiente para reducir un error.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'maxima-razon':
        return maximaRazon(rng, level);
      case 'plano-nivel':
        return planoNivel(rng, level);
      default:
        return curvaNivel(rng, level);
    }
  },
});
