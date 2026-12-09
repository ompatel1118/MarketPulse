const test = require('node:test');
const assert = require('node:assert/strict');
const { sendPasswordResetEmail } = require('../services/emailService');

const withEmailConfig = (t, values) => {
  const names = ['EMAIL_API_KEY', 'EMAIL_FROM', 'EMAIL_API_URL'];
  const original = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  Object.assign(process.env, values);
  t.after(() => {
    for (const name of names) {
      if (original[name] === undefined) delete process.env[name];
      else process.env[name] = original[name];
    }
  });
};

test('password reset email returns not_configured without calling provider when credentials are missing', async (t) => {
  withEmailConfig(t, { EMAIL_API_KEY: 'test-provider-key' });
  t.mock.method(global, 'fetch', async () => { throw new Error('fetch should not run'); });
  assert.deepEqual(await sendPasswordResetEmail({ email: 'person@example.test', resetUrl: 'https://app.example.test/reset-password?token=opaque' }), {
    sent: false,
    reason: 'not_configured'
  });
});

test('password reset email posts the one-time link to the configured Resend endpoint', async (t) => {
  withEmailConfig(t, { EMAIL_API_KEY: 'test-provider-key', EMAIL_FROM: 'MarketPulse <reset@example.test>' });
  let call;
  t.mock.method(global, 'fetch', async (...args) => {
    call = args;
    return { ok: true, status: 200 };
  });
  const result = await sendPasswordResetEmail({ email: 'person@example.test', resetUrl: 'https://app.example.test/reset-password?token=opaque' });
  assert.deepEqual(result, { sent: true });
  assert.equal(call[0], 'https://api.resend.com/emails');
  assert.equal(call[1].method, 'POST');
  assert.equal(call[1].headers.Authorization, 'Bearer test-provider-key');
  const payload = JSON.parse(call[1].body);
  assert.equal(payload.from, 'MarketPulse <reset@example.test>');
  assert.deepEqual(payload.to, ['person@example.test']);
  assert.match(payload.html, /https:\/\/app\.example\.test\/reset-password\?token=opaque/);
});

test('password reset email reports provider HTTP and network failures without exposing secrets', async (t) => {
  withEmailConfig(t, { EMAIL_API_KEY: 'do-not-log-this-key', EMAIL_FROM: 'reset@example.test', EMAIL_API_URL: 'https://mail.example.test/send' });
  const logged = [];
  t.mock.method(console, 'error', (...args) => logged.push(args.join(' ')));
  let fetchResult = async () => ({ ok: false, status: 503 });
  t.mock.method(global, 'fetch', (...args) => fetchResult(...args));
  assert.deepEqual(await sendPasswordResetEmail({ email: 'person@example.test', resetUrl: 'https://app.example.test/reset-password?token=opaque' }), {
    sent: false,
    reason: 'provider_error'
  });
  assert.match(logged.join(' '), /HTTP 503/);
  assert.doesNotMatch(logged.join(' '), /do-not-log-this-key/);

  fetchResult = async () => { throw new Error('provider network details'); };
  assert.deepEqual(await sendPasswordResetEmail({ email: 'person@example.test', resetUrl: 'https://app.example.test/reset-password?token=opaque' }), {
    sent: false,
    reason: 'provider_unavailable'
  });
});

test('password reset email applies a bounded provider timeout without exposing the reset link', async (t) => {
  withEmailConfig(t, { EMAIL_API_KEY: 'test-provider-key', EMAIL_FROM: 'reset@example.test' });
  let configuredTimeout;
  t.mock.method(AbortSignal, 'timeout', (milliseconds) => {
    configuredTimeout = milliseconds;
    return new AbortController().signal;
  });
  t.mock.method(global, 'fetch', async () => { throw new DOMException('Timed out', 'TimeoutError'); });

  const result = await sendPasswordResetEmail({ email: 'person@example.test', resetUrl: 'https://app.example.test/reset-password?token=secret-token' });
  assert.deepEqual(result, { sent: false, reason: 'provider_timeout' });
  assert.equal(configuredTimeout, 8_000);
});
