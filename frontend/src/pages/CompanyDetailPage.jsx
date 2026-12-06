import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Badge, EmptyState, PageHeader } from '../components/UI'
import { formatCompanyDate, statusTone } from '../utils/companyUtils'

export default function CompanyDetailPage() {
  const { companyId } = useParams()
  const { companies, contacts } = useOutletContext()
  const company = companies.find((item) => item.id === companyId)
  const associatedContacts = contacts.filter((contact) => contact.companyId === companyId)

  if (!company) {
    return (
      <div className="company-detail-page">
        <PageHeader eyebrow="Sales · Companies" title="Company not found" description="This saved company is not available." />
        <EmptyState title="Company unavailable"><Link className="button button-secondary" to="/companies">Back to Companies</Link></EmptyState>
      </div>
    )
  }

  return (
    <div className="company-detail-page">
      <PageHeader
        eyebrow="Sales · Companies"
        title={company.name}
        description="Saved account details, related contacts, and tracked website activity."
        actions={<Link className="button button-secondary" to="/companies">Back to Companies</Link>}
      />
      <p className="companies-demo-note" role="note"><span>Intent points reflect recorded activity events. Website tracking is shown only when events have been ingested.</span></p>

      <section className="company-detail-overview" aria-labelledby="company-overview-title">
        <div className="company-detail-panel-heading"><div><h2 id="company-overview-title">Company overview</h2><p>Account information from the saved record.</p></div><Badge tone={statusTone(company.status)}>{company.status}</Badge></div>
        <dl className="company-detail-fields">
          <div><dt>Website</dt><dd>{company.website ? company.website.replace(/^https?:\/\//i, '') : 'Not provided'}</dd></div>
          <div><dt>Location</dt><dd>{company.location}</dd></div>
          <div><dt>Industry</dt><dd>{company.industry}</dd></div>
          <div><dt>Company size</dt><dd>{company.companySize} employees</dd></div>
          <div><dt>Intent score</dt><dd><span className="company-detail-intent">{company.intentScore}<small> / 100</small></span></dd></div>
          <div><dt>Last activity</dt><dd>{formatCompanyDate(company.lastActivity)} · {company.activityLabel}</dd></div>
        </dl>
        {company.description && <p className="company-detail-description">{company.description}</p>}
      </section>

      <div className="company-detail-columns">
        <section className="company-detail-panel" aria-labelledby="company-contacts-title">
          <div className="company-detail-panel-heading"><div><h2 id="company-contacts-title">Associated contacts</h2><p>People linked to this company.</p></div></div>
          {associatedContacts.length ? (
            <ul className="company-contact-list">
              {associatedContacts.map((contact) => (
                <li key={contact.id}><span className="company-contact-avatar" aria-hidden="true">{`${contact.firstName[0] || ''}${contact.lastName[0] || ''}`}</span><span><Link to={`/contacts/${contact.id}`}><strong>{contact.firstName} {contact.lastName}</strong></Link><small>{contact.jobTitle}</small><small>{contact.email}</small></span></li>
              ))}
            </ul>
          ) : <EmptyState title="No contacts linked">No saved contacts currently reference this company.</EmptyState>}
        </section>

        <section className="company-detail-panel" aria-labelledby="company-activity-title">
          <div className="company-detail-panel-heading"><div><h2 id="company-activity-title">Recent tracked activity</h2><p>Events recorded by the activity ingestion endpoint.</p></div></div>
          {company.recentActivity.length ? (
            <ol className="company-detail-activity-list">
              {company.recentActivity.map((activity) => <li key={activity.id}><strong>{activity.title}</strong><time>{formatCompanyDate(activity.date)}</time></li>)}
            </ol>
          ) : <EmptyState title="No tracked activity">No website events have been recorded for this company.</EmptyState>}
        </section>
      </div>
    </div>
  )
}
