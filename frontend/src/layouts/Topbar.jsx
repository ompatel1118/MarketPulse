import { Link, useLocation, useNavigate } from 'react-router-dom'
import Dropdown from '../components/Dropdown'
import Icon from '../components/Icon'
import SearchBar from '../components/SearchBar'
import { routeMetaByPath } from '../routes/navigation'
import useAuth from '../context/useAuth'

const roleLabels = { admin: 'Admin', sales_manager: 'Sales manager', sales_rep: 'Sales representative', marketing_manager: 'Marketing manager' }

export default function Topbar({ sidebarCollapsed, mobileNavOpen, onToggleSidebar, onOpenMobileNav }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const initials = (user?.name || 'User').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const currentPage = routeMetaByPath[pathname]
    || (pathname.startsWith('/companies/') ? { label: 'Company details', group: 'Sales' }
      : pathname.startsWith('/contacts/') ? { label: 'Contact details', group: 'Sales' }
        : pathname.startsWith('/leads/') ? { label: 'Lead details', group: 'Sales' }
          : pathname.startsWith('/campaigns/') ? { label: 'Campaign details', group: 'Marketing' }
            : { label: 'Not found', group: 'Workspace' })

  return (
    <header className="app-topbar">
      <div className="topbar-leading">
        <button
          className="sidebar-toggle sidebar-toggle-desktop icon-button"
          type="button"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-controls="app-sidebar"
          aria-expanded={!sidebarCollapsed}
          onClick={onToggleSidebar}
        >
          <Icon name="menu" />
        </button>
        <button
          className="sidebar-toggle sidebar-toggle-mobile icon-button"
          type="button"
          aria-label={mobileNavOpen ? 'Navigation open' : 'Open navigation'}
          aria-controls="app-sidebar"
          aria-expanded={mobileNavOpen}
          onClick={onOpenMobileNav}
        >
          <Icon name="menu" />
        </button>
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li><Link to="/dashboard">MarketPulse</Link></li>
            <li className="breadcrumb-separator" aria-hidden="true">/</li>
            <li><span>{currentPage.group}</span></li>
            <li className="breadcrumb-separator" aria-hidden="true">/</li>
            <li className="breadcrumb-current" aria-current="page">{currentPage.label}</li>
          </ol>
        </nav>
      </div>

      <div className="topbar-actions">
        <SearchBar
          className="topbar-search"
          label="Global search preview"
          placeholder="Search MarketPulse"
          readOnly
          title="Global search is a visual preview."
        />
        <Link className="topbar-icon-link" to="/notifications" aria-label="Notifications">
          <Icon name="bell" />
        </Link>
        <Dropdown
          label={(
            <>
              <span className="user-avatar" aria-hidden="true">{initials}</span>
              <span className="profile-summary-copy">
                <strong>{user?.name || 'User'}</strong>
                <small>{roleLabels[user?.role] || 'MarketPulse user'}</small>
              </span>
            </>
          )}
          className="profile-dropdown"
        >
          <div className="profile-menu-heading">
            <strong>{user?.name || 'User'}</strong>
            <span>Sales representative · Preview account</span>
            <span>{roleLabels[user?.role] || 'MarketPulse user'}</span>
          </div>
          <Link className="dropdown-item profile-menu-item" to="/profile"><Icon name="user" size={16} />My Profile</Link>
          <Link className="dropdown-item profile-menu-item" to="/settings"><Icon name="settings" size={16} />Account Settings</Link>
          <button className="dropdown-item profile-menu-item" type="button" onClick={async () => { await logout(); navigate('/login', { replace: true }) }}>
            <Icon name="logout" size={16} />Sign Out
          </button>
        </Dropdown>
      </div>
    </header>
  )
}
