import { describe, expect, it } from 'vitest';
import {
  actionForKey, boundaries, charForKey, initialEdit, reduce, snapCursor, unitsOf, MAX_LENGTH,
  type EditAction, type EditState,
} from '@/content-ui/input/editor';

const run = (start: EditState, ...actions: EditAction[]): EditState => actions.reduce(reduce, start);
const ins = (text: string, caret?: number): EditAction => ({ type: 'insert', text, caret });
const at = (text: string, cursor: number): EditState => ({ text, cursor });
const texts = (t: string) => unitsOf(t).map((u) => u.text);

describe('unidades de edición', () => {
  it('agrupa funciones con su paréntesis', () => {
    expect(texts('sqrt(x)')).toEqual(['sqrt(', 'x', ')']);
    expect(texts('sin(2x)')).toEqual(['sin(', '2', 'x', ')']);
    expect(texts('arcsen(x)')).toEqual(['arcsen(', 'x', ')']);
    expect(texts('arcsin(x)')).toEqual(['arcsin(', 'x', ')']);
    expect(texts('abs(x)')).toEqual(['abs(', 'x', ')']);
    expect(texts('root(3,x)')).toEqual(['root(', '3', ',', 'x', ')']);
    expect(texts('ln(x)+log(x)')).toEqual(['ln(', 'x', ')', '+', 'log(', 'x', ')']);
  });
  it('pi, inf, dne y griegas son una unidad', () => {
    expect(texts('2pi')).toEqual(['2', 'pi']);
    expect(texts('-inf')).toEqual(['-', 'inf']);
    expect(texts('dne')).toEqual(['dne']);
    expect(texts('theta')).toEqual(['theta']);
    expect(texts('θ')).toEqual(['θ']);
    expect(texts('vacio')).toEqual(['vacio']);
  });
  it('log_ es una unidad y la base va aparte', () => {
    expect(texts('log_2(x)')).toEqual(['log_', '2', '(', 'x', ')']);
    expect(texts('log(x)')).toEqual(['log(', 'x', ')']);
  });
  it('la unión " U " es una unidad', () => {
    expect(texts('(1,2) U (3,4)')).toEqual(['(', '1', ',', '2', ')', ' U ', '(', '3', ',', '4', ')']);
  });
  it('las letras sueltas y las variables no se agrupan', () => {
    expect(texts('xyz')).toEqual(['x', 'y', 'z']);
    expect(texts('e^(2x)')).toEqual(['e', '^', '(', '2', 'x', ')']);
  });
  it('escribir letra por letra forma la misma unidad', () => {
    let st = initialEdit();
    for (const ch of 'sin(') st = reduce(st, ins(ch));
    expect(unitsOf(st.text)).toHaveLength(1);
    st = reduce(st, { type: 'backspace' });
    expect(st).toEqual({ text: '', cursor: 0 });
  });
  it('fronteras', () => {
    expect(boundaries('sqrt(2)')).toEqual([0, 5, 6, 7]);
    expect(boundaries('')).toEqual([0]);
  });
});

describe('inserción', () => {
  it('al final', () => {
    expect(run(initialEdit(), ins('3'), ins('x'))).toEqual(at('3x', 2));
  });
  it('en medio', () => {
    expect(run(at('13', 1), ins('2'))).toEqual(at('123', 2));
  });
  it('función deja el cursor dentro', () => {
    expect(run(initialEdit(), ins('sin('))).toEqual(at('sin(', 4));
    expect(run(initialEdit(), ins('sqrt('), ins('x'), ins(')'))).toEqual(at('sqrt(x)', 7));
  });
  it('caret personalizado dentro del texto insertado', () => {
    expect(run(initialEdit(), ins('()', 1))).toEqual(at('()', 1));
    expect(run(at('ab', 1), ins('[]', 1))).toEqual(at('a[]b', 2));
  });
  it('insertar una función en medio de un texto', () => {
    expect(run(at('2x', 1), ins('sqrt('))).toEqual(at('2sqrt(x', 6));
  });
  it('potencias y fracciones', () => {
    expect(run(initialEdit(), ins('x'), ins('^2'))).toEqual(at('x^2', 3));
    expect(run(initialEdit(), ins('1'), ins('/'), ins('2'))).toEqual(at('1/2', 3));
  });
  it('texto vacío no cambia nada', () => {
    expect(run(at('a', 1), ins(''))).toEqual(at('a', 1));
  });
  it('respeta el largo máximo', () => {
    const full = 'x'.repeat(MAX_LENGTH);
    expect(run(at(full, MAX_LENGTH), ins('y')).text).toBe(full);
  });
  it('insertar al lado de letras puede formar una unidad y el cursor queda fuera', () => {
    // "p" + "i" => unidad "pi"
    const st = run(initialEdit(), ins('p'), ins('i'));
    expect(st).toEqual(at('pi', 2));
    expect(unitsOf(st.text)).toHaveLength(1);
  });
});

