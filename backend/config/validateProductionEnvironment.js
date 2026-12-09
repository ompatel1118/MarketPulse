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
  for (const name of ['MONGODB_URI', 'JWT_SECRET', 'ACTIVITY_INGESTION_KEY', 'CORS_ORIGIN', 'FRONTEND_URL', 'EMAIL_API_KEY', 'EMAIL_FROM']) {
    if (!env[name]?.trim()) errors.push(`${name} is required`);
  }

  if (env.MONGODB_URI && !/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI)) errors.push('MONGODB_URI must use mongodb:// or mongodb+srv://');
  for (const name of ['JWT_SECRET', 'ACTIVITY_INGESTION_KEY']) {
    if (env[name] && env[name].trim().length < 32) errors.push(`${name} must contain at least 32 characters`);
  }

  let frontendOrigin;
  if (env.FRONTEND_URL) {
    try {
      const frontendUrl = new URL(env.FRONTEND_URL);
      if (frontendUrl.protocol !== 'https:' || frontendUrl.username || frontendUrl.password || frontendUrl.pathname !== '/' || frontendUrl.search || frontendUrl.hash) {
        errors.push('FRONTEND_URL must be an HTTPS origin without credentials, path, query, or fragment');
      } else frontendOrigin = frontendUrl.origin;
    } catch {
      errors.push('FRONTEND_URL must be a valid HTTPS origin');
    }
  }

  const origins = env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean) || [];
  if (origins.some((origin) => !isHttpsUrl(origin) || new URL(origin).origin !== origin)) errors.push('CORS_ORIGIN must contain only HTTPS origins');
  if (frontendOrigin && !origins.includes(frontendOrigin)) errors.push('CORS_ORIGIN must include the FRONTEND_URL origin');

  if (env.EMAIL_API_URL && !isHttpsUrl(env.EMAIL_API_URL)) errors.push('EMAIL_API_URL must be HTTPS');
  if (errors.length) throw new Error(`Invalid production environment: ${errors.join('; ')}`);
};

module.exports = validateProductionEnvironment;
