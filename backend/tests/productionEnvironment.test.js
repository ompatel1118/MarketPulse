const test = require('node:test');
const assert = require('node:assert/strict');
const validateProductionEnvironment = require('../config/validateProductionEnvironment');

const validEnvironment = () => ({
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://test-user:secret@cluster.example.test/marketpulse',
  JWT_SECRET: 'a'.repeat(40),
  ACTIVITY_INGESTION_KEY: 'b'.repeat(40),
  CRON_SECRET: 'c'.repeat(40),
  CORS_ORIGIN: 'https://app.example.test,https://admin.example.test',
});

test('production environment accepts complete HTTPS deployment configuration', () => {
  assert.doesNotThrow(() => validateProductionEnvironment(validEnvironment()));
});

test('production environment rejects missing secrets and local origins', () => {
  const env = validEnvironment();
  delete env.MONGODB_URI;
  env.CORS_ORIGIN = 'http://localhost:5173';
  assert.throws(() => validateProductionEnvironment(env), /MONGODB_URI is required/);
  assert.throws(() => validateProductionEnvironment(env), /CORS_ORIGIN must contain only HTTPS origins/);
});

test('production environment requires long secrets and HTTPS CORS origins', () => {
  const env = validEnvironment();
  env.JWT_SECRET = 'short';
  assert.throws(() => validateProductionEnvironment(env), /JWT_SECRET must contain at least 32 characters/);
  env.JWT_SECRET = 'a'.repeat(40);
  env.CORS_ORIGIN = 'https://admin.example.test';
  assert.doesNotThrow(() => validateProductionEnvironment(env));
});

test('production validation rejects a missing or incorrect NODE_ENV', () => {
  const env = validEnvironment();
  delete env.NODE_ENV;
  assert.throws(() => validateProductionEnvironment(env), /NODE_ENV must be production/);
  env.NODE_ENV = 'produciton';
  assert.throws(() => validateProductionEnvironment(env), /NODE_ENV must be production/);
});