describe('borrado', () => {
  it('retroceso borra un carácter', () => {
    expect(run(at('123', 3), { type: 'backspace' })).toEqual(at('12', 2));
    expect(run(at('123', 2), { type: 'backspace' })).toEqual(at('13', 1));
  });
  it('retroceso al inicio no hace nada', () => {
    expect(run(at('12', 0), { type: 'backspace' })).toEqual(at('12', 0));
    expect(run(initialEdit(), { type: 'backspace' })).toEqual(at('', 0));
  });
  it('retroceso borra funciones completas', () => {
    expect(run(at('sqrt(', 5), { type: 'backspace' })).toEqual(at('', 0));
    expect(run(at('2sin(', 5), { type: 'backspace' })).toEqual(at('2', 1));
    expect(run(at('arcsen(x)', 7), { type: 'backspace' })).toEqual(at('x)', 0));
    expect(run(at('arcsen(x)', 8), { type: 'backspace' })).toEqual(at('arcsen()', 7));
    expect(run(at('arcsen(x', 8), { type: 'backspace' }, { type: 'backspace' })).toEqual(at('', 0));
  });
  it('retroceso borra pi, inf y dne de una vez', () => {
    expect(run(at('3pi', 3), { type: 'backspace' })).toEqual(at('3', 1));
    expect(run(at('(-inf,2]', 5), { type: 'backspace' })).toEqual(at('(-,2]', 2));
    expect(run(at('dne', 3), { type: 'backspace' })).toEqual(at('', 0));
  });
  it('retroceso borra la unión de una vez', () => {
    expect(run(at('(1,2) U (3,4)', 8), { type: 'backspace' })).toEqual(at('(1,2)(3,4)', 5));
  });
  it('suprimir borra la unidad siguiente', () => {
    expect(run(at('1+2', 1), { type: 'delete' })).toEqual(at('12', 1));
    expect(run(at('sqrt(x)', 0), { type: 'delete' })).toEqual(at('x)', 0));
    expect(run(at('3pi', 1), { type: 'delete' })).toEqual(at('3', 1));
    expect(run(at('12', 2), { type: 'delete' })).toEqual(at('12', 2));
  });
  it('borra todo', () => {
    expect(run(at('1+2', 2), { type: 'clear' })).toEqual(at('', 0));
  });
  it('borrar puede reagrupar vecinos sin dejar el cursor dentro de una unidad', () => {
    const st = run(at('sxin(', 2), { type: 'backspace' }); // "s" + "in(" => "sin("
    expect(st.text).toBe('sin(');
    expect(boundaries(st.text)).toContain(st.cursor);
  });
});

