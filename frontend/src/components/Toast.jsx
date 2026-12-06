export default function Toast({ message, tone = 'neutral' }) {
  if (!message) return null
  return <div className={`toast toast-${tone}`} role="status" aria-live="polite">{message}</div>
}
