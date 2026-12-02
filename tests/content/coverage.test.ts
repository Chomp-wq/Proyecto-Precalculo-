/**
 * COBERTURA: compara el currículo con el contenido existente.
 * Falla siempre si hay contenido que no corresponde a ningún tema; con COVERAGE=strict
 * falla también si falta algún tema.
 */
import { describe, expect, it } from 'vitest';
import { contentTopicIds } from '@/content/registry';
import { COURSES, TOPIC_BY_ID, UNITS } from '@/curriculum/curriculum';

const out = (s: string): void => void process.stdout.write(s);

describe('cobertura del currículo', () => {
  const have = new Set(contentTopicIds());
  const strict = process.env.COVERAGE === 'strict';

  it('todo el contenido corresponde a un tema del currículo', () => {
    const orphans = [...have].filter((id) => !TOPIC_BY_ID.has(id));
    expect(orphans, `Contenido sin tema en el currículo: ${orphans.join(', ')}`).toEqual([]);
  });

  it(strict ? 'todos los temas tienen contenido (COVERAGE=strict)' : 'informe de cobertura', () => {
    const missing: string[] = [];
    let done = 0;
    let total = 0;
    out('\nCOBERTURA DE CONTENIDO\n');
    for (const course of COURSES) {
      const units = UNITS.filter((u) => u.course === course.id);
      const cTotal = units.reduce((n, u) => n + u.topics.length, 0);
      const cDone = units.reduce((n, u) => n + u.topics.filter((t) => have.has(t.id)).length, 0);
      out(`\n${course.title}: ${cDone}/${cTotal}\n`);
      for (const u of units) {
        const d = u.topics.filter((t) => have.has(t.id)).length;
        const mark = d === u.topics.length ? '✔' : d === 0 ? '·' : '…';
        out(`  ${mark} ${u.id.padEnd(28)} ${String(d).padStart(2)}/${u.topics.length}\n`);
        for (const t of u.topics) if (!have.has(t.id)) missing.push(t.id);
      }
      done += cDone;
      total += cTotal;
    }
    out(`\nTotal: ${done}/${total} (${Math.round((100 * done) / total)} %)\n`);
    if (missing.length) out(`\nFaltan ${missing.length} temas:\n${missing.map((m) => `  - ${m}`).join('\n')}\n`);
    if (strict) expect(missing, `Faltan ${missing.length} temas con contenido`).toEqual([]);
  });
});
