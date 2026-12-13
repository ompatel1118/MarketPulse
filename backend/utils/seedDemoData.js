const crypto = require('node:crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const app = require('../app');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const Campaign = require('../models/Campaign');
const CampaignAccount = require('../models/CampaignAccount');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { scores } = require('../services/intentScoreService');

dotenv.config({ path: require('node:path').resolve(__dirname, '../.env') });

const id = (key) => new mongoose.Types.ObjectId(crypto.createHash('sha256').update(`marketpulse-demo:${key}`).digest('hex').slice(0, 24));
const ago = (days) => new Date(Date.now() - days * 86400000);
const companies = [
  ['northstar', 'Northstar Systems', 'Technology', 'Austin, TX', '201-500', 420, 94, 'Active'],
  ['meridian', 'Meridian Health Labs', 'Healthcare', 'Boston, MA', '51-200', 140, 87, 'Prospect'],
  ['westline', 'Westline Manufacturing', 'Manufacturing', 'Denver, CO', '501-1,000', 780, 76, 'Prospect'],
  ['cedar', 'Cedar Peak Financial', 'Financial Services', 'Chicago, IL', '201-500', 350, 82, 'Active'],
  ['brightpath', 'Brightpath Learning', 'Education', 'Seattle, WA', '51-200', 115, 63, 'Prospect'],
  ['harbor', 'Harborstone Logistics', 'Transportation', 'Portland, OR', '1,001+', 1400, 71, 'Customer'],
  ['verdant', 'Verdant Energy Group', 'Energy', 'Phoenix, AZ', '201-500', 290, 48, 'Prospect'],
  ['silverline', 'Silverline Bio', 'Healthcare', 'San Diego, CA', '11-50', 42, 91, 'Active'],
  ['redwood', 'Redwood Retail Co.', 'Retail', 'San Francisco, CA', '501-1,000', 630, 35, 'Inactive'],
  ['bluepeak', 'Bluepeak Software', 'Technology', 'New York, NY', '51-200', 160, 68, 'Prospect']
];
const contacts = [
  ['northstar', 'Avery', 'Reed', 'avery.reed@northstar.example', 'VP of Revenue'],
  ['northstar', 'Morgan', 'Diaz', 'morgan.diaz@northstar.example', 'Director of Sales Operations'],
  ['meridian', 'Noor', 'Williams', 'noor.williams@meridian.example', 'Head of Partnerships'],
  ['meridian', 'Elliot', 'Price', 'elliot.price@meridian.example', 'IT Director'],
  ['westline', 'Sam', 'Taylor', 'sam.taylor@westline.example', 'Chief Operating Officer'],
  ['cedar', 'Quinn', 'Brooks', 'quinn.brooks@cedarpeak.example', 'Marketing Director'],
  ['brightpath', 'Casey', 'Nguyen', 'casey.nguyen@brightpath.example', 'Procurement Lead'],
  ['harbor', 'Drew', 'Foster', 'drew.foster@harborstone.example', 'VP of Operations'],
  ['verdant', 'Robin', 'Shah', 'robin.shah@verdant.example', 'Sustainability Lead'],
  ['silverline', 'Skyler', 'James', 'skyler.james@silverline.example', 'Research Partnerships'],
  ['redwood', 'Emerson', 'Cole', 'emerson.cole@redwood.example', 'Chief Information Officer'],
  ['bluepeak', 'Kai', 'Murphy', 'kai.murphy@bluepeak.example', 'Growth Manager']
];
const leadRows = [
  ['northstar', 'Revenue intelligence platform rollout', 'Qualified', 68000, 8],
  ['northstar', 'Sales team expansion package', 'Proposal', 42000, 36],
  ['meridian', 'Healthcare account engagement suite', 'Contacted', 54000, 5],
  ['westline', 'Manufacturing territory analytics', 'Negotiation', 92000, 19],
  ['cedar', 'Financial services campaign workspace', 'Converted', 76000, 65],
  ['brightpath', 'Education partner prospecting pilot', 'New', 28000, 3],
  ['harbor', 'Logistics sales operations program', 'Proposal', 88000, 27],
  ['verdant', 'Energy sector lead scoring trial', 'Lost', 31000, 51],
  ['silverline', 'Life sciences intent data package', 'Qualified', 61000, 12],
  ['redwood', 'Retail account planning platform', 'Contacted', 47000, 42],
  ['bluepeak', 'Software pipeline acceleration', 'Converted', 52000, 91],
  ['meridian', 'Clinical research campaign', 'New', 39000, 72]
];
const campaigns = [
  ['healthcare', 'Healthcare Growth Signals', 'Active', 'Healthcare', 68, 42, 90],
  ['technology', 'Technology Pipeline Sprint', 'Active', 'Technology', 55, 30, 75],
  ['manufacturing', 'Manufacturing Modernization', 'Completed', 'Manufacturing', 45, 100, 30],
  ['financial', 'Financial Services Roundtable', 'Draft', 'Financial Services', 60, 12, 60]
];
const eventRows = [
  ['northstar', 'pricing_visit', '/pricing', 1], ['meridian', 'product_visit', '/solutions/healthcare', 3],
  ['westline', 'brochure_download', '/resources/manufacturing-guide', 7], ['cedar', 'repeated_visit', '/platform', 9],
  ['silverline', 'contact_form_submission', '/contact', 1], ['bluepeak', 'pricing_visit', '/pricing', 13],
  ['harbor', 'product_visit', '/solutions/logistics', 18], ['brightpath', 'homepage_visit', '/', 26],
  ['meridian', 'repeated_visit', '/solutions/healthcare', 29], ['northstar', 'product_visit', '/platform', 35],
  ['cedar', 'brochure_download', '/resources/overview', 47], ['westline', 'pricing_visit', '/pricing', 61]
];

async function upsert(Model, doc) {
  await Model.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true, runValidators: true, timestamps: false });
}

