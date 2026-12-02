/**
 * Utilidades compartidas por los temas del paquete `ecuaciones-b` (no es un tema).
 */
import { r, ans, step, fmt, Frac, gcd } from '@/content/kit';
import type { SolutionStep } from '@/core/types';

/** Raíces racionales de ax² + bx + c = 0 (ordenadas), o `null` si no son racionales reales. */
export function quadRoots(a: number, b: number, c: number): Frac[] | null {
  const D = b * b - 4 * a * c;
  if (D < 0) return null;
  const s = Math.round(Math.sqrt(D));
  if (s * s !== D) return null;
  const r1 = Frac.of(-b + s, 2 * a);
  const r2 = Frac.of(-b - s, 2 * a);
  if (D === 0) return [r1];
  return [r1, r2].sort((p, q) => p.cmp(q));
}

/** `x = a` o `x = a, b` (texto para la solución). */
export function eqList(v: string, vals: (number | Frac)[], conj = 'o'): string {
  if (vals.length === 0) return r`\text{sin solución}`;
  return vals.map((q) => `${v} = ${fmt.num(q)}`).join(r` \quad \text{${conj}} \quad `);
}

/** Factor `(v - p)` en LaTeX (`v` si p = 0, `(v + 3)` si p = -3). */
export function factorTex(v: string, p: number | Frac): string {
  const pf = p instanceof Frac ? p : Frac.of(p);
  if (pf.isZero()) return v;
  return `(${fmt.terms([[1, v], [pf.neg(), '']])})`;
}

/**
 * Pasos para resolver a·v² + b·v + c = 0 con raíces racionales: simplifica la ecuación,
 * factoriza (si es mónica con raíces enteras) o usa la fórmula general, y da las soluciones.
 * Devuelve los pasos y las raíces.
 */
export function quadSteps(a: number, b: number, c: number, v = 'x'): { steps: SolutionStep[]; roots: Frac[] } {
  const roots = quadRoots(a, b, c);
  if (!roots) throw new Error(`quadSteps: raíces no racionales para ${a}, ${b}, ${c}`);
  const steps: SolutionStep[] = [];
  let A = a;
  let B = b;
  let C = c;
  const g = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C)) || 1;
  const k = A < 0 ? -g : g;
  if (k !== 1) {
    A = A / k + 0;
    B = B / k + 0;
    C = C / k + 0;
    const why =
      k < 0
        ? g === 1
          ? r`Multiplica por $-1$ para que el coeficiente de $${v}^2$ sea positivo.`
          : r`Divide entre $${k}$: así los coeficientes se hacen más pequeños y el de $${v}^2$ queda positivo.`
        : r`Divide toda la ecuación entre $${k}$ para trabajar con coeficientes más pequeños.`;
    steps.push(step(why, `${fmt.quadratic(A, B, C, v)} = 0`));
  }
  const intRoots = roots.every((q) => q.isInt());
  if (A === 1 && intRoots && roots.length === 2) {
    const [p, q] = roots.map((z) => z.toNumber());
    const factored = `${factorTex(v, p)}${factorTex(v, q)} = 0`;
    steps.push(
      step(
        C === 0
          ? r`Saca factor común $${v}$.`
          : r`Factoriza: busca dos números cuyo producto sea $${C}$ y cuya suma sea $${B}$.`,
        factored,
        C === 0
          ? undefined
          : {
              prompt: r`¿Qué dos números multiplicados dan $${C}$ y sumados dan $${B}$?`,
              answer: ans.set([-p, -q]),
            },
      ),
    );
    steps.push(
      step(r`Propiedad del producto cero: si un producto es cero, algún factor es cero. Iguala cada factor a $0$.`, eqList(v, roots)),
    );
  } else {
    const D = B * B - 4 * A * C;
    const s = Math.round(Math.sqrt(D));
    steps.push(
      step(
        r`Calcula el discriminante $D = b^2 - 4ac$ con $a = ${A}$, $b = ${B}$, $c = ${C}$.`,
        r`D = ${fmt.paren(B)}^{2} - 4 \cdot ${fmt.paren(A)} \cdot ${fmt.paren(C)} = ${D}`,
        { prompt: r`¿Cuánto vale el discriminante $b^2 - 4ac$?`, answer: ans.num(D) },
      ),
    );
    steps.push(
      step(
        r`Aplica la fórmula general; como $\sqrt{${D}} = ${s}$, las soluciones son racionales.`,
        D === 0
          ? r`${v} = \frac{${fmt.num(-B)}}{${2 * A}} = ${fmt.num(roots[0])}`
          : r`${v} = \frac{-${fmt.paren(B)} \pm ${s}}{${2 * A}} \;\Rightarrow\; ${eqList(v, roots)}`,
      ),
    );
  }
  return { steps, roots };
}

/** Verbo y unidad: «1 segundo» / «3 segundos». */
export function nUnit(n: number, one: string, many: string): string {
  return Math.abs(n) === 1 ? `${n} ${one}` : `${n} ${many}`;
}
