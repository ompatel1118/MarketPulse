import { useState } from 'react'
import { Button, Input, Select } from '../UI'
import { taskPriorities, taskStatuses, validateTaskForm } from '../../utils/taskUtils'

function localDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

const idOf = (value) => (value && typeof value === 'object' ? value._id || value.id : value) || ''

export default function TaskForm({ task, users = [], companies = [], contacts = [], leads = [], campaigns = [], isSalesRep = false, onSave, onCancel }) {
  const isEdit = Boolean(task?._id || task?.id)
  const lockRelationships = isSalesRep && isEdit
  const [values, setValues] = useState({
    title: task?.title || '',
    description: task?.description || '',
    dueDate: localDateTime(task?.dueDate),
    status: task?.status || 'Pending',
    priority: task?.priority || 'Medium',
    assignedTo: idOf(task?.assignedTo) || users[0]?.id || users[0]?._id || '',
    companyId: idOf(task?.companyId),
    contactId: idOf(task?.contactId),
    leadId: idOf(task?.leadId),
    campaignId: idOf(task?.campaignId),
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
      if (name === 'leadId' && value) {
        const chosenLead = leads.find((lead) => lead.id === value)
        if (chosenLead?.companyId && !current.companyId) {
          next.companyId = chosenLead.companyId
        }
      }
      return next
    })
    setErrors((current) => ({ ...current, [name]: '', relationships: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const relationshipChanged = lockRelationships && ['companyId', 'contactId', 'leadId', 'campaignId'].some(
      (field) => values[field] !== idOf(task?.[field])
    )
    const nextErrors = validateTaskForm(
      { ...values, _relationshipLocked: relationshipChanged },
      { users, contacts: linkedContacts, leads: linkedLeads, campaigns: linkedCampaigns, isSalesRep, isEdit }
    )
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSaving(true)
    try {
      const payload = {
        title: values.title.trim(),
        description: values.description.trim(),
        dueDate: new Date(values.dueDate).toISOString(),
        status: values.status,
        priority: values.priority,
      }
      if (!isSalesRep) payload.assignedTo = values.assignedTo
      if (!lockRelationships) {
        payload.companyId = values.companyId || undefined
        payload.contactId = values.contactId || undefined
        payload.leadId = values.leadId || undefined
        payload.campaignId = values.campaignId || undefined
      }
      await onSave(payload)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="task-form" noValidate onSubmit={submit}>
      <div className="task-form-grid">
        <Input label="Task title" name="title" maxLength="160" required value={values.title} onChange={change} error={errors.title} placeholder="Follow up on pricing quote" />
        <Input label="Due date and time" name="dueDate" type="datetime-local" required value={values.dueDate} onChange={change} error={errors.dueDate} />
        <Select label="Status" name="status" value={values.status} onChange={change} error={errors.status}>
          {taskStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
        <Select label="Priority" name="priority" value={values.priority} onChange={change} error={errors.priority}>
          {taskPriorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
        </Select>
        <Select label="Assigned team member" name="assignedTo" value={values.assignedTo} onChange={change} disabled={isSalesRep} error={errors.assignedTo}>
          <option value="">Choose a team member</option>
          {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role.replaceAll('_', ' ')}</option>)}
        </Select>
        <Select label="Related company" name="companyId" value={values.companyId} onChange={change} disabled={lockRelationships || !companies.length}>
          <option value="">No company</option>
          {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Select label="Related contact" name="contactId" value={values.contactId} onChange={change} disabled={lockRelationships || !values.companyId} error={errors.contactId}>
          <option value="">No contact</option>
          {linkedContacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.firstName} {contact.lastName}</option>)}
        </Select>
        <Select label="Related lead" name="leadId" value={values.leadId} onChange={change} disabled={lockRelationships || !linkedLeads.length} error={errors.leadId}>
          <option value="">No lead</option>
          {linkedLeads.map((lead) => <option key={lead.id} value={lead.id}>{lead.title || lead.name}</option>)}
        </Select>
        <Select label="Related campaign" name="campaignId" value={values.campaignId} onChange={change} disabled={lockRelationships || !linkedCampaigns.length} error={errors.campaignId}>
          <option value="">No campaign</option>
          {linkedCampaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
        </Select>
      </div>
      {errors.relationships && <p className="field-error" role="alert">{errors.relationships}</p>}
      <div className="field">
        <label className="field-label" htmlFor="task-description">Description</label>
        <textarea id="task-description" className="input lead-notes-input" name="description" rows="3" maxLength="2000" value={values.description} onChange={change} placeholder="Add context, call agenda, or deliverables…" />
      </div>
      <p className="lead-form-note">Overdue status is computed automatically from the due date and cleared when marked Completed.</p>
      <div className="dialog-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving} aria-busy={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}</Button>
      </div>
    </form>
  )
}
