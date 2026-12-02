/**
 * Utilidades compartidas por los temas de «polinomiales» (paquete B). No es un tema.
 */
import { Frac, Poly, fmt, r, ans, step, divisors } from '@/content/kit';
import type { AnswerSpec, Oracle, SimpleAnswer, SolutionStep } from '@/core/types';

/** Un cero con su multiplicidad. */
export interface Zero {
  root: Frac;
  mult: number;
}

/** Factor lineal de coeficientes enteros que se anula en `root`: x − p, o qx − p si root = p/q. */
export function linFactor(root: Frac): Poly {
  return Poly.of(root.d, -root.n);
}

/** LaTeX de un factor: `x`, `(x - 2)`, `(2x + 1)^{3}`… */
export function factorTex(root: Frac, mult: number): string {
  if (root.isZero()) return mult === 1 ? 'x' : `x^{${mult}}`;
  const base = `(${linFactor(root).toLatex()})`;
  return mult === 1 ? base : `${base}^{${mult}}`;
}

/** Sintaxis del motor de un factor. */
export function factorExpr(root: Frac, mult: number): string {
  if (root.isZero()) return mult === 1 ? 'x' : `x^${mult}`;
  const base = `(${linFactor(root).toExpr()})`;
  return mult === 1 ? base : `${base}^${mult}`;
}

function leadPrefix(lead: number, tex: boolean): string {
  if (lead === 1) return '';
  if (lead === -1) return '-';
  return tex ? fmt.num(lead) : `${lead}*`;
}

/** `a(x - r1)^{m1}(x - r2)^{m2}…` en LaTeX. */
export function factoredTex(lead: number, zeros: Zero[]): string {
  return leadPrefix(lead, true) + zeros.map((z) => factorTex(z.root, z.mult)).join('');
}

/** El mismo producto en sintaxis del motor. */
export function factoredExpr(lead: number, zeros: Zero[]): string {
  return leadPrefix(lead, false) + zeros.map((z) => factorExpr(z.root, z.mult)).join('*');
}

/** Polinomio lead·Π(factor lineal entero)^mult (lead entero). */
export function polyFromZeros(lead: number, zeros: Zero[]): Poly {
  let P = Poly.constant(lead);
  for (const z of zeros) P = P.mul(linFactor(z.root).pow(z.mult));
  return P;
}

/** Texto «raíz» para x = valor: `x = 3`, `x = -\frac{1}{2}`. */
export function xEq(root: Frac | number): string {
  return `x = ${fmt.num(root)}`;
}

/** Texto «multiplicidad» en palabras. */
export function multWord(m: number): string {
  return m === 1 ? 'simple (multiplicidad 1)' : m === 2 ? 'doble (multiplicidad 2)' : m === 3 ? 'triple (multiplicidad 3)' : `de multiplicidad ${m}`;
}

/* -------------------------------------------------------------------------- */
/*  División sintética                                                         */
/* -------------------------------------------------------------------------- */

export interface Synthetic {
  top: Frac[];
  prods: Frac[]; // prods[i] para i ≥ 1; prods[0] no se usa
  bottom: Frac[];
  q: Poly;
  rem: Frac;
}

/** División sintética de P entre x − c. */
export function synthetic(P: Poly, c: Frac): Synthetic {
  const top = P.coefs();
  const bottom: Frac[] = [top[0]];
  const prods: Frac[] = [Frac.ZERO];
  for (let i = 1; i < top.length; i++) {
    const p = bottom[i - 1].mul(c);
    prods.push(p);
    bottom.push(top[i].add(p));
  }
  const rem = bottom[bottom.length - 1];
  const q = Poly.of(...bottom.slice(0, -1));
  return { top, prods, bottom, q, rem };
}

/**
 * Tabla de la división sintética en LaTeX. `upTo` = cuántas columnas de las filas de abajo
 * se muestran ya (−1: solo la fila de arriba; por omisión, todas). La última fila se colorea:
 * cociente en azul y residuo en rojo cuando está completa.
 */
