import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import Icon from '../components/Icon'
import LeadForm from '../components/leads/LeadForm'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, PageHeader, Select } from '../components/UI'
import useAuth from '../context/useAuth'
import { leadSources, leadStatuses } from '../data/leadOptions'
import { getIntentCategory, getLeadName, intentTone, leadStatusTone, formatLeadDate, formatLeadValue } from '../utils/leadUtils'
import usePagedCollection from '../hooks/usePagedCollection'
import useDebounce from '../hooks/useDebounce'
import { mapLead } from '../services/collectionMappers'
import RemoteSelect from '../components/RemoteSelect'
import { ErrorState, LoadingState } from '../components/UI'

const PAGE_SIZE = 5

function SummaryCard({ label, value, description, icon, tone }) {
  return <article className="company-summary-card"><div className="company-summary-heading"><span>{label}</span><span className={`company-summary-icon company-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span></div><strong>{value}</strong><p>{description}</p></article>
}

function IntentDisplay({ score }) {
  const category = getIntentCategory(score)
  return (
    <div className="lead-intent-display" aria-label={`Intent score ${score} out of 100, ${category}`}>
      <div><strong>{score}</strong><span>/100</span><Badge tone={intentTone(category)}>{category}</Badge></div>
      <span className="lead-score-track" aria-hidden="true"><i style={{ width: `${score}%` }} /></span>
    </div>
  )
}

export default function LeadsPage() {
  const { user } = useAuth()
  const canEdit = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role)
  const canDelete = ['admin', 'sales_manager'].includes(user?.role)
  const isSalesRep = user?.role === 'sales_rep'
  const { companies, contacts, users, addLead, updateLead, updateLeadStatus, removeLead, refresh: refreshKey } = useOutletContext()
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('all')
  const [status, setStatus] = useState('all')
  const [source, setSource] = useState('all')
  const [assignedRep, setAssignedRep] = useState('all')
  const [intent, setIntent] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [formMode, setFormMode] = useState(null)
  const [selectedLead, setSelectedLead] = useState(null)
  const [leadToDelete, setLeadToDelete] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const debouncedSearch = useDebounce(search, 250)
  const sortMap = { 'name-asc': ['title', 'asc'], 'name-desc': ['title', 'desc'], 'value-desc': ['estimatedValue', 'desc'], 'activity-desc': ['updatedAt', 'desc'], 'intent-desc': ['title', 'asc'] }
  const [sortBy, order] = sortMap[sort]
  const { data: leads, summary, total, totalPages, page, setPage, start, end, loading, error, reload } = usePagedCollection('/api/leads', { search: debouncedSearch, companyId: companyId === 'all' ? undefined : companyId, status: status === 'all' ? undefined : status, source: source === 'all' ? undefined : source, assignedTo: assignedRep === 'all' ? undefined : assignedRep, intent: intent === 'all' ? undefined : intent, sortBy, order }, PAGE_SIZE, refreshKey, mapLead)
  const filtersActive = Boolean(search.trim()) || companyId !== 'all' || status !== 'all' || source !== 'all' || assignedRep !== 'all' || intent !== 'all' || sort !== 'name-asc'

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4500)
  }

  const resetFilters = () => {
    setSearch('')
    setCompanyId('all')
    setStatus('all')
    setSource('all')
    setAssignedRep('all')
    setIntent('all')
    setSort('name-asc')
    setPage(1)
  }

  const saveLead = async (details) => {
    try {
    if (formMode === 'edit' && selectedLead) {
      if (!await updateLead(selectedLead.id, details)) {
        notify('The selected lead status is not valid.', 'error')
        return
      }
      reload()
      notify(`${details.name} was updated.`)
    } else {
      const added = await addLead(details)
      if (!added) {
        notify('Choose a valid lead status.', 'error')
        return
      }
      resetFilters()
      setSort('activity-desc')
      reload()
      notify('Lead saved.')
    }
    setFormMode(null)
    setSelectedLead(null)
    } catch (error) { notify(error.response?.data?.message || 'Lead could not be saved.', 'error') }
  }

  const saveStatus = (lead, nextStatus) => {
    updateLeadStatus(lead.id, nextStatus)
      .then(() => { notify(`${getLeadName(lead)} status updated to ${nextStatus}.`); reload() })
      .catch((error) => notify(error.response?.data?.message || 'Lead status could not be updated.', 'error'))
  }

  const confirmDelete = () => {
    if (!leadToDelete) return
    const name = getLeadName(leadToDelete)
    removeLead(leadToDelete.id).then(() => { notify(`${name} was deleted.`); reload() }).catch((error) => notify(error.response?.data?.message || 'Lead could not be deleted.', 'error'))
    setLeadToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Lead name', render: (lead) => <Link className="companies-name-link" to={`/leads/${lead.id}`}>{lead.name}</Link> },
    { key: 'company', label: 'Company', render: (lead) => {
      const company = lead.companyRef
      return company ? <Link className="companies-name-link" to={`/companies/${company.id}`}>{company.name}</Link> : <span className="lead-unavailable">Company unavailable</span>
    } },
    { key: 'contact', label: 'Contact', render: (lead) => {
      const contact = lead.contactRef
      return contact ? <Link className="companies-name-link" to={`/contacts/${contact.id}`}>{contact.firstName} {contact.lastName}</Link> : <span className="lead-unavailable">Contact unavailable</span>
    } },
    { key: 'email', label: 'Email', render: (lead) => lead.email ? <a className="lead-email" href={`mailto:${lead.email}`}>{lead.email}</a> : 'Not provided' },
    { key: 'source', label: 'Source' },
    { key: 'status', label: 'Status', render: (lead) => (
      <div className="lead-status-control">
        <Badge tone={leadStatusTone(lead.status)}>{lead.status}</Badge>
        {canEdit && (
          <Select className="lead-status-select-field" aria-label={`Update status for ${lead.name}`} value={lead.status} onChange={(event) => saveStatus(lead, event.target.value)}>
            {leadStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
        )}
      </div>
    ) },
    { key: 'intentScore', label: 'Intent', render: (lead) => <IntentDisplay score={lead.intentScore} /> },
    { key: 'assignedRep', label: 'Sales representative' },
    { key: 'expectedValue', label: 'Expected value', className: 'numeric-cell', render: (lead) => <strong className="lead-value">{formatLeadValue(lead.expectedValue)}</strong> },
    { key: 'lastActivity', label: 'Last updated', render: (lead) => <span>{formatLeadDate(lead.lastActivity)}</span> },
    { key: 'actions', label: 'Actions', render: (lead) => (
      <div className="company-row-actions" role="group" aria-label={`Actions for ${lead.name}`}>
        <Link className="button button-quiet button-small" to={`/leads/${lead.id}`}>View</Link>
        {canEdit && <Button variant="secondary" className="button-small" aria-label={`Edit ${lead.name}`} onClick={() => { setSelectedLead(lead); setFormMode('edit') }}>Edit</Button>}
        {canDelete && <Button variant="danger" className="button-small" aria-label={`Delete ${lead.name}`} onClick={() => setLeadToDelete(lead)}>Delete</Button>}
      </div>
    ) },
  ]

  return (
    <div className="leads-page">
      <PageHeader eyebrow="Sales · Pipeline" title="Leads" description="Qualify opportunities, manage pipeline progress, and coordinate sales follow-up." actions={canEdit ? <Button onClick={() => { setSelectedLead(null); setFormMode('add') }}><span aria-hidden="true">+</span> Add lead</Button> : null} />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="lead-summary-grid" aria-label="Lead summary">
        <SummaryCard label="Total Leads" value={summary.total} description="All saved opportunities" icon="target" tone="blue" />
        <SummaryCard label="New Leads" value={summary.newLeads} description="Status: New" icon="target" tone="navy" />
        <SummaryCard label="Qualified Leads" value={summary.qualified} description="Status: Qualified" icon="check" tone="green" />
        <SummaryCard label="High-Intent Leads" value={summary.highIntent} description="Score category: High" icon="chart" tone="amber" />
        <SummaryCard label="Converted Leads" value={summary.converted} description="Status: Converted" icon="check" tone="green" />
      </section>

      <section className="company-list-panel" aria-labelledby="lead-list-title">
        <header className="company-list-heading"><div><h2 id="lead-list-title">Lead pipeline</h2><p>Filter opportunities and manage pipeline status.</p></div><Badge tone="neutral">{total} {total === 1 ? 'record' : 'records'}</Badge></header>
        <div className="leads-filter-bar">
          <SearchBar className="leads-search" label="Search leads" placeholder="Lead, company, contact, or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          <RemoteSelect label="Company" endpoint="/api/companies" value={companyId === 'all' ? '' : companyId} onChange={(event) => { setCompanyId(event.target.value || 'all'); setPage(1) }} includeAll />
          <Select label="Status" aria-label="Filter leads by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="all">All statuses</option>{leadStatuses.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Source" aria-label="Filter leads by source" value={source} onChange={(event) => { setSource(event.target.value); setPage(1) }}><option value="all">All sources</option>{leadSources.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <RemoteSelect label="Assigned rep" endpoint="/api/users/assignable" value={assignedRep === 'all' ? '' : assignedRep} onChange={(event) => { setAssignedRep(event.target.value || 'all'); setPage(1) }} includeAll />
          <Select label="Intent category" aria-label="Filter leads by intent category" value={intent} onChange={(event) => { setIntent(event.target.value); setPage(1) }}><option value="all">All intent levels</option><option value="low">Low (0–39)</option><option value="medium">Medium (40–69)</option><option value="high">High (70–100)</option></Select>
          <Select label="Sort by" aria-label="Sort leads" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}><option value="name-asc">Lead name: A to Z</option><option value="name-desc">Lead name: Z to A</option><option value="value-desc">Expected value: high to low</option><option value="activity-desc">Most recently updated</option></Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite"><span>Showing {start}–{end} of {total} leads</span><span>Sorted by {sort === 'name-asc' ? 'lead name A to Z' : sort === 'name-desc' ? 'lead name Z to A' : sort === 'value-desc' ? 'expected value' : 'most recently updated'}</span></div>
        <div className="lead-table-wrap">{error ? <><ErrorState title="Leads could not be loaded">{error}</ErrorState><Button variant="secondary" onClick={reload}>Retry</Button></> : loading && !leads.length ? <LoadingState label="Loading leads" /> : <Table columns={columns} rows={leads} caption="Leads with companies, contacts, source, status, intent score, sales representative, value, and activity." emptyMessage="No leads match these search and filter settings. Reset filters or try another search." />}</div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>

      <Modal open={Boolean(formMode)} title={formMode === 'edit' ? 'Edit lead' : 'Add lead'} onClose={() => { setFormMode(null); setSelectedLead(null) }}>
        {formMode && <LeadForm key={`${formMode}-${selectedLead?.id || 'new'}`} lead={formMode === 'edit' ? selectedLead : null} companies={companies} contacts={contacts} users={users} isSalesRep={isSalesRep} onSave={saveLead} onCancel={() => { setFormMode(null); setSelectedLead(null) }} />}
      </Modal>
      <ConfirmationDialog open={Boolean(leadToDelete)} title="Delete lead?" message={leadToDelete ? `Delete ${getLeadName(leadToDelete)}? Leads with linked tasks must have those tasks reassigned first.` : ''} confirmLabel="Delete lead" destructive onConfirm={confirmDelete} onCancel={() => setLeadToDelete(null)} />
    </div>
  )
}
