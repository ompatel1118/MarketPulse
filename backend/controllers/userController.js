const bcrypt = require('bcryptjs');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const roles = ['admin', 'sales_manager', 'sales_rep', 'marketing_manager'];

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

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) throw httpError(400, 'name, email, and password are required');
    if (!roles.includes(role)) throw httpError(400, 'Invalid role');
    if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) throw httpError(409, 'Email is already registered');
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 10),
      role,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true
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
    if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;
    if (req.body.name !== undefined) updates.name = req.body.name;
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select('-password');
    if (!user) throw httpError(404, 'User not found');
    res.status(200).json({ data: user });
  } catch (error) { next(error); }
};

module.exports = { getUsers, createUser, updateUser };