export function syntheticArray(P: Poly, c: Frac, upTo?: number): string {
  const s = synthetic(P, c);
  const n = s.top.length;
  const k = upTo === undefined ? n - 1 : upTo;
  const complete = k >= n - 1;
  const cell = (f: Frac) => fmt.num(f);
  const row1 = `${fmt.num(c)} & ${s.top.map(cell).join(' & ')}`;
  const row2 = ` & ${s.prods.map((p, i) => (i >= 1 && i <= k ? cell(p) : '')).join(' & ')}`;
  const row3 =
    ' & ' +
    s.bottom
      .map((b, i) => {
        if (i > k) return '';
        if (!complete) return cell(b);
        return i === n - 1 ? r`\rojo{${cell(b)}}` : r`\azul{${cell(b)}}`;
      })
      .join(' & ');
  return r`\begin{array}{r|${'r'.repeat(n)}} ${row1} \\ ${row2} \\ \hline ${row3} \end{array}`;
}

/* -------------------------------------------------------------------------- */
/*  División larga                                                             */
/* -------------------------------------------------------------------------- */

/** `\frac{P}{D} = q + \frac{r}{D}` (o `= q` si el residuo es cero). */
export function divisionIdentityTex(P: Poly, D: Poly, q: Poly, rem: Poly): string {
  const left = r`\frac{${P.toLatex()}}{${D.toLatex()}}`;
  if (rem.isZero()) return `${left} = ${q.toLatex()}`;
  const neg = rem.lead.sign() < 0;
  const shown = neg ? rem.neg() : rem;
  return r`${left} = ${q.toLatex()} ${neg ? '-' : '+'} \frac{${shown.toLatex()}}{${D.toLatex()}}`;
}

/** Término monomial en LaTeX (coef·x^k) con el formato correcto. */
export function monoTex(c: Frac, k: number): string {
  return Poly.monomial(c, k).toLatex();
}

/**
 * Pasos de la división larga P ÷ D. Cada paso de iteración: divide los primeros términos,
 * multiplica por el divisor y resta. El primero lleva `ask`.
 */
export function longDivisionSteps(P: Poly, D: Poly, opts: { missing?: boolean } = {}): { steps: SolutionStep[]; q: Poly; rem: Poly } {
  const steps: SolutionStep[] = [];
  const dl = D.lead;
  const dd = D.degree;
  steps.push(
    step(
      r`Ordena el dividendo y el divisor de mayor a menor grado.${opts.missing ? r` Si falta una potencia, reserva su lugar con coeficiente cero para no desalinear los términos.` : ''} Vas a repetir tres acciones: dividir los primeros términos, multiplicar el resultado por todo el divisor y restar.`,
      r`\frac{${P.toLatex()}}{${D.toLatex()}}`,
    ),
  );
  let R = P;
  let q = Poly.constant(0);
  let first = true;
  let guard = 0;
  while (!R.isZero() && R.degree >= dd && guard++ < 10) {
    const t = R.lead.div(dl);
    const k = R.degree - dd;
    const term = Poly.monomial(t, k);
    const prod = term.mul(D);
    const next = R.sub(prod);
    q = q.add(term);
    const leadTerm = monoTex(R.lead, R.degree);
    const dLeadTerm = monoTex(dl, dd);
    steps.push(
      step(
        first
          ? r`Divide el primer término del dividendo entre el primer término del divisor. Eso da el primer término del cociente. Multiplícalo por el divisor y réstalo del dividendo (cuidado: se restan todos los términos).`
          : r`Repite con lo que queda: divide su primer término entre el primer término del divisor, multiplica el resultado por el divisor y resta.`,
        r`\begin{aligned} \frac{${leadTerm}}{${dLeadTerm}} &= ${term.toLatex()} \\ (${R.toLatex()}) - (${prod.toLatex()}) &= ${next.toLatex()} \end{aligned}`,
        first
          ? { prompt: r`¿Cuál es el primer término del cociente? Divide $${leadTerm}$ entre $${dLeadTerm}$.`, answer: ans.expr(term.toExpr(), { form: 'simplified' }) }
          : undefined,
      ),
    );
    first = false;
    R = next;
  }
  steps.push(
    step(
      R.isZero()
        ? r`El resto es cero: la división es exacta. El cociente es lo que fuiste escribiendo arriba y el residuo es $0$.`
        : r`Lo que queda ya tiene grado menor que el del divisor, así que no se puede seguir dividiendo: ese es el residuo. El cociente es la suma de los términos que fuiste hallando.`,
      r`\begin{aligned} q(x) &= ${q.toLatex()} \\ R(x) &= ${R.toLatex()} \\ &${divisionIdentityTex(P, D, q, R)} \end{aligned}`,
    ),
  );
  return { steps, q, rem: R };
}

