// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import {
  BottomNav, Button, Chip, Dialog, IconButton, ListItem, ModalityBadge, ProgressBar, ProgressRing, SegmentedControl,
  Sheet, Tabs, ToastProvider, TopBar, useToast,
} from '@/ui';
import { RichTextView, Tex } from '@/content-ui/richtext';

afterEach(cleanup);

describe('Button', () => {
  it('dispara onClick y respeta disabled/loading', () => {
    const fn = vi.fn();
    const { rerender } = render(<Button onClick={fn}>Ir</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Ir' }));
    expect(fn).toHaveBeenCalledTimes(1);
    rerender(<Button onClick={fn} loading>Ir</Button>);
    const b = screen.getByRole('button', { name: /Ir/ }) as HTMLButtonElement;
    expect(b.disabled).toBe(true);
    expect(b.getAttribute('aria-busy')).toBe('true');
  });
  it('IconButton exige nombre accesible', () => {
    render(<IconButton label="Cerrar" icon={<span>x</span>} />);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
  });
});

describe('Progreso', () => {
  it('ProgressBar acota el valor y expone aria', () => {
    render(<ProgressBar value={1.7} label="p" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });
  it('ProgressRing muestra el porcentaje', () => {
    render(<ProgressRing value={0.42} label="anillo" />);
    expect(screen.getByText('42%')).toBeTruthy();
  });
  it('valores no finitos no rompen', () => {
    render(<ProgressBar value={NaN} label="p" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
  });
});

describe('Tabs y SegmentedControl', () => {
  it('Tabs cambia con clic y flechas', () => {
    const fn = vi.fn();
    render(<Tabs label="t" value="a" onChange={fn} tabs={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
    expect(screen.getByRole('tab', { name: 'A' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'B' }));
    expect(fn).toHaveBeenCalledWith('b');
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(fn).toHaveBeenLastCalledWith('b');
  });
  it('SegmentedControl marca la opción activa', () => {
    const fn = vi.fn();
    render(<SegmentedControl label="s" value="x" onChange={fn} options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} />);
    expect(screen.getByRole('radio', { name: 'X' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: 'Y' }));
    expect(fn).toHaveBeenCalledWith('y');
  });
});

describe('Sheet y Dialog', () => {
  it('Sheet se cierra con Escape', () => {
    const onClose = vi.fn();
    render(<Sheet open onClose={onClose} title="Hoja"><button>dentro</button></Sheet>);
    expect(screen.getByRole('dialog', { name: 'Hoja' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
  it('Sheet cerrada no pinta nada', () => {
    render(<Sheet open={false} onClose={() => {}}>x</Sheet>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('Dialog confirma y cancela', () => {
    const ok = vi.fn();
    const no = vi.fn();
    render(<Dialog open title="¿Seguro?" confirmLabel="Sí" onConfirm={ok} onCancel={no}>texto</Dialog>);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí' }));
    expect(no).toHaveBeenCalled();
    expect(ok).toHaveBeenCalled();
    expect(screen.getByRole('alertdialog', { name: '¿Seguro?' })).toBeTruthy();
  });
});

describe('Toast', () => {
  it('muestra y retira el aviso', () => {
    vi.useFakeTimers();
    function Btn() {
      const t = useToast();
      return <button onClick={() => t.show('Hola aviso', 'success', 1000)}>mostrar</button>;
    }
    render(<ToastProvider><Btn /></ToastProvider>);
    fireEvent.click(screen.getByText('mostrar'));
    expect(screen.getByText('Hola aviso')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.queryByText('Hola aviso')).toBeNull();
    vi.useRealTimers();
  });
});

describe('Navegación', () => {
  it('BottomNav tiene 4 pestañas y marca la activa', () => {
    const fn = vi.fn();
    render(<BottomNav active="mapa" onChange={fn} badges={{ repaso: 2 }} />);
    const items = screen.getAllByRole('button');
    expect(items).toHaveLength(4);
    expect(screen.getByRole('button', { name: /Mapa/ }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /Perfil/ }));
    expect(fn).toHaveBeenCalledWith('perfil');
    expect(screen.getByLabelText('2 pendientes')).toBeTruthy();
  });
  it('TopBar: botón atrás solo si hay onBack', () => {
    const fn = vi.fn();
    const { rerender } = render(<TopBar title="T" />);
    expect(screen.queryByRole('button', { name: 'Atrás' })).toBeNull();
    rerender(<TopBar title="T" onBack={fn} />);
    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(fn).toHaveBeenCalled();
  });
  it('ListItem clicable', () => {
    const fn = vi.fn();
    render(<ListItem title="Fila" onClick={fn} />);
    fireEvent.click(screen.getByRole('button', { name: /Fila/ }));
    expect(fn).toHaveBeenCalled();
  });
});

describe('Chip y ModalityBadge', () => {
  it('Chip conmutable', () => {
    function T() {
      const [on, setOn] = useState(false);
      return <Chip pressed={on} onClick={() => setOn(!on)}>f</Chip>;
    }
    render(<T />);
    const c = screen.getByRole('button', { name: 'f' });
    expect(c.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(c);
    expect(c.getAttribute('aria-pressed')).toBe('true');
  });
  it('ModalityBadge muestra el nombre', () => {
    render(<ModalityBadge modality="reading" />);
    expect(screen.getByText('Lectura y escritura')).toBeTruthy();
  });
});

describe('RichTextView', () => {
  it('renderiza matemáticas con KaTeX y estructura', () => {
    const { container } = render(<RichTextView text={'Sea $x^2$ **hola**\n\n- uno\n- dos\n\n$$\\frac{1}{2}$$'} />);
    expect(container.querySelectorAll('.katex').length).toBe(2);
    expect(container.querySelector('strong')?.textContent).toBe('hola');
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });
  it('una fórmula inválida se muestra atenuada y no rompe', () => {
    const { container } = render(<RichTextView text={'Antes $\\frac{1}$ después'} />);
    expect(container.textContent).toContain('después');
    expect(container.querySelector('code')?.textContent).toContain('\\frac');
  });
  it('bloquea copiar y menú contextual', () => {
    const { container } = render(<RichTextView text="Texto" />);
    const root = container.firstElementChild as HTMLElement;
    const copy = new Event('copy', { bubbles: true, cancelable: true });
    root.dispatchEvent(copy);
    expect(copy.defaultPrevented).toBe(true);
    const ctx = new Event('contextmenu', { bubbles: true, cancelable: true });
    root.dispatchEvent(ctx);
    expect(ctx.defaultPrevented).toBe(true);
  });
  it('Tex en modo destacado y colores', () => {
    const { container } = render(<Tex latex={'\\azul{x}'} display />);
    expect(container.querySelector('.mc-azul')).toBeTruthy();
  });
});
