import { createPortal } from 'react-dom';
import { useId, type ReactNode } from 'react';
import s from './overlay.module.css';
import { cx } from './cx';
import { useModal } from './useModal';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
}

/** Hoja inferior modal. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const ref = useModal(open, onClose);
  const id = useId();
  if (!open) return null;
  return createPortal(
    <div className={cx(s.backdrop, s.sheetBackdrop)} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={s.sheet} role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} tabIndex={-1}>
        <div className={s.grab} aria-hidden="true" />
        {title && (
          <h2 id={id} className={s.sheetTitle}>
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
