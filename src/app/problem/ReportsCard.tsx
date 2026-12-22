import { Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { copyText, shareText } from '@/platform/deviceFiles';
import { Button, Card, Dialog } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { REPORTS_KEY, readReports, reportsText } from './reports';
import s from './problem.module.css';

/** Ajustes: ejercicios reportados por quien estudia, para compartirlos o copiarlos (no dibuja nada si no hay). */
export function ReportsCard() {
  const engine = useEngine();
  useSnapshot(); // vuelve a leer cuando cambia el avance (p. ej. al restaurar un respaldo)
  const [, setDeleted] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState(false);
  const reports = readReports(engine);
  if (reports.length === 0) return null;

  const share = async () => {
    const text = reportsText(reports);
    setStatus('');
    setManual(false);
    if (await shareText('Ejercicios reportados', text)) return;
    if (await copyText(text)) setStatus('Copiado. Pégalo donde quieras enviarlo.');
    else setManual(true);
  };

  return (
    <Card aria-label="Ejercicios reportados">
      <div className={s.sheetBody}>
        <h2>Ejercicios reportados ({reports.length})</h2>
        <ul className={s.reportList}>
          {reports
            .slice()
            .reverse()
            .map((r, i) => (
              <li key={i}>
                <strong>{TOPIC_BY_ID.get(r.ref.topic)?.title ?? r.ref.topic}</strong>
                <div className={s.muted}>
                  {new Date(r.at).toLocaleDateString('es-MX')}
                  {r.note ? ` · ${r.note}` : ''}
                </div>
              </li>
            ))}
        </ul>
        <div className={s.reportBtns}>
          <Button variant="secondary" icon={<Share2 size={18} aria-hidden={true} />} onClick={() => void share()}>
            Compartir
          </Button>
          <Button variant="ghost" icon={<Trash2 size={18} aria-hidden={true} />} onClick={() => setConfirm(true)}>
            Borrar reportes
          </Button>
        </div>
        {status && (
          <p className={s.muted} role="status">
            {status}
          </p>
        )}
        {manual && (
          <>
            <label htmlFor="reports-text">Mantén presionado para seleccionar y copiar:</label>
            <textarea id="reports-text" className={s.note} readOnly value={reportsText(reports)} data-allow-select="" />
          </>
        )}
      </div>
      <Dialog
        open={confirm}
        title="¿Borrar los reportes?"
        confirmLabel="Borrar"
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          engine.setSetting(REPORTS_KEY, []);
          setConfirm(false);
          setDeleted((n) => n + 1);
        }}
      >
        Se borran de este teléfono. Tu avance no cambia.
      </Dialog>
    </Card>
  );
}
