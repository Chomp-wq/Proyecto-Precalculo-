/**
 * Cilindros y superficies cuádricas: identificarlas por su ecuación y sus trazas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, table, Frac, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, SpaceSpec } from '@/core/types';

const VARIANTS = ['identificar', 'trazas', 'medidas', 'figura'] as const;
type Variant = (typeof VARIANTS)[number];

type Kind = 'elipsoide' | 'hip1' | 'hip2' | 'cono' | 'parabEl' | 'parabHip' | 'cilEl' | 'cilPar' | 'cilHip';

const NAMES_OF: Record<Kind, string> = {
  elipsoide: 'Elipsoide',
  hip1: 'Hiperboloide de una hoja',
  hip2: 'Hiperboloide de dos hojas',
  cono: 'Cono elíptico',
  parabEl: 'Paraboloide elíptico',
  parabHip: 'Paraboloide hiperbólico (silla de montar)',
  cilEl: 'Cilindro elíptico (o circular)',
  cilPar: 'Cilindro parabólico',
  cilHip: 'Cilindro hiperbólico',
};
const KINDS = Object.keys(NAMES_OF) as Kind[];

/** Superficies con las que más se confunde cada una. */
const CONFUSED: Record<Kind, Kind[]> = {
  elipsoide: ['hip1', 'hip2', 'cilEl', 'parabEl', 'cono'],
  hip1: ['hip2', 'cono', 'elipsoide', 'parabHip', 'cilHip'],
  hip2: ['hip1', 'cono', 'elipsoide', 'cilHip', 'parabHip'],
  cono: ['hip1', 'hip2', 'parabEl', 'elipsoide'],
  parabEl: ['parabHip', 'cono', 'cilPar', 'elipsoide'],
  parabHip: ['parabEl', 'hip1', 'cilHip', 'cilPar'],
  cilEl: ['elipsoide', 'cilHip', 'parabEl', 'cono'],
  cilPar: ['parabEl', 'parabHip', 'cilEl', 'cilHip'],
  cilHip: ['hip1', 'hip2', 'parabHip', 'cilEl'],
};

const XYZ = ['x', 'y', 'z'] as const;
type Axis = (typeof XYZ)[number];

/** `\frac{v^2}{a^2}` (o `v^2` si a = 1). */
const sq = (v: string, a: number): string => (a === 1 ? `${v}^{2}` : r`\frac{${v}^{2}}{${a * a}}`);

/** Suma de términos ya escritos, con signos (±1) limpios. */
function signed(terms: [sign: 1 | -1, body: string][]): string {
  return terms.map(([s, b], i) => (i === 0 ? (s < 0 ? `-${b}` : b) : `${s < 0 ? '-' : '+'} ${b}`)).join(' ');
}

/** Elige semiejes; `distinct` exige que no todos sean iguales. */
function semiAxes(rng: Rng): [number, number, number] {
  for (let i = 0; i < 50; i++) {
    const a = rng.int(1, 5);
    const b = rng.int(1, 5);
    const c = rng.int(1, 5);
    if (!(a === b && b === c)) return [a, b, c];
  }
  return [2, 3, 4];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: identificar por la ecuación                                    */
/* -------------------------------------------------------------------------- */

interface Surface {
  eq: string;
  /** Razón en palabras. */
  why: string;
  /** Ecuación reacomodada que se muestra en la solución (si difiere). */
  standard?: string;
}

/** Ecuación canónica con las variables en el orden [u, v, w] (w es el eje especial). */
function canonical(kind: Kind, [u, v, w]: Axis[], [a, b, c]: number[], sign: 1 | -1): string {
  const U = sq(u, a);
  const V = sq(v, b);
  const W = sq(w, c);
  const wl = sign < 0 ? `-${w}` : w;
  switch (kind) {
    case 'elipsoide':
      return `${signed([[1, U], [1, V], [1, W]])} = 1`;
    case 'hip1':
      return `${signed([[1, U], [1, V], [-1, W]])} = 1`;
    case 'hip2':
      return `${signed([[1, W], [-1, U], [-1, V]])} = 1`;
    case 'cono':
      return `${W} = ${signed([[1, U], [1, V]])}`;
    case 'parabEl':
      return `${wl} = ${signed([[1, U], [1, V]])}`;
    case 'parabHip':
      return `${wl} = ${signed([[1, U], [-1, V]])}`;
    case 'cilEl':
      return `${signed([[1, U], [1, V]])} = 1`;
    case 'cilPar':
      return `${wl} = ${U}`;
    case 'cilHip':
      return `${signed([[1, U], [-1, V]])} = 1`;
  }
}

/** La misma superficie multiplicada para quitar denominadores y con los términos reacomodados. */
function cleared(kind: Kind, [u, v, w]: Axis[], [a, b, c]: number[], sign: 1 | -1): string {
  const A = a * a;
  const B = b * b;
  const C = c * c;
  const L = lcm(lcm(A, B), C);
  const t = (k: number, x: string): [number, string] => [k, `${x}^{2}`];
  const wl = sign < 0 ? -1 : 1;
  switch (kind) {
    case 'elipsoide':
      return `${fmt.terms([t(L / A, u), t(L / B, v), t(L / C, w)])} = ${L}`;
    case 'hip1':
      return `${fmt.terms([t(L / A, u), t(L / B, v)])} = ${fmt.terms([[L, ''], t(L / C, w)])}`;
    case 'hip2':
      return `${fmt.terms([t(L / C, w)])} = ${fmt.terms([[L, ''], t(L / A, u), t(L / B, v)])}`;
    case 'cono':
      return `${fmt.terms([t(L / A, u), t(L / B, v), t(-L / C, w)])} = 0`;
    case 'parabEl':
    case 'parabHip': {
      const M = lcm(A, B);
      const q = kind === 'parabHip' ? -M / B : M / B;
      return `${fmt.terms([t(M / A, u), t(q, v), [-wl * M, w]])} = 0`;
    }
    case 'cilEl':
    case 'cilHip': {
      const M = lcm(A, B);
      return `${fmt.terms([t(M / A, u), t(kind === 'cilHip' ? -M / B : M / B, v)])} = ${M}`;
    }
    case 'cilPar':
      return `${fmt.terms([t(1, u), [-wl * A, w]])} = 0`;
  }
}

function lcm(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y) [x, y] = [y, x % y];
  return (a / x) * b;
}

