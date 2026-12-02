import { createPortal } from 'react-dom';
import { useId, type ReactNode } from 'react';
import s from './overlay.module.css';
import { cx } from './cx';
import { useModal } from './useModal';
import { Button } from './Button';

export interface DialogProps {
  open: boolean;
  title: string;
  /** Texto o contenido del mensaje. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Si es true, el botón de confirmar es rojo. */
  destructive?: boolean;
  onConfirm: () => void;
  /** Si se omite, no hay botón de cancelar (diálogo informativo). */
  onCancel?: () => void;
}

/** Diálogo de confirmación. */
export function Dialog({ open, title, children, confirmLabel = 'Aceptar', cancelLabel = 'Cancelar', destructive, onConfirm, onCancel }: DialogProps) {
  const ref = useModal(open, onCancel ?? onConfirm);
  const id = useId();
  if (!open) return null;
  return createPortal(
    <div className={cx(s.backdrop, s.dialogBackdrop)}>
      <div ref={ref} className={s.dialog} role="alertdialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
        <h2 id={id} className={s.dialogTitle}>
          {title}
        </h2>
        <div className={s.dialogText}>{children}</div>
        <div className={s.dialogActions}>
          {onCancel && (
            <Button variant="ghost" onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
