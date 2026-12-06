import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEmail, getPasswordStrength } from '../src/utils/authValidation.js'
import { isTaskOverdue, intentCategory } from '../src/utils/taskUtils.js'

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
})

test('lead intent display boundaries match the scoring policy', () => {
  assert.deepEqual([39, 40, 69, 70].map(intentCategory), ['Low', 'Medium', 'Medium', 'High'])
})
