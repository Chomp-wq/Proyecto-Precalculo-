import { describe, expect, it } from 'vitest';
import { parseCourseSelection } from '@/config/courses';
import { renderModule, selectUnits } from '../../../build/contentPlugin';
import { UNITS } from '@/curriculum/curriculum';
import type { CourseId } from '@/core/types';

const unitCourse = new Map<string, CourseId>(UNITS.map((u) => [u.id, u.course]));
const dirs = [...UNITS.map((u) => u.id), 'huerfana'];

describe('selección de cursos', () => {
  const TODOS = ['precalculo', 'diferencial', 'integral', 'multivariable'];
  it('por omisión, los cuatro cursos', () => {
    expect(parseCourseSelection(undefined)).toEqual(TODOS);
    expect(parseCourseSelection('')).toEqual(TODOS);
    expect(parseCourseSelection('basura')).toEqual(TODOS);
  });
  it('se puede compilar un solo curso', () => {
    expect(parseCourseSelection('precalculo')).toEqual(['precalculo']);
  });
  it('all y listas, en el orden del currículo', () => {
    expect(parseCourseSelection('all')).toHaveLength(4);
    expect(parseCourseSelection('integral, precalculo')).toEqual(['precalculo', 'integral']);
  });
});

describe('unidades que entran al paquete', () => {
  it('solo precálculo: ninguna unidad de cálculo ni huérfana', () => {
    const got = selectUnits(dirs, ['precalculo'], unitCourse);
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((d) => unitCourse.get(d) === 'precalculo')).toBe(true);
    expect(got).toContain('plano');
    expect(got).not.toContain('reglas-derivacion');
  });
  it('con cálculo habilitado entran sus unidades', () => {
    expect(selectUnits(dirs, ['precalculo', 'diferencial'], unitCourse)).toContain('reglas-derivacion');
  });
  it('null (pruebas) incluye todo', () => {
    expect(selectUnits(dirs, null, unitCourse)).toEqual(dirs);
  });
  it('el módulo generado está ordenado y usa importaciones dinámicas', () => {
    const code = renderModule([['b/y', '/x/b/y.ts'], ['a/x', '/x/a/x.ts']]);
    expect(code.indexOf('"a/x"')).toBeLessThan(code.indexOf('"b/y"'));
    expect(code).toContain('import("/x/a/x.ts")');
  });
});
