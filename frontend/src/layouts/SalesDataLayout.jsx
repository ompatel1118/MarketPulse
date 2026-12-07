import { Outlet } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, ErrorState, LoadingState } from '../components/UI'
import api from '../services/api'
import { fetchAllRecords, recordId } from '../services/collectionApi'
import { isValidLeadStatus } from '../utils/leadUtils'
import { isValidCampaignAccountStatus, isValidCampaignStatus } from '../utils/campaignUtils'

const companySizeFromCount = (count) => {
  if (count <= 10) return '1-10'
  if (count <= 50) return '11-50'
  if (count <= 200) return '51-200'
  if (count <= 500) return '201-500'
  if (count <= 1000) return '501-1,000'
  return '1,001+'
}

const mapCompany = (record) => ({
  ...record,
  id: recordId(record),
  status: record.status === 'Customer' ? 'Active' : record.status,
  companySize: record.companySize || companySizeFromCount(record.employeeCount || 0),
  lastActivity: record.recentActivity?.[0]?.occurredAt || record.lastActivityAt || null,
  activityLabel: record.recentActivity?.length ? 'Tracked website activity' : 'No tracked activity',
  contacts: [],
  recentActivity: record.recentActivity || []
})

const mapContact = (record) => ({
  ...record,
  id: recordId(record),
  companyId: recordId(record.companyId),
  jobTitle: record.jobTitle || record.designation || '',
  lastActivity: record.updatedAt || record.createdAt,
  interactions: []
})

const mapLead = (record) => {
  const company = record.companyId && typeof record.companyId === 'object' ? record.companyId : null
  const contact = record.contactId && typeof record.contactId === 'object' ? record.contactId : null
  const assignee = record.assignedTo && typeof record.assignedTo === 'object' ? record.assignedTo : null
  return {
    ...record,
    id: recordId(record),
    name: record.title,
    companyId: recordId(record.companyId),
    companyName: company?.name || 'Company unavailable',
    contactId: recordId(record.contactId),
    contactName: contact ? `${contact.firstName} ${contact.lastName}` : 'Contact unavailable',
    email: contact?.email || '',
    phone: contact?.phone || '',
    assignedTo: recordId(record.assignedTo),
    assignedRep: assignee?.name || 'Unassigned',
    intentScore: Number(company?.intentScore) || 0,
    expectedValue: Number(record.estimatedValue) || 0,
    notes: record.description || '',
    notesList: (record.notes || []).map((item, idx) => ({
      id: `${recordId(record)}-note-${idx}`,
      text: item.text,
      createdAt: item.createdAt
    })),
    lastActivity: record.updatedAt || record.createdAt,
    activityHistory: company?.recentActivity || [],
    statusHistory: (record.statusHistory || []).map((item) => ({
      id: recordId(item), status: item.status, date: item.changedAt, title: `Status set to ${item.status}`
    }))
  }
}

const mapCampaign = (record) => {
  const history = record.history || []
  return {
    ...record,
    id: recordId(record),
    createdBy: recordId(record.createdBy),
    ownerLabel: record.createdBy?.name || 'Unavailable user',
    targetCompanyIds: (record.targetCompanyIds || []).map(recordId),
    statusHistory: history.filter((item) => item.action.toLowerCase().includes('status') || item.action.toLowerCase().includes('created')).map((item) => {
      const status = item.action.match(/Draft|Active|Completed/gi)?.at(-1) || record.status
      return { id: recordId(item), status, date: item.changedAt, title: item.action }
    }),
    activityHistory: history.map((item) => ({ id: recordId(item), title: item.action, date: item.changedAt })),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  }
}

const mapAccount = (account) => ({
  ...account,
  id: recordId(account),
  campaignId: recordId(account.campaignId),
  companyId: recordId(account.companyId)
})

const campaignPayload = (campaign, targetCompanyIds = campaign.targetCompanyIds || []) => ({
  name: campaign.name,
  description: campaign.description || '',
  targetIndustry: campaign.targetIndustry || '',
  targetLocation: campaign.targetLocation || '',
  targetSizes: campaign.targetSizes || [],
  minIntentScore: campaign.minIntentScore ?? 0,
  startDate: campaign.startDate || '',
  endDate: campaign.endDate || '',
  status: campaign.status,
  targetCompanyIds
})

