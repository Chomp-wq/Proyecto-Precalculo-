/** Cierre de la 2.2, contenido A: cada pregunta por paso trae el dato que hace falta para contestarla. */
import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import type { Problem } from '@/core/types';

const LEVELS = [1, 2, 3] as const;

async function problems(id: string, variant: string, seeds = 40): Promise<Problem[]> {
  const t = await loadTopic(id);
  return LEVELS.flatMap((level) => Array.from({ length: seeds }, (_, i) => t.generate(createRng(i + 1), { level, variant })));
}
const asksOf = (p: Problem) => p.solution.flatMap((s) => (s.ask ? [s.ask] : []));

/** [tema, variante, cuál pregunta, qué debe traer]. */
const CASES: [string, string, RegExp, RegExp][] = [
  ['aplicaciones-integral/trabajo', 'cable', /fuerza/, /al empezar a subir, con todo el cable colgando/],
  ['aplicaciones-integral/trabajo', 'resorte', /x_2\^\{2\} - x_1\^\{2\}/, /x_1 = [\d.]+\$.*x_2 = [\d.]+\$/],
  ['aplicaciones-integral/volumen-arandelas', 'eje-x', /radio exterior \$R\(/, /distancia entre el eje \$x\$ y la curva más lejana/],
  ['aplicaciones-integral/volumen-arandelas', 'eje-desplazado', /radio exterior \$R\(/, /distancia entre la recta \$y = -?\d+\$ y la curva/],
  ['calculo-vectorial/linea-escalares', 'parabola', /\$u\$ en el límite superior/, /Si \$u = 1 \+ \d*x\^\{2\}\$.*\$x = /],
  ['complejos/ceros-complejos', 'cuartica', /primer factor/, /Con \$u = x\^2\$/],
  ['complejos/conjugados-polinomio', 'real-y-complejo', /término constante/, /Al desarrollar \$(x|\(x [+-] \d+\))\^\{2\} \+ \d+\$/],
  ['complejos/conjugados-polinomio', 'solo-complejo', /término constante/, /Al desarrollar \$.+\^\{2\} \+ \d+\$|cuyos ceros son \$.*i.*\$ y \$.+\$/],
  ['exponenciales/crecimiento-decaimiento', 'poblacion', /el exponente|k\\,t/, /exponente \$[\d.]+\\cdot \d+\$/],
  ['exponenciales/crecimiento-decaimiento', 'vida-media', /cuatro decimales\?|con cuatro decimales\./, /vidas medias|\\left\(/],
  ['exponenciales/crecimiento-decaimiento', 'newton', /T_0 - T_s/, /temperatura inicial menos la del ambiente/],
  ['exponenciales/funcion-exponencial', 'transformacion', /y = k/, /asíntota horizontal tiene la forma/],
  ['funciones-vectoriales/curvas-espacio', 'proyeccion', /del centro/, /proyección de la curva sobre el plano \$xy\$/],
  ['gradiente-extremos/extremos-locales', 'cubica-mixta', /vale \$D\$/, /en el punto crítico distinto del origen/],
  ['matrices/cramer', 'sistema-2x2', /vale \$D(\$| = )/, /determinante de la matriz de coeficientes/],
  ['matrices/cramer', 'sistema-3x3', /vale \$D(\$| = )/, /determinante de la matriz de coeficientes/],
  ['optimizacion/optimizacion-aplicada', 'ingreso-ganancia', /\$[IG]\([nq]\)\$/, /(el ingreso|la ganancia) \$[IG]\([nq]\)\$/],
  ['optimizacion/optimizacion-geometrica', 'bajo-parabola', /Desarrolla/, /área del rectángulo/],
  ['optimizacion/optimizacion-geometrica', 'caja-abierta', /Desarrolla/, /volumen de la caja/],
  ['optimizacion/optimizacion-geometrica', 'volumen-fijo', /\$S\([xr]\)\$/, /área de material/],
  ['polinomiales/ceros-racionales', 'ceros-con-radicales', /discriminante/, /4ac\$ de \$.*x\^\{2\}/],
  ['polinomiales/division-sintetica', 'dividir', /va a la izquierda/, /En la división sintética/],
  ['polinomiales/graficar-parabolas', 'estandar', /vale \$h\$/, /coordenada \$x\$ del vértice/],
  ['polinomiales/optimizacion-cuadratica', 'ingreso', /coeficiente/, /Al desarrollar el ingreso/],
  ['polinomiales/optimizacion-cuadratica', 'cerca', /coeficiente/, /\$A\(x\) = x\(\d+ - 2x\)\$/],
  ['polinomiales/optimizacion-cuadratica', 'beneficio', /coeficiente/, /\$U\(x\) = R\(x\) - C\(x\)\$/],
  ['series/alternantes', 'cota-error', /sustituir en \$b_n\$/, /Con \$b_n = \\frac/],
  ['series/monotonas-acotadas', 'cotas', /ad - bc|numerador/, /a_\{n\+1\} - a_n\$ con denominador \$.*n/],
  ['sucesiones/binomio', 'termino', /corresponde al/, /\\dbinom\{\d+\}\{k\}/],
  ['sucesiones/finanzas', 'intereses', /V_f/, /valor futuro/],
  ['sucesiones/series-geometricas', 'decimal-periodico', /razón común/, /que forma \$0\.\\overline\{\d+\}\$/],
  ['trig-analitica/ecuaciones-identidades', 'argumento-multiple', /Hasta qué valor/i, /\$\\theta = \d+x\$|\$\\theta = \\frac.*x/],
  ['trig-analitica/simplificar', 'fracciones', /vale \$q\$/, /Llama \$y = \\(sen|cos|tan) x\$/],
  ['trig-analitica/simplificar', 'pitagorica', /qué exponente/, /reescribir con identidades/],
];

describe('cierre 2.2 (contenido A): las preguntas por paso se entienden solas', () => {
  it.each(CASES)('%s · %s (%s)', async (id, variant, which, needs) => {
    const asks = (await problems(id, variant)).flatMap(asksOf).filter((a) => which.test(a.prompt));
    expect(asks.length).toBeGreaterThan(0);
    for (const a of asks) expect(a.prompt).toMatch(needs);
  });

  it('resorte: los estiramientos escritos dan la respuesta', async () => {
    for (const p of await problems('aplicaciones-integral/trabajo', 'resorte'))
      for (const a of asksOf(p).filter((x) => x.prompt.includes('x_2^{2} - x_1^{2}'))) {
        const m = /x_1 = ([\d.]+)\$.*x_2 = ([\d.]+)\$/.exec(a.prompt);
        expect(m, a.prompt).not.toBeNull();
        expect(a.answer.kind).toBe('number');
        if (a.answer.kind === 'number') expect(Number(a.answer.value)).toBeCloseTo(Number(m![2]) ** 2 - Number(m![1]) ** 2, 6);
      }
  });
});
