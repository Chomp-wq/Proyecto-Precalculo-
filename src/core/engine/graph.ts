/**
 * Grafo de prerrequisitos indexado por entero, con cierres transitivos
 * precalculados de forma perezosa. Es inmutable: se construye una vez.
 */
import { TOPICS, TOPIC_BY_ID, topicsOfCourse } from '@/curriculum/curriculum';
import type { CourseId } from '@/core/types';

export interface Reach {
  idx: Int32Array;
  /** Distancia mínima (en aristas) a cada elemento de `idx`. */
  dist: Int32Array;
}

export class KnowledgeGraph {
  readonly ids: string[];
  readonly index: Map<string, number>;
  readonly prereqs: number[][];
  readonly dependents: number[][];
  /** Orden topológico (prerrequisitos primero). */
  readonly topo: number[];
  /** Longitud del camino más largo desde una raíz. */
  readonly depth: number[];
  readonly maxDepth: number;
  readonly unitOf: string[];
  private anc: (Reach | undefined)[];
  private desc: (Reach | undefined)[];

  constructor() {
    this.ids = TOPICS.map((t) => t.id);
    this.index = new Map(this.ids.map((id, i) => [id, i]));
    const n = this.ids.length;
    this.prereqs = TOPICS.map((t) => t.prereqs.map((p) => this.index.get(p)!));
    this.dependents = Array.from({ length: n }, () => [] as number[]);
    this.prereqs.forEach((ps, i) => ps.forEach((p) => this.dependents[p].push(i)));
    this.unitOf = TOPICS.map((t) => t.unit);
    // Kahn
    const indeg = this.prereqs.map((p) => p.length);
    const queue: number[] = [];
    indeg.forEach((d, i) => d === 0 && queue.push(i));
    this.topo = [];
    this.depth = new Array(n).fill(0);
    for (let h = 0; h < queue.length; h++) {
      const i = queue[h];
      this.topo.push(i);
      for (const d of this.dependents[i]) {
        this.depth[d] = Math.max(this.depth[d], this.depth[i] + 1);
        if (--indeg[d] === 0) queue.push(d);
      }
    }
    if (this.topo.length !== n) throw new Error('El grafo de prerrequisitos tiene ciclos');
    this.maxDepth = Math.max(1, ...this.depth);
    this.anc = new Array(n);
    this.desc = new Array(n);
  }

  get size(): number {
    return this.ids.length;
  }

  idx(id: string): number {
    const i = this.index.get(id);
    if (i === undefined) throw new Error(`Tema desconocido: ${id}`);
    return i;
  }

  has(id: string): boolean {
    return this.index.has(id);
  }

  private reach(start: number, edges: number[][]): Reach {
    const dist = new Map<number, number>();
    let frontier = [start];
    let d = 0;
    while (frontier.length) {
      d++;
      const next: number[] = [];
      for (const i of frontier) {
        for (const j of edges[i]) {
          if (!dist.has(j)) {
            dist.set(j, d);
            next.push(j);
          }
        }
      }
      frontier = next;
    }
    const entries = [...dist.entries()];
    return { idx: Int32Array.from(entries, (e) => e[0]), dist: Int32Array.from(entries, (e) => e[1]) };
  }

  /** Ancestros transitivos (sin el propio tema). */
  ancestors(i: number): Reach {
    return (this.anc[i] ??= this.reach(i, this.prereqs));
  }

  /** Descendientes transitivos (sin el propio tema). */
  descendants(i: number): Reach {
    return (this.desc[i] ??= this.reach(i, this.dependents));
  }

  /** Temas de los cursos `goal` más todos sus prerrequisitos transitivos. */
  scopeOf(goal: readonly CourseId[]): Set<number> {
    const s = new Set<number>();
    for (const c of goal) {
      for (const t of topicsOfCourse(c)) {
        const i = this.idx(t.id);
        s.add(i);
        for (const a of this.ancestors(i).idx) s.add(a);
      }
    }
    return s;
  }

  /** Distancia mínima de cada tema del alcance a un tema de los cursos meta (0 = es de la meta). */
  goalDistance(goal: readonly CourseId[], scope: Set<number>): Map<number, number> {
    const res = new Map<number, number>();
    const own = new Set<number>();
    for (const c of goal) for (const t of topicsOfCourse(c)) own.add(this.idx(t.id));
    for (let k = this.topo.length - 1; k >= 0; k--) {
      const i = this.topo[k];
      if (!scope.has(i)) continue;
      if (own.has(i)) {
        res.set(i, 0);
        continue;
      }
      let best = 99;
      for (const d of this.dependents[i]) {
        const v = res.get(d);
        if (v !== undefined && v + 1 < best) best = v + 1;
      }
      res.set(i, best);
    }
    return res;
  }
}

let shared: KnowledgeGraph | null = null;
/** Grafo del currículo real (singleton). */
export function curriculumGraph(): KnowledgeGraph {
  return (shared ??= new KnowledgeGraph());
}

export { TOPIC_BY_ID };
