// @vitest-environment happy-dom
/** 2.2: armazón que no se queda en blanco, avisos de seguridad, respaldo, Inicio, Perfil y Ajustes. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { ErrorBoundary, errorDetail, isChunkError } from '@/app/ErrorBoundary';
import { reminderFacts } from '@/app/safety/reminderFacts';
import { mainAction } from '@/app/home/mainAction';
import { markCoursesSeen } from '@/app/release/newCourses';
import { installClipboardLocks } from '@/app/integrity/globalGuards';
import { etaSentence } from '@/app/profile/ProgressSection';
import { ThemeProvider } from '@/app/theme';
import type { Engine, EngineSnapshot, SafetyView } from '@/core/engine';
import { storage } from '@/platform/storage';
import { STYLE_QUESTIONS } from '@/curriculum/styleTest';
import { TOPICS } from '@/curriculum/curriculum';
import { applyA11y, ToastProvider } from '@/ui';
import { Providers, onboard, realEngine } from './helpers';

const boom = vi.hoisted(() => ({ on: false }));
const device = vi.hoisted(() => ({ files: false, copy: false }));
vi.mock('@/platform/deviceFiles', () => ({
  canUseFiles: () => device.files,
  copyText: async () => device.copy,
  readClipboard: async () => 'DOMINIO1.pegado',
  openFile: async () => ({ text: 'DOMINIO1.abierto', failed: false }),
  saveText: vi.fn(async () => 'saved'),
  shareText: vi.fn(async () => true),
}));
vi.mock('@/app/screens/FormulaScreen', () => ({
  FormulaScreen: () => {
    if (boom.on) throw new Error('falla de prueba');
    return <p>formulario listo</p>;
  },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  boom.on = false;
  device.files = false;
  localStorage.clear();
  applyA11y({ fontSize: 'normal', reduceMotion: false, highContrast: false });
});

/** Cambia partes del estado observable de un motor real (identidad estable entre cambios). */
function patch(engine: Engine, fn: (s: EngineSnapshot) => Partial<EngineSnapshot>): Engine {
  const get = engine.getSnapshot.bind(engine);
  let last: EngineSnapshot | null = null;
  let out: EngineSnapshot;
  vi.spyOn(engine, 'getSnapshot').mockImplementation(() => {
    const s = get();
    if (s !== last) {
      last = s;
      out = { ...s, ...fn(s) };
    }
    return out;
  });
  return engine;
}
const safety = (p: Partial<SafetyView>) => (s: EngineSnapshot) => ({ safety: { ...s.safety, ...p } });

let go: (to: string) => void = () => {};
function Probe() {
  const nav = useNavigate();
  go = (to) => act(() => void nav(to));
  return <span data-testid="where">{useLocation().pathname}</span>;
}
function mount(engine: Engine, at: string) {
  return render(
    <ToastProvider>
      <Providers engine={engine} at={at}>
        <Probe />
        <AppRoutes />
      </Providers>
    </ToastProvider>,
  );
}
const ready = async () => {
  const engine = await realEngine();
  onboard(engine, ['precalculo']);
  engine.skipPlacement();
  markCoursesSeen(engine); // sin el aviso de cursos nuevos, que va antes que los demás
  return engine;
};

describe('nat2: ninguna pantalla se queda en blanco', () => {
  it('un error al dibujar muestra opciones y cambiar de ruta recupera', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const engine = await ready();
    boom.on = true;
    mount(engine, '/formulario');
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver a Inicio' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copiar detalle' })).toBeTruthy();
    expect(engine.getLog().some((e) => e.type === 'app-error')).toBe(true);
    go('/ajustes');
    expect(await screen.findByText('Contraste alto')).toBeTruthy();
    boom.on = false;
    go('/formulario');
    expect(await screen.findByText('formulario listo')).toBeTruthy();
  });
});

