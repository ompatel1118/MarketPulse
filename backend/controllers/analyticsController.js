const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Campaign = require('../models/Campaign');
const User = require('../models/User');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const CampaignAccount = require('../models/CampaignAccount');
const Notification = require('../models/Notification');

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
        { $match: req.user.role === 'sales_rep' ? { assignedTo: req.user._id } : { assignedTo: { $exists: true } } },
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

const overview = async (req, res, next) => {
  try {
    const days = Number(req.query.days || 30);
    if (![7, 30, 90].includes(days)) return res.status(400).json({ status: 'error', message: 'days must be 7, 30, or 90' });
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const companyScope = { isArchived: false };
    const leadScope = {};
    const taskScope = {};
    if (req.user.role === 'sales_rep') {
      companyScope.assignedTo = req.user._id;
      leadScope.assignedTo = req.user._id;
      taskScope.assignedTo = req.user._id;
    }
    const companyIds = await Company.find(companyScope).distinct('_id');
    const [totalCompanies, totalContacts, totalLeads, highIntentCompanies, leadsByStatus, campaignsByStatus, taskTotal, taskCompleted, overdueTasks, notificationCount, intentDistribution, activities, tasksByStatus, tasksByPriority, activityByType, campaignPerformance] = await Promise.all([
      Company.countDocuments(companyScope),
      Contact.countDocuments({ companyId: { $in: companyIds } }),
      Lead.countDocuments(leadScope),
      Company.countDocuments({ ...companyScope, intentScore: { $gte: 70 } }),
      Lead.aggregate([{ $match: leadScope }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Campaign.aggregate([{ $match: { isArchived: false } }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Task.countDocuments(taskScope),
      Task.countDocuments({ ...taskScope, status: 'Completed' }),
      Task.countDocuments({ ...taskScope, status: { $ne: 'Completed' }, dueDate: { $lt: new Date() } }),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
      Company.aggregate([
        { $match: companyScope },
        { $group: { _id: { $switch: { branches: [{ case: { $lt: ['$intentScore', 40] }, then: 'Low' }, { case: { $lt: ['$intentScore', 70] }, then: 'Medium' }], default: 'High' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Activity.find({ companyId: { $in: companyIds }, occurredAt: { $gte: since } }).populate('companyId', 'name').sort({ occurredAt: -1 }).limit(10).select('eventType page scoreAwarded occurredAt companyId'),
      Task.aggregate([{ $match: taskScope }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Task.aggregate([{ $match: taskScope }, { $group: { _id: '$priority', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Activity.aggregate([
        { $match: { companyId: { $in: companyIds }, occurredAt: { $gte: since } } },
        { $group: { _id: '$eventType', count: { $sum: 1 }, totalScore: { $sum: '$scoreAwarded' } } },
        { $sort: { count: -1 } }
      ]),
      Campaign.aggregate([
        { $match: { isArchived: false } },
        { $lookup: { from: 'campaignaccounts', localField: '_id', foreignField: 'campaignId', as: 'accounts' } },
        { $project: { name: 1, status: 1, totalTargeted: { $size: '$accounts' }, engaged: { $size: { $filter: { input: '$accounts', as: 'a', cond: { $eq: ['$$a.status', 'Engaged'] } } } }, converted: { $size: { $filter: { input: '$accounts', as: 'a', cond: { $eq: ['$$a.status', 'Converted'] } } } } } },
        { $sort: { totalTargeted: -1 } },
        { $limit: 8 }
      ])
    ]);
    res.status(200).json({
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      metrics: {
        totalCompanies,
        totalContacts,
        totalLeads,
        highIntentCompanies,
        taskTotal,
        taskCompleted,
        taskCompletionRate: taskTotal ? Number(((taskCompleted / taskTotal) * 100).toFixed(1)) : 0,
        overdueTasks,
        unreadNotifications: notificationCount
      },
      charts: { leadsByStatus, campaignsByStatus, intentDistribution, tasksByStatus, tasksByPriority, activityByType, campaignPerformance },
      recentActivity: activities.map((activity) => ({
        id: String(activity._id),
        companyId: activity.companyId?._id ? String(activity.companyId._id) : '',
        company: activity.companyId?.name || 'Unavailable company',
        eventType: activity.eventType,
        page: activity.page || '',
        scoreAwarded: activity.scoreAwarded,
        occurredAt: activity.occurredAt
      }))
    });
  } catch (error) { next(error); }
};

module.exports = { dashboard, overview };
