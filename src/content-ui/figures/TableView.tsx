import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { TableSpec } from '@/core/types';
import { RichTextView } from '@/content-ui/richtext';
import s from './figures.module.css';

/** Tabla con encabezado destacado y filas alternadas; si no cabe, se desliza y una flecha en el borde lo avisa. */
export const TableView = memo(function TableView({ spec }: { spec: TableSpec }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false); // hay columnas escondidas a la derecha
  const check = useCallback(() => {
    const el = box.current;
    if (el) setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);
  useEffect(() => {
    check();
    if (typeof ResizeObserver === 'undefined' || !box.current) return;
    const ro = new ResizeObserver(check);
    ro.observe(box.current);
    if (box.current.firstElementChild) ro.observe(box.current.firstElementChild);
    return () => ro.disconnect();
  }, [check, spec]);
  return (
    <div className={s.tableWrap}>
      <div ref={box} className={s.tableScroll} role="region" aria-label={spec.alt} tabIndex={0} onScroll={check}>
        <table className={s.table}>
          <thead>
            <tr>
              {spec.headers.map((h, i) => (
                <th key={i} scope="col">
                  <RichTextView text={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((row, r) => (
              <tr key={r}>
                {row.map((c, i) => (
                  <td key={i}>
                    <RichTextView text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more && (
        <span className={s.tableMore} aria-hidden="true">
          <span>›</span>
        </span>
      )}
    </div>
  );
});
