import { useEffect } from 'react';
import { liveUpdate, READY_TEXT } from '@/platform/liveUpdate';
import { onAppVisible } from '@/platform/lifecycle';
import { useToast } from '@/ui';
import fallback from './errorBoundary.module.css';
import { isExerciseActive } from './integrity/activeExercise';

/** Pantallas donde jamás se muestra el aviso (ejercicios y comprobaciones en curso). */
const BUSY_ROUTE = /^#\/(practica|evaluacion|repaso|comprobacion|estilo|examen\/simulacro)(\/|$)/;

/** Un aviso solo cuando no hay un ejercicio en pantalla. */
export function canNotify(hash: string, exerciseActive: boolean): boolean {
  return !exerciseActive && !BUSY_ROUTE.test(hash);
}

/** ¿Alguna red de seguridad (`ErrorBoundary`) está mostrando su aviso en lugar de la pantalla? */
const screenFailed = () => document.querySelector(`.${fallback.box}`) !== null;

/**
 * Conecta las actualizaciones web con la app: confirma el arranque al nativo tras pintar la primera
 * pantalla, busca al abrir y al volver, y avisa (sin interrumpir) cuando hay una versión lista.
 * No renderiza nada y nunca recarga la pantalla.
 */
export function LiveUpdateHost() {
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void liveUpdate.init();
    // Dos cuadros después del primer montaje = ya se pintó la primera pantalla.
    // Si esa pantalla tronó no se confirma, y en el siguiente arranque el nativo regresa a la versión anterior.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!screenFailed()) void liveUpdate.markReady();
      }),
    );
    timer = setTimeout(() => {
      if (alive) void liveUpdate.autoCheck();
    }, 3000);
    const offVisible = onAppVisible(() => void liveUpdate.autoCheck());

    let announced = '';
    const tryAnnounce = () => {
      const st = liveUpdate.getState().status;
      if (st.kind !== 'ready' || announced === st.version) return;
      if (!canNotify(window.location.hash, isExerciseActive())) return;
      announced = st.version;
      toast.show(READY_TEXT, 'info', 6000);
    };
    const off = liveUpdate.subscribe(tryAnnounce);
    const poll = setInterval(tryAnnounce, 8000);
    tryAnnounce();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
      clearInterval(poll);
      off();
      offVisible();
    };
  }, [toast]);

  return null;
}
