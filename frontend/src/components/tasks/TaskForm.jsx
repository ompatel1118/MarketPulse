import { useState } from 'react'
import { Button, Input, Select } from '../UI'

const taskStatuses = ['Pending', 'In Progress', 'Completed']
const taskPriorities = ['Low', 'Medium', 'High']

function localDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export default function TaskForm({ task, users, companies, contacts, leads, campaigns, isSalesRep, onSave, onCancel }) {
  const [values, setValues] = useState({
    title: task?.title || '',
    description: task?.description || '',
    dueDate: localDateTime(task?.dueDate),
    status: task?.status || 'Pending',
    priority: task?.priority || 'Medium',
    assignedTo: task?.assignedTo?._id || task?.assignedTo?.id || task?.assignedTo || users[0]?.id || '',
    companyId: task?.companyId?._id || task?.companyId?.id || task?.companyId || '',
    contactId: task?.contactId?._id || task?.contactId?.id || task?.contactId || '',
    leadId: task?.leadId?._id || task?.leadId?.id || task?.leadId || '',
    campaignId: task?.campaignId?._id || task?.campaignId?.id || task?.campaignId || '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const linkedContacts = contacts.filter((contact) => contact.companyId === values.companyId)
  const linkedLeads = leads.filter((lead) => !values.companyId || lead.companyId === values.companyId)
  const linkedCampaigns = campaigns.filter((campaign) => !values.companyId || campaign.targetCompanyIds?.includes(values.companyId))

  const change = (event) => {
    const { name, value } = event.target
    setValues((current) => {
      const next = { ...current, [name]: value }
      if (name === 'companyId') {
        if (contacts.find((contact) => contact.id === current.contactId)?.companyId !== value) next.contactId = ''
        if (leads.find((lead) => lead.id === current.leadId)?.companyId !== value) next.leadId = ''
        if (!campaigns.find((campaign) => campaign.id === current.campaignId)?.targetCompanyIds?.includes(value)) next.campaignId = ''
      }
      return next
    })
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!values.title.trim()) nextErrors.title = 'Enter a task title.'
    if (!values.dueDate || Number.isNaN(new Date(values.dueDate).getTime())) nextErrors.dueDate = 'Choose a valid due date.'
    if (!users.some((user) => user.id === values.assignedTo)) nextErrors.assignedTo = 'Choose an active team member.'
    if (values.contactId && !linkedContacts.some((contact) => contact.id === values.contactId)) nextErrors.contactId = 'Choose a contact from the selected company.'
    if (values.leadId && !linkedLeads.some((lead) => lead.id === values.leadId)) nextErrors.leadId = 'Choose a lead from the selected company.'
    if (values.campaignId && !linkedCampaigns.some((campaign) => campaign.id === values.campaignId)) nextErrors.campaignId = 'Choose a campaign targeting the selected company.'
    if (!task && !values.assignedTo) nextErrors.assignedTo = 'Choose an assignee.'
    if (isSalesRep && task && ['companyId', 'contactId', 'leadId', 'campaignId'].some((field) => values[field] !== String(task[field]?._id || task[field] || ''))) {
      nextErrors.relationships = 'Only a manager can change task relationships.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSaving(true)
    try {
      await onSave({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        dueDate: new Date(values.dueDate).toISOString(),
        companyId: values.companyId || undefined,
        contactId: values.contactId || undefined,
        leadId: values.leadId || undefined,
        campaignId: values.campaignId || undefined,
        assignedTo: isSalesRep ? undefined : values.assignedTo,
      })
    } finally { setSaving(false) }
  }

  return (
    <form className="task-form" noValidate onSubmit={submit}>
      <div className="task-form-grid">
        <Input label="Task title" name="title" maxLength="160" required value={values.title} onChange={change} error={errors.title} />
        <Input label="Due date and time" name="dueDate" type="datetime-local" required value={values.dueDate} onChange={change} error={errors.dueDate} />
        <Select label="Status" name="status" value={values.status} onChange={change}>{taskStatuses.map((status) => <option key={status}>{status}</option>)}</Select>
        <Select label="Priority" name="priority" value={values.priority} onChange={change}>{taskPriorities.map((priority) => <option key={priority}>{priority}</option>)}</Select>
        <Select label="Assigned team member" name="assignedTo" value={values.assignedTo} onChange={change} disabled={isSalesRep} error={errors.assignedTo}>
          {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role.replaceAll('_', ' ')}</option>)}
        </Select>
        <Select label="Related company" name="companyId" value={values.companyId} onChange={change} disabled={isSalesRep || !companies.length}>
          <option value="">No company</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Select label="Related contact" name="contactId" value={values.contactId} onChange={change} disabled={isSalesRep || !values.companyId} error={errors.contactId}>
          <option value="">No contact</option>{linkedContacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.firstName} {contact.lastName}</option>)}
        </Select>
        <Select label="Related lead" name="leadId" value={values.leadId} onChange={change} disabled={isSalesRep || !values.companyId} error={errors.leadId}>
          <option value="">No lead</option>{linkedLeads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
        </Select>
        <Select label="Related campaign" name="campaignId" value={values.campaignId} onChange={change} disabled={isSalesRep || !campaigns.length} error={errors.campaignId}>
          <option value="">No campaign</option>{linkedCampaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
        </Select>
      </div>
      {errors.relationships && <p className="field-error" role="alert">{errors.relationships}</p>}
      <div className="field"><label className="field-label" htmlFor="task-description">Description</label><textarea id="task-description" className="input" name="description" rows="4" maxLength="2000" value={values.description} onChange={change} /></div>
      <p className="task-form-note">Overdue status is calculated from the due date and is cleared automatically when the task is completed.</p>
      <div className="dialog-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Saving…' : task ? 'Save task' : 'Create task'}</Button></div>
    </form>
  )
}
