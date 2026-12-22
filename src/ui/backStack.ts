/**
 * Pila de manejadores del botón atrás. El más reciente que devuelva `true`
 * consume el evento; si ninguno lo consume, el armazón navega hacia atrás.
 * Los de diálogos y hojas abiertos van siempre antes que los de pantalla.
 */
import { useEffect, useRef } from 'react';

type Handler = () => boolean;
const screens: Handler[] = [];
const modals: Handler[] = [];

export function runBackHandlers(): boolean {
  for (const stack of [modals, screens]) {
    for (let i = stack.length - 1; i >= 0; i--) if (stack[i]()) return true;
  }
  return false;
}

function useStack(stack: Handler[], handler: Handler, enabled: boolean): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return;
    const h: Handler = () => ref.current();
    stack.push(h);
    return () => {
      const i = stack.lastIndexOf(h);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [stack, enabled]);
}

/** Registra un manejador mientras el componente esté montado. Devuelve `true` si consumió el evento. */
export function useBackHandler(handler: Handler, enabled = true): void {
  useStack(screens, handler, enabled);
}

/** El botón atrás cierra el diálogo u hoja abierta. */
export function useModalBack(close: () => void, open: boolean): void {
  useStack(
    modals,
    () => {
      close();
      return true;
    },
    open,
  );
}
