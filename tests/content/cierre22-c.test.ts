/** Última tanda de la 2.2, zona de contenido C: cada pregunta por paso trae el dato que necesita. */
import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';

const LEVELS = [1, 2, 3] as const;

async function prompts(id: string, variant: string): Promise<string[]> {
  const t = await loadTopic(id);
  return LEVELS.flatMap((level) =>
    Array.from({ length: 60 }, (_, i) => t.generate(createRng(i + 1), { level, variant })).flatMap((p) =>
      p.solution.flatMap((s) => (s.ask ? [s.ask.prompt] : [])),
    ),
  );
}

/** [tema, variante, cuál pregunta es, lo que debe traer escrito] */
type Case = [string, string, RegExp, RegExp];
const PQ = /\$u = .*\$v|\$v = |\$u = /;

const cases: Case[] = [
  ['conteo-probabilidad/binomial', 'planteamiento', /q = 1 - p/, /«éxito» a que \w/],
  ['derivacion-avanzada/exponenciales-base-a', 'en-un-punto', /¿Cuánto vale \$g\(|argumento del logaritmo/, /x\^\{2\}/],
  ['derivacion-avanzada/logaritmicas', 'en-un-punto', /\$g'\(x\)\$/, /\$g\(x\) = /],
  ['derivacion-avanzada/logaritmicas', 'en-un-punto', /¿cuánto vale \$g\(|¿Cuánto vale \$g\(/, /\$g\(x\) = /],
  ['derivacion-avanzada/hiperbolicas', 'derivar', /\$[uv]'\$/, PQ],
  ['derivadas-parciales/funciones-varias-variables', 'evaluar', /primer término/, /\(x, y\) = \(-?\d+, -?\d+\)/],
  ['derivadas-parciales/regla-cadena', 'una-variable', /partial z\}\{\\partial x\}/, /\(x, y\) = \(/],
  ['derivadas-parciales/regla-cadena', 'dos-variables', /partial z\}\{\\partial x\}/, /\(x, y\) = \(/],
  ['derivadas-parciales/plano-tangente', 'plano', /\$f\(/, /valor de \$z\$/],
  ['desigualdades/racionales', 'comparar', /Ax \+ B/, /denominador \$/],
  ['edo-segundo-orden/no-homogeneas', 'coeficientes-indeterminados', /a k\^\{2\}|a\\omega|2ak|\$2a\$/, /\$a = -?\d/],
  ['edo-segundo-orden/no-homogeneas', 'solucion-general', /a k\^\{2\}|a\\omega|2ak|\$2a\$/, /\$a = -?\d/],
  ['edo-segundo-orden/no-homogeneas', 'variacion-parametros', /W/, /wronskiano \$W = y_/],
  ['edo-segundo-orden/no-homogeneas', 'variacion-parametros', /u_\{[12]\}'/, /y_\{p\} = u_\{1\}y_\{1\}/],
  ['edo-segundo-orden/vibraciones', 'circuito', /q_\{p\}/, /solución particular/],
  ['edo-segundo-orden/vibraciones', 'circuito', /el discriminante/, /ecuación característica/],
  ['funciones-racionales/asintotas-oblicuas', 'clasificar', /n - m/, /grado del numerador/],
  ['integrales-multiples/aplicaciones-dobles', 'valor-promedio', /área de \$D\$/, /se promedia/],
  ['integrales-multiples/area-superficie', 'integrando', /f_[xy]/, /z = f\(x, y\)/],
  ['mas-aplicaciones-integral/longitud-arco', 'catenaria', /\$f'\(x\)\$/, /curva/],
  ['mas-aplicaciones-integral/longitud-arco', 'plantear', /\$f'\(x\)\$/, /curva/],
  ['mas-aplicaciones-integral/longitud-arco', 'potencia-32', /\$f'\(x\)\$\?|\$f'\(x\)\$,/, /curva/],
  ['mas-aplicaciones-integral/longitud-arco', 'reciproca', /\$f'\(x\)\$/, /curva/],
  ['mas-aplicaciones-integral/presion-hidrostatica', 'placa-lineal', /¿.*w\(h\)\$.*función/, /profundidad/],
  ['polares-parametricas/de-moivre', 'potencia', /módulo \$\\rho\$|argumento \$\\theta\$/, /\$z = /],
  ['polares-parametricas/de-moivre', 'potencia-polar', /módulo \$\\rho\$|argumento \$\\theta\$/, /\$z = /],
  ['polares-parametricas/de-moivre', 'raices', /módulo \$\\rho\$|argumento \$\\theta\$/, /\$z = /],
  ['polares-parametricas/forma-polar-complejos', 'a-polar', /\\alpha/, /ángulo de referencia/],
  ['polares-parametricas/ecuaciones-polares', 'circulo-centro-radio', /lado derecho/, /\(x - h\)\^\{2\}/],
  ['polares-parametricas/graficas-polares', 'alcance', /\$a \+ b\$/, /r = a \\pm b/],
  ['polares-parametricas/parametrizar', 'proyectil', /v_x/, /velocidad inicial/],
  ['reglas-derivacion/cadena-combinada', 'fraccion-potencia', /A'B - AB'/, /\$A = .*\$B = /],
  ['reglas-derivacion/orden-superior', 'aceleracion', /v\(t\)/, /velocidad/],
  ['reglas-derivacion/tangentes-reglas', 'horizontal', /¿Cuánto vale \$f'\(x\)\$/, /curva/],
  ['reglas-derivacion/tangentes-reglas', 'normal', /¿Cuánto vale \$f'\(x\)\$|¿Cuánto vale \$f\(/, /curva/],
  ['reglas-derivacion/tangentes-reglas', 'paralela', /¿Cuánto vale \$f'\(x\)\$/, /curva/],
  ['reglas-derivacion/tangentes-reglas', 'tangente', /¿Cuánto vale \$f'\(x\)\$|¿Cuánto vale \$f\(/, /curva/],
  ['transformaciones/descomposicion', 'externa', /en términos de \$u\$/, /Si \$u = .*x/],
  ['trig-funciones/composicion-inversas', 'cuando-cancela', /para \$\\theta = /, /^¿Cuánto vale \$\\arc/],
  ['trig-triangulos/arco-sector', 'longitud-arco', /coeficiente de \$\\pi\$/, /longitud del arco/],
  ['trig-triangulos/arco-sector', 'rapidez', /radianes por minuto(?! gira)/, /rev\/min/],
  ['vectores/aplicaciones-2d', 'velocidad-direccion', /componente de \$\\vec\{u\}\$/, /la velocidad respecto/],
  ['vectores/aplicaciones-2d', 'velocidad-resultante', /a\^\{2\} \+ b\^\{2\}/, /\\vec\{r\} = \\langle/],
  ['vectores/aplicaciones-2d', 'equilibrio', /a\^\{2\} \+ b\^\{2\}/, /= \\langle a, b \\rangle/],
  ['vectores/vectores-2d', 'magnitud', /a\^\{2\} \+ b\^\{2\}/, /= \\langle a, b \\rangle/],
  ['vectores/vectores-2d', 'magnitud', /componente de \$\\vec\{w\}\$/, /Si \$\\vec\{w\} = /],
  ['vectores/direccion-unitarios', 'angulo-direccion', /\\alpha/, /ángulo de referencia/],
  ['vectores/direccion-unitarios', 'vector-unitario', /\\hat\{u\}/, /vector unitario/],
  ['vectores/planos', 'tres-puntos', /n_1/, /\\overrightarrow\{PQ\} \\times \\overrightarrow\{PR\}/],
  ['vectores/rectas-espacio', 'leer-recta', /¿Cuánto vale \$t\$\?|produce el punto/, /punto \$Q\$/],
];

describe('cierre 2.2 C: la pregunta trae el dato', () => {
  it.each(cases)('%s (%s) %s', async (id, variant, which, needed) => {
    const target = (await prompts(id, variant)).filter((a) => which.test(a));
    expect(target.length).toBeGreaterThan(0);
    for (const a of target) expect(a).toMatch(needed);
  });

  it('movimiento armónico: cuando no se ha visto $B$, la pregunta trae el modelo', async () => {
    const t = await loadTopic('trig-funciones/movimiento-armonico');
    let seen = 0;
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 60; seed++) {
        const asks = t.generate(createRng(seed), { level, variant: 'escribir-modelo' }).solution.flatMap((s) => (s.ask ? [s.ask.prompt] : []));
        if (!asks.some((a) => a.includes('amplitud $A$'))) continue;
        seen++;
        expect(asks.find((a) => a.includes('$B$'))).toContain(String.raw`\pm A\cos(Bt)`);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('cierre 2.2 · contenido C: sustituciones polares', () => {
  it('pregunta por la expresión, sin la lectura de «por qué razón»', async () => {
    const topic = await loadTopic('polares-parametricas/ecuaciones-polares');
    let seen = 0;
    for (const variant of topic.variants ?? []) {
      for (const level of [1, 2, 3] as const) {
        for (let seed = 1; seed <= 20; seed++) {
          for (const s of topic.generate(createRng(seed * 7 + level), { level, variant }).solution) {
            const prompt = s.ask?.prompt;
            if (!prompt || !prompt.includes('se sustituye')) continue;
            seen++;
            expect(prompt).toMatch(/^¿Por qué expresión se sustituye /);
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
