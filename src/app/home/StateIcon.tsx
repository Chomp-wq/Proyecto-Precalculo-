import { Check, CircleDashed, Clock, Lock, Play, RotateCcw, Star } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/ui';
import { STATE_LABEL, type UiState } from './topicState';
import s from './shared.module.css';

const ICONS: Record<UiState, ReactNode> = {
  mastered: <Star size={18} aria-hidden={true} fill="currentColor" />,
  learned: <Check size={20} aria-hidden={true} strokeWidth={3} />,
  learning: <Play size={16} aria-hidden={true} fill="currentColor" />,
  ready: <CircleDashed size={20} aria-hidden={true} />,
  review: <RotateCcw size={18} aria-hidden={true} />,
  locked: <Lock size={17} aria-hidden={true} />,
  unavailable: <Clock size={18} aria-hidden={true} />,
};

/** Icono redondo con color por estado; el nombre del estado va como etiqueta accesible. */
export function StateIcon({ state, className }: { state: UiState; className?: string }) {
  return (
    <span className={cx(s.icon, s[state], className)} role="img" aria-label={STATE_LABEL[state]}>
      {ICONS[state]}
    </span>
  );
}

export interface TopicRowProps {
  state: UiState;
  title: string;
  subtitle?: string;
  onClick: () => void;
  /** Atenúa el título (bloqueado o próximamente). */
  dim?: boolean;
  trailing?: ReactNode;
}

/** Fila de tema para listas: icono de estado, título y subtítulo. */
export function TopicRow({ state, title, subtitle, onClick, dim, trailing }: TopicRowProps) {
  return (
    <button type="button" className={cx(s.row, dim && s.rowDim)} onClick={onClick}>
      <StateIcon state={state} />
      <span className={s.rowBody}>
        <span className={s.rowTitle}>{title}</span>
        {subtitle && <span className={s.rowSub}>{subtitle}</span>}
      </span>
      <span className={s.rowTrail}>{trailing ?? <ChevronRight size={20} aria-hidden={true} />}</span>
    </button>
  );
}

export { s as sharedStyles };
