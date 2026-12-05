const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const User = require('../models/User');

const dashboard = async (req, res, next) => {
  try {
    const roleFilter = req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {};
    const leadFilter = { ...roleFilter };

    const [
      totalCompanies,
      totalContacts,
      totalLeads,
      highIntentAccounts,
      activeCampaigns,
      convertedLeads,
      pipeline,
      leadsByStatus,
      companiesByIndustry,
      monthlyLeads,
      campaignPerformance,
      highIntentCompanies,
      salesRepPerformance
    ] = await Promise.all([
      Company.countDocuments(req.user.role === 'sales_rep' ? { assignedTo: req.user._id, isArchived: false } : { isArchived: false }),
      Contact.countDocuments(req.user.role === 'sales_rep' ? { companyId: { $in: await Company.find({ assignedTo: req.user._id }).distinct('_id') } } : {}),
      Lead.countDocuments(leadFilter),
      Company.countDocuments({ ...(req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {}), intentScore: { $gte: 70 }, isArchived: false }),
      Campaign.countDocuments({ status: 'Active', isArchived: false }),
      Lead.countDocuments({ ...leadFilter, status: 'Converted' }),
      Lead.aggregate([
        { $match: { ...leadFilter, status: { $nin: ['Converted', 'Lost'] } } },
        { $group: { _id: null, total: { $sum: '$estimatedValue' } } }
      ]),
      Lead.aggregate([
        { $match: leadFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Company.aggregate([
        { $match: req.user.role === 'sales_rep' ? { assignedTo: req.user._id, isArchived: false } : { isArchived: false } },
        { $group: { _id: '$industry', count: { $sum: 1 } } }
      ]),
      Lead.aggregate([
        { $match: leadFilter },
        { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Campaign.aggregate([
        { $match: { isArchived: false } },
        { $lookup: { from: 'campaignaccounts', localField: '_id', foreignField: 'campaignId', as: 'accounts' } },
        { $project: { name: 1, status: 1, totalTargeted: { $size: '$accounts' } } }
      ]),
      Company.find({ ...(req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : {}), intentScore: { $gte: 70 }, isArchived: false }).sort({ intentScore: -1 }).limit(10).select('name intentScore industry'),
      Lead.aggregate([
        { $match: { assignedTo: { $exists: true } } },
        { $group: { _id: '$assignedTo', totalLeads: { $sum: 1 }, converted: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] } } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $project: { name: { $arrayElemAt: ['$user.name', 0] }, totalLeads: 1, converted: 1 } }
      ])
    ]);

    const conversionRate = totalLeads ? Number(((convertedLeads / totalLeads) * 100).toFixed(2)) : 0;
    res.status(200).json({
      totalCompanies,
      totalContacts,
      totalLeads,
      highIntentAccounts,
      activeCampaigns,
      convertedLeads,
      conversionRate,
      revenuePipeline: pipeline[0]?.total || 0,
      chartData: {
        leadsByStatus,
        companiesByIndustry,
        monthlyLeads,
        campaignPerformance,
        highIntentCompanies,
        salesRepPerformance
      }
    });
  } catch (error) { next(error); }
};

module.exports = { dashboard };
