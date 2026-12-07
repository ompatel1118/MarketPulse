const Task = require('../models/Task');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');

const statuses = ['Pending', 'In Progress', 'Completed'];
const priorities = ['Low', 'Medium', 'High'];
const managerRoles = ['admin', 'sales_manager', 'marketing_manager'];
const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate', 'assignedTo', 'companyId', 'contactId', 'leadId', 'campaignId'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isManager = (user) => managerRoles.includes(user.role);

const validateTaskFields = (body, partial = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'Task data is required');
  const unknown = Object.keys(body).find((field) => !allowedFields.includes(field));
  if (unknown) throw httpError(400, `Unsupported task field: ${unknown}`);
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 160) throw httpError(400, 'Title must be between 1 and 160 characters');
  }
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 2000)) throw httpError(400, 'Description must be 2,000 characters or fewer');
  if (body.status !== undefined && !statuses.includes(body.status)) throw httpError(400, 'Invalid task status');
  if (body.priority !== undefined && !priorities.includes(body.priority)) throw httpError(400, 'Invalid task priority');
  if (!partial || body.dueDate !== undefined) {
    const due = new Date(body.dueDate);
    if (Number.isNaN(due.getTime())) throw httpError(400, 'A valid due date is required');
  }
};

const validateRelations = async (values, user) => {
  const present = (field) => values[field] !== undefined && values[field] !== null && values[field] !== '';
  for (const field of ['assignedTo', 'companyId', 'contactId', 'leadId', 'campaignId']) {
    if (present(field)) validateObjectId(values[field], field);
  }
  const [assignee, company, contact, lead, campaign] = await Promise.all([
    present('assignedTo') ? User.findOne({ _id: values.assignedTo, isActive: true }) : null,
    present('companyId') ? Company.findOne({ _id: values.companyId, isArchived: false }) : null,
    present('contactId') ? Contact.findById(values.contactId) : null,
    present('leadId') ? Lead.findById(values.leadId) : null,
    present('campaignId') ? Campaign.findOne({ _id: values.campaignId, isArchived: false }) : null
  ]);
  if (present('assignedTo') && !assignee) throw httpError(404, 'Assigned active user not found');
  if (present('companyId') && !company) throw httpError(404, 'Company not found');
  if (present('contactId') && !contact) throw httpError(404, 'Contact not found');
  if (present('leadId') && !lead) throw httpError(404, 'Lead not found');
  if (present('campaignId') && !campaign) throw httpError(404, 'Campaign not found');
  if (user?.role === 'sales_rep') {
    if (company && String(company.assignedTo || '') !== String(user._id)) throw httpError(403, 'Sales reps can only link tasks to their assigned companies');
    if (lead && String(lead.assignedTo || '') !== String(user._id)) throw httpError(403, 'Sales reps can only link tasks to their assigned leads');
  }
  const companyId = present('companyId') ? String(values.companyId) : null;
  if (contact && companyId && String(contact.companyId) !== companyId) throw httpError(400, 'Contact must belong to the selected company');
  if (lead && companyId && String(lead.companyId) !== companyId) throw httpError(400, 'Lead must belong to the selected company');
  if (contact && lead && String(lead.contactId || '') !== String(contact._id)) throw httpError(400, 'Contact must match the selected lead');
  if (campaign && companyId && !(await CampaignAccount.exists({ campaignId: campaign._id, companyId }))) throw httpError(400, 'Company must be associated with the selected campaign');
  if (lead && campaign && lead.source === 'Campaign') {
    const linked = await CampaignAccount.exists({ campaignId: campaign._id, companyId: lead.companyId });
    if (!linked) throw httpError(400, 'Lead company is not associated with the selected campaign');
  }
};

const taskPopulate = (query) => query
  .populate('assignedTo', 'name email role')
  .populate('createdBy', 'name email')
  .populate('companyId', 'name isArchived')
  .populate('contactId', 'firstName lastName email companyId')
  .populate('leadId', 'title status companyId')
  .populate('campaignId', 'name status')
  .populate('history.changedBy', 'name');

const addHistory = (task, userId, action, details = '') => task.history.push({ action, changedBy: userId, details, changedAt: new Date() });

const createTask = async (req, res, next) => {
  try {
    validateTaskFields(req.body);
    const assignedTo = req.user.role === 'sales_rep' ? req.user._id : req.body.assignedTo;
    if (!assignedTo) throw httpError(400, 'assignedTo is required');
    if (req.user.role === 'sales_rep' && req.body.assignedTo && String(req.body.assignedTo) !== String(req.user._id)) throw httpError(403, 'Sales reps can create tasks only for themselves');
    const values = { ...req.body, assignedTo };
    await validateRelations(values, req.user);
    const task = new Task({ ...values, createdBy: req.user._id });
    addHistory(task, req.user._id, 'Task created');
    await task.save();
    if (String(task.assignedTo) !== String(req.user._id)) {
      await createNotification({ userId: task.assignedTo, type: 'task_assigned', message: `Task assigned: ${task.title}`, link: `/tasks/${task._id}`, relatedTask: task._id, relatedCompany: task.companyId });
    }
    res.status(201).json({ data: await taskPopulate(Task.findById(task._id)) });
  } catch (error) { next(error); }
};

