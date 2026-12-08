const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const getTrustedProxyAddresses = require('../config/trustedProxyConfig');

test('trusted proxies are disabled by default and only explicit IPs or CIDRs are accepted', () => {
  assert.equal(getTrustedProxyAddresses(''), false);
  assert.equal(getTrustedProxyAddresses(undefined), false);
  assert.deepEqual(getTrustedProxyAddresses('127.0.0.1, 10.20.30.0/24, 2001:db8::/64, ::1/128'), ['127.0.0.1', '10.20.30.0/24', '2001:db8::/64', '::1/128']);
  for (const invalid of ['true', '*', '0.0.0.0/0', '::/0', '10.0.0.0/1', '10.20.0.0/23', '2001:db8::/63', 'localhost', '192.0.2.1/33', '10.0.0.0/not-a-mask', '127.0.0.1,']) {
    assert.throws(() => getTrustedProxyAddresses(invalid), /TRUST_PROXY_CIDRS/);
  }
});

test('forwarded client IP headers are ignored when no proxy is trusted', async (t) => {
  const app = express();
  app.set('trust proxy', getTrustedProxyAddresses(''));
  app.get('/ip', (req, res) => res.json({ ip: req.ip }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/ip`, {
    headers: { 'X-Forwarded-For': '203.0.113.99' }
  });
  const { ip } = await response.json();
  assert.notEqual(ip, '203.0.113.99');
});