const WHY: Record<Kind, string> = {
  elipsoide: 'Las tres variables están al cuadrado, los tres coeficientes tienen el mismo signo y hay una constante del mismo lado positivo: es cerrada en todas direcciones.',
  hip1: 'Las tres variables están al cuadrado y, con la constante positiva del otro lado, hay exactamente **un** signo negativo.',
  hip2: 'Las tres variables están al cuadrado y, con la constante positiva del otro lado, hay **dos** signos negativos.',
  cono: 'Las tres variables están al cuadrado, hay signos mezclados y la constante es $0$.',
  parabEl: 'Una variable aparece solo a la primera potencia y las otras dos al cuadrado con el **mismo** signo.',
  parabHip: 'Una variable aparece solo a la primera potencia y las otras dos al cuadrado con signos **contrarios**.',
  cilEl: 'Falta una variable y las otras dos forman una elipse o circunferencia: se repite a lo largo del eje de la variable que falta.',
  cilPar: 'Falta una variable y las otras dos forman una parábola que se repite a lo largo del eje ausente.',
  cilHip: 'Falta una variable y las otras dos forman una hipérbola que se repite a lo largo del eje ausente.',
};

/** Nivel 3: superficie con centro desplazado, con los binomios ya desarrollados. */
function shifted(rng: Rng): { kind: Kind; eq: string; standard: string } {
  const kind = rng.pick(['elipsoide', 'hip1', 'hip2', 'cono'] as const);
  const axis = rng.pick(XYZ);
  const [u, v] = XYZ.filter((q) => q !== axis);
  const p = rng.int(1, 4);
  let q = rng.int(1, 4);
  const s = rng.int(1, 3);
  if (p === q && q === s) q = q + 1;
  const signs: Record<Axis, number> = { x: 1, y: 1, z: 1 };
  const coef: Record<Axis, number> = { x: 1, y: 1, z: 1 };
  coef[u] = p;
  coef[v] = q;
  coef[axis] = s;
  if (kind === 'hip1' || kind === 'cono') signs[axis] = -1;
  if (kind === 'hip2') {
    signs[u] = -1;
    signs[v] = -1;
  }
  const R = kind === 'cono' ? 0 : p * q * s * rng.int(1, 2);
  const h: Record<Axis, number> = { x: rng.int(-3, 3), y: rng.int(-3, 3), z: rng.int(-3, 3) };
  if (h.x === 0 && h.y === 0) h.x = rng.sign() * rng.int(1, 3);
  const terms: [number, string][] = [];
  for (const a of XYZ) terms.push([signs[a] * coef[a], `${a}^{2}`]);
  for (const a of XYZ) terms.push([-2 * signs[a] * coef[a] * h[a], a]);
  const constant = XYZ.reduce((acc, a) => acc + signs[a] * coef[a] * h[a] * h[a], 0) - R;
  const eq = `${fmt.terms([...terms, [constant, '']])} = 0`;
  const standard = `${fmt.terms(
    XYZ.map((a) => [signs[a] * coef[a], h[a] === 0 ? `${a}^{2}` : `(${fmt.terms([[1, a], [-h[a], '']])})^{2}`] as [number, string]),
  )} = ${R}`;
  return { kind, eq, standard };
}

