/**
 * Auxiliares compartidos por los temas de «Funciones racionales». No es un tema.
 *
 * Una función racional se describe por sus factores: `f(x) = c · Π num / Π den`, donde cada
 * factor es un polinomio (casi siempre lineal). Así se construye «de atrás hacia adelante»
 * a partir de ceros y polos, y siempre se conoce la respuesta exacta.
 */
import { Frac, Poly, ex, fmt, gcd } from '@/content/kit';
import type { Rng } from '@/core/types';
import type { Numeric } from '@/content/kit';

export const fr = (n: Numeric, d = 1): Frac => (n instanceof Frac ? n.div(d) : Frac.of(n, d));

/** Factor lineal `lead·(x − root)`: `lin(1/2, 2)` es `2x − 1`. */
export const lin = (root: Numeric, lead: Numeric = 1): Poly => Poly.fromRoots([fr(root)], fr(lead));

/** Producto de factores. */
export const prod = (factors: Poly[], c: Numeric = 1): Poly => factors.reduce((a, f) => a.mul(f), Poly.constant(fr(c)));

/** Signo exacto de una fracción (−1, 0, 1). */
export const sgn = (f: Frac): number => f.sign();

/**
 * Grado del máximo común divisor de dos polinomios (algoritmo de Euclides).
 * Si los números se desbordan devuelve 99 («no se pudo comprobar»: el llamador regenera).
 */
export function polyGcdDegree(a: Poly, b: Poly): number {
  try {
    let x = a;
    let y = b;
    for (let i = 0; i < 40 && !y.isZero(); i++) {
      const { r } = x.divmod(y);
      x = y;
      y = r;
    }
    return x.degree;
  } catch {
    return 99;
  }
}

/** ¿`a` y `b` no tienen factores comunes de grado ≥ 1? (falso si no se pudo comprobar) */
export const coprime = (a: Poly, b: Poly): boolean => polyGcdDegree(a, b) <= 0;

/** Expresión del motor `(N)/(D)`. */
export const rfExpr = (num: Poly, den: Poly): string => `(${num.toExpr()})/(${den.toExpr()})`;

/** Expresión del motor de `c·Π num / Π den` por factores (útil para gráficas). */
export function factorsExpr(c: Numeric, num: Poly[], den: Poly[]): string {
  const n = num.length ? num.map((p) => `(${p.toExpr()})`).join('*') : '1';
  const d = den.length ? den.map((p) => `(${p.toExpr()})`).join('*') : '1';
  return `(${fr(c).toExpr()})*${n}/(${d})`;
}

/** `\frac{N}{D}` con N y D desarrollados. */
export const fracTex = (num: Poly, den: Poly): string => String.raw`\frac{${num.toLatex()}}{${den.toLatex()}}`;

/** Producto de factores en LaTeX, agrupando repetidos con exponente: `2(x - 1)^{2}(x + 3)`. */
export function factoredTex(factors: Poly[], c: Numeric = 1): string {
  const cf = fr(c);
  const groups: { tex: string; n: number }[] = [];
  for (const f of factors) {
    const tex = f.toLatex();
    const g = groups.find((q) => q.tex === tex);
    if (g) g.n++;
    else groups.push({ tex, n: 1 });
  }
  const pre = cf.equals(1) ? '' : cf.equals(-1) ? '-' : fmt.num(cf);
  if (groups.length === 0) return fmt.num(cf);
  if (groups.length === 1 && groups[0].n === 1 && pre === '') return groups[0].tex;
  const body = groups.map((g) => `${g.tex === 'x' ? 'x' : `(${g.tex})`}${g.n > 1 ? `^{${g.n}}` : ''}`).join('');
  return `${pre}${body}`;
}

/** `\frac{factorizado}{factorizado}`. */
export const factoredFracTex = (c: Numeric, num: Poly[], den: Poly[]): string =>
  String.raw`\frac{${factoredTex(num, c)}}{${factoredTex(den)}}`;

/** Lista de valores `a, b y c` en LaTeX (con `x = …` opcional). */
export const valuesTex = (vals: Frac[]): string => fmt.list(vals.map((v) => fmt.num(v)));

