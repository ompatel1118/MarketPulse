const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { scores, classifyIntent } = require('../services/intentScoreService');
const { createNotification } = require('../services/notificationService');

const createActivity = async (req, res, next) => {
  try {
    const { companyId, eventType, sessionId, eventKey } = req.body;
    if (!companyId || !eventType || !sessionId) throw httpError(400, 'companyId, eventType, and sessionId are required');
    validateObjectId(companyId, 'companyId');
    if (!Object.prototype.hasOwnProperty.call(scores, eventType)) throw httpError(400, 'Invalid eventType');

    if (eventKey) {
      const existing = await Activity.findOne({ eventKey });
      if (existing) return res.status(200).json({ duplicate: true, data: existing });
    }

    const company = await Company.findById(companyId);
    if (!company) throw httpError(404, 'Company not found');

    const awarded = scores[eventType];
    const activity = await Activity.create({ ...req.body, scoreAwarded: awarded });
    const previousClassification = classifyIntent(company.intentScore);
    company.intentScore = Math.min(company.intentScore + awarded, 100);
    await company.save();
    const newClassification = classifyIntent(company.intentScore);

    if (eventType === 'contact_form_submission' && req.body.createLead !== false) {
      await Lead.create({
        title: `Website enquiry - ${company.name}`,
        companyId: company._id,
        assignedTo: company.assignedTo,
        status: 'New',
        source: 'Website',
        createdBy: company.assignedTo || undefined
      });
    }

    if (previousClassification !== 'High' && newClassification === 'High') {
      const recipients = new Set();
      if (company.assignedTo) recipients.add(String(company.assignedTo));
      const managers = await User.find({ role: { $in: ['admin', 'sales_manager'] }, isActive: true }).select('_id');
      managers.forEach((manager) => recipients.add(String(manager._id)));
      for (const userId of recipients) {
        await createNotification({
          userId,
          type: 'high_intent_company',
          message: `High intent reached: ${company.name}`,
          link: `/companies/${company._id}`,
          relatedCompany: company._id
        });
      }
    }

    res.status(201).json({
      data: activity,
      intentScore: company.intentScore,
      classification: newClassification,
      scoreAwarded: awarded
    });
  } catch (error) { next(error); }
};

const getActivities = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      filter.companyId = req.query.companyId;
    }
    if (req.query.eventType) filter.eventType = req.query.eventType;
    const [data, total] = await Promise.all([
      Activity.find(filter).populate('companyId', 'name').sort({ occurredAt: -1 }).skip(skip).limit(limit),
      Activity.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

module.exports = { createActivity, getActivities };
