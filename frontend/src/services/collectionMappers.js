export const recordId = (value) => String(value?._id || value?.id || value || '')

const companySizeFromCount = (count) => {
  if (count <= 10) return '1-10'
  if (count <= 50) return '11-50'
  if (count <= 200) return '51-200'
  if (count <= 500) return '201-500'
  if (count <= 1000) return '501-1,000'
  return '1,001+'
}

export const mapCompany = (record) => ({
  ...record,
  id: recordId(record),
  status: record.status === 'Customer' ? 'Active' : record.status,
  companySize: record.companySize || companySizeFromCount(record.employeeCount || 0),
  lastActivity: record.recentActivity?.[0]?.occurredAt || record.updatedAt || null,
  activityLabel: record.recentActivity?.length ? 'Tracked website activity' : 'No tracked activity',
  contacts: record.contacts || [],
  recentActivity: record.recentActivity || [],
})

export const mapContact = (record) => ({
  ...record,
  id: recordId(record),
  companyRef: record.companyId && typeof record.companyId === 'object' ? record.companyId : null,
  companyId: recordId(record.companyId),
  companyName: record.companyId?.name || '',
  jobTitle: record.jobTitle || record.designation || '',
  lastActivity: record.updatedAt || record.createdAt,
  interactions: [],
})

export const mapLead = (record) => {
  const company = record.companyId && typeof record.companyId === 'object' ? record.companyId : null
  const contact = record.contactId && typeof record.contactId === 'object' ? record.contactId : null
  const assignee = record.assignedTo && typeof record.assignedTo === 'object' ? record.assignedTo : null
  return {
    ...record,
    id: recordId(record),
    name: record.title,
    companyRef: company,
    companyId: recordId(record.companyId),
    companyName: company?.name || 'Company unavailable',
    contactRef: contact,
    contactId: recordId(record.contactId),
    contactName: contact ? `${contact.firstName} ${contact.lastName}` : 'Contact unavailable',
    email: contact?.email || '',
    phone: contact?.phone || '',
    assignedToRef: assignee,
    assignedTo: recordId(record.assignedTo),
    assignedRep: assignee?.name || 'Unassigned',
    intentScore: Number(company?.intentScore) || 0,
    expectedValue: Number(record.estimatedValue) || 0,
    notes: record.description || '',
    notesList: (record.notes || []).map((item, idx) => ({ id: `${recordId(record)}-note-${idx}`, text: item.text, createdAt: item.createdAt })),
    lastActivity: record.updatedAt || record.createdAt,
    activityHistory: company?.recentActivity || [],
    statusHistory: (record.statusHistory || []).map((item) => ({ id: recordId(item), status: item.status, date: item.changedAt, title: `Status set to ${item.status}` })),
  }
}

export const mapCampaign = (record) => {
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
    updatedAt: record.updatedAt,
  }
}

export const mapAccount = (account) => ({
  ...account,
  id: recordId(account),
  campaignId: recordId(account.campaignId),
  companyRef: account.companyId && typeof account.companyId === 'object' ? account.companyId : null,
  companyId: recordId(account.companyId),
})
