const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');

const sizes = ['Small', 'Medium', 'Large'];
const statuses = ['Draft', 'Active', 'Completed'];
const accountStatuses = ['Targeted', 'Engaged', 'Converted'];
const fields = ['name', 'description', 'targetIndustry', 'targetLocation', 'targetSizes', 'minIntentScore', 'startDate', 'endDate', 'status'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateCampaign = (body, partial = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, 'Campaign data is required');
  const unsupported = Object.keys(body).find((key) => !fields.includes(key) && key !== 'targetCompanyIds');
  if (unsupported) throw httpError(400, `Unsupported campaign field: ${unsupported}`);
  if ((!partial || body.name !== undefined) && (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 120)) throw httpError(400, 'Campaign name must be between 1 and 120 characters');
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 1000)) throw httpError(400, 'Description must be 1,000 characters or fewer');
  for (const field of ['targetIndustry', 'targetLocation']) {
    if (body[field] !== undefined && (typeof body[field] !== 'string' || body[field].length > 120)) throw httpError(400, `${field} must be 120 characters or fewer`);
  }
  if (body.targetSizes !== undefined && (!Array.isArray(body.targetSizes) || body.targetSizes.some((size) => !sizes.includes(size)))) throw httpError(400, 'Invalid target company sizes');
  if (body.targetCompanyIds !== undefined && (!Array.isArray(body.targetCompanyIds) || body.targetCompanyIds.length > 500)) throw httpError(400, 'targetCompanyIds must be a list of up to 500 company IDs');
  if (body.minIntentScore !== undefined && (!Number.isInteger(Number(body.minIntentScore)) || Number(body.minIntentScore) < 0 || Number(body.minIntentScore) > 100)) throw httpError(400, 'minIntentScore must be an integer from 0 to 100');
  if (body.status !== undefined && !statuses.includes(body.status)) throw httpError(400, 'Invalid campaign status');
  for (const field of ['startDate', 'endDate']) {
    if (body[field] !== undefined && body[field] !== '' && Number.isNaN(new Date(body[field]).getTime())) throw httpError(400, `Invalid ${field}`);
  }
  const start = body.startDate !== undefined ? body.startDate : null;
  const end = body.endDate !== undefined ? body.endDate : null;
  if (start && end && new Date(end) < new Date(start)) throw httpError(400, 'End date cannot be earlier than start date');
};

const cleanFields = (body) => Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field] === '' && ['startDate', 'endDate'].includes(field) ? undefined : body[field]]));

const normalizeCompanyIds = async (ids = []) => {
  const unique = [...new Set(ids.map((id) => {
    validateObjectId(id, 'target company id');
    return String(id);
  }))];
  if (!unique.length) return unique;
  const companies = await Company.find({ _id: { $in: unique }, isArchived: false }).select('_id');
  if (companies.length !== unique.length) throw httpError(400, 'Every campaign target must be an existing active company');
  return unique;
};

const replaceTargets = async (campaignId, companyIds) => {
  const existing = await CampaignAccount.find({ campaignId }).select('companyId status');
  const byCompany = new Map(existing.map((account) => [String(account.companyId), account.status]));
  await CampaignAccount.deleteMany({ campaignId, companyId: { $nin: companyIds } });
  if (companyIds.length) {
    await CampaignAccount.bulkWrite(companyIds.map((companyId) => ({
      updateOne: {
        filter: { campaignId, companyId },
        update: { $setOnInsert: { status: 'Targeted' } },
        upsert: !byCompany.has(String(companyId))
      }
    })));
  }
};

const campaignWithTargets = (campaign, targets = []) => ({
  ...campaign.toObject(),
  targetCompanyIds: targets.map((target) => String(target.companyId?._id || target.companyId)),
  targetAccounts: targets
});

const createCampaign = async (req, res, next) => {
  try {
    validateCampaign(req.body);
    const targetCompanyIds = await normalizeCompanyIds(req.body.targetCompanyIds || []);
    const campaign = await Campaign.create({
      ...cleanFields(req.body),
      createdBy: req.user._id,
      history: [{ action: `Campaign created (${req.body.status || 'Draft'})`, changedBy: req.user._id }]
    });
    try {
      await replaceTargets(campaign._id, targetCompanyIds);
    } catch (error) {
      await Campaign.deleteOne({ _id: campaign._id });
      throw error;
    }
    const targets = await CampaignAccount.find({ campaignId: campaign._id }).populate('companyId', 'name industry location intentScore size');
    res.status(201).json({ data: campaignWithTargets(campaign, targets) });
  } catch (error) { next(error); }
};

