const resolveRuntimeEnvironment = (env = process.env) => {
  const lifecycle = env.npm_lifecycle_event;
  const nodeEnvironment = env.NODE_ENV;

  if (lifecycle === 'start' && nodeEnvironment !== 'production') {
    throw new Error('npm start requires NODE_ENV=production. Use npm run dev for local development.');
  }

  if (lifecycle === 'dev') {
    if (nodeEnvironment && nodeEnvironment !== 'development') {
      throw new Error('npm run dev requires NODE_ENV=development when NODE_ENV is set.');
    }
    return 'development';
  }

  if (!['development', 'production'].includes(nodeEnvironment)) {
    throw new Error('NODE_ENV must be explicitly set to development or production.');
  }

  return nodeEnvironment;
};

module.exports = resolveRuntimeEnvironment;
