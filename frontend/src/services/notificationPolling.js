import api from './api'

const POLL_INTERVAL_MS = 30_000
const activePollers = new Set()

export function connectNotificationPolling(onUpdate) {
  if (typeof window === 'undefined') return () => {}
  let active = true
  let hasBaseline = false
  const knownIds = new Set()
  let pollInProgress = false

  const poll = async () => {
    if (!active || pollInProgress) return
    pollInProgress = true
    try {
      const { data } = await api.get('/api/notifications', { params: { limit: 20 } })
      if (!active) return
      const notifications = data.data || []
      const incoming = hasBaseline ? notifications.filter((item) => !knownIds.has(item._id)) : []
      knownIds.clear()
      notifications.forEach((item) => knownIds.add(item._id))
      hasBaseline = true

      onUpdate?.({ unreadCount: Number(data.unreadCount) || 0 })
      incoming.reverse().forEach((notification) => {
        window.dispatchEvent(new CustomEvent('marketpulse:notification', { detail: notification }))
      })
    } catch {
      if (active) onUpdate?.({ unreadCount: null })
    } finally {
      pollInProgress = false
    }
  }

  poll()
  const interval = window.setInterval(poll, POLL_INTERVAL_MS)
  const stop = () => {
    active = false
    window.clearInterval(interval)
    activePollers.delete(stop)
  }
  activePollers.add(stop)
  return stop
}

export function disconnectNotificationPolling() {
  activePollers.forEach((stop) => stop())
}
