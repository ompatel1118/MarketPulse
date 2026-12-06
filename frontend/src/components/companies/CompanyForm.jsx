import { useRef, useState } from 'react'
import { Button, Input, Select } from '../UI'
import { companyIndustries, companySizes, companyStatuses } from '../../data/companiesData'
import { normalizeWebsite, validateCompanyForm } from '../../utils/companyUtils'

function getFormValues(company) {
  return {
    name: company?.name || '',
    website: company?.website || '',
    industry: company?.industry || '',
    location: company?.location || '',
    companySize: company?.companySize || '',
    status: company?.status || 'Prospect',
    description: company?.description || '',
  }
}

export default function CompanyForm({ company, onSave, onCancel }) {
  const [values, setValues] = useState(() => getFormValues(company))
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
    const nextErrors = validateCompanyForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      submitting.current = false
      setIsSaving(false)
      return
    }

    try { await onSave({ ...values, name: values.name.trim(), website: normalizeWebsite(values.website), location: values.location.trim(), description: values.description.trim() }) }
    finally { submitting.current = false; setIsSaving(false) }
  }

  return (
    <form className="company-form" noValidate onSubmit={submit}>
      <div className="company-form-grid">
        <Input label="Company name" name="name" autoComplete="organization" placeholder="Example Company" required value={values.name} onChange={update} error={errors.name} />
        <Input label="Website" name="website" type="url" autoComplete="url" inputMode="url" placeholder="example.com" value={values.website} onChange={update} error={errors.website} />
        <Select label="Industry" name="industry" required value={values.industry} onChange={update} error={errors.industry}>
          <option value="">Choose an industry</option>
          {companyIndustries.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
        </Select>
        <Input label="Location" name="location" autoComplete="address-level2" placeholder="City, State" required value={values.location} onChange={update} error={errors.location} />
        <Select label="Company size" name="companySize" required value={values.companySize} onChange={update} error={errors.companySize}>
          <option value="">Choose a company size</option>
          {companySizes.map((size) => <option key={size} value={size}>{size} employees</option>)}
        </Select>
        <Select label="Status" name="status" required value={values.status} onChange={update} error={errors.status}>
          <option value="">Choose a status</option>
          {companyStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
      </div>
      <div className="field company-description-field">
        <label className="field-label" htmlFor="company-description">Description</label>
        <textarea id="company-description" className="input company-description-input" name="description" rows="3" maxLength="300" placeholder="Add a short company note" value={values.description} onChange={update} />
        <span className="field-hint">Optional · up to 300 characters</span>
      </div>
      <div className="company-form-note">Changes are saved to the connected workspace.</div>
      <div className="dialog-actions company-form-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving} aria-busy={isSaving}>{isSaving ? 'Saving…' : company ? 'Save changes' : 'Add company'}</Button>
      </div>
    </form>
  )
}
