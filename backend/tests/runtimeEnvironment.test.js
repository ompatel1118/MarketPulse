const test = require('node:test');
const assert = require('node:assert/strict');
const resolveRuntimeEnvironment = require('../config/runtimeEnvironment');

test('runtime mode requires an explicit valid mode outside the local dev command', () => {
  assert.throws(() => resolveRuntimeEnvironment({}), /NODE_ENV must be explicitly set/);
  assert.throws(() => resolveRuntimeEnvironment({ NODE_ENV: 'produciton' }), /NODE_ENV must be explicitly set/);
  assert.equal(resolveRuntimeEnvironment({ NODE_ENV: 'production' }), 'production');
  assert.equal(resolveRuntimeEnvironment({ NODE_ENV: 'development' }), 'development');
});

test('npm start requires production mode and npm run dev defaults to development', () => {
  assert.throws(() => resolveRuntimeEnvironment({ npm_lifecycle_event: 'start' }), /npm start requires NODE_ENV=production/);
  assert.throws(() => resolveRuntimeEnvironment({ NODE_ENV: 'development', npm_lifecycle_event: 'start' }), /npm start requires NODE_ENV=production/);
  assert.equal(resolveRuntimeEnvironment({ npm_lifecycle_event: 'dev' }), 'development');
  assert.throws(() => resolveRuntimeEnvironment({ NODE_ENV: 'production', npm_lifecycle_event: 'dev' }), /npm run dev requires NODE_ENV=development/);
});
