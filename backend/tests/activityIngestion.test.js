const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const createActivityIngestionGuard = require('../middleware/activityIngestionGuard');
const RateLimitCounter = require('../models/RateLimitCounter');

test.beforeEach((t) => {
  const rows = new Map();
  t.mock.method(RateLimitCounter, 'findOneAndUpdate', async (filter, update, options = {}) => {
    let row = rows.get(filter.key);
    if (filter.resetAt?.$gt && (!row || row.resetAt <= filter.resetAt.$gt)) row = null;
    if (filter.resetAt?.$lte && (!row || row.resetAt > filter.resetAt.$lte)) row = null;
    if (!row && options.upsert) row = {};
    if (!row) return null;
    if (update.$inc) row.count = (row.count || 0) + update.$inc.count;
    if (update.$set) Object.assign(row, update.$set);
    rows.set(filter.key, row);
    return { ...row };
  });
});

const makeResponse = () => ({
  headers: {},
  statusCode: 200,
  body: null,
  set(name, value) { this.headers[name] = value; return this; },
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const makeCounterModel = () => {
  const buckets = new Map();
  return {
    async findOneAndUpdate(filter, update, options = {}) {
      let value = buckets.get(filter.key);
      if (filter.resetAt?.$gt && (!value || value.resetAt <= filter.resetAt.$gt)) value = null;
      if (filter.resetAt?.$lte && (!value || value.resetAt > filter.resetAt.$lte)) value = null;
      if (!value && options.upsert) value = {};
      if (!value) return null;
      if (update.$inc) value.count = (value.count || 0) + update.$inc.count;
      if (update.$set) Object.assign(value, update.$set);
      buckets.set(filter.key, value);
      return { ...value };
    },
  };
};

test('activity ingestion guard throttles shared Mongo buckets and requires an object body', async () => {
  let time = 1000;
  const guard = createActivityIngestionGuard({ limit: 1, windowMs: 1000, now: () => time, model: makeCounterModel() });
  let nextCount = 0;
  const req = { ip: '192.0.2.10', body: {} };
  await guard(req, makeResponse(), () => { nextCount += 1; });
  const throttled = makeResponse();
  await guard(req, throttled, () => { nextCount += 1; });
  assert.equal(throttled.statusCode, 429);
  assert.equal(throttled.headers['Retry-After'], '1');
  assert.equal(nextCount, 1);

  time += 1000;
  const invalidBody = makeResponse();
  await guard({ ip: '192.0.2.11', body: [] }, invalidBody, () => { nextCount += 1; });
  assert.equal(invalidBody.statusCode, 400);
  assert.equal(nextCount, 1);
});

test('activity ingestion defaults to 300 requests per IP per minute across guard instances', async () => {
  const model = makeCounterModel();
  const firstProcessGuard = createActivityIngestionGuard({ model });
  let accepted = 0;
  const req = { ip: '192.0.2.30', body: {} };
  for (let attempt = 0; attempt < 300; attempt += 1) {
    await firstProcessGuard(req, makeResponse(), () => { accepted += 1; });
  }
  const blocked = makeResponse();
  await firstProcessGuard(req, blocked, () => { accepted += 1; });
  assert.equal(accepted, 300);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'], '60');

  let secondProcessAccepted = 0;
  await createActivityIngestionGuard({ model })(req, makeResponse(), () => { secondProcessAccepted += 1; });
  assert.equal(secondProcessAccepted, 0, 'separate guard instances use the same persisted bucket');
});

test('activity endpoint rejects empty and non-object JSON bodies and caps payload bytes', async (t) => {
  process.env.ACTIVITY_INGESTION_KEY = 'test_activity_ingestion_key_123';
  const app = require('../app');
  mongoose.connection.readyState = 1;
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    mongoose.connection.readyState = 0;
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const requests = [
    fetch(`${baseUrl}/api/activities`, { method: 'POST' }),
    fetch(`${baseUrl}/api/activities`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' }),
    fetch(`${baseUrl}/api/activities`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' }),
  ];
  const responses = await Promise.all(requests);
  assert.deepEqual(responses.map((response) => response.status), [400, 400, 400]);

  const paddingPrefix = JSON.stringify({ padding: '' });
  const limitBody = JSON.stringify({ padding: 'x'.repeat(16 * 1024 - Buffer.byteLength(paddingPrefix)) });
  assert.equal(Buffer.byteLength(limitBody), 16 * 1024);
  const atLimit = await fetch(`${baseUrl}/api/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY },
    body: limitBody,
  });
  assert.equal(atLimit.status, 400, 'a 16 KiB body reaches route validation instead of being rejected as oversized');

  const oversized = await fetch(`${baseUrl}/api/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY },
    body: JSON.stringify({ padding: 'x'.repeat(17 * 1024) }),
  });
  assert.equal(oversized.status, 413);
});

test('activity, score, optional lead, and high-intent notification writes share a transaction', async (t) => {
  process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
  process.env.ACTIVITY_INGESTION_KEY = 'test_activity_ingestion_key_123';
  const app = require('../app');
  const Activity = require('../models/Activity');
  const Company = require('../models/Company');
  const Lead = require('../models/Lead');
  const Notification = require('../models/Notification');
  const User = require('../models/User');
  const notificationService = require('../services/notificationService');
  mongoose.connection.readyState = 1;
  const id = new mongoose.Types.ObjectId();
  const repId = new mongoose.Types.ObjectId();
  const company = { _id: id, name: 'Transaction Fixture', intentScore: 60, assignedTo: repId, isArchived: false };
  const query = (value) => {
    const chain = {
      select() { return chain; },
      session(session) { assert.equal(session, transaction); return chain; },
      then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
    };
    return chain;
  };
  let committed = false;
  const published = [];
  const transaction = {
    async withTransaction(callback) { await callback(); committed = true; },
    async endSession() {},
  };
  notificationService.setNotificationSocket({
    to(userId) {
      return { emit(event, notification) {
        assert.equal(committed, true, 'socket events publish only after commit');
        published.push({ userId, event, notification });
      } };
    },
  });
  t.after(() => notificationService.setNotificationSocket(null));
  t.mock.method(mongoose, 'startSession', async () => transaction);
  t.mock.method(Company, 'findOne', () => query(company));
  t.mock.method(Activity, 'create', async ([activity], options) => {
    assert.equal(options.session, transaction);
    return [{ ...activity, _id: new mongoose.Types.ObjectId() }];
  });
  t.mock.method(Activity, 'countDocuments', () => ({ session: async () => 0 }));
  t.mock.method(Company, 'findOneAndUpdate', async (filter, update, options) => {
    assert.equal(options.session, transaction);
    assert.equal(filter.isArchived, false);
    company.intentScore += 30;
    return company;
  });
  t.mock.method(Lead, 'create', async ([lead], options) => {
    assert.equal(options.session, transaction);
    return [lead];
  });
  t.mock.method(User, 'find', () => query([]));
  t.mock.method(User, 'findById', () => query({ _id: repId, preferences: { inAppNotifications: true } }));
  t.mock.method(Notification, 'create', async ([notification], options) => {
    assert.equal(options.session, transaction);
    assert.equal(committed, false, 'notifications are persisted before transaction commit');
    return [{ ...notification, _id: new mongoose.Types.ObjectId() }];
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    mongoose.connection.readyState = 0;
  });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY },
    body: JSON.stringify({
      companyId: String(id), eventType: 'contact_form_submission', sessionId: 'session-test',
      eventKey: 'activity-transaction-test', createLead: true,
    }),
  });
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(committed, true);
  assert.equal(body.intentScore, 90);
  assert.equal(body.scoreAwarded, 30);
  assert.equal(published.length, 1);
  assert.equal(published[0].event, 'notification');
});

