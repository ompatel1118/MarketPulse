const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { readSessionCookie } = require('../utils/authSession');

const configureSocketAuthentication = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || readSessionCookie(socket.request);
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('+tokenVersion');
      if (!user || !user.isActive || (decoded.tokenVersion || 0) !== user.tokenVersion) {
        return next(new Error('Authentication required'));
      }
      socket.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Authentication required'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(socket.userId);
  });
};

module.exports = configureSocketAuthentication;
