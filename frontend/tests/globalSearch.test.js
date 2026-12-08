import test from 'node:test'
import assert from 'node:assert/strict'
import { searchWorkspace } from '../src/services/globalSearch.js'

test('workspace search returns typed links for the four searchable record types', async () => {
  const records = {
    '/api/companies': [{ _id: 'company-1', name: 'Acme', industry: 'Technology', location: 'Boston' }],
    '/api/contacts': [{ _id: 'contact-1', firstName: 'Avery', lastName: 'Patel', jobTitle: 'Buyer', companyId: { name: 'Acme' } }],
    '/api/leads': [{ _id: 'lead-1', title: 'Acme renewal', status: 'Qualified', companyId: { name: 'Acme' } }],
    '/api/campaigns': [{ _id: 'campaign-1', name: 'Acme launch', status: 'Active' }]
  }
  const calls = []
  const api = { get: async (endpoint, config) => { calls.push({ endpoint, config }); return { data: { data: records[endpoint] } } } }

  const result = await searchWorkspace(api, ' Acme ')

  assert.equal(result.hasFailures, false)
  assert.deepEqual(result.results.map(({ type, path }) => [type, path]), [
    ['Company', '/companies/company-1'],
    ['Contact', '/contacts/contact-1'],
    ['Lead', '/leads/lead-1'],
    ['Campaign', '/campaigns/campaign-1']
  ])
  assert.equal(calls.length, 4)
  assert.ok(calls.every(({ config }) => config.params.search === 'Acme' && config.params.limit === 2))
});

test('workspace search returns available results and marks partial API failures', async () => {
  const api = {
    get: async (endpoint) => {
      if (endpoint === '/api/companies') throw new Error('unavailable')
      if (endpoint === '/api/contacts') return { data: { data: [{ _id: 'contact-1', firstName: 'Avery', lastName: 'Patel' }] } }
      return { data: { data: [] } }
    }
  }

  const result = await searchWorkspace(api, 'Avery')

  assert.equal(result.hasFailures, true)
  assert.deepEqual(result.results.map(({ type }) => type), ['Contact'])
});

test('workspace search avoids requests for queries shorter than two characters', async () => {
  let calls = 0
  const api = { get: async () => { calls += 1; return { data: { data: [] } } } }

  const result = await searchWorkspace(api, ' a ')

  assert.deepEqual(result, { results: [], hasFailures: false })
  assert.equal(calls, 0)
});
