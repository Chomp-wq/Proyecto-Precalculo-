/**
 * Perfil de aprendizaje: adaptación continua a partir de resultados reales.
 *
 * Cada tema practicado aporta a los formatos usados la diferencia «resultado − esperado», repartida por tiempo,
 * en general y por área. Peso = cuestionario^q · exp(G · efecto), donde `q` diluye el cuestionario conforme hay
 * datos propios. La principal solo cambia con ventaja clara y tras un periodo de calma, así que el ruido (o la
 * falta de datos nuevos) no la mueve.
 */
import type { Modality, ModalityWeights } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { emptyFormats, MODALITY_LIST, type FormatEvidence, type Outcome, type ProfileState, type Usage } from './state';
import type { Approach, Area, ModalityExplanation, Pacing } from './types';

export const PRIOR_OBS = 8;
/** Cuánto pesa la diferencia «resultado − esperado» en los pesos. */
const GAIN = 6;
/** Pseudo-observaciones neutras que encogen el efecto de cada formato. */
const SHRINK = 4;
/** Temas con datos a los que el cuestionario pesa la mitad. */
const PRIOR_HALF = 6;
/** Olvido por observación. */
const FORGET = 0.99;
/** Para cambiar de principal: ventaja en puntaje, en efecto, datos mínimos y temas de calma. */
const MARGIN = 0.15;
const MIN_EFFECT = 0.05;
const MIN_OBS = 2;
const CALM_TOPICS = 6;
/** Área: encogimiento hacia lo general y lo que se exige para separarse de él. */
const AREA_SHRINK = 4;
const AREA_MIN_OBS = 4;
const AREA_MIN_EFFECT = 0.18;
/** Qué tanto por debajo de lo esperado cuenta como señal contra el modo «panorama». */
const PACING_MIN_DIFF = -0.15;
/** Tiempo mínimo (ms) para considerar que un bloque se usó de verdad. */
export const MIN_BLOCK_MS = 6000;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export interface ProfileChange {
  kind: 'modality' | 'area' | 'approach' | 'pacing';
  prev: string;
  next: string;
  area?: Area;
  /** El área vuelve a la general. */
  back?: boolean;
}

export type ChangeGate = (kind: ProfileChange['kind']) => boolean;
const ALWAYS: ChangeGate = () => true;

export function normalize(w: ModalityWeights): ModalityWeights {
  const sum = MODALITY_LIST.reduce((a, m) => a + w[m], 0) || 1;
  return { visual: w.visual / sum, auditory: w.auditory / sum, reading: w.reading / sum, kinesthetic: w.kinesthetic / sum };
}

export function rankModalities(w: ModalityWeights): Modality[] {
  return [...MODALITY_LIST].sort((a, b) => w[b] - w[a] || MODALITY_LIST.indexOf(a) - MODALITY_LIST.indexOf(b));
}

/** Diferencia media de todos los formatos: se compara contra ella, así que un sesgo de «lo esperado» no pesa. */
function meanDiff(f: FormatEvidence): number {
  const n = MODALITY_LIST.reduce((a, m) => a + f[m].n, 0);
  return n ? MODALITY_LIST.reduce((a, m) => a + f[m].d, 0) / n : 0;
}

const effectOf = (f: FormatEvidence, m: Modality) => (f[m].d - f[m].n * meanDiff(f)) / (f[m].n + SHRINK);

function areaEffect(p: ProfileState, area: Area, m: Modality): number {
  const a = p.areaFx[area]?.[m];
  const own = a ? a.d - a.n * meanDiff(p.areaFx[area]!) : 0;
  return (own + AREA_SHRINK * effectOf(p.fx, m)) / ((a?.n ?? 0) + AREA_SHRINK);
}

/** Exponente del cuestionario: 1 sin datos propios, tiende a 0 conforme se acumulan. */
function priorPower(p: ProfileState): number {
  return PRIOR_HALF / (PRIOR_HALF + MODALITY_LIST.reduce((a, m) => a + p.fx[m].n, 0));
}

function scoreOf(p: ProfileState, m: Modality, effect: number): number {
  return priorPower(p) * Math.log(Math.max(p.declared[m], 0.01)) + GAIN * effect;
}

/** Pesos objetivo: cuestionario diluido por los datos, modulado por el efecto observado. */
export function targetWeights(p: ProfileState): ModalityWeights {
  const t = {} as ModalityWeights;
  for (const m of MODALITY_LIST) t[m] = Math.exp(scoreOf(p, m, effectOf(p.fx, m)));
  return normalize(t);
}

