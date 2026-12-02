/** Ayudas de redacción en español. */

/** Nombres de pila comunes en Latinoamérica (mujeres). */
export const NAMES_F: readonly string[] = [
  'María', 'Sofía', 'Valentina', 'Camila', 'Lucía', 'Daniela', 'Ximena', 'Paula', 'Andrea', 'Fernanda',
  'Mariana', 'Isabella', 'Gabriela', 'Renata', 'Carolina', 'Natalia', 'Julieta', 'Regina', 'Mónica', 'Rosa',
];

/** Nombres de pila comunes en Latinoamérica (hombres). */
export const NAMES_M: readonly string[] = [
  'Juan', 'Carlos', 'Luis', 'Miguel', 'Diego', 'Santiago', 'Mateo', 'Andrés', 'Javier', 'Sebastián',
  'Alejandro', 'Daniel', 'Emiliano', 'Rafael', 'Pablo', 'Fernando', 'Ricardo', 'Hugo', 'Tomás', 'Iván',
];

/**
 * 40 nombres de pila (mitad mujeres, mitad hombres), sin repetir.
 * @example rng.pick(NAMES) // → "Ximena"
 */
export const NAMES: readonly string[] = [...NAMES_F, ...NAMES_M];

/**
 * Cantidad con su sustantivo en singular o plural (singular solo si |n| = 1).
 * Sin `pluralForm` agrega "s" (o "es" tras consonante).
 * @example plural(3, 'manzana', 'manzanas') // → "3 manzanas"
 * @example plural(1, 'metro') // → "1 metro"
 */
export function plural(n: number, singular: string, pluralForm?: string): string {
  const form = Math.abs(n) === 1 ? singular : (pluralForm ?? (/[aeiouáéíóú]$/i.test(singular) ? `${singular}s` : `${singular}es`));
  return `${n} ${form}`;
}

/**
 * Primera letra en mayúscula.
 * @example capitalize('el tren') // → "El tren"
 */
export function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}
