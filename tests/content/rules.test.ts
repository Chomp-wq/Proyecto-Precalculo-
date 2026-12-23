/**
 * Las reglas de redacción y de ejercicios del arnés (casos buenos y malos). Cada caso malo reproduce un error
 * que llegó a la pantalla; cada caso bueno, una falsa alarma que la regla no debe dar.
 */
import { describe, expect, it } from 'vitest';
import { r } from '@/content/kit';
import type { AnswerSpec, ExploreSpec, Problem } from '@/core/types';
import { realEngine } from './lib/engine';
import { goodLesson, goodTopic, withLesson, withProblem } from './lib/fixtures';
import { validateGenerator } from './lib/generator';
import { latexToInput } from './lib/latex';
import { validateLesson } from './lib/lesson';
import { calcIssues, copiesOf, copyIssues, giveawayIssues, signIssues, typedBackIssues, typedFrom } from './lib/problem-rules';
import { sliderIssues } from './lib/sliders';
import { controlChars, proseIssues, styleIssues } from './lib/style';
import { richIssues } from './lib/text';

const E = realEngine();
const rules = (text: string): string => styleIssues(text).map((i) => i.rule).join(' | ');

const problem = (over: Partial<Problem>): Problem => ({
  statement: 'Calcula.',
  answer: { kind: 'number', value: 5 },
  solution: [{ text: 'Uno.' }, { text: 'Dos.' }],
  hints: [],
  variant: 'a',
  ...over,
});

describe('LaTeX crudo, caracteres de control y puntuación', () => {
  it.each([
    r`Baja en (-\infty, 3).`,
    r`La opción \dfrac{1}{2} no tiene delimitadores.`,
    'De x^{2} sale x.',
    'El término a_{n} crece.',
  ])('marca %s', (t) => expect(rules(t)).toMatch(/LaTeX crudo/));

  it.each([r`Baja en $(-\infty, 3)$.`, r`**Ojo:** $x^{2}$ y $a_{n}$.`, r`Cuesta \$5.`, r`$$\int_0^{1} x\,dx$$`])('acepta %s', (t) =>
    expect(rules(t)).toBe(''),
  );

  it('caracteres de control en cualquier cadena', () => {
    expect(controlChars({ terms: [{ term: 'Sistema $3 \times 3$' }] }, 'r')).toMatchObject([{ path: 'r.terms.0.term' }]);
    expect(controlChars({ a: 'dos\n\nlíneas', b: r`$3 \times 3$` }, 'r')).toEqual([]);
  });

  it('espacio después de punto', () => {
    expect(rules('Son la misma recta.Para verlo, despeja.')).toMatch(/espacio/);
    expect(rules('El resultado es $x$.Luego sigue.')).toMatch(/espacio/);
    expect(rules('Por ejemplo, p.ej. 3.14 y $f(x)$. Listo.')).toBe('');
  });

  it.each([
    'El resultado es unas tres coma tres dos.',
    'El número es dos coma siete uno ocho dos ocho.',
    'La suma vale cero coma nueve.',
    'La equis es igual a uno coma cinco.',
  ])('decimal dictado con «coma»: %s', (t) => expect(proseIssues(t).map((i) => i.rule).join()).toMatch(/coma/));

  it.each([
    'Una recta que pasa por el punto tres coma cuatro.',
    'El vector azul va de cero coma cero a cuatro coma dos.',
    'Los vértices en cero coma cero, tres coma cero y dos coma tres.',
    'Parábola con vértice en dos coma menos tres.',
    'Puntos marcados: A en 1 coma 0; B en 6 coma 3.',
  ])('un par ordenado sí lleva coma: %s', (t) => expect(proseIssues(t)).toEqual([]));
});

