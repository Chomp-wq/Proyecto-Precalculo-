import { AlertTriangle, CheckCircle2, CircleHelp, Info, LogOut, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { RichTextView } from '@/content-ui/richtext';
import type { RichText } from '@/core/types';
import { cx } from '@/ui';
import s from './problem.module.css';

export type FeedbackVerdict = 'correct' | 'incorrect' | 'almost' | 'invalid' | 'voided' | 'info';

export interface FeedbackPanelProps {
  verdict: FeedbackVerdict;
  /** Mensaje (texto enriquecido). Si falta, se usa uno por omisión según el veredicto. */
  message?: RichText;
  /** Título propio, si el del veredicto no describe lo que pasó. */
  title?: string;
  children?: ReactNode;
}

const META: Record<FeedbackVerdict, { title: string; text?: string; icon: ReactNode }> = {
  correct: { title: '¡Correcto!', icon: <CheckCircle2 size={22} aria-hidden={true} /> },
  incorrect: { title: 'No es correcto', icon: <XCircle size={22} aria-hidden={true} /> },
  almost: { title: 'Casi', icon: <CircleHelp size={22} aria-hidden={true} /> },
  invalid: {
    title: 'No pudimos leer tu respuesta',
    text: 'Revisa cómo la escribiste y vuelve a intentarlo. Esto no cuenta como error.',
    icon: <AlertTriangle size={22} aria-hidden={true} />,
  },
  voided: {
    title: 'Ejercicio anulado',
    text: 'Saliste de la app, así que ese ejercicio se anuló. Aquí tienes otro.',
    icon: <LogOut size={22} aria-hidden={true} />,
  },
  info: { title: 'Nota', icon: <Info size={22} aria-hidden={true} /> },
};

/** Cuadro de retroalimentación con color, icono y texto (nunca solo color). */
export function FeedbackPanel({ verdict, message, title, children }: FeedbackPanelProps) {
  const m = META[verdict];
  const text = message ?? m.text;
  return (
    <div
      className={cx(s.feedback, s[`fb_${verdict}`])}
      role={verdict === 'correct' || verdict === 'info' ? 'status' : 'alert'}
      data-verdict={verdict}
    >
      <div className={s.fbHead}>
        {m.icon}
        <strong>{title ?? m.title}</strong>
      </div>
      {text && (
        <div className={s.fbBody}>
          <RichTextView text={text} />
        </div>
      )}
      {children}
    </div>
  );
}
