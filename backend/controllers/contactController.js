const Contact = require('../models/Contact');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const fields = ['firstName', 'lastName', 'email', 'phone', 'designation', 'jobTitle', 'companyId', 'location', 'status', 'notes'];
const statuses = ['Active', 'New', 'Inactive'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateContact = (body, partial = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'Contact data is required');
  const unsupported = Object.keys(body).find((key) => !fields.includes(key));
  if (unsupported) throw httpError(400, `Unsupported contact field: ${unsupported}`);
  for (const field of ['firstName', 'lastName']) {
    if ((!partial || body[field] !== undefined) && (typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 80)) throw httpError(400, `${field} must be between 1 and 80 characters`);
  }
  if ((!partial || body.companyId !== undefined) && !body.companyId) throw httpError(400, 'companyId is required');
  if (body.email && (typeof body.email !== 'string' || !emailPattern.test(body.email.trim()))) throw httpError(400, 'Email address is invalid');
  if (body.status !== undefined && !statuses.includes(body.status)) throw httpError(400, 'Invalid contact status');
  for (const field of ['phone', 'designation', 'jobTitle', 'location', 'notes']) {
    if (body[field] !== undefined && typeof body[field] !== 'string') throw httpError(400, `${field} must be text`);
  }
  if ((body.notes || '').length > 1000) throw httpError(400, 'Notes must be 1,000 characters or fewer');
};

const getActiveCompany = async (companyId, user) => {
  validateObjectId(companyId, 'companyId');
  const filter = { _id: companyId, isArchived: false };
  if (user.role === 'sales_rep') filter.assignedTo = user._id;
  const company = await Company.findOne(filter);
  if (!company) throw httpError(404, 'Company not found or not accessible');
  return company;
};

const createContact = async (req, res, next) => {
  try {
    validateContact(req.body);
    const company = await getActiveCompany(req.body.companyId, req.user);
    const contactData = Object.fromEntries(fields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    contactData.companyId = company._id;
    if (contactData.email) contactData.email = contactData.email.trim().toLowerCase();
    contactData.designation = contactData.jobTitle || contactData.designation;
    const contact = await Contact.create(contactData);
    res.status(201).json({ data: await Contact.findById(contact._id).populate('companyId', 'name') });
  } catch (error) { next(error); }
};

const getContacts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.user.role === 'sales_rep') filter.companyId = { $in: await Company.find({ assignedTo: req.user._id, isArchived: false }).distinct('_id') };
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      if (filter.companyId?.$in && !filter.companyId.$in.some((id) => String(id) === String(req.query.companyId))) throw httpError(403, 'Forbidden');
      filter.companyId = req.query.companyId;
    }
    if (req.query.status) {
      if (!statuses.includes(req.query.status)) throw httpError(400, 'Invalid contact status');
      filter.status = req.query.status;
    }
    if (req.query.location) filter.location = { $regex: escapeRegex(req.query.location.trim().slice(0, 100)), $options: 'i' };
    if (req.query.search) {
      const search = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i');
      const companyScope = req.user.role === 'sales_rep' ? { assignedTo: req.user._id, isArchived: false } : { isArchived: false };
      const matchingCompanies = await Company.find({ ...companyScope, name: search }).distinct('_id');
      filter.$or = [{ firstName: search }, { lastName: search }, { email: search }, { jobTitle: search }, { designation: search }, { location: search }, { companyId: { $in: matchingCompanies } }];
    }
    const sortBy = ['firstName', 'lastName', 'location', 'createdAt', 'updatedAt'].includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const companyIds = req.user.role === 'sales_rep'
      ? await Company.find({ assignedTo: req.user._id, isArchived: false }).distinct('_id')
      : await Company.find({ isArchived: false }).distinct('_id');
    const summaryScope = { companyId: { $in: companyIds } };
    const [data, total, summaryTotal, active, newContacts] = await Promise.all([
      Contact.find(filter).populate('companyId', 'name industry location isArchived').sort({ [sortBy]: order, _id: 1 }).skip(skip).limit(limit),
      Contact.countDocuments(filter),
      Contact.countDocuments(summaryScope),
      Contact.countDocuments({ ...summaryScope, status: 'Active' }),
      Contact.countDocuments({ ...summaryScope, status: 'New' })
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit), summary: { total: summaryTotal, active, newContacts, linked: summaryTotal } });
  } catch (error) { next(error); }
};

const getContactById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    const contact = await Contact.findById(req.params.id).populate('companyId', 'name industry location isArchived assignedTo');
    if (!contact) throw httpError(404, 'Contact not found');
    if (req.user.role === 'sales_rep' && (!contact.companyId || String(contact.companyId.assignedTo) !== String(req.user._id))) {
      const company = await Company.findOne({ _id: contact.companyId?._id, assignedTo: req.user._id });
      if (!company) throw httpError(403, 'Forbidden');
    }
    const responseContact = typeof contact.toObject === 'function' ? contact.toObject() : { ...contact };
    if (responseContact.companyId && typeof responseContact.companyId === 'object') {
      responseContact.companyId = typeof responseContact.companyId.toObject === 'function'
        ? responseContact.companyId.toObject()
        : { ...responseContact.companyId };
      delete responseContact.companyId.assignedTo;
    }
    res.status(200).json({ data: responseContact });
  } catch (error) { next(error); }
};

const updateContact = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    validateContact(req.body, true);
    const contact = await Contact.findById(req.params.id);
    if (!contact) throw httpError(404, 'Contact not found');
    if (req.user.role === 'sales_rep') {
      const company = await Company.findOne({ _id: contact.companyId, assignedTo: req.user._id });
      if (!company) throw httpError(403, 'Forbidden');
    }
    const nextCompanyId = req.body.companyId || contact.companyId;
    await getActiveCompany(nextCompanyId, req.user);
    if (String(nextCompanyId) !== String(contact.companyId)) {
      const [leadCount, taskCount] = await Promise.all([
        Lead.countDocuments({ contactId: contact._id }),
        Task.countDocuments({ contactId: contact._id })
      ]);
      if (leadCount || taskCount) throw httpError(409, 'Contact cannot be moved while related leads or tasks exist. Reassign those records first.');
    }
    for (const field of fields) {
      if (req.body[field] !== undefined) contact[field] = req.body[field];
    }
    if (req.body.jobTitle !== undefined) contact.designation = req.body.jobTitle;
    if (req.body.email !== undefined) contact.email = req.body.email.trim().toLowerCase();
    await contact.save();
    res.status(200).json({ data: await Contact.findById(contact._id).populate('companyId', 'name industry location isArchived') });
  } catch (error) { next(error); }
};

const deleteContact = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    const contact = await Contact.findById(req.params.id);
    if (!contact) throw httpError(404, 'Contact not found');
    if (req.user.role === 'sales_rep') {
      const company = await Company.findOne({ _id: contact.companyId, assignedTo: req.user._id });
      if (!company) throw httpError(403, 'Forbidden');
    }
    const [leadCount, taskCount] = await Promise.all([
      Lead.countDocuments({ contactId: contact._id }),
      Task.countDocuments({ contactId: contact._id })
    ]);
    if (leadCount || taskCount) throw httpError(409, 'Contact cannot be deleted while related leads or tasks exist. Reassign those records first.');
    await contact.deleteOne();
    res.status(200).json({ message: 'Contact deleted successfully' });
  } catch (error) { next(error); }
};

module.exports = { createContact, getContacts, getContactById, updateContact, deleteContact };
