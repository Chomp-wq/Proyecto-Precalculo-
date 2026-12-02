/**
 * Perfil de aprendizaje: adaptación continua a partir de resultados reales.
 *
 * Por modalidad se lleva una estimación tipo Beta de eficacia cuya previa nace de los
 * pesos declarados (≈ 8 pseudo-observaciones). El perfil efectivo mezcla la previa
 * declarada con la eficacia observada, cambia despacio y con histéresis.
 */
import type { Modality, ModalityWeights } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { MODALITY_LIST, type Outcome, type ProfileState } from './state';
import type { Approach, ModalityExplanation } from './types';

export const PRIOR_OBS = 8;
/** Cuánto pesa la eficacia relativa observada en el perfil efectivo. */
const GAMMA = 2.5;
/** Fracción del camino hacia el objetivo que se recorre en cada actualización. */
const RATE = 0.5;
/** Una modalidad desplaza a la principal solo si la supera por más de este margen relativo. */
const HYSTERESIS = 1.12;
/** Tiempo mínimo (ms) para considerar que un bloque se usó de verdad. */
export const MIN_BLOCK_MS = 6000;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function priorEfficacy(w: number): number {
  return clamp(0.5 + (w - 0.25) * 0.8, 0.2, 0.8);
}

export function efficacyOf(p: ProfileState, m: Modality): number {
  const r = priorEfficacy(p.declared[m]);
  const { s, f } = p.arms[m];
  return (PRIOR_OBS * r + s) / (PRIOR_OBS + s + f);
}

export function normalize(w: ModalityWeights): ModalityWeights {
  const sum = MODALITY_LIST.reduce((a, m) => a + w[m], 0) || 1;
  return { visual: w.visual / sum, auditory: w.auditory / sum, reading: w.reading / sum, kinesthetic: w.kinesthetic / sum };
}

export function rankModalities(w: ModalityWeights): Modality[] {
  return [...MODALITY_LIST].sort((a, b) => w[b] - w[a] || MODALITY_LIST.indexOf(a) - MODALITY_LIST.indexOf(b));
}

/** Pesos objetivo: previa declarada modulada por la eficacia relativa observada. */
export function targetWeights(p: ProfileState): ModalityWeights {
  const t = {} as ModalityWeights;
  for (const m of MODALITY_LIST) {
    const ratio = efficacyOf(p, m) / priorEfficacy(p.declared[m]);
    t[m] = p.declared[m] * ratio ** GAMMA;
  }
  return normalize(t);
}

/** Recalcula `effective` y la modalidad principal (con suavizado e histéresis). */
export function recomputeEffective(p: ProfileState): void {
  if (p.locks.modality) return;
  const target = targetWeights(p);
  const next = {} as ModalityWeights;
  for (const m of MODALITY_LIST) next[m] = p.effective[m] + RATE * (target[m] - p.effective[m]);
  let eff = normalize(next);
  const top = rankModalities(eff)[0];
  if (top !== p.primary && eff[top] < eff[p.primary] * HYSTERESIS) {
    // Sin ventaja clara: la principal actual sigue siéndolo.
    eff = normalize({ ...eff, [top]: eff[p.primary] * 0.995 });
    const r = rankModalities(eff)[0];
    if (r !== p.primary) eff = normalize({ ...eff, [p.primary]: eff[r] * 1.005 });
  } else {
    p.primary = top;
  }
  p.effective = eff;
}

/** Fija la modalidad principal a mano (bloquea su adaptación). */
export function fixModality(p: ProfileState, m: Modality): void {
  const rest = MODALITY_LIST.filter((x) => x !== m);
  const restSum = rest.reduce((a, x) => a + p.effective[x], 0) || 1;
  const eff = {} as ModalityWeights;
  eff[m] = 0.5;
  for (const x of rest) eff[x] = (0.5 * p.effective[x]) / restSum;
  p.effective = normalize(eff);
  p.primary = m;
  p.locks.modality = true;
}

/** Voto directo «me sirvió / no me sirvió» sobre un bloque. */
export function applyVote(p: ProfileState, m: Modality, helpful: boolean): void {
  if (helpful) p.arms[m].s += 1;
  else p.arms[m].f += 1;
  recomputeEffective(p);
}

/**
 * Atribuye el resultado de práctica de un tema a los bloques usados, ponderado por tiempo,
 * y adapta `approach` (práctica-primero / teoría-primero) con las señales acumuladas.
 */
export function attributeOutcome(p: ProfileState, usage: Record<string, number> | undefined, o: Outcome): void {
  const used = usage ? MODALITY_LIST.filter((m) => (usage[m] ?? 0) >= MIN_BLOCK_MS) : [];
  const total = used.reduce((a, m) => a + (usage![m] ?? 0), 0);
  if (used.length && total > 0) {
    for (const m of used) {
      const w = (usage![m] ?? 0) / total;
      p.arms[m].s += w * o.score;
      p.arms[m].f += w * (1 - o.score);
    }
  }
  p.observedTopics += 1;
  if (!p.locks.approach) {
    if (used.length === 0) {
      if (!o.failed && o.fast) p.approachSignals.fastNoTheory += 1;
      else if (o.failed || !o.firstOk) p.approachSignals.failNoTheory += 1;
    }
    const steps: Approach[] = ['theory-first', 'balanced', 'practice-first'];
    const at = steps.indexOf(p.approach);
    if (p.approachSignals.fastNoTheory >= 3 && p.approachSignals.fastNoTheory > p.approachSignals.failNoTheory) {
      p.approach = steps[Math.min(2, at + 1)];
      p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
    } else if (p.approachSignals.failNoTheory >= 3 && p.approachSignals.failNoTheory > p.approachSignals.fastNoTheory) {
      p.approach = steps[Math.max(0, at - 1)];
      p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
    }
  }
  recomputeEffective(p);
}

/** Modalidad poco probada que conviene sugerir de vez en cuando (no principal ni secundaria). */
export function exploreCandidate(p: ProfileState): Modality {
  const rank = rankModalities(p.effective);
  const rest = rank.slice(2);
  return [...rest].sort((a, b) => p.arms[a].s + p.arms[a].f - (p.arms[b].s + p.arms[b].f))[0];
}

export function explanations(p: ProfileState): ModalityExplanation[] {
  const rank = rankModalities(p.effective);
  return rank.map((m, i) => {
    const obs = p.arms[m].s + p.arms[m].f;
    const eff = obs >= 1 ? p.arms[m].s / obs : null;
    const name = MODALITY_INFO[m].name.toLowerCase();
    let reason: string;
    if (p.locks.modality && i === 0) reason = `Tú elegiste ${name} como tu forma preferida.`;
    else if (obs < 2) reason = i === 0
      ? `Es lo que dijiste que te funciona mejor (${name}); todavía tenemos pocos datos propios.`
      : `Según tu cuestionario; aún la hemos probado poco.`;
    else if (i === 0) reason = `Te ha funcionado: ${Math.round((eff ?? 0) * 100)} % de éxito en ${obs.toFixed(0)} temas donde la usaste.`;
    else if ((eff ?? 0) >= 0.6) reason = `También te ha ido bien (${Math.round((eff ?? 0) * 100)} %), por eso aparece como alternativa.`;
    else reason = `Con ella te ha ido menos bien (${Math.round((eff ?? 0) * 100)} %), así que queda como opción extra.`;
    return {
      modality: m,
      weight: p.effective[m],
      rank: i + 1,
      declared: p.declared[m],
      observations: obs,
      efficacy: eff,
      reason,
    };
  });
}
