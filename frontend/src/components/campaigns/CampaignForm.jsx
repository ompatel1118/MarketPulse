import { useRef, useState } from 'react'
import { Badge, Button, Input, Select } from '../UI'
import { campaignStatuses, campaignTargetSizes } from '../../data/campaignOptions'
import { validateCampaignForm } from '../../utils/campaignUtils'

function getValues(campaign, targetCompanyIds) {
  return {
    name: campaign?.name || '',
    description: campaign?.description || '',
    targetIndustry: campaign?.targetIndustry || '',
    targetLocation: campaign?.targetLocation || '',
    targetSizes: [...(campaign?.targetSizes || [])],
    minIntentScore: String(campaign?.minIntentScore ?? 0),
    startDate: campaign?.startDate || '',
    endDate: campaign?.endDate || '',
    status: campaign?.status || 'Draft',
    targetCompanyIds: [...targetCompanyIds],
  }
}

export default function CampaignForm({ campaign, companies, targetCompanyIds = [], onSave, onCancel }) {
  const [values, setValues] = useState(() => getValues(campaign, targetCompanyIds.filter((id) => companies.some((company) => company.id === id))))
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const submitting = useRef(false)
  const industries = [...new Set(companies.map((company) => company.industry).filter(Boolean))].sort()

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const toggleTargetSize = (size) => {
    setValues((current) => ({
      ...current,
      targetSizes: current.targetSizes.includes(size)
        ? current.targetSizes.filter((item) => item !== size)
        : [...current.targetSizes, size],
    }))
    setErrors((current) => ({ ...current, targetSizes: '' }))
  }

  const toggleCompany = (companyId) => {
    setValues((current) => ({
      ...current,
      targetCompanyIds: current.targetCompanyIds.includes(companyId)
        ? current.targetCompanyIds.filter((id) => id !== companyId)
        : [...current.targetCompanyIds, companyId],
    }))
    setErrors((current) => ({ ...current, targetCompanyIds: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setIsSaving(true)
    const nextErrors = validateCampaignForm(values, { companies })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      submitting.current = false
      setIsSaving(false)
      return
    }

    try { await onSave({
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
      targetLocation: values.targetLocation.trim(),
      minIntentScore: Number(values.minIntentScore),
      targetCompanyIds: [...new Set(values.targetCompanyIds)],
    }) } finally { submitting.current = false; setIsSaving(false) }
  }

  return (
    <form className="campaign-form" noValidate onSubmit={submit}>
      <div className="campaign-form-grid">
        <Input label="Campaign name" name="name" autoComplete="off" maxLength="120" required value={values.name} onChange={update} error={errors.name} />
        <Select label="Status" name="status" required value={values.status} onChange={update} error={errors.status}>
          {campaignStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </Select>
        <Select label="Target industry" name="targetIndustry" value={values.targetIndustry} onChange={update} error={errors.targetIndustry} hint="Optional audience criterion from the existing company records.">
          <option value="">Any industry</option>
          {industries.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
        </Select>
        <Input label="Target location" name="targetLocation" maxLength="120" value={values.targetLocation} onChange={update} error={errors.targetLocation} hint="Optional. Uses the existing company location labels." />
        <Input label="Minimum intent score" name="minIntentScore" type="number" min="0" max="100" step="1" inputMode="numeric" required value={values.minIntentScore} onChange={update} error={errors.minIntentScore} hint="Audience criterion, from 0 to 100." />
        <Input label="Start date" name="startDate" type="date" value={values.startDate} onChange={update} error={errors.startDate} />
        <Input label="End date" name="endDate" type="date" value={values.endDate} onChange={update} error={errors.endDate} hint="If both dates are set, the end cannot be earlier than the start." />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="campaign-description">Description</label>
        <textarea id="campaign-description" className="input campaign-description-input" name="description" rows="3" maxLength="1000" value={values.description} onChange={update} placeholder="Describe the campaign audience or purpose" aria-invalid={errors.description ? 'true' : undefined} aria-describedby={errors.description ? 'campaign-description-error' : undefined} />
        {errors.description && <span className="field-error" id="campaign-description-error">{errors.description}</span>}
        <span className="field-hint">Optional · up to 1,000 characters</span>
      </div>

      <fieldset className="campaign-check-group" aria-describedby={errors.targetSizes ? 'campaign-sizes-error' : undefined}>
        <legend>Target company sizes</legend>
        <p>Optional criteria from the campaign model. Associations below are selected separately.</p>
        <div className="campaign-size-options">{campaignTargetSizes.map((size) => <label className="campaign-choice" key={size}><input type="checkbox" checked={values.targetSizes.includes(size)} onChange={() => toggleTargetSize(size)} /><span>{size}</span></label>)}</div>
        {errors.targetSizes && <span className="field-error" id="campaign-sizes-error">{errors.targetSizes}</span>}
      </fieldset>

      <fieldset className="campaign-check-group" aria-describedby={errors.targetCompanyIds ? 'campaign-accounts-error' : undefined}>
        <legend>Target company accounts <Badge tone="neutral">{values.targetCompanyIds.length} selected</Badge></legend>
        <p>Choose existing companies to associate with this campaign.</p>
        <div className="campaign-company-checklist">
          {companies.map((company) => (
            <label className="campaign-company-option" key={company.id}>
              <input type="checkbox" checked={values.targetCompanyIds.includes(company.id)} onChange={() => toggleCompany(company.id)} />
              <span><strong>{company.name}</strong><small>{company.industry} · {company.location}</small></span>
            </label>
          ))}
        </div>
        {errors.targetCompanyIds && <span className="field-error" id="campaign-accounts-error">{errors.targetCompanyIds}</span>}
        {companies.length === 0 && <p className="field-hint">No companies are available to associate with this campaign.</p>}
      </fieldset>

      <p className="campaign-form-note"><Badge tone="blue">Saved plan</Badge><span>Changes are saved. Saving a campaign does not launch or send messages.</span></p>
      <div className="dialog-actions campaign-form-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving} aria-busy={isSaving}>{isSaving ? 'Saving…' : campaign ? 'Save changes' : 'Create campaign'}</Button>
      </div>
    </form>
  )
}