const getTasks = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const scopeFilter = req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {};
    const filter = { ...scopeFilter };
    if (req.query.assignedTo) {
      validateObjectId(req.query.assignedTo, 'assignedTo');
      if (req.user.role === 'sales_rep' && String(req.query.assignedTo) !== String(req.user._id)) throw httpError(403, 'Forbidden');
      filter.assignedTo = req.query.assignedTo;
    }
    for (const relField of ['companyId', 'leadId', 'campaignId', 'contactId']) {
      if (req.query[relField]) {
        validateObjectId(req.query[relField], relField);
        filter[relField] = req.query[relField];
      }
    }
    if (req.query.status) {
      if (!statuses.includes(req.query.status)) throw httpError(400, 'Invalid task status');
      filter.status = req.query.status;
    }
    if (req.query.priority) {
      if (!priorities.includes(req.query.priority)) throw httpError(400, 'Invalid task priority');
      filter.priority = req.query.priority;
    }
    if (req.query.overdue === 'true') filter.status = { $ne: 'Completed' }, filter.dueDate = { $lt: new Date() };
    if (req.query.search) {
      const search = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i');
      filter.$or = [{ title: search }, { description: search }];
    }
    const sortBy = ['dueDate', 'priority', 'createdAt', 'updatedAt', 'title'].includes(req.query.sortBy) ? req.query.sortBy : 'dueDate';
    const sortOrder = req.query.order === 'desc' ? -1 : 1;
    const now = new Date();
    const [data, total, totalScoped, pendingCount, progressCount, completedCount, overdueCount] = await Promise.all([
      taskPopulate(Task.find(filter).sort({ [sortBy]: sortOrder, _id: 1 }).skip(skip).limit(limit)),
      Task.countDocuments(filter),
      Task.countDocuments(scopeFilter),
      Task.countDocuments({ ...scopeFilter, status: 'Pending' }),
      Task.countDocuments({ ...scopeFilter, status: 'In Progress' }),
      Task.countDocuments({ ...scopeFilter, status: 'Completed' }),
      Task.countDocuments({ ...scopeFilter, status: { $ne: 'Completed' }, dueDate: { $lt: now } })
    ]);
    res.status(200).json({
      data,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      summary: { total: totalScoped, pending: pendingCount, inProgress: progressCount, completed: completedCount, open: pendingCount + progressCount, overdue: overdueCount },
      now: now.toISOString()
    });
  } catch (error) { next(error); }
};

const getTaskById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'task id');
    const task = await taskPopulate(Task.findById(req.params.id));
    if (!task) throw httpError(404, 'Task not found');
    if (!isManager(req.user) && String(task.assignedTo?._id) !== String(req.user._id)) throw httpError(403, 'Forbidden');
    res.status(200).json({ data: task });
  } catch (error) { next(error); }
};

const updateTask = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'task id');
    validateTaskFields(req.body, true);
    const task = await Task.findById(req.params.id);
    if (!task) throw httpError(404, 'Task not found');
    if (!isManager(req.user) && String(task.assignedTo) !== String(req.user._id)) throw httpError(403, 'Forbidden');
    if (!isManager(req.user) && ['assignedTo', 'companyId', 'contactId', 'leadId', 'campaignId'].some((field) => req.body[field] !== undefined)) throw httpError(403, 'Only managers can change task assignment and relationships');

    const values = { ...task.toObject(), ...req.body };
    await validateRelations(values, req.user);
    const previousAssignee = String(task.assignedTo);
    const previousStatus = task.status;
    const changed = [];
    for (const field of allowedFields) {
      if (req.body[field] === undefined) continue;
      if (field === 'dueDate') {
        const nextDue = new Date(req.body.dueDate);
        const prevTime = task.dueDate ? new Date(task.dueDate).getTime() : NaN;
        if (nextDue.getTime() !== prevTime) {
          task.dueDate = nextDue;
          changed.push('dueDate');
        }
        continue;
      }
      const nextVal = req.body[field] === '' ? undefined : req.body[field];
      if (String(task[field] ?? '') !== String(nextVal ?? '')) {
        task[field] = nextVal;
        changed.push(field);
      }
    }
    if (!changed.length) return res.status(200).json({ data: await taskPopulate(Task.findById(task._id)) });
    if (task.status === 'Completed' && previousStatus !== 'Completed') task.completedAt = new Date();
    else if (task.status !== 'Completed') task.completedAt = undefined;
    addHistory(task, req.user._id, 'Task updated', changed.join(', '));
    await task.save();
    if (String(task.assignedTo) !== previousAssignee) {
      await createNotification({ userId: task.assignedTo, type: 'task_assigned', message: `Task assigned: ${task.title}`, link: `/tasks/${task._id}`, relatedTask: task._id, relatedCompany: task.companyId });
    }
    if (changed.includes('status') && task.status === 'Completed') {
      await createNotification({ userId: task.createdBy || req.user._id, type: 'task_completed', message: `Task completed: ${task.title}`, link: `/tasks/${task._id}`, relatedTask: task._id, relatedCompany: task.companyId });
    }
    res.status(200).json({ data: await taskPopulate(Task.findById(task._id)) });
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
