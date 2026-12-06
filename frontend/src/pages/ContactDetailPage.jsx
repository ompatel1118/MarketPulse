import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Badge, EmptyState, PageHeader } from '../components/UI'
import { contactStatusTone, formatContactDate } from '../utils/contactUtils'

export default function ContactDetailPage() {
  const { contactId } = useParams()
  const { contacts, companies } = useOutletContext()
  const contact = contacts.find((item) => item.id === contactId)
  const company = contact && companies.find((item) => item.id === contact.companyId)

  if (!contact) {
    return <div className="contact-detail-page"><PageHeader eyebrow="Sales · Contacts" title="Contact not found" description="This saved contact is not available." /><EmptyState title="Contact unavailable"><Link className="button button-secondary" to="/contacts">Back to Contacts</Link></EmptyState></div>
  }

  const fullName = `${contact.firstName} ${contact.lastName}`.trim()
  return (
    <div className="contact-detail-page">
      <PageHeader eyebrow="Sales · Contacts" title={fullName} description="Saved contact profile and company relationship." actions={<Link className="button button-secondary" to="/contacts">Back to Contacts</Link>} />

      <section className="company-detail-panel contact-detail-panel" aria-labelledby="contact-profile-title">
        <div className="company-detail-panel-heading"><div><h2 id="contact-profile-title">Contact profile</h2><p>Personal and relationship information from this saved record.</p></div><Badge tone={contactStatusTone(contact.status)}>{contact.status}</Badge></div>
        <dl className="contact-detail-fields">
          <div><dt>Job title</dt><dd>{contact.jobTitle || 'Not provided'}</dd></div>
          <div><dt>Email</dt><dd>{contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : 'Not provided'}</dd></div>
          <div><dt>Phone</dt><dd>{contact.phone || 'Not provided'}</dd></div>
          <div><dt>Company</dt><dd>{company ? <Link to={`/companies/${company.id}`}>{company.name}</Link> : 'Company unavailable'}</dd></div>
          <div><dt>Company industry</dt><dd>{company?.industry || 'Not available'}</dd></div>
          <div><dt>Company location</dt><dd>{company?.location || 'Not available'}</dd></div>
          <div><dt>Contact location</dt><dd>{contact.location || 'Not provided'}</dd></div>
          <div><dt>Last updated</dt><dd>{formatContactDate(contact.lastActivity)}</dd></div>
        </dl>
        <div className="contact-detail-notes"><h3>Notes</h3><p>{contact.notes || 'No notes for this contact.'}</p></div>
      </section>

      <section className="company-detail-panel contact-interactions" aria-labelledby="contact-interactions-title">
        <div className="company-detail-panel-heading"><div><h2 id="contact-interactions-title">Recent interactions</h2><p>Interaction events are recorded at company level.</p></div></div>
        {contact.interactions?.length ? <ol className="company-detail-activity-list">{contact.interactions.map((interaction) => <li key={interaction.id}><strong>{interaction.title}</strong><time>{formatContactDate(interaction.date)}</time></li>)}</ol> : <EmptyState title="No contact interactions">No interaction events are linked directly to this contact.</EmptyState>}
      </section>
    </div>
  )
}
