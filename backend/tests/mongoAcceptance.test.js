const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const databaseName = process.env.MONGODB_TEST_DB || '';
const enabled = Boolean(process.env.MONGODB_TEST_URI && /^marketpulse_f11_test_[a-z0-9_]+$/.test(databaseName) && databaseName.length <= 38 && process.env.MONGODB_TEST_ALLOW_DROP === '1');

test('isolated MongoDB API persistence acceptance', { skip: !enabled }, async (t) => {
  assert.match(databaseName, /^marketpulse_f11_test_[a-z0-9_]+$/);
  assert.ok(databaseName.length <= 38, 'test database name must fit MongoDB Atlas limits');
  assert.equal(process.env.MONGODB_TEST_ALLOW_DROP, '1');
  assert.ok(process.env.JWT_SECRET, 'JWT_SECRET must be set for API authentication');
  assert.ok(process.env.ACTIVITY_INGESTION_KEY, 'ACTIVITY_INGESTION_KEY must be set to verify activity scoring');

  const app = require('../app');
  const User = require('../models/User');
  const Company = require('../models/Company');
  const CampaignAccount = require('../models/CampaignAccount');
  const generateToken = require('../utils/generateToken');
  let server;
  let stage = 'connect to isolated database';

  try {
    await mongoose.connect(process.env.MONGODB_TEST_URI, { dbName: databaseName, serverSelectionTimeoutMS: 15000 });
    await mongoose.connection.db.dropDatabase();
    for (const modelName of mongoose.modelNames()) await mongoose.model(modelName).init();

    stage = 'create admin fixture';
    const admin = await User.create({
      name: 'F11 Isolated Test Admin',
      email: `f11-admin-${crypto.randomUUID()}@example.test`,
      password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12),
      role: 'admin',
      isActive: true
    });
    const token = generateToken(admin._id, admin.tokenVersion || 0, true);
    server = http.createServer(app);
    await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', (error) => error ? reject(error) : resolve()));
    const base = `http://127.0.0.1:${server.address().port}`;
    const cookie = `marketpulse_session=${token}`;

    const request = async (method, path, body, headers = {}) => {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          cookie,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...headers
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      const data = await response.json();
      return { status: response.status, data, setCookie: response.headers.get('set-cookie') || '' };
    };
    const expect = async (method, path, body, status = 200, headers) => {
      const result = await request(method, path, body, headers);
      assert.equal(result.status, status, `${method} ${path}: ${result.data.message || 'unexpected response'}`);
      return result.data;
    };

    const registrationResponse = await request('POST', '/api/auth/register', {
      firstName: 'F11', lastName: 'Representative', email: `f11-rep-${crypto.randomUUID()}@example.test`,
      company: 'Isolated Acceptance', password: crypto.randomBytes(24).toString('base64url')
    });
    assert.equal(registrationResponse.status, 201, registrationResponse.data.message || 'Sales representative registration failed');
    const registered = registrationResponse.data;
    assert.equal(registered.user.role, 'sales_rep');
    const repRequest = async (method, path, body, status = 200) => {
      const response = await request(method, path, body, { cookie: registrationResponse.setCookie.split(';')[0] });
      assert.equal(response.status, status, `${method} ${path} (sales_rep): ${response.data.message || 'unexpected response'}`);
      return response.data;
    };
    const repId = registered.user._id;

    stage = 'company API';
    const companyResult = await expect('POST', '/api/companies', {
      name: 'F11 Isolated Company', companySize: '11-50', industry: 'Technology', location: 'Test region', assignedTo: repId
    }, 201);
    const companyId = companyResult.data._id;
    await expect('GET', `/api/companies/${companyId}`, undefined, 200);
    await expect('PUT', `/api/companies/${companyId}`, { location: 'Updated test region' });
    await repRequest('GET', `/api/companies/${companyId}`);
    await repRequest('POST', '/api/companies', { name: 'Forbidden company' }, 403);
    await repRequest('POST', '/api/campaigns', { name: 'Forbidden campaign' }, 403);
    const privateCompany = await expect('POST', '/api/companies', { name: 'F11 Admin Private Company', assignedTo: String(admin._id) }, 201);
    await repRequest('GET', `/api/companies/${privateCompany.data._id}`, undefined, 404);

    const contactResult = await expect('POST', '/api/contacts', {
      firstName: 'Test', lastName: 'Contact', email: `f11-${crypto.randomUUID()}@example.test`, jobTitle: 'Buyer', companyId
    }, 201);
    const contactId = contactResult.data._id;
    await expect('GET', `/api/contacts/${contactId}`, undefined, 200);
    await expect('PUT', `/api/contacts/${contactId}`, { jobTitle: 'Senior Buyer' });
    await expect('POST', '/api/contacts', { firstName: 'Wrong', lastName: 'Relation', companyId: new mongoose.Types.ObjectId().toString() }, 404);

    stage = 'lead API and relationship validation';
    const leadResult = await expect('POST', '/api/leads', {
      title: 'F11 Persistence Lead', companyId, contactId, assignedTo: String(repId), estimatedValue: 4200
    }, 201);
    const leadId = leadResult.data._id;
    await expect('GET', `/api/leads/${leadId}`, undefined, 200);
    await expect('POST', `/api/leads/${leadId}/notes`, { text: 'Integration note' }, 201);
    await expect('PATCH', `/api/leads/${leadId}/status`, { status: 'Qualified' });
    await expect('PUT', `/api/leads/${leadId}`, { contactId: new mongoose.Types.ObjectId().toString() }, 400);

    stage = 'campaign API';
    const campaignResult = await expect('POST', '/api/campaigns', {
      name: 'F11 Persistence Campaign', status: 'Draft', targetIndustry: 'Technology', targetCompanyIds: [companyId]
    }, 201);
    const campaignId = campaignResult.data._id;
    assert.equal(campaignResult.data.targetAccounts.length, 1);
    await expect('GET', `/api/campaigns/${campaignId}`, undefined, 200);
    const campaignAccountId = campaignResult.data.targetAccounts[0]._id;
    await expect('PATCH', `/api/campaigns/${campaignId}/accounts/${campaignAccountId}`, { status: 'Engaged' });
    await expect('PUT', `/api/campaigns/${campaignId}`, { description: 'Persisted integration edit' });
    await expect('GET', `/api/campaigns/${campaignId}/analytics`, undefined, 200);

    stage = 'task API';
    const taskResult = await expect('POST', '/api/tasks', {
      title: 'F11 Persistence Task', description: 'Integration workflow', dueDate: new Date(Date.now() + 86400000).toISOString(),
      assignedTo: String(repId), companyId, contactId, leadId, campaignId, priority: 'High'
    }, 201);
    const taskId = taskResult.data._id;
    await expect('GET', `/api/tasks/${taskId}`, undefined, 200);
    await expect('PUT', `/api/tasks/${taskId}`, { title: 'F11 Updated Persistence Task' });
    await expect('PATCH', `/api/tasks/${taskId}/complete`, {});
    const taskList = await expect('GET', '/api/tasks?status=Completed', undefined, 200);
    assert.ok(taskList.data.some((item) => String(item._id) === String(taskId)));

    stage = 'activity scoring';
    const activityResults = [];
    const events = [
      ['homepage_visit', 5], ['product_visit', 10], ['pricing_visit', 20],
      ['brochure_download', 15], ['contact_form_submission', 30], ['repeated_visit', 10],
      ['homepage_visit', 5], ['product_visit', 10]
    ];
    for (const [eventType, expectedScore] of events) {
      activityResults.push(await expect('POST', '/api/activities', {
        companyId, eventType, sessionId: crypto.randomUUID(), eventKey: crypto.randomUUID(),
        ...(eventType === 'repeated_visit' ? { visitorId: 'f11-repeat-visitor' } : {})
      }, 201, { 'x-activity-key': process.env.ACTIVITY_INGESTION_KEY }));
      assert.equal(activityResults.at(-1).scoreAwarded, expectedScore);
    }
    assert.equal(activityResults.at(-1).intentScore, 100);
    assert.equal(activityResults.at(-1).classification, 'High');

    stage = 'analytics and settings';
    const profile = await expect('GET', '/api/auth/me', undefined, 200);
    assert.equal(profile.user.email, admin.email);
    const settings = await expect('PUT', '/api/users/me/settings', { preferences: { timezone: 'Asia/Kolkata', emailNotifications: false } });
    assert.equal(settings.data.preferences.timezone, 'Asia/Kolkata');
    const dashboard = await expect('GET', '/api/analytics/dashboard', undefined, 200);
    assert.equal(dashboard.totalCompanies, 2);
    assert.equal(dashboard.totalLeads, 1);
    const report = await expect('GET', '/api/analytics/overview?days=7', undefined, 200);
    assert.equal(report.metrics.totalCompanies, 2);
    assert.equal(report.metrics.totalLeads, 1);
    assert.ok(report.recentActivity.length >= events.length);

    stage = 'user-specific notifications';
    const notifications = await expect('GET', '/api/notifications', undefined, 200);
    const notification = notifications.data.find((item) => item.relatedTask && String(item.relatedTask) === String(taskId));
    assert.ok(notification, 'task completion notification is persisted for its owner');
    await expect('PATCH', `/api/notifications/${notification._id}/read`);
    await expect('PATCH', `/api/notifications/${notification._id}/unread`);
    await expect('DELETE', `/api/notifications/${notification._id}`);
    const repNotifications = await repRequest('GET', '/api/notifications');
    assert.ok(repNotifications.data.some((item) => item.relatedTask && String(item.relatedTask) === String(taskId)), 'task assignment notification is scoped to the assigned representative');

    stage = 'relationship-safe deletion';
    const persistedLead = await expect('GET', `/api/leads/${leadId}`, undefined, 200);
    assert.equal(persistedLead.data.status, 'Qualified');
    await expect('DELETE', `/api/companies/${companyId}`, undefined, 409);
    await expect('DELETE', `/api/tasks/${taskId}`);
    await expect('DELETE', `/api/leads/${leadId}`);
    await expect('DELETE', `/api/contacts/${contactId}`);
    await CampaignAccount.deleteMany({ campaignId });
    await expect('DELETE', `/api/campaigns/${campaignId}`);
    await expect('DELETE', `/api/companies/${companyId}`, undefined, 200);
    await expect('DELETE', `/api/companies/${privateCompany.data._id}`, undefined, 200);
    await expect('GET', `/api/companies/${companyId}`, undefined, 404);

    assert.equal(await User.countDocuments(), 2, 'registration and the admin fixture persist only within this test database');
    console.log(`MongoDB integration used isolated database: ${databaseName}`);
  } catch (error) {
    console.error(`MongoDB acceptance failure at ${stage}: ${error.name || 'Error'}: ${error.message || 'no detail'}`);
    throw error;
  } finally {
    if (server?.listening) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === databaseName) {
      await mongoose.connection.db.dropDatabase();
    }
    await mongoose.disconnect(true);
  }
});