/** Recalcula `effective` y, si hay ventaja clara y ya pasó la calma, cambia la principal. */
export function recomputeEffective(p: ProfileState, gate: ChangeGate = ALWAYS): ProfileChange[] {
  if (p.locks.modality) return [];
  const changes: ProfileChange[] = [];
  const target = targetWeights(p);
  const scores = {} as ModalityWeights;
  for (const m of MODALITY_LIST) scores[m] = scoreOf(p, m, effectOf(p.fx, m));
  const best = rankModalities(scores)[0];
  if (
    best !== p.primary &&
    p.fx[best].n >= MIN_OBS &&
    scores[best] - scores[p.primary] > MARGIN &&
    effectOf(p.fx, best) - effectOf(p.fx, p.primary) > MIN_EFFECT &&
    (p.lastSwitch === null || p.observedTopics - p.lastSwitch >= CALM_TOPICS) &&
    gate('modality')
  ) {
    changes.push({ kind: 'modality', prev: p.primary, next: best });
    p.primary = best;
    p.lastSwitch = p.observedTopics;
  }
  // La principal siempre encabeza los pesos visibles.
  const top = Math.max(...MODALITY_LIST.map((m) => target[m]));
  p.effective = normalize(target[p.primary] < top ? { ...target, [p.primary]: top * 1.005 } : target);
  return changes;
}

/** Modalidad que va primero (en un área o en general). */
export function areaPrimaryOf(p: ProfileState, area?: Area): Modality {
  const own = area && !p.locks.modality && !p.areaLocks[area] ? p.areaPrimary[area] : undefined;
  return own ?? rankModalities(p.effective)[0];
}

