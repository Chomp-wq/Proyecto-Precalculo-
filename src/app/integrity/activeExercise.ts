/** Cuenta los ejercicios activos en pantalla (para decidir si un intento de captura es una señal). */
let count = 0;

export function registerActiveExercise(): () => void {
  count++;
  let done = false;
  return () => {
    if (!done) {
      done = true;
      count--;
    }
  };
}

export function isExerciseActive(): boolean {
  return count > 0;
}
