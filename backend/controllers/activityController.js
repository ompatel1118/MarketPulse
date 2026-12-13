const crypto = require('crypto');
const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const Company = require('../models/Company');
const Lead = require('../models/Lead');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { scores, scoringRules, classifyIntent, decayFactor, scoreContribution } = require('../services/intentScoreService');
const { createNotification, publishNotification } = require('../services/notificationService');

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

    const scoringKey = eventType === 'repeated_visit'
      ? `${companyId}:${visitorId}:repeat:${eventDate.toISOString().slice(0, 10)}`
      : undefined;
    const session = await mongoose.startSession();
    let result;
    const notifications = [];
    try {
      await session.withTransaction(async () => {
        notifications.length = 0;
        const company = await Company.findOne({ _id: companyId, isArchived: false }).session(session);
        if (!company) throw httpError(404, 'Company not found');
        const previousClassification = classifyIntent(company.intentScore);
        const now = new Date();
        let canAward = true;
        if (visitorId) {
          const dayStart = new Date(eventDate);
          dayStart.setUTCHours(0, 0, 0, 0);
          const dayEnd = new Date(dayStart.getTime() + 86400000);
          const visitorEventCount = await Activity.countDocuments({ companyId, eventType, visitorId, occurredAt: { $gte: dayStart, $lt: dayEnd } }).session(session);
          canAward = visitorEventCount < scoringRules.maxVisitorEventsPerTypePerDay;
        }
        const previousUpdatedAt = company.intentScoreUpdatedAt || company.updatedAt || now;
        const nextScore = Math.min(100,
          (Number(company.intentScore) || 0) * decayFactor(previousUpdatedAt, now)
          + (canAward ? scoreContribution(eventType, eventDate, now) : 0));
        const awarded = canAward ? scoreContribution(eventType, eventDate, now) : 0;
        const [activity] = await Activity.create([{
          companyId,
          eventType,
          sessionId,
          eventKey: eventKey.trim(),
          visitorId,
          page,
          occurredAt: eventDate,
          scoreAwarded: awarded,
          scoringKey
        }], { session });
        const updatedCompany = await Company.findOneAndUpdate({ _id: companyId, isArchived: false }, {
          $set: { intentScore: nextScore, intentScoreUpdatedAt: now }
        }, { session, returnDocument: 'after' });
        if (!updatedCompany) throw httpError(404, 'Company not found');
        const newClassification = classifyIntent(updatedCompany.intentScore);

        if (eventType === 'contact_form_submission' && req.body.createLead === true) {
          await Lead.create([{
            title: `Website enquiry - ${updatedCompany.name}`,
            companyId: updatedCompany._id,
            assignedTo: updatedCompany.assignedTo,
            status: 'New',
            source: 'Website'
          }], { session });
        }
        if (previousClassification !== 'High' && newClassification === 'High') {
          const recipients = new Set();
          if (updatedCompany.assignedTo) recipients.add(String(updatedCompany.assignedTo));
          const managers = await User.find({ role: { $in: ['admin', 'sales_manager'] }, isActive: true }).select('_id').session(session);
          managers.forEach((manager) => recipients.add(String(manager._id)));
          for (const userId of recipients) {
            const notification = await createNotification({
              userId,
              type: 'high_intent_company',
              message: `High intent reached: ${updatedCompany.name}`,
              link: `/companies/${updatedCompany._id}`,
              relatedCompany: updatedCompany._id,
              dedupeKey: `high-intent:${updatedCompany._id}`
            }, { session, publish: false });
            if (notification) notifications.push(notification);
          }
        }
        result = { activity, updatedCompany, classification: newClassification };
      });
    } catch (error) {
      if (error.code === 11000) {
        const existing = await Activity.findOne({ $or: [{ eventKey: eventKey.trim() }, ...(scoringKey ? [{ scoringKey }] : [])] });
        if (existing) return res.status(200).json({ duplicate: true, data: existing });
      }
      throw error;
    } finally {
      await session.endSession();
    }
    notifications.forEach(publishNotification);
    res.status(201).json({ data: result.activity, intentScore: result.updatedCompany.intentScore, classification: result.classification, scoreAwarded: result.activity.scoreAwarded });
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
