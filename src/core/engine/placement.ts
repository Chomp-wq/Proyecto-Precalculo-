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
  /** Desviación del desplazamiento propio de cada unidad (los temas de una unidad se parecen). */
  unitSd: number;
  /** Presupuesto de preguntas: `minBudget + scope / budgetDiv`, acotado a [minBudget, maxBudget]. */
  minBudget: number;
  maxBudget: number;
  budgetDiv: number;
}

export const PLACEMENT_PARAMS: PlacementParams = {
  maxQuestions: 35,
  lo: 0.15,
  hi: 0.85,
  llrCorrect: 2.9,
  llrWrong: -2.5,
  llrSkip: -3.2,
  ancWeight: 0.8,
  descWeight: 0.8,
  decay: 0.85,
  threshold: 0.6,
  minValue: 0.3,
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
  unitSd: 2.2,
  minBudget: 22,
  maxBudget: 35,
  budgetDiv: 30,
};

/** Máximo de preguntas según el tamaño del alcance (≈ 28 con 188 temas, 34 con 371). */
export function questionBudget(scopeSize: number, prm: PlacementParams = PLACEMENT_PARAMS): number {
  return Math.round(Math.min(prm.maxBudget, Math.max(prm.minBudget, prm.minBudget + scopeSize / prm.budgetDiv)));
}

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
  /** Unidad (índice) de cada tema y desplazamiento estimado de cada unidad. */
  unitIdx: number[];
  unitOff: number[];
  /** Máximo de preguntas de esta evaluación. */
  max: number;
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
  const names = [...new Set(g.unitOf)];
  const unitIdx = g.unitOf.map((u) => names.indexOf(u));
  return {
    scope: sc,
    p,
    base,
    ev: new Array<number>(g.size).fill(0),
    theta: 0,
    unitIdx,
    unitOff: new Array<number>(names.length).fill(0),
    max: questionBudget(sc.length, prm),
    asked: [],
    results: [],
  };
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
  for (const i of st.scope) st.p[i] = clampP(sigmoid(st.base[i] + st.theta + st.unitOff[st.unitIdx[i]] + st.ev[i]));
  enforceMonotone(g, st, inScope);
}

/**
 * Coherencia con el grafo: quien domina un tema domina sus prerrequisitos, y quien falla uno no domina lo que depende de él.
 * Cada p se acota entre el máximo de sus descendientes (piso) y el mínimo de sus ancestros (techo), a cualquier distancia.
 * Si hay conflicto (un acierto «por suerte» frente a un descuido) se deja en el punto medio: queda incierto y se vuelve a preguntar.
 */
function enforceMonotone(g: KnowledgeGraph, st: PlacementState, inScope: ReadonlySet<number>): void {
  const own = st.p.slice();
  for (const i of st.scope) {
    let floor = 0;
    const d = g.descendants(i);
    for (let k = 0; k < d.idx.length; k++) if (inScope.has(d.idx[k]) && own[d.idx[k]] > floor) floor = own[d.idx[k]];
    let ceil = 1;
    const a = g.ancestors(i);
    for (let k = 0; k < a.idx.length; k++) if (inScope.has(a.idx[k]) && own[a.idx[k]] < ceil) ceil = own[a.idx[k]];
    const o = own[i];
    st.p[i] = clampP(floor > ceil ? (floor + ceil) / 2 : Math.min(ceil, Math.max(floor, o)));
  }
}

/**
 * Estima el nivel global (theta) y el desplazamiento de cada unidad por máxima verosimilitud con previas normales,
 * en una rejilla y por coordenadas (2 vueltas). Un acierto o fallo informa a la unidad entera, no solo al tema.
 */
function fitTheta(st: PlacementState, prm: PlacementParams): void {
  const n = st.asked.length;
  const lik = (k: number, x: number) => {
    const pk = prm.guess + (1 - prm.guess - prm.slip) * sigmoid(x);
    return Math.log(st.results[k] === 'correct' ? pk : 1 - pk);
  };
  const byUnit = new Map<number, number[]>();
  for (let k = 0; k < n; k++) {
    const u = st.unitIdx[st.asked[k]];
    let l = byUnit.get(u);
    if (!l) byUnit.set(u, (l = []));
    l.push(k);
  }
  for (let round = 0; round < 2; round++) {
    let best = 0;
    let bestLL = -Infinity;
    for (let th = -6; th <= 6.0001; th += 0.25) {
      let ll = -(th * th) / (2 * prm.thetaSd * prm.thetaSd);
      for (let k = 0; k < n; k++) ll += lik(k, st.base[st.asked[k]] + th + st.unitOff[st.unitIdx[st.asked[k]]]);
      if (ll > bestLL) {
        bestLL = ll;
        best = th;
      }
    }
    st.theta = best;
    for (const [u, ks] of byUnit) {
      let bu = 0;
      let buLL = -Infinity;
      for (let o = -5; o <= 5.0001; o += 0.25) {
        let ll = -(o * o) / (2 * prm.unitSd * prm.unitSd);
        for (const k of ks) ll += lik(k, st.base[st.asked[k]] + st.theta + o);
        if (ll > buLL) {
          buLL = ll;
          bu = o;
        }
      }
      st.unitOff[u] = bu;
    }
  }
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
  if (st.asked.length >= st.max) return null;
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
