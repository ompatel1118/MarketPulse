export function getContactSummary(contacts, companies) {
  const companyIds = new Set(companies.map((company) => company.id))
  return {
    total: contacts.length,
    active: contacts.filter((contact) => contact.status === 'Active').length,
    newContacts: contacts.filter((contact) => contact.status === 'New').length,
    linked: contacts.filter((contact) => companyIds.has(contact.companyId)).length,
  }
}

export function getVisibleContacts(contacts, companies, { search, companyId, status, location, sort }) {
  const query = search.trim().toLocaleLowerCase()
  const filtered = contacts.filter((contact) => {
    const company = companies.find((item) => item.id === contact.companyId)
    const companyName = company?.name || 'Company unavailable'
    const matchesSearch = !query || [contact.firstName, contact.lastName, `${contact.firstName} ${contact.lastName}`, contact.email, contact.jobTitle, companyName]
      .some((value) => value.toLocaleLowerCase().includes(query))
    return matchesSearch
      && (companyId === 'all' || contact.companyId === companyId)
      && (status === 'all' || contact.status === status)
      && (location === 'all' || contact.location === location)
  })

  return filtered.sort((first, second) => {
    const firstName = `${first.firstName} ${first.lastName}`
    const secondName = `${second.firstName} ${second.lastName}`
    if (sort === 'name-desc') return secondName.localeCompare(firstName)
    if (sort === 'company-asc') {
      const firstCompany = companies.find((company) => company.id === first.companyId)?.name || ''
      const secondCompany = companies.find((company) => company.id === second.companyId)?.name || ''
      return firstCompany.localeCompare(secondCompany) || firstName.localeCompare(secondName)
    }
    if (sort === 'activity-desc') return Date.parse(second.lastActivity) - Date.parse(first.lastActivity)
    return firstName.localeCompare(secondName)
  })
}

export function paginateContacts(contacts, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(contacts.length / pageSize))
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const startIndex = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    rows: contacts.slice(startIndex, startIndex + pageSize),
    start: contacts.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, contacts.length),
  }
}

export function validateContactForm(values) {
  const errors = {}
  if (!values.firstName.trim()) errors.firstName = 'Enter a first name.'
  if (!values.lastName.trim()) errors.lastName = 'Enter a last name.'
  if (!values.jobTitle.trim()) errors.jobTitle = 'Enter a job title.'
  if (!values.email.trim()) errors.email = 'Enter an email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (values.phone.trim() && !/^\+?[\d(][\d\s().-]{6,20}$/.test(values.phone.trim())) errors.phone = 'Enter a valid phone number, including its country code if needed.'
  if (!values.companyId) errors.companyId = 'Choose a company.'
  if (!values.location.trim()) errors.location = 'Enter a location.'
  if (!values.status) errors.status = 'Choose a contact status.'
  return errors
}

export function formatContactDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

export function contactStatusTone(status) {
  if (status === 'Active') return 'green'
  if (status === 'New') return 'blue'
  return 'neutral'
}
