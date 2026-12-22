/** Aviso en Inicio: hay avance que perder y hace tiempo que no se respalda. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card } from '@/ui';
import { useEngine, useTrustedNow } from '../engine';
import { useCopyBackup } from '../safety/useBackup';
import s from './home.module.css';

const LATER = 'backupLater';
const WEEK = 7 * 86400000;

/** Se deja siempre montado: el diálogo con el código debe seguir aunque el aviso ya no toque. */
export function BackupDueCard({ show }: { show: boolean }) {
  const engine = useEngine();
  const navigate = useNavigate();
  const now = useTrustedNow();
  const backup = useCopyBackup();
  const [hidden, setHidden] = useState(() => now() - (engine.getSetting<number>(LATER) ?? -WEEK) < WEEK);
  if (!show || hidden) return backup.dialog;
  return (
    <Card className={s.notice} aria-labelledby="home-backup">
      <h2 id="home-backup" className={s.h2}>
        Guarda un respaldo
      </h2>
      <p>Tu avance vive solo en este teléfono. Con un respaldo lo recuperas si lo cambias o reinstalas la app.</p>
      <div className={s.actions}>
        <Button variant="secondary" onClick={() => void backup.copy()}>
          Copiar respaldo
        </Button>
        <Button variant="ghost" onClick={() => navigate('/ajustes', { state: { section: 'backup' } })}>
          Ver opciones
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            engine.setSetting(LATER, now());
            setHidden(true);
          }}
        >
          Ahora no
        </Button>
      </div>
      {backup.dialog}
    </Card>
  );
}
