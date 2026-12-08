const validateMongoTestConfig = (env = process.env) => {
  const { MONGODB_TEST_URI: uri, MONGODB_TEST_DB: dbName, MONGODB_TEST_ALLOW_DROP: allowDrop } = env;
  if (!uri) throw new Error('MONGODB_TEST_URI must be set to a dedicated disposable Atlas test-user URI');
  if (!/^marketpulse_f11_test_[a-f0-9]{16}$/.test(dbName || '') || dbName.length > 38) {
    throw new Error('MONGODB_TEST_DB must be marketpulse_f11_test_ followed by 16 lowercase hex characters (maximum 38 bytes)');
  }
  if (allowDrop !== '1') throw new Error('MONGODB_TEST_ALLOW_DROP=1 is required because the suite drops only its uniquely named test database');

  let testUrl;
  try { testUrl = new URL(uri); } catch { throw new Error('MONGODB_TEST_URI must be a valid MongoDB URI'); }
  if (!['mongodb:', 'mongodb+srv:'].includes(testUrl.protocol) || !testUrl.hostname || !testUrl.username || !testUrl.password) {
    throw new Error('MONGODB_TEST_URI must be an authenticated mongodb:// or mongodb+srv:// URI');
  }

  const projectUri = env.MONGODB_URI || env.MONGO_URI;
  if (projectUri) {
    try {
      const projectUrl = new URL(projectUri);
      if (testUrl.username === projectUrl.username) throw new Error('MONGODB_TEST_URI must use a separate database user from the project URI');
    } catch (error) {
      if (error.message.includes('MONGODB_TEST_URI')) throw error;
      throw new Error('Configured project MongoDB URI is invalid; refusing to run destructive integration tests');
    }
  }
  return { uri, dbName };
};

module.exports = validateMongoTestConfig;
