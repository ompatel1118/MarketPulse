const Lead = require('../models/Lead');
const Company = require('../models/Company');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');

const leadStatuses = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'];
const sources = ['Manual', 'Website', 'Campaign'];

const validateLead = (body, isUpdate = false) => {
  if (!isUpdate && (!body.title || !body.companyId)) throw httpError(400, 'title and companyId are required');
  if (body.status !== undefined && !leadStatuses.includes(body.status)) throw httpError(400, 'Invalid lead status');
  if (body.source !== undefined && !sources.includes(body.source)) throw httpError(400, 'Invalid lead source');
  if (body.estimatedValue !== undefined && Number(body.estimatedValue) < 0) throw httpError(400, 'estimatedValue must be at least 0');
};

const createLead = async (req, res, next) => {
  try {
    validateLead(req.body);
    validateObjectId(req.body.companyId, 'companyId');
    if (!(await Company.findById(req.body.companyId))) throw httpError(404, 'Company not found');
    if (req.body.assignedTo) {
      validateObjectId(req.body.assignedTo, 'assignedTo');
      if (!(await User.findById(req.body.assignedTo))) throw httpError(404, 'Assigned user not found');
      if (req.user.role === 'sales_rep' && String(req.body.assignedTo) !== String(req.user._id)) {
        throw httpError(403, 'Sales reps can assign leads only to themselves');
      }
    }
    if (req.body.contactId) {
      validateObjectId(req.body.contactId, 'contactId');
    }
    const lead = await Lead.create({
      ...req.body,
      createdBy: req.user._id,
      convertedAt: req.body.status === 'Converted' ? new Date() : undefined
    });
    if (lead.assignedTo) {
      await createNotification({
        userId: lead.assignedTo,
        type: 'lead_assigned',
        message: `Lead assigned: ${lead.title}`,
        link: `/leads/${lead._id}`,
        relatedLead: lead._id,
        relatedCompany: lead.companyId
      });
    }
    res.status(201).json({ data: lead });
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
    if (req.query.assignedTo) {
      validateObjectId(req.query.assignedTo, 'assignedTo');
      filter.assignedTo = req.query.assignedTo;
    }
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      filter.companyId = req.query.companyId;
    }
    if (req.user.role === 'sales_rep') filter.assignedTo = req.user._id;
    const [data, total] = await Promise.all([
      Lead.find(filter).populate('companyId', 'name').populate('assignedTo', 'name email').populate('contactId', 'firstName lastName').skip(skip).limit(limit),
      Lead.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getLeadById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    const lead = await Lead.findById(req.params.id).populate('companyId', 'name').populate('assignedTo', 'name email');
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
    if (req.user.role === 'sales_rep') {
      if (!lead.assignedTo || String(lead.assignedTo) !== String(req.user._id)) throw httpError(403, 'Forbidden');
      if (req.body.assignedTo && String(req.body.assignedTo) !== String(lead.assignedTo)) throw httpError(403, 'Sales reps cannot assign leads');
    }
    if (req.body.companyId) {
      validateObjectId(req.body.companyId, 'companyId');
      if (!(await Company.findById(req.body.companyId))) throw httpError(404, 'Company not found');
    }
    if (req.body.assignedTo) {
      validateObjectId(req.body.assignedTo, 'assignedTo');
      if (!(await User.findById(req.body.assignedTo))) throw httpError(404, 'Assigned user not found');
    }
    const previousStatus = lead.status;
    const previousAssignee = lead.assignedTo ? String(lead.assignedTo) : null;
    Object.assign(lead, req.body);
    if (lead.status === 'Converted' && previousStatus !== 'Converted') lead.convertedAt = new Date();
    if (lead.status !== 'Converted') lead.convertedAt = undefined;
    await lead.save();
    if (req.body.assignedTo && String(req.body.assignedTo) !== previousAssignee) {
      await createNotification({ userId: lead.assignedTo, type: 'lead_assigned', message: `Lead assigned: ${lead.title}`, link: `/leads/${lead._id}`, relatedLead: lead._id, relatedCompany: lead.companyId });
    }
    if (req.body.status && req.body.status !== previousStatus) {
      if (lead.assignedTo) await createNotification({ userId: lead.assignedTo, type: 'lead_status_changed', message: `Lead ${lead.title} changed to ${lead.status}`, link: `/leads/${lead._id}`, relatedLead: lead._id, relatedCompany: lead.companyId });
    }
    res.status(200).json({ data: lead });
  } catch (error) { next(error); }
};

const deleteLead = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) throw httpError(404, 'Lead not found');
    res.status(200).json({ message: 'Lead deleted successfully' });
  } catch (error) { next(error); }
};

const addLeadNote = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'lead id');
    if (!req.body.text || !req.body.text.trim()) throw httpError(400, 'Note text is required');
    const lead = await Lead.findById(req.params.id);
    if (!lead) throw httpError(404, 'Lead not found');
    if (req.user.role === 'sales_rep' && (!lead.assignedTo || String(lead.assignedTo) !== String(req.user._id))) throw httpError(403, 'Forbidden');
    lead.notes.push({ text: req.body.text.trim(), createdBy: req.user._id, createdAt: new Date() });
    await lead.save();
    res.status(201).json({ data: lead });
  } catch (error) { next(error); }
};

const updateLeadStatus = async (req, res, next) => {
  req.body = { status: req.body.status };
  return updateLead(req, res, next);
};

module.exports = { createLead, getLeads, getLeadById, updateLead, deleteLead, addLeadNote, updateLeadStatus };
