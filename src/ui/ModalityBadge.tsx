import { BookOpen, Eye, Hand, Headphones } from 'lucide-react';
import type { ComponentType } from 'react';
import type { Modality } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { cx } from './cx';
import s from './display.module.css';

export const MODALITY_ICON: Record<Modality, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  visual: Eye,
  auditory: Headphones,
  reading: BookOpen,
  kinesthetic: Hand,
};

export const MODALITY_CLASS: Record<Modality, string> = {
  visual: s.mVisual,
  auditory: s.mAuditory,
  reading: s.mReading,
  kinesthetic: s.mKinesthetic,
};

export interface ModalityBadgeProps {
  modality: Modality;
  /** Solo el icono (con nombre accesible). */
  compact?: boolean;
  className?: string;
}

export function ModalityBadge({ modality, compact, className }: ModalityBadgeProps) {
  const Icon = MODALITY_ICON[modality];
  const name = MODALITY_INFO[modality].name;
  return (
    <span className={cx(s.modBadge, MODALITY_CLASS[modality], compact && s.compact, className)} aria-label={compact ? name : undefined}>
      <Icon size={18} aria-hidden={true} />
      {!compact && name}
    </span>
  );
}
