require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { setNotificationSocket, startTaskDueCheck } = require('./services/notificationService');
const configureSocketAuthentication = require('./services/socketServer');

const PORT = process.env.PORT || 5000;
const validateProductionEnvironment = require('./config/validateProductionEnvironment');

const startServer = async () => {
  if (process.env.NODE_ENV === 'production') validateProductionEnvironment();
  console.log('Connecting to MongoDB');
  const connectionTimeout = setTimeout(() => {
    console.error('MongoDB connection timed out; the server was not started.');
    process.exit(1);
  }, 15000);
  try {
    await app.connectToDatabase();
  } finally {
    clearTimeout(connectionTimeout);
  }

  const httpServer = http.createServer(app);
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const io = new Server(httpServer, { cors: { origin: allowedOrigins, credentials: true } });
  configureSocketAuthentication(io);

  setNotificationSocket(io);
  startTaskDueCheck();

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  const message = String(error.message || '').replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '<MongoDB URI redacted>');
  console.error(`Server startup failed (${error.name || 'Error'}): ${message}`);
  process.exitCode = 1;
});
