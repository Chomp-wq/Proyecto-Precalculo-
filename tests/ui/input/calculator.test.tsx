// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Calculator } from '@/content-ui/input';
import { calculate, toDegrees } from '@/content-ui/input/calc';
import { parse } from '@/core/math';

afterEach(cleanup);

describe('calculate', () => {
  it('evalúa expresiones', () => {
    expect(calculate('5*4+2', { degrees: false, ans: null })).toMatchObject({ ok: true, value: 22, text: '22' });
    expect(calculate('sqrt(2)^2', { degrees: false, ans: null })).toMatchObject({ ok: true, text: '2' });
  });
  it('radianes y grados', () => {
    const rad = calculate('sin(pi/6)', { degrees: false, ans: null });
    const deg = calculate('sin(30)', { degrees: true, ans: null });
    expect(rad).toMatchObject({ ok: true, text: '0.5' });
    expect(deg).toMatchObject({ ok: true, text: '0.5' });
    expect(calculate('arcsin(0.5)', { degrees: true, ans: null })).toMatchObject({ ok: true, text: '30' });
    expect(calculate('ln(e)', { degrees: true, ans: null })).toMatchObject({ ok: true, text: '1' });
    expect(toDegrees(parse('x'))).toEqual(parse('x'));
  });
  it('Ans', () => {
    expect(calculate('ans/2', { degrees: false, ans: 22 })).toMatchObject({ ok: true, value: 11 });
    expect(calculate('ans+1', { degrees: false, ans: null })).toMatchObject({ ok: false });
  });
  it('errores con mensaje', () => {
    const e = calculate('3+', { degrees: false, ans: null });
    expect(e.ok).toBe(false);
    expect(calculate('x+1', { degrees: false, ans: null })).toMatchObject({ ok: false });
    expect(calculate('1/0', { degrees: false, ans: null })).toMatchObject({ ok: false });
    expect(calculate('', { degrees: false, ans: null })).toMatchObject({ ok: false });
  });
});

function Host() {
  const [open, setOpen] = useState(true);
  return <Calculator open={open} onClose={() => setOpen(false)} />;
}
const key = (name: string) => fireEvent.pointerDown(screen.getByRole('button', { name }));

describe('Calculator', () => {
  it('muestra el resultado en vivo, guarda historial (máx. 5) y usa ANS', () => {
    render(<Host />);
    expect(screen.getByRole('dialog', { name: 'Calculadora' })).toBeTruthy();
    const field = screen.getByRole('textbox', { name: 'Operación' });
    act(() => field.focus());
    key('5'); key('por'); key('4'); key('más'); key('2');
    expect(document.querySelector('output')!.textContent).toBe('= 22');
    key('=');
    expect(field.textContent).not.toContain('5');
    expect(screen.getByRole('button', { name: /Reutilizar 5\*4\+2/ })).toBeTruthy();
    key('Última respuesta'); key('entre'); key('2');
    expect(document.querySelector('output')!.textContent).toBe('= 11');
    for (let i = 0; i < 6; i++) { key('Borrar'); }
    for (let i = 0; i < 6; i++) { key('1'); key('='); }
    expect(screen.getAllByRole('button', { name: /^Reutilizar/ })).toHaveLength(5);
  });
  it('conmutador RAD/GRAD cambia el cálculo trigonométrico', () => {
    render(<Host />);
    const field = screen.getByRole('textbox', { name: 'Operación' });
    act(() => field.focus());
    fireEvent.pointerDown(screen.getByRole('tab', { name: 'Funciones' }));
    key('seno'); key('3'); key('0'); key('cierra paréntesis');
    expect(document.querySelector('output')!.textContent).toBe('= -0.9880316241');
    fireEvent.click(screen.getByRole('radio', { name: 'GRAD' }));
    expect(document.querySelector('output')!.textContent).toBe('= 0.5');
  });
  it('error al calcular una expresión incompleta', () => {
    render(<Host />);
    act(() => screen.getByRole('textbox', { name: 'Operación' }).focus());
    key('3'); key('más');
    key('=');
    expect(document.querySelector('output')!.textContent).toMatch(/Falta/);
  });
});
