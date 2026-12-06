import { useEffect, useMemo, useRef, useState } from 'react'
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
import { contactStatuses } from '../data/contactsData'
import { contactStatusTone, formatContactDate, getContactSummary, getVisibleContacts, paginateContacts } from '../utils/contactUtils'

const PAGE_SIZE = 5

function SummaryCard({ label, value, description, icon, tone }) {
  return <article className="company-summary-card"><div className="company-summary-heading"><span>{label}</span><span className={`company-summary-icon company-icon-${tone}`} aria-hidden="true"><Icon name={icon} size={17} /></span></div><strong>{value}</strong><p>{description}</p></article>
}

function getContactName(contact) {
  return `${contact.firstName} ${contact.lastName}`.trim()
}

export default function ContactsPage() {
  const { contacts, companies, addContact, updateContact, removeContact } = useOutletContext()
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('all')
  const [status, setStatus] = useState('all')
  const [location, setLocation] = useState('all')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(1)
  const [formMode, setFormMode] = useState(null)
  const [selectedContact, setSelectedContact] = useState(null)
  const [contactToDelete, setContactToDelete] = useState(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const filteredContacts = useMemo(() => getVisibleContacts(contacts, companies, { search, companyId, status, location, sort }), [contacts, companies, search, companyId, status, location, sort])
  const pageData = paginateContacts(filteredContacts, page, PAGE_SIZE)
  const summary = getContactSummary(contacts, companies)
  const locations = useMemo(() => [...new Set(contacts.map((contact) => contact.location).filter(Boolean))].sort(), [contacts])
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
      notify(`${getContactName(selectedContact)} was updated.`)
    } else {
      await addContact(details)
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
    const nextPageCount = Math.max(1, Math.ceil((filteredContacts.length - 1) / PAGE_SIZE))
    removeContact(contactToDelete.id).then(() => notify(`${deletedName} was deleted.`)).catch((error) => notify(error.response?.data?.message || 'Contact could not be deleted.', 'error'))
    setPage((current) => Math.min(current, nextPageCount))
    setContactToDelete(null)
  }

  const columns = [
    { key: 'name', label: 'Contact name', render: (contact) => <Link className="companies-name-link" to={`/contacts/${contact.id}`}>{getContactName(contact)}</Link> },
    { key: 'jobTitle', label: 'Job title' },
    { key: 'company', label: 'Company', render: (contact) => {
      const company = companies.find((item) => item.id === contact.companyId)
      return company ? <Link className="companies-name-link" to={`/companies/${company.id}`}>{company.name}</Link> : <span className="contact-unavailable">Company unavailable</span>
    } },
    { key: 'email', label: 'Email', render: (contact) => <a className="contact-email" href={`mailto:${contact.email}`}>{contact.email}</a> },
    { key: 'phone', label: 'Phone', render: (contact) => contact.phone || '—' },
    { key: 'location', label: 'Location' },
    { key: 'status', label: 'Status', render: (contact) => <Badge tone={contactStatusTone(contact.status)}>{contact.status}</Badge> },
    { key: 'lastActivity', label: 'Last activity', render: (contact) => <span title="Illustrative activity">{formatContactDate(contact.lastActivity)}</span> },
    { key: 'actions', label: 'Actions', render: (contact) => (
      <div className="company-row-actions" role="group" aria-label={`Actions for ${getContactName(contact)}`}>
        <Link className="button button-quiet button-small" to={`/contacts/${contact.id}`}>View</Link>
        <Button variant="secondary" className="button-small" aria-label={`Edit ${getContactName(contact)}`} onClick={() => openEdit(contact)}>Edit</Button>
        <Button variant="danger" className="button-small" aria-label={`Delete ${getContactName(contact)}`} onClick={() => setContactToDelete(contact)}>Delete</Button>
      </div>
    ) },
  ]

  return (
    <div className="contacts-page">
      <PageHeader eyebrow="Sales · Relationships" title="Contacts" description="Manage people and the relationships they have with your company accounts." actions={<Button onClick={() => { setSelectedContact(null); setFormMode('add') }}><span aria-hidden="true">+</span> Add contact</Button>} />
      <p className="companies-demo-note" role="note"><span>Contact records and company relationships are loaded from the connected workspace.</span></p>

      {toast && <div className="companies-toast"><Toast message={toast.message} tone={toast.tone} /></div>}

      <section className="company-summary-grid" aria-label="Illustrative contact summary">
        <SummaryCard label="Total Contacts" value={summary.total} description="All sample contacts" icon="users" tone="blue" />
        <SummaryCard label="Active Contacts" value={summary.active} description="Status: Active" icon="check" tone="green" />
        <SummaryCard label="New Contacts" value={summary.newContacts} description="Status: New" icon="target" tone="navy" />
        <SummaryCard label="Linked to Companies" value={summary.linked} description="Valid company relationships" icon="building" tone="amber" />
      </section>

      <section className="company-list-panel" aria-labelledby="contact-list-title">
        <header className="company-list-heading"><div><h2 id="contact-list-title">Contact directory</h2><p>Search, filter, and update this illustrative list.</p></div><Badge tone="neutral">{filteredContacts.length} {filteredContacts.length === 1 ? 'record' : 'records'}</Badge></header>

        <div className="contacts-filter-bar">
          <SearchBar className="contacts-search" label="Search contacts" placeholder="Name, email, title, or company" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          <Select label="Company" aria-label="Filter by company" value={companyId} onChange={(event) => { setCompanyId(event.target.value); setPage(1) }}>
            <option value="all">All companies</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
          </Select>
          <Select label="Status" aria-label="Filter by contact status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
            <option value="all">All statuses</option>{contactStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select label="Location" aria-label="Filter by location" value={location} onChange={(event) => { setLocation(event.target.value); setPage(1) }}>
            <option value="all">All locations</option>{locations.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select label="Sort by" aria-label="Sort contacts" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
            <option value="name-asc">Name: A to Z</option><option value="name-desc">Name: Z to A</option><option value="company-asc">Company: A to Z</option><option value="activity-desc">Most recent activity</option>
          </Select>
          <Button variant="secondary" className="company-reset-button" onClick={resetFilters} disabled={!filtersActive}>Reset</Button>
        </div>

        <div className="company-results-caption" aria-live="polite"><span>Showing {pageData.start}–{pageData.end} of {filteredContacts.length} illustrative contacts</span><span>Sorted by {sort === 'name-asc' ? 'name A to Z' : sort === 'name-desc' ? 'name Z to A' : sort === 'company-asc' ? 'company name' : 'most recent activity'}</span></div>
        <div className="contacts-table-wrap"><Table columns={columns} rows={pageData.rows} caption="Illustrative contacts with company relationships, status, and activity dates." emptyMessage="No contacts match these search and filter settings. Reset filters or try another search." /></div>
        <Pagination page={pageData.page} totalPages={pageData.pageCount} onChange={setPage} />
      </section>

      <Modal open={Boolean(formMode)} title={formMode === 'edit' ? 'Edit contact' : 'Add contact'} onClose={() => { setFormMode(null); setSelectedContact(null) }}>
        {formMode && <ContactForm key={`${formMode}-${selectedContact?.id || 'new'}`} contact={formMode === 'edit' ? selectedContact : null} companies={companies} onSave={saveContact} onCancel={() => { setFormMode(null); setSelectedContact(null) }} />}
      </Modal>
      <ConfirmationDialog open={Boolean(contactToDelete)} title="Delete contact?" message={contactToDelete ? `This removes ${getContactName(contactToDelete)} from the local demo list in this browser session. It does not delete a database record.` : ''} confirmLabel="Delete contact" destructive onConfirm={confirmDelete} onCancel={() => setContactToDelete(null)} />
    </div>
  )
}
