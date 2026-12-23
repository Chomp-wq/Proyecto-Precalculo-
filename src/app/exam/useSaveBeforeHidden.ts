import { useEffect, useRef } from 'react';
import type { Engine } from '@/core/engine';

/** Lo que el motor hace al salir de la app: ahí cambia la pregunta abierta del simulacro. */
const ON_LEAVE = ['reportAppHidden', 'reportFocusLost', 'reportMultiWindow'] as const;

/**
 * Ejecuta `save` justo antes de que el motor se entere de que se salió de la app (oculta, sin foco o pantalla
 * dividida), venga el aviso de donde venga (ciclo de vida o guardia del ejercicio): así lo escrito completo se
 * guarda antes de que la pregunta abierta cambie. Se intercepta el motor porque el orden entre esos avisos y la pantalla no está garantizado.
 */
export function useSaveBeforeHidden(engine: Engine, save: () => void): void {
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    const target = engine as unknown as Record<(typeof ON_LEAVE)[number], (...args: unknown[]) => void>;
    const undo = ON_LEAVE.map((name) => {
      const own = Object.prototype.hasOwnProperty.call(target, name);
      const previous = target[name];
      target[name] = (...args) => {
        // Salir de la pantalla dividida no es irse de la app.
        if (name !== 'reportMultiWindow' || args[0]) latest.current();
        previous.apply(engine, args);
      };
      return () => {
        if (own) target[name] = previous;
        else delete (target as Partial<typeof target>)[name];
      };
    });
    return () => undo.forEach((u) => u());
  }, [engine]);
}
