const isHttpsUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
};

const validateProductionEnvironment = (env = process.env) => {
  const errors = [];
  if (env.NODE_ENV !== 'production') errors.push('NODE_ENV must be production');
  for (const name of ['MONGODB_URI', 'JWT_SECRET', 'ACTIVITY_INGESTION_KEY', 'CRON_SECRET', 'CORS_ORIGIN']) {
    if (!env[name]?.trim()) errors.push(`${name} is required`);
  }

  if (env.MONGODB_URI && !/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI)) errors.push('MONGODB_URI must use mongodb:// or mongodb+srv://');
  for (const name of ['JWT_SECRET', 'ACTIVITY_INGESTION_KEY', 'CRON_SECRET']) {
    if (env[name] && env[name].trim().length < 32) errors.push(`${name} must contain at least 32 characters`);
  }

  const origins = env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean) || [];
  if (origins.some((origin) => !isHttpsUrl(origin) || new URL(origin).origin !== origin)) errors.push('CORS_ORIGIN must contain only HTTPS origins');
  if (errors.length) throw new Error(`Invalid production environment: ${errors.join('; ')}`);
};

module.exports = validateProductionEnvironment;
