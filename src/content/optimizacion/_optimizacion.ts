/**
 * Ayudas compartidas por los temas de optimización (respuestas con oráculo y pasos de cálculo).
 * Este archivo empieza con «_»: no es un tema.
 */
import { r, ans, step, fmt, diff, toExpr, Frac, Poly } from '@/content/kit';
import type { AnswerSpec, Oracle, SolutionStep } from '@/core/types';

export const num = (v: number | Frac): string => fmt.num(v);
export const OR = r` \ \text{o} \ `;

export type Ask = 'dim' | 'ambas' | 'valor' | 'todo';

/** Una cantidad que el ejercicio puede pedir. */
export interface Qty {
  key: string;
  /** Frase para el enunciado («la medida del lado…»). */
  ask: string;
  /** Rótulo del campo cuando hay varias partes. */
  label: string;
  unit: string;
  value: number;
  exact?: string;
  /** La cantidad como expresión de la variable de decisión (para el oráculo `value`). */
  expr: string;
  /** La variable de decisión en función de la respuesta w (para el oráculo `roots` sobre f′): comprueba que el óptimo es de verdad el óptimo. */
  inv?: string;
  /** Fórmula cerrada independiente del valor óptimo. */
  closed?: string;
}

const numAns = (q: Qty): AnswerSpec => {
  const opts = q.unit ? { unit: q.unit } : {};
  return q.exact ? ans.exact(q.exact, opts) : ans.num(q.value, opts);
};

/**
 * Respuesta y oráculos para las cantidades pedidas.
 * @param obj    función a optimizar, en sintaxis del motor y en la variable `v`
 * @param xStar  valor óptimo de la variable
 * @param v      nombre de la variable de decisión (por omisión `x`)
 */
export function finish(qs: Qty[], obj: string, xStar: number, v = 'x'): { answer: AnswerSpec; oracle: Oracle[]; statementTail: string } {
  const dStr = toExpr(diff(obj, v));
  const re = new RegExp(`\\b${v}\\b`, 'g');
  const oracleOf = (q: Qty, part?: number): Oracle => {
    const base: Oracle =
      q.inv !== undefined
        ? { kind: 'roots', lhs: dStr.replace(re, `(${q.inv})`), rhs: '0', var: 'w' }
        : q.closed !== undefined
          ? { kind: 'value', expr: q.closed }
          : { kind: 'value', expr: q.expr, at: { [v]: xStar } };
    return part === undefined ? base : { ...base, part };
  };
  if (qs.length === 1) {
    return { answer: numAns(qs[0]), oracle: [oracleOf(qs[0])], statementTail: `Halla ${qs[0].ask}.` };
  }
  return {
    answer: ans.multi(qs.map((q) => [q.label, numAns(q) as never] as [string, never])),
    oracle: qs.map((q, i) => oracleOf(q, i)),
    statementTail: `Halla ${fmt.list(qs.map((q) => q.ask))}.`,
  };
}

/** `x - r` o `x + r` según el signo de la raíz. */
export const linFactor = (root: Frac, v = 'x'): string => (root.isZero() ? v : root.sign() > 0 ? r`${v} - ${num(root)}` : r`${v} + ${num(root.abs())}`);

export function factoredTex(lead: Frac, roots: Frac[], v = 'x'): string {
  const c = lead.equals(1) ? '' : lead.equals(-1) ? '-' : num(lead);
  return c + roots.map((q) => r`\left(${linFactor(q, v)}\right)`).join('');
}

export interface CalcOpts {
  /** Variable de decisión (por omisión `x`). */
  v?: string;
  kind?: 'max' | 'min';
  /**
   * Por qué el punto crítico es el óptimo absoluto:
   * 'ends' = la función vale 0 en los dos extremos del dominio; 'concave' = la segunda derivada tiene un solo signo en el dominio.
   */
  reason?: 'ends' | 'concave';
}

/**
 * Los tres pasos de cálculo de un óptimo polinomial: derivar, igualar a cero (dentro del dominio) y comprobar.
 * @param name  nombre de la función («A», «V», «R»…)
 * @param dom   dominio en LaTeX (`0 < x < 10`) y sus extremos numéricos
 */
export function calculusSteps(
  name: string,
  f: Poly,
  xStar: Frac,
  dom: { tex: string; lo: number; hi: number },
  o: CalcOpts = {},
): SolutionStep[] {
  const v = o.v ?? 'x';
  const kind = o.kind ?? 'max';
  const reason = o.reason ?? 'ends';
  const d = f.deriv();
  const d2 = d.deriv();
  const roots = d.rationalRoots();
  const inside = roots.filter((q) => q.toNumber() > dom.lo && q.toNumber() < dom.hi);
  const outside = roots.filter((q) => !inside.some((s) => s.equals(q)));
  const solveMath =
    d.degree === 1
      ? r`${name}'(${v}) = ${d.toLatex(v)} = 0 \;\Rightarrow\; ${v} = ${num(xStar)}`
      : r`${name}'(${v}) = ${factoredTex(d.lead, roots, v)} = 0 \;\Rightarrow\; ${roots.map((q) => `${v} = ${num(q)}`).join(OR)}`;
  const solveText =
    outside.length > 0
      ? r`Los puntos críticos son las soluciones de $${name}'(${v}) = 0$. Solo $${v} = ${num(xStar)}$ está dentro del dominio $${dom.tex}$; ${outside.length === 1 ? 'la otra solución queda fuera y no sirve' : 'las otras soluciones quedan fuera y no sirven'}.`
      : d.degree === 1
        ? r`Iguala la derivada a cero y despeja. Comprueba que la solución esté en el dominio $${dom.tex}$.`
        : r`Los puntos críticos son las soluciones de $${name}'(${v}) = 0$. Resuélvela y comprueba que la solución esté en el dominio $${dom.tex}$.`;
  const secondAt = d2.eval(xStar);
  const sign = kind === 'max' ? '< 0' : '> 0';
  const secondMath =
    d2.degree <= 0
      ? r`${name}''(${v}) = ${num(d2.coef(0))} ${sign}`
      : r`${name}''(${v}) = ${d2.toLatex(v)} \;\Rightarrow\; ${name}''(${num(xStar)}) = ${num(secondAt)} ${sign}`;
  const word = kind === 'max' ? 'máximo' : 'mínimo';
  const concave = kind === 'max' ? 'cóncava hacia abajo' : 'cóncava hacia arriba';
  const secondText =
    reason === 'concave'
      ? r`Comprueba con la segunda derivada que es un ${word}: ${d2.degree <= 0 ? `es ${kind === 'max' ? 'negativa' : 'positiva'} en todo el dominio` : 'tiene el signo adecuado en el punto crítico'}, así que la gráfica es ${concave} y el punto crítico es el ${word} absoluto.`
      : r`Comprueba con la segunda derivada que es un ${word}: si $${name}'' ${sign}$ la gráfica es ${concave}. Además $${name}$ vale $0$ en los dos extremos del dominio, así que este ${word} local es el ${word} absoluto.`;
  return [
    step(r`Deriva $${name}$ con respecto a $${v}$.`, r`${name}'(${v}) = ${d.toLatex(v)}`, {
      prompt: r`¿Cuánto vale $${name}'(${v})$?`,
      answer: ans.expr(d.toExpr(v)),
    }),
    step(solveText, solveMath, { prompt: r`¿Para qué valor de $${v}$, dentro del dominio, se anula $${name}'(${v})$?`, answer: ans.frac(xStar) }),
    step(secondText, secondMath),
  ];
}
