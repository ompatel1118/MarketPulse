import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog'
import ContactForm from '../components/contacts/ContactForm'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import SearchBar from '../components/SearchBar'
import Table from '../components/Table'
import Toast from '../components/Toast'
import { Badge, Button, PageHeader, Select } from '../components/UI'
import useAuth from '../context/useAuth'
import { contactStatuses } from '../data/contactsData'
import { contactStatusTone, formatContactDate } from '../utils/contactUtils'
import usePagedCollection from '../hooks/usePagedCollection'
import useDebounce from '../hooks/useDebounce'
import { mapContact } from '../services/collectionMappers'
import { ErrorState, LoadingState } from '../components/UI'
import RemoteSelect from '../components/RemoteSelect'

const PAGE_SIZE = 5

function SummaryCard({ label, value, description, icon, tone }) {
  return <article className="company-summary-card"><div className="company-summary-heading"><span>{label}</span><span className={`company-summary-icon company-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span></div><strong>{value}</strong><p>{description}</p></article>
}

function getContactName(contact) {
  return `${contact.firstName} ${contact.lastName}`.trim()
}

export default function ContactsPage() {
  const { user } = useAuth()
  const canEdit = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role)
  const { addContact, updateContact, removeContact, refresh: refreshKey } = useOutletContext()
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('all')
  const [status, setStatus] = useState('all')
  const [location, setLocation] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [formMode, setFormMode] = useState(null)
  const [selectedContact, setSelectedContact] = useState(null)
  const [contactToDelete, setContactToDelete] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const debouncedSearch = useDebounce(search, 250)
  const sortMap = { 'name-asc': ['firstName', 'asc'], 'name-desc': ['firstName', 'desc'], 'company-asc': ['firstName', 'asc'], 'activity-desc': ['updatedAt', 'desc'] }
  const [sortBy, order] = sortMap[sort]
  const { data: contacts, summary, total, totalPages, page, setPage, start, end, loading, error, reload } = usePagedCollection('/api/contacts', { search: debouncedSearch, companyId: companyId === 'all' ? undefined : companyId, status: status === 'all' ? undefined : status, location: location === 'all' ? undefined : location, sortBy, order }, PAGE_SIZE, refreshKey, mapContact)
  const filtersActive = Boolean(search.trim()) || companyId !== 'all' || status !== 'all' || location !== 'all' || sort !== 'name-asc'

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const notify = (message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(''), 4500)
  }

  const resetFilters = () => {
    setSearch('')
    setCompanyId('all')
    setStatus('all')
    setLocation('all')
    setSort('name-asc')
    setPage(1)
  }

  const openEdit = (contact) => {
    setSelectedContact(contact)
    setFormMode('edit')
  }

  const saveContact = async (details) => {
    try {
    if (formMode === 'edit' && selectedContact) {
      await updateContact(selectedContact.id, details)
      reload()
      notify(`${getContactName(selectedContact)} was updated.`)
    } else {
      await addContact(details)
      reload()
      setSearch('')
      setCompanyId('all')
      setStatus('all')
      setLocation('all')
      setSort('activity-desc')
      setPage(1)
      notify('Contact saved.')
    }
    setFormMode(null)
    setSelectedContact(null)
    } catch (error) { notify(error.response?.data?.message || 'Contact could not be saved.', 'error') }
  }

  const confirmDelete = () => {
    if (!contactToDelete) return
    const deletedName = getContactName(contactToDelete)
    removeContact(contactToDelete.id).then(() => { notify(`${deletedName} was deleted.`); reload() }).catch((error) => notify(error.response?.data?.message || 'Contact could not be deleted.', 'error'))
    setContactToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Contact name', render: (contact) => <Link className="companies-name-link" to={`/contacts/${contact.id}`}>{getContactName(contact)}</Link> },
    { key: 'jobTitle', label: 'Job title' },
    { key: 'company', label: 'Company', render: (contact) => {
        const company = contact.companyRef
      return company ? <Link className="companies-name-link" to={`/companies/${company.id}`}>{company.name}</Link> : <span className="contact-unavailable">Company unavailable</span>
    } },
    { key: 'email', label: 'Email', render: (contact) => <a className="contact-email" href={`mailto:${contact.email}`}>{contact.email}</a> },
    { key: 'phone', label: 'Phone', render: (contact) => contact.phone || '—' },
    { key: 'location', label: 'Location' },
    { key: 'status', label: 'Status', render: (contact) => <Badge tone={contactStatusTone(contact.status)}>{contact.status}</Badge> },
    { key: 'lastActivity', label: 'Last updated', render: (contact) => <span>{formatContactDate(contact.lastActivity)}</span> },
    { key: 'actions', label: 'Actions', render: (contact) => (
      <div className="company-row-actions" role="group" aria-label={`Actions for ${getContactName(contact)}`}>
        <Link className="button button-quiet button-small" to={`/contacts/${contact.id}`}>View</Link>
        {canEdit && <Button variant="secondary" className="button-small" aria-label={`Edit ${getContactName(contact)}`} onClick={() => openEdit(contact)}>Edit</Button>}
        {canEdit && <Button variant="danger" className="button-small" aria-label={`Delete ${getContactName(contact)}`} onClick={() => setContactToDelete(contact)}>Delete</Button>}
      </div>
    ) },
  ]

  return (
    <div className="contacts-page">
      <PageHeader eyebrow="Sales · Relationships" title="Contacts" description="Manage people and the relationships they have with your company accounts." actions={canEdit ? <Button onClick={() => { setSelectedContact(null); setFormMode('add') }}><span aria-hidden="true">+</span> Add contact</Button> : null} />

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="company-summary-grid" aria-label="Contact summary">
        <SummaryCard label="Total Contacts" value={summary.total} description="Saved contacts" icon="users" tone="blue" />
        <SummaryCard label="Active Contacts" value={summary.active} description="Status: Active" icon="check" tone="green" />
        <SummaryCard label="New Contacts" value={summary.newContacts} description="Status: New" icon="target" tone="navy" />
        <SummaryCard label="Linked to Companies" value={summary.linked} description="Valid company relationships" icon="building" tone="amber" />
      </section>

      <section className="company-list-panel" aria-labelledby="contact-list-title">
        <header className="company-list-heading"><div><h2 id="contact-list-title">Contact directory</h2><p>Search, filter, and manage saved contacts.</p></div><Badge tone="neutral">{total} {total === 1 ? 'record' : 'records'}</Badge></header>

        <div className="contacts-filter-bar">
          <SearchBar className="contacts-search" label="Search contacts" placeholder="Name, email, title, or company" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          <RemoteSelect label="Company" endpoint="/api/companies" value={companyId === 'all' ? '' : companyId} onChange={(item) => { setCompanyId(item?.id || 'all'); setPage(1) }} includeAll />
          <Select label="Status" aria-label="Filter by contact status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
            <option value="all">All statuses</option>{contactStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <SearchBar className="contacts-location-filter" label="Filter by location" placeholder="Any location" value={location === 'all' ? '' : location} onChange={(event) => { setLocation(event.target.value || 'all'); setPage(1) }} />
          <Select label="Sort by" aria-label="Sort contacts" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
            <option value="name-asc">Name: A to Z</option><option value="name-desc">Name: Z to A</option><option value="company-asc">Company: A to Z</option><option value="activity-desc">Most recent activity</option>
          </Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite"><span>Showing {start}–{end} of {total} contacts</span><span>Sorted by {sort === 'name-asc' ? 'name A to Z' : sort === 'name-desc' ? 'name Z to A' : sort === 'company-asc' ? 'company name' : 'most recent activity'}</span></div>
        <div className="contacts-table-wrap">{error ? <><ErrorState title="Contacts could not be loaded">{error}</ErrorState><Button variant="secondary" onClick={reload}>Retry</Button></> : loading && !contacts.length ? <LoadingState label="Loading contacts" /> : <Table columns={columns} rows={contacts} caption="Contacts with company relationships, status, and update dates." emptyMessage="No contacts match these search and filter settings. Reset filters or try another search." />}</div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>

      <Modal open={Boolean(formMode)} title={formMode === 'edit' ? 'Edit contact' : 'Add contact'} onClose={() => { setFormMode(null); setSelectedContact(null) }}>
        {formMode && <ContactForm key={`${formMode}-${selectedContact?.id || 'new'}`} contact={formMode === 'edit' ? selectedContact : null} onSave={saveContact} onCancel={() => { setFormMode(null); setSelectedContact(null) }} />}
      </Modal>
      <ConfirmationDialog open={Boolean(contactToDelete)} title="Delete contact?" message={contactToDelete ? `Delete ${getContactName(contactToDelete)}? Contacts linked to existing leads or tasks must have those records reassigned first.` : ''} confirmLabel="Delete contact" destructive onConfirm={confirmDelete} onCancel={() => setContactToDelete(null)} />
    </div>
  )
}
