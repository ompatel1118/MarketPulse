const mongoose = require('mongoose');
const Company = require('../models/Company');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const CampaignAccount = require('../models/CampaignAccount');
const { classifyIntent } = require('../services/intentScoreService');
const getPagination = require('../utils/pagination');

const sizes = ['Small', 'Medium', 'Large'];
const statuses = ['Active', 'Prospect', 'Inactive', 'Customer'];
const companySizes = ['1-10', '11-50', '51-200', '201-500', '501-1,000', '1,001+'];
const companySizeFacts = {
  '1-10': { employeeCount: 5, size: 'Small' },
  '11-50': { employeeCount: 30, size: 'Small' },
  '51-200': { employeeCount: 120, size: 'Medium' },
  '201-500': { employeeCount: 350, size: 'Medium' },
  '501-1,000': { employeeCount: 750, size: 'Large' },
  '1,001+': { employeeCount: 1200, size: 'Large' }
};

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (value, label) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw createHttpError(400, `Invalid ${label}`);
  }
};

const validateCompanyFields = (body, isUpdate = false) => {
  if (!body || typeof body !== 'object') {
    throw createHttpError(400, 'Request body is required');
  }

  if (!isUpdate && (typeof body.name !== 'string' || !body.name.trim())) {
    throw createHttpError(400, 'Company name is required');
  }

  if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
    throw createHttpError(400, 'Company name is required');
  }

  if (body.size !== undefined && !sizes.includes(body.size)) {
    throw createHttpError(400, 'Invalid company size');
  }
  if (body.companySize !== undefined && !companySizes.includes(body.companySize)) throw createHttpError(400, 'Invalid company size range');

  if (body.status !== undefined && !statuses.includes(body.status)) {
    throw createHttpError(400, 'Invalid company status');
  }

  for (const field of ['employeeCount', 'annualRevenue']) {
    if (body[field] !== undefined) {
      if (body[field] === null || body[field] === '' || Number.isNaN(Number(body[field]))) {
        throw createHttpError(400, `Invalid ${field}`);
      }
      if (Number(body[field]) < 0) {
        throw createHttpError(400, `${field} must be at least 0`);
      }
    }
  }

  if (body.intentScore !== undefined) throw createHttpError(400, 'intentScore is managed by activity ingestion');
};

const validateAssignedTo = async (assignedTo) => {
  if (assignedTo === undefined || assignedTo === null || assignedTo === '') {
    return;
  }

  validateObjectId(assignedTo, 'assignedTo user id');
  const user = await User.findById(assignedTo);
  if (!user) {
    throw createHttpError(404, 'Assigned user not found');
  }
};