/* -------------------------------------------------------------------------- */
/*  Candidatos racionales                                                      */
/* -------------------------------------------------------------------------- */

/** Candidatos ±p/q (distintos, en orden creciente) del teorema de los ceros racionales (P con coeficientes enteros). */
export function rationalCandidates(P: Poly): Frac[] {
  const a0 = Math.abs(P.coef(0).n);
  const an = Math.abs(P.lead.n);
  const seen = new Set<string>();
  const out: Frac[] = [];
  for (const p of divisors(a0)) {
    for (const q of divisors(an)) {
      for (const s of [1, -1]) {
        const f = Frac.of(s * p, q);
        const key = f.toExpr();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(f);
        }
      }
    }
  }
  return out.sort((a, b) => a.cmp(b));
}

/** Términos de un polinomio escritos uno a uno, para poder unirlos con el signo correcto. */
export function joinTerms(parts: string[]): string {
  let out = '';
  parts.forEach((p, i) => {
    if (i === 0) out = p;
    else if (p.startsWith('-')) out += ` - ${p.slice(1)}`;
    else out += ` + ${p}`;
  });
  return out || '0';
}

/** LaTeX de P donde el coeficiente de x^hidden se muestra como la letra k. */
export function polyTexWithK(P: Poly, hidden: number, letter = 'k'): string {
  const parts: string[] = [];
  for (let e = P.degree; e >= 0; e--) {
    if (e === hidden) {
      parts.push(e === 1 ? letter + 'x' : `${letter}x^{${e}}`);
      continue;
    }
    const c = P.coef(e);
    if (c.isZero()) continue;
    parts.push(Poly.monomial(c, e).toLatex());
  }
  return joinTerms(parts);
}

/* -------------------------------------------------------------------------- */
/*  Respuestas de cociente y residuo                                           */
/* -------------------------------------------------------------------------- */

/** Respuesta con cociente (expresión) y residuo (número si es constante, expresión si no). */
export function answerFor(q: Poly, rem: Poly): AnswerSpec {
  const remAns: SimpleAnswer = rem.degree <= 0 ? ans.num(rem.isZero() ? 0 : rem.coef(0).toNumber()) : ans.expr(rem.toExpr(), { form: 'expanded' });
  return ans.multi([
    [r`Cociente $q(x)$`, ans.expr(q.toExpr(), { form: 'expanded' })],
    [r`Residuo $R(x)$`, remAns],
  ]);
}

/** Oráculos independientes: q = (P − R)/D y R = P − D·q (evaluados numéricamente). */
export function oraclesFor(P: Poly, D: Poly, q: Poly, rem: Poly): Oracle[] {
  const p = P.toExpr();
  const d = D.toExpr();
  return [
    { kind: 'equiv', expr: `(${p} - (${rem.toExpr()}))/(${d})`, part: 0 },
    rem.degree <= 0
      ? { kind: 'value', expr: `${p} - (${d})*(${q.toExpr()})`, at: { x: 2 }, part: 1 }
      : { kind: 'equiv', expr: `${p} - (${d})*(${q.toExpr()})`, part: 1 },
  ];
}

