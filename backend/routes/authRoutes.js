const express = require('express');
const {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const createAuthRateLimit = require('../middleware/authRateLimit');
const requireObjectBody = require('../middleware/requireObjectBody');

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
const registerLimit = createAuthRateLimit({ limit: 5, windowMs: 15 * 60 * 1000 });
const loginLimit = createAuthRateLimit({ limit: 10, windowMs: 15 * 60 * 1000 });
const resetRequestLimit = createAuthRateLimit({ limit: 5, windowMs: 15 * 60 * 1000 });
const resetSubmitLimit = createAuthRateLimit({ limit: 10, windowMs: 15 * 60 * 1000 });

router.post('/register', requireObjectBody, registerLimit, register);
router.post('/login', requireObjectBody, loginLimit, login);
router.post('/logout', protect, logout);
router.post('/forgot-password', requireObjectBody, resetRequestLimit, forgotPassword);
router.post('/reset-password', requireObjectBody, resetSubmitLimit, resetPassword);
router.get('/me', protect, getMe);
router.patch('/me', protect, requireObjectBody, updateProfile);
router.put('/change-password', protect, requireObjectBody, changePassword);

module.exports = router;
