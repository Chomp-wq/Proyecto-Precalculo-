/**
 * Dominio de una función: hallarlo algebraicamente en funciones con cocientes y raíces,
 * y escribirlo en notación de intervalos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, Frac, Poly } from '@/content/kit';
import type { NumberLineSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['cociente', 'raiz', 'combinado', 'excluidos'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Intervalos                                                                 */
/* -------------------------------------------------------------------------- */

interface Iv {
  lo: Frac | null; // null = -∞
  hi: Frac | null; // null = +∞
  loC: boolean;
  hiC: boolean;
}

const F = (n: number | Frac): Frac => (n instanceof Frac ? n : Frac.of(n));

const ivEx = (i: Iv): string => ex.interval(i.lo === null ? '-inf' : i.lo, i.hi === null ? 'inf' : i.hi, i.loC, i.hiC);
const ivTex = (i: Iv): string => fmt.interval(i.lo === null ? '-inf' : i.lo, i.hi === null ? 'inf' : i.hi, i.loC, i.hiC);
const isAllReals = (ivs: Iv[]): boolean => ivs.length === 1 && ivs[0].lo === null && ivs[0].hi === null;
const domEx = (ivs: Iv[]): string => (isAllReals(ivs) ? 'R' : ex.union(...ivs.map(ivEx)));
const domTex = (ivs: Iv[]): string => (isAllReals(ivs) ? r`\R` : fmt.union(...ivs.map(ivTex)));

/** Quita de un intervalo base los puntos excluidos (ordena y recorta). */
function splitExcluding(base: Iv, excluded: Frac[]): Iv[] {
  const out: Iv[] = [];
  let cur: Iv = { ...base };
  const sorted = [...excluded].sort((a, b) => a.cmp(b));
  for (const e of sorted) {
    const aboveLo = cur.lo === null || e.cmp(cur.lo) > 0;
    const belowHi = cur.hi === null || e.cmp(cur.hi) < 0;
    if (aboveLo && belowHi) {
      out.push({ lo: cur.lo, hi: e, loC: cur.loC, hiC: false });
      cur = { lo: e, hi: cur.hi, loC: false, hiC: cur.hiC };
    } else if (cur.lo !== null && e.equals(cur.lo)) {
      cur = { ...cur, loC: false };
    } else if (cur.hi !== null && e.equals(cur.hi)) {
      cur = { ...cur, hiC: false };
    }
  }
  out.push(cur);
  return out;
}

const REALS: Iv = { lo: null, hi: null, loC: false, hiC: false };

/** Recta numérica con el dominio sombreado (verde) y los valores excluidos como puntos abiertos (rojo). */
function domainLine(ivs: Iv[], marks: Frac[], alt: string): NumberLineSpec {
  const pts = [...ivs.flatMap((i) => [i.lo, i.hi]).filter((v): v is Frac => v !== null), ...marks].map((v) => v.toNumber());
  const lo = Math.floor(Math.min(...pts, 0)) - 2;
  const hi = Math.ceil(Math.max(...pts, 0)) + 2;
  return numberline({
    range: [lo, hi],
    intervals: ivs.map((i) => ({
      from: i.lo === null ? ('-inf' as const) : i.lo.toNumber(),
      to: i.hi === null ? ('inf' as const) : i.hi.toNumber(),
      fromClosed: i.loC,
      toClosed: i.hiC,
      color: 'verde' as const,
    })),
    points: marks.map((m) => ({ x: m.toNumber(), open: true, color: 'rojo' as const, label: fmt.num(m) })),
    alt,
  });
}

/** Número en texto plano para descripciones accesibles (sin LaTeX). */
const plain = (v: Frac): string => (v.isInt() ? `${v.n}` : `${v.n} sobre ${v.d}`);

const factorTex = (rt: number): string => (rt === 0 ? 'x' : `(${fmt.terms([[1, 'x'], [-rt, '']])})`);

/* -------------------------------------------------------------------------- */
/*  Denominadores                                                              */
/* -------------------------------------------------------------------------- */

interface Den {
  /** Denominador tal como se muestra. */
  dTex: string;
  /** Denominador en sintaxis del motor. */
  dEx: string;
  /** Factorización mostrada en la solución (o null si ya es lineal). */
  factored: string | null;
  /** Raíces reales distintas, ordenadas. */
  roots: Frac[];
  /** Explicación de por qué no hay raíces (cuando roots está vacío). */
  noRoots?: string;
  /** Una raíz entera que puede aparecer también en el numerador (para la trampa de simplificar). */
  common?: number;
}

