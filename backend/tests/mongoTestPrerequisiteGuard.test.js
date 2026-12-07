const test = require('node:test');
const assert = require('node:assert/strict');
const validateMongoTestConfig = require('../config/mongoTestConfig');

test('missing Atlas test URI is rejected before a Mongo connection can be configured', () => {
  assert.throws(
    () => validateMongoTestConfig({}),
    /MONGODB_TEST_URI must be set to a dedicated disposable Atlas test-user URI/
  );
});
