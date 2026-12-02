/**
 * Acumulador de problemas: deduplica los mensajes repetidos en muchas semillas
 * (muestra el primero con «×N») y ofrece el contexto (nivel, semilla, variante).
 */
import type { Engine } from './engine';
import { latexIssues, richIssues, type HygieneLevel } from './text';

interface Entry {
  tag: string;
  field: string;
  rule: string;
  at?: string;
  n: number;
}

export class Reporter {
  private readonly entries: Map<string, Entry>;

  constructor(
    public readonly E: Engine,
    /** `true` si se pueden hacer las comprobaciones que dependen de checkAnswer & co. */
    public readonly engineOn: boolean,
    public readonly tag = '',
    shared?: Map<string, Entry>,
  ) {
    this.entries = shared ?? new Map();
  }

  /** Mismo acumulador, con otro contexto (nivel/semilla/variante). */
  withTag(tag: string): Reporter {
    return new Reporter(this.E, this.engineOn, tag, this.entries);
  }

  add(field: string, rule: string, at?: string): void {
    const key = `${field}\u0000${rule}`;
    const prev = this.entries.get(key);
    if (prev) prev.n++;
    else this.entries.set(key, { tag: this.tag, field, rule, at, n: 1 });
  }

  /** Valida un texto visible: RichText o LaTeX suelto. */
  text(field: string, text: unknown, kind: 'rich' | 'latex' = 'rich', level: HygieneLevel = 'full'): void {
    if (typeof text !== 'string') {
      this.add(field, `no es una cadena de texto (es ${text === undefined ? 'undefined' : typeof text})`);
      return;
    }
    const issues = kind === 'rich' ? richIssues(text, level) : latexIssues(text, level);
    for (const i of issues) this.add(field, i.rule, i.at);
  }

  get size(): number {
    return this.entries.size;
  }

  list(): string[] {
    return [...this.entries.values()].map((e) => {
      const ctx = e.tag ? `[${e.tag}] ` : '';
      const at = e.at ? ` — «${e.at}»` : '';
      return `${ctx}${e.field}: ${e.rule}${at}${e.n > 1 ? ` (×${e.n})` : ''}`;
    });
  }
}

/** Recorta una lista de problemas a `max` líneas con «… y N más». */
export function capProblems(list: string[], max = 30): string[] {
  if (list.length <= max) return list;
  return [...list.slice(0, max), `… y ${list.length - max} más`];
}

/** Lanza un error legible con la lista de problemas (para la única aserción de cada prueba). */
export function failIfAny(title: string, list: string[], max = 30): void {
  if (list.length === 0) return;
  const lines = capProblems(list, max).map((p) => `  • ${p}`);
  throw new Error(`${title}: ${list.length} problema(s)\n${lines.join('\n')}`);
}
