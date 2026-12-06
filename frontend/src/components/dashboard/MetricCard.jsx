import { Link } from 'react-router-dom'
import Icon from '../Icon'

export default function MetricCard({ metric }) {
  return (
    <article className="dashboard-metric-card">
      <div className="dashboard-metric-topline">
        <span className="dashboard-metric-label">{metric.label}</span>
        <span className={`dashboard-metric-icon metric-icon-${metric.tone}`} aria-hidden="true"><Icon name={metric.icon} size={18} /></span>
      </div>
      <strong className="dashboard-metric-value">{metric.value}</strong>
      <div className="dashboard-metric-bottomline">
        <span>{metric.detail}</span>
        <Link to={metric.path} aria-label={`Open ${metric.label} module`}>View <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  )
}
