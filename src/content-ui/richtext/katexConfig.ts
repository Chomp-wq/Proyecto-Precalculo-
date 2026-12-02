/**
 * Configuración compartida de KaTeX (pura, sin React).
 * La usan la interfaz y el arnés de validación de contenido (Node, sin DOM).
 */
import type { KatexOptions } from 'katex';

const color = (name: string) => String.raw`\htmlClass{mc-${name}}{#1}`;

/** Macros de Dominio: colores, conjuntos, diferencial y localización al español. */
export const KATEX_MACROS: Record<string, string> = {
  // Colores adaptados al tema (clases `mc-*` definidas en ui/global.css).
  '\\azul': color('azul'),
  '\\rojo': color('rojo'),
  '\\verde': color('verde'),
  '\\naranja': color('naranja'),
  '\\morado': color('morado'),
  '\\rosa': color('rosa'),
  '\\cian': color('cian'),
  '\\gris': color('gris'),
  // Conjuntos numéricos.
  '\\R': String.raw`\mathbb{R}`,
  '\\N': String.raw`\mathbb{N}`,
  '\\Z': String.raw`\mathbb{Z}`,
  '\\Q': String.raw`\mathbb{Q}`,
  '\\C': String.raw`\mathbb{C}`,
  // Diferencial.
  '\\dd': String.raw`\,\mathrm{d}`,
  // Español: seno, arcoseno, seno hiperbólico (se aceptan sen y sin).
  '\\sen': String.raw`\operatorname{sen}`,
  '\\sin': String.raw`\operatorname{sen}`,
  '\\arcsen': String.raw`\operatorname{arcsen}`,
  '\\arcsin': String.raw`\operatorname{arcsen}`,
  '\\senh': String.raw`\operatorname{senh}`,
  '\\sinh': String.raw`\operatorname{senh}`,
  // Operadores con límites debajo en modo destacado.
  '\\lim': String.raw`\operatorname*{lím}`,
  '\\max': String.raw`\operatorname*{máx}`,
  '\\min': String.raw`\operatorname*{mín}`,
  '\\mcd': String.raw`\operatorname{mcd}`,
  '\\mcm': String.raw`\operatorname{mcm}`,
};

/** Opciones de KaTeX. `macros` se copia porque KaTeX lo muta (`\gdef`). */
export function katexOptions(opts: { display?: boolean; throwOnError?: boolean } = {}): KatexOptions {
  return {
    displayMode: !!opts.display,
    throwOnError: opts.throwOnError ?? false,
    macros: { ...KATEX_MACROS },
    // Solo se permite `\htmlClass` (colores); nada de enlaces ni estilos.
    trust: (ctx) => ctx.command === '\\htmlClass',
    strict: false,
    output: 'htmlAndMathml',
    errorColor: '#b91c1c',
  };
}
