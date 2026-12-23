/**
 * Saber si hay un clic a medias. El foco cambia en `mousedown` (también al tocar la pantalla), antes del `click`:
 * lo que mueva la pantalla en ese momento hace que el clic caiga en otra parte.
 */
let pressing = false;

/** Formas en que puede terminar una pulsación. */
const ENDS = ['mouseup', 'dragend', 'contextmenu', 'pointercancel'];

if (typeof window !== 'undefined') {
  const down = (e: MouseEvent) => {
    if (e.button === 0) pressing = true;
  };
  const up = () => {
    pressing = false;
  };
  window.addEventListener('mousedown', down, true);
  for (const type of ENDS) window.addEventListener(type, up, true);
}

/** Ejecuta `fn` ya; o, si hay una pulsación en curso, justo después de su `click`. */
export function afterPress(fn: () => void): void {
  if (!pressing) {
    fn();
    return;
  }
  const done = () => {
    for (const type of ENDS) window.removeEventListener(type, done, true);
    // `click` se despacha en la misma tarea que `mouseup`: un temporizador corre después.
    setTimeout(fn, 0);
  };
  for (const type of ENDS) window.addEventListener(type, done, true);
}
