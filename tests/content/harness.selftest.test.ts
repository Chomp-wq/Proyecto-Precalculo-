/**
 * PRUEBAS DEL PROPIO ARNÉS: temas defectuosos fabricados en memoria.
 * Cada defecto debe detectarse con un mensaje que diga qué arreglar,
 * y el tema bueno debe pasar limpio.
 */
import { describe, expect, it } from 'vitest';
import { ans, graph, r, step, table, numberline } from '@/content/kit';
import type { AnswerSpec, Problem, SimpleAnswer } from '@/core/types';
import { engineMissing, realEngine } from './lib/engine';
import { goodGenerate, goodLesson, goodTopic, withLesson, withProblem } from './lib/fixtures';
import { validateGenerator } from './lib/generator';
import { validateLesson } from './lib/lesson';
import { capProblems } from './lib/report';
import { hygiene, richIssues } from './lib/text';

const SEEDS = 12;
const gen = (t: ReturnType<typeof goodTopic>, extra: Parameters<typeof validateGenerator>[1] = {}): string[] =>
  validateGenerator(t, { seeds: SEEDS, ...extra });
const les = (t: ReturnType<typeof goodTopic>): string[] => validateLesson(t, { checkCurriculum: false, expectedId: 'demo/tema' });
const text = (l: string[]): string => l.join('\n');
const engineReady = engineMissing(realEngine()).length === 0;

/** Sustituye la respuesta del problema bueno. */
const answerTopic = (answer: AnswerSpec, extra: Partial<Problem> = {}) =>
  withProblem((p) => ({ ...p, answer, oracle: undefined, ...extra }));

describe('tema bueno', () => {
  it('la lección pasa limpia', () => {
    expect(les(goodTopic())).toEqual([]);
  });
  it('el generador pasa limpio (con el motor real)', () => {
    expect(gen(goodTopic())).toEqual([]);
  });
  it('el guion auditivo del tema bueno cumple 90–180 palabras', () => {
    const n = goodLesson().auditory.script.split(/\s+/).length;
    expect(n).toBeGreaterThanOrEqual(90);
    expect(n).toBeLessThanOrEqual(180);
  });
});

describe('lección: defectos', () => {
  it('guion auditivo con símbolos', () => {
    const t = withLesson((l) => (l.auditory.script = l.auditory.script.replace('equis a la cuarta', 'x^4')));
    expect(text(les(t))).toMatch(/auditory\.script.*no puede llevar «\^»/);
  });
  it('guion auditivo demasiado corto', () => {
    const t = withLesson((l) => (l.auditory.script = 'Muy corto.'));
    expect(text(les(t))).toMatch(/entre 90 y 180 palabras/);
  });
  it('intro corta, reading corto y activity corta', () => {
    const t = withLesson((l) => {
      l.intro = 'Corta.';
      l.reading.text = 'Corta.';
      l.kinesthetic.activity = 'Corta.';
    });
    const out = text(les(t));
    expect(out).toMatch(/intro: debe tener entre 150 y 700/);
    expect(out).toMatch(/reading\.text: debe tener entre 400 y 2000/);
    expect(out).toMatch(/kinesthetic\.activity: debe tener al menos 120/);
  });
  it('LaTeX roto en una fórmula y fórmula con $', () => {
    const t = withLesson((l) => (l.formulas = [r`\frac{1}{`, r`$x^2$`]));
    const out = text(les(t));
    expect(out).toMatch(/formulas\[0\]/);
    expect(out).toMatch(/formulas\[1\].*«\$»/);
  });
  it('LaTeX roto en el texto visual', () => {
    const t = withLesson((l) => (l.visual.text += r` Mira $\fraq{1}{2}$ y $x^{$.`));
    expect(text(les(t))).toMatch(/visual\.text.*KaTeX/);
  });
  it('delimitador $ sin cerrar', () => {
    const t = withLesson((l) => (l.intro += ' Dinero: $5 pesos.'));
    expect(text(les(t))).toMatch(/intro.*sin cerrar/);
  });
  it('letra acentuada en modo matemático (estricto)', () => {
    const t = withLesson((l) => (l.reading.text += r` Vale $x = áno$.`));
    expect(text(les(t))).toMatch(/reading\.text.*acentuada/);
  });
  it('\\text{año} y \\lim (macro con í) son legítimos', () => {
    const t = withLesson((l) => (l.reading.text += r` Con $\lim_{x \to 2} f(x)$ y $\text{en el año 2020}$ y $\operatorname{sen} x$.`));
    expect(les(t)).toEqual([]);
  });
  it('comando sin barra (String.raw olvidado) en la lección', () => {
    const t = withLesson((l) => (l.reading.text += ' Vale $sqrt{2}$.'));
    expect(text(les(t))).toMatch(/«sqrt» sin barra invertida/);
  });
  it('carácter de control (\\f sin String.raw)', () => {
    const t = withLesson((l) => (l.intro += ' Mira $\frac{1}{2}$.'));
    expect(text(les(t))).toMatch(/intro.*[Cc]arácter de control/);
  });
  it('figura: función fuera de la ventana', () => {
    const t = withLesson((l) => {
      l.visual.figures[0].figure = graph({ x: [-3, 3], y: [-2, 2], fns: [{ expr: 'x + 100' }], alt: 'Una recta que está muy por encima de la ventana visible.' });
    });
    expect(text(les(t))).toMatch(/no se ve en la ventana/);
  });
  it('figura: variable desconocida, rango invertido, alt corta, alt con LaTeX', () => {
    const t = withLesson((l) => {
      l.visual.figures[0].figure = graph({ x: [3, -3], y: [-2, 2], fns: [{ expr: 'y + t' }], alt: 'x^2' });
    });
    const out = text(les(t));
    expect(out).toMatch(/mín < máx/);
    expect(out).toMatch(/variable/);
    expect(out).toMatch(/al menos 20 caracteres/);
  });
  it('figura: punto fuera de la ventana y expresión que no compila', () => {
    const t = withLesson((l) => {
      l.visual.figures[0].figure = graph({
        x: [-3, 3],
        y: [-3, 3],
        fns: [{ expr: '2x +* 1' }],
        points: [{ x: 9, y: 0 }],
        alt: 'Una gráfica con un punto que se sale de la ventana visible.',
      });
    });
    const out = text(les(t));
    expect(out).toMatch(/fuera de la ventana/);
    expect(out).toMatch(/no se puede interpretar/);
  });
  it('tabla con filas de ancho distinto y recta numérica mal formada', () => {
    const t = withLesson((l) => {
      l.visual.figures.push(
        { figure: table({ headers: ['a', 'b'], rows: [['1', '2'], ['3']], alt: 'Tabla de dos columnas con una fila incompleta.' }), caption: 'x' },
        { figure: numberline({ range: [3, -3], alt: 'Recta numérica con el rango al revés (error).' }), caption: 'y' },
      );
    });
    const out = text(les(t));
    expect(out).toMatch(/rows\[1\].*1 celdas y hay 2 encabezados/);
    expect(out).toMatch(/range/);
  });
  it('figura sin caption y sin figuras', () => {
    const t = withLesson((l) => (l.visual.figures[0].caption = ''));
    expect(text(les(t))).toMatch(/caption/);
    const t2 = withLesson((l) => (l.visual.figures = []));
    expect(text(les(t2))).toMatch(/al menos una figura/);
  });
  it('exploración mal formada', () => {
    const t = withLesson((l) => {
      l.kinesthetic.explore = {
        params: [{ name: 'a', min: 5, max: 1, step: 0, value: 9 }],
        graph: graph({ x: [-5, 5], y: [-5, 5], fns: [{ expr: 'a*x + b' }], alt: 'Recta con pendiente a que depende de un deslizador.' }),
        readouts: [{ label: 'Valor', expr: 'a + z' }],
        prompt: 'Mueve el deslizador.',
      };
    });
    const out = text(les(t));
    expect(out).toMatch(/min < max/);
    expect(out).toMatch(/step debe ser > 0/);
    expect(out).toMatch(/«b»/);
    expect(out).toMatch(/«z»/);
  });
  it('exploración bien formada no da problemas', () => {
    const t = withLesson((l) => {
      l.kinesthetic.explore = {
        params: [{ name: 'a', min: -3, max: 3, step: 0.5, value: 1 }],
        graph: graph({ x: [-5, 5], y: [-5, 5], fns: [{ expr: 'a*x' }], points: [{ x: 1, y: 'a' }], alt: 'Recta que pasa por el origen con pendiente a.' }),
        readouts: [{ label: 'Pendiente', expr: 'a', decimals: 1 }],
        prompt: 'Mueve el deslizador.',
      };
    });
    expect(les(t)).toEqual([]);
  });
  it('id que no coincide con la ruta o no existe en el currículo', () => {
    const t = goodTopic('otra/cosa');
    expect(text(validateLesson(t, { expectedId: 'demo/tema', checkCurriculum: false }))).toMatch(/no coincide con la ruta/);
    expect(text(validateLesson(t, { expectedId: 'otra/cosa' }))).toMatch(/no existe en el currículo/);
  });
  it('variantes: repetidas es error; una sola es solo aviso', () => {
    const t = goodTopic();
    t.variants = ['a', 'a'];
    expect(text(les(t))).toMatch(/repetidas/);
    const warnings: string[] = [];
    const t2 = goodTopic();
    t2.variants = ['unica'];
    expect(validateLesson(t2, { checkCurriculum: false, warnings })).toEqual([]);
    expect(warnings.join()).toMatch(/solo una variante/);
  });
  it('demasiados errores comunes / fórmulas', () => {
    const t = withLesson((l) => {
      l.mistakes = [];
      l.formulas = [];
    });
    const out = text(les(t));
    expect(out).toMatch(/entre 1 y 3 errores/);
    expect(out).toMatch(/entre 1 y 6 fórmulas/);
  });
});