const getCampaigns = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { isArchived: false };
    if (req.query.status) {
      if (!statuses.includes(req.query.status)) throw httpError(400, 'Invalid campaign status');
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const search = { $regex: escapeRegex(req.query.search.trim().slice(0, 100)), $options: 'i' };
      filter.$or = [{ name: search }, { description: search }, { targetIndustry: search }, { targetLocation: search }];
    }
    if (req.query.industry) filter.targetIndustry = req.query.industry;
    const sortBy = ['name', 'status', 'createdAt', 'updatedAt', 'startDate', 'endDate'].includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const [campaigns, total, summaryTotal, active, completed, drafts, activeCampaignIds] = await Promise.all([
      Campaign.find(filter).populate('createdBy', 'name').sort({ [sortBy]: order, _id: 1 }).skip(skip).limit(limit),
      Campaign.countDocuments(filter),
      Campaign.countDocuments({ isArchived: false }),
      Campaign.countDocuments({ isArchived: false, status: 'Active' }),
      Campaign.countDocuments({ isArchived: false, status: 'Completed' }),
      Campaign.countDocuments({ isArchived: false, status: 'Draft' }),
      Campaign.distinct('_id', { isArchived: false })
    ]);
    const targetedCompanyIds = await CampaignAccount.distinct('companyId', { campaignId: { $in: activeCampaignIds } });
    const ids = campaigns.map((campaign) => campaign._id);
    const targets = await CampaignAccount.find({ campaignId: { $in: ids } }).populate('companyId', 'name industry location intentScore size');
    const grouped = new Map();
    for (const target of targets) {
      const key = String(target.campaignId);
      grouped.set(key, [...(grouped.get(key) || []), target]);
    }
    res.status(200).json({ data: campaigns.map((campaign) => campaignWithTargets(campaign, grouped.get(String(campaign._id)) || [])), page, limit, total, totalPages: Math.ceil(total / limit), summary: { total: summaryTotal, active, completed, drafts, targetedAccounts: targetedCompanyIds.length } });
  } catch (error) { next(error); }
};

const getCampaignById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOne({ _id: req.params.id, isArchived: false }).populate('createdBy', 'name');
    if (!campaign) throw httpError(404, 'Campaign not found');
    const targets = await CampaignAccount.find({ campaignId: campaign._id }).populate('companyId', 'name industry location intentScore size');
    res.status(200).json({ data: campaignWithTargets(campaign, targets) });
  } catch (error) { next(error); }
};

const updateCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    validateCampaign(req.body, true);
    const campaign = await Campaign.findOne({ _id: req.params.id, isArchived: false }).populate('createdBy', 'name');
    if (!campaign) throw httpError(404, 'Campaign not found');
    const priorStatus = campaign.status;
    const targetCompanyIds = req.body.targetCompanyIds === undefined
      ? (await CampaignAccount.find({ campaignId: campaign._id }).distinct('companyId')).map(String)
      : await normalizeCompanyIds(req.body.targetCompanyIds);
    Object.assign(campaign, cleanFields(req.body));
    if (campaign.status !== priorStatus) campaign.history.push({ action: `Status changed: ${priorStatus} to ${campaign.status}`, changedBy: req.user._id });
    else campaign.history.push({ action: 'Campaign details updated', changedBy: req.user._id });
    await campaign.save();
    await replaceTargets(campaign._id, targetCompanyIds);
    const targets = await CampaignAccount.find({ campaignId: campaign._id }).populate('companyId', 'name industry location intentScore size');
    res.status(200).json({ data: campaignWithTargets(campaign, targets) });
  } catch (error) { next(error); }
};

