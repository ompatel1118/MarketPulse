import { Link } from 'react-router-dom'
import { EmptyState, PageHeader } from '../components/UI'

export default function NotFoundPage() {
  return (
    <div className="module-page">
      <PageHeader eyebrow="Workspace" title="Page not found" description="That route is not part of the current MarketPulse application shell." />
      <EmptyState title="No page at this address">Use the navigation to open an available module placeholder.</EmptyState>
      <div className="module-preview-link"><Link className="button button-primary" to="/dashboard">Go to Dashboard</Link></div>
    </div>
  )
}
