const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const analytics = require('../controllers/analyticsController');

const query = (value = []) => {
  const chain = {
    distinct: async () => [], sort: () => chain, limit: () => chain, select: () => chain,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  };
  return chain;
};

test('dashboard scopes sales representative performance to the signed-in rep', async (t) => {
  const id = new mongoose.Types.ObjectId();
  const assignedMatches = [];
  t.mock.method(Company, 'countDocuments', async () => 0);
  t.mock.method(Company, 'aggregate', async () => []);
  t.mock.method(Company, 'find', () => query());
  t.mock.method(Contact, 'countDocuments', async () => 0);
  t.mock.method(Lead, 'countDocuments', async () => 0);
  t.mock.method(Lead, 'aggregate', async (pipeline) => {
    assignedMatches.push(pipeline[0].$match);
    return [];
  });
  t.mock.method(Campaign, 'countDocuments', async () => 0);
  t.mock.method(Campaign, 'aggregate', async () => []);

  const response = { status() { return this; }, json() { return this; } };
  await analytics.dashboard({ user: { _id: id, role: 'sales_rep' } }, response, (error) => { throw error; });

  assert.ok(assignedMatches.some((match) => String(match.assignedTo) === String(id)));
  assert.ok(!assignedMatches.some((match) => match.assignedTo?.$exists === true));
});

test('dashboard keeps organization performance visible to the other authorized roles', async (t) => {
  let organizationPerformanceMatches = 0;
  t.mock.method(Company, 'countDocuments', async () => 0);
  t.mock.method(Company, 'aggregate', async () => []);
  t.mock.method(Company, 'find', () => query());
  t.mock.method(Contact, 'countDocuments', async () => 0);
  t.mock.method(Lead, 'countDocuments', async () => 0);
  t.mock.method(Lead, 'aggregate', async (pipeline) => {
    const match = pipeline[0].$match;
    if (match.assignedTo?.$exists === true) organizationPerformanceMatches += 1;
    return [];
  });
  t.mock.method(Campaign, 'countDocuments', async () => 0);
  t.mock.method(Campaign, 'aggregate', async () => []);
  const response = { status() { return this; }, json() { return this; } };

  for (const role of ['admin', 'sales_manager', 'marketing_manager']) {
    await analytics.dashboard({ user: { _id: new mongoose.Types.ObjectId(), role } }, response, (error) => { throw error; });
  }
  assert.equal(organizationPerformanceMatches, 3);
});
