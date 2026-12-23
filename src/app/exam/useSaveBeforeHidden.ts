import { useEffect, useRef } from 'react';
import type { Engine } from '@/core/engine';

/** Lo que el motor hace al salir de la app: ahí cambia la pregunta abierta del simulacro. */
const ON_LEAVE = ['reportAppHidden', 'reportFocusLost'] as const;

/**
 * Ejecuta `save` justo antes de que el motor se entere de que la app se ocultó, venga el aviso de donde
 * venga (ciclo de vida o guardia del ejercicio): así lo escrito completo se guarda antes de que la pregunta
 * abierta cambie. Se intercepta el motor porque el orden entre esos avisos y la pantalla no está garantizado.
 */
export function useSaveBeforeHidden(engine: Engine, save: () => void): void {
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    const target = engine as unknown as Record<(typeof ON_LEAVE)[number], () => void>;
    const undo = ON_LEAVE.map((name) => {
      const own = Object.prototype.hasOwnProperty.call(target, name);
      const previous = target[name];
      target[name] = () => {
        latest.current();
        previous.call(engine);
      };
      return () => {
        if (own) target[name] = previous;
        else delete (target as Partial<typeof target>)[name];
      };
    });
    return () => undo.forEach((u) => u());
  }, [engine]);
}
