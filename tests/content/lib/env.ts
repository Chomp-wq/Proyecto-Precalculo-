/** Filtros del arnés por variables de entorno. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const CONTENT_DIR = fileURLToPath(new URL('../../../src/content/', import.meta.url));

const list = (v: string | undefined): string[] =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const ENV = {
  units: list(process.env.UNIT),
  /** Uno o varios temas separados por comas: `TOPIC=plano/pendiente,plano/circunferencia`. */
  topics: list(process.env.TOPIC),
  seeds: Math.max(1, Number.parseInt(process.env.SEEDS ?? '', 10) || 25),
  verbose: !!process.env.VERBOSE && process.env.VERBOSE !== '0',
};

/** Archivos de temas (sin `_`) de una unidad, como slugs. */
export function unitFiles(unit: string): string[] {
  const dir = join(CONTENT_DIR, unit);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.ts') && !f.startsWith('_'))
    .map((f) => f.slice(0, -3))
    .sort();
}

/** Código fuente del tema y de los auxiliares `_*.ts` de su unidad. */
export function sourcesOf(id: string): { name: string; code: string }[] {
  const [unit, slug] = id.split('/');
  const out: { name: string; code: string }[] = [];
  const dir = join(CONTENT_DIR, unit);
  const main = join(dir, `${slug}.ts`);
  if (existsSync(main)) out.push({ name: `${id}.ts`, code: readFileSync(main, 'utf8') });
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      if (f.startsWith('_') && f.endsWith('.ts')) out.push({ name: `${unit}/${f}`, code: readFileSync(join(dir, f), 'utf8') });
    }
  }
  return out;
}
