import { useRef, useState } from 'react'
import { Button, Input, Select } from '../UI'
import { contactStatuses } from '../../data/contactsData'
import { validateContactForm } from '../../utils/contactUtils'

function formValues(contact) {
  return {
    firstName: contact?.firstName || '',
    lastName: contact?.lastName || '',
    jobTitle: contact?.jobTitle || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    companyId: contact?.companyId || '',
    location: contact?.location || '',
    status: contact?.status || 'New',
    notes: contact?.notes || '',
  }
}

export default function ContactForm({ contact, companies, onSave, onCancel }) {
  const [values, setValues] = useState(() => formValues(contact))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const submitting = useRef(false)

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setIsSaving(true)
    const nextErrors = validateContactForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      submitting.current = false
      setIsSaving(false)
      return
    }
    try { await onSave({ ...values, firstName: values.firstName.trim(), lastName: values.lastName.trim(), jobTitle: values.jobTitle.trim(), email: values.email.trim(), phone: values.phone.trim(), location: values.location.trim(), notes: values.notes.trim() }) }
    finally { submitting.current = false; setIsSaving(false) }
  }

  return (
    <form className="contact-form" noValidate onSubmit={submit}>
      <div className="contact-form-grid">
        <Input label="First name" name="firstName" autoComplete="given-name" required value={values.firstName} onChange={update} error={errors.firstName} />
        <Input label="Last name" name="lastName" autoComplete="family-name" required value={values.lastName} onChange={update} error={errors.lastName} />
        <Input label="Job title" name="jobTitle" autoComplete="organization-title" required value={values.jobTitle} onChange={update} error={errors.jobTitle} />
        <Input label="Email" name="email" type="email" autoComplete="email" required value={values.email} onChange={update} error={errors.email} />
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={values.phone} onChange={update} error={errors.phone} hint="Optional. Include a country code for international numbers." />
        <Select label="Company" name="companyId" required value={values.companyId} onChange={update} error={errors.companyId}>
          <option value="">Choose a company</option>
          {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Input label="Location" name="location" autoComplete="address-level2" required value={values.location} onChange={update} error={errors.location} />
        <Select label="Contact status" name="status" required value={values.status} onChange={update} error={errors.status}>
          {contactStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-notes">Notes</label>
        <textarea id="contact-notes" className="input contact-notes-input" name="notes" rows="3" maxLength="500" placeholder="Add an illustrative note" value={values.notes} onChange={update} />
        <span className="field-hint">Optional · up to 500 characters</span>
      </div>
      <p className="contact-form-note">Changes are saved to the connected workspace.</p>
      <div className="dialog-actions contact-form-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving} aria-busy={isSaving}>{isSaving ? 'Saving…' : contact ? 'Save changes' : 'Add contact'}</Button>
      </div>
    </form>
  )
}