describe('mot1 y mot2: avisos de seguridad', () => {
  it('avisa que no se está guardando, en cualquier pantalla', async () => {
    const engine = patch(await ready(), safety({ storageFailing: true }));
    mount(engine, '/mapa');
    expect(await screen.findByText(/No se está guardando tu avance/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copiar respaldo' })).toBeTruthy();
  });

  it('reloj adelantado: explica y corrige la fecha', async () => {
    const engine = patch(await ready(), safety({ clockAheadDays: 1 }));
    const fix = vi.spyOn(engine, 'fixClock').mockResolvedValue();
    mount(engine, '/inicio');
    expect(await screen.findByText(/va 1 día adelante/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Corregir la fecha' }));
    expect(fix).toHaveBeenCalled();
  });
});

describe('respaldo', () => {
  it('nat0: en los cuadros del respaldo se puede pegar y copiar', async () => {
    mount(await ready(), '/ajustes');
    const off = installClipboardLocks();
    fireEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    const box = screen.getByLabelText('Pega aquí tu código');
    for (const t of ['paste', 'copy', 'contextmenu']) {
      const ev = new Event(t, { bubbles: true, cancelable: true });
      box.dispatchEvent(ev);
      expect(ev.defaultPrevented, t).toBe(false);
    }
    fireEvent.click(screen.getByRole('button', { name: /Crear código/ }));
    expect((await screen.findByLabelText(/Tu código/)).hasAttribute('data-allow-select')).toBe(true);
    off();
  });

  it('ofrece deshacer y muestra la fecha del último respaldo', async () => {
    const engine = patch(await ready(), safety({ lastBackupAt: Date.UTC(2026, 2, 10, 18), undo: { kind: 'import', at: Date.now(), learned: 1 } }));
    const undo = vi.spyOn(engine, 'undoReplace').mockResolvedValue({ ok: true });
    mount(engine, '/ajustes');
    expect(await screen.findByText(/Último respaldo: .*2026/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, deshacer' }));
    await waitFor(() => expect(undo).toHaveBeenCalled());
    expect(document.body.textContent).not.toMatch(/no se puede deshacer/i);
  });

  it('tras reiniciar se puede deshacer desde la pantalla de meta', async () => {
    const engine = patch(await ready(), safety({ undo: { kind: 'reset', at: Date.now(), learned: 3 } }));
    engine.resetProgress();
    mount(engine, '/meta');
    expect(await screen.findByRole('button', { name: 'Deshacer' })).toBeTruthy();
  });

  it('si no se puede copiar desde Inicio, el código queda a la vista aunque el aviso ya no toque', async () => {
    let due = true;
    const engine = patch(await ready(), (s) => ({ safety: { ...s.safety, backupDue: due } }));
    const real = engine.exportBackup.bind(engine);
    vi.spyOn(engine, 'exportBackup').mockImplementation(async () => {
      const code = await real();
      due = false; // como hará el motor al anotar el respaldo
      engine.setSetting('x', 1);
      return code;
    });
    mount(engine, '/inicio');
    fireEvent.click(await screen.findByRole('button', { name: 'Copiar respaldo' }));
    expect(((await screen.findByLabelText('Código de respaldo')) as HTMLTextAreaElement).value).toMatch(/^DOMINIO1\./);
    expect(screen.queryByText('Guarda un respaldo')).toBeNull();
  });

  it('con archivos: abrir, guardar, compartir y pegar', async () => {
    device.files = true;
    mount(await ready(), '/ajustes');
    fireEvent.click(await screen.findByRole('button', { name: 'Abrir archivo' }));
    const box = (await screen.findByLabelText('Pega aquí tu código')) as HTMLTextAreaElement;
    await waitFor(() => expect(box.value).toBe('DOMINIO1.abierto'));
    fireEvent.click(screen.getByRole('button', { name: 'Pegar' }));
    await waitFor(() => expect(box.value).toBe('DOMINIO1.pegado'));
    fireEvent.click(screen.getByRole('button', { name: /Crear código/ }));
    expect(await screen.findByRole('button', { name: 'Guardar archivo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Compartir' })).toBeTruthy();
  });

  it('Inicio avisa del respaldo pendiente, pero primero la seguridad y el examen', async () => {
    const due = patch(await ready(), safety({ backupDue: true }));
    mount(due, '/inicio');
    expect(await screen.findByText('Guarda un respaldo')).toBeTruthy();
    cleanup();
    const failing = patch(await ready(), safety({ backupDue: true, storageFailing: true }));
    mount(failing, '/inicio');
    await screen.findByText('Hoy toca');
    expect(screen.queryByText('Guarda un respaldo')).toBeNull();
  });
});

describe('Inicio y Perfil', () => {
  it('pan6: contadores en singular', async () => {
    const engine = patch(await ready(), (s) => ({ goalProgress: { ...s.goalProgress, mastered: 1, learned: 1 } }));
    mount(engine, '/inicio');
    await screen.findByText('Avance de tu meta');
    expect(document.body.textContent).toContain('1 dominado1 aprendido');
  });

  it('plan de hoy con simulacro y enlace para preparar un examen', async () => {
    const engine = patch(await ready(), (s) => ({ plan: [...s.plan, { kind: 'mock', name: 'Parcial 1', daysLeft: 1, minutes: 20 }] }));
    mount(engine, '/inicio');
    expect(await screen.findByText('Haz un simulacro')).toBeTruthy();
    expect(screen.getByText('«Parcial 1» es mañana')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Preparar un examen' }));
    expect(screen.getByTestId('where').textContent).toBe('/examen');
  });

  it('mainAction: el tema del examen va antes que el que quedó a medias', async () => {
    const snap = (await ready()).getSnapshot();
    const [a, b] = TOPICS;
    const act_ = mainAction({ ...snap, continueLearning: [{ id: a.id, lastActivity: 1 }], next: b.id, nextReason: { kind: 'exam', why: 'Entra en «Parcial 1».' } });
    expect(act_).toMatchObject({ kind: 'next', topicId: b.id, why: 'Entra en «Parcial 1».', stuck: { topicId: a.id } });
  });

  it('her5: el ritmo está bien redactado', () => {
    expect(etaSentence(1)).toBe('A este ritmo terminarías tu meta en un día.');
    expect(etaSentence(5)).toBe('A este ritmo terminarías tu meta en unos 5 días.');
    expect(etaSentence(30)).toBe('A este ritmo terminarías tu meta en unas 4 semanas.');
    expect(etaSentence(200)).toBe('A este ritmo terminarías tu meta en unos 7 meses.');
    expect(etaSentence(800)).toBe('A este ritmo te faltarían más de 2 años para terminar tu meta.');
  });

  it('con una evaluación a medias, el perfil no muestra apuntes ni abre el Formulario', async () => {
    const engine = patch(await ready(), () => ({ reviewInProgress: true }));
    engine.setNote(TOPICS[0].id, 'mi apunte secreto');
    mount(engine, '/perfil');
    await screen.findByText('Tu ritmo');
    expect(screen.queryByText('mi apunte secreto')).toBeNull();
    expect(screen.getByText(/Termina el repaso y tus apuntes/)).toBeTruthy();
  });

  it('her4: Honestidad no dice que el cálculo llegará después', async () => {
    mount(await ready(), '/integridad');
    await screen.findByText(/Para que lo que aprendas/);
    expect(document.body.textContent).not.toMatch(/más adelante/);
  });
});

describe('Ajustes', () => {
  it('fl7: sin ajuste de letra guardado, el selector marca lo que se ve', async () => {
    const engine = await ready();
    applyA11y({ fontSize: 'xlarge', reduceMotion: false, highContrast: false });
    mount(engine, '/ajustes');
    expect((await screen.findByRole('radio', { name: 'Muy grande' })).getAttribute('aria-checked')).toBe('true');
  });

  it('her8 y her11: los controles miden al menos 44 px y saltan de línea si no caben', () => {
    const css = readFileSync('src/ui/controls.module.css', 'utf8');
    expect(css).toMatch(/\.seg \{[^}]*flex-wrap: wrap/);
    expect(css).toMatch(/\.segItem \{[^}]*min-height: var\(--tap\)/);
    expect(css).toMatch(/\.sm \{[^}]*min-height: var\(--tap\)/);
  });
});

describe('pan4: el cuestionario se retoma', () => {
  it('al volver a abrir sigue en la misma pregunta', async () => {
    const engine = await realEngine();
    engine.acceptPledge();
    mount(engine, '/estilo');
    for (let i = 1; i <= 3; i++) {
      await screen.findByText(`Pregunta ${i} de ${STYLE_QUESTIONS.length}`);
      fireEvent.click(screen.getAllByRole('radio')[0]);
    }
    await screen.findByText(`Pregunta 4 de ${STYLE_QUESTIONS.length}`);
    cleanup();
    mount(engine, '/estilo');
    expect(await screen.findByText(`Pregunta 4 de ${STYLE_QUESTIONS.length}`)).toBeTruthy();
  });
});

describe('nat1: el tema no truena si falla el almacenamiento', () => {
  it('leer el tema puede fallar', async () => {
    const get = vi.spyOn(storage, 'get').mockRejectedValue(new Error('disco'));
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    render(<ThemeProvider>ok</ThemeProvider>);
    await new Promise((r) => setTimeout(r, 20));
    process.off('unhandledRejection', unhandled);
    expect(get).toHaveBeenCalled();
    expect(unhandled).not.toHaveBeenCalled();
  });
});

describe('nat2: la raíz y el detalle del error', () => {
  it('sin motor ni router también hay salida', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new TypeError('Failed to fetch dynamically imported module: http://x/assets/Lab-abc.js');
    };
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar detalle' }));
    const box = (await screen.findByLabelText('Detalle del error')) as HTMLTextAreaElement;
    expect(box.value).toContain('TypeError');
    expect(box.hasAttribute('data-allow-select')).toBe(true);
  });

  it('reconoce el fragmento que no cargó y el detalle solo lleva el patrón de la ruta', () => {
    expect(isChunkError(new TypeError('Failed to fetch dynamically imported module: x'))).toBe(true);
    expect(isChunkError(new Error('otra cosa'))).toBe(false);
    const text = errorDetail(new Error('x'), '#/tema/plano/recta?secreto=1');
    expect(text).toContain('Pantalla: /tema/:unitId/:slug');
    expect(text).not.toContain('secreto');
  });
});

describe('recordatorio: hechos del motor', () => {
  it('cuenta los repasos que habrá vencidos cada día', async () => {
    const engine = await ready();
    const now = new Date(2026, 2, 1, 12).getTime();
    const [a, b] = TOPICS;
    const info = engine.getTopic(a.id);
    patch(engine, (s) => ({ status: { ...s.status, [a.id]: 'learned', [b.id]: 'mastered' } }));
    vi.spyOn(engine, 'getTopic').mockImplementation((id) => ({ ...info, id, due: id === a.id ? now - 1000 : now + 2 * 86400000 }));
    expect(reminderFacts(engine, now).dueByDay).toEqual([1, 1, 2, 2, 2, 2, 2]);
  });
});
