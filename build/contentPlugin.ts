/**
 * Plugin de Vite: módulo virtual `virtual:dominio-content`.
 * Emite importaciones dinámicas solo de las unidades cuyos cursos están habilitados en la compilación.
 * En Vitest incluye todas, para que el arnés siga validando también el contenido de la 2.0.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { parseCourseSelection } from '../src/config/courses';
import { UNITS } from '../src/curriculum/curriculum';
import type { CourseId } from '../src/core/types';

const VIRTUAL_ID = 'virtual:dominio-content';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/** Unidades (carpetas) a incluir. `null` en `enabled` = todas, incluso las que no están en el currículo. */
export function selectUnits(
  dirs: readonly string[],
  enabled: readonly CourseId[] | null,
  unitCourse: ReadonlyMap<string, CourseId>,
): string[] {
  return dirs.filter((d) => {
    if (enabled === null) return true;
    const c = unitCourse.get(d);
    return c !== undefined && enabled.includes(c);
  });
}

/** Código del módulo a partir de las rutas `[id, ruta absoluta]`. */
export function renderModule(entries: readonly (readonly [string, string])[]): string {
  const lines = [...entries]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([id, file]) => `  ${JSON.stringify(id)}: () => import(${JSON.stringify(file)}),`);
  return `export const loaders = {\n${lines.join('\n')}\n};\n`;
}

const UNIT_COURSE = new Map<string, CourseId>(UNITS.map((u) => [u.id, u.course]));

export function dominioContent(opts: { root: string; coursesEnv?: string }): Plugin {
  const dir = resolve(opts.root, 'src/content');
  const all = !!process.env.VITEST;
  const enabled = all ? null : parseCourseSelection(opts.coursesEnv);

  function build(): string {
    const dirs = existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
      : [];
    const entries: [string, string][] = [];
    for (const unit of selectUnits(dirs, enabled, UNIT_COURSE)) {
      for (const f of readdirSync(join(dir, unit))) {
        if (!f.endsWith('.ts') || f.startsWith('_') || f.endsWith('.d.ts')) continue;
        entries.push([`${unit}/${f.slice(0, -3)}`, join(dir, unit, f).replace(/\\/g, '/')]);
      }
    }
    return renderModule(entries);
  }

  return {
    name: 'dominio-content',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      return id === RESOLVED_ID ? build() : null;
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.replace(/\\/g, '/').startsWith(dir.replace(/\\/g, '/') + '/')) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
