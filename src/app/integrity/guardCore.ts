/**
 * Lógica pura (sin React ni DOM) de la guardia de ejercicios: decide cuándo una señal de la
 * plataforma anula el ejercicio. Se prueba con temporizadores falsos.
 */

/** Pérdida de foco menor que esto (diálogos del sistema, panel de volumen) NO cuenta. */
export const FOCUS_GRACE_MS = 1500;

export type VoidReason = 'hidden' | 'focus' | 'multiwindow' | 'capture';

export interface GuardSink {
  /** Anula el ejercicio en curso (engine.reportFocusLost). */
  focusLost(): void;
  /** Informa el modo multiventana (engine.reportMultiWindow). */
  multiWindow(active: boolean): void;
  /** Aviso a la pantalla para mostrar el mensaje al volver. */
  voided(reason: VoidReason): void;
}

export interface GuardCoreOptions {
  graceMs?: number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
}

export class GuardCore {
  private focusTimer: unknown = null;
  /** Ya se anuló en esta salida: evita anular también el ejercicio nuevo al volver. */
  private tripped = false;
  private multi = false;
  private readonly grace: number;
  private readonly set: (fn: () => void, ms: number) => unknown;
  private readonly clear: (t: unknown) => void;

  constructor(
    private sink: GuardSink,
    opts: GuardCoreOptions = {},
  ) {
    this.grace = opts.graceMs ?? FOCUS_GRACE_MS;
    this.set = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clear = opts.clearTimer ?? ((t) => clearTimeout(t as ReturnType<typeof setTimeout>));
  }

  private trip(reason: VoidReason): void {
    if (this.tripped) return;
    this.tripped = true;
    this.sink.focusLost();
    this.sink.voided(reason);
  }

  /** La app pasó a segundo plano (o la pestaña quedó oculta): anula de inmediato. */
  appHidden(): void {
    this.cancelFocusTimer();
    this.trip('hidden');
  }

  /** La app volvió a ser visible. */
  appVisible(): void {
    this.cancelFocusTimer();
    this.tripped = false;
  }

  /** La ventana ganó o perdió el foco; solo cuenta si la pérdida dura más que el margen. */
  windowFocus(hasFocus: boolean): void {
    if (hasFocus) {
      this.cancelFocusTimer();
      this.tripped = false;
      return;
    }
    if (this.focusTimer !== null || this.tripped) return;
    this.focusTimer = this.set(() => {
      this.focusTimer = null;
      this.trip('focus');
    }, this.grace);
  }

  /** Entró o salió el modo multiventana. Entrar anula el ejercicio. */
  multiWindow(active: boolean): void {
    if (active === this.multi) return;
    this.multi = active;
    this.sink.multiWindow(active);
    if (active) {
      this.tripped = true;
      this.sink.focusLost();
      this.sink.voided('multiwindow');
    } else {
      this.tripped = false;
    }
  }

  /** Intento de captura de pantalla: se trata como una salida. */
  captureAttempt(): void {
    this.trip('capture');
  }

  dispose(): void {
    this.cancelFocusTimer();
  }

  private cancelFocusTimer(): void {
    if (this.focusTimer !== null) {
      this.clear(this.focusTimer);
      this.focusTimer = null;
    }
  }
}
