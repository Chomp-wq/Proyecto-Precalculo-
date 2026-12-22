/**
 * Antitrampas del Laboratorio: no se puede usar para resolver una evaluación.
 *
 * Se bloquea mientras haya una colocación (inicial), una comprobación o un repaso a medias.
 * Los ejercicios de práctica viven en `/practica/…`: al salir de esa pantalla `PracticeRunner`
 * llama a `session.finish()` y la sesión se descarta, así que no hay ejercicio abierto desde aquí.
 */
import type { EngineSnapshot } from '@/core/engine';

export interface LabBlock {
  /** Qué está pendiente. */
  what: 'placement' | 'check' | 'review';
  title: string;
  text: string;
  /** Ruta para terminar lo pendiente. */
  href: string;
  cta: string;
}

/** `null` si el Laboratorio está disponible. */
export function labBlock(snap: EngineSnapshot): LabBlock | null {
  const p = snap.placement.state;
  if (p === 'active' || p === 'suspended') {
    return {
      what: 'placement',
      title: 'Primero termina tu evaluación inicial',
      text: 'Mientras la evaluación sigue abierta, el Laboratorio está en pausa para que el resultado sea justo contigo. Al terminar se abre solo.',
      href: '/evaluacion',
      cta: 'Volver a la evaluación',
    };
  }
  if (snap.knowledgeCheck.inProgress) {
    return {
      what: 'check',
      title: 'Tienes una comprobación a medias',
      text: 'Termínala y el Laboratorio vuelve a estar disponible. Así la comprobación mide lo que de verdad sabes.',
      href: '/comprobacion',
      cta: 'Seguir la comprobación',
    };
  }
  // El motor puede avisar de un repaso empezado con `reviewInProgress` (ver informe).
  if ((snap as EngineSnapshot & { reviewInProgress?: boolean }).reviewInProgress === true) {
    return {
      what: 'review',
      title: 'Tienes un repaso a medias',
      text: 'Termina el repaso y el Laboratorio se abre de nuevo.',
      href: '/repaso',
      cta: 'Seguir el repaso',
    };
  }
  return null;
}
