// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ExploreView, FigureView, GraphView, NumberLineView, PlotInput, SpaceView, TableView } from '@/content-ui/figures';
import { buildGraph } from '@/content-ui/figures/graphScene';
import type { ExploreSpec, GraphSpec, PlotAnswer } from '@/core/types';

afterEach(cleanup);

const graph: GraphSpec = {
  type: 'graph', x: [-5, 5], y: [-5, 5], xLabel: 'x', yLabel: 'y',
  fns: [{ expr: 'x^2-2', label: 'f' }, { expr: 'tan(x)', color: 'rojo' }, { expr: '1/x', dashed: true }],
  parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 6.3] }],
  polar: [{ r: '1+cos(theta)', theta: [0, 6.3] }],
  implicit: [{ expr: 'x^2+y^2-4' }],
  contours: { expr: 'x^2+y^2', levels: [1, 4] },
  slopeField: { expr: 'x-y' },
  vectorField: { p: '-y', q: 'x' },
  points: [{ x: 1, y: 1, label: 'A' }, { x: 2, y: 'pi', open: true }],
  segments: [{ from: [0, 0], to: [3, 3], arrow: true, label: 'v' }],
  vlines: [{ at: 2, dashed: true }], hlines: [{ at: 1 }],
  areas: [{ expr: 'x', expr2: 'x^2', from: 0, to: 1 }],
  arcs: [{ cx: 0, cy: 0, r: 1, from: 0, to: 1, label: 'a' }],
  labels: [{ x: 1, y: -2, text: 'T' }],
  alt: 'Gráfica de prueba',
};

describe('GraphView', () => {
  it('dibuja con role=img y aria-label, y rótulos KaTeX', () => {
    const { container } = render(<GraphView spec={graph} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Gráfica de prueba');
    expect(container.querySelectorAll('path').length).toBeGreaterThan(10);
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(3);
  });
  it('una expresión inválida muestra el recuadro y advierte, sin lanzar', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<GraphView spec={{ type: 'graph', x: [-1, 1], y: [-1, 1], fns: [{ expr: 'x^^2((' }], alt: 'x' }} />);
    expect(screen.getByText('No se pudo dibujar la figura')).toBeTruthy();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
  it('ventana incoherente o variable desconocida también', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(<GraphView spec={{ type: 'graph', x: [2, 1], y: [-1, 1], alt: 'x' }} />);
    expect(screen.getByText('No se pudo dibujar la figura')).toBeTruthy();
    rerender(<GraphView spec={{ type: 'graph', x: [-1, 1], y: [-1, 1], fns: [{ expr: 'k*x' }], alt: 'x' }} />);
    expect(screen.getByText('No se pudo dibujar la figura')).toBeTruthy();
    warn.mockRestore();
  });
  it('los parámetros cambian la curva', () => {
    const spec: GraphSpec = { type: 'graph', x: [-3, 3], y: [-3, 3], fns: [{ expr: 'a*x' }], points: [{ x: 1, y: 'a' }], alt: 'p' };
    const a = buildGraph(spec, { a: 1 }, 360);
    const b = buildGraph(spec, { a: 2 }, 360);
    const d = (s: ReturnType<typeof buildGraph>) => s.shapes.filter((x) => x.t === 'path').map((x) => (x as { d: string }).d).join('');
    expect(d(a)).not.toBe(d(b));
  });
  it('equalAspect: misma escala y alto acotado a 1.15 × ancho', () => {
    const s = buildGraph({ type: 'graph', x: [-2, 2], y: [-10, 10], equalAspect: true, alt: 'x' }, undefined, 360);
    expect(s.sx).toBeCloseTo(s.sy, 6);
    expect(s.H).toBeLessThanOrEqual(Math.ceil(1.15 * 360) + 1);
    const c = buildGraph({ type: 'graph', x: [-2, 2], y: [-2, 2], equalAspect: true, alt: 'x' }, undefined, 360);
    expect(c.sx).toBeCloseTo(c.sy, 6);
  });
  it('rendimiento: una figura típica se construye en < 8 ms (mediana)', () => {
    const spec: GraphSpec = { type: 'graph', x: [-7, 7], y: [-4, 4], fns: [{ expr: 'a*sin(b*x)' }, { expr: 'sin(x)' }], hlines: [{ at: 'a' }], alt: 'p' };
    buildGraph(spec, { a: 1, b: 1 }, 360);
    const t: number[] = [];
    for (let i = 0; i < 30; i++) {
      const t0 = performance.now();
      buildGraph(spec, { a: 1 + i / 10, b: 1 }, 360);
      t.push(performance.now() - t0);
    }
    t.sort((x, y) => x - y);
    expect(t[15]).toBeLessThan(8);
  });
});

