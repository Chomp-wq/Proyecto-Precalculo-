import { memo } from 'react';
import type { TableSpec } from '@/core/types';
import { RichTextView } from '@/content-ui/richtext';
import s from './figures.module.css';

/** Tabla con encabezado destacado, filas alternadas y desplazamiento horizontal si no cabe. */
export const TableView = memo(function TableView({ spec }: { spec: TableSpec }) {
  return (
    <div className={s.tableScroll} role="region" aria-label={spec.alt} tabIndex={0}>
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
  );
});
