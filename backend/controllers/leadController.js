const Lead = require('../models/Lead');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Task = require('../models/Task');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');

const leadStatuses = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'];
const sources = ['Manual', 'Website', 'Campaign'];
const fields = ['title', 'description', 'companyId', 'contactId', 'assignedTo', 'status', 'estimatedValue', 'source', 'followUpDate'];
const managerRoles = ['admin', 'sales_manager', 'marketing_manager'];
const isManager = (user) => managerRoles.includes(user.role);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateLead = (body, partial = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'Lead data is required');
  const unsupported = Object.keys(body).find((field) => !fields.includes(field));
  if (unsupported) throw httpError(400, `Unsupported lead field: ${unsupported}`);
  if ((!partial || body.title !== undefined) && (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 160)) throw httpError(400, 'Lead name must be between 1 and 160 characters');
  if (!partial && !body.companyId) throw httpError(400, 'companyId is required');
  if (body.status !== undefined && !leadStatuses.includes(body.status)) throw httpError(400, 'Invalid lead status');
  if (body.source !== undefined && !sources.includes(body.source)) throw httpError(400, 'Invalid lead source');
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 2000)) throw httpError(400, 'Notes must be 2,000 characters or fewer');
  if (body.estimatedValue !== undefined && (!Number.isFinite(Number(body.estimatedValue)) || Number(body.estimatedValue) < 0)) throw httpError(400, 'Expected value must be a non-negative number');
  if (body.followUpDate !== undefined && body.followUpDate !== null && body.followUpDate !== '' && Number.isNaN(new Date(body.followUpDate).getTime())) throw httpError(400, 'Invalid follow-up date');
};

const validateRelations = async (values, user) => {
  validateObjectId(values.companyId, 'companyId');
  const companyFilter = { _id: values.companyId, isArchived: false };
  if (user.role === 'sales_rep') companyFilter.assignedTo = user._id;
  const company = await Company.findOne(companyFilter);
  if (!company) throw httpError(404, 'Company not found or not accessible');
  if (values.contactId) {
    validateObjectId(values.contactId, 'contactId');
    const contact = await Contact.findById(values.contactId);
    if (!contact || String(contact.companyId) !== String(company._id)) throw httpError(400, 'Contact must belong to the selected company');
  }
  if (values.assignedTo) {
    validateObjectId(values.assignedTo, 'assignedTo');
    const assignee = await User.findOne({ _id: values.assignedTo, isActive: true });
    if (!assignee) throw httpError(404, 'Assigned active user not found');
    if (user.role === 'sales_rep' && String(values.assignedTo) !== String(user._id)) throw httpError(403, 'Sales reps can assign leads only to themselves');
  }
  return company;
};

const leadPopulate = (query) => query
  .populate('companyId', 'name industry location intentScore isArchived')
  .populate('assignedTo', 'name email role')
  .populate('contactId', 'firstName lastName email phone companyId jobTitle designation');

const createLead = async (req, res, next) => {
  try {
    validateLead(req.body);
    const assignedTo = req.user.role === 'sales_rep' ? req.user._id : req.body.assignedTo;
    const company = await validateRelations({ ...req.body, assignedTo }, req.user);
    const values = Object.fromEntries(fields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    values.title = values.title.trim();
    values.companyId = company._id;
    values.assignedTo = assignedTo;
    values.createdBy = req.user._id;
    values.statusHistory = [{ status: values.status || 'New', changedBy: req.user._id }];
    if ((values.status || 'New') === 'Converted') values.convertedAt = new Date();
    const lead = await Lead.create(values);
    if (String(lead.assignedTo) !== String(req.user._id)) {
      await createNotification({ userId: lead.assignedTo, type: 'lead_assigned', message: `Lead assigned: ${lead.title}`, link: `/leads/${lead._id}`, relatedLead: lead._id, relatedCompany: lead.companyId });
    }
    res.status(201).json({ data: await leadPopulate(Lead.findById(lead._id)) });
  } catch (error) { next(error); }
};

const getLeads = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.status) {
      if (!leadStatuses.includes(req.query.status)) throw httpError(400, 'Invalid lead status');
      filter.status = req.query.status;
    }
    if (req.query.source) {
      if (!sources.includes(req.query.source)) throw httpError(400, 'Invalid lead source');
      filter.source = req.query.source;
    }
    if (req.query.assignedTo) {
      validateObjectId(req.query.assignedTo, 'assignedTo');
      filter.assignedTo = req.query.assignedTo;
    }
    if (req.query.intent) {
      const bounds = { low: [0, 39], medium: [40, 69], high: [70, 100] }[req.query.intent];
      if (!bounds) throw httpError(400, 'Invalid intent category');
      const companies = await Company.find({ intentScore: { $gte: bounds[0], $lte: bounds[1] } }).distinct('_id');
      filter.companyId = { ...(filter.companyId ? { $eq: filter.companyId } : {}), $in: companies };
    }
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      filter.companyId = req.query.companyId;
    }
    if (req.user.role === 'sales_rep') filter.assignedTo = req.user._id;
    if (req.query.search) {
      const search = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i');
      const [companyIds, contactIds] = await Promise.all([
        Company.find({ name: search }).distinct('_id'),
        Contact.find({ $or: [{ firstName: search }, { lastName: search }, { email: search }] }).distinct('_id')
      ]);
      filter.$or = [{ title: search }, { description: search }, { companyId: { $in: companyIds } }, { contactId: { $in: contactIds } }];
    }
    const sortBy = ['title', 'status', 'estimatedValue', 'createdAt', 'updatedAt'].includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const summaryScope = req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {};
    const [data, total, summaryTotal, newLeads, qualified, converted, highIntentCompanies] = await Promise.all([
      leadPopulate(Lead.find(filter).sort({ [sortBy]: order, _id: 1 }).skip(skip).limit(limit)),
      Lead.countDocuments(filter),
      Lead.countDocuments(summaryScope),
      Lead.countDocuments({ ...summaryScope, status: 'New' }),
      Lead.countDocuments({ ...summaryScope, status: 'Qualified' }),
      Lead.countDocuments({ ...summaryScope, status: 'Converted' }),
      Company.find({ intentScore: { $gte: 70 } }).distinct('_id')
    ]);
    const highIntent = await Lead.countDocuments({ ...summaryScope, companyId: { $in: highIntentCompanies } });
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit), summary: { total: summaryTotal, newLeads, qualified, converted, highIntent } });
  } catch (error) { next(error); }
};

