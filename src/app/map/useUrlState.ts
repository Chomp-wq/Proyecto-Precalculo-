import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Texto que vive en la URL (`?q=…`), para conservarlo al abrir algo y volver.
 * El valor se guarda también en el componente: así el cursor del campo no salta.
 */
export function useUrlState(name: string): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams();
  const inUrl = params.get(name) ?? '';
  const [value, setValue] = useState(inUrl);
  const [seen, setSeen] = useState(inUrl);
  // La URL cambió por fuera (por ejemplo, al tocar «Mapa» estando en el mapa).
  if (inUrl !== seen) {
    setSeen(inUrl);
    setValue(inUrl);
  }
  const set = (v: string) => {
    setValue(v);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (v) next.set(name, v);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  };
  return [value, set];
}
