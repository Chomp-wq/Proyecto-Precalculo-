/**
 * Convertir ecuaciones polares y rectangulares: de una forma a la otra.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, trigExact } from '@/content/kit';
import type { AnswerSpec, Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { angEx, angTex } from './_polares-parametricas-a';

const VARIANTS = ['polar-a-rectangular', 'rectangular-a-polar', 'circulo-centro-radio'] as const;
type Variant = (typeof VARIANTS)[number];

const COS = r`\cos\theta`;
const SEN = r`\sen\theta`;

/** Pendiente tan(α) de la recta θ = α: texto LaTeX del valor, de la expresión del motor y coeficiente de x. */
function tanParts(deg: number): { latex: string; expr: string; coefTex: string; coefEx: string } {
  const t = trigExact('tan', deg, 180);
  const coefTex = t.expr === '1' ? '' : t.expr === '-1' ? '-' : t.latex;
  const coefEx = t.expr === '1' ? '' : t.expr === '-1' ? '-' : `(${t.expr})*`;
  return { latex: t.latex, expr: t.expr, coefTex, coefEx };
}

const valueAnswer = (expr: string): SimpleAnswer => (/^-?\d+$/.test(expr) ? ans.num(Number(expr)) : ans.exact(expr));

interface Built {
  statement: string;
  answer: AnswerSpec;
  answerLatex: string;
  solution: SolutionStep[];
  hints: string[];
  seconds: number;
}

/** Fracción con numerador entero (el signo sale de la fracción): `-\frac{8}{\cos\theta}`. */
const fracTex = (n: number, den: string): string => (n < 0 ? r`-\frac{${-n}}{${den}}` : r`\frac{${n}}{${den}}`);

const nz = (rng: Rng, lo: number, hi: number, exclude: number[] = []): number => rng.intNZ(lo, hi, exclude);

/* -------------------------------------------------------------------------- */
/*  Variante 1: de polar a rectangular                                         */
/* -------------------------------------------------------------------------- */

type PolarKind =
  | 'r-const'
  | 'theta-const'
  | 'x-const'
  | 'y-const'
  | 'circle-cos'
  | 'circle-sin'
  | 'line-general'
  | 'vertical-frac'
  | 'circle-both'
  | 'cardioide'
  | 'hiperbola-cos2'
  | 'hiperbola-sen2';

