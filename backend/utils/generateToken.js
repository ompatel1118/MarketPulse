const jwt = require('jsonwebtoken');

const generateToken = (userId, tokenVersion = 0, remember = false) => {
  return jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: remember ? '7d' : '12h'
  });
};

module.exports = generateToken;