/** Ordena de menor a mayor. */
export const sortFr = (vals: Frac[]): Frac[] => [...vals].sort((a, b) => a.cmp(b));

/**
 * Dominio: ℝ menos los valores excluidos. Devuelve la respuesta en sintaxis del motor y en LaTeX.
 */
export function domainFromExcluded(excluded: Frac[]): { expr: string; tex: string } {
  const xs = sortFr(excluded);
  if (xs.length === 0) return { expr: 'R', tex: String.raw`\R` };
  const edges: (Frac | '-inf' | 'inf')[] = ['-inf', ...xs, 'inf'];
  const exParts: string[] = [];
  const texParts: string[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i];
    const b = edges[i + 1];
    exParts.push(ex.interval(a, b));
    texParts.push(fmt.interval(a, b));
  }
  return { expr: ex.union(...exParts), tex: fmt.union(...texParts) };
}

/** `\frac{n}{d} = valor` (sin repetir el valor si ya es la misma fracción, y sin «÷ 1»). */
export function divTex(n: Frac, d: Frac): string {
  const v = n.div(d);
  if (d.equals(1)) return fmt.num(v);
  const raw = String.raw`\frac{${fmt.num(n)}}{${fmt.num(d)}}`;
  return raw === fmt.num(v) ? raw : `${raw} = ${fmt.num(v)}`;
}

/* -------------------------------------------------------------------------- */
/*  Funciones con ceros y polos enteros: f(x) = c · Π(x − z) / Π(x − p)        */
/* -------------------------------------------------------------------------- */

export interface RFSpec {
  c: number;
  zeros: number[];
  poles: number[];
}

const zeroFactors = (s: RFSpec): Poly[] => s.zeros.map((z) => lin(z));
const poleFactors = (s: RFSpec): Poly[] => s.poles.map((p) => lin(p));
export const specNum = (s: RFSpec): Poly => prod(zeroFactors(s), s.c);
export const specDen = (s: RFSpec): Poly => prod(poleFactors(s));
/** Expresión del motor, factorizada (sirve para graficar). */
export const specExpr = (s: RFSpec): string => factorsExpr(s.c, zeroFactors(s), poleFactors(s));
/** `\frac{c(x - z)…}{(x - p)…}` factorizada. */
export const specFactoredTex = (s: RFSpec): string => factoredFracTex(s.c, zeroFactors(s), poleFactors(s));
/** `\frac{N}{D}` desarrollada. */
export const specExpandedTex = (s: RFSpec): string => fracTex(specNum(s), specDen(s));
/** Valor exacto de f en x (null si x es un polo). */
export function specEval(s: RFSpec, x: Numeric): Frac | null {
  const d = specDen(s).eval(x);
  if (d.isZero()) return null;
  return specNum(s).eval(x).div(d);
}
/** Ordenada de la asíntota horizontal (null si no hay). */
export const specHA = (s: RFSpec): number | null =>
  s.zeros.length === s.poles.length ? s.c : s.zeros.length < s.poles.length ? 0 : null;

/** Polinomio de grado `deg` con coeficiente principal no nulo y coeficientes enteros pequeños. */
export function randPoly(rng: Rng, deg: number, leadMax = 5, restMax = 6): Poly {
  const lead = rng.intNZ(-leadMax, leadMax);
  const rest: number[] = [];
  for (let i = 0; i < deg; i++) rest.push(rng.int(-restMax, restMax));
  if (deg >= 1 && !rest.some((c) => c !== 0)) rest[rest.length - 1] = rng.intNZ(-restMax, restMax);
  return Poly.of(lead, ...rest);
}

/** `+ R` o `- R` listo para pegar tras otro término (R constante) o `+ (R)` (R no constante). */
export function addPolyTex(R: Poly): string {
  if (R.degree <= 0) return R.lead.sign() < 0 ? `- ${fmt.num(R.lead.abs())}` : `+ ${fmt.num(R.lead)}`;
  return String.raw`+ \left(${R.toLatex()}\right)`;
}
