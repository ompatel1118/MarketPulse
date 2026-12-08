const test = require('node:test');
const assert = require('node:assert/strict');
const validateMongoTestConfig = require('../config/mongoTestConfig');

const validConfig = () => ({
  MONGODB_TEST_URI: 'mongodb+srv://f11-test-user:secret@cluster.example.test/?retryWrites=true',
  MONGODB_TEST_DB: 'marketpulse_f11_test_0123456789abcdef',
  MONGODB_TEST_ALLOW_DROP: '1',
  MONGODB_URI: 'mongodb+srv://project-user:secret@cluster.example.test/marketpulse'
});

test('MongoDB integration configuration requires a unique disposable database and separate user', () => {
  assert.deepEqual(validateMongoTestConfig(validConfig()), {
    uri: validConfig().MONGODB_TEST_URI,
    dbName: validConfig().MONGODB_TEST_DB
  });
});

test('MongoDB integration guard rejects project database names, project credentials, and missing drop opt-in', () => {
  const env = validConfig();
  env.MONGODB_TEST_DB = 'marketpulse';
  assert.throws(() => validateMongoTestConfig(env), /MONGODB_TEST_DB must be/);
  env.MONGODB_TEST_DB = validConfig().MONGODB_TEST_DB;
  env.MONGODB_TEST_URI = env.MONGODB_TEST_URI.replace('f11-test-user', 'project-user');
  assert.throws(() => validateMongoTestConfig(env), /separate database user/);
  env.MONGODB_TEST_URI = validConfig().MONGODB_TEST_URI;
  env.MONGODB_TEST_ALLOW_DROP = '0';
  assert.throws(() => validateMongoTestConfig(env), /MONGODB_TEST_ALLOW_DROP=1/);
});
