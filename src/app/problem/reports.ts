import { APP_VERSION } from '@/config/release';
import type { Engine, ProblemRef } from '@/core/engine';
import type { StudentAnswer } from '@/core/types';

/** Ajuste donde se guardan los ejercicios reportados (no se envían solos). */
export const REPORTS_KEY = 'reports';
export const REPORTS_MAX = 50;

export interface Report {
  at: number;
  ref: ProblemRef;
  version: string;
  note: string;
  answer: StudentAnswer | null;
}

export function readReports(engine: Engine): Report[] {
  const raw = engine.getSetting<unknown>(REPORTS_KEY);
  // Puede venir de un respaldo: solo se toma lo que tiene forma de reporte.
  return Array.isArray(raw) ? (raw as Report[]).filter((r) => !!r && typeof r.ref?.topic === 'string') : [];
}

export function addReport(engine: Engine, r: Omit<Report, 'version'>): void {
  engine.setSetting(REPORTS_KEY, [...readReports(engine), { ...r, version: APP_VERSION }].slice(-REPORTS_MAX));
}

/** Texto para compartir: trae lo necesario para volver a generar cada ejercicio. */
export function reportsText(reports: Report[]): string {
  const blocks = reports.map((r) =>
    [
      `Tema: ${r.ref.topic}`,
      `Nivel: ${r.ref.level}`,
      `Semilla: ${r.ref.seed}`,
      `Variante: ${r.ref.variant ?? '-'}`,
      `Versión: ${r.version}`,
      `Respuesta: ${r.answer === null ? '-' : JSON.stringify(r.answer)}`,
      `Nota: ${r.note || '-'}`,
    ].join('\n'),
  );
  return `Ejercicios reportados en Dominio\n\n${blocks.join('\n\n')}`;
}
