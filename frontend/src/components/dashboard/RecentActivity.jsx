import { Link } from 'react-router-dom'
import Icon from '../Icon'

export default function RecentActivity({ activities = [] }) {
  return (
    <section className="dashboard-panel dashboard-activity-panel" aria-labelledby="recent-activity-title">
      <header className="dashboard-panel-header">
        <div><h2 id="recent-activity-title">Recent tracked activity</h2><p>Latest website engagement signals</p></div>
      </header>
      {activities.length ? (
        <ol className="dashboard-activity-list">
          {activities.map((activity) => (
            <li className="dashboard-activity-item" key={activity.id}>
              <span className="dashboard-activity-icon activity-icon-blue" aria-hidden="true"><Icon name="chart" size={16} /></span>
              <div className="dashboard-activity-copy">
                <p>{activity.eventType.replaceAll('_', ' ')} (+{activity.scoreAwarded} intent)</p>
                {activity.companyId ? <Link to={`/companies/${activity.companyId}`}>{activity.company}</Link> : <span>{activity.company}</span>}
                <time>{new Date(activity.occurredAt).toLocaleString()}</time>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="field-hint">No tracked website events recorded in this time window.</p>
      )}
    </section>
  )
}