async function seed() {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && process.env.ALLOW_PRODUCTION_DEMO_SEED !== 'true') throw new Error('Production demo seeding requires ALLOW_PRODUCTION_DEMO_SEED=true.');
  if (!isProduction && process.env.NODE_ENV !== 'development') throw new Error('Demo data seeding requires NODE_ENV=development.');
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in backend/.env.');
  const demoEmail = process.env.DEMO_SALES_REP_EMAIL?.trim().toLowerCase();
  const demoPassword = process.env.DEMO_SALES_REP_PASSWORD;
  if (!demoEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(demoEmail)) throw new Error('Set a valid DEMO_SALES_REP_EMAIL.');
  if (!demoPassword || demoPassword.length < 12 || /change_this|replace_with|placeholder/i.test(demoPassword)) {
    throw new Error('Set DEMO_SALES_REP_PASSWORD to a unique password of at least 12 characters, not a template placeholder.');
  }
  await app.connectToDatabase();
  const expectedDatabase = isProduction ? process.env.DEMO_DATABASE_NAME : 'test';
  if (!expectedDatabase || mongoose.connection.name !== expectedDatabase) {
    throw new Error(`Refusing to seed database "${mongoose.connection.name}"; it does not match the required seed database "${expectedDatabase || 'unset'}".`);
  }
  let demoRep = await User.findOne({ email: demoEmail });
  if (demoRep && (demoRep.role !== 'sales_rep' || !demoRep.isActive)) throw new Error('The configured demo email must belong to an active sales representative account.');
  if (!demoRep) {
    demoRep = await User.create({
      name: 'MarketPulse Demo Representative', email: demoEmail,
      password: await bcrypt.hash(demoPassword, 12), role: 'sales_rep', isActive: true,
    });
  }
  const activeUsers = await User.find({ isActive: true }).select('_id role');
  const repIds = [demoRep._id];
  const managerId = activeUsers.find((user) => ['sales_manager', 'admin'].includes(user.role))?._id || activeUsers[0]._id;
  const marketerId = activeUsers.find((user) => ['marketing_manager', 'admin'].includes(user.role))?._id || managerId;
  const companyIds = {};
  for (const [index, row] of companies.entries()) {
    const [key, name, industry, location, companySize, employeeCount, intentScore, status] = row;
    const _id = id(`company-${key}`); companyIds[key] = _id;
    await upsert(Company, { _id, name, website: `https://${key}.example`, description: `Fictional demo account for ${industry} sales workflows.`, industry, location, companySize, employeeCount, annualRevenue: employeeCount * 185000, size: employeeCount > 500 ? 'Large' : employeeCount > 100 ? 'Medium' : 'Small', status, intentScore, assignedTo: repIds[index % repIds.length], isArchived: false, createdAt: ago(95 - index * 4), updatedAt: ago(index + 1) });
  }
  const contactIds = {};
  for (const [index, row] of contacts.entries()) {
    const [company, firstName, lastName, email, designation] = row;
    const _id = id(`contact-${index}`); contactIds[index] = _id;
    await upsert(Contact, { _id, firstName, lastName, email, designation, jobTitle: designation, location: companies.find((item) => item[0] === company)[3], status: index % 4 === 0 ? 'New' : 'Active', notes: 'Fictional contact record for product demonstrations.', companyId: companyIds[company], createdAt: ago(80 - index * 3), updatedAt: ago(index + 1) });
  }
  const leadIds = {};
  for (const [index, row] of leadRows.entries()) {
    const [company, title, status, estimatedValue, daysAgo] = row;
    const _id = id(`lead-${index}`); leadIds[index] = _id;
    const createdAt = ago(daysAgo + 12);
    await upsert(Lead, { _id, title, description: `Fictional ${title.toLowerCase()} opportunity for a product walkthrough.`, companyId: companyIds[company], contactId: contactIds[index % contacts.length], assignedTo: repIds[index % repIds.length], createdBy: managerId, status, estimatedValue, source: ['Manual', 'Website', 'Campaign'][index % 3], notes: [{ text: 'Demo record: discovery and follow-up details are illustrative.', createdBy: managerId, createdAt }], statusHistory: [{ status, changedBy: managerId, changedAt: createdAt }], followUpDate: ago(-((index % 18) + 1)), convertedAt: status === 'Converted' ? createdAt : undefined, createdAt, updatedAt: createdAt });
  }
  const campaignIds = {};
  for (const [index, row] of campaigns.entries()) {
    const [key, name, status, targetIndustry, minIntentScore, start, duration] = row;
    const _id = id(`campaign-${key}`); campaignIds[key] = _id;
    await upsert(Campaign, { _id, name, description: `Fictional ${targetIndustry} campaign for demo workflows.`, targetIndustry, targetLocation: 'United States', targetSizes: ['Medium', 'Large'], minIntentScore, startDate: ago(start), endDate: ago(start - duration), status, createdBy: marketerId, history: [{ action: `Demo campaign created as ${status}`, changedBy: marketerId, changedAt: ago(start) }], isArchived: false, createdAt: ago(start + 5), updatedAt: ago(Math.max(0, start - 1)) });
  }
  const targetRows = [['healthcare','meridian','Engaged'],['healthcare','silverline','Converted'],['technology','northstar','Engaged'],['technology','bluepeak','Targeted'],['manufacturing','westline','Converted'],['manufacturing','harbor','Engaged'],['financial','cedar','Targeted'],['financial','redwood','Targeted']];
  for (const [index, [campaign, company, status]] of targetRows.entries()) await upsert(CampaignAccount, { _id: id(`campaign-account-${index}`), campaignId: campaignIds[campaign], companyId: companyIds[company], status, createdAt: ago(24 - index), updatedAt: ago(index) });
  const taskRows = [
    ['Review Northstar pricing engagement','northstar',0,'In Progress','High',-2],['Prepare Meridian discovery call','meridian',2,'Pending','High',1],
    ['Send manufacturing case study','westline',3,'Pending','Medium',3],['Confirm Cedar Peak onboarding','cedar',4,'Completed','Medium',-7],
    ['Qualify Brightpath partner lead','brightpath',5,'Pending','Low',5],['Review Harborstone proposal','harbor',6,'In Progress','High',0],
    ['Share Silverline research brief','silverline',8,'Pending','Medium',2],['Follow up with Bluepeak','bluepeak',10,'Completed','Low',-12],
    ['Plan healthcare campaign touch','meridian',11,'Pending','Medium',7],['Discuss Verdant pilot scope','verdant',7,'Pending','High',-1],
    ['Check Redwood retail requirements','redwood',9,'Pending','Low',9],['Review website form lead','meridian',11,'Completed','Medium',-20]
  ];
  for (const [index, [title, company, lead, status, priority, dueInDays]] of taskRows.entries()) {
    const assignedTo = repIds[index % repIds.length];
    const dueDate = ago(-dueInDays);
    await upsert(Task, { _id: id(`task-${index}`), title, description: 'Fictional follow-up task for a product demonstration.', priority, companyId: companyIds[company], leadId: leadIds[lead], contactId: contactIds[lead % contacts.length], campaignId: campaignIds[['healthcare','technology','manufacturing','financial'][index % 4]], assignedTo, createdBy: managerId, dueDate, status, completedAt: status === 'Completed' ? ago(2) : undefined, history: [{ action: `Demo task created as ${status}`, changedBy: managerId, changedAt: ago(20) }], createdAt: ago(20 - index), updatedAt: ago(index) });
  }
  for (const [index, [company, eventType, page, daysAgo]] of eventRows.entries()) await upsert(Activity, { _id: id(`activity-${index}`), companyId: companyIds[company], visitorId: `demo-visitor-${index + 1}`, eventType, page, sessionId: `demo-session-${index + 1}`, eventKey: `marketpulse-demo-event-${index + 1}`, scoreAwarded: scores[eventType], metadata: { source: 'MarketPulse fictional demo data' }, occurredAt: ago(daysAgo), createdAt: ago(daysAgo), updatedAt: ago(daysAgo) });
  const recipientIds = [...new Set(activeUsers.map((user) => user._id.toString()))].map((userId) => new mongoose.Types.ObjectId(userId));
  const notificationRows = [
    ['high_intent_company','Northstar Systems showed high buying intent.','northstar'],
    ['lead_assigned','A new healthcare opportunity is ready for follow-up.','meridian'],
    ['task_due_soon','Review the manufacturing case study follow-up.','westline'],
    ['campaign_target_reached','Healthcare Growth Signals has new account engagement.','silverline'],
    ['task_completed','The Cedar Peak onboarding task was completed.','cedar'],
    ['lead_status_changed','The Bluepeak opportunity was converted.','bluepeak']
  ];
  for (const [index, [type, message, company]] of notificationRows.entries()) {
    const userId = recipientIds[index % recipientIds.length];
    await upsert(Notification, { _id: id(`notification-${index}`), userId, type, message, link: '/dashboard', isRead: index % 3 === 2, relatedCompany: companyIds[company], relatedLead: leadIds[index % leadRows.length], dedupeKey: `marketpulse-demo-notification-${index + 1}`, createdAt: ago(index * 2), updatedAt: ago(index * 2) });
  }
  console.log(JSON.stringify({ database: mongoose.connection.name, demoRecordsCreatedOrKept: { companies: companies.length, contacts: contacts.length, leads: leadRows.length, campaigns: campaigns.length, campaignAccounts: targetRows.length, tasks: taskRows.length, activities: eventRows.length, notifications: notificationRows.length }, demoAccountRole: demoRep.role, activeUsersUsed: activeUsers.length }));
}

seed().catch((error) => { console.error(`Demo seed failed: ${error.message}`); process.exitCode = 1; }).finally(async () => { if (mongoose.connection.readyState !== 0) await mongoose.disconnect(); });
