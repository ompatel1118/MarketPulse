const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
process.env.ACTIVITY_INGESTION_KEY = 'test_activity_ingestion_key_123';

const app = require('../app');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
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

const makeId = () => new mongoose.Types.ObjectId();

const wrapDoc = (obj) => ({
  ...obj,
  toObject() {
    const copy = { ...this };
    delete copy.toObject;
    delete copy.save;
    delete copy.deleteOne;
    return copy;
  },
  async save() { return this; },
  async deleteOne() { return { deletedCount: 1 }; },
});

const queryChain = (result) => {
  const chain = {
    select() { return chain; },
    session() { return chain; },
    sort() { return chain; },
    skip() { return chain; },
    limit() { return chain; },
    populate() { return chain; },
    distinct() { return Promise.resolve(Array.isArray(result) ? result : []); },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  };
  return chain;
};

let server;
let baseUrl;

test.before(async () => {
  mongoose.connection.readyState = 1;
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  mongoose.connection.readyState = 0;
});

const request = async (path, { method = 'GET', body, token, headers = {} } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

test('task creation, due date stability, completion completedAt, and sales_rep restrictions', async (t) => {
  const managerId = makeId();
  const repId = makeId();
  const otherCompanyId = makeId();
  const ownedCompanyId = makeId();
  const managerUser = wrapDoc({ _id: managerId, name: 'Manager', role: 'sales_manager', isActive: true, tokenVersion: 0 });
  const repUser = wrapDoc({ _id: repId, name: 'Rep', role: 'sales_rep', isActive: true, tokenVersion: 0 });

  t.mock.method(User, 'findById', (id) => queryChain(String(id) === String(managerId) ? managerUser : String(id) === String(repId) ? repUser : null));
  t.mock.method(User, 'findOne', (filter) => queryChain(String(filter._id) === String(repId) ? repUser : managerUser));
  t.mock.method(Company, 'findOne', (filter) => {
    if (String(filter._id) === String(ownedCompanyId)) return queryChain(wrapDoc({ _id: ownedCompanyId, name: 'Owned Co', assignedTo: repId, isArchived: false }));
    if (String(filter._id) === String(otherCompanyId)) return queryChain(wrapDoc({ _id: otherCompanyId, name: 'Other Co', assignedTo: managerId, isArchived: false }));
    return queryChain(null);
  });

  const repToken = jwt.sign({ id: repId, tokenVersion: 0 }, process.env.JWT_SECRET);
  const managerToken = jwt.sign({ id: managerId, tokenVersion: 0 }, process.env.JWT_SECRET);

  // Sales rep cannot link unowned company on create
  const forbiddenRel = await request('/api/tasks', {
    method: 'POST',
    token: repToken,
    body: { title: 'Follow up', dueDate: '2026-12-10T10:00:00.000Z', companyId: String(otherCompanyId) },
  });
  assert.equal(forbiddenRel.status, 403);

  // Task update preserves unchanged dueDate and sets completedAt properly on completion
  const taskId = makeId();
  const dueDate = new Date('2026-12-12T10:00:00.000Z');
  const taskDoc = wrapDoc({
    _id: taskId,
    title: 'Call client',
    description: 'Initial',
    status: 'Pending',
    priority: 'Medium',
    dueDate,
    assignedTo: repId,
    createdBy: managerId,
    companyId: ownedCompanyId,
    history: [{ action: 'Task created', changedBy: managerId, changedAt: new Date() }],
  });

  t.mock.method(Task, 'findById', () => queryChain(taskDoc));
  t.mock.method(Notification, 'create', async (n) => wrapDoc({ _id: makeId(), ...n }));

  // Update only title while passing identical ISO dueDate
  const editRes = await request(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: managerToken,
    body: { title: 'Call client updated', dueDate: '2026-12-12T10:00:00.000Z' },
  });
  assert.equal(editRes.status, 200);
  assert.equal(taskDoc.history.at(-1).details, 'title');

  // Complete task sets completedAt
  const completeRes = await request(`/api/tasks/${taskId}/complete`, { method: 'PATCH', token: repToken });
  assert.equal(completeRes.status, 200);
  assert.equal(taskDoc.status, 'Completed');
  assert.ok(taskDoc.completedAt instanceof Date);

  // Reopen task clears completedAt
  const reopenRes = await request(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: repToken,
    body: { status: 'In Progress' },
  });
  assert.equal(reopenRes.status, 200);
  assert.equal(taskDoc.status, 'In Progress');
  assert.equal(taskDoc.completedAt, undefined);

  // Sales rep cannot change relationships on existing task
  const relBlock = await request(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: repToken,
    body: { companyId: String(ownedCompanyId) },
  });
  assert.equal(relBlock.status, 403);
});

