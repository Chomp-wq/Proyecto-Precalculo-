/**
 * Evaluación inicial adaptativa (colocación) — funciones puras.
 *
 * Se mantiene una probabilidad de conocimiento `p` por tema. Cada respuesta se
 * incorpora como evidencia "suave" en escala logit: un acierto sube mucho el
 * tema y, con peso decreciente por distancia, sus ancestros; un fallo (o «No lo
 * sé todavía») baja mucho el tema y, con peso decreciente, sus descendientes.
 * La razón de verosimilitud ya incluye descuidos y aciertos por suerte.
 */
import type { KnowledgeGraph } from './graph';

export interface PlacementParams {
  maxQuestions: number;
  /** Un tema es «incierto» si lo < p < hi. */
  lo: number;
  hi: number;
  /** Log de la razón de verosimilitud para el propio tema. */
  llrCorrect: number;
  llrWrong: number;
  llrSkip: number;
  /** Peso de propagación a ancestros/descendientes a distancia 1 y su decaimiento por salto. */
  ancWeight: number;
  descWeight: number;
  decay: number;
  /** Umbral de p para dar un tema por dominado. */
  threshold: number;
  /** Se detiene si el mejor valor esperado es menor que esto. */
  minValue: number;
  /** Mínimo de preguntas antes de permitir terminar por falta de incertidumbre. */
  minQuestions: number;
  priorHigh: number;
  priorLow: number;
  /** Factor de penalización por repetir unidad (última pregunta / penúltima). */
  unitPenalty1: number;
  unitPenalty2: number;
  /** Al cerrar: un ancestro hereda `lift` veces la probabilidad de sus descendientes (conocer lo difícil implica conocer lo básico). */
  lift: number;
  /** Pendiente de la previa logit respecto a la profundidad relativa del tema. */
  priorSlope: number;
  /** Desviación de la previa del nivel global del estudiante (theta). */
  thetaSd: number;
  guess: number;
  slip: number;
}

export const PLACEMENT_PARAMS: PlacementParams = {
  maxQuestions: 30,
  lo: 0.15,
  hi: 0.85,
  llrCorrect: 2.9,
  llrWrong: -2.5,
  llrSkip: -3.2,
  ancWeight: 0.8,
  descWeight: 0.8,
  decay: 0.85,
  threshold: 0.5,
  minValue: 1.5,
  minQuestions: 8,
  priorHigh: 0.7,
  priorLow: 0.3,
  unitPenalty1: 0.8,
  unitPenalty2: 0.92,
  lift: 1,
  priorSlope: 3.5,
  thetaSd: 2.5,
  guess: 0.05,
  slip: 0.08,
};

export type PlacementResult = 'correct' | 'wrong' | 'skip';

export interface PlacementState {
  /** Índices de los temas evaluados (alcance de la meta). */
  scope: number[];
  /** Probabilidad por tema (largo = n temas del grafo; solo el alcance es relevante). */
  p: number[];
  /** Previa en logit por tema (depende de la profundidad). */
  base: number[];
  /** Evidencia propagada por tema, en logit. */
  ev: number[];
  /** Nivel global estimado del estudiante (desplaza la previa de todos los temas). */
  theta: number;
  asked: number[];
  results: PlacementResult[];
}

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clampP = (p: number) => Math.min(0.995, Math.max(0.005, p));

export function initPlacement(g: KnowledgeGraph, scope: Iterable<number>, prm: PlacementParams = PLACEMENT_PARAMS): PlacementState {
  const sc = [...scope].sort((a, b) => a - b);
  const p = new Array<number>(g.size).fill(0.5);
  const base = new Array<number>(g.size).fill(0);
  const mid = logit((prm.priorHigh + prm.priorLow) / 2);
  for (const i of sc) {
    base[i] = mid + prm.priorSlope * (0.5 - g.depth[i] / g.maxDepth) * 2;
    p[i] = clampP(sigmoid(base[i]));
  }
  return { scope: sc, p, base, ev: new Array<number>(g.size).fill(0), theta: 0, asked: [], results: [] };
}

/** Evidencia de un resultado sobre toda la red. */
export function applyResult(
  g: KnowledgeGraph,
  st: PlacementState,
  topic: number,
  result: PlacementResult,
  prm: PlacementParams = PLACEMENT_PARAMS,
  weight = 1,
): void {
  const inScope = new Set(st.scope);
  const llr = (result === 'correct' ? prm.llrCorrect : result === 'wrong' ? prm.llrWrong : prm.llrSkip) * weight;
  const bump = (i: number, w: number) => {
    st.ev[i] += llr * w;
  };
  bump(topic, 1);
  if (result === 'correct') {
    const r = g.ancestors(topic);
    for (let k = 0; k < r.idx.length; k++) if (inScope.has(r.idx[k])) bump(r.idx[k], prm.ancWeight * prm.decay ** (r.dist[k] - 1));
  } else {
    const r = g.descendants(topic);
    for (let k = 0; k < r.idx.length; k++) if (inScope.has(r.idx[k])) bump(r.idx[k], prm.descWeight * prm.decay ** (r.dist[k] - 1));
  }
  st.asked.push(topic);
  st.results.push(result);
  fitTheta(st, prm);
  for (const i of st.scope) st.p[i] = clampP(sigmoid(st.base[i] + st.theta + st.ev[i]));
}

