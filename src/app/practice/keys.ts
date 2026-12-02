/** Identidad estable por objeto: sirve para que un ejercicio nuevo empiece con el campo en blanco. */
const ids = new WeakMap<object, number>();
let counter = 0;

export function objectKey(o: object): number {
  let id = ids.get(o);
  if (id === undefined) {
    id = ++counter;
    ids.set(o, id);
  }
  return id;
}
