import { Capacitor } from '@capacitor/core';
import { useEffect, useRef } from 'react';
import { useEngine } from '@/app/engine';
import { onAppHidden, onAppVisible } from '@/platform/lifecycle';
import { getStatus, onMultiWindowChanged, onWindowFocusChanged } from '@/platform/native/integrity';
import { GuardCore, type VoidReason } from './guardCore';
import { registerActiveExercise } from './activeExercise';

export const VOIDED_MESSAGE = 'Saliste de la app, así que ese ejercicio se anuló. Aquí tienes otro.';

export interface ExerciseGuardOptions {
  /** true mientras hay un ejercicio en pantalla que cuenta (práctica, evaluación, repaso, comprobación). */
  active: boolean;
  /**
   * Se llama justo después de que el motor anuló el ejercicio. La pantalla debe guardar un aviso y
   * mostrarlo (`<FeedbackPanel verdict="voided" />`, texto `VOIDED_MESSAGE`) cuando el estudiante vuelva.
   */
  onVoided?: (reason: VoidReason) => void;
}

/**
 * Anula el ejercicio en pantalla si el estudiante sale de la app, entra en multiventana o la ventana
 * pierde el foco más de 1.5 s. En navegador de escritorio solo vigila `visibilitychange` (cambiar de pestaña).
 */
export function useExerciseGuard({ active, onVoided }: ExerciseGuardOptions): void {
  const engine = useEngine();
  const cb = useRef(onVoided);
  cb.current = onVoided;

  useEffect(() => {
    if (!active) return;
    const unregister = registerActiveExercise();
    const core = new GuardCore({
      focusLost: () => engine.reportFocusLost(),
      multiWindow: (a) => engine.reportMultiWindow(a),
      voided: (r) => cb.current?.(r),
    });
    const native = Capacitor.isNativePlatform();
    const offs: Array<() => void> = [];

    if (native) {
      offs.push(onAppHidden(() => core.appHidden()), onAppVisible(() => core.appVisible()));
      offs.push(onWindowFocusChanged((f) => core.windowFocus(f)));
    } else if (typeof document !== 'undefined') {
      // Navegador: solo el cambio de pestaña. `blur` de la ventana haría imposible depurar.
      const onVis = () => (document.visibilityState === 'hidden' ? core.appHidden() : core.appVisible());
      document.addEventListener('visibilitychange', onVis);
      offs.push(() => document.removeEventListener('visibilitychange', onVis));
    }
    offs.push(onMultiWindowChanged((a) => core.multiWindow(a)));

    let alive = true;
    void getStatus().then((st) => {
      if (alive && st.multiWindow) core.multiWindow(true);
    });

    return () => {
      alive = false;
      core.dispose();
      offs.forEach((o) => o());
      unregister();
    };
  }, [active, engine]);
}
