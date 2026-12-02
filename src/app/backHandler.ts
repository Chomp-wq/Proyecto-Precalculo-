/**
 * Pila de manejadores del botón atrás. El más reciente que devuelva `true`
 * consume el evento; si ninguno lo consume, el armazón navega hacia atrás.
 */
import { useEffect, useRef } from 'react';

type Handler = () => boolean;
const stack: Handler[] = [];

export function runBackHandlers(): boolean {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i]()) return true;
  }
  return false;
}

/** Registra un manejador mientras el componente esté montado. Devuelve `true` si consumió el evento. */
export function useBackHandler(handler: Handler, enabled = true): void {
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
  }, [enabled]);
}
