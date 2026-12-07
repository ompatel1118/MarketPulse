import { leadSources, leadStatuses } from '../data/leadOptions.js'

export const intentActivityPoints = {
  homepage_visit: 5,
  product_visit: 10,
  pricing_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
  repeated_visit: 10,
}

export const intentActivityLabels = {
  homepage_visit: 'Homepage visit',
  product_visit: 'Product page visit',
  pricing_visit: 'Pricing page visit',
  brochure_download: 'Brochure download',
  contact_form_submission: 'Contact form submission',
  repeated_visit: 'Repeat visit',
}

export function getActivityPoints(activity) {
  const eventType = typeof activity === 'string' ? activity : activity?.eventType
  return intentActivityPoints[eventType] || 0
}

// This rule is only used for fictional seed activity. Live intent scoring remains server-side.
export function calculateIllustrativeIntentScore(activities = []) {
  if (!Array.isArray(activities)) return 0
  const total = activities.reduce((score, activity) => score + getActivityPoints(activity), 0)
  return Math.min(100, Math.max(0, total))
}

export function getIntentCategory(score) {
  const normalized = Number.isFinite(Number(score)) ? Math.min(100, Math.max(0, Number(score))) : 0
  if (normalized >= 70) return 'High'
  if (normalized >= 40) return 'Medium'
  return 'Low'
}

export function getLeadName(lead) {
  return (lead?.name || '').trim()
}

export function getLeadSummary(leads) {
  return {
    total: leads.length,
    newLeads: leads.filter((lead) => lead.status === 'New').length,
    qualified: leads.filter((lead) => lead.status === 'Qualified').length,
    highIntent: leads.filter((lead) => getIntentCategory(lead.intentScore) === 'High').length,
    converted: leads.filter((lead) => lead.status === 'Converted').length,
  }
}

export function getVisibleLeads(leads, companies, contacts, { search, companyId, status, source, assignedRep, intent, sort }) {
  const query = search.trim().toLocaleLowerCase()
  return leads.filter((lead) => {
    const companyName = companies.find((company) => company.id === lead.companyId)?.name || 'Company unavailable'
    const contact = contacts.find((item) => item.id === lead.contactId)
    const contactName = contact ? `${contact.firstName} ${contact.lastName}`.trim() : 'Contact unavailable'
    const searchable = [lead.name, companyName, contactName, lead.email]
    return (!query || searchable.some((value) => value.toLocaleLowerCase().includes(query)))
      && (companyId === 'all' || lead.companyId === companyId)
      && (status === 'all' || lead.status === status)
      && (source === 'all' || lead.source === source)
      && (assignedRep === 'all' || lead.assignedRep === assignedRep)
      && (intent === 'all' || getIntentCategory(lead.intentScore).toLocaleLowerCase() === intent)
  }).sort((first, second) => {
    if (sort === 'name-desc') return getLeadName(second).localeCompare(getLeadName(first))
    if (sort === 'intent-desc') return second.intentScore - first.intentScore
    if (sort === 'value-desc') return second.expectedValue - first.expectedValue
    if (sort === 'activity-desc') return (Date.parse(second.lastActivity) || 0) - (Date.parse(first.lastActivity) || 0)
    return getLeadName(first).localeCompare(getLeadName(second))
  })
}

export function paginateLeads(leads, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(leads.length / pageSize))
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const startIndex = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    rows: leads.slice(startIndex, startIndex + pageSize),
    start: leads.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, leads.length),
  }
}

export function validateLeadForm(values, { companies, contacts, users }) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Enter a lead name.'
  const company = companies.find((item) => item.id === values.companyId)
  if (!values.companyId) errors.companyId = 'Choose a company.'
  else if (!company) errors.companyId = 'Choose an available company.'

  const contact = contacts.find((item) => item.id === values.contactId)
  if (!values.contactId) errors.contactId = 'Choose an associated contact.'
  else if (!contact) errors.contactId = 'Choose an available contact.'
  else if (contact.companyId !== values.companyId) errors.contactId = 'Choose a contact linked to the selected company.'

  if (!leadSources.includes(values.source)) errors.source = 'Choose a lead source.'
  if (!leadStatuses.includes(values.status)) errors.status = 'Choose a valid lead status.'
  if (!users.some((user) => user.id === values.assignedTo)) errors.assignedTo = 'Choose an active team member.'

  const expectedValue = values.expectedValue === '' ? NaN : Number(values.expectedValue)
  if (!Number.isFinite(expectedValue) || expectedValue < 0) errors.expectedValue = 'Enter an expected value of zero or more.'
  return errors
}

export function isValidLeadStatus(status) {
  return leadStatuses.includes(status)
}

export function formatLeadDate(value) {
  if (!value) return 'No activity'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No activity'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

export function formatLeadValue(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value) || 0)
}

export function leadStatusTone(status) {
  if (status === 'Qualified' || status === 'Converted') return 'green'
  if (status === 'Proposal' || status === 'Negotiation') return 'amber'
  if (status === 'Lost') return 'red'
  if (status === 'New') return 'blue'
  return 'neutral'
}

export function intentTone(category) {
  if (category === 'High') return 'green'
  if (category === 'Medium') return 'amber'
  return 'neutral'
}
