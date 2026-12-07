import { highIntentThreshold } from '../data/companiesData.js'

export function getCompanySummary(companies) {
  return {
    total: companies.length,
    active: companies.filter((company) => company.status === 'Active').length,
    prospects: companies.filter((company) => company.status === 'Prospect').length,
    highIntent: companies.filter((company) => company.intentScore >= highIntentThreshold).length,
  }
}

export function getVisibleCompanies(companies, { search, status, industry, sort }) {
  const query = search.trim().toLocaleLowerCase()
  const filtered = companies.filter((company) => {
    const matchesSearch = !query || [company.name, company.industry, company.location]
      .some((value) => value.toLocaleLowerCase().includes(query))
    return matchesSearch
      && (status === 'all' || company.status === status)
      && (industry === 'all' || company.industry === industry)
  })

  const sorted = filtered.slice()
  sorted.sort((first, second) => {
    if (sort === 'name-asc') return first.name.localeCompare(second.name)
    if (sort === 'name-desc') return second.name.localeCompare(first.name)
    if (sort === 'intent-asc') return first.intentScore - second.intentScore
    if (sort === 'activity-desc') return Date.parse(second.lastActivity) - Date.parse(first.lastActivity)
    return second.intentScore - first.intentScore
  })
  return sorted
}

export function paginateCompanies(companies, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(companies.length / pageSize))
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const startIndex = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    rows: companies.slice(startIndex, startIndex + pageSize),
    start: companies.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, companies.length),
  }
}

export function validateCompanyForm(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Enter a company name.'
  if (!values.industry) errors.industry = 'Choose an industry.'
  if (!values.location.trim()) errors.location = 'Enter a location.'
  if (!values.companySize) errors.companySize = 'Choose a company size.'
  if (!values.status) errors.status = 'Choose a status.'

  if (values.website.trim()) {
    const candidate = /^https?:\/\//i.test(values.website.trim()) ? values.website.trim() : `https://${values.website.trim()}`
    try {
      const url = new URL(candidate)
      const validDomain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(url.hostname)
      if (!validDomain || !['http:', 'https:'].includes(url.protocol)) errors.website = 'Enter a valid website address, such as example.com.'
    } catch {
      errors.website = 'Enter a valid website address, such as example.com.'
    }
  }

  return errors
}

export function normalizeWebsite(value) {
  const website = value.trim()
  if (!website || /^https?:\/\//i.test(website)) return website
  return `https://${website}`
}

export function statusTone(status) {
  if (status === 'Active') return 'green'
  if (status === 'Prospect') return 'blue'
  return 'neutral'
}

export function formatCompanyDate(value) {
  if (!value) return 'No activity yet'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value))
}
