import { EmptyState } from './UI'

export default function Table({ columns, rows = [], onRowClick, emptyMessage = 'No records to display.', caption }) {
  if (rows.length === 0) return <EmptyState>{emptyMessage}</EmptyState>
  return (
    <div className="table-wrap">
      <table className="data-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead><tr>{columns.map((column) => <th scope="col" className={column.className} key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => (
          <tr
            key={row._id || row.id || index}
            onClick={() => onRowClick?.(row)}
            onKeyDown={(event) => {
              if (onRowClick && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault()
                onRowClick(row)
              }
            }}
            tabIndex={onRowClick ? 0 : undefined}
            className={onRowClick ? 'table-row-clickable' : ''}
          >
            {columns.map((column) => <td className={column.className} key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
