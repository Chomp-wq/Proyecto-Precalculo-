/**
 * REGISTRO DE CONTENIDO
 * ---------------------------------------------------------------------------
 * Descubre los archivos `src/content/<unidad>/<tema>.ts` y los carga bajo
 * demanda (cada tema es un fragmento aparte del paquete). Los archivos cuyo
 * nombre empieza con `_` son auxiliares compartidos de la unidad y no cuentan
 * como temas.
 */
import type { TopicContent } from '@/core/types';

type Loader = () => Promise<{ default: TopicContent }>;

const modules = import.meta.glob<{ default: TopicContent }>('./*/*.ts');

const loaders = new Map<string, Loader>();
for (const [path, loader] of Object.entries(modules)) {
  const match = /^\.\/([^/]+)\/([^/]+)\.ts$/.exec(path);
  if (!match || match[2].startsWith('_')) continue;
  loaders.set(`${match[1]}/${match[2]}`, loader as Loader);
}

const cache = new Map<string, Promise<TopicContent>>();

/** ¿Existe el archivo de contenido de este tema? */
export function hasTopicContent(id: string): boolean {
  return loaders.has(id);
}

/** Ids de todos los temas con contenido, ordenados. */
export function contentTopicIds(): string[] {
  return [...loaders.keys()].sort();
}

/** Carga el contenido de un tema (con caché). Rechaza si no existe o si su `id` no coincide con la ruta. */
export function loadTopic(id: string): Promise<TopicContent> {
  const cached = cache.get(id);
  if (cached) return cached;
  const loader = loaders.get(id);
  if (!loader) return Promise.reject(new Error(`No hay contenido para el tema "${id}"`));
  const promise = loader().then((mod) => {
    const topic = mod.default;
    if (!topic || topic.id !== id) {
      throw new Error(`El archivo de "${id}" no exporta por omisión un tema con ese id`);
    }
    return topic;
  });
  cache.set(id, promise);
  promise.catch(() => cache.delete(id));
  return promise;
}
