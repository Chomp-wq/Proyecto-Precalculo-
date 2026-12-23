/** Franja de avisos cuando el avance corre peligro: no se está guardando, o el reloj de la app va adelantado. */
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { findRoute } from '../routes';
import { useCopyBackup } from './useBackup';
import s from './safety.module.css';

/** ¿Está abierto el teclado matemático? (su panel aparece y desaparece en cualquier parte del árbol). */
function useKeyboardOpen(watch: boolean): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!watch) return;
    const check = () => setOpen(!!document.querySelector('[data-kbd-dock]'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [watch]);
  return watch && open;
}

export function SafetyBanner() {
  const engine = useEngine();
  const { safety } = useSnapshot();
  const toast = useToast();
  const backup = useCopyBackup();
  const [fixing, setFixing] = useState(false);
  const { storageFailing, clockAheadDays: days } = safety;
  const { pathname } = useLocation();
  // En pantallas completas (ejercicios) no hay alto que sobre: una línea, y nada mientras se escribe.
  const compact = findRoute(pathname)?.chrome === 'none';
  const [openAt, setOpenAt] = useState('');
  const expanded = !compact || openAt === pathname;
  const hidden = useKeyboardOpen(compact && (storageFailing || days > 0));
  if (!storageFailing && days <= 0) return <>{backup.dialog}</>;
  const fix = async () => {
    setFixing(true);
    try {
      await engine.fixClock();
    } catch {
      toast.show('No pudimos corregir la fecha. Inténtalo otra vez.', 'error');
    } finally {
      setFixing(false);
    }
  };
  // Oculta solo a la vista: sigue en el árbol de accesibilidad y no se vuelve a anunciar al reaparecer.
  return (
    <>
      <div className={hidden ? s.srOnly : s.banner} data-safety-banner="" data-hidden={hidden ? '' : undefined}>
        {compact && (
          <div className={s.line}>
            <p className={s.text} role={expanded ? undefined : 'alert'}>
              <b>
                {storageFailing && days > 0
                  ? 'No se guarda tu avance y la fecha va adelantada.'
                  : storageFailing
                    ? 'No se está guardando tu avance.'
                    : `La fecha de la app va adelantada ${days} ${days === 1 ? 'día' : 'días'}.`}
              </b>
            </p>
            <button type="button" className={s.more} aria-expanded={expanded} onClick={() => setOpenAt(expanded ? '' : pathname)}>
              {expanded ? 'Ocultar' : 'Ver'}
            </button>
          </div>
        )}
        {expanded && storageFailing && (
          <div className={s.row} role="alert">
            <p className={s.text}>
              <b>No se está guardando tu avance.</b> Libera espacio en el teléfono y guarda un respaldo.
            </p>
            <Button variant="secondary" onClick={() => void backup.copy()}>
              Copiar respaldo
            </Button>
          </div>
        )}
        {expanded && days > 0 && (
          <div className={s.row} role="alert">
            <p className={s.text}>
              <b>
                La fecha de la app va {days} {days === 1 ? 'día' : 'días'} adelante de tu teléfono.
              </b>{' '}
              Al corregirla se recorren tus repasos; puede tocarte una comprobación.
            </p>
            <Button variant="secondary" loading={fixing} onClick={() => void fix()}>
              Corregir la fecha
            </Button>
          </div>
        )}
      </div>
      {backup.dialog}
    </>
  );
}
