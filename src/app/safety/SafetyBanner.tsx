/** Franja de avisos cuando el avance corre peligro: no se está guardando, o el reloj de la app va adelantado. */
import { useState } from 'react';
import { Button, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { useCopyBackup } from './useBackup';
import s from './safety.module.css';

export function SafetyBanner() {
  const engine = useEngine();
  const { safety } = useSnapshot();
  const toast = useToast();
  const backup = useCopyBackup();
  const [fixing, setFixing] = useState(false);
  const { storageFailing, clockAheadDays: days } = safety;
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
  return (
    <div className={s.banner} data-safety-banner="">
      {storageFailing && (
        <div className={s.row} role="alert">
          <p className={s.text}>
            <b>No se está guardando tu avance.</b> Libera espacio en el teléfono y guarda un respaldo.
          </p>
          <Button variant="secondary" onClick={() => void backup.copy()}>
            Copiar respaldo
          </Button>
        </div>
      )}
      {days > 0 && (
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
      {backup.dialog}
    </div>
  );
}