describe('otras figuras', () => {
  it('NumberLineView', () => {
    const { container } = render(
      <NumberLineView spec={{ type: 'numberline', range: [-5, 5], intervals: [{ from: '-inf', to: 1, toClosed: true }, { from: 2, to: 'inf' }], points: [{ x: 0, label: 'O' }], alt: 'recta' }} />,
    );
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toBe('recta');
    expect(container.querySelectorAll('circle').length).toBeGreaterThanOrEqual(3);
  });
  it('TableView', () => {
    const { container } = render(<TableView spec={{ type: 'table', headers: ['$x$', 'y'], rows: [['1', '2'], ['3', '4']], alt: 't' }} />);
    expect(container.querySelectorAll('th').length).toBe(2);
    expect(container.querySelectorAll('tbody tr').length).toBe(2);
  });
  it('SpaceView dibuja y se restablece', () => {
    const { container } = render(
      <SpaceView spec={{ type: 'space', x: [-1, 1], y: [-1, 1], z: [0, 2], surfaces: [{ expr: 'x^2+y^2' }], points: [{ at: [0, 0, 0], label: 'O' }], alt: 's' }} />,
    );
    const cv = container.querySelector('canvas')!;
    expect(cv.getAttribute('aria-label')).toBe('s');
    const btn = screen.getByRole('button', { name: 'Restablecer vista' }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fireEvent.pointerDown(cv, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(cv, { pointerId: 1, clientX: 60, clientY: 30 });
    fireEvent.pointerUp(cv, { pointerId: 1 });
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(btn.disabled).toBe(true);
  });
  it('FigureView despacha por tipo y contiene los errores', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container, rerender } = render(<FigureView figure={{ type: 'table', headers: ['a'], rows: [['b']], alt: 't' }} />);
    expect(container.querySelector('table')).toBeTruthy();
    rerender(<FigureView figure={{ type: 'bogus' } as never} />);
    expect(screen.getByText('No se pudo dibujar la figura')).toBeTruthy();
    warn.mockRestore();
  });
});

describe('ExploreView', () => {
  const spec: ExploreSpec = {
    params: [{ name: 'a', label: 'a', min: 0, max: 5, step: 0.5, value: 1 }],
    graph: { type: 'graph', x: [-3, 3], y: [-3, 3], fns: [{ expr: 'a*x' }], alt: 'e' },
    readouts: [{ label: 'Pendiente', expr: '2a', decimals: 1 }],
    prompt: 'Mueve **a**.',
  };
  it('deslizador, lectura en vivo y restablecer', async () => {
    const { container } = render(<ExploreView spec={spec} />);
    expect(screen.getByText('2.0')).toBeTruthy();
    const input = container.querySelector('input[type=range]')!;
    // El control trabaja con el índice del paso: el 6.º de 0.5 en 0.5 es a = 3.
    fireEvent.change(input, { target: { value: '6' } });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 60));
    });
    expect(screen.getByText('6.0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(screen.getByText('2.0')).toBeTruthy();
  });
});

describe('PlotInput', () => {
  const spec: PlotAnswer = { kind: 'plot', x: [-5, 5], y: [-5, 5], snap: 1, mode: 'curve', expr: 'x', count: 2, connect: 'line' };
  function Host({ disabled }: { disabled?: boolean }) {
    const [v, setV] = useState<[number, number][]>([]);
    return <PlotInput spec={spec} value={v} onChange={setV} disabled={disabled} />;
  }
  const mockRect = (svg: Element) => {
    (svg as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 360, height: 270, right: 360, bottom: 270, x: 0, y: 0, toJSON() {} }) as DOMRect;
  };
  const tapAt = (svg: Element, x: number, y: number) => {
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: x, clientY: y });
    fireEvent.pointerUp(svg, { pointerId: 1, clientX: x, clientY: y });
  };
  it('coloca, quita, traza la recta y borra todo', () => {
    const { container } = render(<Host />);
    const svg = container.querySelector('svg')!;
    mockRect(svg);
    // El origen cae cerca de (plot.l + w/2): se usa buildGraph para conocer los píxeles.
    const sc = buildGraph({ type: 'graph', x: [-5, 5], y: [-5, 5], alt: '' }, undefined, 360);
    tapAt(svg, sc.tx(1) + 2, sc.ty(2) - 2);
    expect(screen.getByRole('button', { name: /Quitar el punto \(1, 2\)/ })).toBeTruthy();
    tapAt(svg, sc.tx(-2), sc.ty(-1));
    expect(container.querySelector('path[stroke="var(--primary)"]')).toBeTruthy();
    expect(screen.getByText('2 de 2 puntos')).toBeTruthy();
    // tercer toque: tope
    tapAt(svg, sc.tx(3), sc.ty(3));
    expect(screen.queryByRole('button', { name: /\(3, 3\)/ })).toBeNull();
    // tocar un punto lo quita
    tapAt(svg, sc.tx(1), sc.ty(2));
    expect(screen.queryByRole('button', { name: /\(1, 2\)/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo' }));
    expect(screen.getByText('0 de 2 puntos')).toBeTruthy();
  });
  it('disabled: solo lectura', () => {
    const { container } = render(<Host disabled />);
    const svg = container.querySelector('svg')!;
    mockRect(svg);
    tapAt(svg, 180, 135);
    expect(screen.getByText('0 de 2 puntos')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Borrar todo' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
