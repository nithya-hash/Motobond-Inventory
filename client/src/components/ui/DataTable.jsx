import React from 'react';

/**
 * Responsive data table: renders a real <table> on desktop/tablet
 * and stacked cards on mobile (< 640px).
 *
 * columns: [{ key, header, align?: 'left'|'right', render?: (row) => ReactNode }]
 */
export default function DataTable({
  columns = [],
  data = [],
  rowKey = '_id',
  onRowClick,
  caption,
}) {
  const getKey = (row, idx) =>
    typeof rowKey === 'function' ? rowKey(row, idx) : row[rowKey] ?? idx;

  const handleKeyDown = (e, row) => {
    if (!onRowClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onRowClick(row);
    }
  };

  return (
    <>
      <div className="mb-table-wrap">
        <table className="mb-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={col.align === 'right' ? 'mb-table__num' : undefined}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr
                key={getKey(row, idx)}
                className={onRowClick ? 'mb-table__row--clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (e) => handleKeyDown(e, row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.align === 'right' ? 'mb-table__num' : undefined}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-table-cards" aria-label={caption || 'Data list'}>
        {data.map((row, idx) => (
          <div
            key={getKey(row, idx)}
            className={`mb-table-card ${onRowClick ? 'mb-table__row--clickable' : ''}`.trim()}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            onKeyDown={onRowClick ? (e) => handleKeyDown(e, row) : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            role={onRowClick ? 'button' : undefined}
          >
            {columns.map((col) => (
              <div key={col.key} className="mb-table-card__row">
                <span className="mb-table-card__label">{col.header}</span>
                <span className="mb-table-card__value tabular-nums">
                  {col.render ? col.render(row) : row[col.key]}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
