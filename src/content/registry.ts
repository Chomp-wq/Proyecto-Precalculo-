/**
 * REGISTRO DE CONTENIDO
 * ---------------------------------------------------------------------------
 * Carga bajo demanda los archivos `src/content/<unidad>/<tema>.ts` (cada tema es
 * un fragmento aparte del paquete). El módulo virtual los descubre y deja fuera
 * los auxiliares `_*.ts` y las unidades de cursos no habilitados en esta versión.
 */
import type { TopicContent } from '@/core/types';

import { loaders as virtualLoaders } from 'virtual:dominio-content';

type Loader = () => Promise<{ default: TopicContent }>;

// Solo las unidades de los cursos habilitados (ver `build/contentPlugin.ts`).
const loaders = new Map<string, Loader>(Object.entries(virtualLoaders));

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
