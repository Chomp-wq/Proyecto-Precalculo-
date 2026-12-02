import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import s from './overlay.module.css';
import { cx } from './cx';

export type ToastKind = 'info' | 'success' | 'error';
interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}
export interface ToastApi {
  show: (text: string, kind?: ToastKind, ms?: number) => void;
}

const Ctx = createContext<ToastApi>({ show: () => {} });

/** Proveedor: envuelve la app una vez. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const show = useCallback((text: string, kind: ToastKind = 'info', ms = 3500) => {
    const id = next.current++;
    setItems((a) => [...a.slice(-2), { id, text, kind }]);
    setTimeout(() => setItems((a) => a.filter((t) => t.id !== id)), ms);
  }, []);
  const api = useMemo(() => ({ show }), [show]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {createPortal(
        <div className={s.toasts} aria-live="polite" role="status">
          {items.map((t) => (
            <div key={t.id} className={cx(s.toast, t.kind === 'success' && s.success, t.kind === 'error' && s.error)}>
              {t.text}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  return useContext(Ctx);
}
