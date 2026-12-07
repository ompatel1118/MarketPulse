import { campaignAccountStatuses, campaignStatuses, campaignTargetSizes } from '../data/campaignOptions.js'

export function getCampaignAccountCount(campaignId, campaignAccounts, companies = []) {
  const companyIds = new Set(companies.map((company) => company.id))
  return new Set(campaignAccounts
    .filter((account) => account.campaignId === campaignId && companyIds.has(account.companyId))
    .map((account) => account.companyId)).size
}

export function getCampaignContactCount(campaignId, campaignAccounts, contacts) {
  const companyIds = new Set(campaignAccounts.filter((account) => account.campaignId === campaignId).map((account) => account.companyId))
  return new Set(contacts.filter((contact) => companyIds.has(contact.companyId)).map((contact) => contact.id)).size
}

export function getCampaignSummary(campaigns, campaignAccounts, companies) {
  const targetedCompanyIds = new Set(campaignAccounts
    .filter((account) => companies.some((company) => company.id === account.companyId))
    .map((account) => account.companyId))

  return {
    total: campaigns.length,
    active: campaigns.filter((campaign) => campaign.status === 'Active').length,
    completed: campaigns.filter((campaign) => campaign.status === 'Completed').length,
    drafts: campaigns.filter((campaign) => campaign.status === 'Draft').length,
    targetedAccounts: targetedCompanyIds.size,
  }
}

export function getVisibleCampaigns(campaigns, campaignAccounts, companies, { search, status, industry, sort }) {
  const query = search.trim().toLocaleLowerCase()
  return campaigns.filter((campaign) => {
    const searchable = [campaign.name, campaign.description, campaign.targetIndustry, campaign.targetLocation, campaign.ownerLabel]
    return (!query || searchable.some((value) => value?.toLocaleLowerCase().includes(query)))
      && (status === 'all' || campaign.status === status)
      && (industry === 'all' || campaign.targetIndustry === industry)
  }).sort((first, second) => {
    if (sort === 'name-desc') return second.name.localeCompare(first.name)
    if (sort === 'start-asc') return (Date.parse(first.startDate) || 0) - (Date.parse(second.startDate) || 0)
    if (sort === 'start-desc') return (Date.parse(second.startDate) || 0) - (Date.parse(first.startDate) || 0)
    if (sort === 'accounts-desc') return getCampaignAccountCount(second.id, campaignAccounts, companies) - getCampaignAccountCount(first.id, campaignAccounts, companies)
    return first.name.localeCompare(second.name)
  })
}

export function paginateCampaigns(campaigns, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(campaigns.length / pageSize))
  const safePage = Math.min(Math.max(page, 1), pageCount)
  const startIndex = (safePage - 1) * pageSize
  return {
    page: safePage,
    pageCount,
    rows: campaigns.slice(startIndex, startIndex + pageSize),
    start: campaigns.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, campaigns.length),
  }
}

export function validateCampaignForm(values, { companies }) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Enter a campaign name.'
  if (values.name.trim().length > 120) errors.name = 'Use 120 characters or fewer.'
  if (!campaignStatuses.includes(values.status)) errors.status = 'Choose a valid campaign status.'

  const minIntentScore = values.minIntentScore === '' ? NaN : Number(values.minIntentScore)
  if (!Number.isFinite(minIntentScore) || minIntentScore < 0 || minIntentScore > 100) errors.minIntentScore = 'Enter a score from 0 to 100.'

  const isValidDate = (value) => {
    if (!value) return true
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const date = new Date(`${value}T00:00:00.000Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }
  if (!isValidDate(values.startDate)) errors.startDate = 'Enter a valid start date.'
  if (!isValidDate(values.endDate)) errors.endDate = 'Enter a valid end date.'
  if (values.startDate && values.endDate && Date.parse(values.endDate) < Date.parse(values.startDate)) {
    errors.endDate = 'End date must be on or after the start date.'
  }

  if (values.targetIndustry && !companies.some((company) => company.industry === values.targetIndustry)) {
    errors.targetIndustry = 'Choose an available industry.'
  }
  if (!Array.isArray(values.targetSizes) || values.targetSizes.some((size) => !campaignTargetSizes.includes(size))) {
    errors.targetSizes = 'Choose valid target sizes.'
  }

  const ids = Array.isArray(values.targetCompanyIds) ? values.targetCompanyIds : []
  if (new Set(ids).size !== ids.length) errors.targetCompanyIds = 'A company can only be added once.'
  else if (ids.some((id) => !companies.some((company) => company.id === id))) errors.targetCompanyIds = 'Remove companies that are no longer available.'
  if ((values.description || '').length > 1000) errors.description = 'Use 1,000 characters or fewer.'
  if ((values.targetLocation || '').length > 120) errors.targetLocation = 'Use 120 characters or fewer.'

  return errors
}

export function isValidCampaignStatus(status) {
  return campaignStatuses.includes(status)
}

export function isValidCampaignAccountStatus(status) {
  return campaignAccountStatuses.includes(status)
}

export function getValidCampaignCompanyIds(ids, companies) {
  const available = new Set(companies.map((company) => company.id))
  return [...new Set((Array.isArray(ids) ? ids : []).filter((id) => available.has(id)))]
}

export function formatCampaignDate(value) {
  if (!value) return 'Not scheduled'
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return 'Not scheduled'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

export function formatCampaignTimestamp(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

export function campaignStatusTone(status) {
  if (status === 'Active') return 'green'
  if (status === 'Completed') return 'blue'
  return 'amber'
}

export function campaignAccountStatusTone(status) {
  if (status === 'Converted') return 'green'
  if (status === 'Engaged') return 'blue'
  return 'neutral'
}
