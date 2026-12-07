const crypto = require('crypto');
const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { scores, classifyIntent } = require('../services/intentScoreService');
const { createNotification } = require('../services/notificationService');

const verifyIngestionKey = (req) => {
  const configured = process.env.ACTIVITY_INGESTION_KEY;
  if (!configured) throw httpError(503, 'Activity ingestion is not configured');
  const supplied = req.get('x-activity-key') || '';
  const expectedBytes = Buffer.from(configured);
  const suppliedBytes = Buffer.from(supplied);
  if (expectedBytes.length !== suppliedBytes.length || !crypto.timingSafeEqual(expectedBytes, suppliedBytes)) throw httpError(401, 'Activity ingestion is not authorized');
};

const createActivity = async (req, res, next) => {
  try {
    verifyIngestionKey(req);
    const { companyId, eventType, sessionId, eventKey, visitorId, page, occurredAt } = req.body;
    if (!companyId || !eventType || !sessionId || !eventKey) throw httpError(400, 'companyId, eventType, sessionId, and eventKey are required');
    if (typeof eventKey !== 'string' || eventKey.trim().length < 8 || eventKey.length > 160) throw httpError(400, 'eventKey must be between 8 and 160 characters');
    validateObjectId(companyId, 'companyId');
    if (!Object.prototype.hasOwnProperty.call(scores, eventType)) throw httpError(400, 'Invalid eventType');
    if (typeof sessionId !== 'string' || sessionId.length > 160) throw httpError(400, 'Invalid sessionId');
    if (visitorId !== undefined && (typeof visitorId !== 'string' || visitorId.length > 160)) throw httpError(400, 'Invalid visitorId');
    if (eventType === 'repeated_visit' && !visitorId) throw httpError(400, 'visitorId is required for repeat-visit scoring');
    if (page !== undefined && (typeof page !== 'string' || page.length > 500)) throw httpError(400, 'Invalid page');
    const eventDate = occurredAt === undefined ? new Date() : new Date(occurredAt);
    if (Number.isNaN(eventDate.getTime()) || eventDate.getTime() > Date.now() + 5 * 60 * 1000) throw httpError(400, 'Invalid occurredAt timestamp');

    const company = await Company.findOne({ _id: companyId, isArchived: false });
    if (!company) throw httpError(404, 'Company not found');
    const previousClassification = classifyIntent(company.intentScore);
    const scoringKey = eventType === 'repeated_visit'
      ? `${companyId}:${visitorId}:repeat:${eventDate.toISOString().slice(0, 10)}`
      : undefined;
    let activity;
    try {
      activity = await Activity.create({ companyId, eventType, sessionId, eventKey: eventKey.trim(), visitorId, page, occurredAt: eventDate, scoreAwarded: scores[eventType], scoringKey });
    } catch (error) {
      if (error.code === 11000) {
        const existing = await Activity.findOne({ $or: [{ eventKey: eventKey.trim() }, ...(scoringKey ? [{ scoringKey }] : [])] });
        return res.status(200).json({ duplicate: true, data: existing });
      }
      throw error;
    }

    let updatedCompany;
    try {
      updatedCompany = await Company.findByIdAndUpdate(companyId, [{
        $set: { intentScore: { $min: [{ $add: [{ $ifNull: ['$intentScore', 0] }, scores[eventType]] }, 100] } }
      }], { returnDocument: 'after', updatePipeline: true });
    } catch (error) {
      await Activity.deleteOne({ _id: activity._id });
      throw error;
    }
    const newClassification = classifyIntent(updatedCompany.intentScore);

    if (eventType === 'contact_form_submission' && req.body.createLead === true) {
      await Lead.create({ title: `Website enquiry - ${updatedCompany.name}`, companyId: updatedCompany._id, assignedTo: updatedCompany.assignedTo, status: 'New', source: 'Website' });
    }
    if (previousClassification !== 'High' && newClassification === 'High') {
      const recipients = new Set();
      if (updatedCompany.assignedTo) recipients.add(String(updatedCompany.assignedTo));
      const managers = await User.find({ role: { $in: ['admin', 'sales_manager'] }, isActive: true }).select('_id');
      managers.forEach((manager) => recipients.add(String(manager._id)));
      for (const userId of recipients) {
        await createNotification({ userId, type: 'high_intent_company', message: `High intent reached: ${updatedCompany.name}`, link: `/companies/${updatedCompany._id}`, relatedCompany: updatedCompany._id });
      }
    }
    res.status(201).json({ data: activity, intentScore: updatedCompany.intentScore, classification: newClassification, scoreAwarded: scores[eventType] });
  } catch (error) { next(error); }
};

const getActivities = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.user.role === 'sales_rep') filter.companyId = { $in: await Company.find({ assignedTo: req.user._id, isArchived: false }).distinct('_id') };
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      if (filter.companyId?.$in && !filter.companyId.$in.some((id) => String(id) === String(req.query.companyId))) throw httpError(403, 'Forbidden');
      filter.companyId = req.query.companyId;
    }
    if (req.query.eventType) {
      if (!Object.prototype.hasOwnProperty.call(scores, req.query.eventType)) throw httpError(400, 'Invalid eventType');
      filter.eventType = req.query.eventType;
    }
    const [data, total] = await Promise.all([
      Activity.find(filter).populate('companyId', 'name').sort({ occurredAt: -1 }).skip(skip).limit(limit),
      Activity.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

module.exports = { createActivity, getActivities };
