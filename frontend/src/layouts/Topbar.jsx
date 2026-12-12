import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Dropdown from '../components/Dropdown'
import Icon from '../components/Icon'
import GlobalSearch from '../components/GlobalSearch'
import { routeMetaByPath } from '../routes/navigation'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { connectNotificationPolling, disconnectNotificationPolling } from '../services/notificationPolling'

const roleLabels = { admin: 'Admin', sales_manager: 'Sales manager', sales_rep: 'Sales representative', marketing_manager: 'Marketing manager' }

export default function Topbar({ sidebarCollapsed, mobileNavOpen, onToggleSidebar, onOpenMobileNav }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [unreadCount, setUnreadCount] = useState(null)
  const [unreadCountLoading, setUnreadCountLoading] = useState(true)
  const initials = (user?.name || 'User').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const currentPage = routeMetaByPath[pathname]
    || (pathname.startsWith('/companies/') ? { label: 'Company details', group: 'Sales' }
      : pathname.startsWith('/contacts/') ? { label: 'Contact details', group: 'Sales' }
        : pathname.startsWith('/leads/') ? { label: 'Lead details', group: 'Sales' }
          : pathname.startsWith('/tasks/') ? { label: 'Task details', group: 'Sales' }
            : pathname.startsWith('/campaigns/') ? { label: 'Campaign details', group: 'Marketing' }
              : { label: 'Not found', group: 'Workspace' })

  useEffect(() => {
    if (!user) return undefined
    let active = true
    const loadUnread = () => {
      api.get('/api/notifications', { params: { limit: 1, read: 'false' } })
        .then(({ data }) => {
          if (active) {
            setUnreadCount(Number(data.unreadCount) || 0)
            setUnreadCountLoading(false)
          }
        })
        .catch(() => {
          if (active) {
            setUnreadCount(null)
            setUnreadCountLoading(false)
          }
        })
    }
    const disconnectListener = connectNotificationPolling(({ unreadCount: count }) => {
      if (active) {
        setUnreadCount(count)
        setUnreadCountLoading(false)
      }
    })
    const syncListener = (event) => {
      if (!active) return
      if (typeof event.detail?.unreadCount === 'number') {
        setUnreadCount(event.detail.unreadCount)
        setUnreadCountLoading(false)
      }
      else loadUnread()
    }
    window.addEventListener('marketpulse:notifications-updated', syncListener)
    return () => {
      active = false
      disconnectListener()
      window.removeEventListener('marketpulse:notifications-updated', syncListener)
    }
  }, [user])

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
        <GlobalSearch />
        <Link className="topbar-icon-link" to="/notifications" aria-label={unreadCountLoading ? 'Notifications (checking unread count)' : unreadCount === null ? 'Notifications (unread count unavailable)' : unreadCount ? `Notifications (${unreadCount} unread)` : 'Notifications'} title={!unreadCountLoading && unreadCount === null ? 'Unread count unavailable' : undefined}>
          <Icon name="bell" />
          {unreadCount > 0 && <span className="topbar-notification-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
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
            <span>{user?.email || ''}</span>
            <span>{roleLabels[user?.role] || 'MarketPulse user'}</span>
          </div>
          <Link className="dropdown-item profile-menu-item" to="/profile"><Icon name="user" size={16} />My Profile</Link>
          <Link className="dropdown-item profile-menu-item" to="/settings"><Icon name="settings" size={16} />Account Settings</Link>
          <button className="dropdown-item profile-menu-item" type="button" onClick={async () => { disconnectNotificationPolling(); await logout(); navigate('/login', { replace: true }) }}>
            <Icon name="logout" size={16} />Sign Out
          </button>
        </Dropdown>
      </div>
    </header>
  )
}