const updateCampaignAccount = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    validateObjectId(req.params.accountId, 'account id');
    if (!accountStatuses.includes(req.body.status)) throw httpError(400, 'Invalid campaign account status');
    const account = await CampaignAccount.findOneAndUpdate(
      { _id: req.params.accountId, campaignId: req.params.id },
      { status: req.body.status },
      { returnDocument: 'after', runValidators: true }
    ).populate('companyId', 'name industry location intentScore size');
    if (!account) throw httpError(404, 'Campaign account not found');
    res.status(200).json({ data: account });
  } catch (error) { next(error); }
};

const archiveCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOneAndUpdate({ _id: req.params.id, isArchived: false }, { isArchived: true }, { returnDocument: 'after' });
    if (!campaign) throw httpError(404, 'Campaign not found');
    res.status(200).json({ message: 'Campaign archived successfully', data: campaign });
  } catch (error) { next(error); }
};

const buildAudienceFilter = (campaign) => {
  const filter = { isArchived: false, intentScore: { $gte: campaign.minIntentScore || 0 } };
  if (campaign.targetIndustry) filter.industry = campaign.targetIndustry;
  if (campaign.targetLocation) filter.location = campaign.targetLocation;
  if (campaign.targetSizes?.length) filter.size = { $in: campaign.targetSizes };
  return filter;
};

const getPreviewTargets = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOne({ _id: req.params.id, isArchived: false }).populate('createdBy', 'name');
    if (!campaign) throw httpError(404, 'Campaign not found');
    const data = await Company.find(buildAudienceFilter(campaign)).sort({ intentScore: -1 });
    res.status(200).json({ data, total: data.length });
  } catch (error) { next(error); }
};

const launchCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOne({ _id: req.params.id, isArchived: false });
    if (!campaign) throw httpError(404, 'Campaign not found');
    const companies = await Company.find(buildAudienceFilter(campaign)).select('_id');
    const result = await CampaignAccount.bulkWrite(companies.map((company) => ({
      updateOne: { filter: { campaignId: campaign._id, companyId: company._id }, update: { $setOnInsert: { status: 'Targeted' } }, upsert: true }
    })));
    const statusChanged = campaign.status !== 'Active';
    campaign.status = 'Active';
    if (statusChanged) campaign.history.push({ action: 'Status changed to Active', changedBy: req.user._id });
    await campaign.save();
    if (companies.length > 0) {
      const recipients = new Set([String(campaign.createdBy), String(req.user._id)]);
      const managers = await User.find({ role: { $in: ['admin', 'marketing_manager', 'sales_manager'] }, isActive: true }).select('_id');
      managers.forEach((manager) => recipients.add(String(manager._id)));
      for (const userId of recipients) {
        await createNotification({
          userId,
          type: 'campaign_target_reached',
          message: `Campaign "${campaign.name}" matched ${companies.length} target account${companies.length === 1 ? '' : 's'}`,
          link: `/campaigns/${campaign._id}`,
          dedupeKey: `campaign-launch:${campaign._id}:${new Date().toISOString().slice(0, 13)}`
        });
      }
    }
    res.status(200).json({ created: result.upsertedCount || 0, totalMatched: companies.length, message: 'Target accounts associated. No messages or external campaign were sent.' });
  } catch (error) { next(error); }
};

const getCampaignAnalytics = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOne({ _id: req.params.id, isArchived: false });
    if (!campaign) throw httpError(404, 'Campaign not found');
    const accounts = await CampaignAccount.find({ campaignId: campaign._id });
    const companyIds = accounts.map((account) => account.companyId);
    const [totalContactsTargeted, enquiries, convertedLeads] = await Promise.all([
      Contact.countDocuments({ companyId: { $in: companyIds } }),
      Lead.countDocuments({ companyId: { $in: companyIds }, source: 'Website' }),
      Lead.countDocuments({ companyId: { $in: companyIds }, status: 'Converted' })
    ]);
    const totalTargetedCompanies = companyIds.length;
    res.status(200).json({ totalTargetedCompanies, totalContactsTargeted, enquiries, convertedLeads, conversionRate: totalTargetedCompanies ? Number(((convertedLeads / totalTargetedCompanies) * 100).toFixed(2)) : 0 });
  } catch (error) { next(error); }
};

module.exports = { createCampaign, getCampaigns, getCampaignById, updateCampaign, updateCampaignAccount, archiveCampaign, getPreviewTargets, launchCampaign, getCampaignAnalytics };