type DenKind = 'lineal' | 'dif-cuad' | 'trinomio' | 'tres' | 'doble' | 'sin';

function makeDen(rng: Rng, kind: DenKind, level: Level): Den {
  switch (kind) {
    case 'lineal': {
      const a = level === 1 ? 1 : rng.pick([2, 3, 4, -2, -3]);
      const b = rng.intNZ(-9, 9);
      const rt = Frac.of(-b, a);
      return {
        dTex: fmt.linear(a, b),
        dEx: ex.linear(a, b),
        factored: null,
        roots: [rt],
        common: rt.isInt() ? rt.n : undefined,
      };
    }
    case 'dif-cuad': {
      const k = rng.int(2, 7);
      return {
        dTex: fmt.terms([[1, 'x^{2}'], [-k * k, '']]),
        dEx: ex.terms([[1, 'x^2'], [-k * k, '']]),
        factored: `(x - ${k})(x + ${k})`,
        roots: [F(-k), F(k)],
        common: rng.pick([k, -k]),
      };
    }
    case 'trinomio': {
      const [r1, r2] = rng.distinctInts(2, -7, 7);
      const rs = [r1, r2].sort((a, b) => a - b);
      const p = Poly.fromRoots(rs);
      return {
        dTex: p.toLatex('x'),
        dEx: p.toExpr('x'),
        factored: `${factorTex(rs[0])}${factorTex(rs[1])}`,
        roots: rs.map(F),
        common: rng.pick(rs),
      };
    }
    case 'tres': {
      const k = rng.int(2, 5);
      let rt = rng.intNZ(-6, 6);
      while (Math.abs(rt) === k) rt = rng.intNZ(-6, 6);
      const rs = [rt, k, -k].sort((a, b) => a - b);
      return {
        dTex: `${factorTex(rt)}(x^{2} - ${k * k})`,
        dEx: `(x - (${rt}))(x^2 - ${k * k})`,
        factored: `${factorTex(rt)}(x - ${k})(x + ${k})`,
        roots: rs.map(F),
      };
    }
    case 'doble': {
      const a = rng.intNZ(-6, 6);
      return {
        dTex: `${factorTex(a)}^{2}`,
        dEx: `(x - (${a}))^2`,
        factored: null,
        roots: [F(a)],
        common: a,
      };
    }
    default: {
      const k = rng.int(1, 9);
      return {
        dTex: fmt.terms([[1, 'x^{2}'], [k, '']]),
        dEx: ex.terms([[1, 'x^2'], [k, '']]),
        factored: null,
        roots: [],
        noRoots: r`$x^{2} \ge 0$ para todo $x$, así que $x^{2} + ${k} \ge ${k} > 0$: el denominador nunca vale cero`,
      };
    }
  }
}

