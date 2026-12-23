// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MathField, MathInputProvider, MathKeyboardDock } from '@/content-ui/input';
import { applyA11y, defaultA11y, scrollMotion } from '@/ui/a11y';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Harness({ disabled }: { disabled?: boolean }) {
  const [v, setV] = useState('');
  return (
    <MathInputProvider>
      <MathField value={v} onChange={setV} ariaLabel="campo" disabled={disabled} />
      <output data-testid="val">{v}</output>
      <p>texto de la pantalla</p>
      <MathKeyboardDock />
    </MathInputProvider>
  );
}

const field = () => screen.getByRole('textbox', { name: 'campo' });
const keyboard = () => screen.queryByRole('group', { name: 'Teclado matemático' });
const focus = () => act(() => field().focus());
const run = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const key = (name: string) => fireEvent.pointerDown(screen.getByRole('button', { name }));

describe('el teclado no estorba al tocar', () => {
  it('no se desmonta entre mousedown y click', () => {
    render(<Harness />);
    focus();
    const outside = screen.getByText('texto de la pantalla');
    fireEvent.mouseDown(outside, { button: 0 });
    act(() => field().blur());
    expect(keyboard()).not.toBeNull();
    fireEvent.mouseUp(outside);
    fireEvent.click(outside);
    expect(keyboard()).not.toBeNull();
    run(0);
    expect(keyboard()).toBeNull();
  });

  it('sin pulsación en curso (Tab), se cierra enseguida', () => {
    render(<Harness />);
    focus();
    act(() => field().blur());
    expect(keyboard()).toBeNull();
  });

  it('un bloqueo momentáneo (al enviar) no cierra el teclado; el definitivo sí', () => {
    const { rerender } = render(<Harness />);
    focus();
    rerender(<Harness disabled />);
    run(50);
    rerender(<Harness />);
    run(500);
    expect(document.activeElement).toBe(field());
    expect(keyboard()).not.toBeNull();
    rerender(<Harness disabled />);
    run(500);
    expect(keyboard()).toBeNull();
  });

  it('«Deshacer» no junta dígitos escritos en lugares distintos', () => {
    render(<Harness />);
    focus();
    for (const k of ['1', '2', 'más', '3']) key(k);
    for (const k of ['Mover cursor a la izquierda', 'Mover cursor a la izquierda']) {
      key(k);
      fireEvent.pointerUp(screen.getByRole('button', { name: k }));
    }
    key('5');
    expect(screen.getByTestId('val').textContent).toBe('125+3');
    key('Deshacer');
    expect(screen.getByTestId('val').textContent).toBe('12+3');
  });
});

describe('desplazamientos desde código', () => {
  it('con «Reducir animaciones» saltan directo', () => {
    applyA11y({ ...defaultA11y(), reduceMotion: true }, false);
    expect(scrollMotion()).toBe('auto');
    applyA11y({ ...defaultA11y(), reduceMotion: false }, false);
    expect(scrollMotion()).toBe('smooth');
  });
});