/** Estima el nivel global (theta) por máxima verosimilitud con una previa normal, en una rejilla. */
function fitTheta(st: PlacementState, prm: PlacementParams): void {
  let best = 0;
  let bestLL = -Infinity;
  for (let th = -6; th <= 6.0001; th += 0.25) {
    let ll = -(th * th) / (2 * prm.thetaSd * prm.thetaSd);
    for (let k = 0; k < st.asked.length; k++) {
      const pk = prm.guess + (1 - prm.guess - prm.slip) * sigmoid(st.base[st.asked[k]] + th);
      ll += Math.log(st.results[k] === 'correct' ? pk : 1 - pk);
    }
    if (ll > bestLL) {
      bestLL = ll;
      best = th;
    }
  }
  st.theta = best;
}

export interface Candidate {
  topic: number;
  value: number;
}

/** Valor esperado de preguntar por cada tema aún no preguntado. */
export function rankQuestions(
  g: KnowledgeGraph,
  st: PlacementState,
  prm: PlacementParams = PLACEMENT_PARAMS,
  exclude?: ReadonlySet<number>,
): Candidate[] {
  const unc = new Uint8Array(g.size);
  const inScope = new Uint8Array(g.size);
  for (const i of st.scope) {
    inScope[i] = 1;
    if (st.p[i] > prm.lo && st.p[i] < prm.hi) unc[i] = 1;
  }
  const asked = new Set(st.asked);
  const lastUnits = st.asked.slice(-2).map((i) => g.unitOf[i]);
  const out: Candidate[] = [];
  for (const i of st.scope) {
    if (asked.has(i) || exclude?.has(i)) continue;
    let up = unc[i];
    let down = unc[i];
    const a = g.ancestors(i).idx;
    for (let k = 0; k < a.length; k++) up += unc[a[k]];
    const d = g.descendants(i).idx;
    for (let k = 0; k < d.length; k++) down += unc[d[k]] & inScope[d[k]];
    const p = st.p[i];
    let value = p * up + (1 - p) * down;
    const u = g.unitOf[i];
    if (lastUnits[lastUnits.length - 1] === u) value *= prm.unitPenalty1;
    else if (lastUnits.length > 1 && lastUnits[0] === u) value *= prm.unitPenalty2;
    out.push({ topic: i, value });
  }
  return out;
}

/** Siguiente tema a preguntar, o null si la evaluación ya terminó. */
export function nextQuestion(
  g: KnowledgeGraph,
  st: PlacementState,
  prm: PlacementParams = PLACEMENT_PARAMS,
  exclude?: ReadonlySet<number>,
): number | null {
  if (st.asked.length >= prm.maxQuestions) return null;
  let best: Candidate | null = null;
  for (const c of rankQuestions(g, st, prm, exclude)) {
    if (!best || c.value > best.value || (c.value === best.value && c.topic < best.topic)) best = c;
  }
  if (!best) return null;
  if (st.asked.length >= prm.minQuestions && best.value < prm.minValue) return null;
  return best.topic;
}

/**
 * Cierre consistente: dominado = p ≥ umbral y todos los prerrequisitos dominados.
 * `effPrereqs` son los prerrequisitos efectivos (los temas sin contenido son transparentes).
 */
export function finalizePlacement(
  g: KnowledgeGraph,
  st: PlacementState,
  prm: PlacementParams = PLACEMENT_PARAMS,
  effPrereqs: readonly (readonly number[])[] = g.prereqs,
): Set<number> {
  const inScope = new Set(st.scope);
  // Reparación hacia arriba: lo avanzado dominado implica dominados sus ancestros.
  const eff = st.p.slice();
  for (let k = g.topo.length - 1; k >= 0; k--) {
    const i = g.topo[k];
    if (!inScope.has(i)) continue;
    for (const p of effPrereqs[i]) if (inScope.has(p)) eff[p] = Math.max(eff[p], eff[i] * prm.lift);
  }
  const mastered = new Set<number>();
  for (const i of g.topo) {
    if (!inScope.has(i)) continue;
    if (eff[i] >= prm.threshold && effPrereqs[i].every((p) => mastered.has(p))) mastered.add(i);
  }
  return mastered;
}