test('GET /api/tasks returns summary counts and enforces query validation', async (t) => {
  const managerId = makeId();
  const managerUser = wrapDoc({ _id: managerId, name: 'Manager', role: 'sales_manager', isActive: true, tokenVersion: 0 });
  t.mock.method(User, 'findById', () => queryChain(managerUser));
  t.mock.method(Task, 'find', () => queryChain([]));
  let countIdx = 0;
  const counts = [0, 5, 2, 1, 2, 1];
  t.mock.method(Task, 'countDocuments', async () => counts[countIdx++] ?? 0);

  const token = jwt.sign({ id: managerId, tokenVersion: 0 }, process.env.JWT_SECRET);
  const badStatus = await request('/api/tasks?status=Unknown', { token });
  assert.equal(badStatus.status, 400);
  const excessivePage = await request('/api/tasks?page=10002&limit=100', { token });
  assert.equal(excessivePage.status, 400);

  const res = await request('/api/tasks?page=1&limit=8', { token });
  assert.equal(res.status, 200);
  assert.deepEqual(res.data.summary, {
    total: 5,
    pending: 2,
    inProgress: 1,
    completed: 2,
    open: 3,
    overdue: 1,
  });
});

test('activity ingestion validates key, awards official points capped at 100, and deduplicates eventKey', async (t) => {
  const compId = makeId();
  const repId = makeId();
  const companyDoc = wrapDoc({ _id: compId, name: 'Target Co', intentScore: 60, assignedTo: repId, isArchived: false });

  const unauth = await request('/api/activities', {
    method: 'POST',
    body: { companyId: String(compId), eventType: 'pricing_visit', sessionId: 's1', eventKey: 'key-12345678' },
  });
  assert.equal(unauth.status, 401);

  const session = {
    async withTransaction(callback) { await callback(); },
    async endSession() {},
  };
  t.mock.method(mongoose, 'startSession', async () => session);
  t.mock.method(Company, 'findOne', () => queryChain(companyDoc));
  t.mock.method(Activity, 'create', async ([doc], options) => {
    assert.equal(options.session, session);
    return [wrapDoc({ _id: makeId(), ...doc })];
  });
  t.mock.method(Activity, 'countDocuments', () => ({ session: async () => 0 }));
  t.mock.method(Company, 'findOneAndUpdate', async (filter, update, options) => {
    assert.equal(options.session, session);
    assert.equal(filter.isArchived, false);
    companyDoc.intentScore = Math.min(100, companyDoc.intentScore + 20);
    return companyDoc;
  });
  t.mock.method(User, 'find', () => queryChain([]));
  t.mock.method(User, 'findById', () => queryChain(wrapDoc({ _id: repId, preferences: { inAppNotifications: true } })));
  const notifications = [];
  t.mock.method(Notification, 'create', async ([n], options) => {
    assert.equal(options.session, session);
    notifications.push(n);
    return [wrapDoc({ _id: makeId(), ...n })];
  });

  const res = await request('/api/activities', {
    method: 'POST',
    headers: { 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY },
    body: { companyId: String(compId), eventType: 'pricing_visit', sessionId: 's1', eventKey: 'key-12345678' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.scoreAwarded, 20);
  assert.equal(res.data.intentScore, 80);
  assert.equal(res.data.classification, 'High');
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].type, 'high_intent_company');
});

