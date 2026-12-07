import { useRef, useState } from 'react'
import { Button, Input, Select } from '../UI'
import { leadSources, leadStatuses } from '../../data/leadOptions'
import { validateLeadForm } from '../../utils/leadUtils'

function getValues(lead, users = []) {
  return {
    name: lead?.name || '',
    companyId: lead?.companyId || '',
    contactId: lead?.contactId || '',
    source: lead?.source || 'Manual',
    status: lead?.status || 'New',
    assignedTo: lead?.assignedTo || users[0]?.id || '',
    expectedValue: String(lead?.expectedValue ?? 0),
    notes: lead?.notes || '',
  }
}

export default function LeadForm({ lead, companies, contacts, users = [], isSalesRep = false, onSave, onCancel }) {
  const [values, setValues] = useState(() => getValues(lead, users))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const submitting = useRef(false)
  const linkedContacts = contacts.filter((contact) => contact.companyId === values.companyId)

  const update = (event) => {
    const { name, value } = event.target
    if (name === 'companyId') {
      const selectedContact = contacts.find((contact) => contact.id === values.contactId)
      const keepContact = selectedContact?.companyId === value
      setValues((current) => ({ ...current, companyId: value, contactId: keepContact ? current.contactId : '' }))
      setErrors((current) => ({ ...current, companyId: '', contactId: '' }))
      return
    }
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (submitting.current) return
    const nextErrors = validateLeadForm(values, { companies, contacts, users })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    submitting.current = true
    setIsSaving(true)
    try {
      const selectedContact = contacts.find((contact) => contact.id === values.contactId)
      await onSave({
        ...values,
        name: values.name.trim(),
        expectedValue: Number(values.expectedValue),
        notes: values.notes.trim(),
        email: selectedContact?.email || '',
        phone: selectedContact?.phone || ''
      })
    } finally {
      submitting.current = false
      setIsSaving(false)
    }
  }

  return (
    <form className="lead-form" noValidate onSubmit={submit}>
      <div className="lead-form-grid">
        <Input label="Lead name" name="name" autoComplete="off" required value={values.name} onChange={update} error={errors.name} />
        <Select label="Company" name="companyId" required value={values.companyId} onChange={update} error={errors.companyId}>
          <option value="">Choose a company</option>
          {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Select label="Associated contact" name="contactId" required value={values.contactId} onChange={update} error={errors.contactId} disabled={!values.companyId} hint={!values.companyId ? 'Choose a company first.' : 'Only contacts linked to this company are listed.'}>
          <option value="">Choose a contact</option>
          {linkedContacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.firstName} {contact.lastName}</option>)}
        </Select>
        <Select label="Lead source" name="source" required value={values.source} onChange={update} error={errors.source}>
          {leadSources.map((source) => <option key={source} value={source}>{source}</option>)}
        </Select>
        <Select label="Lead status" name="status" required value={values.status} onChange={update} error={errors.status}>
          {leadStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
        <Select label="Assigned team member" name="assignedTo" required value={values.assignedTo} onChange={update} error={errors.assignedTo} disabled={isSalesRep}>
          <option value="">Choose a team member</option>
          {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role.replaceAll('_', ' ')}</option>)}
        </Select>
        <Input label="Expected value (USD)" name="expectedValue" type="number" min="0" step="100" inputMode="decimal" required value={values.expectedValue} onChange={update} error={errors.expectedValue} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="lead-notes">Notes</label>
        <textarea id="lead-notes" className="input lead-notes-input" name="notes" rows="3" maxLength="2000" placeholder="Add a note for the sales team" value={values.notes} onChange={update} />
        <span className="field-hint">Optional · up to 2,000 characters</span>
      </div>
      <p className="lead-form-note">Intent score is calculated by the backend from recorded company activity and cannot be manually edited.</p>
      <div className="dialog-actions lead-form-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving} aria-busy={isSaving}>{isSaving ? 'Saving…' : lead ? 'Save changes' : 'Add lead'}</Button>
      </div>
    </form>
  )
}
