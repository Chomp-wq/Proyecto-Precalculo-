import { describe, expect, it } from 'vitest';
import { capitalize, NAMES, NAMES_F, NAMES_M, plural } from '../../../src/core/gen';

describe('texto', () => {
  it('NAMES: 40 nombres distintos, mitad y mitad', () => {
    expect(NAMES).toHaveLength(40);
    expect(new Set(NAMES).size).toBe(40);
    expect(NAMES_F).toHaveLength(20);
    expect(NAMES_M).toHaveLength(20);
    NAMES.forEach((n) => expect(n).toMatch(/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/));
  });

  it('plural', () => {
    expect(plural(3, 'manzana', 'manzanas')).toBe('3 manzanas');
    expect(plural(1, 'manzana', 'manzanas')).toBe('1 manzana');
    expect(plural(0, 'manzana', 'manzanas')).toBe('0 manzanas');
    expect(plural(-1, 'grado', 'grados')).toBe('-1 grado');
    expect(plural(2.5, 'hora')).toBe('2.5 horas');
    expect(plural(2, 'metro')).toBe('2 metros');
    expect(plural(2, 'papel')).toBe('2 papeles');
    expect(plural(1, 'papel')).toBe('1 papel');
  });

  it('capitalize', () => {
    expect(capitalize('el tren')).toBe('El tren');
    expect(capitalize('')).toBe('');
    expect(capitalize('Ya')).toBe('Ya');
    expect(capitalize('ñandú')).toBe('Ñandú');
  });
});