/** ¿El área necesita un formato distinto del general (o ya no)? */
function updateArea(p: ProfileState, area: Area, gate: ChangeGate): ProfileChange[] {
  if (p.locks.modality || p.areaLocks[area]) return [];
  const general = rankModalities(p.effective)[0];
  const own = p.areaPrimary[area];
  const scores = {} as ModalityWeights;
  for (const m of MODALITY_LIST) scores[m] = scoreOf(p, m, areaEffect(p, area, m));
  if (own) {
    if (own === general) delete p.areaPrimary[area];
    else if (scores[general] >= scores[own] && gate('area')) {
      delete p.areaPrimary[area];
      return [{ kind: 'area', prev: own, next: general, area, back: true }];
    }
    return [];
  }
  const best = rankModalities(scores)[0];
  if (
    best === general ||
    (p.areaFx[area]?.[best].n ?? 0) < AREA_MIN_OBS ||
    scores[best] - scores[general] <= MARGIN ||
    areaEffect(p, area, best) - areaEffect(p, area, general) <= AREA_MIN_EFFECT ||
    !gate('area')
  ) {
    return [];
  }
  p.areaPrimary[area] = best;
  return [{ kind: 'area', prev: general, next: best, area }];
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

/** Olvida lo aprendido sobre formatos, orden y ritmo (cuestionario repetido o avance reiniciado). */
export function resetFormats(p: ProfileState): void {
  p.arms = { visual: { s: 0, f: 0 }, auditory: { s: 0, f: 0 }, reading: { s: 0, f: 0 }, kinesthetic: { s: 0, f: 0 } };
  p.fx = emptyFormats();
  p.areaFx = {};
  p.areaPrimary = {};
  p.areaLocks = {};
  p.lastSwitch = null;
  p.stepSignals = [];
  p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
  p.observedTopics = 0;
  p.usage = {};
  p.outcomes = {};
}

function observe(f: FormatEvidence, m: Modality, weight: number, diff: number): void {
  f[m] = { d: f[m].d * FORGET + weight * diff, n: f[m].n * FORGET + weight };
}

/** Voto directo «me sirvió / no me sirvió» sobre un bloque. */
export function applyVote(p: ProfileState, m: Modality, helpful: boolean, area: Area, gate: ChangeGate = ALWAYS): ProfileChange[] {
  if (helpful) p.arms[m].s += 1;
  else p.arms[m].f += 1;
  // Un voto es una preferencia FRENTE a los demás formatos: lo que gana este lo ceden, repartido, los otros.
  const diff = helpful ? 0.35 : -0.35;
  for (const f of [p.fx, (p.areaFx[area] ??= emptyFormats())]) {
    for (const x of MODALITY_LIST) observe(f, x, x === m ? 0.5 : 0.5 / 3, x === m ? diff : -diff);
  }
  return [...recomputeEffective(p, gate), ...updateArea(p, area, gate)];
}

/** 'practice-first' / 'teoría-primero' con las señales acumuladas sin teoría y con ella. */
function updateApproach(p: ProfileState, noTheory: boolean, o: Outcome, gate: ChangeGate): ProfileChange[] {
  if (p.locks.approach) return [];
  if (noTheory) {
    if (!o.failed && o.fast) p.approachSignals.fastNoTheory += 1;
    else if (o.failed || !o.firstOk) p.approachSignals.failNoTheory += 1;
  }
  const { fastNoTheory: fast, failNoTheory: fail } = p.approachSignals;
  const dir = fast >= 3 && fast > fail ? 1 : fail >= 3 && fail > fast ? -1 : 0;
  if (!dir) return [];
  const steps: Approach[] = ['theory-first', 'balanced', 'practice-first'];
  const next = steps[clamp(steps.indexOf(p.approach) + dir, 0, 2)];
  if (next !== p.approach && !gate('approach')) return [];
  p.approachSignals = { fastNoTheory: 0, failNoTheory: 0 };
  if (next === p.approach) return [];
  const prev = p.approach;
  p.approach = next;
  return [{ kind: 'approach', prev, next }];
}

/** Ritmo: 3 de las últimas 4 señales contrarias al modo actual lo cambian. */
function updatePacing(p: ProfileState, usage: Usage | undefined, o: Outcome, diff: number, gate: ChangeGate): ProfileChange[] {
  if (p.locks.pacing) return [];
  let signal: boolean;
  const steps = usage?.steps;
  // Fallar el primero es común: solo cuenta si vio la lección y le fue claramente peor de lo esperado.
  if (p.pacing === 'global') {
    if (!usage) return [];
    signal = !o.firstOk && diff < PACING_MIN_DIFF;
  } else if (steps && steps.total > 1) signal = steps.seen < steps.total / 2 && !o.failed && o.firstOk;
  else return [];
  p.stepSignals = [...p.stepSignals, signal].slice(-4);
  if (p.stepSignals.filter(Boolean).length < 3 || !gate('pacing')) return [];
  const prev: Pacing = p.pacing;
  p.pacing = prev === 'global' ? 'sequential' : 'global';
  p.stepSignals = [];
  return [{ kind: 'pacing', prev, next: p.pacing }];
}

/**
 * Atribuye el resultado de práctica de un tema a los bloques usados, ponderado por tiempo, y adapta el orden y el
 * ritmo. Devuelve los cambios hechos, para avisarlos.
 */
export function attributeOutcome(p: ProfileState, usage: Usage | undefined, o: Outcome, area: Area, gate: ChangeGate = ALWAYS): ProfileChange[] {
  const ms = usage?.ms ?? {};
  const used = MODALITY_LIST.filter((m) => (ms[m] ?? 0) >= MIN_BLOCK_MS);
  const total = used.reduce((a, m) => a + ms[m]!, 0);
  // Los resultados guardados por versiones anteriores no traen lo esperado.
  const diff = (o.result ?? o.score) - (o.expected ?? 0.7);
  for (const m of used) {
    const w = ms[m]! / total;
    p.arms[m].s += w * o.score;
    p.arms[m].f += w * (1 - o.score);
    observe(p.fx, m, w, diff);
    observe((p.areaFx[area] ??= emptyFormats()), m, w, diff);
  }
  p.observedTopics += 1;
  return [
    ...updateApproach(p, used.length === 0, o, gate),
    ...updatePacing(p, usage, o, diff, gate),
    ...recomputeEffective(p, gate),
    ...updateArea(p, area, gate),
  ];
}

/** De las modalidades disponibles, la menos probada hasta ahora (a igualdad, la de mayor peso). */
export function exploreCandidate(p: ProfileState, pool: Modality[]): Modality {
  return [...pool].sort((a, b) => p.arms[a].s + p.arms[a].f - (p.arms[b].s + p.arms[b].f) || p.effective[b] - p.effective[a])[0];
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
    else if (i === 0) reason = (eff ?? 0) >= 0.6
      ? `Te ha funcionado: ${Math.round((eff ?? 0) * 100)} % de éxito en ${obs.toFixed(0)} temas donde la usaste.`
      : 'Es con la que mejor te va, tomando en cuenta la dificultad de cada tema.';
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
