/**
 * Reusable data table with striped rows, hover, and sticky headers.
 *
 * @param {{ columns: { key: string, label: string, render?: (value, row) => React.ReactNode, align?: string }[], data: object[], compact?: boolean, emptyMessage?: string }} props
 */
export function DataTable({ columns = [], data = [], compact = false, emptyMessage = 'No data.' }) {
  if (!data.length) {
    return (
      <div style={{ padding: '24px 14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto', borderRadius: 14 }}>
      <table className={`data-table${compact ? ' data-table--compact' : ''}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={col.align ? { textAlign: col.align } : undefined}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={row.id ?? index}>
              {columns.map((col) => (
                <td key={col.key} style={col.align ? { textAlign: col.align } : undefined}>
                  {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
