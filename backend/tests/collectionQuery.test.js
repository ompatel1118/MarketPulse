const test = require('node:test');
const assert = require('node:assert/strict');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const companies = require('../controllers/companyController');
const contacts = require('../controllers/contactController');
const leads = require('../controllers/leadController');
const campaigns = require('../controllers/campaignController');

const chain = (value = []) => {
  const result = {
    populate: () => result, sort: () => result, skip: () => result, limit: () => result,
    distinct: async () => [], then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return result;
};
const response = () => ({ status() { return this; }, json(value) { this.body = value; return this; } });

test('company list applies partial search/filter/sort before pagination', async (t) => {
  let filter; let actualSort;
  t.mock.method(Company, 'find', (value) => { filter = value; const result = chain(); result.sort = (sort) => { actualSort = sort; return result; }; return result; });
  t.mock.method(Company, 'countDocuments', async () => 0);
  await companies.getCompanies({ user: { role: 'sales_manager' }, query: { search: 'Acme', industry: 'Tech', location: 'Boston', sortBy: 'name', order: 'asc' } }, response(), (e) => { throw e; });
  assert.equal(filter.$or.length, 3);
  assert.match(filter.$or[0].name.$regex, /Acme/);
  assert.match(filter.industry.$regex, /Tech/);
  assert.match(filter.location.$regex, /Boston/);
  assert.deepEqual(actualSort, { name: 1 });
});

test('contact list applies location alongside search and status', async (t) => {
  let filter; let companyFilter;
  t.mock.method(Contact, 'find', (value) => { filter = value; return chain(); });
  t.mock.method(Contact, 'countDocuments', async () => 0);
  t.mock.method(Company, 'find', (value) => { if (value.name) companyFilter = value; return chain(); });
  await contacts.getContacts({ user: { role: 'admin' }, query: { search: 'Lee', status: 'Active', location: 'Delhi' } }, response(), (e) => { throw e; });
  assert.ok(filter.$or.length > 0);
  assert.equal(filter.status, 'Active');
  assert.match(filter.location.$regex, /Delhi/);
  assert.match(companyFilter.name.source, /Lee/);
  assert.equal(filter.$or.some((term) => term.companyId), true);
});

test('lead intent category is filtered through company scores in MongoDB', async (t) => {
  let filter;
  t.mock.method(Company, 'find', () => chain());
  t.mock.method(Contact, 'find', () => chain());
  t.mock.method(Lead, 'find', (value) => { filter = value; return chain(); });
  t.mock.method(Lead, 'countDocuments', async () => 0);
  await leads.getLeads({ user: { role: 'admin' }, query: { intent: 'high' } }, response(), (e) => { throw e; });
  assert.deepEqual(filter.companyId, { $in: [] });
});

test('lead search covers company and contact fields through bounded ID lookups', async (t) => {
  let filter; let companyFilter; let contactFilter;
  t.mock.method(Company, 'find', (value) => { if (value.name) companyFilter = value; return chain(); });
  t.mock.method(Contact, 'find', (value) => { contactFilter = value; return chain(); });
  t.mock.method(Lead, 'find', (value) => { filter = value; return chain(); });
  t.mock.method(Lead, 'countDocuments', async () => 0);
  await leads.getLeads({ user: { role: 'admin' }, query: { search: 'Orion' } }, response(), (e) => { throw e; });
  assert.match(companyFilter.name.source, /Orion/);
  assert.equal(contactFilter.$or.length, 3);
  assert.equal(filter.$or.length, 4);
});

test('campaign list searches indexed campaign fields and supports date sorting', async (t) => {
  let filter;
  t.mock.method(Campaign, 'find', (value) => { filter = value; return chain(); });
  t.mock.method(Campaign, 'countDocuments', async () => 0);
  t.mock.method(Campaign, 'distinct', async () => []);
  t.mock.method(require('../models/CampaignAccount'), 'find', () => chain());
  t.mock.method(require('../models/CampaignAccount'), 'distinct', async () => []);
  await campaigns.getCampaigns({ user: { role: 'admin' }, query: { search: 'North', sortBy: 'startDate', order: 'asc' } }, response(), (e) => { throw e; });
  assert.equal(filter.$or.length, 4);
  assert.equal(filter.isArchived, false);
});
