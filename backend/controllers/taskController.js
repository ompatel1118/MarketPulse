const Task = require('../models/Task');
const User = require('../models/User');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const validateTask = (body, isUpdate = false) => {
  if (!isUpdate && (!body.title || !body.assignedTo || !body.dueDate)) throw httpError(400, 'title, assignedTo, and dueDate are required');
  if (body.status !== undefined && !['Pending', 'In Progress', 'Completed', 'Overdue'].includes(body.status)) throw httpError(400, 'Invalid task status');
};

const applyOverdueStatus = async (tasks) => {
  const now = new Date();
  for (const task of tasks) {
    if (task.status !== 'Completed' && task.dueDate < now && task.status !== 'Overdue') task.status = 'Overdue';
  }
};

const createTask = async (req, res, next) => {
  try {
    validateTask(req.body);
    validateObjectId(req.body.assignedTo, 'assignedTo');
    if (!(await User.findById(req.body.assignedTo))) throw httpError(404, 'Assigned user not found');
    if (req.body.companyId) {
      validateObjectId(req.body.companyId, 'companyId');
      if (!(await Company.findById(req.body.companyId))) throw httpError(404, 'Company not found');
    }
    if (req.body.leadId) {
      validateObjectId(req.body.leadId, 'leadId');
      if (!(await Lead.findById(req.body.leadId))) throw httpError(404, 'Lead not found');
    }
    const task = await Task.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ data: task });
  } catch (error) { next(error); }
};

const getTasks = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.user.role === 'sales_rep') filter.assignedTo = req.user._id;
    if (req.query.assignedTo) {
      validateObjectId(req.query.assignedTo, 'assignedTo');
      if (req.user.role === 'sales_rep' && String(req.query.assignedTo) !== String(req.user._id)) throw httpError(403, 'Forbidden');
      filter.assignedTo = req.query.assignedTo;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.pending === 'true') filter.status = { $ne: 'Completed' };
    if (req.query.overdue === 'true') filter.status = { $ne: 'Completed', dueDate: { $lt: new Date() } };
    const [data, total] = await Promise.all([
      Task.find(filter).populate('assignedTo', 'name email').populate('companyId', 'name').skip(skip).limit(limit),
      Task.countDocuments(filter)
    ]);
    await applyOverdueStatus(data);
    for (const task of data) await task.save();
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getTaskById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'task id');
    const task = await Task.findById(req.params.id).populate('assignedTo', 'name email');
    if (!task) throw httpError(404, 'Task not found');
    if (req.user.role === 'sales_rep' && String(task.assignedTo._id) !== String(req.user._id)) throw httpError(403, 'Forbidden');
    if (task.status !== 'Completed' && task.dueDate < new Date()) {
      task.status = 'Overdue';
      await task.save();
    }
    res.status(200).json({ data: task });
  } catch (error) { next(error); }
};

const updateTask = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'task id');
    validateTask(req.body, true);
    const task = await Task.findById(req.params.id);
    if (!task) throw httpError(404, 'Task not found');
    if (req.user.role === 'sales_rep' && String(task.assignedTo) !== String(req.user._id)) throw httpError(403, 'Forbidden');
    if (req.body.assignedTo) {
      validateObjectId(req.body.assignedTo, 'assignedTo');
      if (!(await User.findById(req.body.assignedTo))) throw httpError(404, 'Assigned user not found');
      if (req.user.role === 'sales_rep' && String(req.body.assignedTo) !== String(task.assignedTo)) {
        throw httpError(403, 'Sales reps cannot reassign tasks');
      }
    }
    if (req.body.status === 'Completed') task.completedAt = new Date();
    if (req.body.status && req.body.status !== 'Completed') task.completedAt = undefined;
    Object.assign(task, req.body);
    await task.save();
    res.status(200).json({ data: task });
  } catch (error) { next(error); }
};

const completeTask = async (req, res, next) => {
  req.body = { status: 'Completed' };
  return updateTask(req, res, next);
};

const deleteTask = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'task id');
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) throw httpError(404, 'Task not found');
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) { next(error); }
};

module.exports = { createTask, getTasks, getTaskById, updateTask, completeTask, deleteTask };
