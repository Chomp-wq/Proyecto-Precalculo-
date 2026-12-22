/**
 * Plan de hoy, meta diaria, racha con día de gracia, evolución semanal, puntos fuertes y ritmo real.
 * Funciones puras sobre el estado: la instantánea las llama al construirse.
 */
import { DAY_MS } from './srs';
import type { DayRecord } from './state';
import type { DailyGoal, DailyProgress, PaceView, UnitStat, WeekStat } from './types';

export const DAILY_GOAL_KEY = 'dailyGoal';
export const DEFAULT_DAILY_GOAL: DailyGoal = { kind: 'minutes', n: 10 };
export const MINUTE_CHOICES = [5, 10, 20] as const;
export const EXERCISE_CHOICES = [5, 10, 20] as const;

/** Lee la meta diaria guardada en los ajustes (tolera valores raros). */
export function readDailyGoal(raw: unknown): DailyGoal {
  const g = raw as Partial<DailyGoal> | null | undefined;
  if (g && (g.kind === 'minutes' || g.kind === 'exercises') && typeof g.n === 'number' && g.n >= 1 && g.n <= 240) {
    return { kind: g.kind, n: Math.round(g.n) };
  }
  return { ...DEFAULT_DAILY_GOAL };
}

export function dailyProgress(goal: DailyGoal, today: DayRecord | undefined): DailyProgress {
  const done = goal.kind === 'minutes' ? Math.floor(today?.minutes ?? 0) : (today?.exercises ?? 0);
  // `pct` usa los minutos exactos para que la barra avance de forma continua.
  const exact = goal.kind === 'minutes' ? (today?.minutes ?? 0) : done;
  return { goal, done, pct: Math.min(1, exact / goal.n), reached: exact >= goal.n };
}

const active = (days: Record<string, DayRecord>, d: number) => (days[String(d)]?.exercises ?? 0) > 0;

/**
 * Racha de días con práctica. Un día sin practicar se perdona («día de gracia») como máximo una vez por semana:
 * dos días perdonados deben estar separados por al menos 7 días. Hoy sin practicar todavía no cuenta como falta.
 */
export function computeStreak(days: Record<string, DayRecord>, today: number): { streak: number; graceDay: number | null } {
  let d = active(days, today) ? today : today - 1;
  let streak = 0;
  let graceDay: number | null = null;
  let lastForgiven: number | null = null;
  for (let guard = 0; guard < 400; guard++, d--) {
    if (active(days, d)) streak++;
    else if (lastForgiven === null || lastForgiven - d >= 7) {
      // Solo se perdona si hay racha anterior que conservar.
      if (!active(days, d - 1)) break;
      lastForgiven = d;
      graceDay ??= d;
    } else break;
  }
  return { streak, graceDay };
}

/** Últimas `n` semanas (7 días cada una), de la más antigua a la más reciente. */
export function weeklyStats(days: Record<string, DayRecord>, today: number, n = 8): WeekStat[] {
  const out: WeekStat[] = [];
  for (let w = n - 1; w >= 0; w--) {
    let minutes = 0;
    let exercises = 0;
    let correct = 0;
    let activeDays = 0;
    for (let k = 0; k < 7; k++) {
      const r = days[String(today - w * 7 - k)];
      if (!r) continue;
      minutes += r.minutes;
      exercises += r.exercises;
      correct += r.correct;
      if (r.exercises > 0) activeDays++;
    }
    const end = today - w * 7;
    out.push({
      endDay: end,
      date: new Date(end * DAY_MS).toISOString().slice(0, 10),
      minutes: Math.round(minutes * 10) / 10,
      exercises,
      accuracy: exercises ? correct / exercises : 0,
      activeDays,
    });
  }
  return out;
}

/** Unidades con mejor y peor desempeño (mínimo de ejercicios para opinar). */
export function unitStrengths(
  units: Record<string, { n: number; ok: number }>,
  minN = 6,
): { strong: UnitStat[]; weak: UnitStat[] } {
  const all: UnitStat[] = Object.entries(units)
    .filter(([, u]) => u.n >= minN)
    .map(([unit, u]) => ({ unit, n: u.n, accuracy: u.ok / u.n }));
  const strong = all
    .filter((u) => u.accuracy >= 0.8)
    .sort((a, b) => b.accuracy - a.accuracy || b.n - a.n)
    .slice(0, 3);
  const weak = all
    .filter((u) => u.accuracy < 0.8)
    .sort((a, b) => a.accuracy - b.accuracy || b.n - a.n)
    .slice(0, 3);
  return { strong, weak };
}

/** Ritmo real: temas nuevos por semana en las últimas 4 semanas (mínimo 7 días de ventana) y tiempo estimado para la meta. */
export function paceOf(days: Record<string, DayRecord>, today: number, firstDay: number, remaining: number): PaceView {
  const window = Math.max(7, Math.min(28, today - firstDay + 1));
  let learned = 0;
  for (let k = 0; k < window; k++) learned += days[String(today - k)]?.learned ?? 0;
  const perDay = learned / window;
  return {
    learnedPerWeek: Math.round(perDay * 7 * 10) / 10,
    remaining,
    etaDays: remaining === 0 ? 0 : perDay > 0 ? Math.ceil(remaining / perDay) : null,
    windowDays: window,
  };
}
