const test = require('node:test');
const assert = require('node:assert/strict');
const { setSessionCookie } = require('../utils/authSession');

test('session cookie is HttpOnly, SameSite Strict, and Secure in production', (t) => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => previous === undefined ? delete process.env.NODE_ENV : process.env.NODE_ENV = previous);
  let options;
  setSessionCookie({ cookie(name, token, cookieOptions) { options = { name, token, ...cookieOptions }; } }, 'test-token');
  assert.equal(options.name, 'marketpulse_session');
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, 'strict');
});

test('development session cookie keeps local HTTP usable while remaining HttpOnly and SameSite Strict', (t) => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  t.after(() => previous === undefined ? delete process.env.NODE_ENV : process.env.NODE_ENV = previous);
  let options;
  setSessionCookie({ cookie(name, token, cookieOptions) { options = cookieOptions; } }, 'test-token');
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, false);
  assert.equal(options.sameSite, 'strict');
});