describe('texto: higiene', () => {
  const rules = (s: string): string => text(hygiene(s, 'rich').map((i) => i.rule));
  it('1x, 0x, exponente 1, frac sobre 1, frac vacío', () => {
    expect(rules('$1x + 2$')).toMatch(/coeficiente 1/);
    expect(rules('$3 + 0x^{2}$')).toMatch(/coeficiente 0/);
    expect(rules('$x^{1}$')).toMatch(/exponente 1/);
    expect(rules('$x^1 + 2$')).toMatch(/exponente 1/);
    expect(rules(r`$\int_{\frac{1}{2}}^{1} x \, dx$`)).toBe('');
    expect(rules(r`$\left(\frac{1}{2}\right)^{1}$`)).toMatch(/exponente 1/);
    expect(rules(r`$\frac{3}{1}$`)).toMatch(/denominador 1/);
    expect(rules(r`$\frac{}{3}$`)).toMatch(/numerador vacío/);
  });
  it('signos dobles', () => {
    for (const s of ['$x + -3$', '$x - -3$', '$x + +3$', '$x - +3$', '$x--3$']) expect(rules(s)).toMatch(/signo doble/);
  });
  it('igualdad sin lado derecho, salvo que se hable del símbolo', () => {
    for (const t of ['Sea $f(x) = $, continua en $[0, 1]$.', 'Sea $f(x) = , $ con $x > 0$', 'da $y =$.']) expect(rules(t)).toMatch(/sin lado derecho/);
    for (const t of ['Cambia el símbolo por $=$.', 'vale $x = .5$', 'es $x = 3$, listo']) expect(rules(t)).toBe('');
  });
  it('-0 suelto y decimales de 7 cifras', () => {
    expect(rules('$-0$')).toMatch(/«-0»/);
    expect(rules('$-0.5$')).toBe('');
    expect(rules('vale 0.30000000000000004')).toMatch(/decimal con 7/);
  });
  it('comandos sin barra, pero no dentro de \\text ni con barra', () => {
    expect(rules('$frac{1}{2}$')).toMatch(/«frac» sin barra/);
    expect(rules('$2 cdot 3$')).toMatch(/«cdot»/);
    expect(rules('$sen x$')).toMatch(/«sen»/);
    expect(rules(r`$\frac{1}{2} \cdot \operatorname{sen} x + \text{sqrt}$`)).toBe('');
    expect(rules(r`$\sen x + \lim_{x \to 0} \pi$`)).toBe('');
  });
  it('NaN, undefined, Infinity, null', () => {
    for (const w of ['NaN', 'undefined', 'Infinity', 'null']) expect(text(hygiene(`vale ${w}`, 'rich').map((i) => i.rule))).toMatch(new RegExp(w));
    expect(text(richIssues('vale undefined').map((i) => i.rule))).toMatch(/undefined/);
  });
  it('salto de línea dentro de una fórmula en línea (\\n sin raw)', () => {
    expect(rules('Vale $a \neq b$.')).toMatch(/salto de línea/);
  });
  it('contenido legítimo no da falsos positivos', () => {
    const ok = [
      r`$m = \frac{y_2 - y_1}{x_2 - x_1} = \frac{3}{4}$`,
      r`Calcula $\sen\left(\frac{\pi}{6}\right) + 2x - (-3)$.`,
      r`$x_1 y_1$, $10^{-1}$, $x^{10}$, $f'(x) = 1$, $a_{1}$, $\frac{1}{x}$, $2.5x$, $5 - 0$`,
      r`$$\int_0^1 x^2 \, dx = \frac{1}{3}$$`,
      r`$1\ \text{m/s}$ y $3\cdot 1$ y $1\frac{1}{2}$`,
    ];
    for (const s of ok) expect(rules(s)).toBe('');
  });
});

