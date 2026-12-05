const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const validateCampaign = (body, isUpdate = false) => {
  if (!isUpdate && !body.name) throw httpError(400, 'Campaign name is required');
  if (body.minIntentScore !== undefined && (Number(body.minIntentScore) < 0 || Number(body.minIntentScore) > 100)) throw httpError(400, 'minIntentScore must be between 0 and 100');
  if (body.status !== undefined && !['Draft', 'Active', 'Completed'].includes(body.status)) throw httpError(400, 'Invalid campaign status');
};

const createCampaign = async (req, res, next) => {
  try {
    validateCampaign(req.body);
    const campaign = await Campaign.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ data: campaign });
  } catch (error) { next(error); }
};

const getCampaigns = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { isArchived: false };
    if (req.query.status) filter.status = req.query.status;
    const [data, total] = await Promise.all([Campaign.find(filter).skip(skip).limit(limit), Campaign.countDocuments(filter)]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getCampaignById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign || campaign.isArchived) throw httpError(404, 'Campaign not found');
    res.status(200).json({ data: campaign });
  } catch (error) { next(error); }
};

const updateCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    validateCampaign(req.body, true);
    const campaign = await Campaign.findOneAndUpdate({ _id: req.params.id, isArchived: false }, req.body, { new: true, runValidators: true });
    if (!campaign) throw httpError(404, 'Campaign not found');
    res.status(200).json({ data: campaign });
  } catch (error) { next(error); }
};

const archiveCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findOneAndUpdate({ _id: req.params.id, isArchived: false }, { isArchived: true }, { new: true });
    if (!campaign) throw httpError(404, 'Campaign not found');
    res.status(200).json({ message: 'Campaign archived successfully', data: campaign });
  } catch (error) { next(error); }
};

const getPreviewTargets = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign || campaign.isArchived) throw httpError(404, 'Campaign not found');
    const filter = { isArchived: false, intentScore: { $gte: campaign.minIntentScore || 0 } };
    if (campaign.targetIndustry) filter.industry = campaign.targetIndustry;
    if (campaign.targetLocation) filter.location = campaign.targetLocation;
    if (campaign.targetSizes && campaign.targetSizes.length) filter.size = { $in: campaign.targetSizes };
    const data = await Company.find(filter).sort({ intentScore: -1 });
    res.status(200).json({ data, total: data.length });
  } catch (error) { next(error); }
};

const launchCampaign = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign || campaign.isArchived) throw httpError(404, 'Campaign not found');
    const filter = { isArchived: false, intentScore: { $gte: campaign.minIntentScore || 0 } };
    if (campaign.targetIndustry) filter.industry = campaign.targetIndustry;
    if (campaign.targetLocation) filter.location = campaign.targetLocation;
    if (campaign.targetSizes && campaign.targetSizes.length) filter.size = { $in: campaign.targetSizes };
    const companies = await Company.find(filter).select('_id');
    let created = 0;
    for (const company of companies) {
      try {
        await CampaignAccount.create({ campaignId: campaign._id, companyId: company._id, status: 'Targeted' });
        created += 1;
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    campaign.status = 'Active';
    await campaign.save();
    res.status(200).json({ created, totalMatched: companies.length });
  } catch (error) { next(error); }
};

const getCampaignAnalytics = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'campaign id');
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign || campaign.isArchived) throw httpError(404, 'Campaign not found');
    const accounts = await CampaignAccount.find({ campaignId: campaign._id });
    const companyIds = accounts.map((account) => account.companyId);
    const [totalContactsTargeted, enquiries, convertedLeads] = await Promise.all([
      Contact.countDocuments({ companyId: { $in: companyIds } }),
      Lead.countDocuments({ companyId: { $in: companyIds }, source: 'Website' }),
      Lead.countDocuments({ companyId: { $in: companyIds }, status: 'Converted' })
    ]);
    const totalTargetedCompanies = companyIds.length;
    res.status(200).json({
      totalTargetedCompanies,
      totalContactsTargeted,
      enquiries,
      convertedLeads,
      conversionRate: totalTargetedCompanies ? Number(((convertedLeads / totalTargetedCompanies) * 100).toFixed(2)) : 0
    });
  } catch (error) { next(error); }
};

module.exports = { createCampaign, getCampaigns, getCampaignById, updateCampaign, archiveCampaign, getPreviewTargets, launchCampaign, getCampaignAnalytics };
