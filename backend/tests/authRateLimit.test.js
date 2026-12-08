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

test('auth rate limit rejects excess requests with retry guidance and resets after its window', () => {
  let time = 1000;
  const limit = createAuthRateLimit({ limit: 2, windowMs: 1000, now: () => time });
  const req = { ip: '192.0.2.10' };
  let passed = 0;
  for (let i = 0; i < 2; i += 1) limit(req, makeResponse(), () => { passed += 1; });
  const blocked = makeResponse();
  limit(req, blocked, () => { passed += 1; });
  assert.equal(passed, 2);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'], '1');
  assert.equal(blocked.body.message, 'Too many authentication requests. Try again later.');

  time += 1000;
  const afterWindow = makeResponse();
  limit(req, afterWindow, () => { passed += 1; });
  assert.equal(passed, 3);
  assert.equal(afterWindow.statusCode, 200);
});

test('auth rate limit buckets requests by client IP', () => {
  const limit = createAuthRateLimit({ limit: 1, windowMs: 60_000 });
  const first = makeResponse();
  const second = makeResponse();
  limit({ ip: '192.0.2.1' }, first, () => {});
  limit({ ip: '192.0.2.2' }, second, () => {});
  assert.equal(first.statusCode, 200);
  assert.equal(second.statusCode, 200);
});