describe('cursor', () => {
  it('izquierda y derecha por unidades', () => {
    const s0 = at('2sqrt(x)', 8);
    const s1 = run(s0, { type: 'left' });
    expect(s1.cursor).toBe(7);
    const s2 = run(s1, { type: 'left' }, { type: 'left' });
    expect(s2.cursor).toBe(1); // 8 → 7 (antes de ")") → 6 (antes de "x") → 1 (antes de "sqrt(")
    expect(run(at('2sqrt(x)', 1), { type: 'right' }).cursor).toBe(6);
  });
  it('salta sobre funciones en una sola pulsación', () => {
    expect(run(at('sin(x)', 0), { type: 'right' }).cursor).toBe(4);
    expect(run(at('sin(x)', 4), { type: 'left' }).cursor).toBe(0);
  });
  it('límites', () => {
    expect(run(at('ab', 0), { type: 'left' }).cursor).toBe(0);
    expect(run(at('ab', 2), { type: 'right' }).cursor).toBe(2);
  });
  it('inicio y fin', () => {
    expect(run(at('abc', 1), { type: 'end' }).cursor).toBe(3);
    expect(run(at('abc', 2), { type: 'home' }).cursor).toBe(0);
  });
  it('moveTo se ajusta a la frontera más cercana', () => {
    expect(run(at('sqrt(2)', 7), { type: 'moveTo', index: 2 }).cursor).toBe(0);
    expect(run(at('sqrt(2)', 7), { type: 'moveTo', index: 3 }).cursor).toBe(5);
    expect(run(at('sqrt(2)', 0), { type: 'moveTo', index: 99 }).cursor).toBe(7);
    expect(run(at('12', 0), { type: 'moveTo', index: -4 }).cursor).toBe(0);
  });
  it('un cursor dentro de una unidad avanza a su final al insertar', () => {
    const st = run(at('pi', 1), ins('x')); // cursor "dentro" de pi: se normaliza al final de la unidad
    expect(st).toEqual(at('pix', 3));
  });
  it('set reemplaza el texto', () => {
    expect(run(at('a', 1), { type: 'set', text: 'sqrt(2)' })).toEqual(at('sqrt(2)', 7));
    expect(run(at('a', 1), { type: 'set', text: 'sqrt(2)', cursor: 3 }).cursor).toBe(5);
    expect(snapCursor('sqrt(2)', 3)).toBe(5);
  });
});

describe('teclado físico', () => {
  it('admite los caracteres del motor', () => {
    for (const k of '0123456789abcXYZ+-*/^()[]{}|.,!_') expect(charForKey(k)).toBe(k);
    expect(charForKey('×')).toBe('*');
    expect(charForKey('÷')).toBe('/');
    expect(charForKey('−')).toBe('-');
    expect(charForKey('π')).toBe('pi');
    expect(charForKey('∞')).toBe('inf');
    expect(charForKey('√')).toBe('sqrt(');
  });
  it('filtra lo demás', () => {
    for (const k of ['@', '#', '$', '%', '&', ';', ':', '"', '?', '<', '>', ' ', '\\', '~']) expect(charForKey(k)).toBeNull();
    expect(charForKey('Shift')).toBeNull();
    expect(charForKey('Enter')).toBeNull();
  });
  it('= solo en ecuaciones y U en intervalos', () => {
    expect(charForKey('=')).toBeNull();
    expect(charForKey('=', 'equation')).toBe('=');
    expect(charForKey('U', 'interval')).toBe(' U ');
    expect(charForKey('U', 'expr')).toBe('U');
  });
  it('mapea teclas de edición', () => {
    expect(actionForKey('Backspace')).toEqual({ type: 'backspace' });
    expect(actionForKey('Delete')).toEqual({ type: 'delete' });
    expect(actionForKey('ArrowLeft')).toEqual({ type: 'left' });
    expect(actionForKey('ArrowRight')).toEqual({ type: 'right' });
    expect(actionForKey('Home')).toEqual({ type: 'home' });
    expect(actionForKey('End')).toEqual({ type: 'end' });
    expect(actionForKey('x')).toEqual({ type: 'insert', text: 'x' });
    expect(actionForKey('F5')).toBeNull();
  });
});

describe('secuencia completa', () => {
  it('escribe 3x^2/(x+1) con teclas y corrige en medio', () => {
    let st = initialEdit();
    for (const t of ['3', 'x', '^2', '/', '(', 'x', '+', '1', ')']) st = reduce(st, ins(t));
    expect(st.text).toBe('3x^2/(x+1)');
    // vuelve al "+" y cámbialo por "-"
    st = run(st, { type: 'left' }, { type: 'left' }, { type: 'backspace' }, ins('-'));
    expect(st.text).toBe('3x^2/(x-1)');
    expect(st.cursor).toBe(8);
  });
});
