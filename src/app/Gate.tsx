import { useRef, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { PhaseFlags } from './guards';
import { useSnapshot } from './engine';

export interface GateProps {
  /** Devuelve la ruta a la que redirigir, o `null` si se puede entrar. */
  check: (s: PhaseFlags & { version: number }) => string | null;
  /**
   * Una vez que se permitió la entrada, no vuelve a evaluarse mientras la pantalla siga montada
   * (p. ej. al terminar la evaluación inicial el estado cambia, pero el resumen debe seguir visible).
   */
  latch?: boolean;
  children: ReactNode;
}

/** Ruta protegida: redirige si falta una fase previa del arranque. */
export function Gate({ check, latch, children }: GateProps) {
  const snap = useSnapshot();
  const passed = useRef(false);
  if (latch && passed.current) return <>{children}</>;
  const to = check(snap);
  if (to) return <Navigate to={to} replace />;
  passed.current = true;
  return <>{children}</>;
}
