const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const errorHandler = require('./middleware/errorHandler');
const databaseAvailability = require('./middleware/databaseAvailability');
const authRoutes = require('./routes/authRoutes');
const companyRoutes = require('./routes/companyRoutes');
const contactRoutes = require('./routes/contactRoutes');
const leadRoutes = require('./routes/leadRoutes');
const activityRoutes = require('./routes/activityRoutes');
const campaignRoutes = require('./routes/campaignRoutes');
const taskRoutes = require('./routes/taskRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const userRoutes = require('./routes/userRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const cronRoutes = require('./routes/cronRoutes');
const getTrustedProxyAddresses = require('./config/trustedProxyConfig');
const validateProductionEnvironment = require('./config/validateProductionEnvironment');

const app = express();
let productionEnvironmentValidated = false;
app.set('trust proxy', process.env.VERCEL === '1' ? 1 : getTrustedProxyAddresses());
const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = Array.from(new Set([
  ...configuredOrigins,
  'https://market-pulse-mhyd.vercel.app',
  'https://market-pulse-mhyd-d40qp3yrm-nova-581f1.vercel.app'
]));

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json({
  limit: '1mb',
  verify(req, res, buffer) {
    if (req.method === 'POST' && req.path === '/api/activities' && buffer.length > 16 * 1024) {
      const error = new Error('Activity request body is too large');
      error.status = 413;
      error.type = 'entity.too.large';
      throw error;
    }
  }
}));
app.use((req, res, next) => {
  const unsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  const origin = req.get('origin');
  if (unsafeMethod && origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ status: 'error', message: 'Request origin is not allowed' });
  }
  next();
});

// Vercel Functions may start without a warm MongoDB connection. Reuse the
// process-level Mongoose connection when warm, and connect before each cold
// invocation reaches health checks or database-backed routes.
app.use(async (req, res, next) => {
  try {
    if (process.env.VERCEL === '1') {
      if (process.env.NODE_ENV === 'production' && !productionEnvironmentValidated) {
        validateProductionEnvironment();
        productionEnvironmentValidated = true;
      }
      await app.connectToDatabase();
    }
    next();
  } catch (error) {
    next(error);
  }
});

app.get('/api/health', (req, res) => {
  const databaseStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const database = databaseStates[mongoose.connection.readyState] || 'unknown';
  res.status(database === 'connected' ? 200 : 503).json({
    status: database === 'connected' ? 'ok' : 'degraded',
    message: 'MarketPulse API running',
    database
  });
});

app.use('/api', databaseAvailability);
app.use('/api/cron', cronRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

app.use(errorHandler);

app.connectToDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MongoDB configuration is missing. Set MONGODB_URI in backend/.env.');
  if (mongoose.connection.readyState === 1) return;
  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return;
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    ...(process.env.VERCEL === '1' ? { maxPoolSize: 10 } : {})
  });
  console.log('MongoDB connected');
};

module.exports = app;
