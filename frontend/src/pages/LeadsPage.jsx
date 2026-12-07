import { useEffect, useMemo, useRef, useState } from 'react'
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
import { getIntentCategory, getLeadName, getLeadSummary, getVisibleLeads, intentTone, leadStatusTone, formatLeadDate, formatLeadValue, paginateLeads } from '../utils/leadUtils'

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

function companyForLead(lead, companies) {
  return companies.find((company) => company.id === lead.companyId)
}

export default function LeadsPage() {
  const { user } = useAuth()
  const canEdit = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role)
  const canDelete = ['admin', 'sales_manager'].includes(user?.role)
  const isSalesRep = user?.role === 'sales_rep'
  const { leads, companies, contacts, users, addLead, updateLead, updateLeadStatus, removeLead } = useOutletContext()
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('all')
  const [status, setStatus] = useState('all')
  const [source, setSource] = useState('all')
  const [assignedRep, setAssignedRep] = useState('all')
  const [intent, setIntent] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState(null)
  const [selectedLead, setSelectedLead] = useState(null)
  const [leadToDelete, setLeadToDelete] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const visibleLeads = useMemo(() => getVisibleLeads(leads, companies, contacts, { search, companyId, status, source, assignedRep, intent, sort }), [leads, companies, contacts, search, companyId, status, source, assignedRep, intent, sort])
  const pageData = paginateLeads(visibleLeads, page, PAGE_SIZE)
  const summary = getLeadSummary(leads)
  const representatives = useMemo(() => [...new Set(leads.map((lead) => lead.assignedRep).filter(Boolean))].sort(), [leads])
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
      notify(`${details.name} was updated.`)
    } else {
      const added = await addLead(details)
      if (!added) {
        notify('Choose a valid lead status.', 'error')
        return
      }
      resetFilters()
      setSort('activity-desc')
      notify('Lead saved.')
    }
    setFormMode(null)
    setSelectedLead(null)
    } catch (error) { notify(error.response?.data?.message || 'Lead could not be saved.', 'error') }
  }

  const saveStatus = (lead, nextStatus) => {
    updateLeadStatus(lead.id, nextStatus)
      .then(() => notify(`${getLeadName(lead)} status updated to ${nextStatus}.`))
      .catch((error) => notify(error.response?.data?.message || 'Lead status could not be updated.', 'error'))
  }

  const confirmDelete = () => {
    if (!leadToDelete) return
    const name = getLeadName(leadToDelete)
    const nextPageCount = Math.max(1, Math.ceil((visibleLeads.length - 1) / PAGE_SIZE))
    removeLead(leadToDelete.id).then(() => notify(`${name} was deleted.`)).catch((error) => notify(error.response?.data?.message || 'Lead could not be deleted.', 'error'))
    setPage((current) => Math.min(current, nextPageCount))
    setLeadToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Lead name', render: (lead) => <Link className="companies-name-link" to={`/leads/${lead.id}`}>{lead.name}</Link> },
    { key: 'company', label: 'Company', render: (lead) => {
      const company = companyForLead(lead, companies)
      return company ? <Link className="companies-name-link" to={`/companies/${company.id}`}>{company.name}</Link> : <span className="lead-unavailable">Company unavailable</span>
    } },
    { key: 'contact', label: 'Contact', render: (lead) => {
      const contact = contacts.find((item) => item.id === lead.contactId)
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
        <header className="company-list-heading"><div><h2 id="lead-list-title">Lead pipeline</h2><p>Filter opportunities and manage pipeline status.</p></div><Badge tone="neutral">{visibleLeads.length} {visibleLeads.length === 1 ? 'record' : 'records'}</Badge></header>
        <div className="leads-filter-bar">
          <SearchBar className="leads-search" label="Search leads" placeholder="Lead, company, contact, or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          <Select label="Company" aria-label="Filter leads by company" value={companyId} onChange={(event) => { setCompanyId(event.target.value); setPage(1) }}><option value="all">All companies</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</Select>
          <Select label="Status" aria-label="Filter leads by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="all">All statuses</option>{leadStatuses.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Source" aria-label="Filter leads by source" value={source} onChange={(event) => { setSource(event.target.value); setPage(1) }}><option value="all">All sources</option>{leadSources.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Assigned rep" aria-label="Filter leads by assigned representative" value={assignedRep} onChange={(event) => { setAssignedRep(event.target.value); setPage(1) }}><option value="all">All representatives</option>{representatives.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Select label="Intent category" aria-label="Filter leads by intent category" value={intent} onChange={(event) => { setIntent(event.target.value); setPage(1) }}><option value="all">All intent levels</option><option value="low">Low (0–39)</option><option value="medium">Medium (40–69)</option><option value="high">High (70–100)</option></Select>
          <Select label="Sort by" aria-label="Sort leads" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}><option value="name-asc">Lead name: A to Z</option><option value="name-desc">Lead name: Z to A</option><option value="intent-desc">Intent score: high to low</option><option value="value-desc">Expected value: high to low</option><option value="activity-desc">Most recent activity</option></Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite"><span>Showing {pageData.start}–{pageData.end} of {visibleLeads.length} leads</span><span>Sorted by {sort === 'name-asc' ? 'lead name A to Z' : sort === 'name-desc' ? 'lead name Z to A' : sort === 'intent-desc' ? 'intent score' : sort === 'value-desc' ? 'expected value' : 'most recent activity'}</span></div>
        <div className="lead-table-wrap"><Table columns={columns} rows={pageData.rows} caption="Leads with companies, contacts, source, status, intent score, sales representative, value, and activity." emptyMessage="No leads match these search and filter settings. Reset filters or try another search." /></div>
        <Pagination page={pageData.page} totalPages={pageData.pageCount} onChange={setPage} />
      </section>

      <Modal open={Boolean(formMode)} title={formMode === 'edit' ? 'Edit lead' : 'Add lead'} onClose={() => { setFormMode(null); setSelectedLead(null) }}>
        {formMode && <LeadForm key={`${formMode}-${selectedLead?.id || 'new'}`} lead={formMode === 'edit' ? selectedLead : null} companies={companies} contacts={contacts} users={users} isSalesRep={isSalesRep} onSave={saveLead} onCancel={() => { setFormMode(null); setSelectedLead(null) }} />}
      </Modal>
      <ConfirmationDialog open={Boolean(leadToDelete)} title="Delete lead?" message={leadToDelete ? `Delete ${getLeadName(leadToDelete)}? Leads with linked tasks must have those tasks reassigned first.` : ''} confirmLabel="Delete lead" destructive onConfirm={confirmDelete} onCancel={() => setLeadToDelete(null)} />
    </div>
  )
}