describe('español', () => {
  it.each(['El error de el radio.', 'Llama s a el cateto menor.', 'De el total quita dos.'])('contracción: %s', (t) =>
    expect(rules(t)).toMatch(/«del»/),
  );
  it.each(['Depende de él.', 'Viaja de El Salvador a el' + 'lo.', 'La pendiente de la recta y el punto.', 'Se lo di a él.'])('no marca: %s', (t) =>
    expect(rules(t)).toBe(''),
  );

  it.each([
    'El número mayor es 1 unidades más.',
    'Un radio de 1 metros.',
    'Una función con $1$ puntos de giro.',
    r`Como $t = 1\ \text{horas}$, sigue.`,
    r`Hay $\Delta = 0 \Rightarrow 1 \text{ soluciones reales}$.`,
  ])('«1» con plural: %s', (t) => expect(rules(t)).toMatch(/plural/));

  it.each(['Entre 0 y 1 segundos.', 'Avanza 21 metros en 0.1 segundos.', 'Con $x = 1$ es fácil.', 'Un radio de 1 m.'])('no marca: %s', (t) =>
    expect(rules(t)).toBe(''),
  );

  it('«sin(» en prosa o en texto de una fórmula', () => {
    expect(rules('Escribe sin(x) en el teclado.')).toMatch(/sen/);
    expect(rules(r`Vale $\operatorname{sin} x$.`)).toMatch(/sen/);
    expect(rules(r`Resuélvelo sin (tanto) rodeo: $\sin x$ se ve como seno.`)).toBe('');
  });

  it('las reglas entran en la validación de cualquier RichText', () => {
    expect(richIssues('El error de el radio.').map((i) => i.rule).join()).toMatch(/«del»/);
  });
});

describe('LaTeX → lo que se teclea', () => {
  it.each([
    [r`\frac{e^{2}}{2}`, '((e^2)/(2))'],
    [r`2\sqrt[3]{2}`, '2 cbrt(2)'],
    [r`-3\cos^{2}\left(x\right)`, '-3 cos^2(x)'],
    [r`\left|x\right| \cdot \pi`, 'abs(x) * pi'],
  ])('%s', (latex, typed) => expect(latexToInput(latex)).toBe(typed));
  it('lo que no sabe convertir es null', () => {
    expect(latexToInput(r`\sum_{n=1}^{3} n`)).toBeNull();
    expect(latexToInput(r`x_1 + 2`)).toBeNull();
  });
});

describe('respuesta regalada', () => {
  const half: AnswerSpec = { kind: 'number', value: Math.PI / 2, exact: 'pi/2' };
  const found = (p: Partial<Problem>): string => giveawayIssues(E, problem(p)).map((i) => `${i.field}: ${i.rule}`).join(' | ');

  it('en una pista', () => {
    expect(found({ answer: half, hints: [r`El arco recorre de $0$ a $\frac{\pi}{2}$.`] })).toMatch(/pista 1: revela/);
    expect(found({ answer: { kind: 'expr', expr: '3 + sqrt(3)' }, hints: [r`Multiplica por el conjugado, $3 + \sqrt{3}$.`] })).toMatch(/revela/);
  });
  it('en «(escribe X)»', () => {
    const solution = [{ text: 'a', ask: { prompt: r`¿Cuánto vale $\operatorname{arcsen} 1$? (escribe pi/2)`, answer: half } }, { text: 'b' }];
    expect(found({ solution })).toMatch(/paso 1.ask.prompt: «\(escribe X\)»/);
    const sec = [{ text: 'a', ask: { prompt: '¿Qué queda? (escribe sec(theta))', answer: { kind: 'expr', expr: 'sec(theta)' } as const } }];
    expect(found({ solution: sec })).toMatch(/escribe X/);
  });
  it('no marca datos del enunciado, cuentas intermedias ni lo obtenido en un paso anterior', () => {
    expect(found({ answer: { kind: 'number', value: -1 }, hints: [r`El producto de las pendientes es $-1$.`] })).toBe('');
    expect(found({ answer: half, hints: [r`Recuerda que $\sen\frac{\pi}{2} = 1$ y multiplica por $\frac{\pi}{2}$.`] })).toBe('');
    expect(found({ statement: r`¿Es $x^2+1$ par?`, answer: { kind: 'expr', expr: 'x^2+1' }, hints: [r`Sustituye en $x^{2}+1$.`] })).toBe('');
    const solution = [
      { text: 'Deriva.', math: r`x \in (-\infty, -2)` },
      { text: 'Prueba.', ask: { prompt: r`¿Cuánto vale $f'(-3)$, en $(-\infty, -2)$?`, answer: { kind: 'number', value: -2 } as const } },
    ];
    expect(found({ answer: { kind: 'interval', value: '(-inf, -2)' }, solution })).toBe('');
  });
});

