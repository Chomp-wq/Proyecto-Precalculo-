import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';

/**
 * Protección contra el doble toque: cuando aparece una acción nueva (otro ejercicio u otra fase), se ignoran
 * los toques un instante. En las pruebas unitarias va apagada (pulsan sin esperar); las que la prueban fijan `ms`.
 */
export const tapGuard = { ms: import.meta.env.MODE === 'test' ? 0 : 400 };

export interface TapGuardApi {
  /** true durante el instante en que se ignoran los toques (para `aria-disabled`). */
  blocked: boolean;
  /** Igual que `blocked`, pero leído en el momento (para usar dentro de un manejador). */
  isBlocked: () => boolean;
  onClickCapture: (e: MouseEvent) => void;
  onKeyDownCapture: (e: KeyboardEvent) => void;
}

const stop = (e: SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

/** Se vuelve a armar al montar y cada vez que cambia `id`. */
export function useTapGuard(id?: unknown): TapGuardApi {
  const [, rerender] = useState(0);
  const state = useRef<{ id: unknown; blocked: boolean } | null>(null);
  if (!state.current || !Object.is(state.current.id, id)) state.current = { id, blocked: tapGuard.ms > 0 };
  const armed = state.current;

  useEffect(() => {
    if (!armed.blocked) return;
    const t = setTimeout(() => {
      armed.blocked = false;
      rerender((n) => n + 1);
    }, tapGuard.ms);
    return () => clearTimeout(t);
  }, [armed]);

  return {
    blocked: armed.blocked,
    isBlocked: () => state.current!.blocked,
    onClickCapture: (e) => {
      if (state.current!.blocked) stop(e);
    },
    onKeyDownCapture: (e) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'TEXTAREA') return;
      // Un Enter que se deja presionado repetiría la acción en cada pantalla nueva.
      if (e.key === 'Enter' && (e.repeat || state.current!.blocked)) stop(e);
      else if (e.key === ' ' && el.tagName === 'BUTTON' && state.current!.blocked) stop(e);
    },
  };
}

/** Envuelve acciones que cambian de ejercicio o de fase. No cambia el diseño (`display: contents`). */
export function TapGuard({ id, children }: { id?: unknown; children: ReactNode }) {
  const g = useTapGuard(id);
  return (
    <div style={{ display: 'contents' }} aria-disabled={g.blocked || undefined} onClickCapture={g.onClickCapture} onKeyDownCapture={g.onKeyDownCapture}>
      {children}
    </div>
  );
}