function buildPolarARect(rng: Rng, kind: PolarKind): Built {
  switch (kind) {
    case 'r-const': {
      const c = rng.int(2, 9);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r = ${c}$.`,
        answer: ans.eq('x^2 + y^2', String(c * c)),
        answerLatex: r`x^{2} + y^{2} = ${c * c}`,
        seconds: 45,
        hints: [r`Recuerda que $r^2 = x^2 + y^2$.`, r`Eleva al cuadrado los dos lados de $r = ${c}$.`],
        solution: [
          step(
            r`Eleva al cuadrado ambos lados: así aparece $r^2$, que sí sabemos reescribir.`,
            r`r^{2} = ${c}^{2} = ${c * c}`,
            { prompt: r`¿Cuánto vale $${c}^2$?`, answer: ans.num(c * c) },
          ),
          step(r`Sustituye $r^2 = x^2 + y^2$.`, r`x^{2} + y^{2} = ${c * c}`),
          step(r`Es una circunferencia con centro en el origen y radio $${c}$.`),
        ],
      };
    }
    case 'theta-const': {
      const deg = rng.pick([30, 45, 60, 120, 135, 150]);
      const t = tanParts(deg);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $\theta = ${angTex(deg)}$. Despeja $y$.`,
        answer: ans.eq('y', `${t.coefEx}x`, 'explicit'),
        answerLatex: r`y = ${t.coefTex}x`,
        seconds: 70,
        hints: [r`Como $\tan\theta = \frac{y}{x}$, toma la tangente de los dos lados.`, r`Calcula $\tan ${angTex(deg)}$ con el círculo unitario y despeja $y$.`],
        solution: [
          step(
            r`Toma la tangente de ambos lados: $\theta$ es constante, así que $\tan\theta$ también.`,
            r`\tan\theta = \tan ${angTex(deg)} = ${t.latex}`,
            { prompt: r`¿Cuánto vale $\tan ${angTex(deg)}$?`, answer: valueAnswer(t.expr) },
          ),
          step(r`Sustituye $\tan\theta = \frac{y}{x}$.`, r`\frac{y}{x} = ${t.latex}`),
          step(r`Despeja $y$ multiplicando por $x$. Es una recta que pasa por el origen.`, r`y = ${t.coefTex}x`),
        ],
      };
    }
    case 'x-const': {
      const a = nz(rng, -8, 8);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r\cos\theta = ${a}$.`,
        answer: ans.eq('x', String(a)),
        answerLatex: r`x = ${a}`,
        seconds: 40,
        hints: [r`¿A qué letra equivale $r\cos\theta$?`],
        solution: [
          step(r`Reconoce en el lado izquierdo la fórmula de $x$.`, r`x = r\cos\theta`, { prompt: r`¿Por qué expresión se sustituye $r\cos\theta$?`, answer: ans.expr('x') }),
          step(r`Sustituye. Es una recta vertical.`, r`x = ${a}`),
        ],
      };
    }
    case 'y-const': {
      const b = nz(rng, -8, 8);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r\sen\theta = ${b}$.`,
        answer: ans.eq('y', String(b)),
        answerLatex: r`y = ${b}`,
        seconds: 40,
        hints: [r`¿A qué letra equivale $r\sen\theta$?`],
        solution: [
          step(r`Reconoce en el lado izquierdo la fórmula de $y$.`, r`y = r\sen\theta`, { prompt: r`¿Por qué expresión se sustituye $r\sen\theta$?`, answer: ans.expr('y') }),
          step(r`Sustituye. Es una recta horizontal.`, r`y = ${b}`),
        ],
      };
    }
    case 'circle-cos':
    case 'circle-sin': {
      const cosine = kind === 'circle-cos';
      const a = nz(rng, -9, 9, [1, -1]);
      const v = cosine ? 'x' : 'y';
      const trig = cosine ? COS : SEN;
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r = ${fmt.terms([[a, trig]])}$.`,
        answer: ans.eq('x^2 + y^2', ex.terms([[a, v]])),
        answerLatex: r`x^{2} + y^{2} = ${fmt.terms([[a, v]])}`,
        seconds: 80,
        hints: [
          r`No puedes cambiar $${trig}$ por $${v}$ directamente: $${v} = r${trig}$, no $${trig}$.`,
          r`Multiplica los dos lados por $r$ para que aparezcan $r^2$ y $r${trig}$.`,
        ],
        solution: [
          step(
            r`Multiplica ambos lados por $r$ para fabricar las piezas $r^2$ y $r${trig}$, que sí sabemos reescribir.`,
            r`r^{2} = ${fmt.terms([[a, `r${trig}`]])}`,
          ),
          step(
            r`Sustituye $r^2 = x^2 + y^2$ y $r${trig} = ${v}$.`,
            r`x^{2} + y^{2} = ${fmt.terms([[a, v]])}`,
            { prompt: r`¿Por qué expresión se sustituye $r${trig}$?`, answer: ans.expr(v) },
          ),
          step(r`Esa es la ecuación rectangular: una circunferencia que pasa por el origen (completando cuadrados se ve su centro y su radio).`),
        ],
      };
    }
    case 'line-general': {
      const a = rng.int(1, 5);
      const b = nz(rng, -5, 5);
      const k = rng.int(2, 12);
      const den = fmt.terms([[a, COS], [b, SEN]]);
      const frac = rng.bool();
      const statement = frac
        ? r`Escribe en coordenadas rectangulares la ecuación $r = \dfrac{${k}}{${den}}$.`
        : r`Escribe en coordenadas rectangulares la ecuación $r\left(${den}\right) = ${k}$.`;
      const distributed = fmt.terms([[a, `r${COS}`], [b, `r${SEN}`]]);
      const steps: SolutionStep[] = [];
      if (frac)
        steps.push(
          step(r`Multiplica ambos lados por el denominador (que no es cero en los puntos de la curva).`, r`r\left(${den}\right) = ${k}`),
        );
      steps.push(
        step(r`Distribuye $r$ para que aparezcan $r${COS}$ y $r${SEN}$.`, `${distributed} = ${k}`),
        step(
          r`Sustituye $r${COS} = x$ y $r${SEN} = y$.`,
          r`${fmt.terms([[a, 'x'], [b, 'y']])} = ${k}`,
          { prompt: r`¿Por qué expresión se sustituye $r${SEN}$?`, answer: ans.expr('y') },
        ),
        step(r`Es la ecuación de una recta.`),
      );
      return {
        statement,
        answer: ans.eq(ex.terms([[a, 'x'], [b, 'y']]), String(k)),
        answerLatex: r`${fmt.terms([[a, 'x'], [b, 'y']])} = ${k}`,
        seconds: 80,
        hints: [r`Reparte $r$ dentro del paréntesis (o multiplica por el denominador) para formar $r\cos\theta$ y $r\sen\theta$.`, r`$r\cos\theta = x$ y $r\sen\theta = y$.`],
        solution: steps,
      };
    }
    case 'vertical-frac': {
      const useCos = rng.bool();
      const n = rng.int(1, 8);
      const trig = useCos ? COS : SEN;
      const v = useCos ? 'x' : 'y';
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r = \dfrac{${n}}{${trig}}$.`,
        answer: ans.eq(v, String(n)),
        answerLatex: r`${v} = ${n}`,
        seconds: 60,
        hints: [r`Multiplica los dos lados por $${trig}$ para quitar el denominador.`],
        solution: [
          step(r`Multiplica ambos lados por $${trig}$ para quitar el denominador.`, r`r${trig} = ${n}`),
          step(r`Sustituye $r${trig} = ${v}$.`, r`${v} = ${n}`, { prompt: r`¿Por qué expresión se sustituye $r${trig}$?`, answer: ans.expr(v) }),
          step(r`Es una recta ${useCos ? 'vertical' : 'horizontal'}.`),
        ],
      };
    }
    case 'circle-both': {
      const a = nz(rng, -6, 6);
      const b = nz(rng, -6, 6);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r = ${fmt.terms([[a, COS], [b, SEN]])}$.`,
        answer: ans.eq('x^2 + y^2', ex.terms([[a, 'x'], [b, 'y']])),
        answerLatex: r`x^{2} + y^{2} = ${fmt.terms([[a, 'x'], [b, 'y']])}`,
        seconds: 100,
        hints: [r`Multiplica los dos lados por $r$.`, r`Después usa $r^2 = x^2 + y^2$, $r\cos\theta = x$ y $r\sen\theta = y$.`],
        solution: [
          step(
            r`Multiplica ambos lados por $r$ para fabricar $r^2$, $r\cos\theta$ y $r\sen\theta$.`,
            r`r^{2} = ${fmt.terms([[a, `r${COS}`], [b, `r${SEN}`]])}`,
          ),
          step(
            r`Sustituye cada pieza por su equivalente rectangular.`,
            r`x^{2} + y^{2} = ${fmt.terms([[a, 'x'], [b, 'y']])}`,
            { prompt: r`¿Por qué expresión se sustituye $r^2$?`, answer: ans.expr('x^2 + y^2') },
          ),
          step(r`Es una circunferencia que pasa por el origen.`),
        ],
      };
    }
    case 'cardioide': {
      const a = rng.int(1, 4);
      const s = rng.sign();
      const useCos = rng.bool();
      const trig = useCos ? COS : SEN;
      const v = useCos ? 'x' : 'y';
      const inner = fmt.terms([[1, 'x^{2}'], [1, 'y^{2}'], [-s * a, v]]);
      const innerEx = ex.terms([[1, 'x^2'], [1, 'y^2'], [-s * a, v]]);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r = ${fmt.terms([[a, ''], [s * a, trig]])}$. Deja la ecuación sin raíces.`,
        answer: ans.eq(`(${innerEx})^2`, `${a * a}*(x^2 + y^2)`),
        answerLatex: r`\left(${inner}\right)^{2} = ${fmt.coef(a * a, r`\left(x^{2} + y^{2}\right)`)}`,
        seconds: 150,
        hints: [
          r`Multiplica los dos lados por $r$. Te quedará todavía una $r$ sin pareja.`,
          r`Aísla el término con $r$ en un lado y eleva al cuadrado: así $r^2$ vuelve a ser $x^2 + y^2$.`,
        ],
        solution: [
          step(
            r`Multiplica ambos lados por $r$ para fabricar $r^2$ y $r${trig}$.`,
            r`r^{2} = ${fmt.terms([[a, 'r'], [s * a, `r${trig}`]])}`,
          ),
          step(
            r`Sustituye $r^2 = x^2 + y^2$ y $r${trig} = ${v}$. Queda una $r$ que no se puede reemplazar sola.`,
            r`x^{2} + y^{2} = ${fmt.terms([[a, 'r'], [s * a, v]])}`,
            { prompt: r`¿Por qué expresión se sustituye $r${trig}$?`, answer: ans.expr(v) },
          ),
          step(r`Pasa los términos sin $r$ al lado izquierdo y deja sola la parte con $r$.`, r`${inner} = ${fmt.coef(a, 'r')}`),
          step(
            r`Eleva al cuadrado ambos lados para que $r^2$ aparezca y vuélvelo a sustituir por $x^2 + y^2$. (Al elevar al cuadrado puede entrar otra rama, pero en esta curva es la misma cardioide recorrida desde el otro lado.)`,
            r`\left(${inner}\right)^{2} = ${fmt.coef(a * a, r`\left(x^{2} + y^{2}\right)`)}`,
          ),
        ],
      };
    }
    case 'hiperbola-cos2': {
      const k = nz(rng, -9, 9);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r^{2}\cos 2\theta = ${k}$.`,
        answer: ans.eq('x^2 - y^2', String(k)),
        answerLatex: r`x^{2} - y^{2} = ${k}`,
        seconds: 100,
        hints: [r`Desarrolla $\cos 2\theta$ con $\cos 2\theta = \cos^2\theta - \sen^2\theta$.`, r`Reparte $r^2$ para formar $(r\cos\theta)^2$ y $(r\sen\theta)^2$.`],
        solution: [
          step(r`Desarrolla el ángulo doble con $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$.`, r`r^{2}\left(\cos^{2}\theta - \sen^{2}\theta\right) = ${k}`),
          step(r`Reparte $r^2$ para formar los cuadrados de $r\cos\theta$ y de $r\sen\theta$.`, r`\left(r\cos\theta\right)^{2} - \left(r\sen\theta\right)^{2} = ${k}`, { prompt: r`¿Por qué expresión se sustituye $r\cos\theta$?`, answer: ans.expr('x') }),
          step(r`Sustituye $r\cos\theta = x$ y $r\sen\theta = y$. Es una hipérbola.`, r`x^{2} - y^{2} = ${k}`),
        ],
      };
    }
    default: {
      // hiperbola-sen2: r^2 sen 2θ = 2k  →  xy = k
      const k = nz(rng, -6, 6);
      return {
        statement: r`Escribe en coordenadas rectangulares la ecuación $r^{2}\sen 2\theta = ${2 * k}$.`,
        answer: ans.eq('x*y', String(k)),
        answerLatex: r`xy = ${k}`,
        seconds: 100,
        hints: [r`Desarrolla $\sen 2\theta = 2\sen\theta\cos\theta$.`, r`Reparte $r^2$ para formar $r\cos\theta$ y $r\sen\theta$.`],
        solution: [
          step(r`Desarrolla el ángulo doble con $\sen 2\theta = 2\sen\theta\cos\theta$.`, r`2r^{2}\sen\theta\cos\theta = ${2 * k}`),
          step(r`Reparte $r^2$ en dos factores $r$ para formar $r\cos\theta$ y $r\sen\theta$.`, r`2\left(r\cos\theta\right)\left(r\sen\theta\right) = ${2 * k}`, { prompt: r`¿Por qué expresión se sustituye $r\sen\theta$?`, answer: ans.expr('y') }),
          step(r`Sustituye $r\cos\theta = x$ y $r\sen\theta = y$, y divide entre $2$.`, r`2xy = ${2 * k} \quad\Rightarrow\quad xy = ${k}`),
        ],
      };
    }
  }
}

function polarARectangular(rng: Rng, level: Level): Problem {
  const kinds: PolarKind[] =
    level === 1
      ? ['r-const', 'theta-const', 'x-const', 'y-const']
      : level === 2
        ? ['circle-cos', 'circle-sin', 'line-general', 'vertical-frac']
        : ['circle-both', 'cardioide', 'hiperbola-cos2', 'hiperbola-sen2', 'line-general'];
  const b = buildPolarARect(rng, rng.pick(kinds));
  return { variant: 'polar-a-rectangular', ...b };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de rectangular a polar                                         */
/* -------------------------------------------------------------------------- */

type RectKind =
  | 'circle-origin'
  | 'x-const'
  | 'y-const'
  | 'line-origin'
  | 'circle-cos'
  | 'circle-sin'
  | 'line-general'
  | 'circle-both'
  | 'hiperbola-cos2'
  | 'hiperbola-sen2';

function buildRectAPolar(rng: Rng, kind: RectKind): Built {
  const FORM_R = r`Escribe la ecuación polar en la forma $r = \dots$.`;
  switch (kind) {
    case 'circle-origin': {
      const c = rng.int(2, 9);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $x^{2} + y^{2} = ${c * c}$. ${FORM_R}`,
        answer: ans.eq('r', String(c), 'explicit'),
        answerLatex: r`r = ${c}`,
        seconds: 40,
        hints: [r`$x^2 + y^2$ es justamente $r^2$.`],
        solution: [
          step(r`Sustituye $x^2 + y^2 = r^2$.`, r`r^{2} = ${c * c}`, { prompt: r`¿Por qué expresión se sustituye $x^2 + y^2$?`, answer: ans.expr('r^2') }),
          step(r`Toma la raíz cuadrada positiva: $r$ es una distancia.`, r`r = \sqrt{${c * c}} = ${c}`),
        ],
      };
    }
    case 'x-const': {
      const a = nz(rng, -8, 8);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $x = ${a}$. ${FORM_R}`,
        answer: ans.eq('r', `${a}/cos(theta)`, 'explicit'),
        answerLatex: r`r = ${fracTex(a, COS)}`,
        seconds: 60,
        hints: [r`Sustituye $x = r\cos\theta$.`, r`Despeja $r$ dividiendo entre $\cos\theta$.`],
        solution: [
          step(r`Sustituye $x = r\cos\theta$.`, r`r\cos\theta = ${a}`),
          step(r`Despeja $r$ dividiendo entre $\cos\theta$ (en esta recta nunca vale $0$).`, r`r = ${fracTex(a, COS)}`, { prompt: r`¿Entre qué expresión divides para despejar $r$?`, answer: ans.expr('cos(theta)') }),
        ],
      };
    }
    case 'y-const': {
      const b = nz(rng, -8, 8);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $y = ${b}$. ${FORM_R}`,
        answer: ans.eq('r', `${b}/sin(theta)`, 'explicit'),
        answerLatex: r`r = ${fracTex(b, SEN)}`,
        seconds: 60,
        hints: [r`Sustituye $y = r\sen\theta$.`, r`Despeja $r$ dividiendo entre $\sen\theta$.`],
        solution: [
          step(r`Sustituye $y = r\sen\theta$.`, r`r\sen\theta = ${b}`),
          step(r`Despeja $r$ dividiendo entre $\sen\theta$ (en esta recta nunca vale $0$).`, r`r = ${fracTex(b, SEN)}`, { prompt: r`¿Entre qué expresión divides para despejar $r$?`, answer: ans.expr('sin(theta)') }),
        ],
      };
    }
    case 'line-origin': {
      const deg = rng.pick([30, 45, 60, 120, 135, 150]);
      const t = tanParts(deg);
      const mult = t.coefTex === '' || t.coefTex === '-' ? t.coefTex : r`${t.coefTex}\,`;
      return {
        statement: r`Escribe en coordenadas polares la ecuación $y = ${t.coefTex}x$. Usa la forma $\theta = \dots$ con $0 < \theta < \pi$.`,
        answer: ans.eq('theta', angEx(deg), 'explicit'),
        answerLatex: r`\theta = ${angTex(deg)}`,
        seconds: 70,
        hints: [r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$ y simplifica: te quedará $\tan\theta$.`, r`Busca el ángulo entre $0$ y $\pi$ cuya tangente sea ese valor.`],
        solution: [
          step(r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.`, r`r\sen\theta = ${mult}r\cos\theta`),
          step(
            r`Divide entre $r\cos\theta$ (el origen es un punto de la recta y se recupera con $r = 0$).`,
            r`\tan\theta = ${t.latex}`,
            { prompt: r`¿Cuánto vale $\tan\theta$?`, answer: valueAnswer(t.expr) },
          ),
          step(r`Busca el ángulo entre $0$ y $\pi$ cuya tangente es $${t.latex}$.`, r`\theta = ${angTex(deg)}`),
        ],
      };
    }
    case 'circle-cos':
    case 'circle-sin': {
      const cosine = kind === 'circle-cos';
      const a = nz(rng, -9, 9, [1, -1]);
      const v = cosine ? 'x' : 'y';
      const trig = cosine ? COS : SEN;
      return {
        statement: r`Escribe en coordenadas polares la ecuación $x^{2} + y^{2} = ${fmt.terms([[a, v]])}$. ${FORM_R}`,
        answer: ans.eq('r', `${a}*${cosine ? 'cos' : 'sin'}(theta)`, 'explicit'),
        answerLatex: r`r = ${fmt.terms([[a, trig]])}`,
        seconds: 80,
        hints: [r`Sustituye $x^2 + y^2 = r^2$ y $${v} = r${trig}$.`, r`Divide entre $r$ para despejarla.`],
        solution: [
          step(
            r`Sustituye $x^2 + y^2 = r^2$ y $${v} = r${trig}$.`,
            r`r^{2} = ${fmt.terms([[a, `r${trig}`]])}`,
            { prompt: r`¿Por qué expresión se sustituye $${v}$?`, answer: ans.expr(`r*${cosine ? 'cos' : 'sin'}(theta)`) },
          ),
          step(
            r`Divide entre $r$ para despejarla. (El polo $r = 0$ también está en la curva, así que no se pierde ningún punto.)`,
            r`r = ${fmt.terms([[a, trig]])}`,
          ),
        ],
      };
    }
    case 'line-general': {
      const a = rng.int(1, 5);
      const b = nz(rng, -5, 5);
      const k = rng.int(2, 12);
      const lin = fmt.terms([[a, 'x'], [b, 'y']]);
      const den = fmt.terms([[a, COS], [b, SEN]]);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $${lin} = ${k}$. ${FORM_R}`,
        answer: ans.eq('r', `${k}/(${ex.terms([[a, 'cos(theta)'], [b, 'sin(theta)']])})`, 'explicit'),
        answerLatex: r`r = \frac{${k}}{${den}}`,
        seconds: 90,
        hints: [r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.`, r`Saca $r$ como factor común y despéjala dividiendo.`],
        solution: [
          step(r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.`, `${fmt.terms([[a, `r${COS}`], [b, `r${SEN}`]])} = ${k}`),
          step(r`Saca $r$ como factor común.`, r`r\left(${den}\right) = ${k}`, { prompt: r`¿Qué factor común sacas de los dos términos?`, answer: ans.expr('r') }),
          step(r`Divide entre el paréntesis para despejar $r$.`, r`r = \frac{${k}}{${den}}`),
        ],
      };
    }
    case 'circle-both': {
      const a = nz(rng, -6, 6);
      const b = nz(rng, -6, 6);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $x^{2} + y^{2} = ${fmt.terms([[a, 'x'], [b, 'y']])}$. ${FORM_R}`,
        answer: ans.eq('r', ex.terms([[a, 'cos(theta)'], [b, 'sin(theta)']]), 'explicit'),
        answerLatex: r`r = ${fmt.terms([[a, COS], [b, SEN]])}`,
        seconds: 90,
        hints: [r`Sustituye $x^2 + y^2 = r^2$, $x = r\cos\theta$ y $y = r\sen\theta$.`, r`Todos los términos tienen una $r$: divide entre $r$.`],
        solution: [
          step(
            r`Sustituye $x^2 + y^2 = r^2$, $x = r\cos\theta$ y $y = r\sen\theta$.`,
            r`r^{2} = ${fmt.terms([[a, `r${COS}`], [b, `r${SEN}`]])}`,
            { prompt: r`¿Por qué expresión se sustituye $x^2 + y^2$?`, answer: ans.expr('r^2') },
          ),
          step(r`Divide entre $r$ (el polo $r = 0$ ya está en la curva).`, r`r = ${fmt.terms([[a, COS], [b, SEN]])}`),
        ],
      };
    }
    case 'hiperbola-cos2': {
      const k = nz(rng, -9, 9);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $x^{2} - y^{2} = ${k}$. Déjala en la forma $r^2\cos 2\theta = \dots$.`,
        answer: ans.eq('r^2*cos(2*theta)', String(k)),
        answerLatex: r`r^{2}\cos 2\theta = ${k}`,
        seconds: 100,
        hints: [r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$ y saca $r^2$ como factor común.`, r`Usa $\cos^2\theta - \sen^2\theta = \cos 2\theta$.`],
        solution: [
          step(r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.`, r`r^{2}\cos^{2}\theta - r^{2}\sen^{2}\theta = ${k}`),
          step(r`Saca $r^2$ como factor común.`, r`r^{2}\left(\cos^{2}\theta - \sen^{2}\theta\right) = ${k}`, { prompt: r`¿Qué factor común sacas?`, answer: ans.expr('r^2') }),
          step(r`Usa la identidad del ángulo doble $\cos^2\theta - \sen^2\theta = \cos 2\theta$. (Si quisieras despejar, $r^2 = ${fracTex(k, r`\cos 2\theta`)}$ donde $\cos 2\theta \neq 0$.)`, r`r^{2}\cos 2\theta = ${k}`),
        ],
      };
    }
    default: {
      // hiperbola-sen2: xy = k → r² sen 2θ = 2k
      const k = nz(rng, -6, 6);
      return {
        statement: r`Escribe en coordenadas polares la ecuación $xy = ${k}$. Déjala en la forma $r^2\sen 2\theta = \dots$.`,
        answer: ans.eq('r^2*sin(2*theta)', String(2 * k)),
        answerLatex: r`r^{2}\sen 2\theta = ${2 * k}`,
        seconds: 110,
        hints: [r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$: aparece $r^2\sen\theta\cos\theta$.`, r`Usa $\sen 2\theta = 2\sen\theta\cos\theta$: multiplica por $2$ los dos lados.`],
        solution: [
          step(r`Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.`, r`r^{2}\sen\theta\cos\theta = ${k}`),
          step(r`Multiplica por $2$ para formar $2\sen\theta\cos\theta = \sen 2\theta$.`, r`2r^{2}\sen\theta\cos\theta = ${2 * k}`, { prompt: r`¿Cuánto vale el lado derecho?`, answer: ans.num(2 * k) }),
          step(r`Usa la identidad del ángulo doble. (Para despejar: $r^2 = ${fracTex(2 * k, r`\sen 2\theta`)}$ donde $\sen 2\theta \neq 0$.)`, r`r^{2}\sen 2\theta = ${2 * k}`),
        ],
      };
    }
  }
}

