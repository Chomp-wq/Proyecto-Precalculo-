// @vitest-environment happy-dom
/* 2.2: tecla a/b, «¿Cómo lo escribo?», vista previa igual a la calificación y calculadora (m21, mat2). */
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MathField, MathInputProvider, MathKeyboardDock, previewOf, reduceEdit } from '@/content-ui/input';
import { calculate } from '@/content-ui/input/calc';
import { HELP_SECTIONS } from '@/content-ui/input/InputHelp';

afterEach(cleanup);

const frac = (text: string, cursor = text.length) => {
  const r = reduceEdit({ text, cursor }, { type: 'frac' });
  return `${r.text.slice(0, r.cursor)}|${r.text.slice(r.cursor)}`;
};

describe('tecla a/b', () => {
  it.each([
    ['', '(|)/()'],
    ['5', '5/(|)'],
    ['2x^2', '2x^2/(|)'],
    ['-x', '-x/(|)'],
    ['x+1', '(x+1)/(|)'],
    ['sqrt(x+1)', 'sqrt(x+1)/(|)'],
    ['(x+1)', '(x+1)/(|)'],
    ['1/2', '(1/2)/(|)'],
    ['sen x', '(sen x)/(|)'],
    ['y=x-3', 'y=(x-3)/(|)'],
    ['(-inf, 2x+1', '(-inf, (2x+1)/(|)'],
    ['2^(-1', '2^(-1/(|)'],
  ])('%s → %s', (input, out) => expect(frac(input)).toBe(out));

  it('dentro de un paréntesis toma solo lo de dentro', () => {
    expect(frac('sqrt(x+1)', 8)).toBe('sqrt((x+1)/(|))');
  });

  it('la tecla del teclado en pantalla arma la fracción', () => {
    function Host() {
      const [v, setV] = useState('x+1');
      return (
        <MathInputProvider>
          <MathField value={v} onChange={setV} ariaLabel="campo" />
          <output data-testid="val">{v}</output>
          <MathKeyboardDock />
        </MathInputProvider>
      );
    }
    render(<Host />);
    act(() => screen.getByRole('textbox', { name: 'campo' }).focus());
    fireEvent.pointerDown(screen.getByRole('button', { name: 'fracción' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: '2' }));
    expect(screen.getByTestId('val').textContent).toBe('(x+1)/(2)');
  });
});

describe('«¿Cómo lo escribo?»', () => {
  it('abre la hoja con ejemplos, sigue abierta sin el foco y se cierra', () => {
    render(
      <MathInputProvider>
        <MathField value="" onChange={() => {}} mode="interval" ariaLabel="campo" />
        <MathKeyboardDock />
      </MathInputProvider>,
    );
    act(() => screen.getByRole('textbox', { name: 'campo' }).focus());
    fireEvent.pointerDown(screen.getByRole('button', { name: '¿Cómo lo escribo?' }));
    const dialog = screen.getByRole('dialog', { name: '¿Cómo lo escribo?' });
    expect(dialog.querySelector('h3')!.textContent).toBe('Intervalos');
    expect(dialog.querySelectorAll('.katex').length).toBeGreaterThan(10);
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('todos los ejemplos se pueden leer', () => {
    for (const s of HELP_SECTIONS) for (const e of s.examples) expect([e, previewOf(e, s.mode).kind]).toEqual([e, 'ok']);
  });
});

describe('mat2: la vista previa entiende lo mismo que la calificación', () => {
  it.each([
    ['{-2,3}', 'set', String.raw`\left\{-2,\ 3\right\}`],
    ['vacio', 'set', String.raw`\varnothing`],
    ['∅', 'set', String.raw`\varnothing`],
    ['(1,2) u (3,4)', 'interval', String.raw`(1,\ 2) \cup (3,\ 4)`],
  ] as const)('%s', (text, mode, latex) => expect(previewOf(text, mode)).toEqual({ kind: 'ok', latex }));
});

describe('m21: calculadora', () => {
  const grad = (t: string) => calculate(t, { degrees: true, ans: null });
  const rad = (t: string) => calculate(t, { degrees: false, ans: null });
  it('los ángulos notables dan cero o no están definidos', () => {
    for (const t of ['cos(90)', 'sin(180)', 'tan(180)', 'cos(270)']) expect([t, grad(t)]).toEqual([t, { ok: true, value: expect.any(Number), text: '0' }]);
    expect(rad('cos(pi/2)')).toMatchObject({ ok: true, text: '0' });
    for (const t of ['tan(90)', 'sec(90)', 'csc(180)', 'cot(0)']) expect([t, grad(t).ok]).toEqual([t, false]);
    expect(rad('tan(pi/2)').ok).toBe(false);
    expect(grad('tan(45)')).toMatchObject({ text: '1' });
    // Un valor pequeño de verdad no se redondea.
    expect(rad('sin(10^(-13))')).toMatchObject({ ok: true, value: 1e-13 });
  });
  it('lee la notación científica que escribe', () => {
    const tiny = rad('10^(-12)');
    expect(tiny).toMatchObject({ ok: true, text: '1×10⁻¹²' });
    const again = rad(`${(tiny as { text: string }).text}*2`);
    expect(again).toMatchObject({ ok: true, value: 2e-12 });
    // La letra e sigue siendo el número e.
    expect(rad('2e+1')).toMatchObject({ ok: true, value: 2 * Math.E + 1 });
  });
});