/** Pasos que resuelven «denominador = 0». */
function denSteps(d: Den): SolutionStep[] {
  const eq = r`${d.dTex} = 0`;
  if (d.roots.length === 0) {
    return [
      step(r`Una fracción no está definida cuando su denominador vale cero. Iguala el denominador a cero.`, eq),
      step(r`Resuelve: ${d.noRoots}.`, undefined, { prompt: r`¿Cuántos valores de $x$ anulan el denominador?`, answer: ans.num(0) }),
    ];
  }
  const solved = d.roots.length === 1 ? r`x = ${fmt.num(d.roots[0])}` : d.roots.map((v) => r`x = ${fmt.num(v)}`).join(r` \quad \text{o} \quad `);
  const second = d.factored
    ? step(
        r`Factoriza el denominador y usa que un producto vale cero solo si algún factor vale cero.`,
        r`${d.factored} = 0 \;\Rightarrow\; ${solved}`,
        { prompt: r`¿Cuál es el menor valor de $x$ que anula el denominador?`, answer: ans.frac(d.roots[0]) },
      )
    : step(r`Despeja $x$.`, solved, { prompt: r`¿Qué valor de $x$ anula el denominador?`, answer: ans.frac(d.roots[0]) });
  return [step(r`Una fracción no está definida cuando su denominador vale cero. Iguala el denominador a cero.`, eq), second];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cocientes                                                      */
/* -------------------------------------------------------------------------- */

function numerator(rng: Rng, level: Level, den: Den, trap: boolean): { tex: string; ex: string } {
  if (trap && den.common !== undefined) {
    const p = Poly.of(1, -den.common);
    return { tex: p.toLatex('x'), ex: p.toExpr('x') };
  }
  const kind = level === 1 ? rng.pick(['const', 'lin']) : rng.pick(['const', 'lin', 'cuad']);
  if (kind === 'const') {
    const c = rng.pick([1, 2, 3, 5, -1, -2]);
    return { tex: `${c}`, ex: `${c}` };
  }
  if (kind === 'lin') {
    const p = Poly.of(rng.pick([1, 2, -1, 3]), rng.intNZ(-6, 6));
    return { tex: p.toLatex('x'), ex: p.toExpr('x') };
  }
  const p = Poly.of(1, rng.int(-3, 3), rng.intNZ(-5, 5));
  return { tex: p.toLatex('x'), ex: p.toExpr('x') };
}

function cociente(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  const kind: DenKind =
    level === 1 ? 'lineal' : level === 2 ? rng.pick(['lineal', 'dif-cuad', 'trinomio', 'trinomio']) : rng.pick(['tres', 'doble', 'sin', 'dif-cuad', 'trinomio']);
  const den = makeDen(rng, kind, level);
  const trap = level === 3 && (kind === 'dif-cuad' || kind === 'trinomio') && rng.bool(0.6);
  const num = numerator(rng, level, den, trap);
  const ivs = den.roots.length === 0 ? [REALS] : splitExcluding(REALS, den.roots);

  const fig = domainLine(ivs, den.roots, `Recta numérica con el dominio sombreado: ${den.roots.length === 0 ? 'todos los números reales' : 'todos los números reales excepto ' + den.roots.map((v) => plain(v)).join(', ')}.`);
  const solution: SolutionStep[] = [
    ...denSteps(den),
    step(
      den.roots.length === 0
        ? r`Como el denominador nunca es cero, no hay valores prohibidos: el dominio es todo $\R$.`
        : r`El dominio son **todos** los reales excepto ${den.roots.length === 1 ? 'ese valor' : 'esos valores'}. Cada valor excluido parte la recta en intervalos con paréntesis.${trap ? r` Observa que, aunque $${factorTex(den.common as number)}$ del numerador se podría cancelar, el dominio se determina con la expresión **original**: $${den.common}$ sigue prohibido.` : ''}`,
      r`\text{Dominio: } ${domTex(ivs)}`,
      undefined,
      fig,
    ),
  ];

  return {
    variant: 'cociente',
    statement: r`Halla el dominio de $${name}(x) = \frac{${num.tex}}{${den.dTex}}$. Escribe la respuesta en notación de intervalos (los números reales se escriben R).`,
    answer: ans.interval(domEx(ivs)),
    seconds: level === 1 ? 50 : level === 2 ? 90 : 120,
    hints: [
      r`Una fracción no se puede calcular si el denominador vale cero: iguala el denominador a cero y resuelve.`,
      den.roots.length === 0
        ? r`Piensa si $${den.dTex}$ puede llegar a valer cero: un cuadrado nunca es negativo.`
        : r`El dominio es todo $\R$ menos esos valores; no simplifiques la fracción antes de decidir.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valores excluidos                                              */
/* -------------------------------------------------------------------------- */

function excluidos(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  const kind: DenKind = level === 1 ? 'lineal' : level === 2 ? rng.pick(['dif-cuad', 'trinomio', 'trinomio']) : rng.pick(['tres', 'doble', 'trinomio', 'dif-cuad']);
  const den = makeDen(rng, kind, level);
  const trap = level === 3 && den.common !== undefined && kind !== 'doble' && rng.bool(0.6);
  const num = numerator(rng, level, den, trap);
  const values = den.roots;
  return {
    variant: 'excluidos',
    statement: r`Halla todos los valores de $x$ que **no** pertenecen al dominio de $${name}(x) = \frac{${num.tex}}{${den.dTex}}$.`,
    answer: ans.set(values, { label: 'x' }),
    oracle: { kind: 'roots', lhs: den.dEx, rhs: '0', var: 'x' },
    seconds: level === 1 ? 45 : 90,
    hints: [
      r`Los únicos valores prohibidos son los que anulan el denominador. Iguálalo a cero.`,
      trap ? r`No canceles factores antes: el valor que anula un factor del denominador sigue prohibido aunque el numerador lo tenga.` : r`Si el denominador se factoriza, cada factor igualado a cero da un valor excluido.`,
    ],
    solution: [
      ...denSteps(den),
      step(
        r`Los valores que **no** están en el dominio son exactamente esas soluciones.${trap ? r` Aunque $${factorTex(den.common as number)}$ aparezca también en el numerador y se pueda cancelar, el valor $${den.common}$ sigue sin estar en el dominio de la función original.` : ''}`,
        r`x = ${values.map((v) => fmt.num(v)).join(', ')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: raíces                                                         */
/* -------------------------------------------------------------------------- */

interface Rad {
  fTex: string;
  ivs: Iv[];
  steps: SolutionStep[];
  hints: string[];
  marks: Frac[];
}

function raiz(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  const rad = makeRadical(rng, level);
  return {
    variant: 'raiz',
    statement: r`Halla el dominio de $${name}(x) = ${rad.fTex}$. Escribe la respuesta en notación de intervalos (los números reales se escriben R).`,
    answer: ans.interval(domEx(rad.ivs)),
    seconds: level === 1 ? 50 : level === 2 ? 90 : 130,
    hints: rad.hints,
    solution: rad.steps,
  };
}

function makeRadical(rng: Rng, level: Level): Rad {
  if (level <= 2) {
    const a = level === 1 ? 1 : rng.pick([2, 3, 4, -1, -2, -3, 1]);
    const b = rng.intNZ(-9, 9);
    const bound = Frac.of(-b, a);
    const rad = fmt.linear(a, b);
    const ivs: Iv[] = [a > 0 ? { lo: bound, hi: null, loC: true, hiC: false } : { lo: null, hi: bound, loC: false, hiC: true }];
    const sign = a > 0 ? r`\ge` : r`\le`;
    const isolate = fmt.terms([[a, 'x']]);
    const flip =
      a > 0
        ? a === 1
          ? ''
          : r` Divide entre $${a}$ (positivo): la desigualdad conserva su sentido.`
        : r` Divide entre $${a}$ (negativo): **la desigualdad cambia de sentido**.`;
    const steps: SolutionStep[] = [
      step(r`Una raíz cuadrada solo está definida para números no negativos: el radicando debe cumplir ser mayor o igual que cero.`, r`${rad} \ge 0`),
      step(
        r`Pasa el término independiente al otro lado.${flip}`,
        a === 1 ? r`x \ge ${-b}` : r`${isolate} \ge ${-b} \;\Rightarrow\; x ${sign} ${fmt.num(bound)}`,
        { prompt: r`¿Cuánto vale el extremo de la solución, $x = ${fmt.num(bound)}$? Escríbelo como entero o fracción simplificada.`, answer: ans.frac(bound) },
      ),
      step(
        r`El dominio son todos los $x$ que cumplen esa desigualdad. El extremo **sí** pertenece (la raíz de $0$ existe), así que lleva corchete.`,
        r`\text{Dominio: } ${domTex(ivs)}`,
        undefined,
        domainLine(ivs, [], `Recta numérica con el dominio sombreado ${a > 0 ? 'desde' : 'hasta'} ${plain(bound)}, con ese valor incluido.`),
      ),
    ];
    return {
      fTex: r`\sqrt{${rad}}`,
      ivs,
      steps,
      marks: [],
      hints: [r`El radicando $${rad}$ no puede ser negativo. Plantea $${rad} \ge 0$ y resuelve la desigualdad.`, a < 0 ? r`Al dividir entre un número negativo, el sentido de la desigualdad se invierte.` : r`Despeja $x$ como en una ecuación lineal.`],
    };
  }

  // Nivel 3.
  const kind = rng.pick(['cuad', 'cuad', 'cuad', 'cbrt', 'sumcuad'] as const);
  if (kind === 'cbrt') {
    const c = rng.intNZ(-7, 7);
    const rad = fmt.terms([[1, 'x'], [-c, '']]);
    const ivs = [REALS];
    return {
      fTex: r`\sqrt[3]{${rad}}`,
      ivs,
      marks: [],
      hints: [r`Fíjate en el índice de la raíz: ¿una raíz cúbica de un número negativo existe?`],
      steps: [
        step(r`El índice de la raíz es $3$, impar. Una raíz de índice impar existe para **todo** número real (por ejemplo, $\sqrt[3]{-8} = -2$), así que no impone condiciones al radicando.`),
        step(r`No hay denominadores ni raíces de índice par: no hay valores prohibidos.`, r`\text{Dominio: } \R`, { prompt: r`¿Cuántos valores de $x$ quedan prohibidos?`, answer: ans.num(0) }),
      ],
    };
  }
  if (kind === 'sumcuad') {
    const k = rng.int(1, 9);
    const rad = fmt.terms([[1, 'x^{2}'], [k, '']]);
    return {
      fTex: r`\sqrt{${rad}}`,
      ivs: [REALS],
      marks: [],
      hints: [r`Plantea $${rad} \ge 0$ y piensa en el signo de $x^2$.`],
      steps: [
        step(r`El radicando no puede ser negativo.`, r`${rad} \ge 0`),
        step(r`Como $x^{2} \ge 0$ para todo $x$, se cumple $x^{2} + ${k} \ge ${k} > 0$: la desigualdad es verdadera siempre.`, undefined, { prompt: r`¿Cuántos valores de $x$ hacen negativo el radicando?`, answer: ans.num(0) }),
        step(r`Todo número real es válido.`, r`\text{Dominio: } \R`),
      ],
    };
  }
  // Radicando cuadrático con dos raíces enteras y coeficiente principal ±1.
  const [r1, r2] = rng.distinctInts(2, -6, 6).sort((p, q) => p - q);
  const lead = rng.pick([1, -1]);
  const poly = Poly.fromRoots([r1, r2], lead);
  const rad = poly.toLatex('x');
  const outside = lead > 0;
  const ivs: Iv[] = outside
    ? [
        { lo: null, hi: F(r1), loC: false, hiC: true },
        { lo: F(r2), hi: null, loC: true, hiC: false },
      ]
    : [{ lo: F(r1), hi: F(r2), loC: true, hiC: true }];
  const factoredIneq = `${lead < 0 ? '-' : ''}${factorTex(r1)}${factorTex(r2)} \\ge 0`;
  return {
    fTex: r`\sqrt{${rad}}`,
    ivs,
    marks: [],
    hints: [r`Plantea $${rad} \ge 0$ y resuelve la desigualdad cuadrática: factoriza y analiza los signos.`, r`Las raíces del radicando dividen la recta en tres zonas; en las raíces mismas el radicando vale $0$ y sí se permite.`],
    steps: [
      step(r`El radicando no puede ser negativo.`, r`${rad} \ge 0`),
      step(r`Factoriza el radicando y encuentra los valores donde se anula.`, r`${factoredIneq}`, { prompt: r`¿Cuál es la menor de las dos raíces del radicando?`, answer: ans.num(r1) }),
      step(
        outside
          ? r`El coeficiente de $x^2$ es positivo: la expresión es positiva **fuera** de las raíces y cero en ellas. Se incluyen las raíces (la raíz de cero existe).`
          : r`El coeficiente de $x^2$ es negativo: la expresión es positiva **entre** las raíces y cero en ellas. Se incluyen las raíces (la raíz de cero existe).`,
        r`\text{Dominio: } ${domTex(ivs)}`,
        undefined,
        domainLine(ivs, [], `Recta numérica con el dominio sombreado ${outside ? `a la izquierda de ${r1} y a la derecha de ${r2}, incluyendo esos valores` : `entre ${r1} y ${r2}, incluyendo ambos`}.`),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: combinado                                                      */
/* -------------------------------------------------------------------------- */

function combinado(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  const mk = (kind: 'inv-raiz' | 'raiz-cociente' | 'raiz-cociente-izq' | 'suma'): Problem => {
    if (kind === 'inv-raiz') {
      const s = rng.intNZ(-6, 6);
      const num = rng.pick(['1', '3', 'x']);
      const rad = fmt.terms([[1, 'x'], [-s, '']]);
      const ivs: Iv[] = [{ lo: F(s), hi: null, loC: false, hiC: false }];
      return {
        variant: 'combinado',
        statement: r`Halla el dominio de $${name}(x) = \frac{${num}}{\sqrt{${rad}}}$. Escribe la respuesta en notación de intervalos (los números reales se escriben R).`,
        answer: ans.interval(domEx(ivs)),
        seconds: 70,
        hints: [r`Hay una raíz cuadrada: su radicando debe ser mayor o igual que cero. Pero además la raíz está en el denominador.`, r`El denominador no puede ser cero: ¿qué pasa con el radicando cuando la raíz vale $0$?`],
        solution: [
          step(r`La raíz exige radicando no negativo.`, r`${rad} \ge 0`),
          step(r`La raíz está en el **denominador**, así que además no puede valer cero: $\sqrt{${rad}} = 0$ ocurre cuando $x = ${s}$. Por tanto la desigualdad es **estricta**.`, r`${rad} > 0 \;\Rightarrow\; x > ${s}`, { prompt: r`¿Qué valor de $x$ hace cero a la raíz?`, answer: ans.num(s) }),
          step(r`El extremo $${s}$ no pertenece al dominio: lleva paréntesis.`, r`\text{Dominio: } ${domTex(ivs)}`, undefined, domainLine(ivs, [F(s)], `Recta numérica con el dominio sombreado a la derecha de ${s}, sin incluir ese valor.`)),
        ],
      };
    }
    // s es el extremo de la raíz; c el valor que anula el denominador.
    const right = kind !== 'raiz-cociente-izq';
    const s = rng.intNZ(-5, 4);
    // En el nivel 2, c queda dentro del dominio; en el 3 también puede quedar fuera o coincidir con s.
    let c = right ? s + rng.int(1, 5) : s - rng.int(1, 5);
    if (level === 3 && rng.bool(0.4)) c = right ? s - rng.int(0, 4) : s + rng.int(0, 4);
    if (c === 0 && level === 2) c = right ? c + 1 : c - 1;
    const radTex = right ? fmt.terms([[1, 'x'], [-s, '']]) : fmt.terms([[-1, 'x'], [s, '']]);
    const base: Iv = right ? { lo: F(s), hi: null, loC: true, hiC: false } : { lo: null, hi: F(s), loC: false, hiC: true };
    const ivs = splitExcluding(base, [F(c)]);
    const denTex = fmt.terms([[1, 'x'], [-c, '']]);
    const insideDomain = right ? c >= s : c <= s;
    const sum = kind === 'suma';
    const fTex = sum ? r`\sqrt{${radTex}} + \frac{1}{${denTex}}` : r`\frac{\sqrt{${radTex}}}{${denTex}}`;
    const steps: SolutionStep[] = [
      step(r`Reúne **todas** las condiciones. La raíz exige radicando no negativo.`, `${radTex} \\ge 0 \\;\\Rightarrow\\; x ${right ? '\\ge' : '\\le'} ${s}`, { prompt: r`En la condición $${radTex} \ge 0$, ¿cuál es el valor extremo que puede tomar $x$?`, answer: ans.num(s) }),
      step(r`El denominador no puede ser cero.`, `${denTex} \\neq 0 \\;\\Rightarrow\\; x \\neq ${c}`),
      step(
        insideDomain
          ? c === s
            ? r`Como $x = ${c}$ coincide con el extremo de la raíz, ese extremo se **pierde**: pasa de corchete a paréntesis.`
            : r`Intersecta ambas condiciones: el valor $x = ${c}$ está dentro de la zona permitida por la raíz, así que hay que sacarlo de ella.`
          : r`Intersecta ambas condiciones: $x = ${c}$ ya está fuera de la zona que permite la raíz, así que la segunda condición no cambia nada.`,
        r`\text{Dominio: } ${domTex(ivs)}`,
        undefined,
        domainLine(ivs, [F(c)], `Recta numérica con el dominio sombreado${insideDomain ? ' sin incluir ' + c : ''}.`),
      ),
    ];
    return {
      variant: 'combinado',
      statement: r`Halla el dominio de $${name}(x) = ${fTex}$. Escribe la respuesta en notación de intervalos (los números reales se escriben R).`,
      answer: ans.interval(domEx(ivs)),
      seconds: level === 3 ? 140 : 110,
      hints: [r`Escribe cada restricción por separado: radicando $\ge 0$ y denominador $\ne 0$. Después intersecta.`, r`Dibuja una recta numérica con la zona que permite la raíz y marca el valor que anula el denominador.`],
      solution: steps,
    };
  };

  if (level === 1) return mk('inv-raiz');
  if (level === 2) return mk(rng.pick(['raiz-cociente', 'raiz-cociente-izq', 'inv-raiz']));
  return mk(rng.pick(['raiz-cociente', 'raiz-cociente-izq', 'suma', 'suma']));
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/dominio',

  lesson: {
    intro: r`El **dominio** de una función es el conjunto de entradas $x$ para las que su fórmula da un resultado real. Cuando solo se tiene la fórmula, el dominio es «todos los reales» salvo los valores que rompen una regla de la aritmética: **dividir entre cero** o **sacar raíz cuadrada de un negativo**. Se escribe con notación de intervalos.`,

    visual: {
      text: r`En la primera gráfica, \azul{$f(x) = \dfrac{1}{x - 3}$} se parte en dos ramas porque en la recta \rojo{$x = 3$} el denominador vale cero: ese valor queda fuera del dominio. En la segunda, \azul{$g(x) = \sqrt{x + 1}$} solo existe a la derecha de \rojo{$x = -1$}: antes de ese valor el radicando sería negativo. La recta numérica resume el dominio de $f$ en \verde{verde}: todo salvo el punto \rojo{abierto} en $3$:

$$\text{Dominio de } f = (-\infty, 3) \cup (3, \infty)$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 9],
            y: [-5, 5],
            fns: [{ expr: '1/(x - 3)', color: 'azul' }],
            vlines: [{ at: 3, color: 'rojo', dashed: true, label: r`x = 3` }],
            alt: `Gráfica azul de una función con dos ramas separadas por una recta vertical punteada roja en x igual a tres: una rama a la izquierda que baja y otra a la derecha que desciende desde arriba.`,
          }),
          caption: r`\azul{$\dfrac{1}{x-3}$} no está definida en \rojo{$x = 3$}: la gráfica no cruza esa recta.`,
        },
        {
          figure: graph({
            x: [-4, 8],
            y: [-1, 4],
            fns: [{ expr: 'sqrt(x + 1)', color: 'azul' }],
            points: [{ x: -1, y: 0, color: 'rojo', label: r`(-1, 0)` }],
            alt: `Gráfica azul de una curva que empieza en el punto menos uno coma cero y sube hacia la derecha, cada vez más despacio. No hay gráfica a la izquierda de menos uno.`,
          }),
          caption: r`\azul{$\sqrt{x+1}$} empieza en \rojo{$x = -1$} y solo existe para $x \ge -1$.`,
        },
        {
          figure: numberline({
            range: [-2, 8],
            intervals: [
              { from: '-inf', to: 3, color: 'verde' },
              { from: 3, to: 'inf', color: 'verde' },
            ],
            points: [{ x: 3, open: true, color: 'rojo', label: '3' }],
            alt: `Recta numérica sombreada en verde en todos los valores, excepto un punto abierto rojo en el tres.`,
          }),
          caption: r`Dominio de $f$: todo $\R$ menos \rojo{$3$}, es decir, $(-\infty, 3) \cup (3, \infty)$.`,
        },
      ],
    },

    auditory: {
      script:
        'El dominio es la lista de entradas permitidas. Para encontrarla, pregúntate qué cosas están prohibidas en matemáticas. Hay dos grandes prohibiciones: dividir entre cero, y sacar raíz cuadrada de un número negativo. ' +
        'Si ves una fracción, iguala el denominador a cero y resuelve. Los valores que salgan son los prohibidos, y se quitan del dominio. ' +
        'Si ves una raíz cuadrada, exige que lo de adentro sea mayor o igual que cero, y resuelve esa desigualdad. ' +
        'Si la raíz está en el denominador, lo de adentro debe ser mayor que cero, sin el igual, porque además la raíz no puede valer cero. ' +
        'Al final escribes el resultado con intervalos: paréntesis cuando el número no entra, corchete cuando sí entra. ' +
        'Y un último consejo: no simplifiques antes. Una prohibición sigue valiendo aunque después el factor se cancele.',
      mnemonic: 'Denominador distinto de cero; radicando mayor o igual que cero (mayor estricto si la raíz está abajo).',
      selfTalk: 'Explica en voz alta por qué la raíz cuadrada de equis menos dos permite el dos, pero uno entre la raíz cuadrada de equis menos dos no lo permite.',
    },

    reading: {
      text: r`**Definición.** El dominio de una función dada por una fórmula es el conjunto de todos los números reales $x$ para los que la fórmula está definida (da un número real).

**Procedimiento.**

1. **Denominadores.** Si $f(x) = \dfrac{N(x)}{D(x)}$, exige $D(x) \neq 0$: resuelve $D(x) = 0$ y excluye esas soluciones.
2. **Raíces de índice par.** Si aparece $\sqrt{g(x)}$, exige $g(x) \ge 0$ y resuelve la desigualdad. Si la raíz está en un denominador, exige $g(x) > 0$.
3. **Varias restricciones.** Intersecta todas las condiciones (el dominio debe cumplirlas a la vez).
4. Escribe el resultado en notación de intervalos.

**Notas.**

- Polinomios, y raíces de índice impar de polinomios, no imponen restricciones: su dominio es $\R$.
- El dominio se determina con la expresión **original**, sin simplificar: $f(x) = \dfrac{x^2 - 4}{x - 2}$ no está definida en $x = 2$ aunque $\dfrac{x^2 - 4}{x - 2} = x + 2$ para $x \neq 2$.
- Un denominador como $x^2 + 4$ nunca es cero para $x$ real, así que no excluye nada.
- Al resolver una desigualdad, si multiplicas o divides entre un número negativo, el sentido de la desigualdad se invierte.`,
      terms: [
        { term: 'Dominio', def: r`Conjunto de entradas $x$ para las que la fórmula de la función da un resultado real.` },
        { term: 'Radicando', def: r`Expresión dentro de una raíz. En una raíz cuadrada debe ser no negativo.` },
        { term: 'Notación de intervalos', def: r`Escritura de conjuntos de reales con paréntesis (extremo excluido) y corchetes (extremo incluido), unidos con $\cup$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con una calculadora, intenta evaluar $\sqrt{x - 2}$ y $\dfrac{1}{x - 2}$ en $x = 1, 2, 3$. Anota con cuáles valores marca error y en cuál de las dos funciones el $2$ sí funciona. Luego mueve el deslizador $a$ para $y = \sqrt{x - a}$: **predice** desde qué valor de $x$ empieza la curva antes de moverlo, y comprueba. Por último escribe tú una función con raíz y una con fracción, intercámbialas con otra persona y calculen sus dominios.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 2 }],
        graph: graph({
          x: [-6, 8],
          y: [-1, 4],
          fns: [{ expr: 'sqrt(x - a)', color: 'azul' }],
          vlines: [{ at: 'a', color: 'rojo', dashed: true }],
          points: [{ x: 'a', y: 0, color: 'rojo' }],
          alt: `Curva azul y = raíz de x menos a, que empieza en el punto a coma cero sobre el eje horizontal y sube hacia la derecha; una recta vertical punteada roja marca x igual a a.`,
        }),
        readouts: [
          { label: r`Valor mínimo permitido de $x$`, expr: 'a', decimals: 0 },
          { label: r`Radicando en $x = 0$`, expr: '0 - a', decimals: 0 },
        ],
        prompt: r`La curva \azul{$y = \sqrt{x - a}$} solo existe donde $x - a \ge 0$. Mueve $a$: la recta \rojo{roja} marca el primer $x$ permitido. ¿Por qué el radicando en $x = 0$ es negativo cuando $a > 0$?`,
      },
    },

    formulas: [
      r`\dfrac{N(x)}{D(x)}: \quad D(x) \neq 0`,
      r`\sqrt{g(x)}: \quad g(x) \ge 0`,
      r`\dfrac{1}{\sqrt{g(x)}}: \quad g(x) > 0`,
      r`\text{polinomios y } \sqrt[3]{g(x)}: \quad \text{dominio } \R`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = \dfrac{x^2 - 4}{x - 2} = x + 2$, así que el dominio es $\R$.`,
        right: r`El dominio es $\R$ sin el $2$: $(-\infty, 2) \cup (2, \infty)$.`,
        why: r`El dominio se decide con la fórmula original: en $x = 2$ el denominador vale $0$. Simplificar después no devuelve ese valor.`,
      },
      {
        wrong: r`Dominio de $\sqrt{3 - x}$: $x \ge 3$, es decir, $[3, \infty)$.`,
        right: r`$3 - x \ge 0 \Rightarrow x \le 3$, es decir, $(-\infty, 3]$.`,
        why: r`Al despejar $x$ de $3 - x \ge 0$ queda $-x \ge -3$, y al multiplicar o dividir entre $-1$ la desigualdad se invierte. Comprueba con un valor: $x = 0$ sí funciona.`,
      },
      {
        wrong: r`Dominio de $\dfrac{1}{\sqrt{x - 2}}$: $[2, \infty)$.`,
        right: r`$(2, \infty)$.`,
        why: r`En $x = 2$ la raíz vale $0$ y estaría en el denominador. Cuando la raíz está abajo, el radicando debe ser **estrictamente** positivo.`,
      },
    ],

    realWorld: r`El dominio dice para qué valores tiene sentido una fórmula: un modelo de tiempo no admite negativos, el área de un cuadrado necesita un lado positivo y una fórmula con $\sqrt{\ }$ solo funciona cuando lo que hay dentro no es negativo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'raiz':
        return raiz(rng, level);
      case 'combinado':
        return combinado(rng, level);
      case 'excluidos':
        return excluidos(rng, level);
      default:
        return cociente(rng, level);
    }
  },
});