describe('calculadora', () => {
  const answer: AnswerSpec = { kind: 'number', value: 18.4, tol: 0.05 };
  const statement = 'Da la respuesta en grados, redondeada a un decimal.';
  it('pide redondear y no hay calculadora', () => {
    expect(calcIssues(problem({ statement, answer }))).toHaveLength(1);
  });
  it('con calc, o sin tolerancia, no hay nada que decir', () => {
    expect(calcIssues(problem({ statement, answer, calc: true }))).toEqual([]);
    expect(calcIssues(problem({ statement: 'Escribe como decimal 3/4.' }))).toEqual([]);
  });
});

describe('copiar el enunciado', () => {
  it('saca la expresión principal y las divisiones', () => {
    expect(copiesOf(r`Simplifica: $2 + 5(-3t + 3)$.`)).toEqual(['2 + 5(-3t + 3)']);
    expect(copiesOf(r`Sea $f(x) = 3x^{2} - 1$. Escríbela.`)).toEqual(['3x^2 - 1']);
    expect(copiesOf(r`Divide $x^{2} - 4$ entre $x - 2$.`)[0]).toBe('(x^2 - 4)/(x - 2)');
  });
  it('si la copia se califica correcta, se marca', () => {
    const p = problem({ statement: r`Calcula $3 + 4 \cdot 2$.`, answer: { kind: 'number', value: 11 } });
    // El motor decide si un cálculo sin hacer cuenta; la regla solo informa lo que el motor acepte.
    const accepted = E.checkAnswer(p.answer, '3 + 4 * 2').verdict === 'correct';
    expect(copyIssues(E, p)).toHaveLength(accepted ? 1 : 0);
    const loose = { ...E, checkAnswer: () => ({ verdict: 'correct' as const }) };
    expect(copyIssues(loose, p)[0].rule).toMatch(/copiar/);
  });
  it('si la expresión ya es la respuesta, no hay nada que detectar', () => {
    const p = problem({ statement: r`¿Cuál es la interna en $\sen(2x + 1)$?`, answer: { kind: 'expr', expr: 'sin(2x+1)' } });
    expect(copyIssues(E, p)).toEqual([]);
  });
});

describe('teclear lo que se muestra', () => {
  it.each<AnswerSpec>([
    { kind: 'set', values: ['2', '-3'], label: 'x' },
    { kind: 'set', values: [] },
    { kind: 'tuple', values: ['1', 'sqrt(2)/2'], brackets: 'angle' },
    { kind: 'interval', value: '(-inf, 2] U (3, inf)' },
    { kind: 'matrix', rows: [['1', '-1/2'], ['0', '3']] },
    { kind: 'expr', expr: 'x^3/3', plusC: true },
  ])('ida y vuelta: $kind', (spec) => {
    const typed = typedFrom(spec as never, E.describeAnswer(spec));
    expect(typed).not.toBeNull();
    expect(E.checkAnswer(spec, typed!).verdict).toBe('correct');
  });
  it('marca lo que se muestra y luego no se acepta', () => {
    const strict = { ...E, checkAnswer: () => ({ verdict: 'almost' as const }) };
    expect(typedBackIssues(strict, problem({}))[0].rule).toMatch(/almost/);
    expect(typedBackIssues(E, problem({}))).toEqual([]);
  });
});