describe('generador: defectos', () => {
  it('respuesta incorrecta según el oráculo (derivada)', () => {
    const t = withProblem((p) => (p.variant === 'derivar' ? { ...p, answer: ans.expr('7*x^2') } : undefined));
    expect(text(gen(t))).toMatch(/oráculo «derivative».*NO coincide/);
  });
  it('respuesta incorrecta según el oráculo (valor)', () => {
    const t = withProblem((p) => (p.variant === 'evaluar' && p.answer.kind === 'number' ? { ...p, answer: ans.num(p.answer.value + 1) } : undefined));
    expect(text(gen(t))).toMatch(/oráculo «value».*respuesta es/);
  });
  it('oráculo que no aplica al tipo de respuesta', () => {
    const t = withProblem((p) => ({ ...p, answer: ans.num(3), oracle: { kind: 'derivative', f: 'x^2' } }));
    expect(text(gen(t))).toMatch(/solo aplica a respuestas de tipo «expr»/);
  });
  it('oráculo multi sin part', () => {
    const t = withProblem((p) => ({ ...p, answer: ans.multi([['a', ans.num(1)], ['b', ans.num(2)]]), oracle: { kind: 'value', expr: '1' } }));
    expect(text(gen(t))).toMatch(/indica a qué parte/);
  });
  it('antiderivada sin oráculo', () => {
    const t = answerTopic(ans.antiderivative('x^3/3'));
    expect(text(gen(t))).toMatch(/antiderivada.*oráculo/);
  });
  it('oráculo roots, equiv, integral y límite correctos y erróneos', () => {
    const good = (a: AnswerSpec, o: Problem['oracle']) => gen(answerTopic(a, { oracle: o }), { seeds: 3 });
    expect(good(ans.set([2, 3]), { kind: 'roots', lhs: 'x^2 - 5x + 6' })).toEqual([]);
    expect(text(good(ans.set([2, 4]), { kind: 'roots', lhs: 'x^2 - 5x + 6' }))).toMatch(/NO satisface la ecuación/);
    expect(good(ans.expr('(x+1)(x-1)', { form: 'factored' }), { kind: 'equiv', expr: 'x^2 - 1' })).toEqual([]);
    expect(text(good(ans.expr('(x+1)(x+1)', { form: 'factored' }), { kind: 'equiv', expr: 'x^2 - 1' }))).toMatch(/NO es equivalente/);
    expect(good(ans.frac(1, 3), { kind: 'integral', f: 'x^2', a: 0, b: 1 })).toEqual([]);
    expect(text(good(ans.num(1), { kind: 'integral', f: 'x^2', a: 0, b: 1 }))).toMatch(/integral numérica da/);
    expect(good(ans.num(2), { kind: 'limit', f: '(x^2-1)/(x-1)', at: 1 })).toEqual([]);
    expect(text(good(ans.num(3), { kind: 'limit', f: '(x^2-1)/(x-1)', at: 1 }))).toMatch(/límite numérico da/);
    expect(good(ans.antiderivative('x^3/3'), { kind: 'antiderivative', f: 'x^2' })).toEqual([]);
    expect(text(good(ans.antiderivative('x^3/2'), { kind: 'antiderivative', f: 'x^2' }))).toMatch(/NO es f/);
  });
  it('opción correcta duplicada / pocas opciones / índice fuera de rango', () => {
    const dup = withProblem((p) => ({ ...p, answer: { kind: 'choice', options: ['$1$', '$2$', '$2$', '$3$'], correct: 1 }, oracle: undefined }));
    expect(text(gen(dup))).toMatch(/opciones 2 y 3 son iguales/);
    const few = answerTopic({ kind: 'choice', options: ['$1$', '$2$'], correct: 0 });
    expect(text(gen(few))).toMatch(/al menos 3 opciones/);
    const range = answerTopic({ kind: 'choice', options: ['$1$', '$2$', '$3$'], correct: 5 });
    expect(text(gen(range))).toMatch(/fuera de rango/);
  });
  it('Verdadero/Falso se tolera con 2 opciones', () => {
    expect(gen(answerTopic(ans.trueFalse(true)), { seeds: 3 })).toEqual([]);
  });
  it('formas mal construidas: multichoice, order, matrix, multi, tuple', () => {
    expect(text(gen(answerTopic({ kind: 'multichoice', options: ['a', 'b', 'c'], correct: [] }), { seeds: 2 }))).toMatch(/al menos un índice/);
    expect(text(gen(answerTopic({ kind: 'order', items: ['uno', 'dos'] }), { seeds: 2 }))).toMatch(/al menos 3 elementos/);
    expect(text(gen(answerTopic({ kind: 'matrix', rows: [['1', '2'], ['3']] }), { seeds: 2 }))).toMatch(/no es rectangular/);
    expect(text(gen(answerTopic({ kind: 'tuple', values: ['1'] }), { seeds: 2 }))).toMatch(/al menos 2 componentes/);
    expect(text(gen(answerTopic({ kind: 'multi', parts: [{ label: 'a', answer: ans.num(1) }] } as AnswerSpec), { seeds: 2 }))).toMatch(/2 a 4 partes/);
  });
  it('plot: punto fuera de la ventana o fuera de la cuadrícula', () => {
    const out = text(gen(answerTopic(ans.plotPoints([[9, 9], [0.5, 1]], { x: [-5, 5], y: [-5, 5] })), { seeds: 2 }));
    expect(out).toMatch(/fuera de la ventana/);
    expect(out).toMatch(/no está en un nodo de la cuadrícula/);
  });
  it('plot: recta que no pasa por nodos suficientes', () => {
    const out = text(gen(answerTopic(ans.plotLine('x/3 + 0.5', { x: [-5, 5], y: [-5, 5] })), { seeds: 2 }));
    expect(out).toMatch(/pasa solo por \d+ nodo/);
  });
  it('plot bien formado se acepta y se rechaza al mover un punto', () => {
    expect(gen(answerTopic(ans.plotPoints([[1, 2], [-3, 0]], { x: [-5, 5], y: [-5, 5] })), { seeds: 3 })).toEqual([]);
    expect(gen(answerTopic(ans.plotLine('2x - 1', { x: [-5, 5], y: [-5, 5] })), { seeds: 3 })).toEqual([]);
  });
  it('tipos de respuesta correctos pasan (intervalo, set, tupla, complejo, matriz, ecuación, order, multichoice)', () => {
    const cases: AnswerSpec[] = [
      ans.interval('(-inf, 2] U (3, inf)'),
      ans.interval('[1, 4)'),
      ans.set([2, -3]),
      ans.noSolution(),
      ans.tuple([2, -3]),
      ans.complex(3, -2),
      ans.matrix([[1, 2], [3, 4]]),
      ans.eq('y', '2x + 1', 'explicit'),
      ans.order(['uno', 'dos', 'tres']),
      ans.multichoice(['a', 'b', 'c', 'd'], [0, 2]),
      ans.exact('sqrt(3)/2'),
      ans.special('inf'),
    ];
    for (const a of cases) {
      const out = gen(answerTopic(a), { seeds: 2 });
      expect(out, JSON.stringify(a)).toEqual([]);
    }
  });
  it('«1x» en el enunciado', () => {
    const t = withProblem((p) => ({ ...p, statement: r`Deriva $f(x) = 1x^{3}$.` }));
    expect(text(gen(t))).toMatch(/enunciado.*coeficiente 1/);
  });
  it('«+ -3» en un paso', () => {
    const t = withProblem((p) => ({ ...p, solution: [...p.solution, step('Algo.', r`x + -3`)] }));
    expect(text(gen(t))).toMatch(/paso \d\.math.*signo doble/);
  });
  it('sqrt sin barra en una pista', () => {
    const t = withProblem((p) => ({ ...p, hints: ['Usa $sqrt{2}$.'] }));
    expect(text(gen(t))).toMatch(/pista 1.*«sqrt» sin barra/);
  });
  it('LaTeX roto en el enunciado y en answerLatex', () => {
    const t = withProblem((p) => ({ ...p, statement: r`Deriva $\frac{1}{$.`, answerLatex: r`\frac{` }));
    const out = text(gen(t));
    expect(out).toMatch(/enunciado.*KaTeX/);
    expect(out).toMatch(/answerLatex.*KaTeX/);
  });
  it('NaN / undefined en el texto', () => {
    const t = withProblem((p) => ({ ...p, statement: `Resultado: ${NaN} y ${undefined}` }));
    const out = text(gen(t));
    expect(out).toMatch(/NaN/);
    expect(out).toMatch(/undefined/);
  });
  it('NaN dentro de una figura (número no finito)', () => {
    const t = withProblem((p) => ({ ...p, figure: graph({ x: [-5, 5], y: [-5, 5], points: [{ x: NaN, y: 0 }], alt: 'Un punto cuya coordenada está rota (NaN).' }) }));
    expect(text(gen(t))).toMatch(/valor no válido \(NaN\)/);
  });
  it('carácter de control en el enunciado', () => {
    const t = withProblem((p) => ({ ...p, statement: 'Calcula $\frac{1}{2}$.' }));
    expect(text(gen(t))).toMatch(/enunciado.*control/);
  });
  it('no determinismo', () => {
    let calls = 0;
    const t = withProblem((p) => ({ ...p, statement: `${p.statement} (${calls++})` }));
    expect(text(gen(t))).toMatch(/misma semilla dieron problemas distintos/);
  });
  it('poca variedad', () => {
    const t = withProblem((p) => ({ ...p, statement: 'Siempre lo mismo.' }));
    expect(text(gen(t))).toMatch(/enunciados distintos/);
  });
  it('falta seconds / seconds fuera de rango / sin pistas', () => {
    const missing = withProblem((p) => ({ ...p, seconds: undefined }));
    expect(text(gen(missing, { seeds: 3 }))).toMatch(/falta `seconds`/);
    const range = withProblem((p) => ({ ...p, seconds: 5 }));
    expect(text(gen(range, { seeds: 3 }))).toMatch(/entre 15 y 900/);
    const hints = withProblem((p) => ({ ...p, hints: [] }));
    expect(text(gen(hints, { seeds: 3 }))).toMatch(/al menos una pista/);
  });
  it('solución con 1 paso o con más de 8', () => {
    const one = withProblem((p) => ({ ...p, solution: [p.solution[0]] }));
    expect(text(gen(one, { seeds: 3 }))).toMatch(/de 2 a 8 pasos/);
    const many = withProblem((p) => ({ ...p, solution: Array.from({ length: 9 }, (_, i) => step(`Paso ${i}.`)) }));
    expect(text(gen(many, { seeds: 3 }))).toMatch(/de 2 a 8 pasos/);
  });
  it('variante fuera de variants', () => {
    const t = withProblem((p) => ({ ...p, variant: 'inventada' }));
    expect(text(gen(t, { seeds: 3 }))).toMatch(/«inventada» no está en variants/);
  });
  it('variante forzada que no se respeta (siempre sustituida) es tolerable; si es inconsistente, no', () => {
    // Siempre devuelve «derivar»: «evaluar» se sustituye de forma consistente → pero nunca se genera.
    const sub = {
      ...goodTopic(),
      generate: (rng: Parameters<typeof goodGenerate>[0], o: { level: 1 | 2 | 3; variant?: string }) => goodGenerate(rng, { level: o.level, variant: 'derivar' }),
    };
    expect(text(gen(sub, { seeds: 5 }))).toMatch(/«evaluar».*nunca se genera al forzarla/);
    // Sustitución inconsistente.
    const flaky = {
      ...goodTopic(),
      generate: (rng: Parameters<typeof goodGenerate>[0], o: { level: 1 | 2 | 3; variant?: string }) =>
        goodGenerate(rng, { level: o.level, variant: o.variant === 'evaluar' && o.level === 1 ? (rng.bool() ? 'derivar' : 'evaluar') : o.variant }),
    };
    expect(text(gen(flaky, { seeds: 5 }))).toMatch(/a veces/);
  });
  it('la variante se respeta en un nivel y se sustituye de forma consistente en otro: se tolera', () => {
    const t = {
      ...goodTopic(),
      generate: (rng: Parameters<typeof goodGenerate>[0], o: { level: 1 | 2 | 3; variant?: string }) =>
        goodGenerate(rng, { level: o.level, variant: o.level === 1 ? 'derivar' : o.variant }),
    };
    expect(gen(t, { seeds: 12 })).toEqual([]);
  });
  it('excepción en el generador', () => {
    const t = withProblem((p, rng) => {
      if (rng.next() < 0.3) throw new Error('algo explotó');
      return p;
    });
    expect(text(gen(t))).toMatch(/generate: lanzó una excepción: algo explotó/);
  });
  it('Math.random, Date.now y new Date en el código fuente (y no en comentarios)', () => {
    const sources = [{ name: 'demo/tema.ts', code: 'const a = Math.random();\nconst b = Date.now(); const c = new Date();' }];
    const out = text(gen(goodTopic(), { sources, seeds: 2 }));
    expect(out).toMatch(/Math\.random/);
    expect(out).toMatch(/Date\.now/);
    expect(out).toMatch(/new Date/);
    const comment = [{ name: 'x.ts', code: '// no uses Math.random\n/* ni Date.now */ const ok = 1;' }];
    expect(gen(goodTopic(), { sources: comment, seeds: 2 })).toEqual([]);
  });
  it('práctica guiada: ejercicios largos sin ask', () => {
    const t = withProblem((p) => ({ ...p, solution: p.solution.map((s) => ({ text: s.text, math: s.math })) }));
    expect(text(gen(t))).toMatch(/práctica guiada/);
  });
  it('ask con respuesta mal formada', () => {
    const t = withProblem((p) => ({ ...p, solution: p.solution.map((s) => (s.ask ? { ...s, ask: { prompt: s.ask.prompt, answer: { kind: 'choice', options: ['a', 'a', 'b'], correct: 0 } as SimpleAnswer } } : s)) }));
    expect(text(gen(t, { seeds: 3 }))).toMatch(/ask\.answer.*iguales/);
  });
  it('generador demasiado lento', () => {
    const t = withProblem((p) => p);
    expect(text(gen(t, { seeds: 3, timeLimitMs: -1 }))).toMatch(/demasiado lento/);
  });
  it('figura de ejercicio: función fuera de la ventana', () => {
    const t = withProblem((p) => ({ ...p, figure: graph({ x: [-3, 3], y: [-3, 3], fns: [{ expr: 'x + 50' }], alt: 'Una recta fuera de la ventana de la gráfica del ejercicio.' }) }));
    expect(text(gen(t, { seeds: 3 }))).toMatch(/figura\.fns\[0\]\.expr.*no se ve/);
  });
  it('mensajes repetidos se agrupan con ×N', () => {
    const t = withProblem((p) => ({ ...p, statement: r`Deriva $1x^{3}$.` }));
    expect(text(gen(t))).toMatch(/\(×\d+\)/);
  });
  it('capProblems recorta a 30 con «… y N más»', () => {
    const list = Array.from({ length: 45 }, (_, i) => `p${i}`);
    const capped = capProblems(list, 30);
    expect(capped).toHaveLength(31);
    expect(capped[30]).toBe('… y 15 más');
  });
  it('el motor sin las funciones de respuestas se informa, y el resto se valida igual', () => {
    const out = text(gen(goodTopic(), { engine: { checkAnswer: undefined }, seeds: 2 }));
    expect(out).toMatch(/motor matemático.*incompleto.*checkAnswer/);
    // Con engine:false se omite en silencio.
    expect(gen(goodTopic(), { engine: false, seeds: 2 })).toEqual([]);
  });
});

