/**
 * Mientras haya una evaluación, una comprobación, un repaso o un simulacro a medias no se puede consultar
 * nada que ayude a contestarlos: Laboratorio, Formulario, lecciones ni apuntes.
 * La práctica no cuenta: al salir de ella el ejercicio abierto se cambia por otro.
 */
import type { EngineSnapshot } from '@/core/engine';

export interface StudyBlock {
  what: 'placement' | 'check' | 'review' | 'mock';
  title: string;
  text: string;
  /** Ruta para terminar lo pendiente. */
  href: string;
  cta: string;
}

/** `null` si se puede consultar. `place`: cómo se llama lo que se quiere abrir («el Laboratorio», «el Formulario», «la lección»). */
export function studyBlock(snap: EngineSnapshot, place: string): StudyBlock | null {
  const p = snap.placement.state;
  const cap = place.charAt(0).toUpperCase() + place.slice(1);
  if (p === 'active' || p === 'suspended') {
    return {
      what: 'placement',
      title: 'Primero termina tu evaluación inicial',
      text: `Mientras la evaluación sigue abierta, ${place} está en pausa para que el resultado sea justo contigo. Al terminar se abre solo.`,
      href: '/evaluacion',
      cta: 'Volver a la evaluación',
    };
  }
  if (snap.knowledgeCheck.inProgress) {
    return {
      what: 'check',
      title: 'Tienes una comprobación a medias',
      text: `Termínala y vuelves a tener ${place}. Así la comprobación mide lo que de verdad sabes.`,
      href: '/comprobacion',
      cta: 'Seguir la comprobación',
    };
  }
  if (snap.mockInProgress && !snap.mockTimeUp) {
    return {
      what: 'mock',
      title: 'Tienes un simulacro a medias',
      text: `${cap} vuelve en cuanto lo termines. El reloj del simulacro sigue corriendo.`,
      href: '/examen/simulacro',
      cta: 'Volver al simulacro',
    };
  }
  if (snap.reviewInProgress) {
    return {
      what: 'review',
      title: 'Tienes un repaso a medias',
      text: `Termina el repaso y ${place} vuelve a estar disponible.`,
      href: '/repaso',
      cta: 'Seguir el repaso',
    };
  }
  return null;
}
