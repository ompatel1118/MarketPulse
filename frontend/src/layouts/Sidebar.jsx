import { NavLink } from 'react-router-dom'
import Icon from '../components/Icon'
import { navigationGroups } from '../routes/navigation'

export default function Sidebar({ mobileOpen, onNavigate, onClose }) {
  return (
    <aside
      className={`app-sidebar${mobileOpen ? ' is-open' : ''}`}
      id="app-sidebar"
      aria-label="Main navigation"
      aria-modal={mobileOpen ? 'true' : undefined}
      role={mobileOpen ? 'dialog' : undefined}
    >
      <div className="sidebar-brand-row">
        <NavLink className="brand-lockup" to="/dashboard" aria-label="MarketPulse dashboard" onClick={onNavigate}>
          <span className="brand-mark" aria-hidden="true">M</span>
          <span className="brand-copy">
            <span className="brand-name">Market<span>Pulse</span></span>
            <span className="brand-descriptor">Sales Intelligence</span>
          </span>
        </NavLink>
        <button className="sidebar-close icon-button" type="button" onClick={onClose} aria-label="Close navigation">
          <Icon name="close" />
        </button>
      </div>

      <nav className="sidebar-navigation" aria-label="Workspace sections">
        {navigationGroups.map((group) => (
          <section className="sidebar-group" key={group.label} aria-labelledby={`nav-group-${group.label.toLowerCase()}`}>
            <h2 className="sidebar-section-label" id={`nav-group-${group.label.toLowerCase()}`}>{group.label}</h2>
            <div className="sidebar-group-links">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={!['/companies', '/contacts', '/leads', '/campaigns', '/tasks'].includes(item.path)}
                  title={item.label}
                  aria-label={item.label}
                  onClick={onNavigate}
                  className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-note-icon" aria-hidden="true"><Icon name="chart" size={15} /></div>
        <p>One workspace for every signal.</p>
        <span>Sales &amp; marketing intelligence</span>
      </div>
    </aside>
  )
}
