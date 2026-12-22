// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MathField, MathInputProvider, MathKeyboardDock, unitsOf, type MathFieldProps } from '@/content-ui/input';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Harness(props: Partial<MathFieldProps> & { init?: string; second?: boolean; onSecondEnter?: () => void; onValue?: (v: string) => void }) {
  const { init = '', second, onSecondEnter, onValue, ...rest } = props;
  const [v, setV] = useState(init);
  const [w, setW] = useState('');
  return (
    <MathInputProvider>
      <MathField value={v} onChange={(x) => { setV(x); onValue?.(x); }} ariaLabel="campo" {...rest} />
      {second && <MathField value={w} onChange={setW} ariaLabel="otro" onEnter={onSecondEnter} />}
      <output data-testid="val">{v}</output>
      <output data-testid="val2">{w}</output>
      <MathKeyboardDock />
    </MathInputProvider>
  );
}

const field = (name = 'campo') => screen.getByRole('textbox', { name });
const focus = (name?: string) => act(() => field(name).focus());
const val = () => screen.getByTestId('val').textContent;
const key = (name: string | RegExp) => fireEvent.pointerDown(screen.getByRole('button', { name }));
const type = (...names: string[]) => names.forEach((n) => key(n));
const tab = (name: string) => fireEvent.pointerDown(screen.getByRole('tab', { name }));

describe('MathField como control propio', () => {
  it('es un div enfocable, sin teclado del sistema', () => {
    render(<Harness />);
    const el = field();
    expect(el.tagName).toBe('DIV');
    expect(el.getAttribute('inputmode')).toBe('none');
    expect(el.tabIndex).toBe(0);
    expect(document.querySelector('input, textarea')).toBeNull();
  });
  it('bloquea pegar, cortar, copiar, soltar y menú contextual', () => {
    render(<Harness init="12" />);
    for (const ev of [fireEvent.paste, fireEvent.cut, fireEvent.copy, fireEvent.drop, fireEvent.contextMenu]) {
      // fireEvent devuelve false cuando alguien llamó preventDefault
      expect(ev(field())).toBe(false);
    }
    expect(val()).toBe('12');
  });
  it('Ctrl+V no escribe nada', () => {
    render(<Harness />);
    focus();
    expect(fireEvent.keyDown(field(), { key: 'v', ctrlKey: true })).toBe(false);
    expect(val()).toBe('');
  });
});

