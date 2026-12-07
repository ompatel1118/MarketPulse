import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Badge, Button, EmptyState, PageHeader } from '../components/UI'
import useAuth from '../context/useAuth'
import { getActivityPoints, getIntentCategory, intentActivityLabels, intentTone, leadStatusTone, formatLeadDate, formatLeadValue } from '../utils/leadUtils'

export default function LeadDetailPage() {
  const { leadId } = useParams()
  const { user } = useAuth()
  const canEdit = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role)
  const { leads, companies, contacts, addLeadNote } = useOutletContext()
  const lead = leads.find((item) => item.id === leadId)
  const company = lead && companies.find((item) => item.id === lead.companyId)
  const contact = lead && contacts.find((item) => item.id === lead.contactId)
  const [noteText, setNoteText] = useState('')
  const [noteError, setNoteError] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  if (!lead) {
    return <div className="lead-detail-page"><PageHeader eyebrow="Sales · Leads" title="Lead not found" description="This saved lead is not available." /><EmptyState title="Lead unavailable"><Link className="button button-secondary" to="/leads">Back to Leads</Link></EmptyState></div>
  }

  const submitNote = async (event) => {
    event.preventDefault()
    if (!noteText.trim()) {
      setNoteError('Enter a note before saving.')
      return
    }
    setSavingNote(true)
    setNoteError('')
    try {
      await addLeadNote(lead.id, noteText.trim())
      setNoteText('')
    } catch (error) {
      setNoteError(error.response?.data?.message || 'Could not save the note.')
    } finally {
      setSavingNote(false)
    }
  }

  const category = getIntentCategory(lead.intentScore)
  return (
    <div className="lead-detail-page">
      <PageHeader eyebrow="Sales · Leads" title={lead.name} description="Saved opportunity, backend calculated intent, and company activity." actions={<Link className="button button-secondary" to="/leads">Back to Leads</Link>} />

      <section className="company-detail-panel lead-detail-overview" aria-labelledby="lead-overview-title">
        <div className="company-detail-panel-heading"><div><h2 id="lead-overview-title">Lead overview</h2><p>Qualification and ownership information for this saved opportunity.</p></div><Badge tone={leadStatusTone(lead.status)}>{lead.status}</Badge></div>
        <dl className="lead-detail-fields">
          <div><dt>Company</dt><dd>{company ? <Link to={`/companies/${company.id}`}>{company.name}</Link> : <span className="lead-unavailable">Company unavailable</span>}</dd></div>
          <div><dt>Company industry</dt><dd>{company?.industry || 'Not available'}</dd></div>
          <div><dt>Company location</dt><dd>{company?.location || 'Not available'}</dd></div>
          <div><dt>Associated contact</dt><dd>{contact ? <Link to={`/contacts/${contact.id}`}>{contact.firstName} {contact.lastName}</Link> : <span className="lead-unavailable">Contact unavailable</span>}</dd></div>
          <div><dt>Contact email</dt><dd>{contact?.email || 'Not available'}</dd></div>
          <div><dt>Lead email</dt><dd>{lead.email || 'Not provided'}</dd></div>
          <div><dt>Phone</dt><dd>{lead.phone || 'Not provided'}</dd></div>
          <div><dt>Source</dt><dd>{lead.source}</dd></div>
          <div><dt>Assigned sales representative</dt><dd>{lead.assignedRep}</dd></div>
          <div><dt>Expected value</dt><dd>{formatLeadValue(lead.expectedValue)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatLeadDate(lead.lastActivity)}</dd></div>
          <div><dt>Intent score</dt><dd className="lead-detail-intent"><strong>{lead.intentScore}/100</strong><Badge tone={intentTone(category)}>{category} intent</Badge></dd></div>
        </dl>
        <div className="lead-detail-notes">
          <h3>Notes</h3>
          <p>{lead.notes || 'No summary description for this lead.'}</p>
          {lead.notesList?.length > 0 && (
            <ul className="lead-notes-feed">
              {lead.notesList.map((note) => (
                <li key={note.id}>
                  <span>{note.text}</span>
                  <time>{formatLeadDate(note.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
          {canEdit && (
            <form className="lead-note-form" onSubmit={submitNote}>
              <label className="field-label" htmlFor="lead-note-input">Add follow-up note</label>
              <div className="lead-note-input-row">
                <input
                  id="lead-note-input"
                  className="input"
                  maxLength="2000"
                  placeholder="Record call outcome or next step…"
                  value={noteText}
                  onChange={(event) => { setNoteText(event.target.value); setNoteError('') }}
                />
                <Button type="submit" variant="secondary" disabled={savingNote}>{savingNote ? 'Saving…' : 'Add note'}</Button>
              </div>
              {noteError && <span className="field-error">{noteError}</span>}
            </form>
          )}
        </div>
      </section>

      <div className="lead-detail-columns">
        <section className="company-detail-panel" aria-labelledby="lead-status-history-title">
          <div className="company-detail-panel-heading"><div><h2 id="lead-status-history-title">Status history</h2><p>Changes recorded by the lead workflow.</p></div></div>
          {lead.statusHistory?.length ? <ol className="lead-history-list">{lead.statusHistory.map((entry) => <li key={entry.id}><span className="lead-history-marker" aria-hidden="true" /><div><strong>{entry.title}</strong><span><Badge tone={leadStatusTone(entry.status)}>{entry.status}</Badge></span><time>{formatLeadDate(entry.date)}</time></div></li>)}</ol> : <EmptyState title="No status history">No status changes are recorded for this lead yet.</EmptyState>}
        </section>

        <section className="company-detail-panel" aria-labelledby="lead-activity-title">
          <div className="company-detail-panel-heading"><div><h2 id="lead-activity-title">Company activity</h2><p>Tracked company events and score contribution.</p></div></div>
          {lead.activityHistory?.length ? <ol className="company-detail-activity-list">{lead.activityHistory.map((activity) => <li key={activity.id}><span className="lead-activity-copy"><strong>{intentActivityLabels[activity.eventType] || activity.title}</strong><small>Recorded event · +{activity.scoreAwarded ?? getActivityPoints(activity)} points</small></span><time>{formatLeadDate(activity.date)}</time></li>)}</ol> : <EmptyState title="No tracked activity">No tracked company events are available for this lead.</EmptyState>}
        </section>
      </div>
    </div>
  )
}
