import { Link } from 'react-router-dom'
import { EmptyState, PageHeader } from '../components/UI'

export default function ModulePlaceholder({ module }) {
  return (
    <div className="module-page">
      <PageHeader eyebrow={module.group} title={module.label} description={module.subtitle} />
      <EmptyState title="Module scaffold">
        This route is ready for future work. No records, metrics, or actions are connected yet.
      </EmptyState>
      <div className="module-preview-link">
        <span>Need to review the shared controls?</span>
        <Link className="button button-secondary" to="/design-system">Open design system</Link>
      </div>
    </div>
  )
}