test('failed transactional notification write aborts the activity flow without socket publication', async (t) => {
  process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
  process.env.ACTIVITY_INGESTION_KEY = 'test_activity_ingestion_key_123';
  const app = require('../app');
  const Activity = require('../models/Activity');
  const Company = require('../models/Company');
  const Lead = require('../models/Lead');
  const Notification = require('../models/Notification');
  const User = require('../models/User');
  const notificationService = require('../services/notificationService');
  mongoose.connection.readyState = 1;

  const companyId = new mongoose.Types.ObjectId();
  const assignedUserId = new mongoose.Types.ObjectId();
  const transactionWrites = [];
  let committed = false;
  let aborted = false;
  const published = [];
  const transaction = {
    async withTransaction(callback) {
      try {
        await callback();
        committed = true;
      } catch (error) {
        aborted = true;
        throw error;
      }
    },
    async endSession() {},
  };
  const query = (value) => {
    const chain = {
      select() { return chain; },
      session(session) { assert.equal(session, transaction); return chain; },
      then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
    };
    return chain;
  };
  notificationService.setNotificationSocket({
    to(userId) {
      return { emit(event, payload) { published.push({ userId, event, payload }); } };
    },
  });
  t.after(() => notificationService.setNotificationSocket(null));
  t.mock.method(mongoose, 'startSession', async () => transaction);
  t.mock.method(Company, 'findOne', () => query({
    _id: companyId,
    name: 'Rollback Fixture',
    intentScore: 60,
    assignedTo: assignedUserId,
    isArchived: false,
  }));
  t.mock.method(Activity, 'create', async ([activity], options) => {
    assert.equal(options.session, transaction);
    transactionWrites.push('activity');
    return [{ ...activity, _id: new mongoose.Types.ObjectId() }];
  });
  t.mock.method(Activity, 'countDocuments', () => ({ session: async () => 0 }));
  t.mock.method(Company, 'findOneAndUpdate', async (_filter, _update, options) => {
    assert.equal(options.session, transaction);
    transactionWrites.push('score');
    return { _id: companyId, name: 'Rollback Fixture', intentScore: 90, assignedTo: assignedUserId };
  });
  t.mock.method(Lead, 'create', async (_leads, options) => {
    assert.equal(options.session, transaction);
    transactionWrites.push('lead');
    return [{ _id: new mongoose.Types.ObjectId() }];
  });
  t.mock.method(User, 'find', () => query([]));
  t.mock.method(User, 'findById', () => query({ _id: assignedUserId, preferences: { inAppNotifications: true } }));
  t.mock.method(Notification, 'create', async (_notifications, options) => {
    assert.equal(options.session, transaction);
    transactionWrites.push('notification');
    throw new Error('simulated notification persistence failure');
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    mongoose.connection.readyState = 0;
  });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/activities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY },
    body: JSON.stringify({
      companyId: String(companyId),
      eventType: 'contact_form_submission',
      sessionId: 'session-rollback-test',
      eventKey: 'activity-rollback-test',
      createLead: true,
    }),
  });
  assert.equal(response.status, 500);
  assert.deepEqual(transactionWrites, ['activity', 'score', 'lead', 'notification']);
  assert.equal(committed, false);
  assert.equal(aborted, true);
  assert.deepEqual(published, []);
});
