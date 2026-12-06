import { Link } from 'react-router-dom'
import Icon from '../Icon'
import { recentActivity } from '../../data/dashboardData'

export default function RecentActivity() {
  return (
    <section className="dashboard-panel dashboard-activity-panel" aria-labelledby="recent-activity-title">
      <header className="dashboard-panel-header">
        <div><h2 id="recent-activity-title">Recent activity</h2><p>Illustrative demonstration events</p></div>
      </header>
      <ol className="dashboard-activity-list">
        {recentActivity.map((activity) => (
          <li className="dashboard-activity-item" key={activity.id}>
            <span className={`dashboard-activity-icon activity-icon-${activity.tone}`} aria-hidden="true"><Icon name={activity.icon} size={16} /></span>
            <div className="dashboard-activity-copy">
              <p>{activity.title}</p>
              <Link to={activity.path}>{activity.entity}</Link>
              <time>{activity.time}</time>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
