const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
process.env.ACTIVITY_INGESTION_KEY = 'test_activity_ingestion_key_123';

const app = require('../app');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const CampaignAccount = require('../models/CampaignAccount');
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
    return copy;
  },
  async save() {
    return this;
  },
});

const queryChain = (result) => {
  const chain = {
    select() { return chain; },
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
  return { status: res.status, headers: res.headers, data };
};

test('CORS origin filter blocks disallowed origins on unsafe HTTP methods', async () => {
  const res = await request('/api/auth/login', {
    method: 'POST',
    headers: { Origin: 'https://evil.example' },
    body: { email: 'a@b.com', password: 'password123' },
  });
  assert.equal(res.status, 403);
  assert.match(res.data.message, /origin is not allowed/i);
});

test('API returns a fast 503 for registration while MongoDB is disconnected', async () => {
  mongoose.connection.readyState = 0;
  const startedAt = Date.now();
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: { firstName: 'Test', lastName: 'User', email: 'test@example.com', password: 'Password123!' },
  });
  const elapsed = Date.now() - startedAt;
  mongoose.connection.readyState = 1;

  assert.equal(res.status, 503);
  assert.match(res.data.message, /database is unavailable/i);
  assert.ok(elapsed < 1000, `expected an immediate response, received it after ${elapsed}ms`);
});

test('public registration forces sales_rep role, hashes password, and omits sensitive fields', async (t) => {
  let createdPayload = null;
  t.mock.method(User, 'exists', async () => null);
  t.mock.method(User, 'create', async (payload) => {
    createdPayload = payload;
    return wrapDoc({
      _id: makeId(),
      name: payload.name,
      company: payload.company,
      email: payload.email,
      password: payload.password,
      role: payload.role,
      tokenVersion: 0,
      isActive: true,
    });
  });

  const res = await request('/api/auth/register', {
    method: 'POST',
    body: {
      firstName: 'Jane',
      lastName: 'Doe',
      company: 'Acme Corp',
      email: 'JANE@example.com',
      password: 'Password123!',
      role: 'admin',
    },
  });

  assert.equal(res.status, 201);
  assert.equal(createdPayload.role, 'sales_rep');
  assert.equal(createdPayload.name, 'Jane Doe');
  assert.equal(createdPayload.email, 'jane@example.com');
  assert.notEqual(createdPayload.password, 'Password123!');
  assert.equal(await bcrypt.compare('Password123!', createdPayload.password), true);
  assert.equal(res.data.user.role, 'sales_rep');
  assert.equal(res.data.user.password, undefined);
  assert.equal(res.data.user.tokenVersion, undefined);
  assert.ok(res.data.token);
  assert.match(res.headers.get('set-cookie') || '', /marketpulse_session=/);
});

test('registration rejects invalid email, short password, and duplicate email', async (t) => {
  const badEmail = await request('/api/auth/register', {
    method: 'POST',
    body: { firstName: 'A', lastName: 'B', email: 'not-an-email', password: 'Password123!' },
  });
  assert.equal(badEmail.status, 400);

  const shortPass = await request('/api/auth/register', {
    method: 'POST',
    body: { firstName: 'A', lastName: 'B', email: 'a@example.com', password: 'short' },
  });
  assert.equal(shortPass.status, 400);

  t.mock.method(User, 'exists', async () => ({ _id: makeId() }));
  const dup = await request('/api/auth/register', {
    method: 'POST',
    body: { firstName: 'A', lastName: 'B', email: 'a@example.com', password: 'Password123!' },
  });
  assert.equal(dup.status, 409);
});

test('auth endpoints reject non-object JSON bodies with a client error', async () => {
  const nullBody = await request('/api/auth/login', { method: 'POST', body: null });
  assert.equal(nullBody.status, 400);
  const arrayBody = await request('/api/auth/login', { method: 'POST', body: [] });
  assert.equal(arrayBody.status, 400);
  assert.equal(arrayBody.data.message, 'Request body must be a JSON object');
});

test('login, logout tokenVersion invalidation, and protected route checks', async (t) => {
  const userId = makeId();
  const passwordHash = await bcrypt.hash('SecretPass1!', 10);
  const storedUser = wrapDoc({
    _id: userId,
    name: 'Rep User',
    email: 'rep@example.com',
    password: passwordHash,
    role: 'sales_rep',
    isActive: true,
    tokenVersion: 0,
  });

  t.mock.method(User, 'findOne', () => queryChain(storedUser));
  t.mock.method(User, 'findById', () => queryChain(storedUser));
  t.mock.method(User, 'updateOne', async () => {
    storedUser.tokenVersion += 1;
    return { modifiedCount: 1 };
  });

  const unauth = await request('/api/auth/me');
  assert.equal(unauth.status, 401);

  const badLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'rep@example.com', password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);

  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'rep@example.com', password: 'SecretPass1!' },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.headers.get('cache-control'), 'no-store');
  assert.equal(loginRes.data.user.password, undefined);
  const token = loginRes.data.token;

  const meRes = await request('/api/auth/me', { token });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.user.email, 'rep@example.com');

  const sessionCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
  assert.match(sessionCookie, /^marketpulse_session=/);
  const cookieMe = await request('/api/auth/me', { headers: { Cookie: sessionCookie } });
  assert.equal(cookieMe.status, 200);
  assert.equal(cookieMe.data.user.email, 'rep@example.com');

  const logoutRes = await request('/api/auth/logout', { method: 'POST', token });
  assert.equal(logoutRes.status, 200);
  assert.equal(storedUser.tokenVersion, 1);

  const staleMe = await request('/api/auth/me', { token });
  assert.equal(staleMe.status, 401);
});

