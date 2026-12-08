const test = require('node:test');
const assert = require('node:assert/strict');
const { getDemoSeedPassword } = require('../config/demoSeedConfig');

test('demo seed password fallback is limited to non-production environments', () => {
  assert.equal(getDemoSeedPassword({ NODE_ENV: 'development' }), 'DemoPassword123!');
  assert.equal(getDemoSeedPassword({ NODE_ENV: 'test', DEMO_PASSWORD: 'test-only-secret' }), 'test-only-secret');
  assert.throws(() => getDemoSeedPassword({ NODE_ENV: 'production', DEMO_PASSWORD: 'configured-secret' }), /disabled in production/);
  assert.throws(() => getDemoSeedPassword({ NODE_ENV: 'Production' }), /disabled in production/);
});
