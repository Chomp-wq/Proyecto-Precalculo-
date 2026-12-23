/**
 * Preguntas por paso que se deben entender con solo el enunciado, la figura y los pasos
 * anteriores (el texto del paso preguntado no se ve). Cada caso identifica la pregunta
 * (`mark`) y exige que traiga el dato que antes solo estaba en el texto del paso (`must`).
 */
import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';

type Case = [topic: string, variant: string, mark: RegExp, must: RegExp];

const CASES: Case[] = [
  ['analisis-funciones/concavidad', 'intervalos', /mayor solución/, /f''\(x\) = 0/],
  ['analisis-funciones/puntos-criticos', 'potencia', /g'\(x\)\$\?$/, /g\(x\) = .*x/],
  ['analisis-funciones/segunda-derivada', 'no-polinomial', /paréntesis de/, /con \$g\(x\) = .*x/],
  ['aplicaciones-derivada/diferenciales', 'error-relativo', /se multiplica/, /En el error relativo/],
  ['conicas/elipses', 'desde-grafica', /vale \$b\$/, /semieje menor/],
  ['conicas/hiperbolas', 'asintotas', /\$m\$\?$/, /y = \\pm m/],
  ['ecuaciones-diferenciales/depredador-presa', 'interpretar', /\\frac\{d[xy]\}\{dt\}/, /x = -?\d+\$ y \$y = -?\d+/],
  ['ecuaciones-diferenciales/logistica', 'analisis', /\$M\$\?$/, /capacidad de carga/],
  ['ecuaciones-diferenciales/logistica', 'solucion', /vale \$a\$/, /\\frac\{a\}\{P\}/],
  ['ecuaciones-diferenciales/logistica', 'solucion', /vale \$A\$/, /P\(t\) = .*P\(0\) = \d+/],
  ['ecuaciones-diferenciales/logistica', 'maximo-crecimiento', /vale \$A\$/, /P\(t\) = .*M = \d+.*P\(0\) = \d+/],
  ['espacio/cilindros-cuadricas', 'medidas', /R\^2\$\?$/, /x\^\{2\} \+ y\^\{2\} = R\^\{2\}/],
  ['espacio/distancias-espacio', 'planos-paralelos', /d_2 - d_1/, /términos independientes/],
  ['espacio/interseccion-rectas-planos', 'recta-de-interseccion', /\\times/, /normales del primer y del segundo plano/],
  ['integral-definida/cambio-neto', 'desplazamiento', /\$F\(/, /antiderivada \(sin constante\) de \$.*t/],
  ['integral-definida/cambio-neto', 'razon-cambio', /\$F\(/, /antiderivada \(sin constante\) de \$/],
  ['integral-definida/logaritmos-inversas', 'arcotangente', /\$h\$/, /Al completar el cuadrado/],
  ['integral-definida/sumas-riemann', 'identificar-integral', /\$b - /, /intervalo de integración/],
  ['integral-definida/sustitucion-definidas', 'potencia', /\\dd u\}\{\\dd x/, /^Si \$u = /],
  ['integral-definida/sustitucion-definidas', 'funciones', /\\dd u\}\{\\dd x/, /^Si \$u = /],
  ['integral-definida/tfc-parte1', 'limite-superior', /f\(x\)\$\?$/, /g\(x\) = \\int_\{-?\d+\}\^\{x\} f\(t\)/],
  ['integral-definida/tfc-parte1', 'dos-limites', /v'\(x\)/, /v\(x\) = .*x.*límite inferior/],
  ['integral-definida/tfc-parte1', 'en-punto', /u\(/, /u\(x\) = .*x/],
  ['limites/infinitos', 'lateral', /\$K\$/, /\\dfrac\{K\}\{.*x/],
  ['limites/infinitos', 'bilateral', /\$K\$/, /\\dfrac\{K\}\{.*x/],
  ['plano/ecuacion-recta', 'forma-general', /\$b\$/, /y = mx \+ b/],
  ['plano/paralelas-perpendiculares', 'clasificar', /pendiente \$m_[12]\$/, /de la recta \$.*=/],
  ['plano/paralelas-perpendiculares', 'paralela-por-punto', /pendiente \$m_1\$/, /de la recta \$.*=/],
  ['plano/paralelas-perpendiculares', 'perpendicular-por-punto', /pendiente \$m_1\$/, /de la recta \$.*=/],
  ['plano/puntos-distancia', 'punto-medio', /\$[xy]_M\$/, /del punto medio/],
  ['series-potencias/funciones-como-series', 'primeros-terminos', /dentro de \$u\$|antes de \$-t\$|menos \$t\$/, /(Al escribir \$.*1 - u|Si \$t = x)/],
  ['series-potencias/funciones-como-series', 'primeros-terminos', /n = 2/, /factor de afuera/],
  ['series-potencias/funciones-como-series', 'termino-general', /dentro de \$u\$/, /Al escribir \$.*1 - u/],
  ['series-potencias/funciones-como-series', 'termino-general', /n = 1/, /factor de afuera/],
  ['series-potencias/funciones-como-series', 'intervalo', /dentro de \$u\$|antes de \$-t\$|menos \$t\$/, /(Al escribir \$.*1 - u|Si \$t = x)/],
  ['series-potencias/polinomios-taylor', 'cota-error', /\$M\$/, /\|f\^\{\(\d\)\}\(t\)\|/],
  ['series-potencias/radio-intervalo', 'radio', /multiplica a/, /\\left\|x[^a]*\\right\|/],
  ['series-potencias/radio-intervalo', 'factoriales', /multiplica a/, /\\left\|x[^a]*\\right\|/],
  ['series-potencias/radio-intervalo', 'raiz', /multiplica a/, /\\left\|x[^a]*\\right\|/],
  ['sistemas/no-lineales', 'cuantas-soluciones', /coeficiente de \$x/, /^Al (igualar|sustituir) /],
  ['tecnicas-integracion/estrategia', 'integra-indefinida', /(vale|es) \$(v|\\dd u)\$/, /(\$u = |\$\\dd v = |integra \$)/],
  ['tecnicas-integracion/estrategia', 'integra-definida', /(vale|es) \$(v|\\dd u)\$/, /(\$u = |\$\\dd v = |integra \$)/],
  ['tecnicas-integracion/estrategia', 'integra-indefinida', /\\sqrt\{\d+ - x/, /Con \$x = \d*\\sen\\theta/],
  ['tecnicas-integracion/fracciones-parciales-cuadraticos', 'division-previa', /vale \$A\$/, /\\frac\{A\}\{x/],
  ['tecnicas-integracion/fracciones-parciales-lineales', 'definida', /vale \$[AB]\$/, /\\frac\{A\}\{/],
  ['tecnicas-integracion/impropias-discontinuas', 'potencia-cero', /1 - p\$\?$/, /\^\{-p\}/],
  ['tecnicas-integracion/impropias-discontinuas', 'extremo-raiz', /\\dd u|k\$\?$/, /\$u = /],
  ['tecnicas-integracion/impropias-infinitas', 'potencia', /de la antiderivada/, /x\^\{-p\}/],
  ['tecnicas-integracion/impropias-infinitas', 'exponencial-partes', /vale \$\\dd u\$/, /u = /],
  ['tecnicas-integracion/impropias-infinitas', 'racional', /vale \$\\dd u\$/, /\$u = /],
  ['tecnicas-integracion/impropias-infinitas', 'racional', /vale \$A\$/, /\\frac\{A\}\{/],
  ['tecnicas-integracion/impropias-infinitas', 'doble-infinito', /vale \$\\dd u\$/, /\$u = /],
  ['tecnicas-integracion/sustitucion-trigonometrica', 'con-seno', /\\sqrt\{/, /escribe \$t\$ en lugar de \$\\theta\$/],
  ['tecnicas-integracion/sustitucion-trigonometrica', 'con-tangente', /\\sqrt\{/, /escribe \$t\$ en lugar de \$\\theta\$/],
  ['tecnicas-integracion/sustitucion-trigonometrica', 'con-secante', /\\sqrt\{/, /escribe \$t\$ en lugar de \$\\theta\$/],
  ['tecnicas-integracion/trig-senos-cosenos', 'potencia-impar', /polinomio/, /Con \$u = \\(cos|sen)/],
  ['tecnicas-integracion/trig-senos-cosenos', 'definida', /vale \$u\$ cuando/, /^Si \$u = \\(cos|sen)/],
  ['tecnicas-integracion/trig-tangente-secante', 'secante-par', /polinomio/, /^Con \$u = \\tan/],
  ['tecnicas-integracion/trig-tangente-secante', 'tangente-impar', /polinomio/, /^Con \$u = \\sec/],
];

describe('cierre 2.2 · contenido B: la pregunta por paso se entiende sola', () => {
  it.each(CASES)('%s · %s %s', async (id, variant, mark, must) => {
    const topic = await loadTopic(id);
    let seen = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const problem = topic.generate(createRng(seed * 7 + level), { level, variant });
        for (const s of problem.solution) {
          const prompt = s.ask?.prompt;
          if (!prompt || !mark.test(prompt)) continue;
          seen++;
          expect(prompt, `nivel ${level}, semilla ${seed}`).toMatch(must);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('series-potencias/polinomios-taylor · cota-error: la pregunta de M no dice cuánto vale', async () => {
    const topic = await loadTopic('series-potencias/polinomios-taylor');
    let conUno = 0;
    for (const level of [2, 3] as const) {
      for (let seed = 1; seed <= 80; seed++) {
        const problem = topic.generate(createRng(seed * 7 + level), { level, variant: 'cota-error' });
        for (const s of problem.solution) {
          const ask = s.ask;
          if (!ask || !ask.prompt.includes('$M$') || ask.answer.kind !== 'number') continue;
          if (ask.answer.value === 1) conUno++;
          expect(ask.prompt, `nivel ${level}, semilla ${seed}`).not.toContain(`$${ask.answer.value}$`);
          expect(ask.prompt).toMatch(/vale para todo/);
        }
      }
    }
    expect(conUno).toBeGreaterThan(0);
  });

  // Aquí solo falta el dato cuando ningún paso anterior lo muestra.
  it.each([
    ['integral-definida/logaritmos-inversas', 'logaritmo', /\\dd u\}\{\\dd x/, /u = /, /^Si \$u = /],
    ['espacio/cilindros-cuadricas', 'medidas', /lado derecho\?$/, /=/, /^Al sustituir \$z = -?\d+\$/],
  ] as const)('%s · %s: la trae si no está en un paso anterior', async (id, variant, mark, shown, must) => {
    const topic = await loadTopic(id);
    let seen = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 80; seed++) {
        const { solution } = topic.generate(createRng(seed * 7 + level), { level, variant });
        solution.forEach((s, k) => {
          const prompt = s.ask?.prompt;
          if (!prompt || !mark.test(prompt)) return;
          if (solution.slice(0, k).some((p) => shown.test(p.math ?? ''))) return;
          seen++;
          expect(prompt, `nivel ${level}, semilla ${seed}`).toMatch(must);
        });
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
