const test = require('node:test');
const assert = require('node:assert/strict');
const createAuthRateLimit = require('../middleware/authRateLimit');

const makeResponse = () => ({
  headers: {},
  statusCode: 200,
  body: null,
  set(name, value) { this.headers[name] = value; return this; },
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; }
});

const makeCounterModel = () => {
  const rows = new Map();
  return {
    async findOneAndUpdate(filter, update, options = {}) {
      let row = rows.get(filter.key);
      if (filter.resetAt?.$gt && (!row || row.resetAt <= filter.resetAt.$gt)) row = null;
      if (filter.resetAt?.$lte && (!row || row.resetAt > filter.resetAt.$lte)) row = null;
      if (!row && options.upsert) row = {};
      if (!row) return null;
      if (update.$inc) row.count = (row.count || 0) + update.$inc.count;
      if (update.$set) Object.assign(row, update.$set);
      rows.set(filter.key, row);
      return { ...row };
    },
  };
};

test('auth rate limit rejects excess requests with retry guidance and resets after its window', async () => {
  let time = 1000;
  const limit = createAuthRateLimit({ limit: 2, windowMs: 1000, now: () => time, model: makeCounterModel() });
  const req = { ip: '192.0.2.10' };
  let passed = 0;
  for (let i = 0; i < 2; i += 1) await limit(req, makeResponse(), () => { passed += 1; });
  const blocked = makeResponse();
  await limit(req, blocked, () => { passed += 1; });
  assert.equal(passed, 2);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'], '1');
  assert.equal(blocked.body.message, 'Too many authentication requests. Try again later.');

  time += 1000;
  const afterWindow = makeResponse();
  await limit(req, afterWindow, () => { passed += 1; });
  assert.equal(passed, 3);
  assert.equal(afterWindow.statusCode, 200);
});

test('auth rate limit buckets requests by client IP', async () => {
  const limit = createAuthRateLimit({ limit: 1, windowMs: 60_000, model: makeCounterModel() });
  const first = makeResponse();
  const second = makeResponse();
  await limit({ ip: '192.0.2.1' }, first, () => {});
  await limit({ ip: '192.0.2.2' }, second, () => {});
  assert.equal(first.statusCode, 200);
  assert.equal(second.statusCode, 200);
});
