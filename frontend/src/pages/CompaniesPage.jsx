import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import CompanyForm from '../components/companies/CompanyForm'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, PageHeader, Select } from '../components/UI'
import useAuth from '../context/useAuth'
import { companyStatuses, highIntentThreshold } from '../data/companiesData'
import { formatCompanyDate, statusTone } from '../utils/companyUtils'
import usePagedCollection from '../hooks/usePagedCollection'
import useDebounce from '../hooks/useDebounce'
import { mapCompany } from '../services/collectionMappers'
import { ErrorState, LoadingState } from '../components/UI'

const PAGE_SIZE = 5

function SummaryCard({ label, value, description, icon, tone }) {
  return (
    <article className="company-summary-card">
      <div className="company-summary-heading"><span>{label}</span><span className={`company-summary-icon company-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span></div>
      <strong>{value}</strong>
      <p>{description}</p>
    </article>
  )
}

function displayWebsite(website) {
  if (!website) return '—'
  try { return new URL(website).hostname } catch { return website }
}

export default function CompaniesPage() {
  const { user } = useAuth()
  const canEdit = ['admin', 'sales_manager'].includes(user?.role)
  const canArchive = user?.role === 'admin'
  const [searchParams] = useSearchParams()
  const { addCompany, updateCompany, removeCompany, refresh: refreshKey } = useOutletContext()
  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [status, setStatus] = useState('all')
  const [industry, setIndustry] = useState('all')
  const [sort, setSort] = useState('intent-desc')
  const [formMode, setFormMode] = useState(null)
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [companyToDelete, setCompanyToDelete] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const debouncedSearch = useDebounce(search, 250)
  const sortMap = { 'intent-desc': ['intentScore', 'desc'], 'intent-asc': ['intentScore', 'asc'], 'name-asc': ['name', 'asc'], 'name-desc': ['name', 'desc'], 'activity-desc': ['updatedAt', 'desc'] }
  const [sortBy, order] = sortMap[sort]
  const { data: companies, summary, total, totalPages, page, setPage, start, end, loading, error, reload } = usePagedCollection('/api/companies', { search: debouncedSearch, status: status === 'all' ? undefined : status, industry: industry === 'all' ? undefined : industry, sortBy, order }, PAGE_SIZE, refreshKey, mapCompany)
  const filtersActive = Boolean(search.trim()) || status !== 'all' || industry !== 'all' || sort !== 'intent-desc'

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(''), 4500)
  }

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setIndustry('all')
    setSort('intent-desc')
    setPage(1)
  }

  const openEdit = (company) => {
    setSelectedCompany(company)
    setFormMode('edit')
  }

  const saveCompany = async (details) => {
    try {
    if (formMode === 'edit' && selectedCompany) {
      await updateCompany(selectedCompany.id, details)
      reload()
      notify(`${selectedCompany.name} was updated.`)
    } else {
      await addCompany(details)
      reload()
      setSearch('')
      setStatus('all')
      setIndustry('all')
      setSort('activity-desc')
      setPage(1)
      notify('Company saved.')
    }
    setFormMode(null)
    setSelectedCompany(null)
    } catch (error) { notify(error.response?.data?.message || 'Company could not be saved.', 'error') }
  }

  const confirmDelete = () => {
    if (!companyToDelete) return
    const deletedName = companyToDelete.name
    removeCompany(companyToDelete.id).then(() => { notify(`${deletedName} was archived.`); reload() }).catch((error) => notify(error.response?.data?.message || 'Company could not be archived.', 'error'))
    setCompanyToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Company', render: (row) => <Link className="companies-name-link" to={`/companies/${row.id}`}>{row.name}</Link> },
    { key: 'industry', label: 'Industry' },
    { key: 'website', label: 'Website', render: (row) => <span className="company-website">{displayWebsite(row.website)}</span> },
    { key: 'location', label: 'Location' },
    { key: 'companySize', label: 'Company size', render: (row) => <span>{row.companySize} employees</span> },
    { key: 'status', label: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge> },
    { key: 'intentScore', label: 'Intent score', className: 'numeric-cell', render: (row) => (
      <span className={`company-intent-score${row.intentScore >= highIntentThreshold ? ' is-high' : ''}`} aria-label={`Intent score ${row.intentScore} out of 100`}>
        <strong>{row.intentScore}</strong><span aria-hidden="true"><i style={{ width: `${row.intentScore}%` }} /></span>
      </span>
    ) },
    { key: 'lastActivity', label: 'Last activity', render: (row) => <span title={row.activityLabel}>{formatCompanyDate(row.lastActivity)}</span> },
    { key: 'actions', label: 'Actions', render: (row) => (
      <div className="company-row-actions" role="group" aria-label={`Actions for ${row.name}`}>
        <Link className="button button-quiet button-small" to={`/companies/${row.id}`}>View</Link>
        {canEdit && <Button variant="secondary" className="button-small" aria-label={`Edit ${row.name}`} onClick={() => openEdit(row)}>Edit</Button>}
        {canArchive && <Button variant="danger" className="button-small" aria-label={`Archive ${row.name}`} onClick={() => setCompanyToDelete(row)}>Archive</Button>}
      </div>
    ) },
  ]

  return (
    <div className="companies-page">
      <PageHeader
        eyebrow="Sales · Accounts"
        title="Companies"
        description="Manage and review company accounts, account details, and tracked intent signals."
        actions={canEdit ? <Button onClick={() => { setSelectedCompany(null); setFormMode('add') }}><span aria-hidden="true">+</span> Add company</Button> : null}
      />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="company-summary-grid" aria-label="Company summary">
        <SummaryCard label="Total Companies" value={summary.total} description="Active workspace accounts" icon="building" tone="blue" />
        <SummaryCard label="Active Companies" value={summary.active} description="Status: Active" icon="check" tone="green" />
        <SummaryCard label="Prospective Companies" value={summary.prospects} description="Status: Prospect" icon="target" tone="navy" />
        <SummaryCard label="High-Intent Companies" value={summary.highIntent} description={`Intent score ${highIntentThreshold}+`} icon="chart" tone="amber" />
      </section>

      <section className="company-list-panel" aria-labelledby="company-list-title">
        <header className="company-list-heading">
          <div><h2 id="company-list-title">Company accounts</h2><p>Search, filter, and manage saved company records.</p></div>
          <Badge tone="neutral">{total} {total === 1 ? 'record' : 'records'}</Badge>
        </header>

        <div className="companies-filter-bar">
          <SearchBar
            className="companies-search"
            label="Search companies"
            placeholder="Search name, industry, or location"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1) }}
          />
          <Select label="Status" aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            {companyStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
          </Select>
          <SearchBar className="companies-industry-filter" label="Filter by industry" placeholder="Any industry" value={industry === 'all' ? '' : industry} onChange={(event) => { setIndustry(event.target.value || 'all'); setPage(1) }} />
          <Select label="Sort by" aria-label="Sort companies" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
            <option value="intent-desc">Intent score: high to low</option>
            <option value="intent-asc">Intent score: low to high</option>
            <option value="name-asc">Company name: A to Z</option>
            <option value="name-desc">Company name: Z to A</option>
            <option value="activity-desc">Most recent activity</option>
          </Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite">
          <span>Showing {start}–{end} of {total} companies</span>
          <span>Sorted by {sort === 'intent-desc' ? 'highest intent score' : sort === 'intent-asc' ? 'lowest intent score' : sort === 'name-asc' ? 'company name A to Z' : sort === 'name-desc' ? 'company name Z to A' : 'most recent activity'}</span>
        </div>
        <div className="company-table-wrap">
          {error ? <><ErrorState title="Companies could not be loaded">{error}</ErrorState><Button variant="secondary" onClick={reload}>Retry</Button></> : loading && !companies.length ? <LoadingState label="Loading companies" /> : <Table columns={columns} rows={companies} caption="Company accounts with status, intent score, and recent activity." emptyMessage="No companies match these search and filter settings. Reset filters or try another search." />}
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>

      <Modal
        open={Boolean(formMode)}
        title={formMode === 'edit' ? 'Edit company' : 'Add company'}
        onClose={() => { setFormMode(null); setSelectedCompany(null) }}
      >
        {formMode && <CompanyForm key={`${formMode}-${selectedCompany?.id || 'new'}`} company={formMode === 'edit' ? selectedCompany : null} onSave={saveCompany} onCancel={() => { setFormMode(null); setSelectedCompany(null) }} />}
      </Modal>

      <ConfirmationDialog
        open={Boolean(companyToDelete)}
        title="Archive this company?"
        message={companyToDelete ? `Archive ${companyToDelete.name}? Companies with linked contacts, leads, tasks, or campaign targets must have those records reassigned or removed first.` : ''}
        confirmLabel="Archive company"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setCompanyToDelete(null)}
      />
    </div>
  )
}
