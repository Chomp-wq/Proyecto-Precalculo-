import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import s from './layout.module.css';
import { cx } from './cx';
import { IconButton } from './IconButton';

export interface TopBarProps {
  title?: string;
  /** Si se da, muestra el botón atrás. */
  onBack?: () => void;
  /** Acciones a la derecha (normalmente `IconButton`). */
  actions?: ReactNode;
}

export function TopBar({ title, onBack, actions }: TopBarProps) {
  return (
    <header className={s.topbar}>
      <div className={s.topInner}>
        {onBack && <IconButton label="Atrás" icon={<ArrowLeft size={22} aria-hidden={true} />} onClick={onBack} />}
        <h1 className={cx(s.topTitle, !onBack && s.topTitleNoBack)}>{title}</h1>
        {actions && <div className={s.topActions}>{actions}</div>}
      </div>
    </header>
  );
}