const companyInput = (body) => {
  const fields = [
    'name',
    'description',
    'companySize',
    'website',
    'industry',
    'location',
    'employeeCount',
    'annualRevenue',
    'size',
    'status',
    'assignedTo'
  ];

  const input = fields.reduce((result, field) => {
    if (body[field] !== undefined) {
      result[field] = body[field];
    }
    return result;
  }, {});
  if (body.companySize && companySizeFacts[body.companySize]) {
    if (body.employeeCount === undefined) input.employeeCount = companySizeFacts[body.companySize].employeeCount;
    if (body.size === undefined) input.size = companySizeFacts[body.companySize].size;
  }
  return input;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createCompany = async (req, res, next) => {
  try {
    validateCompanyFields(req.body);
    await validateAssignedTo(req.body.assignedTo);

    const company = await Company.create(companyInput(req.body));
    res.status(201).json({ data: company });
  } catch (error) {
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    next(error);
  }
};

const getCompanies = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);

    const filter = { isArchived: false };
    if (req.user.role === 'sales_rep') filter.assignedTo = req.user._id;

    if (req.query.search) {
      const search = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
      filter.$or = [{ name: search }, { industry: search }, { location: search }];
    }

    for (const field of ['industry', 'location']) {
      if (req.query[field]) filter[field] = { $regex: escapeRegex(req.query[field].trim()), $options: 'i' };
    }

    if (req.query.size) {
      if (!sizes.includes(req.query.size)) {
        throw createHttpError(400, 'Invalid company size');
      }
      filter.size = req.query.size;
    }

    if (req.query.status) {
      if (!statuses.includes(req.query.status)) {
        throw createHttpError(400, 'Invalid company status');
      }
      filter.status = req.query.status;
    }

    const sortField = req.query.sortBy || req.query.sort;
    const sortOrder = (req.query.order || 'desc').toLowerCase();

    let sort = {};
    if (sortField) {
      if (!['intentScore', 'annualRevenue', 'name', 'createdAt', 'updatedAt'].includes(sortField)) {
        throw createHttpError(400, 'Unsupported company sort field');
      }
      if (!['asc', 'desc'].includes(sortOrder)) {
        throw createHttpError(400, 'Sort order must be asc or desc');
      }
      sort[sortField] = sortOrder === 'asc' ? 1 : -1;
    }

    const companyScope = req.user.role === 'sales_rep' ? { assignedTo: req.user._id, isArchived: false } : { isArchived: false };
    const [data, total, active, prospects, highIntent] = await Promise.all([
      Company.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Company.countDocuments(filter),
      Company.countDocuments({ ...companyScope, status: 'Active' }),
      Company.countDocuments({ ...companyScope, status: 'Prospect' }),
      Company.countDocuments({ ...companyScope, intentScore: { $gte: 80 } })
    ]);

    res.status(200).json({
      data,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      summary: { total: await Company.countDocuments(companyScope), active, prospects, highIntent }
    });
  } catch (error) {
    next(error);
  }
};

const getCompanyById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'company id');
    const scope = req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {};
    const company = await Company.findOne({ _id: req.params.id, isArchived: false, ...scope });

    if (!company) {
      throw createHttpError(404, 'Company not found');
    }

    const breakdownRows = await Activity.aggregate([
      { $match: { companyId: company._id } },
      { $group: { _id: '$eventType', count: { $sum: 1 }, score: { $sum: '$scoreAwarded' } } }
    ]);
    const scoreBreakdown = breakdownRows.reduce((result, row) => {
      result[row._id] = { count: row.count, score: row.score };
      return result;
    }, {});

    res.status(200).json({
      data: company,
      classification: classifyIntent(company.intentScore),
      scoreBreakdown
    });
  } catch (error) {
    next(error);
  }
};

const updateCompany = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'company id');
    validateCompanyFields(req.body, true);
    await validateAssignedTo(req.body.assignedTo);

    const company = await Company.findOneAndUpdate(
      { _id: req.params.id, isArchived: false },
      companyInput(req.body),
      { returnDocument: 'after', runValidators: true }
    );

    if (!company) {
      throw createHttpError(404, 'Company not found');
    }

    res.status(200).json({ data: company });
  } catch (error) {
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    next(error);
  }
};

const archiveCompany = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'company id');
    const existing = await Company.findOne({ _id: req.params.id, isArchived: false });
    if (!existing) throw createHttpError(404, 'Company not found');
    const [contacts, leads, tasks, campaignAccounts] = await Promise.all([
      Contact.countDocuments({ companyId: existing._id }),
      Lead.countDocuments({ companyId: existing._id }),
      Task.countDocuments({ companyId: existing._id }),
      CampaignAccount.countDocuments({ companyId: existing._id })
    ]);
    const dependentCount = contacts + leads + tasks + campaignAccounts;
    if (dependentCount) {
      throw createHttpError(409, `Company cannot be archived while ${dependentCount} related record(s) exist. Reassign or remove related contacts, leads, tasks, and campaign targets first.`);
    }
    const company = await Company.findOneAndUpdate(
      { _id: req.params.id, isArchived: false },
      { isArchived: true },
      { returnDocument: 'after' }
    );

    if (!company) {
      throw createHttpError(404, 'Company not found');
    }

    res.status(200).json({
      message: 'Company archived successfully',
      data: company
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  archiveCompany
};
