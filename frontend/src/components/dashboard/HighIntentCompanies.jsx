import { Link } from 'react-router-dom'
import { Badge } from '../UI'
import Table from '../Table'
import { highIntentCompanies } from '../../data/dashboardData'

const columns = [
  { key: 'name', label: 'Company', render: (row) => <Link className="dashboard-company-link" to={row.path}>{row.name}</Link> },
  { key: 'industry', label: 'Industry' },
  { key: 'location', label: 'Location' },
  { key: 'score', label: 'Intent score', className: 'numeric-cell', render: (row) => <span className="dashboard-intent-score"><strong>{row.score}</strong><span className="dashboard-intent-meter" aria-hidden="true"><i style={{ width: `${row.score}%` }} /></span></span> },
  { key: 'status', label: 'Status', render: (row) => <Badge tone={row.tone}>{row.status}</Badge> },
  { key: 'activity', label: 'Last activity' },
]

export default function HighIntentCompanies() {
  return (
    <section className="dashboard-panel dashboard-table-panel" aria-labelledby="high-intent-title">
      <header className="dashboard-panel-header">
        <div><h2 id="high-intent-title">High-intent companies</h2><p>Illustrative sample records · not live accounts</p></div>
        <Link className="dashboard-text-link" to="/companies">View companies <span aria-hidden="true">→</span></Link>
      </header>
      <Table columns={columns} rows={highIntentCompanies} emptyMessage="No illustrative companies to show." />
    </section>
  )
}
