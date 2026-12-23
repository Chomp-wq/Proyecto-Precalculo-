import { describe, expect, it } from 'vitest';
import { searchTopics } from '@/app/map/search';
import { makeDoc, oneTypo, searchDocs, stem } from '@/app/map/textSearch';

/** Búsquedas como las escribe un estudiante → un tema que debe salir entre los primeros. */
const CASES: [string, string, number?][] = [
  ['operaciones fracciones', 'reales/fracciones'],
  ['fraciones', 'reales/fracciones'],
  ['quebrados', 'reales/fracciones'],
  ['derivadas implícitas', 'derivacion-avanzada/implicita'],
  ['derivacion implicita', 'derivacion-avanzada/implicita'],
  ['chicharronera', 'ecuaciones/formula-general'],
  ['fórmula cuadrática', 'ecuaciones/formula-general'],
  ['ecuación de segundo grado', 'ecuaciones/cuadraticas-factorizacion', 8],
  ['foil', 'polinomios/productos-notables', 3],
  ['regla de tres', 'ecuaciones/variacion', 3],
  ['sin', 'trig-funciones/grafica-seno-coseno', 8],
  ['ley de sin', 'trig-triangulos/ley-senos', 1],
  ['regla de la cadena', 'reglas-derivacion/cadena-general', 4],
  ['cadena', 'reglas-derivacion/cadena-potencias', 4],
  ['derivar un cociente', 'reglas-derivacion/cociente'],
  ['como factorizar trinomios', 'polinomios/trinomios-simples', 2],
  ['factorisar', 'polinomios/factor-comun', 8],
  ['factorizasion completa', 'polinomios/factorizacion-completa', 1],
  ['logaritmos', 'exponenciales/leyes-logaritmos', 5],
  ['logarirmos', 'exponenciales/leyes-logaritmos', 5],
  ['integrales por partes', 'tecnicas-integracion/por-partes', 2],
  ['integrar por partes', 'tecnicas-integracion/por-partes', 2],
  ['volumen de solidos discos', 'aplicaciones-integral/volumen-discos', 8],
  ['volumenes discos', 'aplicaciones-integral/volumen-discos', 1],
  ['raices', 'exponentes/raices', 4],
  ['raíz cuadrada', 'exponentes/raices', 3],
  ['matrices', 'matrices/producto', 9],
  ['inversa de una matris', 'matrices/inversa', 2],
  ['ruffini', 'polinomiales/division-sintetica', 1],
  ['division sintetica', 'polinomiales/division-sintetica', 1],
  ['lhopital', 'analisis-funciones/lhopital', 1],
  ["l'hôpital", 'analisis-funciones/lhopital', 1],
  ['soh cah toa', 'trig-triangulos/razones-trigonometricas', 1],
  ['asintota', 'funciones-racionales/asintotas-verticales', 4],
  ['limites al infinito', 'limites/al-infinito', 1],
  ['pendiente', 'plano/pendiente', 1],
  ['parabola', 'conicas/parabolas', 3],
  ['desigualdad con valor absoluto', 'desigualdades/valor-absoluto', 1],
  ['puntos de inflexion', 'analisis-funciones/concavidad', 2],
  ['maximos y minimos', 'polinomiales/optimizacion-cuadratica', 3],
  ['taylor', 'series-potencias/taylor-maclaurin', 2],
  ['multiplicadores de lagrange', 'gradiente-extremos/lagrange', 1],
  ['potencias', 'exponentes/leyes-exponentes', 12],
];

describe('buscador: búsquedas de estudiantes', () => {
  for (const [q, id, top = 3] of CASES) {
    it(`«${q}» encuentra ${id}`, () => {
      expect(searchTopics(q).slice(0, top).map((t) => t.id)).toContain(id);
    });
  }
  it('«binomio de newton» es el teorema del binomio', () => {
    expect(searchTopics('binomio de newton').slice(0, 3).map((t) => t.id)).toContain('sucesiones/binomio');
    expect(searchTopics('Binomio de Newton')[0]?.id).toBe('sucesiones/binomio');
  });

  it('lo que no existe no devuelve nada', () => {
    expect(searchTopics('zzzzqxw')).toEqual([]);
    expect(searchTopics('inecuaciones geologia')).toEqual([]);
  });
  it('el error de dedo solo vale en palabras de 5 letras o más', () => {
    expect(searchTopics('rcta')).toEqual([]);
  });
  it('raíces de palabra: plurales y terminaciones', () => {
    expect(stem('derivadas')).toBe(stem('derivacion'));
    expect(stem('implicitas')).toBe(stem('implicita'));
    expect(stem('matrices')).toBe(stem('matriz'));
  });
  it('un error: cambio, falta, sobra o letras volteadas', () => {
    for (const [a, b] of [['recta', 'rectx'], ['recta', 'recta'], ['recta', 'rcta'], ['recta', 'rectaa'], ['recta', 'retca']]) {
      expect(oneTypo(a!, b!), `${a} ${b}`).toBe(true);
    }
    expect(oneTypo('recta', 'resto')).toBe(false);
  });
  it('las expresiones se buscan tal cual', () => {
    const docs = [{ t: 'a', d: makeDoc([['Potencia', 1], ['x^2 dos', 0.3]]) }];
    expect(searchDocs(docs, (x) => x.d, 'x^2')).toHaveLength(1);
    expect(searchDocs(docs, (x) => x.d, 'x^3')).toHaveLength(0);
  });
});
