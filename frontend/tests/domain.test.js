import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEmail, getPasswordStrength } from '../src/utils/authValidation.js'
import { isTaskOverdue, intentCategory, taskStatusTone, taskPriorityTone, validateTaskForm } from '../src/utils/taskUtils.js'
import { validateCompanyForm, normalizeWebsite } from '../src/utils/companyUtils.js'
import { validateContactForm } from '../src/utils/contactUtils.js'
import { calculateIllustrativeIntentScore, getIntentCategory, validateLeadForm } from '../src/utils/leadUtils.js'
import { validateCampaignForm } from '../src/utils/campaignUtils.js'

test('authentication email and password helpers validate expected cases', () => {
  assert.equal(validateEmail('sales@example.com'), true)
  assert.equal(validateEmail('bad-address'), false)
  assert.equal(getPasswordStrength('lowercase').score, 1)
  assert.equal(getPasswordStrength('SecurePass9!').score, 4)
})

test('completed tasks are not overdue and due tasks are evaluated against current time', () => {
  const now = Date.parse('2026-12-05T12:00:00Z')
  assert.equal(isTaskOverdue({ status: 'Pending', dueDate: '2026-12-05T11:00:00Z' }, now), true)
  assert.equal(isTaskOverdue({ status: 'Completed', dueDate: '2026-12-04T11:00:00Z' }, now), false)
  assert.equal(isTaskOverdue({ status: 'Pending', dueDate: '2026-12-06T11:00:00Z' }, now), false)
  assert.equal(taskStatusTone({ status: 'Completed' }), 'green')
  assert.equal(taskPriorityTone('High'), 'red')
})

test('task form validation checks required fields, relationships, and sales_rep edit lock', () => {
  const users = [{ id: 'u1', name: 'Rep', role: 'sales_rep' }]
  const contacts = [{ id: 'ct1', companyId: 'c1' }]
  const leads = [{ id: 'l1', companyId: 'c1' }]
  const campaigns = [{ id: 'cp1', targetCompanyIds: ['c1'] }]

  const missing = validateTaskForm({ title: '', dueDate: '', status: 'Pending', priority: 'Medium', assignedTo: '' }, { users })
  assert.ok(missing.title)
  assert.ok(missing.dueDate)
  assert.ok(missing.assignedTo)

  const mismatched = validateTaskForm(
    {
      title: 'Follow up',
      dueDate: '2026-12-10T10:00',
      status: 'Pending',
      priority: 'High',
      assignedTo: 'u1',
      companyId: 'c2',
      contactId: 'ct1',
      leadId: 'l1',
      campaignId: 'cp1',
    },
    { users, contacts, leads, campaigns }
  )
  assert.ok(mismatched.contactId)
  assert.ok(mismatched.leadId)
  assert.ok(mismatched.campaignId)

  const locked = validateTaskForm(
    {
      title: 'Follow up',
      dueDate: '2026-12-10T10:00',
      status: 'Pending',
      priority: 'Medium',
      _relationshipLocked: true,
    },
    { users, isSalesRep: true, isEdit: true }
  )
  assert.ok(locked.relationships)
})

test('lead intent scoring weights, 100 cap, and Low/Medium/High boundaries match official spec', () => {
  assert.deepEqual([39, 40, 69, 70].map(intentCategory), ['Low', 'Medium', 'Medium', 'High'])
  assert.deepEqual([0, 39, 40, 69, 70, 100].map(getIntentCategory), ['Low', 'Low', 'Medium', 'Medium', 'High', 'High'])

  const fullScore = calculateIllustrativeIntentScore([
    'homepage_visit',        // +5
    'product_visit',         // +10
    'pricing_visit',         // +20
    'brochure_download',     // +15
    'contact_form_submission', // +30
    'repeated_visit',        // +10 => 90
    'pricing_visit',         // +20 => capped at 100
  ])
  assert.equal(fullScore, 100)
})

test('company, contact, lead, and campaign form validators enforce required fields and relationships', () => {
  assert.equal(normalizeWebsite('acme.com'), 'https://acme.com')
  const compErr = validateCompanyForm({ name: '', industry: '', location: '', companySize: '', status: '', website: 'not a url' })
  assert.ok(compErr.name && compErr.website)

  const contactErr = validateContactForm({ firstName: 'A', lastName: 'B', jobTitle: 'VP', email: 'bad', phone: '12', companyId: '', location: '', status: '' })
  assert.ok(contactErr.email && contactErr.phone && contactErr.companyId)

  const leadErr = validateLeadForm(
    { name: 'Deal', companyId: 'c1', contactId: 'ct2', source: 'Manual', status: 'New', assignedTo: 'u1', expectedValue: -5 },
    { companies: [{ id: 'c1' }], contacts: [{ id: 'ct2', companyId: 'c2' }], users: [{ id: 'u1' }] }
  )
  assert.ok(leadErr.contactId && leadErr.expectedValue)

  const campErr = validateCampaignForm(
    { name: 'Q4', status: 'Draft', minIntentScore: 120, startDate: '2026-12-10', endDate: '2026-12-01', targetSizes: ['Medium'], targetCompanyIds: ['c1', 'c1'] },
    { companies: [{ id: 'c1', industry: 'Technology' }] }
  )
  assert.ok(campErr.minIntentScore && campErr.endDate && campErr.targetCompanyIds)
})
