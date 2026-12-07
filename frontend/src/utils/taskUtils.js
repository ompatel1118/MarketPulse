export const taskStatuses = ['Pending', 'In Progress', 'Completed']
export const taskPriorities = ['Low', 'Medium', 'High']

export function isTaskOverdue(task, now = Date.now()) {
  if (!task || task.status === 'Completed' || !task.dueDate) return false
  const due = new Date(task.dueDate).getTime()
  return Number.isFinite(due) && due < now
}

export function intentCategory(score) {
  const value = Number(score) || 0
  return value >= 70 ? 'High' : value >= 40 ? 'Medium' : 'Low'
}

export function taskStatusTone(task) {
  if (!task) return 'neutral'
  if (task.status === 'Completed') return 'green'
  if (isTaskOverdue(task) || task.isOverdue) return 'red'
  if (task.status === 'In Progress') return 'blue'
  return 'amber'
}

export function taskPriorityTone(priority) {
  if (priority === 'High') return 'red'
  if (priority === 'Medium') return 'amber'
  return 'neutral'
}

export function formatTaskDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function validateTaskForm(values, { users = [], contacts = [], leads = [], campaigns = [], isSalesRep = false, isEdit = false } = {}) {
  const errors = {}
  if (!values.title || !values.title.trim()) errors.title = 'Enter a task title.'
  else if (values.title.trim().length > 160) errors.title = 'Title must be 160 characters or fewer.'

  if (!values.dueDate || Number.isNaN(new Date(values.dueDate).getTime())) errors.dueDate = 'Choose a valid due date.'
  if (!taskStatuses.includes(values.status)) errors.status = 'Choose a valid status.'
  if (!taskPriorities.includes(values.priority)) errors.priority = 'Choose a valid priority.'

  if (!isSalesRep && !users.some((user) => (user.id || user._id) === values.assignedTo)) {
    errors.assignedTo = 'Choose an active team member.'
  }

  if (values.contactId) {
    const contact = contacts.find((item) => (item.id || item._id) === values.contactId)
    if (!contact || (values.companyId && contact.companyId !== values.companyId)) {
      errors.contactId = 'Choose a contact from the selected company.'
    }
  }
  if (values.leadId) {
    const lead = leads.find((item) => (item.id || item._id) === values.leadId)
    if (!lead || (values.companyId && lead.companyId !== values.companyId)) {
      errors.leadId = 'Choose a lead from the selected company.'
    }
  }
  if (values.campaignId) {
    const campaign = campaigns.find((item) => (item.id || item._id) === values.campaignId)
    if (!campaign || (values.companyId && !campaign.targetCompanyIds?.includes(values.companyId))) {
      errors.campaignId = 'Choose a campaign targeting the selected company.'
    }
  }

  if (isSalesRep && isEdit && values._relationshipLocked) {
    errors.relationships = 'Only a manager can change task relationships.'
  }

  return errors
}
