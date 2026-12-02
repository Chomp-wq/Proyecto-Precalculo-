/**
 * ARNÉS DE VALIDACIÓN DE CONTENIDO
 *
 *   npx vitest run tests/content                       # todo el contenido existente
 *   UNIT=plano,reales npx vitest run tests/content      # unidades (exige todos sus temas)
 *   TOPIC=plano/pendiente npx vitest run tests/content  # un tema
 *   SEEDS=60 VERBOSE=1 TOPIC=… npx vitest run tests/content
 *
 * Cada tema tiene dos pruebas («lección» y «generador») que acumulan TODOS los
 * problemas y los muestran juntos (máx. 30, con duplicados agrupados «×N»).
 */
import { describe, expect, it } from 'vitest';
import { contentTopicIds, loadTopic } from '@/content/registry';
import { UNIT_BY_ID } from '@/curriculum/curriculum';
import type { TopicContent } from '@/core/types';
import { ENV, sourcesOf, unitFiles } from './lib/env';
import { validateGenerator, type GenStats } from './lib/generator';
import { validateLesson } from './lib/lesson';
import { failIfAny } from './lib/report';

const TIMEOUT = 120_000;
const out = (s: string): void => void process.stdout.write(s);

/* --- selección --- */
const all = contentTopicIds();
let ids: string[];
if (ENV.topics.length) ids = ENV.topics;
else if (ENV.units.length) ids = all.filter((id) => ENV.units.includes(id.split('/')[0]));
else ids = all;

if (ENV.units.length && !ENV.topics.length) {
  describe('estructura de las unidades pedidas', () => {
    for (const unit of ENV.units) {
      it(`unidad «${unit}»: un archivo por tema del currículo`, () => {
        const meta = UNIT_BY_ID.get(unit);
        if (!meta) {
          failIfAny(`Unidad «${unit}»`, [`no existe en el currículo (unidades: ${[...UNIT_BY_ID.keys()].join(', ')})`]);
          return;
        }
        const files = new Set(unitFiles(unit));
        const expected = new Set(meta.topics.map((t) => t.slug));
        const problems: string[] = [];
        for (const t of meta.topics) if (!files.has(t.slug)) problems.push(`falta src/content/${unit}/${t.slug}.ts (tema «${t.title}»)`);
        for (const f of files) if (!expected.has(f)) problems.push(`src/content/${unit}/${f}.ts no corresponde a ningún tema del currículo (renómbralo o bórralo; los auxiliares empiezan con «_»)`);
        failIfAny(`Unidad «${unit}»`, problems);
      });
    }
  });
}

function summary(id: string, topic: TopicContent, s: GenStats, warnings: string[]): void {
  const total = Object.values(s.variants).reduce((a, b) => a + b, 0) || 1;
  const pct = (n: number): string => `${Math.round((100 * n) / Math.max(1, s.problems))} %`;
  out(`\n── ${id} ──\n`);
  out(`  variantes: ${topic.variants.map((v) => `${v} ${Math.round((100 * (s.variants[v] ?? 0)) / total)} %`).join(' · ')}\n`);
  out(`  respuestas: ${Object.entries(s.kinds).map(([k, n]) => `${k} ${n}`).join(' · ')}\n`);
  out(`  con oráculo: ${pct(s.withOracle)} · con ask: ${pct(s.withAsk)} · enunciados distintos (nivel 2): ${s.distinct}/${s.level2} · ${(s.ms / 1000).toFixed(1)} s\n`);
  for (const w of warnings) out(`  AVISO ${w}\n`);
}

describe.each(ids)('%s', (id) => {
  const loaded: { topic?: TopicContent; error?: string } = {};
  const warnings: string[] = [];

  const load = async (): Promise<TopicContent> => {
    if (!loaded.topic && !loaded.error) {
      if (!all.includes(id)) loaded.error = `no existe src/content/${id}.ts`;
      else {
        try {
          loaded.topic = await loadTopic(id);
        } catch (e) {
          loaded.error = `no se pudo cargar el archivo: ${e instanceof Error ? e.message : String(e)}`;
        }
      }
    }
    if (!loaded.topic) throw new Error(`${id}: ${loaded.error}`);
    return loaded.topic;
  };

  it('lección', async () => {
    const topic = await load();
    const problems = validateLesson(topic, { expectedId: id, warnings });
    failIfAny(`Lección de ${id}`, problems);
    expect(problems).toEqual([]);
  }, TIMEOUT);

  it('generador', async () => {
    const topic = await load();
    const stats: GenStats = { variants: {}, kinds: {}, problems: 0, withOracle: 0, withAsk: 0, distinct: 0, level2: 0, ms: 0, warnings: [] };
    const problems = validateGenerator(topic, { seeds: ENV.seeds, sources: sourcesOf(id), stats });
    if (ENV.verbose) summary(id, topic, stats, warnings);
    failIfAny(`Generador de ${id}`, problems);
    expect(problems).toEqual([]);
  }, TIMEOUT);
});
