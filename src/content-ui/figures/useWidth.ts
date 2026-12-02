import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/** Ancho (px) del elemento, con ResizeObserver. `fallback` mientras no hay medida (SSR, pruebas). */
export function useWidth<T extends HTMLElement>(fallback = 360): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      if (cw > 0) setW((prev) => (Math.abs(prev - cw) >= 1 ? cw : prev));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
