import { Link } from 'react-router-dom'
import { Badge } from '../UI'
import Table from '../Table'

function intentTone(score) {
  if (score >= 70) return 'green'
  if (score >= 40) return 'amber'
  return 'neutral'
}

const columns = [
  { key: 'name', label: 'Company', render: (row) => <Link className="dashboard-company-link" to={`/companies/${row._id || row.id}`}>{row.name}</Link> },
  { key: 'industry', label: 'Industry', render: (row) => row.industry || '—' },
  {
    key: 'intentScore',
    label: 'Intent score',
    className: 'numeric-cell',
    render: (row) => (
      <span className="dashboard-intent-score">
        <strong>{row.intentScore ?? 0}</strong>
        <span className="dashboard-intent-meter" aria-hidden="true"><i style={{ width: `${row.intentScore ?? 0}%` }} /></span>
      </span>
    ),
  },
  {
    key: 'tier',
    label: 'Intent tier',
    render: (row) => {
      const score = row.intentScore ?? 0
      const label = score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low'
      return <Badge tone={intentTone(score)}>{label}</Badge>
    },
  },
]

export default function HighIntentCompanies({ companies = [] }) {
  return (
    <section className="dashboard-panel dashboard-table-panel" aria-labelledby="high-intent-title">
      <header className="dashboard-panel-header">
        <div><h2 id="high-intent-title">High-intent companies</h2><p>Accounts with score 70 or higher</p></div>
        <Link className="dashboard-text-link" to="/companies">View companies <span aria-hidden="true">→</span></Link>
      </header>
      <Table columns={columns} rows={companies} emptyMessage="No high-intent companies yet. Scores update as visitor activity is recorded." />
    </section>
  )
}
