/**
 * Demostrar identidades: elegir y ordenar los pasos que transforman un lado de una identidad en el otro.
 *
 * Cada identidad es una cadena de expresiones (en sintaxis del motor) con la justificación de cada paso.
 * Todo lo que se muestra sale de esas expresiones con `tex()`, de modo que lo que se lee es exactamente
 * lo que el arnés comprueba numéricamente.
 */
import { defineTopic, r, ans, step, graph, table, tex } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['ordenar-pasos', 'justificar-paso', 'siguiente-paso'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Justificaciones                                                            */
/* -------------------------------------------------------------------------- */

type Cat =
  | 'cociente'
  | 'reciproca'
  | 'pitagorica'
  | 'comun'
  | 'conjugado'
  | 'desarrollar'
  | 'factorizar'
  | 'fracciones'
  | 'reordenar'
  | 'simplificar';

const LABEL: Record<Cat, string> = {
  cociente: 'identidad de cociente',
  reciproca: 'identidad recíproca',
  pitagorica: 'identidad pitagórica',
  comun: 'suma de fracciones con denominador común',
  conjugado: 'multiplicar arriba y abajo por el conjugado',
  desarrollar: 'desarrollar un producto o una potencia',
  factorizar: 'factorizar',
  fracciones: 'operar con fracciones (multiplicar, dividir o cancelar)',
  reordenar: 'reordenar y agrupar términos',
  simplificar: 'simplificar (operar números, quitar un factor 1)',
};

/** Justificaciones que NUNCA son válidas a la vez que la correcta (para los distractores). */
const SAFE_DISTRACTORS: Record<Cat, Cat[]> = {
  cociente: ['pitagorica', 'comun', 'factorizar', 'conjugado', 'desarrollar'],
  reciproca: ['pitagorica', 'comun', 'factorizar', 'conjugado', 'desarrollar'],
  pitagorica: ['cociente', 'reciproca', 'comun', 'conjugado', 'factorizar'],
  comun: ['cociente', 'reciproca', 'pitagorica', 'conjugado', 'factorizar'],
  conjugado: ['cociente', 'reciproca', 'pitagorica', 'comun'],
  desarrollar: ['cociente', 'reciproca', 'conjugado', 'comun'],
  factorizar: ['cociente', 'reciproca', 'conjugado', 'comun'],
  fracciones: ['cociente', 'reciproca', 'pitagorica', 'conjugado'],
  reordenar: ['cociente', 'reciproca', 'pitagorica', 'conjugado', 'comun'],
  simplificar: ['cociente', 'reciproca', 'conjugado', 'comun'],
};

/* -------------------------------------------------------------------------- */
/*  Banco de identidades                                                       */
/* -------------------------------------------------------------------------- */

interface Step {
  /** Expresión tras el paso (sintaxis del motor, variable x). El último paso es el lado derecho. */
  e: string;
  cat: Cat;
  /** Qué se hace y por qué (RichText; `{v}` no se usa: las descripciones no llevan la variable). */
  d: string;
  /** El paso admite dos justificaciones razonables: no se pregunta «qué lo justifica». */
  amb?: boolean;
}

interface Trap {
  /** El estudiante ya llegó a la expresión número `after` (0 = lado izquierdo); el paso siguiente es `steps[after]`. */
  after: number;
  wrong: { e: string; why: string }[];
}

interface Ident {
  lhs: string;
  steps: Step[];
  traps: Trap[];
}

const sinCos = (a: 'sin' | 'cos'): { P: string; Q: string; sec: string; QN: string; PN: string } => ({
  P: `${a}(x)`,
  Q: `${a === 'sin' ? 'cos' : 'sin'}(x)`,
  sec: a === 'sin' ? 'sec(x)' : 'csc(x)',
  QN: a === 'sin' ? r`\cos` : r`\sen`,
  PN: a === 'sin' ? r`\sen` : r`\cos`,
});

const BUILDERS: { id: string; steps: number; build: (rng: Rng) => Ident }[] = [
  // tan + cot = sec csc
  {
    id: 'tan-cot',
    steps: 4,
    build: () => ({
      lhs: 'tan(x)+cot(x)',
      steps: [
        { e: 'sin(x)/cos(x)+cos(x)/sin(x)', cat: 'cociente', d: r`Escribe $\tan$ y $\cot$ con seno y coseno.` },
        { e: '(sin(x)^2+cos(x)^2)/(cos(x)*sin(x))', cat: 'comun', d: r`Suma las fracciones con el denominador común $\cos\,\sen$: cada numerador se multiplica por el denominador de la otra fracción.` },
        { e: '1/(cos(x)*sin(x))', cat: 'pitagorica', d: r`Reemplaza $\sen^2 + \cos^2$ por $1$.` },
        { e: 'sec(x)*csc(x)', cat: 'reciproca', d: r`Separa en dos fracciones y reconoce $\sec = \frac{1}{\cos}$ y $\csc = \frac{1}{\sen}$.` },
      ],
      traps: [
        {
          after: 1,
          wrong: [
            { e: '(sin(x)+cos(x))/(cos(x)+sin(x))', why: r`Sumar numeradores con numeradores y denominadores con denominadores no es sumar fracciones.` },
            { e: '(sin(x)*cos(x)+cos(x)*sin(x))/(cos(x)*sin(x))', why: r`El numerador de $\frac{\sen}{\cos}$ se multiplica por $\sen$ (el denominador de la otra), no por $\cos$: debe quedar $\sen^2 + \cos^2$.` },
            { e: '(sin(x)^2-cos(x)^2)/(cos(x)*sin(x))', why: r`Los numeradores se suman; aquí se restaron.` },
          ],
        },
      ],
    }),
  },
  // S/(1 − C) = (1 + C)/S
  {
    id: 'conjugado',
    steps: 4,
    build: (rng) => {
      const { P: S, Q: C } = sinCos(rng.pick(['sin', 'cos'] as const));
      const cn = sinCos(S.startsWith('sin') ? 'sin' : 'cos');
      return {
        lhs: `${S}/(1-${C})`,
        steps: [
          { e: `${S}*(1+${C})/((1-${C})*(1+${C}))`, cat: 'conjugado', d: r`Multiplica numerador y denominador por el conjugado $1 + ${cn.QN}$ del denominador.` },
          { e: `${S}*(1+${C})/(1-${C}^2)`, cat: 'desarrollar', d: r`El denominador es una diferencia de cuadrados: $(1 - a)(1 + a) = 1 - a^2$.` },
          { e: `${S}*(1+${C})/${S}^2`, cat: 'pitagorica', d: r`De $\sen^2 + \cos^2 = 1$ se tiene $1 - ${cn.QN}^2 = ${cn.PN}^2$.` },
          { e: `(1+${C})/${S}`, cat: 'fracciones', d: r`Cancela un factor $${cn.PN}$ de arriba con uno de abajo.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `${S}*(1+${C})/(1-${C})`, why: r`Si multiplicas solo el numerador, cambias el valor de la fracción: hay que multiplicar arriba y abajo por lo mismo.` },
              { e: `${S}-${S}/${C}`, why: r`El denominador de una fracción no se puede separar en una resta de fracciones.` },
              { e: `${S}*(1-${C})/((1-${C})*(1+${C}))`, why: r`Arriba y abajo hay que multiplicar por el MISMO factor; aquí arriba se usó $1 - ${cn.QN}$ y abajo $1 + ${cn.QN}$.` },
            ],
          },
        ],
      };
    },
  },
  // (sen + cos)² = 1 + 2 sen cos
  {
    id: 'cuadrado-suma',
    steps: 3,
    build: () => ({
      lhs: '(sin(x)+cos(x))^2',
      steps: [
        { e: 'sin(x)^2+2*sin(x)*cos(x)+cos(x)^2', cat: 'desarrollar', d: r`Desarrolla el binomio: $(a + b)^2 = a^2 + 2ab + b^2$.` },
        { e: 'sin(x)^2+cos(x)^2+2*sin(x)*cos(x)', cat: 'reordenar', d: r`Reordena los términos para juntar $\sen^2$ y $\cos^2$.` },
        { e: '1+2*sin(x)*cos(x)', cat: 'pitagorica', d: r`Reemplaza $\sen^2 + \cos^2$ por $1$.` },
      ],
      traps: [
        {
          after: 0,
          wrong: [
            { e: 'sin(x)^2+cos(x)^2', why: r`$(a + b)^2$ no es $a^2 + b^2$: falta el doble producto $2ab$.` },
            { e: 'sin(x)^2+2*sin(x)*cos(x)-cos(x)^2', why: r`En $(a + b)^2$ todos los términos del desarrollo se suman.` },
            { e: '2*sin(x)+2*cos(x)', why: r`Elevar al cuadrado no es multiplicar por $2$.` },
          ],
        },
      ],
    }),
  },
  // A·(tan + cot)
  {
    id: 'factor-tan-cot',
    steps: 5,
    build: (rng) => {
      const A = rng.pick(['cos', 'sin'] as const);
      if (A === 'cos') {
        return {
          lhs: 'cos(x)*(tan(x)+cot(x))',
          steps: [
            { e: 'cos(x)*(sin(x)/cos(x)+cos(x)/sin(x))', cat: 'cociente', d: r`Escribe $\tan$ y $\cot$ con seno y coseno.` },
            { e: 'sin(x)+cos(x)^2/sin(x)', cat: 'desarrollar', d: r`Distribuye $\cos$ en los dos términos: $\cos\cdot\frac{\sen}{\cos} = \sen$ y $\cos\cdot\frac{\cos}{\sen} = \frac{\cos^2}{\sen}$.` },
            { e: '(sin(x)^2+cos(x)^2)/sin(x)', cat: 'comun', d: r`Suma con denominador común $\sen$.` },
            { e: '1/sin(x)', cat: 'pitagorica', d: r`Reemplaza $\sen^2 + \cos^2$ por $1$.` },
            { e: 'csc(x)', cat: 'reciproca', d: r`Reconoce $\csc = \frac{1}{\sen}$.` },
          ],
          traps: [
            {
              after: 1,
              wrong: [
                { e: 'sin(x)+cos(x)', why: r`Al distribuir, $\cos$ multiplica a ambas fracciones: $\cos\cdot\frac{\cos}{\sen}$ no es $\cos$.` },
                { e: 'sin(x)/cos(x)+cos(x)^2/sin(x)', why: r`Distribuir significa multiplicar TODOS los términos del paréntesis; aquí se olvidó el primero.` },
                { e: 'sin(x)+cos(x)/sin(x)', why: r`El segundo término quedó con $\cos$ en lugar de $\cos^2$: $\cos\cdot\cos = \cos^2$.` },
              ],
            },
          ],
        };
      }
      return {
        lhs: 'sin(x)*(tan(x)+cot(x))',
        steps: [
          { e: 'sin(x)*(sin(x)/cos(x)+cos(x)/sin(x))', cat: 'cociente', d: r`Escribe $\tan$ y $\cot$ con seno y coseno.` },
          { e: 'sin(x)^2/cos(x)+cos(x)', cat: 'desarrollar', d: r`Distribuye $\sen$ en los dos términos: $\sen\cdot\frac{\sen}{\cos} = \frac{\sen^2}{\cos}$ y $\sen\cdot\frac{\cos}{\sen} = \cos$.` },
          { e: '(sin(x)^2+cos(x)^2)/cos(x)', cat: 'comun', d: r`Suma con denominador común $\cos$.` },
          { e: '1/cos(x)', cat: 'pitagorica', d: r`Reemplaza $\sen^2 + \cos^2$ por $1$.` },
          { e: 'sec(x)', cat: 'reciproca', d: r`Reconoce $\sec = \frac{1}{\cos}$.` },
        ],
        traps: [
          {
            after: 1,
            wrong: [
              { e: 'sin(x)+cos(x)', why: r`Al distribuir, $\sen$ multiplica a ambas fracciones: $\sen\cdot\frac{\sen}{\cos}$ no es $\sen$.` },
              { e: 'sin(x)^2/cos(x)+cos(x)/sin(x)', why: r`Distribuir significa multiplicar TODOS los términos del paréntesis; aquí se olvidó el segundo.` },
              { e: 'sin(x)/cos(x)+cos(x)', why: r`El primer término quedó con $\sen$ en lugar de $\sen^2$: $\sen\cdot\sen = \sen^2$.` },
            ],
          },
        ],
      };
    },
  },
  // csc − sen = cos cot   /   sec − cos = sen tan
  {
    id: 'recproca-menos',
    steps: 5,
    build: (rng) => {
      const { P: A, Q: B, PN, QN } = sinCos(rng.pick(['sin', 'cos'] as const));
      const rec = A.startsWith('sin') ? 'csc' : 'sec';
      const T = A.startsWith('sin') ? 'cot' : 'tan';
      return {
        lhs: `${rec}(x)-${A}`,
        steps: [
          { e: `1/${A}-${A}`, cat: 'reciproca', d: r`Escribe la recíproca con $${PN}$: $${rec === 'csc' ? r`\csc = \frac{1}{\sen}` : r`\sec = \frac{1}{\cos}`}$.` },
          { e: `(1-${A}^2)/${A}`, cat: 'comun', d: r`Resta con denominador común: $${PN} = \frac{${PN}^2}{${PN}}$.` },
          { e: `${B}^2/${A}`, cat: 'pitagorica', d: r`De $\sen^2 + \cos^2 = 1$ se tiene $1 - ${PN}^2 = ${QN}^2$.` },
          { e: `${B}*(${B}/${A})`, cat: 'factorizar', d: r`Separa $${QN}^2 = ${QN}\cdot${QN}$ para formar un cociente.` },
          { e: `${B}*${T}(x)`, cat: 'cociente', d: r`Reconoce $\frac{${QN}}{${PN}}$ como $${T === 'cot' ? r`\cot` : r`\tan`}$.` },
        ],
        traps: [
          {
            after: 1,
            wrong: [
              { e: `(1-${A})/${A}`, why: r`Al pasar $${PN}$ a denominador $${PN}$ queda $\frac{${PN}^2}{${PN}}$, no $${PN}$ solo.` },
              { e: `(1-${A}^2)/${A}^2`, why: r`El denominador común es $${PN}$, no $${PN}^2$.` },
              { e: `(1+${A}^2)/${A}`, why: r`Es una resta: $\frac{1}{${PN}} - \frac{${PN}^2}{${PN}} = \frac{1 - ${PN}^2}{${PN}}$.` },
            ],
          },
        ],
      };
    },
  },
  // 1/(1−S) + 1/(1+S)
  {
    id: 'suma-conjugados',
    steps: 4,
    build: (rng) => {
      const { P: S, Q: V, sec, PN, QN } = sinCos(rng.pick(['sin', 'cos'] as const));
      return {
        lhs: `1/(1-${S})+1/(1+${S})`,
        steps: [
          { e: `((1+${S})+(1-${S}))/((1-${S})*(1+${S}))`, cat: 'comun', d: r`Suma con denominador común $(1 - ${PN})(1 + ${PN})$.` },
          { e: `2/(1-${S}^2)`, cat: 'desarrollar', d: r`En el numerador se cancela $${PN}$ con $-${PN}$; el denominador es una diferencia de cuadrados.` },
          { e: `2/${V}^2`, cat: 'pitagorica', d: r`De $\sen^2 + \cos^2 = 1$ se tiene $1 - ${PN}^2 = ${QN}^2$.` },
          { e: `2*${sec}^2`, cat: 'reciproca', d: r`Escribe $\frac{1}{${QN}^2}$ como $${QN === r`\cos` ? r`\sec^2` : r`\csc^2`}$.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `2/((1-${S})+(1+${S}))`, why: r`Los denominadores no se suman: el denominador común es su producto.` },
              { e: `1/((1-${S})*(1+${S}))`, why: r`Eso es el producto de las dos fracciones, no su suma.` },
              { e: `(1+${S})/(1-${S})`, why: r`Eso es un cociente; las fracciones están sumadas.` },
            ],
          },
        ],
      };
    },
  },
  // sen · sec = tan   /   cos · csc = cot
  {
    id: 'producto-recproca',
    steps: 3,
    build: (rng) => {
      const sinFirst = rng.bool();
      const N = sinFirst ? 'sin(x)' : 'cos(x)';
      const D = sinFirst ? 'cos(x)' : 'sin(x)';
      const rec = sinFirst ? 'sec' : 'csc';
      const T = sinFirst ? 'tan' : 'cot';
      const Nn = sinFirst ? r`\sen` : r`\cos`;
      const Dn = sinFirst ? r`\cos` : r`\sen`;
      return {
        lhs: `${N}*${rec}(x)`,
        steps: [
          { e: `${N}*(1/${D})`, cat: 'reciproca', d: r`Escribe $${rec === 'sec' ? r`\sec = \frac{1}{\cos}` : r`\csc = \frac{1}{\sen}`}$.` },
          { e: `${N}/${D}`, cat: 'fracciones', d: r`Multiplica: $${Nn}\cdot\frac{1}{${Dn}} = \frac{${Nn}}{${Dn}}$.` },
          { e: `${T}(x)`, cat: 'cociente', d: r`Reconoce $\frac{${Nn}}{${Dn}} = ${T === 'tan' ? r`\tan` : r`\cot`}$.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `${N}*${D}`, why: r`$${rec === 'sec' ? r`\sec` : r`\csc`}$ es $\frac{1}{${Dn}}$, no $${Dn}$.` },
              { e: `1/(${N}*${D})`, why: r`Solo la función $${rec === 'sec' ? r`\sec` : r`\csc`}$ se reemplaza por su recíproca; $${Nn}$ se queda como está.` },
              { e: `${N}*(1/${N})`, why: r`La recíproca de $${rec === 'sec' ? r`\sec` : r`\csc`}$ se escribe con $${Dn}$, no con $${Nn}$.` },
            ],
          },
        ],
      };
    },
  },
  // sec / csc = tan   /   csc / sec = cot
  {
    id: 'cociente-recprocas',
    steps: 4,
    build: (rng) => {
      const secTop = rng.bool();
      const top = secTop ? 'sec' : 'csc';
      const bot = secTop ? 'csc' : 'sec';
      const a = secTop ? 'cos(x)' : 'sin(x)'; // denominador de la recíproca de arriba
      const b = secTop ? 'sin(x)' : 'cos(x)';
      const T = secTop ? 'tan' : 'cot';
      const an = secTop ? r`\cos` : r`\sen`;
      const bn = secTop ? r`\sen` : r`\cos`;
      return {
        lhs: `${top}(x)/${bot}(x)`,
        steps: [
          { e: `(1/${a})/(1/${b})`, cat: 'reciproca', d: r`Escribe $\sec$ y $\csc$ como recíprocas de $\cos$ y $\sen$.` },
          { e: `(1/${a})*${b}`, cat: 'fracciones', d: r`Dividir entre una fracción es multiplicar por su inverso.` },
          { e: `${b}/${a}`, cat: 'fracciones', d: r`Multiplica las fracciones.` },
          { e: `${T}(x)`, cat: 'cociente', d: r`Reconoce $\frac{${bn}}{${an}}$ como $${T === 'tan' ? r`\tan` : r`\cot`}$.` },
        ],
        traps: [
          {
            after: 1,
            wrong: [
              { e: `(1/${a})*(1/${b})`, why: r`Dividir entre una fracción es multiplicar por su INVERSO, no por la misma fracción.` },
              { e: `(1/${a})-(1/${b})`, why: r`Se trata de un cociente, no de una resta.` },
              { e: `${a}*${b}`, why: r`Solo se debe invertir la fracción del denominador; la de arriba se queda igual.` },
            ],
          },
        ],
      };
    },
  },
  // 1 − 2 sen² = 2 cos² − 1  (y la simétrica)
  {
    id: 'doble-forma',
    steps: 3,
    build: (rng) => {
      const { P: A, Q: B } = sinCos(rng.pick(['sin', 'cos'] as const));
      return {
        lhs: `1-2*${A}^2`,
        steps: [
          { e: `1-2*(1-${B}^2)`, cat: 'pitagorica', d: r`De $\sen^2 + \cos^2 = 1$ se despeja el cuadrado que queremos cambiar.` },
          { e: `1-2+2*${B}^2`, cat: 'desarrollar', d: r`Distribuye el $-2$ (cuidado con los signos).` },
          { e: `2*${B}^2-1`, cat: 'simplificar', d: r`Reduce $1 - 2 = -1$ y ordena los términos.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `1-2*(1+${B}^2)`, why: r`De $\sen^2 + \cos^2 = 1$ se obtiene $\text{cuadrado} = 1 - \text{otro cuadrado}$, con signo menos.` },
              { e: `1-2*(${B}^2-1)`, why: r`Se invirtió la resta: es $1 - ${B.startsWith('cos') ? r`\cos^2` : r`\sen^2`}$ y no al revés.` },
              { e: `1-2*${B}^2`, why: r`No se puede cambiar $\sen^2$ por $\cos^2$ sin más: la identidad dice que uno es $1$ menos el otro.` },
            ],
          },
        ],
      };
    },
  },
  // tan / (1 + tan²) = sen cos   /   cot / (1 + cot²) = sen cos
  {
    id: 'tan-sobre-sec2',
    steps: 4,
    build: (rng) => {
      const useTan = rng.bool();
      const T = useTan ? 'tan' : 'cot';
      const S = useTan ? 'sec' : 'csc';
      const oppS = useTan ? 'csc' : 'sec';
      const c = useTan ? 'cos(x)' : 'sin(x)';
      const ratio = useTan ? 'sin(x)/cos(x)' : 'cos(x)/sin(x)';
      const cn = useTan ? r`\cos` : r`\sen`;
      return {
        lhs: `${T}(x)/(1+${T}(x)^2)`,
        steps: [
          { e: `${T}(x)/${S}(x)^2`, cat: 'pitagorica', d: r`Usa $1 + ${T === 'tan' ? r`\tan^2 = \sec^2` : r`\cot^2 = \csc^2`}$ en el denominador.` },
          { e: `${T}(x)*${c}^2`, cat: 'reciproca', d: r`Dividir entre $${S === 'sec' ? r`\sec^2` : r`\csc^2`}$ es multiplicar por $${cn}^2$.` },
          { e: `(${ratio})*${c}^2`, cat: 'cociente', d: r`Escribe $${T === 'tan' ? r`\tan` : r`\cot`}$ con seno y coseno.` },
          { e: 'sin(x)*cos(x)', cat: 'fracciones', d: r`Cancela un factor $${cn}$ de arriba con uno de abajo.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `${T}(x)/${S}(x)`, why: r`La identidad pitagórica da $${S === 'sec' ? r`\sec^2` : r`\csc^2`}$ (al cuadrado), no la función sola.` },
              { e: `${T}(x)/${T}(x)^2`, why: r`$1 + ${T === 'tan' ? r`\tan^2` : r`\cot^2`}$ no se reduce a $${T === 'tan' ? r`\tan^2` : r`\cot^2`}$: el $1$ no desaparece.` },
              { e: `${T}(x)/${oppS}(x)^2`, why: r`Se usó la identidad de la otra pareja: aquí corresponde $${S === 'sec' ? r`\sec^2` : r`\csc^2`}$.` },
            ],
          },
        ],
      };
    },
  },
  // sen⁴ − cos⁴ = sen² − cos²
  {
    id: 'cuarta-potencia',
    steps: 3,
    build: () => ({
      lhs: 'sin(x)^4-cos(x)^4',
      steps: [
        { e: '(sin(x)^2-cos(x)^2)*(sin(x)^2+cos(x)^2)', cat: 'factorizar', d: r`Es una diferencia de cuadrados con $a = \sen^2$ y $b = \cos^2$: $a^2 - b^2 = (a - b)(a + b)$.` },
        { e: '(sin(x)^2-cos(x)^2)*1', cat: 'pitagorica', d: r`Reemplaza $\sen^2 + \cos^2$ por $1$.` },
        { e: 'sin(x)^2-cos(x)^2', cat: 'simplificar', d: r`Multiplicar por $1$ no cambia nada.` },
      ],
      traps: [
        {
          after: 0,
          wrong: [
            { e: '(sin(x)^2+cos(x)^2)*(sin(x)^2+cos(x)^2)', why: r`Una diferencia de cuadrados se factoriza con un factor de resta y uno de suma, no con dos sumas.` },
            { e: '(sin(x)-cos(x))^4', why: r`$a^4 - b^4$ no es $(a - b)^4$.` },
            { e: '(sin(x)^2-cos(x)^2)*(sin(x)^2-cos(x)^2)', why: r`Falta el factor de suma: $(a - b)(a + b)$, no $(a - b)(a - b)$.` },
          ],
        },
      ],
    }),
  },
  // (1 + tan²)/tan² = csc²   /   (1 + cot²)/cot² = sec²
  {
    id: 'uno-mas-tan2',
    steps: 4,
    build: (rng) => {
      const useTan = rng.bool();
      const T = useTan ? 'tan' : 'cot';
      const S = useTan ? 'sec' : 'csc';
      const R = useTan ? 'csc' : 'sec';
      const co = useTan ? 'cos(x)' : 'sin(x)';
      const other = useTan ? 'sin(x)' : 'cos(x)';
      return {
        lhs: `(1+${T}(x)^2)/${T}(x)^2`,
        steps: [
          { e: `${S}(x)^2/${T}(x)^2`, cat: 'pitagorica', d: r`Usa $1 + ${T === 'tan' ? r`\tan^2 = \sec^2` : r`\cot^2 = \csc^2`}$ en el numerador.` },
          { e: `(1/${co}^2)*(${co}^2/${other}^2)`, cat: 'cociente', amb: true, d: r`Escribe $${S === 'sec' ? r`\sec^2` : r`\csc^2`}$ y $${T === 'tan' ? r`\tan^2` : r`\cot^2`}$ con seno y coseno; dividir es multiplicar por el inverso.` },
          { e: `1/${other}^2`, cat: 'fracciones', d: r`Cancela $${useTan ? r`\cos^2` : r`\sen^2`}$ de arriba con el de abajo.` },
          { e: `${R}(x)^2`, cat: 'reciproca', d: r`Reconoce $\frac{1}{${useTan ? r`\sen^2` : r`\cos^2`}} = ${R === 'csc' ? r`\csc^2` : r`\sec^2`}$.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `${S}(x)/${T}(x)`, why: r`La identidad pitagórica da el cuadrado: $${S === 'sec' ? r`\sec^2` : r`\csc^2`}$.` },
              { e: `${S}(x)^2/${T}(x)`, why: r`El denominador conserva su exponente: es $${T === 'tan' ? r`\tan^2` : r`\cot^2`}$.` },
              { e: `2/${T}(x)^2`, why: r`$1 + ${T === 'tan' ? r`\tan^2` : r`\cot^2`}$ no es $1 + 1$: solo el $1$ vale $1$.` },
            ],
          },
        ],
      };
    },
  },
  // sen/csc + cos/sec = 1
  {
    id: 'sobre-recprocas',
    steps: 3,
    build: () => ({
      lhs: 'sin(x)/csc(x)+cos(x)/sec(x)',
      steps: [
        { e: 'sin(x)/(1/sin(x))+cos(x)/(1/cos(x))', cat: 'reciproca', d: r`Escribe $\csc = \frac{1}{\sen}$ y $\sec = \frac{1}{\cos}$.` },
        { e: 'sin(x)^2+cos(x)^2', cat: 'fracciones', d: r`Dividir entre $\frac{1}{a}$ es multiplicar por $a$.` },
        { e: '1', cat: 'pitagorica', d: r`Aplica $\sen^2 + \cos^2 = 1$.` },
      ],
      traps: [
        {
          after: 0,
          wrong: [
            { e: 'sin(x)/sin(x)+cos(x)/cos(x)', why: r`$\csc$ es el recíproco de $\sen$: $\frac{1}{\sen}$, no $\sen$.` },
            { e: 'sin(x)*cos(x)+cos(x)*sin(x)', why: r`$\csc$ es $\frac{1}{\sen}$ y $\sec$ es $\frac{1}{\cos}$; no se intercambian.` },
            { e: 'sin(x)/cos(x)+cos(x)/sin(x)', why: r`Se confundió $\csc$ con $\cos$ y $\sec$ con $\sen$; son recíprocas de la otra función.` },
          ],
        },
      ],
    }),
  },
  // Q/(1 + P) + (1 + P)/Q = 2 rec(Q)
  {
    id: 'suma-cruzada',
    steps: 6,
    build: (rng) => {
      const { P, Q, sec, PN, QN } = sinCos(rng.pick(['sin', 'cos'] as const));
      return {
        lhs: `${Q}/(1+${P})+(1+${P})/${Q}`,
        steps: [
          { e: `(${Q}^2+(1+${P})^2)/(${Q}*(1+${P}))`, cat: 'comun', d: r`Suma con denominador común $${QN}(1 + ${PN})$.` },
          { e: `(${Q}^2+1+2*${P}+${P}^2)/(${Q}*(1+${P}))`, cat: 'desarrollar', d: r`Desarrolla $(1 + ${PN})^2 = 1 + 2${PN} + ${PN}^2$.` },
          { e: `(1+1+2*${P})/(${Q}*(1+${P}))`, cat: 'pitagorica', d: r`Reemplaza $${QN}^2 + ${PN}^2$ por $1$.` },
          { e: `2*(1+${P})/(${Q}*(1+${P}))`, cat: 'factorizar', d: r`Reduce $1 + 1 = 2$ y saca el factor común $2$ del numerador.` },
          { e: `2/${Q}`, cat: 'fracciones', d: r`Cancela el factor $1 + ${PN}$.` },
          { e: `2*${sec}`, cat: 'reciproca', d: r`Escribe $\frac{1}{${QN}}$ como $${QN === r`\cos` ? r`\sec` : r`\csc`}$.` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `(${Q}+1+${P})/(${Q}*(1+${P}))`, why: r`El numerador de cada fracción se multiplica por el denominador de la OTRA: salen cuadrados, no sumas simples.` },
              { e: `(${Q}^2+(1+${P})^2)/(${Q}+(1+${P}))`, why: r`El denominador común es el producto de los denominadores, no su suma.` },
              { e: `(${Q}*(1+${P})+(1+${P})*${Q})/(${Q}*(1+${P}))`, why: r`Al cruzar, $${QN}$ se multiplica por $${QN}$ (no por $1 + ${PN}$) y $1 + ${PN}$ por $1 + ${PN}$.` },
            ],
          },
        ],
      };
    },
  },
  // Q²/(1 − P) = 1 + P
  {
    id: 'cuadrado-sobre-uno-menos',
    steps: 3,
    build: (rng) => {
      const { P, Q, PN, QN } = sinCos(rng.pick(['sin', 'cos'] as const));
      return {
        lhs: `${Q}^2/(1-${P})`,
        steps: [
          { e: `(1-${P}^2)/(1-${P})`, cat: 'pitagorica', d: r`De $\sen^2 + \cos^2 = 1$ se tiene $${QN}^2 = 1 - ${PN}^2$.` },
          { e: `(1-${P})*(1+${P})/(1-${P})`, cat: 'factorizar', d: r`El numerador es una diferencia de cuadrados: $1 - a^2 = (1 - a)(1 + a)$.` },
          { e: `1+${P}`, cat: 'fracciones', d: r`Cancela el factor $1 - ${PN}$ (donde no vale cero).` },
        ],
        traps: [
          {
            after: 0,
            wrong: [
              { e: `(1+${P}^2)/(1-${P})`, why: r`De $\sen^2 + \cos^2 = 1$ se obtiene $1 - \text{cuadrado}$, no $1 + \text{cuadrado}$.` },
              { e: `(1-${P})/(1-${P})`, why: r`$${QN}^2$ no es $1 - ${PN}$: falta elevar al cuadrado el término que se resta.` },
              { e: `(${P}^2-1)/(1-${P})`, why: r`Se invirtió la resta: $${QN}^2 = 1 - ${PN}^2$, no $${PN}^2 - 1$.` },
            ],
          },
        ],
      };
    },
  },
];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Pasa la expresión del motor a LaTeX con la variable elegida. */
function show(e: string, useTheta: boolean): string {
  return tex(useTheta ? e.replace(/\bx\b/g, 'theta') : e);
}

