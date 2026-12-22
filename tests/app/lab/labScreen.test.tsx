// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { LabScreen } from '@/app/lab/LabScreen';
import { toLocal } from '@/app/lab/PlotView';
import { EXAMPLES, MAX_SAVED, SAVED_KEY, bindFn, fmtPi, limitInfo, limitVerdict, parseLimitPoint, readSaved, snapSlider, exactArea } from '@/app/lab/labModel';
import type { Engine } from '@/core/engine';
import { Providers, onboard, realEngine } from '../helpers';

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const verdict = (expr: string, at: string) => limitVerdict(limitInfo(bindFn(expr, ['x'], {})!, parseLimitPoint(at)!));

describe('límites', () => {
  it('acepta infinito escrito de varias formas', () => {
    for (const t of ['inf', '∞', '+inf']) expect(parseLimitPoint(t)).toBe(Infinity);
    for (const t of ['-inf', '-∞', '−∞']) expect(parseLimitPoint(t)).toBe(-Infinity);
    expect(parseLimitPoint('2pi')).toBeCloseTo(2 * Math.PI);
    expect(parseLimitPoint('hola+')).toBeNull();
  });
  it('en el infinito, con tabla 10, 100, 1000…', () => {
    const i = limitInfo(bindFn('(2x+1)/(x-3)', ['x'], {})!, Infinity);
    expect(i.right.map((r) => r.x).slice(0, 3)).toEqual([10, 100, 1000]);
    expect(limitInfo(bindFn('x', ['x'], {})!, -Infinity).right[0]!.x).toBe(-10);
    expect(verdict('(2x+1)/(x-3)', 'inf')).toBe('El límite es 2.');
    expect(verdict('1/x', '-inf')).toBe('El límite es 0.');
    expect(verdict('e^x', 'inf')).toBe('El límite es ∞.');
    expect(verdict('sin(x)', 'inf')).toMatch(/^No existe/);
    expect(verdict('ln(x)', '-inf')).toMatch(/no está definida para valores muy negativos/);
  });
  it('dice que no está definida por un lado, sin «se acerca a no existe»', () => {
    expect(verdict('ln(x)', '0')).toBe('La función no está definida por la izquierda; por la derecha tiende a −∞.');
    expect(verdict('sqrt(x)', '0')).toBe('La función no está definida por la izquierda; por la derecha tiende a 0.');
    expect(verdict('sqrt(-x)', '0')).toBe('La función no está definida por la derecha; por la izquierda tiende a 0.');
    expect(verdict('abs(x)/x', '0')).toBe('No existe: por la izquierda tiende a −1 y por la derecha tiende a 1.');
    expect(verdict('sqrt(x)', '-4')).toMatch(/no está definida cerca de ahí/);
    expect(verdict('sin(1/x)', '0')).not.toMatch(/a no existe/);
  });
});

describe('deslizadores y ejemplos', () => {
  it('permiten caer justo en π y sus múltiplos', () => {
    expect(snapSlider(6.3, 0.05)).toBe(2 * Math.PI);
    expect(snapSlider(3.15, 0.05)).toBe(Math.PI);
    expect(snapSlider(3, 0.05)).toBe(3);
    expect(snapSlider(0, 0.05)).toBe(0);
    expect(fmtPi(2 * Math.PI)).toBe('2π');
    expect(fmtPi(-Math.PI / 2)).toBe('−π/2');
    expect(fmtPi(1.5)).toBe('1.5');
  });
  it('el ejemplo del área de sen x sombrea de 0 a 2π y da 0', () => {
    const st = EXAMPLES.find((e) => e.id === 'area-sen')!.make();
    expect(st.tools.b).toBeCloseTo(2 * Math.PI, 12);
    expect(exactArea(Math.sin, st.tools.a, st.tools.b)).toBeCloseTo(0, 8);
  });
});

describe('toques con letra grande (zoom)', () => {
  it('pasa las medidas de pantalla a las del dibujo', () => {
    // Zoom 1.3: el dibujo mide 300 × 200 y en pantalla 390 × 260.
    const p = toLocal({ clientX: 10 + 390 * 0.75, clientY: 20 + 260 * 0.25 }, { left: 10, top: 20, width: 390, height: 260 }, 300, 200);
    expect(p.x).toBeCloseTo(225);
    expect(p.y).toBeCloseTo(50);
  });
});

describe('gráficas guardadas y «Deshacer»', () => {
  const mount = (engine: Engine) =>
    render(
      <Providers engine={engine} at="/laboratorio">
        <LabScreen />
      </Providers>,
    );
  const ready = async () => {
    const engine = await realEngine();
    onboard(engine);
    engine.skipPlacement();
    return engine;
  };
  const names = (engine: Engine) => readSaved(engine.getSetting(SAVED_KEY)).map((g) => g.name);
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const fnText = () => screen.getByLabelText('y de la función 1').textContent;

  it('guardar, renombrar y borrar', async () => {
    const engine = await ready();
    mount(engine);
    click('Guardar esta gráfica');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: 'Mi parábola' } });
    click('Guardar');
    expect(names(engine)).toEqual(['Mi parábola']);
    click('Cambiar el nombre de Mi parábola');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), { target: { value: 'Otra' } });
    click('Guardar');
    expect(names(engine)).toEqual(['Otra']);
    click('Borrar Otra');
    click('Borrar');
    expect(names(engine)).toEqual([]);
  });

  it(`no guarda más de ${MAX_SAVED} y descarta basura`, async () => {
    const engine = await ready();
    const state = EXAMPLES[0]!.make();
    engine.setSetting(SAVED_KEY, [null, { name: '' }, ...Array.from({ length: 30 }, (_, i) => ({ name: `g${i}`, state }))]);
    expect(names(engine)).toHaveLength(MAX_SAVED);
    mount(engine);
    expect((screen.getByRole('button', { name: 'Guardar esta gráfica' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('después de cargar un ejemplo o limpiar se puede deshacer', async () => {
    const engine = await ready();
    mount(engine);
    const before = fnText();
    click(/^Área de sen x/);
    expect(fnText()).not.toBe(before);
    click('Deshacer');
    expect(fnText()).toBe(before);
    click('Limpiar');
    expect(screen.queryByRole('button', { name: 'Limpiar' })).toBeNull();
    click('Deshacer');
    expect(fnText()).toBe(before);
    expect(within(document.body).queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });
});
