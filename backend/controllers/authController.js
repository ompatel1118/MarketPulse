const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const httpError = require('../utils/httpError');
const { clearSessionCookie, setSessionCookie } = require('../utils/authSession');
const { sendPasswordResetEmail } = require('../services/emailService');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const resetWindowMs = 15 * 60 * 1000;
const resetRequestLimit = 5;
const resetRequests = new Map();

const userResponse = (user) => {
  const response = user.toObject();
  for (const field of ['password', 'tokenVersion', 'passwordResetTokenHash', 'passwordResetExpires']) delete response[field];
  return response;
};

const validateEmail = (email) => {
  if (typeof email !== 'string' || !emailPattern.test(email.trim())) throw httpError(400, 'Please provide a valid email address');
};

const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw httpError(400, 'Password must be between 8 and 128 characters');
  }
};

const issueSession = (res, user, remember = false) => {
  const token = generateToken(user._id, user.tokenVersion || 0, remember);
  setSessionCookie(res, token, remember);
  return token;
};

const register = async (req, res, next) => {
  try {
    const firstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
    const lastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';
    if (!req.body.name && (!firstName || !lastName)) throw httpError(400, 'First and last name are required');
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : [firstName, lastName].filter(Boolean).join(' ');
    const company = typeof req.body.company === 'string' ? req.body.company.trim() : '';
    const { email, password } = req.body;
    if (!name || name.length > 120) throw httpError(400, 'First and last name are required');
    if (company.length > 160) throw httpError(400, 'Company must be 160 characters or fewer');
    validateEmail(email);
    validatePassword(password);

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) throw httpError(409, 'Email is already registered');
    const user = await User.create({
      name,
      company: company || undefined,
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: 'sales_rep'
    });
    const token = issueSession(res, user, true);
    res.status(201).json({ token, user: userResponse(user) });
  } catch (error) {
    if (error.code === 11000) error.statusCode = 409, error.message = 'Email is already registered';
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    validateEmail(email);
    if (typeof password !== 'string' || !password) throw httpError(400, 'Password is required');
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password +tokenVersion');
    if (!user || !(await bcrypt.compare(password, user.password))) throw httpError(401, 'Invalid email or password');
    if (!user.isActive) throw httpError(401, 'Account is inactive');
    const token = issueSession(res, user, req.body.remember === true);
    res.status(200).json({ token, user: userResponse(user) });
  } catch (error) { next(error); }
};

const logout = async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    clearSessionCookie(res);
    res.status(200).json({ message: 'Signed out successfully' });
  } catch (error) { next(error); }
};

const getMe = async (req, res) => res.status(200).json({ user: userResponse(req.user) });

const updateProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 120) throw httpError(400, 'Name must be between 1 and 120 characters');
      updates.name = req.body.name.trim();
    }
    if (req.body.company !== undefined) {
      if (typeof req.body.company !== 'string' || req.body.company.trim().length > 160) throw httpError(400, 'Company must be 160 characters or fewer');
      updates.company = req.body.company.trim();
    }
    if (!Object.keys(updates).length) throw httpError(400, 'Provide a profile field to update');
    const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: 'after', runValidators: true });
    res.status(200).json({ user: userResponse(user) });
  } catch (error) { next(error); }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || !currentPassword) throw httpError(400, 'Current password is required');
    validatePassword(newPassword);
    if (currentPassword === newPassword) throw httpError(400, 'New password must differ from the current password');
    const user = await User.findById(req.user._id).select('+password +tokenVersion');
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) throw httpError(401, 'Current password is incorrect');
    user.password = await bcrypt.hash(newPassword, 12);
    user.tokenVersion += 1;
    await user.save();
    issueSession(res, user);
    res.status(200).json({ message: 'Password changed successfully', user: userResponse(user) });
  } catch (error) { next(error); }
};

const forgotPassword = async (req, res, next) => {
  try {
    validateEmail(req.body.email);
    const now = Date.now();
    for (const [key, times] of resetRequests.entries()) {
      const fresh = times.filter((time) => now - time < resetWindowMs);
      if (fresh.length) resetRequests.set(key, fresh);
      else resetRequests.delete(key);
    }
    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const attempts = resetRequests.get(clientKey) || [];
    if (attempts.length >= resetRequestLimit) throw httpError(429, 'Please wait before requesting another password reset');
    attempts.push(now);
    resetRequests.set(clientKey, attempts);

    const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).select('+passwordResetTokenHash +passwordResetExpires');
    let developmentResetUrl;
    if (user && user.isActive) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
      user.passwordResetExpires = new Date(now + 60 * 60 * 1000);
      await user.save();
      const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
      const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
      const delivery = await sendPasswordResetEmail({ email: user.email, resetUrl });
      if (process.env.NODE_ENV !== 'production') developmentResetUrl = resetUrl;
      if (!delivery.sent && process.env.NODE_ENV === 'production') {
        console.warn(`Password reset email not sent (${delivery.reason || 'provider_error'}); provider configuration is required.`);
      }
    }
    res.status(200).json({
      message: 'If an active account matches that email, password reset instructions will be sent.',
      ...(developmentResetUrl ? { developmentResetUrl } : {})
    });
  } catch (error) { next(error); }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || token.length !== 64) throw httpError(400, 'Password reset link is invalid or expired');
    validatePassword(password);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpires: { $gt: new Date() }, isActive: true }).select('+passwordResetTokenHash +passwordResetExpires +tokenVersion');
    if (!user) throw httpError(400, 'Password reset link is invalid or expired');
    user.password = await bcrypt.hash(password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.tokenVersion += 1;
    await user.save();
    res.status(200).json({ message: 'Password has been reset. Sign in with your new password.' });
  } catch (error) { next(error); }
};

module.exports = { register, login, logout, getMe, updateProfile, changePassword, forgotPassword, resetPassword, userResponse };
