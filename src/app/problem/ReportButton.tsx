import { Flag } from 'lucide-react';
import { useState } from 'react';
import type { ProblemRef } from '@/core/engine';
import type { StudentAnswer } from '@/core/types';
import { Button, Sheet } from '@/ui';
import { useEngine, useTrustedNow } from '../engine';
import { addReport } from './reports';
import s from './problem.module.css';

/** «Reportar este ejercicio»: solo se muestra cuando ya no queda una respuesta pendiente. */
export function ReportButton({ problemRef, answer }: { problemRef: ProblemRef; answer: StudentAnswer | null }) {
  const engine = useEngine();
  const now = useTrustedNow();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  if (sent)
    return (
      <p className={s.muted} role="status">
        Reporte guardado. Puedes compartirlo desde Ajustes.
      </p>
    );
  return (
    <div className={s.report}>
      <Button variant="ghost" size="sm" icon={<Flag size={16} aria-hidden={true} />} onClick={() => setOpen(true)}>
        Reportar este ejercicio
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Reportar este ejercicio">
        <div className={s.sheetBody}>
          <p className={s.muted}>Se guarda en este teléfono. No se envía nada solo: tú decides si lo compartes desde Ajustes.</p>
          <label htmlFor="report-note">¿Qué viste raro? (opcional)</label>
          <textarea id="report-note" className={s.note} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} data-allow-select="" />
          <Button
            block
            onClick={() => {
              addReport(engine, { at: now(), ref: problemRef, answer, note: note.trim() });
              setOpen(false);
              setSent(true);
            }}
          >
            Guardar reporte
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