describe('teclado físico', () => {
  it('escribe, filtra y edita', () => {
    render(<Harness />);
    focus();
    const press = (k: string) => fireEvent.keyDown(field(), { key: k });
    for (const k of ['3', 'x', '^', '2', '@', '#', ' ', 'Shift']) press(k);
    expect(val()).toBe('3x^2');
    press('ArrowLeft');
    press('ArrowLeft');
    press('Backspace');
    expect(val()).toBe('3^2');
    press('Delete');
    expect(val()).toBe('32');
    press('Home');
    press('1');
    expect(val()).toBe('132');
    press('End');
    press('Backspace');
    expect(val()).toBe('13');
  });
  it('letras seguidas forman una unidad que se borra de una vez', () => {
    render(<Harness />);
    focus();
    for (const k of 'sqrt(') fireEvent.keyDown(field(), { key: k });
    expect(val()).toBe('sqrt(');
    fireEvent.keyDown(field(), { key: 'Backspace' });
    expect(val()).toBe('');
  });
  it('Enter llama a onEnter', () => {
    const onEnter = vi.fn();
    render(<Harness onEnter={onEnter} />);
    focus();
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
  it('= solo en modo ecuación', () => {
    const { unmount } = render(<Harness />);
    focus();
    fireEvent.keyDown(field(), { key: '=' });
    expect(val()).toBe('');
    unmount();
    render(<Harness mode="equation" />);
    focus();
    fireEvent.keyDown(field(), { key: 'y' });
    fireEvent.keyDown(field(), { key: '=' });
    expect(val()).toBe('y=');
  });
  it('no hace nada si está deshabilitado', () => {
    render(<Harness disabled init="5" />);
    fireEvent.keyDown(field(), { key: '1' });
    expect(val()).toBe('5');
    expect(field().getAttribute('aria-disabled')).toBe('true');
  });
  it('tocar entre caracteres coloca el cursor', () => {
    render(<Harness init="123" />);
    focus();
    const spans = Array.from(field().querySelectorAll<HTMLElement>('[data-s]'));
    spans.forEach((sp, i) => {
      sp.getBoundingClientRect = () => ({ left: i * 20, width: 20, right: i * 20 + 20, top: 0, bottom: 20, height: 20, x: i * 20, y: 0, toJSON() {} }) as DOMRect;
    });
    fireEvent.click(field(), { clientX: 25 }); // en la 2.ª mitad del primer carácter → antes del 2
    fireEvent.keyDown(field(), { key: '9' });
    expect(val()).toBe('1923');
  });
});

describe('teclado en pantalla', () => {
  it('aparece solo con un campo activo y se oculta al salir', () => {
    render(<Harness />);
    expect(screen.queryByRole('group', { name: 'Teclado matemático' })).toBeNull();
    focus();
    expect(screen.getByRole('group', { name: 'Teclado matemático' })).toBeTruthy();
    act(() => field().blur());
    expect(screen.queryByRole('group', { name: 'Teclado matemático' })).toBeNull();
  });
  it('escribe 3x^2/(x+1) con teclas y muestra la vista previa', () => {
    render(<Harness />);
    focus();
    type('3', 'variable x', 'al cuadrado', 'entre', 'abre paréntesis', 'variable x', 'más', '1', 'cierra paréntesis');
    expect(val()).toBe('3x^2/(x+1)');
    const pv = screen.getByTestId('math-preview');
    expect(pv.querySelector('.katex')).not.toBeNull();
    expect(pv.querySelector('.mfrac')).not.toBeNull();
  });
  it('las teclas no le quitan el foco al campo', () => {
    render(<Harness />);
    focus();
    const btn = screen.getByRole('button', { name: '7' });
    expect(fireEvent.pointerDown(btn)).toBe(false); // preventDefault
    expect(fireEvent.mouseDown(btn)).toBe(false);
    expect(document.activeElement).toBe(field());
  });
  it('la tecla de función inserta sin( y vuelve a la página 123', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    key('seno');
    expect(val()).toBe('sin()');
    expect(screen.getByRole('tab', { name: 'Números y operaciones' }).getAttribute('aria-selected')).toBe('true');
    type('variable x', 'cierra paréntesis');
    expect(val()).toBe('sin(x)');
    // la etiqueta dice «sen», nunca «sin»
    expect(field().textContent).toContain('sen(');
    expect(field().textContent).not.toContain('sin');
  });
  it('etiquetas en español', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    const labels = screen.getAllByRole('button').map((b) => b.textContent);
    expect(labels).toContain('sen');
    expect(labels).toContain('arcsen');
    expect(labels).not.toContain('sin');
    expect(labels).toContain('no existe');
  });
  it('«no existe» inserta dne y se muestra en español', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    key('no existe');
    expect(val()).toBe('dne');
    expect(field().textContent).toContain('no existe');
  });
  it('retroceso borra por unidades y el cursor se mueve con ← →', () => {
    render(<Harness />);
    focus();
    type('3', 'raíz cuadrada', '2', 'cierra paréntesis');
    expect(val()).toBe('3sqrt(2)');
    key('Mover cursor a la izquierda');
    key('Mover cursor a la izquierda');
    key('Mover cursor a la izquierda'); // antes de "sqrt("
    key('Borrar'); // borra el 3
    expect(val()).toBe('sqrt(2)');
    key('Mover cursor a la derecha');
    key('Borrar'); // borra "sqrt(" de una vez
    expect(val()).toBe('2)');
  });
  it('mantener pulsado ⌫ repite el borrado', () => {
    vi.useFakeTimers();
    render(<Harness init="12345" />);
    focus();
    const back = screen.getByRole('button', { name: 'Borrar' });
    fireEvent.pointerDown(back);
    expect(val()).toBe('1234');
    act(() => {
      vi.advanceTimersByTime(380 + 65 * 3 + 5);
    });
    expect(val()).toBe('1');
    fireEvent.pointerUp(back);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(val()).toBe('1');
  });
  it('intervalo abre la página de intervalos; unión, infinito y reales', () => {
    render(<Harness mode="interval" />);
    focus();
    expect(screen.getByRole('tab', { name: 'Intervalos y conjuntos' }).getAttribute('aria-selected')).toBe('true');
    type('abre paréntesis', 'menos infinito', 'coma', '2', 'cierra corchete', 'unión', 'abre paréntesis', '3', 'coma', 'infinito', 'cierra paréntesis');
    expect(val()).toBe('(-inf,2] U (3,inf)');
    expect(field().textContent).toContain('∪');
    expect(field().textContent).toContain('∞');
    // vista previa de intervalos
    expect(screen.getByTestId('math-preview').textContent).toContain('∪');
  });
  it('contexto: expresión en x destaca x; ecuación trae = y variables; complejo trae i', () => {
    const { unmount } = render(<Harness vars={['x']} />);
    focus();
    expect(screen.getByRole('button', { name: 'variable x' })).toBeTruthy();
    unmount();
    const r2 = render(<Harness mode="equation" vars={['x', 'y']} />);
    focus();
    expect(screen.getByRole('button', { name: 'igual' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'variable y' })).toBeTruthy();
    r2.unmount();
    render(<Harness mode="complex" />);
    focus();
    expect(screen.getByRole('button', { name: 'variable i' })).toBeTruthy();
  });
  it('página abc: mayúsculas con ⇧ (una sola vez) y = deshabilitado fuera de ecuaciones', () => {
    render(<Harness />);
    focus();
    tab('Letras');
    key('mayúsculas');
    key('letra a');
    key('letra b');
    expect(val()).toBe('Ab');
    expect((screen.getByRole('button', { name: 'igual' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('«Siguiente» recorre los campos y «Listo» envía en el último', () => {
    const onEnter = vi.fn();
    render(<Harness second onSecondEnter={onEnter} />);
    focus();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeTruthy();
    key('Siguiente');
    expect(document.activeElement).toBe(field('otro'));
    type('7');
    expect(screen.getByTestId('val2').textContent).toBe('7');
    expect(val()).toBe('');
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull();
    key('Listo');
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
  it('el botón de ocultar quita el foco', () => {
    render(<Harness />);
    focus();
    key('Ocultar teclado');
    expect(screen.queryByRole('group', { name: 'Teclado matemático' })).toBeNull();
    expect(document.activeElement).not.toBe(field());
  });
  it('las teclas responden también al clic de un lector de pantalla (detail 0)', () => {
    render(<Harness />);
    focus();
    fireEvent.click(screen.getByRole('button', { name: '8' }));
    expect(val()).toBe('8');
  });
});

describe('vista previa', () => {
  it('conserva la última válida atenuada y muestra el mensaje tras ~900 ms', () => {
    vi.useFakeTimers();
    render(<Harness init="3x" />);
    const pv = screen.getByTestId('math-preview');
    expect(pv.querySelector('.katex')).not.toBeNull();
    focus();
    fireEvent.keyDown(field(), { key: '^' }); // 3x^ → incompleto
    expect(pv.className).toMatch(/dim/);
    expect(pv.querySelector('.katex')).not.toBeNull(); // sigue la última vista válida
    expect(document.body.textContent).not.toMatch(/Falta un valor/);
    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(document.body.textContent).toMatch(/Falta un valor/);
    fireEvent.keyDown(field(), { key: '2' });
    expect(pv.className).not.toMatch(/dim/);
    expect(document.body.textContent).not.toMatch(/Falta un valor/);
  });
  it('1/2x se entiende como ½·x', () => {
    render(<Harness init="1/2x" />);
    const html = screen.getByTestId('math-preview').innerHTML;
    expect(html).toContain('mfrac');
    expect(screen.getByTestId('math-preview').textContent).toMatch(/12x/);
  });
});

describe('estado visual', () => {
  it('refleja el estado en el borde', () => {
    const { rerender } = render(<MathField value="1" onChange={() => {}} status="correct" />);
    expect(document.querySelector('[data-status="correct"]')).not.toBeNull();
    expect(screen.getByRole('img', { name: 'Correcto' })).toBeTruthy();
    rerender(<MathField value="1" onChange={() => {}} status="incorrect" />);
    expect(screen.getByRole('img', { name: 'Incorrecto' })).toBeTruthy();
    rerender(<MathField value="1" onChange={() => {}} status="almost" />);
    expect(screen.getByRole('img', { name: 'Casi' })).toBeTruthy();
  });
});

describe('teclado de cálculo', () => {
  const second = () => key('segunda página de funciones');
  it('sec, csc, cot, hiperbólicas y ∛ salen en la página de funciones (2 toques)', () => {
    render(<Harness />);
    focus();
    const cases: [string, string][] = [
      ['secante', 'sec()'], ['cosecante', 'csc()'], ['cotangente', 'cot()'],
      ['seno hiperbólico', 'sinh()'], ['coseno hiperbólico', 'cosh()'], ['tangente hiperbólica', 'tanh()'],
      ['raíz cúbica', 'cbrt()'], ['raíz enésima', 'root()'], ['logaritmo en base a', 'log_'], ['valor absoluto', 'abs()'],
    ];
    for (const [name, expected] of cases) {
      tab('Funciones');
      key(name);
      expect(val()).toBe(expected);
      key('Borrar');
      expect(val()).toBe('');
    }
  });
  it('«2ª» da las inversas restantes', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    second();
    key('arco secante');
    expect(val()).toBe('arcsec()');
  });
  it('constantes con subíndice en la página θ C', () => {
    render(<Harness />);
    focus();
    tab('Constantes y letras griegas');
    type('constante C uno', 'constante C dos', 'fi', 'ro', 'lambda');
    expect(val()).toBe('C_1C_2φρλ');
    expect(unitsOf(val()!).map((u) => u.text)).toEqual(['C_1', 'C_2', 'φ', 'ρ', 'λ']);
    key('Borrar');
    expect(val()).toBe('C_1C_2φρ');
    key('Mover cursor a la izquierda'); key('Mover cursor a la izquierda'); key('Mover cursor a la izquierda');
    key('Borrar');
    expect(val()).toBe('C_2φρ');
  });
  it('los paréntesis se emparejan, se saltan al cerrar y se borran juntos', () => {
    render(<Harness />);
    focus();
    type('abre paréntesis', '3');
    expect(val()).toBe('(3)');
    type('cierra paréntesis', 'más', '2');
    expect(val()).toBe('(3)+2');
    key('Borrar'); key('Borrar'); key('Borrar'); // 2, +, y el «)» de cierre
    expect(val()).toBe('(3');
  });
  it('borrar «sin(» vacío quita también su «)»', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    key('seno');
    key('Borrar');
    expect(val()).toBe('');
  });
  it('deshacer revierte por pasos', () => {
    render(<Harness />);
    focus();
    type('1', '2', 'más', '3');
    key('Deshacer');
    expect(val()).toBe('12+');
    key('Deshacer');
    expect(val()).toBe('12');
    key('Deshacer');
    expect(val()).toBe('');
    key('Deshacer');
    expect(val()).toBe('');
  });
  it('Ctrl+Z deshace con teclado físico', () => {
    render(<Harness />);
    focus();
    fireEvent.keyDown(field(), { key: 'x' });
    expect(val()).toBe('x');
    fireEvent.keyDown(field(), { key: 'z', ctrlKey: true });
    expect(val()).toBe('');
  });
  it('todas las teclas pedidas son alcanzables en ≤ 3 toques y las comunes en 2', () => {
    render(<Harness />);
    focus();
    tab('Funciones');
    for (const n of ['seno', 'coseno', 'tangente', 'secante', 'cosecante', 'cotangente', 'arco seno', 'arco coseno', 'arco tangente',
      'seno hiperbólico', 'coseno hiperbólico', 'tangente hiperbólica', 'logaritmo natural', 'logaritmo base 10',
      'logaritmo en base a', 'e elevado a', 'raíz cuadrada', 'raíz cúbica', 'raíz enésima', 'valor absoluto', 'factorial', 'infinito']) {
      expect(screen.queryByRole('button', { name: n }), n).not.toBeNull();
    }
    tab('Constantes y letras griegas');
    for (const n of ['constante C', 'constante C uno', 'constante C dos', 'theta', 'fi', 'ro', 'lambda']) {
      expect(screen.queryByRole('button', { name: n }), n).not.toBeNull();
    }
  });
});
