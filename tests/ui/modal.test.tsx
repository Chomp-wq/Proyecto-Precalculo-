// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Dialog, Sheet } from '@/ui';
import { runBackHandlers, useBackHandler } from '@/app/backHandler';

afterEach(cleanup);

function Page({ onScreenBack, dialog, onCancel }: { onScreenBack: () => boolean; dialog: boolean; onCancel: () => void }) {
  useBackHandler(onScreenBack);
  return (
    <Dialog open={dialog} title="¿Seguro?" confirmLabel="Sí" onConfirm={() => {}} onCancel={onCancel}>
      Texto
    </Dialog>
  );
}

describe('diálogos y hojas', () => {
  it('el botón atrás cierra el diálogo y no llega a la pantalla (aunque el diálogo ya estuviera abierto al montar)', () => {
    const back = vi.fn(() => true);
    const cancel = vi.fn();
    const r = render(<Page dialog onScreenBack={back} onCancel={cancel} />);
    expect(runBackHandlers()).toBe(true);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
    r.rerender(<Page dialog={false} onScreenBack={back} onCancel={cancel} />);
    runBackHandlers();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('con una hoja sobre otra, atrás cierra la de encima', () => {
    const a = vi.fn();
    const b = vi.fn();
    render(
      <>
        <Sheet open title="Abajo" onClose={a}>
          uno
        </Sheet>
        <Sheet open title="Encima" onClose={b}>
          dos
        </Sheet>
      </>,
    );
    runBackHandlers();
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
  });

  it('tras tocar un texto de la hoja, Tab y Mayús+Tab se quedan dentro', () => {
    render(
      <>
        <button>Fondo</button>
        <Sheet open title="Lección" onClose={() => {}}>
          <button>Primero</button>
          <button>Último</button>
        </Sheet>
      </>,
    );
    const box = screen.getByRole('dialog');
    const all = box.querySelectorAll('button');
    box.focus();
    expect(document.activeElement).toBe(box);
    fireEvent.keyDown(box, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(all[all.length - 1]);
    box.focus();
    fireEvent.keyDown(box, { key: 'Tab' });
    expect(document.activeElement).toBe(all[0]);
  });
});