describe('signos en el resultado', () => {
  const found = (latex: string) => signIssues(E, problem({ answerLatex: latex }));
  it('suma de un negativo', () => expect(found(r`x^{2}+\left(-2\right)`)).toHaveLength(1));
  it('también delante de una función', () => expect(found(r`x+\left(-2\right)\operatorname{sen} x`)).toHaveLength(1));
  it('base de una potencia: es correcto', () => expect(found(r`x^{2}+\left(-3\right)^{2}`)).toEqual([]));
});

describe('deslizadores', () => {
  const ex = (params: [string, string | undefined, number, number, number][], prompt = 'Observa.'): ExploreSpec => ({
    params: params.map(([name, label, min, max, step]) => ({ name, label, min, max, step, value: min })),
    graph: { type: 'graph', x: [0, 1], y: [0, 1], alt: 'x' },
    prompt,
  });
  const found = (e: ExploreSpec, activity: string): string => sliderIssues(e, activity).map((i) => i.rule).join(' | ');
  const cyc = ex([
    ['k', 't', 0.5, 6.28, 0.25],
    ['a', undefined, 0.5, 2, 0.5],
  ]);

  it('letra que no es etiqueta', () => {
    expect(found(cyc, 'Mueve el deslizador $k$ para trazar el arco.')).toMatch(/«k»/);
    expect(found(cyc, r`Pon $a = 1$. Fija $k = 2$ y mira.`)).toMatch(/«k»/);
    expect(found(ex([['m', undefined, 0, 1, 1]]), 'Con los deslizadores $m$ (magnitud) y $d$ (ángulo).')).toMatch(/«d»/);
  });
  it('valor fuera del rango o de la rejilla', () => {
    expect(found(cyc, r`Llega a $t = 2\pi \approx 6.28$.`)).toMatch(/no puede tomar/);
    expect(found(ex([['n', undefined, 1, 5, 1]]), 'Pon $n = 6$.')).toMatch(/«n = 6»/);
    expect(found(ex([['a', undefined, -6, 6, 0.5]]), r`Busca $a = \pi$.`)).toMatch(/«a = \\pi»/);
  });
  it('no da falsas alarmas', () => {
    expect(found(cyc, r`Los deslizadores a y la altura. Se acumula desde $t = 0$; comprueba en papel $a = 7$.`)).toBe('');
    expect(found(ex([['a', undefined, -2, 2, 1], ['b', undefined, -2, 2, 1]]), r`Mueve los deslizadores $a$ y $b$. Los deslizadores de $P$ con $P = ax + b$.`)).toBe('');
    expect(found(ex([['c', 'z = c', -1, 6, 1]]), 'Mueve el deslizador $c$.')).toBe('');
    expect(found(ex([['h', r`\theta\ (^\circ)`, 0, 90, 5]]), r`Mueve el deslizador $\theta$ hasta $\theta = 45^\circ$.`)).toBe('');
  });
});

describe('integración con el arnés', () => {
  it('el tema bueno sigue pasando', () => {
    expect(validateLesson(goodTopic(), { checkCurriculum: false })).toEqual([]);
  });
  it('lección: carácter de control en un término y deslizador mal citado', () => {
    const t = withLesson((l) => {
      l.reading.terms = [{ term: 'Sistema $3 \times 3$', def: 'Tres ecuaciones.' }];
      l.kinesthetic.explore = {
        params: [{ name: 'a', label: 'R', min: 0, max: 2, step: 1, value: 1 }],
        graph: goodLesson().visual.figures[0].figure as never,
        prompt: 'Mueve el deslizador $a$ y observa.',
      };
    });
    const out = validateLesson(t, { checkCurriculum: false }).join('\n');
    expect(out).toMatch(/carácter de control/);
    expect(out).toMatch(/cita el deslizador «a»/);
  });
  it('generador: aplica las reglas del ejercicio y dice dónde', () => {
    const t = withProblem((p) => {
      p.statement += ' Redondea a un decimal el error de el radio.';
    });
    const out = validateGenerator(t, { seeds: 2 }).join('\n');
    expect(out).toMatch(/nivel 1, semilla 1001.*enunciado: concordancia/);
  });
});