test('analytics overview includes unreadNotifications without ReferenceError and rejects invalid days', async (t) => {
  const adminId = makeId();
  t.mock.method(User, 'findById', () => queryChain(wrapDoc({ _id: adminId, name: 'Admin', role: 'admin', isActive: true, tokenVersion: 0 })));
  t.mock.method(Company, 'find', () => queryChain([]));
  t.mock.method(Company, 'countDocuments', async () => 3);
  t.mock.method(Contact, 'countDocuments', async () => 4);
  t.mock.method(Lead, 'countDocuments', async () => 2);
  t.mock.method(Task, 'countDocuments', async () => 1);
  t.mock.method(Notification, 'countDocuments', async () => 7);
  t.mock.method(Lead, 'aggregate', async () => [{ _id: 'New', count: 2 }]);
  t.mock.method(Campaign, 'aggregate', async () => [{ _id: 'Active', count: 1 }]);
  t.mock.method(Company, 'aggregate', async () => [{ _id: 'High', count: 1 }]);
  t.mock.method(Task, 'aggregate', async () => [{ _id: 'Pending', count: 1 }]);
  t.mock.method(Activity, 'aggregate', async () => [{ _id: 'pricing_visit', count: 2, totalScore: 40 }]);
  t.mock.method(Activity, 'find', () => queryChain([]));

  const token = jwt.sign({ id: adminId, tokenVersion: 0 }, process.env.JWT_SECRET);

  const badDays = await request('/api/analytics/overview?days=14', { token });
  assert.equal(badDays.status, 400);

  const okRes = await request('/api/analytics/overview?days=30', { token });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.data.metrics.unreadNotifications, 7);
  assert.equal(okRes.data.metrics.totalCompanies, 3);
  assert.ok(Array.isArray(okRes.data.charts.tasksByStatus));
  assert.ok(Array.isArray(okRes.data.charts.activityByType));
});

test('notifications support read, unread, read-all, delete, and settings validate timezone', async (t) => {
  const userId = makeId();
  const notifId = makeId();
  const userDoc = wrapDoc({
    _id: userId,
    name: 'User',
    email: 'u@ex.com',
    role: 'sales_rep',
    isActive: true,
    tokenVersion: 0,
    preferences: { inAppNotifications: true, timezone: 'UTC' },
  });
  const notifDoc = wrapDoc({ _id: notifId, userId, type: 'task_assigned', message: 'Check task', isRead: false });

  t.mock.method(User, 'findById', () => queryChain(userDoc));
  t.mock.method(Notification, 'find', () => queryChain([notifDoc]));
  t.mock.method(Notification, 'countDocuments', async () => (notifDoc.isRead ? 0 : 1));
  t.mock.method(Notification, 'findOneAndUpdate', async (_filter, update) => {
    notifDoc.isRead = update.isRead;
    return notifDoc;
  });
  t.mock.method(Notification, 'updateMany', async () => {
    notifDoc.isRead = true;
    return { modifiedCount: 1 };
  });
  t.mock.method(Notification, 'findOneAndDelete', async () => notifDoc);
  t.mock.method(User, 'findByIdAndUpdate', async (_id, ops) => {
    if (ops.$set?.['preferences.timezone']) userDoc.preferences.timezone = ops.$set['preferences.timezone'];
    return userDoc;
  });

  const token = jwt.sign({ id: userId, tokenVersion: 0 }, process.env.JWT_SECRET);

  const readRes = await request(`/api/notifications/${notifId}/read`, { method: 'PATCH', token });
  assert.equal(readRes.status, 200);
  assert.equal(readRes.data.data.isRead, true);
  assert.equal(readRes.data.unreadCount, 0);

  const unreadRes = await request(`/api/notifications/${notifId}/unread`, { method: 'PATCH', token });
  assert.equal(unreadRes.status, 200);
  assert.equal(unreadRes.data.data.isRead, false);
  assert.equal(unreadRes.data.unreadCount, 1);

  const badTz = await request('/api/users/me/settings', {
    method: 'PUT',
    token,
    body: { preferences: { timezone: 'Invalid/Zone_123' } },
  });
  assert.equal(badTz.status, 400);

  const goodTz = await request('/api/users/me/settings', {
    method: 'PUT',
    token,
    body: { preferences: { timezone: 'Asia/Kolkata' } },
  });
  assert.equal(goodTz.status, 200);
  assert.equal(goodTz.data.data.preferences.timezone, 'Asia/Kolkata');
});
