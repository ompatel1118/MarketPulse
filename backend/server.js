require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const { readSessionCookie } = require('./utils/authSession');
const app = require('./app');
const connectDB = require('./config/db');
const { setNotificationSocket, startTaskDueCheck } = require('./services/notificationService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  connectDB().catch((error) => {
    console.error(`MongoDB startup warning: ${error.message}`);
  });

  const httpServer = http.createServer(app);
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const io = new Server(httpServer, { cors: { origin: allowedOrigins, credentials: true } });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || readSessionCookie(socket.request);
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('+tokenVersion');
      if (!user || !user.isActive || (decoded.tokenVersion || 0) !== user.tokenVersion) return next(new Error('Authentication required'));
      socket.userId = String(user._id);
      next();
    } catch (error) {
      next(new Error('Authentication required'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(socket.userId);
  });

  setNotificationSocket(io);
  startTaskDueCheck();

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
