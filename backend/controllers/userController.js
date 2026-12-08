const bcrypt = require('bcryptjs');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { disconnectUserSockets } = require('../services/socketServer');

const roles = ['admin', 'sales_manager', 'sales_rep', 'marketing_manager'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.role) {
      if (!roles.includes(req.query.role)) throw httpError(400, 'Invalid role');
      filter.role = req.query.role;
    }
    const [data, total] = await Promise.all([
      User.find(filter).select('-password').skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getAssignableUsers = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.user.role === 'sales_rep') filter._id = req.user._id;
    const data = await User.find(filter).select('name email role').sort({ name: 1 });
    res.status(200).json({ data });
  } catch (error) { next(error); }
};

const getMySettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({ data: { name: user.name, email: user.email, company: user.company || '', preferences: user.preferences } });
  } catch (error) { next(error); }
};

const updateMySettings = async (req, res, next) => {
  try {
    const allowed = ['emailNotifications', 'inAppNotifications', 'timezone'];
    const preferences = req.body.preferences;
    if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) throw httpError(400, 'Preferences are required');
    const unsupported = Object.keys(preferences).find((key) => !allowed.includes(key));
    if (unsupported) throw httpError(400, `Unsupported preference: ${unsupported}`);
    const updates = {};
    for (const field of ['emailNotifications', 'inAppNotifications']) {
      if (preferences[field] !== undefined) {
        if (typeof preferences[field] !== 'boolean') throw httpError(400, `${field} must be true or false`);
        updates[`preferences.${field}`] = preferences[field];
      }
    }
    if (preferences.timezone !== undefined) {
      if (typeof preferences.timezone !== 'string' || preferences.timezone.length > 64) throw httpError(400, 'Invalid timezone');
      try { new Intl.DateTimeFormat('en-US', { timeZone: preferences.timezone }); } catch { throw httpError(400, 'Invalid timezone'); }
      updates['preferences.timezone'] = preferences.timezone;
    }
    if (!Object.keys(updates).length) throw httpError(400, 'Provide at least one setting to update');
    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { returnDocument: 'after', runValidators: true });
    res.status(200).json({ data: { name: user.name, email: user.email, company: user.company || '', preferences: user.preferences } });
  } catch (error) { next(error); }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !emailPattern.test(email.trim()) || !password) throw httpError(400, 'Valid name, email, and password are required');
    if (!roles.includes(role)) throw httpError(400, 'Invalid role');
    if (password.length < 8 || password.length > 128) throw httpError(400, 'Password must be between 8 and 128 characters');
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) throw httpError(409, 'Email is already registered');
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 12),
      role,
      isActive: req.body.isActive !== undefined ? req.body.isActive === true : true
    });
    const userData = user.toObject();
    delete userData.password;
    res.status(201).json({ data: userData });
  } catch (error) { next(error); }
};

const updateUser = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'user id');
    if (req.body.role !== undefined && !roles.includes(req.body.role)) throw httpError(400, 'Invalid role');
    const updates = {};
    if (req.body.role !== undefined) updates.role = req.body.role;
    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== 'boolean') throw httpError(400, 'isActive must be true or false');
      if (String(req.params.id) === String(req.user._id) && !req.body.isActive) throw httpError(400, 'You cannot deactivate your own account');
      updates.isActive = req.body.isActive;
    }
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 120) throw httpError(400, 'Name must be between 1 and 120 characters');
      updates.name = req.body.name.trim();
    }
    if (String(req.params.id) === String(req.user._id) && req.body.role !== undefined && req.body.role !== 'admin') throw httpError(400, 'You cannot change your own admin role');
    const updateOps = { $set: updates };
    if (updates.role !== undefined || updates.isActive === false) {
      updateOps.$inc = { tokenVersion: 1 };
    }
    const user = await User.findByIdAndUpdate(req.params.id, updateOps, { returnDocument: 'after', runValidators: true }).select('-password');
    if (!user) throw httpError(404, 'User not found');
    if (updateOps.$inc?.tokenVersion) disconnectUserSockets(user._id);
    res.status(200).json({ data: user });
  } catch (error) { next(error); }
};

module.exports = { getUsers, getAssignableUsers, getMySettings, updateMySettings, createUser, updateUser };
