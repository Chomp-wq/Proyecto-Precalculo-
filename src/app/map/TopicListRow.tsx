import { ChevronRight, GitBranch } from 'lucide-react';
import { cx } from '@/ui';
import { StateIcon } from '../home/StateIcon';
import type { UiState } from '../home/topicState';
import shared from '../home/shared.module.css';
import s from './map.module.css';

export interface TopicListRowProps {
  state: UiState;
  title: string;
  subtitle?: string;
  dim?: boolean;
  onOpen: () => void;
  /** Abre la vista de ruta de este tema. */
  onRoute?: () => void;
}

/** Fila de tema con dos acciones separadas: abrir (cuerpo) y «¿qué me falta?» (ruta). */
export function TopicListRow({ state, title, subtitle, dim, onOpen, onRoute }: TopicListRowProps) {
  return (
    <div className={s.listRow}>
      <button type="button" className={cx(shared.row, s.rowMain, dim && shared.rowDim)} onClick={onOpen}>
        <StateIcon state={state} />
        <span className={shared.rowBody}>
          <span className={shared.rowTitle}>{title}</span>
          {subtitle && <span className={shared.rowSub}>{subtitle}</span>}
        </span>
        {!onRoute && <ChevronRight size={20} aria-hidden={true} />}
      </button>
      {onRoute && (
        <button type="button" className={s.routeBtn} onClick={onRoute} aria-label={`Ver la ruta de ${title}`}>
          <GitBranch size={20} aria-hidden={true} />
        </button>
      )}
    </div>
  );
}
