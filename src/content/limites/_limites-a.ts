/**
 * Utilidades compartidas por los temas del paquete `limites-a`
 * (idea-limite, limites-graficos, leyes-limites, factorizacion, racionalizacion, laterales-partes).
 */
import { Frac, Poly, ans, fmt, r, table } from '@/content/kit';
import type { NumberAnswer, TableSpec } from '@/core/types';

/** Fracción corta: `f(3, 4)` = 3/4. */
export const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Respuesta numérica exacta (entero o fracción irreducible) para un límite racional. */
export const limAns = (L: Frac, unit?: string): NumberAnswer => (unit ? ans.frac(L, 1, { unit }) : ans.frac(L, 1));

/** `\lim_{v \to a} cuerpo`, con lado opcional (`-` o `+`). */
export function limTex(v: string, to: string | number, body: string, side: '' | '-' | '+' = ''): string {
  const target = side === '' ? `${to}` : `${to}^{${side}}`;
  return r`\lim_{${v} \to ${target}} ${body}`;
}

/** Texto estándar que explica cómo escribir un límite que no existe. */
export const DNE_NOTE = r`Si el límite no existe, escribe **dne**.`;

/**
 * Expresión (sintaxis del motor) que vale `izq` para x < a y `der` para x > a.
 * Sirve para el oráculo de funciones por partes; no está definida en x = a.
 */
export function pieceExpr(izq: string, der: string, a: number | string, v = 'x'): string {
  const d = `(${v} - (${a}))`;
  return `(${izq}) + ((${der}) - (${izq}))*(1 + abs${d}/${d})/2`;
}

/** Polinomio L + pendiente·(x − a) + curvatura·(x − a)²: rama que pasa por (a, L). */
export function branch(L: number | Frac, a: number, slope: number | Frac, curv: number | Frac = 0): Poly {
  const u = Poly.of(1, -a);
  return Poly.constant(L).add(u.scale(slope)).add(u.pow(2).scale(curv));
}

/** `x → a` por ambos lados: valores de x a distancia h de a. */
export const H_STEPS = [0.1, 0.01, 0.001];

/**
 * Tabla con los valores por la izquierda y por la derecha en filas paralelas
 * (misma distancia a `a`, de lejos a cerca).
 */
export function twoSidedTable(
  heads: { xl: string; yl: string; xr: string; yr: string },
  left: [string, string][],
  right: [string, string][],
  alt: string,
): TableSpec {
  const rows = left.map((l, i) => [`$${l[0]}$`, `$${l[1]}$`, `$${right[i][0]}$`, `$${right[i][1]}$`]);
  return table({ headers: [heads.xl, heads.yl, heads.xr, heads.yr].map((h) => `$${h}$`), rows, alt });
}

/** Número decimal exacto (sin ceros sobrantes) a partir de una cuenta con flotantes. */
export const clean = (x: number, places = 9): number => Math.round(x * 10 ** places) / 10 ** places;

/** Texto de p(a) con la sustitución escrita término a término (negativos entre paréntesis). */
export function substPoly(p: Poly, a: number): string {
  const terms: [number, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k).toNumber();
    if (c === 0) continue;
    terms.push([c, k === 0 ? '' : k === 1 ? fmt.paren(a) : r`${fmt.paren(a)}^{${k}}`]);
  }
  return fmt.terms(terms);
}
