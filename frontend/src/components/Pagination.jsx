export default function Pagination({ page, totalPages, onChange }) {
  const pages = Math.max(totalPages || 1, 1)
  return (
    <nav className="pagination" aria-label="Table pages">
      <button className="button button-secondary button-small" type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page <strong>{page}</strong> of {pages}</span>
      <button className="button button-secondary button-small" type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}