describe.skipIf(!engineReady)('generador: el arnés exige un motor que rechace errores', () => {
  const real = realEngine();
  it('un motor que acepta todo es detectado', () => {
    const out = text(gen(goodTopic(), { engine: { ...real, checkAnswer: () => ({ verdict: 'correct' }) }, seeds: 3 }));
    expect(out).toMatch(/se ACEPTÓ como correcta una respuesta equivocada/);
  });
  it('un motor que no acepta ni la canónica es detectado', () => {
    const out = text(gen(goodTopic(), { engine: { ...real, checkAnswer: () => ({ verdict: 'incorrect', message: 'no' }) }, seeds: 3 }));
    expect(out).toMatch(/canónica NO se acepta/);
  });
  it('una antiderivada sin «+ C» debe dar «almost»', () => {
    const t = answerTopic(ans.antiderivative('x^3/3'), { oracle: { kind: 'antiderivative', f: 'x^2' } });
    expect(gen(t, { seeds: 3 })).toEqual([]);
    const lax = text(
      gen(t, {
        engine: { ...real, checkAnswer: (spec, a) => (typeof a === 'string' && !/C/.test(a) && spec.kind === 'expr' ? { verdict: 'correct' } : real.checkAnswer(spec, a)) },
        seeds: 3,
      }),
    );
    expect(lax).toMatch(/sin «\+ C»|ACEPTÓ/);
  });
  it('describeAnswer con LaTeX roto o placeholders', () => {
    const out = text(gen(goodTopic(), { engine: { ...real, describeAnswer: () => '$\\frac{1}{$ undefined' }, seeds: 2 }));
    expect(out).toMatch(/describeAnswer/);
  });
});