function pickIdent(rng: Rng, level: Level): Ident {
  const pool =
    level === 1
      ? BUILDERS.filter((b) => b.steps === 3)
      : level === 2
        ? BUILDERS.filter((b) => b.steps === 4)
        : BUILDERS.filter((b) => b.steps >= 5 || rng.bool(0.3));
  const list = pool.length ? pool : BUILDERS;
  return rng.pick(list).build(rng);
}

/** Expresiones de la cadena: [lado izquierdo, paso 1, paso 2, …]. */
const chain = (id: Ident): string[] => [id.lhs, ...id.steps.map((s) => s.e)];

const identityLine = (id: Ident, th: boolean): string => `${show(id.lhs, th)} = ${show(id.steps[id.steps.length - 1]!.e, th)}`;

/** Opciones de justificación: la correcta y tres que no pueden valer a la vez. */
function justificationOptions(rng: Rng, cat: Cat): string[] {
  const others = rng.pickN(SAFE_DISTRACTORS[cat], 3).map((c) => LABEL[c]);
  return [LABEL[cat], ...others];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ordenar los pasos                                              */
/* -------------------------------------------------------------------------- */

function ordenarPasos(rng: Rng, level: Level): Problem {
  const id = pickIdent(rng, level);
  const th = rng.bool(0.25);
  const ch = chain(id);
  const n = id.steps.length;
  const items = id.steps.map((s) => r`$= ${show(s.e, th)}$ — *${LABEL[s.cat]}*`);

  // Un paso (no ambiguo) se convierte en pregunta de justificación.
  const askIdx = id.steps.findIndex((s, i) => i >= 1 && !s.amb);
  const solution: SolutionStep[] = id.steps.map((s, i) => {
    const prev = show(ch[i]!, th);
    const cur = show(s.e, th);
    const lead = i === 0 ? r`Empieza por el lado izquierdo. ` : '';
    const tail = i === n - 1 ? r` Llegaste al lado derecho: la identidad queda demostrada.` : '';
    const ask =
      i === askIdx
        ? { prompt: r`¿Qué justifica pasar de $${prev}$ a $${cur}$?`, answer: ans.choice(justificationOptions(rng, s.cat), 0) }
        : undefined;
    return step(`${lead}${s.d}${tail}`, `${prev} = ${cur}`, ask);
  });

  return {
    variant: 'ordenar-pasos',
    statement: r`Para demostrar la identidad

$$${identityLine(id, th)}$$

se parte del lado izquierdo y se llega al derecho. Ordena los pasos de la demostración, del primero al último (cada línea indica la razón del paso).`,
    answer: ans.order(items),
    seconds: 40 + 25 * n,
    hints: [
      r`Cada expresión sale de la anterior con una sola transformación. Busca cuál es la que sale directamente del lado izquierdo.`,
      r`El último paso es el lado derecho de la identidad.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿qué justifica este paso?                                      */
/* -------------------------------------------------------------------------- */

function justificarPaso(rng: Rng, level: Level): Problem {
  let id = pickIdent(rng, level);
  for (let i = 0; i < 20 && id.steps.every((s) => s.amb); i++) id = pickIdent(rng, level);
  const th = rng.bool(0.25);
  const ch = chain(id);
  const candidates = id.steps.map((s, i) => ({ s, i })).filter(({ s }) => !s.amb);
  const { s, i } = rng.pick(candidates);
  const options = justificationOptions(rng, s.cat);
  const labelOf = LABEL[s.cat];
  return {
    variant: 'justificar-paso',
    statement: r`En la demostración de la identidad

$$${identityLine(id, th)}$$

aparece este paso:

$$${show(ch[i]!, th)} = ${show(s.e, th)}$$

¿Qué justifica el paso?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [r`Compara las dos expresiones: ¿qué cambió de una a la otra?`],
    solution: [
      step(r`Compara las dos expresiones y mira qué cambió. ${s.d}`, `${show(ch[i]!, th)} = ${show(s.e, th)}`),
      step(r`Ese cambio es: **${labelOf}**. Las otras opciones describen transformaciones que aquí no ocurren.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir el siguiente paso                                       */
/* -------------------------------------------------------------------------- */

function siguientePaso(rng: Rng, level: Level): Problem {
  const id = pickIdent(rng, level);
  const th = rng.bool(0.25);
  const ch = chain(id);
  const trap = rng.pick(id.traps);
  const k = trap.after;
  const correct = id.steps[k]!;
  const lines: string[] = [];
  for (let i = 1; i <= k; i++) lines.push(`&= ${show(ch[i]!, th)}`);
  const shown =
    k === 0
      ? `${show(id.lhs, th)}`
      : r`\begin{aligned} ${show(id.lhs, th)} ${lines.map((l) => `\\\\ ${l}`).join(' ').replace(/^\\\\ /, r`\\ `)} \end{aligned}`;
  const options = [correct.e, ...trap.wrong.map((w) => w.e)].map((e) => r`$= ${show(e, th)}$`);
  return {
    variant: 'siguiente-paso',
    statement: r`Estás demostrando la identidad

$$${identityLine(id, th)}$$

partiendo del lado izquierdo, y llevas:

$$${shown}$$

¿Cuál es el siguiente paso correcto, es decir, el que no cambia el valor de la expresión?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Una forma de comprobar un paso: sustituye un valor sencillo del ángulo en la expresión actual y en cada opción, y mira si coinciden.`,
      r`Piensa qué regla se necesita aquí y descarta las opciones donde se rompió una regla de álgebra.`,
    ],
    solution: [
      step(
        r`El paso correcto aplica la regla adecuada: ${correct.d} (**${LABEL[correct.cat]}**).`,
        `${show(ch[k]!, th)} = ${show(correct.e, th)}`,
      ),
      step(
        r`Las otras opciones cambian el valor de la expresión:

${trap.wrong.map((w) => `- $${show(w.e, th)}$: ${w.why}`).join('\n')}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/verificar-identidades',

  lesson: {
    intro: r`Demostrar una identidad es probar que dos expresiones valen lo mismo para todos los ángulos donde están definidas. No se parte de la igualdad: se elige **un solo lado** (casi siempre el más complicado) y se transforma, paso a paso, hasta que quede igual al otro. Cada paso se justifica con una identidad conocida o con álgebra.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es el lado izquierdo $\frac{\sen x}{1 - \cos x}$ y la curva \rojo{roja} punteada es el lado derecho $\frac{1 + \cos x}{\sen x}$: las dos son la misma, y eso es lo que una demostración garantiza. En la segunda figura, \naranja{$\sen x$} y \morado{$\sen^2 x$} solo se cruzan en algunos puntos: eso es una **ecuación** (se cumple para ciertos valores); una **identidad** se cumple en todos. La tabla resume qué hacer según lo que veas en la expresión.`,
      figures: [
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-6, 6],
            piTicks: true,
            fns: [
              { expr: 'sin(x)/(1 - cos(x))', color: 'azul' },
              { expr: '(1 + cos(x))/sin(x)', color: 'rojo', dashed: true },
            ],
            alt: `Dos curvas que se enciman: seno de x entre uno menos coseno de x, en azul, y uno más coseno de x entre seno de x, en rojo punteado.`,
          }),
          caption: r`\azul{$\frac{\sen x}{1 - \cos x}$} y \rojo{$\frac{1 + \cos x}{\sen x}$} coinciden en todo su dominio: es una identidad.`,
        },
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-1.6, 1.6],
            piTicks: true,
            fns: [
              { expr: 'sin(x)', color: 'naranja' },
              { expr: 'sin(x)^2', color: 'morado' },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 'pi/2', y: 1, color: 'rojo' },
              { x: 'pi', y: 0, color: 'rojo' },
            ],
            alt: `Las gráficas de seno de x y de seno cuadrado de x, que solo se cruzan en algunos puntos marcados en rojo.`,
          }),
          caption: r`\naranja{$\sen x$} y \morado{$\sen^2 x$} coinciden solo en unos puntos: $\sen x = \sen^2 x$ es una ecuación, no una identidad.`,
        },
        {
          figure: table({
            headers: [r`Si ves…`, r`Prueba…`],
            rows: [
              [r`$\tan$, $\cot$, $\sec$, $\csc$`, r`Escribirlo todo con $\sen$ y $\cos$`],
              [r`$1 - \cos^2 x$, $1 - \sen^2 x$, $\sec^2 x - 1$…`, r`Una identidad pitagórica`],
              [r`Suma o resta de fracciones`, r`Denominador común`],
              [r`$1 \pm \sen x$ o $1 \pm \cos x$ en un denominador`, r`Multiplicar arriba y abajo por el conjugado`],
              [r`Un binomio al cuadrado o un producto`, r`Desarrollar`],
              [r`Diferencia de cuadrados o factor común`, r`Factorizar`],
            ],
            alt: `Tabla con seis situaciones frecuentes y la herramienta que conviene probar en cada una.`,
          }),
          caption: r`Un mapa para decidir el siguiente paso.`,
        },
      ],
    },

    auditory: {
      script:
        'Demostrar una identidad es como mostrar que dos caminos llevan al mismo lugar. No empiezas diciendo que son iguales, porque eso es justo lo que tienes que probar. ' +
        'Escoges un lado, normalmente el más enredado, y lo vas transformando, un paso a la vez, hasta que se vea igual que el otro lado. ' +
        'Cada paso necesita una razón. Puede ser una identidad que ya conoces, como seno al cuadrado más coseno al cuadrado igual a uno. O puede ser un truco de álgebra: sacar factor común, sumar fracciones con un denominador común, o multiplicar arriba y abajo por el conjugado. ' +
        'Si te atoras, pasa todo a seno y coseno. Si ves uno más seno, o uno menos coseno, en un denominador, piensa en el conjugado. ' +
        'Y una advertencia importante: no pases términos de un lado al otro. Eso sería suponer que la igualdad ya es cierta, y justo eso es lo que quieres demostrar. ' +
        'Al final, revisa que cada paso tenga su razón y que el último sea exactamente el otro lado.',
      mnemonic: 'Un lado, un paso a la vez, una razón por paso.',
      selfTalk: '¿Por qué no está permitido pasar términos de un lado al otro cuando demuestras una identidad?',
    },

    reading: {
      text: r`**Definición.** Una identidad trigonométrica es una igualdad que se cumple para todos los valores de la variable en los que ambos lados están definidos. **Demostrarla** es mostrar, con una cadena de igualdades justificadas, que un lado se transforma en el otro.

**Procedimiento.**

1. Elige el lado que parezca más complicado; ese es el que vas a transformar.
2. Si hay funciones distintas, escríbelas con $\sen$ y $\cos$ (identidades recíprocas y de cociente).
3. Aplica álgebra: denominador común, desarrollar, factorizar o multiplicar por el conjugado; y las identidades pitagóricas cuando aparezcan cuadrados.
4. Después de cada paso, mira si ya llegaste al otro lado. Si no, decide la siguiente transformación.
5. Termina exactamente en el otro lado y escribe la justificación de cada paso.

**Notas.**

- No operes en ambos lados de la igualdad (sumar, multiplicar, pasar términos): eso supone lo que quieres probar. La alternativa válida es llevar **cada** lado, por separado, a una misma expresión.
- Cada paso es una igualdad: si cambia el valor, la demostración es incorrecta.
- Para refutar una igualdad basta un contraejemplo (un ángulo donde los dos lados difieran); para demostrarla no basta comprobar algunos ángulos.
- Las identidades valen donde ambos lados existen: por ejemplo, $\tan x\cos x = \sen x$ vale para $x \neq \frac{\pi}{2} + k\pi$.`,
      terms: [
        { term: 'Identidad', def: r`Igualdad que se cumple para todos los valores permitidos de la variable.` },
        { term: 'Conjugado', def: r`El conjugado de $1 - a$ es $1 + a$ (y al revés). Su producto es $1 - a^2$.` },
        { term: 'Contraejemplo', def: r`Valor de la variable en el que los dos lados de una supuesta identidad dan resultados distintos.` },
      ],
    },

    kinesthetic: {
      activity: r`Elige una identidad de esta lección y escribe en tarjetas separadas el lado izquierdo, cada paso intermedio y el lado derecho. Mézclalas y vuelve a ordenarlas sin mirar. Detrás de cada tarjeta escribe la **razón** del paso (identidad o regla de álgebra). Luego prueba con el deslizador: mueve $a$ y observa cuándo la curva \azul{$\sen^2 x + a\cos^2 x$} se encima con la recta \rojo{$y = 1$}. ¿Para qué valor de $a$ se vuelve una identidad? ¿Qué identidad conocida aparece? Con los demás valores, ¿en cuántos puntos se cruzan las curvas?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 2, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [-6.6, 6.6],
          y: [-0.3, 2.3],
          piTicks: true,
          fns: [
            { expr: 'sin(x)^2 + a*cos(x)^2', color: 'azul' },
            { expr: '1', color: 'rojo', dashed: true },
          ],
          alt: `La curva seno cuadrado de x más a por coseno cuadrado de x, en azul, y la recta horizontal y igual a uno, en rojo punteado. Se enciman por completo solo cuando a vale uno.`,
        }),
        readouts: [{ label: r`$a - 1$`, expr: 'a - 1', decimals: 2 }],
        prompt: r`Busca el valor de $a$ para el que la curva \azul{azul} se encima con la recta \rojo{roja}. Ahí la igualdad $\sen^2 x + a\cos^2 x = 1$ deja de ser una ecuación y pasa a ser una identidad.`,
      },
    },

    formulas: [
      r`\sen^2 x + \cos^2 x = 1`,
      r`1 + \tan^2 x = \sec^2 x,\quad 1 + \cot^2 x = \csc^2 x`,
      r`\tan x = \frac{\sen x}{\cos x},\quad \sec x = \frac{1}{\cos x},\quad \csc x = \frac{1}{\sen x}`,
      r`(a - b)(a + b) = a^2 - b^2`,
      r`(a + b)^2 = a^2 + 2ab + b^2`,
    ],

    mistakes: [
      {
        wrong: r`Para probar $\sen x\sec x = \tan x$: «multiplico ambos lados por $\cos x$ y queda $\sen x = \tan x\cos x$»`,
        right: r`$\sen x\sec x = \sen x\cdot\frac{1}{\cos x} = \frac{\sen x}{\cos x} = \tan x$`,
        why: r`Operar en los dos lados ya supone que la igualdad es cierta, que es lo que debes probar. Transforma un solo lado hasta obtener el otro.`,
      },
      {
        wrong: r`$(\sen x + \cos x)^2 = \sen^2 x + \cos^2 x$`,
        right: r`$(\sen x + \cos x)^2 = \sen^2 x + 2\sen x\cos x + \cos^2 x$`,
        why: r`El cuadrado de un binomio no es la suma de los cuadrados: falta el doble producto. Recuerda $(a + b)^2 = a^2 + 2ab + b^2$.`,
      },
      {
        wrong: r`$\frac{1}{\sen x} + \frac{1}{\cos x} = \frac{1}{\sen x + \cos x}$`,
        right: r`$\frac{1}{\sen x} + \frac{1}{\cos x} = \frac{\cos x + \sen x}{\sen x\cos x}$`,
        why: r`Las fracciones se suman con denominador común; los denominadores no se suman. Comprueba con $x = \frac{\pi}{4}$ y verás que los valores no coinciden.`,
      },
    ],

    realWorld: r`Reconocer que dos expresiones son la misma permite elegir la forma más cómoda: en cálculo, la que se deriva o se integra con facilidad; en física, la que deja ver mejor una onda o una oscilación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'justificar-paso':
        return justificarPaso(rng, level);
      case 'siguiente-paso':
        return siguientePaso(rng, level);
      default:
        return ordenarPasos(rng, level);
    }
  },
});
