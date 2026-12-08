require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { setNotificationSocket, startTaskDueCheck } = require('./services/notificationService');
const configureSocketAuthentication = require('./services/socketServer');

const PORT = process.env.PORT || 5000;
const validateProductionEnvironment = require('./config/validateProductionEnvironment');

const connectDatabaseWithRetry = async () => {
  let delayMs = 2000;
  while (true) {
    try {
      await connectDB();
      return;
    } catch (error) {
      if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
        console.error('MongoDB configuration is missing; database-dependent API calls will return 503.');
        return;
      }
      console.error(`MongoDB connection attempt failed (${error.name || 'Error'}); retrying in ${delayMs / 1000}s`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      delayMs = Math.min(delayMs * 2, 30000);
    }
  }
};

const startServer = async () => {
  if (process.env.NODE_ENV === 'production') validateProductionEnvironment();
  void connectDatabaseWithRetry();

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

startServer();