function identificar(rng: Rng, level: Level): Problem {
  let kind: Kind;
  let surface: Surface;
  if (level === 3) {
    const s = shifted(rng);
    kind = s.kind;
    surface = { eq: s.eq, why: WHY[kind], standard: s.standard };
  } else {
    kind = rng.pick(KINDS);
    const axes = level === 1 ? (['x', 'y', 'z'] as Axis[]) : rng.shuffle(XYZ);
    const dims = semiAxes(rng);
    const sign = level === 1 ? 1 : rng.sign();
    const std = canonical(kind, axes, dims, sign);
    if (level === 1) surface = { eq: std, why: WHY[kind] };
    else {
      const eq = cleared(kind, axes, dims, sign);
      surface = { eq, why: WHY[kind], standard: eq === std ? undefined : std };
    }
  }
  const distractors = rng.pickN(CONFUSED[kind], 3);
  const options = [kind, ...distractors].map((k) => NAMES_OF[k]);

  const solution: SolutionStep[] = [];
  if (level === 3) {
    solution.push(
      step(
        r`Hay términos lineales: completa el cuadrado en cada variable para encontrar el centro. No cambian el **tipo** de superficie, pero la constante que queda sí importa.`,
        surface.standard,
      ),
    );
  } else if (surface.standard) {
    solution.push(step(r`Reacomoda la ecuación en una forma conocida: despeja según haga falta y, si hay un término constante, divide entre él.`, surface.standard));
  } else {
    solution.push(step(r`La ecuación ya está en una forma conocida. Fíjate en qué variables aparecen, con qué exponente y con qué signos.`, surface.eq));
  }
  solution.push(
    step(r`Cuenta cuántas variables hay al cuadrado, cuántas a la primera potencia y cómo son los signos. ${surface.why}`),
    step(r`Por lo tanto, la superficie es: **${NAMES_OF[kind]}**.`),
  );

  return {
    variant: 'identificar',
    statement: r`¿Qué superficie representa la ecuación $${surface.eq}$?`,
    answer: ans.choice(options, 0),
    seconds: level === 3 ? 120 : 60,
    hints: [
      level === 3
        ? r`Completa cuadrados en las variables que tienen término lineal y compara con las formas canónicas.`
        : r`Mira si falta alguna variable, si alguna está solo a la primera potencia y cuántos signos negativos hay.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer una traza                                            */
/* -------------------------------------------------------------------------- */

type Trace = 'circulo' | 'elipse' | 'hiperbola' | 'parabola' | 'rectas' | 'punto' | 'vacio';
const TRACE_NAMES: Record<Trace, string> = {
  circulo: 'Una circunferencia',
  elipse: 'Una elipse que no es circunferencia',
  hiperbola: 'Una hipérbola',
  parabola: 'Una parábola',
  rectas: 'Dos rectas que se cortan',
  punto: 'Un solo punto',
  vacio: 'Ningún punto (no hay traza)',
};

function trazas(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['elipsoide', 'hip1', 'hip2', 'cono', 'parabEl', 'parabHip'] as const);
  const a = rng.int(1, 4);
  const b = rng.bool(0.35) ? a : rng.int(1, 4);
  const c = rng.int(1, 3);
  const eq = canonical(kind, ['x', 'y', 'z'], [a, b, kind === 'parabEl' || kind === 'parabHip' ? 1 : c], 1);
  const oval: Trace = a === b ? 'circulo' : 'elipse';

  // Plano de corte.
  const axis: Axis = level === 1 ? 'z' : rng.pick(['z', 'z', 'x'] as const);
  let k = 0;
  let trace: Trace = oval;
  let substituted = '';
  const U = sq('x', a);
  const V = sq('y', b);
  const rest = (value: Frac): string => fmt.num(value);
  if (axis === 'z') {
    switch (kind) {
      case 'elipsoide': {
        const where = level === 1 ? 0 : rng.pick([0, 1, 2]);
        k = where === 0 ? 0 : where === 1 ? rng.sign() * c : rng.sign() * (c + rng.int(1, 2));
        const value = Frac.of(c * c - k * k, c * c);
        trace = value.sign() > 0 ? oval : value.isZero() ? 'punto' : 'vacio';
        substituted = `${U} + ${V} = ${rest(value)}`;
        break;
      }
      case 'hip1': {
        k = level === 1 ? rng.int(0, 2) : rng.intNZ(-4, 4);
        substituted = `${U} + ${V} = ${rest(Frac.of(c * c + k * k, c * c))}`;
        trace = oval;
        break;
      }
      case 'hip2': {
        const where = level === 1 ? 2 : rng.pick([0, 1, 2]);
        k = where === 0 ? 0 : where === 1 ? rng.sign() * c : rng.sign() * (c + rng.int(1, 2));
        const value = Frac.of(k * k - c * c, c * c);
        trace = value.sign() > 0 ? oval : value.isZero() ? 'punto' : 'vacio';
        substituted = `${U} + ${V} = ${rest(value)}`;
        break;
      }
      case 'cono': {
        k = level === 1 ? rng.int(1, 4) : rng.bool(0.35) ? 0 : rng.intNZ(-4, 4);
        trace = k === 0 ? 'punto' : oval;
        substituted = `${U} + ${V} = ${rest(Frac.of(k * k, c * c))}`;
        break;
      }
      case 'parabEl': {
        k = level === 1 ? rng.int(1, 6) : rng.pick([0, rng.int(1, 6), -rng.int(1, 6)]);
        trace = k > 0 ? oval : k === 0 ? 'punto' : 'vacio';
        substituted = `${U} + ${V} = ${k}`;
        break;
      }
      case 'parabHip': {
        k = level === 1 || rng.bool(0.6) ? rng.intNZ(-6, 6) : 0;
        trace = k === 0 ? 'rectas' : 'hiperbola';
        substituted = `${U} - ${V} = ${k}`;
        break;
      }
    }
  } else {
    const onVertex = level === 3 && rng.bool(0.6);
    switch (kind) {
      case 'elipsoide': {
        k = onVertex ? rng.sign() * a : rng.pick([0, rng.sign() * (a + rng.int(1, 2))]);
        const value = Frac.of(a * a - k * k, a * a);
        const ovalYZ: Trace = b === c ? 'circulo' : 'elipse';
        trace = value.sign() > 0 ? ovalYZ : value.isZero() ? 'punto' : 'vacio';
        substituted = `${V} + ${sq('z', c)} = ${rest(value)}`;
        break;
      }
      case 'hip1': {
        k = onVertex ? rng.sign() * a : rng.pick([0, rng.sign() * (a + rng.int(1, 2))]);
        const value = Frac.of(a * a - k * k, a * a);
        trace = value.isZero() ? 'rectas' : 'hiperbola';
        substituted = `${V} - ${sq('z', c)} = ${rest(value)}`;
        break;
      }
      case 'hip2': {
        k = rng.int(-3, 3);
        trace = 'hiperbola';
        substituted = `${sq('z', c)} - ${V} = ${rest(Frac.of(a * a + k * k, a * a))}`;
        break;
      }
      case 'cono': {
        k = onVertex || rng.bool(0.3) ? 0 : rng.intNZ(-4, 4);
        trace = k === 0 ? 'rectas' : 'hiperbola';
        substituted = `${sq('z', c)} - ${V} = ${rest(Frac.of(k * k, a * a))}`;
        break;
      }
      case 'parabEl':
      case 'parabHip': {
        k = rng.int(-4, 4);
        trace = 'parabola';
        substituted = `z = ${fmt.terms([[Frac.of(k * k, a * a), ''], [kind === 'parabEl' ? 1 : -1, V]])}`;
        break;
      }
    }
  }

  const pool: Trace[] = (['circulo', 'elipse', 'hiperbola', 'parabola', 'rectas', 'punto', 'vacio'] as Trace[]).filter(
    // Una circunferencia es un caso de elipse: no se ofrecen juntas como si se excluyeran.
    (t) => t !== trace && !(trace === 'circulo' && t === 'elipse'),
  );
  const options = [trace, ...rng.pickN(pool, 3)].map((t) => TRACE_NAMES[t]);
  const explain: Record<Trace, string> = {
    circulo: 'La suma de dos cuadrados con el mismo denominador igual a un número positivo es una **circunferencia**.',
    elipse: 'La suma de dos cuadrados con denominadores distintos igual a un número positivo es una **elipse**.',
    hiperbola: 'Una diferencia de cuadrados igual a un número distinto de $0$ es una **hipérbola**.',
    parabola: 'Una variable aparece a la primera potencia y la otra al cuadrado: es una **parábola**.',
    rectas: 'Una diferencia de cuadrados igual a $0$ se factoriza en dos ecuaciones lineales: **dos rectas** que se cortan.',
    punto: 'Una suma de cuadrados solo puede valer $0$ si ambos son $0$: es **un solo punto**.',
    vacio: 'Una suma de cuadrados nunca es negativa: **no hay puntos**.',
  };

  return {
    variant: 'trazas',
    statement: r`¿Cuál es la traza de la superficie $${eq}$ en el plano $${axis} = ${k}$?`,
    answer: ans.choice(options, 0),
    seconds: 90,
    hints: [r`Sustituye $${axis} = ${k}$ y mira qué ecuación queda en las otras dos variables.`],
    solution: [
      step(r`La traza es la intersección de la superficie con el plano: sustituye $${axis} = ${k}$.`, substituted),
      step(explain[trace]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: medidas de una traza (respuesta abierta)                       */
/* -------------------------------------------------------------------------- */

/** √(n/d) como respuesta: fracción exacta o radical. */
function root(n: number, d: number) {
  const f = Frac.of(n, d);
  if (isPerfectSquare(f.n) && isPerfectSquare(f.d)) return ans.frac(Math.sqrt(f.n), Math.sqrt(f.d));
  return ans.exact(ex.sqrtFrac(f.n, f.d));
}

function medidas(rng: Rng, level: Level): Problem {
  const a = rng.int(2, 6);

  if (level === 1) {
    const k = rng.int(2, 12);
    const eq = `z = ${signed([[1, sq('x', a)], [1, sq('y', a)]])}`;
    return {
      variant: 'medidas',
      statement: r`La traza del paraboloide $${eq}$ en el plano $z = ${k}$ es una circunferencia. ¿Cuál es su radio? Da el valor exacto.`,
      answer: root(a * a * k, 1),
      oracle: { kind: 'value', expr: `${a}*sqrt(${k})` },
      seconds: 70,
      hints: [r`Sustituye $z = ${k}$ y lleva la ecuación a la forma $x^2 + y^2 = R^2$.`],
      solution: [
        step(r`La traza se obtiene al sustituir $z = ${k}$.`, `${k} = ${signed([[1, sq('x', a)], [1, sq('y', a)]])}`),
        step(r`Multiplica por $${a * a}$ para quitar el denominador y reconocer la circunferencia.`, `x^{2} + y^{2} = ${a * a * k}`, {
          prompt: r`Si la traza es la circunferencia $x^{2} + y^{2} = R^{2}$, ¿cuánto vale $R^2$?`,
          answer: ans.num(a * a * k),
        }),
        step(r`El radio es la raíz cuadrada del lado derecho.`, `R = ${fmt.sqrt(a * a * k)}`),
      ],
    };
  }

  if (level === 2) {
    const kind = rng.pick(['hip1', 'elipsoide', 'hip2'] as const);
    let c = rng.int(2, 5);
    let k = rng.intNZ(-6, 6);
    if (kind === 'elipsoide') {
      c = rng.int(3, 6);
      k = rng.sign() * rng.int(1, c - 1);
    }
    if (kind === 'hip2') {
      c = rng.int(1, 4);
      k = rng.sign() * (c + rng.int(1, 3));
    }
    const eq = canonical(kind, ['x', 'y', 'z'], [a, a, c], 1);
    const num = kind === 'hip1' ? c * c + k * k : kind === 'elipsoide' ? c * c - k * k : k * k - c * c;
    const value = Frac.of(num, c * c);
    const R2 = value.mul(a * a);
    const before =
      kind === 'hip1'
        ? `${sq('x', a)} + ${sq('y', a)} = 1 + ${fmt.frac(k * k, c * c)}`
        : kind === 'elipsoide'
          ? `${sq('x', a)} + ${sq('y', a)} = 1 - ${fmt.frac(k * k, c * c)}`
          : `${sq('x', a)} + ${sq('y', a)} = ${fmt.frac(k * k, c * c)} - 1`;
    return {
      variant: 'medidas',
      statement: r`La traza de la superficie $${eq}$ en el plano $z = ${k}$ es una circunferencia. ¿Cuál es su radio? Da el valor exacto.`,
      answer: root(R2.n, R2.d),
      oracle: {
        kind: 'value',
        expr:
          kind === 'hip1'
            ? `${a}*sqrt(1 + (${k})^2/${c * c})`
            : kind === 'elipsoide'
              ? `${a}*sqrt(1 - (${k})^2/${c * c})`
              : `${a}*sqrt((${k})^2/${c * c} - 1)`,
      },
      seconds: 100,
      hints: [r`Sustituye $z = ${k}$, pasa la constante al lado derecho y multiplica por $${a * a}$.`],
      solution: [
        step(r`Sustituye $z = ${k}$ y deja los términos con $x$ y $y$ solos.`, before),
        step(r`Calcula el lado derecho.`, `${sq('x', a)} + ${sq('y', a)} = ${fmt.num(value)}`, {
          prompt: r`¿Cuánto vale el lado derecho?`,
          answer: ans.frac(value.n, value.d),
        }),
        step(r`Multiplica por $${a * a}$ y saca la raíz cuadrada: eso es el radio.`, `x^{2} + y^{2} = ${fmt.num(R2)} \\quad\\Longrightarrow\\quad R = ${fmt.sqrtFrac(R2.n, R2.d)}`),
      ],
    };
  }

  // Nivel 3: traza elíptica, los dos semiejes.
  let b = rng.int(2, 6);
  if (b === a) b = a === 6 ? 2 : a + 1;
  const c = rng.int(1, 4);
  const k = rng.intNZ(-5, 5);
  const value = Frac.of(c * c + k * k, c * c);
  const A2 = value.mul(a * a);
  const B2 = value.mul(b * b);
  const eq = canonical('hip1', ['x', 'y', 'z'], [a, b, c], 1);
  return {
    variant: 'medidas',
    statement: r`La traza del hiperboloide $${eq}$ en el plano $z = ${k}$ es una elipse. ¿Cuánto miden sus semiejes? Da valores exactos.`,
    answer: ans.multi([
      [r`Semieje en la dirección de $x$`, root(A2.n, A2.d)],
      [r`Semieje en la dirección de $y$`, root(B2.n, B2.d)],
    ]),
    oracle: [
      { kind: 'value', expr: `${a}*sqrt(1 + (${k})^2/${c * c})`, part: 0 },
      { kind: 'value', expr: `${b}*sqrt(1 + (${k})^2/${c * c})`, part: 1 },
    ],
    seconds: 150,
    hints: [
      r`Sustituye $z = ${k}$ y divide para que el lado derecho sea $1$.`,
      r`En $\frac{x^2}{A^2} + \frac{y^2}{B^2} = 1$ los semiejes son $A$ y $B$.`,
    ],
    solution: [
      step(r`Sustituye $z = ${k}$ y pasa la constante a la derecha.`, `${sq('x', a)} + ${sq('y', b)} = ${fmt.num(value)}`, {
        prompt: r`Al sustituir $z = ${k}$ y pasar la constante a la derecha, ¿cuánto vale el lado derecho?`,
        answer: ans.frac(value.n, value.d),
      }),
      step(
        r`Divide ambos lados entre $${fmt.num(value)}$ para tener $1$ a la derecha: cada denominador queda multiplicado por ese número.`,
        r`\frac{x^{2}}{${fmt.num(A2)}} + \frac{y^{2}}{${fmt.num(B2)}} = 1`,
      ),
      step(r`Los semiejes son las raíces cuadradas de los denominadores.`, r`A = ${fmt.sqrtFrac(A2.n, A2.d)}, \qquad B = ${fmt.sqrtFrac(B2.n, B2.d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la figura                                            */
/* -------------------------------------------------------------------------- */

type Color = 'azul' | 'verde' | 'morado' | 'naranja';
type Curve = NonNullable<SpaceSpec['curves']>[number];

const TAU: [number, number] = [0, 6.2832];

const circle = (rx: number, ry: number, z: number, color: Color): Curve => ({
  x: `${rx}*cos(t)`,
  y: `${ry}*sin(t)`,
  z: `${z}`,
  t: TAU,
  color,
});

/** Ángulos (cos, sin) de 8 meridianos. */
const MERIDIANS: [string, string][] = Array.from({ length: 8 }, (_, i) => [
  `cos(${i}*pi/4)`,
  `sin(${i}*pi/4)`,
]);

const BOX = { x: [-5, 5] as [number, number], y: [-5, 5] as [number, number] };

interface Shape {
  kind: Kind;
  eq: string;
  figure: SpaceSpec;
  seen: string;
}

/** Superficie con su dibujo. `s` es el tamaño (semieje) de la sección. */
function shape(kind: Kind, s: number, color: Color, sign: 1 | -1): Shape {
  const eq = canonical(kind, ['x', 'y', 'z'], [s, s, 1], sign);
  switch (kind) {
    case 'elipsoide': {
      const c = 2;
      const curves: Curve[] = [-1.6, -1, 0, 1, 1.6].map((z) => {
        const rad = s * Math.sqrt(1 - (z * z) / (c * c));
        return circle(Number(rad.toFixed(4)), Number(rad.toFixed(4)), z, color);
      });
      for (const [co, si] of MERIDIANS.slice(0, 4)) {
        curves.push({ x: `${s}*sin(t)*${co}`, y: `${s}*sin(t)*${si}`, z: `${c}*cos(t)`, t: TAU, color });
      }
      return {
        kind,
        eq: canonical(kind, ['x', 'y', 'z'], [s, s, c], 1),
        figure: space({ ...BOX, z: [-3, 3], curves, alt: 'Superficie cerrada y ovalada, formada por circunferencias y meridianos.' }),
        seen: 'es una superficie cerrada: todas sus secciones son curvas cerradas y termina arriba y abajo en un punto',
      };
    }
    case 'hip1':
    case 'hip2':
    case 'cono': {
      const curves: Curve[] = [];
      const levels = kind === 'hip2' ? [1.25, 2, 3] : kind === 'cono' ? [1, 2, 3] : [0, 1.5, 3];
      const radius = (z: number): number => s * (kind === 'hip1' ? Math.sqrt(1 + (z * z) / 4) : kind === 'hip2' ? Math.sqrt(z * z - 1) : z / 2);
      const all = kind === 'hip1' ? [-3, -1.5, 0, 1.5, 3] : [...levels.map((z) => -z), ...levels];
      for (const z of all) {
        const rad = Number(radius(z).toFixed(4));
        curves.push(circle(rad, rad, z, color));
      }
      for (const [co, si] of MERIDIANS) {
        if (kind === 'hip1') curves.push({ x: `${s}*sqrt(1 + t^2/4)*${co}`, y: `${s}*sqrt(1 + t^2/4)*${si}`, z: 't', t: [-3, 3], color });
        else if (kind === 'cono') curves.push({ x: `${s}*t/2*${co}`, y: `${s}*t/2*${si}`, z: 't', t: [-3, 3], color });
        else
          for (const side of ['', '-']) {
            curves.push({ x: `${s}*sqrt(t^2 - 1)*${co}`, y: `${s}*sqrt(t^2 - 1)*${si}`, z: `${side}t`, t: [1, 3], color });
          }
      }
      const c = kind === 'hip2' ? 1 : 2;
      return {
        kind,
        eq: canonical(kind, ['x', 'y', 'z'], [s, s, c], 1),
        figure: space({
          x: [-9, 9],
          y: [-9, 9],
          z: [-3, 3],
          curves,
          alt:
            kind === 'hip1'
              ? 'Superficie de una sola pieza, con una cintura circular a media altura que se ensancha hacia arriba y hacia abajo.'
              : kind === 'hip2'
                ? 'Superficie formada por dos piezas separadas, como dos tazones, uno arriba y otro abajo.'
                : 'Superficie con dos conos de lados rectos que se tocan en sus puntas en el origen.',
        }),
        seen:
          kind === 'hip1'
            ? 'es de una sola pieza y en $z = 0$ tiene una cintura que no se cierra en un punto'
            : kind === 'hip2'
              ? 'tiene dos piezas separadas: no hay puntos cerca de $z = 0$'
              : 'sus perfiles verticales son rectas que se cruzan en el origen',
      };
    }
    case 'parabEl': {
      const zs: [number, number] = sign > 0 ? [0, 6] : [-6, 0];
      const expr = `${sign < 0 ? '-' : ''}(x^2 + y^2)/${s * s}`;
      return {
        kind,
        eq,
        figure: space({
          x: [-2.4 * s, 2.4 * s],
          y: [-2.4 * s, 2.4 * s],
          z: zs,
          surfaces: [{ expr, color }],
          alt: `Superficie en forma de tazón que abre hacia ${sign > 0 ? 'arriba' : 'abajo'}, con su vértice en el origen.`,
        }),
        seen: `es un tazón: secciones horizontales cerradas y secciones verticales en forma de parábola que abren hacia ${sign > 0 ? 'arriba' : 'abajo'}`,
      };
    }
    case 'parabHip': {
      return {
        kind,
        eq,
        figure: space({
          x: [-2 * s, 2 * s],
          y: [-2 * s, 2 * s],
          z: [-4, 4],
          surfaces: [{ expr: `${sign < 0 ? '-' : ''}(x^2 - y^2)/${s * s}`, color }],
          alt: 'Superficie en forma de silla de montar: sube en una dirección y baja en la otra.',
        }),
        seen: 'es una silla de montar: un corte vertical es una parábola hacia arriba y el corte perpendicular, una parábola hacia abajo',
      };
    }
    case 'cilPar': {
      return {
        kind,
        eq,
        figure: space({
          x: [-2.4 * s, 2.4 * s],
          y: [-4, 4],
          z: sign > 0 ? [0, 6] : [-6, 0],
          surfaces: [{ expr: `${sign < 0 ? '-' : ''}x^2/${s * s}`, color }],
          alt: `Superficie como un canal que abre hacia ${sign > 0 ? 'arriba' : 'abajo'}: la misma parábola repetida a lo largo del eje y.`,
        }),
        seen: 'es la misma parábola repetida a lo largo de un eje',
      };
    }
    case 'cilEl':
    case 'cilHip': {
      const curves: Curve[] = [];
      for (const z of [-3, 0, 3]) {
        if (kind === 'cilEl') curves.push(circle(s, s, z, color));
        else
          for (const side of ['', '-']) {
            curves.push({ x: `${side}${s}*sqrt(1 + t^2/${s * s})`, y: 't', z: `${z}`, t: [-4, 4], color });
          }
      }
      if (kind === 'cilEl') {
        for (const [co, si] of MERIDIANS) curves.push({ x: `${s}*${co}`, y: `${s}*${si}`, z: 't', t: [-3, 3], color });
      } else {
        for (const side of ['', '-']) {
          for (const y of [-4, -2, 0, 2, 4]) {
            curves.push({ x: `${side}${s}*sqrt(1 + ${y * y}/${s * s})`, y: `${y}`, z: 't', t: [-3, 3], color });
          }
        }
      }
      return {
        kind,
        eq,
        figure: space({
          x: kind === 'cilEl' ? [-5, 5] : [-8, 8],
          y: [-5, 5],
          z: [-3, 3],
          curves,
          alt:
            kind === 'cilEl'
              ? 'Tubo vertical de sección circular.'
              : 'Dos láminas verticales curvas y separadas, cuya sección horizontal es una hipérbola.',
        }),
        seen:
          kind === 'cilEl'
            ? 'es la misma circunferencia repetida a todas las alturas'
            : 'es la misma hipérbola repetida a todas las alturas',
      };
    }
  }
}

function figura(rng: Rng, level: Level): Problem {
  const kinds: Kind[] =
    level === 1 ? ['elipsoide', 'parabEl', 'parabHip', 'cilEl', 'cilPar', 'cono'] : KINDS;
  const kind = rng.pick(kinds);
  const s = rng.int(1, 3);
  const color = rng.pick(['azul', 'verde', 'morado', 'naranja'] as const);
  const sign: 1 | -1 = level === 1 ? 1 : rng.sign();
  const sh = shape(kind, s, color, sign);
  const others = rng.pickN(
    KINDS.filter((k) => k !== kind),
    3,
  );
  const equations = [sh.eq, ...others.map((k) => shape(k, s, color, sign).eq)].map((e) => `$${e}$`);

  return {
    variant: 'figura',
    statement: r`¿Cuál de estas ecuaciones corresponde a la superficie de la figura? Puedes girarla.`,
    figure: sh.figure,
    answer: ans.choice(equations, 0),
    seconds: 90,
    hints: [r`Imagina las trazas: ¿qué curva ves al cortar con planos horizontales? ¿Y con planos verticales?`],
    solution: [
      step(r`Observa la forma: la superficie ${sh.seen}.`),
      step(r`Es un ejemplo de: **${NAMES_OF[kind]}**. ${WHY[kind]}`),
      step(r`La ecuación con esa estructura es:`, sh.eq),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'espacio/cilindros-cuadricas',

  lesson: {
    intro: r`Una ecuación en $x$, $y$, $z$ describe una superficie. Si le falta una variable, es un **cilindro**: una curva repetida a lo largo de un eje. Si es de segundo grado, es una **cuádrica**, la versión en el espacio de las cónicas. Para reconocerla se cortan **trazas**: secciones con planos paralelos a los planos coordenados.`,

    visual: {
      text: r`Compara las tres figuras. En el \azul{paraboloide} $\azul{z = x^2 + y^2}$ los cortes horizontales son circunferencias. En la \verde{silla} $\verde{z = x^2 - y^2}$ un corte vertical sube y el otro baja. En el \morado{cilindro parabólico} $\morado{z = x^2}$ falta la $y$: la misma parábola se repite a lo largo de ese eje.

La tabla resume cómo leer los signos.`,
      figures: [
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 4],
            surfaces: [{ expr: 'x^2 + y^2', color: 'azul' }],
            alt: 'Paraboloide en forma de tazón azul que abre hacia arriba desde el origen.',
          }),
          caption: r`\azul{Paraboloide elíptico}: cortes horizontales cerrados.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [-4, 4],
            surfaces: [{ expr: 'x^2 - y^2', color: 'verde' }],
            alt: 'Superficie verde en forma de silla de montar.',
          }),
          caption: r`\verde{Paraboloide hiperbólico}: los cortes horizontales son hipérbolas.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 4],
            surfaces: [{ expr: 'x^2', color: 'morado' }],
            alt: 'Canal morado: la misma parábola repetida a lo largo del eje y.',
          }),
          caption: r`\morado{Cilindro parabólico}: falta la variable $y$.`,
        },
        {
          figure: table({
            headers: ['Ecuación', 'Superficie'],
            rows: [
              [r`$\frac{x^2}{a^2} + \frac{y^2}{b^2} + \frac{z^2}{c^2} = 1$`, 'Elipsoide'],
              [r`$\frac{x^2}{a^2} + \frac{y^2}{b^2} - \frac{z^2}{c^2} = 1$`, 'Hiperboloide de una hoja'],
              [r`$-\frac{x^2}{a^2} - \frac{y^2}{b^2} + \frac{z^2}{c^2} = 1$`, 'Hiperboloide de dos hojas'],
              [r`$\frac{z^2}{c^2} = \frac{x^2}{a^2} + \frac{y^2}{b^2}$`, 'Cono'],
              [r`$z = \frac{x^2}{a^2} + \frac{y^2}{b^2}$`, 'Paraboloide elíptico'],
              [r`$z = \frac{x^2}{a^2} - \frac{y^2}{b^2}$`, 'Paraboloide hiperbólico'],
            ],
            alt: 'Tabla con las seis formas canónicas de las cuádricas y su nombre.',
          }),
          caption: r`Con la constante igual a $1$: cero negativos, elipsoide; uno, una hoja; dos, dos hojas.`,
        },
      ],
    },

    auditory: {
      script:
        'Para conocer una superficie, rebánala como si fuera una fruta y mira la forma de cada rebanada. Esas rebanadas se llaman trazas. ' +
        'Si en la ecuación falta una letra, no hay que pensar mucho: es un cilindro, la misma curva repetida una y otra vez a lo largo del eje que falta. ' +
        'Si las tres letras están al cuadrado y la constante es uno, cuenta los signos negativos. Ninguno: un elipsoide, como un balón. ' +
        'Uno: un hiperboloide de una hoja, como una torre de enfriamiento. Dos: un hiperboloide de dos hojas, dos tazones separados. ' +
        'Si la constante es cero y los signos están mezclados, es un cono. ' +
        'Y si una letra aparece sin cuadrado, es un paraboloide: con signos iguales es un tazón, con signos contrarios es una silla de montar.',
      mnemonic: 'Falta una letra, cilindro; letra sin cuadrado, paraboloide.',
      selfTalk: '¿Cómo distinguirías un tazón de una silla de montar mirando solo la ecuación?',
    },

    reading: {
      text: r`**Cilindro.** Si la ecuación no contiene una variable, la superficie consta de todas las rectas paralelas a ese eje que pasan por la curva dada.

**Cuádrica.** Superficie de ecuación de segundo grado en $x$, $y$, $z$. Las formas canónicas tienen centro o vértice en el origen; con términos lineales, completa cuadrados para trasladarlas.

**Traza.** Intersección de la superficie con un plano como $z = k$, $x = k$ o $y = k$: se sustituye y queda una cónica.

**Procedimiento para identificar.**

1. ¿Falta una variable? Es un cilindro; nómbralo según la curva.
2. ¿Una variable está solo a la primera potencia? Es un paraboloide: elíptico si los otros cuadrados tienen el mismo signo, hiperbólico si son contrarios.
3. Si las tres están al cuadrado, lleva la constante a la derecha. Si es $0$ con signos mezclados, es un cono; si es $1$, cuenta los negativos: $0$ elipsoide, $1$ una hoja, $2$ dos hojas.

**Nota.** El eje de la superficie es el de la variable «diferente»: el signo distinto o el exponente $1$.`,
      terms: [
        { term: 'Cilindro', def: r`Superficie formada por rectas paralelas que recorren una curva.` },
        { term: 'Traza', def: r`Curva en que un plano corta a una superficie.` },
        { term: 'Cuádrica', def: r`Superficie descrita por una ecuación de segundo grado.` },
      ],
    },

    kinesthetic: {
      activity: r`Vas a rebanar el hiperboloide $x^2 + y^2 - z^2 = 1$ con planos $x = k$. Antes de mover el deslizador, **predice** qué curva saldrá con $k = 0$, con $k = 1$ y con $k = 2$. Muévelo y comprueba. ¿En qué valor la hipérbola se convierte en dos rectas? ¿Hacia dónde abre la hipérbola antes y después?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -2, max: 2, step: 0.5, value: 0 }],
        graph: graph({
          x: [-5, 5],
          y: [-5, 5],
          equalAspect: true,
          xLabel: 'y',
          yLabel: 'z',
          implicit: [{ expr: 'x^2 - y^2 - 1 + k^2', color: 'azul' }],
          alt: 'Traza del hiperboloide en el plano x igual a k, dibujada con los ejes y y z.',
        }),
        readouts: [{ label: r`Lado derecho de $y^2 - z^2 = 1 - k^2$`, expr: '1 - k^2', decimals: 2 }],
        prompt: r`La \azul{curva azul} es $y^2 - z^2 = 1 - k^2$. Encuentra los valores de $k$ donde cambia de tipo.`,
      },
    },

    formulas: [
      r`\frac{x^2}{a^2} + \frac{y^2}{b^2} + \frac{z^2}{c^2} = 1`,
      r`\frac{x^2}{a^2} + \frac{y^2}{b^2} - \frac{z^2}{c^2} = 1`,
      r`\frac{z^2}{c^2} = \frac{x^2}{a^2} + \frac{y^2}{b^2}`,
      r`z = \frac{x^2}{a^2} \pm \frac{y^2}{b^2}`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 + y^2 = 4$ es una circunferencia.`,
        right: r`En el espacio es un **cilindro** circular alrededor del eje $z$.`,
        why: r`La $z$ no aparece, así que puede tomar cualquier valor: la circunferencia se repite a todas las alturas.`,
      },
      {
        wrong: r`$z^2 - x^2 - y^2 = 1$ es un hiperboloide de una hoja porque tiene un solo término positivo.`,
        right: r`Tiene **dos** términos negativos con la constante $1$: es de dos hojas.`,
        why: r`Se cuentan los signos negativos después de dejar la constante positiva a la derecha.`,
      },
      {
        wrong: r`$z = x^2 - y^2$ es un hiperboloide.`,
        right: r`Es un paraboloide hiperbólico.`,
        why: r`Los hiperboloides tienen las tres variables al cuadrado; aquí $z$ está a la primera potencia.`,
      },
    ],

    realWorld: r`Las antenas parabólicas son paraboloides, las torres de enfriamiento son hiperboloides de una hoja y muchos techos ligeros tienen forma de silla de montar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'trazas':
        return trazas(rng, level);
      case 'medidas':
        return medidas(rng, level);
      case 'figura':
        return figura(rng, level);
      default:
        return identificar(rng, level);
    }
  },
});
