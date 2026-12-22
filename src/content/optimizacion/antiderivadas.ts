/**
 * Antiderivadas: antiderivada general de funciones básicas (potencias, trigonométricas, exponencial, 1/x).
 * (Condiciones iniciales y movimiento son del tema siguiente.)
 */
import { defineTopic, r, ans, step, graph, table, tex, diff, evaluate, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { coefStr, fr, integrate, mag, pieceOf, polyTerms, sumStr, termsStr, type Piece, type Term } from './_primitivas';

const VARIANTS = ['potencias', 'trig-exp', 'reescribir', 'verificar'] as const;
type Variant = (typeof VARIANTS)[number];


const DOM_POS: Record<string, [number, number]> = { x: [0.5, 5] };
const DOM_TRIG: Record<string, [number, number]> = { x: [0.3, 1.2] };

/** ¿La expresión es una suma/resta en el nivel superior (fuera de paréntesis)? */
function topLevelSum(f: string): boolean {
  let depth = 0;
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (i > 0 && depth === 0 && (ch === '+' || ch === '-') && f[i - 1] !== '^' && f[i - 1] !== '(') return true;
  }
  return false;
}

const intTex = (f: string): string => (topLevelSum(f) ? r`\int \left(${tex(f)}\right) dx` : r`\int ${tex(f)}\,dx`);

