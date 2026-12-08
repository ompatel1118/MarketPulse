import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Toast from '../components/Toast'
import { Badge, Button, EmptyState, ErrorState, LoadingState, PageHeader, Select } from '../components/UI'
import api from '../services/api'

function broadcastUnread(unreadCount) {
  window.dispatchEvent(new CustomEvent('marketpulse:notifications-updated', { detail: { unreadCount } }))
}

export default function NotificationsPage() {
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(null)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const refreshRequest = useRef(0)

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const refresh = useCallback(async (signal) => {
    const requestId = ++refreshRequest.current
    setError('')
    setLoading(true)
    try {
      const params = { limit: 50 }
      if (filter === 'unread') params.read = 'false'
      if (filter === 'read') params.read = 'true'
      const { data } = await api.get('/api/notifications', { params, signal })
      if (signal?.aborted || requestId !== refreshRequest.current) return
      setItems(data.data || [])
      const count = Number(data.unreadCount) || 0
      setUnread(count)
      broadcastUnread(count)
    } catch (e) {
      if (!signal?.aborted && requestId === refreshRequest.current) {
        setItems([])
        setUnread(null)
        setError(e.response?.data?.message || 'Notifications could not be loaded.')
      }
    } finally {
      if (!signal?.aborted && requestId === refreshRequest.current) setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => refresh(controller.signal))
    return () => controller.abort()
  }, [refresh])

  useEffect(() => {
    const onIncoming = (event) => {
      const incoming = event.detail
      if (!incoming?._id) return
      if (filter !== 'read') {
        setItems((current) => (current.some((row) => row._id === incoming._id) ? current : [incoming, ...current]))
      }
      setUnread((count) => count === null ? null : count + 1)
    }
    window.addEventListener('marketpulse:notification', onIncoming)
    return () => window.removeEventListener('marketpulse:notification', onIncoming)
  }, [filter])

  const markRead = async (item) => {
    try {
      const { data } = await api.patch(`/api/notifications/${item._id}/read`)
      setItems((rows) => (filter === 'unread' ? rows.filter((row) => row._id !== item._id) : rows.map((row) => (row._id === item._id ? data.data : row))))
      const nextCount = typeof data.unreadCount === 'number' ? data.unreadCount : Math.max(0, unread - (item.isRead ? 0 : 1))
      setUnread(nextCount)
      broadcastUnread(nextCount)
    } catch (e) {
      notify(e.response?.data?.message || 'Notification could not be updated.', 'error')
    }
  }

  const markUnread = async (item) => {
    try {
      const { data } = await api.patch(`/api/notifications/${item._id}/unread`)
      setItems((rows) => (filter === 'read' ? rows.filter((row) => row._id !== item._id) : rows.map((row) => (row._id === item._id ? data.data : row))))
      const nextCount = typeof data.unreadCount === 'number' ? data.unreadCount : unread + (item.isRead ? 1 : 0)
      setUnread(nextCount)
      broadcastUnread(nextCount)
    } catch (e) {
      notify(e.response?.data?.message || 'Notification could not be updated.', 'error')
    }
  }

  const markAll = async () => {
    try {
      await api.patch('/api/notifications/read-all')
      setItems((rows) => (filter === 'unread' ? [] : rows.map((item) => ({ ...item, isRead: true }))))
      setUnread(0)
      broadcastUnread(0)
      notify('All notifications marked as read.')
    } catch (e) {
      notify(e.response?.data?.message || 'Notifications could not be updated.', 'error')
    }
  }

  const remove = async (item) => {
    try {
      const { data } = await api.delete(`/api/notifications/${item._id}`)
      setItems((rows) => rows.filter((row) => row._id !== item._id))
      const nextCount = typeof data.unreadCount === 'number' ? data.unreadCount : Math.max(0, unread - (item.isRead ? 0 : 1))
      setUnread(nextCount)
      broadcastUnread(nextCount)
      notify('Notification deleted.')
    } catch (e) {
      notify(e.response?.data?.message || 'Notification could not be deleted.', 'error')
    }
  }

  return (
    <section className="module-page">
      <PageHeader
        eyebrow="Workspace"
        title="Notifications"
        description={unread === null ? 'Unread notification count unavailable.' : `${unread} unread notification${unread === 1 ? '' : 's'}.`}
        actions={
          <div className="company-row-actions">
            <Select aria-label="Filter notifications" value={filter} onChange={(e) => { setLoading(true); setFilter(e.target.value) }}>
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </Select>
            <Button variant="secondary" onClick={() => refresh()}>Refresh</Button>
            <Button variant="secondary" disabled={!unread} onClick={markAll}>Mark all read</Button>
          </div>
        }
      />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      {error && (
        <ErrorState title="Notifications unavailable">
          {error}
          <Button variant="secondary" onClick={() => refresh()}>Retry</Button>
        </ErrorState>
      )}

      {!error && (loading ? (
        <LoadingState label="Loading notifications" />
      ) : items.length ? (
        <ul className="notification-list">
          {items.map((item) => (
            <li key={item._id} className={item.isRead ? '' : 'is-unread'}>
              <div>
                <div className="notification-title-row">
                  <Badge tone={item.isRead ? 'neutral' : 'blue'}>{item.isRead ? 'Read' : 'Unread'}</Badge>
                  <small>{(item.type || 'update').replaceAll('_', ' ')}</small>
                </div>
                <p>{item.message}</p>
                <small>{new Date(item.createdAt).toLocaleString()}</small>
              </div>
              <div className="company-row-actions">
                {item.link && (
                  <Link className="button button-quiet button-small" to={item.link} onClick={() => !item.isRead && markRead(item)}>
                    Open
                  </Link>
                )}
                {item.isRead ? (
                  <Button variant="secondary" className="button-small" onClick={() => markUnread(item)}>Mark unread</Button>
                ) : (
                  <Button variant="secondary" className="button-small" onClick={() => markRead(item)}>Mark read</Button>
                )}
                <Button variant="quiet" className="button-small" onClick={() => remove(item)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="You're all caught up">
          {filter === 'unread' ? 'No unread notifications.' : filter === 'read' ? 'No read notifications.' : 'New lead, campaign, and task notifications will appear here.'}
        </EmptyState>
      ))}
    </section>
  )
}