const getLeadById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    const lead = await leadPopulate(Lead.findById(req.params.id));
    if (!lead) throw httpError(404, 'Lead not found');
    if (req.user.role === 'sales_rep' && (!lead.assignedTo || String(lead.assignedTo._id) !== String(req.user._id))) throw httpError(403, 'Forbidden');
    res.status(200).json({ data: lead });
  } catch (error) { next(error); }
};

const updateLead = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    validateLead(req.body, true);
    const lead = await Lead.findById(req.params.id);
    if (!lead) throw httpError(404, 'Lead not found');
    if (req.user.role === 'sales_rep' && (!lead.assignedTo || String(lead.assignedTo) !== String(req.user._id))) throw httpError(403, 'Forbidden');
    if (req.user.role === 'sales_rep' && req.body.assignedTo !== undefined && String(req.body.assignedTo) !== String(lead.assignedTo)) throw httpError(403, 'Sales reps cannot reassign leads');

    const values = { ...lead.toObject(), ...req.body, companyId: req.body.companyId || lead.companyId, assignedTo: req.body.assignedTo || lead.assignedTo };
    await validateRelations(values, req.user);
    const priorAssignee = lead.assignedTo ? String(lead.assignedTo) : null;
    const priorStatus = lead.status;
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        lead[field] = req.body[field] === '' && ['contactId', 'assignedTo', 'followUpDate'].includes(field) ? undefined : req.body[field];
      }
    }
    lead.title = lead.title.trim();
    if (lead.status === 'Converted' && priorStatus !== 'Converted') lead.convertedAt = new Date();
    if (lead.status !== 'Converted') lead.convertedAt = undefined;
    if (lead.status !== priorStatus) lead.statusHistory.push({ status: lead.status, changedBy: req.user._id });
    await lead.save();
    if (lead.assignedTo && String(lead.assignedTo) !== priorAssignee) {
      await createNotification({ userId: lead.assignedTo, type: 'lead_assigned', message: `Lead assigned: ${lead.title}`, link: `/leads/${lead._id}`, relatedLead: lead._id, relatedCompany: lead.companyId });
    }
    if (lead.status !== priorStatus && lead.assignedTo) {
      await createNotification({ userId: lead.assignedTo, type: 'lead_status_changed', message: `Lead ${lead.title} changed to ${lead.status}`, link: `/leads/${lead._id}`, relatedLead: lead._id, relatedCompany: lead.companyId });
    }
    res.status(200).json({ data: await leadPopulate(Lead.findById(lead._id)) });
  } catch (error) { next(error); }
};

const deleteLead = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    const lead = await Lead.findById(req.params.id);
    if (!lead) throw httpError(404, 'Lead not found');
    if (await Task.exists({ leadId: lead._id })) throw httpError(409, 'Lead cannot be deleted while related tasks exist. Reassign those tasks first.');
    await lead.deleteOne();
    res.status(200).json({ message: 'Lead deleted successfully' });
  } catch (error) { next(error); }
};

const addLeadNote = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    if (typeof req.body.text !== 'string' || !req.body.text.trim() || req.body.text.length > 2000) throw httpError(400, 'Note must be between 1 and 2,000 characters');
    const lead = await Lead.findById(req.params.id);
    if (!lead) throw httpError(404, 'Lead not found');
    if (req.user.role === 'sales_rep' && (!lead.assignedTo || String(lead.assignedTo) !== String(req.user._id))) throw httpError(403, 'Forbidden');
    lead.notes.push({ text: req.body.text.trim(), createdBy: req.user._id });
    await lead.save();
    res.status(201).json({ data: await leadPopulate(Lead.findById(lead._id)) });
  } catch (error) { next(error); }
};

const updateLeadStatus = async (req, res, next) => {
  req.body = { status: req.body.status };
  return updateLead(req, res, next);
};

module.exports = { createLead, getLeads, getLeadById, updateLead, deleteLead, addLeadNote, updateLeadStatus };
