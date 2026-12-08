const getDemoSeedPassword = (env = process.env) => {
  if (env.NODE_ENV?.trim().toLowerCase() === 'production') throw new Error('Demo seeding is disabled in production');
  return env.DEMO_PASSWORD || 'DemoPassword123!';
};

module.exports = { getDemoSeedPassword };
