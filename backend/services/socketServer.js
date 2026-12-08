const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { readSessionCookie } = require('../utils/authSession');

let socketServer;
const MAX_TIMER_DELAY = 2_147_000_000;

const configureSocketAuthentication = (io) => {
  socketServer = io;
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || readSessionCookie(socket.request);
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!Number.isFinite(decoded.exp)) return next(new Error('Authentication required'));
      const user = await User.findById(decoded.id).select('+tokenVersion');
      if (!user || !user.isActive || (decoded.tokenVersion || 0) !== user.tokenVersion) {
        return next(new Error('Authentication required'));
      }
      socket.userId = String(user._id);
      socket.sessionExpiresAt = decoded.exp * 1000;
      return next();
    } catch {
      return next(new Error('Authentication required'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(socket.userId);
    let expiryTimer;
    const disconnectAtExpiry = () => {
      const remaining = socket.sessionExpiresAt - Date.now();
      if (remaining <= 0) {
        socket.disconnect(true);
        return undefined;
      }
      expiryTimer = setTimeout(disconnectAtExpiry, Math.min(remaining, MAX_TIMER_DELAY));
      expiryTimer.unref?.();
    };
    disconnectAtExpiry();
    socket.once('disconnect', () => clearTimeout(expiryTimer));
  });

  io.once('close', () => { if (socketServer === io) socketServer = null; });
};

const disconnectUserSockets = (userId) => {
  if (!socketServer || !userId) return;
  socketServer.in(String(userId)).disconnectSockets(true);
};

module.exports = configureSocketAuthentication;
module.exports.disconnectUserSockets = disconnectUserSockets;
