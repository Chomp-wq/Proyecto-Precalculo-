/** Utilidades del formulario, el glosario y las tarjetas (funciones puras y carga de contenido). */
import { useEffect, useState } from 'react';
import { loadTopic } from '@/content/registry';
import type { TopicContent } from '@/core/types';
import { norm } from '../home/topicState';

/** Palabras con las que un estudiante buscaría cada comando de LaTeX. */
const WORDS: Record<string, string> = {
  frac: 'fraccion division cociente', dfrac: 'fraccion division cociente', sqrt: 'raiz', sin: 'seno sen', sen: 'seno sen', cos: 'coseno',
  tan: 'tangente', cot: 'cotangente', sec: 'secante', csc: 'cosecante', int: 'integral', iint: 'integral doble', iiint: 'integral triple',
  oint: 'integral de linea circulacion', lim: 'limite', sum: 'suma sumatoria serie', prod: 'producto', ln: 'logaritmo natural', log: 'logaritmo',
  pi: 'pi', infty: 'infinito', partial: 'parcial derivada', nabla: 'gradiente nabla', theta: 'theta angulo', phi: 'fi', alpha: 'alfa',
  beta: 'beta', lambda: 'lambda', mu: 'mu', sigma: 'sigma', omega: 'omega', cdot: 'por producto', times: 'por producto cruz', le: 'menor igual',
  leq: 'menor igual', ge: 'mayor igual', geq: 'mayor igual', neq: 'distinto', to: 'tiende', rightarrow: 'implica flecha', Rightarrow: 'implica',
  Delta: 'delta incremento', delta: 'delta', binom: 'binomial combinaciones', vec: 'vector', det: 'determinante', exp: 'exponencial',
  mathbf: 'vector', hat: 'unitario', cup: 'union', cap: 'interseccion', in: 'pertenece', pm: 'mas menos', left: '', right: '', text: '',
  operatorname: '', mathrm: '', displaystyle: '', quad: '', qquad: '', limits: '', big: '', bigg: '', Big: '',
};

/** Texto en minúsculas sin acentos para buscar dentro de una fórmula en LaTeX. */
export function latexSearchText(latex: string): string {
  const words = latex.replace(/\\([A-Za-z]+)/g, (_, w: string) => ` ${WORDS[w] ?? w} `).replace(/[{}^_\\]/g, ' ');
  return `${norm(words)} ${norm(latex.replace(/\s+/g, ''))}`;
}

const collator = new Intl.Collator('es', { sensitivity: 'base' });
export const compareEs = (a: string, b: string): number => collator.compare(a, b);

/** El texto legible de un término: sin las fórmulas y empezando en su primera letra latina o número («δ (delta)» va en la D). */
function readable(term: string): string {
  return term.replace(/\$\$[^$]*\$\$|\$(?:\\.|[^$\\])*\$/g, ' ').replace(/\\[a-z]+\{/g, '').replace(/^[^\p{Script=Latin}\p{N}]+/u, '').trim();
}

/** Primera letra para agrupar en el glosario (sin acento; todo lo que no es letra va en «#»). */
export function initialOf(term: string): string {
  const c = norm(readable(term)).replace(/[^a-z0-9ñ]/g, '').charAt(0).toUpperCase();
  return /[A-ZÑ]/.test(c) ? c : '#';
}

/** Orden alfabético por lo que se lee; lo de «#» (números y fórmulas solas) queda junto, al final. */
export function compareTerms(a: string, b: string): number {
  const last = Number(initialOf(a) === '#') - Number(initialOf(b) === '#');
  return last || compareEs(readable(a), readable(b)) || compareEs(a, b);
}

export interface GlossaryEntry {
  term: string;
  defs: { topicId: string; def: string }[];
}

/** Junta los términos de varias lecciones; el mismo término en varios temas es una sola entrada. */
export function buildGlossary(contents: ReadonlyMap<string, TopicContent>, ids: readonly string[]): GlossaryEntry[] {
  const map = new Map<string, GlossaryEntry>();
  for (const id of ids) {
    for (const t of contents.get(id)?.lesson.reading.terms ?? []) {
      const key = norm(t.term);
      const e = map.get(key) ?? { term: t.term, defs: [] };
      if (!e.defs.some((d) => d.def === t.def)) e.defs.push({ topicId: id, def: t.def });
      map.set(key, e);
    }
  }
  return [...map.values()].sort((a, b) => compareTerms(a.term, b.term));
}

/**
 * Carga el contenido de varios temas (con la caché del registro), de a pocos a la vez.
 * Devuelve lo que ya llegó y si faltan.
 */
export function useTopicContents(ids: readonly string[]): { contents: ReadonlyMap<string, TopicContent>; loading: boolean } {
  const key = ids.join('|');
  const [state, setState] = useState<{ key: string; map: Map<string, TopicContent>; done: boolean }>({ key: '', map: new Map(), done: false });
  useEffect(() => {
    let alive = true;
    const map = new Map<string, TopicContent>();
    let next = 0;
    let finished = 0;
    const flush = (done: boolean) => alive && setState({ key, map: new Map(map), done });
    if (ids.length === 0) {
      flush(true);
      return;
    }
    const worker = async () => {
      while (alive && next < ids.length) {
        const id = ids[next++]!;
        try {
          map.set(id, await loadTopic(id));
        } catch {
          /* tema sin contenido: se omite */
        }
        finished++;
        if (finished % 10 === 0 || finished === ids.length) flush(finished === ids.length);
      }
    };
    void Promise.all(Array.from({ length: Math.min(6, ids.length) }, worker));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { contents: state.key === key ? state.map : new Map(), loading: !(state.key === key && state.done) };
}

export const FAV_KEY = 'formulary.favs';
export const HARD_KEY = 'formulary.hard';

/** Lee una lista de ids guardada en los ajustes del motor. */
export function readIds(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 1000) : [];
}
