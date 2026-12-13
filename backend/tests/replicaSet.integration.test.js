const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const Company = require('../models/Company');
const Activity = require('../models/Activity');
const RateLimitCounter = require('../models/RateLimitCounter');

const uri = process.env.MONGODB_REPLICA_TEST_URI;
test('replica set integration: auth, role access, duplicate activity ingestion, and pagination', { skip: !uri }, async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET ||= 'integration_test_secret_for_replica_set_only';
  process.env.ACTIVITY_INGESTION_KEY ||= 'integration_activity_key_only';
  await mongoose.connect(uri);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const fixture = `integration-${new mongoose.Types.ObjectId()}`;
  const userIds = [];
  const companyIds = [];
  const eventKeys = [];

  t.after(async () => {
    await Promise.all([
      Activity.deleteMany({ eventKey: { $in: eventKeys } }),
      Company.deleteMany({ _id: { $in: companyIds } }),
      User.deleteMany({ _id: { $in: userIds } }),
      RateLimitCounter.deleteMany({ key: { $in: ['auth:::ffff:127.0.0.1', 'activity:::ffff:127.0.0.1'] } }),
    ]);
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });

  const request = async (path, { method = 'GET', body, token, headers = {} } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  };

  const repEmail = `${fixture}@example.test`;
  const register = await request('/api/auth/register', {
    method: 'POST', body: { firstName: 'Demo', lastName: 'Rep', email: repEmail, password: 'ReplicaPassword123!' },
  });
  assert.equal(register.status, 201);
  assert.equal(register.data.user.role, 'sales_rep');
  const repToken = register.data.token;
  const rep = await User.findOne({ email: repEmail });
  userIds.push(rep._id);

  const manager = await User.create({
    name: `${fixture} Manager`, email: `${fixture}-manager@example.test`, password: await bcrypt.hash('ReplicaPassword123!', 10),
    role: 'sales_manager', isActive: true,
  });
  userIds.push(manager._id);
  const managerToken = jwt.sign({ id: manager._id, tokenVersion: manager.tokenVersion || 0 }, process.env.JWT_SECRET);

  assert.equal((await request('/api/companies', { method: 'POST', token: repToken, body: { name: `${fixture} Forbidden` } })).status, 403);

  const assignedCompany = await Company.create({ name: `${fixture} Assigned`, assignedTo: rep._id });
  const otherCompany = await Company.create({ name: `${fixture} Other`, assignedTo: manager._id });
  companyIds.push(assignedCompany._id, otherCompany._id);
  const repCompanies = await request('/api/companies?search=Assigned', { token: repToken });
  assert.equal(repCompanies.status, 200);
  assert.equal(repCompanies.data.total, 1);
  assert.equal(String(repCompanies.data.data[0]._id), String(assignedCompany._id));

  await Promise.all(Array.from({ length: 5 }, (_, index) => Company.create({ name: `${fixture} Page ${index}`, assignedTo: manager._id }).then((row) => companyIds.push(row._id))));
  const page = await request(`/api/companies?search=${fixture}%20Page&page=2&limit=2`, { token: managerToken });
  assert.equal(page.status, 200);
  assert.equal(page.data.data.length, 2);
  assert.equal(page.data.total, 5);

  const eventKey = `${fixture}-activity-event`;
  eventKeys.push(eventKey);
  const event = { companyId: String(assignedCompany._id), eventType: 'pricing_visit', sessionId: fixture, eventKey };
  const first = await request('/api/activities', { method: 'POST', headers: { 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY }, body: event });
  const duplicate = await request('/api/activities', { method: 'POST', headers: { 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY }, body: event });
  assert.equal(first.status, 201);
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.data.duplicate, true);
  assert.equal(await Activity.countDocuments({ eventKey }), 1);
  assert.equal((await Company.findById(assignedCompany._id)).intentScore, first.data.intentScore);
});
