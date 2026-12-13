import { EmptyState, PageHeader } from '../components/UI'

export default function ModulePlaceholder({ module }) {
  return (
    <div className="module-page">
      <PageHeader eyebrow={module.group} title={module.label} description={module.subtitle} />
      <EmptyState title="Module scaffold">
        This route is ready for future work. No records, metrics, or actions are connected yet.
      </EmptyState>
      </div>
  )
}
