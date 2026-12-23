// @vitest-environment happy-dom
/** Cierre de la 2.2, zona motor: pantallas. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EngineProvider } from '@/app/engine';
import { watchDeviceSettings } from '@/app/engine/deviceSettings';
import { BackupCard } from '@/app/profile/BackupCard';
import { QuizScreen } from '@/app/quiz/QuizScreen';
import { reviewIntroText } from '@/app/review/introText';
import { ReviewRoute } from '@/app/review/ReviewRoute';
import type { Engine } from '@/core/engine';
import { ToastProvider } from '@/ui';
import { learnTopo, onboarded, type Rig } from '../core/engine/helpers';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const show = (engine: Engine, el: React.ReactNode) =>
  render(
    <ToastProvider>
      <EngineProvider engine={engine}>
        <MemoryRouter>{el}</MemoryRouter>
      </EngineProvider>
    </ToastProvider>,
  );

async function withReviews(): Promise<Rig> {
  const rig = await onboarded();
  await learnTopo(rig, 6);
  rig.clock.days(4);
  rig.engine.tick();
  return rig;
}

describe('avance ilegible', () => {
  it('se dice en pantalla, no se escribe, y empezar de nuevo pide confirmación', async () => {
    localStorage.setItem('dominio.state.0', 'cortado{');
    localStorage.setItem('dominio.state.1', '');
    render(
      <ToastProvider>
        <EngineProvider>
          <p>adentro</p>
        </EngineProvider>
      </ToastProvider>,
    );
    await screen.findByText('No pudimos leer tu avance');
    expect(screen.queryByText('adentro')).toBeNull();
    expect(localStorage.getItem('dominio.state.0')).toBe('cortado{');
    expect(localStorage.getItem('dominio.state.1')).toBe('');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Restaurar un respaldo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }));
    expect(localStorage.getItem('dominio.state.0')).toBe('cortado{');
    fireEvent.click(screen.getByRole('button', { name: 'Sí, empezar de nuevo' }));
    await screen.findByText('adentro', undefined, { timeout: 5000 });
    expect(localStorage.getItem('dominio.state.bad.0')).toBe('cortado{');
  });
});

describe('restaurar', () => {
  async function preview(rig: Rig, code: string) {
    show(rig.engine, <BackupCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar' }));
    fireEvent.change(screen.getByLabelText('Pega aquí tu código'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Revisar código' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reemplazar mi avance' }));
    return screen.getByRole('alertdialog').textContent!;
  }

  it('sin avance no promete deshacer; con avance sí', async () => {
    const source = await withReviews();
    const code = await source.engine.exportBackup();
    const empty = await onboarded();
    expect(await preview(empty, code)).toContain('no se puede deshacer');
    cleanup();
    expect(await preview(source, code)).toContain('podrás deshacerlo aquí durante 7 días');
  });
});

describe('ajustes del aparato', () => {
  it('quitar un ajuste (al deshacer) vuelve a lo normal y reprograma el recordatorio', async () => {
    const rig = await onboarded();
    const sync = vi.fn();
    const off = watchDeviceSettings(rig.engine, sync);
    act(() => {
      rig.engine.setSetting('a11y', { fontSize: 'xlarge' });
      rig.engine.setSetting('reminder', { on: true, hour: 8, minute: 0 });
    });
    expect(document.documentElement.dataset.fontSize).toBe('xlarge');
    rig.engine.setSetting('a11y', undefined);
    rig.engine.setSetting('reminder', undefined);
    expect(document.documentElement.dataset.fontSize).toBe('normal');
    expect(sync).toHaveBeenLastCalledWith(expect.objectContaining({ on: false }));
    off();
  });
});

describe('lo pendiente se ofrece en vez de fallar', () => {
  it('repaso y corregir errores con una comprobación a medias', async () => {
    const rig = await withReviews();
    await rig.engine.startKnowledgeCheck();
    show(rig.engine, <ReviewRoute />);
    expect(screen.getByRole('button', { name: 'Seguir la comprobación' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar repaso' })).toBeNull();
  });

  it('comprobación nueva con un simulacro a medias', async () => {
    const rig = await withReviews();
    await rig.engine.startMock({ units: ['reales'], count: 5, minutes: 10, includeNew: true });
    show(rig.engine, <QuizScreen kind="check" />);
    expect(screen.getByRole('button', { name: 'Volver al simulacro' })).toBeTruthy();
    cleanup();
    rig.clock.advance(11 * 60_000);
    rig.engine.tick();
    show(rig.engine, <QuizScreen kind="check" />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Empezar' })).toBeTruthy());
  });
});

describe('texto del repaso con muchos pendientes', () => {
  it('cuadra ahora, hoy y otro día', () => {
    expect(reviewIntroText(20, 31)).toBe('Ahora haremos 10 ejercicios, uno por tema, para afianzar lo que ya aprendiste. Después, hoy quedan 10 más y 11 esperan para otro día.');
    expect(reviewIntroText(11, 11)).toContain('hoy queda 1 más.');
    expect(reviewIntroText(3, 3)).toBe('Ahora haremos 3 ejercicios, uno por tema, para afianzar lo que ya aprendiste.');
  });
});
