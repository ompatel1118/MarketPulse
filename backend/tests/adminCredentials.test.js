const test = require('node:test');
const assert = require('node:assert/strict');
const { validateAdminCredentials } = require('../utils/seedAdmin');

test('admin bootstrap rejects missing, short, and template-placeholder passwords', () => {
  assert.throws(() => validateAdminCredentials('admin@example.test', ''), /must be set/);
  assert.throws(() => validateAdminCredentials('admin@example.test', 'short'), /at least 12 characters/);
  assert.throws(() => validateAdminCredentials('admin@example.test', 'change_this_password'), /template placeholder/);
});

test('admin bootstrap accepts a unique-length credential', () => {
  assert.doesNotThrow(() => validateAdminCredentials('admin@example.test', 'unique-admin-passphrase'));
});