export default function SalesDataLayout() {
  const [companies, setCompanies] = useState([])
  const [contacts, setContacts] = useState([])
  const [leads, setLeads] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [campaignAccounts, setCampaignAccounts] = useState([])
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [revision, setRevision] = useState(0)

  const loadData = useCallback(async (signal) => {
    try {
      const [companyRows, contactRows, leadRows, campaignRows, activityRows, userResponse] = await Promise.all([
        fetchAllRecords('/api/companies', {}, signal),
        fetchAllRecords('/api/contacts', {}, signal),
        fetchAllRecords('/api/leads', {}, signal),
        fetchAllRecords('/api/campaigns', {}, signal),
        fetchAllRecords('/api/activities', {}, signal),
        api.get('/api/users/assignable', { signal }).then(({ data }) => data.data)
      ])
      const activityByCompany = new Map()
      for (const activity of activityRows) {
        const companyId = recordId(activity.companyId)
        const events = activityByCompany.get(companyId) || []
        events.push({ id: recordId(activity), eventType: activity.eventType, title: activity.eventType.replaceAll('_', ' '), occurredAt: activity.occurredAt, date: activity.occurredAt, scoreAwarded: activity.scoreAwarded })
        activityByCompany.set(companyId, events)
      }
      const nextCompanies = companyRows.map((company) => mapCompany({ ...company, recentActivity: activityByCompany.get(recordId(company)) || [] }))
      const nextContacts = contactRows.map(mapContact)
      const companyActivity = new Map(nextCompanies.map((company) => [company.id, company.recentActivity]))
      const nextLeads = leadRows.map((lead) => mapLead({ ...lead, companyId: lead.companyId && typeof lead.companyId === 'object' ? { ...lead.companyId, recentActivity: companyActivity.get(recordId(lead.companyId)) || [] } : lead.companyId }))
      const nextCampaigns = campaignRows.map(mapCampaign)
      const nextAccounts = campaignRows.flatMap((campaign) => (campaign.targetAccounts || []).map(mapAccount))
      const contactsByCompany = new Map()
      for (const contact of nextContacts) contactsByCompany.set(contact.companyId, [...(contactsByCompany.get(contact.companyId) || []), {
        id: contact.id, name: `${contact.firstName} ${contact.lastName}`, title: contact.jobTitle, email: contact.email
      }])
      setCompanies(nextCompanies.map((company) => ({ ...company, contacts: contactsByCompany.get(company.id) || [] })))
      setContacts(nextContacts)
      setLeads(nextLeads)
      setCampaigns(nextCampaigns)
      setCampaignAccounts(nextAccounts)
      setUsers(userResponse.map((user) => ({ ...user, id: recordId(user) })))
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') setLoadError(error.response?.data?.message || 'Could not load saved records. Check your connection and retry.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => loadData(controller.signal))
    return () => controller.abort()
  }, [loadData, revision])

  const refresh = useCallback(() => {
    setLoadError('')
    setIsLoading(true)
    setRevision((value) => value + 1)
  }, [])

  const addCompany = useCallback(async (details) => {
    const { data } = await api.post('/api/companies', details)
    const company = mapCompany(data.data)
    setCompanies((current) => [company, ...current])
    return company
  }, [])
  const updateCompany = useCallback(async (id, details) => {
    const { data } = await api.put(`/api/companies/${id}`, details)
    const company = mapCompany(data.data)
    setCompanies((current) => current.map((item) => item.id === company.id ? { ...item, ...company, contacts: item.contacts } : item))
    return company
  }, [])
  const removeCompany = useCallback(async (id) => {
    await api.delete(`/api/companies/${id}`)
    setCompanies((current) => current.filter((item) => item.id !== id))
  }, [])

  const addContact = useCallback(async (details) => {
    const { data } = await api.post('/api/contacts', details)
    const contact = mapContact(data.data)
    setContacts((current) => [contact, ...current])
    setCompanies((current) => current.map((company) => company.id === contact.companyId ? { ...company, contacts: [...company.contacts, { id: contact.id, name: `${contact.firstName} ${contact.lastName}`, title: contact.jobTitle, email: contact.email }] } : company))
    return contact
  }, [])
  const updateContact = useCallback(async (id, details) => {
    const { data } = await api.put(`/api/contacts/${id}`, details)
    const contact = mapContact(data.data)
    setContacts((current) => current.map((item) => item.id === contact.id ? contact : item))
    refresh()
    return contact
  }, [refresh])
  const removeContact = useCallback(async (id) => {
    await api.delete(`/api/contacts/${id}`)
    setContacts((current) => current.filter((item) => item.id !== id))
    setCompanies((current) => current.map((company) => ({ ...company, contacts: company.contacts.filter((item) => item.id !== id) })))
  }, [])

  const leadPayload = (details) => ({
    title: details.name,
    description: details.notes,
    companyId: details.companyId,
    contactId: details.contactId || undefined,
    assignedTo: details.assignedTo || undefined,
    source: details.source,
    status: details.status,
    estimatedValue: Number(details.expectedValue || 0)
  })
  const addLead = useCallback(async (details) => {
    if (!isValidLeadStatus(details.status)) return null
    const { data } = await api.post('/api/leads', leadPayload(details))
    const lead = mapLead(data.data)
    setLeads((current) => [lead, ...current])
    return lead
  }, [])
  const updateLead = useCallback(async (id, details) => {
    if (details.status && !isValidLeadStatus(details.status)) return false
    const { data } = await api.put(`/api/leads/${id}`, leadPayload(details))
    const lead = mapLead(data.data)
    setLeads((current) => current.map((item) => item.id === lead.id ? lead : item))
    return true
  }, [])
  const updateLeadStatus = useCallback(async (id, status) => {
    if (!isValidLeadStatus(status)) return false
    const { data } = await api.patch(`/api/leads/${id}/status`, { status })
    const lead = mapLead(data.data)
    setLeads((current) => current.map((item) => item.id === lead.id ? lead : item))
    return true
  }, [])
  const addLeadNote = useCallback(async (id, text) => {
    const { data } = await api.post(`/api/leads/${id}/notes`, { text })
    const lead = mapLead(data.data)
    setLeads((current) => current.map((item) => item.id === lead.id ? lead : item))
    return lead
  }, [])
  const removeLead = useCallback(async (id) => {
    await api.delete(`/api/leads/${id}`)
    setLeads((current) => current.filter((item) => item.id !== id))
  }, [])

  const addCampaign = useCallback(async (details) => {
    if (!isValidCampaignStatus(details.status)) return null
    const { data } = await api.post('/api/campaigns', details)
    const campaign = mapCampaign(data.data)
    setCampaigns((current) => [campaign, ...current])
    setCampaignAccounts((current) => [...current, ...(data.data.targetAccounts || []).map(mapAccount)])
    return campaign
  }, [])
  const updateCampaign = useCallback(async (id, details) => {
    if (!isValidCampaignStatus(details.status)) return false
    const { data } = await api.put(`/api/campaigns/${id}`, details)
    const campaign = mapCampaign(data.data)
    setCampaigns((current) => current.map((item) => item.id === campaign.id ? campaign : item))
    const accounts = (data.data.targetAccounts || []).map(mapAccount)
    setCampaignAccounts((current) => [...current.filter((item) => item.campaignId !== campaign.id), ...accounts])
    return true
  }, [])
  const updateCampaignStatus = useCallback(async (id, status) => {
    const campaign = campaigns.find((item) => item.id === id)
    if (!campaign || !isValidCampaignStatus(status)) return false
    return updateCampaign(id, { ...campaignPayload(campaign, campaignAccounts.filter((account) => account.campaignId === id).map((account) => account.companyId)), status })
  }, [campaigns, campaignAccounts, updateCampaign])
  const updateCampaignAccountStatus = useCallback(async (id, status) => {
    if (!isValidCampaignAccountStatus(status)) return false
    const account = campaignAccounts.find((item) => item.id === id)
    if (!account) return false
    await api.patch(`/api/campaigns/${account.campaignId}/accounts/${id}`, { status })
    setCampaignAccounts((current) => current.map((item) => item.id === id ? { ...item, status } : item))
    return true
  }, [campaignAccounts])
  const launchCampaign = useCallback(async (id) => {
    const { data } = await api.post(`/api/campaigns/${id}/launch`)
    refresh()
    return data
  }, [refresh])
  const removeCampaign = useCallback(async (id) => {
    await api.delete(`/api/campaigns/${id}`)
    setCampaigns((current) => current.filter((item) => item.id !== id))
    setCampaignAccounts((current) => current.filter((item) => item.campaignId !== id))
  }, [])

  const context = useMemo(() => ({
    companies, contacts, leads, campaigns, campaignAccounts, users, isLoading, loadError, refresh,
    addCompany, updateCompany, removeCompany, addContact, updateContact, removeContact,
    addLead, updateLead, updateLeadStatus, addLeadNote, removeLead, addCampaign, updateCampaign,
    updateCampaignStatus, updateCampaignAccountStatus, launchCampaign, removeCampaign
  }), [companies, contacts, leads, campaigns, campaignAccounts, users, isLoading, loadError, refresh, addCompany, updateCompany, removeCompany, addContact, updateContact, removeContact, addLead, updateLead, updateLeadStatus, addLeadNote, removeLead, addCampaign, updateCampaign, updateCampaignStatus, updateCampaignAccountStatus, launchCampaign, removeCampaign])

  if (isLoading) return <LoadingState label="Loading saved sales and campaign records" />
  if (loadError) return <div className="page-content"><ErrorState title="Records could not be loaded">{loadError}</ErrorState><Button variant="secondary" onClick={refresh}>Retry</Button></div>
  return <Outlet context={context} />
}