/* -------------------------------------------------------------------------- */
/*  Oráculos y respuestas de cálculo                                           */
/* -------------------------------------------------------------------------- */

describe('oráculos de cálculo', () => {
  const run = (a: AnswerSpec, o: Problem['oracle'], extra: Partial<Problem> = {}): string[] => gen(answerTopic(a, { oracle: o, ...extra }), { seeds: 2 });
  const pass = (a: AnswerSpec, o: Problem['oracle']): void => expect(run(a, o), JSON.stringify(o)).toEqual([]);
  const fail = (a: AnswerSpec, o: Problem['oracle'], re: RegExp): void => expect(text(run(a, o)), JSON.stringify(o)).toMatch(re);

  it('partial: expresión y valor en un punto, mixtas y de orden 3', () => {
    pass(ans.expr('3x^2*y + y^3'), { kind: 'partial', f: 'x^3*y + x*y^3', wrt: ['x'] });
    fail(ans.expr('3x^2*y + y^3 + x'), { kind: 'partial', f: 'x^3*y + x*y^3', wrt: ['x'] }, /NO coincide/);
    pass(ans.expr('3x^2 + 3y^2'), { kind: 'partial', f: 'x^3*y + x*y^3', wrt: ['x', 'y'] });
    pass(ans.expr('6x'), { kind: 'partial', f: 'x^3*y + x*y^3', wrt: ['x', 'x', 'y'] });
    fail(ans.expr('6y'), { kind: 'partial', f: 'x^3*y + x*y^3', wrt: ['x', 'x', 'y'] }, /NO coincide/);
    pass(ans.num(8), { kind: 'partial', f: 'x^3*y', wrt: ['x'], at: { x: 2, y: 2/3 } });
    pass(ans.num(2), { kind: 'partial', f: 'sin(x*y)', wrt: ['y'], at: { x: 2, y: 0 } });
    fail(ans.num(9), { kind: 'partial', f: 'x^3*y', wrt: ['x'], at: { x: 2, y: 2/3 } }, /derivada parcial/);
  });
  it('multi-integral: límites interiores que dependen de las exteriores (2 y 3 variables)', () => {
    pass(ans.frac(1, 24), { kind: 'multi-integral', f: 'x*y', vars: ['y', 'x'], limits: [['x^2', 'x'], [0, 1]] });
    fail(ans.frac(1, 12), { kind: 'multi-integral', f: 'x*y', vars: ['y', 'x'], limits: [['x^2', 'x'], [0, 1]] }, /integral múltiple numérica/);
    pass(ans.frac(1, 6), { kind: 'multi-integral', f: '1', vars: ['z', 'y', 'x'], limits: [[0, '1 - x - y'], [0, '1 - x'], [0, 1]] });
    fail(ans.frac(1, 3), { kind: 'multi-integral', f: '1', vars: ['z', 'y', 'x'], limits: [[0, '1 - x - y'], [0, '1 - x'], [0, 1]] }, /integral múltiple numérica/);
    fail(ans.num(1), { kind: 'multi-integral', f: '1', vars: ['y', 'x'], limits: [[0, 'y'], [0, 1]] }, /solo puede usar las variables exteriores/);
  });
  it('sum: finita, infinita y divergente', () => {
    pass(ans.num(2), { kind: 'sum', term: '(1/2)^n', from: 0, to: 'inf' });
    fail(ans.num(3), { kind: 'sum', term: '(1/2)^n', from: 0, to: 'inf' }, /suma numérica da/);
    pass(ans.exact('pi^2/6'), { kind: 'sum', term: '1/n^2', from: 1, to: 'inf' });
    pass(ans.num(55), { kind: 'sum', term: 'n', from: 1, to: 10 });
    pass(ans.special('inf'), { kind: 'sum', term: '1/n', from: 1, to: 'inf' });
    fail(ans.num(5), { kind: 'sum', term: '1/n', from: 1, to: 'inf' }, /no es un número finito/);
  });
  it('ode: solución particular y general', () => {
    pass(ans.expr('2*exp(3x)'), { kind: 'ode', residual: 'y1 - 3y', order: 1, initial: [{ x: 0, order: 0, value: 2 }] });
    fail(ans.expr('3*exp(3x)'), { kind: 'ode', residual: 'y1 - 3y', order: 1, initial: [{ x: 0, order: 0, value: 2 }] }, /condición inicial/);
    fail(ans.expr('2*exp(2x)'), { kind: 'ode', residual: 'y1 - 3y', order: 1, initial: [{ x: 0, order: 0, value: 2 }] }, /NO satisface la ecuación diferencial/);
    pass(ans.expr('cos(2x) + sin(2x)'), { kind: 'ode', residual: 'y2 + 4y', order: 2, initial: [{ x: 0, order: 0, value: 1 }, { x: 0, order: 1, value: 2 }] });
    fail(ans.expr('cos(2x) + 2sin(2x)'), { kind: 'ode', residual: 'y2 + 4y', order: 2, initial: [{ x: 0, order: 0, value: 1 }, { x: 0, order: 1, value: 2 }] }, /y'\(0\)/);
    pass(ans.odeGeneral('C*exp(3x)', 'y1 - 3y', 1), { kind: 'ode', residual: 'y1 - 3y', order: 1 });
    pass(ans.odeGeneral('C_1*exp(x) + C_2*exp(-x)', 'y2 - y', 2), undefined);
    expect(text(run(ans.odeGeneral('C*exp(2x)', 'y1 - 3y', 1), undefined))).toMatch(/solución modelo.*NO satisface/);
    fail(ans.expr('exp(3x)'), { kind: 'ode', residual: 'y1 - 3y', order: 1 }, /debe llevar 1 constante/);
  });
  it('taylor', () => {
    pass(ans.expr('1 + x + x^2/2 + x^3/6'), { kind: 'taylor', f: 'exp(x)', at: 0, degree: 3 });
    fail(ans.expr('1 + x + x^2/2 + x^3/3'), { kind: 'taylor', f: 'exp(x)', at: 0, degree: 3 }, /NO es el polinomio de Taylor/);
    pass(ans.expr('x - x^3/6'), { kind: 'taylor', f: 'sin(x)', at: 0, degree: 3 });
    pass(ans.expr('(x - 1) - (x - 1)^2/2'), { kind: 'taylor', f: 'ln(x)', at: 1, degree: 2 });
    fail(ans.expr('1 + (x - 1) - (x - 1)^2/2'), { kind: 'taylor', f: 'ln(x)', at: 1, degree: 2 }, /NO es el polinomio de Taylor/);
  });
  it('tangent: recta, plano e implícita', () => {
    pass(ans.eq('y', '2x - 1', 'explicit'), { kind: 'tangent', f: 'x^2', at: { x: 1 } });
    pass(ans.eq('2x - y', '1'), { kind: 'tangent', f: 'x^2', at: { x: 1 } });
    pass(ans.expr('2x - 1', { vars: ['x'] }), { kind: 'tangent', f: 'x^2', at: { x: 1 } });
    fail(ans.eq('y', '2x', 'explicit'), { kind: 'tangent', f: 'x^2', at: { x: 1 } }, /NO es la recta\/plano tangente/);
    pass(ans.eq('z', '2x + 4y - 5', 'explicit'), { kind: 'tangent', f: 'x^2 + y^2', at: { x: 1, y: 2 } });
    fail(ans.eq('z', '2x + 4y - 4', 'explicit'), { kind: 'tangent', f: 'x^2 + y^2', at: { x: 1, y: 2 } }, /NO es la recta\/plano tangente/);
    pass(ans.eq('x + y', '2'), { kind: 'tangent', implicit: 'x^2 + y^2 - 2', at: { x: 1, y: 1 } });
    fail(ans.eq('x - y', '2'), { kind: 'tangent', implicit: 'x^2 + y^2 - 2', at: { x: 1, y: 1 } }, /NO es la recta\/plano tangente/);
  });
  it('implicit: dy/dx, segunda derivada y ∂z/∂x sobre la relación', () => {
    const c = 'x^2 + y^2 - 9';
    pass(ans.implicit('-x/y', c), { kind: 'implicit', relation: c, wrt: 'x' });
    fail(ans.implicit('x/y', c), { kind: 'implicit', relation: c, wrt: 'x' }, /NO es la derivada implícita/);
    fail(ans.implicit('-y/x', c), { kind: 'implicit', relation: c, wrt: 'x' }, /NO es la derivada implícita/);
    pass(ans.implicit('-9/y^3', c), { kind: 'implicit', relation: c, wrt: 'x', order: 2 });
    fail(ans.implicit('-1/y', c), { kind: 'implicit', relation: c, wrt: 'x', order: 2 }, /NO es la derivada implícita/);
    const f = 'x^2*z + 2y*z^3 + 4x*y + 8';
    pass(ans.implicit('-(2z^3 + 4x)/(x^2 + 6y*z^2)', f, { solveFor: 'z', vars: ['x', 'y', 'z'] }), { kind: 'implicit', relation: f, wrt: 'y', dep: 'z' });
    fail(ans.implicit('-(2z^3 + 4x)/(x^2 + 2y*z^2)', f, { solveFor: 'z', vars: ['x', 'y', 'z'] }), { kind: 'implicit', relation: f, wrt: 'y', dep: 'z' }, /NO es la derivada implícita/);
    fail(ans.implicit('-x/y', c), { kind: 'implicit', relation: c, wrt: 'z' }, /debe contener/);
  });
  it('through: recta, plano y cónica', () => {
    pass(ans.eq('2x + 3y', '7'), { kind: 'through', points: [{ x: 2, y: 1 }, { x: -1, y: 3 }] });
    fail(ans.eq('2x + 3y', '8'), { kind: 'through', points: [{ x: 2, y: 1 }, { x: -1, y: 3 }] }, /NO se cumple en el punto 1/);
    pass(ans.eq('x^2 + y^2', '25'), { kind: 'through', points: [{ x: 3, y: 4 }, { x: 0, y: -5 }] });
    pass(ans.eq('x + 2y - z', '3'), { kind: 'through', points: [{ x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: -3 }] });
    pass(ans.lineParam(['1 + 2t', '-t', '3 + t']), { kind: 'through', points: [{ x: 1, y: 0, z: 3 }, { x: 5, y: -2, z: 5 }] });
    fail(ans.lineParam(['1 + 2t', '-t', '3 + t']), { kind: 'through', points: [{ x: 1, y: 0, z: 4 }] }, /NO pasa por el punto 1/);
  });
  it('sign y domain: el conjunto debe ser EXACTAMENTE el pedido', () => {
    pass(ans.interval('(-inf, -1) U (1, inf)'), { kind: 'sign', expr: 'x^2 - 1', is: '>0' });
    pass(ans.interval('(-inf, -1] U [1, inf)'), { kind: 'sign', expr: 'x^2 - 1', is: '>=0' });
    fail(ans.interval('(-inf, -1] U (1, inf)'), { kind: 'sign', expr: 'x^2 - 1', is: '>0' }, /NO coincide con el real/);
    fail(ans.interval('(-inf, -1) U (1, inf)'), { kind: 'sign', expr: 'x^2 - 1', is: '>=0' }, /NO coincide con el real/);
    fail(ans.interval('(-1, 1)'), { kind: 'sign', expr: 'x^2 - 1', is: '>0' }, /NO coincide con el real/);
    pass(ans.interval('(-1, 1)'), { kind: 'sign', expr: 'x^2 - 1', is: '<0' });
    pass(ans.interval('(-inf, 2) U (3, inf)'), { kind: 'sign', expr: '(x - 2)/(x - 3)', is: '>0' });
    fail(ans.interval('(-inf, 2] U [3, inf)'), { kind: 'sign', expr: '(x - 2)/(x - 3)', is: '>=0' }, /NO coincide con el real/);
    pass(ans.interval('(-inf, 2] U (3, inf)'), { kind: 'sign', expr: '(x - 2)/(x - 3)', is: '>=0' });
    pass(ans.interval('{2}'), { kind: 'sign', expr: '-(x - 2)^2', is: '>=0' });
    fail(ans.interval('vacio'), { kind: 'sign', expr: '-(x - 2)^2', is: '>=0' }, /NO coincide con el real/);
    // Polinomios que crecen mucho y expresiones que decaen a 0: ni polo ni cero.
    pass(ans.interval('(1, 2) U (3, inf)'), { kind: 'sign', expr: '4x^3 - 24x^2 + 44x - 24', is: '>0' });
    fail(ans.interval('(1, 2)'), { kind: 'sign', expr: '4x^3 - 24x^2 + 44x - 24', is: '>0' }, /NO coincide con el real/);
    pass(ans.interval('(1, inf)'), { kind: 'sign', expr: '2/(x - 1)^3', is: '>0' });
    fail(ans.interval('(1, 50)'), { kind: 'sign', expr: '2/(x - 1)^3', is: '>0' }, /NO coincide con el real/);
    pass(ans.interval('(0, pi)'), { kind: 'sign', expr: 'sin(x)', is: '>0', within: '[0, 2*pi]' });
    fail(ans.interval('(0, pi]'), { kind: 'sign', expr: 'sin(x)', is: '>0', within: '[0, 2*pi]' }, /NO coincide con el real/);
    pass(ans.interval('[1, inf)'), { kind: 'domain', f: 'sqrt(x - 1)' });
    fail(ans.interval('(1, inf)'), { kind: 'domain', f: 'sqrt(x - 1)' }, /NO coincide con el real/);
    pass(ans.interval('(-inf, 2) U (2, inf)'), { kind: 'domain', f: '1/(x - 2)' });
    fail(ans.interval('R'), { kind: 'domain', f: '1/(x - 2)' }, /NO coincide con el real/);
    pass(ans.interval('(0, inf)'), { kind: 'domain', f: 'ln(x)' });
    pass(ans.interval('[-1, 1]'), { kind: 'domain', f: 'asin(x)' });
  });
  it('power-series: radio e intervalo de convergencia con extremos', () => {
    pass(ans.interval('(-1, 1)'), { kind: 'power-series', coef: '1', center: 0 });
    pass(ans.interval('[-1, 1)'), { kind: 'power-series', coef: '1/n', center: 0, from: 1 });
    fail(ans.interval('(-1, 1)'), { kind: 'power-series', coef: '1/n', center: 0, from: 1 }, /extremo izquierdo/);
    pass(ans.interval('[-1, 1]'), { kind: 'power-series', coef: '1/n^2', center: 0, from: 1 });
    fail(ans.interval('(-2, 2)'), { kind: 'power-series', coef: '1/n^2', center: 0, from: 1 }, /intervalo esperado/);
    pass(ans.interval('R'), { kind: 'power-series', coef: '1/n!', center: 0 });
    pass(ans.interval('(1, 5)'), { kind: 'power-series', coef: '1/(2^n)', center: 3 });
    pass(ans.num(2), { kind: 'power-series', coef: '1/2^n', center: 0 });
    fail(ans.num(3), { kind: 'power-series', coef: '1/2^n', center: 0 }, /radio de convergencia calculado/);
    pass(ans.special('inf'), { kind: 'power-series', coef: '1/n!', center: 0 });
  });
  it('critical: gradiente nulo en la respuesta', () => {
    pass(ans.tuple([1, -2]), { kind: 'critical', f: 'x^2 - 2x + y^2 + 4y', vars: ['x', 'y'] });
    fail(ans.tuple([1, 2]), { kind: 'critical', f: 'x^2 - 2x + y^2 + 4y', vars: ['x', 'y'] }, /NO es punto crítico/);
    pass(ans.set([0, 2]), { kind: 'critical', f: 'x^3 - 3x^2', vars: ['x'] });
    fail(ans.set([0, 1]), { kind: 'critical', f: 'x^3 - 3x^2', vars: ['x'] }, /NO es punto crítico/);
    pass(ans.multi([['x', ans.num(1)], ['y', ans.num(-2)]]), { kind: 'critical', f: 'x^2 - 2x + y^2 + 4y', vars: ['x', 'y'] });
  });
  it('on-curve: puntos y curva de un plot', () => {
    pass(ans.plotPoints([[1, 2], [-1, 0]], { x: [-5, 5], y: [-5, 5] }), { kind: 'on-curve', expr: 'y - x - 1' });
    fail(ans.plotPoints([[1, 3], [-1, 0]], { x: [-5, 5], y: [-5, 5] }), { kind: 'on-curve', expr: 'y - x - 1' }, /NO satisface/);
    pass(ans.plotLine('2x - 1', { x: [-5, 5], y: [-5, 5] }), { kind: 'on-curve', expr: 'y - 2x + 1' });
    fail(ans.plotLine('2x - 1', { x: [-5, 5], y: [-5, 5] }), { kind: 'on-curve', expr: 'y - 2x' }, /NO satisface/);
  });
  it('component: se aplica a la componente de una tupla o al elemento de una matriz', () => {
    pass(ans.tuple([2, 'x^2'], { vars: ['x'] }), [{ kind: 'value', expr: '2', component: 0 }, { kind: 'derivative', f: 'x^3/3', component: 1 }]);
    fail(ans.tuple([2, 'x^2'], { vars: ['x'] }), { kind: 'derivative', f: 'x^3/3', component: 0 }, /solo aplica a respuestas de tipo «expr»|número/);
    fail(ans.tuple([2, 'x^3'], { vars: ['x'] }), { kind: 'derivative', f: 'x^3/3', component: 1 }, /NO coincide/);
    pass(ans.matrix([[1, 2], [3, 4]]), { kind: 'value', expr: '3', component: 2 });
    fail(ans.matrix([[1, 2], [3, 4]]), { kind: 'value', expr: '3', component: 3 }, /el valor de la expresión es 3 y la respuesta es 4/);
    fail(ans.num(3), { kind: 'value', expr: '3', component: 0 }, /`component` solo aplica/);
  });
});

describe('respuestas de cálculo en el arnés', () => {
  const pass = (a: AnswerSpec): void => expect(gen(answerTopic(a), { seeds: 2 }), JSON.stringify(a)).toEqual([]);
  it('los nuevos modos pasan: respuestas equivocadas fabricadas respetan paralelo y recta', () => {
    pass(ans.direction([1, -2, 3]));
    pass(ans.direction([2, 0]));
    pass(ans.direction([1, -2, 3], { match: 'same-direction' }));
    pass(ans.lineParam(['1 + 2t', '-t', '3 + t']));
    pass(ans.potential('x^2*y + sin(z)', { vars: ['x', 'y', 'z'] }));
    pass(ans.odeGeneral('C*exp(2x)', 'y1 - 2y', 1));
    pass(ans.odeGeneral('C_1*cos(2x) + C_2*sin(2x)', 'y2 + 4y', 2));
    pass(ans.expr('(x^2 + 2x + 3)/(x - 1)^2', { form: 'single-fraction-expanded' }));
  });
  it('defectos de forma', () => {
    expect(text(gen(answerTopic({ kind: 'tuple', values: ['1', '2'], match: 'lineal' } as unknown as AnswerSpec), { seeds: 2 }))).toMatch(/match debe ser/);
    expect(text(gen(answerTopic({ kind: 'tuple', values: ['1 + k', '2'], match: 'line', vars: ['t'] } as unknown as AnswerSpec), { seeds: 2 }))).toMatch(/solo puede usar el parámetro/);
    expect(text(gen(answerTopic({ kind: 'expr', expr: 'x^2 + C', upToConstant: true }), { seeds: 2 }))).toMatch(/SIN la constante/);
    expect(text(gen(answerTopic({ kind: 'expr', expr: 'exp(x)', ode: { residual: 'y1 - y', order: 1 } }), { seeds: 2 }))).toMatch(/debe llevar la\(s\) constante/);
  });
  it('trampas: deben ser incorrectas, con mensaje válido', () => {
    const t = (traps: Problem['traps']): string[] => gen(withProblem((p) => (p.variant === 'evaluar' ? { ...p, traps } : undefined)), { seeds: 3 });
    expect(t([{ answer: '999', message: 'Revisa la potencia: elevas antes de multiplicar.' }])).toEqual([]);
    expect(text(t([{ answer: '999', message: '' }]))).toMatch(/mensaje está vacío/);
    expect(text(t([{ answer: '999', message: r`Mira $\fraq{1}{2}$.` }]))).toMatch(/trampa 1\.message/);
    const withCorrect = withProblem((p) => (p.variant === 'evaluar' && p.answer.kind === 'number' ? { ...p, traps: [{ answer: String(p.answer.value), message: 'Esta es la correcta.' }] } : undefined));
    expect(text(gen(withCorrect, { seeds: 3 }))).toMatch(/trampa 1.*CORRECTA/);
    expect(text(t([{ answer: 'abc+', message: 'No interpretable.' }]))).toMatch(/no es interpretable/);
  });
});