/** Pasos comunes: derivar el resultado para comprobar. */
function checkStep(F: string, f: string): SolutionStep {
  return step(
    r`Comprueba derivando: la derivada de la antiderivada debe dar de nuevo la función original (la constante $C$ desaparece al derivar).`,
    r`\frac{d}{dx}\left[${tex(F)} + C\right] = ${tex(f)}`,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante: potencias                                                        */
/* -------------------------------------------------------------------------- */

/** c·x^p con c elegido para que la antiderivada tenga coeficiente entero (m·d). */
function friendly(rng: Rng, p: Frac): Term {
  const q = p.add(1);
  const m = rng.intNZ(-3, 3);
  return { c: fr(q.n * m), p };
}

function potencias(rng: Rng, level: Level): Problem {
  let ts: Term[] = [];
  if (level === 1) {
    const exps = rng.shuffle([0, 1, 2, 3, 4]).slice(0, rng.int(2, 3)).sort((a, b) => b - a);
    ts = exps.map((e) => ({ c: fr((e + 1) * rng.intNZ(-4, 4)), p: fr(e) }));
  } else if (level === 2) {
    const neg = rng.pick([-2, -3, -4]);
    const pos = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2);
    const exps = [...pos, neg].sort((a, b) => b - a);
    ts = exps.map((e) => ({ c: fr(rng.intNZ(-9, 9)), p: fr(e) }));
  } else {
    const special = rng.shuffle([fr(1, 2), fr(3, 2), fr(-1, 2), fr(-2), fr(-3)]).slice(0, 2);
    const plain = rng.shuffle([fr(0), fr(1), fr(2), fr(3)]).slice(0, 2);
    ts = [...special, ...plain].sort((a, b) => b.cmp(a)).map((p) => friendly(rng, p));
  }
  const F = integrate(ts);
  const fStr = termsStr(ts);
  const FStr = termsStr(F);
  const needsRewrite = ts.some((t) => t.p.d !== 1 || t.p.n < 0);
  const solution: SolutionStep[] = [];
  if (needsRewrite) {
    const rw = ts.filter((t) => t.p.d !== 1 || t.p.n < 0);
    const lines = rw.map((t) => {
      const sg = t.c.sign() < 0 ? '-' : '';
      return r`${tex(`${sg}${mag(t)}`)} = ${tex(`${sg}${coefStr(t.c.abs(), `x^(${t.p.d === 1 ? t.p.n : `${t.p.n}/${t.p.d}`})`)}`)}`;
    });
    solution.push(
      step(
        r`Reescribe los términos con raíces o con $x$ en el denominador como potencias de $x$, para poder aplicar la regla de la potencia a todos.`,
        r`${lines.join(r`, \qquad `)}`,
      ),
    );
  }
  solution.push(
    step(
      r`Integra término por término con la regla de la potencia: $\int x^{n}\,dx = \dfrac{x^{n+1}}{n+1}$, es decir, suma $1$ al exponente y divide entre el nuevo exponente. Los coeficientes se conservan.`,
      r`\int \left(${tex(fStr)}\right) dx = ${tex(FStr)} + C`,
      { prompt: r`¿Cuál es la antiderivada, sin la constante?`, answer: ans.expr(FStr, { domain: DOM_POS }) },
    ),
    step(r`No olvides la constante de integración: hay una familia entera de antiderivadas que difieren en una constante.`, r`F(x) = ${tex(FStr)} + C`),
    checkStep(FStr, fStr),
  );
  return {
    variant: 'potencias',
    statement: r`Halla la antiderivada general: $${intTex(fStr)}$`,
    answer: ans.antiderivative(FStr, { domain: DOM_POS }),
    oracle: [{ kind: 'antiderivative', f: fStr }],
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Regla de la potencia: $\int x^{n}\,dx = \dfrac{x^{n+1}}{n+1} + C$. Aplícala a cada término.${needsRewrite ? ' Antes, escribe raíces y fracciones con $x$ abajo como potencias.' : ''}`,
      r`Para comprobar, deriva tu resultado: debes obtener la función original.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: trigonométricas, exponencial y 1/x                               */
/* -------------------------------------------------------------------------- */

interface Basis {
  key: string;
  /** Función (cuerpo en sintaxis del motor). */
  g: string;
  /** Antiderivada (cuerpo) y su signo. */
  G: string;
  Gneg: boolean;
  rule: string;
  hard?: boolean;
  wrongs: ((k: number) => string)[];
}

const cf = (c: number, body: string): string => `${c < 0 ? '-' : ''}${coefStr(fr(Math.abs(c)), body)}`;

const BASIS: Basis[] = [
  { key: 'sin', g: 'sin(x)', G: 'cos(x)', Gneg: true, rule: r`\int \sen x\,dx = -\cos x`, wrongs: [(k) => cf(k, 'cos(x)'), (k) => cf(-k, 'sin(x)'), (k) => cf(k, 'sin(x)')] },
  { key: 'cos', g: 'cos(x)', G: 'sin(x)', Gneg: false, rule: r`\int \cos x\,dx = \sen x`, wrongs: [(k) => cf(-k, 'sin(x)'), (k) => cf(k, 'cos(x)'), (k) => cf(-k, 'cos(x)')] },
  { key: 'exp', g: 'e^x', G: 'e^x', Gneg: false, rule: r`\int e^{x}\,dx = e^{x}`, wrongs: [(k) => cf(k, 'e^(x+1)/(x+1)'), (k) => cf(k, 'x e^(x-1)'), (k) => cf(-k, 'e^x')] },
  { key: 'inv', g: '1/x', G: 'ln(abs(x))', Gneg: false, rule: r`\int \frac{1}{x}\,dx = \ln|x|`, wrongs: [(k) => cf(-k, '1/x^2'), (k) => cf(k, 'ln(abs(x^2))'), (k) => cf(k, 'x^2/2')] },
  { key: 'sec2', g: 'sec(x)^2', G: 'tan(x)', Gneg: false, rule: r`\int \sec^{2} x\,dx = \tan x`, wrongs: [(k) => cf(k, 'sec(x)tan(x)'), (k) => cf(-k, 'cot(x)'), (k) => cf(k, 'tan(x)^2/2')] },
  { key: 'csc2', g: 'csc(x)^2', G: 'cot(x)', Gneg: true, hard: true, rule: r`\int \csc^{2} x\,dx = -\cot x`, wrongs: [(k) => cf(k, 'cot(x)'), (k) => cf(-k, 'csc(x)cot(x)'), (k) => cf(-k, 'tan(x)')] },
  { key: 'sectan', g: 'sec(x)tan(x)', G: 'sec(x)', Gneg: false, hard: true, rule: r`\int \sec x \tan x\,dx = \sec x`, wrongs: [(k) => cf(k, 'tan(x)'), (k) => cf(k, 'sec(x)^2/2'), (k) => cf(-k, 'sec(x)')] },
  { key: 'csccot', g: 'csc(x)cot(x)', G: 'csc(x)', Gneg: true, hard: true, rule: r`\int \csc x \cot x\,dx = -\csc x`, wrongs: [(k) => cf(k, 'csc(x)'), (k) => cf(-k, 'cot(x)'), (k) => cf(k, 'csc(x)^2/2')] },
];

const basisMag = (b: Basis, k: number, anti: boolean): string => {
  const a = Math.abs(k);
  if (!anti && b.key === 'inv') return a === 1 ? '1/x' : `${a}/x`;
  return coefStr(fr(a), anti ? b.G : b.g);
};

/** Suma de términos con base y coeficientes enteros, más términos de potencia opcionales. */
function trigSum(items: { b: Basis; c: number }[], powers: Term[]): { f: string; F: string } {
  const fp: Piece[] = items.map(({ b, c }) => ({ neg: c < 0, mag: basisMag(b, c, false) }));
  const Fp: Piece[] = items.map(({ b, c }) => ({ neg: (c < 0) !== b.Gneg, mag: basisMag(b, c, true) }));
  const pw = powers.map(pieceOf);
  const pwF = integrate(powers).map(pieceOf);
  return { f: sumStr([...fp, ...pw]), F: sumStr([...Fp, ...pwF]) };
}

function trigExp(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? BASIS.filter((b) => !b.hard) : BASIS;
  const nItems = level === 1 ? rng.int(1, 2) : level === 2 ? rng.int(2, 3) : 3;
  const items = rng
    .shuffle(pool)
    .slice(0, nItems)
    .map((b) => ({ b, c: rng.intNZ(-6, 6) }));
  if (level === 1 && items.every((i) => Math.abs(i.c) === 1)) items[0].c *= rng.int(2, 5);
  let powers: Term[] = [];
  if (level === 2 && rng.bool(0.5)) powers = [{ c: fr(3 * rng.intNZ(-2, 2)), p: fr(2) }];
  if (level === 3) powers = [rng.pick([{ c: fr(rng.intNZ(-4, 4) * 2), p: fr(1, 2) }, { c: fr(rng.intNZ(-3, 3)), p: fr(-2) }, { c: fr(rng.intNZ(-4, 4) * 4), p: fr(3) }])];
  const { f, F } = trigSum(items, powers);
  const hasTrig = items.some((i) => ['sin', 'cos', 'sec2', 'csc2', 'sectan', 'csccot'].includes(i.b.key));
  const dom = hasTrig ? DOM_TRIG : DOM_POS;
  const rules = items.map((i) => i.b.rule);
  const solution: SolutionStep[] = [
    step(
      r`Identifica cada término y recuerda su antiderivada (las constantes multiplicativas salen de la integral). Estas son las fórmulas que necesitas${powers.length ? ', junto con la regla de la potencia para el término con $x$' : ''}.`,
      rules.join(r`, \qquad `),
    ),
    step(
      r`Integra término por término: la integral de una suma es la suma de las integrales.`,
      r`\int \left(${tex(f)}\right) dx = ${tex(F)} + C`,
      { prompt: r`¿Cuál es la antiderivada, sin la constante?`, answer: ans.expr(F, { domain: dom }) },
    ),
    checkStep(F, f),
  ];
  const signTrap = items.find((i) => i.b.key === 'sin' || i.b.key === 'cos' || i.b.key === 'csc2');
  return {
    variant: 'trig-exp',
    statement: r`Halla la antiderivada general: $${intTex(f)}$`,
    answer: ans.antiderivative(F, { domain: dom }),
    oracle: [{ kind: 'antiderivative', f }],
    seconds: level === 1 ? 100 : level === 2 ? 140 : 190,
    hints: [
      r`Piensa de qué función viene cada término: ¿qué función tiene como derivada $${tex(items[0].b.g)}$? Cuida los signos.`,
      signTrap ? r`Recuerda: la derivada de $\cos x$ es $-\sen x$, y por eso $\int \sen x\,dx = -\cos x$.` : r`Comprueba derivando tu resultado.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: reescribir antes de integrar                                     */
/* -------------------------------------------------------------------------- */

interface Rewrite {
  f: string;
  rewrite: string;
  F: string;
  domain: Record<string, [number, number]>;
  why: string;
}

const signedNum = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`);

function rewriteItem(rng: Rng, level: Level): Rewrite {
  const kinds = level === 1 ? ['producto', 'cuadrado'] : level === 2 ? ['cociente', 'raiz', 'producto', 'cuadrado'] : ['trig', 'trig', 'log', 'cociente', 'raiz'];
  const kind = rng.pick(kinds);
  if (kind === 'producto') {
    const a = rng.intNZ(-5, 5);
    let b = rng.intNZ(-5, 5);
    if (b === -a) b = a;
    const P = Poly.of(1, a + b, a * b);
    return {
      f: `(x ${signedNum(a)})(x ${signedNum(b)})`,
      rewrite: termsStr(polyTerms(P)),
      F: termsStr(integrate(polyTerms(P))),
      domain: DOM_POS,
      why: r`Multiplica los dos binomios (la regla de la potencia no sirve con un producto).`,
    };
  }
  if (kind === 'cuadrado') {
    const p = rng.pick([2, 3]);
    const q = rng.intNZ(-4, 4);
    const P = Poly.of(p * p, 2 * p * q, q * q);
    return {
      f: `(${p}x ${signedNum(q)})^2`,
      rewrite: termsStr(polyTerms(P)),
      F: termsStr(integrate(polyTerms(P))),
      domain: DOM_POS,
      why: r`Desarrolla el cuadrado del binomio, $(a+b)^{2} = a^{2} + 2ab + b^{2}$, y luego integra cada término. (Elevar al cubo y dividir entre $3$ no basta: falta dividir también entre $${p}$, la derivada de lo que está dentro del paréntesis.)`,
    };
  }
  if (kind === 'cociente') {
    const k = rng.int(1, 3);
    const exps = rng.shuffle([-3, -2, 0, 1, 2, 3].filter((e) => e >= -k)).slice(0, 3).sort((x, y) => y - x);
    const cs = exps.map(() => rng.intNZ(-6, 6));
    const num = Poly.of(...Array.from({ length: Math.max(...exps) + k + 1 }, (_, i) => {
      const deg = Math.max(...exps) + k - i;
      const idx = exps.findIndex((e) => e + k === deg);
      return idx >= 0 ? cs[idx] : 0;
    }));
    const rw = exps.map((e, i) => ({ c: fr(cs[i]), p: fr(e) }));
    return {
      f: `(${termsStr(polyTerms(num))})/x${k === 1 ? '' : `^${k}`}`,
      rewrite: termsStr(rw),
      F: termsStr(integrate(rw)),
      domain: DOM_POS,
      why: r`Divide cada término del numerador entre el denominador (la integral de un cociente no es el cociente de integrales). Con $\dfrac{x^{a}}{x^{b}} = x^{a-b}$ queda una suma de potencias.`,
    };
  }
  if (kind === 'raiz') {
    const a = rng.intNZ(-4, 4);
    if (rng.bool()) {
      const rw = [{ c: fr(1), p: fr(3, 2) }, { c: fr(a), p: fr(1, 2) }];
      return {
        f: `sqrt(x)(x ${signedNum(a)})`,
        rewrite: termsStr(rw),
        F: termsStr(integrate(rw)),
        domain: DOM_POS,
        why: r`Escribe $\sqrt{x} = x^{1/2}$ y multiplica: $x^{1/2}\cdot x = x^{3/2}$.`,
      };
    }
    const rw = [{ c: fr(1), p: fr(1, 2) }, { c: fr(a), p: fr(-1, 2) }];
    return {
      f: `(x ${signedNum(a)})/sqrt(x)`,
      rewrite: termsStr(rw),
      F: termsStr(integrate(rw)),
      domain: DOM_POS,
      why: r`Divide cada término entre $\sqrt{x} = x^{1/2}$: $\dfrac{x}{x^{1/2}} = x^{1/2}$ y $\dfrac{a}{x^{1/2}} = a\,x^{-1/2}$.`,
    };
  }
  if (kind === 'log') {
    const a = rng.int(1, 4);
    const rw: Term[] = [{ c: fr(1), p: fr(1) }, { c: fr(2 * a), p: fr(0) }];
    return {
      f: `(x + ${a})^2/x`,
      rewrite: `x + ${2 * a} + ${a * a}/x`,
      F: `x^2/2 + ${2 * a}x + ${coefStr(fr(a * a), 'ln(abs(x))')}`,
      domain: DOM_POS,
      why: r`Desarrolla el numerador y divide cada término entre $x$. El último término queda $\dfrac{${a * a}}{x}$, cuya antiderivada es un logaritmo.`,
    };
  }
  // trigonométricas con identidades
  const k = rng.pick([1, 1, 2, 3, 4]);
  const items: Rewrite[] = [
    { f: cf(k, 'tan(x)^2'), rewrite: `${coefStr(fr(k), 'sec(x)^2')} - ${k}`, F: `${coefStr(fr(k), 'tan(x)')} - ${coefStr(fr(k), 'x')}`, domain: DOM_TRIG, why: r`Usa la identidad $\tan^{2} x = \sec^{2} x - 1$ (viene de $\sen^{2} x + \cos^{2} x = 1$ dividida entre $\cos^{2} x$).` },
    { f: cf(k, 'cot(x)^2'), rewrite: `${coefStr(fr(k), 'csc(x)^2')} - ${k}`, F: `-${coefStr(fr(k), 'cot(x)')} - ${coefStr(fr(k), 'x')}`, domain: DOM_TRIG, why: r`Usa la identidad $\cot^{2} x = \csc^{2} x - 1$.` },
    { f: cf(k, 'sec(x)(sec(x) + tan(x))'), rewrite: `${coefStr(fr(k), 'sec(x)^2')} + ${coefStr(fr(k), 'sec(x)tan(x)')}`, F: `${coefStr(fr(k), 'tan(x)')} + ${coefStr(fr(k), 'sec(x)')}`, domain: DOM_TRIG, why: r`Distribuye el factor $\sec x$ para obtener dos términos que sí reconoces.` },
    { f: cf(k, 'sin(x)/cos(x)^2'), rewrite: `${coefStr(fr(k), 'sec(x)tan(x)')}`, F: `${coefStr(fr(k), 'sec(x)')}`, domain: DOM_TRIG, why: r`Separa $\dfrac{\sen x}{\cos^{2} x} = \dfrac{1}{\cos x}\cdot\dfrac{\sen x}{\cos x} = \sec x\tan x$.` },
    { f: cf(k, 'cos(x)/sin(x)^2'), rewrite: `${coefStr(fr(k), 'csc(x)cot(x)')}`, F: `-${coefStr(fr(k), 'csc(x)')}`, domain: DOM_TRIG, why: r`Separa $\dfrac{\cos x}{\sen^{2} x} = \dfrac{1}{\sen x}\cdot\dfrac{\cos x}{\sen x} = \csc x\cot x$.` },
  ];
  return rng.pick(items);
}

function reescribir(rng: Rng, level: Level): Problem {
  const it = rewriteItem(rng, level);
  return {
    variant: 'reescribir',
    statement: r`Halla la antiderivada general: $${intTex(it.f)}$`,
    answer: ans.antiderivative(it.F, { domain: it.domain }),
    oracle: [{ kind: 'antiderivative', f: it.f }],
    seconds: level === 1 ? 110 : level === 2 ? 150 : 200,
    hints: [
      r`No hay una regla para integrar productos o cocientes directamente: primero reescribe la función como una suma de términos que sí sepas integrar.`,
      r`Después de integrar, deriva tu resultado para comprobar que obtienes la función original.`,
    ],
    solution: [
      step(r`Reescribe la función como una suma de términos básicos. ${it.why}`, r`${tex(it.f)} = ${tex(it.rewrite)}`),
      step(
        r`Integra término por término con las reglas básicas y agrega la constante.`,
        r`\int \left(${tex(it.f)}\right) dx = ${tex(it.F)} + C`,
        { prompt: r`¿Cuál es la antiderivada, sin la constante?`, answer: ans.expr(it.F, { domain: it.domain }) },
      ),
      checkStep(it.F, it.f),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: verificar (opción múltiple: reconocer la antiderivada correcta)  */
/* -------------------------------------------------------------------------- */

/** ¿La derivada de `cand` coincide con `f` en varios puntos? */
function isAntiderivative(cand: string, f: string, pts: number[]): boolean {
  const d = diff(cand, 'x');
  return pts.every((x) => Math.abs(evaluate(d, { x }) - evaluate(f, { x })) < 1e-7 * (1 + Math.abs(evaluate(f, { x }))));
}

function verificar(rng: Rng, level: Level): Problem {
  let f = '';
  let correct = '';
  let wrongs: string[] = [];
  let pts = [1.3, 2.1, 3.7];
  let how: string;
  let howText: string;
  if (level === 1 || (level === 2 && rng.bool(0.5))) {
    const n = rng.int(2, 5);
    const m = rng.intNZ(-3, 3);
    const c = fr((n + 1) * m);
    const t1: Term = { c, p: fr(n) };
    f = termsStr([t1]);
    correct = termsStr(integrate([t1]));
    wrongs = [
      termsStr([{ c, p: fr(n + 1) }]), // sin dividir
      termsStr([{ c: c.mul(n), p: fr(n - 1) }]), // derivó
      termsStr([{ c: c.div(n + 1), p: fr(n) }]), // no subió el exponente
      termsStr([{ c: c.div(n), p: fr(n + 1) }]), // dividió entre el exponente viejo
    ];
    how = r`\int x^{n}\,dx = \frac{x^{n+1}}{n+1}`;
    howText = r`Regla de la potencia: se suma $1$ al exponente y se divide entre el nuevo exponente.`;
  } else {
    const b = rng.pick(BASIS.filter((x) => (level === 2 ? !x.hard : true)));
    const k = rng.intNZ(-4, 4);
    f = b.key === 'inv' ? `${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '1' : Math.abs(k)}/x` : cf(k, b.g);
    correct = cf(b.Gneg ? -k : k, b.G);
    wrongs = b.wrongs.map((w) => w(k));
    pts = [0.5, 0.9, 1.1];
    how = b.rule;
    howText = r`Esta es la fórmula básica que corresponde a esa función.`;
  }
  const good = wrongs.filter((w, i) => w !== correct && wrongs.indexOf(w) === i && !isAntiderivative(w, f, pts));
  if (!isAntiderivative(correct, f, pts)) throw new Error(`antiderivadas/verificar: ${correct} no es antiderivada de ${f}`);
  const chosen = good.slice(0, 3);
  const opt = (s: string): string => r`$${tex(s)} + C$`;
  const options = [opt(correct), ...chosen.map(opt)];
  return {
    variant: 'verificar',
    statement: r`¿Cuál es la antiderivada general de $f(x) = ${tex(f)}$?`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [r`Puedes derivar cada opción: la correcta es la que da de nuevo $f(x)$.`, r`Recuerda cómo se integra: $${how}$.`],
    solution: [
      step(howText, how),
      step(r`Aplícala y agrega la constante.`, r`\int ${tex(f)}\,dx = ${tex(correct)} + C`, { prompt: r`¿Cuál es la antiderivada, sin la constante?`, answer: ans.expr(correct, { domain: pts[0] < 1 ? DOM_TRIG : DOM_POS }) }),
      step(r`Comprueba derivando: solo esta opción da $f(x)$. Las otras dan otra función (por ejemplo, olvidar dividir entre el nuevo exponente o cambiar un signo).`, r`\frac{d}{dx}\left[${tex(correct)} + C\right] = ${tex(f)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'optimizacion/antiderivadas',

  lesson: {
    intro: r`Derivar responde «¿con qué rapidez cambia $F$?». Antiderivar hace la pregunta contraria: dada la rapidez $f$, ¿qué función $F$ cumple $F' = f$? Una antiderivada de $f$ es una función $F$ cuya derivada es $f$. Como la derivada de una constante es cero, si hay una antiderivada hay infinitas, y todas difieren en una constante $C$. Por eso la antiderivada general siempre termina en $+\,C$.`,

    visual: {
      text: r`La figura 1 muestra las curvas de $\dfrac{x^{2}}{2} + C$ para tres valores de $C$: \azul{$C = -2$}, \verde{$C = 0$} y \naranja{$C = 2$}. Son la misma curva subida o bajada; en $x = 1$ los \rojo{puntos} tienen la misma pendiente, $1$, que es justo $f(1)$ para $f(x) = x$. Por eso todas son antiderivadas de $f(x) = x$.

En la figura 2, la curva \verde{$F = \sen x$} sube mientras la \naranja{$f = \cos x$} es positiva y llega a su máximo cuando $f$ cruza cero: $f$ es la pendiente de $F$. La figura 3 resume las antiderivadas básicas.`,
      figures: [
        {
          figure: graph({
            x: [-3.5, 3.5],
            y: [-4, 5],
            fns: [
              { expr: 'x^2/2 - 2', color: 'azul' },
              { expr: 'x^2/2', color: 'verde' },
              { expr: 'x^2/2 + 2', color: 'naranja' },
            ],
            segments: [
              { from: [0.4, -2.1], to: [1.6, -0.9], color: 'gris', dashed: true },
              { from: [0.4, -0.1], to: [1.6, 1.1], color: 'gris', dashed: true },
              { from: [0.4, 1.9], to: [1.6, 3.1], color: 'gris', dashed: true },
            ],
            points: [
              { x: 1, y: -1.5, color: 'rojo' },
              { x: 1, y: 0.5, color: 'rojo' },
              { x: 1, y: 2.5, color: 'rojo' },
            ],
            alt: 'Tres parábolas iguales desplazadas verticalmente: la azul abajo, la verde en el centro y la naranja arriba. En equis igual a uno hay un punto rojo sobre cada una, y las tres rectas tangentes punteadas son paralelas.',
          }),
          caption: r`Las curvas de $\frac{x^{2}}{2} + C$ son paralelas: tienen la misma pendiente en cada $x$.`,
        },
        {
          figure: graph({
            x: [-0.5, 6.5],
            y: [-1.6, 1.6],
            fns: [
              { expr: 'sin(x)', color: 'verde', label: r`F = \sen x` },
              { expr: 'cos(x)', color: 'naranja', label: r`f = \cos x` },
            ],
            segments: [{ from: [1.5708, 0], to: [1.5708, 1], color: 'gris', dashed: true }],
            points: [
              { x: 1.5708, y: 1, color: 'verde' },
              { x: 1.5708, y: 0, color: 'naranja' },
            ],
            alt: 'Las gráficas de seno en verde y coseno en naranja. En equis igual a pi medios, el seno alcanza su máximo y el coseno cruza el eje horizontal; un segmento punteado vertical une los dos puntos.',
          }),
          caption: r`Donde \naranja{$\cos x$} vale $0$, \verde{$\sen x$} tiene su máximo: $\cos x$ es la pendiente de $\sen x$.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`Una antiderivada $F(x)$`],
            rows: [
              [r`$x^{n}\ (n \ne -1)$`, r`$\dfrac{x^{n+1}}{n+1}$`],
              [r`$\dfrac{1}{x}$`, r`$\ln|x|$`],
              [r`$e^{x}$`, r`$e^{x}$`],
              [r`$\sen x$`, r`$-\cos x$`],
              [r`$\cos x$`, r`$\sen x$`],
              [r`$\sec^{2} x$`, r`$\tan x$`],
              [r`$\csc^{2} x$`, r`$-\cot x$`],
              [r`$\sec x \tan x$`, r`$\sec x$`],
              [r`$\csc x \cot x$`, r`$-\csc x$`],
            ],
            alt: 'Tabla de antiderivadas básicas: potencias, uno entre equis, exponencial, seno, coseno, secante cuadrada, cosecante cuadrada, secante por tangente y cosecante por cotangente.',
          }),
          caption: r`Antiderivadas básicas (a cada una se le suma $C$).`,
        },
      ],
    },

    auditory: {
      script:
        'Antiderivar es deshacer una derivada. Te dan una función y buscas otra cuya derivada sea justamente esa. Para las potencias, la regla es sencilla: le sumas uno al exponente y luego divides entre el nuevo exponente. Por ejemplo, para equis al cubo, el exponente pasa a cuatro y divides entre cuatro. Hay una sola excepción: uno entre equis, que equivale a equis a la menos uno. Ahí no sirve la regla, porque tendrías que dividir entre cero; la respuesta es el logaritmo natural del valor absoluto de equis. La exponencial se queda igual. El seno se convierte en menos coseno, con ese signo negativo que casi todos olvidan al principio, y el coseno se convierte en seno. Si hay un producto o un cociente, primero reescríbelo como suma de términos. Y al final siempre agrega la constante de integración, porque al derivar una constante desaparece.',
      mnemonic: 'Potencia: sube uno y divide. Uno sobre equis: logaritmo. Seno con signo menos. Y siempre, más la constante.',
      selfTalk: '¿Qué función, al derivarla, me da este término? ¿Cuidé el signo del seno? ¿Agregué la constante? Si derivo mi respuesta, ¿regreso a donde empecé?',
    },

    reading: {
      text: r`**Definición.** $F$ es una *antiderivada* de $f$ en un intervalo si $F'(x) = f(x)$ ahí. Si $F$ es una antiderivada, todas las demás son $F(x) + C$. La *antiderivada general* (integral indefinida) se escribe $\int f(x)\,dx = F(x) + C$.

**Reglas.** (1) $\int k\,f(x)\,dx = k\int f(x)\,dx$ y $\int \left[f(x) \pm g(x)\right]dx = \int f(x)\,dx \pm \int g(x)\,dx$. (2) $\int x^{n}\,dx = \dfrac{x^{n+1}}{n+1} + C$ para $n \ne -1$; $\int \dfrac{1}{x}\,dx = \ln|x| + C$. (3) $\int e^{x}\,dx = e^{x} + C$. (4) $\int \sen x\,dx = -\cos x + C$, $\int \cos x\,dx = \sen x + C$, $\int \sec^{2} x\,dx = \tan x + C$, $\int \csc^{2} x\,dx = -\cot x + C$, $\int \sec x\tan x\,dx = \sec x + C$, $\int \csc x\cot x\,dx = -\csc x + C$.

**Procedimiento.**

1. Reescribe la función como suma de términos básicos (expande productos, divide cocientes, usa exponentes para raíces y denominadores).
2. Integra término por término con las reglas.
3. Escribe $+C$ al final.
4. Comprueba derivando.

**Notas.** No existe una regla para $\int f(x)g(x)\,dx$ como producto de integrales. Con el logaritmo se escribe $|x|$ para que la fórmula sirva con $x < 0$.`,
      terms: [
        { term: 'Antiderivada', def: r`Función $F$ tal que $F'(x) = f(x)$.` },
        { term: 'Antiderivada general', def: r`La familia $F(x) + C$ de todas las antiderivadas de $f$.` },
        { term: 'Constante de integración', def: r`El $C$ que se suma porque la derivada de una constante es cero.` },
      ],
    },

    kinesthetic: {
      activity: r`Considera $f(x) = x^{2} - 1$ y su antiderivada $F(x) = \dfrac{x^{3}}{3} - x + C$. **Predice** antes de mover: si cambias $C$, ¿qué le pasará a la curva y qué a la pendiente de la recta tangente? Después mueve $C$ y comprueba. Luego mueve $a$ hasta encontrar dónde la tangente es horizontal y anota los valores de $a$ donde $f(a) = 0$. Por último, escribe a mano la antiderivada de $f(x) = 3x^{2} - 4x + 5$ y deriva tu resultado para verificarlo.`,
      explore: {
        params: [
          { name: 'C', label: 'C', min: -4, max: 4, step: 0.5, value: 0 },
          { name: 'a', label: 'a', min: -2.5, max: 2.5, step: 0.1, value: 1.5 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-8, 8],
          fns: [
            { expr: 'x^3/3 - x + C', color: 'verde' },
            { expr: '(a^2 - 1)*(x - a) + a^3/3 - a + C', color: 'naranja' },
          ],
          points: [{ x: 'a', y: 'a^3/3 - a + C', color: 'rojo' }],
          alt: 'Curva verde cúbica que sube o baja según la constante C, y una recta tangente naranja en el punto rojo, cuya posición controla el deslizador a.',
        }),
        readouts: [
          { label: r`Pendiente $f(a) = a^{2} - 1$`, expr: 'a^2 - 1', decimals: 2 },
          { label: r`$F(a)$`, expr: 'a^3/3 - a + C', decimals: 2 },
        ],
        prompt: r`Cambia $C$: toda la curva sube o baja, pero la pendiente en cada $a$ no cambia. Eso es lo que hace tan especial a la constante.`,
      },
    },

    formulas: [
      r`\int x^{n}\,dx = \frac{x^{n+1}}{n+1} + C \ (n \ne -1), \qquad \int \frac{1}{x}\,dx = \ln|x| + C`,
      r`\int e^{x}\,dx = e^{x} + C, \qquad \int \sen x\,dx = -\cos x + C, \qquad \int \cos x\,dx = \sen x + C`,
      r`\int \sec^{2} x\,dx = \tan x + C, \quad \int \sec x\tan x\,dx = \sec x + C, \quad \int \csc^{2} x\,dx = -\cot x + C, \quad \int \csc x\cot x\,dx = -\csc x + C`,
    ],

    mistakes: [
      {
        wrong: r`$\int 3x^{2}\,dx = x^{3}$`,
        right: r`$\int 3x^{2}\,dx = x^{3} + C$`,
        why: r`Falta la constante: $x^{3}$, $x^{3} + 5$ y $x^{3} - 2$ tienen la misma derivada, así que la respuesta general lleva $+C$.`,
      },
      {
        wrong: r`$\int \dfrac{1}{x}\,dx = \dfrac{x^{0}}{0}$`,
        right: r`$\int \dfrac{1}{x}\,dx = \ln|x| + C$`,
        why: r`La regla de la potencia pide $n \ne -1$ (dividiría entre cero). La función cuya derivada es $\frac{1}{x}$ es el logaritmo natural.`,
      },
      {
        wrong: r`$\int \sen x\,dx = \cos x + C$`,
        right: r`$\int \sen x\,dx = -\cos x + C$`,
        why: r`La derivada de $\cos x$ es $-\sen x$, no $\sen x$. Al derivar tu resultado debes recuperar $\sen x$; si sale $-\sen x$, falta el signo menos.`,
      },
    ],

    realWorld: r`Cuando conoces la rapidez con que cambia algo (velocidad, flujo de agua, ritmo de ventas), la antiderivada te da la cantidad acumulada: la posición, el volumen o el total vendido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'trig-exp':
        return trigExp(rng, level);
      case 'reescribir':
        return reescribir(rng, level);
      case 'verificar':
        return verificar(rng, level);
      default:
        return potencias(rng, level);
    }
  },
});
