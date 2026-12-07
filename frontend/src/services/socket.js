const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

let socketInstance = null
let connectPromise = null

export function connectNotificationSocket(onNotification) {
  if (typeof window === 'undefined') return () => {}
  let active = true

  const handler = (payload) => {
    if (!active) return
    onNotification?.(payload)
    window.dispatchEvent(new CustomEvent('marketpulse:notification', { detail: payload }))
  }

  if (!connectPromise) {
    connectPromise = import('socket.io-client').then(({ io }) => {
      if (!socketInstance) {
        socketInstance = io(BASE_URL, {
          withCredentials: true,
          autoConnect: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 2000,
        })
      }
      return socketInstance
    })
  }

  connectPromise.then((socket) => {
    if (active) socket?.on('notification', handler)
  }).catch(() => {})

  return () => {
    active = false
    socketInstance?.off('notification', handler)
  }
}

export function disconnectNotificationSocket() {
  if (socketInstance) {
    socketInstance.disconnect()
    socketInstance = null
  }
  connectPromise = null
}