test('role-based access control enforces permissions across modules', async (t) => {
  const users = {
    admin: wrapDoc({ _id: makeId(), name: 'Admin', email: 'admin@ex.com', role: 'admin', isActive: true, tokenVersion: 0 }),
    sales_manager: wrapDoc({ _id: makeId(), name: 'SM', email: 'sm@ex.com', role: 'sales_manager', isActive: true, tokenVersion: 0 }),
    sales_rep: wrapDoc({ _id: makeId(), name: 'SR', email: 'sr@ex.com', role: 'sales_rep', isActive: true, tokenVersion: 0 }),
    marketing_manager: wrapDoc({ _id: makeId(), name: 'MM', email: 'mm@ex.com', role: 'marketing_manager', isActive: true, tokenVersion: 0 }),
  };

  t.mock.method(User, 'findById', (id) => {
    const match = Object.values(users).find((u) => String(u._id) === String(id));
    return queryChain(match || null);
  });

  const signFor = (role) => jwt.sign({ id: users[role]._id, tokenVersion: 0 }, process.env.JWT_SECRET);

  // Sales rep cannot list all users or create companies or delete leads/tasks
  assert.equal((await request('/api/users', { token: signFor('sales_rep') })).status, 403);
  assert.equal((await request('/api/companies', { method: 'POST', token: signFor('sales_rep'), body: { name: 'X' } })).status, 403);
  assert.equal((await request(`/api/leads/${makeId()}`, { method: 'DELETE', token: signFor('sales_rep') })).status, 403);
  assert.equal((await request(`/api/tasks/${makeId()}`, { method: 'DELETE', token: signFor('sales_rep') })).status, 403);
  assert.equal((await request('/api/campaigns', { method: 'POST', token: signFor('sales_rep'), body: { name: 'C' } })).status, 403);

  // Marketing manager cannot create companies or contacts or leads, nor list all users
  assert.equal((await request('/api/companies', { method: 'POST', token: signFor('marketing_manager'), body: { name: 'X' } })).status, 403);
  assert.equal((await request('/api/contacts', { method: 'POST', token: signFor('marketing_manager'), body: { firstName: 'A', lastName: 'B', companyId: makeId() } })).status, 403);
  assert.equal((await request('/api/leads', { method: 'POST', token: signFor('marketing_manager'), body: { title: 'L', companyId: makeId() } })).status, 403);
  assert.equal((await request('/api/users', { token: signFor('marketing_manager') })).status, 403);

  // Sales manager cannot delete/archive companies (admin only) or manage users
  assert.equal((await request(`/api/companies/${makeId()}`, { method: 'DELETE', token: signFor('sales_manager') })).status, 403);
  assert.equal((await request('/api/users', { token: signFor('sales_manager') })).status, 403);

  // Admin archiving company with dependent records gets 409 consistency guard
  const compId = makeId();
  t.mock.method(Company, 'findOne', () => queryChain(wrapDoc({ _id: compId, name: 'Locked Co', isArchived: false })));
  t.mock.method(Contact, 'countDocuments', async () => 1);
  t.mock.method(Lead, 'countDocuments', async () => 0);
  t.mock.method(Task, 'countDocuments', async () => 0);
  t.mock.method(CampaignAccount, 'countDocuments', async () => 0);

  const archiveConflict = await request(`/api/companies/${compId}`, { method: 'DELETE', token: signFor('admin') });
  assert.equal(archiveConflict.status, 409);
  assert.match(archiveConflict.data.message, /related record/i);
});

test('company APIs reject client-controlled intent scores on create and update', async (t) => {
  const manager = wrapDoc({ _id: makeId(), name: 'Manager', email: 'manager@ex.com', role: 'sales_manager', isActive: true, tokenVersion: 0 });
  t.mock.method(User, 'findById', () => queryChain(manager));
  t.mock.method(Company, 'create', async () => assert.fail('invalid score input must not be persisted'));
  t.mock.method(Company, 'findOneAndUpdate', async () => assert.fail('invalid score input must not be persisted'));
  const token = jwt.sign({ id: manager._id, tokenVersion: 0 }, process.env.JWT_SECRET);

  const create = await request('/api/companies', {
    method: 'POST', token, body: { name: 'Score injection', intentScore: 100 }
  });
  const update = await request(`/api/companies/${makeId()}`, {
    method: 'PUT', token, body: { intentScore: 0 }
  });

  assert.equal(create.status, 400);
  assert.match(create.data.message, /managed by activity ingestion/i);
  assert.equal(update.status, 400);
  assert.match(update.data.message, /managed by activity ingestion/i);
});

test('login route applies the authentication request limit', async (t) => {
  t.mock.method(User, 'findOne', () => queryChain(null));
  let response;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    response = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'unknown@example.com', password: 'incorrect-password' },
    });
    if (response.status === 429) break;
  }
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
});
