if (require.main === module) require('dotenv').config();

const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const app = require('./app');
const notificationService = require('./services/notificationService');
const configureSocketAuthentication = require('./services/socketServer');
const resolveRuntimeEnvironment = require('./config/runtimeEnvironment');
const validateProductionEnvironment = require('./config/validateProductionEnvironment');

const startServer = async () => {
  const nodeEnvironment = resolveRuntimeEnvironment();
  process.env.NODE_ENV = nodeEnvironment;
  if (nodeEnvironment === 'production') validateProductionEnvironment();

  console.log('Connecting to MongoDB');
  let connectionTimeout;
  try {
    await Promise.race([
      app.connectToDatabase(),
      new Promise((_, reject) => {
        connectionTimeout = setTimeout(() => reject(new Error('MongoDB connection timed out; the server was not started.')), 15000);
      })
    ]);
  } finally {
    clearTimeout(connectionTimeout);
  }

  const httpServer = http.createServer(app);
  const port = process.env.PORT || 5000;
  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const allowedOrigins = Array.from(new Set([
    ...configuredOrigins,
    'https://market-pulse-mhyd.vercel.app',
    'https://market-pulse-mhyd-d40qp3yrm-nova-581f1.vercel.app'
  ]));
  const io = new Server(httpServer, { cors: { origin: allowedOrigins, credentials: true } });
  configureSocketAuthentication(io);
  notificationService.setNotificationSocket(io);

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      httpServer.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      httpServer.off('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(port);
  });

  notificationService.startTaskDueCheck();
  console.log(`Server running on port ${httpServer.address().port}`);
  return { httpServer, io };
};

const shutdownServer = async ({ httpServer, io }) => {
  await notificationService.stopTaskDueCheck();
  notificationService.setNotificationSocket(null);

  await new Promise((resolve, reject) => {
    try {
      if (io) io.close(resolve);
      else if (httpServer?.listening) httpServer.close((error) => error ? reject(error) : resolve());
      else resolve();
    } catch (error) {
      reject(error);
    }
  });

  await mongoose.disconnect();
};

const disconnectAfterStartupFailure = async () => {
  let timedOut = false;
  let cleanupTimer;
  await Promise.race([
    mongoose.disconnect(),
    new Promise((resolve) => {
      cleanupTimer = setTimeout(() => {
        timedOut = true;
        resolve();
      }, 2_000);
    })
  ]);
  clearTimeout(cleanupTimer);
  if (timedOut) {
    console.error('Database cleanup timed out after startup failure; exiting without opening a listener.');
    process.exit(1);
  }
};

const installShutdownHandlers = ({ httpServer, io }) => {
  let shutdownPromise;
  const handleSignal = (signal) => {
    if (shutdownPromise) return shutdownPromise;
    console.log(`Received ${signal}; closing MarketPulse gracefully`);
    const deadline = setTimeout(() => {
      console.error('Graceful shutdown exceeded 10 seconds; closing remaining HTTP connections');
      httpServer.closeAllConnections?.();
    }, 10_000);

    shutdownPromise = shutdownServer({ httpServer, io })
      .then(() => console.log('MarketPulse shutdown complete'))
      .catch((error) => {
        console.error(`Graceful shutdown failed (${error.name || 'Error'})`);
        process.exitCode = 1;
      })
      .finally(() => clearTimeout(deadline));
    return shutdownPromise;
  };

  process.once('SIGTERM', () => { handleSignal('SIGTERM'); });
  process.once('SIGINT', () => { handleSignal('SIGINT'); });
};

if (require.main === module) {
  startServer()
    .then(installShutdownHandlers)
    .catch(async (error) => {
      const message = String(error.message || '').replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '<MongoDB URI redacted>');
      console.error(`Server startup failed (${error.name || 'Error'}): ${message}`);
      await disconnectAfterStartupFailure().catch(() => {});
      process.exitCode = 1;
    });
}

module.exports = { startServer, shutdownServer };
