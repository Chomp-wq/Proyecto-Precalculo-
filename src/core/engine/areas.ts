/** Unidad → área: la escala en la que se mide por separado qué le sirve a cada persona. */
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import type { Area } from './types';

export const AREA_TITLES: Record<Area, string> = {
  numeros: 'Números',
  algebra: 'Álgebra',
  funciones: 'Funciones',
  trigonometria: 'Trigonometría',
  geometria: 'Geometría y vectores',
  discreta: 'Sucesiones y conteo',
  calculo: 'Cálculo',
};

export const AREAS = Object.keys(AREA_TITLES) as Area[];

const UNITS_BY_AREA: Record<Area, string> = {
  numeros: 'reales exponentes complejos',
  algebra: 'polinomios racionales-alg ecuaciones desigualdades sistemas matrices',
  funciones: 'funciones transformaciones polinomiales funciones-racionales exponenciales',
  trigonometria: 'trig-triangulos trig-funciones trig-analitica',
  geometria: 'plano polares-parametricas vectores conicas espacio',
  discreta: 'sucesiones conteo-probabilidad',
  calculo:
    'limites continuidad derivada reglas-derivacion derivacion-avanzada aplicaciones-derivada analisis-funciones optimizacion ' +
    'integral-definida aplicaciones-integral tecnicas-integracion mas-aplicaciones-integral parametricas-polares-calculo ' +
    'ecuaciones-diferenciales series series-potencias edo-segundo-orden funciones-vectoriales derivadas-parciales ' +
    'gradiente-extremos integrales-multiples calculo-vectorial',
};

export const AREA_OF_UNIT: ReadonlyMap<string, Area> = new Map(
  AREAS.flatMap((a) => UNITS_BY_AREA[a].split(' ').map((u): [string, Area] => [u, a])),
);

export const areaOfUnit = (unit: string): Area => AREA_OF_UNIT.get(unit) ?? 'algebra';
export const areaOfTopic = (id: string): Area => areaOfUnit(TOPIC_BY_ID.get(id)?.unit ?? '');