function rectangularAPolar(rng: Rng, level: Level): Problem {
  const kinds: RectKind[] =
    level === 1
      ? ['circle-origin', 'x-const', 'y-const']
      : level === 2
        ? ['line-origin', 'circle-cos', 'circle-sin', 'line-general']
        : ['circle-both', 'hiperbola-cos2', 'hiperbola-sen2', 'line-general'];
  const b = buildRectAPolar(rng, rng.pick(kinds));
  return { variant: 'rectangular-a-polar', ...b };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: circunferencia polar → centro y radio                          */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number][] = [
  [3, 4],
  [4, 3],
  [6, 8],
  [8, 6],
  [5, 12],
  [12, 5],
];

function circuloCentroRadio(rng: Rng, level: Level): Problem {
  let h = 0;
  let k = 0;
  let rho = 0;
  if (level < 3) {
    // Centro sobre un eje: el radio se lee directamente.
    const m = nz(rng, -7, 7);
    if (rng.bool()) [h, k, rho] = [m, 0, Math.abs(m)];
    else [h, k, rho] = [0, m, Math.abs(m)];
  } else {
    const [p, q] = rng.pick(TRIPLES);
    h = rng.sign() * p;
    k = rng.sign() * q;
    rho = Math.sqrt(p * p + q * q);
  }
  const A = 2 * h;
  const B = 2 * k;
  const terms: [number, string][] = [];
  if (A !== 0) terms.push([A, COS]);
  if (B !== 0) terms.push([B, SEN]);
  const rhs = fmt.terms(terms);
  const rectTerms: [number, string][] = [];
  if (A !== 0) rectTerms.push([A, 'x']);
  if (B !== 0) rectTerms.push([B, 'y']);
  const rhsRect = fmt.terms(rectTerms);
  const groupX = A !== 0 ? r`\left(${fmt.terms([[1, 'x^{2}'], [-A, 'x'], [h * h, '']])}\right)` : 'x^{2}';
  const groupY = B !== 0 ? r`\left(${fmt.terms([[1, 'y^{2}'], [-B, 'y'], [k * k, '']])}\right)` : 'y^{2}';
  const sqx = h === 0 ? 'x^{2}' : `(${fmt.terms([[1, 'x'], [-h, '']])})^{2}`;
  const sqy = k === 0 ? 'y^{2}' : `(${fmt.terms([[1, 'y'], [-k, '']])})^{2}`;
  const rad2 = h * h + k * k;
  const extra = [h !== 0 ? h * h : 0, k !== 0 ? k * k : 0].filter((v) => v !== 0);

  return {
    variant: 'circulo-centro-radio',
    statement: r`La curva $r = ${rhs}$ es una circunferencia. Conviértela a coordenadas rectangulares y halla su centro y su radio.`,
    answer: ans.multi([
      [r`Centro $(h, k)$`, ans.tuple([h, k])],
      [r`Radio`, ans.num(rho)],
    ]),
    answerLatex: r`\text{centro } ${fmt.point(h, k)}, \quad \text{radio } ${rho}`,
    oracle: { kind: 'value', expr: `sqrt(${rad2})`, part: 1 },
    seconds: 130,
    hints: [
      r`Multiplica por $r$ y sustituye para llegar a $x^2 + y^2 = \dots$; después completa cuadrados.`,
      r`Al completar cuadrados, suma a ambos lados el cuadrado de la mitad del coeficiente de cada variable.`,
    ],
    solution: [
      step(
        r`Multiplica ambos lados por $r$ y sustituye $r^2 = x^2 + y^2$, $r\cos\theta = x$ y $r\sen\theta = y$.`,
        r`x^{2} + y^{2} = ${rhsRect}`,
      ),
      step(
        r`Pasa los términos lineales al lado izquierdo y completa cuadrados: suma a ambos lados el cuadrado de la mitad de cada coeficiente lineal (${extra.join(' y ')}).`,
        r`${groupX} + ${groupY} = ${extra.join(' + ')}`,
        { prompt: r`En la forma $(x - h)^{2} + (y - k)^{2} = \rho^{2}$, ¿cuánto vale el lado derecho, $\rho^{2}$?`, answer: ans.num(rad2) },
      ),
      step(
        r`Escribe cada trinomio como un cuadrado y suma el lado derecho.`,
        r`${sqx} + ${sqy} = ${rad2}`,
      ),
      step(
        r`Compara con $(x - h)^2 + (y - k)^2 = \rho^2$: el centro es $(h, k)$ y el radio es $\rho = \sqrt{${rad2}} = ${rho}$.`,
        r`\text{centro } ${fmt.point(h, k)}, \qquad \text{radio } ${rho}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/ecuaciones-polares',

  lesson: {
    intro: r`Una misma curva se puede escribir en polares o en rectangulares, y a veces una forma es mucho más fácil que la otra: la circunferencia $x^2 + y^2 = 9$ es simplemente $r = 3$. Para pasar de una a otra basta cambiar las piezas con cuatro igualdades: $x = r\cos\theta$, $y = r\sen\theta$, $x^2 + y^2 = r^2$ y $\tan\theta = \frac{y}{x}$. El truco está en saber cuándo multiplicar por $r$ para que esas piezas aparezcan.`,

    visual: {
      text: r`En la primera figura la curva \azul{azul} (en polares, $r = 4\cos\theta$) y la curva \naranja{naranja} punteada (en rectangulares, $(x-2)^2 + y^2 = 4$) coinciden punto por punto: son la misma circunferencia con dos ecuaciones distintas. El paso clave es multiplicar por $r$:

$$r = 4\cos\theta \;\Rightarrow\; \rojo{r^2} = 4\,\azul{r\cos\theta} \;\Rightarrow\; \rojo{x^2 + y^2} = 4\,\azul{x}$$

Fíjate en cómo se corresponden los colores: \rojo{$r^2$} se vuelve \rojo{$x^2 + y^2$} y \azul{$r\cos\theta$} se vuelve \azul{$x$}. La segunda figura es el «diccionario» que debes tener a la mano.`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 5.5],
            y: [-3.5, 3.5],
            equalAspect: true,
            polar: [{ r: '4*cos(theta)', theta: [0, Math.PI], color: 'azul' }],
            implicit: [{ expr: '(x - 2)^2 + y^2 - 4', color: 'naranja', dashed: true }],
            points: [{ x: 2, y: 0, color: 'rojo', label: r`(2, 0)` }],
            alt: 'Una circunferencia de radio dos con centro en el punto dos coma cero, que pasa por el origen. Se dibuja con la ecuación polar en azul y con la ecuación rectangular punteada en naranja, y coinciden.',
          }),
          caption: r`\azul{$r = 4\cos\theta$} y \naranja{$(x-2)^2 + y^2 = 4$} describen la misma circunferencia.`,
        },
        {
          figure: table({
            headers: [r`Forma polar`, r`Forma rectangular`],
            rows: [
              [r`$\azul{r\cos\theta}$`, r`$\azul{x}$`],
              [r`$\naranja{r\sen\theta}$`, r`$\naranja{y}$`],
              [r`$\rojo{r^2}$`, r`$\rojo{x^2 + y^2}$`],
              [r`$\tan\theta$`, r`$\frac{y}{x}$`],
            ],
            alt: 'Tabla de equivalencias: r coseno theta es x, r seno theta es y, r al cuadrado es x al cuadrado más y al cuadrado, y tangente de theta es y entre x.',
          }),
          caption: r`Busca estas piezas en la ecuación; si no aparecen, multiplica por $r$ para fabricarlas.`,
        },
      ],
    },

    auditory: {
      script:
        'Una curva es la misma cosa aunque la describas en dos idiomas: el de equis y ye, y el de erre y theta. Pasar de un idioma a otro es traducir, y para eso tienes un diccionario de cuatro palabras. ' +
        'Erre por coseno de theta se traduce como equis. Erre por seno de theta se traduce como ye. Erre al cuadrado se traduce como equis cuadrada más ye cuadrada. Y la tangente de theta es ye entre equis. ' +
        'Cuando traduces de polar a rectangular, busca esas piezas dentro de la ecuación. Si no aparecen, multiplica los dos lados por erre para fabricarlas. ' +
        'Por ejemplo, erre igual a cuatro coseno de theta, al multiplicar por erre, queda erre cuadrada igual a cuatro por erre coseno de theta, que se traduce como equis cuadrada más ye cuadrada igual a cuatro equis. ' +
        'Al revés, de rectangular a polar, sustituyes equis por erre coseno y ye por erre seno, y luego despejas erre o theta.',
      mnemonic: 'Si falta una erre, multiplica por erre; si sobra, divide entre erre.',
      selfTalk: 'Explica en voz alta por qué para traducir erre igual a coseno de theta conviene multiplicar los dos lados por erre antes de sustituir.',
    },

    reading: {
      text: r`**Idea.** Las coordenadas polares y las rectangulares describen el mismo plano; las ecuaciones se traducen con las relaciones

$$x = r\cos\theta, \qquad y = r\sen\theta, \qquad x^2 + y^2 = r^2, \qquad \tan\theta = \frac{y}{x}\ (x \neq 0).$$

**De polar a rectangular.**

1. Si hay constantes y funciones de $\theta$ aisladas (por ejemplo $\cos\theta$), multiplica ambos lados por $r$ (o por $r^2$) para formar $r\cos\theta$, $r\sen\theta$ o $r^2$.
2. Sustituye $r\cos\theta = x$, $r\sen\theta = y$ y $r^2 = x^2 + y^2$.
3. Si queda una $r$ sola, aíslala y eleva al cuadrado para eliminarla.

**De rectangular a polar.**

1. Sustituye $x = r\cos\theta$ y $y = r\sen\theta$.
2. Factoriza $r$ (o $r^2$) y despeja $r$ (o $r^2$) o $\theta$.
3. Simplifica con identidades como $\cos^2\theta - \sen^2\theta = \cos 2\theta$ y $2\sen\theta\cos\theta = \sen 2\theta$.

**Notas.**

- Multiplicar o dividir entre $r$ puede añadir o quitar el polo ($r = 0$). En las curvas de este tema el polo ya pertenece a la curva, así que no se pierde ni se gana nada.
- Al elevar al cuadrado para eliminar una $r$ puede aparecer otra rama; en las cardioides esa rama es la misma curva.
- $\theta = \alpha$ es una recta por el origen con pendiente $\tan\alpha$ (recuerda que $r$ puede ser negativa).`,
      terms: [
        { term: 'Ecuación polar', def: r`Ecuación en $r$ y $\theta$, como $r = 2 + 2\cos\theta$.` },
        { term: 'Polo', def: r`El origen $(0, 0)$, que en polares es cualquier punto con $r = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Convierte a mano $r = 6\cos\theta + 8\sen\theta$: multiplica por $r$, sustituye y completa cuadrados para hallar el centro y el radio. **Antes de comprobarlo**, predice qué circunferencia saldrá. Luego mueve los deslizadores $a$ y $b$ de la exploración hasta que la gráfica sea $r = a\cos\theta + b\sen\theta$ con $a = 6$ y $b = 8$ y compara con tus lecturas. Después busca qué pasa con el centro cuando cambias solo $a$, y qué relación hay entre el punto $(a, b)$ y la circunferencia.`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: -8, max: 8, step: 1, value: 4 },
          { name: 'b', label: r`b`, min: -8, max: 8, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-10, 10],
          equalAspect: true,
          polar: [{ r: 'a*cos(theta) + b*sin(theta)', theta: [0, 2 * Math.PI], color: 'azul' }],
          segments: [{ from: [0, 0], to: ['a', 'b'], color: 'gris', dashed: true }],
          points: [
            { x: 'a/2', y: 'b/2', color: 'rojo', label: r`C` },
            { x: 'a', y: 'b', color: 'naranja' },
          ],
          alt: 'Circunferencia azul que pasa por el origen y cuyo diámetro es el segmento punteado desde el origen hasta el punto naranja (a, b). El punto rojo C es su centro.',
        }),
        readouts: [
          { label: r`Centro: $x = \frac{a}{2}$`, expr: 'a/2', decimals: 1 },
          { label: r`Centro: $y = \frac{b}{2}$`, expr: 'b/2', decimals: 1 },
          { label: r`Radio $\frac{\sqrt{a^2 + b^2}}{2}$`, expr: 'sqrt(a^2 + b^2)/2', decimals: 2 },
        ],
        prompt: r`La circunferencia \azul{azul} es $r = a\cos\theta + b\sen\theta$. Su centro \rojo{C} es el punto medio entre el origen y el punto \naranja{$(a, b)$}. ¿Qué valores de $a$ y $b$ dan un radio entero?`,
      },
    },

    formulas: [
      r`x = r\cos\theta, \qquad y = r\sen\theta`,
      r`x^2 + y^2 = r^2, \qquad \tan\theta = \frac{y}{x}`,
      r`r = a\cos\theta + b\sen\theta \;\Longleftrightarrow\; x^2 + y^2 = ax + by`,
    ],

    mistakes: [
      {
        wrong: r`$r = 4\cos\theta \;\Rightarrow\; r = 4x$`,
        right: r`$x^2 + y^2 = 4x$`,
        why: r`$\cos\theta$ no es $x$: lo que vale $x$ es $r\cos\theta$. Multiplica primero por $r$ para que aparezca esa pieza y $r^2$.`,
      },
      {
        wrong: r`$r = 5 \;\Rightarrow\; x + y = 5$`,
        right: r`$x^2 + y^2 = 25$`,
        why: r`$r = \sqrt{x^2 + y^2}$, no $x + y$. Eleva al cuadrado los dos lados para que aparezca $r^2 = x^2 + y^2$.`,
      },
      {
        wrong: r`$\theta = \frac{\pi}{3} \;\Rightarrow\; y = \frac{x}{\sqrt{3}}$`,
        right: r`$y = \sqrt{3}\,x$`,
        why: r`$\tan\theta = \frac{y}{x}$ (no $\frac{x}{y}$), y $\tan\frac{\pi}{3} = \sqrt{3}$. Escribe $\frac{y}{x} = \sqrt{3}$ y despeja $y$.`,
      },
    ],

    realWorld: r`Los programas de gráficas y los robots usan ambas formas: describir una antena o un radar es más simple en polares, pero la pantalla dibuja en $(x, y)$, así que se convierte una forma en la otra todo el tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['polar-a-rectangular', 'rectangular-a-polar'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'rectangular-a-polar':
        return rectangularAPolar(rng, level);
      case 'circulo-centro-radio':
        return circuloCentroRadio(rng, level);
      default:
        return polarARectangular(rng, level);
    }
  },
});
